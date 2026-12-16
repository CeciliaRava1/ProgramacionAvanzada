import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esMetricasDelGimnasio, obtenerMetricas } from '../src/administracion/metricas.ts';
import { ErrorDeVinculacion, finalizarVinculacionComoAlumno, finalizarVinculacionComoEntrenador } from '../src/entrenadores/vinculacion.ts';

const metricas = {
  alumnosActivos: 3,
  vinculacionesActivas: 2,
  alumnosPorEntrenador: [{ entrenador: { id: 2, nombre: 'Leo', apellido: 'Gómez' }, cantidad: 2 }],
};

test('acepta métricas completas y también el caso sin datos', () => {
  assert.equal(esMetricasDelGimnasio(metricas), true);
  assert.equal(esMetricasDelGimnasio({ alumnosActivos: 0, vinculacionesActivas: 0, alumnosPorEntrenador: [] }), true);
});

test('rechaza métricas con cantidades negativas, decimales o campos extra', () => {
  const invalidas = [
    null, [], { ...metricas, alumnosActivos: -1 }, { ...metricas, vinculacionesActivas: 1.5 }, { ...metricas, alumnosActivos: '3' },
    { ...metricas, extra: true }, { alumnosActivos: 0, vinculacionesActivas: 0 }, { ...metricas, alumnosPorEntrenador: {} },
    { ...metricas, alumnosPorEntrenador: [{ entrenador: { id: 2, nombre: 'Leo', apellido: 'Gómez' }, cantidad: -1 }] },
    { ...metricas, alumnosPorEntrenador: [{ entrenador: { id: 2, nombre: 'Leo', apellido: 'Gómez', correo: 'x' }, cantidad: 1 }] },
    { ...metricas, alumnosPorEntrenador: [{ entrenador: null, cantidad: 1 }] },
  ];
  for (const valor of invalidas) {
    assert.equal(esMetricasDelGimnasio(valor), false, JSON.stringify(valor));
  }
});

test('consulta las métricas del administrador con la sesión', async (t) => {
  const simulacion = t.mock.method(globalThis, 'fetch', async () => Response.json(metricas));
  assert.deepEqual(await obtenerMetricas(t.signal), metricas);
  const [url, opciones] = simulacion.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/administrador/metricas');
  assert.equal(opciones.credentials, 'include');
  t.mock.method(globalThis, 'fetch', async () => Response.json({ alumnosActivos: 'x' }));
  await assert.rejects(obtenerMetricas(t.signal), /respuesta del servidor no es válida/);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL' }, { status: 403 }));
  await assert.rejects(obtenerMetricas(t.signal), /No tenés permiso/);
});

test('el alumno finaliza su vinculación con POST y exige 204', async (t) => {
  const simulacion = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  await finalizarVinculacionComoAlumno(t.signal);
  const [url, opciones] = simulacion.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/solicitudes-de-entrenador/vinculacion/finalizar');
  assert.equal(opciones.method, 'POST');
  assert.equal(opciones.credentials, 'include');
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL' }, { status: 404 }));
  await assert.rejects(finalizarVinculacionComoAlumno(t.signal), (error) => error instanceof ErrorDeVinculacion && error.estado === 404 && /Actualizá la pantalla/.test(error.message));
});

test('el entrenador finaliza la vinculación con un alumno concreto', async (t) => {
  const simulacion = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  await finalizarVinculacionComoEntrenador(5, t.signal);
  const [url, opciones] = simulacion.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/solicitudes-de-entrenador/vinculacion/5/finalizar');
  assert.equal(opciones.method, 'POST');
  await assert.rejects(finalizarVinculacionComoEntrenador(0, t.signal), /alumno válido/);
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Sin red'); });
  await assert.rejects(finalizarVinculacionComoAlumno(t.signal), /No se pudo confirmar/);
});
