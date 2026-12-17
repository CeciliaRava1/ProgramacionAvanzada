import { obtenerErroresDeDatosDeCuenta, type DatosDeCuentaEntrada } from '../registro/registro-de-usuario.ts';
import { esListaDeTurnosValida, ordenarTurnos, type Turno } from '../entrenadores/turnos.ts';

export type TipoDeCuenta = 'alumnos' | 'entrenadores';

/** Entrenador que atiende a un alumno; el listado de alumnos lo incluye (null si no tiene). */
export interface EntrenadorDeAlumno {
  id: number;
  nombre: string;
  apellido: string;
}

/** Cuenta tal como la lista el administrador; solo los entrenadores tienen horario y solo los alumnos, entrenador. */
export interface CuentaGestionada {
  id: number;
  nombre: string;
  apellido: string;
  correo: string;
  activa: boolean;
  dni?: string;
  fechaDeNacimiento?: string;
  horario?: Turno[];
  entrenador?: EntrenadorDeAlumno | null;
}

export type ErroresDeCampoDeCuenta = Partial<Record<'nombre' | 'apellido' | 'correo' | 'dni' | 'fechaDeNacimiento' | 'horario', string>>;

export class ErrorDeCuenta extends Error {
  readonly estado: number;
  readonly erroresDeCampo: ErroresDeCampoDeCuenta;

  constructor(mensaje: string, estado = 0, erroresDeCampo: ErroresDeCampoDeCuenta = {}) {
    super(mensaje);
    this.estado = estado;
    this.erroresDeCampo = erroresDeCampo;
  }
}

function esIdentificador(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0 && valor <= 4_294_967_295;
}

function respuestaInvalida(): never {
  throw new ErrorDeCuenta('No se pudo confirmar el resultado: la respuesta del servidor no es válida.');
}

function esNombreValido(valor: unknown): valor is string {
  return typeof valor === 'string' && [...valor.trim()].length > 0 && [...valor].length <= 100;
}

function esEntrenadorDeAlumno(valor: unknown): valor is EntrenadorDeAlumno | null {
  if (valor === null) return true;
  if (typeof valor !== 'object' || Array.isArray(valor)) return false;
  const entrenador = valor as Record<string, unknown>;
  return Object.keys(entrenador).length === 3 && ['id', 'nombre', 'apellido'].every((clave) => Object.hasOwn(entrenador, clave)) &&
    esIdentificador(entrenador.id) && esNombreValido(entrenador.nombre) && esNombreValido(entrenador.apellido);
}

/** Acepta solo los campos esperados para cada tipo de cuenta; nunca contraseñas ni datos internos. */
export function esCuentaGestionada(valor: unknown, tipo: TipoDeCuenta): valor is CuentaGestionada {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return false;
  const cuenta = valor as Record<string, unknown>;
  const claves = ['id', 'nombre', 'apellido', 'correo', 'activa', ...(tipo === 'entrenadores' ? ['horario'] : ['entrenador'])];
  const permitidas = [...claves, 'dni', 'fechaDeNacimiento'];
  return Object.keys(cuenta).every((clave) => permitidas.includes(clave)) &&
    claves.every((clave) => Object.hasOwn(cuenta, clave)) &&
    esIdentificador(cuenta.id) &&
    esNombreValido(cuenta.nombre) &&
    esNombreValido(cuenta.apellido) &&
    typeof cuenta.correo === 'string' && cuenta.correo.length > 0 && [...cuenta.correo].length <= 254 &&
    typeof cuenta.activa === 'boolean' &&
    (cuenta.dni === undefined || typeof cuenta.dni === 'string') &&
    (cuenta.fechaDeNacimiento === undefined || typeof cuenta.fechaDeNacimiento === 'string') &&
    (tipo === 'alumnos' ? esEntrenadorDeAlumno(cuenta.entrenador) : esListaDeTurnosValida(cuenta.horario));
}

export const CORREO_REPETIDO = 'Ya existe una cuenta con ese correo electrónico.';

