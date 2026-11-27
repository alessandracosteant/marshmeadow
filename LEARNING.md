# Imparare con Marshmeadow

Una voce per concetto. Ogni voce segue lo stesso schema: intuizione → formula →
esempio con i nostri valori → test che la verifica. Le derivazioni complete sono
in [docs/math.md](docs/math.md).

## Palette swap

**Intuizione.** Uno sprite non contiene colori ma ruoli: `b` è il corpo, `B` la
sua ombra, `m` la criniera e così via. Per cambiare colore al pony basta cambiare
la tabella ruolo → colore, senza ridisegnare nulla.

**Formula.** `pixel(x, y) = palette[grid[y][x]]`, dove `.` resta trasparente.

**Esempio.** Lo stesso pony diventa `strawberry`, con corpo `oklch(0.93 0.045 355°)`
e criniera `oklch(0.74 0.13 5°)`, oppure `mint`, cambiando solo due colori base.
Le ombre e le luci si ricavano da quelli.

**Test.** `test/engine/sprite.test.ts` (rasterize) e `test/engine/pets.test.ts`
(contorno ≥ 3:1 sul corpo in ogni palette).

## OKLCH e hue shifting

**Intuizione.** In OKLCH, L è la luminosità percepita, C la saturazione e h la
tinta. Se cambi L, il colore "sembra" più chiaro o più scuro della stessa quantità
qualunque sia la tinta, cosa che in RGB non succede. Nella pixel art le ombre
belle non sono solo più scure: ruotano verso il blu-viola, mentre le luci ruotano
verso il giallo.

**Formula.** Un passo di ombra:

- `L − 0.08`;
- `C × 1.12`;
- h ruota verso 285°, al massimo di 12°.

Se il colore esce dall'sRGB, C si riduce per bisezione.

**Esempio.** Il rosa delle ancore, `oklch(0.88 0.09 355°)`, esce dal gamut e
viene portato a C ≈ 0.072.

**Test.** `test/engine/color.test.ts`: round-trip < 1/255, gamut mapping, rampe.

## Catene di Markov e semi-Markov

**Intuizione.** Il pony "tira un dado" per decidere cosa fare dopo: questa è la
matrice P. Poi resta in quello stato per un tempo casuale T_i, ed è la parte
"semi". Il tempo passato in uno stato dipende da quante volte ci entra e da
quanto ci resta.

**Formula.**

- π = πP, calcolata con la power iteration. Converge solo se la catena è
  irriducibile e aperiodica.
- Quota di tempo dello stato i: `π_i·E[T_i] / Σ_j π_j·E[T_j]`.

**Esempio.** Per il trotter, π(sleep) = 0.067, quindi entra di rado nel sonno.
Però ci resta in media 30 s, e così dorme il 26.1 % del tempo.

**Test.** `test/engine/behavior.test.ts` (caso 1/7–6/7 e Monte Carlo < 1 punto
percentuale) e `npm run behavior-report`.

## Timestep fisso

**Intuizione.** I frame del browser non durano tutti uguale. Se la fisica usasse
la durata del frame, la stella rimbalzerebbe in modo diverso su ogni PC. Per
questo la fisica avanza sempre a passi di 1/60 s, e il disegno interpola tra
uno stato e l'altro.

**Formula.**

- `acc += frame` (con un massimo di 0.25 s);
- finché `acc ≥ dt`: fai un passo e `acc −= dt`;
- poi `α = acc/dt`.

**Esempio.** Un blocco di 5 s fa al massimo 0.25/(1/60) = 15 passi. Senza questo
limite si avrebbe la "spirale della morte": frame sempre più lunghi.

**Test.** `test/engine/physics.test.ts`, sezione "fixed timestep".

## Restituzione e serie geometrica

**Intuizione.** A ogni rimbalzo la stella conserva una frazione e della velocità.
L'altezza dipende da v², quindi a ogni rimbalzo resta una frazione e² dell'altezza.
I rimbalzi in teoria sono infiniti, ma la loro somma è finita, come nel paradosso
di Zenone.

**Formula.**

- `h_{n+1} = e²·h_n`;
- `T_tot = t₀(1+e)/(1−e)`, con `t₀ = √(2h₀/g)`.

**Esempio.** Con h₀ = 200 px e g = 900 px/s², t₀ = 0.667 s. Con e = 0.5 si ottiene
T_tot = 2.0 s.

**Test.** `physics.test.ts`:

- "bounces to h_{n+1} = e² h_n";
- "comes to rest after T_tot";
- "never gains energy", su 50 lanci casuali.

## Steering

**Intuizione.** Il pet non si teletrasporta: vuole una velocità (desired) e ci
arriva sterzando gradualmente. In arrive rallenta dentro un raggio R, come
un'auto che frena prima dello stop.

**Formula.**

- `a = (desired − v)/τ`;
- dentro R, `|desired| = v_max·d/R`;
- non oscilla se `τ ≤ R/(4·v_max)`.

**Esempio.** Con R = 40 e v_max = 60 il limite è 0.167 s. Noi usiamo τ = 0.1 s.
Con τ = 1 s il pet supera il bersaglio e torna indietro.

**Test.** `physics.test.ts`: "arrive settles…", "overshoots when…" e
"closed-form intercept" (t = 2.5 s).

## Object pool

**Intuizione.** Creare e buttare oggetti a ogni frame costringe il garbage
collector a lavorare e fa scattare l'animazione. Invece prepariamo N particelle
una volta sola e le riciclamo.

**Formula.**

- spawn = pop dalla lista libera (se è vuota, la particella si scarta);
- morte quando `age ≥ life` = push nella lista libera;
- opacità `α(t) = 1 − t/T`.

