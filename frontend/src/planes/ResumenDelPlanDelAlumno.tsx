import type { PlanDeEntrenamiento } from './planes.ts';
import { DatosDeVigenciaDelPlan } from './DatosDeVigenciaDelPlan.tsx';
import { FormularioDeFechaDeInicio } from './FormularioDeFechaDeInicio.tsx';
import { FormularioDeDiasPorSemana } from './FormularioDeDiasPorSemana.tsx';

/** Datos del plan vigente del alumno y los dos formularios que le corresponden (fecha y días). */
export function ResumenDelPlanDelAlumno({ plan, alGuardar }: {
  plan: PlanDeEntrenamiento;
  alGuardar: () => void;
}) {
  return <div className="resumen-del-plan">
    <h3 className="nombre-del-plan-del-alumno">{plan.nombre}</h3>
    <p className="objetivo-del-plan">{plan.objetivo}</p>
    <DatosDeVigenciaDelPlan fechaDeInicio={plan.fechaDeInicio} vencimiento={plan.vencimiento} />
    {plan.fechaDeInicio === null && <FormularioDeFechaDeInicio alGuardar={alGuardar} />}
    <FormularioDeDiasPorSemana key={plan.diasPorSemana ?? 'sin-dias'} valorActual={plan.diasPorSemana} alGuardar={alGuardar} />
  </div>;
}
