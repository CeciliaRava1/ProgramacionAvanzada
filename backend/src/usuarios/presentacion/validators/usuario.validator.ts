import { BadRequestException } from '@nestjs/common';
import { leerIdentificadorDeRuta } from '../../../comun/identificador-de-ruta.js';
import type { RolGestionado } from '../../dominio/repositorio-de-usuarios.js';
import type { Turno } from '../../dominio/usuario.js';
import type {
  CambioDeContrasenaDto,
  EnviarSolicitudDeEntrenadorDto,
  InicioDeSesionDto,
  ModificacionDeCuentaDto,
  RegistroDeUsuarioDto,
  RestablecerContrasenaDto,
  SolicitarRecuperacionDto,
} from '../dto/usuario.dto.js';

function leerObjetoJson(cuerpo: unknown, mensaje = 'El cuerpo debe ser un objeto JSON.'): Record<string, unknown> {
  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    throw new BadRequestException(mensaje);
  }
  return cuerpo as Record<string, unknown>;
}

function validarDatosDeCuenta(cuerpo: unknown, rol: RolGestionado) {
  const entrada = leerObjetoJson(cuerpo);
  const campos = ['nombre', 'apellido', 'correo', 'dni', 'fechaDeNacimiento'];
  const camposPermitidos = rol === 'entrenador' ? [...campos, 'horario'] : campos;
  if (Object.keys(entrada).some((campo) => !camposPermitidos.includes(campo))) {
    throw new BadRequestException('La solicitud contiene campos no permitidos.');
  }

  const erroresDeCampo: Record<string, string> = {};
  for (const campo of campos) {
    if (typeof entrada[campo] !== 'string') erroresDeCampo[campo] = 'Este campo es obligatorio y debe ser texto.';
  }
  if (entrada.horario !== undefined && entrada.horario !== null &&
      (!Array.isArray(entrada.horario) || entrada.horario.some((turno) => typeof turno !== 'string'))) {
    erroresDeCampo.horario = 'El horario debe ser una lista de turnos.';
  }
  if (Object.keys(erroresDeCampo).length > 0) {
    throw new BadRequestException({ message: 'Revisá los datos ingresados.', erroresDeCampo });
  }
  return entrada;
}

/** Valida la entrada externa y rechaza campos como rol, contraseña o hashDeContrasena. */
export function validarRegistroDeUsuario(cuerpo: unknown, rol: RolGestionado = 'alumno'): RegistroDeUsuarioDto {
  const entrada = validarDatosDeCuenta(cuerpo, rol);
  return {
    nombre: entrada.nombre as string,
    apellido: entrada.apellido as string,
    correo: entrada.correo as string,
    dni: entrada.dni as string,
    fechaDeNacimiento: entrada.fechaDeNacimiento as string,
    ...(rol === 'entrenador' && entrada.horario !== undefined ? { horario: entrada.horario as Turno[] | null } : {}),
  };
}

/** Valida la entrada externa: solo los datos modificables, sin rol, contraseña ni identificador. */
export function validarModificacionDeCuenta(cuerpo: unknown, rol: RolGestionado): ModificacionDeCuentaDto {
  const entrada = validarDatosDeCuenta(cuerpo, rol);
  return {
    nombre: entrada.nombre as string,
    apellido: entrada.apellido as string,
    correo: entrada.correo as string,
    dni: entrada.dni as string,
    fechaDeNacimiento: entrada.fechaDeNacimiento as string,
    ...(rol === 'entrenador' ? { horario: entrada.horario } : {}),
  };
}

export function validarInicioDeSesion(cuerpo: unknown): InicioDeSesionDto {
  const entrada = leerObjetoJson(cuerpo, 'Ingresá correo y contraseña.');
  if (Object.keys(entrada).some((clave) => !['correo', 'contrasena'].includes(clave)) ||
      typeof entrada.correo !== 'string' || entrada.correo.trim().length < 1 || [...entrada.correo.trim()].length > 254 ||
      typeof entrada.contrasena !== 'string' || entrada.contrasena.length < 1 || [...entrada.contrasena].length > 128) {
    throw new BadRequestException('Ingresá un correo y una contraseña válidos.');
  }
  return { correo: entrada.correo, contrasena: entrada.contrasena };
}

/** Valida la forma del cuerpo; las reglas de la contraseña se evalúan en la aplicación. */
export function validarCambioDeContrasena(cuerpo: unknown): CambioDeContrasenaDto {
  const entrada = leerObjetoJson(cuerpo);
  const campos = ['contrasenaActual', 'contrasenaNueva'];
  if (Object.keys(entrada).some((campo) => !campos.includes(campo))) {
    throw new BadRequestException('La solicitud contiene campos no permitidos.');
  }
  if (typeof entrada.contrasenaActual !== 'string' || typeof entrada.contrasenaNueva !== 'string') {
    throw new BadRequestException('Faltan la contraseña actual o la nueva.');
  }
  return { contrasenaActual: entrada.contrasenaActual, contrasenaNueva: entrada.contrasenaNueva };
}

export function validarSolicitarRecuperacion(cuerpo: unknown): SolicitarRecuperacionDto {
  const entrada = leerObjetoJson(cuerpo);
  if (Object.keys(entrada).some((clave) => clave !== 'correo') ||
      typeof entrada.correo !== 'string' || entrada.correo.trim().length < 1 || [...entrada.correo.trim()].length > 254) {
    throw new BadRequestException('Ingresá un correo válido.');
  }
  return { correo: entrada.correo };
}

export function validarRestablecerContrasena(cuerpo: unknown): RestablecerContrasenaDto {
  const entrada = leerObjetoJson(cuerpo);
  if (Object.keys(entrada).some((clave) => !['token', 'contrasena'].includes(clave)) ||
      typeof entrada.token !== 'string' || entrada.token.length < 1 || entrada.token.length > 200 ||
      typeof entrada.contrasena !== 'string') {
    throw new BadRequestException('Faltan el enlace o la contraseña nueva.');
  }
  return { token: entrada.token, contrasena: entrada.contrasena };
}

export function validarEnviarSolicitudDeEntrenador(cuerpo: unknown): EnviarSolicitudDeEntrenadorDto {
  const entrada = leerObjetoJson(cuerpo, 'Indicá el entrenador seleccionado.');
  if (Object.keys(entrada).some((clave) => clave !== 'entrenadorId') || typeof entrada.entrenadorId !== 'number') {
    throw new BadRequestException('La solicitud solo admite entrenadorId como número.');
  }
  return { entrenadorId: leerIdentificadorDeRuta(entrada.entrenadorId) };
}
