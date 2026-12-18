import { Controller, Get, Inject, Param, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { IdentificadorDeRutaPipe } from '../../comun/pipes/identificador-de-ruta.pipe.js';
import { RequerirRol, GuardiaDeRol } from '../../usuarios/presentacion/guardia-de-rol.js';
import { ConsultarEntrenamientos } from '../aplicacion/consultar-entrenamientos.js';
import { responderErrorDeEntrenamiento } from './responder-error-de-entrenamiento.js';

/** Seguimiento del entrenador sobre un alumno vinculado (US-41). */
@Controller('usuarios/alumnos/:alumnoId/entrenamientos')
@UseGuards(GuardiaDeRol)
export class EntrenamientosDeAlumnoController {
  constructor(@Inject(ConsultarEntrenamientos) private readonly consulta: ConsultarEntrenamientos) {}

  @Get()
  @RequerirRol('entrenador')
  async listar(@Param('alumnoId', IdentificadorDeRutaPipe) alumnoId: number, @Req() peticion: Request) {
    try {
      return await this.consulta.paraEntrenador(peticion.session.usuarioId!, alumnoId);
    } catch (error: unknown) {
      return responderErrorDeEntrenamiento(error);
    }
  }
}
