/**
 * BILANCIO CASA — backend su Google Sheet (Google Apps Script)
 *
 * PRIMA INSTALLAZIONE (vale anche per chi usa una copia del modello):
 * 1. Apri il Google Sheet → Estensioni → Apps Script (questo file e appsscript.json).
 * 2. In alto scegli la funzione "installa" e premi Esegui: autorizza e spunta TUTTE le caselle.
 * 3. Esegui il deployment → Nuovo deployment → tipo "App web":
 *      Esegui come: Me     Chi ha accesso: Chiunque
 *    Copia l'URL che finisce con /exec e aprilo ENTRO 24 ORE: la prima pagina chiede
 *    password, email di recupero e collega Google Authenticator.
 *
 * Nessuna password è scritta qui: è salvata cifrata nelle proprietà dello script.
 * Se perdi password E telefono con Authenticator: esegui "azzeraAccesso" dall'editor
 * (i dati restano) e riapri il link per configurare di nuovo.
 *
 * I dati stanno nel foglio "_DB" (JSON a blocchi). I fogli "Movimenti" e
 * "Spese fisse" sono una copia leggibile, rigenerata a ogni modifica.
 */

// Da dove arrivano l'app e gli aggiornamenti del server: SOLO il repository pubblico su GitHub.
// Nessuna dipendenza da Drive o account di altre persone.
const GITHUB = 'https://raw.githubusercontent.com/geomlucaferrari88-svg/bilancio-casa/main/';
// Codice per la prima configurazione, scritto dall'installatore automatico (vuoto se installato a mano).
const INSTALL_TOKEN = '';
// Versione di questo file: l'aggiornamento automatico confronta questa con quella pubblicata.
const SERVER_VERSION = '26.12.06-0837';
// File su GitHub con l'ultima versione del server: {versione, code, manifest}
const SERVER_FILE = 'BilancioCasa-server.json';

// File dell'app su GitHub
const APP_FILE = 'BilancioCasa-app.html';
// cartella su Drive dove finiscono le foto degli scontrini
const SCONTRINI_DIR = 'Bilancio Casa - Scontrini';

// Protezione contro i tentativi a ripetizione: dopo MAX_TENTATIVI password
// sbagliate l'accesso è bloccato per BLOCCO_MINUTI (per tutti, anche per te).
const MAX_TENTATIVI = 5;
const BLOCCO_MINUTI = 15;

const COLS = ['conti', 'categorie', 'movimenti', 'ricorrenti', 'impostazioni'];
const CHUNK = 45000; // limite caratteri per cella: 50.000

