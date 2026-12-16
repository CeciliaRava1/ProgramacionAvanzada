import { calcularVencimiento } from '../../planes/dominio/vigencia-del-plan.js';
import type { AlertaNueva } from './alerta-de-vencimiento.js';
import type { EstrategiaDeAlerta } from './estrategia-de-alerta.js';
import type { PlanConInicio } from './plan-para-alertas.js';

/**
 * Avisos que corresponden hoy a un plan: uno para el alumno y otro para el entrenador del plan,
 * este último solo si sigue vinculado con el alumno (RN-05, RN-06).
 */
export function crearAlertasDelPlan(
  plan: PlanConInicio, estrategias: readonly EstrategiaDeAlerta[], hoy: string, entrenadorVinculadoId: number | undefined,
): AlertaNueva[] {
  const vencimiento = calcularVencimiento(plan.fechaDeInicio);
  const destinatarios = [plan.alumnoId];
  if (plan.entrenadorId !== null && plan.entrenadorId === entrenadorVinculadoId) destinatarios.push(plan.entrenadorId);
  return estrategias
    .filter((estrategia) => estrategia.debeGenerarse(vencimiento, hoy))
    .flatMap(({ tipo }) => destinatarios.map((usuarioId) => ({ usuarioId, planId: plan.id, alumnoId: plan.alumnoId, tipo })));
}
