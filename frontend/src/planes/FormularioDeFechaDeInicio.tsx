import { useEffect, useRef, useState, type FormEvent } from 'react';
import { guardarFechaDeInicio, ErrorDePlanificacion } from './planificacion-del-alumno.ts';
import { hoyComoFecha, validarFechaDeInicio } from './fechas-del-plan.ts';
import { CampoDeFecha } from '../interfaz/CampoDeFecha.tsx';

/** US-45: el alumno define la fecha de inicio de su plan, o la cambia mientras no haya registrado entrenamientos. */
export function FormularioDeFechaDeInicio({ alGuardar, valorInicial = '', alCancelar }: {
  alGuardar: () => void;
  valorInicial?: string;
  alCancelar?: () => void;
}) {
  const [fecha, setFecha] = useState(valorInicial),
    [error, setError] = useState(''),
    [mensaje, setMensaje] = useState(''),
    [guardando, setGuardando] = useState(false);
  const operacion = useRef<AbortController | null>(null);
  useEffect(() => () => operacion.current?.abort(), []);
  const hoy = hoyComoFecha();

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (operacion.current) {
      return;
    }

    const errorDeFecha = validarFechaDeInicio(fecha, hoy);
    setError(errorDeFecha ?? '');
    setMensaje('');

    if (errorDeFecha) {
      document.getElementById('fecha-de-inicio')?.focus();

      return;
    }

    const controlador = new AbortController();
    operacion.current = controlador;
    setGuardando(true);

    try {
      await guardarFechaDeInicio(fecha, controlador.signal);

      if (!controlador.signal.aborted) {
        alGuardar();
      }
    } catch (falla: unknown) {
      if (!controlador.signal.aborted) {
        const mensajeDeCampo = falla instanceof ErrorDePlanificacion ? falla.campos.fechaDeInicio : undefined;

        if (mensajeDeCampo) {
          setError(mensajeDeCampo);
          document.getElementById('fecha-de-inicio')?.focus();
        } else {
          setMensaje(falla instanceof Error ? falla.message : 'No se pudo guardar la fecha de inicio.');
        }
      }
    } finally {
      operacion.current = null;

      if (!controlador.signal.aborted) {
        setGuardando(false);
      }
    }
  }

  return <form onSubmit={enviar} noValidate className="edit-form" aria-label="Fecha de inicio del plan">
    <fieldset disabled={guardando} className="form-fields">
      <div>
        <label htmlFor="fecha-de-inicio">Fecha de inicio</label>
        <CampoDeFecha
          id="fecha-de-inicio"
          nombre="fechaDeInicio"
          valor={fecha}
          alCambiar={setFecha}
          invalido={Boolean(error)}
          descritoPor={error ? 'fecha-de-inicio-error' : 'fecha-de-inicio-ayuda'}
        />
        <p id="fecha-de-inicio-ayuda" className="field-hint">El plan vence 2 meses después de esta fecha.</p>
        {error && <p id="fecha-de-inicio-error" className="field-error">{error}</p>}
      </div>
    </fieldset>
    {mensaje && <p role="alert" className="notice text-danger">{mensaje}</p>}
    <div className="form-actions en-linea">
      <button type="submit" className="primary" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar fecha de inicio'}</button>
      {alCancelar && <button type="button" className="secondary" disabled={guardando} onClick={alCancelar}>Cancelar</button>}
    </div>
  </form>;
}
