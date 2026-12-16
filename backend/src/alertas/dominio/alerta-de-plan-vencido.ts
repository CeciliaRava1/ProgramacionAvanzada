import type { EstrategiaDeAlerta } from './estrategia-de-alerta.js';

/** RN-16: cuando el plan vence se genera un aviso nuevo; el día del vencimiento todavía es vigente (RN-07). */
export class AlertaDePlanVencido implements EstrategiaDeAlerta {
  readonly tipo = 'vencido' as const;

  debeGenerarse(vencimiento: string, hoy: string): boolean {
    return hoy > vencimiento;
  }
}
