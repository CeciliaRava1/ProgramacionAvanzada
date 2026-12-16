import type { MigrationInterface, QueryRunner } from 'typeorm';

/** US-37 y RN-20: el entrenamiento se guarda ejercicio por ejercicio y el peso de una serie por repeticiones es opcional. */
export class GuardarEntrenamientoPorEjercicio1792900000009 implements MigrationInterface {
  transaction = false;

  async up(ejecutor: QueryRunner): Promise<void> {
    // Sin clave foránea: si el entrenador quita el ejercicio de la rutina, el registro histórico se conserva.
    await ejecutor.query(`
      ALTER TABLE ejercicios_de_entrenamiento
        ADD COLUMN ejercicio_de_rutina_id INT UNSIGNED NULL AFTER entrenamiento_id,
        ADD INDEX IDX_ejercicio_de_entrenamiento_rutina (entrenamiento_id, ejercicio_de_rutina_id)
    `);
    // Los datos existentes ya cumplen la regla nueva: solo se deja de exigir el peso en las series por repeticiones.
    await ejecutor.query(`
      ALTER TABLE series_de_entrenamiento
        DROP CHECK CK_serie_de_entrenamiento_medicion
    `);
    await ejecutor.query(`
      ALTER TABLE series_de_entrenamiento
        ADD CONSTRAINT CK_serie_de_entrenamiento_medicion CHECK (
          (repeticiones IS NOT NULL AND duracion_en_segundos IS NULL)
          OR (duracion_en_segundos IS NOT NULL AND repeticiones IS NULL AND peso_kg IS NULL)
        )
    `);
  }

  async down(): Promise<void> {
    throw new Error('La reversión no es automática: habría series sin peso que dejarían de ser válidas.');
  }
}
