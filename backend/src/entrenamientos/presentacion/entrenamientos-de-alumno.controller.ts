import { Controller, Get, Inject, Param, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { leerIdentificadorDeRuta } from '../../comun/identificador-de-ruta.js';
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
  async listar(@Param('alumnoId') alumnoIdCrudo: string, @Req() peticion: Request) {
    const alumnoId = leerIdentificadorDeRuta(alumnoIdCrudo);

    try {
      return await this.consulta.paraEntrenador(peticion.session.usuarioId!, alumnoId);
    } catch (error: unknown) {
      return responderErrorDeEntrenamiento(error);
    }
  }
}
