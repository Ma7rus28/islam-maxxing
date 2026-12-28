import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card, Screen, T } from '../../src/components/ui';
import { addMonths, DayStatus, dayStatus, HabitStats, monthGrid, stats, XP_PER_FULL_DAY, XP_PER_TICK } from '../../src/core/stats';
import { AppState, DayKey } from '../../src/core/types';
import { LABELS } from '../../src/library';
import { useApp } from '../../src/state/AppProvider';
import { Colors, useColors } from '../../src/theme';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const STATUS_WORDS: Record<DayStatus, string> = {
  full: 'all done',
  partial: 'partly done',
  none: 'nothing ticked',
  before: 'before you started',
  future: 'still to come',
};

function habitLabel(s: AppState, id: string): string {
  const target = s.target.toLocaleString('en-US');
  if (id === 'istighfar') return `Astaghfirullah ×${target}`;
  if (id === 'durood') return `Durood ×${target}`;
  if (id === 'quran') return 'Quran with its meaning';
  if (id in LABELS) return LABELS[id as keyof typeof LABELS].task;
  return s.custom.find((c) => c.id === id)?.label ?? id;
}

/** A short verdict on the last seven days of a habit. */
function verdict(h: HabitStats, c: Colors): { text: string; color: string } {
  const days = Math.min(7, h.possible);
  if (h.possible === 0) return { text: 'New', color: c.muted };
  if (h.week >= days) return { text: 'Every day', color: c.accent };
  if (h.week >= 5) return { text: 'Strong', color: c.accent };
  if (h.week >= 3) return { text: 'Building', color: c.gold };
  return { text: 'Needs work', color: c.warn };
}

const monthName = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
};

const dayName = (day: DayKey) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
};

function Bar({ value, color }: { value: number; color: string }) {
  const c = useColors();
  return (
    <View style={[styles.track, { backgroundColor: c.border }]}>
      <View style={[styles.fill, { backgroundColor: color, width: `${Math.max(0, Math.min(1, value)) * 100}%` }]} />
    </View>
  );
}

function Tile({ value, label }: { value: number; label: string }) {
  const c = useColors();
  return (
    <View style={[styles.tile, { borderColor: c.border }]}>
      <T variant="title">{value.toLocaleString('en-US')}</T>
      <T variant="muted">{label}</T>
    </View>
  );
}

