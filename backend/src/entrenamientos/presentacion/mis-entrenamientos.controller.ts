import { Body, Controller, Get, Inject, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { leerIdentificadorDeRuta } from '../../comun/identificador-de-ruta.js';
import { RequerirRol, GuardiaDeRol } from '../../usuarios/presentacion/guardia-de-rol.js';
import { ConsultarEntrenamientos } from '../aplicacion/consultar-entrenamientos.js';
import { ModificarEntrenamiento } from '../aplicacion/modificar-entrenamiento.js';
import { RegistrarEntrenamiento } from '../aplicacion/registrar-entrenamiento.js';
import { leerDatosDeModificacion, leerDatosDeRegistro } from './entrenamiento.request.js';
import { responderErrorDeEntrenamiento } from './responder-error-de-entrenamiento.js';

/** Entrenamientos del alumno en sesión. No hay ruta para eliminarlos (RN-12). */
@Controller('usuarios/mi-planificacion/entrenamientos')
@UseGuards(GuardiaDeRol)
export class MisEntrenamientosController {
  constructor(
    @Inject(RegistrarEntrenamiento) private readonly registro: RegistrarEntrenamiento,
    @Inject(ModificarEntrenamiento) private readonly modificacion: ModificarEntrenamiento,
    @Inject(ConsultarEntrenamientos) private readonly consulta: ConsultarEntrenamientos,
  ) {}

  // Las rutas fijas se declaran antes que las que llevan parámetros.
  @Get()
  @RequerirRol('alumno')
  listar(@Req() peticion: Request) {
    return this.ejecutar(() => this.consulta.delAlumno(peticion.session.usuarioId!));
  }

  @Post()
  @RequerirRol('alumno')
  registrar(@Body() cuerpo: unknown, @Req() peticion: Request) {
    const datos = leerDatosDeRegistro(cuerpo);

    return this.ejecutar(() => this.registro.ejecutar(peticion.session.usuarioId!, datos));
  }

  @Put(':id')
  @RequerirRol('alumno')
  modificar(@Param('id') idCrudo: string, @Body() cuerpo: unknown, @Req() peticion: Request) {
    const id = leerIdentificadorDeRuta(idCrudo);
    const datos = leerDatosDeModificacion(cuerpo);

    return this.ejecutar(() => this.modificacion.ejecutar(peticion.session.usuarioId!, id, datos));
  }

  private async ejecutar<T>(accion: () => Promise<T>): Promise<T> {
    try {
      return await accion();
    } catch (error: unknown) {
      return responderErrorDeEntrenamiento(error);
    }
  }
}
