/** Lo que le falta al plan de un alumno para poder entrenar, en el orden en que conviene resolverlo. */
export type DatoFaltante =
  | 'sin_plan'
  | 'plan_vencido'
  | 'sin_dias_por_semana'
  | 'sin_fecha_de_inicio'
  | 'sin_rutina'
  | 'dias_sin_ejercicios';

export interface PlanParaDatosFaltantes {
  fechaDeInicio: string | null;
  diasPorSemana: number | null;
}

export interface RutinaParaDatosFaltantes {
  diasDeEntrenamiento: number;
  /** Día (1..n) de cada ejercicio cargado en la rutina. */
  diasConEjercicios: number[];
}

export interface SituacionDelPlan {
  /** Plan vigente del alumno, o null si no tiene. */
  plan: PlanParaDatosFaltantes | null;
  /** Sin plan vigente: indica si el último que tuvo venció (en lugar de no haber tenido nunca). */
  planVencido: boolean;
  /** Rutina del plan vigente, o null si todavía no tiene. */
  rutina: RutinaParaDatosFaltantes | null;
}

export interface DatosFaltantes {
  faltantes: DatoFaltante[];
  /** Días de la rutina que no tienen ningún ejercicio cargado. */
  diasSinEjercicios: number[];
}

/**
 * Regla de los avisos (US-30, US-44, US-45 y RN-07 a RN-09): un alumno puede entrenar cuando tiene un plan vigente
 * con días por semana, fecha de inicio y una rutina con ejercicios en todos sus días.
 */
export function detectarDatosFaltantes({ plan, planVencido, rutina }: SituacionDelPlan): DatosFaltantes {
  if (!plan) return { faltantes: [planVencido ? 'plan_vencido' : 'sin_plan'], diasSinEjercicios: [] };

  const faltantes: DatoFaltante[] = [];
  if (plan.diasPorSemana === null) faltantes.push('sin_dias_por_semana');
  if (plan.fechaDeInicio === null) faltantes.push('sin_fecha_de_inicio');
  if (!rutina) {
    faltantes.push('sin_rutina');
    return { faltantes, diasSinEjercicios: [] };
  }

  const conEjercicios = new Set(rutina.diasConEjercicios);
  const diasSinEjercicios = Array.from({ length: rutina.diasDeEntrenamiento }, (_, indice) => indice + 1)
    .filter((dia) => !conEjercicios.has(dia));
  if (diasSinEjercicios.length) faltantes.push('dias_sin_ejercicios');
  return { faltantes, diasSinEjercicios };
}
