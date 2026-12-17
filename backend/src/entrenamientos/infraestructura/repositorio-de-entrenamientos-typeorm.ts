import { DataSource, EntitySchema, In, type EntityManager } from 'typeorm';
import type { Ejercicio } from '../../planes/dominio/ejercicio.js';
import type { TipoDeMedicion, EjercicioDeRutina } from '../../planes/dominio/ejercicio-de-rutina.js';
import type { RutinaGuardada } from '../../planes/dominio/rutina.js';
import { EsquemaDeEjercicio } from '../../planes/infraestructura/repositorio-de-ejercicios-typeorm.js';
import { EsquemaDeEjercicioDeRutina } from '../../planes/infraestructura/repositorio-de-ejercicios-de-rutina-typeorm.js';
import { buscarPlanesDelAlumno } from '../../planes/infraestructura/repositorio-de-planes-typeorm.js';
import { bloquearPlan, EsquemaDeRutina } from '../../planes/infraestructura/repositorio-de-rutinas-typeorm.js';
import type { Vinculacion } from '../../usuarios/dominio/solicitud-de-entrenador.js';
import { EsquemaDeUsuario } from '../../usuarios/infraestructura/repositorio-de-usuarios-typeorm.js';
import { EsquemaDeVinculacion } from '../../usuarios/infraestructura/repositorio-de-solicitudes-typeorm.js';
import type { EjercicioARegistrar, EjercicioRealizado, EntrenamientoGuardado, EntrenamientoNuevo, SerieRealizada } from '../dominio/entrenamiento.js';
import { RepositorioDeEntrenamientos, type EjercicioDeRutinaDelPlan, type TransaccionDeRegistro } from '../dominio/repositorio-de-entrenamientos.js';

interface EntrenamientoAlmacenado {
  id?: number;
  alumnoId: number;
  planId: number;
  dia: number;
  fecha: string;
  registradoEn?: Date;
  modificadoEn?: Date | null;
}

interface EjercicioDeEntrenamientoAlmacenado {
  id?: number;
  entrenamientoId: number;
  ejercicioDeRutinaId: number | null;
  ejercicioId: number;
  orden: number;
  tipoDeMedicion: TipoDeMedicion;
  seriesPrescritas: number;
  repeticionesPrescritas: number | null;
  duracionPrescritaEnSegundos: number | null;
  pesoPrescritoKg: number | null;
  rirPrescrito: number | null;
}

interface SerieAlmacenada extends SerieRealizada {
  id?: number;
  ejercicioDeEntrenamientoId: number;
}

const decimalComoNumero = { to: (valor: number | null) => valor, from: (valor: string | null) => valor === null ? null : Number(valor) };

export const EsquemaDeEntrenamiento = new EntitySchema<EntrenamientoAlmacenado>({
  name: 'Entrenamiento', tableName: 'entrenamientos',
  columns: {
    id: { type: 'int', unsigned: true, primary: true, generated: 'increment' },
    alumnoId: { name: 'alumno_id', type: 'int', unsigned: true },
    planId: { name: 'plan_id', type: 'int', unsigned: true },
    dia: { type: 'tinyint', unsigned: true },
    fecha: { type: 'date' },
    registradoEn: { name: 'registrado_en', type: 'datetime', precision: 3, createDate: true },
    modificadoEn: { name: 'modificado_en', type: 'datetime', precision: 3, nullable: true },
  },
});

