/* Views: Today, Overview, Registrations, Tickets */
(function () {
  'use strict';
  const A = App, O = A.O, AI = A.AI, esc = A.esc, $ = A.$, H = O.H;
  const dueKeys = ['call', 'followup', 'escalate'];

  /* ---------- Today (run-sheet) ---------- */
  A.views.today = function () {
    const S = A.S, c = A.ctx(), T = O.buildRunSheet(c);
    const open = T.filter((t) => !t.done), done = T.filter((t) => t.done);
    const calls = A.students.filter((s) => dueKeys.includes(O.nextStep(s, S.outcomes[s.roll], c.now).key)).length;
    const br = S.tickets.filter((t) => O.isBreach(t, c.now)).length, ma = O.mentorAlerts(S.mentors, S.clock).length;
    const sections = [[1, 'Do now', 'Late, blocked or urgent'], [2, 'Today', 'Needs action before the day ends'], [3, 'When there is time', 'Routine follow-ups']];
    const row = (t) => {
      const attrs = `data-view="${esc(t.view)}" data-ticket="${esc((t.extra && t.extra.ticket) || '')}" data-roll="${esc((t.extra && t.extra.roll) || '')}" data-college="${esc((t.extra && t.extra.college) || '')}" data-key="${esc(t.key)}"`;
      const manual = t.key.indexOf('manual:') === 0;
      return `<li class="task ${t.done ? 'done' : ''}"><input type="checkbox" id="tk-${esc(t.key)}" data-change="task-toggle" data-key="${esc(t.key)}" ${t.done ? 'checked' : ''} aria-label="Mark done: ${esc(t.title)}">
        <div class="task-main"><label class="task-title" for="tk-${esc(t.key)}">${esc(t.title)}</label><div class="task-detail">${esc(t.detail)}</div></div>
        <div class="task-side">${A.pill('muted', t.source)}${manual ? `<button class="btn ghost sm" data-act="del-manual" data-key="${esc(t.key)}">Remove</button>` : `<button class="btn ghost sm" data-act="open-task" ${attrs}>Open</button>`}</div></li>`;
    };
    const lists = sections.map(([p, title, hint]) => {
      const items = T.filter((t) => t.pri === p && !t.done);
      return `<section class="card"><div class="card-head"><div><h2>${title}</h2><p class="hint">${hint}</p></div>${A.pill(p === 1 ? 'crit' : p === 2 ? 'warn' : 'muted', items.length + (items.length === 1 ? ' task' : ' tasks'))}</div>
        ${items.length ? `<ul class="tasks">${items.map(row).join('')}</ul>` : '<div class="empty">Nothing here. Good.</div>'}</section>`;
    }).join('');
    const doneCard = done.length ? `<section class="card"><div class="card-head"><h2>Done today</h2>${A.pill('good', String(done.length))}</div><ul class="tasks">${done.map(row).join('')}</ul></section>` : '';
    const age = A.dataAgeH();
    const stale = age > 24 ? `<div class="note warn"><b>This demo data is ${Math.round(age)} hours old,</b> so tickets look more overdue than they would on day one. <button class="btn sm" data-act="reset">Reset demo data</button></div>` : '';
    const shift = S.shift ? `<div class="note info">Demo clock is moved ${S.shift} hours ahead. Change it in Settings.</div>` : '';
    A.live['ho-notes'] = () => { const cc = A.ctx(), TT = O.buildRunSheet(cc), o = $('ho-out'); if (o) o.textContent = O.handoverNote(cc, TT, $('ho-notes').value); };
    return A.head('Today', 'Your prioritised task list for ' + O.fmtDate(c.now, { weekday: 'long', day: 'numeric', month: 'long' }) + '. It is built from the live alerts in every module, so nothing depends on memory.', `<button class="btn ghost" data-act="go" data-view="overview">Open overview</button>`) + stale + shift +
      `<div class="kpis">${A.kpi('Open tasks', open.length, `${done.length} done of ${T.length}`)}${A.kpi('Do now', open.filter((t) => t.pri === 1).length, 'priority 1', open.some((t) => t.pri === 1) ? 'crit' : '')}${A.kpi('Tickets past SLA', br, 'need a reply', br ? 'crit' : '')}${A.kpi('Mentors not checked in', ma, 'classes started', ma ? 'crit' : '')}${A.kpi('Students to contact', calls, 'calls and follow-ups')}</div>
      <div class="grid g75"><div class="stack">${lists}${doneCard}</div>
      <div class="stack"><section class="card"><h2>Add your own task</h2><div class="field-row"><div class="field grow"><label for="mt-title">Task</label><input id="mt-title" data-keep data-enter="add-manual" placeholder="For example: confirm venue for Saturday workshop" autocomplete="off"></div><div class="field"><label for="mt-pri">Priority</label><select id="mt-pri"><option value="1">Do now</option><option value="2" selected>Today</option><option value="3">When free</option></select></div></div><div><button class="btn primary" data-act="add-manual">Add task</button></div></section>
      <section class="card"><div class="card-head"><h2>End-of-day handover</h2>${A.copyBtn('ho-out')}</div><div class="field"><label for="ho-notes">Notes for tomorrow (optional)</label><textarea id="ho-notes" data-keep rows="3" placeholder="Anything the next person needs to know"></textarea></div><pre class="out" id="ho-out">${esc(O.handoverNote(c, T, S.f['ho-notes']))}</pre><p class="hint">Copy this into your team group so the next person starts with full context.</p></section></div></div>`;
  };
  A.actions['task-toggle'] = (el) => { A.S.done[el.dataset.key] = el.checked; if (!el.checked) delete A.S.done[el.dataset.key]; A.save(); A.render(); };
  A.actions['add-manual'] = () => {
    const t = ($('mt-title').value || '').trim(); if (!t) { A.toast('Write the task first', 'warn'); return; }
    A.S.manual.push({ id: String(Date.now()), title: t, pri: Number($('mt-pri').value) }); A.S.f['mt-title'] = ''; A.save(); A.render(); A.toast('Task added');
  };
  A.actions['del-manual'] = (el) => { const id = el.dataset.key.replace('manual:', ''); A.S.manual = A.S.manual.filter((m) => m.id !== id); delete A.S.done[el.dataset.key]; A.save(); A.render(); };
  A.actions.go = (el) => A.go(el.dataset.view);
  A.actions['open-task'] = (el) => {
    const d = el.dataset;
    if (d.ticket) A.ui.ticket = d.ticket;
    if (d.roll) A.ui.roll = d.roll;
    if (d.college) A.ui.college = d.college;
    if (d.view === 'message-studio') A.setTemplate('nudge', 'watch');
    A.go(d.view);
  };
  A.actions.reset = () => A.reset();

  /* ---------- Overview ---------- */
  A.chartAttendance = function () {
    const W = 720, Hh = 270, ml = 38, mr = 150, mt = 14, mb = 30, N = O.CLASSES;
    const series = O.BATCHES.map((b) => ({ b, v: O.batchSeries(A.students, b.id) }));
    const all = [].concat(...series.map((s) => s.v));
    const lo = Math.max(0, Math.floor((Math.min(...all) - 2) / 10) * 10), hi = 100;
    const X = (i) => ml + (W - ml - mr) * i / (N - 1), Y = (v) => mt + (Hh - mt - mb) * (1 - (v - lo) / (hi - lo));
    let g = '';
    for (let t = lo; t <= hi; t += 10) g += `<line x1="${ml}" x2="${W - mr}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--line)"/><text x="${ml - 6}" y="${Y(t) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${t}%</text>`;
    for (let i = 0; i < N; i++) g += `<text x="${X(i)}" y="${Hh - 10}" text-anchor="middle" font-size="11" fill="var(--muted)">${i + 1}</text>`;
    const cols = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'], dash = ['', '6 3', '2 3', '10 3 2 3'];
    const labs = series.map((s, k) => ({ k, y: Y(s.v[N - 1]), name: s.b.id + ' ' + s.b.name })).sort((a, b) => a.y - b.y);
    for (let j = 1; j < labs.length; j++) if (labs[j].y - labs[j - 1].y < 14) labs[j].y = labs[j - 1].y + 14;
    series.forEach((s, k) => {
      g += `<polyline points="${s.v.map((v, i) => X(i) + ',' + Y(v)).join(' ')}" fill="none" stroke="${cols[k]}" stroke-width="2.2" stroke-linejoin="round" stroke-dasharray="${dash[k]}"/><circle cx="${X(N - 1)}" cy="${Y(s.v[N - 1])}" r="4" fill="${cols[k]}"/>`;
    });
    labs.forEach((l) => { g += `<text x="${W - mr + 10}" y="${l.y + 4}" font-size="12" font-weight="600" fill="${cols[l.k]}">${esc(l.name)}</text>`; });
    return `<div class="tw"><svg viewBox="0 0 ${W} ${Hh + 4}" width="100%" style="min-width:560px" role="img" aria-label="Attendance percentage by class number for each batch">${g}</svg></div><p class="hint">Share of each batch present, by class number. Class 1 is the oldest and class 12 the latest.</p>`;
  };
  A.views.overview = function () {
    const S = A.S, c = A.ctx(), st = A.students;
    const att = O.avg(st.map(O.attPct)), t3 = O.avg(st.map((s) => s.tests[2] / O.TEST_MAX * 100));
    const open = S.tickets.filter((t) => t.status !== 'Resolved'), br = open.filter((t) => O.isBreach(t, c.now));
    const conf = st.filter((s) => O.warnStatus(s) === 'Confirmed').length, watch = st.filter((s) => O.warnStatus(s) === 'Watch').length;
    const rows = O.BATCHES.map((b) => { const s = O.batchStat(c, b.id); return `<tr><td><b>${b.id}</b> ${esc(b.name)}</td><td class="num">${s.n}</td><td style="min-width:160px"><div class="row nowrap">${A.bar(s.att)}<span class="num-inline">${Math.round(s.att)}%</span></div></td><td class="num">${Math.round(s.t3)}%</td><td class="num">${s.flag}</td><td class="num">${s.open}</td></tr>`; }).join('');
    const report = A.ui.report || O.weeklyReport(c);
    return A.head('Overview', `Where the programs stand across ${st.length} students, ${O.BATCHES.length} batches and ${S.mentors.length} mentors.`) +
      `<div class="kpis">${A.kpi('Students', st.length, O.BATCHES.length + ' batches')}${A.kpi('Attendance', Math.round(att) + '%', 'over ' + O.CLASSES + ' classes')}${A.kpi('Latest test average', Math.round(t3) + '%', 'out of ' + O.TEST_MAX + ' marks')}${A.kpi('Open tickets', open.length, br.length + ' past SLA', br.length ? 'crit' : '')}${A.kpi('Confirmed at risk', conf, watch + ' more on watch', conf ? 'warn' : '')}</div>
      <section class="card"><h2>Batch scorecard</h2><div class="tw"><table class="t"><thead><tr><th>Batch</th><th class="num">Students</th><th>Attendance</th><th class="num">Test 3 average</th><th class="num">Need support</th><th class="num">Open tickets</th></tr></thead><tbody>${rows}</tbody></table></div></section>
      <section class="card"><h2>Attendance by class</h2>${A.chartAttendance()}</section>
      <section class="card"><div class="card-head"><div><h2>Weekly report for leadership</h2><p class="hint">Built from the live numbers on this page. ${A.ui.reportSource ? A.aiBadge(A.ui.reportSource) : A.aiBadge('Rules')}</p></div><div class="row"><button class="btn ghost sm" data-act="report-reset">Rebuild</button>${A.aiBtn('report-ai', 'Improve with Gemini')}${A.copyBtn('rep-out')}</div></div><pre class="out" id="rep-out">${esc(report)}</pre></section>`;
  };
  A.actions['report-reset'] = () => { A.ui.report = ''; A.ui.reportSource = ''; A.render(); A.toast('Report rebuilt from the latest numbers'); };
  A.actions['report-ai'] = () => {
    const base = O.weeklyReport(A.ctx());
    A.withAI('report-ai', () => AI.polish(base, 'Turn this into a clear email to the leadership team: a two-line summary first, then short paragraphs and a numbered action list. Keep every number exactly as given.'), (t) => { A.ui.report = t; A.ui.reportSource = 'Gemini'; A.toast('Report improved'); });
  };

  /* ---------- Registrations ---------- */
  A.views.registrations = function () {
    const S = A.S, r = A.regResult(), cn = r.counts;
    const stat = (s) => ({ Ready: 'good', Fix: 'crit', Duplicate: 'crit', Waitlist: 'warn' }[s]);
    const seats = r.seats.map((s) => `<div class="seat"><div class="row between"><span><b>Batch ${s.b.id}</b> ${esc(s.b.name)}</span><span class="num-inline">${s.existing + s.assigned} of ${s.b.cap} seats</span></div><div class="bar stacked"><i style="width:${s.existing / s.b.cap * 100}%"></i><i class="new" style="width:${s.assigned / s.b.cap * 100}%"></i></div></div>`).join('');
    const rows = r.rows.map((x) => `<tr class="${x.status === 'Ready' ? '' : x.status === 'Waitlist' ? 'is-warn' : 'is-crit'}"><td class="num">${x.line}</td><td>${esc(x.name || '(blank)')}</td><td>${esc(x.email || '(blank)')}</td><td>${esc(x.phone || '(blank)')}</td><td>${esc(x.college || '(blank)')}</td><td>${esc(x.course || '(blank)')}</td><td>${x.batch ? 'Batch ' + x.batch : ''}</td><td>${A.pill(stat(x.status), x.status)}</td></tr>`).join('');
    const issues = r.issues.map((i) => `<tr><td class="num">${i.line}</td><td>${esc(i.who)}</td><td>${A.pill(i.sev === 'error' ? 'crit' : 'warn', i.sev === 'error' ? 'Error' : 'Check')}</td><td>${esc(i.msg)}</td><td class="muted">${esc(i.fix)}</td></tr>`).join('');
    return A.head('Registrations', 'Paste or import the form responses. Duplicates, invalid contacts and students already enrolled are caught, names are tidied, and each valid student is placed in a batch with free seats.') +
      `<div class="grid g57"><section class="card"><h2>Form responses</h2><div class="stack tight"><div class="field"><label for="rg-in">Rows (CSV or tab separated: Name, Email, Phone, College, Course)</label><textarea id="rg-in" data-keep class="code" rows="12" spellcheck="false"></textarea></div>
        <div class="row"><button class="btn primary" data-act="rg-run">Check registrations</button><button class="btn ghost" data-act="rg-sample">Load sample</button><button class="btn ghost" data-act="rg-clear">Clear</button><label class="btn ghost file">Import CSV file<input type="file" accept=".csv,.txt,text/csv" data-change="rg-file" hidden></label></div><p class="hint">The sample has deliberate mistakes: a repeat email, a repeat phone, a typo email domain, a short phone number, a student who is already enrolled, and a full batch.</p></div></section>
        <div class="stack"><div class="kpis k3">${A.kpi('Ready to enrol', cn.ready, 'of ' + cn.total + ' rows', 'good')}${A.kpi('Need fixing', cn.fix, 'missing or invalid', cn.fix ? 'crit' : '')}${A.kpi('Duplicates', cn.dup, 'repeat email or phone', cn.dup ? 'crit' : '')}</div>
        <section class="card"><h2>Seats after assignment</h2><div class="stack tight">${seats}</div><p class="hint"><span class="swatch"></span>Already enrolled <span class="swatch new"></span>New from this list${cn.wait ? `. ${cn.wait} on the waitlist because the batch is full.` : ''}</p></section>
        <section class="card"><h2>Next steps</h2><div class="row"><button class="btn primary" data-act="rg-welcome" ${cn.ready ? '' : 'disabled'}>Create welcome messages</button><button class="btn ghost" data-act="rg-copy" ${cn.ready ? '' : 'disabled'}>Copy clean list</button><button class="btn ghost" data-act="rg-download" ${cn.ready ? '' : 'disabled'}>Download CSV</button></div><p class="hint">The clean list holds only rows with no errors. Welcome messages use the batch, mentor and class time for each student.</p></section></div></div>
      <section class="card"><h2>Rows after cleaning</h2><div class="tw"><table class="t"><thead><tr><th class="num">Row</th><th>Name</th><th>Email</th><th>Phone</th><th>College</th><th>Course</th><th>Batch</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div></section>
      <section class="card"><h2>Issues found (${r.issues.length})</h2>${r.issues.length ? `<div class="tw"><table class="t"><thead><tr><th class="num">Row</th><th>Student</th><th>Type</th><th>Problem</th><th>How to fix</th></tr></thead><tbody>${issues}</tbody></table></div>` : '<div class="empty">No issues found.</div>'}</section>`;
  };
  A.actions['rg-run'] = () => { A.cache.rk = null; A.render(); const n = A.regResult(); A.toast(n.counts.total + ' rows checked: ' + n.counts.ready + ' ready, ' + (n.counts.fix + n.counts.dup) + ' need attention'); };
  A.actions['rg-sample'] = () => { A.S.f['rg-in'] = O.sampleRegistrations(A.students); A.save(); A.render(); };
  A.actions['rg-clear'] = () => { A.S.f['rg-in'] = ''; A.save(); A.render(); };
  A.actions['rg-file'] = (el) => A.readFile(el, (t) => { A.S.f['rg-in'] = t; A.save(); A.render(); A.toast('File loaded'); });
  A.actions['rg-copy'] = (el) => A.copy(O.registrationsCsv(A.regResult().rows), el);
  A.actions['rg-download'] = () => A.download('ready-registrations.csv', O.registrationsCsv(A.regResult().rows));
  A.actions['rg-welcome'] = () => {
    const ready = A.regResult().rows.filter((r) => r.status === 'Ready');
    A.S.newStudents = ready.map((r) => ({ name: r.name, college: r.college || 'your college', batch: r.batch })); A.setTemplate('welcome', 'new'); A.save(); A.go('message-studio');
    A.toast(ready.length + ' welcome messages ready');
  };

  /* ---------- Tickets ---------- */
  A.ageCell = function (t, now) {
    const age = O.ageHours(t, now), b = O.isBreach(t, now), esca = t.status !== 'Resolved' && age > 24;
    return `<div class="num-inline">${O.fmtAge(age)}</div><div class="hint">limit ${O.SLA[t.pri]} h</div>${esca ? '<div class="flag">Escalated</div>' : b ? '<div class="flag">Past SLA</div>' : ''}`;
  };
  A.replyFor = (t) => t.reply ? t.reply.split('{first}').join(t.by.split(' ')[0]) : O.draftReply(t);
  A.views.tickets = function () {
    const S = A.S, now = A.now(), T = S.tickets, F = A.ui.tkFilter;
    const open = T.filter((t) => t.status !== 'Resolved'), done = T.filter((t) => t.status === 'Resolved'), br = open.filter((t) => O.isBreach(t, now));
    const avgRes = O.avg(done.map((t) => O.ageHours(t, now)));
    const cats = {}; T.forEach((t) => { cats[t.cat] = (cats[t.cat] || 0) + 1; });
    const cl = Object.keys(cats).sort((a, b) => cats[b] - cats[a]), mx = cats[cl[0]] || 1;
    let list = T.slice();
    if (F === 'open') list = list.filter((t) => t.status !== 'Resolved'); else if (F === 'breach') list = list.filter((t) => O.isBreach(t, now)); else if (F === 'done') list = list.filter((t) => t.status === 'Resolved');
    list.sort((a, b) => { const ra = a.status === 'Resolved' ? 1 : 0, rb = b.status === 'Resolved' ? 1 : 0; if (ra !== rb) return ra - rb; const ba = O.isBreach(a, now) ? 0 : 1, bb = O.isBreach(b, now) ? 0 : 1; if (ba !== bb) return ba - bb; return a.pri < b.pri ? -1 : a.pri > b.pri ? 1 : b.created - a.created; });
    const rows = list.map((t) => `<tr class="${O.isBreach(t, now) ? 'is-crit' : ''} ${A.ui.ticket === t.id ? 'is-sel' : ''}"><td class="num-inline">${t.id}</td><td>${esc(t.by)}<div class="hint">${esc(t.role)}, Batch ${t.batch}</div></td><td class="wide">${esc(t.text)}</td><td>${esc(t.cat)}</td><td>${A.priPill(t.pri)}</td><td>${esc(t.owner)}</td><td>${A.ageCell(t, now)}</td><td>${A.pill(t.status === 'Resolved' ? 'good' : t.status === 'In progress' ? 'info' : 'muted', t.status)}</td><td><button class="btn ghost sm" data-act="tk-view" data-id="${t.id}">View</button></td></tr>`).join('');
    const filt = [['all', 'All'], ['open', 'Open'], ['breach', 'Past SLA'], ['done', 'Resolved']].map(([k, l]) => `<button class="chip ${F === k ? 'on' : ''}" data-act="tk-filter" data-f="${k}">${l}</button>`).join('');
    const sel = T.filter((t) => t.id === A.ui.ticket)[0];
    const samples = ['The mentor did not join the class and all students are waiting right now.', 'Test link not working, exam starts at 6 PM today. Please help urgently.', 'Need my internship letter and ID card, thanks.'];
    A.ui.samples = samples;
    const last = T.filter((t) => t.id === A.ui.last)[0];
    const lastCard = last ? `<section class="card"><div class="card-head"><h2>Triage result for ${last.id}</h2>${A.aiBadge(last.via)}</div><div class="row">${A.priPill(last.pri)}${A.pill('info', last.cat)}${A.pill('muted', last.sentiment + ' tone')}${A.pill('muted', 'Owner: ' + last.owner)}</div></section>` : '';
    return A.head('Tickets', 'Log an issue and it is categorised, prioritised, assigned and answered with a draft. Every ticket keeps a handover log, so whoever picks it up sees the full history.') +
      `<div class="kpis">${A.kpi('Open', open.length, 'not resolved')}${A.kpi('Past SLA', br.length, 'P1 4 h, P2 12 h, P3 24 h', br.length ? 'crit' : '')}${A.kpi('Average resolution', avgRes.toFixed(1) + ' h', 'closed tickets')}${A.kpi('Most common issue', `<span class="k-text">${esc(cl[0] || 'None')}</span>`, cats[cl[0]] + ' tickets')}</div>
      <div class="grid g57"><section class="card"><h2>Log and triage an issue</h2><div class="stack tight">
        <div class="field"><label for="tk-by">Raised by</label><input id="tk-by" data-keep placeholder="Name" autocomplete="off"></div>
        <div class="field-row"><div class="field grow"><label for="tk-role">Role</label><select id="tk-role" data-keep><option>Student</option><option>Mentor</option><option>University coordinator</option></select></div><div class="field grow"><label for="tk-batch">Batch</label><select id="tk-batch" data-keep>${O.BATCHES.map((b) => `<option value="${b.id}">${b.id}, ${esc(b.name)}</option>`).join('')}</select></div></div>
        <div class="field"><label for="tk-text">Issue</label><textarea id="tk-text" data-keep rows="4" placeholder="Describe the issue"></textarea></div>
        ${A.ui.tkErr ? `<p class="err">${esc(A.ui.tkErr)}</p>` : ''}
        <div class="chips">${samples.map((s, i) => `<button class="chip" data-act="tk-sample" data-i="${i}">Example ${i + 1}</button>`).join('')}</div>
        <label class="check"><input type="checkbox" id="tk-ai" ${AI.enabled() ? 'checked' : 'disabled'}> Use Gemini to triage ${AI.enabled() ? '' : '(add a key in Settings)'}</label>
        <div><button class="btn primary" data-act="triage" ${A.ui.busy.triage ? 'disabled' : ''}>${A.ui.busy.triage ? 'Working...' : 'Triage and log ticket'}</button></div></div></section>
        <div class="stack"><section class="card"><h2>Issues by category</h2><div class="stack tight">${cl.map((k) => `<div><div class="row between"><span>${esc(k)}</span><span class="num-inline">${cats[k]}</span></div>${A.bar(cats[k] / mx * 100)}</div>`).join('')}</div></section>${lastCard}</div></div>
      <section class="card"><div class="card-head"><h2>All tickets</h2><div class="chips">${filt}</div></div><div class="tw"><table class="t"><thead><tr><th>ID</th><th>Raised by</th><th>Issue</th><th>Category</th><th>Priority</th><th>Owner</th><th>Age</th><th>Status</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="9" class="empty">No tickets match this filter.</td></tr>'}</tbody></table></div></section>
      ${sel ? A.ticketDetail(sel, now) : ''}`;
  };
  A.ticketDetail = function (t, now) {
    const tl = (t.events || []).slice().sort((a, b) => a.t - b.t).map((e) => `<li class="tl-item"><span class="tl-dot ${e.type}"></span><div><div class="tl-text">${esc(e.text)}</div><div class="hint">${esc(e.who)}, ${O.fmtDT(e.t)}</div></div></li>`).join('');
    const next = t.status === 'Open' ? ['In progress', 'Start work'] : t.status === 'In progress' ? ['Resolved', 'Mark resolved'] : ['Open', 'Reopen'];
    return `<section class="card" id="tk-detail"><div class="card-head"><div><h2>${t.id}: ${esc(t.cat)}</h2><p class="hint">${esc(t.by)}, ${esc(t.role)}, Batch ${t.batch}${t.college ? ', ' + esc(t.college) : ''}</p></div><div class="row">${A.priPill(t.pri)}${A.pill(t.status === 'Resolved' ? 'good' : t.status === 'In progress' ? 'info' : 'muted', t.status)}<button class="btn ghost sm" data-act="tk-close">Close</button></div></div>
      <blockquote class="quote">${esc(t.text)}</blockquote>
      <div class="grid g2"><div class="stack"><h3>Handover log</h3><ol class="tl">${tl}</ol>
        <div class="field"><label for="nt-${t.id}">Add a note for whoever picks this up next</label><textarea id="nt-${t.id}" rows="2" placeholder="What was tried, who was told, what is pending"></textarea></div>
        <div class="row"><button class="btn primary sm" data-act="tk-note" data-id="${t.id}">Add note</button><button class="btn sm" data-act="tk-status" data-id="${t.id}" data-to="${next[0]}">${next[1]}</button></div>
        <div class="field-row"><div class="field grow"><label for="ro-${t.id}">Reassign to</label><select id="ro-${t.id}">${O.OWNERS.map((o) => `<option ${o === t.owner ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div><div class="field"><label>&nbsp;</label><button class="btn ghost sm" data-act="tk-reassign" data-id="${t.id}">Reassign</button></div></div></div>
        <div class="stack"><div class="card-head"><h3>Draft reply</h3><div class="row">${A.aiBtn('tk-reply-ai', 'Improve with Gemini', `data-id="${t.id}"`)}${A.copyBtn('reply-out')}</div></div><pre class="out" id="reply-out">${esc(A.replyFor(t))}</pre><p class="hint">A person reviews every draft before it is sent. ${t.reply ? A.aiBadge('Gemini') : A.aiBadge('Rules')}</p></div></div></section>`;
  };
  A.actions['tk-filter'] = (el) => { A.ui.tkFilter = el.dataset.f; A.render(); };
  A.actions['tk-view'] = (el) => { A.ui.ticket = el.dataset.id; A.render(); const d = $('tk-detail'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  A.actions['tk-close'] = () => { A.ui.ticket = null; A.render(); };
  A.actions['tk-sample'] = (el) => { A.S.f['tk-text'] = A.ui.samples[Number(el.dataset.i)]; A.ui.tkErr = ''; A.render(); };
  const byId = (id) => A.S.tickets.filter((t) => t.id === id)[0];
  A.actions['tk-status'] = (el) => {
    const t = byId(el.dataset.id), to = el.dataset.to; if (!t) return;
    t.status = to; if (to === 'Resolved') t.resolvedAt = A.now(); else delete t.resolvedAt;
    O.addEvent(t, 'You', 'status', to === 'Open' ? 'Reopened' : to === 'In progress' ? 'Started work' : 'Resolved', A.now()); A.save(); A.render(); A.toast(t.id + ' is now ' + to);
  };
  A.actions['tk-note'] = (el) => {
    const t = byId(el.dataset.id), box = $('nt-' + el.dataset.id), v = (box.value || '').trim(); if (!t) return;
    if (!v) { A.toast('Write the note first', 'warn'); return; }
    O.addEvent(t, 'You', 'note', v, A.now()); A.save(); A.render(); A.toast('Note added to the handover log');
  };
  A.actions['tk-reassign'] = (el) => {
    const t = byId(el.dataset.id), to = $('ro-' + el.dataset.id).value; if (!t || to === t.owner) { A.toast('Pick a different owner', 'warn'); return; }
    O.addEvent(t, 'You', 'assign', 'Reassigned from ' + t.owner + ' to ' + to + '. The full history stays in this log.', A.now()); t.owner = to; A.save(); A.render(); A.toast('Reassigned to ' + to);
  };
  A.actions['tk-reply-ai'] = (el) => {
    const t = byId(el.dataset.id); if (!t) return;
    const tmpl = O.draftReply(Object.assign({}, t, { by: '{first} X' }));
    A.withAI('tk-reply-ai' + `data-id="${t.id}"`, () => AI.polish(tmpl, 'Make this reply warmer and clearer in at most 70 words. Keep the ticket number, priority, owner and hours exactly.'), (r) => { t.reply = r; O.addEvent(t, 'Gemini', 'note', 'Reply draft improved by Gemini, pending human review', A.now()); A.toast('Draft improved. Review before sending.'); });
  };
  A.actions.triage = () => {
    const S = A.S, text = ($('tk-text').value || '').trim(), by = ($('tk-by').value || '').trim() || 'Unnamed student';
    if (!text) { A.ui.tkErr = 'Describe the issue first.'; A.render(); return; }
    A.ui.tkErr = '';
    const role = $('tk-role').value, batch = $('tk-batch').value, base = O.triage(text);
    const nums = S.tickets.map((t) => Number(String(t.id).replace(/\D/g, '')) || 0), id = 'T-' + (Math.max(1000, ...nums) + 1);
    const make = (tr, reply, via) => {
      const t = { id, by, role, text, batch, mentor: '', college: '', cat: tr.cat, owner: tr.owner, pri: tr.pri, sentiment: tr.sentiment, created: A.now(), status: 'Open', events: [], reply: reply || '', via };
      O.addEvent(t, by, 'created', 'Ticket raised by ' + role.toLowerCase(), t.created);
      O.addEvent(t, via === 'Gemini' ? 'Gemini' : 'Ops Desk', 'assign', 'Triaged as ' + tr.pri + ' and assigned to ' + tr.owner + (via === 'Gemini' ? ' (AI suggestion, check before acting)' : ''), t.created + 1000);
      S.tickets.push(t); A.ui.last = id; A.ui.ticket = id; S.f['tk-text'] = ''; S.f['tk-by'] = ''; A.save(); A.render(); A.toast(id + ' logged as ' + tr.pri);
    };
    const wantAI = AI.enabled() && $('tk-ai') && $('tk-ai').checked;
    if (!wantAI) { make(base, '', 'Rules'); return; }
    A.ui.busy.triage = true; A.render();
    AI.triage(text, O.CATEGORY_NAMES, O.OWNERS, [by]).then((r) => {
      A.ui.busy.triage = false;
      const cat = O.CATEGORY_NAMES.includes(r.category) ? r.category : base.cat;
      make({ cat, owner: O.OWNERS.includes(r.owner) ? r.owner : O.ownerFor(cat), pri: /^P[123]$/.test(r.priority) ? r.priority : base.pri, sentiment: ['Positive', 'Neutral', 'Negative'].includes(r.sentiment) ? r.sentiment : base.sentiment }, typeof r.reply === 'string' ? r.reply : '', 'Gemini');
    }).catch((e) => { A.ui.busy.triage = false; A.toast(AI.friendly(e) + ' Used the rule-based triage.', 'warn'); make(base, '', 'Rules'); });
  };
})();
