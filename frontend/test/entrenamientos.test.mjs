import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  registrarEntrenamiento, modificarEntrenamiento, consultarMisEntrenamientos, consultarEntrenamientosDelAlumno,
  esEntrenamiento, leerErroresDeEntrenamiento, MENSAJES_DE_CONFLICTO,
} from '../src/entrenamientos/entrenamientos.ts';

const porRepeticiones = {
  id: 11, ejercicioId: 6, nombre: 'Press de banca', tipoDeMedicion: 'repeticiones',
  prescripcion: { series: 3, repeticiones: 8, duracionEnSegundos: null, pesoKg: null, rir: 2 },
  series: [{ numero: 1, repeticiones: 10, duracionEnSegundos: null, pesoKg: 20, rir: 2 }, { numero: 2, repeticiones: 8, duracionEnSegundos: null, pesoKg: 22.5, rir: 1 }],
};
const porTiempo = {
  id: 12, ejercicioId: 7, nombre: 'Plancha', tipoDeMedicion: 'duracion',
  prescripcion: { series: 2, repeticiones: null, duracionEnSegundos: 30, pesoKg: null, rir: null },
  series: [{ numero: 1, repeticiones: null, duracionEnSegundos: 30, pesoKg: null, rir: 3 }],
};
const entrenamiento = { id: 3, planId: 2, planNombre: 'Plan inicial', dia: 1, fecha: '2026-12-15', ejercicios: [porRepeticiones, porTiempo] };
const cuerpo = { dia: 1, ejercicios: [{ ejercicioDeRutinaId: 7, series: [{ repeticiones: 10, pesoKg: 20, rir: 2 }] }] };

test('registra con POST, cookies y JSON, y espera 201 con un entrenamiento válido', async t => {
  const simulacro = t.mock.method(globalThis, 'fetch', async () => Response.json(entrenamiento, { status: 201 }));
  assert.deepEqual(await registrarEntrenamiento(cuerpo, t.signal), entrenamiento);
  const [url, opciones] = simulacro.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/mi-planificacion/entrenamientos');
  assert.equal(opciones.method, 'POST'); assert.equal(opciones.credentials, 'include');
  assert.equal(opciones.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(opciones.body), cuerpo);
});

test('un 400 conserva los errores por campo con las claves del servidor', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'Datos inválidos', erroresDeCampo: { 'ejercicios.0.series.1.repeticiones': 'Entre 4 y 20.', dia: 'Día inválido.', otro: 'x', 'ejercicios.0.series.0.correo': 'x' } }, { status: 400 }));
  await assert.rejects(registrarEntrenamiento(cuerpo, t.signal), error => error.estado === 400 &&
    JSON.stringify(error.campos) === JSON.stringify({ 'ejercicios.0.series.1.repeticiones': 'Entre 4 y 20.', dia: 'Día inválido.' }));
  assert.deepEqual(leerErroresDeEntrenamiento(null), {});
  assert.deepEqual(leerErroresDeEntrenamiento({ erroresDeCampo: [] }), {});
});

test('un 409 muestra el motivo del servidor solo si es uno de los conocidos (RN-01)', async t => {
  for (const mensaje of MENSAJES_DE_CONFLICTO) {
    t.mock.method(globalThis, 'fetch', async () => Response.json({ message: mensaje }, { status: 409 }));
    await assert.rejects(registrarEntrenamiento(cuerpo, t.signal), error => error.estado === 409 && error.message === mensaje);
  }
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: '<script>' }, { status: 409 }));
  await assert.rejects(registrarEntrenamiento(cuerpo, t.signal), error => error.estado === 409 && error.message === 'No se pudo guardar el entrenamiento con tu plan actual.');
});

test('rechaza un 201 con un entrenamiento inválido y avisa si no hay conexión', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ ...entrenamiento, fecha: '15/12/2026' }, { status: 201 }));
  await assert.rejects(registrarEntrenamiento(cuerpo, t.signal), /respuesta del servidor no es válida/);
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('sin red'); });
  await assert.rejects(registrarEntrenamiento(cuerpo, t.signal), /No se pudo confirmar el guardado/);
});

