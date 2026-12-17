import {
  BadRequestException, Body, ConflictException, Controller, Get, HttpCode, Inject, InternalServerErrorException, NotFoundException,
  Param, Put, Req, UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { leerIdentificadorDeRuta } from '../../comun/identificador-de-ruta.js';
import { RequerirRol, GuardiaDeRol } from '../../usuarios/presentacion/guardia-de-rol.js';
import { AjustarPlanificacionDelAlumno } from '../aplicacion/ajustar-planificacion-del-alumno.js';
import { PlanificacionDelAlumno } from '../aplicacion/planificacion-del-alumno.js';
import { DatosDePlanInvalidosError, FechaDeInicioBloqueadaError, PlanVigenteNoEncontradoError } from '../dominio/plan-de-entrenamiento.js';
import { RutinaNoEncontradaError } from '../dominio/rutina.js';

/** Lee un cuerpo con un único campo; el valor se valida después en el dominio para responder con erroresDeCampo. */
function leerCampoUnico(cuerpo: unknown, campo: string, mensaje: string): unknown {
  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo) || Object.keys(cuerpo).some((clave) => clave !== campo)) {
    throw new BadRequestException(mensaje);
  }
  return (cuerpo as Record<string, unknown>)[campo];
}

@Controller('usuarios/mi-planificacion')
@UseGuards(GuardiaDeRol)
export class PlanificacionDelAlumnoController {
  constructor(
    @Inject(PlanificacionDelAlumno) private readonly planificacion: PlanificacionDelAlumno,
    @Inject(AjustarPlanificacionDelAlumno) private readonly ajustes: AjustarPlanificacionDelAlumno,
  ) {}

  @Get()
  @RequerirRol('alumno')
  obtener(@Req() peticion: Request) {
    return this.ejecutar(() => this.planificacion.obtener(peticion.session.usuarioId!));
  }

  @Get('historial')
  @RequerirRol('alumno')
  historial(@Req() peticion: Request) {
    return this.ejecutar(() => this.planificacion.historial(peticion.session.usuarioId!));
  }

  @Get('historial/rutinas/:rutinaId')
  @RequerirRol('alumno')
  obtenerRutinaDelHistorial(@Param('rutinaId') rutinaIdCrudo: string, @Req() peticion: Request) {
    const rutinaId = leerIdentificadorDeRuta(rutinaIdCrudo);

    return this.ejecutar(() => this.planificacion.obtenerRutinaDelHistorial(peticion.session.usuarioId!, rutinaId));
  }

  @Put('fecha-de-inicio')
  @HttpCode(204)
  @RequerirRol('alumno')
  definirFechaDeInicio(@Body() cuerpo: unknown, @Req() peticion: Request) {
    const fecha = leerCampoUnico(cuerpo, 'fechaDeInicio', 'Indicá la fecha de inicio del plan.');
    return this.ejecutar(() => this.ajustes.definirFechaDeInicio(peticion.session.usuarioId!, fecha));
  }

  @Put('dias-por-semana')
  @HttpCode(204)
  @RequerirRol('alumno')
  definirDiasPorSemana(@Body() cuerpo: unknown, @Req() peticion: Request) {
    const dias = leerCampoUnico(cuerpo, 'diasPorSemana', 'Indicá los días por semana de tu rutina.');
    return this.ejecutar(() => this.ajustes.definirDiasPorSemana(peticion.session.usuarioId!, dias));
  }

  @Get('rutinas/:rutinaId')
  @RequerirRol('alumno')
  obtenerRutina(@Param('rutinaId') rutinaIdCrudo: string, @Req() peticion: Request) {
    const rutinaId = leerIdentificadorDeRuta(rutinaIdCrudo);

    return this.ejecutar(() => this.planificacion.obtenerRutina(peticion.session.usuarioId!, rutinaId));
  }

  private async ejecutar<T>(accion: () => Promise<T>): Promise<T> {
    try {
      return await accion();
    } catch (error: unknown) {
      if (error instanceof RutinaNoEncontradaError) throw new NotFoundException(error.message);
      if (error instanceof PlanVigenteNoEncontradoError || error instanceof FechaDeInicioBloqueadaError) throw new ConflictException(error.message);
      if (error instanceof DatosDePlanInvalidosError) throw new BadRequestException({ message: error.message, erroresDeCampo: error.erroresDeCampo });
      throw new InternalServerErrorException('No se pudo completar la operación con tu planificación. Intentá nuevamente.');
    }
  }
}
