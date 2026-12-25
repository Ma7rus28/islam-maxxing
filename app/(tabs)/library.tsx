import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Screen, T } from '../../src/components/ui';
import { ITEMS, Kind, KINDS, LABELS } from '../../src/library';
import { useColors } from '../../src/theme';

export default function Library() {
  const c = useColors();
  const [kind, setKind] = useState<Kind>('dua');

  return (
    <Screen>
      <View style={styles.tabs} accessibilityRole="tablist">
        {KINDS.map((k) => {
          const selected = k === kind;
          return (
            <Pressable
              key={k}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              aria-selected={selected}
              onPress={() => setKind(k)}
              style={[styles.tab, { borderColor: c.accent, backgroundColor: selected ? c.accent : 'transparent' }]}
            >
              <Text style={[styles.tabText, { color: selected ? c.onAccent : c.accent }]}>{LABELS[k].tab}</Text>
            </Pressable>
          );
        })}
      </View>

      <Card style={styles.list}>
        {ITEMS[kind].map((item, i) => (
          <Link key={item.id} href={`/item/${kind}/${item.id}`} asChild>
            <Pressable
              accessibilityRole="link"
              style={StyleSheet.flatten([styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }])}
            >
              <T variant="muted" style={styles.number}>
                {i + 1}
              </T>
              <T style={styles.flex}>{item.title}</T>
              <Ionicons name="chevron-forward" size={20} color={c.muted} />
            </Pressable>
          </Link>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tab: { flexGrow: 1, minHeight: 44, paddingHorizontal: 12, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 15, fontWeight: '600' },
  list: { paddingVertical: 2, gap: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingVertical: 10 },
  number: { minWidth: 26 },
  flex: { flex: 1 },
});