// ---------- pagina web (smartphone / qualsiasi browser) ----------
function doGet(e) {
  // l'app Android scarica da qui il programma (solo il programma, nessun dato)
  if (e && e.parameter && e.parameter.sorgente) {
    return ContentService.createTextOutput(appHtml_() || '').setMimeType(ContentService.MimeType.TEXT);
  }
  // compatibilità con le copie installate prima del passaggio a GitHub: ricevono il server nuovo (da GitHub)
  if (e && e.parameter && e.parameter.codice) {
    const u = serverUltimo_();
    return ContentService.createTextOutput(u ? JSON.stringify(u) : '').setMimeType(ContentService.MimeType.JSON);
  }
  try { autoAggiorna_(false); } catch (err) { console.warn('Aggiornamento: ' + err); }
  let html = appHtml_();
  const st = stato_(); delete st.ok;
  const tk = e && e.parameter && e.parameter.setup;
  if (!st.configurato && INSTALL_TOKEN && tk === INSTALL_TOKEN) { st.aperto = true; st.token = tk; }
  const inj = '<script>window.__BC_STATO=' + JSON.stringify(st) + ';</script>';
  if (html) html = html.indexOf('<head>') >= 0 ? html.replace('<head>', '<head>' + inj) : inj + html;
  let out;
  if (html) out = HtmlService.createHtmlOutput(html);
  else {
    let riserva = null; try { riserva = HtmlService.createHtmlOutputFromFile('index').getContent(); } catch (err) {}
    out = HtmlService.createHtmlOutput(riserva ? inj + riserva : '<div style="font-family:sans-serif;padding:30px;text-align:center"><h2>Bilancio Casa</h2><p>L\'app non è raggiungibile in questo momento. Riprova tra qualche minuto.</p><p><a href="javascript:location.reload()">Riprova</a></p></div>');
  }
  return out.setTitle('Bilancio Casa')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

function isApp_(txt) { return !!txt && txt.indexOf('id="appcode"') >= 0 && txt.indexOf('Bilancio Casa') >= 0; }
// app: da GitHub (copia in cache 10 minuti). Se GitHub non risponde, l'ultima copia buona salvata
// nelle proprietà dello script (quindi l'app si apre anche durante un disservizio di GitHub).
function appHtml_() {
  const cache = CacheService.getScriptCache();
  try {
    const n = Number(cache.get('app_n') || 0);
    if (n) { let t = ''; for (let i = 0; i < n; i++) { const c = cache.get('app_' + i); if (c == null) { t = ''; break; } t += c; } if (isApp_(t)) return t; }
  } catch (err) {}
  let t = scarica_(GITHUB + 'app/' + APP_FILE);
  if (isApp_(t)) salvaRiserva_(t); else t = leggiRiserva_();
  if (!isApp_(t)) return null;
  try {
    const parts = {}, size = 90000, n = Math.ceil(t.length / size);
    for (let i = 0; i < n; i++) parts['app_' + i] = t.slice(i * size, (i + 1) * size);
    parts.app_n = String(n);
    cache.putAll(parts, 600);
  } catch (err) {}
  return t;
}
// copia di riserva dell'app nelle proprietà dello script (max 9 KB per valore: a pezzi)
function salvaRiserva_(t) {
  try {
    const P = P_(), h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, t));
    if (P.getProperty('appR_h') === h) return;
    const old = Number(P.getProperty('appR_n') || 0), size = 4000, n = Math.ceil(t.length / size), o = {};
    for (let i = 0; i < n; i++) o['appR_' + i] = t.slice(i * size, (i + 1) * size);
    o.appR_n = String(n); o.appR_h = h;
    P.setProperties(o);
    for (let i = n; i < old; i++) P.deleteProperty('appR_' + i);
  } catch (err) { console.warn('Copia di riserva non salvata: ' + err); }
}
function leggiRiserva_() {
  try {
    const P = P_(), n = Number(P.getProperty('appR_n') || 0); let t = '';
    for (let i = 0; i < n; i++) { const c = P.getProperty('appR_' + i); if (c == null) return ''; t += c; }
    return t;
  } catch (err) { return ''; }
}
function scarica_(url) {
  if (!url) return '';
  try {
    const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
    return r.getResponseCode() === 200 ? r.getContentText('UTF-8') : '';
  } catch (err) { console.warn('Non raggiungibile: ' + url + ' ' + err); return ''; }
}

// ---------- API per la versione locale (index.html aperto dal .bat) ----------
function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Richiesta non valida' }); }
  return json_(handle_(req));
}

// ---------- API per la versione servita da Apps Script (google.script.run) ----------
function api(reqStr) {
  return JSON.stringify(handle_(JSON.parse(reqStr)));
}

