import assert from 'node:assert/strict';
import { test } from 'node:test';
import { errorDeDni, errorDeFechaDeNacimiento, FECHA_MINIMA_DE_NACIMIENTO } from '../src/registro/datos-personales.ts';

const HOY = '2026-12-16';

test('el DNI acepta 7 u 8 dígitos y rechaza cualquier otro formato (los espacios de los extremos se ignoran, como en el backend)', () => {
  for (const dni of ['1234567', '12345678', '00000001', ' 12345678', '12345678 ']) {
    assert.equal(errorDeDni(dni), null, dni);
  }
  for (const dni of ['', '123456', '123456789', '12.345.678', '1234567A', 'ABCDEFGH', '1234 5678', '-1234567']) {
    assert.match(errorDeDni(dni), /7 u 8 dígitos/, dni);
  }
});

test('la fecha de nacimiento acepta fechas reales entre 1900 y hoy', () => {
  for (const fecha of [FECHA_MINIMA_DE_NACIMIENTO, '1990-05-10', '2000-02-29', HOY]) {
    assert.equal(errorDeFechaDeNacimiento(fecha, HOY), null, fecha);
  }
});

test('la fecha de nacimiento no puede ser futura', () => {
  assert.match(errorDeFechaDeNacimiento('2026-12-17', HOY), /no puede ser futura/);
  assert.match(errorDeFechaDeNacimiento('2027-01-01', HOY), /no puede ser futura/);
});

test('la fecha de nacimiento no puede ser anterior a 1900', () => {
  assert.match(errorDeFechaDeNacimiento('1899-12-31', HOY), /anterior a 1900/);
  assert.match(errorDeFechaDeNacimiento('0050-01-01', HOY), /anterior a 1900/);
});

test('la fecha de nacimiento rechaza formatos y fechas inexistentes', () => {
  for (const fecha of ['', '10/05/1990', '1990-5-10', '1990-05-1', '1990-13-01', '1990-00-10', '1990-02-30', '2001-02-29', '1990-05-10T00:00']) {
    assert.match(errorDeFechaDeNacimiento(fecha, HOY), /válida/, fecha);
  }
});
