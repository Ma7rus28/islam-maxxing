import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState as RNAppState } from 'react-native';
import { dayKey } from '../core/day';
import { AddResult, addCustom, removeCustom, toggle } from '../core/progress';
import { defaultState, migrate } from '../core/storage';
import { AppState, DayKey, Reminder } from '../core/types';
import { syncNotifications } from '../notify';

export const STORAGE_KEY = 'islam-maxxing/state';

type App = {
  state: AppState;
  today: DayKey;
  ready: boolean;
  toggleTask: (task: string) => void;
  /** Adds the user's own tick to the Today list. */
  addCustomTask: (label: string) => AddResult;
  removeCustomTask: (id: string) => void;
  setTarget: (target: number) => void;
  setReminders: (reminders: Reminder[]) => void;
  setRemindersOn: (on: boolean) => void;
  /** Re-reads the clock, for when the screen may still be showing yesterday. */
  refreshDay: () => void;
};

const Context = createContext<App | null>(null);

export function useApp(): App {
  const app = useContext(Context);
  if (!app) throw new Error('useApp needs an AppProvider');
  return app;
}

const now = () => dayKey(new Date());

function parse(json: string | null): unknown {
  try {
    return json === null ? null : JSON.parse(json);
  } catch {
    return null;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [today, setToday] = useState(now);
  const [state, setState] = useState(() => defaultState(now()));
  const [ready, setReady] = useState(false);
  // Bumped whenever the app comes back, so reminders are topped up.
  const [resumed, setResumed] = useState(0);
  // False until a successful read, so saved data is never overwritten unseen.
  const canSave = useRef(false);
  // The latest state, so an add can report its result straight away.
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(
      (json) => {
        canSave.current = true;
        setState(migrate(parse(json), now()));
        setReady(true);
      },
      () => setReady(true),
    );
  }, []);

  useEffect(() => {
    if (ready && canSave.current) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [ready, state]);

  useEffect(() => {
    // If the saved state could not be read, leave the existing reminders alone too.
    if (ready && canSave.current) syncNotifications(state, new Date()).catch(() => {});
  }, [ready, state, today, resumed]);

  const refreshDay = useCallback(() => setToday(now()), []);

  useEffect(() => {
    const timer = setInterval(refreshDay, 60_000);
    const sub = RNAppState.addEventListener('change', (status) => {
      if (status !== 'active') return;
      refreshDay();
      setResumed((n) => n + 1);
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [refreshDay]);

  const actions = useMemo(
    () => ({
      toggleTask: (task: string) => {
        const day = now();
        setToday(day);
        setState((s) => toggle(s, day, task));
      },
      addCustomTask: (label: string) => {
        const id = `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        const { state: next, result } = addCustom(stateRef.current, label, now(), id);
        if (result === 'added') {
          stateRef.current = next;
          setState(next);
        }
        return result;
      },
      removeCustomTask: (id: string) => setState((s) => removeCustom(s, id)),
      setTarget: (target: number) => setState((s) => ({ ...s, target })),
      setReminders: (reminders: Reminder[]) => setState((s) => ({ ...s, reminders })),
      setRemindersOn: (remindersOn: boolean) => setState((s) => ({ ...s, remindersOn })),
      refreshDay,
    }),
    [refreshDay],
  );

  return <Context.Provider value={{ state, today, ready, ...actions }}>{children}</Context.Provider>;
}
