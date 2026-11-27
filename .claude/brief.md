> **Nota (27/11/2026)**: questo è il brief originale, conservato senza modifiche. Il nome provvisorio `sugarcloud` è diventato **`marshmeadow`** ("Marshmeadow Pets"), e la variante del pony `earth` è diventata **`trotter`**. In caso di conflitto valgono le decisioni registrate in `CLAUDE.md`.

# Prompt Claude Code: `sugarcloud`, animaletti pastello per VS Code e VSCodium

Sei il mio co-sviluppatore su un progetto open-source: un'estensione per VS Code e VSCodium, nome provvisorio `sugarcloud` (display name "Sugarcloud Pets"). Lo spirito è quello di vscode-pets, ma l'identità è tutta sua: mondi rosa e pastello, arcobaleni e nuvole di zucchero filato, con un cast di personaggi **completamente originali** (pony pastello, creature kawaii tonde e animaletti di palazzo da coccolare e vestire).

## Il riferimento, e perché non deve diventare "vscode-pets ma rosa"
vscode-pets (`tonybaloney/vscode-pets`, MIT) è il modello da studiare. Mostra pet in pixel art in una webview nell'Explorer o nel pannello e offre temi di sfondo (forest, castle, beach, winter) e taglie da nano a large. I comandi principali sono `start`, `spawn-pet`, `throw-ball`, `roll-call`, `delete-pet(s)` ed `export/import` della lista. Gli sprite sono GIF disegnate da artisti diversi, ognuno con i propri crediti. Il nostro vantaggio deve essere tecnico e verificabile:
1. **Sprite come codice**: ogni sprite è una griglia di caratteri e ogni carattere corrisponde a uno slot di palette. Le varianti di colore nascono da un palette swap e non richiedono nuovi disegni. Il repo non contiene binari, e aggiungere un pet significa aggiungere un file di testo che si può rivedere in una PR.
2. **Palette generate in OKLCH**: da 2–3 colori base il generatore ricava ombre e luci con hue shifting. Ogni ambiente ha una versione giorno e una notte, generate e scelte in base al tema di VS Code.
3. **Comportamento come catena di semi-Markov**: ogni specie ha le sue probabilità di transizione, testabili, e un report calcola quanto tempo il pet passa in ogni stato ("quanto dorme il mio pony?").
4. **Fisica semplice ma corretta**: timestep fisso, rimbalzi con coefficiente di restituzione, inseguimento con steering.
5. **Leggero e rispettoso**: va in pausa quando non è visibile, rispetta `prefers-reduced-motion` e non usa né rete né telemetria.
6. **Reazioni al lavoro**, opzionali: cuori quando salvi, un arcobaleno quando i problemi del workspace scendono a zero.

## Regola d'oro sui personaggi (non negoziabile)
Personaggi, ambienti, nomi e icone sono tutti originali. Non usare personaggi, nomi, loghi, slogan o design riconoscibili di franchise esistenti (cartoni, giocattoli, app, videogiochi), nemmeno ridisegnati o presentati come "ispirati a". Se un design ti sembra somigliare a un personaggio noto, cambialo e dimmelo. Nessun nome di marchio deve comparire in README, `package.json` (keywords comprese), topic GitHub o messaggi di commit. Gli asset di vscode-pets appartengono ai loro autori e non vanno riusati. Se riusi codice MIT di vscode-pets, conserva il copyright notice in un file `NOTICE`, ma preferisci scrivere il tuo.

## Il cast (bozza: rifiniscilo, ma resta originale)
Il cast è diviso in tre famiglie. L'MVP ne implementa una sola specie; le altre arrivano in Fase 3.

**Pony pastello** (`pony`): pony chibi con 3 varianti di corpo.
- `earth` trotta e fa piccoli salti.
- `winged` vola oscillando in modo sinusoidale e lascia una scia di stelline e nuvolette.
- `horned` sprizza scintille a stella quando è felice.

Le palette hanno nomi di dolci (`strawberry`, `mint`, `lemon`, `blueberry`, `peach`, `cotton`) e la criniera è in un pastello a contrasto.

**Creature kawaii** (`kawaii`): mascotte tonde e morbide, inventate da noi.
- `mochi` è un gattino a forma di mochi, in quattro gusti: sakura, matcha, black sesame, vanilla.
- `bun` è un coniglietto con orecchie lop e coda a cuore.
- `puff` è un agnellino-nuvola che fluttua e, quando è contento, fa piovere coriandoli.

