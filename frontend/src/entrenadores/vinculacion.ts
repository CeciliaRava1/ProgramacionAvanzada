export class ErrorDeVinculacion extends Error {
  readonly estado: number;

  constructor(mensaje: string, estado = 0) {
    super(mensaje);
    this.estado = estado;
  }
}

function esIdentificador(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0 && valor <= 4_294_967_295;
}

/** Errores conocidos por estado; nunca se muestran mensajes internos del servidor. */
async function finalizar(ruta: string, senal: AbortSignal): Promise<void> {
  let respuesta: Response;
  try {
    respuesta = await fetch('http://127.0.0.1:3000/usuarios/solicitudes-de-entrenador/vinculacion' + ruta, {
      method: 'POST',
      credentials: 'include',
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new ErrorDeVinculacion('No se pudo confirmar la operación. Actualizá la pantalla antes de reintentar.');
  }
  if (respuesta.status === 204) return;
  throw new ErrorDeVinculacion(
    respuesta.status === 401 ? 'Tu sesión venció. Volvé a iniciar sesión.' :
      respuesta.status === 403 ? 'No tenés permiso para finalizar esta vinculación.' :
        respuesta.status === 404 ? 'No hay una vinculación activa para finalizar. Actualizá la pantalla.' :
          'No se pudo finalizar la vinculación. Intentá nuevamente.',
    respuesta.status,
  );
}

/** El alumno finaliza la vinculación con su entrenador actual. */
export async function finalizarVinculacionComoAlumno(senal: AbortSignal): Promise<void> {
  await finalizar('/finalizar', senal);
}

/** El entrenador finaliza la vinculación con uno de sus alumnos. */
export async function finalizarVinculacionComoEntrenador(alumnoId: number, senal: AbortSignal): Promise<void> {
  if (!esIdentificador(alumnoId)) throw new ErrorDeVinculacion('Seleccioná un alumno válido.');
  await finalizar(`/${alumnoId}/finalizar`, senal);
}
