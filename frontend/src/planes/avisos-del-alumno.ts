import type { VistaDePlanificacion } from './planificacion-del-alumno.ts';

/** Adónde lleva el botón de un aviso: a otra pantalla o a un campo de esta misma pantalla. */
export type DestinoDeAviso =
  | { tipo: 'entrenadores' }
  | { tipo: 'campo'; id: string; etiqueta: string };

export interface AvisoDelAlumno {
  clave: string;
  titulo: string;
  texto: string;
  destino: DestinoDeAviso | null;
}

export type VinculoDelAlumno = 'sin_asignar' | 'pendiente' | 'asignado' | 'desconocido';

/**
 * Qué le falta al alumno para poder entrenar, en el orden en que tiene que resolverlo:
 * entrenador, plan, días por semana, fecha de inicio y rutina (US-30, US-44, US-45, RN-07 a RN-09).
 */
export function avisosDelAlumno(vinculo: VinculoDelAlumno, planificacion: VistaDePlanificacion): AvisoDelAlumno[] {
  if (vinculo === 'sin_asignar') {
    return [{
      clave: 'sin-entrenador',
      titulo: 'Elegí un entrenador',
      texto: 'Tu entrenador es quien arma tu plan y tu rutina. Hasta que no tengas uno, no vas a poder entrenar con GymHelper.',
      destino: { tipo: 'entrenadores' },
    }];
  }

  const { plan, rutinas } = planificacion;

  if (!plan) {
    return [vinculo === 'pendiente'
      ? { clave: 'solicitud-pendiente', titulo: 'Tu solicitud está pendiente', texto: 'Cuando el entrenador la acepte, va a poder armarte el plan.', destino: null }
      : { clave: 'sin-plan', titulo: 'Tu entrenador todavía no te armó un plan', texto: 'Cuando lo cargue, lo vas a ver acá. Si pasa mucho tiempo, consultalo en el gimnasio.', destino: null }];
  }

  const avisos: AvisoDelAlumno[] = [];

  if (plan.diasPorSemana === null) {
    avisos.push({
      clave: 'sin-dias',
      titulo: 'Elegí cuántos días por semana vas a entrenar',
      texto: 'Tu entrenador lo necesita para armar tu rutina.',
      destino: { tipo: 'campo', id: 'dias-por-semana', etiqueta: 'Elegir días' },
    });
  }

  if (plan.fechaDeInicio === null) {
    avisos.push({
      clave: 'sin-fecha',
      titulo: 'Definí la fecha de inicio de tu plan',
      texto: 'Desde esa fecha podés registrar entrenamientos, y el plan vence 2 meses después.',
      destino: { tipo: 'campo', id: 'fecha-de-inicio', etiqueta: 'Definir fecha' },
    });
  }

  if (rutinas.length === 0 && plan.diasPorSemana !== null) {
    avisos.push({
      clave: 'sin-rutina',
      titulo: 'Tu entrenador todavía no cargó tu rutina',
      texto: 'Ya tiene los días que elegiste. Cuando cargue la rutina, la vas a ver acá.',
      destino: null,
    });
  }

  return avisos;
}
