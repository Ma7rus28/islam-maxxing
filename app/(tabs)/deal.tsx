import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen, T } from '../../src/components/ui';
import { checkDeal, DEAL_QUESTIONS } from '../../src/core/dealCheck';
import { useColors } from '../../src/theme';

export default function DealCheck() {
  const c = useColors();
  const [answers, setAnswers] = useState<Record<string, 'yes' | 'no'>>({});
  const { complete, flags } = checkDeal(answers);
  const answered = Object.keys(answers).length;

  return (
    <Screen>
      <T variant="muted">Answer each question about the deal. This is a first check for red flags, not a ruling.</T>

      {DEAL_QUESTIONS.map((q) => (
        <Card key={q.id}>
          <T>{q.question}</T>
          <View style={styles.answers} accessibilityRole="radiogroup">
            {(['yes', 'no'] as const).map((value) => {
              const label = value === 'yes' ? 'Yes' : 'No';
              const checked = answers[q.id] === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityLabel={`${label}: ${q.question}`}
                  accessibilityState={{ checked }}
                  aria-checked={checked}
                  onPress={() => setAnswers((a) => ({ ...a, [q.id]: value }))}
                  style={[styles.answer, { borderColor: c.accent, backgroundColor: checked ? c.accent : 'transparent' }]}
                >
                  <Text style={[styles.answerText, { color: checked ? c.onAccent : c.accent }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </Card>
      ))}

      <Card>
        {!complete ? (
          <T variant="heading">{`${answered} of ${DEAL_QUESTIONS.length} answered`}</T>
        ) : flags.length === 0 ? (
          <T variant="heading">No red flags found</T>
        ) : (
          <>
            <T variant="heading" style={{ color: c.warn }}>
              {flags.length === 1 ? '1 thing to look at' : `${flags.length} things to look at`}
            </T>
            {flags.map((f) => (
              <T key={f.id}>{f.reason}</T>
            ))}
          </>
        )}
        <T variant="muted">These questions cannot cover every case. Ask a qualified scholar before relying on this.</T>
      </Card>

      {answered > 0 ? <Button quiet title="Start over" onPress={() => setAnswers({})} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  answers: { flexDirection: 'row', gap: 10 },
  answer: { flex: 1, minHeight: 44, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  answerText: { fontSize: 17, fontWeight: '600' },
});
