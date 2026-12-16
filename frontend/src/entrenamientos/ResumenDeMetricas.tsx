import { anchoDeCumplimiento } from './datos-de-graficos.ts';
import { formatearPorcentaje, formatearRir } from './formato-de-metricas.ts';
import type { MetricasDeEntrenamiento } from './metricas-de-entrenamiento.ts';

/** Totales de todos los entrenamientos en tarjetas y el cumplimiento del plan como barra de progreso. */
export function ResumenDeMetricas({ metricas }: { metricas: MetricasDeEntrenamiento }) {
  const ancho = anchoDeCumplimiento(metricas.cumplimientoPorcentaje);

  return <section aria-label="Resumen" className="resumen-de-metricas">
    <dl className="tarjetas-de-metricas">
      <div><dt>Series</dt><dd>{metricas.seriesTotales}</dd></div>
      <div><dt>Repeticiones</dt><dd>{metricas.repeticionesTotales}</dd></div>
      <div><dt>RIR promedio</dt><dd>{formatearRir(metricas.rirPromedio)}</dd></div>
    </dl>
    <div className="cumplimiento">
      <p id="titulo-de-cumplimiento">Cumplimiento del plan: <strong>{formatearPorcentaje(metricas.cumplimientoPorcentaje)}</strong></p>
      {metricas.cumplimientoPorcentaje !== null &&
        <div
          className="barra-de-progreso"
          role="progressbar"
          aria-labelledby="titulo-de-cumplimiento"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={ancho}
        ><span style={{ width: ancho + '%' }} /></div>}
    </div>
  </section>;
}
