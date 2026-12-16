import type { ReactNode } from 'react';
import { TarjetaDeEntrenamiento } from './TarjetaDeEntrenamiento.tsx';
import type { Entrenamiento } from './entrenamientos.ts';

/** Entrenamientos del más nuevo al más antiguo; el alumno puede editarlos, el entrenador solo leerlos. */
export function ListaDeEntrenamientos({ entrenamientos, textoSinEntrenamientos, accionSinEntrenamientos, alEditar }: {
  entrenamientos: Entrenamiento[];
  textoSinEntrenamientos: string;
  accionSinEntrenamientos?: ReactNode;
  alEditar?: (id: number) => void;
}) {
  if (entrenamientos.length === 0) {
    return <div className="empty"><p>{textoSinEntrenamientos}</p>{accionSinEntrenamientos}</div>;
  }

  return <ul className="list" aria-label="Entrenamientos">
    {entrenamientos.map(entrenamiento => <li key={entrenamiento.id}>
      <TarjetaDeEntrenamiento entrenamiento={entrenamiento} alEditar={alEditar && (() => alEditar(entrenamiento.id))} />
    </li>)}
  </ul>;
}
