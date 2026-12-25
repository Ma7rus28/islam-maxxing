import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { ReminderSettings } from '../../src/components/ReminderSettings';
import { Button, Card, Screen, T } from '../../src/components/ui';
import { useApp } from '../../src/state/AppProvider';
import { useColors } from '../../src/theme';

const MAX_TARGET = 100_000;

export default function Settings() {
  return (
    <Screen>
      <Target />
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

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  input: { flexGrow: 1, minWidth: 120, minHeight: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 17 },
});
