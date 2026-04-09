import { SafeAreaView, Text, View } from 'react-native';

export default function RegistroScreen() {
  return (
    <SafeAreaView className="flex-1 bg-white items-center justify-center">
      <View className="items-center px-8">
        <Text className="text-3xl mb-2">📝</Text>
        <Text className="text-xl font-bold text-gray-800 mb-2">Crear cuenta</Text>
        <Text className="text-sm text-gray-400 text-center">Próximamente — Fase 3</Text>
      </View>
    </SafeAreaView>
  );
}
