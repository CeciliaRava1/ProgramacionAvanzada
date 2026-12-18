import { BadRequestException } from '@nestjs/common';
import { leerIdentificadorDeRuta } from '../../../comun/identificador-de-ruta.js';
import type { TipoDeMedicion } from '../../dominio/ejercicio-de-rutina.js';
import type {
  CrearPlanDto,
  CrearRutinaDto,
  DiasPorSemanaDto,
  EjercicioDeRutinaDto,
  FechaDeInicioDto,
} from '../dto/planificacion.dto.js';

function leerObjetoJson(cuerpo: unknown, mensaje: string): Record<string, unknown> {
  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    throw new BadRequestException(mensaje);
  }
  return cuerpo as Record<string, unknown>;
}

export function validarDatosDePlan(cuerpo: unknown): CrearPlanDto {
  const entrada = leerObjetoJson(cuerpo, 'Indicá el nombre y el objetivo del plan.');
  if (Object.keys(entrada).some((clave) => !['nombre', 'objetivo'].includes(clave)) ||
      typeof entrada.nombre !== 'string' || typeof entrada.objetivo !== 'string') {
    throw new BadRequestException('El plan solo admite nombre y objetivo como texto.');
  }
  return { nombre: entrada.nombre, objetivo: entrada.objetivo };
}

export function validarDatosDeRutina(cuerpo: unknown): CrearRutinaDto {
  const entrada = leerObjetoJson(cuerpo, 'Indicá los datos de la rutina.');
  if (Object.keys(entrada).some((clave) => !['nombre', 'descripcion'].includes(clave)) ||
      typeof entrada.nombre !== 'string' ||
      (entrada.descripcion !== undefined && entrada.descripcion !== null && typeof entrada.descripcion !== 'string')) {
    throw new BadRequestException('La rutina solo admite nombre y descripcion como texto; descripcion es opcional.');
  }
  return { nombre: entrada.nombre, descripcion: entrada.descripcion as string | null | undefined };
}

/** Los rangos se validan en el dominio; aquí solo se comprueba la forma de cada campo. */
export function validarDatosDeEjercicioDeRutina(cuerpo: unknown, creando: boolean): EjercicioDeRutinaDto {
  const entrada = leerObjetoJson(cuerpo, 'Indicá los datos del ejercicio.');
  const numericos = [
    'repeticionesRecomendadas',
    'duracionRecomendadaEnSegundos',
    'pesoRecomendadoKg',
    'descansoEnSegundos',
    'rirRecomendado',
  ];
  const permitidos = ['dia', 'cantidadDeSeries', 'tipoDeMedicion', ...numericos];

  if (Object.keys(entrada).some((clave) => !permitidos.includes(clave) && !(creando && clave === 'ejercicioId')) ||
      typeof entrada.cantidadDeSeries !== 'number' ||
      (entrada.tipoDeMedicion !== undefined && typeof entrada.tipoDeMedicion !== 'string') ||
      numericos.some((clave) => entrada[clave] !== undefined && entrada[clave] !== null && typeof entrada[clave] !== 'number')) {
    throw new BadRequestException('Los datos del ejercicio no son válidos.');
  }

  return {
    dia: entrada.dia as number,
    cantidadDeSeries: entrada.cantidadDeSeries as number,
    tipoDeMedicion: (entrada.tipoDeMedicion ?? null) as TipoDeMedicion,
    repeticionesRecomendadas: (entrada.repeticionesRecomendadas ?? null) as number | null,
    duracionRecomendadaEnSegundos: (entrada.duracionRecomendadaEnSegundos ?? null) as number | null,
    pesoRecomendadoKg: (entrada.pesoRecomendadoKg ?? null) as number | null,
    descansoEnSegundos: (entrada.descansoEnSegundos ?? null) as number | null,
    rirRecomendado: (entrada.rirRecomendado ?? null) as number | null,
    ...(creando ? { ejercicioId: leerIdentificadorDeRuta(entrada.ejercicioId) } : {}),
  };
}

/** Lee un cuerpo con un único campo; el valor se valida después en el dominio para responder con erroresDeCampo. */
export function validarFechaDeInicioDto(cuerpo: unknown): FechaDeInicioDto {
  const entrada = leerObjetoJson(cuerpo, 'Indicá la fecha de inicio del plan.');
  if (Object.keys(entrada).some((clave) => clave !== 'fechaDeInicio')) {
    throw new BadRequestException('Indicá la fecha de inicio del plan.');
  }
  return { fechaDeInicio: entrada.fechaDeInicio };
}

export function validarDiasPorSemanaDto(cuerpo: unknown): DiasPorSemanaDto {
  const entrada = leerObjetoJson(cuerpo, 'Indicá los días por semana de tu rutina.');
  if (Object.keys(entrada).some((clave) => clave !== 'diasPorSemana')) {
    throw new BadRequestException('Indicá los días por semana de tu rutina.');
  }
  return { diasPorSemana: entrada.diasPorSemana };
}
