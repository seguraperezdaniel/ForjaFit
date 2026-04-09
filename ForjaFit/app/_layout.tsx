import '../global.css';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { initDB } from '@/db/schema';
import { seedDefaultHabits } from '@/db/habits';
import { useWorkoutStore } from '@/store/workoutStore';
import { useHabitStore } from '@/store/habitStore';
import { useUserStore } from '@/store/userStore';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [dbReady, setDbReady] = useState(false);

  const setWorkoutDb = useWorkoutStore((s) => s.setDb);
  const setHabitDb = useHabitStore((s) => s.setDb);
  const initUser = useUserStore((s) => s.initUser);

  useEffect(() => {
    async function bootstrap() {
      const db = await initDB();
      setWorkoutDb(db);
      setHabitDb(db);
      await initUser();
      const userId = useUserStore.getState().userId;
      await seedDefaultHabits(db, userId);
      setDbReady(true);
    }
    bootstrap();
  }, []);

  if (!dbReady) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#0a7ea4" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="auth/login" options={{ headerShown: false }} />
        <Stack.Screen name="auth/registro" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