export const EsquemaDeEjercicioDeEntrenamiento = new EntitySchema<EjercicioDeEntrenamientoAlmacenado>({
  name: 'EjercicioDeEntrenamiento', tableName: 'ejercicios_de_entrenamiento',
  columns: {
    id: { type: 'int', unsigned: true, primary: true, generated: 'increment' },
    entrenamientoId: { name: 'entrenamiento_id', type: 'int', unsigned: true },
    ejercicioDeRutinaId: { name: 'ejercicio_de_rutina_id', type: 'int', unsigned: true, nullable: true },
    ejercicioId: { name: 'ejercicio_id', type: 'int', unsigned: true },
    orden: { type: 'smallint', unsigned: true },
    tipoDeMedicion: { name: 'tipo_de_medicion', type: 'varchar', length: 12 },
    seriesPrescritas: { name: 'series_prescritas', type: 'tinyint', unsigned: true },
    repeticionesPrescritas: { name: 'repeticiones_prescritas', type: 'smallint', unsigned: true, nullable: true },
    duracionPrescritaEnSegundos: { name: 'duracion_prescrita_en_segundos', type: 'smallint', unsigned: true, nullable: true },
    pesoPrescritoKg: { name: 'peso_prescrito_kg', type: 'decimal', precision: 8, scale: 2, nullable: true, transformer: decimalComoNumero },
    rirPrescrito: { name: 'rir_prescrito', type: 'tinyint', unsigned: true, nullable: true },
  },
});

export const EsquemaDeSerieDeEntrenamiento = new EntitySchema<SerieAlmacenada>({
  name: 'SerieDeEntrenamiento', tableName: 'series_de_entrenamiento',
  columns: {
    id: { type: 'int', unsigned: true, primary: true, generated: 'increment' },
    ejercicioDeEntrenamientoId: { name: 'ejercicio_de_entrenamiento_id', type: 'int', unsigned: true },
    numero: { type: 'tinyint', unsigned: true },
    repeticiones: { type: 'tinyint', unsigned: true, nullable: true },
    duracionEnSegundos: { name: 'duracion_en_segundos', type: 'tinyint', unsigned: true, nullable: true },
    pesoKg: { name: 'peso_kg', type: 'decimal', precision: 5, scale: 2, nullable: true, transformer: decimalComoNumero },
    rir: { type: 'tinyint', unsigned: true, nullable: true },
  },
});

function guardarSeries(gestor: EntityManager, ejercicioDeEntrenamientoId: number, series: SerieRealizada[]) {
  return gestor.getRepository(EsquemaDeSerieDeEntrenamiento).insert(series.map((serie) => ({ ...serie, ejercicioDeEntrenamientoId })));
}

async function agregarEjercicio(gestor: EntityManager, entrenamientoId: number, { ejercicioDeRutinaId, ejercicioId, orden, tipoDeMedicion, prescripcion, series }: EjercicioARegistrar): Promise<void> {
  const ejercicio = await gestor.getRepository(EsquemaDeEjercicioDeEntrenamiento).save({
    entrenamientoId, ejercicioDeRutinaId, ejercicioId, orden, tipoDeMedicion,
    seriesPrescritas: prescripcion.series,
    repeticionesPrescritas: prescripcion.repeticiones,
    duracionPrescritaEnSegundos: prescripcion.duracionEnSegundos,
    pesoPrescritoKg: prescripcion.pesoKg,
    rirPrescrito: prescripcion.rir,
  });
  await guardarSeries(gestor, ejercicio.id as number, series);
}

/** Lee entrenamientos con su plan (aunque esté eliminado), sus ejercicios del catálogo y sus series. */
type FiltroDeEntrenamientos = { alumnoId: number } | { id: number } | { alumnoId: number; planId: number; dia: number; fecha: string };

function condicionDe(filtro: FiltroDeEntrenamientos): [string, unknown[]] {
  if ('id' in filtro) return ['e.id = ?', [filtro.id]];
  if ('planId' in filtro) return ['e.alumno_id = ? AND e.plan_id = ? AND e.dia = ? AND e.fecha = ?', [filtro.alumnoId, filtro.planId, filtro.dia, filtro.fecha]];
  return ['e.alumno_id = ?', [filtro.alumnoId]];
}