**Animaletti di palazzo** (`royal`): `kitten` a pelo lungo e `pup` toy.
- Il **dress-up** offre tiara, fiocco, collana di perle, mantellina e occhiali a cuore.
- La **pamper mode** permette di spazzolarli col mouse, dare un dolcetto e fare un bagnetto di bolle.

Principio di design: nessuna meccanica di colpa. I pet non si ammalano, non scappano e non diventano tristi se non apri l'editor per una settimana.

## Ambienti (ognuno in versione giorno e notte)
- `strawberry-meadow`: prato rosa con fiori, funghetti e un arcobaleno sullo sfondo. È l'ambiente dell'MVP.
- `cotton-candy-sky`: cielo rosa-lilla con nuvole-piattaforma su cui si posano i pet alati.
- `sugar-castle`: un castello pastello originale, la casa naturale dei royal pets.
- `starlight-dream`: notte color prugna con stelle che brillano e un'aurora arcobaleno.
- `auto`: segue il tema di VS Code, cioè giorno con i temi chiari, notte con quelli scuri e palette ad alto contrasto con i temi HC.

Ancore cromatiche **indicative** in OKLCH (L, C, h), da verificare e calibrare:

| Colore | L | C | h |
|---|---|---|---|
| rosa | 0.88 | 0.09 | ~355° |
| lilla | 0.85 | 0.08 | ~310° |
| menta | 0.90 | 0.07 | ~165° |
| pesca | 0.88 | 0.08 | ~55° |
| burro | 0.94 | 0.08 | ~95° |
| cielo | 0.88 | 0.06 | ~230° |

Per la notte: stessa tinta h, L tra 0.22 e 0.35, croma ridotta di circa il 30%.

## Fase 0: verifica prima di scrivere codice (poi fermati)
1. **vscode-pets**: studia l'architettura (extension host e webview, protocollo dei messaggi, persistenza dei pet, rendering, come si aggiunge un pet, come funzionano i temi) e le issue aperte più votate. Guarda anche 2–3 derivati, come codachi, e cosa aggiungono. Riassumi in una tabella: idee da riusare e cose che facciamo diversamente.
2. **Prior art**: cerca estensioni con pet "carini" o pastello su Marketplace e Open VSX. Se esiste già qualcosa di simile, dimmi in cosa ci distinguiamo davvero.
3. **Documentazione attuale di VS Code**, da verificare sulla versione corrente e non a memoria:
   - `registerWebviewViewProvider`;
   - `contributes.views` con `type: "webview"` nell'Explorer, e un view container nel pannello;
   - CSP con nonce e `webview.cspSource`, `localResourceRoots`;
   - `getState`/`setState`, e il costo di `retainContextWhenHidden`;
   - `activeColorTheme` e `ColorThemeKind`, con le classi `vscode-light`/`vscode-dark`/`vscode-high-contrast` sul body;
   - `vscode.l10n`;
   - gli activation events impliciti;
   - il supporto web (entry `browser`).
4. **Pubblicazione**: VS Marketplace (`@vscode/vsce` e la procedura di autenticazione attuale) e Open VSX (account Eclipse, accordo publisher, namespace, CLI `ovsx`).
5. **Nome**: verifica che `sugarcloud` sia libero su Marketplace, Open VSX, npm e GitHub. Se è occupato, proponi 3 alternative (ad esempio `sprinkle-pets`, `pastel-paddock`, `marshmeadow`).
6. **Licenze** di ogni dipendenza. L'obiettivo è zero dipendenze runtime nel webview.
7. Scrivi un report di massimo 1 pagina, poi fermati e aspetta il mio ok.

## Fase 1: il motore (TypeScript puro, niente DOM, in TDD)
`src/engine/` non dipende né da `vscode` né dal DOM, quindi si testa in Node.

**1.1 RNG deterministico.** Usa `mulberry32(seed)` e fai passare da lì tutta la casualità, così i test sono riproducibili.

**1.2 Formato degli sprite come codice** (`pets/<family>/<species>.pet.ts`)
- Griglie di caratteri, con frame di 32×32 (oppure 24×24: proponi tu e motiva). Slot di base:
  - `.` trasparente, `o` contorno;
  - `b` corpo, `B` ombra del corpo, `h` luce del corpo;
  - `m` criniera/accento, `M` ombra dell'accento;
  - `e` occhio, `w` riflesso, `c` guanciotte.
