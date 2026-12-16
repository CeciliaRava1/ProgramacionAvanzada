import { DataSource, EntitySchema, type EntityManager } from 'typeorm';
import { PlanNoEncontradoError, type PlanGuardado } from '../dominio/plan-de-entrenamiento.js';
import { RepositorioDeRutinas, type TransaccionDeRutinas } from '../dominio/repositorio-de-rutinas.js';
import type { Rutina, RutinaGuardada } from '../dominio/rutina.js';
import { EsquemaDePlan } from './repositorio-de-planes-typeorm.js';

export const EsquemaDeRutina = new EntitySchema<Rutina>({
  name: 'Rutina', tableName: 'rutinas',
  columns: {
    id: { type: 'int', unsigned: true, primary: true, generated: 'increment' },
    planId: { name: 'plan_id', type: 'int', unsigned: true },
    nombre: { type: 'varchar', length: 200 },
    descripcion: { type: 'text', nullable: true },
    diasDeEntrenamiento: { name: 'dias_de_entrenamiento', type: 'tinyint', unsigned: true },
  },
});

/** Bloquea el plan no eliminado para coordinar las escrituras con su eliminación lógica. */
export async function bloquearPlan(gestor: EntityManager, planId: number): Promise<PlanGuardado> {
  const plan = await gestor.getRepository(EsquemaDePlan).createQueryBuilder('plan')
    .where('plan.id = :planId AND plan.fechaBaja IS NULL', { planId }).setLock('pessimistic_write').getOne();
  if (!plan) throw new PlanNoEncontradoError();
  return plan as PlanGuardado;
}

export class RepositorioDeRutinasTypeOrm extends RepositorioDeRutinas {
  constructor(private readonly baseDeDatos: DataSource) { super(); }

  conPlan<T>(planId: number, accion: (transaccion: TransaccionDeRutinas) => Promise<T>): Promise<T> {
    return this.baseDeDatos.transaction(async (gestor) => {
      const plan = await bloquearPlan(gestor, planId);
      return accion({
        buscarDiasDelPlan: async () => plan.diasPorSemana,
        buscarRutinas: () => gestor.getRepository(EsquemaDeRutina).find({ where: { planId }, order: { id: 'ASC' } }) as Promise<RutinaGuardada[]>,
        guardar: (rutina) => gestor.getRepository(EsquemaDeRutina).save(rutina) as Promise<RutinaGuardada>,
        diaMaximoDeEjercicios: async (rutinaId) => {
          const { maximo } = await gestor.createQueryBuilder().select('MAX(ejercicio.dia)', 'maximo')
            .from('ejercicios_de_rutina', 'ejercicio').where('ejercicio.rutina_id = :rutinaId', { rutinaId }).getRawOne();
          return maximo === null || maximo === undefined ? null : Number(maximo);
        },
        modificarDias: async (id, diasDeEntrenamiento) => {
          const resultado = await gestor.getRepository(EsquemaDeRutina).update({ id, planId }, { diasDeEntrenamiento });
          return resultado.affected ? await gestor.getRepository(EsquemaDeRutina).findOneBy({ id, planId }) as RutinaGuardada : null;
        },
      });
    });
  }

  buscarPorPlan(planId: number): Promise<RutinaGuardada[]> {
    return this.baseDeDatos.getRepository(EsquemaDeRutina).createQueryBuilder('rutina')
      .innerJoin(EsquemaDePlan.options.name, 'plan', 'plan.id = rutina.planId AND plan.fechaBaja IS NULL')
      .where('rutina.planId = :planId', { planId }).orderBy('rutina.id', 'ASC').getMany() as Promise<RutinaGuardada[]>;
  }

  buscarPorPlanes(planIds: number[]): Promise<RutinaGuardada[]> {
    if (planIds.length === 0) return Promise.resolve([]);
    return this.baseDeDatos.getRepository(EsquemaDeRutina).createQueryBuilder('rutina')
      .where('rutina.planId IN (:...planIds)', { planIds }).orderBy('rutina.id', 'ASC').getMany() as Promise<RutinaGuardada[]>;
  }

  modificar(id: number, planId: number, datos: Pick<Rutina, 'nombre' | 'descripcion'>): Promise<RutinaGuardada | null> {
    return this.baseDeDatos.transaction(async (gestor) => {
      await bloquearPlan(gestor, planId);
      const resultado = await gestor.getRepository(EsquemaDeRutina).update({ id, planId }, datos);
      return resultado.affected ? await gestor.getRepository(EsquemaDeRutina).findOneBy({ id, planId }) as RutinaGuardada : null;
    });
  }

  eliminar(id: number, planId: number): Promise<boolean> {
    return this.baseDeDatos.transaction(async (gestor) => {
      await bloquearPlan(gestor, planId);
      const rutina = await gestor.getRepository(EsquemaDeRutina).findOneBy({ id, planId });
      if (!rutina) return false;
      // Los ejercicios cuelgan de la rutina por clave foránea: se quitan primero, en la misma transacción.
      await gestor.createQueryBuilder().delete().from('ejercicios_de_rutina').where('rutina_id = :id', { id }).execute();
      await gestor.getRepository(EsquemaDeRutina).delete({ id, planId });
      return true;
    });
  }
}
