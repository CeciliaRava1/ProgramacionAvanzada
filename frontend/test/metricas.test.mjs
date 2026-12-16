import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esMetricasDelGimnasio, obtenerMetricas } from '../src/administracion/metricas.ts';

const entrenador = { id: 2, nombre: 'Leo', apellido: 'Gómez' };
const metricas = { alumnosActivos: 3, vinculacionesActivas: 2, alumnosPorEntrenador: [{ entrenador, cantidad: 2 }] };

test('acepta métricas con datos y sin datos', () => {
  assert.equal(esMetricasDelGimnasio(metricas), true);
  assert.equal(esMetricasDelGimnasio({ alumnosActivos: 0, vinculacionesActivas: 0, alumnosPorEntrenador: [] }), true);
});

test('rechaza cantidades negativas, decimales y datos extra o privados', () => {
  const invalidas = [
    { ...metricas, alumnosActivos: -1 }, { ...metricas, vinculacionesActivas: 1.5 }, { ...metricas, alumnosActivos: '3' },
    { ...metricas, alumnosPorEntrenador: [{ entrenador, cantidad: 2, correo: 'privado' }] },
    { ...metricas, alumnosPorEntrenador: [{ entrenador: { ...entrenador, correo: 'x' }, cantidad: 2 }] },
    { ...metricas, extra: true }, { alumnosActivos: 1 }, null,
  ];
  for (const valor of invalidas) assert.equal(esMetricasDelGimnasio(valor), false, JSON.stringify(valor));
});

test('consulta el endpoint del administrador con la sesión y valida la respuesta', async (t) => {
  const simulacion = t.mock.method(globalThis, 'fetch', async () => Response.json(metricas));
  assert.deepEqual(await obtenerMetricas(t.signal), metricas);
  const [url, opciones] = simulacion.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/administrador/metricas');
  assert.equal(opciones.credentials, 'include');
  t.mock.method(globalThis, 'fetch', async () => Response.json({ alumnosActivos: 1 }));
  await assert.rejects(obtenerMetricas(t.signal), /respuesta del servidor no es válida/);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL' }, { status: 403 }));
  await assert.rejects(obtenerMetricas(t.signal), (error) => /No tenés permiso/.test(error.message));
});
