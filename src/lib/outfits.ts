export type Slot = 'head' | 'face' | 'neck';

export interface Outfit {
  id: string;
  slot: Slot;
  price: number;
  label: string;
  en: string;
}

export const OUTFITS: Outfit[] = [
  { id: 'kapa', slot: 'head', price: 20, label: 'Zimska kapa', en: 'Winter hat' },
  { id: 'kruna', slot: 'head', price: 40, label: 'Krunica', en: 'Crown' },
  { id: 'masna', slot: 'head', price: 15, label: 'Mašna', en: 'Bow' },
  { id: 'slusalice', slot: 'head', price: 30, label: 'Slušalice', en: 'Headphones' },
  { id: 'naocare', slot: 'face', price: 25, label: 'Naočare za sunce', en: 'Sunglasses' },
  { id: 'neon', slot: 'face', price: 25, label: 'Neon naočare', en: 'Neon shades' },
  { id: 'ogrlica', slot: 'neck', price: 15, label: 'Ogrlica sa bodljama', en: 'Spiked collar' },
  { id: 'leptir', slot: 'neck', price: 20, label: 'Leptir mašna', en: 'Bow tie' },
];

export type Wearing = Partial<Record<Slot, string>>;

export function outfitById(id: string): Outfit | undefined {
  return OUTFITS.find((o) => o.id === id);
}
