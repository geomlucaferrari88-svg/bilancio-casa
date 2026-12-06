/**
 * BILANCIO CASA — INSTALLATORE
 * Crea nel Drive di chi apre la pagina: il Google Sheet dei dati, lo script con il codice di Bilancio Casa
 * e la web app pubblicata; poi gli manda il link per email.
 *
 * Due modi di usarlo:
 *  A) come pagina web (quello di Luca): Esegui il deployment → Nuovo deployment → App web,
 *     Esegui come: Utente che accede all'app web, Chi ha accesso: Chiunque abbia un account Google.
 *  B) da solo, senza dipendere da nessuno: su script.new incolla questo file e appsscript.json,
 *     scegli la funzione installaDaEditor e premi Esegui. I link compaiono nel Registro e arrivano per email.
 */
const SORGENTE = 'https://script.google.com/macros/s/AKfycbzgXocgN0E30htjvbeOxkhnbRlWbTcZFC6MyGfkPyMm-ERbdeCS9GYxZ3gA5FunbBdh/exec';

function doGet() {
  return HtmlService.createHtmlOutput(PAGINA_).setTitle('Installa Bilancio Casa')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function api_(method, path, body) {
  const r = UrlFetchApp.fetch('https://script.googleapis.com/v1/' + path, { method: method, contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, payload: body ? JSON.stringify(body) : undefined });
  const code = r.getResponseCode(), t = r.getContentText();
  if (code >= 300) {
    if (/has not been used|is disabled|not enabled|SERVICE_DISABLED|usersettings/i.test(t)) throw new Error('API_DISATTIVA');
    throw new Error('Apps Script API ' + code + ': ' + t.slice(0, 300));
  }
  return t ? JSON.parse(t) : {};
}

// il codice arriva dal repository pubblico su GitHub; riserva: l'app di Luca
const GITHUB_SERVER = 'https://raw.githubusercontent.com/geomlucaferrari88-svg/bilancio-casa/main/server/BilancioCasa-server.json';
function codice_() {
  let j = null;
  for (const u of [GITHUB_SERVER, SORGENTE + '?codice=1']) {
    try {
      const r = UrlFetchApp.fetch(u, { muteHttpExceptions: true, followRedirects: true });
      const x = r.getResponseCode() === 200 ? JSON.parse(r.getContentText('UTF-8') || 'null') : null;
      if (x && x.code && x.manifest && x.versione) { j = x; break; }
    } catch (err) {}
  }
  if (!j) throw new Error('Il codice di Bilancio Casa non è raggiungibile in questo momento: riprova più tardi.');
  return j;
}

function token_() {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now() + Math.random())
    .slice(0, 12).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

// chiamata dalla pagina: stato dell'utente (installazione precedente)
function stato() {
  const p = PropertiesService.getUserProperties().getProperty('installazione');
  return { email: Session.getActiveUser().getEmail(), precedente: p ? JSON.parse(p) : null };
}

// chiamata dalla pagina: installa tutto nel Drive di chi la apre
function installa() {
  const u = codice_();
  const email = Session.getActiveUser().getEmail();
  const ss = SpreadsheetApp.create('Bilancio Casa');
  let proj;
  try { proj = api_('post', 'projects', { title: 'Bilancio Casa', parentId: ss.getId() }); }
  catch (err) { DriveTrash_(ss); throw err; }
  const tk = token_();
  const code = u.code
    .replace(/const SORGENTE_APP = '[^']*';/, "const SORGENTE_APP = '" + SORGENTE + "';")
    .replace(/const INSTALL_TOKEN = '[^']*';/, "const INSTALL_TOKEN = '" + tk + "';");
  api_('put', 'projects/' + proj.scriptId + '/content', { files: [
    { name: 'Code', type: 'SERVER_JS', source: code },
    { name: 'appsscript', type: 'JSON', source: u.manifest }
  ] });
  const ver = api_('post', 'projects/' + proj.scriptId + '/versions', { description: 'Bilancio Casa ' + u.versione });
  const dep = api_('post', 'projects/' + proj.scriptId + '/deployments', { versionNumber: ver.versionNumber, manifestFileName: 'appsscript', description: 'Bilancio Casa' });
  const ep = (dep.entryPoints || []).filter(function (e) { return e.entryPointType === 'WEB_APP'; })[0];
  if (!ep || !ep.webApp || !ep.webApp.url) throw new Error('Pubblicazione non riuscita: nessun indirizzo della web app');
  const url = ep.webApp.url, link = url + '?setup=' + tk;
  const info = { url: url, link: link, foglio: ss.getUrl(), script: 'https://script.google.com/d/' + proj.scriptId + '/edit', data: new Date().toISOString(), versione: u.versione };
  PropertiesService.getUserProperties().setProperty('installazione', JSON.stringify(info));
  try {
    MailApp.sendEmail(email, 'Bilancio Casa: la tua app è pronta',
      'Ciao!\n\nBilancio Casa è stata installata sul tuo account Google.\n\n' +
      '1) PRIMA APERTURA (da fare entro pochi giorni, dal browser):\n' + link + '\n' +
      'Google ti chiederà di autorizzare l\'app (Avanzate → Vai a Bilancio Casa), poi scegli password, email di recupero e collega Google Authenticator.\n\n' +
      '2) LINK DA USARE SEMPRE DOPO (salvalo nei preferiti, ed è quello da incollare nell\'app Android):\n' + url + '\n\n' +
      'I tuoi dati sono nel foglio: ' + ss.getUrl() + '\n\nL\'app e il server si aggiornano da soli.');
  } catch (err) { info.mailErrore = String(err); }
  return info;
}
// modo B: eseguita dall'editor di Apps Script
function installaDaEditor() {
  const p = PropertiesService.getUserProperties().getProperty('installazione');
  if (p) {
    const x = JSON.parse(p);
    console.log('Bilancio Casa è già installata (' + x.data.slice(0, 10) + ').\nLink dell\'app: ' + x.url + '\nPer reinstallare da capo esegui prima la funzione dimenticaInstallazione.');
    return;
  }
  let info;
  try { info = installa(); }
  catch (err) {
    if (String(err).indexOf('API_DISATTIVA') >= 0) throw new Error('Attiva prima "Google Apps Script API" su https://script.google.com/home/usersettings, poi riesegui.');
    throw err;
  }
  console.log('✅ Bilancio Casa installata!\n\n1) PRIMA APERTURA (password, email, Authenticator):\n' + info.link +
    '\n\n2) LINK DA USARE SEMPRE DOPO (preferiti, app Android):\n' + info.url + '\n\nFoglio dei dati: ' + info.foglio +
    (info.mailErrore ? '' : '\n\nGli stessi link ti sono arrivati per email.'));
}
function dimenticaInstallazione() { PropertiesService.getUserProperties().deleteProperty('installazione'); console.log('Fatto: ora puoi rieseguire installaDaEditor.'); }
function DriveTrash_(ss) { try { DriveApp.getFileById(ss.getId()).setTrashed(true); } catch (e) {} }

const PAGINA_ = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;min-height:100vh;background:linear-gradient(150deg,#1f2329,#3a3f47 55%,#5b616b);color:#1b1d21;display:grid;place-items:center;padding:18px;box-sizing:border-box}
.c{background:#fff;border-radius:18px;box-shadow:0 20px 50px rgba(0,0,0,.3);padding:22px;max-width:520px;width:100%}
h1{font-size:21px;margin:0 0 4px}p,li{font-size:14.5px;line-height:1.5;color:#40454f}
.step{background:#f4f5f7;border-radius:12px;padding:12px 14px;margin:12px 0}.step b.n{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#3a3f47;color:#fff;font-size:12px;margin-right:6px}
button{width:100%;font-size:17px;padding:14px;border:0;border-radius:12px;background:linear-gradient(135deg,#3a3f47,#5b616b);color:#fff;font-weight:650;cursor:pointer;margin-top:6px}
button:disabled{opacity:.6}a{color:#2b5fb4}.err{color:#b42318}.ok{color:#0a6b1c}
code{background:#eef0f3;padding:2px 6px;border-radius:6px;word-break:break-all;font-size:13px}
.sp{display:inline-block;width:16px;height:16px;border:2px solid rgba(255,255,255,.5);border-top-color:#fff;border-radius:50%;animation:r .8s linear infinite;vertical-align:-3px;margin-right:6px}@keyframes r{to{transform:rotate(360deg)}}
</style></head><body><div class="c" id="c">
<h1>Installa Bilancio Casa</h1><p id="chi">Preparo…</p>
<div class="step"><b class="n">1</b><b>Attiva l'API di Apps Script</b> (una volta sola): apri <a href="https://script.google.com/home/usersettings" target="_blank">script.google.com/home/usersettings</a> e metti su <b>ON</b> la voce "Google Apps Script API". Poi torna qui.</div>
<div class="step"><b class="n">2</b><b>Installa</b>: creo nel tuo Google Drive il foglio dei dati e la tua app, già pronta. Ci vuole circa un minuto.
<button id="go">Installa sul mio account</button><p id="msg"></p></div>
<p style="font-size:13px;color:#6b717c">I tuoi dati resteranno solo sul tuo Google Drive. L'app si aggiorna da sola.</p>
</div>
<script>
const $ = id => document.getElementById(id);
google.script.run.withSuccessHandler(s => {
  $('chi').innerHTML = 'Account: <b>' + s.email + '</b>';
  if (s.precedente) $('msg').innerHTML = 'Hai già installato Bilancio Casa il ' + new Date(s.precedente.data).toLocaleDateString('it-IT') + ': <a href="' + s.precedente.url + '" target="_blank">apri la tua app</a>. Premi Installa solo se vuoi una seconda copia nuova.';
}).withFailureHandler(e => { $('chi').textContent = ''; }).stato();
$('go').onclick = () => {
  $('go').disabled = true; $('go').innerHTML = '<span class="sp"></span>Installazione in corso…'; $('msg').className = ''; $('msg').textContent = '';
  google.script.run.withSuccessHandler(r => {
    $('c').innerHTML = '<h1>Fatto! ✓</h1><p>Bilancio Casa è installata sul tuo account. Ti ho mandato tutto anche per email.</p>' +
      '<div class="step"><b class="n">1</b><b>Prima apertura</b> (da questo browser): <a href="' + r.link + '" target="_blank">apri la tua app e configurala</a>. Google ti chiederà di autorizzarla: premi <b>Avanzate → Vai a Bilancio Casa</b>, spunta tutto e continua. Poi scegli password, email di recupero e collega Google Authenticator.</div>' +
      '<div class="step"><b class="n">2</b><b>Il tuo link</b> da salvare nei preferiti (è anche quello da incollare nell\\'app Android):<br><code>' + r.url + '</code></div>' +
      '<p>I tuoi dati: <a href="' + r.foglio + '" target="_blank">foglio Bilancio Casa</a>' + (r.mailErrore ? '<br><span class="err">Email non inviata: copia i link qui sopra.</span>' : '') + '</p>';
  }).withFailureHandler(e => {
    const m = String(e && e.message || e);
    $('go').disabled = false; $('go').textContent = 'Riprova';
    $('msg').className = 'err';
    $('msg').innerHTML = /API_DISATTIVA/.test(m) ? 'Prima va attivata l\\'API: apri <a href="https://script.google.com/home/usersettings" target="_blank">questa pagina</a>, metti su ON "Google Apps Script API", aspetta un minuto e premi Riprova.' : 'Installazione non riuscita: ' + m;
  }).installa();
};
</script></body></html>`;
