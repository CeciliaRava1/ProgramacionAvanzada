import { normalizarHorarioDeEntrenador, type Turno } from '../dominio/usuario.js';
import { normalizarDatosDePersona, type DatosDePersona } from '../dominio/datos-de-persona.js';
import { RepositorioDeUsuarios, type RolGestionado, type UsuarioGuardado } from '../dominio/repositorio-de-usuarios.js';
import { RepositorioDeSolicitudes } from '../dominio/repositorio-de-solicitudes.js';

export interface EntrenadorAsignado {
  id: number;
  nombre: string;
  apellido: string;
}

export interface ResumenDeCuenta {
  id: number;
  nombre: string;
  apellido: string;
  correo: string;
  activa: boolean;
  /** El administrador los necesita para editar la cuenta; las cuentas viejas pueden no tenerlos. */
  dni?: string;
  fechaDeNacimiento?: string;
  /** Solo en entrenadores. */
  horario?: Turno[];
  /** Solo en alumnos: su entrenador con vinculación activa, o null. */
  entrenador?: EntrenadorAsignado | null;
}

export interface DatosDeModificacion extends DatosDePersona {
  horario?: unknown;
}

export class CuentaNoEncontradaError extends Error {
  constructor() { super('La cuenta no existe.'); }
}

export class CuentaDadaDeBajaError extends Error {
  constructor() { super('La cuenta está dada de baja y no se puede modificar.'); }
}

/** Expone solo lo que necesita el administrador para consultar y editar; nunca el hash de la contraseña. */
function resumir(usuario: UsuarioGuardado): ResumenDeCuenta {
  return {
    id: usuario.id, nombre: usuario.nombre, apellido: usuario.apellido, correo: usuario.correo,
    activa: !usuario.fechaBaja,
    ...(usuario.dni ? { dni: usuario.dni } : {}),
    ...(usuario.fechaDeNacimiento ? { fechaDeNacimiento: usuario.fechaDeNacimiento } : {}),
    ...(usuario.rol === 'entrenador' ? { horario: usuario.horario ?? [] } : {}),
  };
}

/** Consulta, modificación y baja lógica de alumnos y entrenadores por parte del administrador. */
export class GestionarCuentas {
  constructor(
    private readonly usuarios: RepositorioDeUsuarios,
    private readonly solicitudes: RepositorioDeSolicitudes,
  ) {}

  async listar(rol: RolGestionado): Promise<ResumenDeCuenta[]> {
    const cuentas = await this.usuarios.buscarPorRol(rol);
    if (rol === 'entrenador') return cuentas.map(resumir);
    const vinculaciones = await this.solicitudes.buscarVinculacionesActivas();
    const entrenadorDe = new Map<number, EntrenadorAsignado>(vinculaciones.map((vinculacion) => [vinculacion.alumnoId, {
      id: vinculacion.entrenadorId, nombre: vinculacion.nombre, apellido: vinculacion.apellido,
    }]));
    return cuentas.map((cuenta) => ({ ...resumir(cuenta), entrenador: entrenadorDe.get(cuenta.id) ?? null }));
  }

  async modificar(rol: RolGestionado, id: number, datos: DatosDeModificacion): Promise<ResumenDeCuenta> {
    // Se valida antes de consultar: un dato inválido no revela si la cuenta existe.
    const detalles = normalizarDatosDePersona(datos);
    const horario = rol === 'entrenador' ? normalizarHorarioDeEntrenador(datos.horario) : undefined;
    const actual = await this.usuarios.buscarPorId(id);
    if (!actual || actual.rol !== rol) throw new CuentaNoEncontradaError();
    if (actual.fechaBaja) throw new CuentaDadaDeBajaError();
    // La modificación reemplaza el horario: omitirlo equivale a no tener turnos cargados.
    const guardada = await this.usuarios.modificar(id, rol, { ...detalles, ...(rol === 'entrenador' ? { horario } : {}) });
    if (!guardada) throw new CuentaDadaDeBajaError();
    return resumir(guardada);
  }

  async darDeBaja(rol: RolGestionado, id: number): Promise<void> {
    if (!(await this.usuarios.darDeBaja(id, rol))) throw new CuentaNoEncontradaError();
  }
}
