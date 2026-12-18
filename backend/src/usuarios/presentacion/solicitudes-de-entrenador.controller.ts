import {
  Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode,
  Inject, InternalServerErrorException, NotFoundException, Param, Post, Req, UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { SolicitudesDeEntrenador } from '../aplicacion/solicitudes-de-entrenador.js';
import {
  SolicitudEnConflictoError, SolicitudNoEncontradaError, SolicitudSinPermisoError, VinculacionNoEncontradaError,
} from '../dominio/solicitud-de-entrenador.js';
import { IdentificadorDeRutaPipe } from '../../comun/pipes/identificador-de-ruta.pipe.js';
import { ValidarCuerpoPipe } from '../../comun/pipes/validar-cuerpo.pipe.js';
import type { EnviarSolicitudDeEntrenadorDto } from './dto/usuario.dto.js';
import { validarEnviarSolicitudDeEntrenador } from './validators/usuario.validator.js';
import { RequerirRol, GuardiaDeRol } from './guardia-de-rol.js';

@Controller('usuarios/solicitudes-de-entrenador')
@UseGuards(GuardiaDeRol)
export class SolicitudesDeEntrenadorController {
  constructor(@Inject(SolicitudesDeEntrenador) private readonly solicitudes: SolicitudesDeEntrenador) {}

  @Get('actual')
  @RequerirRol('alumno')
  actual(@Req() peticion: Request) {
    return this.ejecutar(() => this.solicitudes.actual(peticion.session.usuarioId!));
  }

  @Get()
  @RequerirRol('entrenador')
  recibidas(@Req() peticion: Request) {
    return this.ejecutar(() => this.solicitudes.recibidas(peticion.session.usuarioId!));
  }

  @Post()
  @RequerirRol('alumno')
  enviar(
    @Body(new ValidarCuerpoPipe(validarEnviarSolicitudDeEntrenador)) datos: EnviarSolicitudDeEntrenadorDto,
    @Req() peticion: Request,
  ) {
    return this.ejecutar(() => this.solicitudes.enviar(peticion.session.usuarioId!, datos.entrenadorId));
  }

  @Post(':id/aceptar')
  @HttpCode(204)
  @RequerirRol('entrenador')
  aceptar(@Param('id', IdentificadorDeRutaPipe) id: number, @Req() peticion: Request) {
    return this.ejecutar(() => this.solicitudes.responder(id, peticion.session.usuarioId!, 'aceptada'));
  }

  @Post(':id/rechazar')
  @HttpCode(204)
  @RequerirRol('entrenador')
  rechazar(@Param('id', IdentificadorDeRutaPipe) id: number, @Req() peticion: Request) {
    return this.ejecutar(() => this.solicitudes.responder(id, peticion.session.usuarioId!, 'rechazada'));
  }

  // RN-24: solo el alumno cancela su solicitud pendiente.
  @Delete(':id')
  @HttpCode(204)
  @RequerirRol('alumno')
  cancelar(@Param('id', IdentificadorDeRutaPipe) id: number, @Req() peticion: Request) {
    return this.ejecutar(() => this.solicitudes.responder(id, peticion.session.usuarioId!, 'cancelada'));
  }

  @Post('vinculacion/finalizar')
  @HttpCode(204)
  @RequerirRol('alumno')
  finalizarComoAlumno(@Req() peticion: Request) {
    return this.ejecutar(() => this.solicitudes.finalizarComoAlumno(peticion.session.usuarioId!));
  }

  @Post('vinculacion/:alumnoId/finalizar')
  @HttpCode(204)
  @RequerirRol('entrenador')
  finalizarComoEntrenador(@Param('alumnoId', IdentificadorDeRutaPipe) alumnoId: number, @Req() peticion: Request) {
    return this.ejecutar(() => this.solicitudes.finalizarComoEntrenador(peticion.session.usuarioId!, alumnoId));
  }

  private async ejecutar<T>(accion: () => Promise<T>): Promise<T> {
    try { return await accion(); }
    catch (error: unknown) {
      if (error instanceof SolicitudNoEncontradaError || error instanceof VinculacionNoEncontradaError) {
        throw new NotFoundException(error.message);
      }
      if (error instanceof SolicitudEnConflictoError) throw new ConflictException(error.message);
      if (error instanceof SolicitudSinPermisoError) throw new ForbiddenException(error.message);
      throw new InternalServerErrorException('No se pudo completar la operación. Intentá nuevamente.');
    }
  }
}
