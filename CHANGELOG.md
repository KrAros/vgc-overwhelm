<!--
SPDX-License-Identifier: AGPL-3.0-or-later
Copyright (C) 2026 KrAros

Questo file racconta COSA è cambiato per chi usa l'app. Il perché di ogni
scelta sta nei messaggi di commit, che sono la fonte: qui non si ripete il
ragionamento, si dice l'effetto. Una seconda copia del ragionamento sarebbe
una seconda copia da tenere allineata.
-->

# Diario delle versioni

Il progetto segue il [versionamento semantico](https://semver.org/lang/it/).
Fino alla **1.0.0** l'app è in beta: i numeri che produce sono verificati
contro il riferimento, ma l'interfaccia può ancora cambiare forma.

## Non ancora rilasciato

### Icone
- Slowbro di Galar, Slowking e Stunfisk (anche di Galar) e Floette Fiore Eterno ora usano le icone di Pokémon HOME

### Editor
- Il contatore di «Omaggio ai KO» e i «Colpi» delle mosse multi-colpo stanno ora sotto la loro mossa, non in fondo alle quattro mosse; i numeri da scegliere sono 24 px

### Telefono
- Matrice: solo le immagini dei Pokémon, numeri più grandi, nessun testo tagliato; il triangolino segna chi attacca per primo
- Da 100% in su il numero in matrice è senza decimali, arrotondato in giù
- Editor: cursori, SP, boost e «×» più grandi; il valore modificato sta sotto il totale; ricerca e set a tutta larghezza
- Matrice a cumulativo: il bollino ①② sta in alto a sinistra e non va più a capo; le pastiglie di «Omaggio ai KO» e dei colpi sono più grandi e non si rubano i tocchi; «Fails (mossa)» si legge in italiano («Fallisce (Mangiasogni)»)

### Importa e piccole rifiniture
- Schede squadra dell'editor: il nome intero («Flutter Mane», «Chi-Yu», «Charizard M·Y») al posto del pezzo prima del trattino; il nome completo compare anche al passaggio del mouse
- Esc chiude il pannello Importa della squadra e riporta il fuoco sul suo pulsante
- Pulsanti di squadra e slot un po' più piccoli (12 px), totali delle statistiche a 16 px
- Nel risultato di «Solo nomi» i segni ✓ ! ✕ al posto delle emoji

### Descrizioni delle abilità
- Scritte le 105 descrizioni che mancavano, in italiano e in inglese

### Campo e meteo automatici
- Aprendo una cella, Erbogenesi, Elettrogenesi, Nebbiogenesi, Psicogenesi e Motore Adronico accendono il terreno; Ritmo d’Oricalco il sole

### Aura Guard
- Contro Mega Lucario Z le mosse a contatto ora fanno metà danno

### Tipo delle mosse nell’editor
- Con Idrovoce e Normalità la riga della mossa mostra il tipo usato nel calcolo; Palla Clima con Pellefolletto resta Normale. I danni non cambiano
- Con Megasole Palla Clima è mostrata Fuoco 100 anche senza meteo

### Logo, barra in alto e squadre
- Logo nuovo («il sei») in barra, icona della scheda e anteprima dei link, che ora dice anche «6v6»
- Il pulsante GitHub non è più in barra; lingua e regolamento hanno una freccia e si capisce cosa sono
- Condizioni di campo su una riga con separatori; si spengono ripremendole, senza il pulsante «Nessuno»
- «Modificatori di squadra» si richiude (chiuso in partenza) e le due voci si chiamano «Attacca» e «Difende»
- Sopra ogni team: «Libreria», «Importa», «Esporta», «Salva», «Svuota». «Svuota» è rosso, spento se il team è vuoto, e chiede conferma
- Libreria team e Set personali ridisegnati: eliminare e sovrascrivere chiedono conferma, e un avviso dice cosa è successo
- Cliccando lo sprite si passa dalla forma base alla Mega e viceversa, se c'è la Megapietra o il Pokémon è già Mega

### Tabella danni e dettaglio
- «Solo KO» mostra solo i KO garantiti; nelle celle non ci sono più le scritte «KO» e «KO?»
- Nel danno cumulativo ① è chi colpisce per primo; si può copiare il risultato, e la Baccacedro è contata
- In testa al dettaglio le linguette «T1 attacca» / «T2 attacca», senza «Chiudi»

### Correzioni
- Importando una squadra esportata dall'app l'abilità non viene più sostituita
- Chiuso un import, il riquadro del testo si richiude

### Dettaglio del matchup come nel disegno
- La colonna a fianco della matrice è larga 420 px (si stringe sotto i 1241 px), con tipi, card delle mosse e righe più ordinati
- Nel matchup singolo non ci sono più la barra dei KO con minimo, soglia e massimo, né la riga riassuntiva a frecce
- Nei pannelli stretti il numero grande non finisce più sopra il riquadro del KO

### Rifinitura dell'impaginazione
- I sei Pokémon dell'editor riempiono la riga (tre per riga sul telefono)
- Modificatori di squadra sempre aperti, un riquadro per squadra con i pulsanti in colonne
- Condizioni di campo e meteo a gruppi uniti, su una riga sugli schermi larghi
- Pokémon più grandi nella matrice, senza il quadrato dietro; il dettaglio a fianco si vede intero, senza tagli né barra di scorrimento propria

### Correzioni
- Friend Guard, Battery, Power Spot, Steely Spirit, Flower Gift e Protect ora cambiano davvero i numeri
- Cancellare un Pokémon o una squadra con il dettaglio aperto chiude il dettaglio, senza più la schermata di errore

### Nuovo aspetto
- Fondo grafite e un solo accento ambra, testo da 14 px senza maiuscolo spaziato; intestazione con logo a pallino, niente bandiera nel selettore lingua
- La legenda sta in riga sopra la matrice («Solo KO» in testa, «Come si usa» chiuso): la matrice è più larga e a 1280 px mostra i nomi delle mosse
- La cella scelta ha un contorno bianco; con «Solo KO» le metà senza KO non si vedono
- Il dettaglio è una scheda sola: attaccante e difensore affiancati, mosse in due colonne, turno a righe, i 16 tiri con barra

### Modificatori, azioni e condizioni al posto giusto
- I modificatori di squadra sono raggruppati per lato (Se attacca, Se difende, Velocità, Alleato), con titolo e sottotitolo; ogni riquadro elenca in testa quelli attivi. La descrizione di ogni modificatore compare al passaggio o al focus
- «Solo KO» sta nella legenda della matrice; «Libreria team» e «Condividi» nell'intestazione (su telefono sopra gli editor); «Importa», «Esporta» e «Cancella» nell'editor di ciascun team, con il nome del team. I due pannelli Importa possono ora stare aperti insieme
- La pillola «Damage Calc» sta nel flusso dell'intestazione a ogni larghezza
- Su telefono le condizioni (Distortozona, avversari, campo, meteo) sono una riga di riassunto che apre un foglio con i chip da 44 px; da 721 px restano i chip di prima. «Nemici in campo» diventa «Avversari in campo»
- Le card delle mosse si impilano nei pannelli stretti: «Lanciafiamme» non si spezza più a metà parola

### Il dettaglio non sposta più la matrice
- Da 1181 px il dettaglio sta in una colonna fissa a destra, con un testo guida quando non c'è una cella scelta; la matrice non scende più quando si sceglie una cella
- Fra 721 e 1180 px è un pannello laterale (largo al massimo 440 px) che si apre dal lato opposto alla cella; la matrice resta cliccabile, quindi si può ancora sommare il danno di due celle. Esc e «Chiudi» lo chiudono e deselezionano la cella
- Su telefono (fino a 720 px) una fascia in basso riassume il risultato; toccandola si apre il dettaglio a tutto schermo con «‹ Matrice», e Indietro lo chiude senza uscire dal sito. Il link con `&v=1` riapre lo stesso dettaglio a tutto schermo
- Il contenitore principale arriva a 1680 px

### Matrice senza scorrimento e selezione nell'indirizzo
- Su telefono (360 px) la matrice mostra tutte e sei le colonne senza scorrere di lato; sotto 840 px il nome della mossa sparisce dalla cella (resta nel `title` e nel dettaglio) e i nomi dei Pokémon si troncano con «…»
- Scegliere una cella scrive `#c=riga.colonna.verso` nell'indirizzo (e `&c2=` per la seconda): copiando il link si riapre la stessa cella, senza cambiare il meteo
- Dopo la prima selezione compaiono il «+» sulle metà sommabili (da 721 px) o il bordo tratteggiato (fino a 720 px), il suggerimento per sommare i danni e i badge 1 e 2

### Flag delle mosse nel popup
- La scheda della mossa mostra badge per Contatto, Danza, Suono, Proiettile,
  Pulsar, Pugno, Tagliente, Vento, Denti, Multibersaglio, Multicolpo, Rinculo,
  KO secco, Potenza crescente e Usa Difesa; più mosse possono avere più badge
- Danza per 12 mosse, Suono per tutte e 33 (le 15 di stato non lo avevano)
- Precisione come terzo riquadro, per ora per le 30 mosse sonore
- La soglia del bundle sale da 210 a 212 kB, con la motivazione in `scripts/misura-bundle.mjs`

### Stadi automatici nella tabella statistiche
- Se l'avversario ha Intimidate acceso, la riga della statistica mostra lo stadio
  totale in verde (o rosso) nella colonna Boost e il valore con lo stadio in Mod:
  Defiant e Competitive (+2), Rattled (+1 Velocità), Guard Dog, Clear Body,
  Mirror Armor e Clear Amulet come nel calcolo del danno
- L'effetto vale solo per il Pokémon avversario attualmente in campo nell'editor:
  scegliendo un altro slot sparisce
- Accanto all'abilità reattiva (Agonismo ecc.) compare il badge «Attiva»

### Stagione M-9, la prima del regolamento M-D
- L'app sa che dal 2 dicembre 2026 siamo in M-9 (apre alle 03:00 italiane, chiude
  il 6 gennaio 2027 alle 02:59). Prima, passato il 2 dicembre, non riconosceva
  nessuna stagione in corso

