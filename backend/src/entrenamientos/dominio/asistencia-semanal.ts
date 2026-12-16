import type { AsistenciaDeSemana, EntrenamientoParaMetricas } from './metricas.js';

/** Lunes (YYYY-MM-DD) de la semana de una fecha de calendario. */
export function lunesDeLaSemana(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const momento = new Date(Date.UTC(anio, mes - 1, dia));
  const diasDesdeElLunes = (momento.getUTCDay() + 6) % 7;
  momento.setUTCDate(momento.getUTCDate() - diasDesdeElLunes);
  return momento.toISOString().slice(0, 10);
}

/**
 * Métrica 8 y RN-13: días distintos con entrenamiento por semana (de lunes a domingo) frente a los días de la rutina.
 * Si en una semana hay entrenamientos de varios planes se toma el mayor; null si ningún plan los tiene definidos.
 */
export function calcularAsistenciaSemanal(entrenamientos: readonly EntrenamientoParaMetricas[]): AsistenciaDeSemana[] {
  const semanas = new Map<string, { fechas: Set<string>; diasDeRutina: number | null }>();
  for (const { fecha, planDiasPorSemana } of entrenamientos) {
    const semana = lunesDeLaSemana(fecha);
    const acumulado = semanas.get(semana) ?? { fechas: new Set<string>(), diasDeRutina: null };
    acumulado.fechas.add(fecha);
    if (planDiasPorSemana !== null) acumulado.diasDeRutina = Math.max(acumulado.diasDeRutina ?? 0, planDiasPorSemana);
    semanas.set(semana, acumulado);
  }
  return [...semanas.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([semana, { fechas, diasDeRutina }]) => ({ semana, diasConEntrenamiento: fechas.size, diasDeRutina }));
}
