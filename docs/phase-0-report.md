# Fase 0: report di verifica (27 novembre 2026)

> **Approvato il 27/11/2026.** Decisioni prese:
>
> - nome `marshmeadow` ("Marshmeadow Pets"), publisher `alessandracosteant`;
> - varianti del pony `trotter`/`winged`/`horned`, nessun simbolo sul fianco;
> - npm, Node 26 LTS (con fnm), `engines.vscode ^1.90.0`, supporto web incluso.
>
> I dettagli sono in [CLAUDE.md](../CLAUDE.md).

## 1. vscode-pets e i suoi derivati

**vscode-pets** (v1.37, MIT, 4,2k★, circa 2,8 milioni di installazioni).

- **View**: un `WebviewViewProvider` nell'Explorer; con `position: panel` usa invece un `WebviewPanel`, cioè un tab dell'editor.
- **Messaggi**: oggetti `{command: string}`, senza tipi e senza validazione.
- **Ritmo**: lo detta l'extension host, con un `setInterval` di 100 ms che invia `postMessage({command:'tick'})`.
- **Sprite**: ogni pet è un `<img>` con una GIF a 8 fps per ogni combinazione colore×stato (il cane da solo ne ha 41). Aggiungere un pet vuol dire toccare le GIF, una classe TS, gli enum in `types.ts`, l'enum in `package.json` e le traduzioni.
- **Comportamento**: lista di `possibleNextStates` scelti in modo uniforme, durata misurata in tick.
- **Persistenza**: 3 array paralleli in `globalState` con `setKeysForSync`.
- **Rendering e accessibilità**: la CSP ha il nonce ma consente `img-src https:`, e manca il supporto a reduced motion.