// controllo password con blocco dopo troppi tentativi sbagliati
// ---------- accesso: password (cifrata), email di recupero, Google Authenticator ----------
function P_() { return PropertiesService.getScriptProperties(); }
function getJ_(k) { try { return JSON.parse(P_().getProperty(k) || 'null'); } catch (e) { return null; } }
function setJ_(k, v) { if (v == null) P_().deleteProperty(k); else P_().setProperty(k, JSON.stringify(v)); }
function bytes_(s) { return Utilities.newBlob(String(s)).getBytes(); }
function hex_(arr) { return arr.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function rand_(n) { // n byte casuali
  let out = [];
  while (out.length < n) out = out.concat(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now() + Math.random()));
  return out.slice(0, n);
}
function hashPw_(pw, salt) {
  let h = bytes_(salt + '|' + pw);
  for (let i = 0; i < 300; i++) h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h.concat(bytes_(salt)));
  return hex_(h);
}
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32enc_(bytes) {
  let bits = 0, val = 0, out = '';
  bytes.forEach(function (b) { val = (val << 8) | (b & 255); bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } val &= 255; });
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
function b32dec_(s) {
  let bits = 0, val = 0; const out = [];
  String(s).toUpperCase().replace(/[^A-Z2-7]/g, '').split('').forEach(function (ch) {
    val = ((val << 5) | B32.indexOf(ch)) & 0xffff; bits += 5;
    if (bits >= 8) { const b = (val >>> (bits - 8)) & 255; out.push(b > 127 ? b - 256 : b); bits -= 8; }
  });
  return out;
}
function totpAt_(secret, step) {
  const msg = []; let t = step;
  for (let i = 7; i >= 0; i--) { const b = t % 256; msg[i] = b > 127 ? b - 256 : b; t = Math.floor(t / 256); }
  const h = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_1, msg, b32dec_(secret)).map(function (b) { return b & 255; });
  const o = h[19] & 15;
  const code = ((h[o] & 127) * 16777216) + (h[o + 1] << 16) + (h[o + 2] << 8) + h[o + 3];
  return ('000000' + (code % 1000000)).slice(-6);
}
// verifica il codice dell'Authenticator (tolleranza ±30 s, un codice non si può riusare)
function checkOtp_(sec, code, save) {
  code = String(code || '').replace(/\D/g, '');
  if (code.length !== 6 || !sec || !sec.totp) return false;
  const step = Math.floor(Date.now() / 30000);
  for (let d = -1; d <= 1; d++) {
    if (step + d > (sec.lastStep || 0) && totpAt_(sec.totp, step + d) === code) {
      if (save !== false) { sec.lastStep = step + d; setJ_('sec', sec); }
      return true;
    }
  }
  return false;
}
function maskEmail_(e) { e = String(e || ''); const i = e.indexOf('@'); return i < 2 ? e : e[0] + '•••' + e.slice(i - 1); }
function validEmail_(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '')); }
function badPw_(pw) { pw = String(pw || ''); if (pw.length < 8) return 'La password deve avere almeno 8 caratteri'; return null; }
function stato_() {
  const sec = getJ_('sec');
  return { ok: true, configurato: !!(sec && sec.hash), aperto: Number(P_().getProperty('setupFino') || 0) > Date.now(), email: sec ? maskEmail_(sec.email) : '',
    server: { versione: SERVER_VERSION, controllo: Number(P_().getProperty('aggControllo') || 0), errore: P_().getProperty('aggErrore') || '', bloccato: P_().getProperty('aggBloccato') || '' } };
}
// la prima configurazione è aperta se è stata eseguita "installa" da meno di 24 ore oppure con il codice dell'installatore
function setupAperto_(req) { return stato_().aperto || (!!INSTALL_TOKEN && req && req.setupToken === INSTALL_TOKEN); }
// contatore tentativi errati (password, codici)
function fail_(what) {
  const now = Date.now(), fails = Number(P_().getProperty('fails') || 0) + 1;
  if (fails >= MAX_TENTATIVI) {
    P_().setProperty('lockedUntil', String(now + BLOCCO_MINUTI * 60000)); P_().deleteProperty('fails');
    return what + ' errato. Accesso bloccato per ' + BLOCCO_MINUTI + ' minuti';
  }
  P_().setProperty('fails', String(fails));
  return what + ' errato (tentativo ' + fails + ' di ' + MAX_TENTATIVI + ')';
}
function lockedMsg_() {
  const lockedUntil = Number(P_().getProperty('lockedUntil') || 0), now = Date.now();
  return lockedUntil > now ? 'Troppi tentativi errati: riprova tra ' + Math.ceil((lockedUntil - now) / 60000) + ' minuti' : null;
}
function checkPassword_(token) {
  const sec = getJ_('sec');
  if (!sec || !sec.hash) return 'NON_CONFIGURATO: apri il link per la prima configurazione';
  const lm = lockedMsg_(); if (lm) return lm;
  if (token && /^dev:/.test(token)) { // accesso da dispositivo con sblocco biometrico
    const parts = String(token).split(':'), devs = getJ_('dev') || [];
    const d = devs.filter(function (x) { return x.id === parts[1]; })[0];
    if (d && parts[2] && hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, d.salt + parts[2])) === d.hash) {
      if (P_().getProperty('fails')) P_().deleteProperty('fails');
      if (Date.now() - (d.last || 0) > 3600000) { d.last = Date.now(); setJ_('dev', devs); }
      return null;
    }
    fail_('Accesso');
    return 'BIO_INVALIDO: accesso biometrico non più valido su questo dispositivo, entra con la password e riattivalo';
  }
  if (token && hashPw_(token, sec.salt) === sec.hash) { if (P_().getProperty('fails')) P_().deleteProperty('fails'); return null; }
  return fail_('Password').replace('errato', 'errata');
}
// dispositivi con sblocco biometrico: chiave casuale per dispositivo (salvata cifrata), revocabile
function dispositivi_(req) {
  let devs = getJ_('dev') || [];
  if (req.action === 'devAdd') {
    const token = hex_(rand_(32)), salt = hex_(rand_(8)), id = hex_(rand_(6));
    devs.push({ id: id, nome: String(req.nome || 'Telefono').slice(0, 60), salt: salt, hash: hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + token)), creato: Date.now(), last: Date.now() });
    if (devs.length > 10) devs = devs.slice(-10);
    setJ_('dev', devs);
    return { ok: true, id: id, token: token };
  }
  if (req.action === 'devDel') { setJ_('dev', req.id === 'tutti' ? null : devs.filter(function (x) { return x.id !== req.id; })); devs = getJ_('dev') || []; }
  return { ok: true, dispositivi: devs.map(function (x) { return { id: x.id, nome: x.nome, creato: x.creato, last: x.last }; }) };
}
// prima configurazione, passo 1: password + email → segreto per l'Authenticator (non ancora attivo)
function setup1_(req) {
  const st = stato_();
  if (st.configurato) return { ok: false, error: 'Già configurato' };
  if (!setupAperto_(req)) return { ok: false, error: 'CHIUSO: in Apps Script esegui la funzione "installa", poi ricarica la pagina' };
  const e = badPw_(req.password); if (e) return { ok: false, error: e };
  if (!validEmail_(req.email)) return { ok: false, error: 'Email non valida' };
  const salt = hex_(rand_(16)), totp = b32enc_(rand_(20));
  setJ_('pending', { hash: hashPw_(req.password, salt), salt: salt, email: String(req.email).trim(), totp: totp, exp: Date.now() + 30 * 60000 });
  return { ok: true, secret: totp, uri: 'otpauth://totp/' + encodeURIComponent('Bilancio Casa:' + String(req.email).trim()) + '?secret=' + totp + '&issuer=' + encodeURIComponent('Bilancio Casa') + '&digits=6&period=30' };
}
// passo 2: conferma con il primo codice dell'Authenticator → configurazione attiva
function setup2_(req) {
  const st = stato_(); if (st.configurato) return { ok: false, error: 'Già configurato' };
  if (!setupAperto_(req)) return { ok: false, error: 'CHIUSO: in Apps Script esegui la funzione "installa", poi ricarica la pagina' };
  const p = getJ_('pending'); if (!p || p.exp < Date.now()) return { ok: false, error: 'Configurazione scaduta: ricomincia' };
  if (!checkOtp_(p, req.otp, false)) return { ok: false, error: 'Codice dell\'Authenticator non valido: controlla l\'ora del telefono e riprova' };
  setJ_('sec', { hash: p.hash, salt: p.salt, email: p.email, totp: p.totp, lastStep: Math.floor(Date.now() / 30000) });
  setJ_('pending', null); P_().deleteProperty('setupFino');
  return { ok: true };
}
// password dimenticata: codice a 6 cifre all'email di recupero (valido 15 minuti)
function recupero_() {
  const sec = getJ_('sec'); if (!sec || !sec.email) return { ok: false, error: 'Nessuna email di recupero' };
  const r = getJ_('recupero');
  if (r && r.sent > Date.now() - 60000) return { ok: false, error: 'Codice già inviato: attendi un minuto' };
  const n = rand_(4); const code = ('000000' + (((n[0] & 255) * 16777216 + ((n[1] & 255) << 16) + ((n[2] & 255) << 8) + (n[3] & 255)) % 1000000)).slice(-6);
  const salt = hex_(rand_(8));
  setJ_('recupero', { hash: hashPw_(code, salt), salt: salt, exp: Date.now() + 15 * 60000, tries: 0, sent: Date.now() });
  MailApp.sendEmail(sec.email, 'Bilancio Casa - codice di recupero', 'Il tuo codice per reimpostare la password di Bilancio Casa è: ' + code +
    '\n\nVale 15 minuti. Ti servirà anche il codice di Google Authenticator.\nSe non hai chiesto tu il recupero, ignora questa email.');
  return { ok: true, email: maskEmail_(sec.email) };
}
function reimposta_(req) {
  const lm = lockedMsg_(); if (lm) return { ok: false, error: lm };
  const sec = getJ_('sec'), r = getJ_('recupero');
  if (!sec || !r || r.exp < Date.now()) return { ok: false, error: 'Codice email scaduto: richiedine uno nuovo' };
  if (hashPw_(String(req.codice || '').replace(/\D/g, ''), r.salt) !== r.hash) {
    r.tries = (r.tries || 0) + 1; setJ_('recupero', r.tries >= 5 ? null : r);
    return { ok: false, error: fail_('Codice email') };
  }
  if (!checkOtp_(sec, req.otp)) return { ok: false, error: fail_('Codice Authenticator') };
  const e = badPw_(req.nuova); if (e) return { ok: false, error: e };
  sec.salt = hex_(rand_(16)); sec.hash = hashPw_(req.nuova, sec.salt); setJ_('sec', sec); setJ_('recupero', null);
  setJ_('dev', null); // password reimpostata: gli accessi biometrici vanno riattivati
  P_().deleteProperty('fails');
  return { ok: true };
}
// con password già verificata: cambio password o email (serve sempre il codice dell'Authenticator)
function sicurezza_(req) {
  const sec = getJ_('sec');
  if (req.action === 'sicurezza') return { ok: true, email: maskEmail_(sec.email) };
  if (!checkOtp_(sec, req.otp)) return { ok: false, error: fail_('Codice Authenticator') };
  if (req.action === 'cambiaPassword') {
    const e = badPw_(req.nuova); if (e) return { ok: false, error: e };
    sec.salt = hex_(rand_(16)); sec.hash = hashPw_(req.nuova, sec.salt);
  } else if (req.action === 'cambiaEmail') {
    if (!validEmail_(req.email)) return { ok: false, error: 'Email non valida' };
    sec.email = String(req.email).trim();
  }
  setJ_('sec', sec);
  return { ok: true, email: maskEmail_(sec.email) };
}

