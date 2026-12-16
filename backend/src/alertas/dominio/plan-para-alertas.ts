/** Datos de un plan no eliminado que necesita la generación de avisos. */
export interface PlanParaAlertas {
  id: number;
  alumnoId: number;
  entrenadorId: number | null;
  fechaDeInicio: string | null;
}

/** Plan con fecha de inicio, el único que tiene vencimiento. */
export type PlanConInicio = PlanParaAlertas & { fechaDeInicio: string };

/**
 * Deja, por alumno, solo su plan no eliminado más reciente y solo si ya tiene fecha de inicio.
 * El plan anterior a una renovación no genera avisos (RN-16).
 */
export function elegirPlanesParaAlertas(planes: readonly PlanParaAlertas[]): PlanConInicio[] {
  const masRecientes = new Map<number, PlanParaAlertas>();
  for (const plan of planes) {
    const elegido = masRecientes.get(plan.alumnoId);
    if (!elegido || plan.id > elegido.id) masRecientes.set(plan.alumnoId, plan);
  }
  return [...masRecientes.values()].filter((plan): plan is PlanConInicio => plan.fechaDeInicio !== null);
}
