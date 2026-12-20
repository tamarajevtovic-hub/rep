// Utočište: cela scena u mekanom stilu, prilagođava se veličini ekrana.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ANIMAL_LABELS, type Lang } from '../../lib/i18n';
import { tapLine } from '../../lib/stories';
import type { AnimalId, Decoration } from '../../lib/types';
import type { Wearing } from '../../lib/outfits';
import { CritterArt } from './Critter';
import { DecorArt, DECOR_HEIGHT, type Phase, type Season } from './Decor';
import { OutfitLayer } from './Outfit';

export type Mood = 'cveta' | 'ok' | 'pospano';

export function phaseOf(d: Date): Phase {
  const h = d.getHours();
  if (h >= 6 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'dusk';
  return 'night';
}

export function seasonOf(d: Date): Season {
  const m = d.getMonth();
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'autumn';
}

export interface WorldAnimal {
  animal: AnimalId;
  key: string;
  wearing?: Wearing;
}

const MEADOW: Record<Season, [string, string, string]> = {
  summer: ['#86bd55', '#5e9e3b', '#3f7a2b'],
  spring: ['#94c95e', '#6aa944', '#4a8a30'],
  autumn: ['#c2b25a', '#a08a3a', '#7a6a2a'],
  winter: ['#f2f7fb', '#dfe9f1', '#c8d6e2'],
};
const HILLS: Record<Season, [string, string]> = {
  summer: ['#a6cf7f', '#8cc25c'],
  spring: ['#b2d88a', '#97cb66'],
  autumn: ['#d0b86a', '#b89a4a'],
  winter: ['#e6eef5', '#d5e1ec'],
};

// fiksni "nasumični" rasporedi
const STARS = Array.from({ length: 24 }, (_, i) => [((i * 61) % 100) / 100, ((i * 37) % 40) / 100, 1 + (i % 3) * 0.5]);
const FLIES = Array.from({ length: 14 }, (_, i) => [((i * 47 + 11) % 100) / 100, 0.5 + ((i * 29) % 45) / 100]);
const FLAKES = Array.from({ length: 30 }, (_, i) => [((i * 53) % 100) / 100, (i * 0.7) % 8, 6 + (i % 5)]);
const TUFTS = [0.04, 0.17, 0.33, 0.47, 0.62, 0.78, 0.93];
const FLOWERS = Array.from({ length: 16 }, (_, i) => [((i * 41 + 7) % 100) / 100, ((i * 23 + 5) % 90) / 100, i % 4]);

interface Placed {
  key: string;
  animal: AnimalId;
  wearing?: Wearing;
  x: number;
  y: number;
  lift: number;
  act: string;
  awakeAtNight?: boolean;
}

export function World({
  animals, decorations, mood, lang, phase: phaseProp, season: seasonProp, compact = false,
  editing = false, onMove, selected, onSelect, feeding = false, onAnimalTap, now,
}: {
  animals: WorldAnimal[];
  decorations: Decoration[];
  mood: Mood;
  lang: Lang;
  phase?: Phase;
  season?: Season;
  compact?: boolean;
  editing?: boolean;
  onMove?: (id: string, x: number, y: number) => void;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  feeding?: boolean;
  onAnimalTap?: (key: string) => void;
  now?: Date;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [aspect, setAspect] = useState(0.58);
  const [ready, setReady] = useState(false);
  // izmeri pre prvog crtanja, da životinje ne "doputuju" iz pogrešne veličine
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0) setAspect(Math.max(0.45, Math.min(2.4, r.height / r.width)));
    };
    measure();
    const t = setTimeout(() => setReady(true), 50);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => { ro.disconnect(); clearTimeout(t); };
  }, []);

  const [clock, setClock] = useState(now ?? new Date());
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (now) return;
    const t = setInterval(() => setClock(new Date()), 60_000);
    return () => clearInterval(t);
  }, [now]);
  useEffect(() => {
    if (compact) return;
    const t = setInterval(() => setTick((x) => x + 1), 6000);
    return () => clearInterval(t);
  }, [compact]);

  const phase = phaseProp ?? phaseOf(clock);
  const season = seasonProp ?? seasonOf(clock);
  const night = phase === 'night';
  const W = 1000;
  const H = Math.round(W * aspect);
  const portrait = H > W;
  const horizon = H * (portrait ? 0.34 : 0.4);
  const groundTop = horizon + H * (portrait ? 0.1 : 0.12);
  const groundH = H - groundTop - H * 0.05;
  const unit = portrait ? 1.5 : 1;
  const pos = (x: number, y: number) => ({ px: (x / 100) * W, py: groundTop + (y / 100) * groundH, k: (0.55 + (0.5 * y) / 100) * unit });

  // ---- raspored životinja i aktivnosti ----
  const find = (item: string) => decorations.find((d) => d.item === item);
  const placed: Placed[] = useMemo(() => {
    const foodSpots = [[38, 70], [50, 78], [62, 70], [50, 62]];
    return animals.map((a, i) => {
      let x = 8 + ((i * 0.618 + 0.31) % 1) * 84;
      let y = 12 + ((i * 0.382 + 0.17) % 1) * 72;
      let lift = 0;
      let act = '';
      let awakeAtNight = false;
      const active = !compact && (tick + i) % 3 === 0;
      if (feeding) {
        const [fx, fy] = foodSpots[i % foodSpots.length];
        x = fx + ((i % 3) - 1) * 6;
        y = fy + (i % 2) * 4;
        act = 'eat';
      } else if (a.animal === 'patka' && find('bara')) {
        const b = find('bara')!;
        x = b.x + ((i % 2) * 6 - 3);
        y = b.y - 0.5;
        act = 'swim';
      } else if (a.animal === 'sova' && night) {
        const t = find('drvo');
        if (t) { x = t.x + 3; y = t.y + 0.2; lift = DECOR_HEIGHT.drvo * 0.62; }
        awakeAtNight = true;
      } else if (active && a.animal === 'koza' && (find('stala') || find('kucica'))) {
        const r = find('stala') ?? find('kucica')!;
        x = r.x; y = r.y + 0.2; lift = DECOR_HEIGHT[r.item] * 0.92; act = 'perch';
      } else if (active && a.animal === 'macka' && find('kucica')) {
        const r = find('kucica')!;
        x = r.x + 2; y = r.y + 0.2; lift = DECOR_HEIGHT.kucica * 0.9; act = 'nap';
      } else if (active && a.animal === 'rakun' && find('bara')) {
        const b = find('bara')!;
        x = b.x + 12; y = b.y + 3; act = 'wash';
      } else if (active) {
        act = ({ koka: 'peck', krava: 'graze', ovca: 'graze', svinja: 'roll', zec: 'bighop', lisica: 'bighop', jez: 'roll', pas: 'chase', konj: 'gallop', curka: 'strut', majmun: 'bighop' } as Record<string, string>)[a.animal] ?? '';
      }
      return { key: a.key, animal: a.animal, wearing: a.wearing, x, y, lift, act, awakeAtNight };
    });
  }, [animals, decorations, tick, feeding, night, compact]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- interakcija ----
  const [bubble, setBubble] = useState<{ key: string; text: string } | null>(null);
  const [hearts, setHearts] = useState<{ key: string; id: number }[]>([]);
  useEffect(() => {
    if (!bubble) return;
    const t = setTimeout(() => setBubble(null), 2800);
    return () => clearTimeout(t);
  }, [bubble]);
  const tapAnimal = (p: Placed) => {
    if (compact || editing) return;
    const id = Date.now();
    setHearts((h) => [...h, { key: p.key, id }]);
    setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 1400);
    const sleeping = night && !p.awakeAtNight;
    setBubble({ key: p.key, text: sleeping ? 'Zzz…' : tapLine(p.animal, lang, id % 97) });
    onAnimalTap?.(p.key);
  };

  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const toPct = (e: PointerEvent) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: Math.max(3, Math.min(97, (p.x / W) * 100)), y: Math.max(0, Math.min(100, ((p.y - groundTop) / groundH) * 100)) };
  };

  // ---- crtanje ----
  const [m0, m1, m2] = MEADOW[season];
  const [h0, h1] = HILLS[season];
  const showFlowers = season === 'spring' || season === 'summer' || mood === 'cveta';
  const depthList = [
    ...decorations.map((d) => ({ kind: 'd' as const, y: (drag?.id === d.id ? drag.y : d.y), d })),
    ...placed.map((p) => ({ kind: 'a' as const, y: p.y + (p.lift ? 0.3 : 0), p })),
  ].sort((a, b) => a.y - b.y);

  const bubbleFor = bubble ? placed.find((p) => p.key === bubble.key) : undefined;
  const bubblePos = bubbleFor ? pos(bubbleFor.x, bubbleFor.y) : null;

  return (
    <div ref={wrap} className={`world ph-${phase} s-${season} m-${mood}${editing ? ' editing' : ''}${compact ? ' compact' : ''}${ready ? ' ready' : ''}`}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={lang === 'en' ? 'Sanctuary' : 'Utočište'}>
        <defs>
          <linearGradient id="w-sky-day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mood === 'pospano' ? '#9fb3c4' : '#58b3e3'} /><stop offset=".55" stopColor={mood === 'pospano' ? '#c9d3da' : '#b6def0'} /><stop offset="1" stopColor={mood === 'pospano' ? '#e6e6df' : '#fde7bd'} /></linearGradient>
          <linearGradient id="w-sky-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b3f8f" /><stop offset=".45" stopColor="#c76b9a" /><stop offset=".8" stopColor="#ff9e6b" /><stop offset="1" stopColor="#ffd08a" /></linearGradient>
          <linearGradient id="w-sky-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#070b26" /><stop offset=".6" stopColor="#1b2a5e" /><stop offset="1" stopColor="#34507a" /></linearGradient>
          <radialGradient id="w-sun"><stop offset="0" stopColor="#fff8dd" /><stop offset=".3" stopColor="#ffe7a1" stopOpacity=".55" /><stop offset="1" stopColor="#ffe7a1" stopOpacity="0" /></radialGradient>
          <radialGradient id="w-moon"><stop offset="0" stopColor="#fffbe8" stopOpacity=".5" /><stop offset="1" stopColor="#fffbe8" stopOpacity="0" /></radialGradient>
          <radialGradient id="warmGlow"><stop offset="0" stopColor="#ffd98a" stopOpacity=".9" /><stop offset="1" stopColor="#ffb347" stopOpacity="0" /></radialGradient>
          <radialGradient id="w-fly"><stop offset="0" stopColor="#f6ff9e" /><stop offset=".35" stopColor="#d7ff3a" stopOpacity=".8" /><stop offset="1" stopColor="#d7ff3a" stopOpacity="0" /></radialGradient>
          <linearGradient id="w-meadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={m0} /><stop offset=".5" stopColor={m1} /><stop offset="1" stopColor={m2} /></linearGradient>
          <linearGradient id="w-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".6" stopColor="#f4f8ee" stopOpacity=".7" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
          <linearGradient id="w-ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff4c4" stopOpacity=".6" /><stop offset="1" stopColor="#fff4c4" stopOpacity="0" /></linearGradient>
          <linearGradient id="w-trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3d2a1c" /><stop offset=".6" stopColor="#5c3f28" /><stop offset="1" stopColor="#7a5636" /></linearGradient>
          <linearGradient id="w-tint-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff7a59" stopOpacity=".2" /><stop offset="1" stopColor="#6a3a8a" stopOpacity=".26" /></linearGradient>
          <linearGradient id="w-tint-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0c1640" stopOpacity=".48" /><stop offset="1" stopColor="#06102e" stopOpacity=".62" /></linearGradient>
          <g id="w-cloud">
            <ellipse cx="0" cy="44" rx="130" ry="32" fill={mood === 'pospano' ? '#b9c2cc' : '#dfe8f1'} />
            {[[-64, 22, 44], [-6, -2, 62], [58, 14, 48], [106, 36, 30], [-108, 40, 28]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={mood === 'pospano' ? '#d4dae0' : '#fff'} />)}
            <path d="M-134 46 Q0 76 134 46 Q60 64 -134 46Z" fill={mood === 'pospano' ? '#a9b2bc' : '#cdd9e7'} />
          </g>
        </defs>

        {/* nebo */}
        <rect width={W} height={H} fill={`url(#w-sky-${phase})`} />
        {phase === 'day' && mood !== 'pospano' && <circle cx={W * 0.8} cy={horizon * 0.3} r={220} fill="url(#w-sun)" />}
        {phase === 'day' && <circle cx={W * 0.8} cy={horizon * 0.3} r={40} fill={mood === 'pospano' ? '#eef0ea' : '#fff8de'} />}
        {phase === 'dusk' && <g><circle cx={W * 0.62} cy={horizon * 0.92} r={140} fill="url(#warmGlow)" opacity={0.7} /><circle cx={W * 0.62} cy={horizon * 0.92} r={42} fill="#ffb066" /></g>}
        {night && (
          <g>
            {STARS.map(([x, y, r], i) => <circle key={i} className={i % 3 ? '' : 'w-twinkle'} cx={x * W} cy={y * horizon * 2} r={r} fill="#fff" />)}
            <circle cx={W * 0.8} cy={horizon * 0.3} r={90} fill="url(#w-moon)" />
            <circle cx={W * 0.8} cy={horizon * 0.3} r={32} fill="#fff6d6" />
            <circle cx={W * 0.8 - 10} cy={horizon * 0.3 - 6} r={5} fill="#efe3bd" /><circle cx={W * 0.8 + 8} cy={horizon * 0.3 + 10} r={7} fill="#efe3bd" />
          </g>
        )}
        {phase === 'day' && mood === 'cveta' && (
          <g opacity={0.55} fill="none" strokeWidth={14}>
            {['#ff6b6b', '#ffb347', '#ffe66d', '#7ed957', '#4dabf7', '#9775fa'].map((c, i) => <path key={c} d={`M${W * 0.05} ${horizon + 20} A${W * 0.4 - i * 14} ${horizon * 0.8 - i * 14} 0 0 1 ${W * 0.85 - i * 28} ${horizon + 20}`} stroke={c} />)}
          </g>
        )}
        <g opacity={night ? 0.4 : 1}>
          <use href="#w-cloud" className="w-cloud w-c1" x={150} y={horizon * 0.28} />
          <g className="w-cloud w-c2"><use href="#w-cloud" x={0} y={horizon * 0.12} transform="scale(1.3)" /></g>
          <g className="w-cloud w-c3"><use href="#w-cloud" x={0} y={horizon * 0.62} transform="scale(.75)" /></g>
          {mood === 'pospano' && <g className="w-cloud w-c1"><use href="#w-cloud" x={-300} y={horizon * 0.45} transform="scale(1.1)" /></g>}
        </g>
        {phase === 'day' && !compact && (
          <g className="w-bird"><path className="w-wing" d={`M0 ${horizon * 0.5} q8 -8 16 0 q8 -8 16 0`} stroke="#3a3a4a" strokeWidth={2.5} fill="none" /></g>
        )}

        {/* planine i brda */}
        <path d={`M0 ${horizon - 40} L${W * 0.11} ${horizon - 110} L${W * 0.2} ${horizon - 70} L${W * 0.3} ${horizon - 140} L${W * 0.4} ${horizon - 76} L${W * 0.5} ${horizon - 122} L${W * 0.62} ${horizon - 70} L${W * 0.73} ${horizon - 132} L${W * 0.84} ${horizon - 74} L${W * 0.93} ${horizon - 108} L${W} ${horizon - 70} V${horizon + 40} H0Z`} fill={season === 'winter' ? '#c9dbe6' : '#a7c7d6'} />
        <path d={`M${W * 0.3} ${horizon - 140} l${W * 0.025} 18 l${-W * 0.018} 4Z M${W * 0.73} ${horizon - 132} l${W * 0.025} 18 l${-W * 0.018} 4Z`} fill="#f2f7fa" />
        <path d={`M0 ${horizon} L${W * 0.09} ${horizon - 48} L${W * 0.18} ${horizon - 22} L${W * 0.28} ${horizon - 60} L${W * 0.38} ${horizon - 18} L${W * 0.52} ${horizon - 56} L${W * 0.66} ${horizon - 16} L${W * 0.78} ${horizon - 46} L${W * 0.9} ${horizon - 12} L${W} ${horizon - 36} V${horizon + 60} H0Z`} fill={season === 'winter' ? '#b5cbd6' : '#86afad'} opacity={0.9} />
        <path d={`M0 ${horizon + 20} Q${W * 0.18} ${horizon - 40} ${W * 0.36} ${horizon + 6} T${W * 0.7} ${horizon - 6} T${W} ${horizon + 4} V${groundTop + 40} H0Z`} fill={h0} />
        {[0.08, 0.12, 0.44, 0.48, 0.52].map((x, i) => (
          <g key={i} transform={`translate(${x * W} ${horizon + 14 - (i % 2) * 6}) scale(${0.5 + (i % 2) * 0.1})`}>
            <path d="M0 -70 L22 -30 L12 -30 L30 0 L-30 0 L-12 -30 L-22 -30Z" fill={season === 'autumn' ? '#5e6e34' : '#2c5e34'} />
            {season === 'winter' && <path d="M0 -70 L12 -48 L-12 -48Z M-6 -30 L6 -30 L0 -40Z" fill="#f6fbff" />}
          </g>
        ))}
        <path d={`M0 ${groundTop + 10} Q${W * 0.26} ${groundTop - 60} ${W * 0.56} ${groundTop - 12} Q${W * 0.86} ${groundTop + 30} ${W} ${groundTop - 30} V${groundTop + 80} H0Z`} fill={h1} />

        {/* stara šuma desno */}
        <g>
          {[[0.86, 1, 34], [0.95, 1.15, 44], [0.9, 0.85, 24]].map(([x, s, w], i) => (
            <rect key={i} x={x * W - w / 2} y={groundTop - 230 * s} width={w} height={240 * s} fill="url(#w-trunk)" opacity={i === 2 ? 0.8 : 1} />
          ))}
          <g className="w-leaves">
            {[[0.84, 0.95], [0.94, 1.15], [1.0, 0.95], [0.89, 0.8]].map(([x, s], i) => (
              <g key={i} transform={`translate(${x * W} ${groundTop - 200 * s}) scale(${s * 2})`}>
                <circle r={30} fill={season === 'autumn' ? '#b5521f' : season === 'winter' ? '#3b5e45' : '#2f6a32'} />
                <circle cx={-22} cy={12} r={22} fill={season === 'autumn' ? '#a8461a' : season === 'winter' ? '#365640' : '#2a5f2d'} />
                <circle cx={20} cy={10} r={24} fill={season === 'autumn' ? '#e07a2a' : season === 'winter' ? '#4a6e52' : '#3b7a3a'} />
                <circle cx={10} cy={-12} r={16} fill={season === 'autumn' ? '#f4b23e' : season === 'winter' ? '#f6fbff' : '#4d8f45'} />
              </g>
            ))}
          </g>
          {phase === 'day' && mood !== 'pospano' && (
            <g className="w-rays">
              <path d={`M${W * 0.82} ${groundTop - 300} L${W * 0.87} ${groundTop - 300} L${W * 0.74} ${H * 0.92} L${W * 0.62} ${H * 0.92}Z`} fill="url(#w-ray)" />
              <path d={`M${W * 0.92} ${groundTop - 320} L${W * 0.945} ${groundTop - 320} L${W * 0.86} ${H * 0.95} L${W * 0.8} ${H * 0.95}Z`} fill="url(#w-ray)" opacity={0.7} />
            </g>
          )}
        </g>
        <rect x={0} y={groundTop - 70} width={W} height={100} fill="url(#w-mist)" opacity={night ? 0.5 : 1} />

        {/* livada, staza, potok */}
        <path d={`M0 ${groundTop + 6} Q${W * 0.25} ${groundTop - 30} ${W * 0.53} ${groundTop - 8} Q${W * 0.8} ${groundTop + 14} ${W} ${groundTop - 20} V${H} H0Z`} fill="url(#w-meadow)" />
        <path d={`M${W * 0.7} ${groundTop - 6} Q${W * 0.63} ${groundTop + groundH * 0.25} ${W * 0.56} ${groundTop + groundH * 0.45} Q${W * 0.46} ${groundTop + groundH * 0.75} ${W * 0.52} ${H} H${W * 0.62} Q${W * 0.57} ${groundTop + groundH * 0.75} ${W * 0.66} ${groundTop + groundH * 0.48} Q${W * 0.72} ${groundTop + groundH * 0.25} ${W * 0.74} ${groundTop - 6}Z`} fill={season === 'winter' ? '#e8eef2' : '#e2cf9c'} opacity={0.95} />
        <path d={`M${W} ${groundTop + groundH * 0.35} Q${W * 0.88} ${groundTop + groundH * 0.5} ${W * 0.84} ${groundTop + groundH * 0.72} Q${W * 0.8} ${groundTop + groundH * 0.9} ${W * 0.83} ${H} H${W * 0.93} Q${W * 0.9} ${groundTop + groundH * 0.85} ${W * 0.95} ${groundTop + groundH * 0.66} Q${W * 0.98} ${groundTop + groundH * 0.52} ${W} ${groundTop + groundH * 0.5}Z`} fill={season === 'winter' ? '#cfe6f2' : '#5aa9cc'} />
        {season !== 'winter' && <path className="w-ripple" d={`M${W * 0.86} ${groundTop + groundH * 0.75} q16 -5 32 0 M${W * 0.85} ${groundTop + groundH * 0.9} q14 -4 28 0`} stroke="#e6f6fb" strokeWidth={3} fill="none" strokeLinecap="round" />}

        {/* staro drvo levo (pozadina) */}
        <g transform={`translate(${W * 0.12} ${groundTop + groundH * 0.05}) scale(${unit * 1.1})`}>
          <DecorArt id="drvo" season={season} phase={phase} />
        </g>

        {showFlowers && FLOWERS.map(([x, y, c], i) => {
          const p = pos(x * 100, y * 100);
          return <circle key={i} cx={p.px} cy={p.py} r={4 * p.k} fill={['#fff', '#ef6a5a', '#ffd23f', '#ff9fb8'][c]} />;
        })}

        {/* ukrasi i životinje po dubini */}
        {depthList.map((it) => {
          if (it.kind === 'd') {
            const d = it.d;
            const dp = drag?.id === d.id ? drag : d;
            const p = pos(dp.x, dp.y);
            return (
              <g
                key={d.id}
                className={`w-decor${selected === d.id ? ' sel' : ''}`}
                transform={`translate(${p.px} ${p.py}) scale(${p.k * (portrait ? 1.35 : 1.15)})`}
                onPointerDown={editing ? (e) => { (e.currentTarget as Element).setPointerCapture(e.pointerId); onSelect?.(d.id); setDrag({ id: d.id, ...toPct(e) }); } : undefined}
                onPointerMove={editing ? (e) => { if (drag?.id === d.id) setDrag({ id: d.id, ...toPct(e) }); } : undefined}
                onPointerUp={editing ? () => { if (drag) onMove?.(drag.id, drag.x, drag.y); setDrag(null); } : undefined}
              >
                {editing && <ellipse cx={0} cy={-(DECOR_HEIGHT[d.item] ?? 60) / 2} rx={70} ry={(DECOR_HEIGHT[d.item] ?? 60) / 2 + 14} fill="#fff" opacity={selected === d.id ? 0.28 : 0.12} />}
                <DecorArt id={d.item} season={season} phase={phase} />
              </g>
            );
          }
          const a = it.p;
          const p = pos(a.x, a.y);
          const k = p.k * (portrait ? 0.88 : 0.6);
          const sleeping = (night && !a.awakeAtNight) || a.act === 'nap' || (a.animal === 'sova' && phase === 'day' && a.lift > 0);
          const style: CSSProperties = {
            transform: `translate(${p.px - 110 * k}px, ${p.py - 140 * k - a.lift * p.k * (portrait ? 1.35 : 1.15)}px) scale(${k})`,
          };
          const wander = !sleeping && !a.act && !a.lift && !compact;
          return (
            <g key={a.key} className="w-critter" style={style} onClick={() => tapAnimal(a)}>
              <rect x={0} y={20} width={220} height={130} fill="transparent" />
              <g className={`w-act act-${a.act || 'idle'}${wander ? ' w-wander' : ''}${sleeping ? ' sleeping' : ''}`} style={{ ['--d' as string]: `${(a.x > 50 ? -1 : 1) * (40 + (a.key.length * 17) % 50)}px`, animationDelay: `${-((a.key.charCodeAt(0) * 7) % 9)}s` }}>
                <CritterArt kind={a.animal} sleeping={sleeping} />
                <OutfitLayer animal={a.animal} wearing={a.wearing} />
              </g>
              {a.act === 'swim' && <ellipse cx={110} cy={128} rx={70} ry={16} fill={season === 'winter' ? '#cfe6f2' : '#4f9fc4'} />}
              {a.act === 'wash' && <g className="w-bubbles" fill="#e6f6fb">{[[60, 120], [74, 108], [54, 100]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6 - i} />)}</g>}
              {a.act === 'chase' && <g className="w-bfly" transform="translate(180 20)"><path d="M0 0 C-10 -12 -16 -2 -8 4 C-14 10 -6 14 0 4 C6 14 14 10 8 4 C16 -2 10 -12 0 0Z" fill="#ffb3c7" /></g>}
              {sleeping && <g className="w-zzz"><text x={170} y={20}>z</text><text x={190} y={0} fontSize={22}>z</text></g>}
              {hearts.filter((h) => h.key === a.key).map((h) => (
                <g key={h.id} className="w-heart">{[[120, 20], [150, 0], [90, 6]].map(([x, y], i) => <path key={i} transform={`translate(${x} ${y}) scale(1.4)`} d="M0 6 C-8 -2 -6 -9 0 -5 C6 -9 8 -2 0 6Z" fill="#ff4d9a" />)}</g>
              ))}
            </g>
          );
        })}

        {feeding && [[38, 70], [50, 78], [62, 70], [50, 62]].map(([x, y], i) => {
          const p = pos(x, y);
          return (
            <g key={i} transform={`translate(${p.px} ${p.py}) scale(${p.k})`}>
              <circle cx={0} cy={-8} r={9} fill={i % 2 ? '#ef4b3a' : '#ff8a3d'} />
              <path d="M0 -17 q4 -6 8 -4" stroke="#3f8a34" strokeWidth={3} fill="none" />
            </g>
          );
        })}

        {/* trava u prvom planu */}
        {TUFTS.map((x, i) => (
          <path key={i} className={`w-sway sw${i % 3}`} transform={`translate(${x * W} ${H}) scale(${unit * 1.3})`}
            d="M0 0 Q-6 -22 -14 -30 Q-2 -18 0 -8 Q2 -26 6 -36 Q6 -16 4 -4 Q12 -20 20 -26 Q10 -10 6 0Z" fill={season === 'winter' ? '#9fb6a6' : season === 'autumn' ? '#8a7a32' : '#3a7a2a'} />
        ))}

        {/* vreme i doba dana */}
        {phase === 'dusk' && <rect width={W} height={H} fill="url(#w-tint-dusk)" pointerEvents="none" />}
        {night && <rect width={W} height={H} fill="url(#w-tint-night)" pointerEvents="none" />}
        {night && season !== 'winter' && FLIES.map(([x, y], i) => <circle key={i} className="w-fly" cx={x * W} cy={groundTop + (y - 0.5) * groundH * 1.6} r={9} fill="url(#w-fly)" style={{ animationDelay: `${-i * 0.7}s` }} pointerEvents="none" />)}
        {season === 'winter' && FLAKES.map(([x, d, dur], i) => <circle key={i} className="w-flake" cx={x * W} cy={-10} r={2.5 + (i % 3)} fill="#fff" style={{ animationDelay: `${-d}s`, animationDuration: `${dur}s`, ['--fall' as string]: `${H + 20}px` }} pointerEvents="none" />)}
        {season === 'autumn' && FLAKES.slice(0, 12).map(([x, d, dur], i) => <ellipse key={i} className="w-flake w-leaf" cx={x * W} cy={-10} rx={6} ry={3.5} fill={i % 2 ? '#e07a2a' : '#f4b23e'} style={{ animationDelay: `${-d}s`, animationDuration: `${dur + 4}s`, ['--fall' as string]: `${H + 20}px` }} pointerEvents="none" />)}
        {mood === 'pospano' && season !== 'winter' && FLAKES.map(([x, d], i) => <line key={i} className="w-flake w-rain" x1={x * W} y1={-20} x2={x * W - 6} y2={0} stroke="#9fc3e6" strokeWidth={2} style={{ animationDelay: `${-d / 4}s`, animationDuration: '1.2s', ['--fall' as string]: `${H + 30}px` }} pointerEvents="none" />)}
      </svg>
      {bubble && bubblePos && (
        <div
          className={`w-bubble${bubbleFor!.x > 65 ? ' r' : bubbleFor!.x < 35 ? ' l' : ''}`}
          role="status"
          style={{ left: `${(bubblePos.px / W) * 100}%`, top: `${((bubblePos.py - 150 * bubblePos.k * (portrait ? 0.88 : 0.6) - bubbleFor!.lift * bubblePos.k * (portrait ? 1.35 : 1.15)) / H) * 100}%` }}
        >
          <b>{ANIMAL_LABELS[lang][bubbleFor!.animal]}</b> {bubble.text}
        </div>
      )}
    </div>
  );
}
