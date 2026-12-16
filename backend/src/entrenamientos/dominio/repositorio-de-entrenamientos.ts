import type { Vinculacion } from '../../usuarios/dominio/solicitud-de-entrenador.js';
import type { EjercicioDeRutina } from '../../planes/dominio/ejercicio-de-rutina.js';
import type { PlanConBaja } from '../../planes/dominio/plan-de-entrenamiento.js';
import type { RutinaGuardada } from '../../planes/dominio/rutina.js';
import type { EntrenamientoGuardado, EntrenamientoNuevo, SerieRealizada } from './entrenamiento.js';

/** Operaciones dentro del bloqueo del alumno: la vinculación, el plan, la rutina y el registro se leen y escriben juntos. */
export interface TransaccionDeRegistro {
  buscarVinculacion(): Promise<Vinculacion | null>;
  buscarPlanes(): Promise<PlanConBaja[]>;
  /** Bloquea el plan antes de leer su rutina, así no se elimina ni cambia la rutina mientras se registra. */
  buscarRutina(planId: number): Promise<RutinaGuardada | null>;
  buscarEjerciciosDeRutina(rutinaId: number): Promise<EjercicioDeRutina[]>;
  registrar(entrenamiento: EntrenamientoNuevo): Promise<number>;
}

export abstract class RepositorioDeEntrenamientos {
  // El bloqueo por alumno también coordina el registro con el cambio de la fecha de inicio (US-45).
  abstract conAlumno<T>(alumnoId: number, accion: (transaccion: TransaccionDeRegistro) => Promise<T>): Promise<T>;
  abstract buscarPorId(id: number): Promise<EntrenamientoGuardado | null>;
  /** Todos los entrenamientos del alumno, de cualquier plan, del más reciente al más antiguo. */
  abstract buscarPorAlumno(alumnoId: number): Promise<EntrenamientoGuardado[]>;
  /** Reemplaza las series de cada ejercicio indicado y marca el entrenamiento como modificado. */
  abstract reemplazarSeries(id: number, seriesPorEjercicio: Map<number, SerieRealizada[]>): Promise<void>;
}
