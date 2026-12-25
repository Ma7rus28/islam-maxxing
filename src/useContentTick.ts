import { dayKey } from './core/day';
import { Kind, todaysItem } from './library';
import { useApp } from './state/AppProvider';

/** Ticks a reading, unless the day has turned and it is no longer today's; then just refreshes. */
export function useContentTick() {
  const { state, toggleTask, refreshDay } = useApp();
  return (kind: Kind, id: string) => {
    if (todaysItem(state, dayKey(new Date()), kind).id === id) toggleTask(kind);
    else refreshDay();
  };
}
