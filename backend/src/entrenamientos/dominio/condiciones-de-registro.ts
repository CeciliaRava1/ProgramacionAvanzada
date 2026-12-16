import type { Vinculacion } from '../../usuarios/dominio/solicitud-de-entrenador.js';
import { comprobarDia, type EjercicioDeRutina } from '../../planes/dominio/ejercicio-de-rutina.js';
import type { PlanConBaja } from '../../planes/dominio/plan-de-entrenamiento.js';
import type { RutinaGuardada } from '../../planes/dominio/rutina.js';
import { elegirPlanVigente } from '../../planes/dominio/vigencia-del-plan.js';
import { DatosDeEntrenamientoInvalidosError, RegistroNoDisponibleError, type Prescripcion } from './entrenamiento.js';

/** RN-01: solo registra quien tiene un entrenador asignado. */
export function exigirEntrenador(vinculacion: Vinculacion | null): void {
  if (!vinculacion) throw new RegistroNoDisponibleError('Necesitás un entrenador para registrar entrenamientos.');
}

/** RN-08: se registra sobre el plan vigente, desde su fecha de inicio. */
export function exigirPlanEnCurso(planes: PlanConBaja[], hoy: string): PlanConBaja {
  const plan = elegirPlanVigente(planes, hoy);
  if (!plan) throw new RegistroNoDisponibleError('No tenés un plan vigente.');
  if (plan.fechaDeInicio === null) throw new RegistroNoDisponibleError('Definí la fecha de inicio de tu plan.');
  if (plan.fechaDeInicio > hoy) throw new RegistroNoDisponibleError('El plan todavía no empezó.');
  return plan;
}

/** El día debe existir en la rutina del plan (RN-11). */
export function exigirDiaDeRutina(rutina: RutinaGuardada | null, dia: unknown): number {
  if (!rutina) throw new DatosDeEntrenamientoInvalidosError({ dia: 'Tu plan todavía no tiene una rutina.' });
  const error = comprobarDia(dia, rutina.diasDeEntrenamiento);
  if (error) throw new DatosDeEntrenamientoInvalidosError({ dia: error });
  return dia as number;
}

/** El ejercicio indicado debe ser del día elegido de la rutina. */
export function elegirEjercicioDelDia(ejerciciosDeRutina: EjercicioDeRutina[], dia: number, id: number): EjercicioDeRutina {
  const ejercicio = ejerciciosDeRutina.find((elemento) => elemento.id === id && elemento.dia === dia);
  if (!ejercicio) throw new DatosDeEntrenamientoInvalidosError({ ejercicioDeRutinaId: 'El ejercicio no pertenece a ese día de la rutina.' });
  return ejercicio;
}

/** Posición del ejercicio dentro de su día: el entrenamiento se muestra en el orden de la rutina, no en el de guardado. */
export function ordenEnElDia(ejerciciosDeRutina: EjercicioDeRutina[], ejercicio: EjercicioDeRutina): number {
  return ejerciciosDeRutina.filter((elemento) => elemento.dia === ejercicio.dia).findIndex((elemento) => elemento.id === ejercicio.id) + 1;
}

/** Copia la indicación de la rutina para que el entrenamiento la conserve aunque la rutina cambie. */
export function copiarPrescripcion(ejercicio: EjercicioDeRutina): Prescripcion {
  return {
    series: ejercicio.cantidadDeSeries,
    repeticiones: ejercicio.repeticionesRecomendadas,
    duracionEnSegundos: ejercicio.duracionRecomendadaEnSegundos,
    pesoKg: ejercicio.pesoRecomendadoKg,
    rir: ejercicio.rirRecomendado,
  };
}
