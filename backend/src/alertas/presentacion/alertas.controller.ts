import { Controller, Get, Inject, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { RequerirRol, GuardiaDeRol } from '../../usuarios/presentacion/guardia-de-rol.js';
import { ConsultarAlertas } from '../aplicacion/consultar-alertas.js';

/** Avisos de vencimiento del usuario en sesión, dentro de la app y sin correo (US-43, US-44, RN-15). */
@Controller('usuarios/alertas')
@UseGuards(GuardiaDeRol)
export class AlertasController {
  constructor(@Inject(ConsultarAlertas) private readonly consulta: ConsultarAlertas) {}

  @Get()
  @RequerirRol(['alumno', 'entrenador'])
  listar(@Req() peticion: Request) {
    return this.consulta.delUsuario(peticion.session.usuarioId!);
  }
}
