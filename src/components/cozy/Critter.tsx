// Životinje u mekanom stilu: crtane SVG-om, okrenute udesno, stopala na y=140.
// Okvir crteža je 0..220 x 0..150.
import type { ReactNode } from 'react';
import type { AnimalId } from '../../lib/types';

export const CRITTER_BOX = { w: 220, h: 150 };

const DARK = '#2a2622';

function Eye({ x, y, r = 5.5, sleeping }: { x: number; y: number; r?: number; sleeping?: boolean }) {
  if (sleeping) return <path d={`M${x - r} ${y} q${r} ${r * 0.9} ${r * 2} 0`} stroke={DARK} strokeWidth={r * 0.5} fill="none" strokeLinecap="round" />;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={DARK} />
      <circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.38} fill="#fff" />
      <circle cx={x - r * 0.35} cy={y + r * 0.4} r={r * 0.16} fill="#fff" />
    </g>
  );
}

function Cheek({ x, y, rx = 8 }: { x: number; y: number; rx?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={rx * 0.6} fill="#ff8aa6" opacity={0.45} />;
}

function Shadow({ w = 90 }: { w?: number }) {
  return <ellipse cx={110} cy={142} rx={w} ry={9} fill="#1f3a14" opacity={0.28} />;
}

function Grad({ id, a, b }: { id: string; a: string; b: string }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor={a} />
        <stop offset="1" stopColor={b} />
      </linearGradient>
    </defs>
  );
}

interface QuadOpts {
  id: string;
  top: string;
  bottom: string;
  leg: string;
  head: string;
  belly?: string;
  ear: 'point' | 'flop' | 'side' | 'none';
  earColor: string;
  earInner?: string;
  snout: 'pig' | 'muzzle' | 'pointy';
  snoutColor: string;
  nose?: string;
  tail: ReactNode;
  legLen?: number;
  extra?: ReactNode;
  headExtra?: ReactNode;
  front?: ReactNode;
  sleeping?: boolean;
}

/** Četvoronožac, bočno. */
function Quad(o: QuadOpts) {
  const legTop = 108;
  const L = o.legLen ?? 32;
  const g = `g-${o.id}`;
  return (
    <g>
      <Grad id={g} a={o.top} b={o.bottom} />
      <Shadow w={92} />
      {o.tail}
      {/* zadnje (dalje) noge su tamnije */}
      <rect x={58} y={legTop} width={15} height={L} rx={7} fill={o.leg} opacity={0.75} />
      <rect x={128} y={legTop} width={15} height={L} rx={7} fill={o.leg} opacity={0.75} />
      <ellipse cx={95} cy={92} rx={70} ry={36} fill={`url(#${g})`} />
      {o.belly && <path d="M38 104 Q95 136 156 104 Q150 124 95 128 Q44 124 38 104Z" fill={o.belly} />}
      <path d="M45 66 Q95 48 148 68" stroke="#fff6dc" strokeWidth={5} fill="none" opacity={0.55} strokeLinecap="round" />
      {o.extra}
      <rect x={40} y={legTop} width={15} height={L + 2} rx={7} fill={o.leg} />
      <rect x={110} y={legTop} width={15} height={L + 2} rx={7} fill={o.leg} />
      {/* glava */}
      {o.ear === 'side' && <ellipse cx={150} cy={52} rx={16} ry={7} transform="rotate(-25 150 52)" fill={o.earColor} />}
      {o.ear === 'point' && <path d="M150 52 L156 20 L174 44Z" fill={o.earColor} />}
      {o.ear === 'flop' && <path d="M146 48 Q138 76 150 84 Q160 70 162 50Z" fill={o.earColor} />}
      <circle cx={168} cy={70} r={31} fill={o.head} />
      <path d="M150 46 a31 31 0 0 1 44 6" stroke="#fff6dc" strokeWidth={4} fill="none" opacity={0.6} strokeLinecap="round" />
      {o.ear === 'point' && (
        <>
          <path d="M172 44 L190 18 L196 50Z" fill={o.earColor} />
          {o.earInner && <path d="M177 42 L189 25 L192 47Z" fill={o.earInner} />}
        </>
      )}
      {o.ear === 'side' && <ellipse cx={190} cy={46} rx={15} ry={7} transform="rotate(-40 190 46)" fill={o.earColor} />}
      {o.ear === 'flop' && <path d="M178 44 Q196 56 194 80 Q180 76 172 50Z" fill={o.earColor} />}
      {o.headExtra}
      {o.snout === 'pig' && (
        <>
          <ellipse cx={196} cy={80} rx={14} ry={11} fill={o.snoutColor} />
          <ellipse cx={191} cy={80} rx={3} ry={4.5} fill="#a94e64" />
          <ellipse cx={201} cy={80} rx={3} ry={4.5} fill="#a94e64" />
        </>
      )}
      {o.snout === 'muzzle' && (
        <>
          <ellipse cx={192} cy={84} rx={17} ry={13} fill={o.snoutColor} />
          <ellipse cx={203} cy={79} rx={5} ry={3.5} fill={o.nose ?? DARK} />
          <path d="M190 92 q6 4 12 0" stroke={DARK} strokeWidth={2} fill="none" strokeLinecap="round" />
        </>
      )}
      {o.snout === 'pointy' && (
        <>
          <path d="M182 72 Q206 76 210 82 Q198 92 182 90Z" fill={o.snoutColor} />
          <circle cx={209} cy={80} r={4} fill={o.nose ?? DARK} />
        </>
      )}
      <Eye x={176} y={64} sleeping={o.sleeping} />
      <Cheek x={168} y={84} />
      {o.front}
    </g>
  );
}

