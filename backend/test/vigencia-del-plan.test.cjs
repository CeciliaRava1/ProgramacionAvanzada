const assert = require('node:assert/strict');
const { test } = require('node:test');

test('el vencimiento es dos meses después de la fecha de inicio, con el último día del mes cuando hace falta', async () => {
  const { calcularVencimiento } = await import('../dist/planes/dominio/vigencia-del-plan.js');
  assert.equal(calcularVencimiento('2026-01-15'), '2026-03-15');
  assert.equal(calcularVencimiento('2026-11-30'), '2027-01-30');
  assert.equal(calcularVencimiento('2026-12-31'), '2027-02-28');
  assert.equal(calcularVencimiento('2028-12-31'), '2029-02-28');
  assert.equal(calcularVencimiento('2027-10-31'), '2027-12-31');
});

test('un plan es vigente sin fecha o hasta su vencimiento; luego queda vencido o eliminado', async () => {
  const { estadoDelPlan, elegirPlanVigente } = await import('../dist/planes/dominio/vigencia-del-plan.js');
  const hoy = '2026-12-16';
  assert.equal(estadoDelPlan({ id: 1, fechaDeInicio: null, eliminado: false }, hoy), 'vigente');
  assert.equal(estadoDelPlan({ id: 1, fechaDeInicio: '2026-10-16', eliminado: false }, hoy), 'vigente');
  assert.equal(estadoDelPlan({ id: 1, fechaDeInicio: '2026-10-15', eliminado: false }, hoy), 'vencido');
  assert.equal(estadoDelPlan({ id: 1, fechaDeInicio: null, eliminado: true }, hoy), 'eliminado');
  assert.equal(estadoDelPlan({ id: 1, fechaDeInicio: '2026-10-15', eliminado: true }, hoy), 'eliminado');

  const planes = [
    { id: 1, fechaDeInicio: '2026-01-01', eliminado: false },
    { id: 2, fechaDeInicio: null, eliminado: true },
    { id: 3, fechaDeInicio: null, eliminado: false },
  ];
  assert.equal(elegirPlanVigente(planes, hoy).id, 3);
  assert.equal(elegirPlanVigente(planes.slice(0, 2), hoy), null);
});

test('la fecha de hoy sigue el calendario local y las fechas inexistentes se rechazan', async () => {
  const { hoyDelServidor, esFechaDeCalendario, sumarMeses } = await import('../dist/planes/dominio/fecha-calendario.js');
  assert.equal(hoyDelServidor(new Date(2026, 0, 5, 23, 30)), '2026-01-05');
  assert.equal(esFechaDeCalendario('2026-02-28'), true);
  assert.equal(esFechaDeCalendario('2026-02-29'), false);
  assert.equal(esFechaDeCalendario('2028-02-29'), true);
  assert.equal(esFechaDeCalendario('2026-1-05'), false);
  assert.equal(sumarMeses('2026-12-16', 2), '2027-02-16');
});

test('RN-06: un plan finalizado al terminar la vinculación deja de ser vigente y no impide crear otro', async () => {
  const { estadoDelPlan, elegirPlanVigente } = await import('../dist/planes/dominio/vigencia-del-plan.js');
  const hoy = '2026-12-17';
  const delAnterior = { id: 1, fechaDeInicio: null, eliminado: false, finalizado: true };
  assert.equal(estadoDelPlan(delAnterior, hoy), 'finalizado');
  assert.equal(elegirPlanVigente([delAnterior], hoy), null);
  // Si ya había vencido, se muestra como vencido; si fue eliminado, como eliminado.
  assert.equal(estadoDelPlan({ ...delAnterior, fechaDeInicio: '2026-01-01' }, hoy), 'vencido');
  assert.equal(estadoDelPlan({ ...delAnterior, eliminado: true }, hoy), 'eliminado');
  const delNuevo = { id: 2, fechaDeInicio: null, eliminado: false, finalizado: false };
  assert.equal(elegirPlanVigente([delAnterior, delNuevo], hoy).id, 2);
});