// se resti bloccato fuori: esegui questa funzione dall'editor
// Prepara l'installazione: permessi, cartella scontrini e apre per 24 ore la prima configurazione.
function installa() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  P_().deleteProperty('aggBloccato');
  const db = load_(); save_(db); writeReadable_(db);
  const dir = cartellaScontrini_();
  Logger.log('Cartella scontrini: ' + dir.getUrl());
  Logger.log(typeof Drive === 'undefined' ? 'ATTENZIONE: servizio "Drive API" non attivo (Servizi → + → Drive API): la lettura scontrini non funzionerà.' : 'Lettura scontrini pronta.');
  if (stato_().configurato) { Logger.log('Accesso già configurato. Per ricominciare da capo esegui "azzeraAccesso".'); return; }
  P_().setProperty('setupFino', String(Date.now() + 24 * 3600000));
  Logger.log('Pronto. Ora pubblica (Esegui il deployment) e apri il link /exec entro 24 ore per scegliere password, email e Authenticator.');
}
// Se hai perso password e Authenticator: cancella le credenziali (i dati restano) e riapre la configurazione per 24 ore.
function azzeraAccesso() {
  ['sec', 'pending', 'recupero', 'fails', 'lockedUntil', 'dev'].forEach(function (k) { P_().deleteProperty(k); });
  P_().setProperty('setupFino', String(Date.now() + 24 * 3600000));
  Logger.log('Credenziali cancellate. Apri il link dell\'app entro 24 ore per configurare di nuovo password, email e Authenticator.');
}

