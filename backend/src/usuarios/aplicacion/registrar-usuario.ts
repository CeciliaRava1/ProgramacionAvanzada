import { normalizarHorarioDeEntrenador, type Turno, type Usuario } from '../dominio/usuario.js';
import { normalizarDatosDePersona, type DatosDePersona } from '../dominio/datos-de-persona.js';
import { CorreoYaRegistradoError, RepositorioDeUsuarios, type UsuarioGuardado } from '../dominio/repositorio-de-usuarios.js';

export interface EntradaDeRegistro extends DatosDePersona {
  horario?: Turno[] | null;
}

export interface UsuarioRegistrado {
  id: number;
  nombre: string;
  apellido: string;
  correo: string;
  rol: 'alumno' | 'entrenador';
}

/** Una cuenta dada de baja del mismo rol se reactiva; cualquier otro correo ocupado no se toca. */
function esReactivable(usuario: Usuario, rol: UsuarioRegistrado['rol']): usuario is UsuarioGuardado {
  return Boolean(usuario.id) && Boolean(usuario.fechaBaja) && usuario.rol === rol;
}

/** Coordina el alta; recibe sus dependencias para poder probarse sin MySQL. */
export class RegistrarUsuario {
  constructor(
    private readonly usuarios: RepositorioDeUsuarios,
    private readonly hashearContrasena: (contrasena: string) => Promise<string>,
  ) {}

  async ejecutar(entrada: EntradaDeRegistro, rol: UsuarioRegistrado['rol']): Promise<UsuarioRegistrado> {
    const datos = normalizarDatosDePersona(entrada);
    const datosDeEntrenador = rol === 'entrenador' ? { horario: normalizarHorarioDeEntrenador(entrada.horario) } : {};
    const existente = await this.usuarios.buscarPorCorreo(datos.correo);
    if (existente && !esReactivable(existente, rol)) throw new CorreoYaRegistradoError();

    // La contraseña inicial es el DNI; el sistema exige cambiarla en el primer ingreso.
    const hashDeContrasena = await this.hashearContrasena(datos.dni);
    const guardado = existente && esReactivable(existente, rol)
      ? await this.usuarios.reactivar(existente.id, rol, { ...datos, ...datosDeEntrenador, hashDeContrasena })
      : await this.usuarios.guardar({ ...datos, ...datosDeEntrenador, hashDeContrasena, rol, debeCambiarContrasena: true });
    // El rol lo fija la operación del servidor; la respuesta nunca incluye DNI ni fecha.
    if (!guardado) throw new CorreoYaRegistradoError();
    return { id: guardado.id, nombre: datos.nombre, apellido: datos.apellido, correo: datos.correo, rol };
  }
}
