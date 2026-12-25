import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { AppState, Linking, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';
import { Reminder, ReminderKind } from '../core/types';
import { hasPermission, requestPermission } from '../notify';
import { useApp } from '../state/AppProvider';
import { useColors } from '../theme';
import { Button, Card, T } from './ui';

const NAMES: Record<ReminderKind, string> = { dhikr: 'Dhikr', dua: 'Dua', hadith: 'Hadith', lesson: 'Lessons' };

/** "Dhikr 1", "Dhikr 2", ... where a kind has several reminders. */
function nameOf(r: Reminder, all: Reminder[]): string {
  const same = all.filter((x) => x.kind === r.kind);
  return same.length > 1 ? `${NAMES[r.kind]} ${same.indexOf(r) + 1}` : NAMES[r.kind];
}

function shift(time: string, hours: number, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const two = (n: number, size: number) => String((n + size) % size).padStart(2, '0');
  return `${two(h + hours, 24)}:${two(m + minutes, 60)}`;
}

export function ReminderSettings() {
  const { state, setReminders, setRemindersOn } = useApp();
  const [blocked, setBlocked] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const native = Platform.OS !== 'web';
  const on = state.remindersOn;

  // Permission can be changed in iPhone Settings at any time, so check again on return.
  useEffect(() => {
    if (!native || !on) return;
    const check = () => {
      hasPermission().then((granted) => setBlocked(!granted), () => {});
    };
    check();
    const sub = AppState.addEventListener('change', (status) => status === 'active' && check());
    return () => sub.remove();
  }, [native, on]);

  const toggleAll = async (value: boolean) => {
    const granted = value && (await requestPermission().catch(() => false));
    setBlocked(value && !granted);
    setRemindersOn(granted);
  };

  const update = (id: string, change: Partial<Reminder>) =>
    setReminders(state.reminders.map((r) => (r.id === id ? { ...r, ...change } : r)));

  return (
    <Card>
      <Row name="Reminders" heading value={on} onChange={toggleAll} />
      {!native ? <T variant="muted">The web version cannot send reminders. They need the installed iPhone app.</T> : null}
      {native && blocked ? (
        <>
          <T>
            Notifications are not allowed. In iPhone Settings, open Notifications, choose Expo Go (or this app) and turn on
            Allow Notifications. Then switch reminders on here.
          </T>
          <Button quiet title="Open iPhone Settings" onPress={() => Linking.openSettings()} />
        </>
      ) : null}
      <T variant="muted">
        Dhikr reminders stop for the day once both boxes are ticked. Reminders are only planned a little ahead, so open the
        app at least every few days to keep them coming.
      </T>

      {state.reminders.map((r) => {
        const name = nameOf(r, state.reminders);
        return (
          <View key={r.id}>
            <Row
              name={name}
              value={r.enabled}
              onChange={(enabled) => update(r.id, { enabled })}
              time={r.time}
              onPressTime={() => setEditing(editing === r.id ? null : r.id)}
              expanded={editing === r.id}
            />
            {editing === r.id ? (
              <View style={styles.steppers}>
                <Stepper
                  label="Hour"
                  value={r.time.slice(0, 2)}
                  name={name}
                  unit="hour"
                  onStep={(d) => update(r.id, { time: shift(r.time, d, 0) })}
                />
                <Stepper
                  label="Minute"
                  value={r.time.slice(3)}
                  name={name}
                  unit="minute"
                  onStep={(d) => update(r.id, { time: shift(r.time, 0, d * 5) })}
                />
              </View>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}

function Row(props: {
  name: string;
  value: boolean;
  onChange: (value: boolean) => void;
  heading?: boolean;
  time?: string;
  onPressTime?: () => void;
  expanded?: boolean;
}) {
  const c = useColors();
  return (
    <View style={styles.row}>
      <T variant={props.heading ? 'heading' : 'body'} style={styles.flex}>
        {props.name}
      </T>
      {props.time ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Change time for ${props.name}, ${props.time}`}
          accessibilityState={{ expanded: props.expanded }}
          onPress={props.onPressTime}
          style={[styles.time, { borderColor: props.expanded ? c.accent : c.border }]}
        >
          <T style={{ color: c.accent }}>{props.time}</T>
        </Pressable>
      ) : null}
      <Switch
        accessibilityLabel={props.name}
        value={props.value}
        onValueChange={props.onChange}
        trackColor={{ true: c.accent, false: c.border }}
        // react-native-web names the "on" colours separately and defaults to its own teal.
        {...(Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : null)}
      />
    </View>
  );
}

function Stepper(props: { label: string; value: string; name: string; unit: string; onStep: (direction: 1 | -1) => void }) {
  const c = useColors();
  const button = (d: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${props.name}: ${d < 0 ? 'earlier' : 'later'} ${props.unit}`}
      onPress={() => props.onStep(d)}
      style={[styles.step, { borderColor: c.accent }]}
    >
      <Ionicons name={d < 0 ? 'remove' : 'add'} size={22} color={c.accent} />
    </Pressable>
  );
  return (
    <View style={styles.stepper}>
      <T variant="muted">{props.label}</T>
      <View style={styles.stepperRow}>
        {button(-1)}
        <T variant="heading" style={styles.value}>
          {props.value}
        </T>
        {button(1)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  flex: { flex: 1 },
  time: { minHeight: 44, minWidth: 72, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  steppers: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', gap: 12, paddingVertical: 8 },
  stepper: { alignItems: 'center', gap: 4 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  step: { width: 44, height: 44, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  value: { minWidth: 32, textAlign: 'center' },
});
