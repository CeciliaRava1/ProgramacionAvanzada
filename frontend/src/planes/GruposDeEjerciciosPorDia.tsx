import type { ReactNode } from 'react';
import { agruparEjerciciosPorDia } from './ejercicios-por-dia.ts';

/** Ejercicios de una rutina agrupados por día ("Día 1", "Día 2", ...); los días sin ejercicios lo indican. */
export function GruposDeEjerciciosPorDia<T extends { id: number; dia: number }>({ diasDeEntrenamiento, ejercicios, renderizar, accionDelDia, textoDelDiaVacio = 'Sin ejercicios este día.' }: {
  diasDeEntrenamiento: number;
  ejercicios: T[];
  renderizar: (ejercicio: T) => ReactNode;
  accionDelDia?: (dia: number) => ReactNode;
  /** Qué hacer con un día vacío; cada pantalla lo dice desde el punto de vista de quien la usa. */
  textoDelDiaVacio?: string;
}) {
  return <>
    {agruparEjerciciosPorDia(ejercicios, diasDeEntrenamiento).map(grupo => <section key={grupo.dia} aria-labelledby={'dia-de-la-rutina-' + grupo.dia}>
      <div className="section-head">
        <h3 id={'dia-de-la-rutina-' + grupo.dia}>Día {grupo.dia}<span className="muted small"> · {grupo.ejercicios.length}</span></h3>
      </div>
      {grupo.ejercicios.length === 0
        ? <p className="muted small">{textoDelDiaVacio}</p>
        : <>
          <ul className="list" aria-label={'Ejercicios del día ' + grupo.dia}>
            {grupo.ejercicios.map(ejercicio => <li key={ejercicio.id}>{renderizar(ejercicio)}</li>)}
          </ul>
          {accionDelDia?.(grupo.dia)}
        </>}
    </section>)}
  </>;
}
