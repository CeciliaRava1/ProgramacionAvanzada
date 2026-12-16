import { useEffect, useRef, useState, type FormEvent } from 'react';
import { guardarDiasPorSemana, ErrorDePlanificacion } from './planificacion-del-alumno.ts';
import { OPCIONES_DE_DIAS_POR_SEMANA, validarDiasPorSemana } from './dias-por-semana.ts';

/** US-46: el alumno elige cuántos días por semana entrena; muestra el valor guardado. */
export function FormularioDeDiasPorSemana({ valorActual, alGuardar }: {
  valorActual: number | null;
  alGuardar: () => void;
}) {
  const [dias, setDias] = useState(valorActual === null ? '' : String(valorActual)),
    [error, setError] = useState(''),
    [mensaje, setMensaje] = useState(''),
    [guardando, setGuardando] = useState(false);
  const operacion = useRef<AbortController | null>(null);
  useEffect(() => () => operacion.current?.abort(), []);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (operacion.current) {
      return;
    }

    const valor = dias === '' ? null : Number(dias);
    const errorDeDias = validarDiasPorSemana(valor);
    setError(errorDeDias ?? '');
    setMensaje('');

    if (errorDeDias || valor === null) {
      document.getElementById('dias-por-semana')?.focus();

      return;
    }

    const controlador = new AbortController();
    operacion.current = controlador;
    setGuardando(true);

    try {
      await guardarDiasPorSemana(valor, controlador.signal);

      if (!controlador.signal.aborted) {
        alGuardar();
      }
    } catch (falla: unknown) {
      if (!controlador.signal.aborted) {
        const mensajeDeCampo = falla instanceof ErrorDePlanificacion ? falla.campos.diasPorSemana : undefined;

        if (mensajeDeCampo) {
          setError(mensajeDeCampo);
          document.getElementById('dias-por-semana')?.focus();
        } else {
          setMensaje(falla instanceof Error ? falla.message : 'No se pudieron guardar los días por semana.');
        }
      }
    } finally {
      operacion.current = null;

      if (!controlador.signal.aborted) {
        setGuardando(false);
      }
    }
  }

  return <form onSubmit={enviar} noValidate className="edit-form" aria-label="Días de entrenamiento por semana">
    <fieldset disabled={guardando} className="form-fields">
      <div>
        <label htmlFor="dias-por-semana">Días de entrenamiento por semana</label>
        <select
          id="dias-por-semana"
          name="diasPorSemana"
          value={dias}
          required
          className="field"
          onChange={evento => setDias(evento.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'dias-por-semana-error' : undefined}
        >
          <option value="" disabled>Elegí una cantidad</option>
          {OPCIONES_DE_DIAS_POR_SEMANA.map(opcion => <option key={opcion} value={String(opcion)}>{opcion} días</option>)}
        </select>
        {error && <p id="dias-por-semana-error" className="field-error">{error}</p>}
      </div>
    </fieldset>
    {mensaje && <p role="alert" className="notice text-danger">{mensaje}</p>}
    <div className="form-actions en-linea">
      <button type="submit" className="primary" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar días'}</button>
    </div>
  </form>;
}
