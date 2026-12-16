import { esRegistroConClaves } from '../validacion.ts';
import type { TipoDeMedicion } from '../planes/limites-de-prescripcion.ts';

export interface PuntoDeEvolucionDelPeso {
  fecha: string;
  pesoMaximoKg: number;
}

export interface RecordPersonal {
  fecha: string;
  tipo: 'peso' | 'unaRm';
  valor: number;
}

export interface MetricasDeEjercicio {
  ejercicioId: number;
  nombre: string;
  tipoDeMedicion: TipoDeMedicion;
  seriesTotales: number;
  repeticionesTotales: number | null;
  rirPromedio: number | null;
  pesoMaximoKg: number | null;
  unaRmEstimadaKg: number | null;
  evolucionDelPeso: PuntoDeEvolucionDelPeso[];
  records: RecordPersonal[];
}

export interface RirDeEntrenamiento {
  entrenamientoId: number;
  fecha: string;
  rirPromedio: number | null;
}

export interface AsistenciaDeSemana {
  semana: string;
  diasConEntrenamiento: number;
  diasDeRutina: number | null;
}

export interface MetricasDeEntrenamiento {
  hayDatos: boolean;
  seriesTotales: number;
  repeticionesTotales: number;
  rirPromedio: number | null;
  cumplimientoPorcentaje: number | null;
  porEjercicio: MetricasDeEjercicio[];
  porEntrenamiento: RirDeEntrenamiento[];
  asistenciaSemanal: AsistenciaDeSemana[];
}

export class ErrorDeMetricasDeEntrenamiento extends Error {
  readonly estado: number;

  constructor(mensaje: string, estado = 0) {
    super(mensaje);
    this.estado = estado;
  }
}

const esIdentificador = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0 && valor <= 4_294_967_295;

const esCantidad = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 0;

const esEnteroEntre = (valor: unknown, minimo: number, maximo: number): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= minimo && valor <= maximo;

const esNoNegativo = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isFinite(valor) && valor >= 0;

const esRir = (valor: unknown): valor is number | null =>
  valor === null || typeof valor === 'number' && Number.isFinite(valor) && valor >= 0 && valor <= 8;

const esTexto = (valor: unknown): valor is string => typeof valor === 'string' && valor.trim().length > 0;

function esFecha(valor: unknown): valor is string {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }

  const fecha = new Date(valor + 'T00:00:00Z');

  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

function esPuntoDeEvolucion(valor: unknown): valor is PuntoDeEvolucionDelPeso {
  return esRegistroConClaves(valor, ['fecha', 'pesoMaximoKg']) && esFecha(valor.fecha) && esNoNegativo(valor.pesoMaximoKg);
}

function esRecordPersonal(valor: unknown): valor is RecordPersonal {
  return esRegistroConClaves(valor, ['fecha', 'tipo', 'valor']) &&
    esFecha(valor.fecha) &&
    (valor.tipo === 'peso' || valor.tipo === 'unaRm') &&
    esNoNegativo(valor.valor);
}

const CLAVES_DE_EJERCICIO = [
  'ejercicioId', 'nombre', 'tipoDeMedicion', 'seriesTotales', 'repeticionesTotales', 'rirPromedio',
  'pesoMaximoKg', 'unaRmEstimadaKg', 'evolucionDelPeso', 'records',
];

function esMetricasDeEjercicio(valor: unknown): valor is MetricasDeEjercicio {
  if (!esRegistroConClaves(valor, CLAVES_DE_EJERCICIO) || !Array.isArray(valor.evolucionDelPeso) || !Array.isArray(valor.records)) {
    return false;
  }

  const comunes = esIdentificador(valor.ejercicioId) && esTexto(valor.nombre) && esCantidad(valor.seriesTotales) && esRir(valor.rirPromedio);

  // RN-20: los ejercicios por tiempo no cuentan en peso, 1RM, repeticiones ni récords.
  if (valor.tipoDeMedicion === 'duracion') {
    return comunes &&
      valor.repeticionesTotales === null &&
      valor.pesoMaximoKg === null &&
      valor.unaRmEstimadaKg === null &&
      valor.evolucionDelPeso.length === 0 &&
      valor.records.length === 0;
  }

  return valor.tipoDeMedicion === 'repeticiones' &&
    comunes &&
    esCantidad(valor.repeticionesTotales) &&
    (valor.pesoMaximoKg === null || esNoNegativo(valor.pesoMaximoKg)) &&
    (valor.unaRmEstimadaKg === null || esNoNegativo(valor.unaRmEstimadaKg)) &&
    valor.evolucionDelPeso.every(esPuntoDeEvolucion) &&
    valor.records.every(esRecordPersonal);
}

