import assert from 'node:assert/strict';
import { test } from 'node:test';
import { consultarAlertas, esAlertaDeVencimiento, esRespuestaDeAlertas } from '../src/alertas/alertas.ts';
import { formatearVencimiento, mensajeDeAlerta } from '../src/alertas/mensaje-de-alerta.ts';

const alerta = {
  id: 2, tipo: 'por_vencer', planId: 5, planNombre: 'Plan de fuerza', vencimiento: '2026-12-23',
  alumno: { id: 9, nombre: 'Ana', apellido: 'Pérez' }, creadaEn: '2026-12-16T03:00:00.000Z',
};
const vencida = { ...alerta, id: 3, tipo: 'vencido', vencimiento: '2026-01-05', creadaEn: '2026-01-05T03:00:00Z' };

test('consulta los avisos con la sesión y admite una lista vacía', async (t) => {
  const simulacion = t.mock.method(globalThis, 'fetch', async () => Response.json({ alertas: [vencida, alerta] }));
  assert.deepEqual(await consultarAlertas(t.signal), [vencida, alerta]);
  const [url, opciones] = simulacion.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/alertas');
  assert.equal(opciones.credentials, 'include');
  t.mock.method(globalThis, 'fetch', async () => Response.json({ alertas: [] }));
  assert.deepEqual(await consultarAlertas(t.signal), []);
});

test('distingue sesión vencida, falta de permisos y fallos del servidor sin filtrar detalles', async (t) => {
  for (const [estado, mensaje] of [[401, /sesión venció/], [403, /No tenés permiso/], [500, /No se pudieron consultar/]]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL interno' }, { status: estado }));
    await assert.rejects(consultarAlertas(t.signal), (error) => mensaje.test(error.message) && !error.message.includes('SQL') && error.estado === estado);
  }
});

test('un error de red o una respuesta que no sea JSON no se presentan como lista vacía', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('HTML'));
  await assert.rejects(consultarAlertas(t.signal), /no es válida/);
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Sin conexión'); });
  await assert.rejects(consultarAlertas(t.signal), /Revisá la conexión/);
});

test('el validador acepta alertas completas de los dos tipos', () => {
  assert.equal(esAlertaDeVencimiento(alerta), true);
  assert.equal(esAlertaDeVencimiento(vencida), true);
  assert.equal(esRespuestaDeAlertas({ alertas: [alerta, vencida] }), true);
});

test('el validador rechaza datos incompletos, tipos incorrectos, fechas inválidas y campos de más', async (t) => {
  const invalidas = [
    null, {}, { ...alerta, id: 0 }, { ...alerta, id: '2' }, { ...alerta, tipo: 'vencida' }, { ...alerta, tipo: undefined },
    { ...alerta, planId: 1.5 }, { ...alerta, planNombre: ' ' }, { ...alerta, vencimiento: '2026-02-30' },
    { ...alerta, vencimiento: '23/12/2026' }, { ...alerta, creadaEn: 'ayer' }, { ...alerta, creadaEn: '2026-12-16' },
    { ...alerta, alumno: null }, { ...alerta, alumno: { id: 9, nombre: 'Ana' } }, { ...alerta, alumno: { ...alerta.alumno, apellido: '' } },
    { ...alerta, alumno: { ...alerta.alumno, correo: 'ana@correo.com' } }, { ...alerta, leida: false },
  ];

  for (const valor of invalidas) {
    assert.equal(esAlertaDeVencimiento(valor), false);
    t.mock.method(globalThis, 'fetch', async () => Response.json({ alertas: [valor] }));
    await assert.rejects(consultarAlertas(t.signal), /respuesta del servidor no es válida/);
  }

  for (const cuerpo of [null, [], [alerta], {}, { alertas: null }, { alertas: alerta }, { alertas: [alerta], total: 1 }, { alertas: [alerta, alerta] }]) {
    assert.equal(esRespuestaDeAlertas(cuerpo), false);
  }
});

test('el mensaje del alumno nombra su plan y le pide renovarlo antes de vencer', () => {
  assert.equal(mensajeDeAlerta(alerta, 'alumno'), 'Tu plan "Plan de fuerza" vence el 23/12/2026. Pedile a tu entrenador que lo renueve.');
  assert.equal(mensajeDeAlerta(vencida, 'alumno'), 'Tu plan "Plan de fuerza" venció el 05/01/2026.');
});

test('el mensaje del entrenador nombra al alumno', () => {
  assert.equal(mensajeDeAlerta(alerta, 'entrenador'), 'El plan de Ana Pérez vence el 23/12/2026.');
  assert.equal(mensajeDeAlerta(vencida, 'entrenador'), 'El plan de Ana Pérez venció el 05/01/2026.');
});

test('la fecha se formatea sin corrimiento por zona horaria', () => {
  assert.equal(formatearVencimiento('2026-01-01'), '01/01/2026');
  assert.equal(formatearVencimiento('2026-12-31'), '31/12/2026');
});
