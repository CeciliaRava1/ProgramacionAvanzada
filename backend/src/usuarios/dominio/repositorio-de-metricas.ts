export interface EntrenadorConAlumnos {
  id: number;
  nombre: string;
  apellido: string;
  cantidad: number;
}

/** Conteos del gimnasio; nunca incluyen cuentas dadas de baja. */
export abstract class RepositorioDeMetricas {
  abstract contarAlumnosActivos(): Promise<number>;
  abstract contarVinculacionesActivas(): Promise<number>;
  /** Cada entrenador activo, aunque no tenga alumnos (cantidad 0). */
  abstract contarAlumnosPorEntrenador(): Promise<EntrenadorConAlumnos[]>;
}
