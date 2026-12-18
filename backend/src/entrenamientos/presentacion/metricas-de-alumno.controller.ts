import { Controller, Get, Inject, Param, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { IdentificadorDeRutaPipe } from '../../comun/pipes/identificador-de-ruta.pipe.js';
import { RequerirRol, GuardiaDeRol } from '../../usuarios/presentacion/guardia-de-rol.js';
import { ConsultarMetricas } from '../aplicacion/consultar-metricas.js';
import { responderErrorDeEntrenamiento } from './responder-error-de-entrenamiento.js';

/** Métricas de un alumno vinculado, para el seguimiento del entrenador (US-42). */
@Controller('usuarios/alumnos/:alumnoId/metricas')
@UseGuards(GuardiaDeRol)
export class MetricasDeAlumnoController {
  constructor(@Inject(ConsultarMetricas) private readonly consulta: ConsultarMetricas) {}

  @Get()
  @RequerirRol('entrenador')
  async consultar(@Param('alumnoId', IdentificadorDeRutaPipe) alumnoId: number, @Req() peticion: Request) {
    try {
      return await this.consulta.paraEntrenador(peticion.session.usuarioId!, alumnoId);
    } catch (error: unknown) {
      return responderErrorDeEntrenamiento(error);
    }
  }
}
