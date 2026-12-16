import { useEffect, useState } from 'react';
import { GraficoDeAlumnosPorEntrenador } from './GraficoDeAlumnosPorEntrenador.tsx';
import { obtenerMetricas, type MetricasDelGimnasio } from './metricas.ts';

/** Métricas del gimnasio en tablas simples; solo lectura y solo para el administrador. */
export function PanelDeMetricas() {
  const [metricas, setMetricas] = useState<MetricasDelGimnasio | null>(null);
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
  const [mensaje, setMensaje] = useState('');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    setEstado('cargando');
    setMensaje('');
    obtenerMetricas(controlador.signal).then(
      (resultado) => {
        if (!controlador.signal.aborted) {
          setMetricas(resultado);
          setEstado('listo');
        }
      },
      (error: unknown) => {
        if (!controlador.signal.aborted) {
          setMensaje(error instanceof Error ? error.message : 'No se pudieron consultar las métricas.');
          setEstado('error');
        }
      },
    );

    return () => controlador.abort();
  }, [intento]);

  return <section aria-labelledby="page-title">
    <header className="page-head"><h1 id="page-title" tabIndex={-1}>Métricas</h1></header>
    {estado === 'cargando' && <p className="notice muted" role="status">Consultando métricas…</p>}
    {estado === 'error' &&
      <div className="notice">
        <p className="text-danger" role="alert">{mensaje}</p>
        <button type="button" className="secondary" onClick={() => setIntento((valor) => valor + 1)}>Reintentar</button>
      </div>}
    {metricas && <>
      <table className="tabla-de-metricas">
        <caption className="sr-only">Resumen del gimnasio</caption>
        <thead><tr><th scope="col">Indicador</th><th scope="col">Cantidad</th></tr></thead>
        <tbody>
          <tr><th scope="row">Alumnos activos</th><td>{metricas.alumnosActivos}</td></tr>
          <tr><th scope="row">Vinculaciones activas</th><td>{metricas.vinculacionesActivas}</td></tr>
        </tbody>
      </table>
      {metricas.alumnosPorEntrenador.length === 0
        ? <p className="notice muted">Ningún entrenador tiene alumnos vinculados. Los alumnos eligen entrenador desde su cuenta y el entrenador acepta la solicitud.</p>
        : <GraficoDeAlumnosPorEntrenador filas={metricas.alumnosPorEntrenador} />}
    </>}
  </section>;
}
