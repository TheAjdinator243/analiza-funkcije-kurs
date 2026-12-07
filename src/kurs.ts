/** Sadržaj kursa: 7 koraka analize funkcije f(x) = ln(P(x)/Q(x)) i primjeri. */

/** Funkcije koje se rade u primjerima: [brojnik, nazivnik, kratak opis]. */
export const FUNKCIJE: [string, string, string][] = [
  ['1-2x', 'x+3', 'primjer s ispita'],
  ['3-x', 'x+1', 'domen je jedan interval'],
  ['x-1', '2x+4', 'domen su dva intervala, horizontalna asimptota'],
  ['x+1', 'x-2', 'nema nula na jednom dijelu domena'],
  ['x+4', 'x', 'asimptota y = 0'],
  ['2x-1', 'x+2', 'horizontalna asimptota y = ln 2'],
  ['1+x', '1-x', 'neparna funkcija'],
  ['x-2', 'x+2', 'neparna funkcija, dva intervala'],
  ['x^2+x+1', 'x^2-x+1', 'neparna, s maksimumom i minimumom'],
  ['x^2-1', 'x^2+1', 'parna funkcija'],
  ['x^2', 'x^2+4', 'parna funkcija, domen bez nule'],
  ['x^2+3', 'x^2+1', 'parna, s maksimumom'],
  ['x^2', 'x-1', 'ima minimum'],
];
export const fnTex = (i: number) => `\\ln\\frac{${t(FUNKCIJE[i][0])}}{${t(FUNKCIJE[i][1])}}`;
const t = (s: string) => s.replace(/\^2/g, '^2');

export type Korak = { n: number; naslov: string; kratko: string; objasnjenje: string; primjeri: number[] };

export const UVOD = `
Na ispitu dolazi zadatak: **„Ispitaj tok i nacrtaj grafik funkcije“** $f(x)=\\ln\\frac{P(x)}{Q(x)}$, gdje su $P$ (brojnik) i $Q$ (nazivnik) polinomi, na primjer $f(x)=\\ln\\frac{1-2x}{x+3}$.

Zadatak se uvijek rješava istim redom, u 7 koraka:

1. **Domen** – za koje $x$ funkcija postoji.
2. **Parnost** – je li graf simetričan.
3. **Nule i znak** – gdje graf siječe $x$-osu i gdje je iznad, a gdje ispod nje.
4. **Asimptotsko ponašanje** – prave kojima se graf približava.
5. **Monotonost (prvi izvod)** – gdje funkcija raste, gdje opada, i ekstremi.
6. **Konkavnost (drugi izvod)** – kako je graf savijen i prevojne tačke.
7. **Crtanje grafa** – sve rezultate spojimo u sliku.

### Dvije stvari o logaritmu koje trebaju u svakom koraku
- $\\ln u$ postoji **samo kada je $u>0$**. Razlog: $\\ln u=y$ znači $e^y=u$, a $e^y$ je uvijek pozitivan broj.
- $\\ln 1=0$, $\\ln u>0$ kada je $u>1$, a $\\ln u<0$ kada je $0<u<1$.

> Kod nas je $u$ razlomak $\\frac PQ$. Zato skoro svaki korak počinje pitanjem: šta se dešava s razlomkom?

Lijevo u meniju je svaki korak posebno: prvo objašnjenje, zatim isti korak urađen na više funkcija. Na kraju su **kompletni primjeri**, gdje je jedna funkcija urađena od prvog do sedmog koraka.
`;

