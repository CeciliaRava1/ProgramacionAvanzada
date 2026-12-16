import { RepositorioDeSolicitudes } from '../../usuarios/dominio/repositorio-de-solicitudes.js';
import { AccesoAEntrenamientoDenegadoError, type EntrenamientoGuardado } from '../dominio/entrenamiento.js';
import { RepositorioDeEntrenamientos } from '../dominio/repositorio-de-entrenamientos.js';

/**
 * RN-05 y US-41/US-42: solo con la vinculación activa, y solo los entrenamientos de los planes que creó ese entrenador;
 * un entrenador nuevo no hereda el historial de planes ajenos.
 */
export async function buscarEntrenamientosVisiblesParaEntrenador(
  entrenamientos: RepositorioDeEntrenamientos,
  solicitudes: RepositorioDeSolicitudes,
  acceso: { entrenadorId: number; alumnoId: number; mensajeDeDenegacion: string },
): Promise<EntrenamientoGuardado[]> {
  const vinculacion = await solicitudes.buscarVinculacion(acceso.alumnoId);
  if (vinculacion?.entrenadorId !== acceso.entrenadorId) throw new AccesoAEntrenamientoDenegadoError(acceso.mensajeDeDenegacion);
  return (await entrenamientos.buscarPorAlumno(acceso.alumnoId)).filter((entrenamiento) => entrenamiento.entrenadorDelPlanId === acceso.entrenadorId);
}
