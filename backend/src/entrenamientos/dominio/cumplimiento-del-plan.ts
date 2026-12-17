import type { EjercicioDeRutina } from '../../planes/dominio/ejercicio-de-rutina.js';
import type { EjercicioRealizado, EntrenamientoGuardado } from './entrenamiento.js';
import { redondear, type EntrenamientoParaMetricas } from './metricas.js';

/** Lo realizado y lo prescrito de un ejercicio, en repeticiones o en segundos según cómo se mide (RN-20). */
function realizadoContraPrescrito({ tipoDeMedicion, prescripcion, series }: EjercicioRealizado): [number, number] {
  const porTiempo = tipoDeMedicion === 'duracion';
  const objetivoPorSerie = (porTiempo ? prescripcion.duracionEnSegundos : prescripcion.repeticiones) ?? 0;
  const realizado = series.reduce((suma, serie) => suma + ((porTiempo ? serie.duracionEnSegundos : serie.repeticiones) ?? 0), 0);
  return [realizado, prescripcion.series * objetivoPorSerie];
}

/** Lo prescrito de un ejercicio de la rutina, en la misma unidad que realizadoContraPrescrito. */
function prescritoDeLaRutina(ejercicio: Pick<EjercicioDeRutina, 'tipoDeMedicion' | 'cantidadDeSeries' | 'repeticionesRecomendadas' | 'duracionRecomendadaEnSegundos'>): number {
  const objetivoPorSerie = ejercicio.tipoDeMedicion === 'duracion' ? ejercicio.duracionRecomendadaEnSegundos : ejercicio.repeticionesRecomendadas;
  return ejercicio.cantidadDeSeries * (objetivoPorSerie ?? 0);
}

export type EjercicioDeRutinaParaCumplimiento = Pick<EjercicioDeRutina,
  'id' | 'dia' | 'tipoDeMedicion' | 'cantidadDeSeries' | 'repeticionesRecomendadas' | 'duracionRecomendadaEnSegundos'> & { planId: number };

/**
 * Lo prescrito de los ejercicios del día de rutina que el alumno no registró en cada entrenamiento.
 * Se usa la rutina actual (lo no registrado no tiene prescripción copiada). Los entrenamientos anteriores al
 * guardado por ejercicio no indican de qué ejercicio de la rutina salió cada uno, así que no suman faltantes.
 */
export function prescritoSinRegistrar(
  entrenamientos: readonly Pick<EntrenamientoGuardado, 'planId' | 'dia' | 'ejercicios'>[],
  ejerciciosDeRutina: readonly EjercicioDeRutinaParaCumplimiento[],
): number {
  let total = 0;
  for (const entrenamiento of entrenamientos) {
    const registrados = entrenamiento.ejercicios.map((ejercicio) => ejercicio.ejercicioDeRutinaId);
    if (registrados.some((id) => id === null)) continue;
    for (const ejercicio of ejerciciosDeRutina) {
      if (ejercicio.planId === entrenamiento.planId && ejercicio.dia === entrenamiento.dia && !registrados.includes(ejercicio.id)) {
        total += prescritoDeLaRutina(ejercicio);
      }
    }
  }
  return total;
}

/**
 * Métrica 7: Σ realizado / Σ prescrito × 100, con la prescripción copiada al registrar; null si no hay nada prescrito.
 * Cada ejercicio aporta como máximo lo prescrito: el cumplimiento tope es 100 % y hacer de más no compensa lo que faltó.
 * Los ejercicios del día que no se registraron suman a lo prescrito con cero realizado (prescritoSinRegistrar).
 */
export function calcularCumplimiento(entrenamientos: readonly EntrenamientoParaMetricas[], sinRegistrar = 0): number | null {
  let realizado = 0;
  let prescrito = sinRegistrar;
  for (const ejercicio of entrenamientos.flatMap((entrenamiento) => entrenamiento.ejercicios)) {
    const [hecho, objetivo] = realizadoContraPrescrito(ejercicio);
    realizado += Math.min(hecho, objetivo);
    prescrito += objetivo;
  }
  return prescrito === 0 ? null : redondear((realizado / prescrito) * 100, 1);
}
