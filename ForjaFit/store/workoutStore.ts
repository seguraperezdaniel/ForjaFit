import { create } from 'zustand';
import type { SQLiteDatabase } from '@/db/schema';
import {
  createWorkout,
  addExerciseToWorkout,
  logSet,
  getRecentWorkouts,
  getWeeklySummary,
  getActiveExercises,
  type ActiveExercise,
  type WorkoutSummary,
  type MuscleSummary,
  type SetPayload,
} from '@/db/workouts';
import { fechaHoy, fechaHaceNDias } from '@/lib/metrics';
import { useUserStore } from './userStore';

type WorkoutStore = {
  db: SQLiteDatabase | null;
  setDb: (db: SQLiteDatabase) => void;

  activeWorkoutId: string | null;
  activeExercises: ActiveExercise[];

  recentWorkouts: WorkoutSummary[];
  weeklySummary: MuscleSummary[];

  startWorkout: (tipo: 'fuerza' | 'cardio' | 'mixto') => Promise<void>;
  addExercise: (exerciseId: string) => Promise<void>;
  addSet: (workoutExerciseId: string, set: Omit<SetPayload, 'numero_serie'>) => Promise<void>;
  finishWorkout: () => Promise<void>;

  loadRecentWorkouts: () => Promise<void>;
  loadWeeklySummary: () => Promise<void>;
};

export const useWorkoutStore = create<WorkoutStore>()((set, get) => ({
  db: null,
  setDb: (db) => set({ db }),

  activeWorkoutId: null,
  activeExercises: [],
  recentWorkouts: [],
  weeklySummary: [],

  startWorkout: async (tipo) => {
    const { db } = get();
    if (!db) return;
    const userId = useUserStore.getState().userId;
    const id = await createWorkout(db, { user_id: userId, fecha: fechaHoy(), tipo });
    set({ activeWorkoutId: id, activeExercises: [] });
  },

  addExercise: async (exerciseId) => {
    const { db, activeWorkoutId, activeExercises } = get();
    if (!db || !activeWorkoutId) return;
    const orden = activeExercises.length + 1;
    await addExerciseToWorkout(db, activeWorkoutId, exerciseId, orden);
    const updated = await getActiveExercises(db, activeWorkoutId);
    set({ activeExercises: updated });
  },

  addSet: async (workoutExerciseId, setData) => {
    const { db, activeWorkoutId, activeExercises } = get();
    if (!db || !activeWorkoutId) return;
    const exercise = activeExercises.find((e) => e.workoutExerciseId === workoutExerciseId);
    const numero_serie = exercise ? exercise.sets.length + 1 : 1;
    await logSet(db, workoutExerciseId, { ...setData, numero_serie });
    const updated = await getActiveExercises(db, activeWorkoutId);
    set({ activeExercises: updated });
  },

  finishWorkout: async () => {
    set({ activeWorkoutId: null, activeExercises: [] });
    await get().loadRecentWorkouts();
  },

  loadRecentWorkouts: async () => {
    const { db } = get();
    if (!db) return;
    const workouts = await getRecentWorkouts(db, 10);
    set({ recentWorkouts: workouts });
  },

  loadWeeklySummary: async () => {
    const { db } = get();
    if (!db) return;
    const summary = await getWeeklySummary(db, fechaHaceNDias(7));
    set({ weeklySummary: summary });
  },
}));
