// Podešavanja za Supabase (ekipa i zajedničko svetilište).
// "anon" ključ je javan po dizajnu: podatke štite pravila pristupa u supabase/schema.sql.
// Dok su prazni, ekipa je isključena i aplikacija radi samo lokalno.
// (Promenljive VITE_SUPABASE_* služe samo za testiranje.)
export const CLOUD = {
  url: import.meta.env.VITE_SUPABASE_URL || '',
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
};
