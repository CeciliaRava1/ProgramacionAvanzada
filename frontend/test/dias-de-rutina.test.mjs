import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esDiasDeEntrenamiento, validarDiasDeEntrenamiento, esDiaDeRutina, validarDiaDeRutina, opcionesDeDia, resumenDeDias } from '../src/planes/dias-de-rutina.ts';
import { agruparEjerciciosPorDia } from '../src/planes/ejercicios-por-dia.ts';

test('diasDeEntrenamiento va de 2 a 6 y rechaza valores fuera de rango o no enteros', () => {
  for (const valor of [2, 3, 4, 5, 6]) {
    assert.equal(esDiasDeEntrenamiento(valor), true);
    assert.equal(validarDiasDeEntrenamiento(valor), null);
  }
  for (const valor of [0, 1, 7, 2.5, NaN, Infinity, '3', null, undefined, true]) {
    assert.equal(esDiasDeEntrenamiento(valor), false, String(valor));
    assert.equal(validarDiasDeEntrenamiento(valor), 'Elegí entre 2 y 6 días de entrenamiento.');
  }
});

test('dia de un ejercicio va de 1 hasta la cantidad de días de la rutina', () => {
  for (const [dia, dias] of [[1, 2], [2, 2], [1, 6], [6, 6], [3, 4]]) {
    assert.equal(esDiaDeRutina(dia, dias), true, `dia ${dia} de ${dias}`);
    assert.equal(validarDiaDeRutina(dia, dias), null);
  }
  for (const [dia, dias] of [[0, 3], [4, 3], [7, 6], [1.5, 3], [NaN, 3], ['1', 3], [null, 3], [undefined, 3], [1, 1], [1, 7], [1, 0]]) {
    assert.equal(esDiaDeRutina(dia, dias), false, `dia ${dia} de ${dias}`);
    assert.ok(validarDiaDeRutina(dia, dias), `dia ${dia} de ${dias}`);
  }
  assert.equal(validarDiaDeRutina(4, 3), 'Elegí un día entre 1 y 3.');
});

test('opciones de día son 1 hasta N y resumen de días en español', () => {
  assert.deepEqual(opcionesDeDia(2), [1, 2]);
  assert.deepEqual(opcionesDeDia(6), [1, 2, 3, 4, 5, 6]);
  assert.equal(resumenDeDias(4), '4 días por semana');
});

test('agrupa los ejercicios por día incluyendo los días sin ejercicios', () => {
  const ejercicios = [{ id: 1, dia: 2 }, { id: 2, dia: 1 }, { id: 3, dia: 2 }];
  assert.deepEqual(agruparEjerciciosPorDia(ejercicios, 3), [
    { dia: 1, ejercicios: [{ id: 2, dia: 1 }] },
    { dia: 2, ejercicios: [{ id: 1, dia: 2 }, { id: 3, dia: 2 }] },
    { dia: 3, ejercicios: [] },
  ]);
  assert.deepEqual(agruparEjerciciosPorDia([], 2), [{ dia: 1, ejercicios: [] }, { dia: 2, ejercicios: [] }]);
});
