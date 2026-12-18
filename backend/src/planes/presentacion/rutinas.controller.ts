import {
  BadRequestException, Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, Inject, InternalServerErrorException,
  NotFoundException, Param, Post, Put, Req, UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { IdentificadorDeRutaPipe } from '../../comun/pipes/identificador-de-ruta.pipe.js';
import { ValidarCuerpoPipe } from '../../comun/pipes/validar-cuerpo.pipe.js';
import { RequerirRol, GuardiaDeRol } from '../../usuarios/presentacion/guardia-de-rol.js';
import { AccesoAPlanDenegadoError } from '../aplicacion/gestionar-planes.js';
import { GestionarRutinas } from '../aplicacion/gestionar-rutinas.js';
import { PlanNoEncontradoError, PlanVencidoError } from '../dominio/plan-de-entrenamiento.js';
import {
  DatosDeRutinaInvalidosError, EjerciciosFueraDeDiasError, PlanConRutinaError, PlanSinDiasElegidosError, RutinaNoEncontradaError,
} from '../dominio/rutina.js';
import type { CrearRutinaDto } from './dto/planificacion.dto.js';
import { validarDatosDeRutina } from './validators/planificacion.validator.js';

@Controller('usuarios/alumnos/:alumnoId/planes/:planId/rutinas')
@UseGuards(GuardiaDeRol)
export class RutinasController {
  constructor(@Inject(GestionarRutinas) private readonly rutinas: GestionarRutinas) { }

  @Get()
  @RequerirRol('entrenador')
  listar(
    @Param('alumnoId', IdentificadorDeRutaPipe) alumnoId: number,
    @Param('planId', IdentificadorDeRutaPipe) planId: number,
    @Req() peticion: Request,
  ) {
    return this.ejecutar(() => this.rutinas.listar(peticion.session.usuarioId!, alumnoId, planId));
  }

  @Post()
  @RequerirRol('entrenador')
  crear(
    @Param('alumnoId', IdentificadorDeRutaPipe) alumnoId: number,
    @Param('planId', IdentificadorDeRutaPipe) planId: number,
    @Body(new ValidarCuerpoPipe(validarDatosDeRutina)) datos: CrearRutinaDto,
    @Req() peticion: Request,
  ) {
    return this.ejecutar(() => this.rutinas.crear(peticion.session.usuarioId!, alumnoId, planId, datos));
  }

  /** US-31: no recibe cuerpo; los días salen del plan del alumno. */
  @Post(':rutinaId/ajustar-dias')
  @HttpCode(204)
  @RequerirRol('entrenador')
  ajustarDias(
    @Param('alumnoId', IdentificadorDeRutaPipe) alumnoId: number,
    @Param('planId', IdentificadorDeRutaPipe) planId: number,
    @Param('rutinaId', IdentificadorDeRutaPipe) rutinaId: number,
    @Req() peticion: Request,
  ) {
    return this.ejecutar(() => this.rutinas.ajustarDias(peticion.session.usuarioId!, alumnoId, planId, rutinaId));
  }

  @Put(':rutinaId')
  @RequerirRol('entrenador')
  modificar(
    @Param('alumnoId', IdentificadorDeRutaPipe) alumnoId: number,
    @Param('planId', IdentificadorDeRutaPipe) planId: number,
    @Param('rutinaId', IdentificadorDeRutaPipe) rutinaId: number,
    @Body(new ValidarCuerpoPipe(validarDatosDeRutina)) datos: CrearRutinaDto,
    @Req() peticion: Request,
  ) {
    return this.ejecutar(() => this.rutinas.modificar(peticion.session.usuarioId!, alumnoId, planId, rutinaId, datos));
  }

  /** US-32: el plan queda sin rutina y sus entrenamientos registrados se conservan. */
  @Delete(':rutinaId')
  @HttpCode(204)
  @RequerirRol('entrenador')
  eliminar(
    @Param('alumnoId', IdentificadorDeRutaPipe) alumnoId: number,
    @Param('planId', IdentificadorDeRutaPipe) planId: number,
    @Param('rutinaId', IdentificadorDeRutaPipe) rutinaId: number,
    @Req() peticion: Request,
  ) {
    return this.ejecutar(() => this.rutinas.eliminar(peticion.session.usuarioId!, alumnoId, planId, rutinaId));
  }

  private async ejecutar<T>(accion: () => Promise<T>): Promise<T> {
    try {
      return await accion();
    } catch (error: unknown) {
      if (error instanceof AccesoAPlanDenegadoError) throw new ForbiddenException(error.message);
      if (error instanceof PlanVencidoError) throw new ConflictException(error.message);
      if (error instanceof PlanNoEncontradoError || error instanceof RutinaNoEncontradaError) throw new NotFoundException(error.message);
      if (error instanceof DatosDeRutinaInvalidosError) throw new BadRequestException({ message: error.message, erroresDeCampo: error.erroresDeCampo });
      if (error instanceof PlanSinDiasElegidosError || error instanceof PlanConRutinaError || error instanceof EjerciciosFueraDeDiasError) {
        throw new ConflictException(error.message);
      }
      throw new InternalServerErrorException('No se pudo completar la operación con las rutinas. Intentá nuevamente.');
    }
  }
}
