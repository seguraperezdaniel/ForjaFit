import { useEffect } from 'react';
import { SafeAreaView, ScrollView, Text, View } from 'react-native';
import { useWorkoutStore } from '@/store/workoutStore';
import { useHabitStore } from '@/store/habitStore';
import { formatearFecha, fechaHoy } from '@/lib/metrics';

export default function ProgresoScreen() {
  const { weeklySummary, recentWorkouts, loadWeeklySummary, loadRecentWorkouts } = useWorkoutStore();
  const { habits, loadHabits } = useHabitStore();

  useEffect(() => {
    loadWeeklySummary();
    loadRecentWorkouts();
    loadHabits();
  }, []);

  const maxVolumen = weeklySummary.length > 0
    ? Math.max(...weeklySummary.map((m) => m.volumen ?? 0))
    : 1;

  // Entrenamientos de los últimos 7 días
  const hoy = fechaHoy();
  const hace7Dias = new Date();
  hace7Dias.setDate(hace7Dias.getDate() - 7);
  const hace7DiasStr = hace7Dias.toISOString().split('T')[0];
  const entrenamientosSemana = recentWorkouts.filter((w) => w.fecha >= hace7DiasStr);

  const habitosCompletados = habits.filter((h) => h.completado).length;

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView className="flex-1 px-4 pt-4">
        {/* Header */}
        <Text className="text-2xl font-bold text-gray-900 mb-1">Progreso</Text>
        <Text className="text-sm text-gray-500 mb-5">Esta semana</Text>

        {/* Resumen rápido */}
        <View className="flex-row gap-3 mb-5">
          <View className="flex-1 bg-white rounded-2xl p-4 border border-gray-100">
            <Text className="text-3xl font-bold text-blue-600">{entrenamientosSemana.length}</Text>
            <Text className="text-xs text-gray-500 mt-1">Entrenamientos</Text>
          </View>
          <View className="flex-1 bg-white rounded-2xl p-4 border border-gray-100">
            <Text className="text-3xl font-bold text-green-600">
              {habitosCompletados}/{habits.length}
            </Text>
            <Text className="text-xs text-gray-500 mt-1">Hábitos hoy</Text>
          </View>
          <View className="flex-1 bg-white rounded-2xl p-4 border border-gray-100">
            <Text className="text-3xl font-bold text-orange-500">
              {weeklySummary.length}
            </Text>
            <Text className="text-xs text-gray-500 mt-1">Músculos</Text>
          </View>
        </View>

        {/* Volumen por músculo */}
        {weeklySummary.length > 0 ? (
          <View className="bg-white rounded-2xl p-4 mb-5 border border-gray-100">
            <Text className="text-sm font-bold text-gray-800 mb-4">Volumen por músculo</Text>
            {weeklySummary.map((m) => {
              const pct = maxVolumen > 0 ? ((m.volumen ?? 0) / maxVolumen) * 100 : 0;
              return (
                <View key={m.nombre} className="mb-3">
                  <View className="flex-row justify-between mb-1">
                    <Text className="text-xs font-medium text-gray-700">{m.nombre}</Text>
                    <Text className="text-xs text-gray-400">
                      {m.series_totales} series · {Math.round(m.volumen ?? 0)} kg
                    </Text>
                  </View>
                  <View className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <View
                      className="h-2 bg-blue-500 rounded-full"
                      style={{ width: `${Math.max(pct, 4)}%` }}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View className="bg-white rounded-2xl p-6 mb-5 border border-gray-100 items-center">
            <Text className="text-3xl mb-2">📊</Text>
            <Text className="text-sm text-gray-400 text-center">
              Aún no hay datos esta semana.{'\n'}¡Registra un entrenamiento!
            </Text>
          </View>
        )}

        {/* Hábitos del día */}
        {habits.length > 0 && (
          <View className="bg-white rounded-2xl p-4 mb-5 border border-gray-100">
            <Text className="text-sm font-bold text-gray-800 mb-3">Hábitos de hoy</Text>
            <Text className="text-sm text-gray-500 mb-3 capitalize">{formatearFecha(hoy)}</Text>
            <View className="flex-row flex-wrap gap-2">
              {habits.map((h) => (
                <View
                  key={h.id}
                  className="flex-row items-center rounded-full px-3 py-1.5"
                  style={{ backgroundColor: h.completado ? '#dcfce7' : '#f3f4f6' }}
                >
                  <Text className="text-sm mr-1">{h.icono ?? '⭐'}</Text>
                  <Text
                    className="text-xs font-medium"
                    style={{ color: h.completado ? '#16a34a' : '#6b7280' }}
                  >
                    {h.nombre}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
