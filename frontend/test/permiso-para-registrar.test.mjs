import assert from 'node:assert/strict';
import { test } from 'node:test';
import { motivoParaNoRegistrar } from '../src/planes/permiso-para-registrar.ts';

test('RN-01: sin entrenador asignado no se puede registrar', () => {
  assert.match(motivoParaNoRegistrar('sin_asignar', '2026-12-01', '2026-12-17'), /entrenador asignado/);
  assert.match(motivoParaNoRegistrar('pendiente', '2026-12-01', '2026-12-17'), /entrenador asignado/);
});

test('RN-08: antes de la fecha de inicio no se puede registrar', () => {
  assert.equal(motivoParaNoRegistrar('asignado', '2026-12-20', '2026-12-17'), 'Tu plan empieza el 20/12/2026: vas a poder registrar desde ese día.');
  assert.match(motivoParaNoRegistrar('asignado', null, '2026-12-17'), /fecha de inicio/);
});

test('con entrenador y plan empezado se puede registrar', () => {
  assert.equal(motivoParaNoRegistrar('asignado', '2026-12-17', '2026-12-17'), null);
  assert.equal(motivoParaNoRegistrar('desconocido', '2026-12-01', '2026-12-17'), null);
});
