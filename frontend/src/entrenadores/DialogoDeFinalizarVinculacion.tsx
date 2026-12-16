import { Dialogo } from '../interfaz/Dialogo.tsx';

/** Confirmación antes de finalizar una vinculación; la usan el alumno y el entrenador. */
export function DialogoDeFinalizarVinculacion({ abierto, descripcion, ocupado, error, alCerrar, alConfirmar }: {
  abierto: boolean;
  descripcion: string;
  ocupado: boolean;
  error: string;
  alCerrar: () => void;
  alConfirmar: () => void;
}) {
  return <Dialogo abierto={abierto} titulo="Finalizar vinculación" ocupado={ocupado} alCerrar={alCerrar}>
    <p>{descripcion}</p>
    {error && <p className="notice text-danger" role="alert">{error}</p>}
    <div className="form-actions">
      <button type="button" className="secondary" onClick={alCerrar} disabled={ocupado}>Cancelar</button>
      <button type="button" className="danger-button" onClick={alConfirmar} disabled={ocupado}>
        {ocupado ? 'Finalizando…' : 'Finalizar vinculación'}
      </button>
    </div>
  </Dialogo>;
}
