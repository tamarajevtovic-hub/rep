import type { SpriteDef } from './animals';

export interface DecorItem extends SpriteDef {
  id: string;
  price: number;
  en: string;
  /** svetli noću */
  glow?: boolean;
  /** veličina na livadi u odnosu na ostale ukrase */
  scale?: number;
}

const K = '#3A3142';

export const DECOR: DecorItem[] = [
  {
    id: 'cvece', label: 'Cveće', en: 'Flowers', price: 5,
    rows: ['.P...R.', 'PYP.RYR', '.P...R.', '.G.G.G.', '..GGG..'],
    pal: { P: '#FF4D9A', Y: '#FFD23F', R: '#4DE1FF', G: '#3E8E41' },
  },
  {
    id: 'pecurka', label: 'Pečurka', en: 'Mushroom', price: 6,
    rows: ['.RRRR.', 'RWRRWR', 'RRRRRR', '..WW..', '..WW..'],
    pal: { R: '#E0453A', W: '#FFFFFF' },
  },
  {
    id: 'zbun', label: 'Žbun', en: 'Bush', price: 8,
    rows: ['...GGGG...', '.GGGLGGGG.', 'GGLGGGGLGG', 'GGGGGGGGGG', '.GGGGGGGG.'],
    pal: { G: '#2F7A3A', L: '#5DBB63' },
  },
  {
    id: 'fenjer', label: 'Fenjer', en: 'Lantern', price: 15, glow: true,
    rows: ['..KK..', '.KKKK.', '.KYYK.', '.KYYK.', '.KKKK.', '..KK..', '..KK..', '..KK..', '.KKKK.'],
    pal: { K, Y: '#FFD23F' },
  },
  {
    id: 'drvo', label: 'Drvo', en: 'Tree', price: 20, scale: 1.7,
    rows: [
      '....GGGG....', '..GGGGGGGG..', '.GGGLGGGGGG.', 'GGGGGGGLGGGG', 'GGLGGGGGGGGG', 'GGGGGGGGGLGG',
      '.GGGGLGGGGG.', '..GGGGGGGG..', '.....BB.....', '.....BB.....', '.....BB.....', '....BBBB....',
    ],
    pal: { G: '#2F7A3A', L: '#5DBB63', B: '#6B4226' },
  },
  {
    id: 'bara', label: 'Bara', en: 'Pond', price: 25, scale: 1.3,
    rows: ['....CCCCCCCC....', '..CCCWCCCCCCCC..', '.CCCCCCCCCWCCCC.', '..CCCCCCCCCCCC..', '....CCCCCCCC....'],
    pal: { C: '#4DA6E0', W: '#BFE6FF' },
  },
  {
    id: 'basta', label: 'Bašta', en: 'Veggie patch', price: 30,
    rows: ['.G..G..G..G...', 'GOGGOGGOGGOG..', 'BBBBBBBBBBBBBB', 'BDBBDBBDBBDBBB', 'BBBBBBBBBBBBBB'],
    pal: { G: '#3E8E41', O: '#FF8A3D', B: '#6B4226', D: '#4A2E18' },
  },
  {
    id: 'zastava', label: 'Zastava „bez kaveza“', en: '“No cages” flag', price: 30,
    rows: ['K...........', 'KPPPPPPPPPP.', 'KPKPKPKPKPP.', 'KPKPKPKPKPP.', 'KPKPPPKPKPP.', 'KPKPKPKPKPP.', 'KPPPPPPPPPP.', 'K...........', 'K...........', 'K...........', 'K...........'],
    pal: { K, P: '#FF4D9A' },
  },
  {
    id: 'kucica', label: 'Kućica', en: 'Little house', price: 40, scale: 1.2,
    rows: [
      '.....RR.....', '....RRRR....', '...RRRRRR...', '..RRRRRRRR..', '.RRRRRRRRRR.', 'RRRRRRRRRRRR',
      '.WWWWWWWWWW.', '.WWKKWWYYWW.', '.WWKKWWYYWW.', '.WWKKWWWWWW.', '.WWKKWWWWWW.',
    ],
    pal: { R: '#FF4D9A', W: '#F4EEE6', K, Y: '#FFD23F' },
  },
  {
    id: 'disko', label: 'Disko kugla', en: 'Disco ball', price: 50, glow: true,
    rows: ['...KK...', '...KK...', '..SSSS..', '.SWSSWS.', '.SSWSSS.', '.SWSSWS.', '..SSSS..'],
    pal: { K, S: '#C9BFD0', W: '#FFFFFF' },
  },
  {
    id: 'stala', label: 'Štala', en: 'Barn', price: 60, scale: 1.4,
    rows: [
      '.......RR.......', '......RRRR......', '.....RRRRRR.....', '....RRRRRRRR....', '...RRRRRRRRRR...',
      '..RRRRRWWRRRRR..', '.RRRRRRWWRRRRRR.', 'RRRRRRRRRRRRRRRR', '.RRRWWWWWWWWRRR.', '.RRRWKWWWWKWRRR.',
      '.RRRWWKWWKWWRRR.', '.RRRWWWKKWWWRRR.', '.RRRWWKWWKWWRRR.',
    ],
    pal: { R: '#C0392B', W: '#F4EEE6', K: '#6B4226' },
  },
];

export function decorById(id: string): DecorItem | undefined {
  return DECOR.find((d) => d.id === id);
}
