import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { AppProvider } from '../src/state/AppProvider';
import { useColors } from '../src/theme';

export default function RootLayout() {
  const c = useColors();
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, primary: c.accent, background: c.bg, card: c.card, text: c.text, border: c.border },
  };
  return (
    <AppProvider>
      <ThemeProvider value={theme}>
        {/* A set background makes the iOS bar solid, so pages start below it and never show through. */}
        <Stack screenOptions={{ headerBackTitle: 'Back', headerTransparent: false, headerStyle: { backgroundColor: c.card } }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Back' }} />
        </Stack>
        <StatusBar style="auto" />
      </ThemeProvider>
    </AppProvider>
  );
}
