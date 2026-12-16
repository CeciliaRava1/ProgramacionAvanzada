import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AmpliarEjerciciosDeRutina1792900000002 implements MigrationInterface {
  transaction = false;

  async up(ejecutor: QueryRunner): Promise<void> {
    // Los ejercicios existentes conservan sus valores: quedan medidos por repeticiones, como antes.
    await ejecutor.query(`
      ALTER TABLE ejercicios_de_rutina
        ADD COLUMN tipo_de_medicion VARCHAR(12) NOT NULL DEFAULT 'repeticiones',
        ADD COLUMN duracion_recomendada_en_segundos SMALLINT UNSIGNED NULL,
        MODIFY COLUMN repeticiones_recomendadas SMALLINT UNSIGNED NULL,
        ADD CONSTRAINT CK_ejercicio_de_rutina_tipo_de_medicion CHECK (tipo_de_medicion IN ('repeticiones', 'duracion')),
        ADD CONSTRAINT CK_ejercicio_de_rutina_duracion CHECK (duracion_recomendada_en_segundos IS NULL OR duracion_recomendada_en_segundos > 0)
    `);
  }

  async down(): Promise<void> {
    throw new Error('La reversión no es automática para evitar borrar el tipo de medición y las duraciones de la rutina.');
  }
}
