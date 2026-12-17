import { esRegistroConClaves } from '../validacion.ts';
import { esFechaIso } from './fechas-del-plan.ts';
import { esDiasPorSemana } from './dias-por-semana.ts';
import { esDiasDeEntrenamiento } from './dias-de-rutina.ts';

export type EstadoDePlanHistorico = 'vigente' | 'vencido' | 'finalizado' | 'eliminado';

export interface RutinaDeHistorial {
  id: number;
  nombre: string;
  descripcion: string | null;
  diasDeEntrenamiento: number;
}

export interface EntrenadorDeHistorial {
  id: number;
  nombre: string;
  apellido: string;
}

export interface PlanHistorico {
  id: number;
  nombre: string;
  objetivo: string;
  fechaDeInicio: string | null;
  vencimiento: string | null;
  diasPorSemana: number | null;
  estado: EstadoDePlanHistorico;
  entrenador: EntrenadorDeHistorial | null;
  rutinas: RutinaDeHistorial[];
}

export class ErrorDeHistorial extends Error {
  readonly estado: number;

  constructor(mensaje: string, estado = 0) {
    super(mensaje);
    this.estado = estado;
  }
}

const ESTADOS: readonly string[] = ['vigente', 'vencido', 'finalizado', 'eliminado'];

const ETIQUETAS_DE_ESTADO: Record<EstadoDePlanHistorico, string> = { vigente: 'Vigente', vencido: 'Vencido', finalizado: 'Finalizado (terminó la vinculación)', eliminado: 'Eliminado' };

export function etiquetaDeEstado(estado: EstadoDePlanHistorico): string {
  return ETIQUETAS_DE_ESTADO[estado];
}

const esIdentificador = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0 && valor <= 4_294_967_295;

const esOpcional = (valor: unknown, valida: (dato: unknown) => boolean) => valor === null || valida(valor);

function esEntrenadorDeHistorial(valor: unknown): valor is EntrenadorDeHistorial {
  return esRegistroConClaves(valor, ['id', 'nombre', 'apellido']) &&
    esIdentificador(valor.id) && typeof valor.nombre === 'string' && typeof valor.apellido === 'string';
}

function esRutinaDeHistorial(valor: unknown): valor is RutinaDeHistorial {
  return esRegistroConClaves(valor, ['id', 'nombre', 'descripcion', 'diasDeEntrenamiento']) &&
    esIdentificador(valor.id) && typeof valor.nombre === 'string' && esOpcional(valor.descripcion, dato => typeof dato === 'string') &&
    esDiasDeEntrenamiento(valor.diasDeEntrenamiento);
}

function esPlanHistorico(valor: unknown): valor is PlanHistorico {
  return esRegistroConClaves(valor, ['id', 'nombre', 'objetivo', 'fechaDeInicio', 'vencimiento', 'diasPorSemana', 'estado', 'entrenador', 'rutinas']) &&
    esIdentificador(valor.id) && typeof valor.nombre === 'string' && typeof valor.objetivo === 'string' &&
    esOpcional(valor.fechaDeInicio, esFechaIso) && esOpcional(valor.vencimiento, esFechaIso) &&
    esOpcional(valor.diasPorSemana, esDiasPorSemana) && typeof valor.estado === 'string' && ESTADOS.includes(valor.estado) &&
    esOpcional(valor.entrenador, esEntrenadorDeHistorial) && Array.isArray(valor.rutinas) && valor.rutinas.every(esRutinaDeHistorial);
}

function respuestaInvalida(): never {
  throw new ErrorDeHistorial('No se pudo consultar tus planes anteriores: la respuesta del servidor no es válida.');
}

/** Consulta el historial de planes del alumno (más nuevo primero), con cookies y sin enviar identidades. */
export async function consultarHistorialDePlanes(senal: AbortSignal): Promise<PlanHistorico[]> {
  let respuesta: Response;

  try {
    respuesta = await fetch('http://127.0.0.1:3000/usuarios/mi-planificacion/historial', {
      method: 'GET',
      credentials: 'include',
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new ErrorDeHistorial('No se pudieron consultar tus planes anteriores. Revisá la conexión.');
  }

  if (!respuesta.ok) {
    const mensajes: Record<number, string> = {
      401: 'Tu sesión venció. Volvé a iniciar sesión.',
      403: 'No tenés permiso para consultar tus planes.',
      503: 'No se pudo recuperar tu sesión. Intentá nuevamente.',
    };

    throw new ErrorDeHistorial(mensajes[respuesta.status] ?? 'No se pudieron consultar tus planes anteriores. Intentá nuevamente.', respuesta.status);
  }

  if (respuesta.status !== 200) {
    respuestaInvalida();
  }

  const cuerpo: unknown = await respuesta.json().catch(() => respuestaInvalida());

  if (!esRegistroConClaves(cuerpo, ['planes']) || !Array.isArray(cuerpo.planes) || !cuerpo.planes.every(esPlanHistorico)) {
    respuestaInvalida();
  }

  return cuerpo.planes;
}
