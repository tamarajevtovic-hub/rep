export interface DecorItem {
  id: string;
  label: string;
  price: number;
  en: string;
  /** svetli noću */
  glow?: boolean;
  /** veličina na livadi u odnosu na ostale ukrase */
  scale?: number;
}

export const DECOR: DecorItem[] = [
  {
    id: 'cvece', label: 'Cveće', en: 'Flowers', price: 5,
  },
  {
    id: 'pecurka', label: 'Pečurka', en: 'Mushroom', price: 6,
  },
  {
    id: 'zbun', label: 'Žbun', en: 'Bush', price: 8,
  },
  {
    id: 'fenjer', label: 'Fenjer', en: 'Lantern', price: 15, glow: true,
  },
  {
    id: 'drvo', label: 'Drvo', en: 'Tree', price: 20, scale: 1.7,
  },
  {
    id: 'bara', label: 'Bara', en: 'Pond', price: 25, scale: 1.3,
  },
  {
    id: 'basta', label: 'Bašta', en: 'Veggie patch', price: 30,
  },
  {
    id: 'zastava', label: 'Zastava „bez kaveza“', en: '“No cages” flag', price: 30,
  },
  {
    id: 'kucica', label: 'Kućica', en: 'Little house', price: 40, scale: 1.2,
  },
  {
    id: 'disko', label: 'Disko kugla', en: 'Disco ball', price: 50, glow: true,
  },
  {
    id: 'stala', label: 'Štala', en: 'Barn', price: 60, scale: 1.4,
  },
];

export function decorById(id: string): DecorItem | undefined {
  return DECOR.find((d) => d.id === id);
}
