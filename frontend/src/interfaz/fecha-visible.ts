/** El usuario ve y escribe DD/MM/AAAA; la aplicación y el backend trabajan con AAAA-MM-DD. */

const formatoIso = /^(\d{4})-(\d{2})-(\d{2})$/;
const formatoVisible = /^(\d{2})\/(\d{2})\/(\d{4})$/;

/** AAAA-MM-DD → DD/MM/AAAA; cualquier otro valor queda vacío. */
export function aFechaVisible(iso: string): string {
  const partes = formatoIso.exec(iso);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : '';
}

/** DD/MM/AAAA → AAAA-MM-DD. Un texto incompleto se devuelve tal cual para que la validación lo rechace. */
export function aFechaIso(texto: string): string {
  const partes = formatoVisible.exec(texto.trim());
  return partes ? `${partes[3]}-${partes[2]}-${partes[1]}` : texto.trim();
}

/** Agrega las barras mientras se escribe: "15052000" → "15/05/2000". */
export function conBarras(texto: string): string {
  const digitos = texto.replace(/\D/gu, '').slice(0, 8);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
}
