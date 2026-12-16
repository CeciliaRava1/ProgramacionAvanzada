import type { AlertaGuardada } from './alerta-de-vencimiento.js';

/** Si el plan ya tiene el aviso de vencido, el de "por vencer" del mismo plan deja de mostrarse. */
export function filtrarAlertasVisibles<T extends Pick<AlertaGuardada, 'tipo' | 'planId'>>(alertas: readonly T[]): T[] {
  const planesVencidos = new Set(alertas.filter((alerta) => alerta.tipo === 'vencido').map((alerta) => alerta.planId));
  return alertas.filter((alerta) => alerta.tipo !== 'por_vencer' || !planesVencidos.has(alerta.planId));
}
