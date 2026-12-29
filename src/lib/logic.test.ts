import { describe, expect, it } from 'vitest';
import { parseAiPlan, buildAiPrompt } from './aiBridge';
import { candidates, progress, suggestWorkout, suggestRun } from './recommend';
import { completeWorkout, rescue, keysAvailable } from './game';
import { findExercise, exName } from './exercises';
import { t, LINES } from './i18n';
import { EMPTY } from './store';
import type { AppData, Profile, Workout } from './types';

const profile: Profile = {
  name: 'Test', mode: 'plan', goals: ['snaga'], place: 'kuca', equip: ['bucice', 'gume'],
  issues: ['koleno'], monthlyTarget: 3, companion: 'macka', companionName: 'Mrvica',
};

const done = (date: string, exercises: Workout['exercises'] = []): Workout => ({
  id: date + Math.random(), date, status: 'done', kind: 'strength', title: 'X', exercises,
});

describe('preporuke', () => {
  it('ne predlaže vežbe koje opterećuju koleno', () => {
    const names = candidates('noge', profile).map((e) => e.name);
    expect(names).not.toContain('Iskoraci unazad');
    expect(names).not.toContain('Bugarski čučanj');
    expect(names).toContain('Goblet čučanj');
  });

  it('kod kuće bez šipke nema vežbi sa šipkom', () => {
    const w = suggestWorkout(profile, [], '2026-12-01');
    expect(w.exercises.length).toBeGreaterThan(2);
    expect(w.exercises.some((e) => e.name.includes('šipkom'))).toBe(false);
  });

  it('teretana nudi mašine', () => {
    const names = candidates('noge', { ...profile, place: 'teretana', issues: [] }).map((e) => e.name);
    expect(names).toContain('Leg press');
  });

  it('povećava kilažu kad su sve serije odrađene', () => {
    const hist = [done('2026-11-01', [{ id: 'a', name: 'Goblet čučanj', unit: 'reps', sets: [
      { kg: 16, reps: 6, done: true }, { kg: 16, reps: 6, done: true },
    ] }])];
    const r = progress(findExercise('Goblet čučanj'), 'Goblet čučanj', 'reps', { sets: 4, reps: 6, sec: 30 }, hist);
    expect(r.kg).toBe(17);
  });

  it('ne povećava kad serije nisu odrađene', () => {
    const hist = [done('2026-11-01', [{ id: 'a', name: 'Goblet čučanj', unit: 'reps', sets: [
      { kg: 16, reps: 6, done: true }, { kg: 16, reps: 3, done: false },
    ] }])];
    const r = progress(findExercise('Goblet čučanj'), 'Goblet čučanj', 'reps', { sets: 4, reps: 6, sec: 30 }, hist);
    expect(r.kg).toBe(16);
  });

  it('trčanje raste ~10%', () => {
    const hist: Workout[] = [{ ...done('2026-11-01'), kind: 'run', run: { km: 5 } }];
    expect(suggestRun(hist, '2026-11-03').run?.km).toBe(5.5);
  });
});

describe('AI most', () => {
  it('čita plan u zadatom formatu', () => {
    const text = `Evo plana:
### 2026-12-01 | Noge + kor
- Goblet čučanj | 3x10 | 16kg
- Plank | 3x30s
**### 2026-12-03 | Trčanje**
TRCANJE | 5,5 km
nešto čudno`;
    const r = parseAiPlan(text);
    expect(r.workouts).toHaveLength(2);
    expect(r.workouts[0].exercises[0].sets).toHaveLength(3);
    expect(r.workouts[0].exercises[0].sets[0].kg).toBe(16);
    expect(r.workouts[0].exercises[1].unit).toBe('sec');
    expect(r.workouts[1].kind).toBe('run');
    expect(r.workouts[1].run?.km).toBe(5.5);
    expect(r.errors).toEqual(['nešto čudno']);
  });

  it('prompt sadrži profil i format', () => {
    const t = buildAiPrompt(profile, [], '2026-12-01');
    expect(t).toContain('Koleno');
    expect(t).toContain('### ');
  });
});

