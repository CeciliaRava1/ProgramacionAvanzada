import { GestionarPlanes } from './gestionar-planes.js';
import { RepositorioDeRutinas } from '../dominio/repositorio-de-rutinas.js';
import {
  comprobarAjusteDeDias, crearRutina, exigirDiasDelPlan, exigirPlanSinRutina, normalizarDatosDeRutina, RutinaNoEncontradaError,
  type DatosDeRutina, type RutinaGuardada,
} from '../dominio/rutina.js';

function rutinaPublica({ id, planId, nombre, descripcion, diasDeEntrenamiento }: RutinaGuardada): RutinaGuardada {
  return { id, planId, nombre, descripcion, diasDeEntrenamiento };
}

/** Las rutinas (los días de entrenamiento) cuelgan directamente del plan. */
export class GestionarRutinas {
  constructor(private readonly rutinas: RepositorioDeRutinas, private readonly planes: GestionarPlanes) {}

  async listar(entrenadorId: number, alumnoId: number, planId: number): Promise<RutinaGuardada[]> {
    await this.autorizar(entrenadorId, alumnoId, planId);
    return (await this.rutinas.buscarPorPlan(planId)).map(rutinaPublica);
  }

  /** US-30: la rutina nace con los días que el alumno eligió; un plan tiene una sola rutina. */
  async crear(entrenadorId: number, alumnoId: number, planId: number, datos: DatosDeRutina): Promise<RutinaGuardada> {
    await this.autorizarEdicion(entrenadorId, alumnoId, planId);
    // Primero los datos (400) y después las reglas del plan (409).
    const validos = normalizarDatosDeRutina(datos);
    const guardada = await this.rutinas.conPlan(planId, async (transaccion) => {
      const dias = exigirDiasDelPlan(await transaccion.buscarDiasDelPlan());
      exigirPlanSinRutina(await transaccion.buscarRutinas());
      return transaccion.guardar(crearRutina(planId, validos, dias));
    });
    return rutinaPublica(guardada);
  }

  async modificar(entrenadorId: number, alumnoId: number, planId: number, id: number, datos: DatosDeRutina): Promise<RutinaGuardada> {
    await this.autorizarEdicion(entrenadorId, alumnoId, planId);
    const { nombre, descripcion } = normalizarDatosDeRutina(datos);
    const guardada = await this.rutinas.modificar(id, planId, { nombre, descripcion });
    if (!guardada) throw new RutinaNoEncontradaError();
    return rutinaPublica(guardada);
  }

  /** US-31: iguala los días de la rutina a los que el alumno eligió en su plan, sin tocar los entrenamientos. */
  async ajustarDias(entrenadorId: number, alumnoId: number, planId: number, id: number): Promise<RutinaGuardada> {
    await this.autorizarEdicion(entrenadorId, alumnoId, planId);
    const ajustada = await this.rutinas.conPlan(planId, async (transaccion) => {
      if (!(await transaccion.buscarRutinas()).some((rutina) => rutina.id === id)) throw new RutinaNoEncontradaError();
      const dias = exigirDiasDelPlan(await transaccion.buscarDiasDelPlan());
      comprobarAjusteDeDias(dias, await transaccion.diaMaximoDeEjercicios(id));
      return transaccion.modificarDias(id, dias);
    });
    if (!ajustada) throw new RutinaNoEncontradaError();
    return rutinaPublica(ajustada);
  }

  /** US-32: quita la rutina y sus ejercicios; el plan y los entrenamientos se conservan. */
  async eliminar(entrenadorId: number, alumnoId: number, planId: number, id: number): Promise<void> {
    await this.autorizarEdicion(entrenadorId, alumnoId, planId);
    if (!await this.rutinas.eliminar(id, planId)) throw new RutinaNoEncontradaError();
  }

  private async autorizar(entrenadorId: number, alumnoId: number, planId: number): Promise<void> {
    await this.planes.acceder(entrenadorId, alumnoId, planId);
  }

  private async autorizarEdicion(entrenadorId: number, alumnoId: number, planId: number): Promise<void> {
    await this.exigirPlanEditable(entrenadorId, alumnoId, planId);
  }

  /** Lo usan también los ejercicios de la rutina: con el plan vencido no se agregan, cambian ni quitan. */
  async exigirPlanEditable(entrenadorId: number, alumnoId: number, planId: number): Promise<void> {
    await this.planes.accederParaEditar(entrenadorId, alumnoId, planId);
  }
}
