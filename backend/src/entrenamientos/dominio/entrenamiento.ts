import type { TipoDeMedicion } from '../../planes/dominio/ejercicio-de-rutina.js';

/** Valores realizados en una serie (RN-11, RN-20): repeticiones con peso opcional, o duración sin peso; RIR opcional. */
export interface SerieRealizada {
  numero: number;
  repeticiones: number | null;
  duracionEnSegundos: number | null;
  pesoKg: number | null;
  rir: number | null;
}

/** Copia de lo que indicaba la rutina al registrar; no cambia si la rutina se modifica después. */
export interface Prescripcion {
  series: number;
  repeticiones: number | null;
  duracionEnSegundos: number | null;
  pesoKg: number | null;
  rir: number | null;
}

export interface EjercicioRealizado {
  id: number;
  /** Ejercicio de la rutina del que salió; null en registros anteriores al guardado por ejercicio. */
  ejercicioDeRutinaId: number | null;
  ejercicioId: number;
  nombre: string;
  tipoDeMedicion: TipoDeMedicion;
  prescripcion: Prescripcion;
  series: SerieRealizada[];
}

export interface EntrenamientoGuardado {
  id: number;
  alumnoId: number;
  planId: number;
  planNombre: string;
  /** Entrenador que creó el plan; decide qué entrenamientos ve cada entrenador (US-41). */
  entrenadorDelPlanId: number | null;
  /** Días por semana del plan, para la asistencia semanal; null si el alumno todavía no los eligió. */
  planDiasPorSemana: number | null;
  dia: number;
  /** YYYY-MM-DD, fecha del servidor al registrar. */
  fecha: string;
  ejercicios: EjercicioRealizado[];
}

export interface EjercicioARegistrar {
  ejercicioDeRutinaId: number;
  ejercicioId: number;
  orden: number;
  tipoDeMedicion: TipoDeMedicion;
  prescripcion: Prescripcion;
  series: SerieRealizada[];
}

/** Entrenamiento del día que se crea al guardar su primer ejercicio. */
export interface EntrenamientoNuevo {
  alumnoId: number;
  planId: number;
  dia: number;
  fecha: string;
}

export type VistaDeEntrenamiento = Omit<EntrenamientoGuardado, 'alumnoId' | 'entrenadorDelPlanId' | 'planDiasPorSemana'>;

/** Valores de una serie tal como llegan; los rangos se validan en el dominio. */
export interface SerieIngresada {
  repeticiones: number | null;
  duracionEnSegundos: number | null;
  pesoKg: number | null;
  rir: number | null;
}

/** Un ejercicio del día, guardado por separado (US-37). */
export interface DatosDeEjercicioAGuardar {
  dia: unknown;
  ejercicioDeRutinaId: number;
  series: SerieIngresada[];
}

export interface DatosDeModificacion {
  ejercicios: { ejercicioDeEntrenamientoId: number; series: SerieIngresada[] }[];
}

export type ErroresDeCampoDeEntrenamiento = Record<string, string>;

export class DatosDeEntrenamientoInvalidosError extends Error {
  constructor(readonly erroresDeCampo: ErroresDeCampoDeEntrenamiento) { super('Revisá los datos del entrenamiento.'); }
}

/** El alumno no está en condiciones de registrar: sin entrenador, sin plan vigente o antes de la fecha de inicio. */
export class RegistroNoDisponibleError extends Error {}

export class EntrenamientoNoEncontradoError extends Error {
  constructor() { super('El entrenamiento ya no está disponible.'); }
}

export class AccesoAEntrenamientoDenegadoError extends Error {}

export function vistaDeEntrenamiento({ id, planId, planNombre, dia, fecha, ejercicios }: EntrenamientoGuardado): VistaDeEntrenamiento {
  return { id, planId, planNombre, dia, fecha, ejercicios };
}
