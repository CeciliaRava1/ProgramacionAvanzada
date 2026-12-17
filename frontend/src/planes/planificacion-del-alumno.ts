import { esPlan, type PlanDeEntrenamiento } from './planes.ts';
import { esRutina, type Rutina } from './rutinas.ts';
import { esEjercicioDeRutina, type EjercicioDeRutina } from './ejercicios-de-rutina.ts';
import { esRegistroConClaves } from '../validacion.ts';
import { hoyComoFecha, validarFechaDeInicio } from './fechas-del-plan.ts';
import { validarDiasPorSemana } from './dias-por-semana.ts';

export type CampoDeVigencia = 'fechaDeInicio' | 'diasPorSemana';

export interface VistaDePlanificacion {
  plan: PlanDeEntrenamiento | null;
  rutinas: Rutina[];
}

export interface VistaDeRutinaDelAlumno {
  rutina: Rutina;
  ejercicios: EjercicioDeRutina[];
}

export class ErrorDePlanificacion extends Error {
  readonly estado: number;
  readonly campos: Partial<Record<CampoDeVigencia, string>>;

  constructor(mensaje: string, estado = 0, campos: Partial<Record<CampoDeVigencia, string>> = {}) {
    super(mensaje);
    this.estado = estado;
    this.campos = campos;
  }
}

export const FECHA_DE_INICIO_FIJA = 'Ya registraste entrenamientos: la fecha de inicio no se puede cambiar.';

const esIdentificador = (valor: number) => Number.isSafeInteger(valor) && valor > 0 && valor <= 4_294_967_295;

function respuestaInvalida(): never {
  throw new ErrorDePlanificacion('No se pudo consultar tu planificación: la respuesta del servidor no es válida.');
}

function esVistaDePlanificacion(valor: unknown, alumnoId: number): valor is VistaDePlanificacion {
  if (!esRegistroConClaves(valor, ['plan', 'rutinas']) || !Array.isArray(valor.rutinas)) {
    return false;
  }

  const { plan, rutinas } = valor;

  if (plan === null) {
    return rutinas.length === 0;
  }

  // Además de los tipos, la respuesta debe conservar la pertenencia entre sus elementos.
  return esPlan(plan, alumnoId) && rutinas.every(rutina => esRutina(rutina, plan.id));
}

function esVistaDeRutina(valor: unknown, rutinaId: number, planId: number): valor is VistaDeRutinaDelAlumno {
  if (!esRegistroConClaves(valor, ['rutina', 'ejercicios']) || !esRutina(valor.rutina, planId) || valor.rutina.id !== rutinaId || !Array.isArray(valor.ejercicios)) {
    return false;
  }

  const { diasDeEntrenamiento } = valor.rutina;

  return valor.ejercicios.every(elemento => esEjercicioDeRutina(elemento, rutinaId, diasDeEntrenamiento));
}

