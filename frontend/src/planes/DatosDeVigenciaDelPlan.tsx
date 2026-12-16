import { formatearFecha } from './fechas-del-plan.ts';

/** Muestra la fecha de inicio y el vencimiento de un plan, cuando existen. */
export function DatosDeVigenciaDelPlan({ fechaDeInicio, vencimiento }: {
  fechaDeInicio: string | null;
  vencimiento: string | null;
}) {
  return <div className="datos-de-vigencia">
    <p className="row-meta">{fechaDeInicio ? 'Inicio: ' + formatearFecha(fechaDeInicio) : 'Sin fecha de inicio'}</p>
    {vencimiento && <p className="row-meta">Vence el {formatearFecha(vencimiento)}</p>}
  </div>;
}
