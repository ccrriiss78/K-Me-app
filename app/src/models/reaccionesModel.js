// MODELO de las reacciones, el mismo para los dos muros (D118): el de Connect (publicaciones) y la
// conversación de «Luces que nos unen» (mensajes del encuentro). Las reglas de Connect (D038), una sola vez:
// - cada fila es una pulsación; hasta «maximo» de cada tipo por persona y publicación;
// - se quitan aparte: la última que diste o todas las tuyas, nunca las de otra cuenta.
// Los nombres de tabla y columna salen de esta lista fija (nunca de la petición); los valores, siempre como
// parámetros ($1...).

import { consulta } from '../config/db.js';

const MUROS = Object.freeze({
  connect: Object.freeze({ padre: 'publicaciones', tabla: 'reacciones', clave: 'id_publicacion' }),
  encuentro: Object.freeze({ padre: 'encuentro_mensajes', tabla: 'encuentro_mensaje_reacciones', clave: 'id_mensaje' }),
});

function muroDe(nombre) {
  const m = MUROS[nombre];
  if (!m) throw new Error(`Muro de reacciones desconocido: ${nombre}`);
  return m;
}

export async function existe({ muro, id }) {
  const { padre } = muroDe(muro);
  const { rowCount } = await consulta(`SELECT 1 FROM ${padre} WHERE id = $1`, [id]);
  return rowCount === 1;
}

// El total de cada tipo y las que ha dado quien mira.
export async function reaccionesDe({ muro, id, idUsuario }) {
  const { tabla, clave } = muroDe(muro);
  const { rows } = await consulta(
    `SELECT COALESCE(json_object_agg(tipo, total) FILTER (WHERE total > 0), '{}'::json) AS totales,
            COALESCE(json_object_agg(tipo, mias) FILTER (WHERE mias > 0), '{}'::json) AS mias
       FROM (SELECT tipo, count(*)::int AS total, count(*) FILTER (WHERE id_usuario = $2)::int AS mias
               FROM ${tabla} WHERE ${clave} = $1 GROUP BY tipo) t`,
    [id, idUsuario],
  );
  return rows[0];
}

// Las reacciones que OTRAS personas han dado al contenido propio (D158, los avisos): de cada contenido de la
// cuenta, el número de la última reacción ajena (los números solo crecen), y la última de todas. Las propias
// no cuentan; las retiradas ya no están. En el encuentro, solo sus mensajes («idEncuentro»).
export async function recibidas({ muro, idUsuario, idEncuentro = null }) {
  const { padre, tabla, clave } = muroDe(muro);
  const parametros = [idUsuario];
  let condicion = '';
  if (muro === 'encuentro') {
    parametros.push(idEncuentro);
    condicion = 'AND p.id_encuentro = $2';
  }
  const { rows } = await consulta(
    `SELECT p.id::text AS id, max(r.id)::text AS ultima
       FROM ${tabla} r JOIN ${padre} p ON p.id = r.${clave}
      WHERE p.id_usuario = $1 AND r.id_usuario <> $1 ${condicion}
      GROUP BY p.id`,
    parametros,
  );
  const por = Object.fromEntries(rows.map((f) => [f.id, Number(f.ultima)]));
  return { ultima: rows.reduce((m, f) => Math.max(m, Number(f.ultima)), 0), por };
}

// Suma una reacción si quien reacciona no ha llegado al tope de ese tipo. Devuelve 'sumada', 'tope', o
// null si la publicación no existe. (Dos pulsaciones exactamente a la vez podrían pasar el tope en una;
// para un muro no importa.)
export async function sumarReaccion({ muro, id, idUsuario, tipo, maximo }) {
  const { padre, tabla, clave } = muroDe(muro);
  const { rows } = await consulta(
    `WITH pub AS (SELECT id FROM ${padre} WHERE id = $1),
          dadas AS (SELECT count(*)::int AS n FROM ${tabla}
                     WHERE ${clave} = $1 AND id_usuario = $2 AND tipo = $3),
          nueva AS (INSERT INTO ${tabla} (${clave}, id_usuario, tipo)
                    SELECT pub.id, $2, $3 FROM pub, dadas WHERE dadas.n < $4
                    RETURNING id)
     SELECT (SELECT count(*) FROM pub)::int AS existe, (SELECT count(*) FROM nueva)::int AS sumada`,
    [id, idUsuario, tipo, maximo],
  );
  const { existe: hay, sumada } = rows[0];
  if (!hay) return null;
  return sumada ? 'sumada' : 'tope';
}

// Quita reacciones de quien lo pide: la última que dio ahí, o todas las suyas. Devuelve cuántas ha quitado,
// o null si la publicación no existe.
export async function quitarReacciones({ muro, id, idUsuario, todas }) {
  const { tabla, clave } = muroDe(muro);
  if (!(await existe({ muro, id }))) return null;
  const sql = todas
    ? `DELETE FROM ${tabla} WHERE ${clave} = $1 AND id_usuario = $2`
    : `DELETE FROM ${tabla} WHERE id = (
         SELECT id FROM ${tabla} WHERE ${clave} = $1 AND id_usuario = $2
          ORDER BY creado_en DESC, id DESC LIMIT 1)`;
  const { rowCount } = await consulta(sql, [id, idUsuario]);
  return rowCount;
}
