import { formatearFecha } from './fechas-del-plan.ts';
import { etiquetaDeEstado, type PlanHistorico } from './planificacion-historial.ts';

/** Un plan del historial: nombre, estado, vencimiento, entrenador y nombres de sus rutinas. */
export function TarjetaDePlanHistorico({ plan }: { plan: PlanHistorico }) {
  const entrenador = plan.entrenador ? plan.entrenador.nombre + ' ' + plan.entrenador.apellido : 'Sin entrenador';
  const rutinas = plan.rutinas.map(rutina => rutina.nombre).join(', ');

  return <article className="resumen-del-plan" aria-labelledby={'plan-historico-' + plan.id}>
    <div className="encabezado-del-plan">
      <h3 id={'plan-historico-' + plan.id}>{plan.nombre}</h3>
      <span className="badge">{etiquetaDeEstado(plan.estado)}</span>
    </div>
    <p className="row-meta">{plan.vencimiento ? 'Vence el ' + formatearFecha(plan.vencimiento) : 'Sin fecha de inicio'}</p>
    <p className="row-meta">Entrenador: {entrenador}</p>
    <p className="row-meta">Rutinas: {rutinas || 'sin rutinas'}</p>
  </article>;
}
