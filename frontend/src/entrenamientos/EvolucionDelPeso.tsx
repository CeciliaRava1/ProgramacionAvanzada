import { useId, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatearFecha } from '../planes/fechas-del-plan.ts';
import { GraficoConTabla } from '../interfaz/GraficoConTabla.tsx';
import { ALTO_DEL_GRAFICO, estiloDelTooltip } from '../interfaz/estilo-de-graficos.ts';
import { claveDeEjercicio, puntosDeEvolucion } from './datos-de-graficos.ts';
import { formatearKilos } from './formato-de-metricas.ts';
import type { MetricasDeEjercicio } from './metricas-de-entrenamiento.ts';

/** Peso máximo de un ejercicio en cada fecha entrenada; se elige el ejercicio en un desplegable. */
export function EvolucionDelPeso({ ejercicios }: { ejercicios: MetricasDeEjercicio[] }) {
  const [clave, setClave] = useState(() => claveDeEjercicio(ejercicios[0]));
  const idDelSelector = useId();
  const ejercicio = ejercicios.find(candidato => claveDeEjercicio(candidato) === clave) ?? ejercicios[0];

  return <GraficoConTabla
    titulo="Evolución del peso"
    resumen={'Peso máximo levantado en ' + ejercicio.nombre + ' cada día que lo entrenaste.'}
    controles={ejercicios.length > 1 &&
      <div className="selector-del-grafico">
        <label htmlFor={idDelSelector}>Ejercicio</label>
        <select id={idDelSelector} className="field" value={claveDeEjercicio(ejercicio)} onChange={evento => setClave(evento.target.value)}>
          {ejercicios.map(opcion => <option key={claveDeEjercicio(opcion)} value={claveDeEjercicio(opcion)}>{opcion.nombre}</option>)}
        </select>
      </div>}
    grafico={<ResponsiveContainer width="100%" height={ALTO_DEL_GRAFICO}>
      <LineChart data={puntosDeEvolucion(ejercicio)} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="etiqueta" />
        <YAxis width={48} unit=" kg" allowDecimals={false} />
        <Tooltip contentStyle={estiloDelTooltip} formatter={valor => [formatearKilos(Number(valor)), 'Peso máximo']} />
        <Line type="monotone" dataKey="valor" stroke="currentColor" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>}
    tabla={<table className="tabla-de-metricas">
      <caption className="sr-only">Evolución del peso · {ejercicio.nombre}</caption>
      <thead><tr><th scope="col">Fecha</th><th scope="col">Peso máximo</th></tr></thead>
      <tbody>
        {ejercicio.evolucionDelPeso.map(punto => <tr key={punto.fecha}>
          <th scope="row">{formatearFecha(punto.fecha)}</th>
          <td>{formatearKilos(punto.pesoMaximoKg)}</td>
        </tr>)}
      </tbody>
    </table>}
  />;
}