export default function Statistics() {
  const c = useColors();
  const { state, today } = useApp();
  const st = useMemo(() => stats(state, today), [state, today]);
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const thisMonth = today.slice(0, 7);
  const firstMonth = st.first.slice(0, 7);
  const todayFull = dayStatus(state, today, today) === 'full';
  const habits = [...st.habits].sort((a, b) => b.rate - a.rate || b.current - a.current);

  const push =
    st.current === 0
      ? 'Finish everything today to start a new streak.'
      : todayFull
        ? `Today is done. Your streak is ${st.current} ${st.current === 1 ? 'day' : 'days'}. Come back tomorrow to keep it going.`
        : `Finish everything today to make it ${st.current + 1} days.`;
  const toNext = st.nextStreak === null ? null : st.nextStreak - st.current;

  const fill: Record<DayStatus, string> = {
    full: c.accent,
    partial: c.gold,
    none: c.border,
    before: 'transparent',
    future: 'transparent',
  };

  return (
    <Screen>
      <Card>
        <View style={styles.between}>
          <View style={styles.flex}>
            <T variant="muted">{`Level ${st.level}`}</T>
            <T variant="title">{st.rank}</T>
          </View>
          <View style={[styles.levelBadge, { backgroundColor: c.gold }]}>
            <T variant="title" style={{ color: c.onAccent }}>
              {String(st.level)}
            </T>
          </View>
        </View>
        <Bar value={st.levelXp / st.levelSize} color={c.gold} />
        <T variant="muted">{`${st.xp.toLocaleString('en-US')} XP. ${(st.levelSize - st.levelXp).toLocaleString('en-US')} more to level ${st.level + 1}.`}</T>
        <T variant="muted">{`${XP_PER_TICK} XP for each tick, and ${XP_PER_FULL_DAY} more for each day you finish everything.`}</T>
      </Card>

      <Card>
        <View style={styles.row}>
          <Ionicons name="flame" size={36} color={st.current > 0 ? c.gold : c.muted} />
          <View style={styles.flex}>
            <T variant="title">{`${st.current} day streak`}</T>
            <T variant="muted">{`Best: ${st.best} ${st.best === 1 ? 'day' : 'days'}`}</T>
          </View>
        </View>
        <T>{push}</T>
        {st.nextStreak !== null && toNext !== null ? (
          <>
            <Bar value={st.current / st.nextStreak} color={c.accent} />
            <T variant="muted">{`${toNext} more ${toNext === 1 ? 'day' : 'days'} to the ${st.nextStreak} day badge`}</T>
          </>
        ) : null}
      </Card>

      <View style={styles.tiles}>
        <Tile value={st.fullDays} label="Full days" />
        <Tile value={st.partialDays} label="Partial days" />
        <Tile value={st.missedDays} label="Missed days" />
        <Tile value={st.totalTicks} label="Total ticks" />
      </View>

      <Card>
        <View style={styles.between}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            disabled={month <= firstMonth}
            onPress={() => setMonth((m) => addMonths(m, -1))}
            style={styles.arrow}
          >
            <Ionicons name="chevron-back" size={22} color={month <= firstMonth ? c.border : c.accent} />
          </Pressable>
          <T variant="heading">{monthName(month)}</T>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            disabled={month >= thisMonth}
            onPress={() => setMonth((m) => addMonths(m, 1))}
            style={styles.arrow}
          >
            <Ionicons name="chevron-forward" size={22} color={month >= thisMonth ? c.border : c.accent} />
          </Pressable>
        </View>
        <View style={styles.week}>
          {WEEKDAYS.map((d, i) => (
            <T key={i} variant="muted" style={styles.weekday}>
              {d}
            </T>
          ))}
        </View>
        {monthGrid(month).map((week, i) => (
          <View key={i} style={styles.week}>
            {week.map((day, j) => {
              if (!day) return <View key={j} style={styles.cell} />;
              const status = dayStatus(state, day, today);
              return (
                <View
                  key={day}
                  accessible
                  accessibilityLabel={`${dayName(day)}: ${STATUS_WORDS[status]}`}
                  style={[
                    styles.cell,
                    styles.day,
                    { backgroundColor: fill[status] },
                    day === today && { borderWidth: 2, borderColor: c.text },
                  ]}
                >
                  <T
                    variant="muted"
                    style={{ color: status === 'full' ? c.onAccent : status === 'before' || status === 'future' ? c.muted : c.text }}
                  >
                    {String(Number(day.slice(8)))}
                  </T>
                </View>
              );
            })}
          </View>
        ))}
        <View style={styles.legend}>
          {(
            [
              ['full', 'All done'],
              ['partial', 'Some done'],
              ['none', 'None'],
            ] as const
          ).map(([status, label]) => (
            <View key={status} style={styles.row}>
              <View style={[styles.swatch, { backgroundColor: fill[status] }]} />
              <T variant="muted">{label}</T>
            </View>
          ))}
        </View>
      </Card>

      <Card>
        <T variant="heading">Each habit</T>
        <T variant="muted">Best kept first. The tag is how you did in the last 7 days.</T>
        {habits.map((h) => {
          const v = verdict(h, c);
          return (
            <View key={h.id} style={[styles.habit, { borderTopColor: c.border }]}>
              <View style={styles.between}>
                <T style={styles.flex}>{habitLabel(state, h.id)}</T>
                <T variant="muted" style={{ color: v.color, fontWeight: '600' }}>
                  {v.text}
                </T>
              </View>
              <Bar value={h.rate} color={v.color} />
              <T variant="muted">
                {`${Math.round(h.rate * 100)}% of days · ${h.week} of last 7 · streak ${h.current} · best ${h.best}`}
              </T>
            </View>
          );
        })}
      </Card>

      <Card>
        <T variant="heading">{`Badges: ${st.badges.filter((b) => b.earned).length} of ${st.badges.length}`}</T>
        <View style={styles.badges}>
          {st.badges.map((b) => (
            <View
              key={b.id}
              accessible
              accessibilityLabel={`${b.title}, ${b.earned ? 'earned' : 'not earned yet'}`}
              style={[styles.badge, { borderColor: b.earned ? c.gold : c.border, opacity: b.earned ? 1 : 0.55 }]}
            >
              <Ionicons name={b.earned ? 'ribbon' : 'lock-closed-outline'} size={26} color={b.earned ? c.gold : c.muted} />
              <T style={styles.badgeTitle}>{b.title}</T>
              <T variant="muted" style={styles.center}>
                {b.detail}
              </T>
            </View>
          ))}
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center', fontSize: 13, lineHeight: 17 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%' },
  levelBadge: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexGrow: 1, flexBasis: '40%', borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: 14, gap: 2 },
  arrow: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', gap: 4 },
  weekday: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, aspectRatio: 1 },
  day: { borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 4 },
  swatch: { width: 14, height: 14, borderRadius: 4 },
  habit: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, gap: 6 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badge: { width: '30%', flexGrow: 1, borderWidth: 1, borderRadius: 12, padding: 10, alignItems: 'center', gap: 4 },
  badgeTitle: { fontWeight: '600', textAlign: 'center', fontSize: 15 },
});
