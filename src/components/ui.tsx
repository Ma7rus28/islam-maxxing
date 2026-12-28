import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextProps, View, ViewStyle } from 'react-native';
import { useApp } from '../state/AppProvider';
import { useColors } from '../theme';

/** A scrolling page. Shows a spinner until the saved state has loaded. */
export function Screen({ children }: { children: ReactNode }) {
  const c = useColors();
  const { ready } = useApp();
  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={styles.screen}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {ready ? children : <ActivityIndicator color={c.accent} />}
    </ScrollView>
  );
}

type Variant = 'body' | 'title' | 'heading' | 'muted';

export function T({ variant = 'body', style, ...props }: TextProps & { variant?: Variant }) {
  const c = useColors();
  return <Text {...props} style={[styles[variant], { color: variant === 'muted' ? c.muted : c.text }, style]} />;
}

export function Arabic({ children }: { children: string }) {
  const c = useColors();
  return (
    <Text style={[styles.arabic, { color: c.text }]} accessibilityLanguage="ar">
      {children}
    </Text>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }, style]}>{children}</View>;
}

/** A checkbox; with `showLabel` the label is part of the tap target. */
export function Checkbox(props: { label: string; checked: boolean; onPress: () => void; showLabel?: boolean }) {
  const { label, checked, onPress, showLabel } = props;
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      aria-checked={checked}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={[styles.checkbox, showLabel && styles.checkboxRow]}
    >
      <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={28} color={checked ? c.accent : c.muted} />
      {showLabel ? <T style={styles.flex}>{label}</T> : null}
    </Pressable>
  );
}

export function Button({ title, onPress, quiet, label }: { title: string; onPress: () => void; quiet?: boolean; label?: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.button, { borderColor: c.accent, backgroundColor: quiet ? 'transparent' : c.accent }]}
    >
      <Text style={[styles.buttonText, { color: quiet ? c.accent : c.onAccent }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 12, paddingBottom: 40, width: '100%', maxWidth: 640, alignSelf: 'center' },
  title: { fontSize: 24, fontWeight: '700' },
  heading: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 24 },
  muted: { fontSize: 15, lineHeight: 21 },
  arabic: { fontSize: 28, lineHeight: 52, textAlign: 'right', writingDirection: 'rtl' },
  card: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 8 },
  checkbox: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  checkboxRow: { flexDirection: 'row', justifyContent: 'flex-start', gap: 12, paddingHorizontal: 8 },
  flex: { flex: 1 },
  button: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 17, fontWeight: '600' },
});
