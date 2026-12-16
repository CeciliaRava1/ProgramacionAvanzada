import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { GraficoConTabla } from '../interfaz/GraficoConTabla.tsx';
import { estiloDelTooltip } from '../interfaz/estilo-de-graficos.ts';
import { barrasDeAlumnosPorEntrenador } from './alumnos-por-entrenador.ts';
import type { EntrenadorConAlumnos } from './metricas.ts';

/** Barras horizontales, de más a menos alumnos: los nombres largos se leen sin girarlos. */
export function GraficoDeAlumnosPorEntrenador({ filas }: { filas: EntrenadorConAlumnos[] }) {
  const barras = barrasDeAlumnosPorEntrenador(filas);

  return <GraficoConTabla
    titulo="Alumnos por entrenador"
    resumen="Cantidad de alumnos vinculados a cada entrenador, de mayor a menor."
    grafico={<ResponsiveContainer width="100%" height={barras.length * 48 + 24}>
      <BarChart data={barras} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="etiqueta" width={140} tickLine={false} />
        <Tooltip contentStyle={estiloDelTooltip} cursor={{ fillOpacity: 0.1 }} formatter={valor => [String(valor), 'Alumnos']} />
        <Bar dataKey="cantidad" fill="currentColor" radius={[0, 4, 4, 0]} barSize={24} isAnimationActive={false}>
          <LabelList dataKey="cantidad" position="right" />
        </Bar>
      </BarChart>
    </ResponsiveContainer>}
    tabla={<table className="tabla-de-metricas">
      <caption className="sr-only">Alumnos por entrenador</caption>
      <thead><tr><th scope="col">Entrenador</th><th scope="col">Alumnos</th></tr></thead>
      <tbody>
        {barras.map(barra => <tr key={barra.id}><th scope="row">{barra.etiqueta}</th><td>{barra.cantidad}</td></tr>)}
      </tbody>
    </table>}
  />;
}
