import assert from 'node:assert/strict';
import { test } from 'node:test';
import { consultarHistorialDePlanes, etiquetaDeEstado, ErrorDeHistorial } from '../src/planes/planificacion-historial.ts';
import { interpretarRutaDelAlumno, hrefDelAlumno } from '../src/planes/navegacion-del-alumno.ts';

const rutina = { id: 5, nombre: 'Día A', descripcion: null, diasDeEntrenamiento: 3 };
const vigente = { id: 9, nombre: 'Plan de invierno', objetivo: 'Fuerza', fechaDeInicio: '2027-01-10', vencimiento: '2027-03-10', diasPorSemana: 3, estado: 'vigente', entrenador: { id: 8, nombre: 'Ana', apellido: 'Pérez' }, rutinas: [rutina] };
const anterior = { id: 4, nombre: 'Plan de otoño', objetivo: 'Salud', fechaDeInicio: null, vencimiento: null, diasPorSemana: null, estado: 'eliminado', entrenador: null, rutinas: [] };
const historial = { planes: [vigente, anterior] };

test('consulta el historial propio con cookies y devuelve los planes en el orden recibido', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json(historial));
  assert.deepEqual(await consultarHistorialDePlanes(t.signal), historial.planes);
  const [url, opciones] = mock.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/mi-planificacion/historial');
  assert.equal(opciones.method, 'GET'); assert.equal(opciones.credentials, 'include'); assert.equal(opciones.body, undefined);
});

test('admite historial vacío y los estados vencido y eliminado', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ planes: [] }));
  assert.deepEqual(await consultarHistorialDePlanes(t.signal), []);
  const vencido = { ...vigente, id: 3, estado: 'vencido' };
  t.mock.method(globalThis, 'fetch', async () => Response.json({ planes: [vencido, anterior] }));
  assert.deepEqual(await consultarHistorialDePlanes(t.signal), [vencido, anterior]);
});

test('rechaza respuestas con datos incoherentes o campos inesperados', async (t) => {
  const invalidos = [
    [], { planes: null }, { planes: [{ ...vigente, estado: 'activo' }] }, { planes: [{ ...vigente, fechaDeInicio: '2027-02-30' }] },
    { planes: [{ ...vigente, diasPorSemana: 7 }] }, { planes: [{ ...vigente, entrenador: { id: 8, nombre: 'Ana' } }] },
    { planes: [{ ...vigente, rutinas: null }] }, { planes: [{ ...vigente, rutinas: [{ ...rutina, planId: 9 }] }] },
    { planes: [{ ...vigente, correo: 'privado' }] }, { planes: [{ ...vigente, alumnoId: 2 }] }, { planes: [{ ...vigente, id: '9' }] },
  ];
  for (const valor of invalidos) {
    t.mock.method(globalThis, 'fetch', async () => Response.json(valor));
    await assert.rejects(consultarHistorialDePlanes(t.signal), (error) => error instanceof ErrorDeHistorial && /no es válida/.test(error.message));
  }
});

test('los errores de sesión, permisos y red no se presentan como historial vacío', async (t) => {
  for (const [estado, mensaje] of [[401, /sesión venció/], [403, /permiso/], [500, /Intentá nuevamente/]]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL privado' }, { status: estado }));
    await assert.rejects(consultarHistorialDePlanes(t.signal), (error) => error.estado === estado && mensaje.test(error.message) && !error.message.includes('SQL'));
  }
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Red'); });
  await assert.rejects(consultarHistorialDePlanes(t.signal), /Revisá la conexión/);
});

test('etiqueta cada estado en español', () => {
  assert.equal(etiquetaDeEstado('vigente'), 'Vigente');
  assert.equal(etiquetaDeEstado('vencido'), 'Vencido');
  assert.equal(etiquetaDeEstado('eliminado'), 'Eliminado');
});

test('la pantalla de planes anteriores es una ruta propia del alumno', () => {
  assert.equal(hrefDelAlumno(interpretarRutaDelAlumno('#historial')), '#historial');
  assert.deepEqual(interpretarRutaDelAlumno('#historial/1'), { pantalla: 'inicio' });
});
