import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatearTiempoDeDescanso, interpretarTiempoDeDescanso, obtenerErroresDeEjercicioDeRutina, consultarEjerciciosDeRutina, buscarEjercicios, guardarEjercicioDeRutina, eliminarEjercicioDeRutina, resumenDeEjercicioDeRutina } from '../src/planes/ejercicios-de-rutina.ts';
import { CAMPOS_POR_TIPO, LIMITES } from '../src/planes/limites-de-prescripcion.ts';

const context = { alumnoId: 1, planId: 2, rutinaId: 4, diasDeEntrenamiento: 3 };
const ejercicio = { id: 6, nombre: 'Press', parteDelCuerpo: 'pecho', equipamiento: 'barra', musculoObjetivo: 'pectorales', instrucciones: 'Instrucciones.' };
const input = { dia: 2, tipoDeMedicion: 'repeticiones', cantidadDeSeries: 3, repeticionesRecomendadas: 8, duracionRecomendadaEnSegundos: null, pesoRecomendadoKg: 12.5, descansoEnSegundos: 90, rirRecomendado: 2 };
const porTiempo = { dia: 1, tipoDeMedicion: 'duracion', cantidadDeSeries: 3, repeticionesRecomendadas: null, duracionRecomendadaEnSegundos: 30, pesoRecomendadoKg: null, descansoEnSegundos: 90, rirRecomendado: 2 };
const saved = { id: 5, rutinaId: 4, ejercicioId: 6, ejercicio, ...input };
const savedPorTiempo = { id: 5, rutinaId: 4, ejercicioId: 6, ejercicio, ...porTiempo };

test('limites por repeticiones: series 1 a 5, repeticiones 0 a 20, peso 0 a 300 kg, RIR opcional 0 a 8 y descanso 30 s a 5 min', () => {
  assert.deepEqual(CAMPOS_POR_TIPO.repeticiones, ['cantidadDeSeries', 'repeticionesRecomendadas', 'pesoRecomendadoKg', 'rirRecomendado', 'descansoEnSegundos']);
  assert.deepEqual(obtenerErroresDeEjercicioDeRutina(input), {});
  for (const datos of [
    { ...input, cantidadDeSeries: 1, repeticionesRecomendadas: 0, pesoRecomendadoKg: 0, rirRecomendado: 0, descansoEnSegundos: 30 },
    { ...input, cantidadDeSeries: 5, repeticionesRecomendadas: 20, pesoRecomendadoKg: 300, rirRecomendado: 8, descansoEnSegundos: 300 },
    { ...input, pesoRecomendadoKg: null },
    { ...input, rirRecomendado: null },
  ]) assert.deepEqual(obtenerErroresDeEjercicioDeRutina(datos), {});
  for (const [campo, valores] of [
    ['cantidadDeSeries', [0, 6, 1.5, NaN]],
    ['repeticionesRecomendadas', [-1, 21, 8.5, null]],
    ['pesoRecomendadoKg', [-1, 300.01, 12.345, Infinity]],
    ['rirRecomendado', [-1, 9, 1.5]],
    ['descansoEnSegundos', [0, 29, 301, 90.5, null]],
  ]) for (const valor of valores) assert.ok(obtenerErroresDeEjercicioDeRutina({ ...input, [campo]: valor })[campo], `${campo}=${valor}`);
});

test('limites por tiempo: series 1 a 5, duración 5 a 60 s, RIR opcional 0 a 8 y descanso 30 s a 5 min, sin peso', () => {
  assert.deepEqual(CAMPOS_POR_TIPO.duracion, ['cantidadDeSeries', 'duracionRecomendadaEnSegundos', 'rirRecomendado', 'descansoEnSegundos']);
  assert.deepEqual(obtenerErroresDeEjercicioDeRutina(porTiempo), {});
  for (const datos of [
    { ...porTiempo, cantidadDeSeries: 1, duracionRecomendadaEnSegundos: 5, rirRecomendado: 0, descansoEnSegundos: 30 },
    { ...porTiempo, cantidadDeSeries: 5, duracionRecomendadaEnSegundos: 60, rirRecomendado: 8, descansoEnSegundos: 300 },
    { ...porTiempo, rirRecomendado: null },
  ]) assert.deepEqual(obtenerErroresDeEjercicioDeRutina(datos), {});
  for (const [campo, valores] of [
    ['duracionRecomendadaEnSegundos', [4, 61, null, 7.5]],
    ['cantidadDeSeries', [0, 6]],
    ['rirRecomendado', [9, -1]],
    ['descansoEnSegundos', [29, 301, null]],
  ]) for (const valor of valores) assert.ok(obtenerErroresDeEjercicioDeRutina({ ...porTiempo, [campo]: valor })[campo], `${campo}=${valor}`);
  assert.ok(obtenerErroresDeEjercicioDeRutina({ ...porTiempo, pesoRecomendadoKg: 10 }).pesoRecomendadoKg);
  assert.ok(obtenerErroresDeEjercicioDeRutina({ ...porTiempo, repeticionesRecomendadas: 8 }).repeticionesRecomendadas);
  assert.ok(obtenerErroresDeEjercicioDeRutina({ ...input, duracionRecomendadaEnSegundos: 30 }).duracionRecomendadaEnSegundos);
  assert.ok(obtenerErroresDeEjercicioDeRutina({ ...input, tipoDeMedicion: 'otro' }).tipoDeMedicion);
});