describe('igra', () => {
  const base: AppData = { ...EMPTY, profile };

  it('jedan ključ dnevno i retka životinja na ispunjen plan', () => {
    let d = base;
    const w1: Workout = { ...done('2026-12-01'), status: 'planned' };
    const w2: Workout = { ...done('2026-12-01'), status: 'planned' };
    let r = completeWorkout(d, w1); d = r.data; expect(r.gotKey).toBe(true);
    r = completeWorkout(d, w2); d = r.data; expect(r.gotKey).toBe(false);
    expect(keysAvailable(d)).toBe(1);
    r = completeWorkout(d, { ...done('2026-12-02'), status: 'planned' }); d = r.data;
    expect(r.rare?.animal).toBe('majmun');
    r = completeWorkout(d, { ...done('2026-12-03'), status: 'planned' });
    expect(r.rare).toBeUndefined();
  });

  it('spašavanje troši 4 ključa', () => {
    const d: AppData = { ...base, game: { ...base.game, keysEarned: 5 } };
    const r = rescue(d);
    expect(r.rescued).toBeDefined();
    expect(keysAvailable(r.data)).toBe(1);
    expect(rescue(r.data).rescued).toBeUndefined();
  });
});

describe('engleski', () => {
  it('predlog dobija engleski naslov, a vežbe ostaju pod kanonskim imenom', () => {
    const w = suggestWorkout(profile, [], '2026-12-01', 'en');
    expect(['Legs + upper body', 'Glutes + back', 'Conditioning', 'Full body']).toContain(w.title);
    expect(findExercise(w.exercises[0].name)?.name).toBe(w.exercises[0].name);
  });

  it('prevodi nazive vežbi i ostavlja nepoznate', () => {
    expect(exName('Goblet čučanj', 'en')).toBe('Goblet squat');
    expect(exName('Moja vežba', 'en')).toBe('Moja vežba');
  });

  it('AI plan na engleskom se mapira na iste vežbe', () => {
    const r = parseAiPlan('### 2026-12-01 | Legs\n- Goblet squat | 3x10 | 16kg\n### 2026-12-02 | Run\nRUN | 4 km');
    expect(r.workouts[0].exercises[0].name).toBe('Goblet čučanj');
    expect(r.workouts[1].run?.km).toBe(4);
  });

  it('engleski prompt je na engleskom', () => {
    const txt = buildAiPrompt(profile, [], '2026-12-01', 'en');
    expect(txt).toContain('Knee');
    expect(txt).toContain('ANSWER ONLY');
  });

  it('svaki ključ ima prevod i iste promenljive', () => {
    expect(t('en', 'home.toGo', { n: 3 })).toContain('3');
    expect(LINES.en.mid[0]).toContain('{ime}');
  });
});

describe('basket i mesečno planiranje', () => {
  it('basket iz AI plana', () => {
    const r = parseAiPlan('### 2026-12-02 | Basket sa ekipom\nBASKET | 90 min');
    expect(r.workouts[0].kind).toBe('basket');
    expect(r.workouts[0].durationMin).toBe(90);
  });

  it('basket daje ključ kao i ostali treninzi', () => {
    const d: AppData = { ...EMPTY, profile };
    const w: Workout = { id: 'b1', date: '2026-12-05', status: 'planned', kind: 'basket', title: 'Basket', exercises: [], basket: { type: 'utakmica' }, durationMin: 60 };
    expect(completeWorkout(d, w).gotKey).toBe(true);
  });

  it('više planiranih treninga snage dobija različite šablone', () => {
    const a = suggestWorkout(profile, [], '2026-12-01');
    const b = suggestWorkout(profile, [a], '2026-12-03');
    expect(a.title).not.toBe(b.title);
  });
});

import { SPRITES, COMMON_POOL } from './animals';
import { DECOR } from './decor';
import { STORIES } from './stories';
import { buyDecoration, removeDecoration, seedsAvailable, seedsFor } from './game';
import { migrate } from './store';

