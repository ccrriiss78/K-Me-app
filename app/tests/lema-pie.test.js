import { test } from 'node:test';
import assert from 'node:assert/strict';
import ejs from 'ejs';
import { fileURLToPath } from 'node:url';

const pintar = (vista, datos) => ejs.renderFile(fileURLToPath(new URL(`../src/views/${vista}.ejs`, import.meta.url)), datos);
const base = { titulo: 'Mi K-ME', aliasSesion: 'fan_prueba', csrfToken: 'ficticio', seccionActual: 'mi-kme' };

test('Mi K-ME muestra el lema una vez, con el tratamiento de marca y sin cursiva pequeña', async () => {
  const html = await pintar('mi-kme', {
    ...base, perfil: { avatar: null, sello: null },
    recompensas: { saldo: 0, iconoKpopi: '/img/kpopi.svg', movimientos: [], tesoros: [] },
    tuDecides: { propuestas: [], miVoto: null, total: 0 },
  });
  const pie = /<footer\b[^>]*>([\s\S]*?)<\/footer>/.exec(html)?.[1] ?? '';
  assert.match(pie, /class="lema-marca lema-marca--pie"/);
  assert.match(pie, /Sin <strong>fan<\/strong> no hay <strong>idol<\/strong>\./);
  assert.doesNotMatch(pie, /<em>/);
  assert.equal((html.replace(/<[^>]+>/g, '').match(/Sin fan no hay idol\./g) ?? []).length, 1);
});

test('Crear cuenta mantiene el lema junto al logo y no lo repite en el pie', async () => {
  const pie = await pintar('_pie', { paginaDeEntrada: true, aliasSesion: null });
  assert.doesNotMatch(pie, /<footer|Sin fan no hay idol/);
});

test('El pie compartido muestra el mismo lema en Studios, Connect y Hangul, incluso sin sesión', async () => {
  for (const aliasSesion of ['fan_prueba', null]) {
    const html = await pintar('_pie', { aliasSesion });
    assert.match(html, /<footer class="pie pie--marca">/);
    assert.match(html, /class="lema-marca lema-marca--pie"/);
    assert.doesNotMatch(html, /<em>|cuentas ficticias/);
  }
});

test('Entrar conserva su franja sobre la fotografía y el lema no se duplica', async () => {
  const html = await pintar('_pie', { paginaDeEntrada: true, aliasSesion: null, lemaAlPie: true });
  assert.match(html, /<footer class="pie pie--acceso">/);
  assert.equal((html.match(/lema-marca--pie/g) ?? []).length, 1);
});
