type PantallaSimpleDelAlumno = 'inicio' | 'entrenadores' | 'configuracion' | 'historial' | 'entrenamientos' | 'metricas';

export type RutaDelAlumno =
  | { pantalla: PantallaSimpleDelAlumno }
  | { pantalla: 'rutina'; rutinaId: number }
  | { pantalla: 'registrar-entrenamiento'; rutinaId: number; dia: number }
  | { pantalla: 'editar-entrenamiento'; entrenamientoId: number };

const PANTALLAS_SIMPLES: string[] = ['inicio', 'entrenadores', 'configuracion', 'historial', 'entrenamientos', 'metricas'];

const identificador = (valor: string | undefined) => valor && /^[1-9]\d*$/.test(valor) && Number(valor) <= 4_294_967_295 ? Number(valor) : undefined;

export function interpretarRutaDelAlumno(hash: string): RutaDelAlumno {
  const [pantalla, id, segundo, sobrante] = hash.replace(/^#/, '').split('/');
  const numero = identificador(id);
  if (PANTALLAS_SIMPLES.includes(pantalla) && id === undefined) return { pantalla: pantalla as PantallaSimpleDelAlumno };
  if (pantalla === 'mi-rutina' && numero && segundo === undefined) return { pantalla: 'rutina', rutinaId: numero };
  if (pantalla === 'registrar-entrenamiento' && numero && segundo && /^[1-6]$/.test(segundo) && sobrante === undefined) return { pantalla, rutinaId: numero, dia: Number(segundo) };
  if (pantalla === 'editar-entrenamiento' && numero && segundo === undefined) return { pantalla, entrenamientoId: numero };
  return { pantalla: 'inicio' };
}

export function hrefDelAlumno(ruta: RutaDelAlumno): string {
  switch (ruta.pantalla) {
    case 'rutina':
      return '#mi-rutina/' + ruta.rutinaId;
    case 'registrar-entrenamiento':
      return '#registrar-entrenamiento/' + ruta.rutinaId + '/' + ruta.dia;
    case 'editar-entrenamiento':
      return '#editar-entrenamiento/' + ruta.entrenamientoId;
    default:
      return '#' + ruta.pantalla;
  }
}
