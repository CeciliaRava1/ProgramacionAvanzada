import { Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { GraficoConTabla } from '../interfaz/GraficoConTabla.tsx';
import { ALTO_DEL_GRAFICO, estiloDelTooltip } from '../interfaz/estilo-de-graficos.ts';
import { barrasDeAsistencia, metaComun } from './datos-de-graficos.ts';
import { formatearAsistencia } from './formato-de-metricas.ts';
import type { AsistenciaDeSemana } from './metricas-de-entrenamiento.ts';

/** Días entrenados en cada semana frente a los días de la rutina (la meta va como línea punteada). */
export function AsistenciaSemanal({ semanas }: { semanas: AsistenciaDeSemana[] }) {
  if (semanas.length === 0) {
    return <p className="notice muted">Todavía no hay semanas con entrenamientos.</p>;
  }

  const barras = barrasDeAsistencia(semanas);
  const meta = metaComun(barras);
  const tope = Math.max(1, meta ?? 0, ...barras.map(barra => barra.dias));

  return <GraficoConTabla
    titulo="Asistencia semanal"
    resumen={'Días entrenados en cada semana' + (meta === null ? '.' : '; la línea punteada marca la meta de ' + meta + (meta === 1 ? ' día.' : ' días.'))}
    grafico={<ResponsiveContainer width="100%" height={ALTO_DEL_GRAFICO}>
      <BarChart data={barras} margin={{ top: 20, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="etiqueta" />
        <YAxis width={32} allowDecimals={false} domain={[0, tope]} />
        <Tooltip
          contentStyle={estiloDelTooltip}
          cursor={{ fillOpacity: 0.1 }}
          labelFormatter={etiqueta => 'Semana del ' + etiqueta}
          formatter={(valor, _nombre, item) => {
            const objetivo = (item.payload as { meta: number | null }).meta;
            return [objetivo === null ? valor + ' días' : valor + ' de ' + objetivo + ' días', 'Entrenaste'];
          }}
        />
        <Bar dataKey="dias" fill="currentColor" radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false}>
          <LabelList dataKey="dias" position="top" />
        </Bar>
        {meta !== null && <ReferenceLine y={meta} strokeDasharray="6 4" strokeWidth={2} label={{ value: 'Meta', position: 'insideTopRight' }} />}
      </BarChart>
    </ResponsiveContainer>}
    tabla={<table className="tabla-de-metricas">
      <caption className="sr-only">Asistencia semanal</caption>
      <tbody>
        {semanas.map(semana => <tr key={semana.semana}><td>{formatearAsistencia(semana)}</td></tr>)}
      </tbody>
    </table>}
  />;
}
