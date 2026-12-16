import {
  crearDiasPorSemana, crearFechaDeInicio, exigirPlanSinEntrenamientos, PlanVigenteNoEncontradoError, type PlanGuardado,
} from '../dominio/plan-de-entrenamiento.js';
import { RepositorioDePlanes, type CambiosDePlan } from '../dominio/repositorio-de-planes.js';
import { hoyDelServidor } from '../dominio/fecha-calendario.js';
import { elegirPlanVigente } from '../dominio/vigencia-del-plan.js';

/** Lo que el alumno define sobre su plan vigente: la fecha de inicio (US-45) y los días por semana (US-46). */
export class AjustarPlanificacionDelAlumno {
  constructor(private readonly planes: RepositorioDePlanes) {}

  async definirFechaDeInicio(alumnoId: number, valor: unknown): Promise<void> {
    // Bajo el bloqueo del alumno, que también toma el registro de entrenamientos: los dos no se cruzan (RN-08).
    await this.planes.conAlumno(alumnoId, async (transaccion) => {
      const vigente = elegirPlanVigente(await transaccion.buscarPlanes());
      if (!vigente) throw new PlanVigenteNoEncontradoError();
      exigirPlanSinEntrenamientos(await transaccion.tieneEntrenamientos(vigente.id));
      const fechaDeInicio = crearFechaDeInicio(valor, hoyDelServidor());
      if (!await transaccion.modificar(vigente.id, { fechaDeInicio })) throw new PlanVigenteNoEncontradoError();
    });
  }

  async definirDiasPorSemana(alumnoId: number, valor: unknown): Promise<void> {
    const vigente = await this.buscarVigente(alumnoId);
    await this.guardar(vigente, alumnoId, { diasPorSemana: crearDiasPorSemana(valor) });
  }

  private async buscarVigente(alumnoId: number): Promise<PlanGuardado> {
    const plan = elegirPlanVigente(await this.planes.buscarPorAlumno(alumnoId));
    if (!plan) throw new PlanVigenteNoEncontradoError();
    return plan;
  }

  private async guardar(plan: PlanGuardado, alumnoId: number, cambios: CambiosDePlan): Promise<void> {
    if (!await this.planes.modificar(plan.id, alumnoId, cambios)) throw new PlanVigenteNoEncontradoError();
  }
}