function sbloccaAccesso() {
  const props = PropertiesService.getScriptProperties();
  props.deleteProperty('lockedUntil');
  props.deleteProperty('fails');
  Logger.log('Accesso sbloccato');
}

function handle_(req) {
  if (!req) return { ok: false, error: 'Richiesta non valida' };
  const A = req.action;
  if (A === 'stato') return stato_();
  if (A === 'setup1') return setup1_(req);
  if (A === 'setup2') return setup2_(req);
  if (A === 'recupero') return recupero_();
  if (A === 'reimposta') return reimposta_(req);
  const pwErr = checkPassword_(req.token);
  if (pwErr) return { ok: false, error: pwErr };
  if (A === 'sicurezza' || A === 'cambiaPassword' || A === 'cambiaEmail') return sicurezza_(req);
  if (A === 'devAdd' || A === 'devDel' || A === 'devList') {
    if (A === 'devAdd' && /^dev:/.test(req.token)) return { ok: false, error: 'Per attivare un nuovo dispositivo entra con la password' };
    return dispositivi_(req);
  }
  if (req.action === 'ocr') return ocr_(req);
  if (req.action === 'scontrino') return scontrino_(req);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'Server occupato, riprova' };
  try {
    const db = load_();
    let changed = 0;
    const ch = req.changes || {};
    COLS.forEach(function (col) {
      const incoming = ch[col];
      if (!incoming || !incoming.length) return;
      const map = {};
      (db[col] || []).forEach(function (r) { map[r.id] = r; });
      incoming.forEach(function (r) {
        if (!r || !r.id) return;
        const cur = map[r.id];
        if (!cur || (r.upd || 0) >= (cur.upd || 0)) { map[r.id] = r; changed++; }
      });
      db[col] = Object.keys(map).map(function (k) { return map[k]; });
    });
    if (changed) {
      db.rev = (db.rev || 0) + 1;
      db.updated = new Date().toISOString();
      save_(db);
      try { writeReadable_(db); } catch (err) { console.warn(err); }
    }
    return { ok: true, rev: db.rev || 0, changed: changed, data: db };
  } finally {
    lock.releaseLock();
  }
}

