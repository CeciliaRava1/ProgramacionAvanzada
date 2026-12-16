import { emparejarEjercicios, exigirEntrenamientoPropio } from '../dominio/condiciones-de-modificacion.js';
import { EntrenamientoNoEncontradoError, vistaDeEntrenamiento, type DatosDeModificacion, type VistaDeEntrenamiento } from '../dominio/entrenamiento.js';
import { RepositorioDeEntrenamientos } from '../dominio/repositorio-de-entrenamientos.js';
import { validarSeriesRealizadas } from '../dominio/validar-series-realizadas.js';

/** US-38: el alumno corrige los valores de un entrenamiento suyo, sin plazo y aunque el plan ya no esté vigente. */
export class ModificarEntrenamiento {
  constructor(private readonly entrenamientos: RepositorioDeEntrenamientos) {}

  async ejecutar(alumnoId: number, id: number, datos: DatosDeModificacion): Promise<VistaDeEntrenamiento> {
    const entrenamiento = exigirEntrenamientoPropio(await this.entrenamientos.buscarPorId(id), alumnoId);
    const ejercicios = emparejarEjercicios(entrenamiento, datos.ejercicios.map((ejercicio) => ejercicio.ejercicioDeEntrenamientoId));
    const series = validarSeriesRealizadas(ejercicios.map((ejercicio, indice) => ({ tipoDeMedicion: ejercicio.tipoDeMedicion, series: datos.ejercicios[indice].series })));
    await this.entrenamientos.reemplazarSeries(id, new Map(ejercicios.map((ejercicio, indice) => [ejercicio.id, series[indice]])));
    const modificado = await this.entrenamientos.buscarPorId(id);
    if (!modificado) throw new EntrenamientoNoEncontradoError();
    return vistaDeEntrenamiento(modificado);
  }
}
