import { DataSource } from 'typeorm';
import { RepositorioDeMetricas, type EntrenadorConAlumnos } from '../dominio/repositorio-de-metricas.js';

export class RepositorioDeMetricasTypeOrm extends RepositorioDeMetricas {
  constructor(private readonly dataSource: DataSource) { super(); }

  async contarAlumnosActivos(): Promise<number> {
    const [fila] = await this.dataSource.query("SELECT COUNT(*) AS total FROM usuarios WHERE rol = 'alumno' AND fecha_baja IS NULL");
    return Number(fila.total);
  }

  async contarVinculacionesActivas(): Promise<number> {
    const [fila] = await this.dataSource.query(`
      SELECT COUNT(*) AS total
      FROM vinculaciones v
      JOIN usuarios a ON a.id = v.alumno_id
      JOIN usuarios e ON e.id = v.entrenador_id
      WHERE a.fecha_baja IS NULL AND e.fecha_baja IS NULL
    `);
    return Number(fila.total);
  }

  async contarAlumnosPorEntrenador(): Promise<EntrenadorConAlumnos[]> {
    const filas: (Omit<EntrenadorConAlumnos, 'cantidad'> & { cantidad: number | string })[] = await this.dataSource.query(`
      SELECT e.id, e.nombre, e.apellido, COUNT(a.id) AS cantidad
      FROM usuarios e
      LEFT JOIN vinculaciones v ON v.entrenador_id = e.id
      LEFT JOIN usuarios a ON a.id = v.alumno_id AND a.rol = 'alumno' AND a.fecha_baja IS NULL
      WHERE e.rol = 'entrenador' AND e.fecha_baja IS NULL
      GROUP BY e.id, e.nombre, e.apellido
      ORDER BY e.apellido, e.nombre, e.id
    `);
    return filas.map((fila) => ({ ...fila, cantidad: Number(fila.cantidad) }));
  }
}
