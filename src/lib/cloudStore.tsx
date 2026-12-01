import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { cloudEnabled, fetchCrew, markPokesSeen, pushAll, sb, type CrewState } from './cloud';
import { useStore } from './store';

interface Cloud {
  enabled: boolean;
  userId: string | null;
  email: string | null;
  crew: CrewState | null;
  syncing: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  dismissPokes: () => void;
}

const Ctx = createContext<Cloud | null>(null);

export function CloudProvider({ children }: { children: ReactNode }) {
  const { data } = useStore();
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [crew, setCrew] = useState<CrewState | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    if (!sb) return;
    sb.auth.getSession().then(({ data: s }) => {
      setUserId(s.session?.user.id ?? null);
      setEmail(s.session?.user.email ?? null);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => {
      setUserId(s?.user.id ?? null);
      setEmail(s?.user.email ?? null);
      if (!s) setCrew(null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    if (!sb || !userId) return;
    setSyncing(true);
    try {
      await pushAll(dataRef.current, userId);
      setCrew(await fetchCrew(userId));
      setError(null);
    } catch (e) {
      setError((e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e)));
    } finally {
      setSyncing(false);
    }
  }, [userId]);

  // posle prijave, i kad se aplikacija vrati u fokus
  useEffect(() => {
    if (!userId) return;
    refresh();
    const onVis = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [userId, refresh]);

  // pošalji izmene par sekundi posle poslednje promene
  useEffect(() => {
    if (!userId || !data.profile) return;
    const t = setTimeout(() => {
      pushAll(dataRef.current, userId).catch((e) => setError((e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e))));
    }, 2500);
    return () => clearTimeout(t);
  }, [data, userId]);

  const dismissPokes = useCallback(() => {
    if (!crew?.pokes.length) return;
    markPokesSeen(crew.pokes.map((p) => p.id));
    setCrew({ ...crew, pokes: [] });
  }, [crew]);

  return (
    <Ctx.Provider value={{ enabled: cloudEnabled, userId, email, crew, syncing, error, refresh, dismissPokes }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCloud(): Cloud {
  const c = useContext(Ctx);
  if (!c) throw new Error('CloudProvider nedostaje');
  return c;
}
