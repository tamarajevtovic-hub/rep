import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { CLOUD } from './cloudConfig';
import { addDays, todayISO } from './dates';
import type { AnimalId, AppData, Rescued, Workout } from './types';

export const cloudEnabled = !!(CLOUD.url && CLOUD.anonKey);

export const sb: SupabaseClient | null = cloudEnabled
  ? createClient(CLOUD.url, CLOUD.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  : null;

export interface Member {
  id: string;
  name: string;
  companion: AnimalId;
  companionName: string;
  animals: Rescued[];
}

export interface CrewWorkout extends Workout {
  userId: string;
}

export interface Poke {
  id: number;
  fromUser: string;
  message: string;
  createdAt: string;
}

export interface CrewState {
  crew: { id: string; code: string; name: string } | null;
  members: Member[];
  workouts: CrewWorkout[];
  pokes: Poke[];
}

const SYNC_DAYS = 120;
const CREW_DAYS = 30;

function need(): SupabaseClient {
  if (!sb) throw new Error('cloud disabled');
  return sb;
}

// ---------- prijava kodom iz mejla ----------

export async function sendCode(email: string): Promise<void> {
  const { error } = await need().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
  if (error) throw error;
}

export async function verifyCode(email: string, token: string): Promise<void> {
  const { error } = await need().auth.verifyOtp({ email: email.trim(), token: token.trim(), type: 'email' });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  await need().auth.signOut();
}

// ---------- slanje mojih podataka ----------

/** Šalje moj profil, životinje i treninge iz poslednjih 120 dana; briše na serveru one koje sam obrisala. */
export async function pushAll(data: AppData, userId: string): Promise<void> {
  const c = need();
  const p = data.profile;
  if (!p) return;
  const { error: pe } = await c.from('profiles').upsert({
    id: userId,
    name: p.name,
    companion: p.companion,
    companion_name: p.companionName,
    animals: data.game.rescued,
    updated_at: new Date().toISOString(),
  });
  if (pe) throw pe;

  const cutoff = addDays(todayISO(), -SYNC_DAYS);
  const mine = data.workouts.filter((w) => w.date >= cutoff);
  if (mine.length) {
    const rows = mine.map((w) => ({
      id: w.id, user_id: userId, date: w.date, status: w.status, kind: w.kind, title: w.title, data: w,
      updated_at: new Date().toISOString(),
    }));
    const { error } = await c.from('workouts').upsert(rows);
    if (error) throw error;
  }
  const { data: remote, error: re } = await c.from('workouts').select('id').eq('user_id', userId).gte('date', cutoff);
  if (re) throw re;
  const local = new Set(mine.map((w) => w.id));
  const gone = (remote ?? []).map((r) => r.id as string).filter((id) => !local.has(id));
  if (gone.length) {
    const { error } = await c.from('workouts').delete().eq('user_id', userId).in('id', gone);
    if (error) throw error;
  }
}

// ---------- ekipa ----------

export async function fetchCrew(userId: string): Promise<CrewState> {
  const c = need();
  const empty: CrewState = { crew: null, members: [], workouts: [], pokes: [] };
  const { data: me } = await c.from('profiles').select('crew_id').eq('id', userId).maybeSingle();
  const { data: pokeRows } = await c.from('pokes').select('id, from_user, message, created_at').eq('to_user', userId).eq('seen', false).order('created_at');
  const pokes: Poke[] = (pokeRows ?? []).map((r) => ({ id: r.id, fromUser: r.from_user, message: r.message, createdAt: r.created_at }));
  if (!me?.crew_id) return { ...empty, pokes };

  const [{ data: crew }, { data: profs }, { data: ws }] = await Promise.all([
    c.from('crews').select('id, code, name').eq('id', me.crew_id).maybeSingle(),
    c.from('profiles').select('id, name, companion, companion_name, animals').eq('crew_id', me.crew_id),
    c.from('workouts').select('user_id, data').gte('date', addDays(todayISO(), -CREW_DAYS)),
  ]);
  const members: Member[] = (profs ?? []).map((r) => ({
    id: r.id, name: r.name || '?', companion: r.companion as AnimalId, companionName: r.companion_name, animals: (r.animals ?? []) as Rescued[],
  }));
  const ids = new Set(members.map((m) => m.id));
  const workouts: CrewWorkout[] = (ws ?? [])
    .filter((r) => ids.has(r.user_id))
    .map((r) => ({ ...(r.data as Workout), userId: r.user_id }));
  return { crew: crew ?? null, members, workouts, pokes };
}

export async function createCrew(name: string): Promise<string> {
  const { data, error } = await need().rpc('create_crew', { crew_name: name });
  if (error) throw error;
  return data as string;
}

export async function joinCrew(code: string): Promise<string> {
  const { data, error } = await need().rpc('join_crew', { crew_code: code });
  if (error) throw error;
  return data as string;
}

export async function leaveCrew(): Promise<void> {
  const { error } = await need().rpc('leave_crew');
  if (error) throw error;
}

export async function sendPoke(from: string, to: string, message: string): Promise<void> {
  const { error } = await need().from('pokes').insert({ from_user: from, to_user: to, message });
  if (error) throw error;
}

export async function markPokesSeen(ids: number[]): Promise<void> {
  if (!ids.length) return;
  await need().from('pokes').update({ seen: true }).in('id', ids);
}

// ---------- raspoloženje zajedničkog svetilišta ----------

/** Prosek odrađenih treninga po članu u poslednjih 7 dana. */
export function crewMood(state: CrewState, today: string): 'cveta' | 'ok' | 'pospano' {
  const from = addDays(today, -6);
  const n = state.members.length || 1;
  const done = state.workouts.filter((w) => w.status === 'done' && w.date >= from && w.date <= today).length;
  const avg = done / n;
  return avg >= 2 ? 'cveta' : avg >= 0.75 ? 'ok' : 'pospano';
}

/** Kod ekipe iz linka (?ekipa=KOD), čuva se dok se korisnik ne prijavi. */
export function pendingCrewCode(): string | null {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('ekipa');
    if (fromUrl) {
      localStorage.setItem('rep-pending-crew', fromUrl.toUpperCase());
      window.history.replaceState(null, '', window.location.pathname);
    }
    return localStorage.getItem('rep-pending-crew');
  } catch {
    return null;
  }
}

export function clearPendingCrewCode(): void {
  try { localStorage.removeItem('rep-pending-crew'); } catch { /* ništa */ }
}
