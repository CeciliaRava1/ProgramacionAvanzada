import { esRegistroConClaves } from '../validacion.ts';
import { esDiaDeRutina, esDiasDeEntrenamiento } from './dias-de-rutina.ts';
import {
  CAMPOS_POR_TIPO, LIMITES, TIPOS_DE_MEDICION, type CampoDePrescripcion, type TipoDeMedicion,
} from './limites-de-prescripcion.ts';

export interface Ejercicio {
  id: number;
  nombre: string;
  parteDelCuerpo: string;
  equipamiento: string;
  musculoObjetivo: string;
  instrucciones: string;
}

export interface PaginaDeEjercicios {
  elementos: Ejercicio[];
  total: number;
  partesDelCuerpo: string[];
  equipamientos: string[];
}

export interface FiltrosDeEjercicios {
  q: string;
  parteDelCuerpo: string;
  equipamiento: string;
  desde: number;
}

export interface ContextoDeRutina {
  alumnoId: number;
  planId: number;
  rutinaId: number;
  diasDeEntrenamiento: number;
}

export interface DatosDeEjercicioDeRutina {
  dia: number;
  tipoDeMedicion: TipoDeMedicion;
  cantidadDeSeries: number;
  repeticionesRecomendadas: number | null;
  duracionRecomendadaEnSegundos: number | null;
  pesoRecomendadoKg: number | null;
  descansoEnSegundos: number | null;
  rirRecomendado?: number | null;
}

export interface EjercicioDeRutina extends DatosDeEjercicioDeRutina {
  id: number;
  rutinaId: number;
  ejercicioId: number;
  ejercicio: Ejercicio;
  rirRecomendado: number | null;
}

export type ErroresDeEjercicioDeRutina = Partial<Record<keyof DatosDeEjercicioDeRutina, string>>;

export class ErrorDeEjercicioDeRutina extends Error {
  readonly estado: number;
  readonly incierto: boolean;

  constructor(mensaje: string, estado = 0, incierto = false) {
    super(mensaje);
    this.estado = estado;
    this.incierto = incierto;
  }
}

const NOMBRE_DE_LIMITE: Record<CampoDePrescripcion, string> = {
  cantidadDeSeries: 'una cantidad de series',
  repeticionesRecomendadas: 'una cantidad de repeticiones',
  duracionRecomendadaEnSegundos: 'una duración en segundos',
  pesoRecomendadoKg: 'un peso en kilos, con hasta dos decimales',
  rirRecomendado: 'un RIR',
  descansoEnSegundos: 'un descanso',
};

function textoDeLimite(campo: CampoDePrescripcion, valor: number): string {
  return campo === 'descansoEnSegundos' ? formatearTiempoDeDescanso(valor) : String(valor);
}

function mensajeDeLimite(campo: CampoDePrescripcion, valor: unknown): string | undefined {
  const { minimo, maximo, decimales } = LIMITES[campo];
  const factor = 10 ** decimales;
  const valido = typeof valor === 'number' && Number.isFinite(valor) && valor >= minimo && valor <= maximo &&
    Math.round(valor * factor) / factor === valor;

  return valido
    ? undefined
    : `Ingresá ${NOMBRE_DE_LIMITE[campo]} entre ${textoDeLimite(campo, minimo)} y ${textoDeLimite(campo, maximo)}.`;
}

const CAMPOS_DE_TIPO: CampoDePrescripcion[] = ['repeticionesRecomendadas', 'duracionRecomendadaEnSegundos', 'pesoRecomendadoKg'];

