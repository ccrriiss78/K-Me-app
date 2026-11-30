-- «K-ME · TÚ DECIDES» (D120, encargo de la autora del 29/11): entra K-ME PRINT · Compra integrada
-- («kme-print», un id nuevo) y sale FAN EVENTS (los encuentros ya existen en Mi escenario).
-- La transición más sencilla que conserva los datos y su significado:
-- 1. Los votos de FAN EVENTS se guardan, tal cual (cuenta, propuesta y fecha), en una tabla aparte de
--    votos retirados. Nunca se convierten en votos por otra propuesta.
-- 2. Se quitan de la votación activa: votos_tu_decides solo guarda votos por propuestas activas (sigue
--    siendo un voto por cuenta), así que no cuentan en el total ni en los porcentajes. Quien votó FAN
--    EVENTS se queda sin voto activo y puede elegir otra; su voto antiguo sigue en la tabla de retirados.
-- 3. La comprobación de la base de datos admite las tres propuestas activas.
-- Al borrar una cuenta se borran también sus votos retirados.

CREATE TABLE IF NOT EXISTS votos_tu_decides_retirados (
  id_usuario  BIGINT      NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  propuesta   VARCHAR(30) NOT NULL,
  votado_en   TIMESTAMPTZ NOT NULL,
  retirado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (id_usuario, propuesta)
);

INSERT INTO votos_tu_decides_retirados (id_usuario, propuesta, votado_en)
  SELECT id_usuario, propuesta, votado_en FROM votos_tu_decides WHERE propuesta = 'fan-events'
  ON CONFLICT (id_usuario, propuesta) DO NOTHING;

DELETE FROM votos_tu_decides WHERE propuesta = 'fan-events';

-- La comprobación de la migración 011 se llama así porque era la de la columna (nombre de PostgreSQL).
ALTER TABLE votos_tu_decides DROP CONSTRAINT IF EXISTS votos_tu_decides_propuesta_check;
ALTER TABLE votos_tu_decides ADD CONSTRAINT votos_tu_decides_propuesta_check
  CHECK (propuesta IN ('exchange', 'my-stage', 'kme-print'));
