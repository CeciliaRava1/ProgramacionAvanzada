import type { DatosDePlan } from '../../dominio/plan-de-entrenamiento.js';
import type { DatosDeRutina } from '../../dominio/rutina.js';
import type { DatosDeEjercicioDeRutina } from '../../dominio/ejercicio-de-rutina.js';

export type CrearPlanDto = DatosDePlan;

export type CrearRutinaDto = DatosDeRutina;

export type EjercicioDeRutinaDto = DatosDeEjercicioDeRutina & { ejercicioId?: number };

export interface FechaDeInicioDto {
  fechaDeInicio: unknown;
}

export interface DiasPorSemanaDto {
  diasPorSemana: unknown;
}
