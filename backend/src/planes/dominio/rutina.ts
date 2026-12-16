export interface Rutina {
  id?: number;
  planId: number;
  nombre: string;
  descripcion: string | null;
  /** Entre 2 y 6, copiado de los días por semana del plan (RN-09). */
  diasDeEntrenamiento: number;
}

export type RutinaGuardada = Rutina & { id: number };
export interface DatosDeRutina { nombre: string; descripcion?: string | null; }
export type ErroresDeCampoDeRutina = Partial<Record<'nombre' | 'descripcion', string>>;

export class DatosDeRutinaInvalidosError extends Error {
  constructor(readonly erroresDeCampo: ErroresDeCampoDeRutina) { super('Revisá los datos de la rutina.'); }
}

export class RutinaNoEncontradaError extends Error {
  constructor() { super('La rutina ya no está disponible.'); }
}

export class PlanSinDiasElegidosError extends Error {
  constructor() { super('El alumno todavía no eligió sus días.'); }
}

export class PlanConRutinaError extends Error {
  constructor() { super('El plan ya tiene una rutina.'); }
}

export class EjerciciosFueraDeDiasError extends Error {
  constructor() { super('Quitá primero los ejercicios de los días que se eliminan.'); }
}

/** El nombre es libre; una descripción sin contenido se conserva como ausencia de valor. */
export function normalizarDatosDeRutina(datos: DatosDeRutina): Pick<Rutina, 'nombre' | 'descripcion'> {
  const normalizados = { nombre: datos.nombre.trim(), descripcion: datos.descripcion?.trim() || null };
  const errores: ErroresDeCampoDeRutina = {};
  if ([...normalizados.nombre].length < 1 || [...normalizados.nombre].length > 200) errores.nombre = 'Ingresá entre 1 y 200 caracteres.';
  if (normalizados.descripcion && [...normalizados.descripcion].length > 5000) errores.descripcion = 'Ingresá hasta 5000 caracteres.';
  if (Object.keys(errores).length) throw new DatosDeRutinaInvalidosError(errores);
  return normalizados;
}

/** La rutina nace con los días que el alumno eligió en su plan. */
export function crearRutina(planId: number, datos: DatosDeRutina, diasDeEntrenamiento: number): Rutina {
  return { planId, ...normalizarDatosDeRutina(datos), diasDeEntrenamiento };
}

/** Sin días elegidos por el alumno no hay cuántos días crear (US-30). */
export function exigirDiasDelPlan(diasPorSemana: number | null): number {
  if (diasPorSemana === null) throw new PlanSinDiasElegidosError();
  return diasPorSemana;
}

/** Un plan tiene como máximo una rutina (US-30). */
export function exigirPlanSinRutina(rutinas: RutinaGuardada[]): void {
  if (rutinas.length) throw new PlanConRutinaError();
}

/** Bajar los días exige que ningún ejercicio quede en un día que desaparece (US-31). */
export function comprobarAjusteDeDias(diasNuevos: number, diaMaximoConEjercicios: number | null): void {
  if (diaMaximoConEjercicios !== null && diaMaximoConEjercicios > diasNuevos) throw new EjerciciosFueraDeDiasError();
}
