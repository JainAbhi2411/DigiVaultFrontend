import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider, MD3DarkTheme } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '../store';
import { colors } from '../constants/theme';

const paperTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    background:  colors.background,
    surface:     colors.surface,
    primary:     colors.primary,
    onSurface:   colors.text,
    secondary:   colors.secondary,
    surfaceVariant: colors.surfaceVariant,
  },
};

export default function RootLayout() {
  const { loadStoredAuth } = useAuthStore();
  useEffect(() => { loadStoredAuth(); }, []);

  return (
    <SafeAreaProvider>
      <PaperProvider theme={paperTheme}>
        <StatusBar style="light" backgroundColor={colors.background} translucent={false} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'fade_from_bottom' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="vault/[id]"         options={{ presentation: 'card',  animation: 'slide_from_right' }} />
          <Stack.Screen name="vault/upload"        options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="nominees/add"        options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="nominees/[id]"       options={{ presentation: 'card',  animation: 'slide_from_right' }} />
          <Stack.Screen name="switch/settings"     options={{ presentation: 'card',  animation: 'slide_from_right' }} />
          <Stack.Screen name="emergency/index"     options={{ presentation: 'card',  animation: 'slide_from_right' }} />
          <Stack.Screen name="profile"             options={{ presentation: 'card',  animation: 'slide_from_right' }} />
          <Stack.Screen name="(auth)/forgot-password" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="secrets/index"       options={{ presentation: 'card',  animation: 'slide_from_right' }} />
          <Stack.Screen name="secrets/write"       options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="prescriptions/index" options={{ presentation: 'card',  animation: 'slide_from_right' }} />
          <Stack.Screen name="prescriptions/add"   options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="expenses/add"         options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="expenses/monthly"     options={{ presentation: 'card',  animation: 'slide_from_right' }} />
          <Stack.Screen name="expenses/history"     options={{ presentation: 'card',  animation: 'slide_from_right' }} />
          <Stack.Screen name="doctors/index"        options={{ presentation: 'card',  animation: 'slide_from_right' }} />
          <Stack.Screen name="doctors/add"          options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="medical-reports/index" options={{ presentation: 'card',  animation: 'slide_from_right' }} />
          <Stack.Screen name="medical-reports/add"   options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="nominee-setup"          options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="(nominee)"              />
        </Stack>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
