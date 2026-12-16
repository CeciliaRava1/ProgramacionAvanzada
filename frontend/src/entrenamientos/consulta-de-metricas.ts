import { useEffect, useState } from 'react';
import { consultarMetricasDelAlumno, consultarMisMetricas, ErrorDeMetricasDeEntrenamiento, type MetricasDeEntrenamiento } from './metricas-de-entrenamiento.ts';

export interface ConsultaDeMetricas {
  metricas: MetricasDeEntrenamiento | null;
  cargando: boolean;
  error: ErrorDeMetricasDeEntrenamiento | null;
  reintentar: () => void;
}

/** Consulta las métricas propias (sin alumnoId) o las de un alumno vinculado, y permite reintentar. */
export function useConsultaDeMetricas(alumnoId?: number): ConsultaDeMetricas {
  const [metricas, setMetricas] = useState<MetricasDeEntrenamiento | null>(null);
  const [cargando, setCargando] = useState(true),
    [error, setError] = useState<ErrorDeMetricasDeEntrenamiento | null>(null),
    [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    setCargando(true);
    setError(null);
    const pedido = alumnoId === undefined ? consultarMisMetricas(controlador.signal) : consultarMetricasDelAlumno(alumnoId, controlador.signal);

    pedido.then(
      valor => {
        if (!controlador.signal.aborted) {
          setMetricas(valor);
        }
      },
      falla => {
        if (!controlador.signal.aborted) {
          setMetricas(null);
          setError(falla instanceof ErrorDeMetricasDeEntrenamiento ? falla : new ErrorDeMetricasDeEntrenamiento('No se pudieron consultar las métricas.'));
        }
      },
    ).finally(() => {
      if (!controlador.signal.aborted) {
        setCargando(false);
      }
    });

    return () => controlador.abort();
  }, [alumnoId, intento]);

  return { metricas, cargando, error, reintentar: () => setIntento(valor => valor + 1) };
}
