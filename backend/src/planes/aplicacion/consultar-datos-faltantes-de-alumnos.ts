import { RepositorioDeSolicitudes } from '../../usuarios/dominio/repositorio-de-solicitudes.js';
import { detectarDatosFaltantes, type DatosFaltantes } from '../dominio/datos-faltantes-del-plan.js';
import { hoyDelServidor } from '../dominio/fecha-calendario.js';
import { RepositorioDeEjerciciosDeRutina } from '../dominio/repositorio-de-ejercicios-de-rutina.js';
import { RepositorioDePlanes } from '../dominio/repositorio-de-planes.js';
import { RepositorioDeRutinas } from '../dominio/repositorio-de-rutinas.js';
import { elegirPlanVigente, estadoDelPlan } from '../dominio/vigencia-del-plan.js';

export interface DatosFaltantesDelAlumno extends DatosFaltantes {
  alumnoId: number;
}

/** Caso de uso del entrenador: qué le falta al plan de cada uno de sus alumnos vinculados. */
export class ConsultarDatosFaltantesDeAlumnos {
  constructor(
    private readonly solicitudes: RepositorioDeSolicitudes,
    private readonly planes: RepositorioDePlanes,
    private readonly rutinas: RepositorioDeRutinas,
    private readonly ejerciciosDeRutina: RepositorioDeEjerciciosDeRutina,
    private readonly hoy: () => string = () => hoyDelServidor(),
  ) {}

  async ejecutar(entrenadorId: number): Promise<DatosFaltantesDelAlumno[]> {
    const alumnos = await this.solicitudes.buscarAlumnosAsignados(entrenadorId);
    const hoy = this.hoy();
    return Promise.all(alumnos.map(async ({ id }) => ({ alumnoId: id, ...await this.consultarAlumno(id, hoy) })));
  }

  private async consultarAlumno(alumnoId: number, hoy: string): Promise<DatosFaltantes> {
    const planes = await this.planes.buscarPorAlumno(alumnoId);
    const plan = elegirPlanVigente(planes, hoy);
    const planVencido = !plan && planes.some((elemento) => estadoDelPlan(elemento, hoy) === 'vencido');
    const [rutina] = plan ? await this.rutinas.buscarPorPlan(plan.id) : [];
    const diasConEjercicios = rutina ? (await this.ejerciciosDeRutina.listar(rutina.id)).map((ejercicio) => ejercicio.dia) : [];
    return detectarDatosFaltantes({
      plan,
      planVencido,
      rutina: rutina ? { diasDeEntrenamiento: rutina.diasDeEntrenamiento, diasConEjercicios } : null,
    });
  }
}