test('explica los límites en español con los valores permitidos', () => {
  assert.equal(obtenerErroresDeEjercicioDeRutina({ ...input, cantidadDeSeries: 6 }).cantidadDeSeries, 'Ingresá una cantidad de series entre 1 y 5.');
  assert.equal(obtenerErroresDeEjercicioDeRutina({ ...input, repeticionesRecomendadas: 21 }).repeticionesRecomendadas, 'Ingresá una cantidad de repeticiones entre 0 y 20.');
  assert.equal(obtenerErroresDeEjercicioDeRutina({ ...porTiempo, duracionRecomendadaEnSegundos: 61 }).duracionRecomendadaEnSegundos, 'Ingresá una duración en segundos entre 5 y 60.');
  assert.equal(obtenerErroresDeEjercicioDeRutina({ ...input, descansoEnSegundos: 301 }).descansoEnSegundos, 'Ingresá un descanso entre 0:30 y 5:00.');
  assert.equal(obtenerErroresDeEjercicioDeRutina({ ...input, pesoRecomendadoKg: 301 }).pesoRecomendadoKg, 'Ingresá un peso en kilos, con hasta dos decimales entre 0 y 300.');
});

test('resume la prescripción en español según el tipo de medición', () => {
  assert.equal(resumenDeEjercicioDeRutina(input), '3 × 8 repeticiones · peso 12,5 kg');
  assert.equal(resumenDeEjercicioDeRutina({ ...input, repeticionesRecomendadas: 10, pesoRecomendadoKg: 20 }), '3 × 10 repeticiones · peso 20 kg');
  assert.equal(resumenDeEjercicioDeRutina({ ...input, pesoRecomendadoKg: null }), '3 × 8 repeticiones');
  assert.equal(resumenDeEjercicioDeRutina({ ...input, pesoRecomendadoKg: 0 }), '3 × 8 repeticiones · peso 0 kg');
  assert.equal(resumenDeEjercicioDeRutina(porTiempo), '3 × 30 s');
  assert.equal(resumenDeEjercicioDeRutina({ ...porTiempo, cantidadDeSeries: 1, duracionRecomendadaEnSegundos: 60, rirRecomendado: 0 }), '1 × 60 s');
});

test('convierte minutos y segundos sin aceptar tiempos ambiguos ni segundos fuera de rango', () => {
  for (const seconds of [0, 15, 59, 60, 75, 90, 125, 65535]) assert.equal(interpretarTiempoDeDescanso(formatearTiempoDeDescanso(seconds)), seconds);
  assert.equal(interpretarTiempoDeDescanso(' 1:30 '), 90);
  for (const value of ['', '90', '1:3', '1:60', '-1:30', '1.5:00', '1:30:00', 'Infinity:00', '999999999999999999:00']) assert.ok(Number.isNaN(interpretarTiempoDeDescanso(value)));
  assert.ok(obtenerErroresDeEjercicioDeRutina({ ...input, descansoEnSegundos: interpretarTiempoDeDescanso('1092:16') }).descansoEnSegundos);
});

test('peso es opcional: vacío o cero se guarda y se consulta', async t => {
  for (const datos of [{ ...input, pesoRecomendadoKg: null }, { ...input, pesoRecomendadoKg: 0, rirRecomendado: 0, descansoEnSegundos: 30 }]) {
    assert.deepEqual(obtenerErroresDeEjercicioDeRutina(datos), {});
    const result = { ...saved, ...datos };
    const mock = t.mock.method(globalThis, 'fetch', async () => Response.json(result));
    assert.deepEqual(await guardarEjercicioDeRutina(context, 6, datos, t.signal, 5), result);
    assert.deepEqual(JSON.parse(mock.mock.calls[0].arguments[1].body), datos);
    t.mock.method(globalThis, 'fetch', async () => Response.json([result]));
    assert.deepEqual(await consultarEjerciciosDeRutina(context, t.signal), [result]);
  }
});

