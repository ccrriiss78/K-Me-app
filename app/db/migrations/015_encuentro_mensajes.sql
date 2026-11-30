-- «Luces que nos unen» ampliado (D118, encargo de la autora del 29/11): mensajes de iconos sobre una
-- actuación del encuentro y las reacciones de otros fans. Tablas NUEVAS: no toca las aportaciones, las
-- metas ni los tesoros (migración 014), ni el muro de Connect (004 y 008).
-- - id_encuentro e id_actuacion: los ids estables de los catálogos (src/catalogos/encuentros.js y
--   actuaciones.js); el servidor comprueba que existen. El mensaje guarda la actuación de cuando se
--   publicó: cambiar después de vídeo no la cambia.
-- - iconos: de 1 a 5 ids del catálogo de iconos de Connect (ICONOS_MENSAJE), sin texto libre.
-- - Las reacciones siguen las reglas de Connect: cada fila es una pulsación, hasta 10 de cada tipo por
--   persona y mensaje, y se quitan aparte (la última o todas las tuyas).
-- Borrar un mensaje borra sus reacciones; borrar una cuenta, sus mensajes y sus reacciones.

CREATE TABLE IF NOT EXISTS encuentro_mensajes (
  id            BIGSERIAL   PRIMARY KEY,
  id_usuario    BIGINT      NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  id_encuentro  VARCHAR(40) NOT NULL,
  id_actuacion  VARCHAR(60) NOT NULL,
  iconos        TEXT[]      NOT NULL,
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT encuentro_mensajes_iconos CHECK (cardinality(iconos) BETWEEN 1 AND 5)
);
CREATE INDEX IF NOT EXISTS encuentro_mensajes_muro ON encuentro_mensajes (id_encuentro, creado_en DESC, id DESC);
CREATE INDEX IF NOT EXISTS encuentro_mensajes_actuacion ON encuentro_mensajes (id_encuentro, id_actuacion, creado_en DESC, id DESC);
-- Para los límites de publicación (por cuenta y encuentro, en el último rato).
CREATE INDEX IF NOT EXISTS encuentro_mensajes_usuario ON encuentro_mensajes (id_usuario, id_encuentro, creado_en DESC);

CREATE TABLE IF NOT EXISTS encuentro_mensaje_reacciones (
  id          BIGSERIAL   PRIMARY KEY,
  id_mensaje  BIGINT      NOT NULL REFERENCES encuentro_mensajes(id) ON DELETE CASCADE,
  id_usuario  BIGINT      NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo        VARCHAR(30) NOT NULL,
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS encuentro_mensaje_reacciones_mensaje ON encuentro_mensaje_reacciones (id_mensaje, id_usuario, tipo);
CREATE INDEX IF NOT EXISTS encuentro_mensaje_reacciones_usuario ON encuentro_mensaje_reacciones (id_usuario);
