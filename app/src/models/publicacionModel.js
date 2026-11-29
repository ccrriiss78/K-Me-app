// MODELO de Connect: publicaciones del muro y sus reacciones (D038). Solo habla con la base de datos.
// Todas las consultas usan parámetros ($1...). Quién publica, reacciona o borra llega siempre de la
// sesión (idUsuario), nunca del formulario.

import { consulta, obtenerPool } from '../config/db.js';

// EL RETO DE CONNECT (E0115). Publica la participación y la une al reto en UNA transacción, con su
// recompensa: la publicación, la fila de connect_retos_participaciones (una por cuenta y reto) y los
// Kpopis (clave única «connect-reto:<id>»). Si la cuenta ya había participado (también con dos
// peticiones a la vez: la segunda espera a la primera y choca con su clave), se deshace todo y devuelve
// null; si no, { id } de la publicación nueva.
export async function crearParticipacion({ idUsuario, idReto, emocion, diseno = null, iconos, kpopis }) {
  const cliente = await obtenerPool().connect();
  try {
    await cliente.query('BEGIN');
    const { rows: [publicacion] } = await cliente.query(
      "INSERT INTO publicaciones (id_usuario, emocion, diseno, iconos, tipo_mensaje) VALUES ($1, $2, $3, $4, 'reto') RETURNING id",
      [idUsuario, emocion, diseno, iconos],
    );
    const unida = await cliente.query(
      `INSERT INTO connect_retos_participaciones (id_usuario, id_reto, id_publicacion) VALUES ($1, $2, $3)
       ON CONFLICT (id_usuario, id_reto) DO NOTHING`,
      [idUsuario, idReto, publicacion.id],
    );
    if (unida.rowCount === 0) { await cliente.query('ROLLBACK'); return null; }
    await cliente.query(
      'INSERT INTO kpopis_movimientos (id_usuario, cantidad, clave) VALUES ($1, $2, $3) ON CONFLICT ON CONSTRAINT kpopis_movimientos_clave_unica DO NOTHING',
      [idUsuario, kpopis, `connect-reto:${idReto}`],
    );
    await cliente.query('COMMIT');
    return { id: publicacion.id };
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    cliente.release();
  }
}

// La participación de la cuenta en un reto de Connect: { id_publicacion (o null si se borró),
// completado_en }, o null si no ha participado.
export async function leerParticipacion({ idUsuario, idReto }) {
  const { rows } = await consulta(
    'SELECT id_publicacion, completado_en FROM connect_retos_participaciones WHERE id_usuario = $1 AND id_reto = $2',
    [idUsuario, idReto],
  );
  return rows[0] ?? null;
}

// «diseno»: la copia del avatar o del sello (o null); «iconos»: los ids del mensaje, en orden;
// «tipoMensaje»: qué es el mensaje (D084), o null si no hay mensaje.
export async function crearPublicacion({ idUsuario, emocion, diseno = null, iconos = [], tipoMensaje = null }) {
  const { rows } = await consulta(
    'INSERT INTO publicaciones (id_usuario, emocion, diseno, iconos, tipo_mensaje) VALUES ($1, $2, $3, $4, $5) RETURNING id, creado_en',
    [idUsuario, emocion, diseno, iconos, tipoMensaje],
  );
  return rows[0];
}

// Las últimas publicaciones del muro, de todos los fans. Para cada una: el alias de quien publica
// (nunca su usuario, D020), si es de quien mira, el total de cada tipo de reacción y las que ha
// dado quien mira.
// Desde D097 (E0113), sin cambiar la base de datos:
// - tipo (opcional, ya validado con el catálogo): solo los mensajes de ese tipo (columna tipo_mensaje,
//   migración 012). «mensaje» incluye los de antes con iconos y sin tipo guardado, que se ven así;
// - antes (opcional, el id de una publicación): las que van después de ella en el muro («Ver más»),
//   con el mismo orden de siempre (fecha y, a igual fecha, id).
// Las condiciones se escriben con texto fijo; los valores van siempre como parámetros.
export async function listarMuro({ idUsuario, limite = 50, tipo = null, antes = null }) {
  const parametros = [idUsuario, limite];
  const condiciones = [];
  // «reto» (desde E0115, «Retos del fan»): solo las publicaciones unidas de verdad a un reto de Connect
  // (migración 013); un «Reto» de antes, sin esa unión, no sale aquí (sigue en «Todo»).
  if (tipo === 'reto') {
    condiciones.push('EXISTS (SELECT 1 FROM connect_retos_participaciones rp WHERE rp.id_publicacion = p.id)');
  } else if (tipo) {
    parametros.push(tipo);
    const n = parametros.length;
    condiciones.push(tipo === 'mensaje'
      ? `(p.tipo_mensaje = $${n} OR (p.tipo_mensaje IS NULL AND cardinality(p.iconos) > 0))`
      : `p.tipo_mensaje = $${n}`);
  }
  if (antes) {
    parametros.push(antes);
    condiciones.push(`(p.creado_en, p.id) < (SELECT r.creado_en, r.id FROM publicaciones r WHERE r.id = $${parametros.length})`);
  }
  const donde = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const { rows } = await consulta(
    `SELECT p.id, p.emocion, p.diseno, p.iconos, p.tipo_mensaje, p.creado_en, u.alias,
            (p.id_usuario = $1) AS es_mia,
            COALESCE((SELECT json_object_agg(t.tipo, t.n)
                        FROM (SELECT tipo, count(*)::int AS n FROM reacciones r
                               WHERE r.id_publicacion = p.id GROUP BY tipo) t), '{}'::json) AS totales,
            COALESCE((SELECT json_object_agg(t.tipo, t.n)
                        FROM (SELECT tipo, count(*)::int AS n FROM reacciones r
                               WHERE r.id_publicacion = p.id AND r.id_usuario = $1 GROUP BY tipo) t), '{}'::json) AS mias
       FROM publicaciones p
       JOIN usuarios u ON u.id = p.id_usuario
      ${donde}
      ORDER BY p.creado_en DESC, p.id DESC
      LIMIT $2`,
    parametros,
  );
  return rows;
}

