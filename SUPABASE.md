# Podešavanje Supabase-a (ekipa i zajedničko svetilište)

Supabase je besplatan server na kom se sastaju podaci ekipe. Podešava se jednom.

## 1. Nalog i projekat

1. Otvori https://supabase.com i klikni **Start your project**. Prijavi se preko GitHub-a (najlakše).
2. Klikni **New project**:
   - **Name:** `rep`
   - **Database Password:** klikni **Generate a password** (ne treba ti kasnije, ali je sačuvaj negde)
   - **Region:** `Central EU (Frankfurt)`
   - Plan: **Free**
3. Klikni **Create new project** i sačekaj minut-dva.

## 2. Baza

1. U levom meniju: **SQL Editor** → **New query**.
2. Otvori fajl [`supabase/schema.sql`](supabase/schema.sql), kopiraj **ceo** tekst i nalepi ga.
3. Klikni **Run**. Treba da piše „Success. No rows returned“.

## 3. Mejl sa kodom

Aplikacija se prijavljuje kodom iz mejla (link ne radi u aplikaciji na iPhone početnom ekranu).

1. Levi meni: **Authentication** → **Emails** (ili **Email Templates**).
2. Otvori šablon **Magic Link** i zameni sadržaj sa:
   ```html
   <h2>Tvoj REP kod</h2>
   <p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
   <p>Upiši ga u aplikaciju. Your REP sign-in code.</p>
   ```
   Klikni **Save**.
3. Isto uradi za šablon **Confirm signup** (njega dobija neko ko se prijavljuje prvi put).
4. **Authentication** → **URL Configuration** → **Site URL:** `https://tamarajevtovic-hub.github.io/rep/` → **Save**.

## 4. Ključevi za aplikaciju

1. Levi meni: **Project Settings** (zupčanik) → **API** (ili **Data API** / **API Keys**).
2. Kopiraj:
   - **Project URL** (izgleda kao `https://abcdefgh.supabase.co`)
   - **anon public** ključ (ili **Publishable key**, počinje sa `sb_publishable_`)
3. Ta dva podatka se upisuju u [`src/lib/cloudConfig.ts`](src/lib/cloudConfig.ts).
   Javni su po dizajnu: podatke štite pravila pristupa u bazi. **Nikad** ne kopiraj `service_role` / `secret` ključ.

## Dobro je znati

- **Ograničenje mejlova:** besplatni Supabase šalje svega nekoliko mejlova na sat. Ako kod ne stigne, sačekaj sat vremena. Prijava se pamti, pa se ovo retko dešava. Za više korisnika može se kasnije podesiti besplatan servis za mejlove (npr. Resend).
- **Pauza:** besplatan projekat se pauzira posle 7 dana bez ikakve upotrebe. Tada ga u Supabase-u samo pokreneš ponovo (**Restore**).
- **Šta ekipa vidi:** ime, saputnika, spašene životinje i treninge iz poslednjih 30 dana. Telesne mere se ne šalju na server.