export function obtenerErroresDeEjercicioDeRutina(datos: DatosDeEjercicioDeRutina): ErroresDeEjercicioDeRutina {
  const errores: ErroresDeEjercicioDeRutina = {};
  const tipo = datos.tipoDeMedicion;

  if (!TIPOS_DE_MEDICION.includes(tipo)) {
    errores.tipoDeMedicion = 'Elegí si el ejercicio se mide por repeticiones o por tiempo.';

    return errores;
  }

  for (const campo of CAMPOS_POR_TIPO[tipo]) {
    const valor = datos[campo];

    if (LIMITES[campo].opcional && (valor === null || valor === undefined)) {
      continue;
    }

    const mensaje = mensajeDeLimite(campo, valor);

    if (mensaje) {
      errores[campo] = mensaje;
    }
  }

  // Los campos de la otra medición no se envían: si llegan con valor, el ejercicio está mal armado.
  for (const campo of CAMPOS_DE_TIPO.filter(item => !CAMPOS_POR_TIPO[tipo].includes(item))) {
    if (datos[campo] !== null && datos[campo] !== undefined) {
      errores[campo] = tipo === 'repeticiones'
        ? 'Un ejercicio por repeticiones no lleva este dato.'
        : 'Un ejercicio por tiempo no lleva este dato.';
    }
  }

  return errores;
}

const esIdentificador = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0 && valor <= 4_294_967_295;

export function esEjercicio(valor: unknown): valor is Ejercicio {
  const claves = ['id', 'nombre', 'parteDelCuerpo', 'equipamiento', 'musculoObjetivo', 'instrucciones'];

  return esRegistroConClaves(valor, claves) &&
    esIdentificador(valor.id) &&
    claves.slice(1).every(clave => {
      const texto = valor[clave];
      return typeof texto === 'string' && texto.trim().length > 0;
    });
}

export function esEjercicioDeRutina(valor: unknown, rutinaId: number, diasDeEntrenamiento: number): valor is EjercicioDeRutina {
  if (!esRegistroConClaves(valor, [
    'id', 'rutinaId', 'ejercicioId', 'ejercicio', 'dia', 'tipoDeMedicion', 'cantidadDeSeries',
    'repeticionesRecomendadas', 'duracionRecomendadaEnSegundos', 'pesoRecomendadoKg', 'descansoEnSegundos', 'rirRecomendado',
  ])) {
    return false;
  }

  if (!esIdentificador(valor.id) ||
    valor.rutinaId !== rutinaId ||
    !esDiaDeRutina(valor.dia, diasDeEntrenamiento) ||
    !esEjercicio(valor.ejercicio) ||
    valor.ejercicioId !== valor.ejercicio.id ||
    typeof valor.tipoDeMedicion !== 'string' ||
    typeof valor.cantidadDeSeries !== 'number' ||
    (valor.repeticionesRecomendadas !== null && typeof valor.repeticionesRecomendadas !== 'number') ||
    (valor.duracionRecomendadaEnSegundos !== null && typeof valor.duracionRecomendadaEnSegundos !== 'number') ||
    (valor.pesoRecomendadoKg !== null && typeof valor.pesoRecomendadoKg !== 'number') ||
    (valor.descansoEnSegundos !== null && typeof valor.descansoEnSegundos !== 'number') ||
    (valor.rirRecomendado !== null && typeof valor.rirRecomendado !== 'number')
  ) {
    return false;
  }

  return Object.keys(obtenerErroresDeEjercicioDeRutina({
    dia: valor.dia,
    tipoDeMedicion: valor.tipoDeMedicion as TipoDeMedicion,
    cantidadDeSeries: valor.cantidadDeSeries,
    repeticionesRecomendadas: valor.repeticionesRecomendadas,
    duracionRecomendadaEnSegundos: valor.duracionRecomendadaEnSegundos,
    pesoRecomendadoKg: valor.pesoRecomendadoKg,
    descansoEnSegundos: valor.descansoEnSegundos,
    rirRecomendado: valor.rirRecomendado,
  })).length === 0;
}

function esPaginaDeEjercicios(valor: unknown): valor is PaginaDeEjercicios {
  return esRegistroConClaves(valor, ['elementos', 'total', 'partesDelCuerpo', 'equipamientos']) &&
    Array.isArray(valor.elementos) &&
    valor.elementos.length <= 20 &&
    valor.elementos.every(esEjercicio) &&
    typeof valor.total === 'number' &&
    Number.isSafeInteger(valor.total) &&
    valor.total >= valor.elementos.length &&
    [valor.partesDelCuerpo, valor.equipamientos].every(lista =>
      Array.isArray(lista) && lista.every(elemento => typeof elemento === 'string' && elemento.length > 0),
    );
}

