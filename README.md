# Euroscopio Domestico

App per le finanze di casa (prima si chiamava Bilancio Casa): movimenti, saldi giorno per giorno, carte di credito con plafond, finanziamenti, spese fisse, scontrini letti con la fotocamera.

**Ognuno ha i suoi dati**: entri con il tuo account Google e l'app salva tutto in un foglio sul *tuo* Google Drive. Li ritrovi dal computer, dal telefono e da qualsiasi browser. Nessun altro, nemmeno chi ha scritto l'app, può vederli. L'app può vedere solo i file che crea lei, non il resto del tuo Drive.

---

## Come si usa

👉 **Apri [geomlucaferrari88-svg.github.io/bilancio-casa](https://geomlucaferrari88-svg.github.io/bilancio-casa/)** e premi **Accedi con Google**.

Fatto. Al primo accesso l'app crea il foglio "Euroscopio Domestico" nel tuo Drive.

- **Sul computer**: salva il link tra i preferiti.
- **Su iPhone**: apri il link con Safari → pulsante Condividi → **Aggiungi alla schermata Home**.
- **Su Android**: usa l'app qui sotto (oppure Chrome → menu ⋮ → **Aggiungi a schermata Home**).

## App Android

Con l'app Android entri con l'**impronta**, scansioni gli scontrini e ricevi la proposta dei **pagamenti letti dalle notifiche** della banca.

1. Dal telefono scarica 👉 **[EuroscopioDomestico.apk](https://github.com/geomlucaferrari88-svg/bilancio-casa/raw/main/android/EuroscopioDomestico.apk)** (versione 1.0.51).
2. Aprilo e consenti l'installazione da questa origine. Se compare Play Protect: **Installa comunque**.
3. Apri l'app e premi **Accedi con Google**.

Per i pagamenti dalle notifiche: Impostazioni → *Pagamenti dalle notifiche* → **Consenti**. Se l'interruttore è grigio: Info app → menu ⋮ → **Consenti impostazioni con restrizioni**, poi riprova.

L'app Android mostra sempre l'ultima versione della pagina. L'APK va riscaricato solo quando cambia la parte Android (lo trovi qui, stesso link): installalo sopra, i dati restano.

## I tuoi file su Google Drive

L'app crea e usa solo questi elementi nel tuo Drive:

| Elemento | Cosa contiene |
|---|---|
| Foglio **Euroscopio Domestico** | tutti i tuoi dati (il foglio nascosto *_DB* non va toccato; "Movimenti" e "Spese fisse" sono una copia leggibile) |
| Cartella **Euroscopio Domestico - Scontrini** | le foto degli scontrini |
| Cartella **Backup dati** | i backup completi (JSON) fatti con "Backup nel Drive" o prima di una pulizia |

- ✅ **Puoi spostarli e rinominarli**, anche dentro altre cartelle: l'app li riconosce da un'etichetta interna, non dal nome o dal percorso.
- ⛔ **Non eliminarli e non metterli nel cestino**: se elimini il foglio, l'app ne crea uno nuovo vuoto (poi reimporti un backup); se elimini una cartella, ne crea una nuova nella radice del Drive.
- ⚠️ Una **copia** fatta con "Crea una copia" non viene usata dall'app.
- 🔁 **Ripristino**: scarica il backup dalla cartella *Backup dati* e importalo in Impostazioni → Dati → **Importa file JSON**.

## Aggiornamenti

Non devi fare niente: l'app si aggiorna da sola ogni volta che viene pubblicata una nuova versione qui.

---

## Cosa c'è in questo repository

| File / cartella | Contenuto |
|---|---|
| `index.html`, `manifest.webmanifest`, `icone/` | l'app (pubblicata con GitHub Pages) |
| `privacy.html` | l'informativa sulla privacy |
| `android/` | l'app Android (`EuroscopioDomestico.apk`) |

Qui non ci sono dati personali né password.