### Il pannello del Pokémon, rifatto
- Abilità, natura, strumento, set, stato e mosse non sono più tendine del
  browser: sono pulsanti che aprono un elenco (su telefono si apre dal basso).
  Si naviga anche da tastiera con frecce, Esc e Tab
- Le mosse si scelgono cercando, guardando l'anteprima (tipo, categoria,
  potenza, priorità, contatto) e premendo «Scegli»
- L'interruttore delle abilità che si accendono a mano (Assorbifuoco, Intimidazione,
  Più/Meno…) sta ora sul pulsante dell'abilità, a destra; sotto resta la frase
  che dice cosa fa da acceso e da spento
- Il triangolo «non calcolata» prende il posto dell'icona; la spiegazione sta
  in fondo all'elenco
- Il contatore degli SP nell'intestazione è verde a 66, ambra sopra e grigio
  sotto, con un triangolo quando non sono 66. Lo stadio a 0 mostra «—»
- Eliminare un Pokémon chiede conferma nominandolo («Elimina Incineroar»), e
  nell'elenco dei set personali ogni «Elimina» dice di quale set parla
- A schede strette (da 1024 a 1279 px e sotto i 700) le mosse stanno su una
  colonna: prima il nome si riduceva a pochi pixel

### Il registro sa che siamo in M-8, e cinque Mega nuove
- Prima l'app credeva che l'ultima stagione fosse M-5, finita il 9 settembre,
  e proponeva i set di quel periodo. Adesso conosce M-6, M-7 e M-8, tutte del
  regolamento **M-C**, e sa che oggi siamo in M-8 (fino al 2 dicembre)
