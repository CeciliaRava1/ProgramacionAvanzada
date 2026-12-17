import { RepositorioDeSolicitudes } from '../../usuarios/dominio/repositorio-de-solicitudes.js';
import { calcularMetricas } from '../dominio/calcular-metricas.js';
import { prescritoSinRegistrar } from '../dominio/cumplimiento-del-plan.js';
import type { EntrenamientoGuardado } from '../dominio/entrenamiento.js';
import { hoyDelServidor } from '../../planes/dominio/fecha-calendario.js';
import type { Metricas } from '../dominio/metricas.js';
import { RepositorioDeEntrenamientos } from '../dominio/repositorio-de-entrenamientos.js';
import { buscarEntrenamientosVisiblesParaEntrenador } from './entrenamientos-visibles-para-entrenador.js';

/** Métricas de entrenamiento: se calculan sobre los mismos entrenamientos que muestra el historial. */
export class ConsultarMetricas {
  constructor(private readonly entrenamientos: RepositorioDeEntrenamientos, private readonly solicitudes: RepositorioDeSolicitudes) {}

  /** US-40 y RN-18: con todos sus entrenamientos, incluidos los de planes eliminados y de entrenadores anteriores. */
  async delAlumno(alumnoId: number): Promise<Metricas> {
    return this.calcular(await this.entrenamientos.buscarPorAlumno(alumnoId));
  }

  /** US-42 y RN-05: las mismas métricas, sobre los entrenamientos de los planes que creó el entrenador vinculado. */
  async paraEntrenador(entrenadorId: number, alumnoId: number): Promise<Metricas> {
    const propios = await buscarEntrenamientosVisiblesParaEntrenador(this.entrenamientos, this.solicitudes, {
      entrenadorId, alumnoId, mensajeDeDenegacion: 'No tenés permiso para ver las métricas de este alumno.',
    });
    return this.calcular(propios);
  }

  private async calcular(entrenamientos: EntrenamientoGuardado[]): Promise<Metricas> {
    const planIds = [...new Set(entrenamientos.map((entrenamiento) => entrenamiento.planId))];
    const ejerciciosDeRutina = await this.entrenamientos.buscarEjerciciosDeRutinaDePlanes(planIds);
    return calcularMetricas(entrenamientos, prescritoSinRegistrar(entrenamientos, ejerciciosDeRutina), hoyDelServidor());
  }
}