test('el RIR es opcional y el descanso obligatorio: un descanso vacío da error de campo y no se guarda', async t => {
  for (const datos of [{ ...input, descansoEnSegundos: null }, { ...porTiempo, descansoEnSegundos: null }]) {
    assert.deepEqual(Object.keys(obtenerErroresDeEjercicioDeRutina(datos)), ['descansoEnSegundos']);
  }
  for (const datos of [{ ...input, rirRecomendado: null }, { ...porTiempo, rirRecomendado: null }]) {
    assert.deepEqual(obtenerErroresDeEjercicioDeRutina(datos), {});
  }
  assert.equal(obtenerErroresDeEjercicioDeRutina({ ...input, descansoEnSegundos: null }).descansoEnSegundos, 'Ingresá un descanso entre 0:30 y 5:00.');
  await assert.rejects(guardarEjercicioDeRutina(context, 6, { ...input, descansoEnSegundos: null }, t.signal, 5), /Revisá las indicaciones/);
  t.mock.method(globalThis, 'fetch', async () => Response.json([{ ...saved, rirRecomendado: null }]));
  assert.equal((await consultarEjerciciosDeRutina(context, t.signal))[0].rirRecomendado, null);
  for (const rirRecomendado of ['2', -1, 1.5]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json([{ ...saved, rirRecomendado }]));
    await assert.rejects(consultarEjerciciosDeRutina(context, t.signal), /no es válida/);
  }
  t.mock.method(globalThis, 'fetch', async () => Response.json({ ...saved, rirRecomendado: 2 }));
  await assert.rejects(guardarEjercicioDeRutina(context, 6, { ...input, rirRecomendado: 3 }, t.signal, 5), error => error.incierto);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ ...saved, pesoRecomendadoKg: 0 }));
  await assert.rejects(guardarEjercicioDeRutina(context, 6, { ...input, pesoRecomendadoKg: null }, t.signal, 5), error => error.incierto);
});

test('consulta catálogo paginado y ejercicios con la sesión sin aceptar datos extras ni prescripciones mezcladas', async t => {
  const page = { elementos: [ejercicio], total: 1, partesDelCuerpo: ['pecho'], equipamientos: ['barra'] };
  let mock = t.mock.method(globalThis, 'fetch', async () => Response.json(page));
  assert.deepEqual(await buscarEjercicios({ q: 'press', parteDelCuerpo: '', equipamiento: '', desde: 0 }, t.signal), page);
  assert.ok(mock.mock.calls[0].arguments[0].includes('ejercicios?q=press'));
  assert.equal(mock.mock.calls[0].arguments[1].credentials, 'include');
  t.mock.method(globalThis, 'fetch', async () => Response.json([saved, savedPorTiempo])); assert.deepEqual(await consultarEjerciciosDeRutina(context, t.signal), [saved, savedPorTiempo]);
  for (const value of [
    [{ ...saved, rutinaId: 8 }], [{ ...saved, ejercicioId: 9 }], [{ ...saved, pesoRecomendadoKg: '12.5' }],
    [{ ...saved, ejercicio: { ...ejercicio, fuente: 'interna' } }],
    [{ ...saved, tipoDeMedicion: 'duracion' }],
    [{ ...savedPorTiempo, repeticionesRecomendadas: 8 }],
    [{ ...savedPorTiempo, duracionRecomendadaEnSegundos: null }],
    [{ ...savedPorTiempo, pesoRecomendadoKg: 10 }],
    [{ ...saved, tipoDeMedicion: 'otro' }],
  ]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json(value)); await assert.rejects(consultarEjerciciosDeRutina(context, t.signal), /no es válida/);
  }
  for (const value of [{ ...page, elementos: [{ ...ejercicio, id: '6' }] }, { ...page, total: -1 }, { ...page, partesDelCuerpo: [1] }, { ...page, privado: true }]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json(value)); await assert.rejects(buscarEjercicios({ q: '', parteDelCuerpo: '', equipamiento: '', desde: 0 }, t.signal), /no es válida/);
  }
});

