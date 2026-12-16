import type { EjercicioPublico } from './ejercicio.js';

export const tiposDeMedicion = ['repeticiones', 'duracion'] as const;
export type TipoDeMedicion = (typeof tiposDeMedicion)[number];

export interface DatosDeEjercicioDeRutina {
  /** Día de la rutina en el que se hace el ejercicio, de 1 a los días de entrenamiento (US-33). */
  dia: number;
  cantidadDeSeries: number;
  tipoDeMedicion: TipoDeMedicion;
  repeticionesRecomendadas: number | null;
  duracionRecomendadaEnSegundos: number | null;
  pesoRecomendadoKg: number | null;
  descansoEnSegundos: number | null;
  rirRecomendado: number | null;
}
export interface EjercicioDeRutina extends DatosDeEjercicioDeRutina { id: number; rutinaId: number; ejercicioId: number; }
export interface EjercicioDeRutinaDetallado extends EjercicioDeRutina { ejercicio: EjercicioPublico; }
export type ErroresDeCampoDeEjercicioDeRutina = Partial<Record<keyof DatosDeEjercicioDeRutina, string>>;

export class DatosDeEjercicioDeRutinaInvalidosError extends Error {
  constructor(readonly erroresDeCampo: ErroresDeCampoDeEjercicioDeRutina) { super('Revisá las indicaciones del ejercicio.'); }
}

export function esEnteroEntre(valor: number | null, minimo: number, maximo: number): boolean {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

export function esPesoValido(peso: number): boolean {
  return Number.isFinite(peso) && peso >= 0 && peso <= 300 && Math.round(peso * 100) / 100 === peso;
}

/** Mensaje si el día no existe en la rutina; null si es válido. */
export function comprobarDia(dia: unknown, diasDeEntrenamiento: number): string | null {
  return esEnteroEntre(dia as number | null, 1, diasDeEntrenamiento) ? null : `Elegí un día entre 1 y ${diasDeEntrenamiento}.`;
}

/** Se usa dentro del bloqueo de la rutina, cuando sus días ya están fijos. */
export function exigirDia(dia: unknown, diasDeEntrenamiento: number): void {
  const error = comprobarDia(dia, diasDeEntrenamiento);
  if (error) throw new DatosDeEjercicioDeRutinaInvalidosError({ dia: error });
}

/** RN-10 y RN-20: el tipo de medición decide si se prescriben repeticiones o duración, y si lleva peso. */
export function validarEjercicioDeRutina(datos: DatosDeEjercicioDeRutina, diasDeEntrenamiento: number): DatosDeEjercicioDeRutina {
  const { dia, cantidadDeSeries, tipoDeMedicion, repeticionesRecomendadas, duracionRecomendadaEnSegundos, pesoRecomendadoKg, descansoEnSegundos, rirRecomendado } = datos;
  const errores: ErroresDeCampoDeEjercicioDeRutina = {};
  const errorDeDia = comprobarDia(dia, diasDeEntrenamiento);
  if (errorDeDia) errores.dia = errorDeDia;
  const porRepeticiones = tipoDeMedicion === 'repeticiones';

  if (!esEnteroEntre(cantidadDeSeries, 1, 5)) errores.cantidadDeSeries = 'Ingresá una cantidad de series entre 1 y 5.';
  if (!tiposDeMedicion.includes(tipoDeMedicion)) errores.tipoDeMedicion = 'Elegí si el ejercicio se mide por repeticiones o por duración.';

  if (porRepeticiones) {
    if (!esEnteroEntre(repeticionesRecomendadas, 0, 20)) errores.repeticionesRecomendadas = 'Ingresá entre 0 y 20 repeticiones.';
    if (duracionRecomendadaEnSegundos !== null) errores.duracionRecomendadaEnSegundos = 'Un ejercicio por repeticiones no lleva duración.';
    if (pesoRecomendadoKg !== null && !esPesoValido(pesoRecomendadoKg)) errores.pesoRecomendadoKg = 'Ingresá un peso entre 0 y 300 kg, con hasta dos decimales.';
  } else if (tipoDeMedicion === 'duracion') {
    if (repeticionesRecomendadas !== null) errores.repeticionesRecomendadas = 'Un ejercicio por duración no lleva repeticiones.';
    if (!esEnteroEntre(duracionRecomendadaEnSegundos, 5, 60)) errores.duracionRecomendadaEnSegundos = 'Ingresá una duración entre 5 y 60 segundos.';
    if (pesoRecomendadoKg !== null) errores.pesoRecomendadoKg = 'Un ejercicio por duración no lleva peso.';
  }

  // El RIR es opcional; si se indica, va de 0 a 8.
  if (rirRecomendado !== null && !esEnteroEntre(rirRecomendado, 0, 8)) errores.rirRecomendado = 'Ingresá un RIR entre 0 y 8, o dejalo vacío.';
  if (!esEnteroEntre(descansoEnSegundos, 30, 300)) errores.descansoEnSegundos = 'Ingresá un descanso entre 30 segundos y 5 minutos.';
  if (Object.keys(errores).length) throw new DatosDeEjercicioDeRutinaInvalidosError(errores);

  return {
    dia,
    cantidadDeSeries,
    tipoDeMedicion,
    repeticionesRecomendadas: porRepeticiones ? repeticionesRecomendadas : null,
    duracionRecomendadaEnSegundos: porRepeticiones ? null : duracionRecomendadaEnSegundos,
    pesoRecomendadoKg: porRepeticiones ? pesoRecomendadoKg ?? null : null,
    descansoEnSegundos,
    rirRecomendado,
  };
}
