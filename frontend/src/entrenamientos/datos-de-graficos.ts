import type { AsistenciaDeSemana, MetricasDeEjercicio, RirDeEntrenamiento } from './metricas-de-entrenamiento.ts';

export interface PuntoDeGrafico {
  /** Texto corto del eje horizontal, por ejemplo "05/12". */
  etiqueta: string;
  valor: number | null;
}

export interface BarraDeAsistencia {
  etiqueta: string;
  dias: number;
  meta: number | null;
}

/** "2026-12-05" → "05/12": en el eje entra mejor sin el año. */
export function fechaCorta(fechaIso: string): string {
  const [, mes, dia] = fechaIso.split('-');
  return `${dia}/${mes}`;
}

/** Ejercicios que tienen al menos un peso registrado (los de tiempo o sin carga no tienen curva). */
export function ejerciciosConEvolucion(ejercicios: MetricasDeEjercicio[]): MetricasDeEjercicio[] {
  return ejercicios.filter(ejercicio => ejercicio.evolucionDelPeso.length > 0);
}

export function claveDeEjercicio(ejercicio: MetricasDeEjercicio): string {
  return ejercicio.ejercicioId + '-' + ejercicio.tipoDeMedicion;
}

export function puntosDeEvolucion(ejercicio: MetricasDeEjercicio): PuntoDeGrafico[] {
  return ejercicio.evolucionDelPeso.map(punto => ({ etiqueta: fechaCorta(punto.fecha), valor: punto.pesoMaximoKg }));
}

/** Un entrenamiento sin RIR queda como hueco en la línea, no como cero. */
export function puntosDeRir(entrenamientos: RirDeEntrenamiento[]): PuntoDeGrafico[] {
  return entrenamientos.map(entrenamiento => ({ etiqueta: fechaCorta(entrenamiento.fecha), valor: entrenamiento.rirPromedio }));
}

export function barrasDeAsistencia(semanas: AsistenciaDeSemana[]): BarraDeAsistencia[] {
  return semanas.map(semana => ({ etiqueta: fechaCorta(semana.semana), dias: semana.diasConEntrenamiento, meta: semana.diasDeRutina }));
}

/** La línea de meta solo se dibuja si todas las semanas con rutina piden los mismos días. */
export function metaComun(barras: BarraDeAsistencia[]): number | null {
  const metas = new Set(barras.map(barra => barra.meta).filter(meta => meta !== null));
  return metas.size === 1 ? [...metas][0] : null;
}

/** El cumplimiento se dibuja entre 0 y 100, aunque el dato llegue fuera de rango. */
export function anchoDeCumplimiento(porcentaje: number | null): number {
  if (porcentaje === null || Number.isNaN(porcentaje)) return 0;
  return Math.min(100, Math.max(0, porcentaje));
}