function respuestaInvalida(escribiendo = false): never {
  throw new ErrorDeEjercicioDeRutina('No se pudo confirmar el resultado: la respuesta del servidor no es válida.', 0, escribiendo);
}

async function pedir(
  ruta: string,
  senal: AbortSignal,
  metodo = 'GET',
  cuerpo?: unknown,
): Promise<unknown> {
  const escribiendo = metodo !== 'GET';
  let respuesta: Response;

  try {
    respuesta = await fetch('http://127.0.0.1:3000/usuarios/' + ruta, {
      method: metodo,
      credentials: 'include',
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
      ...(cuerpo ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) } : {}),
    });
  } catch {
    const mensaje = escribiendo
      ? 'No se pudo confirmar el cambio. Volvé a la rutina y revisalo antes de intentar otra vez.'
      : 'No se pudo consultar. Revisá la conexión.';

    throw new ErrorDeEjercicioDeRutina(mensaje, 0, escribiendo);
  }

  if (!respuesta.ok) {
    let mensaje = 'No se pudo completar la operación. Intentá nuevamente.';

    switch (respuesta.status) {
      case 400: {
        const cuerpoDeError: unknown = await respuesta.json().catch(() => null);
        const erroresDeCampo = typeof cuerpoDeError === 'object' && cuerpoDeError !== null && 'erroresDeCampo' in cuerpoDeError ? cuerpoDeError.erroresDeCampo : null;
        const errorDeDia = typeof erroresDeCampo === 'object' && erroresDeCampo !== null && 'dia' in erroresDeCampo ? erroresDeCampo.dia : null;

        // Los errores del día se muestran con un texto propio; el resto de los 400 no expone el detalle del servidor.
        mensaje = typeof errorDeDia === 'string' ? 'Elegí un día válido para el ejercicio.' : 'Revisá los datos del ejercicio.';
        break;
      }
      case 401:
        mensaje = 'Tu sesión venció. Volvé a iniciar sesión.';
        break;
      case 403:
        mensaje = 'No tenés permiso para acceder a estos ejercicios.';
        break;
      case 404:
        mensaje = 'La rutina o el ejercicio ya no está disponible.';
        break;
    }

    throw new ErrorDeEjercicioDeRutina(mensaje, respuesta.status, escribiendo && respuesta.status >= 500);
  }

  if (metodo === 'DELETE') {
    if (respuesta.status !== 204) {
      respuestaInvalida(true);
    }

    return null;
  }

  if (respuesta.status !== (metodo === 'POST' ? 201 : 200)) {
    respuestaInvalida(escribiendo);
  }

  return respuesta.json().catch(() => respuestaInvalida(escribiendo));
}

function rutaDeLaRutina(contexto: ContextoDeRutina) {
  if (![contexto.alumnoId, contexto.planId, contexto.rutinaId].every(esIdentificador) || !esDiasDeEntrenamiento(contexto.diasDeEntrenamiento)) {
    throw new ErrorDeEjercicioDeRutina('Seleccioná una rutina válida.');
  }

  return `alumnos/${contexto.alumnoId}/planes/${contexto.planId}/rutinas/${contexto.rutinaId}/ejercicios`;
}

export async function buscarEjercicios(filtros: FiltrosDeEjercicios, senal: AbortSignal): Promise<PaginaDeEjercicios> {
  if ([filtros.q, filtros.parteDelCuerpo, filtros.equipamiento].some(valor =>
    typeof valor !== 'string' || valor.length > 100,
  ) ||
    !Number.isSafeInteger(filtros.desde) ||
    filtros.desde < 0 ||
    filtros.desde > 4_294_967_295
  ) {
    throw new ErrorDeEjercicioDeRutina('Revisá los filtros del catálogo.');
  }

  const consulta = new URLSearchParams({ ...filtros, desde: String(filtros.desde) });
  const valor = await pedir('ejercicios?' + consulta, senal);

  if (!esPaginaDeEjercicios(valor)) {
    respuestaInvalida();
  }

  return valor;
}

