import type { ConsultaDeMetricas } from './consulta-de-metricas.ts';

/** Aviso de carga o de error de una consulta de métricas; ofrece reintentar salvo si falta permiso. */
export function EstadoDeLaConsultaDeMetricas({ consulta }: { consulta: ConsultaDeMetricas }) {
  return <>
    {consulta.cargando && <p role="status" className="notice muted">Consultando métricas…</p>}
    {consulta.error &&
      <div className="notice">
        <p role="alert" className="text-danger">{consulta.error.message}</p>
        {consulta.error.estado !== 403 && consulta.error.estado !== 400 &&
          <button type="button" className="secondary" disabled={consulta.cargando} onClick={consulta.reintentar}>Reintentar</button>}
      </div>}
  </>;
}
