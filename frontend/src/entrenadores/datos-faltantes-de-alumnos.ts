export type DatoFaltanteDelAlumno =
  | 'sin_plan'
  | 'plan_vencido'
  | 'sin_dias_por_semana'
  | 'sin_fecha_de_inicio'
  | 'sin_rutina'
  | 'dias_sin_ejercicios';

export interface DatosFaltantesDelAlumno {
  alumnoId: number;
  faltantes: DatoFaltanteDelAlumno[];
  diasSinEjercicios: number[];
}

const DATOS: DatoFaltanteDelAlumno[] = ['sin_plan', 'plan_vencido', 'sin_dias_por_semana', 'sin_fecha_de_inicio', 'sin_rutina', 'dias_sin_ejercicios'];

/** Lo que el entrenador puede hacer está primero; lo que depende del alumno, después. */
const TEXTOS: Record<Exclude<DatoFaltanteDelAlumno, 'dias_sin_ejercicios'>, string> = {
  sin_plan: 'Sin plan: creale uno',
  plan_vencido: 'Plan vencido: creale uno nuevo',
  sin_rutina: 'Sin rutina: cargale una',
  sin_dias_por_semana: 'Todavía no eligió sus días por semana',
  sin_fecha_de_inicio: 'Todavía no definió la fecha de inicio',
};

/** Faltantes que el entrenador puede resolver él mismo (los demás los completa el alumno). */
const DEL_ENTRENADOR: DatoFaltanteDelAlumno[] = ['sin_plan', 'plan_vencido', 'sin_rutina', 'dias_sin_ejercicios'];

function esDatosFaltantes(valor: unknown): valor is DatosFaltantesDelAlumno {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return false;
  const dato = valor as Record<string, unknown>;
  return Number.isSafeInteger(dato.alumnoId) && Number(dato.alumnoId) > 0 &&
    Array.isArray(dato.faltantes) && dato.faltantes.every((faltante) => DATOS.includes(faltante as DatoFaltanteDelAlumno)) &&
    Array.isArray(dato.diasSinEjercicios) && dato.diasSinEjercicios.every((dia) => Number.isSafeInteger(dia) && Number(dia) >= 1 && Number(dia) <= 6);
}

/** "Días 2 y 3 sin ejercicios" o "Día 2 sin ejercicios". */
function textoDeDias(dias: number[]): string {
  if (dias.length === 1) return `Día ${dias[0]} sin ejercicios: completá la rutina`;
  return `Días ${dias.slice(0, -1).join(', ')} y ${dias.at(-1)} sin ejercicios: completá la rutina`;
}

export interface TextoDeDatoFaltante {
  texto: string;
  /** true si lo resuelve el entrenador; false si depende del alumno. */
  delEntrenador: boolean;
}

/** Textos de los faltantes de un alumno, en el orden en que llegan del servidor. */
export function textosDeDatosFaltantes({ faltantes, diasSinEjercicios }: DatosFaltantesDelAlumno): TextoDeDatoFaltante[] {
  return faltantes.map((faltante) => ({
    texto: faltante === 'dias_sin_ejercicios' ? textoDeDias(diasSinEjercicios) : TEXTOS[faltante],
    delEntrenador: DEL_ENTRENADOR.includes(faltante),
  }));
}

/** Alumnos con algo que el entrenador puede resolver ahora (crear plan, cargar rutina o completarla). */
export function alumnosQueNecesitanAlEntrenador(datos: DatosFaltantesDelAlumno[]): DatosFaltantesDelAlumno[] {
  return datos.filter((dato) => dato.faltantes.some((faltante) => DEL_ENTRENADOR.includes(faltante)));
}

/** GET /usuarios/alumnos/datos-faltantes: qué le falta al plan de cada alumno vinculado. */
export async function consultarDatosFaltantesDeAlumnos(senal: AbortSignal): Promise<DatosFaltantesDelAlumno[]> {
  let respuesta: Response;
  try {
    respuesta = await fetch('http://127.0.0.1:3000/usuarios/alumnos/datos-faltantes', {
      credentials: 'include',
      signal: AbortSignal.any([senal, AbortSignal.timeout(15000)]),
    });
  } catch {
    throw new Error('No se pudo consultar qué les falta a tus alumnos. Revisá la conexión.');
  }
  if (!respuesta.ok) {
    throw new Error(respuesta.status === 401 ? 'Tu sesión venció. Volvé a iniciar sesión.' : 'No se pudo consultar qué les falta a tus alumnos.');
  }
  const cuerpo: unknown = await respuesta.json().catch(() => null);
  if (!Array.isArray(cuerpo) || !cuerpo.every(esDatosFaltantes)) {
    throw new Error('No se pudo consultar qué les falta a tus alumnos: la respuesta del servidor no es válida.');
  }
  return cuerpo;
}
