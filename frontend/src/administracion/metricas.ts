export interface EntrenadorConAlumnos {
  entrenador: { id: number; nombre: string; apellido: string };
  cantidad: number;
}

export interface MetricasDelGimnasio {
  alumnosActivos: number;
  vinculacionesActivas: number;
  alumnosPorEntrenador: EntrenadorConAlumnos[];
}

function esCantidad(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 0;
}

function esTexto(valor: unknown): valor is string {
  return typeof valor === 'string' && [...valor.trim()].length > 0 && [...valor].length <= 100;
}

function esFilaDeEntrenador(valor: unknown): valor is EntrenadorConAlumnos {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return false;
  const fila = valor as Record<string, unknown>;
  if (Object.keys(fila).length !== 2 || !Object.hasOwn(fila, 'entrenador') || !Object.hasOwn(fila, 'cantidad')) return false;
  const entrenador = fila.entrenador as Record<string, unknown> | null;
  return esCantidad(fila.cantidad) && typeof entrenador === 'object' && entrenador !== null && !Array.isArray(entrenador) &&
    Object.keys(entrenador).length === 3 && ['id', 'nombre', 'apellido'].every((clave) => Object.hasOwn(entrenador, clave)) &&
    Number.isSafeInteger(entrenador.id) && Number(entrenador.id) > 0 && esTexto(entrenador.nombre) && esTexto(entrenador.apellido);
}

export function esMetricasDelGimnasio(valor: unknown): valor is MetricasDelGimnasio {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return false;
  const metricas = valor as Record<string, unknown>;
  return Object.keys(metricas).length === 3 &&
    ['alumnosActivos', 'vinculacionesActivas', 'alumnosPorEntrenador'].every((clave) => Object.hasOwn(metricas, clave)) &&
    esCantidad(metricas.alumnosActivos) && esCantidad(metricas.vinculacionesActivas) &&
    Array.isArray(metricas.alumnosPorEntrenador) && metricas.alumnosPorEntrenador.every(esFilaDeEntrenador);
}

/** Solo el administrador consulta las métricas; la respuesta se valida antes de mostrarla. */
export async function obtenerMetricas(senal: AbortSignal): Promise<MetricasDelGimnasio> {
  let respuesta: Response;
  try {
    respuesta = await fetch('http://127.0.0.1:3000/usuarios/administrador/metricas', {
      credentials: 'include',
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new Error('No se pudieron consultar las métricas. Revisá la conexión e intentá nuevamente.');
  }
  if (!respuesta.ok) {
    throw new Error(respuesta.status === 401 ? 'Tu sesión venció. Volvé a iniciar sesión.' :
      respuesta.status === 403 ? 'No tenés permiso para consultar las métricas.' : 'No se pudieron consultar las métricas. Intentá nuevamente.');
  }
  const cuerpo: unknown = await respuesta.json().catch(() => null);
  if (respuesta.status !== 200 || !esMetricasDelGimnasio(cuerpo)) {
    throw new Error('No se pudieron consultar las métricas: la respuesta del servidor no es válida.');
  }
  return cuerpo;
}