/** Centraliza cookies y mensajes de error; nunca muestra textos internos del servidor. */
async function pedir(
  tipo: TipoDeCuenta, ruta: string, metodo: string, senal: AbortSignal, estadoEsperado: number, cuerpo?: unknown,
): Promise<unknown> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`http://127.0.0.1:3000/usuarios/administrador/${tipo}${ruta}`, {
      method: metodo, credentials: 'include',
      ...(cuerpo === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }),
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new ErrorDeCuenta(metodo === 'GET' ? 'No se pudo consultar el listado. Revisá la conexión e intentá nuevamente.' :
      'No se pudo confirmar la operación. Actualizá el listado antes de reintentar.');
  }
  if (!respuesta.ok) {
    const erroresDeCampo: ErroresDeCampoDeCuenta = {};
    if (respuesta.status === 400 || respuesta.status === 409) {
      const error: unknown = await respuesta.json().catch(() => null);
      if (typeof error === 'object' && error !== null && 'erroresDeCampo' in error &&
          typeof error.erroresDeCampo === 'object' && error.erroresDeCampo !== null) {
        for (const campo of ['nombre', 'apellido', 'correo', 'dni', 'fechaDeNacimiento', 'horario'] as const) {
          const mensaje = (error.erroresDeCampo as Record<string, unknown>)[campo];
          if (typeof mensaje === 'string') erroresDeCampo[campo] = mensaje;
        }
      }
    }
    // US-05 y US-09: un 409 con error en el correo es un correo repetido; sin él, la cuenta fue dada de baja.
    const correoRepetido = respuesta.status === 409 && erroresDeCampo.correo !== undefined;
    if (respuesta.status === 409) {
      for (const campo of Object.keys(erroresDeCampo) as (keyof ErroresDeCampoDeCuenta)[]) delete erroresDeCampo[campo];
      if (correoRepetido) erroresDeCampo.correo = CORREO_REPETIDO;
    }
    throw new ErrorDeCuenta(
      respuesta.status === 401 ? 'Tu sesión venció. Volvé a iniciar sesión.' :
        respuesta.status === 403 ? 'No tenés permiso para gestionar cuentas.' :
          respuesta.status === 404 ? 'La cuenta ya no está disponible. Actualizá el listado.' :
            correoRepetido ? CORREO_REPETIDO :
              respuesta.status === 409 ? 'La cuenta fue dada de baja. Actualizá el listado.' :
              respuesta.status === 400 ? 'Revisá los datos ingresados.' : 'No se pudo completar la operación. Intentá nuevamente.',
      respuesta.status,
      erroresDeCampo,
    );
  }
  if (respuesta.status !== estadoEsperado) respuestaInvalida();
  return estadoEsperado === 204 ? undefined : respuesta.json().catch(() => respuestaInvalida());
}

export async function listarCuentas(tipo: TipoDeCuenta, senal: AbortSignal): Promise<CuentaGestionada[]> {
  const cuerpo = await pedir(tipo, '', 'GET', senal, 200);
  if (!Array.isArray(cuerpo) || cuerpo.some((elemento: unknown) => !esCuentaGestionada(elemento, tipo))) return respuestaInvalida();
  return cuerpo as CuentaGestionada[];
}

export async function modificarCuenta(
  tipo: TipoDeCuenta, id: number, entrada: DatosDeCuentaEntrada, senal: AbortSignal,
): Promise<CuentaGestionada> {
  if (!esIdentificador(id)) throw new ErrorDeCuenta('Seleccioná una cuenta válida.');
  const erroresDeCampo = obtenerErroresDeDatosDeCuenta(tipo === 'entrenadores' ? entrada : { ...entrada, horario: undefined });
  if (Object.keys(erroresDeCampo).length > 0) throw new ErrorDeCuenta('Revisá los datos ingresados.', 0, erroresDeCampo);
  const cuerpo = await pedir(tipo, `/${id}`, 'PUT', senal, 200, {
    nombre: entrada.nombre,
    apellido: entrada.apellido,
    correo: entrada.correo,
    dni: entrada.dni.trim(),
    fechaDeNacimiento: entrada.fechaDeNacimiento,
    ...(tipo === 'entrenadores' && entrada.horario !== undefined ? { horario: ordenarTurnos(entrada.horario) } : {}),
  });
  if (!esCuentaGestionada(cuerpo, tipo) || cuerpo.id !== id) return respuestaInvalida();
  return cuerpo;
}

export async function darDeBajaCuenta(tipo: TipoDeCuenta, id: number, senal: AbortSignal): Promise<void> {
  if (!esIdentificador(id)) throw new ErrorDeCuenta('Seleccioná una cuenta válida.');
  await pedir(tipo, `/${id}`, 'DELETE', senal, 204);
}
