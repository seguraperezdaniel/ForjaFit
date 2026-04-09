import type { SQLiteDatabase } from './schema';

export type CreateWorkoutPayload = {
  user_id: string;
  fecha: string;
  tipo: 'fuerza' | 'cardio' | 'mixto';
  notas?: string;
};

export type SetPayload = {
  numero_serie: number;
  repeticiones?: number;
  peso_kg?: number;
  duracion_seg?: number;
  distancia_km?: number;
};

export type WorkoutSummary = {
  id: string;
  fecha: string;
  tipo: string;
  notas: string | null;
  exercise_count: number;
  set_count: number;
};

export type MuscleSummary = {
  nombre: string;
  series_totales: number;
  volumen: number;
};

export type SetLog = {
  id: string;
  numero_serie: number;
  repeticiones: number | null;
  peso_kg: number | null;
  duracion_seg: number | null;
  distancia_km: number | null;
};

export type ActiveExercise = {
  workoutExerciseId: string;
  exerciseId: string;
  nombre: string;
  orden: number;
  sets: SetLog[];
};

export async function createWorkout(
  db: SQLiteDatabase,
  payload: CreateWorkoutPayload
): Promise<string> {
  const id = crypto.randomUUID();
  await db.runAsync(
    `INSERT INTO workout (id, user_id, fecha, tipo, notas) VALUES (?, ?, ?, ?, ?)`,
    [id, payload.user_id, payload.fecha, payload.tipo, payload.notas ?? null]
  );
  return id;
}

export async function addExerciseToWorkout(
  db: SQLiteDatabase,
  workoutId: string,
  exerciseId: string,
  orden: number
): Promise<string> {
  const id = crypto.randomUUID();
  await db.runAsync(
    `INSERT INTO workout_exercise (id, workout_id, exercise_id, orden) VALUES (?, ?, ?, ?)`,
    [id, workoutId, exerciseId, orden]
  );
  return id;
}

export async function logSet(
  db: SQLiteDatabase,
  workoutExerciseId: string,
  set: SetPayload
): Promise<void> {
  const id = crypto.randomUUID();
  await db.runAsync(
    `INSERT INTO set_log (id, workout_exercise_id, numero_serie, repeticiones, peso_kg, duracion_seg, distancia_km)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      workoutExerciseId,
      set.numero_serie,
      set.repeticiones ?? null,
      set.peso_kg ?? null,
      set.duracion_seg ?? null,
      set.distancia_km ?? null,
    ]
  );
}

export async function getRecentWorkouts(
  db: SQLiteDatabase,
  limit = 10
): Promise<WorkoutSummary[]> {
  return db.getAllAsync<WorkoutSummary>(
    `SELECT
      w.id,
      w.fecha,
      w.tipo,
      w.notas,
      COUNT(DISTINCT we.id) AS exercise_count,
      COUNT(sl.id) AS set_count
    FROM workout w
    LEFT JOIN workout_exercise we ON we.workout_id = w.id
    LEFT JOIN set_log sl ON sl.workout_exercise_id = we.id
    GROUP BY w.id
    ORDER BY w.fecha DESC, w.created_at DESC
    LIMIT ?`,
    [limit]
  );
}

export async function getWeeklySummary(
  db: SQLiteDatabase,
  fromDate: string
): Promise<MuscleSummary[]> {
  return db.getAllAsync<MuscleSummary>(
    `SELECT
      mg.nombre,
      COUNT(*) AS series_totales,
      SUM(sl.repeticiones * sl.peso_kg) AS volumen
    FROM set_log sl
    JOIN workout_exercise we ON sl.workout_exercise_id = we.id
    JOIN workout w ON we.workout_id = w.id
    JOIN exercise_muscle em ON we.exercise_id = em.exercise_id AND em.rol = 'primario'
    JOIN muscle_group mg ON em.muscle_group_id = mg.id
    WHERE w.fecha >= ?
    GROUP BY mg.nombre
    ORDER BY volumen DESC`,
    [fromDate]
  );
}

export async function getSetsForWorkoutExercise(
  db: SQLiteDatabase,
  workoutExerciseId: string
): Promise<SetLog[]> {
  return db.getAllAsync<SetLog>(
    `SELECT id, numero_serie, repeticiones, peso_kg, duracion_seg, distancia_km
     FROM set_log
     WHERE workout_exercise_id = ?
     ORDER BY numero_serie`,
    [workoutExerciseId]
  );
}

export async function getActiveExercises(
  db: SQLiteDatabase,
  workoutId: string
): Promise<ActiveExercise[]> {
  const rows = await db.getAllAsync<{
    workoutExerciseId: string;
    exerciseId: string;
    nombre: string;
    orden: number;
  }>(
    `SELECT we.id AS workoutExerciseId, e.id AS exerciseId, e.nombre, we.orden
     FROM workout_exercise we
     JOIN exercise e ON we.exercise_id = e.id
     WHERE we.workout_id = ?
     ORDER BY we.orden`,
    [workoutId]
  );

  const exercises: ActiveExercise[] = [];
  for (const row of rows) {
    const sets = await getSetsForWorkoutExercise(db, row.workoutExerciseId);
    exercises.push({ ...row, sets });
  }
  return exercises;
}
