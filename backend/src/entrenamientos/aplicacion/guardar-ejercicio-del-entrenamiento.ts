import { hoyDelServidor } from '../../planes/dominio/fecha-calendario.js';
import {
  copiarPrescripcion, elegirEjercicioDelDia, exigirDiaDeRutina, exigirEntrenador, exigirPlanEnCurso, ordenEnElDia,
} from '../dominio/condiciones-de-registro.js';
import { EntrenamientoNoEncontradoError, vistaDeEntrenamiento, type DatosDeEjercicioAGuardar, type VistaDeEntrenamiento } from '../dominio/entrenamiento.js';
import { RepositorioDeEntrenamientos } from '../dominio/repositorio-de-entrenamientos.js';
import { validarSeriesDeUnEjercicio } from '../dominio/validar-series-realizadas.js';

/**
 * US-37: el alumno guarda un ejercicio del día por vez. El primero crea el entrenamiento de hoy para ese día de rutina;
 * los siguientes se suman a él y volver a guardar un ejercicio reemplaza sus series.
 */
export class GuardarEjercicioDelEntrenamiento {
  constructor(private readonly entrenamientos: RepositorioDeEntrenamientos, private readonly hoy: () => string = hoyDelServidor) {}

  async ejecutar(alumnoId: number, datos: DatosDeEjercicioAGuardar): Promise<VistaDeEntrenamiento> {
    // Las condiciones se revisan en el orden de RN-01, RN-08 y RN-11, bajo el bloqueo del alumno.
    const id = await this.entrenamientos.conAlumno(alumnoId, async (transaccion) => {
      exigirEntrenador(await transaccion.buscarVinculacion());
      const fecha = this.hoy();
      const plan = exigirPlanEnCurso(await transaccion.buscarPlanes(), fecha);
      const rutina = await transaccion.buscarRutina(plan.id);
      const dia = exigirDiaDeRutina(rutina, datos.dia);
      const ejerciciosDeRutina = await transaccion.buscarEjerciciosDeRutina(rutina!.id);
      const ejercicio = elegirEjercicioDelDia(ejerciciosDeRutina, dia, datos.ejercicioDeRutinaId);
      const series = validarSeriesDeUnEjercicio({ tipoDeMedicion: ejercicio.tipoDeMedicion, series: datos.series });

      const existente = await transaccion.buscarEntrenamientoDelDia(plan.id, dia, fecha);
      const entrenamientoId = existente?.id ?? await transaccion.crearEntrenamiento({ alumnoId, planId: plan.id, dia, fecha });
      const yaGuardado = existente?.ejercicios.find((elemento) => elemento.ejercicioDeRutinaId === ejercicio.id);
      if (yaGuardado) {
        await transaccion.reemplazarSeriesDelEjercicio(yaGuardado.id, series);
      } else {
        await transaccion.agregarEjercicio(entrenamientoId, {
          ejercicioDeRutinaId: ejercicio.id,
          ejercicioId: ejercicio.ejercicioId,
          orden: ordenEnElDia(ejerciciosDeRutina, ejercicio),
          tipoDeMedicion: ejercicio.tipoDeMedicion,
          prescripcion: copiarPrescripcion(ejercicio),
          series,
        });
      }
      return entrenamientoId;
    });
    const guardado = await this.entrenamientos.buscarPorId(id);
    if (!guardado) throw new EntrenamientoNoEncontradoError();
    return vistaDeEntrenamiento(guardado);
  }
}
