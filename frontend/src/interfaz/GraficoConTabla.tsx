import { useId, useState, type ReactNode } from 'react';

/**
 * Marco común de los gráficos: título, una frase que dice qué muestra y el botón "Ver como tabla".
 * La tabla da los mismos datos a quien no puede o no quiere leer el gráfico.
 */
export function GraficoConTabla({ titulo, resumen, grafico, tabla, controles }: {
  titulo: string;
  resumen: string;
  grafico: ReactNode;
  tabla: ReactNode;
  controles?: ReactNode;
}) {
  const [verTabla, setVerTabla] = useState(false);
  const id = useId();

  return <section className="grafico" aria-labelledby={id}>
    <div className="section-head">
      <h3 id={id}>{titulo}</h3>
      <button type="button" className="text-button" aria-pressed={verTabla} onClick={() => setVerTabla(valor => !valor)}>
        {verTabla ? 'Ver gráfico' : 'Ver como tabla'}
      </button>
    </div>
    <p className="small muted">{resumen}</p>
    {controles}
    {verTabla ? tabla : <div className="lienzo-del-grafico" role="img" aria-label={titulo + '. ' + resumen}>{grafico}</div>}
  </section>;
}
