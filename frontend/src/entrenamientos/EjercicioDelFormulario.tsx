import { FilaDeSerie } from './FilaDeSerie.tsx';
import { Icono } from '../interfaz/Icono.tsx';
import { MAXIMO_DE_SERIES, MINIMO_DE_SERIES, type BorradorDeEjercicio, type CampoDeSerie } from './series-realizadas.ts';

/** Un ejercicio del entrenamiento: su prescripción, si se hizo y las series realizadas. */
export function EjercicioDelFormulario({ indice, ejercicio, permitirOmitir, errores, alCambiarIncluido, alCambiarSerie, alAgregarSerie, alQuitarSerie }: {
  indice: number;
  ejercicio: BorradorDeEjercicio;
  permitirOmitir: boolean;
  errores: Record<string, string>;
  alCambiarIncluido: (incluido: boolean) => void;
  alCambiarSerie: (numero: number, campo: CampoDeSerie, valor: string) => void;
  alAgregarSerie: () => void;
  alQuitarSerie: () => void;
}) {
  const prefijo = 'entrenamiento-' + indice;
  const errorDeSeries = errores[`ejercicios.${indice}.series`] ?? errores[`ejercicios.${indice}`];

  return <article className="ejercicio-del-alumno" aria-labelledby={prefijo + '-nombre'}>
    <h3 id={prefijo + '-nombre'} className="row-title">{ejercicio.nombre}</h3>
    <p className="row-meta">Indicado: {ejercicio.prescripcion}</p>
    {permitirOmitir &&
      <div className="opciones-de-casillas mt-4">
        <label className="opcion-de-casilla" htmlFor={prefijo + '-hecho'}>
          <input
            id={prefijo + '-hecho'}
            type="checkbox"
            checked={ejercicio.incluido}
            onChange={evento => alCambiarIncluido(evento.target.checked)}
          />
          Lo hice
        </label>
      </div>}
    {ejercicio.incluido &&
      <div className="series-del-ejercicio">
        {ejercicio.series.map((serie, numero) => <FilaDeSerie
          key={numero}
          prefijo={`${prefijo}-serie-${numero}`}
          numero={numero + 1}
          tipo={ejercicio.tipoDeMedicion}
          serie={serie}
          sugerencia={ejercicio.sugerencia}
          errores={campo => errores[`ejercicios.${indice}.series.${numero}.${campo}`]}
          alCambiar={(campo, valor) => alCambiarSerie(numero, campo, valor)}
        />)}
        {errorDeSeries && <p role="alert" className="field-error">{errorDeSeries}</p>}
        <div className="opciones-de-casillas">
          <button
            type="button"
            className="text-button"
            disabled={ejercicio.series.length >= MAXIMO_DE_SERIES}
            onClick={alAgregarSerie}
          ><Icono nombre="mas" />Agregar serie</button>
          <button
            type="button"
            className="text-button"
            disabled={ejercicio.series.length <= MINIMO_DE_SERIES}
            onClick={alQuitarSerie}
          >Quitar última serie</button>
        </div>
      </div>}
  </article>;
}
