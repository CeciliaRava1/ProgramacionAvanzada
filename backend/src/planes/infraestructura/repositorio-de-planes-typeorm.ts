import { DataSource, EntityManager, EntitySchema, IsNull } from 'typeorm';
import type { Vinculacion } from '../../usuarios/dominio/solicitud-de-entrenador.js';
import { EsquemaDeUsuario } from '../../usuarios/infraestructura/repositorio-de-usuarios-typeorm.js';
import { EsquemaDeVinculacion } from '../../usuarios/infraestructura/repositorio-de-solicitudes-typeorm.js';
import type { PlanConBaja, PlanDeEntrenamiento, PlanGuardado } from '../dominio/plan-de-entrenamiento.js';
import { RepositorioDePlanes, type CambiosDePlan, type TransaccionDePlanes } from '../dominio/repositorio-de-planes.js';

type PlanAlmacenado = PlanDeEntrenamiento & { fechaBaja?: Date | null; fechaDeFinalizacion?: Date | null };

export const EsquemaDePlan = new EntitySchema<PlanAlmacenado>({
  name: 'PlanDeEntrenamiento', tableName: 'planes_de_entrenamiento',
  columns: {
    id: { type: 'int', unsigned: true, primary: true, generated: 'increment' },
    alumnoId: { name: 'alumno_id', type: 'int', unsigned: true },
    entrenadorId: { name: 'entrenador_id', type: 'int', unsigned: true, nullable: true },
    nombre: { type: 'varchar', length: 200 },
    objetivo: { type: 'text' },
    fechaDeInicio: { name: 'fecha_de_inicio', type: 'date', nullable: true },
    diasPorSemana: { name: 'dias_por_semana', type: 'tinyint', unsigned: true, nullable: true },
    fechaBaja: { name: 'fecha_baja', type: 'datetime', precision: 3, nullable: true, deleteDate: true, select: false },
    fechaDeFinalizacion: { name: 'fecha_de_finalizacion', type: 'datetime', precision: 3, nullable: true, select: false },
  },
});

/** Lee los planes del alumno con su baja lógica y su finalización (RN-06), derivadas de fecha_baja y fecha_de_finalizacion. */
export async function buscarPlanesDelAlumno(gestor: EntityManager, alumnoId: number): Promise<PlanConBaja[]> {
  const almacenados = await gestor.getRepository(EsquemaDePlan).createQueryBuilder('plan')
    .withDeleted().addSelect('plan.fechaBaja').addSelect('plan.fechaDeFinalizacion')
    .where('plan.alumnoId = :alumnoId', { alumnoId }).orderBy('plan.id', 'DESC').getMany();
  return almacenados.map(({ fechaBaja, fechaDeFinalizacion, ...plan }) => ({
    ...plan, id: plan.id as number, eliminado: fechaBaja != null, finalizado: fechaDeFinalizacion != null,
  }));
}

export class RepositorioDePlanesTypeOrm extends RepositorioDePlanes {
  constructor(private readonly baseDeDatos: DataSource) { super(); }

  buscarPorAlumno(alumnoId: number): Promise<PlanConBaja[]> {
    return buscarPlanesDelAlumno(this.baseDeDatos.manager, alumnoId);
  }

  async modificar(id: number, alumnoId: number, cambios: CambiosDePlan): Promise<boolean> {
    const resultado = await this.baseDeDatos.getRepository(EsquemaDePlan).update({ id, alumnoId, fechaBaja: IsNull() }, cambios);
    return Boolean(resultado.affected);
  }

  async eliminar(id: number, alumnoId: number): Promise<boolean> {
    const resultado = await this.baseDeDatos.getRepository(EsquemaDePlan).softDelete({ id, alumnoId, fechaBaja: IsNull() });
    return Boolean(resultado.affected);
  }

  async conAlumno<T>(alumnoId: number, accion: (transaccion: TransaccionDePlanes) => Promise<T>): Promise<T> {
    return this.baseDeDatos.transaction(async (gestor) => {
      // Si el alumno no existe, no hay fila que bloquear; la vinculación inexistente rechaza la operación.
      await gestor.getRepository(EsquemaDeUsuario).findOne({ where: { id: alumnoId, rol: 'alumno' }, lock: { mode: 'pessimistic_write' } });
      return accion({
        buscarVinculacion: () => gestor.getRepository(EsquemaDeVinculacion).findOneBy({ alumnoId }) as Promise<Vinculacion | null>,
        buscarPlanes: () => buscarPlanesDelAlumno(gestor, alumnoId),
        guardar: (plan) => gestor.getRepository(EsquemaDePlan).save(plan) as Promise<PlanGuardado>,
        modificar: async (id, cambios) => Boolean((await gestor.getRepository(EsquemaDePlan).update({ id, alumnoId, fechaBaja: IsNull() }, cambios)).affected),
        // El registro de entrenamientos toma el mismo bloqueo del alumno, así esta lectura no se cruza con uno nuevo.
        tieneEntrenamientos: async (planId) => (await gestor.query('SELECT 1 FROM entrenamientos WHERE plan_id = ? LIMIT 1', [planId])).length > 0,
      });
    });
  }
}
