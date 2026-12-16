import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  SIN_VALOR, formatearDecimal, formatearCantidad, formatearKilos, formatearRir, formatearPorcentaje, formatearAsistencia, nombreDelRecord,
} from '../src/entrenamientos/formato-de-metricas.ts';

test('los decimales usan coma y se redondean', () => {
  assert.equal(formatearDecimal(22.5, 2), '22,5');
  assert.equal(formatearDecimal(28.125, 2), '28,13');
  assert.equal(formatearDecimal(1.6666, 1), '1,7');
  assert.equal(formatearDecimal(20, 2), '20');
});

test('los valores que no aplican se muestran con una raya (RN-20)', () => {
  assert.equal(SIN_VALOR, '—');
  for (const formatear of [formatearCantidad, formatearKilos, formatearRir, formatearPorcentaje]) assert.equal(formatear(null), '—');
  assert.equal(formatearCantidad(36), '36');
  assert.equal(formatearKilos(22.5), '22,5 kg');
  assert.equal(formatearRir(2), '2');
  assert.equal(formatearPorcentaje(87.54), '87,5 %');
});

test('la asistencia semanal muestra la semana y los días entrenados sobre los de la rutina', () => {
  assert.equal(formatearAsistencia({ semana: '2026-12-14', diasConEntrenamiento: 2, diasDeRutina: 3 }), 'Semana del 14/12/2026 · 2 de 3 días');
  assert.equal(formatearAsistencia({ semana: '2026-12-07', diasConEntrenamiento: 1, diasDeRutina: 1 }), 'Semana del 07/12/2026 · 1 de 1 día');
  assert.equal(formatearAsistencia({ semana: '2026-12-07', diasConEntrenamiento: 1, diasDeRutina: null }), 'Semana del 07/12/2026 · 1 día');
  assert.equal(formatearAsistencia({ semana: '2026-12-07', diasConEntrenamiento: 0, diasDeRutina: null }), 'Semana del 07/12/2026 · 0 días');
});

test('nombra los tipos de récord', () => {
  assert.equal(nombreDelRecord('peso'), 'Peso máximo');
  assert.equal(nombreDelRecord('unaRm'), '1RM estimada');
});
