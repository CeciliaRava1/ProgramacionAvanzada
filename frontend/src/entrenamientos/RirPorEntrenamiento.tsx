import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatearFecha } from '../planes/fechas-del-plan.ts';
import { GraficoConTabla } from '../interfaz/GraficoConTabla.tsx';
import { ALTO_DEL_GRAFICO, estiloDelTooltip } from '../interfaz/estilo-de-graficos.ts';
import { puntosDeRir } from './datos-de-graficos.ts';
import { formatearRir } from './formato-de-metricas.ts';
import type { RirDeEntrenamiento } from './metricas-de-entrenamiento.ts';

/** RIR promedio de cada entrenamiento: más bajo significa que quedó más cerca del fallo. */
export function RirPorEntrenamiento({ entrenamientos }: { entrenamientos: RirDeEntrenamiento[] }) {
  return <GraficoConTabla
    titulo="RIR por entrenamiento"
    resumen="Repeticiones que quedaron en reserva, en promedio. Más bajo es más exigente. Los entrenamientos sin RIR quedan como hueco."
    grafico={<ResponsiveContainer width="100%" height={ALTO_DEL_GRAFICO}>
      <LineChart data={puntosDeRir(entrenamientos)} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="etiqueta" />
        <YAxis width={32} domain={[0, 8]} ticks={[0, 2, 4, 6, 8]} />
        <Tooltip contentStyle={estiloDelTooltip} formatter={valor => [formatearRir(valor === null || valor === undefined ? null : Number(valor)), 'RIR promedio']} />
        <Line type="monotone" dataKey="valor" stroke="currentColor" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>}
    tabla={<table className="tabla-de-metricas">
      <caption className="sr-only">RIR promedio por entrenamiento</caption>
      <thead><tr><th scope="col">Fecha</th><th scope="col">RIR promedio</th></tr></thead>
      <tbody>
        {entrenamientos.map(entrenamiento => <tr key={entrenamiento.entrenamientoId}>
          <th scope="row">{formatearFecha(entrenamiento.fecha)}</th>
          <td>{formatearRir(entrenamiento.rirPromedio)}</td>
        </tr>)}
      </tbody>
    </table>}
  />;
}
