import { useEffect, useState } from 'react';
import { consultarHistorialDePlanes, ErrorDeHistorial, type PlanHistorico } from './planificacion-historial.ts';
import { TarjetaDePlanHistorico } from './TarjetaDePlanHistorico.tsx';
import { Icono } from '../interfaz/Icono.tsx';

/** Planes anteriores del alumno, del más nuevo al más antiguo (solo lectura). */
export function PanelDeHistorialDelAlumno({ alVolver }: { alVolver: () => void }) {
  const [planes, setPlanes] = useState<PlanHistorico[] | null>(null);
  const [cargando, setCargando] = useState(true),
    [error, setError] = useState(''),
    [intento, setIntento] = useState(0),
    [rutinaAbierta, setRutinaAbierta] = useState<number | null>(null);

  useEffect(() => {
    const controlador = new AbortController();
    setCargando(true);
    setError('');

    consultarHistorialDePlanes(controlador.signal).then(
      valor => {
        if (!controlador.signal.aborted) {
          setPlanes(valor);
        }
      },
      falla => {
        if (!controlador.signal.aborted) {
          setPlanes(null);
          setError(falla instanceof ErrorDeHistorial ? falla.message : 'No se pudieron consultar tus planes anteriores.');
        }
      },
    ).finally(() => {
      if (!controlador.signal.aborted) {
        setCargando(false);
      }
    });

    return () => controlador.abort();
  }, [intento]);

  return <section aria-label="Planes anteriores" className="planificacion-del-alumno" aria-busy={cargando}>
    <button type="button" className="back" onClick={alVolver}><Icono nombre="atras" />Mi plan</button>
    {cargando && <p role="status" className="notice muted">Consultando tus planes…</p>}
    {error &&
      <div className="notice">
        <p role="alert" className="text-danger">{error}</p>
        <button type="button" className="secondary" disabled={cargando} onClick={() => setIntento(valor => valor + 1)}>Reintentar</button>
      </div>}
    {!cargando && !error && planes?.length === 0 &&
      <div className="empty"><p>Todavía no tenés planes anteriores.</p></div>}
    {!cargando && !error && planes !== null && planes.length > 0 &&
      <ul className="list" aria-label="Planes anteriores">
        {planes.map(plan => <li key={plan.id}><TarjetaDePlanHistorico plan={plan} rutinaAbierta={rutinaAbierta} alAbrirRutina={setRutinaAbierta} /></li>)}
      </ul>}
  </section>;
}
