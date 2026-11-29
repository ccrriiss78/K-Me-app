-- 013 · El reto de Connect (E0115): la constancia de que una cuenta participó en un reto, unida a la
-- publicación con la que participó.
-- - Una fila por cuenta y reto (clave primaria): participar dos veces, ni con dos peticiones a la vez.
-- - id_publicacion se vacía si se borra la publicación (ON DELETE SET NULL): la constancia de que se
--   completó sigue, y la recompensa (kpopis_movimientos, clave «connect-reto:<id>») no se repite.
-- - El id del reto viene del catálogo (src/catalogos/connect.js), como los retos de Mi escenario.
-- No borra ni cambia nada de lo que ya hay.

CREATE TABLE IF NOT EXISTS connect_retos_participaciones (
  id_usuario     BIGINT      NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  id_reto        VARCHAR(40) NOT NULL,
  id_publicacion BIGINT      NULL REFERENCES publicaciones(id) ON DELETE SET NULL,
  completado_en  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (id_usuario, id_reto)
);

-- Para el filtro «Retos del fan» del muro (las publicaciones unidas a un reto).
CREATE INDEX IF NOT EXISTS connect_retos_participaciones_publicacion ON connect_retos_participaciones (id_publicacion);
