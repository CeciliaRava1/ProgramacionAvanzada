import {
  BadRequestException, Body, Controller, GoneException, HttpCode, Inject, InternalServerErrorException, Logger, Post, UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import {
  ContrasenaNuevaInvalidaError, RestablecerContrasena, SolicitarRecuperacion,
} from '../aplicacion/recuperar-contrasena.js';
import { EnlaceDeRecuperacionInvalidoError } from '../dominio/recuperacion-de-contrasena.js';

import { ValidarCuerpoPipe } from '../../comun/pipes/validar-cuerpo.pipe.js';
import type { RestablecerContrasenaDto, SolicitarRecuperacionDto } from './dto/usuario.dto.js';
import { validarRestablecerContrasena, validarSolicitarRecuperacion } from './validators/usuario.validator.js';

/** Mismo cuerpo exista o no la cuenta: no permite averiguar qué correos están registrados. */
const RESPUESTA_NEUTRA = { message: 'Si existe una cuenta con esos datos, te enviamos un correo con el enlace para cambiar la contraseña.' };

@Controller('usuarios/recuperacion')
export class RecuperacionController {
  private readonly registro = new Logger(RecuperacionController.name);

  constructor(
    @Inject(SolicitarRecuperacion) private readonly solicitar: SolicitarRecuperacion,
    @Inject(RestablecerContrasena) private readonly restablecer: RestablecerContrasena,
  ) {}

  @Post()
  @HttpCode(202)
  @UseGuards(ThrottlerGuard)
  async pedir(@Body(new ValidarCuerpoPipe(validarSolicitarRecuperacion)) entrada: SolicitarRecuperacionDto) {
    // No se espera el envío: así la respuesta tarda lo mismo exista o no la cuenta, y un fallo de SMTP no revela nada.
    void this.solicitar.ejecutar(entrada.correo).catch((error: unknown) => {
      this.registro.error('No se pudo enviar el enlace de recuperación.', error instanceof Error ? error.stack : undefined);
    });
    return RESPUESTA_NEUTRA;
  }

  @Post('restablecer')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  async cambiar(@Body(new ValidarCuerpoPipe(validarRestablecerContrasena)) entrada: RestablecerContrasenaDto) {
    try {
      await this.restablecer.ejecutar(entrada.token, entrada.contrasena);
    } catch (error: unknown) {
      if (error instanceof ContrasenaNuevaInvalidaError) {
        throw new BadRequestException({ message: 'Revisá los datos ingresados.', erroresDeCampo: { contrasena: error.message } });
      }
      if (error instanceof EnlaceDeRecuperacionInvalidoError) throw new GoneException(error.message);
      throw new InternalServerErrorException('No se pudo cambiar la contraseña. Intentá nuevamente.');
    }
  }
}
