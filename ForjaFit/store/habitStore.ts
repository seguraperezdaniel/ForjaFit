import { create } from 'zustand';
import type { SQLiteDatabase } from '@/db/schema';
import {
  getHabitsWithTodayStatus,
  toggleHabitLog,
  createHabit,
  type HabitWithStatus,
  type CreateHabitPayload,
} from '@/db/habits';
import { fechaHoy } from '@/lib/metrics';

type HabitStore = {
  db: SQLiteDatabase | null;
  setDb: (db: SQLiteDatabase) => void;

  habits: HabitWithStatus[];
  loadHabits: (fecha?: string) => Promise<void>;
  toggleHabit: (habitId: string) => Promise<void>;
  createHabit: (payload: Omit<CreateHabitPayload, 'user_id'>, userId: string) => Promise<void>;
};

export const useHabitStore = create<HabitStore>()((set, get) => ({
  db: null,
  setDb: (db) => set({ db }),

  habits: [],

  loadHabits: async (fecha = fechaHoy()) => {
    const { db } = get();
    if (!db) return;
    const habits = await getHabitsWithTodayStatus(db, fecha);
    set({ habits });
  },

  toggleHabit: async (habitId) => {
    const { db } = get();
    if (!db) return;
    await toggleHabitLog(db, habitId, fechaHoy());
    await get().loadHabits();
  },

  createHabit: async (payload, userId) => {
    const { db } = get();
    if (!db) return;
    await createHabit(db, { ...payload, user_id: userId });
    await get().loadHabits();
  },
}));
