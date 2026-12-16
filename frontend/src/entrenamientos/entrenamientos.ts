import { esRegistroConClaves } from '../validacion.ts';
import type { TipoDeMedicion } from '../planes/limites-de-prescripcion.ts';
import type { CuerpoDeEjercicio, CuerpoDeModificacion, SerieRegistrada } from './series-realizadas.ts';

export interface PrescripcionDelEntrenamiento {
  series: number;
  repeticiones: number | null;
  duracionEnSegundos: number | null;
  pesoKg: number | null;
  rir: number | null;
}

export interface EjercicioDeEntrenamiento {
  id: number;
  /** Ejercicio de la rutina del que salió; null en registros anteriores al guardado por ejercicio. */
  ejercicioDeRutinaId: number | null;
  ejercicioId: number;
  nombre: string;
  tipoDeMedicion: TipoDeMedicion;
  prescripcion: PrescripcionDelEntrenamiento;
  series: SerieRegistrada[];
}

export interface Entrenamiento {
  id: number;
  planId: number;
  planNombre: string;
  dia: number;
  fecha: string;
  ejercicios: EjercicioDeEntrenamiento[];
}

export class ErrorDeEntrenamiento extends Error {
  readonly estado: number;
  readonly campos: Record<string, string>;

  constructor(mensaje: string, estado = 0, campos: Record<string, string> = {}) {
    super(mensaje);
    this.estado = estado;
    this.campos = campos;
  }
}

const URL_PROPIA = 'http://127.0.0.1:3000/usuarios/mi-planificacion/entrenamientos';

// Mensajes de 409 que el servidor define para registrar o modificar; cualquier otro se reemplaza por uno genérico.
export const MENSAJES_DE_CONFLICTO = [
  'Necesitás un entrenador para registrar entrenamientos.',
  'No tenés un plan vigente.',
  'Definí la fecha de inicio de tu plan.',
  'El plan todavía no empezó.',
];

const esIdentificador = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0 && valor <= 4_294_967_295;

const esEnteroEntre = (valor: unknown, minimo: number, maximo: number): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= minimo && valor <= maximo;

const esPeso = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isFinite(valor) && valor >= 0 && valor <= 300 && Math.round(valor * 100) / 100 === valor;

const esTexto = (valor: unknown): valor is string => typeof valor === 'string' && valor.trim().length > 0;

function esFecha(valor: unknown): valor is string {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }

  const fecha = new Date(valor + 'T00:00:00Z');

  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

function esPrescripcion(valor: unknown, tipo: TipoDeMedicion): valor is PrescripcionDelEntrenamiento {
  if (!esRegistroConClaves(valor, ['series', 'repeticiones', 'duracionEnSegundos', 'pesoKg', 'rir']) || !esEnteroEntre(valor.series, 1, 5)) {
    return false;
  }

  if (valor.rir !== null && !esEnteroEntre(valor.rir, 0, 8)) {
    return false;
  }

  return tipo === 'duracion'
    ? esEnteroEntre(valor.duracionEnSegundos, 5, 60) && valor.repeticiones === null && valor.pesoKg === null
    : esEnteroEntre(valor.repeticiones, 0, 20) && valor.duracionEnSegundos === null && (valor.pesoKg === null || esPeso(valor.pesoKg));
}

function esSerieRegistrada(valor: unknown, tipo: TipoDeMedicion, numero: number): valor is SerieRegistrada {
  if (!esRegistroConClaves(valor, ['numero', 'repeticiones', 'duracionEnSegundos', 'pesoKg', 'rir']) || valor.numero !== numero || (valor.rir !== null && !esEnteroEntre(valor.rir, 0, 8))) {
    return false;
  }

  return tipo === 'duracion'
    ? esEnteroEntre(valor.duracionEnSegundos, 5, 60) && valor.repeticiones === null && valor.pesoKg === null
    : esEnteroEntre(valor.repeticiones, 0, 20) && (valor.pesoKg === null || esPeso(valor.pesoKg)) && valor.duracionEnSegundos === null;
}

