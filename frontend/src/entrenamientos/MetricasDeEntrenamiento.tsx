import type { ReactNode } from 'react';
import { AsistenciaSemanal } from './AsistenciaSemanal.tsx';
import { ejerciciosConEvolucion } from './datos-de-graficos.ts';
import { EvolucionDelPeso } from './EvolucionDelPeso.tsx';
import { RecordsPersonales } from './RecordsPersonales.tsx';
import { ResumenDeMetricas } from './ResumenDeMetricas.tsx';
import { RirPorEntrenamiento } from './RirPorEntrenamiento.tsx';
import { TablaDeMetricasPorEjercicio } from './TablaDeMetricasPorEjercicio.tsx';
import type { MetricasDeEntrenamiento as Metricas } from './metricas-de-entrenamiento.ts';

/** Muestra, sin modificar, las métricas de entrenamiento de un alumno (US-40, US-42). */
export function MetricasDeEntrenamiento({ metricas, textoSinDatos, accionSinDatos }: {
  metricas: Metricas;
  /** Qué tiene que pasar para que aparezcan, dicho a quien mira la pantalla. */
  textoSinDatos: string;
  accionSinDatos?: ReactNode;
}) {
  if (!metricas.hayDatos) {
    return <div className="empty">
      <p><strong>Todavía no hay métricas.</strong> {textoSinDatos}</p>
      {accionSinDatos}
    </div>;
  }

  const conEvolucion = ejerciciosConEvolucion(metricas.porEjercicio);

  return <>
    <ResumenDeMetricas metricas={metricas} />
    <AsistenciaSemanal semanas={metricas.asistenciaSemanal} />
    {conEvolucion.length > 0 && <EvolucionDelPeso ejercicios={conEvolucion} />}
    {metricas.porEntrenamiento.length > 0 && <RirPorEntrenamiento entrenamientos={metricas.porEntrenamiento} />}
    {metricas.porEjercicio.length > 0 && <TablaDeMetricasPorEjercicio ejercicios={metricas.porEjercicio} />}
    <RecordsPersonales ejercicios={metricas.porEjercicio} />
  </>;
}
