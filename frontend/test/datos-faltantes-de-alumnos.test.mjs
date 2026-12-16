import test from 'node:test';
import assert from 'node:assert/strict';
import { alumnosQueNecesitanAlEntrenador, textosDeDatosFaltantes } from '../src/entrenadores/datos-faltantes-de-alumnos.ts';

test('los faltantes se traducen a textos y se marca quién los resuelve', () => {
  const textos = textosDeDatosFaltantes({ alumnoId: 4, faltantes: ['sin_dias_por_semana', 'dias_sin_ejercicios'], diasSinEjercicios: [2, 3] });
  assert.deepEqual(textos, [
    { texto: 'Todavía no eligió sus días por semana', delEntrenador: false },
    { texto: 'Días 2 y 3 sin ejercicios: completá la rutina', delEntrenador: true },
  ]);
  assert.equal(textosDeDatosFaltantes({ alumnoId: 4, faltantes: ['dias_sin_ejercicios'], diasSinEjercicios: [1] })[0].texto, 'Día 1 sin ejercicios: completá la rutina');
});

test('el inicio del entrenador solo avisa lo que él puede resolver', () => {
  const datos = [
    { alumnoId: 1, faltantes: ['sin_plan'], diasSinEjercicios: [] },
    { alumnoId: 2, faltantes: ['sin_dias_por_semana', 'sin_fecha_de_inicio'], diasSinEjercicios: [] },
    { alumnoId: 3, faltantes: [], diasSinEjercicios: [] },
    { alumnoId: 4, faltantes: ['plan_vencido'], diasSinEjercicios: [] },
  ];
  assert.deepEqual(alumnosQueNecesitanAlEntrenador(datos).map(dato => dato.alumnoId), [1, 4]);
});
