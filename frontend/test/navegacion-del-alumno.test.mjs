import assert from 'node:assert/strict';
import { test } from 'node:test';
import { interpretarRutaDelAlumno, hrefDelAlumno } from '../src/planes/navegacion-del-alumno.ts';

test('el recorrido del alumno conserva la rutina propia al volver o recargar', () => {
  for (const hash of ['#inicio', '#entrenadores', '#configuracion', '#mi-rutina/5', '#mi-rutina/4294967295', '#historial', '#entrenamientos', '#metricas', '#registrar-entrenamiento/5/1', '#registrar-entrenamiento/5/6', '#editar-entrenamiento/9']) assert.equal(hrefDelAlumno(interpretarRutaDelAlumno(hash)), hash);
});

test('las rutas ajenas al recorrido del alumno o con identificadores inválidos regresan a Inicio', () => {
  for (const hash of ['', '#desconocida', '#inicio/1', '#entrenadores/', '#configuracion/1', '#mi-rutina', '#mi-rutina/', '#mi-rutina/0', '#mi-rutina/-1', '#mi-rutina/01', '#mi-rutina/1.5', '#mi-rutina/NaN', '#mi-rutina/4294967296', '#mi-rutina/5/6', '#alumno/21', '#rutina/21/51', '#ejercicio/21/51/71', '#home', '#trainers', '#entrenamientos/1', '#metricas/1', '#registrar-entrenamiento/5', '#registrar-entrenamiento/5/0', '#registrar-entrenamiento/5/7', '#registrar-entrenamiento/0/1', '#registrar-entrenamiento/5/1/2', '#editar-entrenamiento', '#editar-entrenamiento/0', '#editar-entrenamiento/9/1', '#eliminar-entrenamiento/9']) assert.deepEqual(interpretarRutaDelAlumno(hash), { pantalla: 'inicio' }, hash);
});

test('registrar un entrenamiento conserva la rutina y el día; editar conserva el entrenamiento', () => {
  assert.deepEqual(interpretarRutaDelAlumno('#registrar-entrenamiento/5/2'), { pantalla: 'registrar-entrenamiento', rutinaId: 5, dia: 2 });
  assert.deepEqual(interpretarRutaDelAlumno('#editar-entrenamiento/9'), { pantalla: 'editar-entrenamiento', entrenamientoId: 9 });
});
