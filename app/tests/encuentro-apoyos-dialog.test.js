import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const leer = p => readFile(new URL(p, import.meta.url), 'utf8');

test('Dar apoyo prepara una ventana nativa que reutiliza los apoyos y conserva los avisos y la vuelta del foco', async () => {
  const sala = await leer('../public/js/encuentro-conversacion.js');
  assert.ok(sala.includes('prepararApoyosEmergentes(raiz)'), 'la sala prepara el acceso emergente');
  const script = await leer('../public/js/encuentro-apoyos.js');
  assert.ok(script.includes("createElement('dialog')") && script.includes('.showModal()'));
  assert.ok(script.includes("'aria-labelledby', 'titulo-apoyo'"));
  assert.ok(script.includes('dialogo.append(panel)'), 'traslada el bloque original, sin copiar formularios');
  assert.ok(script.includes("'close'") && script.includes('focus({ preventScroll: true })'));
  assert.ok(script.includes('encuentro-aviso'), 'el aviso de la acción se ve también dentro de la ventana');
  assert.doesNotMatch(script, /innerHTML|outerHTML|cloneNode|fetch\(/, 'solo organiza la presentación');
});

test('La ventana de apoyos se ajusta al ancho y alto disponibles', async () => {
  const css = await leer('../public/css/encuentro-sala.css');
  assert.ok(css.includes('.apoyos-dialogo::backdrop'));
  assert.ok(/\.apoyos-dialogo\s*\{[^}]*max-height:[^}]*overflow-y:\s*auto/s.test(css));
});
