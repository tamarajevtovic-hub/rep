import { COMMON_POOL, PUNK_NAMES, RARE_POOL, RESCUE_COST } from './animals';
import { decorById } from './decor';
import { outfitById, type Slot } from './outfits';
import { uid } from './dates';
import { monthKey, todayISO } from './dates';
import type { AppData, Decoration, Rescued, Workout } from './types';

export function keysAvailable(d: AppData): number {
  return d.game.keysEarned - d.game.keysSpent;
}

export function doneInMonth(workouts: Workout[], month: string): number {
  return workouts.filter((w) => w.status === 'done' && monthKey(w.date) === month).length;
}

export function companionLevel(workouts: Workout[]): { level: number; xp: number; next: number } {
  const xp = workouts.filter((w) => w.status === 'done').length * 10;
  return { level: Math.floor(xp / 50) + 1, xp: xp % 50, next: 50 };
}

function pickName(taken: string[]): string {
  const free = PUNK_NAMES.filter((n) => !taken.includes(n));
  const list = free.length ? free : PUNK_NAMES;
  return list[Math.floor(Math.random() * list.length)];
}

export interface CompleteResult {
  data: AppData;
  gotKey: boolean;
  seeds: number;
  rare?: Rescued;
}

/** Semenke za trening: 5 osnovno + do 5 bonusa za duži ili jači trening. */
export function seedsFor(w: Workout): number {
  let bonus = 0;
  if (w.kind === 'strength') bonus = Math.floor(w.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0) / 4);
  else if (w.kind === 'run') bonus = Math.floor((w.run?.km ?? 0) / 2);
  else bonus = Math.floor((w.durationMin ?? 0) / 20);
  return 5 + Math.min(5, bonus);
}

export function seedsAvailable(d: AppData): number {
  return d.game.seeds - d.game.seedsSpent;
}

/**
 * Označava trening kao odrađen. Ključ se dobija za najviše jedan trening dnevno.
 * Kad se ispuni mesečni plan, stiže retka životinja.
 */
export function completeWorkout(d: AppData, w: Workout): CompleteResult {
  const done: Workout = { ...w, status: 'done' };
  const workouts = d.workouts.some((x) => x.id === w.id)
    ? d.workouts.map((x) => (x.id === w.id ? done : x))
    : [...d.workouts, done];

  const rewardedSameDay = d.workouts.some(
    (x) => x.date === w.date && x.id !== w.id && d.game.rewardedWorkoutIds.includes(x.id)
  );
  const gotKey = !d.game.rewardedWorkoutIds.includes(w.id) && !rewardedSameDay;
  const game = { ...d.game, rescued: [...d.game.rescued], rareMonths: [...d.game.rareMonths] };
  if (gotKey) {
    game.keysEarned += 1;
    game.rewardedWorkoutIds = [...game.rewardedWorkoutIds, w.id];
  }

  let seeds = 0;
  if (!game.seededWorkoutIds.includes(w.id)) {
    seeds = seedsFor(done);
    game.seeds += seeds;
    game.seededWorkoutIds = [...game.seededWorkoutIds, w.id];
  }

  let rare: Rescued | undefined;
  const month = monthKey(w.date);
  const target = d.profile?.monthlyTarget ?? 12;
  if (doneInMonth(workouts, month) >= target && !game.rareMonths.includes(month)) {
    rare = { animal: RARE_POOL[game.rareMonths.length % RARE_POOL.length], name: pickName(game.rescued.map((r) => r.name)), date: todayISO(), rare: true };
    game.rescued.push(rare);
    game.rareMonths.push(month);
  }
  return { data: { ...d, workouts, game }, gotKey, seeds, rare };
}

export function nextRescueAnimal(d: AppData) {
  const have = d.game.rescued.map((r) => r.animal);
  const fresh = COMMON_POOL.find((a) => !have.includes(a) && a !== d.profile?.companion);
  return fresh ?? COMMON_POOL[d.game.rescued.length % COMMON_POOL.length];
}

export function rescue(d: AppData): { data: AppData; rescued?: Rescued } {
  if (keysAvailable(d) < RESCUE_COST) return { data: d };
  const animal = nextRescueAnimal(d);
  const r: Rescued = { animal, name: pickName(d.game.rescued.map((x) => x.name)), date: todayISO() };
  return {
    data: { ...d, game: { ...d.game, keysSpent: d.game.keysSpent + RESCUE_COST, rescued: [...d.game.rescued, r] } },
    rescued: r,
  };
}

/** Kupi ukras i postavi ga na slobodno mesto na livadi. */
export function buyDecoration(d: AppData, itemId: string): { data: AppData; ok: boolean } {
  const item = decorById(itemId);
  if (!item || seedsAvailable(d) < item.price) return { data: d, ok: false };
  const n = d.game.decorations.length;
  const deco: Decoration = { id: uid(), item: itemId, x: 10 + ((n * 37) % 80), y: 15 + ((n * 23) % 60) };
  return {
    data: { ...d, game: { ...d.game, seedsSpent: d.game.seedsSpent + item.price, decorations: [...d.game.decorations, deco] } },
    ok: true,
  };
}

export function moveDecoration(d: AppData, id: string, x: number, y: number): AppData {
  const clamp = (v: number) => Math.max(0, Math.min(100, v));
  return { ...d, game: { ...d.game, decorations: d.game.decorations.map((x0) => (x0.id === id ? { ...x0, x: clamp(x), y: clamp(y) } : x0)) } };
}

/** Ukloni ukras; vraća se pola semenki. */
export function removeDecoration(d: AppData, id: string): AppData {
  const deco = d.game.decorations.find((x) => x.id === id);
  const refund = Math.floor((decorById(deco?.item ?? '')?.price ?? 0) / 2);
  return {
    ...d,
    game: { ...d.game, seedsSpent: Math.max(0, d.game.seedsSpent - refund), decorations: d.game.decorations.filter((x) => x.id !== id) },
  };
}

/** Kupi odeću za saputnika i odmah je obuci. */
export function buyOutfit(d: AppData, id: string): { data: AppData; ok: boolean } {
  const o = outfitById(id);
  if (!o || d.game.outfits.includes(id) || seedsAvailable(d) < o.price) return { data: d, ok: false };
  return {
    data: { ...d, game: { ...d.game, seedsSpent: d.game.seedsSpent + o.price, outfits: [...d.game.outfits, id], wearing: { ...d.game.wearing, [o.slot]: id } } },
    ok: true,
  };
}

/** Obuci ili skini (ako je već obučeno) komad koji je kupljen. */
export function toggleOutfit(d: AppData, id: string): AppData {
  const o = outfitById(id);
  if (!o || !d.game.outfits.includes(id)) return d;
  const slot: Slot = o.slot;
  const wearing = { ...d.game.wearing };
  if (wearing[slot] === id) delete wearing[slot];
  else wearing[slot] = id;
  return { ...d, game: { ...d.game, wearing } };
}

/** Hranjenje: jednom dnevno. */
export function feed(d: AppData, today: string): { data: AppData; ok: boolean } {
  if (d.game.lastFed === today) return { data: d, ok: false };
  return { data: { ...d, game: { ...d.game, lastFed: today } }, ok: true };
}