/** Stranica „Kako crtati tabele“. Oznake {{T1}}…{{T4}} zamjenjuju se pravim tabelama za f(x) = ln((1-2x)/(x+3)). */
export const TABELE = `
U analizi crtamo četiri tabele: za **domen** (korak 1), za **znak funkcije** (korak 3), za **prvi izvod** (korak 5) i za **drugi izvod** (korak 6). Sve se crtaju na isti način. Ovdje je postupak, a zatim sve četiri tabele za primjer s ispita $f(x)=\\ln\\frac{1-2x}{x+3}$.

### 1. Nacrtaj okvir
- Gornji red je brojevna prava: lijevo napiši $-\\infty$, desno $+\\infty$.
- Između njih upiši **sve važne tačke**, poredane od najmanje do najveće. Važne tačke su nule svih faktora iz tabele (brojnika i nazivnika) i krajevi domena.
- Ispod svake tačke povuci **uspravnu liniju** kroz cijelu tabelu. Prostori između linija su intervali – u svakom intervalu znak se ne mijenja.

### 2. Upiši redove
- Lijevo, svaki **faktor u svoj red**. Npr. za $\\frac{-7}{(1-2x)(x+3)}$ redovi su: $-7$, $1-2x$, $x+3$.
- I konstanta (kao $-7$) dobija svoj red, jer i ona daje predznak.
- Ispod faktora ide red s onim što tražimo ($g(x)$, $f(x)$, $f'(x)$ ili $f''(x)$), a na kraju red sa zaključkom (strelice ili $\\cup$, $\\cap$).

### 3. Popuni red svakog faktora
- **Linearni faktor $ax+b$** mijenja znak samo u svojoj nuli $x=-\\frac ba$. **Desno od nule ima znak broja $a$, lijevo suprotan.** Primjer: $1-2x$ ima $a=-2$ (negativno) i nulu $\\frac12$: lijevo od $\\frac12$ je $+$, desno je $-$. Primjer: $x+3$ ima $a=1$ i nulu $-3$: lijevo $-$, desno $+$.
- **Konstanta** ima isti znak u cijelom redu ($-7$ je svuda $-$).
- **Kvadrat** kao $(x+3)^2$ je svuda $+$ (osim nule u $-3$).
- **Kvadratni izraz bez nula** (npr. $x^2+1$) ima svuda znak svog vodećeg koeficijenta.
- Na liniji gdje je faktor nula upiši $0$.
- Ako nisi siguran, uzmi probnu vrijednost iz intervala i uvrsti je.

### 4. Red rezultata: prebroji minuse
U svakoj koloni pogledaj sve faktore iznad:
- **paran broj minusa** (0, 2, 4…) daje $+$;
- **neparan broj minusa** (1, 3…) daje $-$.

Isto pravilo važi za množenje i za dijeljenje, pa nije bitno je li faktor u brojniku ili nazivniku.

Na linijama: ako je tu nula **nazivnika**, izraz ne postoji – upiši $\\|$ (dvije crte). Ako je nula **brojnika**, upiši $0$.

### 5. Šrafiraj dio izvan domena
Od koraka 3 nadalje, kolone koje nisu u domenu **šrafiraj** (iscrtaj kosim linijama). Tamo funkcija ne postoji, pa u njih ne pišemo zaključak.

### 6. Posljednji red – zaključak
- tabela znaka: $+$ znači graf iznad $x$-ose, $-$ ispod;
- tabela prvog izvoda: $+$ $\\Rightarrow$ $\\nearrow$ (raste), $-$ $\\Rightarrow$ $\\searrow$ (opada);
- tabela drugog izvoda: $+$ $\\Rightarrow$ $\\cup$, $-$ $\\Rightarrow$ $\\cap$.

### Tabela 1 – za domen (korak 1)
Tražimo gdje je $\\frac{1-2x}{x+3}>0$. Tačke: nula nazivnika $-3$ i nula brojnika $\\frac12$. Redovi: $1-2x$, $x+3$ i razlomak $g(x)$.
- Red $1-2x$: lijevo od $\\frac12$ je $+$, desno $-$, a na liniji $\\frac12$ je $0$.
- Red $x+3$: lijevo od $-3$ je $-$, desno $+$, a na liniji $-3$ je $0$.
- Red $g$: prva kolona ima jedan minus pa je $-$, druga nijedan pa je $+$, treća jedan pa je $-$. Na $-3$ je $\\|$ (nazivnik je 0), na $\\frac12$ je $0$.
{{T1}}
Domen su kolone s $+$: $(-3,\\frac12)$.

### Tabela 2 – znak funkcije (korak 3)
Znak dobijamo iz $\\frac{P-Q}{Q}=\\frac{-3x-2}{x+3}$. Tačke: $-3$, nula $-\\frac23$ i kraj domena $\\frac12$. Kolone izvan domena $(-3,\\frac12)$ šrafiramo.
{{T2}}
U intervalu $(-3,-\\frac23)$ je $f>0$, a u $(-\\frac23,\\frac12)$ je $f<0$.

### Tabela 3 – prvi izvod i monotonost (korak 5)
$f'(x)=\\frac{-7}{(1-2x)(x+3)}$. Redovi: $-7$, $1-2x$, $x+3$, zatim $f'$ i strelice.
{{T3}}
U jedinoj koloni domena minusi su od $-7$ (jedan), pa je $f'<0$ i funkcija opada.

### Tabela 4 – drugi izvod i konveksnost (korak 6)
$f''(x)=\\frac{-7(4x+5)}{(1-2x)^2(x+3)^2}$. Redovi: $-7$, $4x+5$, nazivnik (kvadrat, uvijek $+$), zatim $f''$ i $\\cup$/$\\cap$.
{{T4}}
Lijevo od $-\\frac54$ su dva minusa ($-7$ i $4x+5$), pa je $f''>0$ i graf je $\\cup$. Desno je samo jedan minus, pa je $f''<0$ i graf je $\\cap$. U $x=-\\frac54$ se znak mijenja, pa je to prevojna tačka.
`;