test('modifica con PUT en la ruta del entrenamiento y traduce 403 y 404 (US-38)', async t => {
  const cambio = { ejercicios: [{ ejercicioDeEntrenamientoId: 11, series: [{ repeticiones: 12, pesoKg: 20, rir: 1 }] }] };
  const simulacro = t.mock.method(globalThis, 'fetch', async () => Response.json(entrenamiento));
  assert.deepEqual(await modificarEntrenamiento(3, cambio, t.signal), entrenamiento);
  const [url, opciones] = simulacro.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/mi-planificacion/entrenamientos/3');
  assert.equal(opciones.method, 'PUT'); assert.deepEqual(JSON.parse(opciones.body), cambio);
  for (const id of [0, -1, 1.5, 4294967296]) await assert.rejects(modificarEntrenamiento(id, cambio, t.signal), error => error.estado === 404);
  assert.equal(simulacro.mock.callCount(), 1);
  for (const [estado, texto] of [[403, /permiso/], [404, /ya no está disponible/]]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'x' }, { status: estado }));
    await assert.rejects(modificarEntrenamiento(3, cambio, t.signal), error => error.estado === estado && texto.test(error.message));
  }
});

test('el historial propio se consulta con GET y valida cada entrenamiento (US-39)', async t => {
  const simulacro = t.mock.method(globalThis, 'fetch', async () => Response.json({ entrenamientos: [entrenamiento] }));
  assert.deepEqual(await consultarMisEntrenamientos(t.signal), [entrenamiento]);
  const [url, opciones] = simulacro.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/mi-planificacion/entrenamientos');
  assert.equal(opciones.method, 'GET'); assert.equal(opciones.body, undefined);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ entrenamientos: [] }));
  assert.deepEqual(await consultarMisEntrenamientos(t.signal), []);
  for (const valor of [null, [], {}, { entrenamientos: null }, { entrenamientos: [entrenamiento], extra: 1 }, { entrenamientos: [{ ...entrenamiento, ejercicios: [] }] }]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json(valor));
    await assert.rejects(consultarMisEntrenamientos(t.signal), /respuesta del servidor no es válida/);
  }
});

test('valida series coherentes con el tipo de medición (RN-11, RN-20)', () => {
  assert.equal(esEntrenamiento(entrenamiento), true);
  const conSerie = (ejercicio, serie) => ({ ...entrenamiento, ejercicios: [{ ...ejercicio, series: [{ ...ejercicio.series[0], ...serie }] }] });
  for (const invalido of [
    conSerie(porRepeticiones, { pesoKg: null }), conSerie(porRepeticiones, { repeticiones: 21 }), conSerie(porRepeticiones, { pesoKg: 300.5 }),
    conSerie(porRepeticiones, { duracionEnSegundos: 30 }), conSerie(porRepeticiones, { rir: 9 }), conSerie(porRepeticiones, { numero: 2 }),
    conSerie(porTiempo, { pesoKg: 10 }), conSerie(porTiempo, { duracionEnSegundos: 61 }), conSerie(porTiempo, { repeticiones: 10 }),
    { ...entrenamiento, ejercicios: [{ ...porTiempo, tipoDeMedicion: 'otro' }] },
    { ...entrenamiento, ejercicios: [{ ...porRepeticiones, series: Array.from({ length: 6 }, (_, i) => ({ ...porRepeticiones.series[0], numero: i + 1 })) }] },
    { ...entrenamiento, fecha: '2026-02-30' }, { ...entrenamiento, dia: 0 }, { ...entrenamiento, id: '3' },
  ]) assert.equal(esEntrenamiento(invalido), false, JSON.stringify(invalido));
});

test('el entrenador consulta los entrenamientos de su alumno y un 403 se informa sin reintentar (US-41)', async t => {
  const simulacro = t.mock.method(globalThis, 'fetch', async () => Response.json({ entrenamientos: [entrenamiento] }));
  assert.deepEqual(await consultarEntrenamientosDelAlumno(21, t.signal), [entrenamiento]);
  assert.equal(simulacro.mock.calls[0].arguments[0], 'http://127.0.0.1:3000/usuarios/alumnos/21/entrenamientos');
  for (const id of [0, 1.5, NaN, 4294967296]) await assert.rejects(consultarEntrenamientosDelAlumno(id, t.signal), error => error.estado === 400);
  assert.equal(simulacro.mock.callCount(), 1);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'x' }, { status: 403 }));
  await assert.rejects(consultarEntrenamientosDelAlumno(21, t.signal), error => error.estado === 403 && error.message === 'No tenés acceso a los entrenamientos de este alumno.');
});
