// Odeća za saputnika u mekanom stilu, crtana preko životinje (koordinate kao u Critter.tsx).
import type { AnimalId } from '../../lib/types';
import type { Wearing } from '../../lib/outfits';

interface Anchor {
  head: [number, number, number]; // x, y vrha glave, širina
  eye: [number, number];
  neck: [number, number];
}

const ANCHORS: Partial<Record<AnimalId, Anchor>> = {
  macka: { head: [170, 40, 40], eye: [178, 64], neck: [160, 96] },
  pas: { head: [168, 40, 40], eye: [178, 64], neck: [166, 96] },
  lisica: { head: [170, 40, 40], eye: [178, 64], neck: [160, 96] },
  koka: { head: [146, 44, 30], eye: [154, 62], neck: [140, 86] },
};

function Item({ id, a }: { id: string; a: Anchor }) {
  const [hx, hy, hw] = a.head;
  const [ex, ey] = a.eye;
  const [nx, ny] = a.neck;
  switch (id) {
    case 'kapa':
      return (
        <g transform={`translate(${hx} ${hy}) rotate(-8)`}>
          <path d={`M${-hw / 2} 4 Q0 ${-hw * 0.9} ${hw / 2} 4Z`} fill="#e0453a" />
          <rect x={-hw / 2 - 2} y={-2} width={hw + 4} height={10} rx={5} fill="#f4eee6" />
          <circle cx={0} cy={-hw * 0.62} r={7} fill="#f4eee6" />
        </g>
      );
    case 'kruna':
      return (
        <g transform={`translate(${hx} ${hy - 2}) rotate(-6)`}>
          <path d={`M${-hw / 2.4} 4 L${-hw / 2.4} -14 L${-hw / 5} -4 L0 -18 L${hw / 5} -4 L${hw / 2.4} -14 L${hw / 2.4} 4Z`} fill="#ffd23f" stroke="#e0a41a" strokeWidth={2} />
          <circle cx={0} cy={-2} r={3.5} fill="#ff4d9a" />
        </g>
      );
    case 'masna':
      return (
        <g transform={`translate(${hx - hw / 3} ${hy + 2})`}>
          <path d="M0 0 L-14 -9 L-14 9Z M0 0 L14 -9 L14 9Z" fill="#ff4d9a" />
          <circle r={4} fill="#e0357f" />
        </g>
      );
    case 'slusalice':
      return (
        <g>
          <path d={`M${hx - hw / 2} ${hy + 22} Q${hx} ${hy - 22} ${hx + hw / 2} ${hy + 22}`} stroke="#1a1420" strokeWidth={5} fill="none" />
          <rect x={hx - hw / 2 - 8} y={hy + 16} width={14} height={20} rx={6} fill="#4de1ff" />
          <rect x={hx + hw / 2 - 6} y={hy + 16} width={14} height={20} rx={6} fill="#4de1ff" />
        </g>
      );
    case 'naocare':
    case 'neon': {
      const c = id === 'neon' ? '#ff4d9a' : '#2a2440';
      return (
        <g>
          <rect x={ex - 12} y={ey - 8} width={20} height={14} rx={5} fill={c} />
          <path d={`M${ex - 12} ${ey - 4} H${ex - 22}`} stroke="#1a1420" strokeWidth={3} />
          <path d={`M${ex - 8} ${ey - 4} l6 -2`} stroke="#fff" strokeWidth={2} opacity={0.8} />
        </g>
      );
    }
    case 'ogrlica':
      return (
        <g>
          <path d={`M${nx - 16} ${ny - 4} q18 10 36 0`} stroke="#1a1420" strokeWidth={7} fill="none" strokeLinecap="round" />
          {[-10, 0, 10].map((d) => <path key={d} d={`M${nx + d} ${ny + 1} l-3 7 h6Z`} fill="#c9bfd0" />)}
        </g>
      );
    case 'leptir':
      return (
        <g transform={`translate(${nx + 4} ${ny})`}>
          <path d="M0 0 L-12 -8 L-12 8Z M0 0 L12 -8 L12 8Z" fill="#d7ff3a" stroke="#9fbf1a" strokeWidth={1.5} />
          <circle r={3.5} fill="#9fbf1a" />
        </g>
      );
    default:
      return null;
  }
}

export function OutfitLayer({ animal, wearing }: { animal: AnimalId; wearing?: Wearing }) {
  const a = ANCHORS[animal];
  if (!a || !wearing) return null;
  return (
    <g>
      {wearing.neck && <Item id={wearing.neck} a={a} />}
      {wearing.face && <Item id={wearing.face} a={a} />}
      {wearing.head && <Item id={wearing.head} a={a} />}
    </g>
  );
}
