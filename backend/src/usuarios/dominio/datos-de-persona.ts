import { DatosDeUsuarioInvalidosError, normalizarDatosDeUsuario, type DatosDeUsuario } from './usuario.js';

/** Datos de alta y modificación: la cuenta más la identificación de la persona. */
export interface DatosDePersona extends DatosDeUsuario {
  dni: string;
  /** Formato YYYY-MM-DD. */
  fechaDeNacimiento: string;
}

function erroresDeDatosDeUsuario(entrada: DatosDeUsuario): Record<string, string> {
  try {
    normalizarDatosDeUsuario(entrada);
    return {};
  } catch (error: unknown) {
    if (error instanceof DatosDeUsuarioInvalidosError) return error.erroresDeCampo;
    throw error;
  }
}

/** Fecha local de hoy en formato YYYY-MM-DD. */
function fechaDeHoy(hoy: Date): string {
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

/** Acepta solo una fecha de calendario real, desde 1900 hasta hoy inclusive. */
function esFechaDeNacimientoValida(fecha: string, hoy: Date): boolean {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(fecha);
  if (!coincidencia) return false;
  const anio = Number(coincidencia[1]);
  const mes = Number(coincidencia[2]);
  const dia = Number(coincidencia[3]);
  const real = new Date(Date.UTC(anio, mes - 1, dia));
  const esDeCalendario = real.getUTCFullYear() === anio && real.getUTCMonth() === mes - 1 && real.getUTCDate() === dia;
  return esDeCalendario && anio >= 1900 && fecha <= fechaDeHoy(hoy);
}

/** Valida y normaliza la cuenta y, además, el DNI (7 u 8 dígitos) y la fecha de nacimiento. */
export function normalizarDatosDePersona(entrada: DatosDePersona, hoy: Date = new Date()): DatosDePersona {
  const dni = entrada.dni.trim();
  const fechaDeNacimiento = entrada.fechaDeNacimiento.trim();
  const erroresDeCampo: Record<string, string> = { ...erroresDeDatosDeUsuario(entrada) };
  if (!/^\d{7,8}$/u.test(dni)) erroresDeCampo.dni = 'Ingresá un DNI de 7 u 8 números.';
  if (!esFechaDeNacimientoValida(fechaDeNacimiento, hoy)) {
    erroresDeCampo.fechaDeNacimiento = 'Ingresá una fecha de nacimiento válida, desde 1900 hasta hoy.';
  }
  if (Object.keys(erroresDeCampo).length > 0) throw new DatosDeUsuarioInvalidosError(erroresDeCampo);
  return { ...normalizarDatosDeUsuario(entrada), dni, fechaDeNacimiento };
}