// ---------- scontrini: foto su Drive + lettura del testo (OCR di Google) ----------
function cartellaScontrini_() {
  const it = DriveApp.getFoldersByName(SCONTRINI_DIR);
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; }
  return DriveApp.createFolder(SCONTRINI_DIR);
}
function ocr_(req) {
  if (!req.image) return { ok: false, error: 'Foto mancante' };
  let file = null, docId = null;
  try {
    const blob = Utilities.newBlob(Utilities.base64Decode(req.image), req.mime || 'image/jpeg', (req.name || 'scontrino') + '.jpg');
    const dir = cartellaScontrini_();
    file = dir.createFile(blob.copyBlob());
    let text = '';
    if (typeof Drive === 'undefined') {
      return { ok: true, text: '', fileId: file.getId(), url: file.getUrl(), warn: 'Lettura automatica non attiva: in Apps Script aggiungi il servizio "Drive API" (vedi istruzioni).' };
    }
    // conversione immagine -> Google Doc con OCR, poi si legge il testo e si elimina il documento temporaneo
    if (Drive.Files.create) {
      const doc = Drive.Files.create({ name: 'ocr-temp', mimeType: 'application/vnd.google-apps.document', parents: [dir.getId()] }, blob.copyBlob(), { ocrLanguage: 'it', fields: 'id' });
      docId = doc.id;
    } else {
      const doc = Drive.Files.insert({ title: 'ocr-temp', mimeType: blob.getContentType(), parents: [{ id: dir.getId() }] }, blob.copyBlob(), { ocr: true, ocrLanguage: 'it' });
      docId = doc.id;
    }
    text = DocumentApp.openById(docId).getBody().getText();
    return { ok: true, text: text, fileId: file.getId(), url: file.getUrl() };
  } catch (err) {
    return { ok: !!file, text: '', fileId: file ? file.getId() : null, url: file ? file.getUrl() : null, error: file ? null : String(err), warn: 'Lettura non riuscita: ' + err };
  } finally {
    if (docId) { try { DriveApp.getFileById(docId).setTrashed(true); } catch (e) {} }
  }
}
// rinomina (dopo il salvataggio del movimento) o elimina (se l'inserimento viene annullato) la foto
function scontrino_(req) {
  try {
    const f = DriveApp.getFileById(req.id);
    const parents = f.getParents(); let ok = false;
    while (parents.hasNext()) if (parents.next().getName() === SCONTRINI_DIR) ok = true;
    if (!ok) return { ok: false, error: 'File non valido' };
    if (req.op === 'elimina') f.setTrashed(true);
    else if (req.op === 'rinomina' && req.nome) f.setName(String(req.nome).replace(/[\\/:*?"<>|]/g, ' ').slice(0, 120) + '.jpg');
    return { ok: true };
  } catch (err) { return { ok: false, error: String(err) }; }
}

// ---------- aggiornamento automatico del server (Code.gs + manifest) ----------
// L'ultima versione è in server/BilancioCasa-server.json su GitHub.
// Serve l'"API di Google Apps Script" attiva (script.google.com/home/usersettings) e i permessi script.projects/script.deployments.
function serverUltimo_() {
  try {
    const j = JSON.parse(scarica_(GITHUB + 'server/' + SERVER_FILE) || 'null');
    return j && j.versione && j.code && j.manifest ? j : null;
  } catch (err) { return null; }
}
function apiScript_(method, path, body) {
  const r = UrlFetchApp.fetch('https://script.googleapis.com/v1/' + path, { method: method, contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, payload: body ? JSON.stringify(body) : undefined });
  const code = r.getResponseCode(), t = r.getContentText();
  if (code >= 300) {
    if (/has not been used|is disabled|not enabled|SERVICE_DISABLED|usersettings/i.test(t)) throw new Error('API_DISATTIVA: attiva "Google Apps Script API" su script.google.com/home/usersettings');
    throw new Error('Apps Script API ' + code + ': ' + t.slice(0, 300));
  }
  return t ? JSON.parse(t) : {};
}
function scopes_(manifest) { try { return (JSON.parse(manifest).oauthScopes || []).slice().sort(); } catch (e) { return []; } }
// mantiene i valori propri di questa copia (codice di installazione) nel codice nuovo
function personalizza_(code) {
  return code.replace(/const INSTALL_TOKEN = '[^']*';/, "const INSTALL_TOKEN = '" + INSTALL_TOKEN + "';");
}
function aggiornaCon_(u, ignoraPermessi) {
  const scriptId = ScriptApp.getScriptId();
  const cur = apiScript_('get', 'projects/' + scriptId + '/content');
  const files = (cur.files || []).filter(function (f) { return f.name !== 'Code' && f.name !== 'appsscript'; });
  const curMan = (cur.files || []).filter(function (f) { return f.name === 'appsscript'; })[0];
  // nuovi permessi: servono il consenso del proprietario, l'aggiornamento non può farlo da solo
  const nuovi = scopes_(u.manifest).filter(function (s) { return scopes_(curMan ? curMan.source : '{}').indexOf(s) < 0; });
  if (nuovi.length && !ignoraPermessi) { P_().setProperty('aggBloccato', u.versione + '|' + nuovi.join(' ')); return { ok: false, bloccato: true, nuovi: nuovi }; }
  files.push({ name: 'Code', type: 'SERVER_JS', source: personalizza_(u.code) });
  files.push({ name: 'appsscript', type: 'JSON', source: u.manifest });
  apiScript_('put', 'projects/' + scriptId + '/content', { files: files });
  const ver = apiScript_('post', 'projects/' + scriptId + '/versions', { description: 'Bilancio Casa ' + u.versione });
  const deps = (apiScript_('get', 'projects/' + scriptId + '/deployments').deployments || []).filter(function (d) {
    return d.deploymentConfig && d.deploymentConfig.versionNumber && (d.entryPoints || []).some(function (ep) { return ep.entryPointType === 'WEB_APP'; });
  });
  deps.forEach(function (d) {
    apiScript_('put', 'projects/' + scriptId + '/deployments/' + d.deploymentId, { deploymentConfig: { scriptId: scriptId, versionNumber: ver.versionNumber, manifestFileName: 'appsscript', description: 'Bilancio Casa ' + u.versione } });
  });
  P_().deleteProperty('aggBloccato'); P_().deleteProperty('aggErrore');
  P_().setProperty('aggUltimo', u.versione + ' · ' + new Date().toISOString());
  return { ok: true, versione: u.versione, deployment: deps.length };
}
// controlla al massimo ogni 6 ore (forza = true dall'editor)
function autoAggiorna_(forza) {
  const now = Date.now(), last = Number(P_().getProperty('aggControllo') || 0);
  if (!forza && now - last < 6 * 3600000) return null;
  const lock = LockService.getScriptLock(); if (!lock.tryLock(1000)) return null;
  try {
    P_().setProperty('aggControllo', String(now));
    const u = serverUltimo_();
    if (!u || !(u.versione > SERVER_VERSION)) return { ok: true, aggiornato: false };
    return aggiornaCon_(u);
  } catch (err) {
    P_().setProperty('aggErrore', String(err).slice(0, 300)); return { ok: false, error: String(err) };
  } finally { lock.releaseLock(); }
}
// Esegui dall'editor per aggiornare subito il server (chiede anche gli eventuali nuovi permessi)
function aggiorna() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  P_().deleteProperty('aggBloccato');
  const u = serverUltimo_();
  if (!u) { Logger.log('Nessuna versione pubblicata trovata'); return; }
  if (!(u.versione > SERVER_VERSION)) { Logger.log('Già aggiornato: ' + SERVER_VERSION); return; }
  // dall'editor i nuovi permessi si possono accettare: si aggiorna anche se il manifest ne chiede altri
  const r = aggiornaCon_(u, true);
  Logger.log(JSON.stringify(r));
  Logger.log('Se Google chiede nuove autorizzazioni, esegui di nuovo "installa" e accettale.');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- persistenza ----------
function sheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function load_() {
  const sh = sheet_('_DB');
  const n = sh.getLastRow();
  let db = {};
  if (n > 0) {
    const txt = sh.getRange(1, 1, n, 1).getValues().map(function (r) { return String(r[0]).replace(/^\|/, ''); }).join('');
    if (txt) db = JSON.parse(txt);
  }
  COLS.forEach(function (c) { db[c] = db[c] || []; });
  return db;
}

function save_(db) {
  const sh = sheet_('_DB');
  const txt = JSON.stringify(db);
  const rows = [];
  // ogni blocco è preceduto da "|" così Sheets non lo interpreta mai come formula o numero
  for (let i = 0; i < txt.length; i += CHUNK) rows.push(['|' + txt.substr(i, CHUNK)]);
  sh.clearContents();
  sh.getRange(1, 1, rows.length, 1).setNumberFormat('@').setValues(rows);
}

// copia leggibile per consultazione/backup dentro Google Sheet
function writeReadable_(db) {
  const conti = {}, cats = {};
  db.conti.forEach(function (c) { conti[c.id] = c.nome; });
  db.categorie.forEach(function (c) { cats[c.id] = c; });
  const mv = db.movimenti.filter(function (m) { return !m.del && m.stato !== 'S'; })
    .sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; })
    .map(function (m) {
      const c = cats[m.cat] || {};
      return [m.data, m.descr || '', m.importo, conti[m.conto] || m.conto, c.nome || m.cat, c.tipo || '', m.stato === 'P' ? 'Previsto' : 'Eseguito', (m.fissa || m.ric) ? 'Sì' : '', m.note || ''];
    });
  const sh = sheet_('Movimenti');
  sh.clearContents();
  const head = [['Data', 'Descrizione', 'Importo', 'Conto', 'Categoria', 'Tipo', 'Stato', 'Fissa', 'Note']];
  sh.getRange(1, 1, 1, head[0].length).setValues(head).setFontWeight('bold');
  if (mv.length) sh.getRange(2, 1, mv.length, head[0].length).setValues(mv);
  sh.setFrozenRows(1);

  const rc = db.ricorrenti.filter(function (r) { return !r.del; }).map(function (r) {
    return [r.descr, r.importo, conti[r.conto] || r.conto, r.contoA ? (conti[r.contoA] || r.contoA) : '', (cats[r.cat] || {}).nome || r.cat,
      r.giorno, r.inizio, r.mesi || 'senza fine', r.ogni || 1, r.fin ? 'Sì' : '', r.ente || '', r.attivo === false ? 'No' : 'Sì'];
  });
  const sh2 = sheet_('Spese fisse');
  sh2.clearContents();
  const h2 = [['Descrizione', 'Importo', 'Conto', 'Verso conto', 'Categoria', 'Giorno', 'Primo addebito', 'N. addebiti', 'Ogni mesi', 'Finanziamento', 'Ente', 'Attiva']];
  sh2.getRange(1, 1, 1, h2[0].length).setValues(h2).setFontWeight('bold');
  if (rc.length) sh2.getRange(2, 1, rc.length, h2[0].length).setValues(rc);
  sh2.setFrozenRows(1);
}

// esegui una volta dall'editor per autorizzare e creare i fogli
function setup() {
  Logger.log(appHtml_() ? 'App trovata' : 'App non trovata: uso il file index');
  const db = load_();
  save_(db);
  writeReadable_(db);
  Logger.log('Pronto. Movimenti presenti: ' + db.movimenti.length);
}

// esegui questa funzione dall'editor se Google non ha concesso l'accesso a Drive:
// fa ricomparire la richiesta di autorizzazione (spunta la casella di Google Drive)
function autorizzaDrive() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  Logger.log('Accesso a Drive OK. Cartella principale: ' + DriveApp.getRootFolder().getName());
}

