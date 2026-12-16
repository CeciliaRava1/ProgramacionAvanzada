import type { TipoDeMedicion } from '../planes/limites-de-prescripcion.ts';
import type { EjercicioDeRutina } from '../planes/ejercicios-de-rutina.ts';
import type { Entrenamiento, PrescripcionDelEntrenamiento } from './entrenamientos.ts';
import { borradorDeSerieRegistrada, type BorradorDeEjercicio, type BorradorDeSerie } from './series-realizadas.ts';

const formatoDeNumero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

/** "3 × 10 rep · 20 kg · RIR 2" o "3 × 30 s · RIR 2": lo que indicó el entrenador. */
export function resumenDePrescripcion(tipo: TipoDeMedicion, prescripcion: PrescripcionDelEntrenamiento): string {
  const partes = tipo === 'duracion'
    ? [`${prescripcion.series} × ${prescripcion.duracionEnSegundos} s`]
    : [`${prescripcion.series} × ${prescripcion.repeticiones} rep`, prescripcion.pesoKg === null ? '' : `${formatoDeNumero.format(prescripcion.pesoKg)} kg`];

  return [...partes, prescripcion.rir === null ? '' : 'RIR ' + prescripcion.rir].filter(Boolean).join(' · ');
}

function prescripcionDeRutina(elemento: EjercicioDeRutina): PrescripcionDelEntrenamiento {
  return {
    series: elemento.cantidadDeSeries,
    repeticiones: elemento.repeticionesRecomendadas,
    duracionEnSegundos: elemento.duracionRecomendadaEnSegundos,
    pesoKg: elemento.pesoRecomendadoKg,
    rir: elemento.rirRecomendado,
  };
}

/** Valores prescritos que el formulario muestra como sugerencia en cada campo vacío. */
export function seriePrescrita(prescripcion: PrescripcionDelEntrenamiento): BorradorDeSerie {
  const texto = (valor: number | null) => valor === null ? '' : String(valor);

  return {
    repeticiones: texto(prescripcion.repeticiones),
    duracionEnSegundos: texto(prescripcion.duracionEnSegundos),
    pesoKg: texto(prescripcion.pesoKg),
    rir: texto(prescripcion.rir),
  };
}

/** Formulario de registro: un ejercicio por cada ejercicio del día, con tantas series como las prescritas, ya cargadas con lo que indicó el entrenador. */
export function borradoresDelDia(ejercicios: EjercicioDeRutina[], dia: number): BorradorDeEjercicio[] {
  return ejercicios.filter(elemento => elemento.dia === dia).map(elemento => {
    const prescripcion = prescripcionDeRutina(elemento);

    return {
      id: elemento.id,
      nombre: elemento.ejercicio.nombre,
      tipoDeMedicion: elemento.tipoDeMedicion,
      prescripcion: resumenDePrescripcion(elemento.tipoDeMedicion, prescripcion),
      sugerencia: seriePrescrita(prescripcion),
      incluido: true,
      series: Array.from({ length: prescripcion.series }, () => seriePrescrita(prescripcion)),
    };
  });
}

/** Formulario de modificación: los ejercicios ya registrados con sus valores. */
export function borradoresDelEntrenamiento(entrenamiento: Entrenamiento): BorradorDeEjercicio[] {
  return entrenamiento.ejercicios.map(ejercicio => ({
    id: ejercicio.id,
    nombre: ejercicio.nombre,
    tipoDeMedicion: ejercicio.tipoDeMedicion,
    prescripcion: resumenDePrescripcion(ejercicio.tipoDeMedicion, ejercicio.prescripcion),
    sugerencia: seriePrescrita(ejercicio.prescripcion),
    incluido: true,
    series: ejercicio.series.map(borradorDeSerieRegistrada),
  }));
}
