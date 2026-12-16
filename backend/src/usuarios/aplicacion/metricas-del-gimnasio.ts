import { RepositorioDeMetricas } from '../dominio/repositorio-de-metricas.js';

export interface ResumenDeMetricas {
  alumnosActivos: number;
  vinculacionesActivas: number;
  alumnosPorEntrenador: { entrenador: { id: number; nombre: string; apellido: string }; cantidad: number }[];
}

/** Reúne los conteos del gimnasio para el administrador. */
export class MetricasDelGimnasio {
  constructor(private readonly metricas: RepositorioDeMetricas) {}

  async ejecutar(): Promise<ResumenDeMetricas> {
    const [alumnosActivos, vinculacionesActivas, entrenadores] = await Promise.all([
      this.metricas.contarAlumnosActivos(),
      this.metricas.contarVinculacionesActivas(),
      this.metricas.contarAlumnosPorEntrenador(),
    ]);
    return {
      alumnosActivos,
      vinculacionesActivas,
      alumnosPorEntrenador: entrenadores.map(({ id, nombre, apellido, cantidad }) => ({ entrenador: { id, nombre, apellido }, cantidad })),
    };
  }
}
