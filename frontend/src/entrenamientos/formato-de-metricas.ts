import { formatearFecha } from '../planes/fechas-del-plan.ts';
import type { AsistenciaDeSemana, RecordPersonal } from './metricas-de-entrenamiento.ts';

/** Valor que no aplica, como el peso de un ejercicio por tiempo (RN-20). */
export const SIN_VALOR = '—';

/** Número con coma decimal y a lo sumo la cantidad de decimales indicada. */
export function formatearDecimal(valor: number, decimales: number): string {
  const factor = 10 ** decimales;

  return String(Math.round(valor * factor) / factor).replace('.', ',');
}

export function formatearCantidad(valor: number | null): string {
  return valor === null ? SIN_VALOR : String(valor);
}

export function formatearKilos(valor: number | null): string {
  return valor === null ? SIN_VALOR : formatearDecimal(valor, 2) + ' kg';
}

export function formatearRir(valor: number | null): string {
  return valor === null ? SIN_VALOR : formatearDecimal(valor, 1);
}

export function formatearPorcentaje(valor: number | null): string {
  return valor === null ? SIN_VALOR : formatearDecimal(valor, 1) + ' %';
}

/** "Semana del DD/MM/YYYY · X de Y días"; sin rutina definida muestra solo los días entrenados. */
export function formatearAsistencia(asistencia: AsistenciaDeSemana): string {
  const inicio = 'Semana del ' + formatearFecha(asistencia.semana) + ' · ';

  if (asistencia.diasDeRutina === null) {
    return inicio + asistencia.diasConEntrenamiento + (asistencia.diasConEntrenamiento === 1 ? ' día' : ' días');
  }

  return inicio + asistencia.diasConEntrenamiento + ' de ' + asistencia.diasDeRutina + (asistencia.diasDeRutina === 1 ? ' día' : ' días');
}

export function nombreDelRecord(tipo: RecordPersonal['tipo']): string {
  return tipo === 'peso' ? 'Peso máximo' : '1RM estimada';
}
