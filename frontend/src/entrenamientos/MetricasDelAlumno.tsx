import { useConsultaDeMetricas } from './consulta-de-metricas.ts';
import { EstadoDeLaConsultaDeMetricas } from './EstadoDeLaConsultaDeMetricas.tsx';
import { MetricasDeEntrenamiento } from './MetricasDeEntrenamiento.tsx';

/** US-42: el entrenador consulta, sin modificar, las métricas de un alumno vinculado. */
export function MetricasDelAlumno({ alumnoId }: { alumnoId: number }) {
  const consulta = useConsultaDeMetricas(alumnoId);

  return <section aria-labelledby="metricas-del-alumno" aria-busy={consulta.cargando}>
    <div className="section-head"><h2 id="metricas-del-alumno">Métricas</h2></div>
    <EstadoDeLaConsultaDeMetricas consulta={consulta} />
    {!consulta.cargando && !consulta.error && consulta.metricas !== null && <MetricasDeEntrenamiento metricas={consulta.metricas} textoSinDatos="Aparecen cuando el alumno registre su primer entrenamiento." />}
  </section>;
}