function esEjercicioDeEntrenamiento(valor: unknown): valor is EjercicioDeEntrenamiento {
  if (!esRegistroConClaves(valor, ['id', 'ejercicioDeRutinaId', 'ejercicioId', 'nombre', 'tipoDeMedicion', 'prescripcion', 'series'])) {
    return false;
  }

  const tipo = valor.tipoDeMedicion;

  if (tipo !== 'repeticiones' && tipo !== 'duracion') {
    return false;
  }

  return esIdentificador(valor.id) &&
    (valor.ejercicioDeRutinaId === null || esIdentificador(valor.ejercicioDeRutinaId)) &&
    esIdentificador(valor.ejercicioId) &&
    esTexto(valor.nombre) &&
    esPrescripcion(valor.prescripcion, tipo) &&
    Array.isArray(valor.series) &&
    valor.series.length >= 1 &&
    valor.series.length <= 5 &&
    valor.series.every((serie, indice) => esSerieRegistrada(serie, tipo, indice + 1));
}

export function esEntrenamiento(valor: unknown): valor is Entrenamiento {
  return esRegistroConClaves(valor, ['id', 'planId', 'planNombre', 'dia', 'fecha', 'ejercicios']) &&
    esIdentificador(valor.id) &&
    esIdentificador(valor.planId) &&
    esTexto(valor.planNombre) &&
    esEnteroEntre(valor.dia, 1, 6) &&
    esFecha(valor.fecha) &&
    Array.isArray(valor.ejercicios) &&
    valor.ejercicios.length > 0 &&
    valor.ejercicios.every(esEjercicioDeEntrenamiento);
}

function respuestaInvalida(): never {
  throw new ErrorDeEntrenamiento('No se pudieron consultar los entrenamientos: la respuesta del servidor no es válida.');
}

/** Lee erroresDeCampo del cuerpo de un 400: solo claves de entrenamiento con un mensaje de texto. */
export function leerErroresDeEntrenamiento(cuerpo: unknown): Record<string, string> {
  const errores: Record<string, string> = {};

  if (typeof cuerpo !== 'object' || cuerpo === null || !Object.hasOwn(cuerpo, 'erroresDeCampo')) {
    return errores;
  }

  const erroresDeCampo: unknown = (cuerpo as Record<string, unknown>).erroresDeCampo;

  if (typeof erroresDeCampo !== 'object' || erroresDeCampo === null || Array.isArray(erroresDeCampo)) {
    return errores;
  }

  for (const [clave, mensaje] of Object.entries(erroresDeCampo)) {
    if (/^(dia|ejercicioDeRutinaId|(ejercicios\.\d+\.)?series(\.\d+(\.(repeticiones|duracionEnSegundos|pesoKg|rir))?)?|ejercicios(\.\d+)?)$/.test(clave) &&
      typeof mensaje === 'string' && mensaje.trim() !== '') {
      errores[clave] = mensaje;
    }
  }

  return errores;
}

function leerMensaje(cuerpo: unknown): string {
  return typeof cuerpo === 'object' && cuerpo !== null && typeof (cuerpo as Record<string, unknown>).message === 'string'
    ? (cuerpo as Record<string, string>).message
    : '';
}

async function consultarLista(url: string, mensajeDe403: string, senal: AbortSignal): Promise<Entrenamiento[]> {
  let respuesta: Response;

  try {
    respuesta = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new ErrorDeEntrenamiento('No se pudieron consultar los entrenamientos. Revisá la conexión.');
  }

  if (!respuesta.ok) {
    const mensajes: Record<number, string> = {
      401: 'Tu sesión venció. Volvé a iniciar sesión.',
      403: mensajeDe403,
      503: 'No se pudo recuperar tu sesión. Intentá nuevamente.',
    };

    throw new ErrorDeEntrenamiento(mensajes[respuesta.status] ?? 'No se pudieron consultar los entrenamientos. Intentá nuevamente.', respuesta.status);
  }

  if (respuesta.status !== 200) {
    respuestaInvalida();
  }

  const valor: unknown = await respuesta.json().catch(() => respuestaInvalida());

  if (!esRegistroConClaves(valor, ['entrenamientos']) || !Array.isArray(valor.entrenamientos) || !valor.entrenamientos.every(esEntrenamiento)) {
    respuestaInvalida();
  }

  return valor.entrenamientos;
}

