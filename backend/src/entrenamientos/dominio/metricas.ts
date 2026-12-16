import type { TipoDeMedicion } from '../../planes/dominio/ejercicio-de-rutina.js';
import type { EntrenamientoGuardado } from './entrenamiento.js';

/** Lo que las métricas necesitan de cada entrenamiento (sección 8 de las historias). */
export type EntrenamientoParaMetricas = Pick<EntrenamientoGuardado, 'id' | 'fecha' | 'planDiasPorSemana' | 'ejercicios'>;

export interface PuntoDeEvolucion {
  fecha: string;
  pesoMaximoKg: number;
}

export interface RecordPersonal {
  fecha: string;
  tipo: 'peso' | 'unaRm';
  valor: number;
}

/** En los ejercicios por tiempo, peso, 1RM, repeticiones, evolución y récords quedan vacíos (RN-20). */
export interface MetricasDeEjercicio {
  ejercicioId: number;
  nombre: string;
  tipoDeMedicion: TipoDeMedicion;
  seriesTotales: number;
  repeticionesTotales: number | null;
  rirPromedio: number | null;
  pesoMaximoKg: number | null;
  unaRmEstimadaKg: number | null;
  evolucionDelPeso: PuntoDeEvolucion[];
  records: RecordPersonal[];
}

export interface MetricasDeEntrenamiento {
  entrenamientoId: number;
  fecha: string;
  rirPromedio: number | null;
}

export interface AsistenciaDeSemana {
  /** Lunes de la semana, YYYY-MM-DD. */
  semana: string;
  diasConEntrenamiento: number;
  diasDeRutina: number | null;
}

export interface Metricas {
  hayDatos: boolean;
  seriesTotales: number;
  repeticionesTotales: number;
  rirPromedio: number | null;
  cumplimientoPorcentaje: number | null;
  porEjercicio: MetricasDeEjercicio[];
  porEntrenamiento: MetricasDeEntrenamiento[];
  asistenciaSemanal: AsistenciaDeSemana[];
}

/** Redondea a la cantidad de decimales indicada (1 para promedios y porcentajes, 2 para kilos). */
export function redondear(valor: number, decimales: number): number {
  const factor = 10 ** decimales;
  return Math.round((valor + Number.EPSILON) * factor) / factor;
}

/** Promedio redondeado a un decimal; null si no hay valores. */
export function promediar(todos: (number | null)[]): number | null {
  // Los valores vacíos (por ejemplo, un RIR que no se cargó) no cuentan.
  const valores = todos.filter((valor): valor is number => valor !== null);
  if (valores.length === 0) return null;
  return redondear(valores.reduce((suma, valor) => suma + valor, 0) / valores.length, 1);
}

/** Orden cronológico: por fecha y, en el mismo día, por orden de registro. */
export function ordenarCronologicamente<T extends { id: number; fecha: string }>(entrenamientos: readonly T[]): T[] {
  return [...entrenamientos].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id);
}
