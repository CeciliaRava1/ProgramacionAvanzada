import { sumarDias } from '../../planes/dominio/fecha-calendario.js';
import type { EstrategiaDeAlerta } from './estrategia-de-alerta.js';

const DIAS_DE_AVISO = 7;

/** RN-16: desde 7 días antes del vencimiento y hasta el mismo día en que vence. */
export class AlertaPorVencer implements EstrategiaDeAlerta {
  readonly tipo = 'por_vencer' as const;

  debeGenerarse(vencimiento: string, hoy: string): boolean {
    return hoy >= sumarDias(vencimiento, -DIAS_DE_AVISO) && hoy <= vencimiento;
  }
}
