import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AmpliarPlanes1792900000003 implements MigrationInterface {
  transaction = false;

  async up(ejecutor: QueryRunner): Promise<void> {
    // La unicidad de plan vigente pasa a la capa de aplicación, bajo el bloqueo del alumno, para permitir renovar.
    await ejecutor.query('ALTER TABLE planes_de_entrenamiento DROP INDEX UQ_plan_activo_del_alumno');
    await ejecutor.query('ALTER TABLE planes_de_entrenamiento DROP COLUMN alumno_id_activo');
    await ejecutor.query(`
      ALTER TABLE planes_de_entrenamiento
        ADD COLUMN fecha_de_inicio DATE NULL,
        ADD COLUMN dias_por_semana TINYINT UNSIGNED NULL,
        ADD COLUMN entrenador_id INT UNSIGNED NULL,
        ADD CONSTRAINT CK_plan_dias_por_semana CHECK (dias_por_semana IS NULL OR dias_por_semana BETWEEN 2 AND 6),
        ADD CONSTRAINT FK_plan_entrenador FOREIGN KEY (entrenador_id) REFERENCES usuarios(id)
    `);
    // Los planes existentes quedan asignados al entrenador que el alumno tiene hoy; sin vinculación quedan sin entrenador.
    await ejecutor.query(`
      UPDATE planes_de_entrenamiento p
        JOIN vinculaciones v ON v.alumno_id = p.alumno_id
      SET p.entrenador_id = v.entrenador_id
      WHERE p.fecha_baja IS NULL
    `);
  }

  async down(): Promise<void> {
    throw new Error('La reversión requiere revisar los planes y sus entrenadores; no se borran automáticamente.');
  }
}
