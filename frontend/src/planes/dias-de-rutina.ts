/** RN-09: la rutina semanal tiene entre 2 y 6 días de entrenamiento. */
export function esDiasDeEntrenamiento(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= 2 && valor <= 6;
}

export function validarDiasDeEntrenamiento(valor: unknown): string | null {
  return esDiasDeEntrenamiento(valor) ? null : 'Elegí entre 2 y 6 días de entrenamiento.';
}

/** Cada ejercicio de la rutina se asigna a un día entre 1 y la cantidad de días de la rutina. */
export function esDiaDeRutina(valor: unknown, diasDeEntrenamiento: number): valor is number {
  return esDiasDeEntrenamiento(diasDeEntrenamiento) &&
    typeof valor === 'number' && Number.isInteger(valor) && valor >= 1 && valor <= diasDeEntrenamiento;
}

export function validarDiaDeRutina(valor: unknown, diasDeEntrenamiento: number): string | null {
  return esDiaDeRutina(valor, diasDeEntrenamiento) ? null : `Elegí un día entre 1 y ${diasDeEntrenamiento}.`;
}

export function opcionesDeDia(diasDeEntrenamiento: number): number[] {
  return Array.from({ length: diasDeEntrenamiento }, (_, indice) => indice + 1);
}

export function resumenDeDias(diasDeEntrenamiento: number): string {
  return `${diasDeEntrenamiento} días por semana`;
}
