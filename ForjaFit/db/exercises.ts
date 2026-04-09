import type { SQLiteDatabase } from './schema';

export type Exercise = {
  id: string;
  nombre: string;
  tipo: 'fuerza' | 'cardio' | 'movilidad';
  descripcion: string | null;
  es_custom: number;
  primaryMuscle: string | null;
};

export type MuscleGroup = {
  id: string;
  nombre: string;
  slug: string;
};

export async function getAllExercises(db: SQLiteDatabase): Promise<Exercise[]> {
  return db.getAllAsync<Exercise>(`
    SELECT
      e.id,
      e.nombre,
      e.tipo,
      e.descripcion,
      e.es_custom,
      mg.nombre AS primaryMuscle
    FROM exercise e
    LEFT JOIN exercise_muscle em ON e.id = em.exercise_id AND em.rol = 'primario'
    LEFT JOIN muscle_group mg ON em.muscle_group_id = mg.id
    ORDER BY mg.nombre, e.nombre
  `);
}

export async function getAllMuscleGroups(db: SQLiteDatabase): Promise<MuscleGroup[]> {
  return db.getAllAsync<MuscleGroup>(`
    SELECT id, nombre, slug FROM muscle_group ORDER BY nombre
  `);
}
