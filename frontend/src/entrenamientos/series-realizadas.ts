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
  incluido: boolean;
  series: BorradorDeSerie[];
}

export interface SerieRealizada {
  repeticiones?: number;
  duracionEnSegundos?: number;
  pesoKg?: number;
  rir: number | null;
}

export interface SerieRegistrada {
  numero: number;
  repeticiones: number | null;
  duracionEnSegundos: number | null;
  pesoKg: number | null;
  rir: number | null;
}

export interface CuerpoDeRegistro {
  dia: number;
  ejercicios: { ejercicioDeRutinaId: number; series: SerieRealizada[] }[];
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

// RN-11 y RN-20: los rangos realizados son los mismos que los prescritos; el peso es obligatorio por repeticiones y el RIR es opcional.
const LIMITES_REALIZADOS: Record<CampoDeSerie, Limite> = {
  repeticiones: { minimo: 0, maximo: 20, decimales: 0, mensaje: 'Ingresá repeticiones entre 0 y 20.' },
  duracionEnSegundos: { minimo: 5, maximo: 60, decimales: 0, mensaje: 'Ingresá una duración entre 5 y 60 s.' },
  pesoKg: { minimo: 0, maximo: 300, decimales: 2, mensaje: 'Ingresá un peso entre 0 y 300 kg, con hasta dos decimales.' },
  rir: { minimo: 0, maximo: 8, decimales: 0, mensaje: 'Ingresá un RIR entre 0 y 8, o dejalo vacío.' },
};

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
    if (campo === 'rir' && serie.rir.trim() === '') {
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

/**
 * Errores de todo el formulario con las mismas claves que usa el servidor
 * ('ejercicios.0.series.1.repeticiones', 'ejercicios.0.series', 'ejercicios'); el índice es el del formulario.
 */
export function validarEntrenamiento(ejercicios: BorradorDeEjercicio[]): Record<string, string> {
  const errores: Record<string, string> = {};

  if (!ejercicios.some(ejercicio => ejercicio.incluido)) {
    errores.ejercicios = 'Marcá al menos un ejercicio que hayas hecho.';
  }

  ejercicios.forEach((ejercicio, indice) => {
    if (!ejercicio.incluido) {
      return;
    }

    const errorDeCantidad = validarCantidadDeSeries(ejercicio.series.length);

    if (errorDeCantidad) {
      errores[`ejercicios.${indice}.series`] = errorDeCantidad;
    }

    ejercicio.series.forEach((serie, numero) => {
      for (const [campo, mensaje] of Object.entries(validarSerie(ejercicio.tipoDeMedicion, serie))) {
        errores[`ejercicios.${indice}.series.${numero}.${campo}`] = mensaje;
      }
    });
  });

  return errores;
}

function convertirSerie(tipo: TipoDeMedicion, serie: BorradorDeSerie): SerieRealizada {
  const rir = serie.rir.trim() === '' ? null : interpretarNumero(serie.rir);

  return tipo === 'duracion'
    ? { duracionEnSegundos: interpretarNumero(serie.duracionEnSegundos), rir }
    : { repeticiones: interpretarNumero(serie.repeticiones), pesoKg: interpretarNumero(serie.pesoKg), rir };
}

/** Cuerpo del POST: solo los ejercicios marcados como hechos y, por tipo, solo sus campos. */
export function construirCuerpoDeRegistro(dia: number, ejercicios: BorradorDeEjercicio[]): CuerpoDeRegistro {
  return {
    dia,
    ejercicios: ejercicios.filter(ejercicio => ejercicio.incluido).map(ejercicio => ({
      ejercicioDeRutinaId: ejercicio.id,
      series: ejercicio.series.map(serie => convertirSerie(ejercicio.tipoDeMedicion, serie)),
    })),
  };
}

/** Cuerpo del PUT: solo cambian los valores de las series, nunca el día ni los ejercicios. */
export function construirCuerpoDeModificacion(ejercicios: BorradorDeEjercicio[]): CuerpoDeModificacion {
  return {
    ejercicios: ejercicios.filter(ejercicio => ejercicio.incluido).map(ejercicio => ({
      ejercicioDeEntrenamientoId: ejercicio.id,
      series: ejercicio.series.map(serie => convertirSerie(ejercicio.tipoDeMedicion, serie)),
    })),
  };
}

/**
 * Traduce los índices de ejercicio de las claves del servidor (que cuentan solo los ejercicios enviados)
 * a los índices del formulario, donde también están los ejercicios que el alumno no hizo.
 */
export function reubicarErroresDeCampo(errores: Record<string, string>, ejercicios: BorradorDeEjercicio[]): Record<string, string> {
  const indicesEnviados = ejercicios.flatMap((ejercicio, indice) => ejercicio.incluido ? [indice] : []);
  const reubicados: Record<string, string> = {};

  for (const [clave, mensaje] of Object.entries(errores)) {
    const coincidencia = /^ejercicios\.(\d+)(\..*)?$/.exec(clave);
    const indice = coincidencia ? indicesEnviados[Number(coincidencia[1])] : undefined;
    reubicados[coincidencia && indice !== undefined ? `ejercicios.${indice}${coincidencia[2] ?? ''}` : clave] = mensaje;
  }

  return reubicados;
}

const formatoDeNumero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

/** "Serie 1: 10 rep · 20 kg · RIR 2" o "Serie 1: 30 s"; el RIR se omite si no se cargó. */
export function formatearSerie(tipo: TipoDeMedicion, serie: SerieRegistrada): string {
  const valores = tipo === 'duracion'
    ? [`${serie.duracionEnSegundos} s`]
    : [`${serie.repeticiones} rep`, `${formatoDeNumero.format(serie.pesoKg ?? 0)} kg`];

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
