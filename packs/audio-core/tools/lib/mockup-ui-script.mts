// The mock-up studio page's script (KWB-525), plain browser JavaScript in a string: the page list, a page's controls, its prompt
// parts with their versions and checks, the pictures with approve, decline and regenerate, the edit-a-picture form, the main prompt.
// Every generation first asks the cost and shows it; the user confirms that number, and only then is the picture generated.
export const SCRIPT = String.raw`
const T = new URLSearchParams(location.search).get('t') || '';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let S = null, P = null, current = null, mainView = false, poll = null;
async function api(path, body) {
  const res = await fetch(path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-mockup-token': T }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || res.statusText);
  return json;
}
const img = (file) => '/images/' + encodeURIComponent(file) + '?t=' + T;
function ask(text, yes) {
  return new Promise((done) => { $('confirmText').textContent = text; $('confirmYes').textContent = yes || 'Generate'; const d = $('confirm'); d.showModal();
    $('confirmYes').onclick = () => { d.close(); done(true); }; $('confirmNo').onclick = () => { d.close(); done(false); }; });
}
function note(text, cls) { const b = document.createElement('div'); b.className = 'banner ' + (cls || ''); b.textContent = text; $('view').prepend(b); setTimeout(() => b.remove(), 9000); }

async function loadState() {
  S = await api('/api/state');
  $('title').textContent = 'Mock-up studio: ' + S.synth;
  $('jobs').textContent = S.open.length ? S.open.length + ' job(s) waiting for the Claude session (it works the queue with the OpenArt tools)' : (S.models.length ? S.models.length + ' OpenArt models' : 'no OpenArt model list yet: ask the Claude session to post it');
  $('pages').innerHTML = S.pages.map((p) => '<div class="page' + (p.name === current ? ' on' : '') + '" data-p="' + esc(p.name) + '"><b>' + esc(p.name) + '</b> <span class="tag">' + p.kind + '</span><div class="meta">' +
    p.controls + ' controls, ' + p.shown + ' seen in a picture; ' + (p.faults ? '<span style="color:var(--bad)">' + p.faults + ' check faults</span>' : 'checks pass') + '; ' + p.approved + ' approved' + (p.pending ? ', ' + p.pending + ' to judge' : '') + (p.base ? ', base set' : '') + '</div></div>').join('') +
    '<div class="page dim" id="addWeb">+ add a web page</div>';
  document.querySelectorAll('nav .page[data-p]').forEach((el) => { el.onclick = () => { current = el.dataset.p; mainView = false; render(); }; });
  $('addWeb').onclick = async () => { const name = prompt('The web page\'s name (it is drawn as a 9:16 full-page capture):'); if (name) { await api('/api/pages/web', { name }); current = name; mainView = false; render(); } };
  if (S.open.length && !poll) poll = setInterval(() => render(true), 3000);
  if (!S.open.length && poll) { clearInterval(poll); poll = null; }
}

function controlsCard() {
  const mark = (c) => c.mapped === true ? '<span class="tag ok">mapped</span>' : c.mapped === false ? '<span class="tag bad">not mapped</span>' : '<span class="tag">unknown</span>';
  const shown = (c) => '<select data-key="' + esc(c.key) + '">' + ['', 'shown', 'missing', 'wrong'].map((v) => '<option' + (c.shown === v || (!c.shown && !v) ? ' selected' : '') + ' value="' + v + '">' + (v || 'not judged') + '</option>').join('') + '</select>';
  const rows = P.sections.map((s) => '<tr class="sec"><td colspan="8">' + esc(s.name) + (s.instances ? ' <span class="tag">one of ' + s.instances.count + ' ' + esc(s.instances.concept) + 's</span>' : '') + '</td></tr>' +
    s.controls.map((c) => '<tr><td><b>' + esc(c.label) + '</b></td><td>' + esc(c.name) + '</td><td>' + esc(c.kind) + '</td><td>' + esc(c.range) + '</td><td>' + (c.start == null ? '<span class="tag warn">no start</span>' : esc(c.start)) + '</td><td class="dim">' + esc(c.source) + '</td><td>' + mark(c) + '</td><td>' + shown(c) + '</td></tr>').join('')).join('');
  const seen = P.sections.reduce((n, s) => n + s.controls.filter((c) => c.shown === 'shown').length, 0);
  return '<section class="card"><h2>Controls from the census: ' + P.controls + ' on ' + P.sections.length + ' sections, ' + seen + ' seen in the approved picture</h2>' +
    (P.sections.length ? '<table><tr><th>label</th><th>census name</th><th>kind</th><th>range</th><th>start</th><th>source</th><th>mapped</th><th>in the picture</th></tr>' + rows + '</table>' : '<p class="dim">A web page has no census controls.</p>') + '</section>';
}

function partBlock(name, part) {
  const v = part.versions; const text = v.length ? v[v.length - 1].text : '';
  const scope = part.scope === 'shared' ? '<span class="tag">shared by every page</span>' : part.scope === 'override' ? '<span class="tag warn">this page\'s own version of a shared part</span>' : '<span class="tag">this page</span>';
  const hist = v.slice().reverse().map((x, i) => '<option value="' + (v.length - 1 - i) + '">' + esc(x.at.slice(0, 16).replace('T', ' ')) + ': ' + esc(x.note) + '</option>').join('');
  const shared = part.scope !== 'page';
  return '<div class="part" data-part="' + name + '"><div class="row"><b>' + name + '</b> ' + scope + ' <select class="hist"><option value="">' + v.length + ' version(s)</option>' + hist + '</select></div>' +
    '<textarea>' + esc(text) + '</textarea><div class="row"><input class="note" placeholder="what changed, and why (kept with the version)" style="flex:1">' +
    (shared ? '<button class="save" data-shared="1">Save for every page</button><button class="save" data-shared="0">Save for this page only</button>' : '<button class="save" data-shared="0">Save</button>') + '</div></div>';
}

function settingsRow(id) {
  const st = P.settings || {}; const models = S.models;
  const m = models.find((x) => x.id === st.model) || models[0] || { aspects: [], resolutions: [], qualities: [] };
  const sel = (k, list, val) => '<select data-s="' + k + '">' + list.map((x) => '<option' + (x === val ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>';
  return '<div class="row" id="' + id + '" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">model ' + sel('model', models.map((x) => x.id), st.model) + ' aspect ' + sel('aspect', m.aspects.length ? m.aspects : [st.aspect || ''], st.aspect) +
    ' size ' + sel('resolution', m.resolutions.length ? m.resolutions : [st.resolution || ''], st.resolution) + (m.qualities.length ? ' quality ' + sel('quality', m.qualities, st.quality) : '') + '</div>';
}
const settingsFrom = (id) => { const o = {}; document.querySelectorAll('#' + id + ' select').forEach((s) => { o[s.dataset.s] = s.value; }); return o; };

async function waitJob(id) {
  for (let i = 0; i < 600; i++) { const j = (await api('/api/job?id=' + id)).job; if (j && (j.status === 'done' || j.status === 'failed')) return j; await new Promise((r) => setTimeout(r, 2000)); }
  throw new Error('no answer from the Claude session yet: is its watch running?');
}
async function generate(body) {
  let e = await api('/api/estimate', body);
  if (e.job) { note('Asking OpenArt for the cost: the Claude session answers the queue.', 'info'); const j = await waitJob(e.job.id); if (j.status === 'failed') throw new Error(j.error); e = await api('/api/estimate', body); }
  const s = body.settings || P.settings || {};
  if (!(await ask('This spends about ' + e.credits + ' OpenArt credits (' + [s.model, s.aspect, s.resolution, s.quality].filter(Boolean).join(', ') + '). Generate?'))) return;
  const g = await api('/api/generate', Object.assign({}, body, { confirmCredits: e.credits }));
  note('Queued. The Claude session generates it with OpenArt and the picture appears here.', 'info');
  await loadState(); waitJob(g.job.id).then((j) => { if (j.status === 'failed') note('The generation failed: ' + j.error); render(true); });
}

function imagesCard() {
  const cards = P.images.slice().reverse().map((i) => '<div class="img ' + i.status + '"><img src="' + img(i.file) + '" data-zoom="' + esc(i.file) + '" alt="' + esc(i.id) + '">' +
    '<div class="dim">' + esc(i.id) + ': ' + i.status + (i.id === P.base ? ', <b>base</b>' : '') + (i.id === P.style ? ', <b>style picture</b>' : '') + (i.mode === 'edit' ? ', edit of ' + esc(i.parent) + ' at "' + esc(i.section) + '"' : '') +
    '<br>' + esc([i.settings.model, i.settings.aspect, i.settings.resolution, i.settings.quality].filter(Boolean).join(', ')) + (i.credits != null ? ', ' + i.credits + ' credits' : '') + '</div>' +
    '<div class="row"><button class="good" data-act="approved" data-id="' + i.id + '">Approve</button><button class="bad" data-act="declined" data-id="' + i.id + '">Decline</button><button data-act="regen" data-id="' + i.id + '">Regenerate</button>' +
    (i.status === 'approved' ? '<button data-act="base" data-id="' + i.id + '">Make base</button><button data-act="style" data-id="' + i.id + '">Use as style picture</button>' : '') + '<button data-act="prompt" data-id="' + i.id + '">Prompt</button></div>' +
    '<pre hidden id="pr-' + i.id + '">' + esc(i.prompt) + '\n\nreferences: ' + esc(i.references.map((r) => r.role + ' ' + r.image).join(', ') || 'none') + '</pre></div>').join('');
  return '<section class="card"><h2>Pictures</h2>' + (cards ? '<div class="grid">' + cards + '</div>' : '<p class="dim">None yet.</p>') + '</section>';
}

function editCard() {
  if (!P.base) return '<section class="card"><h2>Edit a picture</h2><p class="dim">Approve a picture and make it this page\'s base: after that every fix is an edit of ONE section, everything else kept pixel for pixel (a whole regeneration re-rolls everything).</p></section>';
  const sections = ['THE TOP BAR', 'THE PAGE TABS'].concat(P.sections.map((s) => s.name));
  return '<section class="card"><h2>Edit the base picture, one section at a time</h2><div class="row" style="display:flex;gap:8px;align-items:center">section <select id="edSec">' + sections.map((s) => '<option>' + esc(s) + '</option>').join('') + '</select></div>' +
    '<textarea id="edChange" placeholder="The change, every printed word in double quotes, counts in capitals."></textarea><pre id="edPrev" class="dim">The edit prompt appears here.</pre><ul id="edFaults" class="faults"></ul>' + settingsRow('edSet') + '<div class="row"><button id="edGo" class="primary">Estimate and edit</button></div></section>';
}

async function render(quiet) {
  await loadState();
  if (mainView) return renderMain();
  if (!current) return;
  P = await api('/api/page?name=' + encodeURIComponent(current));
  const faults = P.faults.length ? '<ul class="faults">' + P.faults.map((f) => '<li><b>' + esc(f.check) + '</b>: ' + esc(f.text) + '</li>').join('') + '</ul>' : '<p class="nofaults">Every check passes.</p>';
  const problem = P.settingsProblem ? '<div class="banner">' + esc(P.settingsProblem) + '</div>' : '';
  if (quiet && document.activeElement && document.activeElement.tagName === 'TEXTAREA') return;
  $('view').innerHTML = '<h2>' + esc(P.name) + ' <span class="tag">' + P.kind + ' page</span></h2>' + problem + controlsCard() +
    '<section class="card"><h2>Prompt sections</h2>' + ['style', 'header', 'tabs', 'main', 'footer', 'rules'].map((n) => partBlock(n, P.parts[n])).join('') + '</section>' +
    '<section class="card"><h2>The assembled prompt and its checks</h2>' + faults + '<pre>' + esc(P.prompt) + '</pre>' + settingsRow('genSet') +
    '<div class="row"><button id="genGo" class="primary">Estimate and generate the page</button> <span class="dim">' + (P.style ? 'attaches the style picture ' + esc(P.style) : 'no style picture yet: the first picture is made from the words alone') + '</span></div></section>' +
    editCard() + imagesCard();
  wire();
}

function wire() {
  document.querySelectorAll('select[data-key]').forEach((s) => { s.onchange = () => api('/api/shown', { page: P.name, key: s.dataset.key, value: s.value }).then(() => loadState()); });
  document.querySelectorAll('.part').forEach((el) => {
    const name = el.dataset.part; const ta = el.querySelector('textarea');
    el.querySelector('.hist').onchange = (e) => { const i = e.target.value; if (i !== '') ta.value = P.parts[name].versions[Number(i)].text; };
    el.querySelectorAll('.save').forEach((b) => { b.onclick = async () => {
      const r = await api('/api/part', { page: P.name, part: name, text: ta.value, note: el.querySelector('.note').value, shared: b.dataset.shared === '1' });
      note(r.faults.length ? r.faults.length + ' check fault(s): see the list under the assembled prompt' : 'Saved; every check passes.', r.faults.length ? '' : 'info'); render(); }; });
  });
  const go = $('genGo'); if (go) go.onclick = () => generate({ page: P.name, mode: 'page', settings: settingsFrom('genSet') }).catch((e) => note(e.message));
  document.querySelectorAll('[data-act]').forEach((b) => { b.onclick = async () => {
    const i = P.images.find((x) => x.id === b.dataset.id); const act = b.dataset.act;
    try {
      if (act === 'approved' || act === 'declined') await api('/api/image', { id: i.id, status: act });
      else if (act === 'base') await api('/api/base', { page: P.name, id: i.id });
      else if (act === 'style') await api('/api/style', { id: i.id });
      else if (act === 'prompt') { $('pr-' + i.id).hidden = !$('pr-' + i.id).hidden; return; }
      else if (act === 'regen') await generate(i.mode === 'edit' ? { page: P.name, mode: 'edit', section: i.section, change: i.change, settings: i.settings } : { page: P.name, mode: 'page', settings: i.settings });
      render();
    } catch (e) { note(e.message); } }; });
  document.querySelectorAll('[data-zoom]').forEach((im) => { im.onclick = () => { $('zoomImg').src = img(im.dataset.zoom); $('zoom').showModal(); }; });
  const prev = async () => { const r = await api('/api/edit-preview?page=' + encodeURIComponent(P.name) + '&section=' + encodeURIComponent($('edSec').value) + '&change=' + encodeURIComponent($('edChange').value));
    $('edPrev').textContent = r.prompt; $('edFaults').innerHTML = r.faults.map((f) => '<li><b>' + esc(f.check) + '</b>: ' + esc(f.text) + '</li>').join(''); };
  if ($('edGo')) { $('edSec').onchange = prev; $('edChange').oninput = prev; prev();
    $('edGo').onclick = () => generate({ page: P.name, mode: 'edit', section: $('edSec').value, change: $('edChange').value, settings: settingsFrom('edSet') }).catch((e) => note(e.message)); }
}

async function renderMain() {
  const first = S.pages[0] && S.pages[0].name;
  P = first ? await api('/api/page?name=' + encodeURIComponent(first)) : null;
  const shared = P ? ['style', 'header', 'rules'].map((n) => partBlock(n, { scope: 'shared', versions: P.parts[n].shared, shared: P.parts[n].shared })).join('') : '';
  $('view').innerHTML = '<h2>The main prompt and the studio\'s settings</h2><section class="card"><h2>Shared prompt sections</h2><p class="dim">The main style prompt (colours as measured #RRGGBB values, materials, the overall design), the top bar and the hard rules: every page assembles these.</p>' + shared + '</section>' +
    '<section class="card"><h2>Names</h2><div class="row" style="display:flex;gap:8px">synth <input id="synth" value="' + esc(S.synth) + '"> maker <input id="maker" value="' + esc(S.maker) + '"> <button id="saveNames">Save</button></div></section>' +
    '<section class="card"><h2>The style picture</h2><p class="dim">' + (S.style ? 'Now: ' + esc(S.style) + '. ' : '') + 'Every page prompt attaches this ONE picture. Approve a generated picture and press "Use as style picture" on it, or name a picture on disk:</p><div class="row" style="display:flex;gap:8px"><input id="styleFile" style="flex:1" placeholder="/absolute/path/to/approved.png"><button id="styleGo">Use it</button></div></section>' +
    '<section class="card"><h2>The census behind the pages</h2><p>' + (S.unknown.length ? '<span style="color:var(--bad)">' + S.unknown.length + ' page entries name no census row: ' + esc(S.unknown.slice(0, 12).map((u) => u.page + ': ' + u.entry).join('; ')) + '</span>' : 'Every page entry is a census row.') + ' ' + S.unplaced + ' census rows are on no page.</p></section>';
  document.querySelectorAll('.part').forEach((el) => { const name = el.dataset.part; const ta = el.querySelector('textarea');
    el.querySelector('.hist').onchange = (e) => { const i = e.target.value; if (i !== '') ta.value = P.parts[name].shared[Number(i)].text; };
    el.querySelectorAll('.save').forEach((b) => { if (b.dataset.shared !== '1') { b.remove(); return; } b.onclick = async () => { await api('/api/part', { part: name, text: ta.value, note: el.querySelector('.note').value, shared: true, page: first }); note('Saved for every page.', 'info'); render(); }; }); });
  $('saveNames').onclick = async () => { await api('/api/settings', { synth: $('synth').value, maker: $('maker').value }); render(); };
  $('styleGo').onclick = async () => { try { await api('/api/style-file', { file: $('styleFile').value }); render(); } catch (e) { note(e.message); } };
}

$('mainBtn').onclick = () => { mainView = true; render(); };
$('modelsBtn').onclick = async () => { await api('/api/models/refresh', {}); note('Asked the Claude session for OpenArt\'s models, sizes and qualities (no credits are spent).', 'info'); loadState(); };
$('stopBtn').onclick = async () => { if (await ask('Stop the studio? The state is saved; start it again from the session.')) { await api('/api/stop', {}); document.body.innerHTML = '<p style="padding:20px">The studio is stopped.</p>'; } };
$('zoomClose').onclick = () => $('zoom').close();
render().catch((e) => { $('view').innerHTML = '<div class="banner">' + esc(e.message) + '</div>'; });
`;
