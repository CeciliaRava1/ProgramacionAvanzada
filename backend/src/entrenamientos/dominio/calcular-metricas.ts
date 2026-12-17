import { calcularAsistenciaSemanal } from './asistencia-semanal.js';
import { calcularCumplimiento } from './cumplimiento-del-plan.js';
import { calcularMetricasPorEjercicio } from './metricas-por-ejercicio.js';
import { ordenarCronologicamente, promediar, type EntrenamientoParaMetricas, type Metricas, type MetricasDeEntrenamiento } from './metricas.js';

/** Métrica 6 por entrenamiento, del más antiguo al más reciente. */
function metricasPorEntrenamiento(entrenamientos: readonly EntrenamientoParaMetricas[]): MetricasDeEntrenamiento[] {
  return ordenarCronologicamente(entrenamientos).map(({ id, fecha, ejercicios }) => ({
    entrenamientoId: id,
    fecha,
    rirPromedio: promediar(ejercicios.flatMap((ejercicio) => ejercicio.series.map((serie) => serie.rir))),
  }));
}

/** Métricas de entrenamiento del alumno (sección 8, US-40 y US-42). Sin entrenamientos, todo queda en cero o vacío. */
export function calcularMetricas(entrenamientos: readonly EntrenamientoParaMetricas[], sinRegistrar = 0, hoy?: string): Metricas {
  const ejercicios = entrenamientos.flatMap((entrenamiento) => entrenamiento.ejercicios);
  const series = ejercicios.flatMap((ejercicio) => ejercicio.series);
  // RN-20: las repeticiones totales no incluyen los ejercicios por tiempo.
  const repeticionesTotales = ejercicios
    .filter((ejercicio) => ejercicio.tipoDeMedicion === 'repeticiones')
    .flatMap((ejercicio) => ejercicio.series)
    .reduce((suma, serie) => suma + (serie.repeticiones ?? 0), 0);
  return {
    hayDatos: entrenamientos.length > 0,
    seriesTotales: series.length,
    repeticionesTotales,
    rirPromedio: promediar(series.map((serie) => serie.rir)),
    cumplimientoPorcentaje: calcularCumplimiento(entrenamientos, sinRegistrar),
    porEjercicio: calcularMetricasPorEjercicio(entrenamientos),
    porEntrenamiento: metricasPorEntrenamiento(entrenamientos),
    asistenciaSemanal: calcularAsistenciaSemanal(entrenamientos, hoy),
  };
}
