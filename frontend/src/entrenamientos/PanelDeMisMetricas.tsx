import { useConsultaDeMetricas } from './consulta-de-metricas.ts';
import { EstadoDeLaConsultaDeMetricas } from './EstadoDeLaConsultaDeMetricas.tsx';
import { MetricasDeEntrenamiento } from './MetricasDeEntrenamiento.tsx';

/** US-40: el alumno consulta las métricas de sus entrenamientos. */
export function PanelDeMisMetricas({ alIrAlInicio }: { alIrAlInicio: () => void }) {
  const consulta = useConsultaDeMetricas();

  return <section aria-label="Mis métricas" className="planificacion-del-alumno" aria-busy={consulta.cargando}>
    <EstadoDeLaConsultaDeMetricas consulta={consulta} />
    {!consulta.cargando && !consulta.error && consulta.metricas !== null && <MetricasDeEntrenamiento
      metricas={consulta.metricas}
      textoSinDatos="Aparecen cuando registres tu primer entrenamiento. Entrá a tu rutina desde el inicio y tocá “Registrar entrenamiento de este día”."
      accionSinDatos={<button type="button" className="primary" onClick={alIrAlInicio}>Ir a mi rutina</button>}
    />}
  </section>;
}
