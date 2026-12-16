import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avisosDelAlumno } from '../src/planes/avisos-del-alumno.ts';

const plan = { id: 1, alumnoId: 2, nombre: 'Fuerza', objetivo: 'Ganar fuerza', fechaDeInicio: '2026-12-01', vencimiento: '2027-02-01', diasPorSemana: 3, entrenadorId: 4 };
const rutina = { id: 5, planId: 1, nombre: 'Rutina', descripcion: null, diasDeEntrenamiento: 3 };
const claves = (avisos) => avisos.map((aviso) => aviso.clave);

test('sin entrenador el único aviso es elegir uno, y lleva a la lista de entrenadores', () => {
  const avisos = avisosDelAlumno('sin_asignar', { plan: null, rutinas: [] });
  assert.deepEqual(claves(avisos), ['sin-entrenador']);
  assert.deepEqual(avisos[0].destino, { tipo: 'entrenadores' });
});

test('sin plan distingue la solicitud pendiente de esperar al entrenador', () => {
  assert.deepEqual(claves(avisosDelAlumno('pendiente', { plan: null, rutinas: [] })), ['solicitud-pendiente']);
  assert.deepEqual(claves(avisosDelAlumno('asignado', { plan: null, rutinas: [] })), ['sin-plan']);
});

test('con plan pide días, fecha y rutina en ese orden, y lleva a cada campo', () => {
  const avisos = avisosDelAlumno('asignado', { plan: { ...plan, diasPorSemana: null, fechaDeInicio: null, vencimiento: null }, rutinas: [] });
  assert.deepEqual(claves(avisos), ['sin-dias', 'sin-fecha']);
  assert.deepEqual(avisos.map((aviso) => aviso.destino?.id), ['dias-por-semana', 'fecha-de-inicio']);
  assert.deepEqual(claves(avisosDelAlumno('asignado', { plan, rutinas: [] })), ['sin-rutina']);
});

test('con plan completo y rutina no hay avisos', () => {
  assert.deepEqual(avisosDelAlumno('asignado', { plan, rutinas: [rutina] }), []);
  assert.deepEqual(avisosDelAlumno('desconocido', { plan, rutinas: [rutina] }), []);
});
