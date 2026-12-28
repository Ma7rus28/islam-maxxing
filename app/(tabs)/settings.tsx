import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { ReminderSettings } from '../../src/components/ReminderSettings';
import { Button, Card, Screen, T } from '../../src/components/ui';
import { AddResult, MAX_CUSTOM, MAX_LABEL } from '../../src/core/progress';
import { useApp } from '../../src/state/AppProvider';
import { useColors } from '../../src/theme';

const MAX_TARGET = 100_000;

export default function Settings() {
  return (
    <Screen>
      <Target />
      <OwnTicks />
      <ReminderSettings />
      <Card>
        <T variant="heading">About and sources</T>
        <T>
          Quran passages are cited by surah and ayah. Hadith are from Sahih al-Bukhari and Sahih Muslim. Lessons list their
          own sources.
        </T>
        <T>
          The content is awaiting review by a qualified scholar. Please check with one before acting on anything that matters.
        </T>
        <T variant="muted">The app works offline and collects nothing. Your progress stays on this phone.</T>
      </Card>
    </Screen>
  );
}

// Mounted only once the state has loaded (inside Screen), so it starts from the saved target.
function Target() {
  const c = useColors();
  const { state, setTarget } = useApp();
  const [text, setText] = useState(String(state.target));
  const [result, setResult] = useState<'saved' | 'invalid' | null>(null);

  const save = () => {
    const value = text.trim();
    const n = Number(value);
    const valid = /^\d+$/.test(value) && n >= 1 && n <= MAX_TARGET;
    if (valid) setTarget(n);
    setResult(valid ? 'saved' : 'invalid');
  };

  return (
    <Card>
      <T variant="heading">Daily dhikr target</T>
      <T variant="muted">A personal target for astaghfirullah and durood, each. Change it to what you can keep up.</T>
      <View style={styles.row}>
        <TextInput
          accessibilityLabel="Daily dhikr target"
          value={text}
          onChangeText={(t) => {
            setText(t);
            setResult(null);
          }}
          keyboardType="number-pad"
          style={[styles.input, { color: c.text, borderColor: c.border, backgroundColor: c.bg }]}
        />
        <Button title="Save target" onPress={save} />
      </View>
      {result === 'saved' ? <T style={{ color: c.accent }}>Saved.</T> : null}
      {result === 'invalid' ? <T style={{ color: c.warn }}>Enter a whole number from 1 to 100,000.</T> : null}
    </Card>
  );
}

const ADD_MESSAGES: Record<Exclude<AddResult, 'added'>, string> = {
  empty: 'Type what you want to tick off each day.',
  duplicate: 'That is already on your list.',
  full: `You can have up to ${MAX_CUSTOM} of your own.`,
};

// Lets the user put their own daily ticks on the Today list.
function OwnTicks() {
  const c = useColors();
  const { state, addCustomTask, removeCustomTask } = useApp();
  const [text, setText] = useState('');
  const [result, setResult] = useState<AddResult | null>(null);

  const add = () => {
    const r = addCustomTask(text);
    setResult(r);
    if (r === 'added') setText('');
  };

  return (
    <Card>
      <T variant="heading">Your own checklist</T>
      <T variant="muted">Add anything you want to tick off each day. It shows on Today, under Quran.</T>
      <View style={styles.row}>
        <TextInput
          accessibilityLabel="New checklist item"
          placeholder="For example: Pray Tahajjud"
          placeholderTextColor={c.muted}
          value={text}
          maxLength={MAX_LABEL}
          onChangeText={(t) => {
            setText(t);
            setResult(null);
          }}
          onSubmitEditing={add}
          returnKeyType="done"
          style={[styles.input, { color: c.text, borderColor: c.border, backgroundColor: c.bg }]}
        />
        <Button title="Add to checklist" onPress={add} />
      </View>
      {result === 'added' ? <T style={{ color: c.accent }}>Added to Today.</T> : null}
      {result && result !== 'added' ? <T style={{ color: c.warn }}>{ADD_MESSAGES[result]}</T> : null}
      {state.custom.map(({ id, label }) => (
        <View key={id} style={styles.item}>
          <T style={styles.flex}>{label}</T>
          <Button quiet title="Remove" label={`Remove ${label}`} onPress={() => removeCustomTask(id)} />
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  input: { flexGrow: 1, minWidth: 120, minHeight: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 17 },
});