// Las reacciones de una publicación: el total de cada tipo y las que ha dado quien mira.
export async function reaccionesDe({ idPublicacion, idUsuario }) {
  const { rows } = await consulta(
    `SELECT COALESCE(json_object_agg(tipo, total) FILTER (WHERE total > 0), '{}'::json) AS totales,
            COALESCE(json_object_agg(tipo, mias) FILTER (WHERE mias > 0), '{}'::json) AS mias
       FROM (SELECT tipo, count(*)::int AS total, count(*) FILTER (WHERE id_usuario = $2)::int AS mias
               FROM reacciones WHERE id_publicacion = $1 GROUP BY tipo) t`,
    [idPublicacion, idUsuario],
  );
  return rows[0];
}

export async function existePublicacion(id) {
  const { rowCount } = await consulta('SELECT 1 FROM publicaciones WHERE id = $1', [id]);
  return rowCount === 1;
}

// Suma una reacción si quien reacciona no ha llegado al tope de ese tipo en esa publicación.
// Devuelve 'sumada', 'tope', o null si la publicación no existe.
// (Dos pulsaciones exactamente a la vez podrían pasar el tope en una; para el muro no importa.)
export async function sumarReaccion({ idPublicacion, idUsuario, tipo, maximo }) {
  const { rows } = await consulta(
    `WITH pub AS (SELECT id FROM publicaciones WHERE id = $1),
          dadas AS (SELECT count(*)::int AS n FROM reacciones
                     WHERE id_publicacion = $1 AND id_usuario = $2 AND tipo = $3),
          nueva AS (INSERT INTO reacciones (id_publicacion, id_usuario, tipo)
                    SELECT pub.id, $2, $3 FROM pub, dadas WHERE dadas.n < $4
                    RETURNING id)
     SELECT (SELECT count(*) FROM pub)::int AS existe, (SELECT count(*) FROM nueva)::int AS sumada`,
    [idPublicacion, idUsuario, tipo, maximo],
  );
  const { existe, sumada } = rows[0];
  if (!existe) return null;
  return sumada ? 'sumada' : 'tope';
}

// Quita reacciones de quien lo pide, nunca las de otra cuenta: la última que dio en esa
// publicación, o todas las suyas. Devuelve cuántas ha quitado, o null si la publicación no existe.
export async function quitarReacciones({ idPublicacion, idUsuario, todas }) {
  if (!(await existePublicacion(idPublicacion))) return null;
  const sql = todas
    ? 'DELETE FROM reacciones WHERE id_publicacion = $1 AND id_usuario = $2'
    : `DELETE FROM reacciones WHERE id = (
         SELECT id FROM reacciones WHERE id_publicacion = $1 AND id_usuario = $2
          ORDER BY creado_en DESC, id DESC LIMIT 1)`;
  const { rowCount } = await consulta(sql, [idPublicacion, idUsuario]);
  return rowCount;
}

// Borra la publicación solo si es de quien lo pide (sus reacciones se borran con ella).
// Devuelve true si la ha borrado; false si no existe o es de otra cuenta.
export async function eliminarPublicacion({ id, idUsuario }) {
  const { rowCount } = await consulta('DELETE FROM publicaciones WHERE id = $1 AND id_usuario = $2', [id, idUsuario]);
  return rowCount === 1;
}
