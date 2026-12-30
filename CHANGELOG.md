# Changelog

Všetky podstatné zmeny sú zaznamenané v tomto súbore.

Formát je inšpirovaný [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [Unreleased]

### Pridané

- **Dependabot pripravuje aktualizácie knižníc** — `.github/dependabot.yml`: menšie verzie raz týždenne v jednom PR, veľké zvlášť. Nič sa nezlučuje samo.
- **Komplexný prehľad** — nová obrazovka `src/app/complex-overview/page.tsx` s analytickým pohľadom na náklady za **všetky** spoločnosti (ignoruje vyberač spoločnosti). Obsahuje KPI karty, mesačný trend nákladov/nadlimitov, stacked graf nákladov po spoločnostiach po mesiacoch a podiel spoločností na celkových nákladoch (donut + tabuľka s % z celku). Účel: vyjednávanie množstevných zliav a prehľad podielu firiem. **Bez** blokov „Opakovaní prekračovatelia" a „Detail po strediskách".
- **`src/app/api/complex-overview/route.ts`** — agregačné API cez všetky spoločnosti (rok + rozsah mesiacov); prístup len pre Správcu alebo používateľa s príznakom `complexOverview`.
- **Príznak `complexOverview` na používateľovi** (`src/models/User.ts`) — riadi prístup ku Komplexnému prehľadu; Správca ho má vždy. Nastaviteľný cez checkbox v správe používateľov (pozvánka aj editácia).
- **`src/components/PeriodPicker.tsx`** — nový popover vyberač obdobia v hlavičke: navigácia rokov (len roky s dátami), výber rozsahu mesiacov (1. klik začiatok, 2. klik koniec), „Aktuálny mesiac" a „Hotovo" (zmena sa aplikuje až po potvrdení).
- **Znovu odoslať žiadosť o aktiváciu** — v správe používateľov pribudla ikona (pri čakajúcich účtoch) na opätovné odoslanie pozvánky s novým tokenom (`POST /api/admin/users/[id]/resend`).

### Zmenené

- **Bezpečnostná aktualizácia knižnice na Excel** — `xlsx` 0.18.5 → 0.20.3. Autor nové verzie vydáva iba na `cdn.sheetjs.com`, nie v npm, preto je v `package.json` priama adresa. Import osôb ani export sa nemenia, pribudol test oboch.
- **Bezpečnostná aktualizácia testovacích nástrojov** — `vitest` a `@vitest/coverage-v8` 1.6.1 → 4.1.12, `vite` 5.4.21 → 7.3.8 (po novom priamo v `package.json`), `tinypool` odpadol. Knižnice, s ktorými aplikácia beží, sa nemenia. `vitest` 5 vyžaduje typy Node.js 22, projekt používa 20. `package-lock.json` je opäť úplný, `npm ci` prejde.
- **Mongoose 9 a ovládač MongoDB 7.9** (z 8.24 a 6.20) — bezpečnostná aktualizácia ovládača. Kód upravený iba tam, kde to nová verzia vyžaduje: párovanie čísla nastavuje `updatePipeline: true` a namiesto zastaranej voľby `new: true` sa používa `returnDocument: "after"`. Minimálna verzia Node.js je 20.19.
- **Menšie aktualizácie knižníc** v jednom PR namiesto deviatich: `jose`, `dayjs`, `autoprefixer`, `postcss`, `nanoid`, `source-map-js`, `cross-spawn`, `js-yaml`, `brace-expansion`, `postcss-selector-parser`, `browserslist`, `baseline-browser-mapping`. Bez zmeny správania.
- **Jednotné kontroly oprávnení v API** — nový `src/lib/access.ts` (`requireUser`, `requireAdmin`, `requireCompanyScope`). Zápisy (spoločnosti, osoby, číselníky, import, párovanie čísel) smie iba Správca. Prehľady a výpisy vracajú bežnému používateľovi iba údaje jeho pridelených spoločností. Správcovi sa nič nemení. Tlačidlá Spárovať a Upraviť v mesačnom detaile Osobné vidí iba Správca, rovnako ako v hlavnom prehľade.
- **Next.js 15.5.31** (predtým 14.2.5) — verzia 14 už nedostáva bezpečnostné opravy. Kód upravený podľa novej verzie: `params` a `cookies()` sa čítajú asynchrónne, stránky s mesiacom v adrese používajú `useParams()`, `serverExternalPackages` v `next.config.js`. Správanie aplikácie sa nemení.
- **`src/components/Sidebar.tsx`** — voľbu „Všetky spoločnosti" vo vyberači vidí už len Správca (mýlila bežných používateľov). Pridaná položka menu „Komplexný prehľad" (pre Správcu alebo používateľa s príznakom). Prepínač šablón prerobený na riadok „Šablóna · {názov}" s farebným štvorčekom a rozbaľovacím menu (namiesto štyroch farebných bodiek).
- **`src/contexts/CompanyContext.tsx`** — bežnému používateľovi sa vždy vyberie konkrétna firma (nikdy nezostane na implicitnom „všetky"); výber je role-aware a počká na načítanie auth.
- **`/api/auth/me`, `AuthContext`, `/api/admin/users`** — doplnené pole `complexOverview`.
- **`src/contexts/PeriodContext.tsx`** — doplnené `setPeriod()`, `latestYear`, `latestMonth` pre nový vyberač obdobia.
- **`src/components/AppHeader.tsx`** — staré tri rozbaľovačky obdobia nahradené komponentom `PeriodPicker`; odstránené nefunkčné tlačidlo „Export" (export do Excelu je na obrazovke Osobné).

### Odstránené

- Nepoužívané legacy stránky so slovenskými routami (neboli v menu, duplikovali anglické ekvivalenty): `/analyzy` (≈ `/overview`), `/spolocnost` + `/spolocnost/[month]`, `/osoby` (≈ `/people`), `/report` + `/report/[month]` (≈ `/personal`).
- Stray súbor `jose-6.2.3.tgz` z roota repozitára (balík sa ťahá z npm registry).

### Opravené

- **„Chyba servera." pri prihlásení po výpadku databázy** — keď MongoDB cluster nebol dostupný (napr. uspatý v Atlase pre neaktivitu), prihlásenie skončilo hláškou „Chyba servera." a v logoch bolo `querySrv ENOTFOUND`. `connectDB()` si neúspešné pripojenie uložil do cache, takže bežiaca inštancia vracala tú istú chybu aj po obnovení databázy, až kým sa nereštartovala. Neúspešný pokus sa už neukladá a ďalšia požiadavka sa pripojí nanovo (`src/lib/mongodb.ts`, test `src/__tests__/lib/mongodb.test.ts`). Uspatý cluster treba v Atlase naďalej obnoviť ručne.
- **`package-lock.json` je opäť verzovaný** — pôvodný lockfile mal poškodený vnorený záznam `@unrs/resolver-binding-openharmony-arm64` (chýbajúca verzia, transitívne cez `eslint-import-resolver-typescript`), kvôli čomu `npm ci` padal na „Invalid Version" a lockfile sa preto ignoroval. Lockfile bol pregenerovaný od nuly (čistý, `npm ci` prechádza) a odstránený zo `.gitignore` → reprodukovateľné inštalácie.
- **Testy a Node verzia** — aktualizované zastarané testy `setup.test.ts` a `verify.test.ts` (podľa zakázaného manuálneho setupu a nového POST verify flowu); `npm run test:run` je opäť zelený (30/30). Pridané `engines` (Node ≥18.18) v `package.json` a `.nvmrc` (Node 20).
- **Správa používateľov — orezaný stĺpec akcií** — rozšírený layout stránky (`max-w-6xl`), pridaná hlavička „Akcie", zabránené zalamovaniu; ikony (znovu odoslať / upraviť / zmazať) sú vždy viditeľné. Ikona úpravy zmenená na ceruzku.
- **„Čísiel celkom" = unikátny počet telefónnych čísel** — KPI sa predtým počítalo ako súčet po mesiacoch, takže za viacmesačné obdobie to isté číslo počítalo viackrát (napr. ~5× za 5 mesiacov). Teraz sa počíta `distinct` telefónnych čísel za obdobie — v Prehľade aj v Komplexnom prehľade (vrátane stĺpca „Čísiel" po spoločnostiach).
- **Magic-link „odkaz vypršal" hneď po doručení** — poštové skenery (napr. Microsoft Safe Links) prednačítavali odkaz cez GET a tým spotrebovali jednorazový token ešte pred kliknutím používateľa. E-mailový odkaz teraz vedie na potvrdzovaciu stránku `/auth/verify`, kde sa token spotrebuje až po kliknutí na „Prihlásiť sa" (POST). GET na `/api/auth/verify` už token nezneplatňuje, len presmeruje (spätná kompatibilita pre staré odkazy). Odstránený duplicitný Mongoose index na `Person.serviceIdentification`.

---

## [2026-06-21] — Preloader, SignalBars, kontrast grafov

### Pridané

- **`src/components/SignalBars.tsx`** — animovaná CSS komponenta (5 stĺpcov rastúcej výšky, staggered delay, farba z `--accent`); veľkosti `sm` / `md` / `lg`
- **`src/components/Preloader.tsx`** — full-screen overlay pri prvom načítaní, fade-out po 700 ms, unmount po 1 100 ms; používa `SignalBars size="lg"`

### Zmenené

- **`src/app/layout.tsx`** — `<Preloader />` vložený do root layoutu (pred `<AppShell>`)
- Všetky inline loading stavy `Načítavam…` nahradené komponentou `<SignalBars>` v 11 súboroch:
  `fees/[month]`, `spolocnost/[month]`, `services/[month]`, `companies`, `people`, `overview`, `osoby`, `personal/[month]`, `analyzy`, `report/[month]`, `AppHeader`
- **`src/app/overview/page.tsx`** — druhá séria grafov (Firemné €): farba zmenená z `#f59e0b` (amber) na `#7c3500` (burnt orange) pre vyšší kontrast voči `--accent`
- **`src/app/analyzy/page.tsx`** — rovnaká zmena farby `#f59e0b` → `#7c3500` pre sériu „Firemné (€)"

---

## [2026-06-20] — Mobilná responzivita

### Pridané

- **`AppShell`** — hamburger tlačidlo v mobilnej hornej lište, slide-in sidebar s backdrop overlay (Tailwind `fixed`/`translate-x` pattern, `lg:static`)
- **`Sidebar`** — nový `onNavigate?: () => void` prop; sidebar sa automaticky zavrie po kliknutí na odkaz v mobilnom zobrazení

### Zmenené

- **`src/components/AppShell.tsx`** — kompletný rewrite: `useState` pre `sidebarOpen`, backdrop `div` s `onClick` na zavretie, mobilná top bar s `Menu` ikonou (Lucide), `<main>` s `p-4 sm:p-6`
- **`src/components/Sidebar.tsx`** — pridaný `SidebarProps` interface, `w-64 h-full` na `<aside>`, `onClick={onNavigate}` na všetkých nav linkoch vrátane admin sekcie
- **`src/app/personal/page.tsx`**
  - filter riadok: summary div `ml-auto` → `w-full sm:w-auto sm:ml-auto flex-wrap` (wrappuje na mobile)
  - export tlačidlo: `ml-auto` → `sm:ml-auto`
  - tabuľka výpisov: wrapper `overflow-x-auto`, `<table>` dostala `min-w-[640px]`
- **`src/app/admin/users/page.tsx`**
  - header: `flex items-center justify-between` → `flex flex-wrap items-start justify-between gap-3`, tlačidlá `flex-shrink-0`
  - tabuľka používateľov: wrapper `overflow-x-auto`, `<table>` dostala `min-w-[600px]`
- **`src/app/fees/page.tsx`** — pie chart sekcia "Top firemné služby":
  - `flex items-center gap-3` → `flex flex-col sm:flex-row items-center gap-4`
  - `<ResponsiveContainer width="50%">` zabalený do `<div className="w-full sm:w-[40%] flex-shrink-0">`, `width` zmenený na `"100%"`
  - legenda `flex-1` dostala navyše `w-full`
- **`src/app/overview/page.tsx`** — rovnaký pie chart fix pre sekciu "Štruktúra firemných poplatkov" (identický pattern ako `fees/page.tsx`); tabuľka "Detail po strediskách" dostala `overflow-x-auto` wrapper a `min-w-[500px]`

---

## [2026-06-19] — Opravy autentifikácie a výberu spoločnosti

### Opravené

- Prihlásený používateľ sa po kliknutí na magic link nepresmeruje na landing page (`fix: prihlásený user už neuvidí landing po kliknutí na magic link`)
- Výber spoločnosti v sidebar rešpektuje rolu a počet firiem pridelených používateľovi (`fix: výber spoločnosti rešpektuje rolu a počet firiem`)
