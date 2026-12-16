import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aFechaIso, aFechaVisible, conBarras } from '../src/interfaz/fecha-visible.ts';

test('la fecha se muestra día/mes/año y se envía año-mes-día', () => {
  assert.equal(aFechaVisible('2000-05-15'), '15/05/2000');
  assert.equal(aFechaIso('15/05/2000'), '2000-05-15');
  assert.equal(aFechaIso(aFechaVisible('1990-12-01')), '1990-12-01');
});

test('una fecha vacía o incompleta no se convierte y la validación la rechaza', () => {
  assert.equal(aFechaVisible(''), '');
  assert.equal(aFechaVisible('basura'), '');
  assert.equal(aFechaIso(''), '');
  assert.equal(aFechaIso('15/05/20'), '15/05/20');
});

test('las barras se agregan solas mientras se escribe', () => {
  assert.equal(conBarras('1'), '1');
  assert.equal(conBarras('1505'), '15/05');
  assert.equal(conBarras('15052000'), '15/05/2000');
  assert.equal(conBarras('15/05/2000'), '15/05/2000');
  assert.equal(conBarras('150520001234'), '15/05/2000');
  assert.equal(conBarras('15-05-2000'), '15/05/2000');
});
