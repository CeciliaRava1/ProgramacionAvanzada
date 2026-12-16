export interface EntradaDeCambioDeContrasena {
  contrasenaActual: string;
  contrasenaNueva: string;
}

export type ErroresDeCambioDeContrasena = Partial<Record<keyof EntradaDeCambioDeContrasena, string>>;

export class ErrorDeCambioDeContrasena extends Error {
  readonly erroresDeCampo: ErroresDeCambioDeContrasena;

  constructor(mensaje: string, erroresDeCampo: ErroresDeCambioDeContrasena = {}) {
    super(mensaje);
    this.erroresDeCampo = erroresDeCampo;
  }
}

/** Misma regla que el backend para la contraseña nueva; el servidor vuelve a validar. */
export function errorDeNuevaContrasena(contrasena: string): string | null {
  const largo = [...contrasena].length;
  if (largo > 128) return 'La contraseña es demasiado larga.';
  if (largo < 8 || /\s/u.test(contrasena)) return 'Usá al menos 8 caracteres, sin espacios.';
  return null;
}

/** Ayuda inmediata en el formulario; la contraseña actual solo se comprueba en el servidor. */
export function obtenerErroresDeCambioDeContrasena(entrada: EntradaDeCambioDeContrasena): ErroresDeCambioDeContrasena {
  const errores: ErroresDeCambioDeContrasena = {};
  if (!entrada.contrasenaActual) errores.contrasenaActual = 'Ingresá tu contraseña actual.';
  const errorDeLaNueva = errorDeNuevaContrasena(entrada.contrasenaNueva);
  if (errorDeLaNueva) errores.contrasenaNueva = errorDeLaNueva;
  return errores;
}

/** Errores de campo solo si son textos conocidos; nunca se muestran detalles internos del servidor. */
function erroresDeCampoDelServidor(cuerpo: unknown): ErroresDeCambioDeContrasena {
  const errores: ErroresDeCambioDeContrasena = {};
  if (typeof cuerpo !== 'object' || cuerpo === null || !('erroresDeCampo' in cuerpo) ||
      typeof cuerpo.erroresDeCampo !== 'object' || cuerpo.erroresDeCampo === null) {
    return errores;
  }
  const campos = cuerpo.erroresDeCampo as Record<string, unknown>;
  if (typeof campos.contrasenaActual === 'string') errores.contrasenaActual = campos.contrasenaActual;
  if (typeof campos.contrasenaNueva === 'string') errores.contrasenaNueva = campos.contrasenaNueva;
  return errores;
}

/** Cambia la contraseña de la sesión actual. El backend responde 204 cuando se guardó. */
export async function cambiarContrasena(entrada: EntradaDeCambioDeContrasena, senal: AbortSignal): Promise<void> {
  let respuesta: Response;
  try {
    respuesta = await fetch('http://127.0.0.1:3000/usuarios/sesion/contrasena', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contrasenaActual: entrada.contrasenaActual, contrasenaNueva: entrada.contrasenaNueva }),
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new ErrorDeCambioDeContrasena('No se pudo confirmar el cambio de contraseña. Revisá la conexión antes de volver a intentarlo.');
  }

  if (respuesta.status === 204) return;
  if (respuesta.status === 400) {
    const cuerpo: unknown = await respuesta.json().catch(() => null);
    throw new ErrorDeCambioDeContrasena('Revisá los datos ingresados.', erroresDeCampoDelServidor(cuerpo));
  }
  throw new ErrorDeCambioDeContrasena(
    respuesta.status === 401 ? 'Tu sesión venció. Volvé a iniciar sesión.' :
      respuesta.status === 403 ? 'No podés cambiar la contraseña en este momento.' :
        'No se pudo cambiar la contraseña. Intentá nuevamente.',
  );
}
