import type { SpriteDef } from './animals';
import { SPRITES } from './animals';
import { compose } from './pixel';
import type { AnimalId } from './types';

export type Slot = 'head' | 'face' | 'neck';

export interface Outfit {
  id: string;
  slot: Slot;
  price: number;
  label: string;
  en: string;
  /** crtež; za naočare, slušalice i ogrlicu zavisi od širine glave/vrata */
  draw: (width: number) => SpriteDef;
}

interface Anchor {
  head: { cx: number; top: number; w: number };
  eyes: { x: number; y: number; w: number };
  neck: { x: number; y: number; w: number };
}

/** Gde su glava, oči i vrat kod životinja koje mogu biti saputnici (koordinate crteža). */
const ANCHORS: Partial<Record<AnimalId, Anchor>> = {
  macka: { head: { cx: 7, top: 4, w: 10 }, eyes: { x: 2, y: 7, w: 10 }, neck: { x: 3, y: 11, w: 8 } },
  pas: { head: { cx: 6, top: 1, w: 8 }, eyes: { x: 3, y: 3, w: 6 }, neck: { x: 3, y: 8, w: 6 } },
  koka: { head: { cx: 5, top: 2, w: 6 }, eyes: { x: 3, y: 4, w: 4 }, neck: { x: 2, y: 6, w: 6 } },
  lisica: { head: { cx: 6, top: 2, w: 8 }, eyes: { x: 1, y: 3, w: 10 }, neck: { x: 3, y: 7, w: 6 } },
};

const K = '#1A1420';

function shades(w: number, lens: string): SpriteDef {
  if (w < 6) return { label: '', rows: ['W' + 'L'.repeat(w - 1), 'L'.repeat(w)], pal: { L: lens, W: '#FFFFFF' } };
  return {
    label: '',
    rows: ['WLL' + 'K'.repeat(w - 6) + 'WLL', 'LLL' + '.'.repeat(w - 6) + 'LLL'],
    pal: { L: lens, W: '#FFFFFF', K },
  };
}

export const OUTFITS: Outfit[] = [
  {
    id: 'kapa', slot: 'head', price: 20, label: 'Zimska kapa', en: 'Winter hat',
    draw: () => ({ label: '', rows: ['...WW...', '.RRRRRR.', 'RRRRRRRR', 'WWWWWWWW'], pal: { R: '#E0453A', W: '#F4EEE6' } }),
  },
  {
    id: 'kruna', slot: 'head', price: 40, label: 'Krunica', en: 'Crown',
    draw: () => ({ label: '', rows: ['Y..YY..Y', 'YYYYYYYY', 'YPYYYYPY'], pal: { Y: '#FFD23F', P: '#FF4D9A' } }),
  },
  {
    id: 'masna', slot: 'head', price: 15, label: 'Mašna', en: 'Bow',
    draw: () => ({ label: '', rows: ['PP..PP', 'PPPPPP', 'PP..PP'], pal: { P: '#FF4D9A' } }),
  },
  {
    id: 'slusalice', slot: 'head', price: 30, label: 'Slušalice', en: 'Headphones',
    draw: (w) => ({
      label: '',
      rows: ['.' + 'K'.repeat(w) + '.', 'K' + '.'.repeat(w) + 'K', 'C' + '.'.repeat(w) + 'C', 'C' + '.'.repeat(w) + 'C'],
      pal: { K, C: '#4DE1FF' },
    }),
  },
  { id: 'naocare', slot: 'face', price: 25, label: 'Naočare za sunce', en: 'Sunglasses', draw: (w) => shades(w, '#2A2440') },
  { id: 'neon', slot: 'face', price: 25, label: 'Neon naočare', en: 'Neon shades', draw: (w) => shades(w, '#FF4D9A') },
  {
    id: 'ogrlica', slot: 'neck', price: 15, label: 'Ogrlica sa bodljama', en: 'Spiked collar',
    draw: (w) => ({ label: '', rows: ['KYKYKYKYKYKYKY'.slice(0, w)], pal: { K, Y: '#C9BFD0' } }),
  },
  {
    id: 'leptir', slot: 'neck', price: 20, label: 'Leptir mašna', en: 'Bow tie',
    draw: () => ({ label: '', rows: ['PP.PP', 'PPPPP', 'PP.PP'], pal: { P: '#D7FF3A' } }),
  },
];

export function outfitById(id: string): Outfit | undefined {
  return OUTFITS.find((o) => o.id === id);
}

export type Wearing = Partial<Record<Slot, string>>;

/** Saputnik sa odećom. Životinje bez sidra (ne mogu biti saputnici) ostaju bez odeće. */
export function dressed(animal: AnimalId, wearing: Wearing | undefined): SpriteDef {
  const base = SPRITES[animal];
  const a = ANCHORS[animal];
  if (!a || !wearing) return base;
  const layers: { def: SpriteDef; x: number; y: number }[] = [];
  for (const slot of ['neck', 'face', 'head'] as Slot[]) {
    const o = wearing[slot] ? outfitById(wearing[slot]!) : undefined;
    if (!o) continue;
    if (slot === 'head') {
      if (o.id === 'slusalice') {
        const d = o.draw(a.eyes.w);
        layers.push({ def: d, x: a.eyes.x - 1, y: a.head.top - 1 });
      } else {
        const d = o.draw(a.head.w);
        const w = d.rows[0].length;
        layers.push({ def: d, x: a.head.cx - Math.floor(w / 2), y: a.head.top - d.rows.length + 1 });
      }
    } else if (slot === 'face') {
      layers.push({ def: o.draw(a.eyes.w), x: a.eyes.x, y: a.eyes.y });
    } else {
      const d = o.draw(a.neck.w);
      const w = d.rows[0].length;
      layers.push({ def: d, x: a.neck.x + Math.floor((a.neck.w - w) / 2), y: a.neck.y - Math.floor(d.rows.length / 2) });
    }
  }
  if (!layers.length) return base;
  const out = compose(base, layers);
  // pod naočarima nema treptanja
  return wearing.face ? { ...out, eyes: undefined } : out;
}
