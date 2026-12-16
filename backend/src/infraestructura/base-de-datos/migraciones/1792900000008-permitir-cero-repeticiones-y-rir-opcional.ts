import type { MigrationInterface, QueryRunner } from 'typeorm';

/** RN-10 y RN-11: las repeticiones van de 0 a 20 y el RIR es opcional, tanto en la rutina como en lo realizado. */
export class PermitirCeroRepeticionesYRirOpcional1792900000008 implements MigrationInterface {
  transaction = false;

  async up(ejecutor: QueryRunner): Promise<void> {
    // Los datos existentes ya cumplen las reglas nuevas: solo se aflojan las restricciones.
    // En la rutina se quita "mayor a 0"; la columna es sin signo, así que sigue sin aceptar negativos.
    await ejecutor.query(`
      ALTER TABLE ejercicios_de_rutina
        DROP CHECK CK_ejercicio_de_rutina_repeticiones
    `);
    await ejecutor.query(`
      ALTER TABLE series_de_entrenamiento
        DROP CHECK CK_serie_de_entrenamiento_repeticiones,
        DROP CHECK CK_serie_de_entrenamiento_rir
    `);
    await ejecutor.query(`
      ALTER TABLE series_de_entrenamiento
        MODIFY COLUMN rir TINYINT UNSIGNED NULL,
        ADD CONSTRAINT CK_serie_de_entrenamiento_repeticiones CHECK (repeticiones IS NULL OR repeticiones BETWEEN 0 AND 20),
        ADD CONSTRAINT CK_serie_de_entrenamiento_rir CHECK (rir IS NULL OR rir BETWEEN 0 AND 8)
    `);
  }

  async down(): Promise<void> {
    throw new Error('La reversión no es automática: habría series con 0 repeticiones o sin RIR que dejarían de ser válidas.');
  }
}
