import type { EntradaDeRegistro } from '../../aplicacion/registrar-usuario.js';
import type { DatosDeModificacion } from '../../aplicacion/gestionar-cuentas.js';

export type RegistroDeUsuarioDto = EntradaDeRegistro;

export type ModificacionDeCuentaDto = DatosDeModificacion;

export interface InicioDeSesionDto {
  correo: string;
  contrasena: string;
}

export interface CambioDeContrasenaDto {
  contrasenaActual: string;
  contrasenaNueva: string;
}

export interface SolicitarRecuperacionDto {
  correo: string;
}

export interface RestablecerContrasenaDto {
  token: string;
  contrasena: string;
}

export interface EnviarSolicitudDeEntrenadorDto {
  entrenadorId: number;
}
