# Analiza funkcije – interaktivni kurs (FIT, Matematika I)

## Pokretanje
- Online: https://theajdinator243.github.io/analiza-funkcije-kurs/
- Bez instalacije: otvori `dist/index.html` u pregledniku (sve je u jednoj datoteci).
- Razvoj: `npm install`, zatim `npm run dev` (Windows: dvoklik na `Pokreni kurs.bat`).
- Provjera matematike i sadržaja: `npm test`. Novi `dist/index.html`: `npm run build`.

## Organizacija
- `src/content/m0.txt … m11.txt` – lekcije; `exam.txt` – modul 12 (zbirka i simulacije).
- `src/gen/` – generatori zadataka s potpunim koracima i tipičnim greškama.
- `src/math/` – simbolički motor (izrazi, izvodi, polinomi, skupovi, tabele predznaka).
- `src/graph/` – interaktivni grafovi; `src/ui/` – stranice, zadaci, testovi; `src/store.ts` – napredak (localStorage).
- `tests/` – svaki račun se provjerava simbolički i numerički.

## Nova lekcija
U odgovarajući `mN.txt` dodaj blok:

    === Naslov lekcije | 20
    --- A            uvod
    --- B            intuicija
    --- C            definicija
    --- D            postupak (1. 2. 3.)
    --- V            {"t":"trace","f":"x^2","v":[-4,4,-2,8],"cap":"opis"}
    --- E            primjeri: !L / !S / !T generator argumenti
    --- F            X: pogrešno   Y: pravilno   Z: zašto
    --- G            zadaci (najmanje 10)
    --- H            test (5–10 pitanja)

Formule: `@x^2-1@` (obični zapis) ili `$...$` (LaTeX). Vizualizacije (`t`): trace, plain, param, limit, inf, secant, tangent, mono, conv, circle, line.

## Novi zadatak
Pomoću generatora (koraci i greške nastaju automatski):

    ! izv ["x*e^x","(x+1)*e^x"]
    ! domen "sqrt(x-2)","ln(x+1)"

Ručno, s provjerenim lancem jednakosti i odgovorom:

    Q: Sredi || 2*(x+1)-x
    ~ Množimo zagradu | 2x+2-x
    ~ Saberemo | x+2

Pitanje s ponuđenim odgovorima (svaki ima objašnjenje):

    Q: Koliko je @f(2)@?
    + @4@ | zašto je tačno
    - @2@ | zašto nije tačno

Nakon izmjene pokreni `npm test`: ako se neki račun ne slaže, test imenuje lekciju i zadatak.
