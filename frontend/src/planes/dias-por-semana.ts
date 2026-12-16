/** RN de US-46: el alumno elige entre 2 y 6 días de entrenamiento por semana. */
export const OPCIONES_DE_DIAS_POR_SEMANA = [2, 3, 4, 5, 6] as const;

export function esDiasPorSemana(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= 2 && valor <= 6;
}

export function validarDiasPorSemana(valor: unknown): string | null {
  return esDiasPorSemana(valor) ? null : 'Elegí entre 2 y 6 días por semana.';
}
