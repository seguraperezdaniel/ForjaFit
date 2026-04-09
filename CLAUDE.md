# ForjaFit — Contexto del proyecto para Claude

App de gestión deportiva y hábitos, enfocada en iOS, construida con React Native + Expo.

---

## Contexto del proyecto

- **Nombre:** ForjaFit
- **Plataforma objetivo:** iOS (App Store)
- **Estado actual:** Proyecto iniciado, estructura base creada con Expo
- **Desarrollador:** Solo developer, background en React / JavaScript
- **SO de desarrollo:** Windows (sin Mac)
- **Compilación iOS:** EAS Build (Expo Application Services, compila en la nube)

---

## Qué hace la app

- **Diario de gimnasio** — registro de ejercicios, series, pesos y repeticiones
- **Resúmenes semanales** — musculatura trabajada, volumen, progreso hacia objetivos
- **Seguimiento de hábitos** — más allá del gimnasio (sueño, agua, etc.)
- **Motivación** — rachas, logros, visualización de progreso
- **Sync en la nube** — datos accesibles desde cualquier dispositivo
- **Cuenta de usuario** — login y autenticación

### Funcionalidades descartadas para MVP
- Integración con Apple Health / HealthKit
- Widgets de pantalla de inicio
- Apple Watch

---

## Stack tecnológico

| Capa | Tecnología | Notas |
|---|---|---|
| Framework | React Native + Expo (Expo Router) | Navegación por archivos, como Next.js |
| Estilos | NativeWind | Tailwind CSS para React Native |
| Estado global | Zustand | Simple y ligero |
| BD local | expo-sqlite | Offline-first, fuente de verdad local |
| Preferencias | AsyncStorage | Ajustes simples de usuario |
| Backend / Auth | Supabase | Auth + Postgres + Realtime |
| Gráficas | Victory Native | Resúmenes y progreso |

### Librerías instaladas

```bash
npx expo install nativewind tailwindcss
npx tailwindcss init
npm install zustand
npx expo install expo-sqlite
npx expo install @react-native-async-storage/async-storage
```

### Pendientes de instalar (cuando se llegue)
```bash
# Backend
npm install @supabase/supabase-js
npx expo install expo-secure-store

# Gráficas
npm install victory-native
```

---

## Estructura de carpetas

```
ForjaFit/
├── app/                        ← Expo Router (cada archivo = ruta)
│   ├── _layout.tsx             ← Layout raíz + navegación
│   ├── index.tsx               ← Dashboard principal
│   ├── (tabs)/
│   │   ├── diario.tsx          ← Diario de gimnasio
│   │   ├── habitos.tsx         ← Seguimiento de hábitos
│   │   └── progreso.tsx        ← Resúmenes y gráficas
│   └── auth/
│       ├── login.tsx
│       └── registro.tsx
├── components/                 ← Componentes reutilizables
├── store/                      ← Zustand stores
│   ├── workoutStore.ts
│   ├── habitStore.ts
│   └── userStore.ts
├── db/                         ← Toda la lógica SQLite
│   ├── schema.ts               ← Definición de tablas y migraciones
│   ├── exercises.ts            ← Queries de ejercicios
│   ├── workouts.ts             ← Queries de entrenamientos
│   └── habits.ts               ← Queries de hábitos
├── lib/                        ← Utilidades y cliente Supabase
│   ├── supabase.ts
│   └── metrics.ts              ← Cálculos: volumen, 1RM, racha...
└── assets/
```

---

## Modelo de datos (SQLite)

### Principios
- **Offline-first**: SQLite es la fuente de verdad. Supabase sincroniza en segundo plano.
- Los IDs son UUID en texto (`TEXT` en SQLite).
- Las fechas se guardan como texto ISO 8601 (`YYYY-MM-DD` o timestamp completo).
- `created_at` en todas las tablas para facilitar sync.

### Schema completo