export const KORACI: Korak[] = [
  {
    n: 1, naslov: 'Domen (definiciono područje)', kratko: 'Rješavamo P/Q > 0 tabelom znaka.', primjeri: [0, 1, 2, 9, 12],
    objasnjenje: `
### Šta tražimo
Domen je skup svih $x$ za koje funkciju možemo izračunati. Kod $f(x)=\\ln\\frac PQ$ jedini uslov je da logaritam ima **pozitivan** argument:
$$\\frac{P(x)}{Q(x)}>0$$
(Uslov „nazivnik $\\ne0$“ je već uključen: ako je $Q=0$, razlomak ne postoji, pa nije ni pozitivan.)

### Kada je razlomak pozitivan
Razlomak je pozitivan kada brojnik i nazivnik imaju **isti znak**:
| brojnik | nazivnik | razlomak
| $+$ | $+$ | $+$
| $-$ | $-$ | $+$
| $+$ | $-$ | $-$
| $-$ | $+$ | $-$

### Gdje se znak može promijeniti
Linearni izraz $ax+b$ mijenja znak samo u svojoj nuli $x=-\\frac ba$. Zato:
1. Nađemo nulu brojnika: $P(x)=0$.
2. Nađemo nulu nazivnika: $Q(x)=0$.
3. Te tačke podijele brojevnu pravu na intervale. Unutar jednog intervala znak se **ne mijenja**.

### Kako popuniti tabelu
Iz svakog intervala uzmemo bilo koji broj (probnu vrijednost), uvrstimo ga u brojnik i u nazivnik i pogledamo znakove. Na primjer, za $\\frac{1-2x}{x+3}$ i interval $(-\\infty,-3)$ uzmemo $x=-4$: brojnik $1-2\\cdot(-4)=9$ je $+$, nazivnik $-4+3=-1$ je $-$, pa je razlomak $-$.

### Zašto su krajevi otvoreni
- U nuli nazivnika razlomak ne postoji (dijeljenje nulom).
- U nuli brojnika razlomak je $0$, a $\\ln 0$ ne postoji.

Zato domen pišemo samo **oblim zagradama**: $(\\ ,\\ )$.

### Kvadratni brojnik ili nazivnik
Ako je npr. $Q=x^2+1$, diskriminanta je negativna, pa $Q$ nema nula i **uvijek je pozitivan**. Ako je $P=x^2-1=(x-1)(x+1)$, ima dvije nule, $-1$ i $1$.
`,
  },
  {
    n: 2, naslov: 'Parnost, neparnost, periodičnost', kratko: 'Računamo f(−x) i poredimo s f(x).', primjeri: [0, 9, 6, 10, 7, 3],
    objasnjenje: `
### Definicije
- **Parna** funkcija: $f(-x)=f(x)$. Graf je simetričan u odnosu na $y$-osu (kao ogledalo).
- **Neparna** funkcija: $f(-x)=-f(x)$. Graf je simetričan u odnosu na koordinatni početak.
- Ako nije ni jedno, pišemo: **ni parna ni neparna**.

### Prvi uslov: simetričan domen
Da bismo uopšte računali $f(-x)$, uz svako $x$ iz domena i $-x$ mora biti u domenu.
- Domen $(-3,\\frac12)$ **nije** simetričan: $x=-2$ je u domenu, a $x=2$ nije.
- Zato je $\\ln\\frac{1-2x}{x+3}$ odmah **ni parna ni neparna**. Ovo je najčešći slučaj na ispitu.

### Ako je domen simetričan: računamo $f(-x)$
Svako $x$ zamijenimo sa $(-x)$ i sredimo. Moguća su tri ishoda:
- Dobijemo **isti razlomak** $\\Rightarrow$ $f(-x)=f(x)$ $\\Rightarrow$ **parna**. Primjer: $\\ln\\frac{x^2-1}{x^2+1}$, jer je $(-x)^2=x^2$.
- Dobijemo **okrenut razlomak** $\\frac QP$ $\\Rightarrow$ **neparna**. Primjer: $\\ln\\frac{1+x}{1-x}$ zamjenom postaje $\\ln\\frac{1-x}{1+x}$.
- Ništa od toga $\\Rightarrow$ **ni parna ni neparna**.

Zašto okrenut razlomak daje neparnu funkciju:
$$\\ln\\frac QP=\\ln\\left(\\frac PQ\\right)^{-1}=-\\ln\\frac PQ=-f(x).$$

### Trik s minusom
Ako nakon zamjene i brojnik i nazivnik počinju minusom, izvučemo $-1$ iz oba i skratimo:
$$\\frac{-x-2}{-x+2}=\\frac{-(x+2)}{-(x-2)}=\\frac{x+2}{x-2}$$

### Periodičnost
Funkcija $\\ln\\frac PQ$ s polinomima **nije periodična**: u njoj nema sinusa ni kosinusa, pa se vrijednosti ne ponavljaju.
`,
  },
  {
    n: 3, naslov: 'Nule i znak funkcije', kratko: 'Nule iz P/Q = 1, znak iz (P−Q)/Q.', primjeri: [0, 2, 1, 3, 8],
    objasnjenje: `
### Nule
Nula funkcije je $x$ u kojem je $f(x)=0$ (graf siječe $x$-osu).
$$\\ln\\frac PQ=0\\iff\\frac PQ=1$$
jer je $\\ln u=0$ samo za $u=1$ (zbog $e^0=1$).

**Kako riješiti $\\frac PQ=1$:**
1. Prebacimo 1 na lijevu stranu: $\\frac PQ-1=0$.
2. Zajednički nazivnik je $Q$: $\\frac{P-Q}{Q}=0$. (Pazi: oduzimamo **cijeli** nazivnik, pa ga stavljamo u zagradu.)
3. Razlomak je nula kada mu je brojnik nula: $P-Q=0$.
4. Rješenje mora biti **u domenu**. Ako nije, to nije nula.

> Česta greška: „$\\ln\\frac PQ=0$ pa je $P=0$“. To nije tačno – tamo je argument 0, a $\\ln 0$ ne postoji.

### Presjek s $y$-osom
Ako je $0$ u domenu, izračunamo $f(0)=\\ln\\frac{P(0)}{Q(0)}$. Ako $0$ nije u domenu, graf ne siječe $y$-osu.

### Znak funkcije
Gdje je graf iznad $x$-ose ($f>0$), a gdje ispod ($f<0$)?
$$\\ln u>0\\iff u>1,\\qquad \\ln u<0\\iff 0<u<1$$
Za naš razlomak:
$$f(x)>0\\iff\\frac PQ>1\\iff\\frac PQ-1>0\\iff\\frac{P-Q}{Q}>0$$
Opet je to pitanje znaka jednog razlomka, pa radimo tabelu – ali **samo na intervalima domena**. Ostatak prave šrafiramo, jer tamo funkcija ne postoji.

Znak se može promijeniti samo u nulama funkcije i na rubovima domena.
`,
  },
  {
    n: 4, naslov: 'Asimptotsko ponašanje', kratko: 'Limesi na krajevima domena i u ±∞.', primjeri: [0, 2, 4, 5, 9],
    objasnjenje: `
### Šta je asimptota
Asimptota je prava kojoj se graf približava sve više, ali (na tom kraju) je ne dostiže.
- **Vertikalna** $x=a$: kada $x$ prilazi $a$, funkcija ide u $+\\infty$ ili $-\\infty$.
- **Horizontalna** $y=b$: kada $x\\to\\pm\\infty$, funkcija se približava broju $b$.
- **Kosa** $y=kx+n$: kod $\\ln\\frac PQ$ je nema (objašnjenje dolje).

### Vertikalne asimptote: krajevi domena
Gledamo svaki kraj domena i prilazimo mu **iz domena** (s one strane gdje funkcija postoji).

**Ako je kraj nula nazivnika** ($Q\\to0$): brojnik je neki broj, a dijelimo ga sve manjim brojem, pa razlomak raste bez granice, $\\frac PQ\\to+\\infty$ (pozitivan je jer smo u domenu). Tada
$$\\ln\\frac PQ\\to+\\infty.$$

**Ako je kraj nula brojnika** ($P\\to0$): razlomak teži nuli, $\\frac PQ\\to0^+$. Logaritam malih pozitivnih brojeva je jako negativan ($\\ln0{,}001\\approx-6{,}9$), pa
$$\\ln\\frac PQ\\to-\\infty.$$

U oba slučaja je taj kraj **vertikalna asimptota**.

> Oznaka $x\\to-3^+$ znači da $x$ prilazi $-3$ zdesna (kroz $-2{,}9$; $-2{,}99$; …), a $x\\to\\frac12^-$ slijeva (kroz $0{,}4$; $0{,}49$; …).

### Horizontalna asimptota: $x\\to\\pm\\infty$
Ovo ispitujemo samo ako domen ide do $-\\infty$ ili $+\\infty$. Ako je domen omeđen interval, npr. $(-3,\\frac12)$, horizontalne asimptote **nema**.

Kod razlomaka s jednakim stepenom brojnika i nazivnika, za veliko $x$ odlučuju samo vodeći koeficijenti:
$$\\frac{x-1}{2x+4}\\to\\frac12\\quad\\Rightarrow\\quad f(x)\\to\\ln\\frac12$$
pa je horizontalna asimptota $y=\\ln\\frac12$. Ako razlomak teži 1, asimptota je $y=\\ln1=0$.

> Pazi: asimptota je $y=\\ln L$, a ne $y=L$.

Ako stepeni nisu jednaki, razlomak teži $0$ ili $\\infty$, logaritam teži $\\mp\\infty$, pa horizontalne asimptote nema.

### Zašto nema kose asimptote
Za kosu asimptotu treba $k=\\lim\\frac{f(x)}{x}$. Logaritam raste mnogo sporije od $x$, pa je $k=0$. Tada bi asimptota bila horizontalna, a nju smo već ispitali.
`,
  },
  {
    n: 5, naslov: 'Monotonost i ekstremi (prvi izvod)', kratko: "f' = (P'Q − PQ')/(PQ), znak daje brojnik.", primjeri: [0, 12, 8, 2, 11],
    objasnjenje: `
### Ideja
Funkcija **raste** gdje je $f'(x)>0$, a **opada** gdje je $f'(x)<0$. Ekstrem je u tački u kojoj $f'$ promijeni znak.

### Kako se derivira $\\ln\\frac PQ$
Dva pravila:
1. **Lančano pravilo za logaritam:** $(\\ln g)'=\\frac1g\\cdot g'$. Izvod logaritma je „jedan kroz ono što je u logaritmu“, **puta** izvod onoga što je u logaritmu.
2. **Pravilo za izvod razlomka:** $\\left(\\frac uv\\right)'=\\frac{u'v-uv'}{v^2}$.

Postupak:
- Napiši $u=P$, $u'$, $v=Q$, $v'$.
- Izvod razlomka: $g'=\\frac{P'Q-PQ'}{Q^2}$. Pomnoži zagrade u brojniku. **Pazi na minus:** on mijenja predznak svakog člana drugog proizvoda.
- $\\frac1g$ je okrenut razlomak $\\frac QP$. Pomnožimo $\\frac QP\\cdot\\frac{P'Q-PQ'}{Q^2}$ i skratimo jedno $Q$:
$$f'(x)=\\frac{P'Q-PQ'}{P\\cdot Q}$$

**Primjer:** za $\\frac{1-2x}{x+3}$ je $u'=-2$, $v'=1$, pa je brojnik $-2(x+3)-(1-2x)\\cdot1=-2x-6-1+2x=-7$ i
$$f'(x)=\\frac{-7}{(1-2x)(x+3)}.$$

### Znak izvoda – trik
U domenu je $\\frac PQ>0$, pa $P$ i $Q$ imaju isti znak. Zato je **nazivnik $P\\cdot Q$ u domenu pozitivan**, i znak od $f'$ zavisi samo od brojnika.
- Ako je brojnik konstanta (npr. $-7$): izvod nikad nije nula, nema ekstrema, a funkcija na cijelom domenu samo raste ili samo opada.
- Ako brojnik ima nule: to su **stacionarne tačke**. Uzmemo samo one koje su u domenu.

### Tabela i ekstremi
U tabelu stavimo stacionarne tačke i krajeve domena. U svakom intervalu probnom vrijednošću odredimo znak.
- $+$ pa $-$ $\\Rightarrow$ **maksimum**.
- $-$ pa $+$ $\\Rightarrow$ **minimum**.

Vrijednost ekstrema računamo u **funkciji**: $f(x_0)=\\ln\\frac{P(x_0)}{Q(x_0)}$.
`,
  },
  {
    n: 6, naslov: 'Konveksnost i konkavnost (drugi izvod)', kratko: "f'' pravilom za izvod razlomka; nazivnik je kvadrat.", primjeri: [0, 1, 6, 8, 12],
    objasnjenje: `
### Ideja
Drugi izvod kaže kako je graf savijen:
- $f''>0$ – **konveksna** $\\cup$ (graf je kao zdjela, „drži vodu“).
- $f''<0$ – **konkavna** $\\cap$ (graf je kao kapa).
- **Prevojna tačka (infleksija):** tačka domena u kojoj $f''$ mijenja znak.

### Kako računamo $f''$
Deriviramo sređeni prvi izvod $f'=\\frac{N}{D}$ istim pravilom za izvod razlomka:
$$f''=\\frac{N'\\cdot D-N\\cdot D'}{D^2}$$
- $D$ je izmnožen nazivnik prvog izvoda, npr. $(1-2x)(x+3)=-2x^2-5x+3$, pa je $D'=-4x-5$.
- Ako je $N$ konstanta (kao $-7$), onda je $N'=0$ i ostaje samo $f''=\\frac{-N\\cdot D'}{D^2}$.

**Primjer:** $f'=\\frac{-7}{-2x^2-5x+3}$, pa je
$$f''=\\frac{0\\cdot D-(-7)(-4x-5)}{D^2}=\\frac{-7(4x+5)}{(1-2x)^2(x+3)^2}.$$
Pazi na znakove: $-(-7)(-4x-5)=7(-4x-5)=-7(4x+5)$.

### Znak drugog izvoda
Nazivnik $D^2$ je **kvadrat**, dakle uvijek pozitivan. Znak od $f''$ daje samo brojnik.
1. Nađi nule brojnika i zadrži samo one u domenu.
2. Napravi tabelu s tim tačkama i krajevima domena.
3. Probnim vrijednostima odredi $\\cup$ i $\\cap$.
4. Gdje se znak promijeni (u domenu), tu je prevojna tačka. Njenu $y$-vrijednost računaš u funkciji: $f(x_0)$.

U primjeru je prevojna tačka $x=-\\frac54$, a $f(-\\frac54)=\\ln\\frac{1+\\frac52}{-\\frac54+3}=\\ln\\frac{7/2}{7/4}=\\ln2$.
`,
  },
  {
    n: 7, naslov: 'Crtanje grafa', kratko: 'Sve rezultate spojimo u sliku.', primjeri: [0, 2, 9, 8, 12],
    objasnjenje: `
### Redoslijed crtanja
1. Nacrtaj koordinatni sistem i označi **domen**. Dijelove izvan domena šrafiraj, tamo nema grafa.
2. Ucrtaj **asimptote** isprekidanim linijama.
3. Ucrtaj tačke: **nule**, presjek s $y$-osom, **ekstreme** i **prevojne tačke**.
4. Kraj svake asimptote zapiši smjer iz koraka 4 (npr. uz $x=-3$ zdesna graf ide gore u $+\\infty$).
5. Spoji tačke glatkom linijom: neka raste ili opada kako kaže tabela prvog izvoda, neka je savijena $\\cup$ ili $\\cap$ kako kaže tabela drugog izvoda, i neka je iznad ili ispod $x$-ose prema znaku funkcije.

### Provjera prije predaje
- Graf ne smije prelaziti preko vertikalne asimptote niti ući u šrafirani dio.
- Ako je funkcija parna, slika mora biti simetrična prema $y$-osi; ako je neparna, prema ishodištu.
- Ako ima i minimum i maksimum, između njih mora biti prevojna tačka (ako su u istom intervalu domena).
- Graf ne siječe $x$-osu nigdje osim u nulama.

U primjerima ispod svaki graf je nacrtan iz rezultata prethodnih koraka.
`,
  },
];
