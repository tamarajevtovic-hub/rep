// "Motor" za piksel grafiku: obris, senčenje, treptanje i sličice za hod,
// sve izračunato iz jednostavnih crteža (redovi znakova + paleta).
import type { SpriteDef } from './animals';

export interface Px {
  x: number;
  y: number;
  c: string;
}

export interface Rendered {
  w: number;
  h: number;
  px: Px[];
}

export const OUTLINE = '#1A1420';

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Posvetli (amt > 0) ili potamni (amt < 0) boju. */
export function shade(hex: string, amt: number): string {
  const [r, g, b] = hexToRgb(hex);
  const f = (v: number) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  return '#' + [f(r), f(g), f(b)].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

type Grid = (string | null)[][];

function toGrid(def: SpriteDef): Grid {
  return def.rows.map((row) => [...row].map((ch) => def.pal[ch] ?? null));
}

export interface RenderOpts {
  outline?: boolean;
  shading?: boolean;
  /** 0 = stoji, 1 = korak (noge se rašire) */
  frame?: 0 | 1;
  /** zatvorene oči */
  blink?: boolean;
}

export function renderSprite(def: SpriteDef, opts: RenderOpts = {}): Rendered {
  const { outline = true, shading = true, frame = 0, blink = false } = opts;
  let g = toGrid(def);
  const h0 = g.length;
  const w0 = g[0].length;

  if (blink && def.eyes && def.lid) {
    const lid = def.pal[def.lid];
    const set = new Set(def.eyes.map(([x, y]) => `${x},${y}`));
    for (const [x, y] of def.eyes) {
      if (g[y]?.[x] === undefined) continue;
      // visoke oči: donji red postaje crtica (zatvoreno oko), ostalo boja kapka
      g[y][x] = !set.has(`${x},${y + 1}`) && set.has(`${x},${y - 1}`) ? OUTLINE : lid;
    }
  }

  if (frame === 1) {
    // korak: donji red se raširi za po jedan piksel
    const last = g[h0 - 1];
    const next: (string | null)[] = new Array(w0).fill(null);
    last.forEach((c, x) => {
      if (!c) return;
      const nx = x < w0 / 2 ? x - 1 : x + 1;
      next[Math.max(0, Math.min(w0 - 1, nx))] = c;
    });
    g = [...g.slice(0, h0 - 1), next];
  }

  if (shading) {
    const src = g.map((r) => [...r]);
    for (let y = 0; y < h0; y++) {
      for (let x = 0; x < w0; x++) {
        const c = src[y][x];
        if (!c || luminance(c) < 0.18) continue;
        const below = y + 1 >= h0 || !src[y + 1][x];
        const above = y === 0 || !src[y - 1][x];
        const right = x + 1 >= w0 || !src[y][x + 1];
        if (below) g[y][x] = shade(c, -0.28);
        else if (right) g[y][x] = shade(c, -0.14);
        else if (above) g[y][x] = shade(c, 0.22);
      }
    }
  }

  const m = outline ? 1 : 0;
  const w = w0 + 2 * m;
  const h = h0 + 2 * m;
  const px: Px[] = [];
  if (outline) {
    const filled = (x: number, y: number) => y >= 0 && y < h0 && x >= 0 && x < w0 && !!g[y][x];
    for (let y = -1; y <= h0; y++) {
      for (let x = -1; x <= w0; x++) {
        if (filled(x, y)) continue;
        if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) {
          px.push({ x: x + m, y: y + m, c: OUTLINE });
        }
      }
    }
  }
  g.forEach((row, y) => row.forEach((c, x) => { if (c) px.push({ x: x + m, y: y + m, c }); }));
  return { w, h, px };
}

/** Spoji rects iste boje u istom redu (manje SVG elemenata). */
export function runs(r: Rendered): { x: number; y: number; w: number; c: string }[] {
  const byRow = new Map<number, Px[]>();
  for (const p of r.px) {
    const list = byRow.get(p.y) ?? [];
    list.push(p);
    byRow.set(p.y, list);
  }
  const out: { x: number; y: number; w: number; c: string }[] = [];
  for (const [y, list] of byRow) {
    list.sort((a, b) => a.x - b.x);
    let cur: { x: number; y: number; w: number; c: string } | null = null;
    for (const p of list) {
      if (cur && cur.c === p.c && cur.x + cur.w === p.x) cur.w++;
      else {
        if (cur) out.push(cur);
        cur = { x: p.x, y, w: 1, c: p.c };
      }
    }
    if (cur) out.push(cur);
  }
  return out;
}

/** Nacrtaj sloj (npr. odeću) preko crteža. Proširuje platno nagore ako treba. */
export function compose(base: SpriteDef, layers: { def: SpriteDef; x: number; y: number }[]): SpriteDef {
  const top = Math.min(0, ...layers.map((l) => l.y));
  const pad = -top;
  const w = base.rows[0].length;
  const grid: string[][] = [
    ...Array.from({ length: pad }, () => new Array(w).fill('.')),
    ...base.rows.map((r) => [...r]),
  ];
  const pal: Record<string, string> = { ...base.pal };
  let code = 0;
  for (const l of layers) {
    const map: Record<string, string> = {};
    for (const [ch, color] of Object.entries(l.def.pal)) {
      const key = String.fromCharCode(0x3b1 + code++); // grčka slova: ne sudaraju se sa paletom
      map[ch] = key;
      pal[key] = color;
    }
    l.def.rows.forEach((row, dy) => {
      [...row].forEach((ch, dx) => {
        if (ch === '.' || !map[ch]) return;
        const gx = l.x + dx;
        const gy = l.y + dy + pad;
        if (gx >= 0 && gx < w && gy >= 0 && gy < grid.length) grid[gy][gx] = map[ch];
      });
    });
  }
  return {
    ...base,
    rows: grid.map((r) => r.join('')),
    pal,
    eyes: base.eyes?.map(([x, y]) => [x, y + pad] as [number, number]),
  };
}
