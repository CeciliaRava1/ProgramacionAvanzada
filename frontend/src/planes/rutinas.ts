import { esDiasDeEntrenamiento } from './dias-de-rutina.ts';

export interface Rutina { id: number; planId: number; nombre: string; descripcion: string | null; diasDeEntrenamiento: number; }
export interface DatosDeRutina { nombre: string; descripcion?: string | null; }
export type ErroresDeRutina = Partial<Record<'nombre' | 'descripcion', string>>;

export class ErrorDeRutina extends Error {
  readonly estado: number;
  constructor(mensaje: string, estado = 0) { super(mensaje); this.estado = estado; }
}

const CLAVES_DE_RUTINA = ['id', 'planId', 'nombre', 'descripcion', 'diasDeEntrenamiento'];
const MENSAJE_DE_CREACION = 'No se pudo confirmar la creación. Se volverá a consultar el listado; revisalo antes de volver a guardar.';
const MENSAJE_DE_MODIFICACION = 'No se pudo confirmar la modificación. Se volverá a consultar el listado; revisalo antes de volver a guardar.';
const MENSAJE_DE_CAMBIO = 'No se pudo confirmar el cambio. Se volverá a consultar el listado; revisalo antes de intentar otra vez.';
const CONFLICTOS_DE_CREACION = ['El alumno todavía no eligió sus días.', 'El plan ya tiene una rutina.'];
const CONFLICTO_DE_AJUSTE = 'Quitá primero los ejercicios de los días que se eliminan.';

export function obtenerErroresDeRutina(datos: DatosDeRutina): ErroresDeRutina {
  const errores: ErroresDeRutina = {};
  if ([...datos.nombre.trim()].length < 1 || [...datos.nombre.trim()].length > 200) errores.nombre = 'Ingresá entre 1 y 200 caracteres.';
  if ([...(datos.descripcion?.trim() || '')].length > 5000) errores.descripcion = 'Ingresá hasta 5000 caracteres.';
  return errores;
}

function esIdentificador(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0 && valor <= 4_294_967_295;
}

export function esRutina(valor: unknown, planId: number): valor is Rutina {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return false;
  const rutina = valor as Record<string, unknown>;
  return Object.keys(rutina).length === CLAVES_DE_RUTINA.length && Object.keys(rutina).every((clave) => CLAVES_DE_RUTINA.includes(clave)) &&
    esIdentificador(rutina.id) && rutina.planId === planId && typeof rutina.nombre === 'string' && (rutina.descripcion === null || typeof rutina.descripcion === 'string') &&
    esDiasDeEntrenamiento(rutina.diasDeEntrenamiento) &&
    Object.keys(obtenerErroresDeRutina({ nombre: rutina.nombre, descripcion: rutina.descripcion })).length === 0;
}

function respuestaInvalida(): never { throw new ErrorDeRutina('No se pudo confirmar el resultado: la respuesta del servidor no es válida.'); }

interface Solicitud {
  url: string;
  metodo: 'GET' | 'POST' | 'PUT' | 'DELETE';
  senal: AbortSignal;
  estadoEsperado: number;
  mensajeDeRed: string;
  cuerpo?: unknown;
  conflictos?: readonly string[];
}

function urlDeRutinas(alumnoId: number, planId: number, sufijo = ''): string {
  if (![alumnoId, planId].every(esIdentificador)) throw new ErrorDeRutina('Seleccioná un alumno y un plan válidos.');
  return `http://127.0.0.1:3000/usuarios/alumnos/${alumnoId}/planes/${planId}/rutinas${sufijo}`;
}

function mensajeDeEstado(estado: number): string {
  switch (estado) {
    case 400: return 'Revisá el nombre y la descripción de la rutina.';
    case 401: return 'Tu sesión venció. Volvé a iniciar sesión.';
    case 403: return 'No tenés permiso para acceder a las rutinas de este alumno.';
    case 404: return 'El plan o la rutina ya no está disponible.';
    default: return 'No se pudo completar la operación con las rutinas. Intentá nuevamente.';
  }
}

async function errorDeRespuesta(respuesta: Response, conflictos: readonly string[]): Promise<ErrorDeRutina> {
  if (respuesta.status !== 409) return new ErrorDeRutina(mensajeDeEstado(respuesta.status), respuesta.status);

  // Solo se muestran los conflictos conocidos; cualquier otro texto del servidor se descarta.
  const cuerpo: unknown = await respuesta.json().catch(() => null);
  const mensaje = typeof cuerpo === 'object' && cuerpo !== null && 'message' in cuerpo ? cuerpo.message : undefined;

  return new ErrorDeRutina(
    typeof mensaje === 'string' && conflictos.includes(mensaje) ? mensaje : 'No se pudo completar la operación con las rutinas. Intentá nuevamente.',
    409,
  );
}

