import { buildSchedule } from '../schedule';
import { defaultState } from '../storage';
import { toggle } from '../progress';
import { AppState } from '../types';

const today = '2026-05-10';
const tomorrow = '2026-05-11';
const at = (h: number, m = 0, day = 10) => new Date(2026, 4, day, h, m);
const on = (): AppState => ({ ...defaultState(today), remindersOn: true });
const ids = (s: AppState, now: Date) => buildSchedule(s, now).map((n) => n.id);

describe('buildSchedule', () => {
  it('is empty when reminders are off', () => {
    expect(buildSchedule(defaultState(today), at(0))).toEqual([]);
  });

  it('is empty when every reminder is disabled', () => {
    const s = on();
    s.reminders = s.reminders.map((r) => ({ ...r, enabled: false }));
    expect(buildSchedule(s, at(0))).toEqual([]);
  });

  it('returns 60 future slots, soonest first, with unique ids', () => {
    const list = buildSchedule(on(), at(0));
    expect(list).toHaveLength(60);
    expect(new Set(list.map((n) => n.id)).size).toBe(60);
    const times = list.map((n) => n.at.getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(list[0].at).toEqual(at(7));
    expect(list[59].at).toEqual(at(20, 30, 19)); // 6 a day for 10 days
  });

  it('reaches further ahead when fewer reminders are enabled', () => {
    const s = on();
    s.reminders = s.reminders.map((r) => ({ ...r, enabled: r.id === 'dua' }));
    const list = buildSchedule(s, at(0));
    expect(list).toHaveLength(60);
    expect(list[59].at).toEqual(new Date(2026, 6, 8, 7, 0));
  });

  it('drops past slots, including the current minute', () => {
    expect(buildSchedule(on(), at(12, 30))[0].at).toEqual(at(14));
  });

  it('drops dhikr today once both are ticked, but not tomorrow', () => {
    let s = toggle(on(), today, 'istighfar');
    expect(ids(s, at(0))).toContain(`dhikr-evening:${today}`);
    s = toggle(s, today, 'durood');
    expect(ids(s, at(0))).not.toContain(`dhikr-evening:${today}`);
    expect(ids(s, at(0))).toContain(`dhikr-evening:${tomorrow}`);
  });

  it('names only what is still unticked', () => {
    const body = (s: AppState) => buildSchedule(s, at(8))[0].body;
    expect(body(on())).toBe('Still to do today: Astaghfirullah x1,000 and Durood x1,000');
    expect(body(toggle(on(), today, 'istighfar'))).toBe('Still to do today: Durood x1,000');
    expect(body({ ...toggle(on(), today, 'durood'), target: 100 })).toBe('Still to do today: Astaghfirullah x100');
  });

  it('keeps the lesson slot until both lessons are done', () => {
    let s = toggle(on(), today, 'seerah');
    expect(ids(s, at(0))).toContain(`lesson:${today}`);
    s = toggle(s, today, 'business');
    expect(ids(s, at(0))).not.toContain(`lesson:${today}`);
  });

  it('skips dua and hadith once done', () => {
    const s = toggle(toggle(on(), today, 'dua'), today, 'hadith');
    expect(ids(s, at(0))).not.toContain(`dua:${today}`);
    expect(ids(s, at(0))).not.toContain(`hadith:${today}`);
    expect(ids(s, at(0))).toContain(`dua:${tomorrow}`);
  });

  it('keeps wall-clock times across a DST change', () => {
    const s = { ...defaultState('2026-03-07'), remindersOn: true };
    const list = buildSchedule(s, new Date(2026, 2, 7, 0, 0));
    expect(list.filter((n) => n.id.startsWith('dua:')).map((n) => [n.at.getDate(), n.at.getHours()])).toEqual(
      Array.from({ length: 10 }, (_, i) => [7 + i, 7]),
    );
  });
});
