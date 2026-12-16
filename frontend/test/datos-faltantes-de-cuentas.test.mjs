import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contarCuentasIncompletas, datosFaltantesDeLaCuenta, textoDeDatosFaltantes } from '../src/administracion/datos-faltantes-de-cuentas.ts';

const cuenta = { id: 1, nombre: 'Ana', apellido: 'Pérez', correo: 'ana@example.test', activa: true, dni: '12345678', fechaDeNacimiento: '1990-05-10' };

test('una cuenta activa sin DNI o sin fecha de nacimiento tiene datos faltantes; una dada de baja no se marca', () => {
  assert.deepEqual(datosFaltantesDeLaCuenta(cuenta), []);
  assert.deepEqual(datosFaltantesDeLaCuenta({ ...cuenta, dni: undefined }), ['dni']);
  assert.deepEqual(datosFaltantesDeLaCuenta({ ...cuenta, dni: undefined, fechaDeNacimiento: undefined }), ['dni', 'fechaDeNacimiento']);
  assert.deepEqual(datosFaltantesDeLaCuenta({ ...cuenta, activa: false, dni: undefined }), []);
});

test('el texto nombra lo que falta en español y cuenta las cuentas incompletas', () => {
  assert.equal(textoDeDatosFaltantes([]), '');
  assert.equal(textoDeDatosFaltantes(['dni']), 'Falta el DNI.');
  assert.equal(textoDeDatosFaltantes(['fechaDeNacimiento']), 'Falta la fecha de nacimiento.');
  assert.equal(textoDeDatosFaltantes(['dni', 'fechaDeNacimiento']), 'Faltan el DNI y la fecha de nacimiento.');
  assert.equal(contarCuentasIncompletas([cuenta, { ...cuenta, id: 2, dni: undefined }, { ...cuenta, id: 3, activa: false, dni: undefined }]), 1);
});
