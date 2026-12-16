import { hoyDelServidor } from '../../planes/dominio/fecha-calendario.js';
import { RepositorioDeSolicitudes } from '../../usuarios/dominio/repositorio-de-solicitudes.js';
import { crearAlertasDelPlan } from '../dominio/crear-alertas-del-plan.js';
import type { EstrategiaDeAlerta } from '../dominio/estrategia-de-alerta.js';
import { elegirPlanesParaAlertas } from '../dominio/plan-para-alertas.js';
import { RepositorioDeAlertas } from '../dominio/repositorio-de-alertas.js';

/** RN-16: genera los avisos de vencimiento del día, sin depender de que alguien tenga la sesión iniciada. */
export class GenerarAlertasDeVencimiento {
  constructor(
    private readonly alertas: RepositorioDeAlertas,
    private readonly solicitudes: RepositorioDeSolicitudes,
    private readonly estrategias: readonly EstrategiaDeAlerta[],
    private readonly hoy: () => string = hoyDelServidor,
  ) {}

  /** Devuelve cuántos avisos correspondían hoy; los que ya existían no se duplican. */
  async ejecutar(): Promise<number> {
    const hoy = this.hoy();
    const planes = elegirPlanesParaAlertas(await this.alertas.buscarPlanesNoEliminados());
    if (planes.length === 0) return 0;
    const vinculaciones = await this.solicitudes.buscarVinculacionesActivas();
    const entrenadorDelAlumno = new Map(vinculaciones.map((vinculacion) => [vinculacion.alumnoId, vinculacion.entrenadorId]));
    const nuevas = planes.flatMap((plan) => crearAlertasDelPlan(plan, this.estrategias, hoy, entrenadorDelAlumno.get(plan.alumnoId)));
    if (nuevas.length > 0) await this.alertas.registrar(nuevas);
    return nuevas.length;
  }
}
