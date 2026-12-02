// MODELO de usuario: solo habla con la base de datos. No sabe nada de HTTP ni de vistas.
// Todas las consultas usan parámetros ($1...) para que el valor nunca se mezcle con el SQL.
// Cada cuenta tiene un usuario (privado, para entrar) y un alias (público). D020.

import { consulta, obtenerPool } from '../config/db.js';

// Formato del usuario y del alias: de 3 a 30 letras, números o guion bajo.
export const NOMBRE_REGEX = /^[A-Za-z0-9_]{3,30}$/;

export async function buscarPorUsuario(usuario) {
  const { rows } = await consulta(
    'SELECT id, usuario, alias, hash_password, creado_en FROM usuarios WHERE lower(usuario) = lower($1)',
    [usuario],
  );
  return rows[0] ?? null;
}

// No devuelve el usuario: lo que se muestra en las páginas es el alias.
export async function buscarPorId(id) {
  const { rows } = await consulta('SELECT id, alias, creado_en FROM usuarios WHERE id = $1', [id]);
  return rows[0] ?? null;
}

// Devuelve la cuenta creada. Si el usuario o el alias ya existen, lanza un error
// con codigo 'USUARIO_DUPLICADO' o 'ALIAS_DUPLICADO'.
// Desde D149, la cuenta nace con el hash de su código de recuperación (en la misma inserción: nunca queda
// una cuenta nueva a medias). Sin hash (la herramienta antigua o una prueba), queda sin recuperación.
export async function crear({ usuario, alias, hashPassword, hashRecuperacion = null }) {
  try {
    const { rows } = await consulta(
      `INSERT INTO usuarios (usuario, alias, hash_password, recuperacion_hash, recuperacion_version, recuperacion_creado_en)
       VALUES ($1, $2, $3, $4::text, CASE WHEN $4::text IS NULL THEN 0 ELSE 1 END, CASE WHEN $4::text IS NULL THEN NULL ELSE now() END)
       RETURNING id, usuario, alias, creado_en`,
      [usuario, alias, hashPassword, hashRecuperacion],
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') { // violación de un índice único en PostgreSQL; err.constraint dice cuál
      const e = err.constraint === 'usuarios_alias_unico'
        ? new Error(`El alias "${alias}" ya lo usa otra cuenta.`)
        : new Error(`El usuario "${usuario}" ya existe.`);
      e.codigo = err.constraint === 'usuarios_alias_unico' ? 'ALIAS_DUPLICADO' : 'USUARIO_DUPLICADO';
      throw e;
    }
    throw err;
  }
}

// ── La recuperación del acceso (D149, E0159) ─────────────────────────────────────────────────────────────
// El alias es único sin distinguir mayúsculas (índice usuarios_alias_unico): encuentra una sola cuenta.
export async function buscarRecuperacionPorAlias(alias) {
  const { rows } = await consulta(
    'SELECT id::text AS id, recuperacion_hash, recuperacion_version FROM usuarios WHERE lower(alias) = lower($1)',
    [alias],
  );
  return rows[0] ?? null;
}

// ¿Tiene la cuenta un código de recuperación? (Las de antes de D149, no hasta que lo generan.)
export async function tieneRecuperacion(id) {
  const { rows } = await consulta('SELECT recuperacion_hash IS NOT NULL AS tiene FROM usuarios WHERE id = $1', [id]);
  return rows[0]?.tiene === true;
}

// El hash de la contraseña de una cuenta, para comprobar la actual (solo con la cuenta de la sesión).
export async function hashPasswordDe(id) {
  const { rows } = await consulta('SELECT hash_password FROM usuarios WHERE id = $1', [id]);
  return rows[0]?.hash_password ?? null;
}

// Gasta el código y guarda el nuevo, de una vez: solo si la versión sigue siendo la que se validó (si otra
// petición lo usó antes, o se generó otro, no cambia nada y devuelve null). Con contraseña nueva, en la misma
// transacción se cambia y se cierran todas las sesiones de la cuenta. Devuelve { usuario, alias }.
export async function consumirRecuperacion({ id, version, nuevoHash, nuevoHashPassword = null }) {
  const cliente = await obtenerPool().connect();
  try {
    await cliente.query('BEGIN');
    const { rows } = await cliente.query(
      `UPDATE usuarios
          SET recuperacion_hash = $3, recuperacion_version = recuperacion_version + 1, recuperacion_creado_en = now(),
              hash_password = COALESCE($4::text, hash_password)
        WHERE id = $1 AND recuperacion_version = $2 AND recuperacion_hash IS NOT NULL
        RETURNING usuario, alias`,
      [id, version, nuevoHash, nuevoHashPassword],
    );
    if (!rows[0]) { await cliente.query('ROLLBACK'); return null; }
    if (nuevoHashPassword) await cliente.query("DELETE FROM sesiones WHERE sess->>'usuarioId' = $1::text", [id]);
    await cliente.query('COMMIT');
    return rows[0];
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    cliente.release();
  }
}

// Un código nuevo desde «Gestionar mi cuenta»: el anterior deja de valer (la versión sube).
export async function renovarRecuperacion({ id, nuevoHash }) {
  await consulta(
    `UPDATE usuarios SET recuperacion_hash = $2, recuperacion_version = recuperacion_version + 1, recuperacion_creado_en = now()
      WHERE id = $1`,
    [id, nuevoHash],
  );
}

// Cambia la contraseña y, en la misma transacción, cierra las demás sesiones de la cuenta (no la de ahora).
export async function cambiarPassword({ id, hashPassword, salvoSid }) {
  const cliente = await obtenerPool().connect();
  try {
    await cliente.query('BEGIN');
    await cliente.query('UPDATE usuarios SET hash_password = $2 WHERE id = $1', [id, hashPassword]);
    await cliente.query("DELETE FROM sesiones WHERE sess->>'usuarioId' = $1::text AND sid <> $2", [id, salvoSid ?? '']);
    await cliente.query('COMMIT');
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    cliente.release();
  }
}
