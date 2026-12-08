# Analiza funkcije oblika ln(P/Q)

Ispitni zadatak „Ispitaj tok i nacrtaj grafik funkcije f(x) = ln(P(x)/Q(x))“, objašnjen u 7 koraka:

1. Domen
2. Parnost, neparnost, periodičnost
3. Nule i znak funkcije
4. Asimptotsko ponašanje
5. Monotonost i ekstremi (prvi izvod)
6. Konveksnost i konkavnost (drugi izvod)
7. Crtanje grafa

Svaki korak ima objašnjenje i isti korak urađen na više funkcija; na kraju je 13 kompletnih primjera (parne, neparne i ostale funkcije).

Drugi kurs na istoj stranici: **Djeljivost i matematička indukcija** (djeljivost – osnove, princip indukcije, zbirovi, djeljivost, nejednakosti), s potpuno raspisanim dokazima (`src/kurs2.ts`, `src/gen/induk.ts`).

- Online: https://theajdinator243.github.io/analiza-funkcije-kurs/ (drugi kurs: `#/ind`)
- Bez interneta: otvori `dist/index.html` u pregledniku.

## Za razvoj
- `npm install`, pa `npm run dev`
- `npm test` – provjerava svaku analizu (domen, nule, znak, limese, izvode) i numerički
- `src/kurs.ts` – tekst objašnjenja i spisak funkcija u primjerima (dodaj novi par `['brojnik', 'nazivnik', 'opis']`)
- `src/gen/lnfrac.ts` – računa i raspisuje svih 7 koraka za bilo koji ln(P/Q)
