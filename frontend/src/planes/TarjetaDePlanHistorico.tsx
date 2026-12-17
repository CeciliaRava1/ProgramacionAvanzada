import { formatearFecha } from './fechas-del-plan.ts';
import { etiquetaDeEstado, type PlanHistorico } from './planificacion-historial.ts';
import { RutinaDelHistorial } from './RutinaDelHistorial.tsx';

/** Un plan del historial: nombre, estado, vencimiento, entrenador y sus rutinas, que se pueden abrir para consultarlas. */
export function TarjetaDePlanHistorico({ plan, rutinaAbierta, alAbrirRutina }: {
  plan: PlanHistorico;
  rutinaAbierta: number | null;
  alAbrirRutina: (rutinaId: number | null) => void;
}) {
  const entrenador = plan.entrenador ? plan.entrenador.nombre + ' ' + plan.entrenador.apellido : 'Sin entrenador';

  return <article className="resumen-del-plan" aria-labelledby={'plan-historico-' + plan.id}>
    <div className="encabezado-del-plan">
      <h3 id={'plan-historico-' + plan.id}>{plan.nombre}</h3>
      <span className="badge">{etiquetaDeEstado(plan.estado)}</span>
    </div>
    <p className="row-meta">{plan.vencimiento ? 'Vence el ' + formatearFecha(plan.vencimiento) : 'Sin fecha de inicio'}</p>
    <p className="row-meta">Entrenador: {entrenador}</p>
    {plan.rutinas.length === 0
      ? <p className="row-meta">Rutinas: sin rutinas</p>
      : <ul className="list" aria-label={'Rutinas de ' + plan.nombre}>
        {plan.rutinas.map(rutina => {
          const abierta = rutinaAbierta === rutina.id;
          return <li key={rutina.id}>
            <button type="button" className="secondary" aria-expanded={abierta} onClick={() => alAbrirRutina(abierta ? null : rutina.id)}>
              {abierta ? 'Ocultar' : 'Ver'} rutina «{rutina.nombre}»
            </button>
            {abierta && <RutinaDelHistorial rutinaId={rutina.id} planId={plan.id} />}
          </li>;
        })}
      </ul>}
  </article>;
}
