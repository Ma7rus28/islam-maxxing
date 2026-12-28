import { defaultState, migrate } from '../storage';

const today = '2026-05-10';

describe('defaultState', () => {
  it('has the default target and reminders, with reminders off', () => {
    const s = defaultState(today);
    expect(s).toMatchObject({ version: 1, startDay: today, done: {}, target: 1000, remindersOn: false });
    expect(s.reminders.map((r) => [r.kind, r.time, r.enabled])).toEqual([
      ['dhikr', '09:00', true],
      ['dhikr', '14:00', true],
      ['dhikr', '20:30', true],
      ['dua', '07:00', true],
      ['hadith', '12:30', true],
      ['lesson', '18:00', true],
    ]);
    expect(new Set(s.reminders.map((r) => r.id)).size).toBe(6);
  });
  it('does not share objects between calls', () => {
    defaultState(today).reminders[0].time = '01:00';
    expect(defaultState(today).reminders[0].time).toBe('09:00');
  });
});

describe('migrate', () => {
  it.each([null, undefined, 'x', 7, true, [], {}])('gives defaults for %p', (raw) => {
    expect(migrate(raw, today)).toEqual(defaultState(today));
  });

  it('keeps a valid saved state unchanged', () => {
    const saved = defaultState('2026-01-01');
    saved.done = { '2026-01-02': ['dua', 'seerah'] };
    saved.target = 500;
    saved.remindersOn = true;
    saved.reminders[3] = { ...saved.reminders[3], time: '05:45', enabled: false };
    expect(migrate(JSON.parse(JSON.stringify(saved)), today)).toEqual(saved);
  });

  it('keeps valid own checklist items and their ticks, and drops bad ones', () => {
    const raw = {
      ...defaultState('2026-01-01'),
      custom: [
        { id: 'c-1', label: ' Walk ', from: '2026-03-01' },
        { id: 'c-1', label: 'Copy', from: '2026-03-01' },
        { id: 'bad id', label: 'X', from: '2026-03-01' },
        { id: 'c-2', label: '', from: '2026-03-01' },
        { id: 'c-3', label: 'Read', from: 'soon' },
      ],
      done: { '2026-03-02': ['c-1', 'c-2', 'dua', 'bad id'] },
    };
    const s = migrate(raw, today);
    expect(s.custom).toEqual([
      { id: 'c-1', label: 'Walk', from: '2026-03-01' },
      { id: 'c-3', label: 'Read', from: today },
    ]);
    expect(s.done).toEqual({ '2026-03-02': ['dua', 'c-1'] });
  });

  it('starts the Quran tick today for a state saved without it', () => {
    const { quranFrom, ...old } = defaultState('2026-01-01');
    expect(migrate(old, today)).toMatchObject({ startDay: '2026-01-01', quranFrom: today });
  });

  it('fills missing fields and keeps the present ones', () => {
    expect(migrate({ target: 300 }, today)).toEqual({ ...defaultState(today), target: 300 });
  });

  it('replaces wrong-typed fields', () => {
    const raw = { version: 'two', startDay: 20260101, done: 'all', target: '1000', remindersOn: 'yes', reminders: {} };
    expect(migrate(raw, today)).toEqual(defaultState(today));
  });

  it.each([0, -5, 2.5, NaN, Infinity])('rejects target %p', (target) => {
    expect(migrate({ target }, today).target).toBe(1000);
  });

  it('rejects impossible start days', () => {
    expect(migrate({ startDay: '2026-02-31' }, today).startDay).toBe(today);
  });

  it('cleans up the done log', () => {
    const done = {
      '2026-05-01': ['seerah', 'dua', 'dua', 'bogus', 3],
      '2026-05-02': 'dua',
      '2026-05-03': [],
      yesterday: ['dua'],
    };
    expect(migrate({ done }, today).done).toEqual({ '2026-05-01': ['dua', 'seerah'] });
  });

  it('repairs reminders field by field and keeps valid extra ones', () => {
    const defaults = defaultState(today).reminders;
    const reminders = [
      { id: defaults[0].id, kind: 'dhikr', time: '25:00', enabled: false },
      { id: defaults[1].id, kind: 'dhikr', time: '15:15', enabled: 'no' },
      { id: 'mine', kind: 'dua', time: '22:00', enabled: true },
      { id: 'bad', kind: 'nope', time: '22:00', enabled: true },
      null,
    ];
    expect(migrate({ reminders }, today).reminders).toEqual([
      { ...defaults[0], enabled: false },
      { ...defaults[1], time: '15:15' },
      ...defaults.slice(2),
      { id: 'mine', kind: 'dua', time: '22:00', enabled: true },
    ]);
  });
});
