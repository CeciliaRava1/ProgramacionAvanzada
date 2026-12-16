import { BadRequestException } from '@nestjs/common';

export interface CambioDeContrasenaEntrada {
  contrasenaActual: string;
  contrasenaNueva: string;
}

/** Valida la forma del cuerpo; las reglas de la contraseña se evalúan en la aplicación. */
export function parsearCambioDeContrasena(cuerpo: unknown): CambioDeContrasenaEntrada {
  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    throw new BadRequestException('El cuerpo debe ser un objeto JSON.');
  }
  const entrada = cuerpo as Record<string, unknown>;
  const campos = ['contrasenaActual', 'contrasenaNueva'];
  if (Object.keys(entrada).some((campo) => !campos.includes(campo))) {
    throw new BadRequestException('La solicitud contiene campos no permitidos.');
  }
  if (typeof entrada.contrasenaActual !== 'string' || typeof entrada.contrasenaNueva !== 'string') {
    throw new BadRequestException('Faltan la contraseña actual o la nueva.');
  }
  return { contrasenaActual: entrada.contrasenaActual, contrasenaNueva: entrada.contrasenaNueva };
}