export async function consultarEjerciciosDeRutina(contexto: ContextoDeRutina, senal: AbortSignal): Promise<EjercicioDeRutina[]> {
  const valor = await pedir(rutaDeLaRutina(contexto), senal);

  if (!Array.isArray(valor) || !valor.every(elemento => esEjercicioDeRutina(elemento, contexto.rutinaId, contexto.diasDeEntrenamiento))) {
    respuestaInvalida();
  }

  return valor;
}

export async function guardarEjercicioDeRutina(
  contexto: ContextoDeRutina,
  ejercicioId: number,
  datos: DatosDeEjercicioDeRutina,
  senal: AbortSignal,
  elementoId?: number,
): Promise<EjercicioDeRutina> {
  if (!esIdentificador(ejercicioId) ||
    (elementoId !== undefined && !esIdentificador(elementoId)) ||
    !esDiaDeRutina(datos.dia, contexto.diasDeEntrenamiento) ||
    Object.keys(obtenerErroresDeEjercicioDeRutina(datos)).length
  ) {
    throw new ErrorDeEjercicioDeRutina('Revisá las indicaciones del ejercicio.');
  }

  const { dia, tipoDeMedicion, cantidadDeSeries, repeticionesRecomendadas, duracionRecomendadaEnSegundos, pesoRecomendadoKg, descansoEnSegundos, rirRecomendado } = datos;
  // RIR y descanso son obligatorios, y el día también: el backend exige el cuerpo completo en POST y PUT.
  const indicaciones = {
    dia,
    tipoDeMedicion,
    cantidadDeSeries,
    repeticionesRecomendadas,
    duracionRecomendadaEnSegundos,
    pesoRecomendadoKg,
    descansoEnSegundos,
    rirRecomendado: rirRecomendado ?? null,
  };
  const ruta = rutaDeLaRutina(contexto) + (elementoId === undefined ? '' : '/' + elementoId);
  const metodo = elementoId === undefined ? 'POST' : 'PUT';
  const cuerpo = elementoId === undefined ? { ejercicioId, ...indicaciones } : indicaciones;
  const valor = await pedir(ruta, senal, metodo, cuerpo);

  if (!esEjercicioDeRutina(valor, contexto.rutinaId, contexto.diasDeEntrenamiento) ||
    valor.ejercicioId !== ejercicioId ||
    (elementoId !== undefined && valor.id !== elementoId) ||
    Object.keys(indicaciones).some(clave =>
      valor[clave as keyof DatosDeEjercicioDeRutina] !== indicaciones[clave as keyof DatosDeEjercicioDeRutina],
    )
  ) {
    respuestaInvalida(true);
  }

  return valor;
}

export async function eliminarEjercicioDeRutina(
  contexto: ContextoDeRutina,
  elementoId: number,
  senal: AbortSignal,
): Promise<void> {
  if (!esIdentificador(elementoId)) {
    throw new ErrorDeEjercicioDeRutina('Seleccioná un ejercicio válido de la rutina.');
  }

  await pedir(rutaDeLaRutina(contexto) + '/' + elementoId, senal, 'DELETE');
}

export function resumenDeEjercicioDeRutina(elemento: DatosDeEjercicioDeRutina): string {
  if (elemento.tipoDeMedicion === 'duracion') {
    return `${elemento.cantidadDeSeries} × ${elemento.duracionRecomendadaEnSegundos} s`;
  }

  return `${elemento.cantidadDeSeries} × ${elemento.repeticionesRecomendadas} repeticiones` +
    (elemento.pesoRecomendadoKg === null
      ? ''
      : ` · peso ${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(elemento.pesoRecomendadoKg)} kg`);
}

export function formatearTiempoDeDescanso(segundos: number): string {
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
}

export function interpretarTiempoDeDescanso(valor: string): number {
  const coincidencia = /^(\d+):([0-5]\d)$/.exec(valor.trim());

  if (!coincidencia) {
    return NaN;
  }

  const segundos = Number(coincidencia[1]) * 60 + Number(coincidencia[2]);

  return Number.isSafeInteger(segundos) ? segundos : NaN;
}
