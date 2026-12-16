import type { EjercicioRealizado } from './entrenamiento.js';
import { redondear, type EntrenamientoParaMetricas } from './metricas.js';

/** Lo realizado y lo prescrito de un ejercicio, en repeticiones o en segundos según cómo se mide (RN-20). */
function realizadoContraPrescrito({ tipoDeMedicion, prescripcion, series }: EjercicioRealizado): [number, number] {
  const porTiempo = tipoDeMedicion === 'duracion';
  const objetivoPorSerie = (porTiempo ? prescripcion.duracionEnSegundos : prescripcion.repeticiones) ?? 0;
  const realizado = series.reduce((suma, serie) => suma + ((porTiempo ? serie.duracionEnSegundos : serie.repeticiones) ?? 0), 0);
  return [realizado, prescripcion.series * objetivoPorSerie];
}

/**
 * Métrica 7: Σ realizado / Σ prescrito × 100, con la prescripción copiada al registrar; null si no hay nada prescrito.
 * Cada ejercicio aporta como máximo lo prescrito: el cumplimiento tope es 100 % y hacer de más no compensa lo que faltó.
 */
export function calcularCumplimiento(entrenamientos: readonly EntrenamientoParaMetricas[]): number | null {
  let realizado = 0;
  let prescrito = 0;
  for (const ejercicio of entrenamientos.flatMap((entrenamiento) => entrenamiento.ejercicios)) {
    const [hecho, objetivo] = realizadoContraPrescrito(ejercicio);
    realizado += Math.min(hecho, objetivo);
    prescrito += objetivo;
  }
  return prescrito === 0 ? null : redondear((realizado / prescrito) * 100, 1);
}
