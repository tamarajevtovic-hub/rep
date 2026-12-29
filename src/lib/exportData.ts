// Izvoz treninga: tabela (CSV) i tekst za poruku.
import { addDays, dayName } from './dates';
import { exName } from './exercises';
import type { Lang } from './i18n';
import type { Measure, Workout } from './types';

const KIND: Record<Lang, Record<Workout['kind'], string>> = {
  sr: { strength: 'Snaga', run: 'Trčanje', basket: 'Basket', quick: 'Brzi log' },
  en: { strength: 'Strength', run: 'Run', basket: 'Basketball', quick: 'Quick log' },
};
const BASKET: Record<Lang, Record<string, string>> = {
  sr: { trening: 'trening', utakmica: 'utakmica', napolju: 'napolju sa ekipom' },
  en: { trening: 'practice', utakmica: 'game', napolju: 'pickup with friends' },
};
const HEAD: Record<Lang, string[]> = {
  sr: ['Datum', 'Vrsta', 'Naziv', 'Vežba', 'Serija', 'Kg', 'Ponavljanja', 'Sekunde', 'Km', 'Minuta', 'Tempo (min/km)', 'Trajanje (min)', 'Beleška'],
  en: ['Date', 'Type', 'Name', 'Exercise', 'Set', 'Kg', 'Reps', 'Seconds', 'Km', 'Minutes', 'Pace (min/km)', 'Duration (min)', 'Note'],
};

type MKey = 'weight' | 'waist' | 'hips' | 'chest' | 'arm';
const MKEYS: MKey[] = ['weight', 'waist', 'hips', 'chest', 'arm'];
const MLABEL: Record<Lang, Record<MKey, string>> = {
  sr: { weight: 'Težina', waist: 'Struk', hips: 'Kukovi', chest: 'Grudi', arm: 'Nadlaktica' },
  en: { weight: 'Weight', waist: 'Waist', hips: 'Hips', chest: 'Chest', arm: 'Upper arm' },
};
const MUNIT: Record<MKey, string> = { weight: 'kg', waist: 'cm', hips: 'cm', chest: 'cm', arm: 'cm' };

