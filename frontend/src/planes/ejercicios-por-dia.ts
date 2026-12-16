export interface GrupoDeDia<T> {
  dia: number;
  ejercicios: T[];
}

/** Agrupa los ejercicios por día, incluyendo los días sin ejercicios, desde el día 1 hasta el último de la rutina. */
export function agruparEjerciciosPorDia<T extends { dia: number }>(ejercicios: readonly T[], diasDeEntrenamiento: number): GrupoDeDia<T>[] {
  return Array.from({ length: diasDeEntrenamiento }, (_, indice) => {
    const dia = indice + 1;

    return { dia, ejercicios: ejercicios.filter(ejercicio => ejercicio.dia === dia) };
  });
}
