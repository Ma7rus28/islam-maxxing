import { Stack, useLocalSearchParams } from 'expo-router';
import { Card, Arabic, Checkbox, Screen, T } from '../../../src/components/ui';
import { isDone } from '../../../src/core/progress';
import { Item, ITEMS, Kind, KINDS, LABELS, todaysItem } from '../../../src/library';
import { useApp } from '../../../src/state/AppProvider';
import { useContentTick } from '../../../src/useContentTick';

export default function ItemScreen() {
  const { kind, id } = useLocalSearchParams<{ kind: string; id: string }>();
  const { state, today } = useApp();
  const tickContent = useContentTick();
  const known = KINDS.includes(kind as Kind) ? (kind as Kind) : null;
  const item = known ? ITEMS[known].find((i) => i.id === id) : undefined;

  return (
    <Screen>
      <Stack.Screen options={{ title: known ? LABELS[known].tab : 'Not found' }} />
      {item ? (
        <>
          <T variant="title" accessibilityRole="header">
            {item.title}
          </T>
          <Body item={item} />
          {todaysItem(state, today, item.kind).id === item.id ? (
            <Card style={{ padding: 6 }}>
              <Checkbox showLabel label="Done" checked={isDone(state, today, item.kind)} onPress={() => tickContent(item.kind, item.id)} />
            </Card>
          ) : null}
        </>
      ) : (
        <T>This item was not found.</T>
      )}
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: string }) {
  return (
    <Card>
      <T variant="heading">{title}</T>
      <T>{children}</T>
    </Card>
  );
}

function Body({ item }: { item: Item }) {
  if (item.kind === 'dua') {
    const d = item.data;
    return (
      <>
        <Section title="When to say it">{d.when}</Section>
        <Card>
          <Arabic>{d.arabic}</Arabic>
          <T style={{ fontStyle: 'italic' }}>{d.transliteration}</T>
          <T>{d.meaning}</T>
          <T variant="muted">{d.source}</T>
        </Card>
      </>
    );
  }
  if (item.kind === 'hadith') {
    const h = item.data;
    return (
      <>
        <Card>
          <Arabic>{h.arabic}</Arabic>
          <T>{h.english}</T>
          <T variant="muted">{h.source}</T>
        </Card>
        <Section title="Takeaway">{h.takeaway}</Section>
      </>
    );
  }
  const l = item.data;
  return (
    <>
      <Card>
        {l.body.map((paragraph, i) => (
          <T key={i}>{paragraph}</T>
        ))}
      </Card>
      <Section title="Takeaway">{l.takeaway}</Section>
      {l.action ? <Section title="Do this week">{l.action}</Section> : null}
      {l.scholarsDiffer ? <Section title="Where scholars differ">{l.scholarsDiffer}</Section> : null}
      <Card>
        <T variant="heading">Sources</T>
        {l.sources.map((source) => (
          <T key={source} variant="muted">
            {source}
          </T>
        ))}
      </Card>
    </>
  );
}
