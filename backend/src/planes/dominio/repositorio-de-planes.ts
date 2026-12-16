import type { Vinculacion } from '../../usuarios/dominio/solicitud-de-entrenador.js';
import type { PlanConBaja, PlanDeEntrenamiento, PlanGuardado } from './plan-de-entrenamiento.js';

export type CambiosDePlan = Partial<Pick<PlanDeEntrenamiento, 'nombre' | 'objetivo' | 'fechaDeInicio' | 'diasPorSemana'>>;

/** Operaciones dentro del bloqueo de un alumno: la vinculación y los planes se leen y escriben juntos. */
export interface TransaccionDePlanes {
  buscarVinculacion(): Promise<Vinculacion | null>;
  buscarPlanes(): Promise<PlanConBaja[]>;
  guardar(plan: PlanDeEntrenamiento): Promise<PlanGuardado>;
  modificar(id: number, cambios: CambiosDePlan): Promise<boolean>;
  /** Indica si ya se registró algún entrenamiento con el plan (US-45). */
  tieneEntrenamientos(planId: number): Promise<boolean>;
}

export abstract class RepositorioDePlanes {
  /** Todos los planes del alumno, eliminados incluidos, del más reciente al más antiguo. */
  abstract buscarPorAlumno(alumnoId: number): Promise<PlanConBaja[]>;
  abstract modificar(id: number, alumnoId: number, cambios: CambiosDePlan): Promise<boolean>;
  abstract eliminar(id: number, alumnoId: number): Promise<boolean>;
  // El bloqueo por alumno evita que dos altas de plan se crucen con la validación de vigencia.
  abstract conAlumno<T>(alumnoId: number, accion: (transaccion: TransaccionDePlanes) => Promise<T>): Promise<T>;
}
