import { RepositorioDeSolicitudes } from '../../usuarios/dominio/repositorio-de-solicitudes.js';
import { vistaDeEntrenamiento, type VistaDeEntrenamiento } from '../dominio/entrenamiento.js';
import { RepositorioDeEntrenamientos } from '../dominio/repositorio-de-entrenamientos.js';
import { buscarEntrenamientosVisiblesParaEntrenador } from './entrenamientos-visibles-para-entrenador.js';

export interface HistorialDeEntrenamientos {
  entrenamientos: VistaDeEntrenamiento[];
}

/** Historial de entrenamientos: el alumno ve todos los suyos; el entrenador, los de los planes que él creó. */
export class ConsultarEntrenamientos {
  constructor(private readonly entrenamientos: RepositorioDeEntrenamientos, private readonly solicitudes: RepositorioDeSolicitudes) {}

  /** US-39 y RN-18: incluye planes eliminados y de entrenadores anteriores. */
  async delAlumno(alumnoId: number): Promise<HistorialDeEntrenamientos> {
    return { entrenamientos: (await this.entrenamientos.buscarPorAlumno(alumnoId)).map(vistaDeEntrenamiento) };
  }

  /** US-41 y RN-05: solo con la vinculación activa; un entrenador nuevo no hereda el historial de planes ajenos. */
  async paraEntrenador(entrenadorId: number, alumnoId: number): Promise<HistorialDeEntrenamientos> {
    const propios = await buscarEntrenamientosVisiblesParaEntrenador(this.entrenamientos, this.solicitudes, {
      entrenadorId, alumnoId, mensajeDeDenegacion: 'No tenés permiso para ver los entrenamientos de este alumno.',
    });
    return { entrenamientos: propios.map(vistaDeEntrenamiento) };
  }
}