**Esempio.** A metà vita (0.5 s su 2 s) una particella ha α = 0.75.

**Test.** `physics.test.ts`, sezione "particle pool".

## Geometria dell'arcobaleno

**Intuizione.** Sono anelli concentrici dello stesso spessore, con il rosso
all'esterno. Le tinte sono equidistanti in OKLCH, così nessuna banda sembra più
chiara delle altre.

**Formula.**

- `r_i = R − i·w`;
- `h_i = h₀ + (h₁−h₀)·i/(n−1)`;
- L e C sono costanti;
- shimmer: `ΔL_i(t) = 0.02·sin(2πt/6 − 0.6·i)`.

**Esempio.** A L = 0.86 il blu arriva al massimo a C ≈ 0.071, quindi tutto
l'arcobaleno usa C = 0.07. È la tinta più debole a decidere per tutte.

**Test.** `test/engine/rainbow.test.ts`.

## Host, webview e CSP

**Intuizione.** L'estensione vive in due mondi separati.

- **L'host** (Node, o un web worker sul web) ha le API di VS Code ma non ha DOM.
- **Il webview** è una pagina isolata con il canvas e non ha API di VS Code.

I due mondi si parlano solo con messaggi, e ognuno valida quelli che riceve.
La CSP è la lista di ciò che la pagina può caricare: noi partiamo da "niente".

**Formula.** `default-src 'none'; img-src ${cspSource} data: blob:; style-src ${cspSource}; script-src 'nonce-N'`,
con N casuale a ogni caricamento.

**Esempio.** Uno `<script>` iniettato senza il nonce non viene eseguito.
`{type: "eval"}` viene scartato da `parseHostMessage`.

**Test.** `test/extension/host.test.ts` (CSP e handshake ready → init) e
`test/shared/pets.test.ts` (messaggi).

## DPR frazionario

**Intuizione.** Un pixel della pixel art deve coprire un numero intero di pixel
dello schermo. Altrimenti alcune colonne vengono larghe 3 e altre 4, e lo sprite
"trema" quando si muove.

**Formula.** `k = round(s·dpr)` pixel di schermo per ogni pixel d'arte; la
dimensione CSS è `k/dpr`.

**Esempio.** Con zoom al 125 % e taglia medium (s = 3): 3.75 → k = 4, cioè 3.2 px
CSS, il 6.7 % più grande. Con dpr 2: k = 6, esattamente 3 px.

**Test.** `test/engine/world.test.ts`, "rounds the device scale…".

## Specificità CSS

**Intuizione.** Quando due regole CSS colpiscono lo stesso elemento, vince la più
_specifica_. Solo a parità di specificità decide l'ordine nel file. Con il tema
ad alto contrasto chiaro, il body ha _due_ classi.

**Formula.** La specificità si conta come (id, classi, tipi):

- `.vscode-high-contrast .bubble` vale (0,2,0);
- `.vscode-high-contrast.vscode-high-contrast-light .bubble` vale (0,3,0), e
  vince sempre.

**Esempio.** In `media/webview.css` la regola per l'alto contrasto chiaro sta
_prima_ di quella generica e vince comunque: il bordo del fumetto è blu
(`#0f4a85`) e non arancione.

**Test.** Da verificare a mano nell'editor con un tema "High Contrast Light".
Un test automatico arriverà con `@vscode/test-electron` in Fase 4.

## Parallasse

**Intuizione.** Dal finestrino di un treno le cose lontane sembrano muoversi
piano e quelle vicine veloci. Dividendo la velocità per la profondità, un
disegno piatto acquista spessore.

**Formula.** `v_layer = v/z`, con la posizione che "ricomincia" dall'altro lato:
`x(t) = ((x₀ + (v/z)·t + w) mod (W + w)) − w`.

**Esempio.** Con v = 6 px/s, uno strato a z = 2 scorre a 3 px/s e uno a z = 8 a
0.75 px/s, cioè quattro volte più lento.

**Test.** `test/engine/world.test.ts`, "drifts parallax layers at v/z…".

## Media mobile esponenziale (la spazzolata)

**Intuizione.** Per capire se stai davvero spazzolando il pet, non basta un
singolo scatto del mouse: serve un movimento costante. La media mobile
esponenziale "dimentica" pian piano il passato, e così un colpo isolato non
conta.

**Formula.** `r ← r + (v − r)·(1 − e^(−dt/τ))`. Con un movimento costante
`r(t) = v·(1 − e^(−t/τ))`, e r supera la soglia θ dopo `τ·ln(v/(v − θ))`.

**Esempio.** Con τ = 0.4 s, v = 60 px/s e θ = 40 px/s, la soglia arriva a
0.44 s; con altri 0.8 s sopra soglia il pet è felice.

**Test.** `test/engine/world.test.ts`, "brushing reaches its smoothed rate…".

## Property-based testing

**Intuizione.** Un test classico controlla un esempio scelto da noi. Un property
test controlla una _legge_ su centinaia di esempi generati a caso, e quando
fallisce riduce l'input al caso più piccolo che la rompe.

**Formula.** ∀x ∈ X: P(x). Per esempio, per ogni lista di pet x vale
`import(export(x)) = x`; per ogni colore c, `gamutMap(c)` è nel gamut e ha la
stessa L e la stessa h.

**Esempio.** fast-check genera 200 liste di pet casuali (nomi, specie,
accessori) e 100 lanci di stella con e, attrito e velocità casuali: l'energia
non cresce mai.

**Test.** `test/property/properties.test.ts`.
