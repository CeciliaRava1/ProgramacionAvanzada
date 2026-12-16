import { esEnteroEntre, esPesoValido, type TipoDeMedicion } from '../../planes/dominio/ejercicio-de-rutina.js';
import {
  DatosDeEntrenamientoInvalidosError, type ErroresDeCampoDeEntrenamiento, type SerieIngresada, type SerieRealizada,
} from './entrenamiento.js';

export interface EjercicioAValidar {
  tipoDeMedicion: TipoDeMedicion;
  series: SerieIngresada[];
}

/** Revisa una serie según cómo se mide el ejercicio y anota los errores con la ruta del campo. */
function revisarSerie(serie: SerieIngresada, tipoDeMedicion: TipoDeMedicion, ruta: string, errores: ErroresDeCampoDeEntrenamiento): void {
  if (tipoDeMedicion === 'repeticiones') {
    if (!esEnteroEntre(serie.repeticiones, 0, 20)) errores[`${ruta}.repeticiones`] = 'Ingresá entre 0 y 20 repeticiones.';
    if (serie.pesoKg === null || !esPesoValido(serie.pesoKg)) errores[`${ruta}.pesoKg`] = 'Ingresá un peso entre 0 y 300 kg, con hasta dos decimales.';
    if (serie.duracionEnSegundos !== null) errores[`${ruta}.duracionEnSegundos`] = 'Un ejercicio por repeticiones no lleva duración.';
  } else {
    if (!esEnteroEntre(serie.duracionEnSegundos, 5, 60)) errores[`${ruta}.duracionEnSegundos`] = 'Ingresá una duración entre 5 y 60 segundos.';
    if (serie.repeticiones !== null) errores[`${ruta}.repeticiones`] = 'Un ejercicio por duración no lleva repeticiones.';
    if (serie.pesoKg !== null) errores[`${ruta}.pesoKg`] = 'Un ejercicio por duración no lleva peso.';
  }
  // El RIR es opcional; si se carga, va de 0 a 8.
  if (serie.rir !== null && !esEnteroEntre(serie.rir, 0, 8)) errores[`${ruta}.rir`] = 'Ingresá un RIR entre 0 y 8, o dejalo vacío.';
}

/** RN-11 y RN-20: de 1 a 5 series por ejercicio, con los rangos de lo realizado. Devuelve las series numeradas. */
export function validarSeriesRealizadas(ejercicios: EjercicioAValidar[]): SerieRealizada[][] {
  const errores: ErroresDeCampoDeEntrenamiento = {};
  ejercicios.forEach(({ tipoDeMedicion, series }, indice) => {
    if (series.length < 1 || series.length > 5) errores[`ejercicios.${indice}.series`] = 'Registrá entre 1 y 5 series.';
    series.forEach((serie, numero) => revisarSerie(serie, tipoDeMedicion, `ejercicios.${indice}.series.${numero}`, errores));
  });
  if (Object.keys(errores).length) throw new DatosDeEntrenamientoInvalidosError(errores);

  return ejercicios.map(({ tipoDeMedicion, series }) => series.map((serie, indice) => {
    const porRepeticiones = tipoDeMedicion === 'repeticiones';
    return {
      numero: indice + 1,
      repeticiones: porRepeticiones ? serie.repeticiones : null,
      duracionEnSegundos: porRepeticiones ? null : serie.duracionEnSegundos,
      pesoKg: porRepeticiones ? serie.pesoKg : null,
      rir: serie.rir,
    };
  }));
}
