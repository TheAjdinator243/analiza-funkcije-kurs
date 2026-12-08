/** Drugi kurs: djeljivost i matematička indukcija. */
import { Dokaz, djeljivost, nejednakost, ostaci, rastav, suma } from './gen/induk';

export type Tema = { n: number; naslov: string; kratko: string; objasnjenje: string; primjeri: () => Dokaz[] };

export const UVOD2 = `
Na ispitu iz ove oblasti dolaze zadaci tipa:
- **„Dokaži da je $n^3+2n$ djeljivo sa 3 za svaki prirodan broj $n$.“**
- **„Dokaži matematičkom indukcijom da je $1+2+\\dots+n=\\frac{n(n+1)}{2}$.“**
- **„Dokaži indukcijom da je $7^n-1$ djeljivo sa 6.“**
- **„Dokaži da je $2^n\\ge n^2$ za $n\\ge4$.“**

Kurs ima pet tema. Svaka tema ima objašnjenje, a zatim više zadataka **potpuno raspisanih**, red po red.

1. **Djeljivost – osnove** – šta znači „$a$ dijeli $b$“ i dokazi bez indukcije (rastav, ostaci).
2. **Princip matematičke indukcije** – ideja i šablon u 4 koraka koji se uvijek piše isto.
3. **Indukcija: formule za zbirove (sume)**.
4. **Indukcija: djeljivost**.
5. **Indukcija: nejednakosti**.

> Savjet: prvo pročitaj temu 2 (šablon). Teme 3–5 su isti šablon na različitim vrstama zadataka.
`;

