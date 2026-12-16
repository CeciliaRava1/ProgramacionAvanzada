import { CAMPOS_DE_SERIE_POR_TIPO, type BorradorDeSerie, type CampoDeSerie } from './series-realizadas.ts';
import type { TipoDeMedicion } from '../planes/limites-de-prescripcion.ts';

const ETIQUETAS: Record<CampoDeSerie, string> = {
  repeticiones: 'Repeticiones',
  duracionEnSegundos: 'Duración (s)',
  pesoKg: 'Peso en kg (opcional)',
  rir: 'RIR (opcional)',
};

/** Una serie realizada: repeticiones, peso y RIR, o duración y RIR, según el tipo del ejercicio. */
export function FilaDeSerie({ prefijo, numero, tipo, serie, sugerencia, errores, alCambiar }: {
  prefijo: string;
  numero: number;
  tipo: TipoDeMedicion;
  serie: BorradorDeSerie;
  sugerencia: BorradorDeSerie;
  errores: (campo: CampoDeSerie) => string | undefined;
  alCambiar: (campo: CampoDeSerie, valor: string) => void;
}) {
  return <fieldset className="serie-realizada">
    <legend className="row-title">Serie {numero}</legend>
    <div className="campos-del-ejercicio">
      {CAMPOS_DE_SERIE_POR_TIPO[tipo].map(campo => {
        const id = `${prefijo}-${campo}`;
        const error = errores(campo);

        return <div key={campo} className="campo-del-ejercicio">
          <label htmlFor={id}>{ETIQUETAS[campo]}</label>
          <input
            id={id}
            name={campo}
            className="field"
            inputMode={campo === 'pesoKg' ? 'decimal' : 'numeric'}
            autoComplete="off"
            value={serie[campo]}
            placeholder={sugerencia[campo]}
            onChange={evento => alCambiar(campo, evento.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? id + '-error' : undefined}
          />
          {error && <p id={id + '-error'} className="field-error">{error}</p>}
        </div>;
      })}
    </div>
  </fieldset>;
}
