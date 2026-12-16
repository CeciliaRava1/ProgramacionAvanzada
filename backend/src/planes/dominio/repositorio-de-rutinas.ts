import type { Rutina, RutinaGuardada } from './rutina.js';
import type { PlanGuardado } from './plan-de-entrenamiento.js';

/** Operaciones dentro del bloqueo del plan: los días, las rutinas y sus ejercicios se leen y escriben juntos. */
export interface TransaccionDeRutinas {
  buscarDiasDelPlan(): Promise<PlanGuardado['diasPorSemana']>;
  buscarRutinas(): Promise<RutinaGuardada[]>;
  guardar(rutina: Rutina): Promise<RutinaGuardada>;
  diaMaximoDeEjercicios(rutinaId: number): Promise<number | null>;
  modificarDias(id: number, diasDeEntrenamiento: number): Promise<RutinaGuardada | null>;
}

export abstract class RepositorioDeRutinas {
  abstract buscarPorPlan(planId: number): Promise<RutinaGuardada[]>;
  /** Rutinas de varios planes, incluidos los eliminados, para el historial del alumno. */
  abstract buscarPorPlanes(planIds: number[]): Promise<RutinaGuardada[]>;
  abstract modificar(id: number, planId: number, datos: Pick<Rutina, 'nombre' | 'descripcion'>): Promise<RutinaGuardada | null>;
  /** Elimina la rutina con sus ejercicios; el plan se conserva. */
  abstract eliminar(id: number, planId: number): Promise<boolean>;
  // El bloqueo por plan evita que una rutina nueva o un ajuste de días se crucen con otra escritura del mismo plan.
  abstract conPlan<T>(planId: number, accion: (transaccion: TransaccionDeRutinas) => Promise<T>): Promise<T>;
}
