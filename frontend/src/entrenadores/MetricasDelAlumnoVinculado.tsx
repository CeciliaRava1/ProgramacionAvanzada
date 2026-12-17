import type { AlumnoAsignado } from './alumnos-asignados.ts';
import { MetricasDelAlumno } from '../entrenamientos/MetricasDelAlumno.tsx';
import { Icono } from '../interfaz/Icono.tsx';

/** Atajo de US-42: las métricas de un alumno vinculado, abiertas directo desde la lista de alumnos. */
export function MetricasDelAlumnoVinculado({ alumno, alVolver, alVerPlan }: {
  alumno: AlumnoAsignado;
  alVolver: () => void;
  alVerPlan: () => void;
}) {
  return <section aria-label={'Métricas de ' + alumno.nombre + ' ' + alumno.apellido}>
    <button type="button" className="back" onClick={alVolver}><Icono nombre="atras" />Alumnos</button>
    <header className="page-head">
      <h1 id="page-title" tabIndex={-1}>{alumno.nombre} {alumno.apellido}</h1>
      <button type="button" className="secondary" onClick={alVerPlan}>Ver plan</button>
    </header>
    <MetricasDelAlumno alumnoId={alumno.id} />
  </section>;
}
