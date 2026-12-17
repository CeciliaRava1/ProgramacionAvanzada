import { GestionarRutinas } from './gestionar-rutinas.js';
import { EjercicioNoEncontradoError } from '../dominio/ejercicio.js';
import { validarEjercicioDeRutina, type DatosDeEjercicioDeRutina } from '../dominio/ejercicio-de-rutina.js';
import { RepositorioDeEjercicios } from '../dominio/repositorio-de-ejercicios.js';
import { RepositorioDeEjerciciosDeRutina } from '../dominio/repositorio-de-ejercicios-de-rutina.js';
import { RutinaNoEncontradaError, type RutinaGuardada } from '../dominio/rutina.js';

export class GestionarEjerciciosDeRutina {
  constructor(
    private readonly ejerciciosDeRutina: RepositorioDeEjerciciosDeRutina,
    private readonly catalogo: RepositorioDeEjercicios,
    private readonly rutinas: GestionarRutinas,
  ) {}

  async listar(entrenadorId: number, alumnoId: number, planId: number, rutinaId: number) {
    await this.autorizar(entrenadorId, alumnoId, planId, rutinaId);
    return this.ejerciciosDeRutina.listar(rutinaId);
  }

  async agregar(entrenadorId: number, alumnoId: number, planId: number, rutinaId: number, ejercicioId: number, datos: DatosDeEjercicioDeRutina) {
    await this.rutinas.exigirPlanEditable(entrenadorId, alumnoId, planId);
    const rutina = await this.autorizar(entrenadorId, alumnoId, planId, rutinaId);
    const validados = validarEjercicioDeRutina(datos, rutina.diasDeEntrenamiento);
    if (!await this.catalogo.buscarPorId(ejercicioId)) throw new EjercicioNoEncontradoError();
    return this.ejerciciosDeRutina.guardar(rutinaId, ejercicioId, validados);
  }

  async modificar(entrenadorId: number, alumnoId: number, planId: number, rutinaId: number, id: number, datos: DatosDeEjercicioDeRutina) {
    await this.rutinas.exigirPlanEditable(entrenadorId, alumnoId, planId);
    const rutina = await this.autorizar(entrenadorId, alumnoId, planId, rutinaId);
    const guardado = await this.ejerciciosDeRutina.modificar(rutinaId, id, validarEjercicioDeRutina(datos, rutina.diasDeEntrenamiento));
    if (!guardado) throw new EjercicioNoEncontradoError();
    return guardado;
  }

  async eliminar(entrenadorId: number, alumnoId: number, planId: number, rutinaId: number, id: number) {
    await this.rutinas.exigirPlanEditable(entrenadorId, alumnoId, planId);
    await this.autorizar(entrenadorId, alumnoId, planId, rutinaId);
    if (!await this.ejerciciosDeRutina.eliminar(rutinaId, id)) throw new EjercicioNoEncontradoError();
  }

  private async autorizar(entrenadorId: number, alumnoId: number, planId: number, rutinaId: number): Promise<RutinaGuardada> {
    const rutina = (await this.rutinas.listar(entrenadorId, alumnoId, planId)).find((elemento) => elemento.id === rutinaId);
    if (!rutina) throw new RutinaNoEncontradaError();
    return rutina;
  }
}
