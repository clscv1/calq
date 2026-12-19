# Calq

Sixty-second 1v1 mental math duels against players from other countries.

Find a match, race through addition, subtraction, multiplication, and division, and climb a world board. You are matched with a rated player from another country.

GitHub Pages: **https://clscv1.github.io/calq/**

## Play locally

```bash
npm install
npm run dev
```

Open the URL printed in the terminal. Pick a country, choose Lightning, Mixed, or Expert, then tap **Find a duel**.

Type answers with the on-screen pad or your keyboard — they submit as soon as the digits are in. Wrong answers cost half a second. Most solved in 60 seconds wins, and your rating moves like chess Elo (starts at 1200).

## Stack

Next.js (static export), TypeScript, Tailwind CSS, and shadcn/ui. The arena runs in the browser so it can be hosted on GitHub Pages.