describe('živo svetilište', () => {
  it('svaki sprite i ukras je pravougaonik i svaki znak ima boju ili je prazan', () => {
    for (const s of Object.values(SPRITES)) {
      const w = s.rows[0].length;
      for (const r of s.rows) {
        expect(r.length).toBe(w);
        for (const ch of r) expect(ch === '.' || ch in s.pal).toBe(true);
      }
    }
  });

  it('svaka životinja ima priču na oba jezika', () => {
    for (const id of Object.keys(SPRITES)) {
      expect(STORIES.sr[id as keyof typeof STORIES.sr]?.story).toBeTruthy();
      expect(STORIES.en[id as keyof typeof STORIES.en]?.story).toBeTruthy();
    }
    expect(COMMON_POOL.length).toBeGreaterThan(10);
  });

  it('semenke: 5 osnovno, bonus do 5, jednom po treningu', () => {
    const run: Workout = { id: 'r', date: '2026-12-01', status: 'planned', kind: 'run', title: '', exercises: [], run: { km: 6 } };
    expect(seedsFor({ ...run, run: { km: 1 } })).toBe(5);
    expect(seedsFor(run)).toBe(8);
    expect(seedsFor({ ...run, run: { km: 40 } })).toBe(10);
    let d: AppData = { ...EMPTY, profile };
    const r1 = completeWorkout(d, run); d = r1.data;
    expect(r1.seeds).toBe(8);
    expect(completeWorkout(d, { ...run, status: 'done' }).seeds).toBe(0);
    expect(seedsAvailable(d)).toBe(8);
  });

  it('kupovina i uklanjanje ukrasa', () => {
    let d: AppData = { ...EMPTY, profile, game: { ...EMPTY.game, seeds: 30 } };
    const r = buyDecoration(d, 'drvo');
    expect(r.ok).toBe(true);
    d = r.data;
    expect(seedsAvailable(d)).toBe(10);
    expect(buyDecoration(d, 'stala').ok).toBe(false);
    d = removeDecoration(d, d.game.decorations[0].id);
    expect(d.game.decorations).toHaveLength(0);
    expect(seedsAvailable(d)).toBe(20);
  });

  it('stari podaci dobijaju semenke za već odrađene treninge', () => {
    const old = { ...EMPTY, profile, workouts: [done('2026-11-01'), done('2026-11-02')], game: { keysEarned: 2, keysSpent: 0, rewardedWorkoutIds: [], rescued: [], rareMonths: [] } } as unknown as AppData;
    const m = migrate(old);
    expect(m.game.seeds).toBe(10);
    expect(m.game.decorations).toEqual([]);
  });

  it('retke životinje se smenjuju', () => {
    let d: AppData = { ...EMPTY, profile: { ...profile, monthlyTarget: 1 } };
    const a = completeWorkout(d, { ...done('2026-11-05'), status: 'planned' }); d = a.data;
    const b = completeWorkout(d, { ...done('2026-12-05'), status: 'planned' });
    expect(a.rare?.animal).toBe('majmun');
    expect(b.rare?.animal).toBe('konj');
  });
});

import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { CritterPortrait } from '../components/cozy/Critter';
import { DecorThumb, DECOR_HEIGHT } from '../components/cozy/Decor';
import { buyOutfit, toggleOutfit, feed } from './game';
import { OUTFITS } from './outfits';

describe('utočište u mekanom stilu', () => {
  it('svaka životinja se crta, budna i usnula', () => {
    for (const id of Object.keys(SPRITES)) {
      const awake = renderToStaticMarkup(createElement(CritterPortrait, { kind: id as never }));
      const asleep = renderToStaticMarkup(createElement(CritterPortrait, { kind: id as never, sleeping: true }));
      expect(awake.length).toBeGreaterThan(300);
      expect(asleep).not.toBe(awake);
    }
  });

  it('svaki ukras ima crtež i visinu', () => {
    for (const d of DECOR) {
      expect(DECOR_HEIGHT[d.id]).toBeGreaterThan(0);
      expect(renderToStaticMarkup(createElement(DecorThumb, { id: d.id })).length).toBeGreaterThan(200);
    }
  });

  it('odeća: kupi, obuci, skini; jedna stvar po mestu', () => {
    let d: AppData = { ...EMPTY, profile, game: { ...EMPTY.game, seeds: 100 } };
    d = buyOutfit(d, 'kapa').data;
    expect(d.game.wearing.head).toBe('kapa');
    d = buyOutfit(d, 'kruna').data;
    expect(d.game.wearing.head).toBe('kruna');
    expect(seedsAvailable(d)).toBe(40);
    expect(buyOutfit(d, 'kapa').ok).toBe(false);
    d = toggleOutfit(d, 'kruna');
    expect(d.game.wearing.head).toBeUndefined();
    d = toggleOutfit(d, 'kapa');
    expect(d.game.wearing.head).toBe('kapa');
    expect(OUTFITS.length).toBeGreaterThan(5);
  });

  it('hranjenje jednom dnevno', () => {
    let d: AppData = { ...EMPTY, profile };
    const a = feed(d, '2026-12-20'); d = a.data;
    expect(a.ok).toBe(true);
    expect(feed(d, '2026-12-20').ok).toBe(false);
    expect(feed(d, '2026-12-21').ok).toBe(true);
  });
});

import { buildCsv, buildText, doneBetween, lastMonthRange, measuresBetween } from './exportData';

