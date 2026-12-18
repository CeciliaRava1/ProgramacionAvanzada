import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode, Inject,
  InternalServerErrorException, Post, Req, Res, UnauthorizedException, UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { CredencialesInvalidasError, IniciarSesion, usuarioDeSesion } from '../aplicacion/iniciar-sesion.js';
import { CambiarContrasena, CuentaNoDisponibleError } from '../aplicacion/cambiar-contrasena.js';
import { RepositorioDeUsuarios } from '../dominio/repositorio-de-usuarios.js';
import { DatosDeUsuarioInvalidosError } from '../dominio/usuario.js';
import { ValidarCuerpoPipe } from '../../comun/pipes/validar-cuerpo.pipe.js';
import type { CambioDeContrasenaDto, InicioDeSesionDto } from './dto/usuario.dto.js';
import { validarCambioDeContrasena, validarInicioDeSesion } from './validators/usuario.validator.js';
import { NOMBRE_DE_COOKIE_DE_SESION, RUTA_DE_COOKIE_DE_SESION } from './middleware-de-sesion.js';

@Controller('usuarios/sesion')
export class SesionController {
  constructor(
    @Inject(IniciarSesion) private readonly iniciarSesion: IniciarSesion,
    @Inject(CambiarContrasena) private readonly cambiarContrasena: CambiarContrasena,
    @Inject(RepositorioDeUsuarios) private readonly usuarios: RepositorioDeUsuarios,
  ) {}

  @Post()
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  async crear(@Body(new ValidarCuerpoPipe(validarInicioDeSesion)) entrada: InicioDeSesionDto, @Req() peticion: Request) {
    try {
      const usuario = await this.iniciarSesion.ejecutar(entrada.correo, entrada.contrasena);
      // Renovar el identificador evita conservar una sesión anterior al autenticarse.
      await new Promise<void>((resolver, rechazar) => peticion.session.regenerate((error) => error ? rechazar(error) : resolver()));
      peticion.session.usuarioId = usuario.id;
      await new Promise<void>((resolver, rechazar) => peticion.session.save((error) => error ? rechazar(error) : resolver()));
      return usuario;
    } catch (error: unknown) {
      if (error instanceof CredencialesInvalidasError) throw new UnauthorizedException(error.message);
      throw new InternalServerErrorException('No se pudo iniciar sesión. Intentá nuevamente.');
    }
  }

  @Get()
  async actual(@Req() peticion: Request) {
    const id = peticion.session.usuarioId;
    if (!Number.isSafeInteger(id) || !id) throw new UnauthorizedException('No hay una sesión activa.');
    const usuario = await this.usuarios.buscarPorId(id);
    if (!usuario?.id || usuario.fechaBaja) {
      await new Promise<void>((resolver, rechazar) => peticion.session.destroy((error) => error ? rechazar(error) : resolver()));
      throw new UnauthorizedException('No hay una sesión activa.');
    }
    return usuarioDeSesion({ ...usuario, id: usuario.id });
  }

  // Disponible aunque la cuenta deba cambiar su contraseña: es la única operación que esa cuenta puede hacer.
  @Post('contrasena')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  async cambiarContrasenaActual(
    @Body(new ValidarCuerpoPipe(validarCambioDeContrasena)) entrada: CambioDeContrasenaDto,
    @Req() peticion: Request,
  ) {
    const id = peticion.session.usuarioId;
    if (!Number.isSafeInteger(id) || !id) throw new UnauthorizedException('No hay una sesión activa.');
    try {
      await this.cambiarContrasena.ejecutar(id, entrada.contrasenaActual, entrada.contrasenaNueva);
    } catch (error: unknown) {
      if (error instanceof CuentaNoDisponibleError) throw new UnauthorizedException(error.message);
      if (error instanceof DatosDeUsuarioInvalidosError) {
        throw new BadRequestException({ message: error.message, erroresDeCampo: error.erroresDeCampo });
      }
      throw new InternalServerErrorException('No se pudo cambiar la contraseña. Intentá nuevamente.');
    }
  }

  @Delete()
  @HttpCode(204)
  async cerrar(@Req() peticion: Request, @Res({ passthrough: true }) respuesta: Response) {
    await new Promise<void>((resolver, rechazar) => peticion.session.destroy((error) => error ? rechazar(error) : resolver()));
    respuesta.clearCookie(NOMBRE_DE_COOKIE_DE_SESION, { path: RUTA_DE_COOKIE_DE_SESION });
  }
}
