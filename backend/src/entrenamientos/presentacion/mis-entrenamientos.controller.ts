import { Body, Controller, Get, Inject, Param, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { leerIdentificadorDeRuta } from '../../comun/identificador-de-ruta.js';
import { RequerirRol, GuardiaDeRol } from '../../usuarios/presentacion/guardia-de-rol.js';
import { ConsultarEntrenamientos } from '../aplicacion/consultar-entrenamientos.js';
import { ModificarEntrenamiento } from '../aplicacion/modificar-entrenamiento.js';
import { GuardarEjercicioDelEntrenamiento } from '../aplicacion/guardar-ejercicio-del-entrenamiento.js';
import { leerDatosDeModificacion, leerSeriesDeEjercicio } from './entrenamiento.request.js';
import { responderErrorDeEntrenamiento } from './responder-error-de-entrenamiento.js';

/** Entrenamientos del alumno en sesión. No hay ruta para eliminarlos (RN-12). */
@Controller('usuarios/mi-planificacion/entrenamientos')
@UseGuards(GuardiaDeRol)
export class MisEntrenamientosController {
  constructor(
    @Inject(GuardarEjercicioDelEntrenamiento) private readonly guardado: GuardarEjercicioDelEntrenamiento,
    @Inject(ModificarEntrenamiento) private readonly modificacion: ModificarEntrenamiento,
    @Inject(ConsultarEntrenamientos) private readonly consulta: ConsultarEntrenamientos,
  ) {}

  // Las rutas fijas se declaran antes que las que llevan parámetros.
  @Get()
  @RequerirRol('alumno')
  listar(@Req() peticion: Request) {
    return this.ejecutar(() => this.consulta.delAlumno(peticion.session.usuarioId!));
  }

  /** US-37: guarda un ejercicio del día de hoy; repetirlo reemplaza sus series (por eso es PUT). */
  @Put('dia/:dia/ejercicios/:ejercicioDeRutinaId')
  @RequerirRol('alumno')
  guardarEjercicio(
    @Param('dia') diaCrudo: string,
    @Param('ejercicioDeRutinaId') ejercicioCrudo: string,
    @Body() cuerpo: unknown,
    @Req() peticion: Request,
  ) {
    // El rango del día se valida en el dominio contra la rutina, para responder con erroresDeCampo.dia.
    const dia = leerIdentificadorDeRuta(diaCrudo);
    const ejercicioDeRutinaId = leerIdentificadorDeRuta(ejercicioCrudo);
    const series = leerSeriesDeEjercicio(cuerpo);

    return this.ejecutar(() => this.guardado.ejecutar(peticion.session.usuarioId!, { dia, ejercicioDeRutinaId, series }));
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
