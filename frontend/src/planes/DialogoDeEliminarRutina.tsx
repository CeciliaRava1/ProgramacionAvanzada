import { Dialogo } from '../interfaz/Dialogo.tsx';

/** Confirmación antes de eliminar la rutina: el plan queda sin rutina y los entrenamientos registrados se conservan. */
export function DialogoDeEliminarRutina({ abierto, nombreDeLaRutina, ocupado, error, alCerrar, alConfirmar }: {
  abierto: boolean;
  nombreDeLaRutina: string;
  ocupado: boolean;
  error: string;
  alCerrar: () => void;
  alConfirmar: () => void;
}) {
  return <Dialogo abierto={abierto} titulo="Eliminar rutina" ocupado={ocupado} alCerrar={alCerrar}>
    <p>
      Se elimina <strong>{nombreDeLaRutina}</strong> y el plan queda sin rutina. Los entrenamientos registrados se conservan.
    </p>
    {error && <p role="alert" className="notice text-danger">{error}</p>}
    <div className="form-actions">
      <button type="button" className="secondary" onClick={alCerrar} disabled={ocupado}>Cancelar</button>
      <button type="button" className="danger-button" onClick={alConfirmar} disabled={ocupado}>
        {ocupado ? 'Eliminando…' : 'Eliminar rutina'}
      </button>
    </div>
  </Dialogo>;
}
