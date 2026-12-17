import { RepositorioDePlanes } from '../dominio/repositorio-de-planes.js';
import { vistaDePlan, type VistaDePlan } from '../dominio/plan-de-entrenamiento.js';
import { RepositorioDeRutinas } from '../dominio/repositorio-de-rutinas.js';
import { RutinaNoEncontradaError, type RutinaGuardada } from '../dominio/rutina.js';
import { RepositorioDeEjerciciosDeRutina } from '../dominio/repositorio-de-ejercicios-de-rutina.js';
import { RepositorioDeUsuarios } from '../../usuarios/dominio/repositorio-de-usuarios.js';
import { elegirPlanVigente, estadoDelPlan, type EstadoDePlan } from '../dominio/vigencia-del-plan.js';
import { hoyDelServidor } from '../dominio/fecha-calendario.js';

export interface VistaDePlanificacion {
  plan: VistaDePlan | null;
  rutinas: RutinaGuardada[];
}

export interface EntrenadorDeHistorial {
  id: number;
  nombre: string;
  apellido: string;
}

export interface PlanDeHistorial {
  id: number;
  nombre: string;
  objetivo: string;
  fechaDeInicio: string | null;
  vencimiento: string | null;
  diasPorSemana: number | null;
  estado: EstadoDePlan;
  entrenador: EntrenadorDeHistorial | null;
  rutinas: Pick<RutinaGuardada, 'id' | 'nombre' | 'descripcion' | 'diasDeEntrenamiento'>[];
}

function rutinaPublica({ id, planId, nombre, descripcion, diasDeEntrenamiento }: RutinaGuardada): RutinaGuardada {
  return { id, planId, nombre, descripcion, diasDeEntrenamiento };
}

/** La consulta propia depende de la identidad del alumno, no de un vínculo con un entrenador. */
export class PlanificacionDelAlumno {
  constructor(
    private readonly planes: RepositorioDePlanes,
    private readonly rutinas: RepositorioDeRutinas,
    private readonly ejerciciosDeRutina: RepositorioDeEjerciciosDeRutina,
    private readonly usuarios: RepositorioDeUsuarios,
  ) {}

  async obtener(alumnoId: number): Promise<VistaDePlanificacion> {
    const plan = elegirPlanVigente(await this.planes.buscarPorAlumno(alumnoId));
    if (!plan) return { plan: null, rutinas: [] };
    return {
      plan: vistaDePlan(plan),
      rutinas: (await this.rutinas.buscarPorPlan(plan.id)).map(rutinaPublica),
    };
  }

  /** Todos los planes del alumno, vigentes, vencidos y eliminados, con sus rutinas (RN-18). */
  async historial(alumnoId: number): Promise<{ planes: PlanDeHistorial[] }> {
    const planes = await this.planes.buscarPorAlumno(alumnoId);
    const rutinas = await this.rutinas.buscarPorPlanes(planes.map((plan) => plan.id));
    const entrenadores = await this.buscarEntrenadores(planes.map((plan) => plan.entrenadorId));
    const hoy = hoyDelServidor();
    return {
      planes: planes.map((plan) => ({
        id: plan.id,
        nombre: plan.nombre,
        objetivo: plan.objetivo,
        fechaDeInicio: plan.fechaDeInicio,
        vencimiento: vistaDePlan(plan).vencimiento,
        diasPorSemana: plan.diasPorSemana,
        estado: estadoDelPlan(plan, hoy),
        entrenador: plan.entrenadorId === null ? null : entrenadores.get(plan.entrenadorId) ?? null,
        rutinas: rutinas.filter((rutina) => rutina.planId === plan.id).map(({ id, nombre, descripcion, diasDeEntrenamiento }) => ({ id, nombre, descripcion, diasDeEntrenamiento })),
      })),
    };
  }

  async obtenerRutina(alumnoId: number, rutinaId: number) {
    const planificacion = await this.obtener(alumnoId);
    const rutina = planificacion.rutinas.find((elemento) => elemento.id === rutinaId);
    if (!rutina) throw new RutinaNoEncontradaError();
    return this.conEjercicios(rutina);
  }

  /** RN-18: una rutina de cualquier plan propio (vigente, vencido, finalizado o eliminado), solo para consulta. */
  async obtenerRutinaDelHistorial(alumnoId: number, rutinaId: number) {
    const planes = await this.planes.buscarPorAlumno(alumnoId);
    const rutina = (await this.rutinas.buscarPorPlanes(planes.map((plan) => plan.id))).find((elemento) => elemento.id === rutinaId);
    if (!rutina) throw new RutinaNoEncontradaError();
    return this.conEjercicios(rutinaPublica(rutina));
  }

  private async conEjercicios(rutina: RutinaGuardada) {
    const rutinaId = rutina.id;
    const ejercicios = (await this.ejerciciosDeRutina.listar(rutinaId)).map(({
      id, rutinaId: idDeRutina, ejercicioId, dia, cantidadDeSeries, tipoDeMedicion, repeticionesRecomendadas, duracionRecomendadaEnSegundos,
      pesoRecomendadoKg, descansoEnSegundos, rirRecomendado, ejercicio,
    }) => ({
      id, rutinaId: idDeRutina, ejercicioId, dia, cantidadDeSeries, tipoDeMedicion, repeticionesRecomendadas, duracionRecomendadaEnSegundos,
      pesoRecomendadoKg, descansoEnSegundos, rirRecomendado,
      ejercicio: {
        id: ejercicio.id, nombre: ejercicio.nombre, parteDelCuerpo: ejercicio.parteDelCuerpo, equipamiento: ejercicio.equipamiento,
        musculoObjetivo: ejercicio.musculoObjetivo, instrucciones: ejercicio.instrucciones,
      },
    }));
    return { rutina, ejercicios };
  }

  private async buscarEntrenadores(entrenadorIds: (number | null)[]): Promise<Map<number, EntrenadorDeHistorial>> {
    const entrenadores = new Map<number, EntrenadorDeHistorial>();
    for (const id of new Set(entrenadorIds)) {
      if (id === null) continue;
      const usuario = await this.usuarios.buscarPorId(id);
      if (usuario) entrenadores.set(id, { id, nombre: usuario.nombre, apellido: usuario.apellido });
    }
    return entrenadores;
  }
}
