import { useEffect, useRef, useState } from 'react';
import { cerrarSesion, type UsuarioDeSesion } from './sesion.ts';
import { FormularioDeCambioDeContrasena } from './FormularioDeCambioDeContrasena.tsx';

/** Pantalla bloqueante: con la contraseña inicial no se accede al resto de la aplicación. */
export function PantallaDePrimerIngreso({ usuario, alCambiarContrasena, alCerrarSesion }: {
  usuario: UsuarioDeSesion;
  alCambiarContrasena: () => void;
  alCerrarSesion: () => void;
}) {
  const [cerrando, setCerrando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const pedido = useRef<AbortController | null>(null);
  useEffect(() => () => pedido.current?.abort(), []);

  async function cerrar() {
    if (pedido.current) {
      return;
    }

    const controlador = new AbortController();
    pedido.current = controlador;
    setCerrando(true);
    setMensaje('');

    try {
      await cerrarSesion(controlador.signal);

      if (!controlador.signal.aborted) {
        alCerrarSesion();
      }
    } catch (error: unknown) {
      if (!controlador.signal.aborted) {
        setMensaje(error instanceof Error ? error.message : 'No se pudo cerrar sesión.');
      }
    } finally {
      pedido.current = null;

      if (!controlador.signal.aborted) {
        setCerrando(false);
      }
    }
  }

  return (
    <section aria-labelledby="titulo-de-primer-ingreso">
      <h1 id="titulo-de-primer-ingreso" tabIndex={-1}>Cambiá tu contraseña</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Hola, {usuario.nombre}. Para tu primer ingreso tenés que cambiar la contraseña inicial antes de usar GymHelper.
      </p>
      <div className="mt-6">
        <FormularioDeCambioDeContrasena alCambiarContrasena={alCambiarContrasena} ayudaDeContrasenaActual="Es tu DNI, sin puntos." />
      </div>
      <div className="mt-6">
        <button type="button" className="secondary" onClick={cerrar} disabled={cerrando}>
          {cerrando ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </button>
      </div>
      <p className="mt-4 text-sm text-danger empty:mt-0" role="alert">{mensaje}</p>
    </section>
  );
}
