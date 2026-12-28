English: [README.md](README.md)

# Mahjong Shqiptar

Mahjong solitaire PWA me temë shqiptare, nivele të gjeneruara proceduralisht (të garantuara të zgjidhshme), dhe sinkronizim cloud përmes Clerk + Supabase.

## Karakteristikat

- UI në shqip (`next-intl`)
- 4 nivele vështirësie: Fillestar, Normal, Vështirë, Shumë vështirë
- Pikë për çdo nivel të përfunduar
- Lojë si mysafir (IndexedDB) ose me llogari (leaderboard + cloud)
- PWA offline — loja funksionon pa internet; sinkronizimi kur ktheheni online
- Mobile-first me pllaka 3D (CSS)

## Clerk (CLI)

Projekti lidhet me aplikacionin Clerk `app_3Efe7EODyTJXsEWUEOrARgoTTHy`.

```bash
npm install -g clerk
clerk auth login
clerk init --app app_3Efe7EODyTJXsEWUEOrARgoTTHy -y
clerk env pull
clerk doctor
```

Pas `clerk env pull`, rinisni dev server-in. Hyrja/regjistrimi shfaqen në header (djathtas).

## Zhvillim lokal

```bash
npm install
cp .env.example .env.local
# Plotësoni çelësat Supabase; për Clerk përdorni clerk env pull
npm run dev
```

Hapni [http://localhost:3000/sq](http://localhost:3000/sq).

## Supabase

Ekzekutoni migrimin në Supabase SQL Editor:

`supabase/migrations/001_initial.sql`

## Deploy në Vercel

1. Lidhni repozitorin me Vercel
2. Shtoni variablat e mjedisit nga `.env.example`
3. Në Clerk: shtoni domenin Vercel si allowed origin
4. Në Supabase: përdorni URL dhe service role key në Vercel

## Teste

```bash
npm test
```

Gjeneratori verifikon që çdo nivel prodhohet me sukses (ndërtim i kundërt me çifte të garantuara).
