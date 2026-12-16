import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AmpliarCuentas1792900000001 implements MigrationInterface {
  transaction = false;

  async up(ejecutor: QueryRunner): Promise<void> {
    // Las cuentas anteriores quedan sin DNI ni fecha; el administrador los completa al modificarlas.
    await ejecutor.query(`
      ALTER TABLE usuarios
        ADD COLUMN dni VARCHAR(20) NULL,
        ADD COLUMN fecha_de_nacimiento DATE NULL,
        ADD COLUMN debe_cambiar_contrasena TINYINT(1) NOT NULL DEFAULT 0
    `);
  }

  async down(): Promise<void> {
    throw new Error('La reversión no es automática para evitar borrar los DNI y las fechas de las cuentas.');
  }
}