**Issue più votate** (comprese quelle chiuse; ne restano aperte solo 25 per via dello stale bot): dare da mangiare e premiare (#18 "feed with commits", #3 "treats"), "no need for another panel" (#4), attività stile Tamagotchi (#137), uccelli che volano (#931), Open VSX (#9) e palline multiple (#491).

**Derivati**:

- _codachi_ (MIT): un mostro nasce da un uovo e guadagna XP mentre scrivi.
- _Fluffle Friends_: disegno vettoriale su canvas, pixelato a runtime, con sfondo "bubblegum"; 246 installazioni, nessun repo pubblico.
- _vscode-pokemon_: un fork che usa un franchise, cioè proprio quello che noi non facciamo.

| Riusiamo                                                                                | Facciamo diversamente                                                                                                               |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| WebviewView nell'Explorer e pulsanti nella title bar                                    | loop `requestAnimationFrame` nel webview con timestep fisso; l'host non manda tick (a una webview nascosta i messaggi non arrivano) |
| `globalState` con `setKeysForSync`                                                      | un solo array di oggetti, con schema versionato                                                                                     |
| throw, roll-call, export/import                                                         | protocollo a union discriminata, validato da entrambi i lati                                                                        |
| `vscode.l10n` e `package.nls`                                                           | CSP senza `https:`; solo canvas e `data:`/`blob:`                                                                                   |
| entry `browser`                                                                         | sprite come testo e palette swap (0 binari); semi-Markov con report; reduced motion                                                 |
| Finley (`pixel-art.json` più un generatore ImageMagick) è l'idea più vicina alla nostra | noi rasterizziamo a runtime, senza tool esterni                                                                                     |

## 2. Prior art

Su Marketplace e Open VSX ci sono decine di estensioni con pet, molte legate ad agenti AI. Quelle "carine" o pastello sono Fluffle Friends, Veyra Pets (71 download) e Pixel Code Kitty. Nessuna combina pony e creature kawaii originali con palette generate, temi giorno/notte/HC automatici e un comportamento misurabile. **Rischio**: Fluffle Friends ha già l'estetica "bubblegum", quindi il rosa da solo non basta; ci distinguono il cast e la tecnica.

## 3. VS Code (verificato su `vscode.d.ts` del ramo main, 1.149, sui docs e sui sample ufficiali)

- **View**: `views.explorer: [{type: "webview", id}]`, con `registerWebviewViewProvider`. Per il pannello serve `viewsContainers.panel` più una view con un `when` su una context key.
- **Ciclo di vita della WebviewView**: quando la view viene nascosta o collassata, il contesto JS viene **distrutto**. Con `retainContextWhenHidden` gli script vengono solo sospesi, ma il costo in memoria è alto, e anche così _"you cannot send messages to a hidden webview"_. Quindi niente retain: ripristino da `getState` e `globalState`.
- **CSP** come nel sample ufficiale: `default-src 'none'; script-src 'nonce-…'`. `localResourceRoots` resta limitato a `dist/`. `acquireVsCodeApi()` va chiamato una sola volta.
- **Temi**: `ColorThemeKind` vale Light=1, Dark=2, HighContrast=3, HighContrastLight=4. Il body ha la classe `vscode-light`, `vscode-dark` o `vscode-high-contrast`; con HC Light riceve **sia** `vscode-high-contrast-light` **sia** `vscode-high-contrast`. Inoltre riceve `vscode-reduce-motion`, da rispettare insieme alla media query. _Decisione_: per HC Light usiamo il selettore `.vscode-high-contrast.vscode-high-contrast-light`, in modo che decida la specificità e non l'ordine delle regole. Nel webview un `MutationObserver` osserva le classi del body e cambia palette quando cambia il tema.
- **Attivazione**: è implicita da 1.74 per i comandi e le view, quindi non serve `activationEvents`. `vscode.l10n` esiste da 1.73. Propongo `engines.vscode ^1.90.0`; VSCodium è a 1.143.
- **Web**: è fattibile (vscode-pets lo fa già). Serve un bundle unico per webworker nell'entry `browser`, testato con `@vscode/test-web`.

## 4. Pubblicazione

- **VS Marketplace**: i **PAT globali di Azure DevOps vengono ritirati il 27 gennaio 2027**. _Correzione_: la data era il 1° dicembre 2026, ma è stata rinviata con l'aggiornamento del 23/10 sul [blog di Azure DevOps](https://devblogs.microsoft.com/devops/retirement-of-global-personal-access-tokens-in-azure-devops/). La pagina "Publishing Extensions" di VS Code riporta ancora la vecchia data.
  - Per la prima pubblicazione, che fai tu: upload manuale del `.vsix` dalla pagina del publisher.
  - Per il workflow di release: Trusted Publishing da GitHub Actions (`vsce publish --oidc`, con `id-token: write`).
  - L'ID del publisher non si può cambiare. Icona e immagini del README non possono essere SVG, e le immagini del README devono essere servite in https.
- **Open VSX** (gestito dall'Eclipse Foundation):
  1. account Eclipse con _lo stesso_ username GitHub;
  2. login su open-vsx.org;
  3. firma del Publisher Agreement;
  4. creazione di un token;
  5. `npx ovsx create-namespace <publisher>`;
  6. `npx ovsx publish x.vsix -p <token>`.

  La verifica del namespace si richiede a parte.

## 5. Nome

`sugarcloud` è libero su Marketplace, Open VSX e npm. Lo username GitHub `sugarcloud` esiste già, anche se l'account è vuoto. Soprattutto, **SugarCloud è la piattaforma cloud di SugarCRM**: un software, quindi c'è un rischio di marchio. Lo sconsiglio. Ho scartato anche "Pastel Pets", che è una linea di giocattoli Crayola. Ecco 3 alternative, libere su npm, Open VSX, Marketplace e GitHub:

1. **`marshmeadow`**, "Marshmeadow Pets": unico omonimo una fattoria di NY. **Scelto il 27/11.**
2. `sprinkle-pets`
3. `pastel-paddock`

## 6. Licenze (tutte dipendenze di sviluppo; a runtime sono 0)

- **MIT**: esbuild, vitest, fast-check, eslint, typescript-eslint, prettier, @vscode/test-electron, @vscode/test-web, @vscode/vsce.
- **TypeScript 6.0.x** (Apache-2.0): la 7.0 è uscita, ma typescript-eslint 8.74 richiede una versione inferiore alla 6.1.
- **ovsx** (EPL-2.0): solo come CLI via npx, non viene incluso nel pacchetto.
- **Encoder**: il PNG lo scriviamo noi con `node:zlib`; per la GIF scriviamo un encoder LZW nostro, oppure usiamo `gifenc` (MIT) come dipendenza di sviluppo.

## 7. Rischi e decisioni

- **Node non è installato** in questa shell, che sembra girare nel Flatpak di VSCodium. Serve Node 26 LTS prima della Fase 1, e `@vscode/test-electron` dentro un Flatpak potrebbe dare problemi. _Risolto_: Node 26 si installa con fnm sull'host (`.node-version` più `engines.node`), e Claude Code d'ora in poi gira fuori dal Flatpak.
- **Pony**: "earth pony" è un termine identificativo di un noto franchise di pony pastello, e il trio terra/ali/corno con un simbolo sul fianco è un suo tratto distintivo. Propongo di rinominare `earth` in `trotter`, di non mettere simboli sul fianco e di usare una silhouette diversa: corpo a fagiolo, zampette corte e criniera a nuvola. In Fase 3 il "gatto mochi" rosa va confrontato con i personaggi sticker esistenti.
- **npm, non pnpm**: vsce dà per scontato npm, e con 0 dipendenze runtime pnpm non porta vantaggi.
