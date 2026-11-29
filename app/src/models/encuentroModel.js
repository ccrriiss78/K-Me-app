// MODELO de los encuentros de Mi escenario (E0115): solo habla con la base de datos. Todas las consultas
// usan parámetros ($1...). Quién aporta o recoge llega siempre de la sesión (idUsuario).

import { consulta, obtenerPool } from '../config/db.js';

// Apunta una aportación. La clave primaria (cuenta, encuentro, acción) hace que cada acción cuente una
// sola vez, también con dos peticiones a la vez. Devuelve true si se apuntó, false si ya estaba.
export async function aportar({ idUsuario, idEncuentro, accion }) {
  const { rowCount } = await consulta(
    `INSERT INTO encuentro_aportaciones (id_usuario, id_encuentro, accion) VALUES ($1, $2, $3)
     ON CONFLICT (id_usuario, id_encuentro, accion) DO NOTHING`,
    [idUsuario, idEncuentro, accion],
  );
  return rowCount === 1;
}

// El estado compartido de un encuentro: el total de aportaciones y los fans que han aportado (su id, para
// dibujar su diseño en el servidor, y su alias público), por orden de llegada, con sus acciones.
export async function estado({ idEncuentro }) {
  const { rows } = await consulta(
    `SELECT a.id_usuario, u.alias, array_agg(a.accion ORDER BY a.creado_en) AS acciones, min(a.creado_en) AS desde
       FROM encuentro_aportaciones a
       JOIN usuarios u ON u.id = a.id_usuario
      WHERE a.id_encuentro = $1
      GROUP BY a.id_usuario, u.alias
      ORDER BY desde, a.id_usuario`,
    [idEncuentro],
  );
  return { aportaciones: rows.reduce((n, f) => n + f.acciones.length, 0), fans: rows };
}

// ¿Tiene la cuenta ese tesoro? (Una vez recogido, el premio está en tesoros_usuario.)
export async function tieneTesoro({ idUsuario, idTesoro }) {
  const { rowCount } = await consulta('SELECT 1 FROM tesoros_usuario WHERE id_usuario = $1 AND id_tesoro = $2', [idUsuario, idTesoro]);
  return rowCount === 1;
}

// Recoge el premio en una transacción: vuelve a comprobar dentro que se ha llegado a la meta y que la
// cuenta ha aportado, y lo apunta en tesoros_usuario (su clave primaria impide recogerlo dos veces, también
// con dos peticiones a la vez). Devuelve 'recogido', 'ya' (ya lo tenía) o 'no' (no tiene derecho).
export async function recoger({ idUsuario, idEncuentro, meta, idTesoro }) {
  const cliente = await obtenerPool().connect();
  try {
    await cliente.query('BEGIN');
    const { rows: [cuenta] } = await cliente.query(
      `SELECT count(*)::int AS total, count(*) FILTER (WHERE id_usuario = $2)::int AS mias
         FROM encuentro_aportaciones WHERE id_encuentro = $1`,
      [idEncuentro, idUsuario],
    );
    if (cuenta.total < meta || cuenta.mias < 1) { await cliente.query('ROLLBACK'); return 'no'; }
    const { rowCount } = await cliente.query(
      `INSERT INTO tesoros_usuario (id_usuario, id_tesoro, origen) VALUES ($1, $2, $3)
       ON CONFLICT (id_usuario, id_tesoro) DO NOTHING`,
      [idUsuario, idTesoro, idEncuentro],
    );
    await cliente.query('COMMIT');
    return rowCount === 1 ? 'recogido' : 'ya';
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    cliente.release();
  }
}
