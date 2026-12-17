export const FECHA_MINIMA_DE_NACIMIENTO = '1900-01-01';

const formatoDeFecha = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Fecha de hoy en formato YYYY-MM-DD según el reloj local del navegador. */
export function fechaDeHoy(): string {
  const ahora = new Date();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${ahora.getFullYear()}-${mes}-${dia}`;
}

/** El DNI argentino tiene 7 u 8 dígitos, sin puntos; los espacios de los extremos se ignoran, igual que en el backend. */
export function errorDeDni(dni: string): string | null {
  return /^\d{7,8}$/.test(dni.trim()) ? null : 'Ingresá un DNI de 7 u 8 dígitos, sin puntos ni espacios.';
}

/** Se compara con la fecha de hoy recibida por parámetro para que la regla sea determinista. */
export function errorDeFechaDeNacimiento(fecha: string, hoy: string): string | null {
  const coincidencia = formatoDeFecha.exec(fecha);
  if (!coincidencia) return 'Ingresá una fecha de nacimiento válida.';
  const anio = Number(coincidencia[1]);
  const mes = Number(coincidencia[2]);
  const dia = Number(coincidencia[3]);
  if (anio < 1900) return 'La fecha de nacimiento no puede ser anterior a 1900.';
  const calendario = new Date(Date.UTC(anio, mes - 1, dia));
  if (calendario.getUTCFullYear() !== anio || calendario.getUTCMonth() !== mes - 1 || calendario.getUTCDate() !== dia) {
    return 'Ingresá una fecha de nacimiento válida.';
  }
  if (fecha > hoy) return 'La fecha de nacimiento no puede ser futura.';
  return null;
}
