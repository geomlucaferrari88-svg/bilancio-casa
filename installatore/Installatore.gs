/**
 * BILANCIO CASA — INSTALLATORE
 * Crea nel TUO Google Drive il foglio dei dati, lo script con il codice di Bilancio Casa e la web app pubblicata.
 * Tutto il codice arriva dal repository pubblico GitHub geomlucaferrari88-svg/bilancio-casa: nessuna
 * dipendenza da Drive o account di altre persone.
 *
 * Uso: su https://script.new incolla questo file e appsscript.json, scegli la funzione installaDaEditor
 * e premi Esegui. I link compaiono nel Registro di esecuzione e arrivano per email.
 */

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

// il codice arriva dal repository pubblico su GitHub
const GITHUB_SERVER = 'https://raw.githubusercontent.com/geomlucaferrari88-svg/bilancio-casa/main/server/BilancioCasa-server.json';
function codice_() {
  let j = null;
  try {
    const r = UrlFetchApp.fetch(GITHUB_SERVER, { muteHttpExceptions: true, followRedirects: true });
    const x = r.getResponseCode() === 200 ? JSON.parse(r.getContentText('UTF-8') || 'null') : null;
    if (x && x.code && x.manifest && x.versione) j = x;
  } catch (err) {}
  if (!j) throw new Error('Il codice di Bilancio Casa non è raggiungibile in questo momento: riprova più tardi.');
  return j;
}

function token_() {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now() + Math.random())
    .slice(0, 12).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

// installa tutto nel Drive di chi lo esegue
function installa() {
  const u = codice_();
  const email = Session.getActiveUser().getEmail();
  const ss = SpreadsheetApp.create('Bilancio Casa');
  let proj;
  try { proj = api_('post', 'projects', { title: 'Bilancio Casa', parentId: ss.getId() }); }
  catch (err) { DriveTrash_(ss); throw err; }
  const tk = token_();
  const code = u.code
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
// da eseguire dall'editor di Apps Script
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