async function pedir(solicitud: Solicitud): Promise<unknown> {
  let respuesta: Response;
  try {
    respuesta = await fetch(solicitud.url, {
      credentials: 'include', method: solicitud.metodo,
      ...(solicitud.cuerpo !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(solicitud.cuerpo) } : {}),
      signal: AbortSignal.any([solicitud.senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new ErrorDeRutina(solicitud.mensajeDeRed);
  }
  if (!respuesta.ok) throw await errorDeRespuesta(respuesta, solicitud.conflictos ?? []);
  if (respuesta.status !== solicitud.estadoEsperado) respuestaInvalida();
  if (solicitud.estadoEsperado === 204) return null;
  return respuesta.json().catch(() => respuestaInvalida());
}

export async function consultarRutinas(alumnoId: number, planId: number, senal: AbortSignal): Promise<Rutina[]> {
  const cuerpo = await pedir({
    url: urlDeRutinas(alumnoId, planId), metodo: 'GET', senal, estadoEsperado: 200,
    mensajeDeRed: 'No se pudieron consultar las rutinas. Revisá la conexión.',
  });
  if (!Array.isArray(cuerpo) || cuerpo.some((rutina) => !esRutina(rutina, planId))) respuestaInvalida();
  return cuerpo as Rutina[];
}

export async function crearRutina(alumnoId: number, planId: number, datos: DatosDeRutina, senal: AbortSignal): Promise<Rutina> {
  if (Object.keys(obtenerErroresDeRutina(datos)).length) throw new ErrorDeRutina('Revisá los datos de la rutina.');
  const cuerpo = await pedir({
    url: urlDeRutinas(alumnoId, planId), metodo: 'POST', senal, estadoEsperado: 201, mensajeDeRed: MENSAJE_DE_CREACION,
    cuerpo: { nombre: datos.nombre, descripcion: datos.descripcion?.trim() || null }, conflictos: CONFLICTOS_DE_CREACION,
  });
  if (!esRutina(cuerpo, planId) || cuerpo.nombre !== datos.nombre.trim() || cuerpo.descripcion !== (datos.descripcion?.trim() || null)) respuestaInvalida();
  return cuerpo;
}

export async function modificarRutina(alumnoId: number, planId: number, rutinaId: number, datos: DatosDeRutina, senal: AbortSignal): Promise<Rutina> {
  if (Object.keys(obtenerErroresDeRutina(datos)).length) throw new ErrorDeRutina('Revisá los datos de la rutina.');
  if (!esIdentificador(rutinaId)) throw new ErrorDeRutina('Seleccioná una rutina válida.');
  const cuerpo = await pedir({
    url: urlDeRutinas(alumnoId, planId, '/' + rutinaId), metodo: 'PUT', senal, estadoEsperado: 200, mensajeDeRed: MENSAJE_DE_MODIFICACION,
    cuerpo: { nombre: datos.nombre, descripcion: datos.descripcion?.trim() || null },
  });
  if (!esRutina(cuerpo, planId) || cuerpo.id !== rutinaId || cuerpo.nombre !== datos.nombre.trim() || cuerpo.descripcion !== (datos.descripcion?.trim() || null)) respuestaInvalida();
  return cuerpo;
}

/** Ajusta la rutina a los días que eligió el alumno; el servidor responde 204 o 409 si hay ejercicios en días que se eliminan. */
export async function ajustarDiasDeRutina(alumnoId: number, planId: number, rutinaId: number, senal: AbortSignal): Promise<void> {
  if (!esIdentificador(rutinaId)) throw new ErrorDeRutina('Seleccioná una rutina válida.');
  await pedir({
    url: urlDeRutinas(alumnoId, planId, `/${rutinaId}/ajustar-dias`), metodo: 'POST', senal, estadoEsperado: 204,
    mensajeDeRed: MENSAJE_DE_CAMBIO, conflictos: [CONFLICTO_DE_AJUSTE],
  });
}

/** Elimina la rutina del plan; los entrenamientos registrados se conservan. */
export async function eliminarRutina(alumnoId: number, planId: number, rutinaId: number, senal: AbortSignal): Promise<void> {
  if (!esIdentificador(rutinaId)) throw new ErrorDeRutina('Seleccioná una rutina válida.');
  await pedir({
    url: urlDeRutinas(alumnoId, planId, '/' + rutinaId), metodo: 'DELETE', senal, estadoEsperado: 204, mensajeDeRed: MENSAJE_DE_CAMBIO,
  });
}
