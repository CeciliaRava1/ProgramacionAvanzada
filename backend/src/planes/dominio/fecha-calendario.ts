const FORMATO_DE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

function formatear(anio: number, mes: number, dia: number): string {
  return `${String(anio).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

/** Acepta solo YYYY-MM-DD que exista en el calendario (rechaza, por ejemplo, 2026-02-30). */
export function esFechaDeCalendario(texto: string): boolean {
  if (!FORMATO_DE_FECHA.test(texto)) return false;
  const [anio, mes, dia] = texto.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

/** Fecha de calendario del servidor (hora local), en formato YYYY-MM-DD. */
export function hoyDelServidor(ahora: Date = new Date()): string {
  return formatear(ahora.getFullYear(), ahora.getMonth() + 1, ahora.getDate());
}

/** Suma meses a una fecha YYYY-MM-DD; si el día no existe en el mes destino, usa el último día de ese mes. */
export function sumarMeses(fecha: string, meses: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const total = mes - 1 + meses;
  const anioDestino = anio + Math.floor(total / 12);
  const mesDestino = ((total % 12) + 12) % 12;
  const ultimoDia = new Date(Date.UTC(anioDestino, mesDestino + 1, 0)).getUTCDate();
  return formatear(anioDestino, mesDestino + 1, Math.min(dia, ultimoDia));
}

/** Suma (o resta, con un número negativo) días a una fecha YYYY-MM-DD. */
export function sumarDias(fecha: string, dias: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const resultado = new Date(Date.UTC(anio, mes - 1, dia + dias));
  return formatear(resultado.getUTCFullYear(), resultado.getUTCMonth() + 1, resultado.getUTCDate());
}
