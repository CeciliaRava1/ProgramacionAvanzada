import type { TipoDeMedicion } from '../planes/limites-de-prescripcion.ts';

/** Valores de una serie tal como los escribe el alumno en el formulario. */
export interface BorradorDeSerie {
  repeticiones: string;
  duracionEnSegundos: string;
  pesoKg: string;
  rir: string;
}

export type CampoDeSerie = keyof BorradorDeSerie;
export type ErroresDeSerie = Partial<Record<CampoDeSerie, string>>;

/** Un ejercicio del formulario: el identificador es el ejercicio de rutina (registrar) o el del entrenamiento (modificar). */
export interface BorradorDeEjercicio {
  id: number;
  nombre: string;
  tipoDeMedicion: TipoDeMedicion;
  prescripcion: string;
  sugerencia: BorradorDeSerie;
  series: BorradorDeSerie[];
}

export interface SerieRealizada {
  repeticiones?: number;
  duracionEnSegundos?: number;
  pesoKg?: number | null;
  rir: number | null;
}

export interface SerieRegistrada {
  numero: number;
  repeticiones: number | null;
  duracionEnSegundos: number | null;
  pesoKg: number | null;
  rir: number | null;
}

/** Cuerpo del guardado de un ejercicio del día; el día y el ejercicio van en la URL. */
export interface CuerpoDeEjercicio {
  series: SerieRealizada[];
}

export interface CuerpoDeModificacion {
  ejercicios: { ejercicioDeEntrenamientoId: number; series: SerieRealizada[] }[];
}

export const MINIMO_DE_SERIES = 1;
export const MAXIMO_DE_SERIES = 5;

interface Limite {
  minimo: number;
  maximo: number;
  decimales: number;
  mensaje: string;
}

// RN-11 y RN-20: los rangos realizados son los mismos que los prescritos; el peso y el RIR son opcionales.
const LIMITES_REALIZADOS: Record<CampoDeSerie, Limite> = {
  repeticiones: { minimo: 0, maximo: 20, decimales: 0, mensaje: 'Ingresá repeticiones entre 0 y 20.' },
  duracionEnSegundos: { minimo: 5, maximo: 60, decimales: 0, mensaje: 'Ingresá una duración entre 5 y 60 s.' },
  pesoKg: { minimo: 0, maximo: 300, decimales: 2, mensaje: 'Ingresá un peso entre 0 y 300 kg, o dejalo vacío.' },
  rir: { minimo: 0, maximo: 8, decimales: 0, mensaje: 'Ingresá un RIR entre 0 y 8, o dejalo vacío.' },
};

/** Campos que el alumno puede dejar vacíos: se envían como null. */
const CAMPOS_OPCIONALES: CampoDeSerie[] = ['pesoKg', 'rir'];

export const CAMPOS_DE_SERIE_POR_TIPO: Record<TipoDeMedicion, CampoDeSerie[]> = {
  repeticiones: ['repeticiones', 'pesoKg', 'rir'],
  duracion: ['duracionEnSegundos', 'rir'],
};

/** Convierte el texto de un campo en número; acepta coma decimal y devuelve NaN si está vacío o no es un número. */
export function interpretarNumero(texto: string): number {
  const limpio = texto.trim().replace(',', '.');

  return limpio === '' || !/^-?\d+(\.\d+)?$/.test(limpio) ? NaN : Number(limpio);
}

function cumpleLimite(valor: number, limite: Limite): boolean {
  const factor = 10 ** limite.decimales;

  return Number.isFinite(valor) && valor >= limite.minimo && valor <= limite.maximo && Math.round(valor * factor) / factor === valor;
}

/** Errores de una serie según el tipo de medición del ejercicio; vacío si la serie es válida. */
export function validarSerie(tipo: TipoDeMedicion, serie: BorradorDeSerie): ErroresDeSerie {
  const errores: ErroresDeSerie = {};

  for (const campo of CAMPOS_DE_SERIE_POR_TIPO[tipo]) {
    if (CAMPOS_OPCIONALES.includes(campo) && serie[campo].trim() === '') {
      continue;
    }

    if (!cumpleLimite(interpretarNumero(serie[campo]), LIMITES_REALIZADOS[campo])) {
      errores[campo] = LIMITES_REALIZADOS[campo].mensaje;
    }
  }

  return errores;
}

