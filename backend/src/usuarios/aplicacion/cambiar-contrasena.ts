import { errorDeContrasena } from '../dominio/contrasena.js';
import { RepositorioDeUsuarios } from '../dominio/repositorio-de-usuarios.js';
import { DatosDeUsuarioInvalidosError } from '../dominio/usuario.js';

export class CuentaNoDisponibleError extends Error {
  constructor() { super('No hay una sesión activa.'); }
}

/** Cambia la contraseña de la cuenta con sesión iniciada: exige la actual y una nueva válida. */
export class CambiarContrasena {
  constructor(
    private readonly usuarios: RepositorioDeUsuarios,
    private readonly verificarContrasena: (contrasena: string, hash?: string) => Promise<boolean>,
    private readonly hashearContrasena: (contrasena: string) => Promise<string>,
  ) {}

  async ejecutar(usuarioId: number, contrasenaActual: string, contrasenaNueva: string): Promise<void> {
    const usuario = await this.usuarios.buscarPorId(usuarioId);
    if (!usuario?.id || usuario.fechaBaja) throw new CuentaNoDisponibleError();

    const erroresDeCampo: Record<string, string> = {};
    const errorNueva = errorDeContrasena(contrasenaNueva);
    if (errorNueva) erroresDeCampo.contrasenaNueva = errorNueva;
    if (!(await this.verificarContrasena(contrasenaActual, usuario.hashDeContrasena))) {
      erroresDeCampo.contrasenaActual = 'La contraseña actual es incorrecta.';
    }
    if (Object.keys(erroresDeCampo).length > 0) throw new DatosDeUsuarioInvalidosError(erroresDeCampo);

    await this.usuarios.cambiarContrasena(usuario.id, await this.hashearContrasena(contrasenaNueva));
  }
}