async function leerEntrenamientos(gestor: EntityManager, filtro: FiltroDeEntrenamientos): Promise<EntrenamientoGuardado[]> {
  const [condicion, valores] = condicionDe(filtro);
  const filas: Record<string, unknown>[] = await gestor.query(`
    SELECT e.id, e.alumno_id AS alumnoId, e.plan_id AS planId, p.nombre AS planNombre, p.entrenador_id AS entrenadorDelPlanId,
      p.dias_por_semana AS planDiasPorSemana,
      e.dia, DATE_FORMAT(e.fecha, '%Y-%m-%d') AS fecha
    FROM entrenamientos e
    JOIN planes_de_entrenamiento p ON p.id = e.plan_id
    WHERE ${condicion}
    ORDER BY e.fecha DESC, e.id DESC
  `, valores);
  if (filas.length === 0) return [];

  const entrenamientoIds = filas.map((fila) => Number(fila.id));
  const ejercicios = await gestor.getRepository(EsquemaDeEjercicioDeEntrenamiento).createQueryBuilder('elemento')
    .innerJoinAndMapOne('elemento.ejercicio', EsquemaDeEjercicio.options.name, 'ejercicio', 'ejercicio.id = elemento.ejercicioId')
    .where('elemento.entrenamientoId IN (:...entrenamientoIds)', { entrenamientoIds })
    .orderBy('elemento.orden', 'ASC').addOrderBy('elemento.id', 'ASC')
    .getMany() as (EjercicioDeEntrenamientoAlmacenado & { ejercicio: Ejercicio })[];
  const ejercicioIds = ejercicios.map((ejercicio) => ejercicio.id as number);
  const series = ejercicioIds.length
    ? await gestor.getRepository(EsquemaDeSerieDeEntrenamiento).find({ where: { ejercicioDeEntrenamientoId: In(ejercicioIds) }, order: { numero: 'ASC' } })
    : [];

  const realizados = ejercicios.map((ejercicio) => ({
    entrenamientoId: ejercicio.entrenamientoId,
    realizado: {
      id: ejercicio.id as number,
      ejercicioDeRutinaId: ejercicio.ejercicioDeRutinaId,
      ejercicioId: ejercicio.ejercicioId,
      nombre: ejercicio.ejercicio.nombre,
      tipoDeMedicion: ejercicio.tipoDeMedicion,
      prescripcion: {
        series: ejercicio.seriesPrescritas,
        repeticiones: ejercicio.repeticionesPrescritas,
        duracionEnSegundos: ejercicio.duracionPrescritaEnSegundos,
        pesoKg: ejercicio.pesoPrescritoKg,
        rir: ejercicio.rirPrescrito,
      },
      series: series.filter((serie) => serie.ejercicioDeEntrenamientoId === ejercicio.id)
        .map(({ numero, repeticiones, duracionEnSegundos, pesoKg, rir }) => ({ numero, repeticiones, duracionEnSegundos, pesoKg, rir })),
    } satisfies EjercicioRealizado,
  }));

  return filas.map((fila) => ({
    id: Number(fila.id),
    alumnoId: Number(fila.alumnoId),
    planId: Number(fila.planId),
    planNombre: String(fila.planNombre),
    entrenadorDelPlanId: fila.entrenadorDelPlanId === null ? null : Number(fila.entrenadorDelPlanId),
    planDiasPorSemana: fila.planDiasPorSemana === null ? null : Number(fila.planDiasPorSemana),
    dia: Number(fila.dia),
    fecha: String(fila.fecha),
    ejercicios: realizados.filter((elemento) => elemento.entrenamientoId === Number(fila.id)).map((elemento) => elemento.realizado),
  }));
}

export class RepositorioDeEntrenamientosTypeOrm extends RepositorioDeEntrenamientos {
  constructor(private readonly baseDeDatos: DataSource) { super(); }