describe('izvoz treninga', () => {
  const ws: Workout[] = [
    { id: '1', date: '2026-12-20', status: 'done', kind: 'strength', title: 'Noge', note: 'Teško; ali "dobro"', durationMin: 45, exercises: [
      { id: 'e', name: 'Goblet čučanj', unit: 'reps', sets: [{ kg: 16.5, reps: 10, done: true }, { kg: 16.5, reps: 8, done: true }, { kg: 16.5, reps: 0, done: false }] },
      { id: 'p', name: 'Plank', unit: 'sec', sets: [{ reps: 40, done: true }] },
    ] },
    { id: '2', date: '2026-12-22', status: 'done', kind: 'run', title: 'Trčanje', exercises: [], run: { km: 5, minutes: 30 } },
    { id: '3', date: '2026-12-23', status: 'done', kind: 'basket', title: 'Basket', exercises: [], basket: { type: 'utakmica' }, durationMin: 60 },
    { id: '4', date: '2026-12-24', status: 'planned', kind: 'run', title: 'Plan', exercises: [] },
    { id: '5', date: '2026-10-01', status: 'done', kind: 'run', title: 'Staro', exercises: [] },
  ];

  it('uzima samo odrađene iz poslednjih 30 dana', () => {
    const { from, to } = lastMonthRange('2026-12-26');
    expect(from).toBe('2026-11-27');
    expect(doneBetween(ws, from, to).map((w) => w.id)).toEqual(['1', '2', '3']);
  });

  it('CSV na srpskom: tačka-zarez, decimalni zarez, red po seriji, navodnici gde treba', () => {
    const csv = buildCsv(doneBetween(ws, '2026-11-27', '2026-12-26'), 'sr');
    const lines = csv.replace('\uFEFF', '').trim().split('\r\n');
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(lines[0].split(';')[0]).toBe('Datum');
    expect(lines).toHaveLength(1 + 2 + 1 + 1 + 1); // zaglavlje, 2 odrađene serije, plank, trčanje, basket
    expect(lines[1]).toContain('16,5');
    expect(lines[1]).toContain('"Teško; ali ""dobro"""');
    expect(lines[3]).toContain(';40;'); // sekunde u svojoj koloni
    expect(lines[4]).toContain('5;30;6:00');
    expect(lines[5]).toContain('Basket (utakmica)');
  });

  it('CSV na engleskom koristi zarez i engleske nazive', () => {
    const csv = buildCsv(doneBetween(ws, '2026-11-27', '2026-12-26'), 'en');
    expect(csv).toContain('Goblet squat');
    expect(csv.split('\r\n')[0]).toContain('Date,Type');
  });

  it('tekst ima vežbe i zbir', () => {
    const t = buildText(doneBetween(ws, '2026-11-27', '2026-12-26'), '2026-11-27', '2026-12-26', 'sr', 'Tamara');
    expect(t).toContain('Goblet čučanj: 10×16,5kg, 8×16,5kg');
    expect(t).toContain('5 km, 30 min (6:00 min/km)');
    expect(t).toContain('Ukupno: 3 treninga · 5 km trčanja · 3 serije');
    expect(buildText(doneBetween(ws, '2026-12-22', '2026-12-22'), 'a', 'b', 'sr')).toContain('Ukupno: 1 trening');
    expect(buildText([], 'a', 'b', 'sr')).toContain('Nema odrađenih');
  });
});

describe('izvoz mera', () => {
  const ms = [
    { date: '2026-12-01', weight: 70, waist: 80 },
    { date: '2026-12-20', weight: 68.5, waist: 78, arm: 30 },
    { date: '2026-10-01', weight: 75 },
    { date: '2026-12-21' },
  ];
  it('uzima merenja iz perioda koja imaju bar jednu vrednost', () => {
    expect(measuresBetween(ms, '2026-11-27', '2026-12-26').map((m) => m.date)).toEqual(['2026-12-01', '2026-12-20']);
  });
  it('CSV ima poseban deo sa merama', () => {
    const csv = buildCsv([], 'sr', measuresBetween(ms, '2026-11-27', '2026-12-26'));
    const lines = csv.replace('\uFEFF', '').trim().split('\r\n');
    expect(lines).toContain('TELESNE MERE');
    expect(lines).toContain('Datum;Težina (kg);Struk (cm);Kukovi (cm);Grudi (cm);Nadlaktica (cm)');
    expect(lines).toContain('2026-12-20;68,5;78;;;30');
  });
  it('tekst pokazuje promenu od prvog merenja', () => {
    const t = buildText([], '2026-11-27', '2026-12-26', 'sr', undefined, measuresBetween(ms, '2026-11-27', '2026-12-26'));
    expect(t).toContain('Težina: 70 → 68,5 kg (−1,5)');
    expect(t).toContain('Struk: 80 → 78 cm (−2)');
    expect(t).toContain('Nadlaktica: 30 cm');
  });
});
