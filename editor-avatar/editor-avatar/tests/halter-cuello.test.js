import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('El halter abraza ambos lados del cuello y su recorte coincide con el tejido en los tres cuerpos', () => {
  for (const cuerpo of ['delgado','medio','grueso']) {
    const svg=readFileSync(new URL(`../assets/kme/ropa_arriba/top-halter-${cuerpo}.svg`,import.meta.url),'utf8');
    const cuello=svg.match(/data-parte="cuello"[^>]* d="M([\d.]+) 263[^"]* ([\d.]+) 263 /);
    assert.ok(cuello,cuerpo+': cuello de referencia');
    const d=svg.match(/data-parte="prenda-superior" d="([^"]+)"/)?.[1];
    const inicio=d?.match(/^M([\d.]+) ([\d.]+) C[\d.]+ [\d.]+ [\d.]+ [\d.]+ ([\d.]+) ([\d.]+)/);
    assert.ok(inicio,cuerpo+': escote curvo');
    assert.ok(+inicio[1]<=+cuello[1]+.5,cuerpo+': el tirante izquierdo alcanza el cuello, sin quedarse hacia el centro');
    assert.ok(+inicio[3]>=+cuello[2]-.5,cuerpo+': el tirante derecho alcanza el cuello');
    assert.ok(+inicio[2]>=278&&+inicio[2]<290,cuerpo+': el halter se une al cuello por encima del pecho');
    const clip=svg.match(/<clipPath[^>]*><path d="([^"]+)"/)?.[1];
    assert.equal(clip,d,cuerpo+': textura y costuras respetan el nuevo corte');
  }
});
