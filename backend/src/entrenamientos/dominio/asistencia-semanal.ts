import type { AsistenciaDeSemana, EntrenamientoParaMetricas } from './metricas.js';

/** Lunes (YYYY-MM-DD) de la semana de una fecha de calendario. */
export function lunesDeLaSemana(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const momento = new Date(Date.UTC(anio, mes - 1, dia));
  const diasDesdeElLunes = (momento.getUTCDay() + 6) % 7;
  momento.setUTCDate(momento.getUTCDate() - diasDesdeElLunes);
  return momento.toISOString().slice(0, 10);
}

/** Lunes de la semana siguiente. */
function lunesSiguiente(lunes: string): string {
  const [anio, mes, dia] = lunes.split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia + 7)).toISOString().slice(0, 10);
}

/**
 * Métrica 8 y RN-13: días distintos con entrenamiento por semana (de lunes a domingo) frente a los días de la rutina.
 * Si en una semana hay entrenamientos de varios planes se toma el mayor; null si ningún plan los tiene definidos.
 * Las semanas sin entrenamientos entre la primera y la actual (hoy) aparecen con 0 días, con los días de rutina
 * de la última semana conocida: faltar también es un dato de asistencia.
 */
export function calcularAsistenciaSemanal(entrenamientos: readonly EntrenamientoParaMetricas[], hoy?: string): AsistenciaDeSemana[] {
  const semanas = new Map<string, { fechas: Set<string>; diasDeRutina: number | null }>();
  for (const { fecha, planDiasPorSemana } of entrenamientos) {
    const semana = lunesDeLaSemana(fecha);
    const acumulado = semanas.get(semana) ?? { fechas: new Set<string>(), diasDeRutina: null };
    acumulado.fechas.add(fecha);
    if (planDiasPorSemana !== null) acumulado.diasDeRutina = Math.max(acumulado.diasDeRutina ?? 0, planDiasPorSemana);
    semanas.set(semana, acumulado);
  }
  const ordenadas = [...semanas.keys()].sort();
  if (ordenadas.length === 0) return [];
  const ultimaConDatos = ordenadas[ordenadas.length - 1];
  const ultima = hoy && lunesDeLaSemana(hoy) > ultimaConDatos ? lunesDeLaSemana(hoy) : ultimaConDatos;
  const resultado: AsistenciaDeSemana[] = [];
  let diasDeRutinaConocidos: number | null = null;
  for (let semana = ordenadas[0]; semana <= ultima; semana = lunesSiguiente(semana)) {
    const acumulado = semanas.get(semana);
    if (acumulado?.diasDeRutina != null) diasDeRutinaConocidos = acumulado.diasDeRutina;
    resultado.push({
      semana,
      diasConEntrenamiento: acumulado?.fechas.size ?? 0,
      diasDeRutina: acumulado ? acumulado.diasDeRutina : diasDeRutinaConocidos,
    });
  }
  return resultado;
}
