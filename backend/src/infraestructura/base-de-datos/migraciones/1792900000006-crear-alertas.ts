import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearAlertas1792900000006 implements MigrationInterface {
  transaction = false;

  async up(ejecutor: QueryRunner): Promise<void> {
    // Sin columna de resolución: si la alerta se muestra o no se decide al leerla (RN-16).
    // La clave única hace que generar dos veces el mismo aviso no lo duplique.
    await ejecutor.query(`
      CREATE TABLE alertas_de_vencimiento (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        usuario_id INT UNSIGNED NOT NULL,
        plan_id INT UNSIGNED NOT NULL,
        alumno_id INT UNSIGNED NOT NULL,
        tipo VARCHAR(12) NOT NULL,
        creada_en DATETIME(3) NOT NULL,
        PRIMARY KEY (id),
        CONSTRAINT UQ_alerta_de_vencimiento UNIQUE (usuario_id, plan_id, tipo),
        CONSTRAINT FK_alerta_de_vencimiento_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
        CONSTRAINT FK_alerta_de_vencimiento_plan FOREIGN KEY (plan_id) REFERENCES planes_de_entrenamiento(id),
        CONSTRAINT FK_alerta_de_vencimiento_alumno FOREIGN KEY (alumno_id) REFERENCES usuarios(id),
        CONSTRAINT CK_alerta_de_vencimiento_tipo CHECK (tipo IN ('por_vencer', 'vencido'))
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  }

  async down(): Promise<void> {
    throw new Error('La reversión borraría los avisos de vencimiento generados; no se eliminan automáticamente.');
  }
}
