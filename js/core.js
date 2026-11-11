/* CipherOps Copilot: app core (state, routing, shared UI helpers, events). Views live in views-a.js and views-b.js. */
(function () {
  'use strict';
  const O = Ops, AI = window.AI, H = O.H, esc = O.esc;
  const KEY = 'cipherops.v2', THEME = 'cipherops.theme';
  const $ = (id) => document.getElementById(id);

  const VIEWS = [
    { id: 'today', label: 'Today', group: 'Daily' },
    { id: 'overview', label: 'Overview', group: 'Daily' },
    { id: 'registrations', label: 'Registrations', group: 'Run programs' },
    { id: 'tickets', label: 'Tickets', group: 'Run programs' },
    { id: 'test-guardian', label: 'Test guardian', group: 'Run programs' },
    { id: 'early-warning', label: 'Early warning', group: 'Run programs' },
    { id: 'mentors', label: 'Mentors', group: 'Run programs' },
    { id: 'message-studio', label: 'Message Studio', group: 'Communicate' },
    { id: 'partner-reports', label: 'Partner reports', group: 'Communicate' },
    { id: 'feedback', label: 'Feedback', group: 'Insight' },
    { id: 'ask-data', label: 'Ask your data', group: 'Insight' },
    { id: 'playbook', label: 'Playbook', group: 'Library' },
    { id: 'settings', label: 'Settings', group: 'Setup' }
  ];

  const App = window.App = {
    O, AI, VIEWS, $, esc, view: 'today', S: null, students: O.buildStudents(),
    ui: { tkFilter: 'all', ewBatch: 'all', ewStatus: 'all', gdDirty: false, ticket: null, roll: null, college: O.COLLEGES[0], tpl: 'class', aud: 'batch:A', last: null, asks: [], fb: null, fbSource: 'Rules', busy: {}, tkErr: '', report: '', reportSource: '', models: null, aiStatus: null, open: {}, scripts: {}, pn: {}, mu: '' },
    actions: {}, views: {}, live: {}, cache: {}
  };

  /* ---------- state ---------- */
  function load() { try { const r = localStorage.getItem(KEY); if (r) { const s = JSON.parse(r); if (s && s.v === 2) return s; } } catch (e) { /* blocked */ } return null; }
  App.save = function () { try { App.S.v = 2; localStorage.setItem(KEY, JSON.stringify(App.S)); } catch (e) { /* blocked */ } };
  function fresh() { const s = O.seedState(Date.now()); s.v = 2; s.shift = 0; s.newStudents = []; return s; }
  App.reset = function () {
    App.S = fresh(); App.cache = {};
    Object.assign(App.ui, { ticket: null, roll: null, last: null, asks: [], fb: null, fbSource: 'Rules', tkErr: '', report: '', reportSource: '', gdDirty: false });
    App.save(); App.render(); App.toast('Demo data reset');
  };
  App.S = load() || fresh();
  App.S.shift = App.S.shift || 0; App.S.newStudents = App.S.newStudents || [];
  AI.names = App.students.map((s) => s.name).concat(O.MENTORS.map((m) => m.name));

  App.now = () => Date.now() + (App.S.shift || 0) * H;
  App.dataAgeH = () => (Date.now() - App.S.savedAt) / H;

  App.guard = function () {
    const S = App.S, txt = S.f['gd-in'], max = Number(S.f['gd-max']) || 50, k = txt + '|' + max;
    if (App.cache.gk !== k) { App.cache.gk = k; App.cache.gv = O.runChecks(txt, max, App.students); }
    return App.cache.gv;
  };
  App.gateInfo = function () {
    const S = App.S, g = App.guard(), gs = O.gateStatus(g, S.release, S.f['gd-in']);
    return { step: gs.step, fp: gs.fp, errors: g.errors, test: S.release.test, reviewer: (S.release.approval || {}).by || '' };
  };
  App.regResult = function () {
    const txt = App.S.f['rg-in'];
    if (App.cache.rk !== txt) { App.cache.rk = txt; App.cache.rv = O.checkRegistrations(txt, App.students); }
    return App.cache.rv;
  };
  App.ctx = function () {
    const S = App.S, rg = App.regResult();
    return { students: App.students, tickets: S.tickets, mentors: S.mentors, clock: S.clock, now: App.now(), outcomes: S.outcomes, done: S.done, manual: S.manual, gate: App.gateInfo(), regIssues: rg.counts.fix + rg.counts.dup + rg.counts.wait, partnerSent: S.partnerSent, newStudents: S.newStudents };
  };

  /* ---------- small UI helpers ---------- */
  App.pill = (cls, text) => `<span class="pill ${cls || 'muted'}">${esc(text)}</span>`;
  App.priPill = (p) => App.pill(p === 'P1' ? 'crit' : p === 'P2' ? 'warn' : 'muted', p);
  App.kpi = (label, value, note, cls) => `<div class="kpi ${cls || ''}"><span class="k-label">${esc(label)}</span><b class="k-value">${value}</b>${note ? `<span class="k-note">${note}</span>` : ''}</div>`;
  App.head = (title, desc, actions) => `<header class="page-head"><div><h1>${esc(title)}</h1><p>${desc}</p></div>${actions ? `<div class="row">${actions}</div>` : ''}</header>`;
  App.copyBtn = (target, label) => `<button class="btn ghost sm" data-act="copy" data-target="${target}">${label || 'Copy'}</button>`;
  App.bar = (pct, cls) => `<div class="bar ${cls || ''}" role="presentation"><i style="width:${Math.max(0, Math.min(100, Math.round(pct)))}%"></i></div>`;
  App.aiBadge = (src) => src ? App.pill(src === 'Gemini' ? 'info' : 'muted', src === 'Gemini' ? 'Written by Gemini' : 'Rule-based') : '';
  App.aiBtn = function (act, label, attrs) {
    const on = AI.enabled(), busy = App.ui.busy[act + (attrs || '')];
    return `<button class="btn ghost sm ai ${on ? '' : 'off'}" data-act="${act}" ${attrs || ''} ${busy ? 'disabled' : ''} title="${on ? 'Uses your Gemini key' : 'Add a free Gemini key in Settings to use this'}">${busy ? 'Working...' : esc(label)}</button>`;
  };
  App.needKey = function () { if (AI.enabled()) return false; App.toast('Add a free Gemini key in Settings to use this. Everything else works without it.', 'warn'); return true; };
  /* Run an AI call with a busy flag. okFn gets the result. Errors show a friendly toast and the caller keeps its rule-based result. */
  App.withAI = function (busyKey, promiseFn, okFn, failFn) {
    if (App.needKey()) return;
    App.ui.busy[busyKey] = true; App.render();
    promiseFn().then((r) => { App.ui.busy[busyKey] = false; okFn(r); App.save(); App.render(); })
      .catch((e) => { App.ui.busy[busyKey] = false; App.toast(AI.friendly(e), 'warn'); if (failFn) failFn(e); App.render(); });
  };

  let toastTimer = 0;
  App.toast = function (msg, kind) {
    const t = $('toast'); if (!t) return;
    t.textContent = msg; t.className = 'toast show ' + (kind || '');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = 'toast ' + (kind || ''); }, 3600);
  };
  App.copy = function (text, btn) {
    const old = btn ? btn.textContent : '';
    const done = () => { if (btn) { btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = old; }, 1300); } else App.toast('Copied'); };
    const fb = () => { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { App.toast('Select the text and copy it by hand', 'warn'); } ta.remove(); };
    try { navigator.clipboard.writeText(text).then(done, fb); } catch (e) { fb(); }
  };
  App.download = function (name, text, mime) {
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: mime || 'text/csv;charset=utf-8' }));
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    App.toast('Downloaded ' + name);
  };
  App.readFile = function (input, cb) {
    const f = input.files && input.files[0]; if (!f) return;
    if (f.size > 1500000) { App.toast('That file is too large for this demo (limit 1.5 MB)', 'warn'); return; }
    const r = new FileReader(); r.onload = () => { cb(String(r.result)); input.value = ''; }; r.onerror = () => App.toast('Could not read that file', 'warn'); r.readAsText(f);
  };

  /* ---------- navigation ---------- */
  function badges() {
    const c = App.ctx(), T = O.buildRunSheet(c);
    const dueCalls = App.students.filter((s) => ['call', 'followup', 'escalate'].includes(O.nextStep(s, c.outcomes[s.roll], c.now).key)).length;
    return {
      'today': T.filter((t) => !t.done && t.pri === 1).length,
      'tickets': c.tickets.filter((t) => O.isBreach(t, c.now)).length,
      'early-warning': dueCalls,
      'mentors': O.mentorAlerts(c.mentors, c.clock).length,
      'registrations': c.regIssues,
      'test-guardian': c.gate.step === 'blocked' ? c.gate.errors : 0
    };
  }
  function renderNav() {
    const b = badges(); let last = '', html = '';
    VIEWS.forEach((v) => {
      if (v.group !== last) { html += `<div class="side-label">${v.group}</div>`; last = v.group; }
      const n = b[v.id];
      html += `<a href="#${v.id}" ${App.view === v.id ? 'aria-current="page"' : ''}><span>${v.label}</span>${n ? `<span class="count">${n}</span>` : ''}</a>`;
    });
    html += `<div class="side-label">About</div><a href="case-study.html"><span>Case study</span></a>`;
    $('nav').innerHTML = html;
    const ai = $('ai-state'); if (ai) ai.innerHTML = AI.enabled() ? `<span class="dot on"></span>Gemini is on (${esc(AI.model)})` : `<span class="dot"></span>Gemini is off, using rules`;
  }
  App.render = function () {
    const v = App.views[App.view] || App.views.today, main = $('main');
    main.innerHTML = v();
    main.querySelectorAll('[data-keep]').forEach((el) => { const val = App.S.f[el.id]; if (val !== undefined) el.value = val; });
    renderNav();
    const meta = VIEWS.filter((x) => x.id === App.view)[0];
    document.title = (meta ? meta.label : 'Today') + ' | CipherOps Copilot';
  };
  function fromHash() { const v = (location.hash || '').slice(1); return VIEWS.some((x) => x.id === v) ? v : 'today'; }
  App.go = function (v) { if (location.hash === '#' + v) { App.view = v; App.render(); } else location.hash = v; };
  window.addEventListener('hashchange', () => { App.view = fromHash(); App.render(); window.scrollTo(0, 0); document.body.classList.remove('menu-open'); const m = $('main'); if (m) m.focus({ preventScroll: true }); });

  /* ---------- theme ---------- */
  function applyTheme(t) { if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme'); }
  App.actions.theme = function () {
    const cur = document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = cur === 'dark' ? 'light' : 'dark'; applyTheme(next); try { localStorage.setItem(THEME, next); } catch (e) { /* blocked */ }
  };
  App.actions.menu = function () { document.body.classList.toggle('menu-open'); };

  /* ---------- events ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
    const fn = App.actions[t.dataset.act]; if (fn) { e.preventDefault(); fn(t, e); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || !t.dataset) return;
    if (t.hasAttribute('data-keep')) { App.S.f[t.id] = t.value; App.save(); }
    if (t.dataset.change && App.actions[t.dataset.change]) App.actions[t.dataset.change](t, e);
  });
  document.addEventListener('input', (e) => {
    const t = e.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-keep')) return;
    App.S.f[t.id] = t.value;
    if (t.id === 'gd-in' || t.id === 'gd-max') { App.ui.gdDirty = true; const b = $('gd-dirty'); if (b) b.hidden = false; }
    if (App.live[t.id]) App.live[t.id](t);
  });
  /* Remember which disclosure panels are open so a re-render does not collapse them. */
  document.addEventListener('toggle', (e) => { const d = e.target; if (d && d.dataset && d.dataset.openId) App.ui.open[d.dataset.openId] = d.open; }, true);
  document.addEventListener('keydown', (e) => {
    const t = e.target; if (e.key === 'Enter' && t && t.dataset && t.dataset.enter && App.actions[t.dataset.enter]) { e.preventDefault(); App.actions[t.dataset.enter](t, e); }
  });

  App.init = function () {
    try { applyTheme(localStorage.getItem(THEME)); } catch (e) { /* blocked */ }
    App.view = fromHash(); App.render();
  };
})();