test('crear y editar envían la medición y solo los campos del tipo elegido, y verifican identidad y resultado', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json(saved, { status: 201 }));
  assert.deepEqual(await guardarEjercicioDeRutina(context, 6, { ...input, entrenadorId: 8 }, t.signal), saved);
  assert.deepEqual(JSON.parse(mock.mock.calls[0].arguments[1].body), { ejercicioId: 6, ...input });
  t.mock.method(globalThis, 'fetch', async (...args) => { assert.ok(args[0].endsWith('/ejercicios/5')); assert.equal(args[1].method, 'PUT'); assert.deepEqual(JSON.parse(args[1].body), input); return Response.json(saved); });
  assert.deepEqual(await guardarEjercicioDeRutina(context, 6, input, t.signal, 5), saved);
  const mockTiempo = t.mock.method(globalThis, 'fetch', async () => Response.json(savedPorTiempo, { status: 201 }));
  assert.deepEqual(await guardarEjercicioDeRutina(context, 6, porTiempo, t.signal), savedPorTiempo);
  assert.deepEqual(JSON.parse(mockTiempo.mock.calls[0].arguments[1].body), { ejercicioId: 6, ...porTiempo });
  await assert.rejects(guardarEjercicioDeRutina(context, 6, { ...porTiempo, pesoRecomendadoKg: 10 }, t.signal), /Revisá las indicaciones/);
  for (const value of [{ ...saved, id: 9 }, { ...saved, ejercicioId: 9 }, { ...saved, cantidadDeSeries: 4 }, { ...saved, rutinaId: 8 }, { ...savedPorTiempo, duracionRecomendadaEnSegundos: 31 }]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json(value)); await assert.rejects(guardarEjercicioDeRutina(context, 6, value.tipoDeMedicion === 'duracion' ? porTiempo : input, t.signal, 5), error => error.incierto && /no es válida/.test(error.message));
  }
});

test('quita un ejercicio con DELETE, exige 204 y no llama a la red con identificadores inválidos', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  await eliminarEjercicioDeRutina(context, 5, t.signal);
  const [url, opciones] = mock.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/alumnos/1/planes/2/rutinas/4/ejercicios/5');
  assert.equal(opciones.method, 'DELETE'); assert.equal(opciones.credentials, 'include'); assert.equal(opciones.body, undefined);
  for (const id of [0, 1.5, NaN, 4294967296]) await assert.rejects(eliminarEjercicioDeRutina(context, id, t.signal));
  assert.equal(mock.mock.callCount(), 1);
  t.mock.method(globalThis, 'fetch', async () => Response.json({}, { status: 200 }));
  await assert.rejects(eliminarEjercicioDeRutina(context, 5, t.signal), error => error.incierto && /no es válida/.test(error.message));
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL privado' }, { status: 404 }));
  await assert.rejects(eliminarEjercicioDeRutina(context, 5, t.signal), error => error.estado === 404 && /ya no está disponible/.test(error.message) && !error.message.includes('SQL'));
  t.mock.method(globalThis, 'fetch', async () => Response.json({}, { status: 500 }));
  await assert.rejects(eliminarEjercicioDeRutina(context, 5, t.signal), error => error.incierto && error.estado === 500);
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('Red'); });
  await assert.rejects(eliminarEjercicioDeRutina(context, 5, t.signal), error => error.incierto && /No se pudo confirmar/.test(error.message));
});

test('no confirma escrituras ante fallos de red o respuesta y distingue los permisos', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('Red'); });
  await assert.rejects(guardarEjercicioDeRutina(context, 6, input, t.signal), error => error.incierto && /No se pudo confirmar/.test(error.message));
  for (const [status, text] of [[400, /Revisá/], [401, /sesión/], [403, /permiso/], [404, /disponible/], [500, /operación/]]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL privado' }, { status }));
    await assert.rejects(consultarEjerciciosDeRutina(context, t.signal), error => error.estado === status && text.test(error.message) && !error.message.includes('SQL'));
  }
  t.mock.method(globalThis, 'fetch', async () => new Response('HTML'));
  await assert.rejects(guardarEjercicioDeRutina(context, 6, input, t.signal), error => error.incierto);
});

test('el día del ejercicio va de 1 a los días de la rutina y sus errores se muestran sin exponer el servidor', async t => {
  await assert.rejects(guardarEjercicioDeRutina(context, 6, { ...input, dia: 4 }, t.signal, 5), /Revisá las indicaciones/);
  await assert.rejects(guardarEjercicioDeRutina({ ...context, diasDeEntrenamiento: 1 }, 6, input, t.signal), /Revisá las indicaciones/);
  for (const value of [{ ...saved, dia: 4 }, { ...saved, dia: 0 }, { ...saved, dia: undefined }]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json(value)); await assert.rejects(consultarEjerciciosDeRutina(context, t.signal), /no es válida/);
  }
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL privado', erroresDeCampo: { dia: 'Ingresá un día válido.' } }, { status: 400 }));
  await assert.rejects(guardarEjercicioDeRutina(context, 6, input, t.signal), error => error.estado === 400 && error.message === 'Elegí un día válido para el ejercicio.');
});