/** Escritura de un entrenamiento propio: espera el código indicado y un Entrenamiento válido. */
async function escribir(url: string, cuerpo: CuerpoDeEjercicio | CuerpoDeModificacion, senal: AbortSignal): Promise<Entrenamiento> {
  let respuesta: Response;

  try {
    respuesta = await fetch(url, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new ErrorDeEntrenamiento('No se pudo confirmar el guardado. Revisá tu historial antes de volver a intentar.');
  }

  if (respuesta.status === 200) {
    const valor: unknown = await respuesta.json().catch(() => null);

    if (!esEntrenamiento(valor)) {
      throw new ErrorDeEntrenamiento('No se pudo confirmar el guardado: la respuesta del servidor no es válida. Revisá tu historial.');
    }

    return valor;
  }

  const cuerpoDeError: unknown = await respuesta.json().catch(() => null);

  if (respuesta.status === 400) {
    const campos = leerErroresDeEntrenamiento(cuerpoDeError);

    throw new ErrorDeEntrenamiento('Revisá los datos marcados.', 400, campos);
  }

  if (respuesta.status === 409) {
    const mensaje = leerMensaje(cuerpoDeError);

    throw new ErrorDeEntrenamiento(MENSAJES_DE_CONFLICTO.includes(mensaje) ? mensaje : 'No se pudo guardar el entrenamiento con tu plan actual.', 409);
  }

  const mensajes: Record<number, string> = {
    401: 'Tu sesión venció. Volvé a iniciar sesión.',
    403: 'No tenés permiso para modificar este entrenamiento.',
    404: 'El ejercicio o el entrenamiento ya no está disponible.',
  };

  throw new ErrorDeEntrenamiento(mensajes[respuesta.status] ?? 'No se pudo guardar el entrenamiento. Intentá nuevamente.', respuesta.status);
}

/**
 * US-37: guarda un ejercicio del día de hoy. El primero crea el entrenamiento del día y los siguientes se suman;
 * volver a guardarlo reemplaza sus series. Devuelve el entrenamiento del día completo.
 */
export async function guardarEjercicioDelDia(dia: number, ejercicioDeRutinaId: number, cuerpo: CuerpoDeEjercicio, senal: AbortSignal): Promise<Entrenamiento> {
  if (!esEnteroEntre(dia, 1, 6) || !esIdentificador(ejercicioDeRutinaId)) {
    throw new ErrorDeEntrenamiento('El ejercicio ya no está disponible.', 404);
  }

  return escribir(`${URL_PROPIA}/dia/${dia}/ejercicios/${ejercicioDeRutinaId}`, cuerpo, senal);
}

/** US-38: modifica los valores de las series de un entrenamiento propio. */
export async function modificarEntrenamiento(id: number, cuerpo: CuerpoDeModificacion, senal: AbortSignal): Promise<Entrenamiento> {
  if (!esIdentificador(id)) {
    throw new ErrorDeEntrenamiento('El entrenamiento ya no está disponible.', 404);
  }

  return escribir(URL_PROPIA + '/' + id, cuerpo, senal);
}

/** US-39: historial propio, del más nuevo al más antiguo. */
export function consultarMisEntrenamientos(senal: AbortSignal): Promise<Entrenamiento[]> {
  return consultarLista(URL_PROPIA, 'No tenés permiso para consultar estos entrenamientos.', senal);
}

/** US-41: entrenamientos de un alumno vinculado al entrenador. */
export async function consultarEntrenamientosDelAlumno(alumnoId: number, senal: AbortSignal): Promise<Entrenamiento[]> {
  if (!esIdentificador(alumnoId)) {
    throw new ErrorDeEntrenamiento('Seleccioná un alumno válido.', 400);
  }

  return consultarLista(
    'http://127.0.0.1:3000/usuarios/alumnos/' + alumnoId + '/entrenamientos',
    'No tenés acceso a los entrenamientos de este alumno.',
    senal,
  );
}
