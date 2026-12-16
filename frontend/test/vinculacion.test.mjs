import assert from 'node:assert/strict';
import { test } from 'node:test';
import { finalizarVinculacionComoAlumno, finalizarVinculacionComoEntrenador } from '../src/entrenadores/vinculacion.ts';

test('el alumno finaliza su vinculación con POST y exige 204', async (t) => {
  const simulacion = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  await finalizarVinculacionComoAlumno(t.signal);
  const [url, opciones] = simulacion.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/solicitudes-de-entrenador/vinculacion/finalizar');
  assert.equal(opciones.method, 'POST');
  assert.equal(opciones.credentials, 'include');
});

test('el entrenador finaliza la vinculación con un alumno indicando su identificador', async (t) => {
  const simulacion = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  await finalizarVinculacionComoEntrenador(7, t.signal);
  assert.equal(simulacion.mock.calls[0].arguments[0], 'http://127.0.0.1:3000/usuarios/solicitudes-de-entrenador/vinculacion/7/finalizar');
  await assert.rejects(finalizarVinculacionComoEntrenador(0, t.signal), /alumno válido/);
});

test('un 404 o un fallo de red no se presentan como finalizado', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL' }, { status: 404 }));
  await assert.rejects(finalizarVinculacionComoAlumno(t.signal), (error) => error.estado === 404 && !error.message.includes('SQL'));
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Sin red'); });
  await assert.rejects(finalizarVinculacionComoAlumno(t.signal), /No se pudo confirmar/);
});