/** Mensaje si la cantidad de series de un ejercicio está fuera de 1 a 5. */
export function validarCantidadDeSeries(cantidad: number): string | undefined {
  return Number.isSafeInteger(cantidad) && cantidad >= MINIMO_DE_SERIES && cantidad <= MAXIMO_DE_SERIES
    ? undefined
    : `Registrá entre ${MINIMO_DE_SERIES} y ${MAXIMO_DE_SERIES} series.`;
}

/** Errores de las series de un ejercicio, con las claves que usa el servidor: 'series' y 'series.1.repeticiones'. */
export function validarEjercicio(ejercicio: BorradorDeEjercicio): Record<string, string> {
  const errores: Record<string, string> = {};
  const errorDeCantidad = validarCantidadDeSeries(ejercicio.series.length);

  if (errorDeCantidad) {
    errores.series = errorDeCantidad;
  }

  ejercicio.series.forEach((serie, numero) => {
    for (const [campo, mensaje] of Object.entries(validarSerie(ejercicio.tipoDeMedicion, serie))) {
      errores[`series.${numero}.${campo}`] = mensaje;
    }
  });

  return errores;
}

/** Errores de todo el formulario de modificación, con las claves del servidor ('ejercicios.0.series.1.repeticiones'). */
export function validarEntrenamiento(ejercicios: BorradorDeEjercicio[]): Record<string, string> {
  return Object.assign({}, ...ejercicios.map((ejercicio, indice) => conPrefijoDeEjercicio(validarEjercicio(ejercicio), indice)));
}

/** Pasa las claves de un ejercicio suelto ('series.0.rir') a las del formulario ('ejercicios.2.series.0.rir'). */
export function conPrefijoDeEjercicio(errores: Record<string, string>, indice: number): Record<string, string> {
  return Object.fromEntries(Object.entries(errores).map(([clave, mensaje]) => [`ejercicios.${indice}.${clave}`, mensaje]));
}

function convertirSerie(tipo: TipoDeMedicion, serie: BorradorDeSerie): SerieRealizada {
  const opcional = (texto: string) => texto.trim() === '' ? null : interpretarNumero(texto);

  return tipo === 'duracion'
    ? { duracionEnSegundos: interpretarNumero(serie.duracionEnSegundos), rir: opcional(serie.rir) }
    : { repeticiones: interpretarNumero(serie.repeticiones), pesoKg: opcional(serie.pesoKg), rir: opcional(serie.rir) };
}

/** Cuerpo del PUT de un ejercicio del día: por tipo, solo sus campos. */
export function construirCuerpoDeEjercicio(ejercicio: BorradorDeEjercicio): CuerpoDeEjercicio {
  return { series: ejercicio.series.map(serie => convertirSerie(ejercicio.tipoDeMedicion, serie)) };
}

/** Cuerpo del PUT de modificación: solo cambian los valores de las series, nunca el día ni los ejercicios. */
export function construirCuerpoDeModificacion(ejercicios: BorradorDeEjercicio[]): CuerpoDeModificacion {
  return {
    ejercicios: ejercicios.map(ejercicio => ({
      ejercicioDeEntrenamientoId: ejercicio.id,
      series: construirCuerpoDeEjercicio(ejercicio).series,
    })),
  };
}

const formatoDeNumero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

/** "Serie 1: 10 rep · 20 kg · RIR 2" o "Serie 1: 30 s"; el peso y el RIR se omiten si no se cargaron. */
export function formatearSerie(tipo: TipoDeMedicion, serie: SerieRegistrada): string {
  const valores = tipo === 'duracion'
    ? [`${serie.duracionEnSegundos} s`]
    : [`${serie.repeticiones} rep`, serie.pesoKg === null ? '' : `${formatoDeNumero.format(serie.pesoKg)} kg`];

  return `Serie ${serie.numero}: ${[...valores, serie.rir === null ? '' : 'RIR ' + serie.rir].filter(Boolean).join(' · ')}`;
}

/** Serie vacía para agregar una fila al formulario. */
export function serieVacia(): BorradorDeSerie {
  return { repeticiones: '', duracionEnSegundos: '', pesoKg: '', rir: '' };
}

/** Serie del formulario precargada con lo ya registrado (para modificar). */
export function borradorDeSerieRegistrada(serie: SerieRegistrada): BorradorDeSerie {
  const texto = (valor: number | null) => valor === null ? '' : String(valor);

  return {
    repeticiones: texto(serie.repeticiones),
    duracionEnSegundos: texto(serie.duracionEnSegundos),
    pesoKg: texto(serie.pesoKg),
    rir: texto(serie.rir),
  };
}