function esRirDeEntrenamiento(valor: unknown): valor is RirDeEntrenamiento {
  return esRegistroConClaves(valor, ['entrenamientoId', 'fecha', 'rirPromedio']) &&
    esIdentificador(valor.entrenamientoId) &&
    esFecha(valor.fecha) &&
    esRir(valor.rirPromedio);
}

function esAsistenciaDeSemana(valor: unknown): valor is AsistenciaDeSemana {
  return esRegistroConClaves(valor, ['semana', 'diasConEntrenamiento', 'diasDeRutina']) &&
    esFecha(valor.semana) &&
    esEnteroEntre(valor.diasConEntrenamiento, 0, 7) &&
    (valor.diasDeRutina === null || esEnteroEntre(valor.diasDeRutina, 1, 6));
}

const CLAVES_DE_METRICAS = [
  'hayDatos', 'seriesTotales', 'repeticionesTotales', 'rirPromedio', 'cumplimientoPorcentaje',
  'porEjercicio', 'porEntrenamiento', 'asistenciaSemanal',
];

/** Valida la respuesta de las métricas de entrenamiento (US-40, US-42). */
export function esMetricasDeEntrenamiento(valor: unknown): valor is MetricasDeEntrenamiento {
  return esRegistroConClaves(valor, CLAVES_DE_METRICAS) &&
    typeof valor.hayDatos === 'boolean' &&
    esCantidad(valor.seriesTotales) &&
    esCantidad(valor.repeticionesTotales) &&
    esRir(valor.rirPromedio) &&
    (valor.cumplimientoPorcentaje === null || esNoNegativo(valor.cumplimientoPorcentaje)) &&
    Array.isArray(valor.porEjercicio) &&
    valor.porEjercicio.every(esMetricasDeEjercicio) &&
    Array.isArray(valor.porEntrenamiento) &&
    valor.porEntrenamiento.every(esRirDeEntrenamiento) &&
    Array.isArray(valor.asistenciaSemanal) &&
    valor.asistenciaSemanal.every(esAsistenciaDeSemana);
}

function respuestaInvalida(): never {
  throw new ErrorDeMetricasDeEntrenamiento('No se pudieron consultar las métricas: la respuesta del servidor no es válida.');
}

async function consultar(url: string, mensajeDe403: string, senal: AbortSignal): Promise<MetricasDeEntrenamiento> {
  let respuesta: Response;

  try {
    respuesta = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new ErrorDeMetricasDeEntrenamiento('No se pudieron consultar las métricas. Revisá la conexión.');
  }

  if (!respuesta.ok) {
    const mensajes: Record<number, string> = {
      401: 'Tu sesión venció. Volvé a iniciar sesión.',
      403: mensajeDe403,
      503: 'No se pudo recuperar tu sesión. Intentá nuevamente.',
    };

    throw new ErrorDeMetricasDeEntrenamiento(mensajes[respuesta.status] ?? 'No se pudieron consultar las métricas. Intentá nuevamente.', respuesta.status);
  }

  if (respuesta.status !== 200) {
    respuestaInvalida();
  }

  const valor: unknown = await respuesta.json().catch(() => respuestaInvalida());

  if (!esMetricasDeEntrenamiento(valor)) {
    respuestaInvalida();
  }

  return valor;
}

/** US-40: métricas de los entrenamientos propios del alumno. */
export function consultarMisMetricas(senal: AbortSignal): Promise<MetricasDeEntrenamiento> {
  return consultar(
    'http://127.0.0.1:3000/usuarios/mi-planificacion/metricas',
    'No tenés permiso para consultar estas métricas.',
    senal,
  );
}

/** US-42: métricas de un alumno vinculado al entrenador. */
export async function consultarMetricasDelAlumno(alumnoId: number, senal: AbortSignal): Promise<MetricasDeEntrenamiento> {
  if (!esIdentificador(alumnoId)) {
    throw new ErrorDeMetricasDeEntrenamiento('Seleccioná un alumno válido.', 400);
  }

  return consultar(
    'http://127.0.0.1:3000/usuarios/alumnos/' + alumnoId + '/metricas',
    'No tenés acceso a las métricas de este alumno.',
    senal,
  );
}