function Bird({ id, top, bottom, head, wing, beak, legs = '#e2a531', extra, headExtra, sleeping, tailBack }: {
  id: string; top: string; bottom: string; head: string; wing: string; beak: ReactNode; legs?: string;
  extra?: ReactNode; headExtra?: ReactNode; sleeping?: boolean; tailBack?: ReactNode;
}) {
  const g = `g-${id}`;
  return (
    <g>
      <Grad id={g} a={top} b={bottom} />
      <Shadow w={55} />
      <path d="M100 118 v20 M120 118 v20 M100 138 h-9 M120 138 h9" stroke={legs} strokeWidth={5} strokeLinecap="round" />
      {tailBack}
      <ellipse cx={108} cy={96} rx={48} ry={34} fill={`url(#${g})`} />
      <path d="M80 72 Q108 60 140 72" stroke="#fffaf0" strokeWidth={4.5} fill="none" opacity={0.6} strokeLinecap="round" />
      <path d="M80 94 Q104 122 136 102 Q122 124 98 120 Q82 112 80 94Z" fill={wing} />
      {extra}
      <circle cx={146} cy={66} r={23} fill={head} />
      {headExtra}
      {beak}
      <Eye x={152} y={62} r={4.6} sleeping={sleeping} />
      <Cheek x={146} y={76} rx={6} />
    </g>
  );
}

