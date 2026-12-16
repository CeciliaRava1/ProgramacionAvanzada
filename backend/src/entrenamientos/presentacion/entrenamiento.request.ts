import { BadRequestException } from '@nestjs/common';
import { leerIdentificadorDeRuta } from '../../comun/identificador-de-ruta.js';
import type { DatosDeModificacion, SerieIngresada } from '../dominio/entrenamiento.js';

const MENSAJE = 'Los datos del entrenamiento no son válidos.';
const CAMPOS_DE_SERIE = ['repeticiones', 'duracionEnSegundos', 'pesoKg', 'rir'] as const;

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/** Solo admite las claves indicadas. */
function leerObjeto(valor: unknown, permitidas: readonly string[]): Record<string, unknown> {
  if (!esObjeto(valor) || Object.keys(valor).some((clave) => !permitidas.includes(clave))) throw new BadRequestException(MENSAJE);
  return valor;
}

function leerLista(valor: unknown): unknown[] {
  if (!Array.isArray(valor)) throw new BadRequestException(MENSAJE);
  return valor;
}

/** Comprueba la forma de cada serie; los rangos se validan en el dominio para responder con erroresDeCampo. */
function leerSeries(valor: unknown): SerieIngresada[] {
  return leerLista(valor).map((elemento) => {
    const serie = leerObjeto(elemento, CAMPOS_DE_SERIE);
    if (CAMPOS_DE_SERIE.some((campo) => serie[campo] !== undefined && serie[campo] !== null && typeof serie[campo] !== 'number')) {
      throw new BadRequestException(MENSAJE);
    }
    return {
      repeticiones: (serie.repeticiones ?? null) as number | null,
      duracionEnSegundos: (serie.duracionEnSegundos ?? null) as number | null,
      pesoKg: (serie.pesoKg ?? null) as number | null,
      rir: (serie.rir ?? null) as number | null,
    };
  });
}

/** Cuerpo del guardado de un ejercicio: solo sus series; el día y el ejercicio llegan en la ruta. */
export function leerSeriesDeEjercicio(cuerpo: unknown): SerieIngresada[] {
  return leerSeries(leerObjeto(cuerpo, ['series']).series);
}

export function leerDatosDeModificacion(cuerpo: unknown): DatosDeModificacion {
  const entrada = leerObjeto(cuerpo, ['ejercicios']);
  return {
    ejercicios: leerLista(entrada.ejercicios).map((elemento) => {
      const ejercicio = leerObjeto(elemento, ['ejercicioDeEntrenamientoId', 'series']);
      return { ejercicioDeEntrenamientoId: leerIdentificadorDeRuta(ejercicio.ejercicioDeEntrenamientoId), series: leerSeries(ejercicio.series) };
    }),
  };
}
