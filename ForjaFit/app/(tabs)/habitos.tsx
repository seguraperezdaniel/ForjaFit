import { useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useHabitStore } from '@/store/habitStore';
import { useUserStore } from '@/store/userStore';
import { formatearFecha, fechaHoy } from '@/lib/metrics';

const ICONOS_PRESET = ['💧', '😴', '🧘', '🏃', '📚', '🥗'];
const COLORES_PRESET = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function HabitosScreen() {
  const userId = useUserStore((s) => s.userId);
  const { habits, loadHabits, toggleHabit, createHabit } = useHabitStore();

  const [showModal, setShowModal] = useState(false);
  const [nombre, setNombre] = useState('');
  const [frecuencia, setFrecuencia] = useState<'diario' | 'semanal'>('diario');
  const [icono, setIcono] = useState('💧');
  const [color, setColor] = useState('#3b82f6');

  useEffect(() => {
    loadHabits();
  }, []);

  async function handleCreate() {
    if (!nombre.trim()) return;
    await createHabit({ nombre: nombre.trim(), frecuencia, icono, color }, userId);
    setNombre('');
    setFrecuencia('diario');
    setIcono('💧');
    setColor('#3b82f6');
    setShowModal(false);
  }

  const completados = habits.filter((h) => h.completado).length;

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="flex-1 px-4 pt-4">
        {/* Header */}
        <View className="flex-row items-center justify-between mb-1">
          <Text className="text-2xl font-bold text-gray-900">Hábitos</Text>
          <Pressable
            className="bg-blue-600 rounded-full w-9 h-9 items-center justify-center active:opacity-80"
            onPress={() => setShowModal(true)}
          >
            <Text className="text-white text-xl font-bold">+</Text>
          </Pressable>
        </View>
        <Text className="text-sm text-gray-500 mb-2 capitalize">{formatearFecha(fechaHoy())}</Text>

        {habits.length > 0 && (
          <Text className="text-xs text-gray-400 mb-4">
            {completados}/{habits.length} completados hoy
          </Text>
        )}

        {habits.length === 0 ? (
          <View className="items-center py-16">
            <Text className="text-4xl mb-3">✅</Text>
            <Text className="text-gray-400 text-center">
              No tienes hábitos todavía.{'\n'}Toca el + para añadir uno.
            </Text>
          </View>
        ) : (
          <FlatList
            data={habits}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Pressable
                className="flex-row items-center bg-white rounded-xl px-4 py-4 mb-2 border border-gray-100 active:opacity-80"
                onPress={() => toggleHabit(item.id)}
              >
                {/* Icono con color */}
                <View
                  className="w-10 h-10 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: item.color ?? '#e5e7eb' }}
                >
                  <Text className="text-lg">{item.icono ?? '⭐'}</Text>
                </View>

                {/* Nombre y frecuencia */}
                <View className="flex-1">
                  <Text
                    className="text-sm font-semibold text-gray-800"
                    style={{ textDecorationLine: item.completado ? 'line-through' : 'none' }}
                  >
                    {item.nombre}
                  </Text>
                  <Text className="text-xs text-gray-400 mt-0.5 capitalize">{item.frecuencia}</Text>
                </View>

                {/* Check */}
                <View
                  className="w-8 h-8 rounded-full items-center justify-center"
                  style={{
                    backgroundColor: item.completado ? '#22c55e' : 'transparent',
                    borderWidth: item.completado ? 0 : 2,
                    borderColor: '#d1d5db',
                  }}
                >
                  {item.completado ? (
                    <Text className="text-white font-bold text-sm">✓</Text>
                  ) : null}
                </View>
              </Pressable>
            )}
          />
        )}
      </View>

      {/* Modal nuevo hábito */}
      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowModal(false)}
      >
        <SafeAreaView className="flex-1 bg-white">
          <View className="flex-row items-center px-4 pt-4 pb-4 border-b border-gray-100">
            <Text className="text-lg font-bold text-gray-900 flex-1">Nuevo hábito</Text>
            <Pressable onPress={() => setShowModal(false)} className="px-3 py-1">
              <Text className="text-gray-400 font-medium">Cancelar</Text>
            </Pressable>
          </View>

          <View className="px-4 pt-5 gap-5">
            {/* Nombre */}
            <View>
              <Text className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Nombre</Text>
              <TextInput
                className="bg-gray-100 rounded-xl px-4 py-3 text-sm text-gray-800"
                placeholder="Ej. Beber agua, Meditar..."
                value={nombre}
                onChangeText={setNombre}
                autoFocus
              />
            </View>

            {/* Frecuencia */}
            <View>
              <Text className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Frecuencia</Text>
              <View className="flex-row gap-2">
                {(['diario', 'semanal'] as const).map((f) => (
                  <Pressable
                    key={f}
                    className="flex-1 py-3 rounded-xl items-center active:opacity-80"
                    style={{
                      backgroundColor: frecuencia === f ? '#2563eb' : '#f3f4f6',
                    }}
                    onPress={() => setFrecuencia(f)}
                  >
                    <Text
                      className="text-sm font-medium capitalize"
                      style={{ color: frecuencia === f ? 'white' : '#374151' }}
                    >
                      {f}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Icono */}
            <View>
              <Text className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Icono</Text>
              <View className="flex-row gap-3">
                {ICONOS_PRESET.map((i) => (
                  <Pressable
                    key={i}
                    className="w-12 h-12 rounded-full items-center justify-center"
                    style={{
                      backgroundColor: icono === i ? '#dbeafe' : '#f3f4f6',
                      borderWidth: icono === i ? 2 : 0,
                      borderColor: '#3b82f6',
                    }}
                    onPress={() => setIcono(i)}
                  >
                    <Text className="text-2xl">{i}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Color */}
            <View>
              <Text className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Color</Text>
              <View className="flex-row gap-3">
                {COLORES_PRESET.map((c) => (
                  <Pressable
                    key={c}
                    className="w-10 h-10 rounded-full"
                    style={{
                      backgroundColor: c,
                      borderWidth: color === c ? 3 : 0,
                      borderColor: 'white',
                      shadowColor: color === c ? c : 'transparent',
                      shadowOpacity: 0.5,
                      shadowRadius: 4,
                      elevation: color === c ? 4 : 0,
                    }}
                    onPress={() => setColor(c)}
                  />
                ))}
              </View>
            </View>

            <Pressable
              className="bg-blue-600 rounded-2xl py-4 items-center mt-2 active:opacity-80"
              onPress={handleCreate}
            >
              <Text className="text-white font-semibold text-base">Guardar hábito</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
