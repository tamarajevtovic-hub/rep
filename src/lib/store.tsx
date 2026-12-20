import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AppData } from './types';
import { detectLang, t, type Key, type Lang } from './i18n';

const KEY = 'rep-data-v1';

export const EMPTY: AppData = {
  version: 1,
  profile: null,
  workouts: [],
  measures: [],
  game: {
    keysEarned: 0, keysSpent: 0, rewardedWorkoutIds: [], rescued: [], rareMonths: [],
    seeds: 0, seedsSpent: 0, seededWorkoutIds: [], decorations: [],
    outfits: [], wearing: {},
  },
};

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as AppData;
    return migrate(parsed);
  } catch {
    return EMPTY;
  }
}

/** Dopunjava starije podatke novim poljima. Ko je već trenirao dobija semenke za stare treninge. */
export function migrate(parsed: AppData): AppData {
  const d: AppData = { ...EMPTY, ...parsed, game: { ...EMPTY.game, ...parsed.game } };
  if (parsed.game && parsed.game.seeds === undefined) {
    const done = d.workouts.filter((w) => w.status === 'done');
    d.game.seeds = done.length * 5;
    d.game.seededWorkoutIds = done.map((w) => w.id);
  }
  return d;
}

interface Store {
  data: AppData;
  setData: (fn: (d: AppData) => AppData) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setState] = useState<AppData>(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* pun ili blokiran storage: aplikacija i dalje radi u memoriji */
    }
  }, [data]);
  return <Ctx.Provider value={{ data, setData: (fn) => setState(fn) }}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider nedostaje');
  return s;
}

/** Izabrani jezik i funkcija za prevod. */
export function useT() {
  const { data } = useStore();
  const lang: Lang = data.lang ?? detectLang();
  return { lang, tr: (key: Key, vars?: Record<string, string | number>) => t(lang, key, vars) };
}

export function isValidBackup(x: unknown): x is AppData {
  return !!x && typeof x === 'object' && (x as AppData).version === 1 && Array.isArray((x as AppData).workouts);
}
