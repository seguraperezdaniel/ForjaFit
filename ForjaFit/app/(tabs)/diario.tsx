import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getAllExercises, type Exercise } from '@/db/exercises';
import { useWorkoutStore } from '@/store/workoutStore';
import { useUserStore } from '@/store/userStore';
import { formatearFecha, fechaHoy } from '@/lib/metrics';

export default function DiarioScreen() {
  const userId = useUserStore((s) => s.userId);
  const {
    db,
    activeWorkoutId,
    activeExercises,
    recentWorkouts,
    startWorkout,
    addExercise,
    addSet,
    finishWorkout,
    loadRecentWorkouts,
  } = useWorkoutStore();

  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [search, setSearch] = useState('');
  const [setInputs, setSetInputs] = useState<Record<string, { reps: string; peso: string }>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRecentWorkouts();
  }, []);

  useEffect(() => {
    if (db && showExercisePicker) {
      getAllExercises(db).then(setExercises);
    }
  }, [db, showExercisePicker]);

  const filteredExercises = exercises.filter((e) =>
    e.nombre.toLowerCase().includes(search.toLowerCase())
  );

  async function handleStartWorkout() {
    setLoading(true);
    await startWorkout('fuerza');
    setLoading(false);
  }

  async function handleSelectExercise(exercise: Exercise) {
    setShowExercisePicker(false);
    setSearch('');
    await addExercise(exercise.id);
  }

  async function handleAddSet(workoutExerciseId: string) {
    const input = setInputs[workoutExerciseId];
    if (!input) return;
    const reps = parseInt(input.reps);
    const peso = parseFloat(input.peso);
    if (!reps || !peso) return;
    await addSet(workoutExerciseId, { repeticiones: reps, peso_kg: peso });
    setSetInputs((prev) => ({ ...prev, [workoutExerciseId]: { reps: '', peso: '' } }));
  }

  function updateSetInput(id: string, field: 'reps' | 'peso', value: string) {
    setSetInputs((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? { reps: '', peso: '' }), [field]: value },
    }));
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView className="flex-1 px-4 pt-4" keyboardShouldPersistTaps="handled">
        {/* Header */}
        <Text className="text-2xl font-bold text-gray-900 mb-1">Diario</Text>
        <Text className="text-sm text-gray-500 mb-5 capitalize">{formatearFecha(fechaHoy())}</Text>

        {/* Sin entrenamiento activo */}
        {!activeWorkoutId && (
          <>
            <Pressable
              className="bg-blue-600 rounded-2xl py-4 items-center mb-6 active:opacity-80"
              onPress={handleStartWorkout}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white text-base font-semibold">+ Iniciar entrenamiento</Text>
              )}
            </Pressable>

            {/* Historial reciente */}
            {recentWorkouts.length > 0 && (
              <>
                <Text className="text-base font-semibold text-gray-700 mb-3">Sesiones recientes</Text>
                {recentWorkouts.map((w) => (
                  <View
                    key={w.id}
                    className="bg-white rounded-xl p-4 mb-3 border border-gray-100"
                  >
                    <View className="flex-row justify-between items-center">
                      <Text className="text-sm font-semibold text-gray-800 capitalize">
                        {formatearFecha(w.fecha)}
                      </Text>
                      <Text className="text-xs text-gray-400 capitalize">{w.tipo}</Text>
                    </View>
                    <Text className="text-xs text-gray-500 mt-1">
                      {w.exercise_count} ejercicio{w.exercise_count !== 1 ? 's' : ''} · {w.set_count} serie{w.set_count !== 1 ? 's' : ''}
                    </Text>
                  </View>
                ))}
              </>
            )}

            {recentWorkouts.length === 0 && (
              <View className="items-center py-12">
                <Text className="text-4xl mb-3">🏋️</Text>
                <Text className="text-gray-400 text-center">
                  Aún no hay sesiones registradas.{'\n'}¡Empieza tu primer entrenamiento!
                </Text>
              </View>
            )}
          </>
        )}

        {/* Entrenamiento activo */}
        {activeWorkoutId && (
          <View className="bg-blue-50 rounded-2xl p-4 mb-4 border border-blue-200">
            <Text className="text-base font-bold text-blue-800 mb-3">Entrenamiento en curso</Text>

            {activeExercises.map((ex) => (
              <View key={ex.workoutExerciseId} className="mb-4">
                <Text className="text-sm font-semibold text-gray-800 mb-2">{ex.nombre}</Text>

                {/* Series registradas */}
                <View className="flex-row flex-wrap mb-2">
                  {ex.sets.map((s) => (
                    <View
                      key={s.id}
                      className="bg-blue-100 rounded-full px-3 py-1 mr-2 mb-1"
                    >
                      <Text className="text-xs text-blue-700 font-medium">
                        {s.repeticiones}×{s.peso_kg}kg
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Input nueva serie */}
                <View className="flex-row items-center gap-2">
                  <TextInput
                    className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm flex-1 text-center"
                    placeholder="Reps"
                    keyboardType="numeric"
                    value={setInputs[ex.workoutExerciseId]?.reps ?? ''}
                    onChangeText={(v) => updateSetInput(ex.workoutExerciseId, 'reps', v)}
                  />
                  <TextInput
                    className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm flex-1 text-center"
                    placeholder="Peso (kg)"
                    keyboardType="decimal-pad"
                    value={setInputs[ex.workoutExerciseId]?.peso ?? ''}
                    onChangeText={(v) => updateSetInput(ex.workoutExerciseId, 'peso', v)}
                  />
                  <Pressable
                    className="bg-blue-600 rounded-xl px-4 py-2 active:opacity-80"
                    onPress={() => handleAddSet(ex.workoutExerciseId)}
                  >
                    <Text className="text-white font-bold text-sm">+</Text>
                  </Pressable>
                </View>
              </View>
            ))}

            {activeExercises.length === 0 && (
              <Text className="text-sm text-blue-600 mb-3">
                Añade tu primer ejercicio para empezar.
              </Text>
            )}

            <Pressable
              className="bg-white border border-blue-300 rounded-xl py-3 items-center mb-3 active:opacity-80"
              onPress={() => setShowExercisePicker(true)}
            >
              <Text className="text-blue-600 font-semibold text-sm">+ Agregar ejercicio</Text>
            </Pressable>

            <Pressable
              className="bg-green-600 rounded-xl py-3 items-center active:opacity-80"
              onPress={finishWorkout}
            >
              <Text className="text-white font-semibold text-sm">Terminar entrenamiento ✓</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Modal selección de ejercicio */}
      <Modal
        visible={showExercisePicker}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowExercisePicker(false)}
      >
        <SafeAreaView className="flex-1 bg-white">
          <View className="flex-row items-center px-4 pt-4 pb-2">
            <Text className="text-lg font-bold text-gray-900 flex-1">Seleccionar ejercicio</Text>
            <Pressable
              onPress={() => { setShowExercisePicker(false); setSearch(''); }}
              className="px-3 py-1"
            >
              <Text className="text-blue-600 font-medium">Cerrar</Text>
            </Pressable>
          </View>

          <View className="px-4 pb-2">
            <TextInput
              className="bg-gray-100 rounded-xl px-4 py-3 text-sm text-gray-800"
              placeholder="Buscar ejercicio..."
              value={search}
              onChangeText={setSearch}
              autoFocus
            />
          </View>

          <FlatList
            data={filteredExercises}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Pressable
                className="flex-row items-center px-4 py-4 border-b border-gray-50 active:bg-gray-50"
                onPress={() => handleSelectExercise(item)}
              >
                <View className="flex-1">
                  <Text className="text-sm font-medium text-gray-800">{item.nombre}</Text>
                  <Text className="text-xs text-gray-400 mt-0.5">{item.primaryMuscle ?? item.tipo}</Text>
                </View>
              </Pressable>
            )}
            keyboardShouldPersistTaps="handled"
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
