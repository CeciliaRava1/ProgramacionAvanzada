import { formatearFecha } from '../planes/fechas-del-plan.ts';
import { formatearKilos, nombreDelRecord } from './formato-de-metricas.ts';
import type { MetricasDeEjercicio } from './metricas-de-entrenamiento.ts';

/** Récords personales de peso y 1RM de los ejercicios por repeticiones (RN-20). */
export function RecordsPersonales({ ejercicios }: { ejercicios: MetricasDeEjercicio[] }) {
  const filas = ejercicios.flatMap(ejercicio => ejercicio.records.map((record, indice) => ({ ejercicio, record, clave: ejercicio.ejercicioId + '-' + indice })));

  return <table className="tabla-de-metricas">
    <caption>Récords personales</caption>
    <thead><tr><th scope="col">Fecha</th><th scope="col">Ejercicio</th><th scope="col">Récord</th><th scope="col">Valor</th></tr></thead>
    <tbody>
      {filas.length === 0 && <tr><td colSpan={4}>Todavía no hay récords personales.</td></tr>}
      {filas.map(({ ejercicio, record, clave }) => <tr key={clave}>
        <th scope="row">{formatearFecha(record.fecha)}</th>
        <td>{ejercicio.nombre}</td>
        <td>{nombreDelRecord(record.tipo)}</td>
        <td>{formatearKilos(record.valor)}</td>
      </tr>)}
    </tbody>
  </table>;
}
