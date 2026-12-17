import type { VinculoDelAlumno } from './avisos-del-alumno.ts';
import { formatearFecha } from './fechas-del-plan.ts';

/**
 * RN-01 y RN-08: el alumno registra entrenamientos solo con entrenador asignado
 * y a partir de la fecha de inicio del plan. Devuelve el motivo del bloqueo o null si puede registrar.
 */
export function motivoParaNoRegistrar(vinculo: VinculoDelAlumno, fechaDeInicio: string | null, hoy: string): string | null {
  if (vinculo === 'sin_asignar' || vinculo === 'pendiente') {
    return 'Necesitás un entrenador asignado para registrar entrenamientos.';
  }

  if (fechaDeInicio === null) {
    return 'Elegí la fecha de inicio del plan para poder registrar entrenamientos.';
  }

  if (fechaDeInicio > hoy) {
    return `Tu plan empieza el ${formatearFecha(fechaDeInicio)}: vas a poder registrar desde ese día.`;
  }

  return null;
}
