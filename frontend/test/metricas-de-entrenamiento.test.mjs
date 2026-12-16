import assert from 'node:assert/strict';
import { test } from 'node:test';
import { consultarMisMetricas, consultarMetricasDelAlumno, esMetricasDeEntrenamiento } from '../src/entrenamientos/metricas-de-entrenamiento.ts';

const porRepeticiones = {
  ejercicioId: 6, nombre: 'Press de banca', tipoDeMedicion: 'repeticiones', seriesTotales: 4, repeticionesTotales: 36,
  rirPromedio: 1.5, pesoMaximoKg: 22.5, unaRmEstimadaKg: 28.13,
  evolucionDelPeso: [{ fecha: '2026-12-08', pesoMaximoKg: 20 }, { fecha: '2026-12-15', pesoMaximoKg: 22.5 }],
  records: [{ fecha: '2026-12-15', tipo: 'peso', valor: 22.5 }, { fecha: '2026-12-15', tipo: 'unaRm', valor: 28.13 }],
};
const porTiempo = {
  ejercicioId: 7, nombre: 'Plancha', tipoDeMedicion: 'duracion', seriesTotales: 2, repeticionesTotales: null,
  rirPromedio: 3, pesoMaximoKg: null, unaRmEstimadaKg: null, evolucionDelPeso: [], records: [],
};
const metricas = {
  hayDatos: true, seriesTotales: 6, repeticionesTotales: 36, rirPromedio: 2, cumplimientoPorcentaje: 87.5,
  porEjercicio: [porRepeticiones, porTiempo],
  porEntrenamiento: [{ entrenamientoId: 3, fecha: '2026-12-15', rirPromedio: 2 }],
  asistenciaSemanal: [{ semana: '2026-12-14', diasConEntrenamiento: 1, diasDeRutina: 3 }, { semana: '2026-12-07', diasConEntrenamiento: 2, diasDeRutina: null }],
};
const sinDatos = {
  hayDatos: false, seriesTotales: 0, repeticionesTotales: 0, rirPromedio: null, cumplimientoPorcentaje: null,
  porEjercicio: [], porEntrenamiento: [], asistenciaSemanal: [],
};

test('acepta métricas completas y métricas sin datos', () => {
  assert.equal(esMetricasDeEntrenamiento(metricas), true);
  assert.equal(esMetricasDeEntrenamiento(sinDatos), true);
});

test('rechaza claves de más o de menos y tipos inválidos en el resumen', () => {
  for (const invalido of [
    null, [], { ...metricas, extra: 1 }, (({ hayDatos, ...resto }) => resto)(metricas),
    { ...metricas, hayDatos: 'si' }, { ...metricas, seriesTotales: -1 }, { ...metricas, seriesTotales: 1.5 },
    { ...metricas, repeticionesTotales: null }, { ...metricas, rirPromedio: 9 }, { ...metricas, rirPromedio: Number.NaN },
    { ...metricas, cumplimientoPorcentaje: -5 }, { ...metricas, porEjercicio: null },
  ]) assert.equal(esMetricasDeEntrenamiento(invalido), false, JSON.stringify(invalido));
});

test('un ejercicio por tiempo no puede traer peso, 1RM, repeticiones ni récords (RN-20)', () => {
  for (const cambio of [{ repeticionesTotales: 0 }, { pesoMaximoKg: 10 }, { unaRmEstimadaKg: 10 }, { evolucionDelPeso: [{ fecha: '2026-12-15', pesoMaximoKg: 1 }] }, { records: [{ fecha: '2026-12-15', tipo: 'peso', valor: 1 }] }]) {
    assert.equal(esMetricasDeEntrenamiento({ ...metricas, porEjercicio: [{ ...porTiempo, ...cambio }] }), false, JSON.stringify(cambio));
  }
});

test('rechaza ejercicios, evoluciones, récords, entrenamientos y semanas mal formados', () => {
  for (const ejercicio of [
    { ...porRepeticiones, tipoDeMedicion: 'otro' }, { ...porRepeticiones, ejercicioId: 0 }, { ...porRepeticiones, nombre: ' ' },
    { ...porRepeticiones, repeticionesTotales: null }, { ...porRepeticiones, pesoMaximoKg: -1 },
    { ...porRepeticiones, evolucionDelPeso: [{ fecha: '15/12/2026', pesoMaximoKg: 1 }] },
    { ...porRepeticiones, records: [{ fecha: '2026-12-15', tipo: 'rir', valor: 1 }] },
  ]) assert.equal(esMetricasDeEntrenamiento({ ...metricas, porEjercicio: [ejercicio] }), false, JSON.stringify(ejercicio));
  assert.equal(esMetricasDeEntrenamiento({ ...metricas, porEntrenamiento: [{ entrenamientoId: 3, fecha: '2026-02-30', rirPromedio: 2 }] }), false);
  assert.equal(esMetricasDeEntrenamiento({ ...metricas, asistenciaSemanal: [{ semana: '2026-12-14', diasConEntrenamiento: 8, diasDeRutina: 3 }] }), false);
  assert.equal(esMetricasDeEntrenamiento({ ...metricas, asistenciaSemanal: [{ semana: '2026-12-14', diasConEntrenamiento: 1, diasDeRutina: 0 }] }), false);
});

test('consulta las métricas propias con GET y cookies', async t => {
  const simulacro = t.mock.method(globalThis, 'fetch', async () => Response.json(metricas));
  assert.deepEqual(await consultarMisMetricas(t.signal), metricas);
  const [url, opciones] = simulacro.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/mi-planificacion/metricas');
  assert.equal(opciones.method, 'GET'); assert.equal(opciones.credentials, 'include');
});

test('consulta las métricas de un alumno y deniega el acceso con 403 (US-42)', async t => {
  const simulacro = t.mock.method(globalThis, 'fetch', async () => Response.json(sinDatos));
  assert.deepEqual(await consultarMetricasDelAlumno(21, t.signal), sinDatos);
  assert.equal(simulacro.mock.calls[0].arguments[0], 'http://127.0.0.1:3000/usuarios/alumnos/21/metricas');
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'x' }, { status: 403 }));
  await assert.rejects(consultarMetricasDelAlumno(21, t.signal), error => error.estado === 403 && error.message === 'No tenés acceso a las métricas de este alumno.');
  await assert.rejects(consultarMetricasDelAlumno(0, t.signal), error => error.estado === 400);
});

test('rechaza respuestas inválidas y avisa si no hay conexión', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ ...metricas, hayDatos: 1 }));
  await assert.rejects(consultarMisMetricas(t.signal), /respuesta del servidor no es válida/);
  t.mock.method(globalThis, 'fetch', async () => new Response('no es json', { status: 200 }));
  await assert.rejects(consultarMisMetricas(t.signal), /respuesta del servidor no es válida/);
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('sin red'); });
  await assert.rejects(consultarMisMetricas(t.signal), /Revisá la conexión/);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'x' }, { status: 401 }));
  await assert.rejects(consultarMisMetricas(t.signal), error => error.estado === 401 && /sesión venció/.test(error.message));
});
