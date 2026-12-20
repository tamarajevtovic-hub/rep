// Ukrasi u mekanom stilu. Koordinate: dno na y=0, sredina na x=0, jedinica ~ visina životinje/100.
import type { ReactNode } from 'react';

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export type Phase = 'day' | 'dusk' | 'night';

const LEAF: Record<Season, [string, string, string]> = {
  summer: ['#2f6a32', '#3f803c', '#6fb15a'],
  spring: ['#3a7a3a', '#55994a', '#8cc66e'],
  autumn: ['#b5521f', '#e07a2a', '#f4b23e'],
  winter: ['#3b5e45', '#4a6e52', '#6f8f74'],
};

function Crown({ s, r = 40 }: { s: Season; r?: number }) {
  const [a, b, c] = LEAF[s];
  return (
    <g>
      <circle cx={0} cy={-r} r={r} fill={a} />
      <circle cx={-r * 0.6} cy={-r * 0.7} r={r * 0.62} fill={a} />
      <circle cx={r * 0.62} cy={-r * 0.72} r={r * 0.66} fill={b} />
      <circle cx={r * 0.25} cy={-r * 1.35} r={r * 0.6} fill={b} />
      <circle cx={r * 0.55} cy={-r * 1.25} r={r * 0.3} fill={c} />
      <circle cx={r * 0.9} cy={-r * 0.8} r={r * 0.22} fill={c} />
      {s === 'winter' && (
        <g fill="#f6fbff">
          <ellipse cx={r * 0.2} cy={-r * 1.85} rx={r * 0.5} ry={r * 0.16} />
          <ellipse cx={r * 0.8} cy={-r * 1.25} rx={r * 0.34} ry={r * 0.12} />
          <ellipse cx={-r * 0.7} cy={-r * 1.15} rx={r * 0.34} ry={r * 0.12} />
        </g>
      )}
      {s === 'spring' && (
        <g fill="#ffc1d6">
          {[[-0.5, -1.1], [0.3, -1.6], [0.8, -0.9], [-0.1, -0.6], [0.5, -1.2]].map(([x, y], i) => <circle key={i} cx={x * r} cy={y * r} r={r * 0.09} />)}
        </g>
      )}
    </g>
  );
}

function Glow({ r, on }: { r: number; on: boolean }) {
  if (!on) return null;
  return <circle cx={0} cy={0} r={r} fill="url(#warmGlow)" />;
}

