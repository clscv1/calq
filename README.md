# Calq

Sixty-second 1v1 mental math duels against players from other countries.

Find a match, race through addition, subtraction, multiplication, and division, and climb a world board. If someone else is searching the same mode at the same time, you play them live. Otherwise you are matched with a rated player from another country.

## Play

```bash
npm install
npm run dev
```

Open the URL printed in the terminal. Pick a name and country, choose Lightning, Mixed, or Expert, then tap **Find a duel**.

Type answers with the on-screen pad or your keyboard. Wrong answers cost half a second. Most solved in 60 seconds wins, and your rating moves like chess Elo (starts at 1200).

## Stack

Next.js, TypeScript, Tailwind CSS, and shadcn/ui. Matchmaking and scoring run on the server so answers never leave the arena.
