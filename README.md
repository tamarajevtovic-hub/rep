# REP

Mobilna aplikacija (PWA) za planiranje i logovanje treninga, u pixel punk stilu.
Treniraš, skupljaš ključeve i spašavaš životinje u svoje svetilište. Saputnik te drsko zeza kad zabušavaš.

Radni naziv: **REP** (rep životinje + rep u teretani). Nije konačno.

## Šta radi (prva verzija)

- **Onboarding:** ime, saputnik, režim („Napravi mi plan“ ili „Imam svoj plan“), ciljevi, mesto, oprema (teretana = sva oprema), šta te muči, mesečni plan treninga.
- **Plan:** nedeljni i mesečni prikaz. U mesečnom tapneš dan i dodaš snagu, trčanje, basket ili trening sa trenerom; boje pokazuju vrstu, a popunjen kvadrat odrađen trening.
- **Basket:** vrsta (trening, utakmica, napolju sa ekipom) i trajanje; računa se u plan i daje ključ.
- **Logovanje:** snaga (vežbe, serije, ponavljanja, kilaža), trčanje (km, minuti, tempo), brzi log, beleške.
- **Predlozi treninga** po pravilima, bez plaćenog AI: šabloni po cilju, mestu i opremi; zamene vežbi zbog problema (koleno, rame, leđa, kukovi, kor, držanje); postepeno povećanje kilaže; trčanje +~10%.
- **AI most (besplatno):** „Kopiraj za AI“ napravi tekst za Claude ili ChatGPT; odgovor se nalepi nazad i postaje plan u kalendaru, uz pregled pre ubacivanja.
- **Motivacija:** ključ za svaki odrađen dan, 4 ključa = spašena životinja, ispunjen mesečni plan = retka životinja; saputnik sa nivoima; svetilište koje cveta ili drema, bez kazni.
- **Utočište:** poseban, mekan svet (topla livada na ivici stare šume), preko celog ekrana. Prati doba dana (dan, sumrak, noć sa svicima) i godišnje doba (sneg, lišće, cveće); kad se zabušava pada kiša, kad se trenira izađe duga. 16 životinja sa pričama, koje šetaju, reaguju na dodir i same nešto rade (patka pliva u bari, koza se penje na štalu, mačka drema na krovu, sova noću sedi na drvetu). Hranjenje jednom dnevno, ukrasi i odeća za saputnika za semenke, animacija spašavanja iz kaveza.
- **Telesne mere** (opciono) i **rezervna kopija** podataka (JSON).
- **Izvoz treninga i telesnih mera** za poslednjih 30 dana: tabela (CSV, za Excel ili Google Sheets) ili tekst za trenera i poruke. Na telefonu se otvara meni za deljenje.
- **Srpski i engleski:** jezik se bira po jeziku telefona, a menja se u onboardingu ili u „Ja“. Prevodi su u `src/lib/i18n.ts`; vežbe se čuvaju pod srpskim nazivom, pa istorija ostaje ista kad se jezik promeni.

Podaci se čuvaju na telefonu (localStorage). **Ekipa** (prijava kodom iz mejla, jedna ekipa po osobi, zajedničko svetilište sa životinjama svih članova, feed treninga i bockanje) radi preko besplatnog Supabase-a: vidi [SUPABASE.md](SUPABASE.md). Dok `src/lib/cloudConfig.ts` nema ključeve, ekipa je isključena.

> Kod bola ili povrede javi se lekaru ili fizioterapeutu. REP samo prilagođava vežbe i ne zamenjuje stručnjaka.

## Pokretanje

```bash
npm install
npm run dev      # razvoj
npm test         # testovi pravila, AI formata i igre
npm run build    # produkcija u dist/
```

## Objavljivanje

Na svaki push na `main`, GitHub Actions pokrene testove i objavi aplikaciju na GitHub Pages.
Jednom treba uključiti: **Settings → Pages → Source: GitHub Actions**.
Na telefonu otvori link i izaberi „Dodaj na početni ekran“.

## Struktura

- `src/lib/` – logika: tipovi, vežbe, predlozi (`recommend.ts`), AI most (`aiBridge.ts`), igra (`game.ts`), životinje (`animals.ts`), čuvanje (`store.tsx`)
- `src/screens/` – ekrani: Onboarding, Početna, Plan, Trening, Svetilište, Ja
- `src/components/cozy/` – utočište: životinje, ukrasi, odeća i scena
- `src/components/ui.tsx` – portreti životinja, čipovi, ikone