export function DecorArt({ id, season, phase }: { id: string; season: Season; phase: Phase }): ReactNode {
  const night = phase !== 'day';
  switch (id) {
    case 'cvece':
      return (
        <g>
          {[[-12, -18, '#ef6a5a'], [0, -26, '#fff'], [12, -16, '#ffd23f'], [-4, -12, '#ff9fb8']].map(([x, y, c], i) => (
            <g key={i}>
              <path d={`M${x} 0 Q${(x as number) - 2} ${(y as number) / 2} ${x} ${y}`} stroke="#3f8a34" strokeWidth={2.5} fill="none" />
              <circle cx={x as number} cy={y as number} r={6} fill={c as string} />
              <circle cx={x as number} cy={y as number} r={2.2} fill="#f6c343" />
            </g>
          ))}
        </g>
      );
    case 'pecurka':
      return (
        <g>
          <path d="M-6 0 Q-7 -12 -4 -18 H4 Q7 -12 6 0Z" fill="#fff6e6" />
          <path d="M-20 -16 Q0 -42 20 -16Z" fill="#e0453a" />
          <circle cx={-8} cy={-24} r={3.5} fill="#fff" /><circle cx={6} cy={-28} r={3} fill="#fff" /><circle cx={12} cy={-20} r={2.5} fill="#fff" />
        </g>
      );
    case 'zbun':
      return (
        <g>
          <ellipse cx={0} cy={0} rx={40} ry={6} fill="#1f3a14" opacity={0.25} />
          <g transform="translate(0 6) scale(1 0.7)"><Crown s={season} r={26} /></g>
        </g>
      );
    case 'fenjer':
      return (
        <g>
          <rect x={-2.5} y={-70} width={5} height={70} fill="#3a3142" />
          <g transform="translate(0 -78)">
            <Glow r={46} on={night} />
            <path d="M-11 -14 H11 L8 12 H-8Z" fill={night ? '#ffd98a' : '#fff3c8'} stroke="#3a3142" strokeWidth={3} />
            <path d="M-14 -14 H14 L0 -24Z" fill="#3a3142" />
          </g>
        </g>
      );
    case 'drvo':
      return (
        <g>
          <ellipse cx={0} cy={0} rx={70} ry={10} fill="#1f3a14" opacity={0.25} />
          <path d="M-12 0 Q-6 -40 -10 -80 Q4 -74 10 -86 Q8 -40 14 0Z" fill="#6b4a2e" />
          <path d="M4 -86 Q8 -40 14 0 H6 Q2 -40 0 -80Z" fill="#4e3420" />
          <g transform="translate(0 -70)"><Crown s={season} r={52} /></g>
        </g>
      );
    case 'bara':
      return (
        <g>
          <ellipse cx={0} cy={-6} rx={78} ry={22} fill="#6aa94a" />
          <ellipse cx={0} cy={-6} rx={70} ry={17} fill={season === 'winter' ? '#cfe6f2' : '#4f9fc4'} />
          <ellipse cx={-10} cy={-10} rx={46} ry={8} fill={season === 'winter' ? '#eef8fc' : '#8fd0e8'} opacity={0.8} />
          <path className="c-ripple" d="M-30 -2 q12 -4 24 0 M10 -6 q10 -3 20 0" stroke="#e6f6fb" strokeWidth={2.5} fill="none" strokeLinecap="round" />
          {season !== 'winter' && <g><ellipse cx={40} cy={-4} rx={10} ry={4} fill="#5cae5a" /><circle cx={42} cy={-6} r={3} fill="#ffc1d6" /></g>}
          <path d="M-72 -6 q-4 -20 2 -30 M-66 -6 q2 -18 8 -24" stroke="#4a7a2a" strokeWidth={3} fill="none" />
        </g>
      );
    case 'basta':
      return (
        <g>
          <ellipse cx={0} cy={-4} rx={62} ry={16} fill="#6b4226" />
          {[-36, -12, 12, 36].map((x, i) => (
            <g key={x}>
              <ellipse cx={x} cy={-6} rx={9} ry={4} fill="#4a2e18" />
              {season !== 'winter' && <path d={`M${x} -8 q-6 -12 -2 -18 M${x} -8 q6 -12 2 -18`} stroke="#3f8a34" strokeWidth={3} fill="none" />}
              {season !== 'winter' && i % 2 === 0 && <circle cx={x} cy={-10} r={5} fill="#ff8a3d" />}
            </g>
          ))}
        </g>
      );
    case 'zastava':
      return (
        <g>
          <rect x={-2} y={-96} width={4} height={96} fill="#5a4a3a" />
          <g className="c-flag" transform="translate(2 -94)">
            <path d="M0 0 Q30 -6 56 2 Q50 18 56 34 Q30 28 0 32Z" fill="#ff4d9a" />
            {[12, 22, 32, 42].map((x, i) => <path key={x} d={`M${x} 4 V${i === 2 ? 14 : 28}`} stroke="#1a1420" strokeWidth={3} strokeLinecap="round" />)}
            <path d="M32 22 V28" stroke="#1a1420" strokeWidth={3} strokeLinecap="round" />
          </g>
        </g>
      );
    case 'kucica':
      return (
        <g>
          <ellipse cx={0} cy={0} rx={62} ry={9} fill="#1f3a14" opacity={0.28} />
          <rect x={-46} y={-56} width={92} height={56} fill="#fbf3e4" />
          <rect x={14} y={-56} width={32} height={56} fill="#e6d8bf" />
          <path d="M-58 -52 L0 -100 L58 -52Z" fill="#c9503b" />
          <path d="M0 -100 L58 -52 L46 -52 L0 -88Z" fill="#a33d2c" />
          {season === 'winter' && <path d="M-58 -52 L0 -100 L58 -52 L48 -56 L0 -94 L-48 -56Z" fill="#f6fbff" />}
          <rect x={-30} y={-36} width={20} height={36} rx={9} fill="#7a5236" />
          <g transform="translate(16 -34)"><Glow r={40} on={night} /></g>
          <rect x={6} y={-44} width={20} height={18} rx={3} fill={night ? '#ffd98a' : '#cfe6f2'} />
          <path d="M16 -44 V-26 M6 -35 H26" stroke="#c9a56a" strokeWidth={2} />
        </g>
      );
    case 'disko':
      return (
        <g>
          <path d="M-20 0 L0 -84 L20 0" stroke="#5a4a3a" strokeWidth={3} fill="none" />
          <line x1={0} y1={-84} x2={0} y2={-70} stroke="#5a4a3a" strokeWidth={2} />
          <g transform="translate(0 -58)">
            <Glow r={50} on={night} />
            <circle r={13} fill="#c9c3d3" />
            {[[-5, -5], [4, -7], [6, 3], [-3, 5], [0, -1]].map(([x, y], i) => <rect key={i} x={x - 2} y={y - 2} width={4} height={4} fill="#fff" />)}
            {night && <g className="c-sparkle" fill="#ff4d9a">{[[-30, -10], [26, -18], [-18, 24], [30, 16]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.5} />)}</g>}
          </g>
        </g>
      );
    case 'stala':
      return (
        <g>
          <ellipse cx={0} cy={0} rx={90} ry={12} fill="#1f3a14" opacity={0.28} />
          <path d="M-70 0 V-70 L-46 -96 H46 L70 -70 V0Z" fill="#c0392b" />
          <path d="M46 -96 L70 -70 V0 H52 V-72 Z" fill="#9c2e22" />
          <path d="M-74 -68 L-46 -100 H46 L74 -68" stroke="#f4eee6" strokeWidth={6} fill="none" strokeLinejoin="round" />
          {season === 'winter' && <path d="M-74 -70 L-46 -102 H46 L74 -70 L64 -72 L44 -94 H-44 L-64 -72Z" fill="#f6fbff" />}
          <rect x={-24} y={-50} width={48} height={50} fill="#f4eee6" />
          <path d="M-24 -50 L24 0 M24 -50 L-24 0" stroke="#c0392b" strokeWidth={5} />
          <g transform="translate(0 -76)"><Glow r={34} on={night} /></g>
          <circle cx={0} cy={-76} r={9} fill={night ? '#ffd98a' : '#f4eee6'} />
        </g>
      );
    default:
      return null;
  }
}

/** Visina ukrasa u jedinicama crteža (za penjanje životinja na krov i sl.). */
export const DECOR_HEIGHT: Record<string, number> = {
  cvece: 30, pecurka: 40, zbun: 50, fenjer: 100, drvo: 220, bara: 20, basta: 24, zastava: 100, kucica: 100, disko: 90, stala: 100,
};

export function DecorThumb({ id, size = 64 }: { id: string; size?: number }) {
  const h = DECOR_HEIGHT[id] ?? 60;
  const box = Math.max(h + 20, 120);
  return (
    <svg width={size} height={size} viewBox={`${-box / 2} ${-box + 10} ${box} ${box}`} aria-hidden="true">
      <defs>
        <radialGradient id="warmGlow"><stop offset="0" stopColor="#ffd98a" stopOpacity="0.9" /><stop offset="1" stopColor="#ffb347" stopOpacity="0" /></radialGradient>
      </defs>
      <DecorArt id={id} season="summer" phase="day" />
    </svg>
  );
}
