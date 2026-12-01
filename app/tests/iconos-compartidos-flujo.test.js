import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const configurado = ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
  .every(k => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));

test('Los dibujos compartidos se guardan en ambos muros, conservando recuentos, tope y las reacciones de otra cuenta', { skip: !configurado && 'falta configuración local' }, async t => {
  const { consulta, cerrarPool } = await import('../src/config/db.js');
  const { crearCuenta } = await import('../src/services/authService.js');
  const connect = await import('../src/services/connectService.js');
  const sala = await import('../src/services/conversacionService.js');
  const sufijo = crypto.randomBytes(4).toString('hex');
  const cuentas = ['a', 'b'].map(l => ({ usuario: `test_${sufijo}_ic${l}`, alias: `fan_${sufijo}_ic${l}` }));
  const password = 'Prueba-' + crypto.randomBytes(8).toString('hex');
  try {
    for (const c of cuentas) c.id = (await crearCuenta({ ...c, password })).id;
    const [a, b] = cuentas;
    const publicacion = await connect.publicar({ idUsuario: a.id, emocion: 'emocion', iconos: ['cara-emocion', 'plan-baile'] });
    const mensaje = await sala.publicar({ idUsuario: a.id, id: 'luces-que-nos-unen-001', actuacion: 'bts-dynamite', iconos: ['cara-emocion', 'plan-baile'] });
    for (const [nombre, servicio, destino] of [
      ['Connect', connect, { idPublicacion: String(publicacion.id) }],
      ['Luces que nos unen', sala, { id: 'luces-que-nos-unen-001', idMensaje: String(mensaje.id) }],
    ]) await t.test(nombre, async () => {
      const reaccionar = (idUsuario, tipo) => servicio.reaccionar({ ...destino, idUsuario, tipo });
      const estado = idUsuario => servicio.estadoReacciones({ ...destino, idUsuario });
      await reaccionar(a.id, 'corazon');
      for (const tipo of ['corazon', 'cara-emocion', 'kpop-nota', 'plan-baile', 'simbolo-bucle']) {
        await reaccionar(b.id, tipo);
        const r = (await estado(b.id)).reacciones.find(r => r.id === tipo);
        assert.equal(r.mias, 1);
        assert.equal(r.total, tipo === 'corazon' ? 2 : 1);
      }
      for (let n = 0; n < 10; n++) await reaccionar(b.id, 'plan-baile');
      const limite = (await estado(b.id)).reacciones.find(r => r.id === 'plan-baile');
      assert.equal(limite.total, 10);
      assert.equal(limite.mias, 10);
      assert.equal(limite.completa, true);
      await servicio.quitarReacciones({ ...destino, idUsuario: b.id, que: 'todas' });
      assert.equal((await estado(b.id)).totalMias, 0);
      const ajena = (await estado(a.id)).reacciones.find(r => r.id === 'corazon');
      assert.equal(ajena.total, 1);
      assert.equal(ajena.mias, 1);
    });
  } finally {
    try { await consulta('DELETE FROM usuarios WHERE usuario = ANY($1)', [cuentas.map(c => c.usuario)]); }
    finally { await cerrarPool(); }
  }
});
