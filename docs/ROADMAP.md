# Roadmap — la coda di The Sixth Ember

Questo file è **l'unica coda**: dice *cosa si fa dopo*. Non racconta e non spiega.
Il racconto sessione per sessione e il dettaglio di ogni voce aperta stanno in
`docs/piano-risanamento.md` (archivio e sezione «Aperto — tutto post-lancio»):
qui ogni voce è **un titolo e un rimando**, mai una copia del testo. Due copie
della stessa lista invecchiano in modo diverso, e nessun test le rilegge.

Una sessione = un compito = un branch. Si apre con `/apri-sessione`, si chiude
con `/chiudi-sessione`.

Ultimo aggiornamento: 11/12/2026, alla chiusura di SS (**ultima sessione chiusa: UU, 11/12/2026**).

## Prossima sessione

**Resti della vista telefono:** bottoni 0-3 di Ultimo Rispetto piccoli; a cumulativo il bollino ①② va a capo a 360; «Fails (...)» non tradotto. Piano, sezioni SS e UU.

**Rework matrice e dettaglio: fatto (S1, S2, S3).** Restano i minor in `docs/piano-risanamento.md`, sezione MM (parte S3), e le decisioni di Simone sotto. Non rigenerati `lighthouse:gen`, `og:gen` e `layout:gen` (vedi decisioni).

**Pannello slot, restano:** sotto-riga di Ultimo Rispetto/Pietrataglio sotto la mossa; precisione ed effetto delle mosse (serve una fonte, `moves.json` non li ha); un test SSR dei popup con clic; identificare il nodo di `color-contrast` nel registro Lighthouse.

**I quattro flussi rimasti di L** (piano, sezione L e «KK»): lampo di inglese
all'avvio, font Inter, telefono, passo «cancella il set». Sigla nuova (OO?):
KK, LL e NN sono già state usate, e `.claude/mockup-KK/` esiste. Prima va contato quanti hanno già un test (provvisorio: uno
parziale, tre nessuno) e sommata a mano la lista (17 voci contro 18).

**Prima, se Simone li ha pronti:** strumenti e moveset di M-C (Megapietre, semi
dei campi, Elmo Roccioso, Palloncino, mosse di Archaludon e Politoed). Le cinque
Mega di KK non hanno ancora una Megapietra che le attivi.

## Decisioni aperte di Simone

