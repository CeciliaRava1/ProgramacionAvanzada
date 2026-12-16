import { useEffect, useState } from 'react';
import { consultarEntrenamientosDelAlumno, ErrorDeEntrenamiento, type Entrenamiento } from './entrenamientos.ts';
import { ListaDeEntrenamientos } from './ListaDeEntrenamientos.tsx';

/** US-41: el entrenador consulta, sin modificar, los entrenamientos de un alumno vinculado. */
export function EntrenamientosDelAlumno({ alumnoId }: { alumnoId: number }) {
  const [entrenamientos, setEntrenamientos] = useState<Entrenamiento[] | null>(null);
  const [cargando, setCargando] = useState(true),
    [error, setError] = useState<ErrorDeEntrenamiento | null>(null),
    [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    setCargando(true);
    setError(null);

    consultarEntrenamientosDelAlumno(alumnoId, controlador.signal).then(
      valor => {
        if (!controlador.signal.aborted) {
          setEntrenamientos(valor);
        }
      },
      falla => {
        if (!controlador.signal.aborted) {
          setEntrenamientos(null);
          setError(falla instanceof ErrorDeEntrenamiento ? falla : new ErrorDeEntrenamiento('No se pudieron consultar los entrenamientos del alumno.'));
        }
      },
    ).finally(() => {
      if (!controlador.signal.aborted) {
        setCargando(false);
      }
    });

    return () => controlador.abort();
  }, [alumnoId, intento]);

  return <section aria-labelledby="entrenamientos-del-alumno" aria-busy={cargando}>
    <div className="section-head"><h2 id="entrenamientos-del-alumno">Entrenamientos</h2></div>
    {cargando && <p role="status" className="notice muted">Consultando entrenamientos…</p>}
    {error &&
      <div className="notice">
        <p role="alert" className="text-danger">{error.message}</p>
        {error.estado !== 403 && error.estado !== 400 &&
          <button type="button" className="secondary" disabled={cargando} onClick={() => setIntento(valor => valor + 1)}>Reintentar</button>}
      </div>}
    {!cargando && !error && entrenamientos !== null &&
      <ListaDeEntrenamientos entrenamientos={entrenamientos} textoSinEntrenamientos="Este alumno todavía no registró entrenamientos. Aparecen acá cuando registre el primero." />}
  </section>;
}
