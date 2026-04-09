import * as SQLite from 'expo-sqlite';

export type SQLiteDatabase = SQLite.SQLiteDatabase;

export async function initDB(): Promise<SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('forjafit.db');

  await db.execAsync('PRAGMA journal_mode = WAL;');

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS muscle_group (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS exercise (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      tipo TEXT NOT NULL CHECK(tipo IN ('fuerza', 'cardio', 'movilidad')),
      descripcion TEXT,
      es_custom INTEGER NOT NULL DEFAULT 0,
      user_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS exercise_muscle (
      exercise_id TEXT NOT NULL REFERENCES exercise(id) ON DELETE CASCADE,
      muscle_group_id TEXT NOT NULL REFERENCES muscle_group(id),
      rol TEXT NOT NULL CHECK(rol IN ('primario', 'secundario')),
      PRIMARY KEY (exercise_id, muscle_group_id)
    );

    CREATE TABLE IF NOT EXISTS routine (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      nombre TEXT NOT NULL,
      descripcion TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS routine_exercise (
      routine_id TEXT NOT NULL REFERENCES routine(id) ON DELETE CASCADE,
      exercise_id TEXT NOT NULL REFERENCES exercise(id),
      orden INTEGER NOT NULL,
      series_objetivo INTEGER,
      reps_objetivo INTEGER,
      peso_objetivo REAL,
      PRIMARY KEY (routine_id, exercise_id)
    );

    CREATE TABLE IF NOT EXISTS workout (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      routine_id TEXT REFERENCES routine(id),
      fecha TEXT NOT NULL,
      duracion_min INTEGER,
      tipo TEXT NOT NULL CHECK(tipo IN ('fuerza', 'cardio', 'mixto')),
      notas TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS workout_exercise (
      id TEXT PRIMARY KEY,
      workout_id TEXT NOT NULL REFERENCES workout(id) ON DELETE CASCADE,
      exercise_id TEXT NOT NULL REFERENCES exercise(id),
      orden INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS set_log (
      id TEXT PRIMARY KEY,
      workout_exercise_id TEXT NOT NULL REFERENCES workout_exercise(id) ON DELETE CASCADE,
      numero_serie INTEGER NOT NULL,
      repeticiones INTEGER,
      peso_kg REAL,
      duracion_seg INTEGER,
      distancia_km REAL,
      completado_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS habit (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      nombre TEXT NOT NULL,
      frecuencia TEXT NOT NULL CHECK(frecuencia IN ('diario', 'semanal')),
      icono TEXT,
      color TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS habit_log (
      id TEXT PRIMARY KEY,
      habit_id TEXT NOT NULL REFERENCES habit(id) ON DELETE CASCADE,
      fecha TEXT NOT NULL,
      completado INTEGER NOT NULL DEFAULT 0,
      nota TEXT,
      UNIQUE(habit_id, fecha)
    );

    CREATE INDEX IF NOT EXISTS idx_workout_fecha ON workout(fecha);
    CREATE INDEX IF NOT EXISTS idx_workout_user ON workout(user_id);
    CREATE INDEX IF NOT EXISTS idx_set_log_workout_exercise ON set_log(workout_exercise_id);
    CREATE INDEX IF NOT EXISTS idx_habit_log_fecha ON habit_log(fecha);
    CREATE INDEX IF NOT EXISTS idx_exercise_muscle_group ON exercise_muscle(muscle_group_id);
  `);

  await seedMuscleGroups(db);
  await seedExercises(db);

  return db;
}

async function seedMuscleGroups(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    INSERT OR IGNORE INTO muscle_group (id, nombre, slug) VALUES
      ('mg-01', 'Pectoral', 'pectoral'),
      ('mg-02', 'Espalda', 'espalda'),
      ('mg-03', 'Hombro', 'hombro'),
      ('mg-04', 'Bíceps', 'biceps'),
      ('mg-05', 'Tríceps', 'triceps'),
      ('mg-06', 'Antebrazo', 'antebrazo'),
      ('mg-07', 'Abdomen', 'abdomen'),
      ('mg-08', 'Glúteo', 'gluteo'),
      ('mg-09', 'Cuádriceps', 'cuadriceps'),
      ('mg-10', 'Isquiotibiales', 'isquiotibiales'),
      ('mg-11', 'Gemelos', 'gemelos'),
      ('mg-12', 'Lumbar', 'lumbar'),
      ('mg-13', 'Trapecio', 'trapecio'),
      ('mg-14', 'Cardio', 'cardio');
  `);
}

async function seedExercises(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    INSERT OR IGNORE INTO exercise (id, nombre, tipo, es_custom) VALUES
      ('ex-01', 'Press de banca plano', 'fuerza', 0),
      ('ex-02', 'Press de banca inclinado', 'fuerza', 0),
      ('ex-03', 'Aperturas con mancuernas', 'fuerza', 0),
      ('ex-04', 'Dominadas', 'fuerza', 0),
      ('ex-05', 'Remo con barra', 'fuerza', 0),
      ('ex-06', 'Jalón al pecho', 'fuerza', 0),
      ('ex-07', 'Press militar', 'fuerza', 0),
      ('ex-08', 'Elevaciones laterales', 'fuerza', 0),
      ('ex-09', 'Curl de bíceps con barra', 'fuerza', 0),
      ('ex-10', 'Curl martillo', 'fuerza', 0),
      ('ex-11', 'Press francés', 'fuerza', 0),
      ('ex-12', 'Fondos en paralelas', 'fuerza', 0),
      ('ex-13', 'Sentadilla', 'fuerza', 0),
      ('ex-14', 'Prensa de pierna', 'fuerza', 0),
      ('ex-15', 'Peso muerto', 'fuerza', 0),
      ('ex-16', 'Hip thrust', 'fuerza', 0),
      ('ex-17', 'Curl femoral', 'fuerza', 0),
      ('ex-18', 'Elevaciones de gemelos', 'fuerza', 0),
      ('ex-19', 'Plancha', 'fuerza', 0),
      ('ex-20', 'Correr', 'cardio', 0);

    INSERT OR IGNORE INTO exercise_muscle (exercise_id, muscle_group_id, rol) VALUES
      ('ex-01', 'mg-01', 'primario'), ('ex-01', 'mg-03', 'secundario'), ('ex-01', 'mg-05', 'secundario'),
      ('ex-02', 'mg-01', 'primario'), ('ex-02', 'mg-03', 'secundario'), ('ex-02', 'mg-05', 'secundario'),
      ('ex-03', 'mg-01', 'primario'), ('ex-03', 'mg-03', 'secundario'),
      ('ex-04', 'mg-02', 'primario'), ('ex-04', 'mg-04', 'secundario'), ('ex-04', 'mg-13', 'secundario'),
      ('ex-05', 'mg-02', 'primario'), ('ex-05', 'mg-04', 'secundario'), ('ex-05', 'mg-12', 'secundario'),
      ('ex-06', 'mg-02', 'primario'), ('ex-06', 'mg-04', 'secundario'),
      ('ex-07', 'mg-03', 'primario'), ('ex-07', 'mg-05', 'secundario'),
      ('ex-08', 'mg-03', 'primario'),
      ('ex-09', 'mg-04', 'primario'), ('ex-09', 'mg-06', 'secundario'),
      ('ex-10', 'mg-04', 'primario'), ('ex-10', 'mg-06', 'secundario'),
      ('ex-11', 'mg-05', 'primario'),
      ('ex-12', 'mg-05', 'primario'), ('ex-12', 'mg-01', 'secundario'), ('ex-12', 'mg-03', 'secundario'),
      ('ex-13', 'mg-09', 'primario'), ('ex-13', 'mg-08', 'secundario'), ('ex-13', 'mg-10', 'secundario'),
      ('ex-14', 'mg-09', 'primario'), ('ex-14', 'mg-08', 'secundario'),
      ('ex-15', 'mg-12', 'primario'), ('ex-15', 'mg-10', 'secundario'), ('ex-15', 'mg-08', 'secundario'), ('ex-15', 'mg-02', 'secundario'),
      ('ex-16', 'mg-08', 'primario'), ('ex-16', 'mg-10', 'secundario'),
      ('ex-17', 'mg-10', 'primario'),
      ('ex-18', 'mg-11', 'primario'),
      ('ex-19', 'mg-07', 'primario'), ('ex-19', 'mg-12', 'secundario'),
      ('ex-20', 'mg-14', 'primario'), ('ex-20', 'mg-09', 'secundario'), ('ex-20', 'mg-11', 'secundario');
  `);
}
