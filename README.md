# DU' SPICCI — Frontend

React, TypeScript e Vite, collegati al backend Spring Boot.

## Come avviare l'app

1. Apri Docker Desktop.
2. Nella cartella `Du'Spicci-BE`, avvia il database e il backend:

   ```powershell
   .\start.ps1
   ```

   In alternativa avvia `docker compose up -d --wait`, poi esegui `DuSpicciApplication` da IntelliJ.

3. In un altro terminale, dalla cartella `Du'Spicci-FE`:

   ```powershell
   npm run dev
   ```

4. Apri l'indirizzo mostrato nel terminale, normalmente `http://127.0.0.1:5173`.

Al primo accesso scegli **Crea account**. Poi accedi con la tua email e password.
Non sono presenti account predefiniti. La password richiede almeno 12 caratteri.

Il backend normale deve essere sulla porta 8080. Se è già avviato in IntelliJ,
non avviarne una seconda istanza dal terminale sulla stessa porta.

## Cosa puoi fare

- Creare un account, accedere e uscire.
- Impostare il budget di ogni mese e i limiti delle proprie categorie.
- Aggiungere, modificare ed eliminare una spesa, con conferma prima dell'eliminazione.
- Cercare le spese per descrizione, filtrare per categoria e scorrere i risultati.
- Consultare il riepilogo e il grafico delle spese del mese.
- Versare o riprendere denaro dal salvadanaio e leggerne lo storico.

I dati sono salvati in PostgreSQL tramite il backend. Il browser conserva soltanto
il cookie della sessione; le password e i dati del budget non sono salvati in localStorage.
Al riavvio del backend è necessario effettuare di nuovo l'accesso.

## Come leggere il codice

| File o cartella | A cosa serve |
| --- | --- |
| `src/App.tsx` | Controlla se l'utente è autenticato e sceglie tra login e applicazione |
| `src/api.ts` | Contiene tutte le chiamate al backend e la gestione del token CSRF |
| `src/types.ts` | Descrive i dati scambiati con Spring Boot |
| `src/utils.ts` | Converte gli importi e formatta date e mesi |
| `src/pages/LoginPage.tsx` | Accesso e registrazione |
| `src/pages/BudgetApp.tsx` | Navigazione, mese selezionato, caricamento dati e apertura dei moduli |
| `src/pages/OverviewPage.tsx` | Panoramica del budget |
| `src/pages/ExpensesPage.tsx` | Spese, ricerca, filtri e paginazione |
| `src/pages/StatisticsPage.tsx` | Grafico e categorie del mese |
| `src/pages/SavingsPage.tsx` | Saldo e movimenti del salvadanaio |
| `src/components` | Moduli e componenti riutilizzati nelle pagine |
| `src/index.css` | Aspetto dell'applicazione e adattamento agli schermi piccoli |
| `vite.config.ts` | Inoltra le richieste `/api` al backend su localhost:8080 |

Il flusso di una spesa è: **ExpenseForm → createExpense in api.ts → backend → aggiornamento della pagina**.
Gli input mostrano euro; `parseAmount` converte in centesimi interi prima di inviarli al server.
Per modificare i dati inviamo anche la loro versione, così una finestra non sovrascrive
silenziosamente le modifiche fatte da un'altra.

Sono usati componenti e funzioni React ordinari, senza librerie aggiuntive per stato, moduli o chiamate HTTP.

## Comandi utili

```powershell
npm run dev
npm run build
npm test
npm run format
```

`npm test` controlla conversione degli importi e gestione dei mesi, usando Node 24 o successivo.
`npm run format` uniforma la formattazione con Prettier.

## Cosa manca ancora

Recupero password, verifica email, importazione/esportazione delle copie del vecchio prototipo
e configurazione per la pubblicazione non fanno ancora parte di questa versione.
La compilazione produce un frontend statico: in produzione occorrerà configurare anche
l'inoltro di `/api` a Spring Boot, perché il proxy di Vite funziona durante lo sviluppo.

Le verifiche nel browser sono state svolte con un account sintetico e il database separato `duspicci_test`.
Per l'uso normale l'applicazione si collega al database `duspicci`.

## Budget abituale e spese ricorrenti

### Un budget di base per tutti i mesi

Apri **Budget mensile** e seleziona **Usa anche come budget abituale**.
L'importo e i limiti delle categorie saranno usati dal mese selezionato in poi,
nei mesi che non hanno già un budget personalizzato.

Per un'eccezione, apri quel mese, cambia il budget e lascia la casella deselezionata:
la modifica riguarderà soltanto quel mese. Cambiare il budget abituale non sovrascrive
queste eccezioni e non modifica i mesi precedenti al mese selezionato.

### Una spesa da ripetere ogni mese

Quando inserisci una spesa, seleziona **Ripeti questa spesa ogni mese**.
Importo, descrizione, categoria e giorno saranno riportati nei mesi successivi.
Puoi farlo anche modificando una spesa già inserita: la prima mensilità non viene duplicata.

Per cambiare la regola, apri **Le mie spese → Gestisci ricorrenze**.
Da qui puoi aggiungere una ricorrenza, modificarla, interromperla o riattivarla,
sempre a partire dal mese visualizzato.

- Modificare una spesa dalla lista normale cambia soltanto quella mensilità.
- Modificare la ricorrenza cambia i mesi successivi, mantenendo le eccezioni già personalizzate.
- Eliminare una mensilità non interrompe la regola e non fa ricomparire la spesa eliminata.
- Una scadenza al 31 viene adattata all'ultimo giorno dei mesi più corti.
- Le spese ricorrenti vengono conteggiate nel budget dell'intero mese, anche se la data è futura.

Si tratta di registrazioni nel budget: non vengono eseguiti pagamenti bancari.

### Attivazione dopo l'aggiornamento

Riavvia il backend: Flyway applica automaticamente `V2__monthly_defaults_and_recurring_expenses.sql`.
Non occorre cancellare il database o i dati esistenti.
Aggiorna la pagina del frontend; se necessario riavvia anche `npm run dev`.

I test delle nuove funzionalità sono stati svolti nel database separato `duspicci_test`.


## Recupero password e visibilita

I campi password hanno il pulsante per mostrarle o nasconderle. Dalla schermata Accedi puoi richiedere un link di recupero. In locale le email vengono salvate in .tools/mail-preview del backend. Per attivare Gmail consulta RECUPERO_PASSWORD.md nella cartella backend. Riavvia il backend per applicare la migrazione V3.

## Categorie personali

La sezione Categorie permette di aggiungere, rinominare, cambiare colore e limite abituale, oppure eliminare le proprie categorie. Ogni nuovo account parte con una sola categoria di esempio modificabile. Le categorie gia usate vengono conservate dalla migrazione V4. Per eliminare una categoria con spese o ricorrenze, scegli la destinazione del trasferimento. La guida completa si trova nel file CATEGORIE.md del backend. Riavvia il backend e aggiorna la pagina per attivare la modifica.

## Spese condivise

La sezione Spese condivise permette di scegliere il nickname, invitare altri utenti e accettare gli inviti. Ogni coppia ha un registro con quote modificabili, saldo e rimborsi parziali. Il budget personale diminuisce quando paghi e aumenta quando ricevi un rimborso; non duplicare queste voci nelle spese personali. Per uso, API e regole consulta SPESE_CONDIVISE.md nel backend. Riavvia il backend per applicare la migrazione V5 e aggiorna il frontend.