- Entrano in anagrafica **Mega Absol Z, Mega Garchomp Z, Mega Lucario Z, Mega
  Golisopod e Mega Baxcalibur**, con statistiche, tipi e icona. Le tre Z sono
  forme diverse dalle Mega già presenti, non lo stesso Pokémon con un altro nome
- Le statistiche delle cinque vengono da **una fonte sola** e sono da
  ricontrollare contro il gioco
- **Non cambia**: nessuna Megapietra le attiva ancora, quindi non si possono
  usare in un set; Aura Guard (l'abilità di Lucario Z) si può scegliere ma il
  calcolo non la conosce e non mostra l'avviso «non calcolata»; strumenti e
  mosse di M-C non sono stati toccati

### Il verdetto di KO dice sempre la stessa frase
- Prima il riquadro in alto a destra diceva **«1HKO Chance»** in un caso e il
  solo **«2HKO»** nell'altro, con accanto una percentuale che non si capiva a
  cosa si riferisse. Adesso è sempre `1HKO Possibile` / `2HKO Possibile` /
  `Garantito 2HKO`
- «Chance» era scritto in inglese anche per chi legge in italiano, e l'ordine
  delle parole cambiava fra un caso e l'altro. Corretti tutti e tre
- Nel **danno combinato**, i punti salute del difensore sono passati dalla
  colonna del danno alla **scheda del difensore**, con la stessa barretta del
  pannello singolo. Stavano fra due numeri dell'attacco e sembravano un terzo
  numero dell'attacco

### Il pannello di dettaglio sapeva che il Pokémon è ferito, e non lo usava
- Mettendo un Pokémon a metà vita, la cella diceva **KO?** e il pannello di
  dettaglio, sullo stesso identico attacco, diceva **2HKO** con la barra che
  partiva da vita piena. Adesso dicono la stessa cosa
- Cambiano con lui: la soglia di KO, quali tiri sono segnati come letali, i
  punti salute dopo il colpo, la catena di fine turno, la Baccarancia e il
  verdetto dei due attacchi sommati
- Il nodo **Inizio** mostra `110 / 221 HP` con una barra che disegna la parte
  già persa, nei colori dell'editor. A vita piena non compare: torna a dire
  `221 HP` e basta
- Le percentuali del danno restano sul massimo, come prima — sono quelle che
  permettono di confrontare le celle fra loro

### La barra degli HP: quattro ritocchi
- **La percentuale c'è sempre**, anche a vita piena. Prima spariva al 100% e
  la barra si allungava di 44 px: trascinando il cursore proprio attorno al
  massimo, il punto sotto il dito non era più il valore che si stava
  scegliendo, e il cursore scattava
- Il numero è **centrato** nel suo posto, così la distanza dalla barra e
  quella dalla tendina dello stato restano uguali con «7%» come con «100%»
- I tre colori sono più saturi: verde `#00CC55`, giallo `#FFCC00`, rosso
  `#FF0000`
- In italiano lo stato «sano» si legge **«In Salute»**

### Cinque mosse davano un numero sbagliato, da sempre
- **Colpo Sleale** attacca con l'Attacco di chi subisce — e gli stadi di
  quell'Attacco non arrivavano al calcolo. Contro un avversario a +6 faceva
  **26 di danno invece di 99**
- **Punizione** conta gli stadi positivi del bersaglio: potenza 100 invece di
  200, danno 38 invece di 75
- **Forza Ancestrale** e **Sfoggio** contano i propri: la Velocità e la Difesa
  Speciale non venivano contate. A +6 Velocità e +2 Difesa Sp. facevano **20 di
  danno invece di 162**
- **Elettropalla** (18 invece di 34) e **Vortexpalla** (9 invece di 3) leggono
  la propria Velocità, e leggevano sempre quella senza stadi
- Non era il motore a sbagliare: erano cinque campi che l'app non gli mandava.
  Chi non usa stadi di Velocità o Difesa Speciale non vede nessuna differenza

### La potenza accanto alla mossa è quella vera, per otto mosse
- **Forza Ancestrale** e **Sfoggio** salgono con gli stadi (20 → 80 a +3),
  **Acrobazia** raddoppia senza strumento (55 → 110), **Facciatosta** con
  bruciatura o paralisi (70 → 140), **Ultimo Sigillo** con gli alleati caduti
  (50 → 150 con due)
- **Ritorno**, **Frustrazione** e **Ultimatum** passano da «—» a 102, 102 e 40
- Le mosse che dipendono dall'avversario — Presa Ferrea, Punizione, Erbafrusta,
  Vortexpalla — continuano a mostrare «—»: nell'editor c'è un Pokémon solo, e
  un numero inventato sarebbe peggio del trattino

### I punti salute si possono mettere a mano
- Una **barra** accanto allo stato, nell'editor: `131 / 175`, si trascina o si
  scrive. Verde sopra la metà, gialla sotto, rossa sotto un quinto
- Serviva a rispondere a una domanda che l'app non sapeva ancora fare:
  **quanto fa Eruption con questo Pokémon a metà?** Prima la risposta era
  sempre quella della vita piena
- Cambia anche cosa subisce: **Multiscale** si spegne, **Crush Grip** e
  **Hard Press** fanno meno, e il verdetto di KO guarda quanti punti restano
- Le due levette che dicevano lo stesso a pezzi — «Multiscale attivo» e
  l'interruttore di Erbaiuto, Aiutofuoco, Torrente, Insettoshock e
  Sconfittite — **non ci sono più**. Il loro riquadro adesso *legge* la barra
  invece di chiedere la stessa cosa una seconda volta: si poteva dire insieme
  «è a vita piena» e «è sotto un terzo»
- In matrice, chi non è al massimo porta la **percentuale sull'icona**: un
  Pokémon messo al 50% e poi dimenticato cambiava il senso di tutta la sua
  riga e la sua colonna, in silenzio
- I link condivisi portano il numero; quelli vecchi si aprono mostrando nella
  barra lo stato che le levette descrivevano

### E quello che la barra ha reso sbagliato altrove
- **La potenza scritta accanto alla mossa.** Eruzione diceva 150 anche col
  Pokémon a metà, quando il calcolo ne usava 75. Adesso dice il numero vero.
  Rovesciamento e Ritorsione passano da «—» al numero. Presa Ferrea,
  Erbafrusta e Vortexpalla restano «—»: dipendono dall'avversario, e qui
  l'editor vede un Pokémon solo
- **La colonna «Mod».** Sconfittite dimezza Attacco e Att. Speciale sotto
  metà vita, e la colonna mostrava il numero intero. Adesso mostra la metà —
  e con lei **Partenza Lenta**, che aveva la stessa lacuna

### La matrice distingue «lo uccide» da «forse lo uccide»
- Prima una mossa che fa 40–105% e una che ne fa 100–120% avevano **lo stesso
  colore**: la prima uccide in un caso su sedici, la seconda sempre
- Adesso la cella dice **KO** quando anche il tiro peggiore basta e **KO?**
  quando solo alcuni bastano, con la probabilità esatta passando col mouse
- Il verdetto guarda i punti salute **rimasti**, non il massimo: un bersaglio
  a metà vita va KO con una mossa che ne fa il 60%. La percentuale invece
  resta sul massimo, così due celle si possono ancora confrontare fra loro
- I due stati si leggono anche in bianco e nero, e il lettore di schermo li
  annuncia

### Eruption dava sempre il danno massimo, anche a un punto di vita
- **Eruption**, **Water Spout** e **Dragon Energy** valgono meno man mano che
  chi le usa si indebolisce: a metà vita fanno metà. L'app dava sempre il
  numero pieno, e senza avvisi — hanno una potenza nei dati, quindi mostravano
  un numero che sembrava giusto
- **Flail** e **Reversal** fanno l'opposto: più sei ferito, più fanno male
- **Crush Grip**, **Wring Out** e **Hard Press** guardano invece la vita del
  bersaglio
- Le mosse col badge scendono da 12 a **7**, e quelle che restano non aspettano
  più i punti salute

### Cinque mosse che leggono i punti salute mostrano il loro danno
- **Super Fang**, **Nature's Madness** e **Ruination** tolgono metà dei punti
  salute che il bersaglio ha ancora. **Final Gambit** toglie tutti quelli di
  chi la usa. **Endeavor** pareggia i due
- Prima disegnavano `~`. Le mosse col badge scendono da 17 a **12**
- Endeavor fa danno anche fra due Pokémon interi, se il bersaglio è più
  robusto: un Garchomp intero ne toglie 147 a una Blissey intera

### Tera Shell proteggeva anche un Pokémon ferito
- **Tera Shell** dimezza i colpi solo quando chi la porta è a vita piena. L'app
  la applicava sempre, e nell'editor non c'era nemmeno l'interruttore per dire
  «è danneggiato» — c'è per Multiscale e Shadow Shield, non per lei
- Oggi il numero era giusto lo stesso, perché l'app dà per scontato che tutti
  siano a vita piena. Sarebbe diventato sbagliato nel momento in cui si potrà
  dire il contrario
- Adesso l'interruttore c'è, e il calcolo lo guarda: 54 di danno contro i 109
  veri

### Return, Frustration e Trump Card mostrano un danno
- Erano fra le mosse che disegnavano `~`. Adesso hanno un numero, e le mosse
  col badge scendono da 20 a **17**
- Il numero vale **sotto un'ipotesi dichiarata**, la stessa del riferimento:
  Return e Frustration al massimo dell'affetto, Trump Card con quattro o più
  PP. Nel gioco quelle potenze variano, e né l'affetto né i PP sono nel
  modello
- **Beat Up** sembra della stessa famiglia e resta col badge: il riferimento la
  calcola con un colpo solo mentre i nostri dati ne prevedono fino a sei, e
  scegliere quale sia il numero giusto sarebbe una decisione, non una copia

### Foul Play usava la statistica del Pokémon sbagliato
- **Foul Play** colpisce con l'Attacco del BERSAGLIO, non col proprio: è tutto
  il senso della mossa. L'app usava quello di chi attacca — un Blissey faceva
  12 di danno invece di 56, e contro un bersaglio potenziato **12 invece di
  220**
- **Acrobatics** vale il doppio quando chi la usa non ha nessuno strumento,
  cioè nel modo normale di usarla. L'app dava sempre metà danno
- Nessuna delle due aveva un avviso: hanno una potenza nei dati, quindi
  mostravano un numero e sembrava giusto

### Stored Power e Power Trip erano sbagliate di dodici volte
- Le due mosse che crescono con i propri potenziamenti usavano sempre la
  potenza minima. Con chi attacca a +6 in due statistiche il danno usciva
  **dodici volte più basso** del dovuto — e senza nessun avviso, perché il
  badge «non calcolata» segnala le mosse che non mostrano un numero, e queste
  un numero lo mostravano
- **Punishment** ora è calcolata: cresce coi potenziamenti del bersaglio
- **Power Trip** si chiamava «Power rip» nei nostri dati. Il nome sbagliato la
  rendeva invisibile al confronto col riferimento, e l'esportazione verso
  Showdown scriveva una mossa che non esiste. Stessa cosa per **Nature's
  Madness**, scritta «Natures's Madness»

### Gyro Ball ed Electro Ball mostrano il loro danno
- Le due mosse la cui potenza dipende dalla Velocità dei due Pokémon ora sono
  calcolate. Prima disegnavano `~` come le altre
- **Gyro Ball** premia chi è lento e cresce con continuità: ogni punto di
  Velocità sposta il numero, fino a un tetto. **Electro Ball** premia chi è
  veloce ma a gradini: fra una volta e due volte la Velocità del bersaglio la
  potenza non si muove
- Contano anche Ferrolimo, Ferroblocco, paralisi e le abilità meteo: la
  Velocità è quella vera, non quella sulla carta
- Le mosse col badge «non calcolata» scendono da 22 a 20

### Analytic leggeva la Velocità sbagliata
- **Analytic** (×1,3 quando attacchi per secondo) decideva l'ordine di turno
  guardando una Velocità senza Ferrolimo, senza Ferroblocco, senza paralisi e
  senza le abilità meteo. Un Watchog con Ferrolimo è più veloce di un
  Charizard, ma l'app gli dava lo stesso il ×1,3: **27% di danno in più del
  dovuto**, e nessun avviso
- Adesso guarda la Velocità effettiva, che è quella che guarda anche il
  riferimento

### Il badge «non calcolata» adesso c'è anche sulle mosse
- Le **22 mosse** che il riferimento calcola e noi no mostrano il segnalino
  ambra accanto alla potenza — Counter, Super Fang, Gyro Ball, Return e le
  altre. Prima erano l'unico divario del progetto del tutto silenzioso: la
  tabella scriveva `~`, cioè quello che scrive per Protect, e niente diceva
  che di quel `~` non ci si deve fidare
- Il badge non compare sulle mosse che il riferimento non calcola affatto
  (Bide, Magnitude, Present, Spit Up, Psywave): lì non c'è un numero giusto da
  nessuna delle due parti, e dichiararlo un divario sarebbe falso

### Mosse che prima sembravano di stato
- **Sonic Boom, Dragon Rage, Seismic Toss e Night Shade** mostrano il loro
  danno. Prima uscivano `~` nella matrice, cioè il disegno di una mossa che
  non fa danno: a livello 50 Seismic Toss ne fa 50, e l'app diceva «niente»
- Il numero è fisso e non ha variazione: un valore solo invece di sedici tiri.
  Non lo cambiano né l'efficacia, né lo STAB, né gli stadi, né gli strumenti —
  solo l'immunità di tipo lo azzera
- Restano 22 mosse a potenza zero che il riferimento calcola e noi no, e
  continuano a disegnarsi `~` senza nessun avviso: l'elenco sta in
  [`docs/lavoro-aperto.md`](docs/lavoro-aperto.md)

### Più leggera da aprire
- Il JavaScript scaricato alla prima apertura passa da **212,56 a 205,21 kB**
  gzip: dal bundle escono i campi dei dati di gioco che l'applicazione non
  legge mai — il peso dei Pokémon, il genere, il numero delle mosse
- Nessun numero calcolato cambia: la potatura tocca il bundle, non il motore

### Sotto il cofano
- Il confronto col riferimento verifica **519 configurazioni** della formula e
  **35** dello stato di partenza, contro 509 e 27. Otto di quelle nuove coprono
  una direzione mai verificata prima: l'abilità che prepara il campo addosso a
  **chi attacca**, non a chi subisce
- `npm run ncp:gen` è tornato rigenerabile. Produceva 11 casi marcati come
  difetti nostri che difetti non erano — confrontati col punto d'ingresso
  sbagliato — e il manuale diceva di non rigenerarlo. Adesso quel controllo lo
  fa da sé, e nessuno degli 11 era un errore di calcolo
- `npm run bundle:check` pesa ciò che il browser scarica davvero e fallisce
  sopra i 210 kB. Era l'unico criterio del progetto senza una rete sotto, ed
  era stato sforato senza che nessuno se ne accorgesse
- I registri dicevano 1945 test, 114 abilità e 41 strumenti col badge, 1879
  chiavi di traduzione: erano 1961, 109, 40 e 1891

### Finestre, conferme e testo leggibile
- Svuotare una squadra con Pokémon chiede conferma: dice quale squadra e quanti
  Pokémon si perdono, «Annulla» ha il focus e Esc annulla
- Libreria team e Set personalizzati sono finestre vere: niente sfocatura, Tab
  resta dentro, Esc chiude e il focus torna al pulsante; i campi hanno
  un'etichetta visibile e la chiusura è un bersaglio da 44 px
- Il pannello Importa ha un'etichetta sopra il campo
- Con le due squadre vuote la matrice spiega cosa fare e offre «Importa Team 1»
  e «Importa Team 2»
- Tutte le etichette sono ora almeno a 12 px (prima 9, 10 e 11); i nomi lunghi nei
  tab e nella matrice si troncano con i puntini; il piè di pagina sta in colonna
  fino a 768 px
- Chi chiede meno movimento al sistema non vede più transizioni
- Sul tocco i pulsanti piccoli hanno un'area cliccabile da 44 px, senza cambiare aspetto

## 0.9.0 — 22 agosto 2026

Prima versione numerata. Il calcolatore è completo e verificato; quello che
manca alla 1.0 è il lancio, non il motore.

### Il motore
- Formula completa a quattro catene di modificatori, **zero divergenze** dal
  riferimento vendorizzato su 509 casi golden
- Probabilità di KO cumulativa, danni di fine turno, ordine di attacco
- Stato di partenza: Prepotenza, paradossi, spada e scudo, Download
- Sistema **SP** di Champions, livello 50 fisso, formato doppi

### Cosa dice l'app di non sapere
- Badge «non calcolata» su **109 abilità e 40 strumenti**, generato dal
  riferimento e da cosa il motore ramifica davvero — non da una lista scritta
  a mano

### Interfaccia
- Matrice 6×6 con danno in entrambe le direzioni, e i nomi per esteso: prima
  dieci Pokémon diversi si chiamavano tutti «Iron»
- Import ed export Showdown, uno solo per tutta l'app
- Riconosce le forme come le scrive una persona: `Mega Scolipede`,
  `Rotom (Wash)`, `Alolan Raichu`
- Riconosce gli SP scritti sotto l'etichetta `EVs:`
- Accessibilità **100** su mobile e desktop, layout senza difetti misurati da
  320 a 1600 px
- Italiano e inglese

### Sotto il cofano
- 1961 test, caratterizzazione della formula su 586 casi, della matrice su 180
- Pubblicazione automatica solo se lint, suite e `snapshot:diff` passano

## Prima della 1.0

- [ ] Le icone: decisione su marchi e diritti
- [ ] PWA
- [ ] Set del meta con la fonte dichiarata
