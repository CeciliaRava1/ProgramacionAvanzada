import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * RN-06: cuando termina la vinculación, los planes en curso del alumno pasan a ser históricos ("finalizados").
 * Así un entrenador nuevo puede crearle un plan, y el alumno conserva el anterior con sus entrenamientos.
 */
export class FinalizarPlanesAlTerminarLaVinculacion1792900000010 implements MigrationInterface {
  transaction = false;

  async up(ejecutor: QueryRunner): Promise<void> {
    await ejecutor.query(`
      ALTER TABLE planes_de_entrenamiento
        ADD COLUMN fecha_de_finalizacion DATETIME(3) NULL AFTER fecha_baja
    `);
    // Corrige los datos existentes: un plan no eliminado cuyo entrenador ya no está vinculado al alumno
    // (o que no tiene entrenador) quedó trabado como vigente; se marca como finalizado.
    await ejecutor.query(`
      UPDATE planes_de_entrenamiento p
      LEFT JOIN vinculaciones v ON v.alumno_id = p.alumno_id
      SET p.fecha_de_finalizacion = UTC_TIMESTAMP(3)
      WHERE p.fecha_baja IS NULL
        AND (p.entrenador_id IS NULL OR v.entrenador_id IS NULL OR v.entrenador_id <> p.entrenador_id)
    `);
  }

  async down(): Promise<void> {
    throw new Error('La reversión no es automática: volvería a dejar planes de entrenadores anteriores como vigentes.');
  }
}
