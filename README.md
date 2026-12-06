# Bilancio Casa

App per le finanze di casa: movimenti, saldi giorno per giorno, carte di credito con plafond, finanziamenti, spese fisse, scontrini letti con la fotocamera.

**Ognuno ha la sua copia**: i dati stanno in un Google Sheet sul *tuo* Google Drive e li vedi dal PC, dal telefono e da qualsiasi browser. Nessun altro, nemmeno chi ha scritto l'app, può vederli. App e aggiornamenti arrivano da questo repository.

---

## Installazione (10 minuti, dal computer)

Si fa tutto dal tuo account Google, con il codice di questo repository.

### 1. Attiva l'API di Apps Script (una volta sola)
Apri <https://script.google.com/home/usersettings> e porta **"Google Apps Script API"** su **On**.

### 2. Crea il progetto dell'installatore
1. Apri <https://script.new>: si crea un progetto Apps Script vuoto. In alto, al posto di "Progetto senza titolo", scrivi **Installa Bilancio Casa**.
2. Apri **[installatore/Installatore.gs](installatore/Installatore.gs)**, premi l'icona **Copia** (in alto a destra del codice) e incollalo nell'editor **al posto di tutto** il contenuto di `Codice.gs`.
3. ⚙️ **Impostazioni progetto** (a sinistra) → spunta **"Mostra il file manifest appsscript.json nell'editor"**.
4. Torna all'editor (`< >`), apri `appsscript.json` e sostituisci tutto con il contenuto di **[installatore/appsscript.json](installatore/appsscript.json)**.
5. Salva (💾).

### 3. Esegui l'installazione
1. Nel menu in alto scegli la funzione **`installaDaEditor`** e premi **▶ Esegui**.
2. Google chiede di autorizzare: **Rivedi autorizzazioni** → scegli il tuo account → se compare *"Google non ha verificato questa app"*: **Avanzate** → **Vai a Installa Bilancio Casa (non sicuro)** → **Consenti**. È normale: è il tuo progetto, non un'app pubblicata.
3. Dopo circa un minuto, nel **Registro di esecuzione** in basso compaiono due link (ti arrivano anche per email):
   - il link per la **prima apertura**;
   - il **link della tua app**, da salvare tra i preferiti.

Sul tuo Drive ora ci sono il foglio **"Bilancio Casa"** (i tuoi dati) e il progetto dell'app. Il progetto "Installa Bilancio Casa" puoi cancellarlo.

### 4. Primo accesso
Apri il link della prima apertura (Google chiede di nuovo l'autorizzazione, come sopra) e scegli:
- la **password** (serve a ogni apertura);
- l'**email di recupero**, se la dimentichi;
- **Google Authenticator**: inquadra il QR. Il codice serve solo per cambiare o recuperare la password.

Poi usa sempre il **link della tua app**, dal PC e dal telefono. Sul telefono: menu del browser → **Aggiungi a schermata Home**.

---

## App Android (facoltativa)

Con l'app Android entri con l'**impronta**, scansioni gli scontrini e ricevi la proposta dei **pagamenti letti dalle notifiche** della banca.

1. Dal telefono scarica 👉 **[BilancioCasa.apk](https://github.com/geomlucaferrari88-svg/bilancio-casa/raw/main/android/BilancioCasa.apk)** (versione 1.0.4).
2. Aprilo e consenti l'installazione da questa origine. Se compare Play Protect: **Installa comunque**.
3. Al primo avvio incolla il **link della tua app** (punto 3 dell'installazione).

Per i pagamenti dalle notifiche: Impostazioni → *Pagamenti dalle notifiche* → **Consenti**. Se l'interruttore è grigio: Info app → menu ⋮ → **Consenti impostazioni con restrizioni**, poi riprova.

Per aggiornare l'app Android scarica di nuovo l'APK dallo stesso link e installalo sopra: i dati restano.

---

## Aggiornamenti

Non devi fare niente: la tua copia scarica da qui l'ultima versione dell'app e, ogni 6 ore al massimo, aggiorna da sola anche il proprio codice. Se un aggiornamento richiede nuove autorizzazioni, l'app te lo segnala in Impostazioni → Sicurezza.

## Cosa c'è in questo repository

| Cartella | Contenuto |
|---|---|
| `app/` | l'app (`BilancioCasa-app.html`) che ogni copia scarica da qui |
| `server/` | il codice Apps Script: `BilancioCasa-server.json` (usato per installare e aggiornare), e lo stesso codice in chiaro (`Code.gs`, `appsscript.json`) |
| `installatore/` | l'installatore da eseguire su script.new |
| `android/` | l'app Android (`BilancioCasa.apk`) |

Le copie installate dipendono solo da questo repository e dall'account Google di chi le usa. Qui non ci sono dati personali, password o link privati.
