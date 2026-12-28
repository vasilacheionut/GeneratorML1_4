# Generator Loto 5/50 — Matrice Linii 1 / 4

Aplicație web pentru generarea și verificarea variantelor de loto 5/50. Interfața permite configurarea a patru liste de numere, aplicarea cotelor pe liste, filtrarea după culoare/paritate, verificarea unei extrageri și exportul variantelor generate.

## Funcționalități

- Generare de variante pe 4 liste:
  - L1: numere pare în intervalul 1–25
  - L2: numere impare în intervalul 1–25
  - L3: numere pare în intervalul 26–50
  - L4: numere impare în intervalul 26–50
- Cote configurabile pentru distribuția celor 5 numere principale.
- Filtrare după combinațiile de paritate ale cifrei zecilor și a cifrei unităților:
  - PP — Bleumarin
  - PI — Verde
  - IP — Violet
  - II — Roșu
- Numere fixe pentru variantele generate.
- Numere Euro asociate variantelor principale.
- Verificare extragere principală și Euro.
- Marcaj vizual al numerelor extrase.
- Filtrare rezultatelor după numărul de potriviri.
- Export în format TXT și copiere în clipboard.
- Limită configurabilă pentru numărul variantelor generate.
- Autoverificări integrate pentru integritatea sistemului generat.

## Tehnologii

- React 19
- TypeScript
- Vite 8
- Tailwind CSS 4
- Lucide React
- Express

## Cerințe

- Node.js 20 sau o versiune mai nouă
- npm

## Pornire în local

```bash
npm install
npm run dev
```

Aplicația va fi disponibilă la adresa afișată de Vite, în mod implicit `http://localhost:3000`.

## Comenzi disponibile

```bash
npm run dev     # Pornește serverul de dezvoltare
npm run build   # Creează versiunea de producție în dist/
npm run preview # Previzualizează build-ul de producție
npm run lint    # Rulează verificarea TypeScript
npm run clean   # Șterge directorul dist și server.js
```

## Configurație

Copiază `.env.example` într-un fișier `.env` dacă folosești funcții sau integrare care necesită cheia Google Gemini:

```bash
cp .env.example .env
```

Apoi adaugă cheia în `.env`:

```dotenv
GEMINI_API_KEY=cheia_ta
```

Nu publica cheia API în codul sursă sau în fișierele urmărite de Git.

## Structura proiectului

```text
src/
├── App.tsx                 # Interfața principală și fluxul aplicației
├── components/
│   └── TicketList.tsx      # Afișare, filtrare și export variante
├── lib/
│   └── lotoEngine.ts       # Generare, filtre și verificări loto
├── index.css               # Stiluri globale
└── main.tsx                # Intrarea aplicației React
```

## Observații

Aplicația generează sisteme și variante pe baza filtrelor configurate. Rezultatele nu reprezintă o garanție de câștig; numerelor loto nu li se poate atribui o probabilitate predictibilă pe baza extragerilor anterioare.

## Licență

Licența nu este specificată în acest repository.
