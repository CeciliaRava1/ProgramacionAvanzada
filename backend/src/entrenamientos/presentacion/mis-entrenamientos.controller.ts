import { Body, Controller, Get, Inject, Param, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { IdentificadorDeRutaPipe } from '../../comun/pipes/identificador-de-ruta.pipe.js';
import { ValidarCuerpoPipe } from '../../comun/pipes/validar-cuerpo.pipe.js';
import { RequerirRol, GuardiaDeRol } from '../../usuarios/presentacion/guardia-de-rol.js';
import { ConsultarEntrenamientos } from '../aplicacion/consultar-entrenamientos.js';
import { ModificarEntrenamiento } from '../aplicacion/modificar-entrenamiento.js';
import { GuardarEjercicioDelEntrenamiento } from '../aplicacion/guardar-ejercicio-del-entrenamiento.js';
import type { GuardarEjercicioDto, ModificarEntrenamientoDto } from './dto/entrenamiento.dto.js';
import { validarDatosDeModificacion, validarGuardarEjercicioDto } from './validators/entrenamiento.validator.js';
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
    @Param('dia', IdentificadorDeRutaPipe) dia: number,
    @Param('ejercicioDeRutinaId', IdentificadorDeRutaPipe) ejercicioDeRutinaId: number,
    @Body(new ValidarCuerpoPipe(validarGuardarEjercicioDto)) datos: GuardarEjercicioDto,
    @Req() peticion: Request,
  ) {
    return this.ejecutar(() => this.guardado.ejecutar(peticion.session.usuarioId!, { dia, ejercicioDeRutinaId, series: datos.series }));
  }

  @Put(':id')
  @RequerirRol('alumno')
  modificar(
    @Param('id', IdentificadorDeRutaPipe) id: number,
    @Body(new ValidarCuerpoPipe(validarDatosDeModificacion)) datos: ModificarEntrenamientoDto,
    @Req() peticion: Request,
  ) {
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