- Animazioni per stato (idle, walk, run, sit, sleep, jump, fly, happy, eat…), nella forma `{ frames, fps, loop }`.
- Anchor point per frame (`head`, `neck`) a cui agganciare gli accessori. Con il flip orizzontale l'anchor si specchia: x' = w − 1 − x.
- Validatore: tutte le righe hanno la stessa larghezza, compaiono solo caratteri noti, tutti i frame hanno la stessa dimensione, gli anchor stanno dentro i bordi e ogni stato obbligatorio è presente. Se uno sprite non è valido, la CI fallisce.

**1.3 Palette e rampe in OKLCH**
- Conversioni sRGB ↔ lineare ↔ OKLab ↔ OKLCH scritte e testate, con errore di round-trip < 1/255.
- Rampe con hue shifting: per le ombre L − ΔL con la tinta ruotata verso viola-blu, per le luci L + ΔL con la tinta verso il giallo caldo. Se un colore esce dal gamut sRGB, riduci C per bisezione tenendo fissi L e h.
- La trasformazione giorno→notte è una funzione documentata e testata.
- Il testo di fumetti ed etichette deve avere contrasto WCAG ≥ 4.5:1, in entrambe le varianti.

**1.4 Comportamento: catena di semi-Markov**
- Per ogni specie definisci:
  - gli stati S;
  - la matrice di transizione P, le cui righe sommano a 1 (test con tolleranza 1e-9);
  - il tempo di permanenza T_i di ogni stato, con una distribuzione dichiarata (ad esempio uniforme in [a, b]).
- `npm run behavior-report`:
  - calcola la distribuzione stazionaria π (πP = π, Σπ_i = 1) con power iteration, dopo aver verificato che la catena sia irriducibile e aperiodica;
  - calcola la frazione di tempo in ogni stato come π_i·E[T_i] / Σ_j π_j·E[T_j], perché i tempi di permanenza pesano;
  - confronta il valore teorico con una simulazione Monte Carlo seedata; lo scarto deve essere < 1%.
- Gli eventi (stella lanciata, mouse, salvataggio) interrompono la catena secondo una priorità; poi la catena riprende.

