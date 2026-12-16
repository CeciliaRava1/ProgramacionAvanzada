import { esRegistroConClaves } from '../validacion.ts';

export type TipoDeAlerta = 'por_vencer' | 'vencido';

export interface AlumnoDeLaAlerta {
  id: number;
  nombre: string;
  apellido: string;
}

export interface AlertaDeVencimiento {
  id: number;
  tipo: TipoDeAlerta;
  planId: number;
  planNombre: string;
  vencimiento: string;
  alumno: AlumnoDeLaAlerta;
  creadaEn: string;
}

export class ErrorDeAlertas extends Error {
  readonly estado: number;

  constructor(mensaje: string, estado = 0) {
    super(mensaje);
    this.estado = estado;
  }
}

const URL_DE_ALERTAS = 'http://127.0.0.1:3000/usuarios/alertas';

const esIdentificador = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0 && valor <= 4_294_967_295;

const esTexto = (valor: unknown): valor is string => typeof valor === 'string' && valor.trim().length > 0;

function esFecha(valor: unknown): valor is string {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }

  const fecha = new Date(valor + 'T00:00:00Z');

  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

function esInstante(valor: unknown): valor is string {
  return typeof valor === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/.test(valor) &&
    !Number.isNaN(new Date(valor).getTime());
}

function esAlumnoDeLaAlerta(valor: unknown): valor is AlumnoDeLaAlerta {
  return esRegistroConClaves(valor, ['id', 'nombre', 'apellido']) &&
    esIdentificador(valor.id) &&
    esTexto(valor.nombre) &&
    esTexto(valor.apellido);
}

export function esAlertaDeVencimiento(valor: unknown): valor is AlertaDeVencimiento {
  return esRegistroConClaves(valor, ['id', 'tipo', 'planId', 'planNombre', 'vencimiento', 'alumno', 'creadaEn']) &&
    esIdentificador(valor.id) &&
    (valor.tipo === 'por_vencer' || valor.tipo === 'vencido') &&
    esIdentificador(valor.planId) &&
    esTexto(valor.planNombre) &&
    esFecha(valor.vencimiento) &&
    esAlumnoDeLaAlerta(valor.alumno) &&
    esInstante(valor.creadaEn);
}

/** Valida el cuerpo completo de GET /usuarios/alertas: lista de alertas válidas sin identificadores repetidos. */
export function esRespuestaDeAlertas(valor: unknown): valor is { alertas: AlertaDeVencimiento[] } {
  if (!esRegistroConClaves(valor, ['alertas']) || !Array.isArray(valor.alertas) || !valor.alertas.every(esAlertaDeVencimiento)) {
    return false;
  }

  return new Set(valor.alertas.map(alerta => alerta.id)).size === valor.alertas.length;
}

function respuestaInvalida(): never {
  throw new ErrorDeAlertas('No se pudieron consultar los avisos: la respuesta del servidor no es válida.');
}

/** US-43 y US-44: consulta los avisos de vencimiento del usuario de la sesión, del más reciente al más antiguo. */
export async function consultarAlertas(senal: AbortSignal): Promise<AlertaDeVencimiento[]> {
  let respuesta: Response;

  try {
    respuesta = await fetch(URL_DE_ALERTAS, {
      method: 'GET',
      credentials: 'include',
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new ErrorDeAlertas('No se pudieron consultar los avisos. Revisá la conexión.');
  }

  if (!respuesta.ok) {
    const mensajes: Record<number, string> = {
      401: 'Tu sesión venció. Volvé a iniciar sesión.',
      403: 'No tenés permiso para ver estos avisos.',
    };

    throw new ErrorDeAlertas(mensajes[respuesta.status] ?? 'No se pudieron consultar los avisos. Intentá nuevamente.', respuesta.status);
  }

  if (respuesta.status !== 200) {
    respuestaInvalida();
  }

  const valor: unknown = await respuesta.json().catch(() => respuestaInvalida());

  if (!esRespuestaDeAlertas(valor)) {
    respuestaInvalida();
  }

  return valor.alertas;
}
