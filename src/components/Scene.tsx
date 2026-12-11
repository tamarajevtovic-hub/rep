import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { SpriteDef } from '../lib/animals';
import { SPRITES } from '../lib/animals';
import { decorById } from '../lib/decor';
import { ANIMAL_LABELS, type Lang } from '../lib/i18n';
import { tapLine } from '../lib/stories';
import type { AnimalId, Decoration } from '../lib/types';
import { PixelArt } from './ui';

export type Mood = 'cveta' | 'ok' | 'pospano';
type Phase = 'dawn' | 'day' | 'dusk' | 'night';
type Season = 'winter' | 'spring' | 'summer' | 'autumn';

export function phaseOf(d: Date): Phase {
  const h = d.getHours();
  if (h >= 5 && h < 7) return 'dawn';
  if (h >= 7 && h < 17) return 'day';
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

/** Položaj na livadi: y=0 je kod horizonta (manje), y=100 napred (veće). */
function place(x: number, y: number): CSSProperties {
  return {
    left: `${x}%`,
    bottom: `${(1 - y / 100) * 46 + 2}%`,
    transform: `translateX(-50%) scale(${0.75 + (0.35 * y) / 100})`,
    zIndex: 10 + Math.round(y),
  };
}

// fiksni "nasumični" rasporedi, da se scena ne premešta pri svakom crtanju
const STARS = [[8, 10], [22, 22], [35, 6], [48, 18], [61, 9], [74, 25], [86, 12], [93, 30], [15, 34], [55, 32], [68, 4], [40, 28]];
const FLAKES = Array.from({ length: 22 }, (_, i) => ({ left: (i * 47) % 100, delay: (i * 0.73) % 6, dur: 5 + ((i * 1.7) % 4) }));
const FLOWERS = [[12, 70], [27, 88], [44, 62], [63, 92], [81, 74], [92, 55], [6, 40], [52, 40]];

export interface SceneAnimal {
  animal: AnimalId;
  key: string;
}

export function Scene({
  animals, decorations, mood, lang, label, editing = false, onMove, onSelectDecoration, selectedDecoration, now,
}: {
  label: string;
  animals: SceneAnimal[];
  decorations: Decoration[];
  mood: Mood;
  lang: Lang;
  editing?: boolean;
  onMove?: (id: string, x: number, y: number) => void;
  onSelectDecoration?: (id: string | null) => void;
  selectedDecoration?: string | null;
  now?: Date;
}) {
  const [time, setTime] = useState(now ?? new Date());
  useEffect(() => {
    if (now) return;
    const t = setInterval(() => setTime(new Date()), 60_000);
    return () => clearInterval(t);
  }, [now]);
  const phase = phaseOf(time);
  const season = seasonOf(time);
  const sleepy = mood === 'pospano' || phase === 'night';

  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const [bubble, setBubble] = useState<{ key: string; text: string } | null>(null);
  const [hop, setHop] = useState<string | null>(null);

  useEffect(() => {
    if (!bubble) return;
    const t = setTimeout(() => { setBubble(null); setHop(null); }, 2600);
    return () => clearTimeout(t);
  }, [bubble]);

  const toPct = (e: PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const groundTop = r.top + r.height * 0.45;
    const y = ((e.clientY - groundTop) / (r.height * 0.55)) * 100;
    return { x: Math.max(3, Math.min(97, x)), y: Math.max(0, Math.min(100, y)) };
  };

  return (
    <div ref={ref} className={`scene2 ${phase} ${season} m-${mood}${editing ? ' editing' : ''}`} aria-label={label}>
      <div className="sky" />
      {phase === 'night' ? (
        <>
          {STARS.map(([l, t], i) => <i key={i} className="star" style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${i * 0.4}s` }} />)}
          <i className="moon" />
        </>
      ) : (
        <i className={`sun ${phase}`} />
      )}
      {mood === 'pospano' && (
        <>
          <i className="cloud c1" />
          <i className="cloud c2" />
        </>
      )}
      <div className="ground" />

      {(mood === 'cveta' || season === 'spring') && season !== 'winter' &&
        FLOWERS.map(([x, y], i) => (
          <span key={`f${i}`} className="mini-flower" style={place(x, y)} aria-hidden="true">
            <PixelArt def={MINI_FLOWER} px={2} />
          </span>
        ))}

      {decorations.map((d) => {
        const item = decorById(d.item);
        if (!item) return null;
        const pos = drag?.id === d.id ? drag : d;
        return (
          <span
            key={d.id}
            className={`decor${item.glow ? ' glow' : ''}${selectedDecoration === d.id ? ' sel' : ''}`}
            style={place(pos.x, pos.y)}
            onPointerDown={editing ? (e) => { e.currentTarget.setPointerCapture(e.pointerId); onSelectDecoration?.(d.id); setDrag({ id: d.id, ...toPct(e) }); } : undefined}
            onPointerMove={editing ? (e) => { if (drag?.id === d.id) setDrag({ id: d.id, ...toPct(e) }); } : undefined}
            onPointerUp={editing ? () => { if (drag) onMove?.(drag.id, drag.x, drag.y); setDrag(null); } : undefined}
          >
            <PixelArt def={item} px={3 * (item.scale ?? 1)} />
          </span>
        );
      })}

      {animals.map((a, i) => {
        // ravnomerno raspoređeni (zlatni presek), šetaju ka sredini da ne izađu iz kadra
        const x = 10 + (((i * 0.618 + 0.31) % 1) * 80);
        const y = 20 + (((i * 0.382 + 0.17) % 1) * 75);
        const dist = 14 + ((i * 13) % 22);
        const style: CSSProperties = {
          ...place(x, y),
          ['--dist' as string]: `${x > 50 ? -dist : dist}px`,
          ['--dur' as string]: `${7 + ((i * 3) % 7)}s`,
          ['--delay' as string]: `${-((i * 1.9) % 6)}s`,
        };
        return (
          <button
            key={a.key}
            type="button"
            className={`critter${sleepy ? ' sleeping' : ''}${hop === a.key ? ' hop' : ''}`}
            style={style}
            disabled={editing}
            aria-label={ANIMAL_LABELS[lang][a.animal]}
            onClick={() => { setHop(a.key); setBubble({ key: a.key, text: tapLine(a.animal, lang, Date.now() % 97) }); }}
          >
            <span className="walker">
              <PixelArt def={SPRITES[a.animal]} px={4} />
            </span>
            {sleepy && <span className="zzz" aria-hidden="true">z</span>}
            {bubble?.key === a.key && <span className={`bubble${x > 60 ? ' b-right' : x < 35 ? ' b-left' : ''}`} role="status">{bubble.text}</span>}
          </button>
        );
      })}

      {season === 'winter' && FLAKES.map((f, i) => (
        <i key={`s${i}`} className="flake" style={{ left: `${f.left}%`, animationDelay: `${f.delay}s`, animationDuration: `${f.dur}s` }} />
      ))}
      {season === 'autumn' && FLAKES.slice(0, 9).map((f, i) => (
        <i key={`l${i}`} className="leaf" style={{ left: `${f.left}%`, animationDelay: `${f.delay}s`, animationDuration: `${f.dur + 2}s` }} />
      ))}
    </div>
  );
}

const MINI_FLOWER: SpriteDef = {
  label: '',
  rows: ['.P.', 'PYP', '.G.', '.G.'],
  pal: { P: '#FF4D9A', Y: '#FFD23F', G: '#3E8E41' },
};
