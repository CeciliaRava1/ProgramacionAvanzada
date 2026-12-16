import { useEffect, useState } from 'react';
import { consultarMisEntrenamientos, ErrorDeEntrenamiento, type Entrenamiento } from './entrenamientos.ts';
import { ListaDeEntrenamientos } from './ListaDeEntrenamientos.tsx';

/** US-39: historial de entrenamientos del alumno, del más nuevo al más antiguo, con acceso a editar cada uno. */
export function PanelDeMisEntrenamientos({ alEditar, alIrAlInicio }: { alEditar: (id: number) => void; alIrAlInicio: () => void }) {
  const [entrenamientos, setEntrenamientos] = useState<Entrenamiento[] | null>(null);
  const [cargando, setCargando] = useState(true),
    [error, setError] = useState(''),
    [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    setCargando(true);
    setError('');

    consultarMisEntrenamientos(controlador.signal).then(
      valor => {
        if (!controlador.signal.aborted) {
          setEntrenamientos(valor);
        }
      },
      falla => {
        if (!controlador.signal.aborted) {
          setEntrenamientos(null);
          setError(falla instanceof ErrorDeEntrenamiento ? falla.message : 'No se pudieron consultar tus entrenamientos.');
        }
      },
    ).finally(() => {
      if (!controlador.signal.aborted) {
        setCargando(false);
      }
    });

    return () => controlador.abort();
  }, [intento]);

  return <section aria-label="Mis entrenamientos" className="planificacion-del-alumno" aria-busy={cargando}>
    {cargando && <p role="status" className="notice muted">Consultando tus entrenamientos…</p>}
    {error &&
      <div className="notice">
        <p role="alert" className="text-danger">{error}</p>
        <button type="button" className="secondary" disabled={cargando} onClick={() => setIntento(valor => valor + 1)}>Reintentar</button>
      </div>}
    {!cargando && !error && entrenamientos !== null &&
      <ListaDeEntrenamientos entrenamientos={entrenamientos} textoSinEntrenamientos="Todavía no registraste entrenamientos. Se registran desde tu rutina, en el día que entrenaste."
        accionSinEntrenamientos={<button type="button" className="primary" onClick={alIrAlInicio}>Ir a mi rutina</button>}
        alEditar={alEditar}
      />}
  </section>;
}