**1.5 Fisica e movimento**
- **Timestep**: fisso, dt = 1/60 s, con accumulatore e interpolazione nel rendering (Glenn Fiedler, "Fix Your Timestep!"). Quando la finestra torna visibile limita l'accumulatore, per evitare la "spirale della morte".
- **Camminata**: x ← x + v·dt. Ai bordi il pet rimbalza e lo sprite cambia direzione.
- **Volo**: y(t) = y₀ + A·sin(2πft + φ), con φ casuale per ogni pet così non oscillano tutti insieme. Il battito d'ali è sincronizzato con la fase.
- **Stella lanciata** (l'equivalente della pallina):
  - Si muove come un proiettile con gravità g. A ogni rimbalzo v_y ← −e·v_y, con 0 < e < 1, più un attrito orizzontale.
  - Dimostra in `docs/math.md` che le altezze calano come h_{n+1} = e²·h_n e che il tempo totale è una serie geometrica che converge: T_tot = t₀·(1 + e)/(1 − e), dove t₀ è la prima caduta. Sono infiniti rimbalzi in tempo finito, come nel paradosso di Zenone; per questo serve una soglia |v| < ε che ferma la stella.
  - Test: l'energia meccanica non cresce mai.
- **Inseguimento**: steering "seek/arrive" (Reynolds 1999) con velocità massima per specie. I pet alati intercettano la stella in volo prevedendone la traiettoria: cerca il minimo t per cui |p_stella(t) − p_pet| ≤ v_max·t, prima su una griglia e poi raffinando per bisezione.
- **Particelle** (cuori, stelline, coriandoli, bolle): un object pool a dimensione fissa, così il loop non produce garbage. Ogni particella ha vita T e trasparenza α(t) = 1 − t/T, e c'è un tetto al numero totale.

**1.6 Arcobaleno** (`render/rainbow.ts`)
- N bande disegnate come archi concentrici di raggio r_i = R − i·w.
- Tinte equispaziate in OKLCH, con L e C costanti: un pastello vero, non RGB saturo.
- Il rosso sta all'esterno, come nell'arcobaleno primario reale (circa 42° dal punto antisolare).
- Uno shimmer lento ottenuto facendo scorrere una fase.
- Opzionale: un secondo arco più tenue con i colori in ordine inverso, come l'arcobaleno secondario.

**Checkpoint 1.** `npm run sprites:preview` genera una galleria HTML/PNG, renderizzata in Node con un encoder PNG in puro JS (niente dipendenze native). Mostra il pony nelle 3 varianti di corpo × 2 palette, con tutte le animazioni, a scala 1× e 4×. Proponimi 2 direzioni stilistiche (ad esempio contorno scuro o selout colorato, 24 o 32 px). Poi fermati.

## Fase 2: estensione MVP (una specie, un ambiente)
- **Architettura**: extension host (`src/extension/`) e webview (`src/webview/`), compilati in due bundle esbuild (uno per Node, uno per il browser). Il protocollo dei messaggi è una discriminated union tipizzata, validata in ingresso da entrambi i lati.
- **View**: un `WebviewViewProvider` nell'Explorer (default) oppure nel pannello, secondo il setting `position`.
- **CSP stretta con nonce**:
  - `default-src 'none'`;
  - script solo con nonce;
  - immagini solo da `webview.cspSource data: blob:`;
  - niente `eval` e nessuna risorsa remota.
- **Rendering**: canvas 2D con `imageSmoothingEnabled = false`. Gli sprite vengono pre-renderizzati e messi in cache per ogni combinazione di specie, palette, frame e scala.
- **Pixel nitidi anche con devicePixelRatio frazionario** (1.25, 1.5): scegli la scala fisica k = round(s·dpr) e imposta la dimensione CSS a k/dpr. Spiega in `LEARNING.md` perché altrimenti i pixel escono di larghezze diverse.
- **Stato**: la lista dei pet sta in `globalState`, che è la fonte di verità lato estensione; il webview usa `setState` per ripristinarsi in fretta. Niente `retainContextWhenHidden`, a meno che tu non lo giustifichi. Il loop si ferma quando la view non è visibile (`onDidChangeVisibility` e `visibilitychange`).
- **Comandi** (categoria "Sugarcloud"):
  - `start`;
  - `spawnPet`: QuickPick specie → variante → palette → nome, con un nome casuale carino generato da sillabe come default;
  - `removePet`, `removeAllPets`;
  - `throwStar`, `rollCall`;
  - `exportPets`, `importPets`: JSON con schema versionato e validazione;
  - `changeEnvironment`.

  Nella title bar della view metti tre pulsanti: +, stella e cestino.
- **Impostazioni** (`sugarcloud.*`):
  - `environment` (incluso `auto`);
  - `petSize`: small/medium/large, tradotte in una scala intera;
  - `position`;
  - `particles`: `full`/`reduced`/`off`;
  - `maxPets`.
- **Interazioni**: con l'hover compare un fumetto con emoji o frasi dolci; con il click il pet fa un saltello felice e spuntano cuori. L'hit test è pixel-perfect sulla maschera del frame corrente: lo sprite è una griglia, quindi basta leggere la cella.
- **Accessibilità e prestazioni**: con `prefers-reduced-motion` niente parallax, meno particelle e animazioni più lente. Gli FPS si possono limitare a 30. Misura la CPU con 1, 5 e 10 pet e riporta i numeri.
- **Compatibilità**: deve funzionare allo stesso modo in VS Code e in VSCodium. Prova anche la versione web, se la Fase 0 dice che è fattibile.

**Checkpoint 2.** Un `.vsix` installabile e una GIF breve. Poi fermati.

## Fase 3: contenuti e magia
- **Le altre specie e gli altri ambienti**: le specie kawaii e royal e i 3 ambienti mancanti, con parallax a 2–3 livelli. La velocità di un livello è inversamente proporzionale alla profondità: v_layer = v/z.
- **Dress-up**: gli accessori sono sprite agganciati agli anchor e salvati per ogni pet. Più accessori possono stare insieme, con un ordine di disegno definito.
- **Pamper mode** per i royal pets:
  - la spazzolata si misura come lunghezza del percorso del puntatore sopra la hitbox, al secondo; oltre una soglia partono le scintille;
  - il dolcetto attiva l'animazione `eat`;
  - nel bagnetto le bolle salgono con un'accelerazione verso l'alto e un'oscillazione laterale.
- **Reazioni al lavoro**: tutte disattivabili, e senza mai leggere il contenuto dei file (solo eventi e conteggi).
  - Quando salvi un file, il pet fa cuoricini.
  - Quando gli errori del workspace scendono a 0, compare un arcobaleno celebrativo.
  - Promemoria pausa opzionale (`breakReminderMinutes`, default 0, cioè disattivato): un pet sbadiglia e propone di sgranchirsi, senza mai insistere.
- **Localizzazione**: inglese e italiano (`package.nls.*.json` e `l10n/`).

## Fase 4: qualità e rilascio
- **Strumenti**: TypeScript strict, Node LTS, npm o pnpm (motiva la scelta), vitest e fast-check, ESLint e Prettier.
- **Test d'integrazione** con `@vscode/test-electron`: comandi registrati, view risolta, import/export in round-trip.
- **Property test**:
  - ogni sprite è valido;
  - ogni matrice è stocastica;
  - le palette generate stanno nel gamut e rispettano il contrasto;
  - l'energia della stella non cresce;
  - import(export(x)) = x.
- **GitHub Actions**: su ogni PR girano lint, test, validazione degli sprite, behavior report e build del `.vsix`. Il workflow di release su tag deve essere pronto, ma **la prima pubblicazione la faccio io**, a mano.
- **`docs/math.md`**: ogni formula con derivazione e fonte (Ottosson 2020 per OKLab, WCAG 2.x, Fiedler per il timestep, Reynolds 1999 per lo steering, la teoria delle catene di Markov). Non inventare citazioni: se non sei sicuro, scrivi TODO.
- **`CONTRIBUTING.md`**: "aggiungi un pet in un file", con template, validatore e anteprima. Ogni pet dichiara autore e licenza nel proprio file, e la CI lo controlla. Aggiungi un issue template "New pet proposal" e la label `good first pet`.
- **File del repo**: `CHANGELOG.md` con semver, `LICENSE` MIT, `CODE_OF_CONDUCT.md`, `SECURITY.md`.
- Codice, README e docs sono in inglese; `LEARNING.md` è in italiano.

## README (deve far sorridere in 5 secondi)
- In alto, una GIF dei pet in un prato rosa sotto l'arcobaleno, seguita da una riga di pitch.
- Installazione per VS Code e per VSCodium.
- Una tabella del cast.
- Una sezione "Why it's different": sprite come codice, palette generate, comportamento come catena di Markov, con link al report.
- Una sezione "Add your own pet in 10 minutes".
- L'icona dell'estensione è un disegno originale.

## Cosa NON fare
- Nessun personaggio, nome, logo o design riconoscibile di franchise esistenti: né nel codice, né negli asset, né nella documentazione o nei metadati (vedi la regola d'oro).
- Non copiare asset grafici da vscode-pets o da altre fonti. Ogni pixel nasce in questo repo, oppure arriva da un contributor che ne dichiara la licenza.
- Nessuna chiamata di rete, nessuna telemetria, nessuna lettura del contenuto dei file dell'utente.
- Nessuna meccanica che punisca chi non apre l'estensione.
- Nessuna funzionalità fuori scope senza chiedermelo. Non pubblicare nulla e non creare account o token senza la mia conferma esplicita.

## Insegnami mentre costruisci
Sto imparando. Tieni un `LEARNING.md` in italiano con un paragrafo per ogni concetto, seguendo sempre lo stesso schema: intuizione → formula → esempio numerico con i nostri valori → test che lo verifica. I concetti da coprire:
- extension host, webview e CSP;
- sprite come dati e palette swap;
- OKLCH e hue shifting;
- catene di Markov, distribuzione stazionaria e semi-Markov;
- timestep fisso e interpolazione;
- restituzione e serie geometrica;
- steering;
- object pool e garbage collector;
- pixel nitidi con DPR frazionario;
- coordinate polari e geometria dell'arcobaleno.

Alla fine di ogni fase fammi 3 domande per verificare che ho capito.

## Deliverable finali
- Un repo pubblicabile, con un `.vsix` funzionante in VS Code e in VSCodium.
- La galleria degli sprite, `docs/math.md` e il behavior report.
- Il README con GIF, cast, istruzioni di installazione e "add your own pet".

Lavora per fasi, con commit piccoli e chiari, e fermati a ogni checkpoint.