async function pedir(ruta: string, senal: AbortSignal): Promise<unknown> {
  let respuesta: Response;

  try {
    respuesta = await fetch('http://127.0.0.1:3000/usuarios/mi-planificacion' + ruta, {
      method: 'GET',
      credentials: 'include',
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new ErrorDePlanificacion('No se pudo consultar tu planificación. Revisá la conexión.');
  }

  if (!respuesta.ok) {
    let mensaje = 'No se pudo consultar tu planificación. Intentá nuevamente.';

    switch (respuesta.status) {
      case 400:
        mensaje = 'Seleccioná una rutina válida.';
        break;
      case 401:
        mensaje = 'Tu sesión venció. Volvé a iniciar sesión.';
        break;
      case 403:
        mensaje = 'No tenés permiso para consultar esta planificación.';
        break;
      case 404:
        mensaje = 'La rutina ya no está disponible.';
        break;
      case 503:
        mensaje = 'No se pudo recuperar tu sesión. Intentá nuevamente.';
        break;
    }

    throw new ErrorDePlanificacion(mensaje, respuesta.status);
  }

  if (respuesta.status !== 200) {
    respuestaInvalida();
  }

  return respuesta.json().catch(() => respuestaInvalida());
}

/** Lee erroresDeCampo solo con los campos de vigencia que el alumno puede corregir. */
function leerErroresDeCampo(cuerpo: unknown): Partial<Record<CampoDeVigencia, string>> {
  const errores: Partial<Record<CampoDeVigencia, string>> = {};

  if (typeof cuerpo !== 'object' || cuerpo === null || !Object.hasOwn(cuerpo, 'erroresDeCampo')) {
    return errores;
  }

  const erroresDeCampo: unknown = (cuerpo as Record<string, unknown>).erroresDeCampo;

  if (typeof erroresDeCampo !== 'object' || erroresDeCampo === null) {
    return errores;
  }

  for (const campo of ['fechaDeInicio', 'diasPorSemana'] as const) {
    const mensaje = (erroresDeCampo as Record<string, unknown>)[campo];

    if (typeof mensaje === 'string' && mensaje.trim() !== '') {
      errores[campo] = mensaje;
    }
  }

  return errores;
}

/** Escritura PUT de un dato de vigencia: espera 204 y traduce los 400 con erroresDeCampo. */
async function escribirVigencia(ruta: string, campo: CampoDeVigencia, cuerpo: Record<string, unknown>, senal: AbortSignal): Promise<void> {
  let respuesta: Response;

  try {
    respuesta = await fetch('http://127.0.0.1:3000/usuarios/mi-planificacion' + ruta, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new ErrorDePlanificacion('No se pudo confirmar el cambio. Volvé a consultar tu plan antes de reintentar.');
  }

  if (respuesta.status === 204) {
    return;
  }

  if (respuesta.status === 400) {
    const cuerpoDeError = await respuesta.json().catch(() => null);
    const errores = leerErroresDeCampo(cuerpoDeError);
    const mensaje = errores[campo] ?? 'Revisá el dato ingresado.';

    throw new ErrorDePlanificacion(mensaje, 400, errores);
  }

  if (respuesta.status === 409) {
    const cuerpoDeConflicto: unknown = await respuesta.json().catch(() => null);
    const mensaje = typeof cuerpoDeConflicto === 'object' && cuerpoDeConflicto !== null ? (cuerpoDeConflicto as Record<string, unknown>).message : undefined;

    // Con entrenamientos registrados la fecha de inicio queda fija; el resto de los conflictos usa el mensaje genérico.
    if (mensaje === FECHA_DE_INICIO_FIJA) {
      throw new ErrorDePlanificacion(FECHA_DE_INICIO_FIJA, 409, { [campo]: FECHA_DE_INICIO_FIJA });
    }
  }

  const mensajes: Record<number, string> = {
    401: 'Tu sesión venció. Volvé a iniciar sesión.',
    403: 'No tenés permiso para modificar tu planificación.',
    404: 'Tu plan ya no está disponible.',
    409: 'No se pudo guardar el cambio con tu plan actual. Revisá tu plan e intentá nuevamente.',
  };

  if (mensajes[respuesta.status]) {
    throw new ErrorDePlanificacion(mensajes[respuesta.status], respuesta.status);
  }

  if (respuesta.status >= 500) {
    throw new ErrorDePlanificacion('No se pudo guardar el cambio. Intentá nuevamente.', respuesta.status);
  }

  respuestaInvalida();
}

/** US-45: define la fecha de inicio del plan vigente (hoy o futura). */
export async function guardarFechaDeInicio(fechaDeInicio: string, senal: AbortSignal): Promise<void> {
  const error = validarFechaDeInicio(fechaDeInicio, hoyComoFecha());

  if (error) {
    throw new ErrorDePlanificacion(error, 0, { fechaDeInicio: error });
  }

  await escribirVigencia('/fecha-de-inicio', 'fechaDeInicio', { fechaDeInicio }, senal);
}

/** US-46: elige entre 2 y 6 días de entrenamiento por semana. */
export async function guardarDiasPorSemana(diasPorSemana: number, senal: AbortSignal): Promise<void> {
  const error = validarDiasPorSemana(diasPorSemana);

  if (error) {
    throw new ErrorDePlanificacion(error, 0, { diasPorSemana: error });
  }

  await escribirVigencia('/dias-por-semana', 'diasPorSemana', { diasPorSemana }, senal);
}

export async function consultarPlanificacion(alumnoId: number, senal: AbortSignal): Promise<VistaDePlanificacion> {
  if (!esIdentificador(alumnoId)) {
    throw new ErrorDePlanificacion('Tu sesión no es válida. Volvé a iniciar sesión.');
  }

  const valor = await pedir('', senal);

  if (!esVistaDePlanificacion(valor, alumnoId)) {
    respuestaInvalida();
  }

  return valor;
}

export async function consultarRutinaDelAlumno(
  rutinaId: number,
  planId: number,
  senal: AbortSignal,
): Promise<VistaDeRutinaDelAlumno> {
  if (!esIdentificador(rutinaId) || !esIdentificador(planId)) {
    throw new ErrorDePlanificacion('Seleccioná una rutina válida.', 400);
  }

  const valor = await pedir('/rutinas/' + rutinaId, senal);

  if (!esVistaDeRutina(valor, rutinaId, planId)) {
    respuestaInvalida();
  }

  return valor;
}

/** RN-18: rutina de un plan anterior (vencido, finalizado o eliminado), solo para consulta. */
export async function consultarRutinaDelHistorial(
  rutinaId: number,
  planId: number,
  senal: AbortSignal,
): Promise<VistaDeRutinaDelAlumno> {
  if (!esIdentificador(rutinaId) || !esIdentificador(planId)) {
    throw new ErrorDePlanificacion('Seleccioná una rutina válida.', 400);
  }

  const valor = await pedir('/historial/rutinas/' + rutinaId, senal);

  if (!esVistaDeRutina(valor, rutinaId, planId)) {
    respuestaInvalida();
  }

  return valor;
}
