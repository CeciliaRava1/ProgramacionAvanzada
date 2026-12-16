import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  cambiarContrasena, ErrorDeCambioDeContrasena, obtenerErroresDeCambioDeContrasena, type ErroresDeCambioDeContrasena,
} from './cambio-de-contrasena.ts';
import { CampoContrasena } from '../interfaz/CampoContrasena.tsx';

/** Usado en la configuración de cada rol y en el primer ingreso. Avisa al padre cuando se guardó. */
export function FormularioDeCambioDeContrasena({ alCambiarContrasena, ayudaDeContrasenaActual }: {
  alCambiarContrasena?: () => void;
  /** Por ejemplo, en el primer ingreso: "Es tu DNI, sin puntos." */
  ayudaDeContrasenaActual?: string;
}) {
  const [contrasenaActual, setContrasenaActual] = useState('');
  const [contrasenaNueva, setContrasenaNueva] = useState('');
  const [erroresDeCampo, setErroresDeCampo] = useState<ErroresDeCambioDeContrasena>({});
  const [mensaje, setMensaje] = useState('');
  const [estado, setEstado] = useState<'reposo' | 'enviando' | 'exito' | 'error'>('reposo');
  const pedido = useRef<AbortController | null>(null);
  useEffect(() => () => pedido.current?.abort(), []);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (pedido.current) {
      return;
    }

    const errores = obtenerErroresDeCambioDeContrasena({ contrasenaActual, contrasenaNueva });
    setErroresDeCampo(errores);
    setMensaje('');

    if (Object.keys(errores).length > 0) {
      setEstado('error');
      setMensaje('Revisá los campos indicados.');

      return;
    }

    const controlador = new AbortController();
    pedido.current = controlador;
    setEstado('enviando');

    try {
      await cambiarContrasena({ contrasenaActual, contrasenaNueva }, controlador.signal);

      if (!controlador.signal.aborted) {
        setContrasenaActual('');
        setContrasenaNueva('');
        setEstado('exito');
        setMensaje('Tu contraseña fue actualizada.');
        alCambiarContrasena?.();
      }
    } catch (error: unknown) {
      if (!controlador.signal.aborted) {
        setEstado('error');
        setErroresDeCampo(error instanceof ErrorDeCambioDeContrasena ? error.erroresDeCampo : {});
        setMensaje(error instanceof Error ? error.message : 'No se pudo cambiar la contraseña.');
      }
    } finally {
      pedido.current = null;
    }
  }

  return (
    <form className="edit-form" onSubmit={enviar} noValidate aria-busy={estado === 'enviando'}>
      <fieldset className="form-fields" disabled={estado === 'enviando'}>
        <legend className="sr-only">Cambio de contraseña</legend>
        <div className="campo-de-formulario">
          <label htmlFor="cambio-contrasena-actual">Contraseña actual</label>
          <CampoContrasena
            id="cambio-contrasena-actual"
            nombre="contrasenaActual"
            autocompletado="current-password"
            valor={contrasenaActual}
            alCambiar={setContrasenaActual}
            invalido={Boolean(erroresDeCampo.contrasenaActual)}
            descritoPor={[ayudaDeContrasenaActual ? 'ayuda-cambio-contrasena-actual' : '', erroresDeCampo.contrasenaActual ? 'error-cambio-contrasena-actual' : ''].filter(Boolean).join(' ') || undefined}
          />
          {ayudaDeContrasenaActual && <p className="field-hint" id="ayuda-cambio-contrasena-actual">{ayudaDeContrasenaActual}</p>}
          {erroresDeCampo.contrasenaActual &&
            <p className="field-error" id="error-cambio-contrasena-actual">{erroresDeCampo.contrasenaActual}</p>}
        </div>
        <div className="campo-de-formulario">
          <label className="mb-2 block text-sm font-medium" htmlFor="cambio-contrasena-nueva">Contraseña nueva</label>
          <CampoContrasena
            id="cambio-contrasena-nueva"
            nombre="contrasenaNueva"
            autocompletado="new-password"
            valor={contrasenaNueva}
            alCambiar={setContrasenaNueva}
            invalido={Boolean(erroresDeCampo.contrasenaNueva)}
            descritoPor={['ayuda-cambio-contrasena-nueva', erroresDeCampo.contrasenaNueva ? 'error-cambio-contrasena-nueva' : ''].filter(Boolean).join(' ')}
          />
          <p className="field-hint" id="ayuda-cambio-contrasena-nueva">Al menos 8 caracteres, sin espacios.</p>
          {erroresDeCampo.contrasenaNueva &&
            <p className="field-error" id="error-cambio-contrasena-nueva">{erroresDeCampo.contrasenaNueva}</p>}
        </div>
        <div className="form-actions en-linea">
          <button type="submit" className="primary" disabled={estado === 'enviando'}>
            {estado === 'enviando' ? 'Guardando…' : 'Cambiar contraseña'}
          </button>
        </div>
      </fieldset>
      <p
        className={`mt-4 text-sm empty:mt-0 ${estado === 'error' ? 'text-danger' : 'text-muted'}`}
        role={estado === 'error' ? 'alert' : 'status'}
        aria-atomic="true"
      >
        {mensaje}
      </p>
    </form>
  );
}
