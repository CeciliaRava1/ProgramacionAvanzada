const PATRON_DE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Fecha en formato YYYY-MM-DD que existe en el calendario (rechaza, por ejemplo, 2027-02-30). */
export function esFechaIso(valor: unknown): valor is string {
  if (typeof valor !== 'string' || !PATRON_DE_FECHA.test(valor)) return false;
  const [anio, mes, dia] = valor.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

/** Fecha local de hoy en formato YYYY-MM-DD. */
export function hoyComoFecha(ahora: Date = new Date()): string {
  const anio = String(ahora.getFullYear()).padStart(4, '0');
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

/** RN de US-45: la fecha de inicio debe ser hoy o una fecha futura. Devuelve el error en español o null. */
export function validarFechaDeInicio(fecha: string, hoy: string): string | null {
  if (!esFechaIso(fecha)) return 'Ingresá una fecha válida.';
  if (fecha < hoy) return 'La fecha debe ser hoy o una fecha futura.';
  return null;
}

/** Un plan vence el día indicado; está vencido cuando ese día ya pasó. */
export function estaVencido(vencimiento: string | null, hoy: string): boolean {
  return vencimiento !== null && vencimiento < hoy;
}

/** Convierte YYYY-MM-DD en DD/MM/YYYY para mostrar al usuario. */
export function formatearFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}
