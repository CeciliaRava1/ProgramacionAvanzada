import {
  AccesoAEntrenamientoDenegadoError, DatosDeEntrenamientoInvalidosError, EntrenamientoNoEncontradoError,
  type EjercicioRealizado, type EntrenamientoGuardado,
} from './entrenamiento.js';

/** RN-05 y RN-12: el alumno modifica solo sus entrenamientos, sin plazo. */
export function exigirEntrenamientoPropio(entrenamiento: EntrenamientoGuardado | null, alumnoId: number): EntrenamientoGuardado {
  if (!entrenamiento) throw new EntrenamientoNoEncontradoError();
  if (entrenamiento.alumnoId !== alumnoId) throw new AccesoAEntrenamientoDenegadoError('No tenés permiso para modificar este entrenamiento.');
  return entrenamiento;
}

/** La modificación cambia valores, no ejercicios: llegan exactamente los ya registrados, una vez cada uno. Se devuelven en el orden recibido. */
export function emparejarEjercicios(entrenamiento: EntrenamientoGuardado, ids: number[]): EjercicioRealizado[] {
  const distintos = new Set(ids);
  const mismos = distintos.size === ids.length && ids.length === entrenamiento.ejercicios.length &&
    entrenamiento.ejercicios.every((ejercicio) => distintos.has(ejercicio.id));
  if (!mismos) throw new DatosDeEntrenamientoInvalidosError({ ejercicios: 'Enviá los mismos ejercicios del entrenamiento registrado.' });
  return ids.map((id) => entrenamiento.ejercicios.find((ejercicio) => ejercicio.id === id) as EjercicioRealizado);
}
