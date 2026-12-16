import { RepositorioDeUsuarios, type UsuarioGuardado } from '../dominio/repositorio-de-usuarios.js';
import type { RolDeUsuario } from '../dominio/usuario.js';

export interface UsuarioDeSesion {
  id: number;
  nombre: string;
  apellido: string;
  correo: string;
  rol: RolDeUsuario;
  /** Mientras es true, la cuenta debe cambiar su contraseña antes de usar el sistema. */
  debeCambiarContrasena: boolean;
}

export class CredencialesInvalidasError extends Error {
  constructor() { super('Correo o contraseña incorrectos'); }
}

/** Datos públicos de la cuenta autenticada; nunca el hash de la contraseña. */
export function usuarioDeSesion(usuario: UsuarioGuardado): UsuarioDeSesion {
  return {
    id: usuario.id, nombre: usuario.nombre, apellido: usuario.apellido, correo: usuario.correo, rol: usuario.rol,
    debeCambiarContrasena: usuario.debeCambiarContrasena === true,
  };
}

/** Verifica credenciales sin conocer cookies, Express ni TypeORM. */
export class IniciarSesion {
  constructor(
    private readonly usuarios: RepositorioDeUsuarios,
    private readonly verificarContrasena: (contrasena: string, hash?: string) => Promise<boolean>,
  ) {}

  async ejecutar(correo: string, contrasena: string): Promise<UsuarioDeSesion> {
    const usuario = await this.usuarios.buscarPorCorreo(correo.trim().toLowerCase());
    const coincide = await this.verificarContrasena(contrasena, usuario?.hashDeContrasena);
    // Una cuenta dada de baja no puede iniciar sesión, con el mismo mensaje que una contraseña incorrecta.
    if (!usuario?.id || usuario.fechaBaja || !coincide) throw new CredencialesInvalidasError();
    return usuarioDeSesion({ ...usuario, id: usuario.id });
  }
}