  conAlumno<T>(alumnoId: number, accion: (transaccion: TransaccionDeRegistro) => Promise<T>): Promise<T> {
    return this.baseDeDatos.transaction(async (gestor) => {
      // Mismo bloqueo que el alta de planes y el cambio de fecha de inicio: alumno primero, luego el plan.
      await gestor.getRepository(EsquemaDeUsuario).findOne({ where: { id: alumnoId, rol: 'alumno' }, lock: { mode: 'pessimistic_write' } });
      return accion({
        buscarVinculacion: () => gestor.getRepository(EsquemaDeVinculacion).findOneBy({ alumnoId }) as Promise<Vinculacion | null>,
        buscarPlanes: () => buscarPlanesDelAlumno(gestor, alumnoId),
        buscarRutina: async (planId) => {
          await bloquearPlan(gestor, planId);
          const rutinas = await gestor.getRepository(EsquemaDeRutina).find({ where: { planId }, order: { id: 'ASC' }, take: 1 });
          return (rutinas[0] ?? null) as RutinaGuardada | null;
        },
        buscarEjerciciosDeRutina: (rutinaId) =>
          gestor.getRepository(EsquemaDeEjercicioDeRutina).find({ where: { rutinaId }, order: { id: 'ASC' } }) as Promise<EjercicioDeRutina[]>,
        // Si hubiera más de uno del mismo día (registros anteriores), se completa el más reciente.
        buscarEntrenamientoDelDia: async (planId, dia, fecha) => (await leerEntrenamientos(gestor, { alumnoId, planId, dia, fecha }))[0] ?? null,
        crearEntrenamiento: async (entrenamiento) => (await gestor.getRepository(EsquemaDeEntrenamiento).save(entrenamiento)).id as number,
        agregarEjercicio: (entrenamientoId, ejercicio) => agregarEjercicio(gestor, entrenamientoId, ejercicio),
        reemplazarSeriesDelEjercicio: async (ejercicioDeEntrenamientoId, series) => {
          await gestor.getRepository(EsquemaDeSerieDeEntrenamiento).delete({ ejercicioDeEntrenamientoId });
          await guardarSeries(gestor, ejercicioDeEntrenamientoId, series);
        },
      });
    });
  }

  async buscarPorId(id: number): Promise<EntrenamientoGuardado | null> {
    return (await leerEntrenamientos(this.baseDeDatos.manager, { id }))[0] ?? null;
  }

  buscarPorAlumno(alumnoId: number): Promise<EntrenamientoGuardado[]> {
    return leerEntrenamientos(this.baseDeDatos.manager, { alumnoId });
  }

  async buscarEjerciciosDeRutinaDePlanes(planIds: number[]): Promise<EjercicioDeRutinaDelPlan[]> {
    if (planIds.length === 0) return [];
    const rutinas = await this.baseDeDatos.getRepository(EsquemaDeRutina).find({ where: { planId: In(planIds) } }) as RutinaGuardada[];
    if (rutinas.length === 0) return [];
    const planDeRutina = new Map(rutinas.map((rutina) => [rutina.id, rutina.planId]));
    const ejercicios = await this.baseDeDatos.getRepository(EsquemaDeEjercicioDeRutina)
      .find({ where: { rutinaId: In([...planDeRutina.keys()]) }, order: { id: 'ASC' } }) as EjercicioDeRutina[];
    return ejercicios.map((ejercicio) => ({ ...ejercicio, planId: planDeRutina.get(ejercicio.rutinaId)! }));
  }

  reemplazarSeries(id: number, seriesPorEjercicio: Map<number, SerieRealizada[]>): Promise<void> {
    return this.baseDeDatos.transaction(async (gestor) => {
      // El bloqueo del entrenamiento evita que dos modificaciones simultáneas mezclen sus series.
      await gestor.getRepository(EsquemaDeEntrenamiento).findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
      const ejercicioIds = [...seriesPorEjercicio.keys()];
      const propios = await gestor.getRepository(EsquemaDeEjercicioDeEntrenamiento).countBy({ id: In(ejercicioIds), entrenamientoId: id });
      if (propios !== ejercicioIds.length) throw new Error('Los ejercicios no pertenecen al entrenamiento.');
      await gestor.getRepository(EsquemaDeSerieDeEntrenamiento).delete({ ejercicioDeEntrenamientoId: In(ejercicioIds) });
      for (const [ejercicioId, series] of seriesPorEjercicio) await guardarSeries(gestor, ejercicioId, series);
      await gestor.getRepository(EsquemaDeEntrenamiento).update({ id }, { modificadoEn: () => 'CURRENT_TIMESTAMP(3)' });
    });
  }
}
