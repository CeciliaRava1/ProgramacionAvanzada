import { useState } from 'react';
import type { PlanDeEntrenamiento } from './planes.ts';
import { DatosDeVigenciaDelPlan } from './DatosDeVigenciaDelPlan.tsx';
import { FormularioDeFechaDeInicio } from './FormularioDeFechaDeInicio.tsx';
import { FormularioDeDiasPorSemana } from './FormularioDeDiasPorSemana.tsx';

/** Datos del plan vigente del alumno y los dos formularios que le corresponden (fecha y días). */
export function ResumenDelPlanDelAlumno({ plan, alGuardar }: {
  plan: PlanDeEntrenamiento;
  alGuardar: () => void;
}) {
  const [cambiandoFecha, setCambiandoFecha] = useState(false);

  return <div className="resumen-del-plan">
    <h3 className="nombre-del-plan-del-alumno">{plan.nombre}</h3>
    <p className="objetivo-del-plan">{plan.objetivo}</p>
    <DatosDeVigenciaDelPlan fechaDeInicio={plan.fechaDeInicio} vencimiento={plan.vencimiento} />
    {plan.fechaDeInicio === null && <FormularioDeFechaDeInicio alGuardar={alGuardar} />}
    {plan.fechaDeInicio !== null && !cambiandoFecha &&
      <div className="form-actions en-linea">
        <button type="button" className="secondary" onClick={() => setCambiandoFecha(true)}>Cambiar fecha de inicio</button>
      </div>}
    {plan.fechaDeInicio !== null && cambiandoFecha &&
      <FormularioDeFechaDeInicio
        valorInicial={plan.fechaDeInicio}
        alCancelar={() => setCambiandoFecha(false)}
        alGuardar={() => { setCambiandoFecha(false); alGuardar(); }}
      />}
    <FormularioDeDiasPorSemana key={plan.diasPorSemana ?? 'sin-dias'} valorActual={plan.diasPorSemana} alGuardar={alGuardar} />
  </div>;
}
