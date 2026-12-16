import { formatearCantidad, formatearKilos, formatearRir } from './formato-de-metricas.ts';
import type { MetricasDeEjercicio } from './metricas-de-entrenamiento.ts';

/** Métricas de cada ejercicio; los valores que no aplican a los ejercicios por tiempo se muestran con "—" (RN-20). */
export function TablaDeMetricasPorEjercicio({ ejercicios }: { ejercicios: MetricasDeEjercicio[] }) {
  return <table className="tabla-de-metricas">
    <caption>Por ejercicio</caption>
    <thead>
      <tr>
        <th scope="col">Ejercicio</th>
        <th scope="col">Peso máximo</th>
        <th scope="col">1RM estimada</th>
        <th scope="col">Repeticiones</th>
        <th scope="col">Series</th>
        <th scope="col">RIR promedio</th>
      </tr>
    </thead>
    <tbody>
      {ejercicios.map(ejercicio => <tr key={ejercicio.ejercicioId + '-' + ejercicio.tipoDeMedicion}>
        <th scope="row">{ejercicio.nombre}{ejercicio.tipoDeMedicion === 'duracion' && <span className="muted"> (por tiempo)</span>}</th>
        <td>{formatearKilos(ejercicio.pesoMaximoKg)}</td>
        <td>{formatearKilos(ejercicio.unaRmEstimadaKg)}</td>
        <td>{formatearCantidad(ejercicio.repeticionesTotales)}</td>
        <td>{ejercicio.seriesTotales}</td>
        <td>{formatearRir(ejercicio.rirPromedio)}</td>
      </tr>)}
    </tbody>
  </table>;
}
