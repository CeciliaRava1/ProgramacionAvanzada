import { hoyDelServidor, sumarMeses } from './fecha-calendario.js';

export type EstadoDePlan = 'vigente' | 'vencido' | 'finalizado' | 'eliminado';

/** Datos que la vigencia necesita de un plan; no depende de la forma completa del plan. */
export interface PlanParaVigencia {
  id: number;
  fechaDeInicio: string | null;
  eliminado: boolean;
  /** RN-06: el plan quedó como histórico porque terminó la vinculación con el entrenador que lo creó. */
  finalizado?: boolean;
}

/** El plan vence 2 meses después de su fecha de inicio (RN-08). */
export function calcularVencimiento(fechaDeInicio: string): string {
  return sumarMeses(fechaDeInicio, 2);
}

/** Sin fecha de inicio el plan no vence: sigue vigente hasta que se elimine o termine la vinculación (RN-06, RN-07). */
export function estadoDelPlan(plan: PlanParaVigencia, hoy: string = hoyDelServidor()): EstadoDePlan {
  if (plan.eliminado) return 'eliminado';
  if (plan.fechaDeInicio && calcularVencimiento(plan.fechaDeInicio) < hoy) return 'vencido';
  if (plan.finalizado) return 'finalizado';
  return 'vigente';
}

/** Devuelve el plan vigente más reciente, o null si el alumno no tiene ninguno. */
export function elegirPlanVigente<T extends PlanParaVigencia>(planes: T[], hoy: string = hoyDelServidor()): T | null {
  const vigentes = planes.filter((plan) => estadoDelPlan(plan, hoy) === 'vigente');
  return vigentes.reduce<T | null>((elegido, plan) => (!elegido || plan.id > elegido.id ? plan : elegido), null);
}
