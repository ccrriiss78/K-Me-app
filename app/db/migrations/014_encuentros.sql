-- 014 · Los encuentros de Mi escenario (E0115): las aportaciones de cada fan a un encuentro colectivo.
-- - Una fila por cuenta, encuentro y acción (clave primaria): cada acción, una sola vez por cuenta y
--   encuentro, también con dos peticiones a la vez. La energía es su recuento (no se guarda aparte).
-- - El premio va en tesoros_usuario (migración 009), con el id del encuentro como origen: su clave
--   primaria (cuenta y tesoro) impide recogerlo dos veces.
-- - El id del encuentro y las acciones vienen del catálogo (src/catalogos/encuentros.js).
-- No borra ni cambia nada de lo que ya hay.

CREATE TABLE IF NOT EXISTS encuentro_aportaciones (
  id_usuario   BIGINT      NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  id_encuentro VARCHAR(40) NOT NULL,
  accion       VARCHAR(20) NOT NULL,
  creado_en    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (id_usuario, id_encuentro, accion)
);

-- Para contar las aportaciones y listar a los fans de un encuentro.
CREATE INDEX IF NOT EXISTS encuentro_aportaciones_encuentro ON encuentro_aportaciones (id_encuentro, creado_en);
