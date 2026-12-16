import type { EntrenadorConAlumnos } from './metricas.ts';

export interface BarraDeEntrenador {
  id: number;
  etiqueta: string;
  cantidad: number;
}

/** De mayor a menor cantidad de alumnos; si empatan, por nombre, para que el orden no salte. */
export function barrasDeAlumnosPorEntrenador(filas: EntrenadorConAlumnos[]): BarraDeEntrenador[] {
  return filas
    .map(fila => ({ id: fila.entrenador.id, etiqueta: fila.entrenador.nombre + ' ' + fila.entrenador.apellido, cantidad: fila.cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad || a.etiqueta.localeCompare(b.etiqueta, 'es'));
}
