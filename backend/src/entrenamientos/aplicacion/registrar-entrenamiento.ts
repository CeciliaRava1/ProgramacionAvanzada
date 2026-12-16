import { hoyDelServidor } from '../../planes/dominio/fecha-calendario.js';
import {
  copiarPrescripcion, elegirEjerciciosDelDia, exigirDiaDeRutina, exigirEntrenador, exigirPlanEnCurso,
} from '../dominio/condiciones-de-registro.js';
import { EntrenamientoNoEncontradoError, vistaDeEntrenamiento, type DatosDeRegistro, type VistaDeEntrenamiento } from '../dominio/entrenamiento.js';
import { RepositorioDeEntrenamientos } from '../dominio/repositorio-de-entrenamientos.js';
import { validarSeriesRealizadas } from '../dominio/validar-series-realizadas.js';

/** US-37: el alumno registra lo que realizó en un día de la rutina de su plan vigente. */
export class RegistrarEntrenamiento {
  constructor(private readonly entrenamientos: RepositorioDeEntrenamientos, private readonly hoy: () => string = hoyDelServidor) {}

  async ejecutar(alumnoId: number, datos: DatosDeRegistro): Promise<VistaDeEntrenamiento> {
    // Las condiciones se revisan en el orden de RN-01, RN-08 y RN-11, bajo el bloqueo del alumno.
    const id = await this.entrenamientos.conAlumno(alumnoId, async (transaccion) => {
      exigirEntrenador(await transaccion.buscarVinculacion());
      const fecha = this.hoy();
      const plan = exigirPlanEnCurso(await transaccion.buscarPlanes(), fecha);
      const rutina = await transaccion.buscarRutina(plan.id);
      const dia = exigirDiaDeRutina(rutina, datos.dia);
      const ejerciciosDeRutina = await transaccion.buscarEjerciciosDeRutina(rutina!.id);
      const elegidos = elegirEjerciciosDelDia(ejerciciosDeRutina, dia, datos.ejercicios.map((ejercicio) => ejercicio.ejercicioDeRutinaId));
      const series = validarSeriesRealizadas(elegidos.map((ejercicio, indice) => ({ tipoDeMedicion: ejercicio.tipoDeMedicion, series: datos.ejercicios[indice].series })));
      return transaccion.registrar({
        alumnoId, planId: plan.id, dia, fecha,
        ejercicios: elegidos.map((ejercicio, indice) => ({
          ejercicioId: ejercicio.ejercicioId,
          orden: indice + 1,
          tipoDeMedicion: ejercicio.tipoDeMedicion,
          prescripcion: copiarPrescripcion(ejercicio),
          series: series[indice],
        })),
      });
    });
    const registrado = await this.entrenamientos.buscarPorId(id);
    if (!registrado) throw new EntrenamientoNoEncontradoError();
    return vistaDeEntrenamiento(registrado);
  }
}
