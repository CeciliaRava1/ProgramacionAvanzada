import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AmpliarRutinas1792900000004 implements MigrationInterface {
  transaction = false;

  async up(ejecutor: QueryRunner): Promise<void> {
    // Las rutinas existentes toman los días del plan; sin días elegidos quedan en 2, el mínimo de RN-09.
    await ejecutor.query('ALTER TABLE rutinas ADD COLUMN dias_de_entrenamiento TINYINT UNSIGNED NULL');
    await ejecutor.query(`
      UPDATE rutinas r
        JOIN planes_de_entrenamiento p ON p.id = r.plan_id
      SET r.dias_de_entrenamiento = COALESCE(p.dias_por_semana, 2)
    `);
    await ejecutor.query(`
      ALTER TABLE rutinas
        MODIFY COLUMN dias_de_entrenamiento TINYINT UNSIGNED NOT NULL,
        ADD CONSTRAINT CK_rutina_dias_de_entrenamiento CHECK (dias_de_entrenamiento BETWEEN 2 AND 6)
    `);
    // Los ejercicios existentes quedan en el día 1 de la rutina.
    await ejecutor.query(`
      ALTER TABLE ejercicios_de_rutina
        ADD COLUMN dia TINYINT UNSIGNED NOT NULL DEFAULT 1,
        ADD CONSTRAINT CK_ejercicio_de_rutina_dia CHECK (dia BETWEEN 1 AND 6)
    `);
  }

  async down(): Promise<void> {
    throw new Error('La reversión requiere revisar los días de las rutinas y sus ejercicios; no se borran automáticamente.');
  }
}
