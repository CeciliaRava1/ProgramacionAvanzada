import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearEntrenamientos1792900000005 implements MigrationInterface {
  transaction = false;

  async up(ejecutor: QueryRunner): Promise<void> {
    // Sin clave foránea a rutinas ni a ejercicios de rutina: el entrenamiento se conserva aunque la rutina cambie o se elimine (RN-18).
    await ejecutor.query(`
      CREATE TABLE entrenamientos (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        alumno_id INT UNSIGNED NOT NULL,
        plan_id INT UNSIGNED NOT NULL,
        dia TINYINT UNSIGNED NOT NULL,
        fecha DATE NOT NULL,
        registrado_en DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        modificado_en DATETIME(3) NULL,
        PRIMARY KEY (id),
        INDEX IDX_entrenamiento_alumno_fecha (alumno_id, fecha),
        CONSTRAINT FK_entrenamiento_alumno FOREIGN KEY (alumno_id) REFERENCES usuarios(id),
        CONSTRAINT FK_entrenamiento_plan FOREIGN KEY (plan_id) REFERENCES planes_de_entrenamiento(id),
        CONSTRAINT CK_entrenamiento_dia CHECK (dia BETWEEN 1 AND 6)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    // La prescripción se copia al registrar: el entrenamiento conserva lo que se indicó ese día aunque luego cambie la rutina.
    await ejecutor.query(`
      CREATE TABLE ejercicios_de_entrenamiento (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        entrenamiento_id INT UNSIGNED NOT NULL,
        ejercicio_id INT UNSIGNED NOT NULL,
        orden SMALLINT UNSIGNED NOT NULL,
        tipo_de_medicion VARCHAR(12) NOT NULL,
        series_prescritas TINYINT UNSIGNED NOT NULL,
        repeticiones_prescritas SMALLINT UNSIGNED NULL,
        duracion_prescrita_en_segundos SMALLINT UNSIGNED NULL,
        peso_prescrito_kg DECIMAL(8,2) NULL,
        rir_prescrito TINYINT UNSIGNED NULL,
        PRIMARY KEY (id),
        CONSTRAINT FK_ejercicio_de_entrenamiento_entrenamiento FOREIGN KEY (entrenamiento_id) REFERENCES entrenamientos(id),
        CONSTRAINT FK_ejercicio_de_entrenamiento_ejercicio FOREIGN KEY (ejercicio_id) REFERENCES ejercicios(id),
        CONSTRAINT CK_ejercicio_de_entrenamiento_orden CHECK (orden >= 1),
        CONSTRAINT CK_ejercicio_de_entrenamiento_tipo_de_medicion CHECK (tipo_de_medicion IN ('repeticiones', 'duracion')),
        CONSTRAINT CK_ejercicio_de_entrenamiento_series_prescritas CHECK (series_prescritas > 0),
        CONSTRAINT CK_ejercicio_de_entrenamiento_peso_prescrito CHECK (peso_prescrito_kg IS NULL OR peso_prescrito_kg >= 0)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    // Los rangos repiten los de RN-11 y RN-20; el dominio los valida antes para responder con erroresDeCampo.
    await ejecutor.query(`
      CREATE TABLE series_de_entrenamiento (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        ejercicio_de_entrenamiento_id INT UNSIGNED NOT NULL,
        numero TINYINT UNSIGNED NOT NULL,
        repeticiones TINYINT UNSIGNED NULL,
        duracion_en_segundos TINYINT UNSIGNED NULL,
        peso_kg DECIMAL(5,2) NULL,
        rir TINYINT UNSIGNED NOT NULL,
        PRIMARY KEY (id),
        CONSTRAINT UQ_serie_de_entrenamiento_numero UNIQUE (ejercicio_de_entrenamiento_id, numero),
        CONSTRAINT FK_serie_de_entrenamiento_ejercicio FOREIGN KEY (ejercicio_de_entrenamiento_id) REFERENCES ejercicios_de_entrenamiento(id),
        CONSTRAINT CK_serie_de_entrenamiento_numero CHECK (numero BETWEEN 1 AND 5),
        CONSTRAINT CK_serie_de_entrenamiento_repeticiones CHECK (repeticiones IS NULL OR repeticiones BETWEEN 4 AND 20),
        CONSTRAINT CK_serie_de_entrenamiento_duracion CHECK (duracion_en_segundos IS NULL OR duracion_en_segundos BETWEEN 5 AND 60),
        CONSTRAINT CK_serie_de_entrenamiento_peso CHECK (peso_kg IS NULL OR peso_kg BETWEEN 0 AND 300),
        CONSTRAINT CK_serie_de_entrenamiento_rir CHECK (rir BETWEEN 0 AND 8),
        CONSTRAINT CK_serie_de_entrenamiento_medicion CHECK (
          (repeticiones IS NOT NULL AND peso_kg IS NOT NULL AND duracion_en_segundos IS NULL)
          OR (duracion_en_segundos IS NOT NULL AND repeticiones IS NULL AND peso_kg IS NULL)
        )
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  }

  async down(): Promise<void> {
    throw new Error('La reversión requiere respaldar los entrenamientos registrados; no se borran automáticamente.');
  }
}
