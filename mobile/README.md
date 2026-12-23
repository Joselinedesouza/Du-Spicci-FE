# DU' SPICCI Android per i test

Base React Native / Expo che apre https://duspicci-api.onrender.com in una WebView. Le schermate di budget sono ancora quelle React web. La riscrittura delle singole schermate con componenti nativi non fa parte di questa prima APK.

L'app contiene il proprio codice JavaScript e non richiede Expo Go, un account Expo o il PC acceso. Richiede Internet e usa il backend Spring Boot e PostgreSQL online già configurati. Un eventuale risveglio del backend gratuito può rallentare il primo accesso.

## Installazione per i colleghi

Scaricare `DU-Spicci.apk` dalla sezione Releases del repository e aprirlo sul telefono Android. Se richiesto da Android, autorizzare l'installazione da quel browser o gestore file. La build supporta ARM64 e x86_64; non è un file per iPhone.

Al primo utilizzo creare un account nell'app oppure accedere con un account già creato sul sito online. Gli utenti del database locale del PC non vengono trasferiti automaticamente. Non sono inclusi utenti o password di prova.

I link di recupero email si aprono nel browser del telefono: dopo il cambio password tornare all'app e accedere con la nuova password.

Le notifiche delle spese condivise si aggiornano quando l'app è aperta. Questa build non aggiunge notifiche push con l'app chiusa.

## Build gratuita su GitHub

Il workflow `.github/workflows/android-apk.yml` parte quando cambia `mobile/`, oppure manualmente da Actions. Compila un APK release con JavaScript incluso, verifica la firma e pubblica il file in una prerelease GitHub.

Usa solo il runner Ubuntu standard del repository pubblico. Non usa Expo EAS, Play Store, cache o artifact storage di Actions; il file è distribuito come allegato della release. Non modificare la visibilità del repository o scegliere runner a pagamento senza rivalutare i costi.

Il certificato dedicato ai test è conservato cifrato nei segreti `DUSPICCI_KEYSTORE_BASE64` e `DUSPICCI_STORE_PASSWORD`. Non rigenerarlo per ogni build: mantenere la stessa firma permette gli aggiornamenti dell'app già installata. La copia locale di recupero è privata e non è inclusa nel repository.

## Sviluppo

```text
npm ci
npm run typecheck
npx expo start
```

Per compilare Android localmente servono JDK e Android SDK. La cartella `android/` è generata da `npx expo prebuild --platform android` e non viene versionata. Il plugin `plugins/withTestSigning.js` imposta la firma usando le variabili private durante la build GitHub.

## Avvio dopo inattivita

La versione 1.0.2 verifica /api/health prima di aprire la pagina. Attende fino a quattro minuti con richieste distanziate, ciascuna con timeout, e annulla l'attesa quando viene smontata l'app. I 503 temporanei non vengono presentati subito come errori di connessione. Non vengono ritentate operazioni di salvataggio e non ci sono ping periodici in background. Il test Android deve trovare la schermata di accesso; la sola presenza della WebView non basta.

Test dell'avvio: node --test server-readiness.test.mjs

