import { ICONOS_MENSAJE, GRUPOS_ICONOS, REACCIONES } from './connect.js';

// Organización visual de la sala; los ids y las reglas siguen en el catálogo compartido.
export function catalogoIconosActuacion() {
  const destacados = [
    'reaccion-corazon', 'reaccion-aplauso', 'reaccion-lightstick', 'reaccion-fuego',
    'cara-emocion', 'cara-lagrimas', 'cara-energia', 'reaccion-fanchant',
    'kpop-nota', 'plan-auriculares', 'plan-baile', 'kpop-microfono',
    'kpop-corazon-dedos', 'reaccion-brillas', 'gesto-animo', 'simbolo-bucle',
  ];
  const elegidos = new Set(destacados);
  const porId = new Map(ICONOS_MENSAJE.map(i => [i.id, i]));
  const iconos = [
    ...destacados.map(id => ({ ...porId.get(id), grupo: 'actuacion' })),
    ...ICONOS_MENSAJE.filter(i => !elegidos.has(i.id)).map(i => ({ ...i })),
  ];
  const grupos = ['kpop', 'emociones', 'reacciones', 'celebrar', 'gestos', 'planes', 'simbolos'];
  const ordenReacciones = [
    'corazon', 'aplauso', 'lightstick', 'fuego', 'fanchant', 'emocion', 'brillas', 'minicorazon',
    'llorar', 'sorpresa', 'abrazo', 'corona', 'flores', 'risa', 'tristeza',
  ];
  return {
    iconos,
    gruposIconos: [
      { id: 'actuacion', texto: 'Esta actuación' },
      ...grupos.map(id => GRUPOS_ICONOS.find(g => g.id === id)).filter(g => iconos.some(i => i.grupo === g.id)),
    ],
    // Los tipos futuros del catálogo compartido también deben seguir disponibles.
    ordenReacciones: [...ordenReacciones, ...REACCIONES.filter(r => !ordenReacciones.includes(r.id)).map(r => r.id)],
    reaccionesDestacadas: ordenReacciones.slice(0, 8),
  };
}
