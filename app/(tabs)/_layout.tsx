import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { ComponentProps } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../../src/theme';

const icon = (name: ComponentProps<typeof Ionicons>['name']) =>
  function TabIcon({ color, size }: { color: unknown; size: number }) {
    return <Ionicons name={name} size={size} color={color as string} />;
  };

export default function TabLayout() {
  const c = useColors();
  const { bottom } = useSafeAreaInsets(); // the default bar clips the labels
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.muted, tabBarStyle: { height: 58 + bottom } }}>
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('checkbox-outline') }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats', tabBarIcon: icon('stats-chart-outline') }} />
      <Tabs.Screen name="library" options={{ title: 'Library', tabBarIcon: icon('book-outline') }} />
      <Tabs.Screen name="deal" options={{ title: 'Deal check', tabBarIcon: icon('briefcase-outline') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