/** Merenja u periodu [od, do], po datumu. */
export function measuresBetween(measures: Measure[], from: string, to: string): Measure[] {
  return measures
    .filter((m) => m.date >= from && m.date <= to && MKEYS.some((k) => m[k] !== undefined))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** Odrađeni treninzi u periodu [od, do], po datumu. */
export function doneBetween(workouts: Workout[], from: string, to: string): Workout[] {
  return workouts
    .filter((w) => w.status === 'done' && w.date >= from && w.date <= to)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function lastMonthRange(today: string): { from: string; to: string } {
  return { from: addDays(today, -29), to: today };
}

function pace(km?: number, min?: number): string {
  if (!km || !min) return '';
  const p = min / km;
  const m = Math.floor(p);
  return `${m}:${String(Math.round((p - m) * 60)).padStart(2, '0')}`;
}

function num(n: number | undefined, lang: Lang): string {
  if (n === undefined || n === null || Number.isNaN(n)) return '';
  const s = String(n);
  return lang === 'sr' ? s.replace('.', ',') : s;
}

function cell(v: string, sep: string): string {
  return /["\n\r]/.test(v) || v.includes(sep) ? `"${v.replace(/"/g, '""')}"` : v;
}

/**
 * CSV: jedan red po seriji za snagu, jedan red po treningu za ostalo.
 * Na srpskom tačka-zarez i decimalni zarez (kako Excel sa srpskim podešavanjima očekuje), na engleskom zarez.
 * Počinje oznakom UTF-8 (BOM) da bi Excel lepo prikazao č, ć, š, ž, đ.
 */
export function buildCsv(workouts: Workout[], lang: Lang, measures: Measure[] = []): string {
  const sep = lang === 'sr' ? ';' : ',';
  const rows: string[][] = [HEAD[lang]];
  for (const w of workouts) {
    const base = [w.date, KIND[lang][w.kind], w.title];
    if (w.kind === 'strength' && w.exercises.length) {
      for (const e of w.exercises) {
        const sets = e.sets.filter((s) => s.done).length ? e.sets.filter((s) => s.done) : e.sets;
        sets.forEach((s, i) => {
          rows.push([
            ...base, exName(e.name, lang), String(i + 1), num(s.kg, lang),
            e.unit === 'sec' ? '' : num(s.reps, lang), e.unit === 'sec' ? num(s.reps, lang) : '',
            '', '', '', num(w.durationMin, lang), i === 0 && e === w.exercises[0] ? w.note ?? '' : '',
          ]);
        });
      }
    } else if (w.kind === 'run') {
      rows.push([...base, '', '', '', '', '', num(w.run?.km, lang), num(w.run?.minutes, lang), pace(w.run?.km, w.run?.minutes), '', w.note ?? '']);
    } else {
      const title = w.kind === 'basket' && w.basket ? `${w.title} (${BASKET[lang][w.basket.type]})` : w.title;
      rows.push([w.date, KIND[lang][w.kind], title, '', '', '', '', '', '', '', '', num(w.durationMin, lang), w.note ?? '']);
    }
  }
  if (measures.length) {
    // mere kao poseban deo ispod treninga
    rows.push([], [lang === 'sr' ? 'TELESNE MERE' : 'BODY MEASUREMENTS']);
    rows.push([HEAD[lang][0], ...MKEYS.map((k) => `${MLABEL[lang][k]} (${MUNIT[k]})`)]);
    for (const m of measures) rows.push([m.date, ...MKEYS.map((k) => num(m[k], lang))]);
  }
  return '\uFEFF' + rows.map((r) => r.map((v) => cell(v, sep)).join(sep)).join('\r\n') + '\r\n';
}

const TXT = {
  sr: { title: 'Treninzi', none: 'Nema odrađenih treninga u ovom periodu.', total: 'Ukupno', km: 'km trčanja', min: 'min' },
  en: { title: 'Workouts', none: 'No completed workouts in this period.', total: 'Total', km: 'km run', min: 'min' },
};

/** Srpska množina: 1 trening, 2–4 treninga, 5 treninga (i 11–14 kao 5). */
function plural(n: number, lang: Lang, forms: { sr: [string, string, string]; en: [string, string] }): string {
  if (lang === 'en') return n === 1 ? forms.en[0] : forms.en[1];
  const d = n % 10;
  const dd = n % 100;
  if (d === 1 && dd !== 11) return forms.sr[0];
  if (d >= 2 && d <= 4 && (dd < 12 || dd > 14)) return forms.sr[1];
  return forms.sr[2];
}

/** Kratak tekst za poruku ili trenera. */
export function buildText(workouts: Workout[], from: string, to: string, lang: Lang, name?: string, measures: Measure[] = []): string {
  const T = TXT[lang];
  const lines: string[] = [`${T.title}${name ? ` · ${name}` : ''} · ${from} – ${to}`, ''];
  if (!workouts.length) return [...lines, T.none, ...measureLines(measures, lang)].join('\n');
  for (const w of workouts) {
    const day = `${dayName(w.date, lang)} ${w.date.slice(8, 10)}.${w.date.slice(5, 7)}.`;
    if (w.kind === 'strength') {
      lines.push(`${day} ${w.title}`);
      for (const e of w.exercises) {
        const sets = e.sets.filter((s) => s.done).length ? e.sets.filter((s) => s.done) : e.sets;
        const desc = sets.map((s) => `${s.reps ?? '?'}${e.unit === 'sec' ? 's' : ''}${s.kg ? `×${num(s.kg, lang)}kg` : ''}`).join(', ');
        lines.push(`  • ${exName(e.name, lang)}: ${desc}`);
      }
    } else if (w.kind === 'run') {
      const p = pace(w.run?.km, w.run?.minutes);
      lines.push(`${day} ${KIND[lang].run}: ${num(w.run?.km, lang) || '?'} km${w.run?.minutes ? `, ${w.run.minutes} ${T.min}` : ''}${p ? ` (${p} min/km)` : ''}`);
    } else {
      const extra = w.kind === 'basket' && w.basket ? ` (${BASKET[lang][w.basket.type]})` : '';
      lines.push(`${day} ${w.title}${extra}${w.durationMin ? `, ${w.durationMin} ${T.min}` : ''}`);
    }
    if (w.note) lines.push(`  „${w.note}“`);
  }
  const km = workouts.reduce((n, w) => n + (w.run?.km ?? 0), 0);
  const sets = workouts.reduce((n, w) => n + w.exercises.reduce((m, e) => m + e.sets.filter((s) => s.done).length, 0), 0);
  const tw = plural(workouts.length, lang, { sr: ['trening', 'treninga', 'treninga'], en: ['workout', 'workouts'] });
  const ts = plural(sets, lang, { sr: ['serija', 'serije', 'serija'], en: ['set', 'sets'] });
  lines.push('', `${T.total}: ${workouts.length} ${tw}${km ? ` · ${num(Math.round(km * 10) / 10, lang)} ${T.km}` : ''}${sets ? ` · ${sets} ${ts}` : ''}`);
  return [...lines, ...measureLines(measures, lang)].join('\n');
}

/** Mere u tekstu: poslednja vrednost i promena od prvog merenja u periodu. */
function measureLines(measures: Measure[], lang: Lang): string[] {
  if (!measures.length) return [];
  const out = ['', lang === 'sr' ? 'Telesne mere:' : 'Body measurements:'];
  for (const k of MKEYS) {
    const vals = measures.filter((m) => m[k] !== undefined);
    if (!vals.length) continue;
    const first = vals[0][k]!;
    const last = vals[vals.length - 1][k]!;
    const diff = Math.round((last - first) * 10) / 10;
    const change = vals.length > 1 && diff !== 0 ? ` (${diff > 0 ? '+' : '−'}${num(Math.abs(diff), lang)})` : '';
    const from = vals.length > 1 ? `${num(first, lang)} → ` : '';
    out.push(`  • ${MLABEL[lang][k]}: ${from}${num(last, lang)} ${MUNIT[k]}${change}`);
  }
  return out;
}
