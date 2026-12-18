import {
  BadRequestException, ConflictException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Inject, InternalServerErrorException, NotFoundException,
  Param, Post, Put, Req, UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { leerIdentificadorDeRuta } from '../../comun/identificador-de-ruta.js';
import { ValidarCuerpoPipe } from '../../comun/pipes/validar-cuerpo.pipe.js';
import { RequerirRol, GuardiaDeRol } from '../../usuarios/presentacion/guardia-de-rol.js';
import { AccesoAPlanDenegadoError } from '../aplicacion/gestionar-planes.js';
import { GestionarEjerciciosDeRutina } from '../aplicacion/gestionar-ejercicios-de-rutina.js';
import { PlanNoEncontradoError, PlanVencidoError } from '../dominio/plan-de-entrenamiento.js';
import { RutinaNoEncontradaError } from '../dominio/rutina.js';
import { EjercicioNoEncontradoError } from '../dominio/ejercicio.js';
import { DatosDeEjercicioDeRutinaInvalidosError } from '../dominio/ejercicio-de-rutina.js';
import type { EjercicioDeRutinaDto } from './dto/planificacion.dto.js';
import { validarDatosDeEjercicioDeRutina } from './validators/planificacion.validator.js';

@Controller('usuarios/alumnos/:alumnoId/planes/:planId/rutinas/:rutinaId/ejercicios')
@UseGuards(GuardiaDeRol)
export class EjerciciosDeRutinaController {
  constructor(@Inject(GestionarEjerciciosDeRutina) private readonly ejercicios: GestionarEjerciciosDeRutina) { }

  @Get()
  @RequerirRol('entrenador')
  listar(@Param() parametros: Record<string, string>, @Req() peticion: Request) {
    const { alumnoId, planId, rutinaId } = this.identificadores(parametros);

    return this.ejecutar(() => this.ejercicios.listar(peticion.session.usuarioId!, alumnoId, planId, rutinaId));
  }

  @Post()
  @RequerirRol('entrenador')
  agregar(
    @Param() parametros: Record<string, string>,
    @Body(new ValidarCuerpoPipe((cuerpo) => validarDatosDeEjercicioDeRutina(cuerpo, true))) datos: EjercicioDeRutinaDto,
    @Req() peticion: Request,
  ) {
    const { alumnoId, planId, rutinaId } = this.identificadores(parametros);
    return this.ejecutar(() => this.ejercicios.agregar(peticion.session.usuarioId!, alumnoId, planId, rutinaId, datos.ejercicioId!, datos));
  }

  @Put(':id')
  @RequerirRol('entrenador')
  modificar(
    @Param() parametros: Record<string, string>,
    @Body(new ValidarCuerpoPipe((cuerpo) => validarDatosDeEjercicioDeRutina(cuerpo, false))) datos: EjercicioDeRutinaDto,
    @Req() peticion: Request,
  ) {
    const { alumnoId, planId, rutinaId } = this.identificadores(parametros);
    const id = leerIdentificadorDeRuta(parametros.id);
    return this.ejecutar(() => this.ejercicios.modificar(peticion.session.usuarioId!, alumnoId, planId, rutinaId, id, datos));
  }

  @Delete(':id')
  @HttpCode(204)
  @RequerirRol('entrenador')
  eliminar(@Param() parametros: Record<string, string>, @Req() peticion: Request) {
    const { alumnoId, planId, rutinaId } = this.identificadores(parametros);
    const id = leerIdentificadorDeRuta(parametros.id);

    return this.ejecutar(() => this.ejercicios.eliminar(peticion.session.usuarioId!, alumnoId, planId, rutinaId, id));
  }

  private identificadores(parametros: Record<string, string>) {
    return {
      alumnoId: leerIdentificadorDeRuta(parametros.alumnoId),
      planId: leerIdentificadorDeRuta(parametros.planId),
      rutinaId: leerIdentificadorDeRuta(parametros.rutinaId),
    };
  }

  private async ejecutar<T>(accion: () => Promise<T>): Promise<T> {
    try {
      return await accion();
    } catch (error: unknown) {
      if (error instanceof AccesoAPlanDenegadoError) throw new ForbiddenException(error.message);
      if (error instanceof PlanVencidoError) throw new ConflictException(error.message);
      if (error instanceof PlanNoEncontradoError || error instanceof RutinaNoEncontradaError || error instanceof EjercicioNoEncontradoError) {
        throw new NotFoundException(error.message);
      }
      if (error instanceof DatosDeEjercicioDeRutinaInvalidosError) {
        throw new BadRequestException({ message: error.message, erroresDeCampo: error.erroresDeCampo });
      }
      throw new InternalServerErrorException('No se pudo completar la operación con el ejercicio. Intentá nuevamente.');
    }
  }
}
