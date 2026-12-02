-- El código de recuperación de cada cuenta (D149, E0159): lo genera K-ME y se enseña una sola vez.
-- Aquí se guarda SOLO su representación segura (Argon2id), nunca el código en claro.
-- - recuperacion_hash: el hash del código vigente; NULL en las cuentas de antes, que lo configuran en
--   «Gestionar mi cuenta» mientras puedan entrar (no hay recuperación hacia atrás).
-- - recuperacion_version: sube cada vez que el código se usa o se cambia. El permiso de recuperar guarda la
--   versión con la que se validó: si ya no coincide (otro lo usó, o se generó otro), no vale.
-- - recuperacion_creado_en: cuándo se generó el código vigente.
-- No toca los datos que ya existen.

ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS recuperacion_hash      TEXT,
  ADD COLUMN IF NOT EXISTS recuperacion_version   INTEGER     NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS recuperacion_creado_en TIMESTAMPTZ;