export function CritterArt({ kind, sleeping = false }: { kind: AnimalId; sleeping?: boolean }) {
  switch (kind) {
    case 'svinja':
      return (
        <Quad id="svinja" sleeping={sleeping} top="#ffd8e0" bottom="#f0a1b4" leg="#e48aa0" head="#ffd3dc" belly="#e894a8"
          ear="flop" earColor="#f3a7b8" snout="pig" snoutColor="#f39fb3"
          tail={<path d="M26 84 q-16 -6 -14 -20 q2 -11 11 -5 q5 5 -2 9" stroke="#e98aa1" strokeWidth={5} fill="none" strokeLinecap="round" className="c-tail" />} />
      );
    case 'krava':
      return (
        <Quad id="krava" sleeping={sleeping} top="#ffffff" bottom="#e4e0d8" leg="#f1ede4" head="#ffffff" legLen={36}
          ear="side" earColor="#f2e9da" snout="muzzle" snoutColor="#ffc2cf" nose="#d98aa0"
          extra={<g fill="#2e2a2a"><ellipse cx={70} cy={84} rx={18} ry={13} /><ellipse cx={118} cy={102} rx={14} ry={10} /><ellipse cx={128} cy={74} rx={10} ry={8} /></g>}
          headExtra={<g><path d="M158 42 q-4 -14 6 -18 q-2 10 2 18Z" fill="#efe2bd" /><path d="M180 42 q4 -14 -4 -18 q0 10 -4 18Z" fill="#efe2bd" /><ellipse cx={166} cy={56} rx={10} ry={7} fill="#2e2a2a" /></g>}
          tail={<g className="c-tail"><path d="M28 80 Q12 100 18 124" stroke="#e4e0d8" strokeWidth={5} fill="none" strokeLinecap="round" /><ellipse cx={18} cy={128} rx={6} ry={9} fill="#2e2a2a" /></g>} />
      );
    case 'koza':
      return (
        <Quad id="koza" sleeping={sleeping} top="#efe4cf" bottom="#cfc0a2" leg="#bfae8c" head="#efe4cf" belly="#dfd0b2"
          ear="side" earColor="#d9c9aa" snout="muzzle" snoutColor="#e6d9bf" nose="#6b5a48"
          headExtra={<g><path d="M162 42 Q150 18 132 22 Q148 26 154 44Z" fill="#8a7a60" /><path d="M176 42 Q170 16 152 16 Q166 24 168 44Z" fill="#a08e70" /><path d="M188 96 q-2 14 -8 18 q-4 -10 0 -18Z" fill="#fffaf0" /></g>}
          tail={<path d="M28 72 q-12 -12 -6 -20 q6 4 10 14Z" fill="#efe4cf" className="c-tail" />} />
      );
    case 'ovca':
      return (
        <g>
          <Shadow w={88} />
          <rect x={58} y={108} width={13} height={32} rx={6} fill="#4a4050" opacity={0.75} />
          <rect x={128} y={108} width={13} height={32} rx={6} fill="#4a4050" opacity={0.75} />
          <g fill="#f7f1e6">
            {[[45, 80, 26], [72, 66, 30], [104, 62, 32], [136, 70, 28], [150, 96, 24], [40, 104, 22], [70, 110, 26], [104, 112, 28], [132, 108, 26]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
          </g>
          <g fill="#ffffff">{[[70, 58, 14], [104, 52, 16], [134, 62, 12]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>
          <path d="M40 112 Q95 136 156 112" stroke="#e1d6c4" strokeWidth={8} fill="none" opacity={0.7} />
          <rect x={40} y={108} width={13} height={34} rx={6} fill="#4a4050" />
          <rect x={110} y={108} width={13} height={34} rx={6} fill="#4a4050" />
          <ellipse cx={154} cy={60} rx={14} ry={6} transform="rotate(-20 154 60)" fill="#3e3644" />
          <ellipse cx={174} cy={74} rx={24} ry={28} fill="#4a4050" />
          <g fill="#f7f1e6"><circle cx={168} cy={46} r={12} /><circle cx={182} cy={48} r={10} /></g>
          <ellipse cx={194} cy={66} rx={13} ry={6} transform="rotate(-30 194 66)" fill="#3e3644" />
          <Eye x={182} y={68} r={5} sleeping={sleeping} />
          <ellipse cx={190} cy={88} rx={6} ry={4} fill="#ff9fb8" opacity={0.7} />
        </g>
      );
    case 'pas':
      return (
        <Quad id="pas" sleeping={sleeping} top="#d99a55" bottom="#b06f35" leg="#a8672f" head="#dba05c" belly="#f1d2a8"
          ear="flop" earColor="#7a4a26" snout="muzzle" snoutColor="#f1d2a8"
          front={<path d="M146 92 q22 10 40 0" stroke="#ff4d9a" strokeWidth={7} fill="none" strokeLinecap="round" />}
          tail={<path d="M28 80 Q8 64 12 40" stroke="#c07d3e" strokeWidth={9} fill="none" strokeLinecap="round" className="c-tail" />} />
      );
    case 'lisica':
      return (
        <Quad id="lisica" sleeping={sleeping} top="#ff8a3d" bottom="#e2621e" leg="#3a2a22" head="#ff8f44" belly="#fff3e6"
          ear="point" earColor="#e2621e" earInner="#3a2a22" snout="pointy" snoutColor="#fff3e6"
          tail={<g className="c-tail"><ellipse cx={14} cy={78} rx={34} ry={17} transform="rotate(-35 14 78)" fill="#ff8a3d" /><ellipse cx={-6} cy={58} rx={14} ry={10} transform="rotate(-35 -6 58)" fill="#fff3e6" /></g>} />
      );
    case 'macka':
      return (
        <Quad id="macka" sleeping={sleeping} top="#ffa25a" bottom="#e5772f" leg="#e5772f" head="#ffa964" belly="#ffe2c2"
          ear="point" earColor="#e5772f" earInner="#ffb3c2" snout="pointy" snoutColor="#ffe2c2" nose="#ff7a9a"
          extra={<g stroke="#d4631f" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.7}><path d="M70 62 q-4 14 2 26" /><path d="M95 58 q-4 14 2 26" /><path d="M120 62 q-4 14 2 24" /></g>}
          headExtra={<path d="M160 40 q4 -16 10 -2 q4 -14 10 0 q-10 6 -20 2Z" fill="#ff4d9a" />}
          tail={<path d="M28 82 Q2 70 10 34 Q16 22 24 30" stroke="#ef8a40" strokeWidth={9} fill="none" strokeLinecap="round" className="c-tail" />} />
      );
    case 'rakun':
      return (
        <Quad id="rakun" sleeping={sleeping} top="#9d97a6" bottom="#77718a" leg="#3a3540" head="#a39dac" belly="#d8d3dd"
          ear="point" earColor="#77718a" earInner="#3a3540" snout="pointy" snoutColor="#f1edf4"
          headExtra={<path d="M150 62 Q170 52 192 58 Q194 72 180 72 Q170 66 160 74 Q150 72 150 62Z" fill="#2e2a34" />}
          tail={<g className="c-tail"><ellipse cx={14} cy={78} rx={32} ry={14} transform="rotate(-30 14 78)" fill="#9d97a6" />{[0, 1, 2].map((i) => <ellipse key={i} cx={20 - i * 14} cy={82 - i * 8} rx={4} ry={13} transform={`rotate(-30 ${20 - i * 14} ${82 - i * 8})`} fill="#3a3540" />)}</g>} />
      );
    case 'konj':
      return (
        <g>
          <Grad id="g-konj" a="#b07a45" b="#80502a" />
          <Shadow w={92} />
          <path d="M26 80 Q4 96 14 132" stroke="#ff4d9a" strokeWidth={12} fill="none" strokeLinecap="round" className="c-tail" />
          <rect x={58} y={104} width={14} height={38} rx={6} fill="#6b4422" opacity={0.75} />
          <rect x={128} y={104} width={14} height={38} rx={6} fill="#6b4422" opacity={0.75} />
          <ellipse cx={95} cy={90} rx={70} ry={32} fill="url(#g-konj)" />
          <path d="M45 66 Q95 52 148 68" stroke="#fff6dc" strokeWidth={5} fill="none" opacity={0.45} strokeLinecap="round" />
          <rect x={40} y={104} width={14} height={40} rx={6} fill="#6b4422" />
          <rect x={110} y={104} width={14} height={40} rx={6} fill="#6b4422" />
          <path d="M140 76 Q150 40 172 26 L190 40 Q172 60 166 90Z" fill="#a06a3a" />
          <path d="M146 72 Q152 38 172 24 Q160 44 158 72Z" fill="#ff4d9a" />
          <ellipse cx={186} cy={46} rx={18} ry={30} transform="rotate(50 186 46)" fill="#b07a45" />
          <ellipse cx={206} cy={58} rx={12} ry={10} fill="#d9a77a" />
          <circle cx={211} cy={56} r={2.5} fill={DARK} />
          <path d="M174 22 l2 -16 l8 14Z" fill="#80502a" />
          <path d="M186 30 l-4 34" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.85} />
          <Eye x={184} y={40} r={5} sleeping={sleeping} />
          <Cheek x={194} y={52} rx={6} />
        </g>
      );
    case 'koka':
      return (
        <Bird id="koka" sleeping={sleeping} top="#ffffff" bottom="#e9dfcb" head="#ffffff" wing="#e0d2b8"
          tailBack={<path d="M66 92 Q48 60 66 52 Q70 70 78 80Z" fill="#e6dac3" />}
          headExtra={<path d="M134 46 q4 -12 11 -3 q4 -12 11 -1 q7 -7 9 5 q-15 4 -31 -1Z" fill="#e0453a" />}
          beak={<g><path d="M166 64 l15 4 l-15 6Z" fill="#f0a830" /><path d="M162 76 q7 11 -2 15 q-7 -4 2 -15Z" fill="#e0453a" /></g>} />
      );
    case 'patka':
      return (
        <Bird id="patka" sleeping={sleeping} top="#ffe066" bottom="#f4b92b" head="#ffe066" wing="#f2c13a" legs="#ff8a3d"
          tailBack={<path d="M64 88 Q52 72 62 66 Q68 78 76 84Z" fill="#f4c13a" />}
          beak={<path d="M164 64 Q186 62 188 70 Q178 78 164 74Z" fill="#ff8a3d" />} />
      );
    case 'curka':
      return (
        <Bird id="curka" sleeping={sleeping} top="#9a6338" bottom="#6e4222" head="#a9d8ee" wing="#7a4a28"
          tailBack={<g>{['#e0453a', '#ff8a3d', '#ffd23f', '#ff8a3d', '#e0453a'].map((c, i) => <ellipse key={i} cx={88} cy={70} rx={12} ry={44} transform={`rotate(${-60 + i * 30} 88 100)`} fill={c} />)}</g>}
          beak={<g><path d="M166 64 l12 4 l-12 5Z" fill="#ffd23f" /><path d="M164 70 q8 14 0 20 q-6 -8 0 -20Z" fill="#e0453a" /></g>} />
      );
    case 'sova':
      return (
        <g>
          <Grad id="g-sova" a="#a07a5e" b="#6e523e" />
          <Shadow w={48} />
          <ellipse cx={110} cy={92} rx={44} ry={52} fill="url(#g-sova)" />
          <ellipse cx={110} cy={104} rx={28} ry={34} fill="#e4cfae" />
          {[0, 1, 2].map((i) => <path key={i} d={`M${96 + i * 10} ${96 + (i % 2) * 8} q4 4 8 0`} stroke="#b0906f" strokeWidth={2.5} fill="none" />)}
          <path d="M74 52 L82 28 L96 46Z M146 52 L138 28 L124 46Z" fill="#6e523e" />
          <circle cx={94} cy={66} r={16} fill="#fff6e0" /><circle cx={126} cy={66} r={16} fill="#fff6e0" />
          <Eye x={94} y={66} r={8} sleeping={sleeping} /><Eye x={126} y={66} r={8} sleeping={sleeping} />
          <path d="M106 78 l4 10 l4 -10Z" fill="#f0a830" />
          <path d="M98 142 v-6 M106 142 v-6 M114 142 v-6 M122 142 v-6" stroke="#f0a830" strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    case 'zec':
      return (
        <g>
          <Grad id="g-zec" a="#d9d2e2" b="#a99fb8" />
          <Shadow w={56} />
          <circle cx={66} cy={112} r={12} fill="#ffffff" />
          <ellipse cx={100} cy={108} rx={44} ry={34} fill="url(#g-zec)" />
          <ellipse cx={130} cy={136} rx={16} ry={7} fill="#c3bad0" />
          <ellipse cx={136} cy={30} rx={9} ry={34} transform="rotate(-12 136 30)" fill="#c9c0d6" />
          <ellipse cx={136} cy={32} rx={4} ry={24} transform="rotate(-12 136 32)" fill="#ffb3c7" />
          <circle cx={140} cy={78} r={26} fill="#d6cfe0" />
          <ellipse cx={154} cy={30} rx={9} ry={34} transform="rotate(10 154 30)" fill="#d6cfe0" />
          <ellipse cx={154} cy={32} rx={4} ry={24} transform="rotate(10 154 32)" fill="#ffb3c7" />
          <ellipse cx={164} cy={84} rx={6} ry={5} fill="#ff9fb8" />
          <Eye x={148} y={72} r={5} sleeping={sleeping} />
          <Cheek x={142} y={88} rx={6} />
        </g>
      );
    case 'jez':
      return (
        <g>
          <Shadow w={64} />
          <path d="M96 140 v-8 M122 140 v-8" stroke="#6b4a32" strokeWidth={6} strokeLinecap="round" />
          <g fill="#6b4a32">{Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (0.15 + i * 0.075); const x = 100 - Math.cos(a) * 56; const y = 124 - Math.sin(a) * 50; return <path key={i} d={`M${x - 8} ${y + 6} L${100 - Math.cos(a) * 74} ${124 - Math.sin(a) * 68} L${x + 8} ${y + 2}Z`} />; })}</g>
          <ellipse cx={100} cy={112} rx={58} ry={32} fill="#7a5638" />
          <path d="M140 96 Q176 104 186 116 Q172 132 146 130Z" fill="#f1d6b4" />
          <circle cx={187} cy={116} r={5} fill={DARK} />
          <Eye x={160} y={108} r={4.5} sleeping={sleeping} />
          <Cheek x={156} y={120} rx={5} />
        </g>
      );
    case 'majmun':
      return (
        <g>
          <Grad id="g-majmun" a="#9a6a44" b="#6e4628" />
          <Shadow w={52} />
          <path d="M70 120 Q30 120 34 86 Q38 66 54 76" stroke="#7a5030" strokeWidth={8} fill="none" strokeLinecap="round" className="c-tail" />
          <ellipse cx={100} cy={112} rx={34} ry={30} fill="url(#g-majmun)" />
          <ellipse cx={100} cy={118} rx={20} ry={18} fill="#e8c39e" />
          <circle cx={74} cy={64} r={13} fill="#7a5030" /><circle cx={74} cy={64} r={7} fill="#e8c39e" />
          <circle cx={126} cy={64} r={13} fill="#7a5030" /><circle cx={126} cy={64} r={7} fill="#e8c39e" />
          <circle cx={100} cy={64} r={30} fill="#8a5a36" />
          <path d="M100 44 q-6 -14 4 -16 q-2 8 4 14Z" fill="#4de1ff" />
          <ellipse cx={100} cy={72} rx={22} ry={18} fill="#e8c39e" />
          <Eye x={91} y={64} r={4.5} sleeping={sleeping} /><Eye x={109} y={64} r={4.5} sleeping={sleeping} />
          <path d="M94 80 q6 5 12 0" stroke={DARK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
          <path d="M84 140 h10 M106 140 h10" stroke="#6e4628" strokeWidth={8} strokeLinecap="round" />
        </g>
      );
  }
}

/** Samostalna slika životinje (za kartice, onboarding, početnu). */
export function CritterPortrait({ kind, size = 80, sleeping = false, label, overlay }: {
  kind: AnimalId; size?: number; sleeping?: boolean; label?: string; overlay?: ReactNode;
}) {
  return (
    <svg width={size} height={(size * 164) / 266} viewBox="-34 -14 266 164" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <CritterArt kind={kind} sleeping={sleeping} />
      {overlay}
    </svg>
  );
}
