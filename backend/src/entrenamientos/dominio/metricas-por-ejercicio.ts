import type { EjercicioRealizado, SerieRealizada } from './entrenamiento.js';
import {
  ordenarCronologicamente, promediar, redondear,
  type EntrenamientoParaMetricas, type MetricasDeEjercicio, type PuntoDeEvolucion, type RecordPersonal,
} from './metricas.js';

interface Aparicion {
  fecha: string;
  series: SerieRealizada[];
}

interface Grupo {
  ejercicio: EjercicioRealizado;
  apariciones: Aparicion[];
}

/** Métrica 2, Epley: peso × (1 + reps / 30), en kilos con dos decimales. */
export function estimarUnaRm(pesoKg: number, repeticiones: number): number {
  return redondear(pesoKg * (1 + repeticiones / 30), 2);
}

function maximo(valores: number[]): number | null {
  return valores.length === 0 ? null : Math.max(...valores);
}

/** Una serie con 0 repeticiones no levantó el peso: no cuenta para peso máximo, 1RM ni récords. */
function seriesLevantadas(series: SerieRealizada[]): SerieRealizada[] {
  return series.filter((serie) => serie.repeticiones !== 0);
}

function pesosDe(series: SerieRealizada[]): number[] {
  return seriesLevantadas(series).flatMap((serie) => (serie.pesoKg === null ? [] : [serie.pesoKg]));
}

function unaRmDe(series: SerieRealizada[]): number[] {
  return seriesLevantadas(series).flatMap((serie) => (serie.pesoKg === null || serie.repeticiones === null ? [] : [estimarUnaRm(serie.pesoKg, serie.repeticiones)]));
}

/** Métrica 3: el peso máximo de cada fecha, de la más antigua a la más reciente. */
function evolucionDelPeso(apariciones: Aparicion[]): PuntoDeEvolucion[] {
  const porFecha = new Map<string, number>();
  for (const { fecha, series } of apariciones) {
    const pesoDelDia = maximo(pesosDe(series));
    if (pesoDelDia !== null) porFecha.set(fecha, Math.max(porFecha.get(fecha) ?? pesoDelDia, pesoDelDia));
  }
  return [...porFecha.entries()].map(([fecha, pesoMaximoKg]) => ({ fecha, pesoMaximoKg: redondear(pesoMaximoKg, 2) }));
}

/** Métrica 9: un récord cada vez que un entrenamiento supera el máximo anterior de peso o de 1RM; el primero cuenta. */
function recordsPersonales(apariciones: Aparicion[]): RecordPersonal[] {
  const records: RecordPersonal[] = [];
  const mejores: Record<RecordPersonal['tipo'], number | null> = { peso: null, unaRm: null };
  for (const { fecha, series } of apariciones) {
    const candidatos: [RecordPersonal['tipo'], number | null][] = [['peso', maximo(pesosDe(series))], ['unaRm', maximo(unaRmDe(series))]];
    for (const [tipo, valor] of candidatos) {
      // El primer registro es récord aunque sea de 0 kg (por ejemplo, el puente de cadera sin carga).
      const anterior = mejores[tipo];
      if (valor === null || (anterior !== null && valor <= anterior)) continue;
      mejores[tipo] = valor;
      records.push({ fecha, tipo, valor: redondear(valor, 2) });
    }
  }
  return records;
}

function metricasDeGrupo({ ejercicio, apariciones }: Grupo): MetricasDeEjercicio {
  const series = apariciones.flatMap((aparicion) => aparicion.series);
  const base = {
    ejercicioId: ejercicio.ejercicioId,
    nombre: ejercicio.nombre,
    tipoDeMedicion: ejercicio.tipoDeMedicion,
    seriesTotales: series.length,
    rirPromedio: promediar(series.map((serie) => serie.rir)),
  };
  // RN-20: los ejercicios por tiempo solo cuentan en series, RIR y cumplimiento.
  if (ejercicio.tipoDeMedicion === 'duracion') {
    return { ...base, repeticionesTotales: null, pesoMaximoKg: null, unaRmEstimadaKg: null, evolucionDelPeso: [], records: [] };
  }
  const pesoMaximoKg = maximo(pesosDe(series));
  const unaRmEstimadaKg = maximo(unaRmDe(series));
  return {
    ...base,
    repeticionesTotales: series.reduce((suma, serie) => suma + (serie.repeticiones ?? 0), 0),
    pesoMaximoKg: pesoMaximoKg === null ? null : redondear(pesoMaximoKg, 2),
    unaRmEstimadaKg,
    evolucionDelPeso: evolucionDelPeso(apariciones),
    records: recordsPersonales(apariciones),
  };
}

/**
 * Métricas 1 a 6 y 9 por ejercicio, ordenadas por nombre. Un mismo ejercicio medido por repeticiones en un plan
 * y por duración en otro se informa por separado, porque sus valores no se comparan.
 */
export function calcularMetricasPorEjercicio(entrenamientos: readonly EntrenamientoParaMetricas[]): MetricasDeEjercicio[] {
  const grupos = new Map<string, Grupo>();
  for (const { fecha, ejercicios } of ordenarCronologicamente(entrenamientos)) {
    for (const ejercicio of ejercicios) {
      const clave = `${ejercicio.ejercicioId}:${ejercicio.tipoDeMedicion}`;
      const grupo = grupos.get(clave) ?? { ejercicio, apariciones: [] };
      grupo.apariciones.push({ fecha, series: ejercicio.series });
      grupos.set(clave, grupo);
    }
  }
  return [...grupos.values()].map(metricasDeGrupo)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || a.ejercicioId - b.ejercicioId || a.tipoDeMedicion.localeCompare(b.tipoDeMedicion));
}
