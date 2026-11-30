// MODELO de la conversación de «Luces que nos unen» (D118, migración 015): mensajes de iconos sobre una
// actuación. Solo habla con la base de datos; todas las consultas usan parámetros ($1...). Quién publica o
// borra llega siempre de la sesión (idUsuario). Las reacciones, en reaccionesModel.js (muro «encuentro»),
// con las reglas de Connect.

import { consulta, obtenerPool } from '../config/db.js';

// Publica un mensaje si la cuenta no ha llegado a los límites, en UNA transacción con la cuenta bloqueada
// (así, dos envíos a la vez del mismo fan no se cuelan los dos):
// - «espera»: segundos desde su último mensaje en este encuentro (evita el doble clic y las ráfagas);
// - «porHora»: mensajes suyos en este encuentro en la última hora.
// Devuelve { id } o { limite: 'seguido' | 'muchos' }.
export async function crear({ idUsuario, idEncuentro, idActuacion, iconos, espera, porHora }) {
  const cliente = await obtenerPool().connect();
  try {
    await cliente.query('BEGIN');
    await cliente.query('SELECT id FROM usuarios WHERE id = $1 FOR UPDATE', [idUsuario]);
    const { rows: [uso] } = await cliente.query(
      `SELECT count(*) FILTER (WHERE creado_en > now() - make_interval(secs => $3))::int AS seguidos,
              count(*) FILTER (WHERE creado_en > now() - interval '1 hour')::int AS en_hora
         FROM encuentro_mensajes WHERE id_usuario = $1 AND id_encuentro = $2`,
      [idUsuario, idEncuentro, espera],
    );
    const limite = uso.seguidos > 0 ? 'seguido' : uso.en_hora >= porHora ? 'muchos' : null;
    if (limite) { await cliente.query('ROLLBACK'); return { limite }; }
    const { rows: [nuevo] } = await cliente.query(
      `INSERT INTO encuentro_mensajes (id_usuario, id_encuentro, id_actuacion, iconos)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [idUsuario, idEncuentro, idActuacion, iconos],
    );
    await cliente.query('COMMIT');
    return { id: Number(nuevo.id) };
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    cliente.release();
  }
}

// Los mensajes del encuentro, los más nuevos primero (de una actuación o de todas), con el alias de quien
// publica, si es de quien mira, y sus reacciones: el total de cada tipo y las de quien mira.
export async function listar({ idEncuentro, idActuacion = null, idUsuario, limite }) {
  const parametros = [idEncuentro, idUsuario, limite];
  let condicion = '';
  if (idActuacion) {
    parametros.push(idActuacion);
    condicion = 'AND m.id_actuacion = $4';
  }
  const { rows } = await consulta(
    `SELECT m.id, m.id_usuario, m.id_actuacion, m.iconos, m.creado_en, u.alias,
            (m.id_usuario = $2) AS es_mio,
            COALESCE((SELECT json_object_agg(t.tipo, t.n)
                        FROM (SELECT tipo, count(*)::int AS n FROM encuentro_mensaje_reacciones r
                               WHERE r.id_mensaje = m.id GROUP BY tipo) t), '{}'::json) AS totales,
            COALESCE((SELECT json_object_agg(t.tipo, t.n)
                        FROM (SELECT tipo, count(*)::int AS n FROM encuentro_mensaje_reacciones r
                               WHERE r.id_mensaje = m.id AND r.id_usuario = $2 GROUP BY tipo) t), '{}'::json) AS mias
       FROM encuentro_mensajes m
       JOIN usuarios u ON u.id = m.id_usuario
      WHERE m.id_encuentro = $1 ${condicion}
      ORDER BY m.creado_en DESC, m.id DESC
      LIMIT $3`,
    parametros,
  );
  return rows;
}

// Un mensaje del encuentro (para saber su actuación al volver sin JavaScript), o null.
export async function leer({ idEncuentro, id }) {
  const { rows } = await consulta('SELECT id, id_usuario, id_actuacion FROM encuentro_mensajes WHERE id = $1 AND id_encuentro = $2', [id, idEncuentro]);
  return rows[0] ?? null;
}

// Borra el mensaje solo si es de quien lo pide (y de este encuentro); sus reacciones se van con él.
// Devuelve su actuación si lo ha borrado, o null (no existe o es de otra cuenta).
export async function eliminar({ idEncuentro, id, idUsuario }) {
  const { rows } = await consulta(
    'DELETE FROM encuentro_mensajes WHERE id = $1 AND id_encuentro = $2 AND id_usuario = $3 RETURNING id_actuacion',
    [id, idEncuentro, idUsuario],
  );
  return rows[0]?.id_actuacion ?? null;
}

// La «firma» de la conversación: cambia con cada mensaje o reacción nueva o quitada. El script la compara
// cada 5 segundos para renovar solo el muro.
export async function firma({ idEncuentro }) {
  const { rows: [f] } = await consulta(
    `SELECT count(DISTINCT m.id)::int AS mensajes, COALESCE(max(m.id), 0) AS ultimo,
            count(r.id)::int AS reacciones, COALESCE(max(r.id), 0) AS ultima
       FROM encuentro_mensajes m
       LEFT JOIN encuentro_mensaje_reacciones r ON r.id_mensaje = m.id
      WHERE m.id_encuentro = $1`,
    [idEncuentro],
  );
  return `${f.mensajes}:${f.ultimo}:${f.reacciones}:${f.ultima}`;
}
