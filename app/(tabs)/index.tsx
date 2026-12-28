import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card, Checkbox, Screen, T } from '../../src/components/ui';
import { doneCount, isDone, streak, totalCount } from '../../src/core/progress';
import { KINDS, LABELS, todaysItem } from '../../src/library';
import { useApp } from '../../src/state/AppProvider';
import { useColors } from '../../src/theme';
import { useContentTick } from '../../src/useContentTick';

export default function Today() {
  const c = useColors();
  const { state, today, toggleTask } = useApp();
  const tickContent = useContentTick();
  const done = doneCount(state, today);
  const days = streak(state, today);
  const [year, month, date] = today.split('-').map(Number);
  const target = state.target.toLocaleString('en-US');
  const total = totalCount(state);

  return (
    <Screen>
      <Card>
        <T variant="muted">
          {new Date(year, month - 1, date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
        </T>
        <View style={styles.summary}>
          <T variant="title">{`${done} of ${total} done`}</T>
          <View style={styles.streak}>
            <Ionicons name="flame" size={22} color={c.gold} />
            <T variant="heading">{`${days} day streak`}</T>
          </View>
        </View>
        <View style={[styles.track, { backgroundColor: c.border }]}>
          <View style={[styles.fill, { backgroundColor: c.accent, width: `${(done / total) * 100}%` }]} />
        </View>
        {done === total ? <T style={{ color: c.accent }}>{`All ${inWords(total)} done today. Alhamdulillah.`}</T> : null}
      </Card>

      <Card style={styles.list}>
        {(
          [
            ['istighfar', `Astaghfirullah ×${target}`],
            ['durood', `Durood ×${target}`],
            ['quran', 'Quran with its meaning'],
          ] as const
        ).map(([task, label]) => (
          <Checkbox key={task} showLabel label={label} checked={isDone(state, today, task)} onPress={() => toggleTask(task)} />
        ))}
        {state.custom.map(({ id, label }) => (
          <Checkbox key={id} showLabel label={label} checked={isDone(state, today, id)} onPress={() => toggleTask(id)} />
        ))}
      </Card>

      {KINDS.map((kind) => {
        const item = todaysItem(state, today, kind);
        return (
          <Card key={kind} style={styles.row}>
            <Checkbox label={LABELS[kind].task} checked={isDone(state, today, kind)} onPress={() => tickContent(kind, item.id)} />
            <Link href={`/item/${kind}/${item.id}`} asChild>
              <Pressable accessibilityRole="link" style={styles.open}>
                <View style={styles.flex}>
                  <T variant="muted">{LABELS[kind].task}</T>
                  <T variant="heading">{item.title}</T>
                </View>
                <Ionicons name="chevron-forward" size={20} color={c.muted} />
              </Pressable>
            </Link>
          </Card>
        );
      })}
    </Screen>
  );
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const inWords = (n: number) => WORDS[n] ?? String(n);

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%' },
  list: { padding: 6, gap: 0 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 6 },
  open: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 6 },
  flex: { flex: 1 },
});