```sql
-- Grupos musculares (tabla maestra, precargada)
CREATE TABLE IF NOT EXISTS muscle_group (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE
);

-- Ejercicios (maestro: sistema + custom del usuario)
CREATE TABLE IF NOT EXISTS exercise (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK(tipo IN ('fuerza', 'cardio', 'movilidad')),
  descripcion TEXT,
  es_custom INTEGER NOT NULL DEFAULT 0,  -- 0 = sistema, 1 = usuario
  user_id TEXT,                          -- NULL si es del sistema
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Relación ejercicio <-> músculo (con rol primario/secundario)
CREATE TABLE IF NOT EXISTS exercise_muscle (
  exercise_id TEXT NOT NULL REFERENCES exercise(id) ON DELETE CASCADE,
  muscle_group_id TEXT NOT NULL REFERENCES muscle_group(id),
  rol TEXT NOT NULL CHECK(rol IN ('primario', 'secundario')),
  PRIMARY KEY (exercise_id, muscle_group_id)
);

-- Rutinas definidas por el usuario
CREATE TABLE IF NOT EXISTS routine (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Ejercicios dentro de una rutina (plantilla)
CREATE TABLE IF NOT EXISTS routine_exercise (
  routine_id TEXT NOT NULL REFERENCES routine(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercise(id),
  orden INTEGER NOT NULL,
  series_objetivo INTEGER,
  reps_objetivo INTEGER,
  peso_objetivo REAL,
  PRIMARY KEY (routine_id, exercise_id)
);

-- Sesión de entrenamiento
CREATE TABLE IF NOT EXISTS workout (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  routine_id TEXT REFERENCES routine(id),  -- NULL si es libre
  fecha TEXT NOT NULL,                      -- YYYY-MM-DD
  duracion_min INTEGER,
  tipo TEXT NOT NULL CHECK(tipo IN ('fuerza', 'cardio', 'mixto')),
  notas TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Ejercicios ejecutados en una sesión
CREATE TABLE IF NOT EXISTS workout_exercise (
  id TEXT PRIMARY KEY,
  workout_id TEXT NOT NULL REFERENCES workout(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercise(id),
  orden INTEGER NOT NULL
);

-- Series individuales (el dato más granular)
CREATE TABLE IF NOT EXISTS set_log (
  id TEXT PRIMARY KEY,
  workout_exercise_id TEXT NOT NULL REFERENCES workout_exercise(id) ON DELETE CASCADE,
  numero_serie INTEGER NOT NULL,
  repeticiones INTEGER,       -- fuerza
  peso_kg REAL,               -- fuerza
  duracion_seg INTEGER,       -- cardio
  distancia_km REAL,          -- cardio
  completado_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Hábitos configurados por el usuario
CREATE TABLE IF NOT EXISTS habit (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  nombre TEXT NOT NULL,
  frecuencia TEXT NOT NULL CHECK(frecuencia IN ('diario', 'semanal')),
  icono TEXT,
  color TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Registro diario de hábitos
CREATE TABLE IF NOT EXISTS habit_log (
  id TEXT PRIMARY KEY,
  habit_id TEXT NOT NULL REFERENCES habit(id) ON DELETE CASCADE,
  fecha TEXT NOT NULL,        -- YYYY-MM-DD
  completado INTEGER NOT NULL DEFAULT 0,
  nota TEXT,
  UNIQUE(habit_id, fecha)
);
```

### Índices importantes para rendimiento

```sql
CREATE INDEX IF NOT EXISTS idx_workout_fecha ON workout(fecha);
CREATE INDEX IF NOT EXISTS idx_workout_user ON workout(user_id);
CREATE INDEX IF NOT EXISTS idx_set_log_workout_exercise ON set_log(workout_exercise_id);
CREATE INDEX IF NOT EXISTS idx_habit_log_fecha ON habit_log(fecha);
CREATE INDEX IF NOT EXISTS idx_exercise_muscle_group ON exercise_muscle(muscle_group_id);
```

### Grupos musculares precargados

```sql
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
```

---

## Métricas clave y cómo calcularlas

### Volumen por músculo en una sesión
```sql
SELECT mg.nombre, SUM(sl.repeticiones * sl.peso_kg) as volumen
FROM set_log sl
JOIN workout_exercise we ON sl.workout_exercise_id = we.id
JOIN exercise_muscle em ON we.exercise_id = em.exercise_id
JOIN muscle_group mg ON em.muscle_group_id = mg.id
WHERE we.workout_id = '<workout_id>'
GROUP BY mg.nombre;
```

### Músculo más trabajado en la semana
```sql
SELECT mg.nombre, COUNT(*) as series_totales, SUM(sl.repeticiones * sl.peso_kg) as volumen
FROM set_log sl
JOIN workout_exercise we ON sl.workout_exercise_id = we.id
JOIN workout w ON we.workout_id = w.id
JOIN exercise_muscle em ON we.exercise_id = em.exercise_id
JOIN muscle_group mg ON em.muscle_group_id = mg.id
WHERE w.fecha >= date('now', '-7 days')
GROUP BY mg.nombre
ORDER BY volumen DESC;
```

### 1RM estimado (fórmula de Epley)
```
1RM = peso × (1 + repeticiones / 30)
```

---

## Hoja de ruta por fases

### Fase 1 — MVP local (sin backend)
- [ ] Schema SQLite y función de inicialización
- [ ] Maestro de ejercicios precargado
- [ ] Pantalla registro de entrenamiento (workout + sets)
- [ ] Listado de sesiones anteriores
- [ ] Resumen semanal básico

### Fase 2 — Hábitos y métricas
- [ ] Tracker de hábitos
- [ ] Gráficas de progreso por ejercicio (Victory Native)
- [ ] Dashboard de músculo trabajado por semana
- [ ] Cálculo de racha y 1RM

### Fase 3 — Backend
- [ ] Auth con Supabase
- [ ] Sync en la nube (offline-first: local primero, sync en background)
- [ ] Perfil de usuario y objetivos

### Fase 4 — Pulido
- [ ] Animaciones y sistema de logros
- [ ] Widgets (requiere algo de Swift/SwiftUI)
- [ ] Posible integración HealthKit

---

## Principios de desarrollo

- **Offline-first siempre**: el usuario está en el gym sin buena cobertura
- **TypeScript desde el principio**: evita bugs, mejor autocompletado
- **Componentes pequeños y reutilizables**
- **No instalar librerías hasta que se necesiten**
- **SQLite en `/db/`**: toda query va ahí, nunca inline en componentes
- **Zustand para estado global**: nada de prop drilling
- Los IDs nuevos se generan con `crypto.randomUUID()` (disponible en Expo)
