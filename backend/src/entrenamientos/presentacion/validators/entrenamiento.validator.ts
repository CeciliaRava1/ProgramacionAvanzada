import { BadRequestException } from '@nestjs/common';
import { leerIdentificadorDeRuta } from '../../../comun/identificador-de-ruta.js';
import type {
  GuardarEjercicioDto,
  ModificarEntrenamientoDto,
  SerieDeEntrenamientoDto,
} from '../dto/entrenamiento.dto.js';

const MENSAJE = 'Los datos del entrenamiento no son válidos.';
const CAMPOS_DE_SERIE = ['repeticiones', 'duracionEnSegundos', 'pesoKg', 'rir'] as const;

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/** Solo admite las claves indicadas. */
function leerObjeto(valor: unknown, permitidas: readonly string[]): Record<string, unknown> {
  if (!esObjeto(valor) || Object.keys(valor).some((clave) => !permitidas.includes(clave))) {
    throw new BadRequestException(MENSAJE);
  }
  return valor;
}

function leerLista(valor: unknown): unknown[] {
  if (!Array.isArray(valor)) throw new BadRequestException(MENSAJE);
  return valor;
}

/** Comprueba la forma de cada serie; los rangos se validan en el dominio para responder con erroresDeCampo. */
function leerSeries(valor: unknown): SerieDeEntrenamientoDto[] {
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

/** Valida el cuerpo del guardado de un ejercicio: { series: [...] }. */
export function validarGuardarEjercicioDto(cuerpo: unknown): GuardarEjercicioDto {
  return { series: leerSeries(leerObjeto(cuerpo, ['series']).series) };
}

export function validarSeriesDeEjercicio(cuerpo: unknown): SerieDeEntrenamientoDto[] {
  return validarGuardarEjercicioDto(cuerpo).series;
}

export function validarDatosDeModificacion(cuerpo: unknown): ModificarEntrenamientoDto {
  const entrada = leerObjeto(cuerpo, ['ejercicios']);
  return {
    ejercicios: leerLista(entrada.ejercicios).map((elemento) => {
      const ejercicio = leerObjeto(elemento, ['ejercicioDeEntrenamientoId', 'series']);
      return {
        ejercicioDeEntrenamientoId: leerIdentificadorDeRuta(ejercicio.ejercicioDeEntrenamientoId),
        series: leerSeries(ejercicio.series),
      };
    }),
  };
}
