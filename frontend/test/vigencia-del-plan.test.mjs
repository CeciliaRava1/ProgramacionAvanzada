import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esFechaIso, estaVencido, formatearFecha, hoyComoFecha, validarFechaDeInicio } from '../src/planes/fechas-del-plan.ts';
import { esDiasPorSemana, OPCIONES_DE_DIAS_POR_SEMANA, validarDiasPorSemana } from '../src/planes/dias-por-semana.ts';
import { guardarDiasPorSemana, guardarFechaDeInicio, ErrorDePlanificacion } from '../src/planes/planificacion-del-alumno.ts';
import { crearPlan } from '../src/planes/planes.ts';

const hoy = '2026-12-16';

test('acepta solo fechas YYYY-MM-DD que existen en el calendario', () => {
  for (const valor of ['2026-12-16', '2028-02-29', '2027-01-01']) assert.equal(esFechaIso(valor), true, valor);
  for (const valor of ['2027-02-30', '2027-13-01', '2027-00-10', '2027-1-01', '16/12/2026', '2026-12-16T00:00', '', null, 20261216]) {
    assert.equal(esFechaIso(valor), false, String(valor));
  }
});

test('la fecha de inicio debe ser hoy o futura y válida', () => {
  assert.equal(validarFechaDeInicio('2026-12-16', hoy), null);
  assert.equal(validarFechaDeInicio('2027-03-12', hoy), null);
  assert.equal(validarFechaDeInicio('2026-12-15', hoy), 'La fecha debe ser hoy o una fecha futura.');
  assert.equal(validarFechaDeInicio('2027-02-30', hoy), 'Ingresá una fecha válida.');
  assert.equal(validarFechaDeInicio('', hoy), 'Ingresá una fecha válida.');
});

test('calcula el vencimiento en español y lo compara con hoy', () => {
  assert.equal(formatearFecha('2027-03-12'), '12/03/2027');
  assert.equal(estaVencido(null, hoy), false);
  assert.equal(estaVencido('2026-12-15', hoy), true);
  assert.equal(estaVencido('2026-12-16', hoy), false);
  assert.equal(hoyComoFecha(new Date(2027, 2, 5, 10, 30)), '2027-03-05');
});

test('los días por semana son un entero entre 2 y 6', () => {
  assert.deepEqual([...OPCIONES_DE_DIAS_POR_SEMANA], [2, 3, 4, 5, 6]);
  for (const valor of [2, 3, 4, 5, 6]) assert.equal(esDiasPorSemana(valor), true);
  for (const valor of [0, 1, 7, 2.5, '3', null, undefined, NaN]) {
    assert.equal(esDiasPorSemana(valor), false, String(valor));
    assert.ok(validarDiasPorSemana(valor));
  }
  assert.equal(validarDiasPorSemana(1), 'Elegí entre 2 y 6 días por semana.');
});

test('guarda la fecha de inicio con PUT, cookies y un cuerpo con solo ese dato', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  await guardarFechaDeInicio('2099-01-10', t.signal);
  const [url, opciones] = mock.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/mi-planificacion/fecha-de-inicio');
  assert.equal(opciones.method, 'PUT'); assert.equal(opciones.credentials, 'include');
  assert.deepEqual(JSON.parse(opciones.body), { fechaDeInicio: '2099-01-10' });
});

test('no envía una fecha de inicio inválida o pasada', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  for (const fecha of ['2000-01-01', '2027-02-30', '']) {
    await assert.rejects(guardarFechaDeInicio(fecha, t.signal), (error) => error instanceof ErrorDePlanificacion && error.campos.fechaDeInicio !== undefined);
  }
  assert.equal(mock.mock.callCount(), 0);
});

test('muestra el error de erroresDeCampo junto al campo de la fecha', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ erroresDeCampo: { fechaDeInicio: 'La fecha debe ser hoy o una fecha futura.' } }, { status: 400 }));
  await assert.rejects(guardarFechaDeInicio('2099-01-10', t.signal), (error) => error.estado === 400 && error.campos.fechaDeInicio === 'La fecha debe ser hoy o una fecha futura.' && error.message === error.campos.fechaDeInicio);
});

test('un 400 sin mensaje útil o un 409 no muestran detalles internos', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL privado' }, { status: 400 }));
  await assert.rejects(guardarFechaDeInicio('2099-01-10', t.signal), (error) => error.message === 'Revisá el dato ingresado.' && !error.message.includes('SQL'));
  t.mock.method(globalThis, 'fetch', async () => new Response('HTML', { status: 409 }));
  await assert.rejects(guardarFechaDeInicio('2099-01-10', t.signal), (error) => error.estado === 409 && /Revisá tu plan/.test(error.message));
});

test('guarda los días por semana con PUT y rechaza valores fuera de rango sin enviar', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  await guardarDiasPorSemana(4, t.signal);
  const [url, opciones] = mock.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/mi-planificacion/dias-por-semana');
  assert.equal(opciones.method, 'PUT'); assert.deepEqual(JSON.parse(opciones.body), { diasPorSemana: 4 });
  for (const dias of [1, 7, 2.5]) await assert.rejects(guardarDiasPorSemana(dias, t.signal), (error) => error.campos.diasPorSemana !== undefined);
  assert.equal(mock.mock.callCount(), 1);
});

test('traduce el 400 de días por semana y distingue fallos de red y respuestas no válidas', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ erroresDeCampo: { diasPorSemana: 'Elegí entre 2 y 6 días por semana.' } }, { status: 400 }));
  await assert.rejects(guardarDiasPorSemana(3, t.signal), (error) => error.campos.diasPorSemana === 'Elegí entre 2 y 6 días por semana.');
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Sin red'); });
  await assert.rejects(guardarDiasPorSemana(3, t.signal), /No se pudo confirmar el cambio/);
  t.mock.method(globalThis, 'fetch', async () => Response.json({}, { status: 200 }));
  await assert.rejects(guardarDiasPorSemana(3, t.signal), /no es válida/);
});

test('el entrenador recibe el mensaje de plan vigente al crear un plan con otro vigente', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'El alumno ya tiene un plan vigente.' }, { status: 409 }));
  await assert.rejects(crearPlan(2, { nombre: 'Plan nuevo', objetivo: 'Salud' }, t.signal), (error) => error.estado === 409 && error.message === 'El alumno ya tiene un plan vigente.');
});

test('con entrenamientos registrados, el 409 de la fecha de inicio se muestra junto al campo', async (t) => {
  const mensaje = 'Ya registraste entrenamientos: la fecha de inicio no se puede cambiar.';
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: mensaje }, { status: 409 }));
  await assert.rejects(guardarFechaDeInicio('2099-01-10', t.signal), (error) => error.estado === 409 && error.message === mensaje && error.campos.fechaDeInicio === mensaje);
});
