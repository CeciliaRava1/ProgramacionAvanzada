import { Controller, Get, Inject, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { RequerirRol, GuardiaDeRol } from '../../usuarios/presentacion/guardia-de-rol.js';
import { ConsultarMetricas } from '../aplicacion/consultar-metricas.js';
import { responderErrorDeEntrenamiento } from './responder-error-de-entrenamiento.js';

/** Métricas del alumno en sesión (US-40). */
@Controller('usuarios/mi-planificacion/metricas')
@UseGuards(GuardiaDeRol)
export class MisMetricasController {
  constructor(@Inject(ConsultarMetricas) private readonly consulta: ConsultarMetricas) {}

  @Get()
  @RequerirRol('alumno')
  async consultar(@Req() peticion: Request) {
    try {
      return await this.consulta.delAlumno(peticion.session.usuarioId!);
    } catch (error: unknown) {
      return responderErrorDeEntrenamiento(error);
    }
  }
}