export const TEME: Tema[] = [
  {
    n: 1, naslov: 'Djeljivost – osnove', kratko: 'Definicija, pravila, dokaz rastavom i po ostacima.',
    objasnjenje: `
### Šta znači „$d$ dijeli $a$“
Pišemo $d\\mid a$ (čita se „$d$ dijeli $a$“) ako postoji cijeli broj $m$ takav da je
$$a=d\\cdot m.$$
Drugim riječima: $a$ je **$d$ puta neki cijeli broj**. Npr. $6\\mid 42$ jer je $42=6\\cdot7$, a $6\\nmid 20$ jer $20:6$ nije cijeli broj.

> Zato je cilj svakog dokaza djeljivosti isti: **zapisati izraz u obliku $d\\cdot(\\text{cijeli broj})$**.

### Pravila koja se stalno koriste
- Ako $d\\mid a$ i $d\\mid b$, onda $d\\mid a+b$ i $d\\mid a-b$. (Jer $dm+dl=d(m+l)$.)
- Ako $d\\mid a$, onda $d\\mid a\\cdot c$ za svaki cijeli $c$.
- Ako je broj djeljiv sa 2 **i** sa 3, djeljiv je sa 6 (jer 2 i 3 nemaju zajedničkih djelilaca). Isto: 3 i 5 daju 15, 2 i 5 daju 10.
- Od **dva uzastopna** cijela broja $n,\\ n+1$ jedan je paran $\\Rightarrow$ $2\\mid n(n+1)$.
- Od **tri uzastopna** broja jedan je djeljiv sa 3 i bar jedan je paran $\\Rightarrow$ $6\\mid (n-1)n(n+1)$.

### Način 1 – rastav na faktore
Ako se izraz rastavi na proizvod uzastopnih brojeva, odmah koristimo pravila iznad. Npr. $n^3-n=n(n^2-1)=(n-1)n(n+1)$.

### Način 2 – po ostacima
Svaki cijeli broj pri dijeljenju sa $d$ daje ostatak $0,1,\\dots,d-1$, pa je $n=dq+r$. Uvrstimo svaki slučaj, izmnožimo i pokažemo da se može izvući $d$. Ovo uvijek radi kad je $d$ mali broj (2, 3, 5).

### Način 3 – indukcija
Kad u izrazu ima stepena kao $7^n$, rastav i ostaci ne pomažu – tada koristimo **indukciju** (teme 2 i 4).
`,
    primjeri: () => [
      rastav('n^2+n', 2, 'n*(n+1)', ['$n$ i $n+1$ su dva uzastopna cijela broja, pa je jedan od njih paran. Proizvod u kojem je jedan faktor paran je paran.', '## Zaključak', '$2\\mid n^2+n$ za svaki cijeli broj $n$. $\\blacksquare$']),
      rastav('n^3-n', 6, '(n-1)*n*(n+1)', ['Prvo izvučemo $n$: $n^3-n=n(n^2-1)$, pa razliku kvadrata: $n^2-1=(n-1)(n+1)$.', '$n-1,\\ n,\\ n+1$ su **tri uzastopna** cijela broja.', '- Među njima je bar jedan paran, pa je proizvod djeljiv sa $2$.', '- Među tri uzastopna broja tačno jedan je djeljiv sa $3$, pa je proizvod djeljiv sa $3$.', 'Djeljiv je sa 2 i sa 3, a 2 i 3 nemaju zajedničkih djelilaca, pa je djeljiv sa $2\\cdot3=6$.', '## Zaključak', '$6\\mid n^3-n$ za svaki cijeli broj $n$. $\\blacksquare$']),
      ostaci('n^3+2n', 3),
      ostaci('n^5-n', 5),
      ostaci('n*(n+1)*(n+2)', 3),
      ostaci('n^2+n', 2),
    ],
  },
  {
    n: 2, naslov: 'Princip matematičke indukcije', kratko: 'Domino ideja i šablon u 4 koraka.',
    objasnjenje: `
### Ideja – domine
Zamisli beskonačan red domina. Da bi **sve** pale, dovoljne su dvije stvari:
1. **Prva domina padne.**
2. **Svaka domina, kad padne, obori sljedeću.**

Tada pada prva, ona obori drugu, druga treću… i tako sve. Indukcija je isto to za tvrdnje o prirodnim brojevima: „tvrdnja važi za $n=1$“ je prva domina, a „ako važi za $k$, važi i za $k+1$“ je da svaka domina obara sljedeću.

### Princip matematičke indukcije
Neka je $T(n)$ tvrdnja o prirodnom broju $n$. Ako
1. $T(n_0)$ je tačna **(baza)**, i
2. za svako $k\\ge n_0$ iz $T(k)$ slijedi $T(k+1)$ **(induktivni korak)**,

onda je $T(n)$ tačna za svaki $n\\ge n_0$.

### Šablon dokaza – piše se uvijek ovim redom
1. **Baza indukcije.** Uvrsti najmanji $n$ (obično $n=1$) u obje strane i pokaži da tvrdnja važi.
2. **Induktivna pretpostavka.** Napiši: „Pretpostavimo da tvrdnja važi za $n=k$“ i zapiši tu tvrdnju sa $k$ umjesto $n$. Ovo se **ne dokazuje**.
3. **Induktivni korak.** Napiši šta treba dokazati (tvrdnju sa $k+1$ umjesto $n$). Kreni od izraza za $k+1$ i preuredi ga tako da se u njemu **pojavi izraz iz pretpostavke**, zamijeni ga, pa sredi do cilja.
4. **Zaključak.** „Po principu matematičke indukcije tvrdnja važi za svaki $n\\ge n_0$.“

### Najvažnija vještina: kako se uvrštava $k+1$
Svako $n$ zamijeni sa $(k+1)$ **u zagradi**:
- $n^2$ postaje $(k+1)^2=k^2+2k+1$, a ne $k^2+1$;
- $2n-1$ postaje $2(k+1)-1=2k+1$;
- $7^n$ postaje $7^{k+1}=7\\cdot7^k$ (pravilo $a^{m+1}=a\\cdot a^m$);
- $3^{2n+1}$ postaje $3^{2(k+1)+1}=3^{2k+3}=9\\cdot3^{2k+1}$.

### Česte greške
- Pisanje induktivnog koraka kao da je $T(k+1)$ već tačno, pa „dokazivanje“ od kraja. Uvijek **kreni od jedne strane** i dođi do druge.
- Zaboravljena baza. Bez prve domine ništa ne pada – npr. „$n=n+1$“ bi imalo ispravan korak, ali nema bazu.
- Nekorištenje pretpostavke. Ako je u koraku nigdje nisi upotrijebio, dokaz najvjerovatnije nije indukcija.
`,
    primjeri: () => [
      suma({ lhs: (N) => `1+2+3+\\dots+${N}`, a: 'n', F: 'n(n+1)/2', lanac: [['Svedemo na zajednički nazivnik 2:', '(k(k+1)+2(k+1))/2'], ['U brojniku izvučemo zajednički faktor $(k+1)$:', '(k+1)(k+2)/2']] }),
      djeljivost({ f: '7^n-1', d: 6, izrazi: ['7^k', '6m+1'], lanac: [['Koristimo $7^{k+1}=7\\cdot7^k$:', '7*7^k-1'], ['Uvrstimo $7^k=6m+1$ iz pretpostavke:', '7(6m+1)-1'], ['Izmnožimo:', '42m+6'], ['Izvučemo zajednički faktor 6:', '6(7m+1)']] }),
      nejednakost({ L: '2^n', R: 'n', rel: '>', n0: 1, lanac: [['Koristimo $2^{k+1}=2\\cdot2^k$:', '=', '2*2^k'], ['Po pretpostavci je $2^k>k$, pa je $2\\cdot2^k>2k$:', '>', '2k'], ['Zapišemo $2k$ kao zbir:', '=', 'k+k'], ['Kako je $k\\ge1$, vrijedi $k+k\\ge k+1$:', '>=', 'k+1']] }),
    ],
  },
  {
    n: 3, naslov: 'Indukcija: formule za zbirove', kratko: 'Zbir do k+1 = zbir do k + posljednji član.',
    objasnjenje: `
### Oblik zadatka
Dokaži da za svaki prirodan $n$ važi $a_1+a_2+\\dots+a_n=F(n)$, gdje je $F(n)$ zadata formula.

### Ključni trik
Zbir do $k+1$ je **zbir do $k$ plus posljednji član** $a_{k+1}$:
$$a_1+\\dots+a_k+a_{k+1}=\\underbrace{(a_1+\\dots+a_k)}_{F(k)\\text{ po pretpostavci}}+a_{k+1}.$$
Nakon toga je ostao samo **algebarski zadatak**: pokazati da je $F(k)+a_{k+1}=F(k+1)$.

### Kako srediti $F(k)+a_{k+1}$
1. Napiši $F(k+1)$ – to je cilj. Pogledaj kako izgleda (koji faktori, koji nazivnik).
2. Svedi na zajednički nazivnik.
3. **Izvuci zajednički faktor** – gotovo uvijek je to $(k+1)$. Ne množi sve zagrade naslijepo!
4. Ono što ostane u zagradi rastavi na faktore i uporedi s ciljem.

### Kako odrediti posljednji član $a_{k+1}$
Pogledaj opšti član (posljednji sabirak u zapisu sa $n$) i umjesto $n$ uvrsti $k+1$. Npr. kod $1+3+5+\\dots+(2n-1)$ opšti član je $2n-1$, pa je $a_{k+1}=2(k+1)-1=2k+1$.
`,
    primjeri: () => [
      suma({ lhs: (N) => `1+2+3+\\dots+${N}`, a: 'n', F: 'n(n+1)/2', lanac: [['Svedemo na zajednički nazivnik 2:', '(k(k+1)+2(k+1))/2'], ['U brojniku izvučemo zajednički faktor $(k+1)$:', '(k+1)(k+2)/2']] }),
      suma({ lhs: (N) => `1+3+5+\\dots+(2${N.length > 1 ? `(${N})` : N}-1)`, a: '2n-1', F: 'n^2', lanac: [['Sredimo $2(k+1)-1=2k+1$:', 'k^2+2k+1'], ['Prepoznamo kvadrat binoma $a^2+2ab+b^2=(a+b)^2$:', '(k+1)^2']] }),
      suma({ lhs: (N) => `1^2+2^2+\\dots+${N.length > 1 ? `(${N})` : N}^2`, a: 'n^2', F: 'n(n+1)(2n+1)/6', lanac: [['Zajednički nazivnik 6:', '(k(k+1)(2k+1)+6(k+1)^2)/6'], ['Izvučemo zajednički faktor $(k+1)$ (ne množimo sve!):', '(k+1)(k(2k+1)+6(k+1))/6'], ['Sredimo zagradu: $2k^2+k+6k+6$:', '(k+1)(2k^2+7k+6)/6'], ['Rastavimo trinom: $2k^2+7k+6=(k+2)(2k+3)$:', '(k+1)(k+2)(2k+3)/6']] }),
      suma({ lhs: (N) => `1^3+2^3+\\dots+${N.length > 1 ? `(${N})` : N}^3`, a: 'n^3', F: '(n(n+1)/2)^2', lanac: [['Kvadriramo razlomak:', 'k^2(k+1)^2/4+(k+1)^3'], ['Izvučemo $(k+1)^2$:', '(k+1)^2(k^2/4+k+1)'], ['U zagradi zajednički nazivnik 4:', '(k+1)^2(k^2+4k+4)/4'], ['$k^2+4k+4=(k+2)^2$:', '(k+1)^2(k+2)^2/4'], ['Zapišemo kao kvadrat:', '((k+1)(k+2)/2)^2']] }),
      suma({ lhs: (N) => `1\\cdot2+2\\cdot3+\\dots+${N.length > 1 ? `(${N})` : N}(${N}+1)`, a: 'n(n+1)', F: 'n(n+1)(n+2)/3', lanac: [['Sredimo posljednji član: $(k+1)(k+2)$. Oba sabirka imaju faktor $(k+1)(k+2)$ – izvučemo ga:', '(k+1)(k+2)(k/3+1)'], ['U zagradi zajednički nazivnik 3:', '(k+1)(k+2)(k+3)/3']] }),
      suma({ lhs: (N) => `\\frac{1}{1\\cdot2}+\\frac{1}{2\\cdot3}+\\dots+\\frac{1}{${N.length > 1 ? `(${N})` : N}(${N}+1)}`, a: '1/(n(n+1))', F: 'n/(n+1)', lanac: [['Zajednički nazivnik $(k+1)(k+2)$:', '(k(k+2)+1)/((k+1)(k+2))'], ['Brojnik: $k^2+2k+1=(k+1)^2$:', '(k+1)^2/((k+1)(k+2))'], ['Skratimo $(k+1)$:', '(k+1)/(k+2)']] }),
      suma({ lhs: (N) => `1+2+4+\\dots+2^{${N}-1}`, a: '2^(n-1)', F: '2^n-1', lanac: [['Posljednji član je $2^{(k+1)-1}=2^k$. Saberemo dva ista stepena: $2^k+2^k=2\\cdot2^k$:', '2*2^k-1'], ['Pravilo $a\\cdot a^k=a^{k+1}$:', '2^(k+1)-1']] }),
    ],
  },
  {
    n: 4, naslov: 'Indukcija: djeljivost', kratko: 'Iz pretpostavke izrazi stepen, uvrsti, izvuci d.',
    objasnjenje: `
### Oblik zadatka
Dokaži da je $f(n)$ djeljivo sa $d$ za svaki prirodan $n$, npr. $6\\mid7^n-1$.

### Postupak
1. **Baza:** izračunaj $f(1)$ i pokaži da je to $d\\cdot$(cijeli broj).
2. **Pretpostavka:** $d\\mid f(k)$ znači $f(k)=d\\cdot m$ za neki cijeli broj $m$. **Iz te jednakosti izrazi stepen** koji se pojavljuje, npr. iz $7^k-1=6m$ slijedi $7^k=6m+1$.
3. **Korak:** napiši $f(k+1)$ i stepen rastavi tako da se pojavi $7^k$:
$$7^{k+1}=7\\cdot7^k,\\qquad 4^{k+1}=4\\cdot4^k,\\qquad 3^{2k+3}=3^2\\cdot3^{2k+1}=9\\cdot3^{2k+1}.$$
   Uvrsti ono što si izrazio iz pretpostavke, izmnoži i **izvuci $d$ ispred zagrade**.
4. **Zaključak.**

### Zašto to radi
Kad zamijeniš stepen izrazom s $m$, dobiješ običan izraz u kojem su svi članovi djeljivi sa $d$ (provjeri: koeficijenti moraju biti višekratnici od $d$). Ako neki član nije – pogrešno si izmnožio ili rastavio stepen.

### Polinomi (npr. $n^3+5n$)
Kod polinoma nema stepena za izraziti, pa radimo drugačije: razvijemo $f(k+1)$ i **grupišemo dio koji je tačno $f(k)$**, a ostatak pokažemo djeljivim (često pomaže da je $k(k+1)$ paran).
`,
    primjeri: () => [
      djeljivost({ f: '7^n-1', d: 6, izrazi: ['7^k', '6m+1'], lanac: [['Koristimo $7^{k+1}=7\\cdot7^k$:', '7*7^k-1'], ['Uvrstimo $7^k=6m+1$ iz pretpostavke:', '7(6m+1)-1'], ['Izmnožimo:', '42m+6'], ['Izvučemo zajednički faktor 6:', '6(7m+1)']] }),
      djeljivost({ f: '4^n+5', d: 3, izrazi: ['4^k', '3m-5'], lanac: [['Koristimo $4^{k+1}=4\\cdot4^k$:', '4*4^k+5'], ['Uvrstimo $4^k=3m-5$:', '4(3m-5)+5'], ['Izmnožimo i saberemo:', '12m-15'], ['Izvučemo 3:', '3(4m-5)']] }),
      djeljivost({ f: '6^n-1', d: 5, izrazi: ['6^k', '5m+1'], lanac: [['Koristimo $6^{k+1}=6\\cdot6^k$:', '6*6^k-1'], ['Uvrstimo $6^k=5m+1$:', '6(5m+1)-1'], ['Izmnožimo:', '30m+5'], ['Izvučemo 5:', '5(6m+1)']] }),
      djeljivost({ f: '4^n+15n-1', d: 9, izrazi: ['4^k', '9m-15k+1'], lanac: [['Sredimo: $4^{k+1}=4\\cdot4^k$ i $15(k+1)-1=15k+14$:', '4*4^k+15k+14'], ['Uvrstimo $4^k=9m-15k+1$:', '4(9m-15k+1)+15k+14'], ['Izmnožimo:', '36m-60k+4+15k+14'], ['Saberemo slične članove:', '36m-45k+18'], ['Svi koeficijenti su djeljivi sa 9 – izvučemo 9:', '9(4m-5k+2)']] }),
      djeljivost({ f: '3^(2n+1)+2^(n+2)', d: 7, n0: 0, izrazi: ['3^(2k+1)', '7m-2^(k+2)'], lanac: [['Rastavimo stepene: $3^{2k+3}=9\\cdot3^{2k+1}$ i $2^{k+3}=2\\cdot2^{k+2}$:', '9*3^(2k+1)+2*2^(k+2)'], ['Uvrstimo $3^{2k+1}=7m-2^{k+2}$:', '9(7m-2^(k+2))+2*2^(k+2)'], ['Izmnožimo; $-9\\cdot2^{k+2}+2\\cdot2^{k+2}=-7\\cdot2^{k+2}$:', '63m-7*2^(k+2)'], ['Izvučemo 7:', '7(9m-2^(k+2))']] }),
      djeljivost({ f: '11^(n+2)+12^(2n+1)', d: 133, n0: 0, izrazi: ['11^(k+2)', '133m-12^(2k+1)'], lanac: [['Rastavimo: $11^{k+3}=11\\cdot11^{k+2}$ i $12^{2k+3}=144\\cdot12^{2k+1}$:', '11*11^(k+2)+144*12^(2k+1)'], ['Uvrstimo $11^{k+2}=133m-12^{2k+1}$:', '11(133m-12^(2k+1))+144*12^(2k+1)'], ['Izmnožimo; $-11\\cdot12^{2k+1}+144\\cdot12^{2k+1}=133\\cdot12^{2k+1}$:', '11*133m+133*12^(2k+1)'], ['Izvučemo 133:', '133(11m+12^(2k+1))']] }),
      djeljivost({ f: 'n^3+2n', d: 3, izrazi: ['k^3+2k', '3m'], lanac: [['Razvijemo $(k+1)^3=k^3+3k^2+3k+1$ i $2(k+1)=2k+2$:', 'k^3+3k^2+3k+1+2k+2'], ['Grupišemo dio koji je tačno pretpostavka, $k^3+2k$:', '(k^3+2k)+3k^2+3k+3'], ['Uvrstimo $k^3+2k=3m$:', '3m+3k^2+3k+3'], ['Izvučemo 3:', '3(m+k^2+k+1)']] }),
      djeljivost({ f: 'n^3+5n', d: 6, izrazi: ['k^3+5k', '6m'], pom: { t: 'k*(k+1)/2' }, lanac: [['Razvijemo $(k+1)^3$ i $5(k+1)$:', 'k^3+3k^2+3k+1+5k+5'], ['Grupišemo pretpostavku $k^3+5k$, a ostatak zapišemo kao $3k(k+1)+6$:', '(k^3+5k)+3k(k+1)+6'], ['Uvrstimo $k^3+5k=6m$. Proizvod $k(k+1)$ dva uzastopna broja je paran, pa ga pišemo $k(k+1)=2t$:', '6m+3*2t+6'], ['Izvučemo 6:', '6(m+t+1)']], napomena: 'Pomoćno slovo $t$ je cijeli broj jer je $k(k+1)$ uvijek paran (od dva uzastopna broja jedan je paran).' }),
    ],
  },
  {
    n: 5, naslov: 'Indukcija: nejednakosti', kratko: 'Pretpostavka + procjena do desne strane.',
    objasnjenje: `
### Oblik zadatka
Dokaži da za svaki $n\\ge n_0$ važi $L(n)\\ge R(n)$ (ili $>$), npr. $2^n\\ge n^2$ za $n\\ge4$.

### Pažnja na bazu
Baza je **najmanji** $n$ za koji tvrdnja treba važiti (iz zadatka!). Npr. $2^n\\ge n^2$ ne važi za $n=3$ ($8<9$), zato zadatak kaže $n\\ge4$.

### Kako ide korak
Pišemo **lanac** koji počinje sa $L(k+1)$ i završava sa $R(k+1)$:
$$L(k+1)=\\dots\\ \\ge\\ \\dots\\ =\\dots\\ \\ge\\ R(k+1)$$
1. Rastavi $L(k+1)$ tako da se pojavi $L(k)$ (npr. $2^{k+1}=2\\cdot2^k$).
2. Iskoristi pretpostavku: zamijeni $L(k)$ manjim izrazom $R(k)$ – tu znak postaje $\\ge$ (ili $>$).
3. Dalje procjenjuj dok ne dođeš do $R(k+1)$. Svaku procjenu **obrazloži** (npr. „jer je $k\\ge4$“).

### Pravila za procjenu
- Ako je $a\\ge b$ i $c>0$, onda $ac\\ge bc$. (Množenje **pozitivnim** brojem ne mijenja znak – zato kod Bernoullijeve nejednakosti treba $1+x\\ge0$.)
- Izraz smijemo smanjiti tako što izostavimo **pozitivan** sabirak: $a+kx^2\\ge a$.
- Ako je potrebno pokazati $k^2\\ge2k+1$, pomaže $k^2-2k-1=(k-1)^2-2$.

### Stroga ili nestroga
Ako je u tvrdnji $>$, dovoljno je da u lancu bude **bar jedan** strog korak $>$, a ostali mogu biti $=$ ili $\\ge$.
`,
    primjeri: () => [
      nejednakost({ L: '2^n', R: 'n', rel: '>', n0: 1, lanac: [['Koristimo $2^{k+1}=2\\cdot2^k$:', '=', '2*2^k'], ['Po pretpostavci je $2^k>k$, pa je $2\\cdot2^k>2k$:', '>', '2k'], ['Zapišemo $2k$ kao zbir:', '=', 'k+k'], ['Kako je $k\\ge1$, vrijedi $k+k\\ge k+1$:', '>=', 'k+1']] }),
      nejednakost({ L: '2^n', R: 'n^2', rel: '>=', n0: 4, lanac: [['Koristimo $2^{k+1}=2\\cdot2^k$:', '=', '2*2^k'], ['Po pretpostavci $2^k\\ge k^2$, pa je $2\\cdot2^k\\ge2k^2$:', '>=', '2k^2'], ['Zapišemo kao zbir:', '=', 'k^2+k^2'], ['Za $k\\ge4$ je $k^2\\ge2k+1$, jer je $k^2-2k-1=(k-1)^2-2\\ge9-2>0$:', '>=', 'k^2+2k+1'], ['Kvadrat binoma:', '=', '(k+1)^2']] }),
      nejednakost({ L: '2^n', R: '2n+1', rel: '>', n0: 3, lanac: [['Koristimo $2^{k+1}=2\\cdot2^k$:', '=', '2*2^k'], ['Po pretpostavci $2^k>2k+1$:', '>', '2(2k+1)'], ['Izmnožimo:', '=', '4k+2'], ['Kako je $2k\\ge1$, vrijedi $4k+2\\ge2k+3$:', '>=', '2k+3'], ['Zapišemo kao $2(k+1)+1$:', '=', '2(k+1)+1']] }),
      nejednakost({ L: '3^n', R: '2n+1', rel: '>=', n0: 1, lanac: [['Koristimo $3^{k+1}=3\\cdot3^k$:', '=', '3*3^k'], ['Po pretpostavci $3^k\\ge2k+1$:', '>=', '3(2k+1)'], ['Izmnožimo:', '=', '6k+3'], ['Kako je $4k\\ge0$, vrijedi $6k+3\\ge2k+3$:', '>=', '2k+3'], ['Zapišemo kao $2(k+1)+1$:', '=', '2(k+1)+1']] }),
      nejednakost({ L: '(1+x)^n', R: '1+n*x', rel: '>=', n0: 1, x: [-1, -0.7, -0.3, 0, 0.4, 1, 2.5], uslov: '$x\\ge-1$', lanac: [['Rastavimo stepen:', '=', '(1+x)^k*(1+x)'], ['Po pretpostavci $(1+x)^k\\ge1+kx$; množimo sa $1+x\\ge0$ (zato treba $x\\ge-1$), pa se znak ne mijenja:', '>=', '(1+k*x)(1+x)'], ['Izmnožimo zagrade:', '=', '1+(k+1)x+k*x^2'], ['Izostavimo sabirak $kx^2\\ge0$:', '>=', '1+(k+1)x']] }),
    ],
  },
];
