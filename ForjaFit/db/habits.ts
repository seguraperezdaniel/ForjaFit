import type { SQLiteDatabase } from './schema';

export type CreateHabitPayload = {
  user_id: string;
  nombre: string;
  frecuencia: 'diario' | 'semanal';
  icono?: string;
  color?: string;
};

export type HabitWithStatus = {
  id: string;
  nombre: string;
  frecuencia: 'diario' | 'semanal';
  icono: string | null;
  color: string | null;
  completado: number;
};

export async function getHabitsWithTodayStatus(
  db: SQLiteDatabase,
  fecha: string
): Promise<HabitWithStatus[]> {
  return db.getAllAsync<HabitWithStatus>(
    `SELECT
      h.id,
      h.nombre,
      h.frecuencia,
      h.icono,
      h.color,
      COALESCE(hl.completado, 0) AS completado
    FROM habit h
    LEFT JOIN habit_log hl ON hl.habit_id = h.id AND hl.fecha = ?
    ORDER BY h.created_at`,
    [fecha]
  );
}

export async function toggleHabitLog(
  db: SQLiteDatabase,
  habitId: string,
  fecha: string
): Promise<void> {
  const existing = await db.getFirstAsync<{ completado: number }>(
    `SELECT completado FROM habit_log WHERE habit_id = ? AND fecha = ?`,
    [habitId, fecha]
  );

  if (!existing) {
    const id = crypto.randomUUID();
    await db.runAsync(
      `INSERT INTO habit_log (id, habit_id, fecha, completado) VALUES (?, ?, ?, 1)`,
      [id, habitId, fecha]
    );
  } else {
    await db.runAsync(
      `UPDATE habit_log SET completado = ? WHERE habit_id = ? AND fecha = ?`,
      [existing.completado === 1 ? 0 : 1, habitId, fecha]
    );
  }
}

export async function createHabit(
  db: SQLiteDatabase,
  payload: CreateHabitPayload
): Promise<string> {
  const id = crypto.randomUUID();
  await db.runAsync(
    `INSERT INTO habit (id, user_id, nombre, frecuencia, icono, color) VALUES (?, ?, ?, ?, ?, ?)`,
    [
      id,
      payload.user_id,
      payload.nombre,
      payload.frecuencia,
      payload.icono ?? null,
      payload.color ?? null,
    ]
  );
  return id;
}

export async function seedDefaultHabits(
  db: SQLiteDatabase,
  userId: string
): Promise<void> {
  const defaults = [
    { id: 'habit-seed-01', nombre: 'Beber agua', icono: '💧', color: '#3b82f6', frecuencia: 'diario' },
    { id: 'habit-seed-02', nombre: 'Dormir 8 horas', icono: '😴', color: '#8b5cf6', frecuencia: 'diario' },
    { id: 'habit-seed-03', nombre: 'Estirar', icono: '🧘', color: '#10b981', frecuencia: 'diario' },
  ];

  for (const h of defaults) {
    await db.runAsync(
      `INSERT OR IGNORE INTO habit (id, user_id, nombre, frecuencia, icono, color) VALUES (?, ?, ?, ?, ?, ?)`,
      [h.id, userId, h.nombre, h.frecuencia, h.icono, h.color]
    );
  }
}
