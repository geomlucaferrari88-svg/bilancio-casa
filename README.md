# Bilancio Casa

App per le finanze di casa: movimenti, saldi giorno per giorno, carte di credito con plafond, finanziamenti, spese fisse, scontrini letti con la fotocamera.

**Ognuno ha la sua copia**: i dati stanno in un Google Sheet sul *tuo* Google Drive e li vedi dal PC, dal telefono e da qualsiasi browser. Nessun altro, nemmeno chi ha scritto l'app, può vederli.

---

## Installazione (5 minuti, meglio dal computer)

### 1. Attiva l'API di Apps Script (una volta sola)
Apri <https://script.google.com/home/usersettings> e porta **"Google Apps Script API"** su **On**.

### 2. Apri l'installatore
👉 **[Installa Bilancio Casa](https://script.google.com/macros/s/AKfycbwOiCIOO3YgwJbQ1_j07M-R8Dy2BEkCZH12-aNf1RxsBAEbhWTh9IYdYy1LfPOeVSX7/exec)**

Accedi con il tuo account Google e autorizza. Se compare *"Google non ha verificato questa app"*: **Avanzate** → **Vai a Bilancio Casa - Installatore (non sicuro)** → **Consenti**. È normale: l'app è privata, non pubblicata sullo store di Google.

### 3. Premi "Installa"
Sul tuo Drive vengono creati il foglio **"Bilancio Casa"** (i tuoi dati) e la tua copia dell'app. Alla fine compare il **link della tua app**, che ti arriva anche per email.

### 4. Primo accesso
Apri il link e scegli:
- la **password** (serve a ogni apertura);
- l'**email di recupero**, se la dimentichi;
- **Google Authenticator**: inquadra il QR. Il codice serve solo per cambiare o recuperare la password.

Salva il link tra i preferiti. Sul telefono: menu del browser → **Aggiungi a schermata Home**.

### In alternativa: installazione direttamente da qui
Se il link dell'installatore non funziona, puoi installare tutto da solo con il codice di questo repository:

1. Fai il punto 1 qui sopra (API attiva).
2. Apri <https://script.new>: si crea un progetto Apps Script vuoto. Dagli un nome, ad esempio "Installa Bilancio Casa".
3. Apri **[installatore/Installatore.gs](installatore/Installatore.gs)**, premi l'icona **Copia** (in alto a destra del codice) e incollalo nell'editor **al posto di tutto** il contenuto di `Codice.gs`.
4. Nell'editor: ⚙️ **Impostazioni progetto** → spunta **"Mostra il file manifest appsscript.json"**. Torna all'editor, apri `appsscript.json` e sostituisci tutto con il contenuto di **[installatore/appsscript.json](installatore/appsscript.json)**.
5. Salva (💾), scegli la funzione **`installaDaEditor`** nel menu in alto e premi **Esegui**. Autorizza (Avanzate → Vai a … → Consenti).
6. Nel **Registro di esecuzione** compaiono i due link (arrivano anche per email): prosegui dal punto 4 qui sopra.

Il progetto "Installa Bilancio Casa" dopo puoi cancellarlo.

---

## App Android (facoltativa)

Con l'app Android entri con l'**impronta**, scansioni gli scontrini e ricevi la proposta dei **pagamenti letti dalle notifiche** della banca.

1. Dal telefono scarica 👉 **[BilancioCasa.apk](https://github.com/geomlucaferrari88-svg/bilancio-casa/raw/main/android/BilancioCasa.apk)** (versione 1.0.4).
2. Aprilo e consenti l'installazione da questa origine. Se compare Play Protect: **Installa comunque**.
3. Al primo avvio incolla il **link della tua app** (punto 3 sopra).

Per i pagamenti dalle notifiche: Impostazioni → *Pagamenti dalle notifiche* → **Consenti**. Se l'interruttore è grigio: Info app → menu ⋮ → **Consenti impostazioni con restrizioni**, poi riprova.

Per aggiornare l'app Android scarica di nuovo l'APK dallo stesso link e installalo sopra: i dati restano.

---

## Aggiornamenti

Non devi fare niente: la tua copia scarica da qui l'ultima versione dell'app e, ogni 6 ore al massimo, aggiorna da sola anche il proprio codice. Se un aggiornamento richiede nuove autorizzazioni, l'app te lo segnala in Impostazioni → Sicurezza.

## Cosa c'è in questo repository

| Cartella | Contenuto |
|---|---|
| `app/` | l'app (`BilancioCasa-app.html`) che ogni copia scarica |
| `server/` | il codice Apps Script con la versione (`BilancioCasa-server.json`) usato per installare e aggiornare le copie |
| `installatore/` | l'installatore: pubblicato come pagina web (link sopra) oppure da eseguire tu da script.new |
| `android/` | l'app Android (`BilancioCasa.apk`) |

Qui non ci sono dati personali, password o link privati.
