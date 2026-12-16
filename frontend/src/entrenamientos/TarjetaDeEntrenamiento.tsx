import { formatearFecha } from '../planes/fechas-del-plan.ts';
import { Icono } from '../interfaz/Icono.tsx';
import { formatearSerie } from './series-realizadas.ts';
import type { Entrenamiento } from './entrenamientos.ts';

/** Un entrenamiento registrado: fecha, plan, día y las series de cada ejercicio. */
export function TarjetaDeEntrenamiento({ entrenamiento, alEditar }: {
  entrenamiento: Entrenamiento;
  alEditar?: () => void;
}) {
  const titulo = 'entrenamiento-' + entrenamiento.id;

  return <article className="resumen-del-plan" aria-labelledby={titulo}>
    <div className="encabezado-del-plan">
      <div>
        <h3 id={titulo}>{formatearFecha(entrenamiento.fecha)}</h3>
        <p className="row-meta">{entrenamiento.planNombre} · Día {entrenamiento.dia}</p>
      </div>
      {alEditar &&
        <button type="button" className="text-button" aria-label={'Editar entrenamiento del ' + formatearFecha(entrenamiento.fecha)} onClick={alEditar}>
          <Icono nombre="editar" />Editar
        </button>}
    </div>
    <ul className="list" aria-label="Ejercicios realizados">
      {entrenamiento.ejercicios.map(ejercicio => <li key={ejercicio.id}>
        <p className="row-title">{ejercicio.nombre}</p>
        {ejercicio.series.map(serie => <p key={serie.numero} className="row-meta">{formatearSerie(ejercicio.tipoDeMedicion, serie)}</p>)}
      </li>)}
    </ul>
  </article>;
}