- Logo grande dell'anteprima generato con Gemini: condizioni d'uso non verificate (piano, sezione QQ)
- «Solo KO» e Focalnastro/Robustezza a PS pieni (piano, sezione QQ)
Non sono lavoro per Claude: sono scelte che sbloccano lavoro. Una decisione si
scrive come domanda (cosa cambia se scegli in un modo o nell'altro).
- **Icone Nintendo**: unico elemento che può fermare il lancio; da risolvere prima di registrare `sixthember.gg` (`SCORCIO = false` in `gen-og-image.mjs` produce l'anteprima senza). Dettaglio: CLAUDE.md «Dove siamo».
- **Metrica gzip** da fissare per il criterio di E (Vite o `gzip -c`: differiscono di ~5 kB).
- **Rework S2**: nel pannello laterale 721–1180 px la seconda cella del cumulativo (verso t2) può stare sotto il pannello (98–174 px coperti): da tastiera si raggiunge, col mouse no. Va bene o serve un'altra soluzione (es. pannello più stretto, o chiudibile senza perdere la prima cella)? «Lanciafiamme» si spezza a metà parola nelle card mosse (già in `modern` a 360 px, ora visibile anche nel laterale): lo correggo in S3?
- **Rework S3**: riga delle condizioni a 360 px in italiano: il caso più lungo («Distortozona · 1 avversario · Nebbioso · Pioggia») si tronca di 47 px (a 414 ci sta; in inglese ci sta): vuoi togliere l'etichetta «Condizioni» sotto i 400 px? Rigenerare `lighthouse:gen` (misura il sito PUBBLICATO: dopo il deploy), `og:gen` (l'anteprima fotografa la matrice, resta la questione delle icone Nintendo) e `layout:gen` (il banco conta 21 «testo tagliato» a 360 px, nomi troncati apposta): quando, e con quale base?
- **GitHub**: descrizione, homepage e topics del repository.
- **Rework S1**: accettare 21 come nuova base di «testo tagliato» a 360 px (nomi troncati apposta) o far ignorare al banco i troncamenti con `title`? Le righe a 360 px restano alte 82–114 px (mockup 61): va bene, o serve un mockup più compatto? Tipo, bordo e HKO nella cella non c'erano mai: li vuoi?

## Candidate (dal piano, sezione «Aperto — tutto post-lancio»)
Un rimando per voce; il dettaglio sta nel piano.
- Resti dell'audit vectorlab (LL): `layout:gen` da rigenerare dopo il testo a 12 px; `TopBar`/`DebugPanel` senza anello di focus; aree 44 px sovrapposte sul tocco, mai provate su un telefono; italiano, «Solo nomi» e set personalizzati da ispezionare
- `forme:gen` non idempotente (KK): `slowbro-mega` f01→f02, otto fonti cambiate, due note cancellate; la deriva non è indagata
- Statistiche delle cinque Mega di M-C da ricontrollare contro il gioco (KK): fonte unica, pokemondb
- Flussi utente a mano (nella tabella «Prima del lancio pubblico» era «la prima cosa in lista»)
- Chat 7: PWA (dalla stessa tabella)
- Tre test sensibili al carico della macchina (S): misurare quanto oscillano prima di scegliere una soglia
- `ncp:gen` non idempotente (K): 11 casi `B12-*`; la strada va contata prima
- Intestazione SPDX di `scripts/ncp/prelude.js` (K)
- Stadi della preparazione che non arrivano alla Velocità mostrata (F-3): oggi zero casi di caratterizzazione sul percorso
- Long Reach per nome nel motore (doppia fonte): zero casi di copertura
- `utility umbrella` e venti `ITEM_EFFECTS` non selezionabili (Punching Glove è da meta)
- `getFinalSpeed`: paralisi, Quick Feet, Slow Start; Unburden NON va trascritto da NCP
- Chunk `dati` da 390 kB (`pokemon.json` a caricamento differito); `latin-ext`; navigazione da tastiera nelle tendine
- Campo `target` in `moves.json` (§1.11), pesi (40 divergenze), 19 specie non mappabili su NCP
- Clone vecchio `~/vgc-overwhelm` fermo su `main` (da sistemare)

## Idee (backlog)
Una riga con data per ogni idea che Simone propone durante una sessione. Si
scrive qui e si riprende il compito in corso, **senza implementarla**; se
Simone dice di farla subito, prima il piano.
- 2026-11-19 — sessione di analisi dell'aspetto grafico del sito (solo analisi: l'esito è un elenco di difetti e una direzione, più eventuali mockup per vedere cosa migliorare; nessun codice dell'app). Sigla prevista KK, dopo i flussi utente (JJ).

## Fatte
La cronaca vera è `docs/piano-risanamento.md` (archivio, una sezione `### <sigla>`
per sessione). Qui non si duplica: serve solo l'ultima, per orientarsi.
- Ultima chiusa: **UU**, 11/12/2026 — nomi veri nelle schede squadra (piano, sezione UU).
- Prima: **SS**, 11/12/2026 — vista telefono dal mockup approvato; resti nel piano, sezione SS.
- Prima: **PP**, 11/12/2026 — sidebar del dettaglio uguale al mockup; resti nel piano, sezione PP.
- Prima: **OO**, 10/12/2026 — rifinitura grafica (piano, sezione OO; resta il vuoto sotto la matrice col danno sommato).
- Prima: **NN**, 10/12/2026 — due bug dall'ispezione di S4 (piano, sezione NN).
- Prima: **S1+S2+S3 del rework** (sigla MM), 10/12/2026 — matrice senza scorrimento, indirizzo `#c=`, dettaglio a tre modi, modificatori per lato, azioni al posto giusto, condizioni su telefono (piano, sezione MM).
