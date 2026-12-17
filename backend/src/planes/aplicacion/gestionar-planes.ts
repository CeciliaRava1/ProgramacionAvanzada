import { RepositorioDeSolicitudes } from '../../usuarios/dominio/repositorio-de-solicitudes.js';
import type { Vinculacion } from '../../usuarios/dominio/solicitud-de-entrenador.js';
import {
  crearPlanDeEntrenamiento, normalizarDatosDePlan, PlanNoEncontradoError, PlanVencidoError, PlanYaExisteError, vistaDePlan,
  type DatosDePlan, type PlanConBaja, type VistaDePlan,
} from '../dominio/plan-de-entrenamiento.js';
import { RepositorioDePlanes } from '../dominio/repositorio-de-planes.js';
import { elegirPlanVigente, estadoDelPlan } from '../dominio/vigencia-del-plan.js';
import { hoyDelServidor } from '../dominio/fecha-calendario.js';

export class AccesoAPlanDenegadoError extends Error {}

function autorizarVinculo(vinculacion: Vinculacion | null, entrenadorId: number): void {
  if (vinculacion?.entrenadorId !== entrenadorId) throw new AccesoAPlanDenegadoError('No tenés permiso para acceder a los planes de este alumno.');
}

/** Planes de entrenamiento de un alumno; solo los gestiona el entrenador que creó el plan y sigue vinculado. */
export class GestionarPlanes {
  constructor(private readonly planes: RepositorioDePlanes, private readonly solicitudes: RepositorioDeSolicitudes) {}

  async crear(entrenadorId: number, alumnoId: number, datos: DatosDePlan): Promise<VistaDePlan> {
    // La vinculación y la vigencia se revisan bajo el bloqueo del alumno, así dos altas no se cruzan.
    const guardado = await this.planes.conAlumno(alumnoId, async (transaccion) => {
      autorizarVinculo(await transaccion.buscarVinculacion(), entrenadorId);
      if (elegirPlanVigente(await transaccion.buscarPlanes())) throw new PlanYaExisteError();
      return transaccion.guardar(crearPlanDeEntrenamiento(alumnoId, entrenadorId, datos));
    });
    return vistaDePlan(guardado);
  }

  async listar(entrenadorId: number, alumnoId: number): Promise<VistaDePlan[]> {
    await this.autorizar(entrenadorId, alumnoId);
    return (await this.planes.buscarPorAlumno(alumnoId))
      .filter((plan) => !plan.eliminado && !plan.finalizado && plan.entrenadorId === entrenadorId)
      .map((plan) => vistaDePlan(plan));
  }

  async modificar(entrenadorId: number, alumnoId: number, id: number, datos: DatosDePlan): Promise<VistaDePlan> {
    const plan = await this.accederParaEditar(entrenadorId, alumnoId, id);
    const normalizados = normalizarDatosDePlan(datos);
    if (!await this.planes.modificar(id, alumnoId, normalizados)) throw new PlanNoEncontradoError();
    return vistaDePlan({ ...plan, ...normalizados });
  }

  async eliminar(entrenadorId: number, alumnoId: number, id: number): Promise<void> {
    await this.acceder(entrenadorId, alumnoId, id);
    if (!await this.planes.eliminar(id, alumnoId)) throw new PlanNoEncontradoError();
  }

  /** Comprueba que el plan no eliminado sea de este entrenador y que la vinculación siga activa (US-27). */
  async acceder(entrenadorId: number, alumnoId: number, planId: number): Promise<PlanConBaja> {
    await this.autorizar(entrenadorId, alumnoId);
    const plan = (await this.planes.buscarPorAlumno(alumnoId)).find((elemento) => elemento.id === planId && !elemento.eliminado && !elemento.finalizado);
    if (!plan) throw new PlanNoEncontradoError();
    if (plan.entrenadorId !== entrenadorId) throw new AccesoAPlanDenegadoError('Solo el entrenador que creó el plan puede gestionarlo.');
    return plan;
  }

  /** Como acceder, pero además exige que el plan no esté vencido: un plan vencido solo se consulta (RN-16). */
  async accederParaEditar(entrenadorId: number, alumnoId: number, planId: number): Promise<PlanConBaja> {
    const plan = await this.acceder(entrenadorId, alumnoId, planId);
    if (estadoDelPlan(plan, hoyDelServidor()) === 'vencido') throw new PlanVencidoError();
    return plan;
  }

  private async autorizar(entrenadorId: number, alumnoId: number): Promise<void> {
    autorizarVinculo(await this.solicitudes.buscarVinculacion(alumnoId), entrenadorId);
  }
}
