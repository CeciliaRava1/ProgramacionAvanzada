import { calcularVencimiento } from './vigencia-del-plan.js';
import { esFechaDeCalendario } from './fecha-calendario.js';

export interface PlanDeEntrenamiento {
  id?: number;
  alumnoId: number;
  entrenadorId: number | null;
  nombre: string;
  objetivo: string;
  /** YYYY-MM-DD; lo define el alumno (RN-08). */
  fechaDeInicio: string | null;
  /** Entre 2 y 6 días por semana (RN-09). */
  diasPorSemana: number | null;
}

export type PlanGuardado = PlanDeEntrenamiento & { id: number };
/** Plan guardado con su baja lógica; el estado de vigencia se calcula a partir de ella. */
export type PlanConBaja = PlanGuardado & { eliminado: boolean; finalizado?: boolean };
export type DatosDePlan = Pick<PlanDeEntrenamiento, 'nombre' | 'objetivo'>;
export type ErroresDeCampoDePlan = Partial<Record<'nombre' | 'objetivo' | 'fechaDeInicio' | 'diasPorSemana', string>>;

export interface VistaDePlan {
  id: number;
  alumnoId: number;
  nombre: string;
  objetivo: string;
  fechaDeInicio: string | null;
  vencimiento: string | null;
  diasPorSemana: number | null;
  entrenadorId: number | null;
}

export class PlanYaExisteError extends Error {
  constructor() { super('El alumno ya tiene un plan vigente.'); }
}

export class PlanNoEncontradoError extends Error {
  constructor() { super('El plan ya no está disponible.'); }
}

/** RN-16: un plan vencido queda como historial; para seguir entrenando se crea uno nuevo. */
export class PlanVencidoError extends Error {
  constructor() { super('El plan está vencido: ya no se puede modificar. Creá un plan nuevo para el alumno.'); }
}

export class PlanVigenteNoEncontradoError extends Error {
  constructor() { super('El alumno no tiene un plan vigente.'); }
}

export class FechaDeInicioBloqueadaError extends Error {
  constructor() { super('Ya registraste entrenamientos: la fecha de inicio no se puede cambiar.'); }
}

export class DatosDePlanInvalidosError extends Error {
  constructor(readonly erroresDeCampo: ErroresDeCampoDePlan) {
    super('Revisá los datos del plan.');
  }
}

/** Solo normaliza texto; los objetivos no pertenecen a categorías cerradas. */
export function normalizarDatosDePlan(datos: DatosDePlan): DatosDePlan {
  const normalizados = { nombre: datos.nombre.trim(), objetivo: datos.objetivo.trim() };
  const errores: ErroresDeCampoDePlan = {};
  if ([...normalizados.nombre].length < 1 || [...normalizados.nombre].length > 200) errores.nombre = 'Ingresá entre 1 y 200 caracteres.';
  if ([...normalizados.objetivo].length < 1 || [...normalizados.objetivo].length > 5000) errores.objetivo = 'Ingresá entre 1 y 5000 caracteres.';
  if (Object.keys(errores).length) throw new DatosDePlanInvalidosError(errores);
  return normalizados;
}

/** Un plan nuevo espera la fecha de inicio del alumno y los días de su rutina. */
export function crearPlanDeEntrenamiento(alumnoId: number, entrenadorId: number, datos: DatosDePlan): PlanDeEntrenamiento {
  return { alumnoId, entrenadorId, ...normalizarDatosDePlan(datos), fechaDeInicio: null, diasPorSemana: null };
}

/** La fecha debe ser un día real de calendario, de hoy en adelante (RN-08). */
export function crearFechaDeInicio(valor: unknown, hoy: string): string {
  if (typeof valor !== 'string' || !esFechaDeCalendario(valor) || valor < hoy) {
    throw new DatosDePlanInvalidosError({ fechaDeInicio: 'Elegí hoy o una fecha futura.' });
  }
  return valor;
}

/** RN-08: la fecha de inicio solo cambia mientras no haya entrenamientos registrados con el plan (US-45). */
export function exigirPlanSinEntrenamientos(tieneEntrenamientos: boolean): void {
  if (tieneEntrenamientos) throw new FechaDeInicioBloqueadaError();
}

/** Los días por semana van de 2 a 6 (RN-09). */
export function crearDiasPorSemana(valor: unknown): number {
  if (!Number.isInteger(valor) || (valor as number) < 2 || (valor as number) > 6) {
    throw new DatosDePlanInvalidosError({ diasPorSemana: 'Elegí entre 2 y 6 días por semana.' });
  }
  return valor as number;
}

export function vistaDePlan(plan: PlanGuardado): VistaDePlan {
  const { id, alumnoId, nombre, objetivo, fechaDeInicio, diasPorSemana, entrenadorId } = plan;
  return {
    id, alumnoId, nombre, objetivo, fechaDeInicio,
    vencimiento: fechaDeInicio ? calcularVencimiento(fechaDeInicio) : null,
    diasPorSemana, entrenadorId,
  };
}
