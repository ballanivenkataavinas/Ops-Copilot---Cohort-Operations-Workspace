/* Views: Test guardian, Early warning, Mentors, Message Studio, Partner reports, Feedback, Ask your data, Playbook, Settings */
(function () {
  'use strict';
  const A = App, O = A.O, AI = A.AI, esc = A.esc, $ = A.$, H = O.H;

  /* ---------- Test guardian with release gate ---------- */
  A.views['test-guardian'] = function () {
    const S = A.S, g = A.guard(), R = S.release, max = Number(S.f['gd-max']) || 50, gi = A.gateInfo(), step = gi.step;
    const stale = R.approval && R.approval.fp !== gi.fp && step !== 'released';
    const V = {
      blocked: ['bad', 'Blocked: do not share', g.errors + ' blocking error' + (g.errors === 1 ? '' : 's') + ' found in ' + g.count + ' rows. Fix these first: ' + g.issues.filter((i) => i.sev === 'error').map((i) => 'row ' + i.line + ' (' + i.msg.toLowerCase() + ')').join('; ') + '.'],
      'needs-review': ['warn', 'Checker passed. A second person must review.', g.warns + ' item' + (g.warns === 1 ? '' : 's') + ' to confirm. Results cannot be released until a different reviewer signs off.'],
      approved: ['info', 'Approved by ' + gi.reviewer + '. Ready to release.', 'The sheet has not changed since the sign-off.'],
      released: ['ok', 'Released', 'This exact sheet was released. Any edit resets the gate.']
    }[step];
    const st = (n, t, d, s) => `<li class="step ${s}"><span class="step-n">${n}</span><div><div class="step-t">${t}</div><div class="step-d">${d}</div></div></li>`;
    const s1 = g.errors === 0 ? 'done' : 'cur', s2 = step === 'approved' || step === 'released' ? 'done' : step === 'needs-review' ? 'cur' : 'lock', s3 = step === 'released' ? 'done' : step === 'approved' ? 'cur' : 'lock';
    const stepper = `<ol class="steps">${st(1, 'Checker passes', 'No blocking errors', s1)}${st(2, 'Second reviewer signs off', 'A different person confirms', s2)}${st(3, 'Release', 'Share with students', s3)}</ol>`;
    let panel = '';
    if (step === 'blocked') panel = '<p class="hint">Fix the errors in the sheet, then run the check again. The review step opens when the checker passes.</p>';
    else if (step === 'needs-review') {
      const ck = R.checks, box = (k, l) => `<label class="check"><input type="checkbox" data-change="rl-check" data-k="${k}" ${ck[k] ? 'checked' : ''}> ${l}</label>`;
      panel = `${stale ? '<div class="note warn">The sheet changed after the last sign-off, so a new review is needed.</div>' : ''}<div class="field"><label for="rl-reviewer">Second reviewer (a different person)</label><input id="rl-reviewer" data-change="rl-field" data-k="reviewer" value="${esc(R.reviewer)}" placeholder="Reviewer name" autocomplete="off"></div>
        <div class="stack tight">${box('rows', 'I spot-checked the top five and bottom five rows against the mark sheet')}${box('max', 'I confirmed the maximum marks are correct for this test')}${box('roster', 'I confirmed absent students are listed correctly')}</div>
        <div><button class="btn primary" data-act="rl-approve">Approve for release</button></div>`;
    } else if (step === 'approved') panel = `<p>Approved by <b>${esc(R.approval.by)}</b> on ${O.fmtDT(R.approval.at)}.</p><div class="row"><button class="btn primary" data-act="rl-release">Release results</button><button class="btn ghost" data-act="rl-withdraw">Withdraw approval</button></div>`;
    else panel = `<p>Released on ${O.fmtDT(R.released.at)}. Approved by <b>${esc((R.approval || {}).by || 'reviewer')}</b>.</p><div><button class="btn ghost" data-act="rl-new">Start a new release</button></div>`;
    const log = R.log.length ? `<ul class="log">${R.log.slice().reverse().slice(0, 6).map((l) => `<li><span class="hint">${O.fmtDT(l.t)}</span> ${esc(l.text)}</li>`).join('')}</ul>` : '<p class="hint">No release activity yet.</p>';
    const mx = Math.max(1, ...g.bands.map((b) => b.n));
    const rowsI = g.issues.map((i) => `<tr><td class="num">${i.line}</td><td class="num-inline">${esc(i.roll)}</td><td>${A.pill(i.sev === 'error' ? 'crit' : 'warn', i.sev === 'error' ? 'Error' : 'Check')}</td><td>${esc(i.msg)}</td><td class="muted">${esc(i.fix)}</td></tr>`).join('');
    const rep = ['RESULT SHEET CHECK', 'Rows checked: ' + g.count, 'Errors: ' + g.errors + '   Checks to confirm: ' + g.warns, ''].concat(g.issues.map((i) => 'Row ' + i.line + ' [' + i.roll + '] ' + (i.sev === 'error' ? 'ERROR' : 'CHECK') + ': ' + i.msg + '. ' + i.fix)).join('\n');
    return A.head('Test guardian', 'Results are checked by the tool and then signed off by a second person before release. Research on spreadsheets found that one reviewer misses a large share of errors, so the gate asks for two.') +
      `<div class="verdict ${V[0]}"><b>${V[1]}</b><span>${esc(V[2])}</span></div>${stepper}
      <div class="grid g2"><section class="card"><h2>Result sheet</h2><div class="stack tight"><div class="field"><label for="gd-in">Rows (Roll, Name, Marks as CSV or tab separated)</label><textarea id="gd-in" data-keep class="code" rows="14" spellcheck="false"></textarea></div>
        <div class="field-row"><div class="field"><label for="gd-max">Maximum marks</label><input id="gd-max" data-keep type="number" min="1" style="width:110px"></div><div class="field"><label for="rl-test">Test</label><select id="rl-test" data-change="rl-field" data-k="test">${['Test 1', 'Test 2', 'Test 3'].map((t) => `<option ${t === R.test ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
        <div class="note warn" id="gd-dirty" ${A.ui.gdDirty ? '' : 'hidden'}>You edited the sheet. Run the error check to update the result.</div>
        <div class="row"><button class="btn primary" data-act="gd-run">Run error check</button><button class="btn ghost" data-act="gd-sample">Load messy sample</button><button class="btn ghost" data-act="gd-clean">Load clean sample</button><label class="btn ghost file">Import CSV file<input type="file" accept=".csv,.txt,text/csv" data-change="gd-file" hidden></label></div></div></section>
        <section class="card"><h2>Release gate</h2><div class="stack">${panel}<div><h3>Activity</h3>${log}</div></div></section></div>
      <section class="card"><div class="card-head"><h2>Issues found (${g.issues.length})</h2>${A.copyBtn('gd-rep', 'Copy report')}</div>${g.issues.length ? `<div class="tw"><table class="t"><thead><tr><th class="num">Row</th><th>Roll</th><th>Type</th><th>Problem</th><th>How to fix</th></tr></thead><tbody>${rowsI}</tbody></table></div>` : '<div class="empty">No issues found.</div>'}<pre id="gd-rep" class="sr">${esc(rep)}</pre></section>
      <div class="grid g2"><section class="card"><h2>Score summary</h2><div class="kpis k3">${A.kpi('Average', g.mean.toFixed(1), 'of ' + max)}${A.kpi('Highest', g.hi)}${A.kpi('Lowest', g.lo)}</div><div class="stack tight top">${g.bands.map((b) => `<div><div class="row between"><span>${b.l}</span><span class="num-inline">${b.n}</span></div>${A.bar(b.n / mx * 100)}</div>`).join('')}</div></section>
      <section class="card"><h2>Rank list (clean rows only)</h2><div class="tw"><table class="t"><thead><tr><th class="num">Rank</th><th>Roll</th><th>Name</th><th class="num">Marks</th></tr></thead><tbody>${g.rank.slice(0, 8).map((r) => `<tr><td class="num">${r.rank}</td><td class="num-inline">${r.roll}</td><td>${esc(r.name)}</td><td class="num">${r.mark}</td></tr>`).join('')}</tbody></table></div><p class="hint">Rows with errors stay out until fixed. Equal marks share a rank.</p></section></div>`;
  };
  const logRel = (text) => { A.S.release.log.push({ t: A.now(), text }); };
  A.actions['gd-run'] = () => { A.ui.gdDirty = false; A.cache.gk = null; A.render(); const g = A.guard(); A.toast(g.errors ? g.errors + ' errors and ' + g.warns + ' checks found' : 'No blocking errors', g.errors ? 'warn' : ''); };
  A.actions['gd-sample'] = () => { A.S.f['gd-in'] = O.sampleSheet(A.students); A.S.f['gd-max'] = '50'; A.ui.gdDirty = false; A.save(); A.render(); };
  A.actions['gd-clean'] = () => { A.S.f['gd-in'] = O.cleanSheet(A.students); A.S.f['gd-max'] = '50'; A.ui.gdDirty = false; A.save(); A.render(); };
  A.actions['gd-file'] = (el) => A.readFile(el, (t) => { A.S.f['gd-in'] = t; A.ui.gdDirty = false; A.save(); A.render(); A.toast('File loaded'); });
  A.actions['rl-field'] = (el) => { A.S.release[el.dataset.k] = el.value; A.save(); };
  A.actions['rl-check'] = (el) => { A.S.release.checks[el.dataset.k] = el.checked; A.save(); };
  A.actions['rl-approve'] = () => {
    const R = A.S.release; if (A.ui.gdDirty) { A.toast('Run the error check first', 'warn'); return; }
    const g = A.guard(); if (g.errors) { A.toast('Fix the errors before approving', 'warn'); return; }
    const rev = ($('rl-reviewer').value || '').trim(); R.reviewer = rev;
    const ok = O.canApprove(R.preparer, rev, R.checks); if (!ok.ok) { A.toast(ok.why, 'warn'); return; }
    R.approval = { fp: A.gateInfo().fp, by: rev, at: A.now() }; logRel('Approved by ' + rev + ' (prepared by ' + R.preparer + ')'); A.save(); A.render(); A.toast('Approved. Ready to release.');
  };
  A.actions['rl-release'] = () => { const R = A.S.release; if (A.gateInfo().step !== 'approved') { A.toast('The sheet changed. Get a new sign-off.', 'warn'); return; } R.released = { fp: A.gateInfo().fp, at: A.now() }; logRel(R.test + ' results released'); A.save(); A.render(); A.toast('Results released'); };
  A.actions['rl-withdraw'] = () => { A.S.release.approval = null; logRel('Approval withdrawn'); A.save(); A.render(); };
  A.actions['rl-new'] = () => { const R = A.S.release; R.approval = null; R.released = null; R.reviewer = ''; R.checks = { rows: false, max: false, roster: false }; logRel('Started a new release'); A.save(); A.render(); };

  /* ---------- Early warning ---------- */
  A.callScript = function (s) {
    const m = A.S.mentors.filter((x) => x.batch === s.batch)[0], c = O.consec(s), missed = O.CLASSES - O.sum(s.att), first = s.name.split(' ')[0];
    return `Hi ${first}, this is [your name] from the operations team. I noticed you missed ${missed} of the last ${O.CLASSES} classes in ${O.bname(s.batch)}${c >= 2 ? ', including the last ' + c + ' in a row' : ''}. I wanted to check that everything is okay.\n\nIf the timing is the problem, I can look at an alternate slot. If it is a topic you are stuck on, ${m ? m.name : 'your mentor'} can arrange a doubt session. Recordings for the classes you missed are in your portal.\n\nCan you join the next class at ${O.fmtT((m || { start: '18:00' }).start)}? I will check in again after it.`;
  };
  A.views['early-warning'] = function () {
    const S = A.S, now = A.now(), st = A.students;
    const rows0 = st.filter((s) => O.warnStatus(s) !== 'Clear').filter((s) => (A.ui.ewBatch === 'all' || s.batch === A.ui.ewBatch) && (A.ui.ewStatus === 'all' || O.warnStatus(s) === A.ui.ewStatus))
      .sort((a, b) => (O.warnStatus(a) === 'Confirmed' ? 0 : 1) - (O.warnStatus(b) === 'Confirmed' ? 0 : 1) || O.riskScore(b) - O.riskScore(a));
    const stepOf = (s) => O.nextStep(s, S.outcomes[s.roll], now);
    const all = st.filter((s) => O.warnStatus(s) !== 'Clear'), keys = all.map((s) => stepOf(s).key);
    const cnt = (k) => keys.filter((x) => x === k).length;
    const rows = rows0.map((s) => {
      const w = O.warnStatus(s), n = stepOf(s), o = S.outcomes[s.roll], sc = O.riskScore(s), tr = O.trendOf(s);
      const last = o ? `<div class="hint">Last call: ${esc(o.status)}, ${O.fmtDT(o.at)}${o.attempts ? ', attempt ' + o.attempts : ''}${o.note ? '. ' + esc(o.note) : ''}</div>` : '';
      const tier = n.tier >= 3 ? 'crit' : n.tier === 2 ? 'warn' : n.tier === 1 ? 'info' : 'muted';
      const act = n.key === 'nudge' ? `<button class="btn ghost sm" data-act="ew-nudge">Open nudge template</button>` :
        `<div class="stack tight"><div class="row nowrap"><select id="oc-${s.roll}" aria-label="Call outcome for ${esc(s.name)}">${O.OUTCOMES.map((x) => `<option>${x}</option>`).join('')}</select></div><input id="on-${s.roll}" placeholder="Note (optional)" aria-label="Call note for ${esc(s.name)}" autocomplete="off"><div><button class="btn sm primary" data-act="ew-log" data-roll="${s.roll}">Log call</button></div></div>`;
      const script = A.ui.scripts && A.ui.scripts[s.roll] ? A.ui.scripts[s.roll] : A.callScript(s);
      return `<tr class="${A.ui.roll === s.roll ? 'is-sel' : ''}" id="r-${s.roll}"><td style="min-width:175px"><b>${esc(s.name)}</b><div class="hint">${s.roll}, Batch ${s.batch}</div><div class="hint">${esc(s.college)}</div></td><td style="min-width:105px">${A.pill(w === 'Confirmed' ? 'crit' : 'warn', w)}<div class="hint">Risk is ${tr.toLowerCase()}</div></td><td style="min-width:110px">${A.bar(sc, 'crit')}<span class="num-inline">${sc} of 100</span></td><td style="min-width:190px">${O.reasons(s).map((r) => `<div>${esc(r)}</div>`).join('')}</td><td style="min-width:210px">${A.pill(tier, n.label)}${last}</td><td style="min-width:190px">${act}</td><td style="min-width:180px"><details data-open-id="cs-${s.roll}" ${A.ui.open['cs-' + s.roll] ? 'open' : ''}><summary>Call script</summary><div class="stack tight"><pre class="out" id="cs-${s.roll}">${esc(script)}</pre><div class="row">${A.copyBtn('cs-' + s.roll)}${A.aiBtn('ew-script-ai', 'Personalise with Gemini', `data-roll="${s.roll}"`)}</div></div></details></td></tr>`;
    }).join('');
    const chips = [['all', 'All'], ['Confirmed', 'Confirmed'], ['Watch', 'Watch']].map(([k, l]) => `<button class="chip ${A.ui.ewStatus === k ? 'on' : ''}" data-act="ew-status" data-k="${k}">${l}</button>`).join('');
    return A.head('Early warning', 'Students are flagged early, but a call is only triggered once the risk is confirmed. That keeps one bad day from creating a call, and keeps the call list short enough to finish.', `<button class="btn ghost" data-act="ew-nudge">Message all students on watch</button>`) +
      `<div class="kpis">${A.kpi('Confirmed at risk', all.filter((s) => O.warnStatus(s) === 'Confirmed').length, 'high risk two classes in a row', 'crit')}${A.kpi('On watch', all.filter((s) => O.warnStatus(s) === 'Watch').length, 'first nudge, no call yet')}${A.kpi('Calls due', cnt('call'), 'first call today')}${A.kpi('Follow-ups due', cnt('followup'), 'after 48 hours', cnt('followup') ? 'warn' : '')}${A.kpi('Escalate', cnt('escalate'), 'two failed attempts', cnt('escalate') ? 'crit' : '')}</div>
      <details class="card how"><summary>How a student moves through the stages</summary><div class="grid g4 top"><div><h3>Watch</h3><p>Risk is medium, or the student missed 2 classes in a row. Send a friendly nudge message. No call yet.</p></div><div><h3>Confirmed</h3><p>High risk on two classes in a row. Call today and log the outcome.</p></div><div><h3>Follow-up</h3><p>Not reached or asked for a call back. The tool reminds you after 48 hours.</p></div><div><h3>Escalate</h3><p>Two attempts without contact. Hand over to the mentor and the lead.</p></div></div><p class="hint">Risk score = 40% attendance gap + 40% test gap + up to 20 points for consecutive absences. Requiring risk on several days in a row follows the approach of a published early-warning pilot at a university, which did this to avoid false alarms.</p></details>
      <section class="card"><div class="card-head"><h2>Students needing attention</h2><div class="row"><div class="field inline"><label for="ew-batch" class="sr">Batch</label><select id="ew-batch" data-change="ew-batch"><option value="all">All batches</option>${O.BATCHES.map((b) => `<option value="${b.id}" ${A.ui.ewBatch === b.id ? 'selected' : ''}>${b.id}, ${esc(b.name)}</option>`).join('')}</select></div><div class="chips">${chips}</div></div></div>
      <div class="tw"><table class="t"><thead><tr><th>Student</th><th>Status</th><th>Risk</th><th>Why flagged</th><th>Next step</th><th>Log outcome</th><th>Script</th></tr></thead><tbody>${rows || '<tr><td colspan="7" class="empty">No students match.</td></tr>'}</tbody></table></div></section>`;
  };
  A.actions['ew-batch'] = (el) => { A.ui.ewBatch = el.value; A.render(); };
  A.actions['ew-status'] = (el) => { A.ui.ewStatus = el.dataset.k; A.render(); };
  A.actions['ew-nudge'] = () => { A.setTemplate('nudge', 'watch'); A.go('message-studio'); };
  A.actions['ew-log'] = (el) => {
    const roll = el.dataset.roll, status = $('oc-' + roll).value, note = ($('on-' + roll).value || '').trim(), prev = A.S.outcomes[roll] || {};
    if (status === 'To call') { A.toast('Pick the call outcome first', 'warn'); return; }
    A.S.outcomes[roll] = { status, at: A.now(), attempts: (prev.attempts || 0) + 1, note }; A.save(); A.ui.roll = roll; A.render();
    const s = A.students.filter((x) => x.roll === roll)[0], n = O.nextStep(s, A.S.outcomes[roll], A.now());
    A.toast('Logged. Next: ' + n.label);
  };
  A.actions['ew-script-ai'] = (el) => {
    const s = A.students.filter((x) => x.roll === el.dataset.roll)[0]; if (!s) return;
    const facts = `missed ${O.CLASSES - O.sum(s.att)} of ${O.CLASSES} classes, absent ${O.consec(s)} in a row, test average ${Math.round(O.testPct(s))}%, course ${O.bname(s.batch)}`;
    A.withAI('ew-script-ai' + `data-roll="${s.roll}"`, () => AI.callScript(facts), (t) => {
      const m = A.S.mentors.filter((x) => x.batch === s.batch)[0];
      A.ui.scripts = A.ui.scripts || {}; A.ui.scripts[s.roll] = t.split('{first}').join(s.name.split(' ')[0]).split('{mentor}').join(m ? m.name : 'your mentor'); A.toast('Script personalised. Review before the call.');
    });
  };

  /* ---------- Mentors ---------- */
  A.mentorUpdate = function () {
    const S = A.S, cnt = (s) => S.mentors.filter((m) => m.status === s).length;
    return 'Hi team,\n\nSchedule for ' + O.tomorrow(A.now()) + ':\n' + S.mentors.slice().sort((a, b) => O.toMin(a.start) - O.toMin(b.start)).map((m) => '- ' + O.fmtT(m.start) + '  ' + m.name + '  (Batch ' + m.batch + ', ' + O.bname(m.batch) + ')').join('\n') + '\n\nToday so far: ' + cnt('present') + ' present, ' + cnt('late') + ' joined late, ' + cnt('absent') + ' absent, ' + cnt('pending') + ' not checked in.\n\nPlease send /present when you join. If you cannot take a class, tell us at least 2 hours before so we can arrange cover.\n\nThanks,\nOperations Team';
  };
  A.views.mentors = function () {
    const S = A.S, al = O.mentorAlerts(S.mentors, S.clock);
    const rows = S.mentors.map((m) => {
      const late = m.status === 'pending' && O.toMin(S.clock) >= O.toMin(m.start) + 10, wait = m.status === 'pending' && O.toMin(S.clock) < O.toMin(m.start);
      const st = late ? A.pill('crit', 'No check-in') : m.status === 'present' ? A.pill('good', 'Present') : m.status === 'late' ? A.pill('warn', 'Joined late') : m.status === 'absent' ? A.pill('crit', 'Absent') : A.pill('muted', wait ? 'Not started' : 'Pending');
      return `<tr class="${late ? 'is-crit' : ''}"><td><b>${esc(m.name)}</b></td><td>Batch ${m.batch}, ${esc(O.bname(m.batch))}</td><td class="num-inline">${O.fmtT(m.start)}</td><td>${st}</td><td><div class="row">${[['present', 'Present'], ['late', 'Late'], ['absent', 'Absent']].map(([k, l]) => `<button class="btn ghost sm" data-act="mentor" data-id="${m.id}" data-s="${k}" aria-label="Mark ${esc(m.name)} ${l.toLowerCase()}">${l}</button>`).join('')}</div></td></tr>`;
    }).join('');
    A.live['mu-note'] = null;
    return A.head('Mentors', 'Attendance by bot command, a 10-minute late alert, and the daily schedule message. The buttons below stand in for the Telegram bot commands.') +
      `<section class="card"><div class="card-head"><h2>Today's classes</h2><div class="field inline"><label for="clock">Demo clock</label><input id="clock" type="time" data-change="clock" value="${S.clock}"></div></div>${al.length ? `<div class="note crit"><b>${al.length} mentor${al.length > 1 ? 's' : ''} not checked in:</b> ${al.map((m) => esc(m.name)).join(', ')}. In the live version this alerts the ops manager.</div>` : ''}<div class="tw"><table class="t"><thead><tr><th>Mentor</th><th>Batch</th><th>Starts</th><th>Status</th><th>Bot command</th></tr></thead><tbody>${rows}</tbody></table></div></section>
      <section class="card"><div class="card-head"><h2>Daily mentor update</h2><div class="row">${A.aiBtn('mu-ai', 'Improve with Gemini')}<button class="btn ghost sm" data-act="mentor-msg">Open in Message Studio</button>${A.copyBtn('mu-out')}</div></div><pre class="out" id="mu-out">${esc(A.ui.mu || A.mentorUpdate())}</pre></section>`;
  };
  A.actions.mentor = (el) => { const m = A.S.mentors.filter((x) => x.id === el.dataset.id)[0]; if (m) m.status = el.dataset.s; A.ui.mu = ''; A.save(); A.render(); };
  A.actions.clock = (el) => { if (el.value) { A.S.clock = el.value; A.ui.mu = ''; A.save(); A.render(); } };
  A.actions['mentor-msg'] = () => { A.setTemplate('mentor', 'mentors'); A.go('message-studio'); };
  A.actions['mu-ai'] = () => A.withAI('mu-ai', () => AI.polish(A.mentorUpdate(), 'Rewrite as a short, friendly WhatsApp message under 120 words. Keep the schedule lines and times exactly.'), (t) => { A.ui.mu = t; A.toast('Message improved. Review before sending.'); });

  /* ---------- Message Studio ---------- */
  A.setTemplate = function (id, aud) {
    const t = O.TEMPLATES.filter((x) => x.id === id)[0] || O.TEMPLATES[0];
    A.ui.tpl = t.id; A.ui.aud = aud || (t.aud.indexOf('batch:') === 0 ? 'batch:A' : t.aud); A.S.f['tpl-body'] = t.body;
  };
  function studio() {
    const c = A.ctx(), body = A.S.f['tpl-body'] || '', rec = O.audience(A.ui.aud, c), missing = [];
    const msgs = rec.map((r) => { const x = O.renderTemplate(body, r.ctx); x.missing.forEach((m) => { if (!missing.includes(m)) missing.push(m); }); return { name: r.name, text: x.text }; });
    return { rec, msgs, missing };
  }
  function previewHtml() {
    const s = studio(), top = s.msgs.slice(0, 3);
    const empty = !s.msgs.length ? `<div class="empty">No recipients. ${A.ui.aud === 'new' ? 'Check registrations first, then choose "Create welcome messages".' : 'Pick another audience.'}</div>` : '';
    return `<div class="card-head"><h2>Preview for ${s.msgs.length} ${s.msgs.length === 1 ? 'recipient' : 'recipients'}</h2><div class="row"><button class="btn ghost sm" data-act="st-copyall" ${s.msgs.length ? '' : 'disabled'}>Copy all</button><button class="btn ghost sm" data-act="st-csv" ${s.msgs.length ? '' : 'disabled'}>Download CSV</button><button class="btn primary sm" data-act="st-sent" ${s.msgs.length ? '' : 'disabled'}>Mark as sent</button></div></div>
      ${s.missing.length ? `<div class="note warn">Not filled for this audience: ${s.missing.map((m) => '{' + m + '}').join(', ')}. Remove them or choose another audience.</div>` : ''}${empty}
      <div class="stack tight">${top.map((m) => `<div class="msg"><div class="msg-to">To ${esc(m.name)}</div><div>${esc(m.text)}</div></div>`).join('')}</div>${s.msgs.length > 3 ? `<p class="hint">Showing 3 of ${s.msgs.length}. Copy all or download the CSV to send the rest.</p>` : ''}`;
  }
  A.live['tpl-body'] = () => { const p = $('st-preview'); if (p) p.innerHTML = previewHtml(); };
  A.views['message-studio'] = function () {
    const S = A.S, T = O.TEMPLATES;
    const chips = T.map((t) => `<button class="chip ${A.ui.tpl === t.id ? 'on' : ''}" data-act="tpl-pick" data-id="${t.id}">${esc(t.name)}</button>`).join('');
    const phs = ['first', 'name', 'course', 'batch', 'mentor', 'time', 'date', 'link', 'test', 'college'].map((p) => `<button class="chip small" data-act="ins" data-ph="${p}" title="Insert {${p}}">{${p}}</button>`).join('');
    const sent = S.sent.slice().reverse().slice(0, 8).map((x) => `<li><b>${esc(x.tpl)}</b> to ${esc(x.aud)}, ${x.n} ${x.n === 1 ? 'message' : 'messages'}<div class="hint">${O.fmtDT(x.t)}</div></li>`).join('');
    const tones = [['short', 'Make shorter'], ['friendly', 'Friendlier'], ['formal', 'More formal'], ['hinglish', 'Hinglish']].map(([k, l]) => A.aiBtn('tpl-ai', l, `data-tone="${k}"`)).join('');
    return A.head('Message Studio', 'Write once, send to a whole batch. Placeholders fill in each student\'s name, batch, mentor and class time. Ready-made templates cover the messages an operations team repeats every week.') +
      `<div class="grid g57"><section class="card"><h2>Compose</h2><div class="stack tight"><div><div class="label">Template</div><div class="chips">${chips}</div></div>
        <div class="field"><label for="st-aud">Send to</label><select id="st-aud" data-change="aud-change">${O.audienceOptions().map((o) => `<option value="${esc(o.v)}" ${o.v === A.ui.aud ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select></div>
        <div class="field"><label for="tpl-body">Message</label><textarea id="tpl-body" data-keep rows="6"></textarea></div>
        <div><div class="label">Insert a placeholder at the cursor</div><div class="chips">${phs}</div></div>
        <div><div class="label">Rewrite with Gemini (only the template text is sent, never student details)</div><div class="row">${tones}</div></div></div></section>
        <section class="card" id="st-preview">${previewHtml()}</section></div>
      <div class="grid g2"><section class="card"><h2>All recipients</h2><div class="scroll-y"><table class="t"><thead><tr><th>Name</th><th>Message</th><th></th></tr></thead><tbody>${studio().msgs.map((m, i) => `<tr><td>${esc(m.name)}</td><td class="wide">${esc(m.text)}</td><td><button class="btn ghost sm" data-act="st-copy-one" data-i="${i}">Copy</button></td></tr>`).join('') || '<tr><td colspan="3" class="empty">No recipients.</td></tr>'}</tbody></table></div></section>
      <section class="card"><h2>Send log</h2>${sent ? `<ul class="log">${sent}</ul>` : '<div class="empty">Nothing marked as sent yet. After you send messages, press "Mark as sent" so the team can see what went out.</div>'}</section></div>`;
  };
  A.actions['tpl-pick'] = (el) => { A.setTemplate(el.dataset.id); A.save(); A.render(); };
  A.actions['aud-change'] = (el) => { A.ui.aud = el.value; A.render(); };
  A.actions.ins = (el) => {
    const ta = $('tpl-body'), ph = '{' + el.dataset.ph + '}', a = ta.selectionStart == null ? ta.value.length : ta.selectionStart, b = ta.selectionEnd == null ? a : ta.selectionEnd;
    ta.value = ta.value.slice(0, a) + ph + ta.value.slice(b); A.S.f['tpl-body'] = ta.value; ta.focus(); ta.setSelectionRange(a + ph.length, a + ph.length); A.save(); A.live['tpl-body']();
  };
  A.actions['st-copyall'] = (el) => { const s = studio(); A.copy(s.msgs.map((m) => m.name + ':\n' + m.text).join('\n\n'), el); };
  A.actions['st-copy-one'] = (el) => A.copy(studio().msgs[Number(el.dataset.i)].text, el);
  A.actions['st-csv'] = () => { const s = studio(); A.download('messages.csv', 'Name,Message\n' + s.msgs.map((m) => '"' + m.name.replace(/"/g, '""') + '","' + m.text.replace(/"/g, '""') + '"').join('\n')); };
  A.actions['st-sent'] = () => {
    const s = studio(), t = O.TEMPLATES.filter((x) => x.id === A.ui.tpl)[0], aud = O.audienceOptions().filter((o) => o.v === A.ui.aud)[0];
    A.S.sent.push({ t: A.now(), tpl: t ? t.name : 'Custom', aud: aud ? aud.l : A.ui.aud, n: s.msgs.length });
    if (A.ui.aud === 'colleges') O.COLLEGES.forEach((c) => { A.S.partnerSent[c] = A.now(); });
    A.save(); A.render(); A.toast('Logged as sent');
  };
  A.actions['tpl-ai'] = (el) => {
    const I = { short: 'Make it shorter, under 40 words.', friendly: 'Make the tone warmer and friendlier.', formal: 'Make the tone formal and professional.', hinglish: 'Rewrite in simple Hinglish (Hindi written in English letters mixed with English), the way a friendly coordinator would text a student.' };
    A.withAI('tpl-ai' + `data-tone="${el.dataset.tone}"`, () => AI.polish($('tpl-body').value, I[el.dataset.tone]), (t) => { A.S.f['tpl-body'] = t; A.toast('Rewritten. Check the placeholders and wording.'); });
  };

  /* ---------- Partner reports ---------- */
  function partnerEmail(st, allAtt, now) {
    const narr = (A.ui.pn && A.ui.pn[st.college]) || O.partnerNarrative(st, allAtt);
    return 'Subject: Weekly program update for ' + st.college + ' (' + O.fmtDate(now, { day: 'numeric', month: 'short' }) + ')\n\nDear Coordinator,\n\n' + narr + '\n\nStudents needing support:\n' + (st.flagged.length ? st.flagged.slice(0, 8).map((s) => '- ' + s.name + ' (Batch ' + s.batch + '): ' + O.reasons(s).join(', ')).join('\n') : '- None this week') + '\n\nPlease let us know if you would like to speak to a student or a mentor directly.\n\nRegards,\nOperations Team';
  }
  A.views['partner-reports'] = function () {
    const c = A.ctx(), allAtt = O.avg(A.students.map(O.attPct)), col = A.ui.college, st = O.partnerStats(col, c), sent = A.S.partnerSent;
    const rows = O.COLLEGES.map((n) => { const p = O.partnerStats(n, c); return `<tr class="${n === col ? 'is-sel' : ''}"><td><b>${esc(n)}</b></td><td class="num">${p.n}</td><td style="min-width:130px"><div class="row nowrap">${A.bar(p.att)}<span class="num-inline">${Math.round(p.att)}%</span></div></td><td class="num">${Math.round(p.t3)}%</td><td class="num">${p.flagged.length}</td><td>${sent[n] ? A.pill('good', 'Sent ' + O.fmtDate(sent[n], { day: 'numeric', month: 'short' })) : A.pill('warn', 'Not sent')}</td><td><button class="btn ghost sm" data-act="pr-open" data-c="${esc(n)}">Open</button></td></tr>`; }).join('');
    const fl = st.flagged.map((s) => `<tr><td>${esc(s.name)}</td><td>Batch ${s.batch}</td><td>${A.pill(O.warnStatus(s) === 'Confirmed' ? 'crit' : 'warn', O.warnStatus(s))}</td><td>${O.reasons(s).map(esc).join(', ')}</td></tr>`).join('');
    const email = partnerEmail(st, allAtt, A.now());
    return A.head('Partner reports', 'A one-page update for each university coordinator, built from the same live data. It replaces assembling the same numbers by hand every week.') +
      `<section class="card"><h2>All colleges</h2><div class="tw"><table class="t"><thead><tr><th>College</th><th class="num">Students</th><th>Attendance</th><th class="num">Test 3 average</th><th class="num">Need support</th><th>This week's update</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>
      <section class="card"><div class="card-head"><div><h2>${esc(col)}</h2><p class="hint">${st.n} students across ${st.byBatch.length} programs</p></div><div class="field inline"><label for="pr-col" class="sr">College</label><select id="pr-col" data-change="pr-college">${O.COLLEGES.map((n) => `<option ${n === col ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div></div>
      <div class="kpis">${A.kpi('Attendance', Math.round(st.att) + '%', Math.round(st.att - allAtt) >= 0 ? 'at or above the average' : Math.abs(Math.round(st.att - allAtt)) + ' points below average')}${A.kpi('Test 3 average', Math.round(st.t3) + '%')}${A.kpi('Need support', st.flagged.length, st.confirmed + ' confirmed', st.confirmed ? 'warn' : '')}${A.kpi('Open requests', st.open, st.resolved + ' resolved')}</div>
      <div class="grid g2 top"><div><h3>Students needing support</h3>${st.flagged.length ? `<div class="tw"><table class="t"><thead><tr><th>Student</th><th>Batch</th><th>Status</th><th>Why</th></tr></thead><tbody>${fl}</tbody></table></div>` : '<div class="empty">None this week.</div>'}</div>
      <div><div class="card-head"><h3>Email to the coordinator</h3><div class="row">${A.aiBtn('pr-ai', 'Improve wording with Gemini')}${A.copyBtn('pr-email')}</div></div><pre class="out" id="pr-email">${esc(email)}</pre><div class="row top"><button class="btn primary sm" data-act="pr-sent">${sent[col] ? 'Marked as sent' : 'Mark as sent'}</button><button class="btn ghost sm" data-act="pr-csv" ${st.flagged.length ? '' : 'disabled'}>Download student list (CSV)</button>${sent[col] ? '<button class="btn ghost sm" data-act="pr-unsent">Undo</button>' : ''}</div><p class="hint">Gemini only rewrites the summary paragraph. Student names stay on your device.</p></div></div></section>`;
  };
  A.actions['pr-college'] = (el) => { A.ui.college = el.value; A.render(); };
  A.actions['pr-open'] = (el) => { A.ui.college = el.dataset.c; A.render(); };
  A.actions['pr-sent'] = () => { A.S.partnerSent[A.ui.college] = A.now(); A.save(); A.render(); A.toast('Marked as sent for ' + A.ui.college); };
  A.actions['pr-unsent'] = () => { delete A.S.partnerSent[A.ui.college]; A.save(); A.render(); };
  A.actions['pr-csv'] = () => A.download('students-needing-support.csv', O.partnerCsv(O.partnerStats(A.ui.college, A.ctx())));
  A.actions['pr-ai'] = () => {
    const c = A.ctx(), st = O.partnerStats(A.ui.college, c), base = O.partnerNarrative(st, O.avg(A.students.map(O.attPct))), col = A.ui.college;
    A.withAI('pr-ai', () => AI.polish(base.split(col).join('your college'), 'Rewrite as one clear, respectful paragraph for a university coordinator. Keep every number exactly.'), (t) => { A.ui.pn = A.ui.pn || {}; A.ui.pn[col] = t; A.toast('Wording improved. Review before sending.'); });
  };

  /* ---------- Feedback ---------- */
  A.views.feedback = function () {
    if (!A.ui.fb) { A.ui.fb = O.analyzeFeedback(A.S.f['fb-in']); A.ui.fbSource = 'Rules'; }
    const f = A.ui.fb, t = f.total || 1;
    const seg = (k, col) => `<i style="width:${(f.split[k] || 0) / t * 100}%;background:${col}"></i>`;
    const th = f.themes.map((x) => `<div class="card theme"><div class="row between"><h3>${esc(x.n)}</h3><span class="num-inline muted">${x.count} comments, ${x.neg} negative</span></div>${A.bar(x.count ? x.neg / x.count * 100 : 0, 'crit')}${x.quote ? `<p class="quote-line">${esc(x.quote)}</p>` : ''}${x.neg && x.fix ? `<p><b>Suggested fix:</b> ${esc(x.fix)}</p>` : ''}</div>`).join('');
    const top = f.themes.filter((x) => x.neg > 0).slice(0, 3);
    return A.head('Feedback', 'Paste student comments, one per line. Themes are ranked by how many negative comments they hold, each with a fix you can act on this week.') +
      `<div class="grid g2"><section class="card"><h2>Comments</h2><div class="stack tight"><div class="field"><label for="fb-in">One comment per line</label><textarea id="fb-in" data-keep rows="12" spellcheck="false"></textarea></div><div class="row"><button class="btn primary" data-act="fb-run">Analyse with rules</button>${A.aiBtn('fb-ai', 'Analyse with Gemini')}<label class="btn ghost file">Import file<input type="file" accept=".csv,.txt,text/plain" data-change="fb-file" hidden></label></div><p class="hint">With Gemini on, names, emails and phone numbers are removed before the comments are sent.</p></div></section>
      <div class="stack"><section class="card"><div class="card-head"><h2>Overall tone (${f.total} comments)</h2>${A.aiBadge(A.ui.fbSource)}</div><div class="split">${seg('Positive', 'var(--good)')}${seg('Neutral', 'var(--line)')}${seg('Negative', 'var(--crit)')}</div><div class="legend"><span><b style="background:var(--good)"></b>Positive ${f.split.Positive || 0}</span><span><b style="background:var(--line)"></b>Neutral ${f.split.Neutral || 0}</span><span><b style="background:var(--crit)"></b>Negative ${f.split.Negative || 0}</span></div>${f.summary ? `<p class="top">${esc(f.summary)}</p>` : ''}</section>
      <section class="card"><h2>Top actions</h2><ol class="actions">${top.length ? top.map((x) => `<li><b>${esc(x.n)}.</b> ${esc(x.fix)}</li>`).join('') : '<li>No negative themes found.</li>'}</ol></section></div></div><div class="stack">${th}</div>`;
  };
  A.actions['fb-run'] = () => { A.S.f['fb-in'] = $('fb-in').value; A.ui.fb = O.analyzeFeedback(A.S.f['fb-in']); A.ui.fbSource = 'Rules'; A.save(); A.render(); };
  A.actions['fb-file'] = (el) => A.readFile(el, (t) => { A.S.f['fb-in'] = t; A.ui.fb = O.analyzeFeedback(t); A.ui.fbSource = 'Rules'; A.save(); A.render(); A.toast('File loaded'); });
  A.actions['fb-ai'] = () => {
    const txt = $('fb-in').value; A.S.f['fb-in'] = txt; const n = txt.split(/\r?\n/).filter((x) => x.trim()).length;
    if (!n) { A.toast('Paste some comments first', 'warn'); return; }
    A.withAI('fb-ai', () => AI.feedback(txt), (r) => {
      const num = (v) => Math.max(0, Math.round(Number(v) || 0)), tone = r.tone || {};
      if (!Array.isArray(r.themes)) throw Object.assign(new Error('format'), { kind: 'format' });
      A.ui.fb = { total: n, summary: String(r.summary || ''), split: { Positive: num(tone.positive), Neutral: num(tone.neutral), Negative: num(tone.negative) }, themes: r.themes.slice(0, 8).map((x) => ({ n: String(x.name || 'Theme'), count: num(x.count), neg: num(x.negative), quote: String(x.quote || ''), fix: String(x.fix || '') })) };
      A.ui.fbSource = 'Gemini'; A.toast('Analysed with Gemini');
    });
  };

  /* ---------- Ask your data ---------- */
  A.views['ask-data'] = function () {
    const chips = ['Which batch has the lowest attendance?', 'Which college has the lowest attendance?', 'Who are the top scorers?', 'Which mentor has the most open tickets?', 'How many students are at risk?', 'Which tickets are past SLA?', 'Which mentors have not checked in?'];
    return A.head('Ask your data', 'Ask in plain English and get the number. Common questions are answered instantly from the live data. Anything else goes to Gemini, which sees only a summary with no names.') +
      `<section class="card"><div class="stack tight"><div class="row nowrap"><input id="ask-in" data-keep data-enter="ask" placeholder="For example: which batch has the lowest attendance?" autocomplete="off" aria-label="Question"><button class="btn primary" data-act="ask" ${A.ui.busy.ask ? 'disabled' : ''}>${A.ui.busy.ask ? 'Working...' : 'Ask'}</button></div><div class="chips">${chips.map((c) => `<button class="chip" data-act="ask-chip" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div></div></section>
      <section class="card"><h2>Answers</h2><div class="stack">${A.ui.asks.length ? A.ui.asks.map((a) => `<div class="qa"><div class="q">${esc(a.q)}</div><div>${a.a}</div><div class="hint">${a.src === 'Gemini' ? 'Answered by Gemini from an anonymous summary' : a.src === 'Data' ? 'Calculated from the live data' : ''}</div></div>`).join('') : '<div class="empty">Pick a question above to see an answer.</div>'}</div></section>`;
  };
  function askNow(q) {
    q = (q || '').trim(); if (!q) return;
    const c = A.ctx(), a = O.answerQuestion(q, c); A.S.f['ask-in'] = '';
    if (a) { A.ui.asks.unshift({ q, a, src: 'Data' }); A.render(); return; }
    if (!AI.enabled()) { A.ui.asks.unshift({ q, a: 'I can answer questions about attendance, colleges, test scores, at-risk students, tickets, SLA breaches and mentor check-ins. For anything else, add a free Gemini key in Settings.', src: '' }); A.render(); return; }
    A.ui.busy.ask = true; A.render();
    AI.ask(q, O.summaryForAI(c)).then((t) => { A.ui.busy.ask = false; A.ui.asks.unshift({ q, a: esc(t), src: 'Gemini' }); A.render(); })
      .catch((e) => { A.ui.busy.ask = false; A.ui.asks.unshift({ q, a: esc(AI.friendly(e)), src: '' }); A.render(); });
  }
  A.actions.ask = () => askNow($('ask-in').value);
  A.actions['ask-chip'] = (el) => askNow(el.dataset.q);

  /* ---------- Playbook ---------- */
  A.views.playbook = function () {
    const P = [
      ['Draft a ticket reply', 'When a student or coordinator raises an issue.', 'Act as an operations executive at an EdTech company. Write a short, polite reply to this ticket. Acknowledge the problem in one sentence, say who owns it, give a time for the next update, and do not promise anything we cannot control.\n\nTicket: [paste ticket]\nOwner: [team]\nSLA: [hours]', 'It gives a role, a structure and a limit on promises, so replies stay consistent and safe to send after a quick review.'],
      ['Summarise student feedback', 'Every week, with 50 to 200 comments.', 'Here are student feedback comments, one per line. Group them into themes. For each theme give the number of comments, how many are negative, one representative quote, and one concrete fix we can do within a week. Rank themes by negative count. Do not invent comments.\n\n[paste comments]', 'The last instruction reduces made-up quotes, and ranking by negative count puts action first.'],
      ['Weekly insights', 'Monday morning, before the leadership report.', 'Below is this week\'s summary of attendance, test scores and tickets by batch. Tell me what changed versus last week, the likely reasons, and the three actions to take. Flag any number that looks wrong instead of explaining it.\n\n[paste summary table]', 'Asking it to flag suspicious numbers keeps a bad data row from turning into a confident story.'],
      ['Mentor update message', 'Evening, for the next day\'s classes.', 'Write a short WhatsApp message to mentors with tomorrow\'s schedule. Keep it under 80 words, friendly and clear, and end with the check-in reminder.\n\nSchedule: [paste schedule]', 'A word limit and a fixed ending keep every update the same shape.'],
      ['Call script for an at-risk student', 'Before calling a student who missed classes.', 'Write a 30-second call opening for a student who missed [n] classes in [course]. Be warm, ask an open question first, and offer two options: recordings and a doubt session. Do not blame the student.\n\nStudent first name: [name]', 'Opening with a question and banning blame leads to calls that surface the real reason.'],
      ['Coordinator update paragraph', 'Weekly, for each partner college.', 'Write one respectful paragraph for a university coordinator using only these numbers: attendance [x]%, average test score [y]%, students needing support [n]. Say what we are doing about the students needing support. Do not name students.\n\n[paste numbers]', 'Restricting it to the numbers given and banning names keeps the paragraph accurate and private.']
    ];
    const SOP = [
      ['Onboard a new batch', ['Import registrations and run the duplicate and missing-field check.', 'Assign students to the batch and confirm the seat count.', 'Create the welcome messages in Message Studio and send them.', 'Add the batch to the attendance and test trackers.', 'Post in the batch group and pin the support contact.']],
      ['Handle a mentor absence', ['Mentor sends /absent or misses the 10-minute check-in.', 'Call the mentor and note the reason in the ticket.', 'Offer a substitute mentor, or move the class and tell students at least 2 hours ahead.', 'Log a ticket and tag the batch.', 'Schedule a makeup class and confirm attendance afterwards.']],
      ['Release test results', ['Collect marks from the mentor and the proctoring tool.', 'Run the error check and fix every blocking error.', 'A different person reviews the top and bottom five rows and signs off in the release gate.', 'Release the sheet. Any later edit needs a new sign-off.', 'Log any student queries as tickets within 24 hours.']],
      ['Follow up with an at-risk student', ['Send a friendly nudge when the student first appears on watch.', 'Call the same day the risk is confirmed and log the outcome.', 'If not reached, call again after 48 hours.', 'After two failed attempts, hand over to the mentor and the lead with the call history.', 'Check attendance after the next two classes and close the case.']],
      ['Hand over a ticket', ['Write what was tried, who was told and what is pending in the handover log.', 'Reassign to the new owner. The history moves with the ticket.', 'Tell the person who raised it who owns it now.', 'Set a time for the next update.']],
      ['Close a ticket', ['Confirm the owner and the priority.', 'Reply with the draft after review.', 'Update the status and log the time.', 'Ask the person to confirm the fix.', 'Close only after confirmation and add the cause to the weekly report.']]
    ];
    return A.head('Playbook', 'Tested prompts for the repeat tasks, and short procedures so every batch runs the same way.') +
      `<section class="card"><h2>Prompt library</h2><div class="stack top">${P.map((p, i) => `<div class="qa"><div class="card-head"><h3>${esc(p[0])}</h3>${A.copyBtn('pr-' + i)}</div><p class="muted">${esc(p[1])}</p><pre class="out" id="pr-${i}">${esc(p[2])}</pre><p><b>Why it works:</b> ${esc(p[3])}</p></div>`).join('')}</div></section>
      <section class="card"><h2>Standard operating procedures</h2><div class="stack top">${SOP.map((x, i) => `<details ${i === 0 ? 'open' : ''}><summary>${esc(x[0])}</summary><div><ol>${x[1].map((y) => `<li>${esc(y)}</li>`).join('')}</ol></div></details>`).join('')}</div></section>`;
  };

  /* ---------- Settings ---------- */
  A.views.settings = function () {
    const S = A.S, st = A.ui.aiStatus;
    const status = st ? `<div class="note ${st.kind}">${esc(st.text)}</div>` : '';
    return A.head('Settings', 'Connect your own free Gemini key to switch on the AI features. Everything else works without it.') +
      `<div class="grid g2"><section class="card"><h2>Gemini connection</h2><div class="stack tight">
        <ol class="actions"><li>Create a free key in <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>.</li><li>Paste it below and choose Save.</li><li>Choose Test connection. If the model name is rejected, choose Find a working model.</li></ol>
        <div class="field"><label for="ai-key">API key</label><input id="ai-key" type="password" value="${esc(AI.key)}" placeholder="Paste your key" autocomplete="off" spellcheck="false"></div>
        <div class="field"><label for="ai-model">Model</label><input id="ai-model" value="${esc(AI.model)}" autocomplete="off" spellcheck="false"></div>
        <label class="check"><input type="checkbox" id="ai-redact" ${AI.redact ? 'checked' : ''}> Remove emails, phone numbers, roll numbers and known names before sending</label>
        <label class="check"><input type="checkbox" id="ai-remember" ${AI.remember ? 'checked' : ''}> Remember the key on this device (otherwise it is forgotten when the tab closes)</label>
        ${status}
        <div class="row"><button class="btn primary" data-act="ai-save">Save</button><button class="btn ghost" data-act="ai-test" ${A.ui.busy['ai-test'] ? 'disabled' : ''}>${A.ui.busy['ai-test'] ? 'Testing...' : 'Test connection'}</button><button class="btn ghost" data-act="ai-models" ${A.ui.busy['ai-models'] ? 'disabled' : ''}>${A.ui.busy['ai-models'] ? 'Looking...' : 'Find a working model'}</button><button class="btn ghost" data-act="ai-clear">Remove key</button></div></div></section>
      <div class="stack"><section class="card"><h2>Before you use real data</h2><ul class="actions"><li>The key stays in this browser. It is not in the files and never goes into a repository.</li><li>Google's terms for the free Gemini API say prompts and replies can be used to improve its products and may be read by human reviewers, and ask you not to send sensitive, confidential or personal information. Read the <a href="https://ai.google.dev/terms" target="_blank" rel="noopener">current terms</a>.</li><li>This app removes obvious personal details first, and sends only totals for questions. That reduces the risk but does not remove it.</li><li>For real student data, use a paid or organisation-approved setup and get permission first. This project uses synthetic data only.</li><li>A person reviews every AI draft before it is sent.</li></ul></section>
      <section class="card"><h2>Demo controls</h2><div class="stack tight"><p>Demo clock is moved <b>${S.shift} hours</b> ahead. Moving it forward ages the tickets and makes 48-hour follow-ups fall due, so you can show how the alerts behave.</p><div class="row"><button class="btn ghost" data-act="shift" data-h="24">Add 24 hours</button><button class="btn ghost" data-act="shift" data-h="48">Add 48 hours</button><button class="btn ghost" data-act="shift" data-h="0">Reset clock</button></div><p class="hint">Your work is saved in this browser only.</p><div><button class="btn danger" data-act="reset">Reset all demo data</button></div></div></section></div></div>`;
  };
  function readAI() { AI.key = ($('ai-key').value || '').trim(); AI.model = ($('ai-model').value || '').trim() || 'gemini-2.5-flash'; AI.redact = $('ai-redact').checked; AI.remember = $('ai-remember').checked; AI.save(); }
  A.actions['ai-save'] = () => { readAI(); A.ui.aiStatus = { kind: AI.key ? 'good' : 'warn', text: AI.key ? 'Saved. Choose Test connection to check it.' : 'Saved without a key. The app is using rules.' }; A.render(); };
  A.actions['ai-clear'] = () => { AI.clear(); A.ui.aiStatus = { kind: 'info', text: 'Key removed from this browser.' }; A.render(); };
  A.actions['ai-test'] = () => {
    readAI(); if (!AI.key) { A.ui.aiStatus = { kind: 'warn', text: 'Paste a key first.' }; A.render(); return; }
    A.ui.busy['ai-test'] = true; A.render();
    AI.test().then((t) => { A.ui.busy['ai-test'] = false; A.ui.aiStatus = { kind: 'good', text: 'Connected to ' + AI.model + '. Reply: ' + String(t).slice(0, 40) }; A.render(); })
      .catch((e) => { A.ui.busy['ai-test'] = false; A.ui.aiStatus = { kind: 'crit', text: AI.friendly(e) }; A.render(); });
  };
  A.actions['ai-models'] = () => {
    readAI(); if (!AI.key) { A.ui.aiStatus = { kind: 'warn', text: 'Paste a key first.' }; A.render(); return; }
    A.ui.busy['ai-models'] = true; A.render();
    AI.listModels().then((list) => { A.ui.busy['ai-models'] = false; const m = AI.pickModel(list); if (!m) { A.ui.aiStatus = { kind: 'warn', text: 'No model that supports text generation was listed for this key.' }; } else { AI.model = m; AI.save(); A.ui.aiStatus = { kind: 'good', text: 'Using ' + m + '. ' + list.length + ' models support text generation for this key. Choose Test connection.' }; } A.render(); })
      .catch((e) => { A.ui.busy['ai-models'] = false; A.ui.aiStatus = { kind: 'crit', text: AI.friendly(e) }; A.render(); });
  };
  A.actions.shift = (el) => { A.S.shift = Number(el.dataset.h) === 0 ? 0 : (A.S.shift || 0) + Number(el.dataset.h); A.save(); A.render(); A.toast(A.S.shift ? 'Demo clock is ' + A.S.shift + ' hours ahead' : 'Demo clock reset'); };
})();
