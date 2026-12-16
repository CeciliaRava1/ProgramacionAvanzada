import { Controller, Get, Inject, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { RequerirRol, GuardiaDeRol } from '../../usuarios/presentacion/guardia-de-rol.js';
import { ConsultarDatosFaltantesDeAlumnos } from '../aplicacion/consultar-datos-faltantes-de-alumnos.js';

/** Avisos del entrenador: qué le falta al plan de cada alumno vinculado (solo lectura). */
@Controller('usuarios/alumnos/datos-faltantes')
@UseGuards(GuardiaDeRol)
export class DatosFaltantesDeAlumnosController {
  constructor(@Inject(ConsultarDatosFaltantesDeAlumnos) private readonly consulta: ConsultarDatosFaltantesDeAlumnos) { }

  @Get()
  @RequerirRol('entrenador')
  listar(@Req() peticion: Request) {
    return this.consulta.ejecutar(peticion.session.usuarioId!);
  }
}
