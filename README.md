# Bilancio Casa

App per le finanze di casa: movimenti, saldi giorno per giorno, carte di credito con plafond, finanziamenti, spese fisse, scontrini letti con la fotocamera.

**Ognuno ha i suoi dati**: entri con il tuo account Google e l'app salva tutto nel foglio "Bilancio Casa" sul *tuo* Google Drive. Li ritrovi dal computer, dal telefono e da qualsiasi browser. Nessun altro, nemmeno chi ha scritto l'app, può vederli. L'app può vedere solo i file che crea lei, non il resto del tuo Drive.

---

## Come si usa

👉 **Apri [geomlucaferrari88-svg.github.io/bilancio-casa](https://geomlucaferrari88-svg.github.io/bilancio-casa/)** e premi **Accedi con Google**.

Fatto. Al primo accesso l'app crea il foglio "Bilancio Casa" nel tuo Drive.

- **Sul computer**: salva il link tra i preferiti.
- **Su iPhone**: apri il link con Safari → pulsante Condividi → **Aggiungi alla schermata Home**.
- **Su Android**: usa l'app qui sotto (oppure Chrome → menu ⋮ → **Aggiungi a schermata Home**).

## App Android

Con l'app Android entri con l'**impronta**, scansioni gli scontrini e ricevi la proposta dei **pagamenti letti dalle notifiche** della banca.

1. Dal telefono scarica 👉 **[BilancioCasa.apk](https://github.com/geomlucaferrari88-svg/bilancio-casa/raw/main/android/BilancioCasa.apk)** (versione 1.0.5).
2. Aprilo e consenti l'installazione da questa origine. Se compare Play Protect: **Installa comunque**.
3. Apri l'app e premi **Accedi con Google**.

Per i pagamenti dalle notifiche: Impostazioni → *Pagamenti dalle notifiche* → **Consenti**. Se l'interruttore è grigio: Info app → menu ⋮ → **Consenti impostazioni con restrizioni**, poi riprova.

L'app Android mostra sempre l'ultima versione della pagina. L'APK va riscaricato solo quando cambia la parte Android (lo trovi qui, stesso link): installalo sopra, i dati restano.

## Aggiornamenti

Non devi fare niente: l'app si aggiorna da sola ogni volta che viene pubblicata una nuova versione qui.

## Passare dalla versione vecchia (link script.google.com)

1. Apri il vecchio link → Impostazioni → **Esporta backup JSON**.
2. Apri il nuovo link, entra con Google → Impostazioni → **Importa file JSON**.

I dati finiscono nel nuovo foglio "Bilancio Casa". Il vecchio foglio resta dov'era, intatto.

---

## Cosa c'è in questo repository

| File / cartella | Contenuto |
|---|---|
| `index.html`, `manifest.webmanifest`, `icone/` | l'app (pubblicata con GitHub Pages) |
| `android/` | l'app Android (`BilancioCasa.apk`) |
| `app/`, `server/`, `installatore/` | la versione vecchia basata su Apps Script: resta solo per chi non è ancora passato alla nuova |

Qui non ci sono dati personali né password.
