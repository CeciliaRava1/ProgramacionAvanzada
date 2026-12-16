import {
  BadRequestException, ConflictException, ForbiddenException, HttpException, InternalServerErrorException, NotFoundException,
} from '@nestjs/common';
import { PlanNoEncontradoError } from '../../planes/dominio/plan-de-entrenamiento.js';
import {
  AccesoAEntrenamientoDenegadoError, DatosDeEntrenamientoInvalidosError, EntrenamientoNoEncontradoError, RegistroNoDisponibleError,
} from '../dominio/entrenamiento.js';

/** Traduce los errores del dominio a respuestas HTTP sin exponer detalles internos. */
export function responderErrorDeEntrenamiento(error: unknown): never {
  if (error instanceof HttpException) throw error;
  if (error instanceof AccesoAEntrenamientoDenegadoError) throw new ForbiddenException(error.message);
  if (error instanceof EntrenamientoNoEncontradoError) throw new NotFoundException(error.message);
  // El plan pudo eliminarse justo antes de bloquearlo para registrar.
  if (error instanceof RegistroNoDisponibleError || error instanceof PlanNoEncontradoError) throw new ConflictException(error.message);
  if (error instanceof DatosDeEntrenamientoInvalidosError) throw new BadRequestException({ message: error.message, erroresDeCampo: error.erroresDeCampo });
  throw new InternalServerErrorException('No se pudo completar la operación con el entrenamiento. Intentá nuevamente.');
}
