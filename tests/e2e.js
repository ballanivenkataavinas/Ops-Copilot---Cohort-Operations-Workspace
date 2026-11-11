/* End-to-end test in headless Chrome. Run: npm install && npm test
   Gemini calls are answered by a mock, so no key is needed and nothing leaves your machine. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2] || path.resolve(__dirname, '..'), SHOTS = process.argv[3] || path.join(require('os').tmpdir(), 'cipherops-shots'); fs.mkdirSync(SHOTS, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end('nf'); } else { r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'text/plain' }); r.end(d); } }); });
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL:', m); } };
(async () => {
  await new Promise((r) => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  const geminiCalls = [];
  await ctx.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith(base)) return route.continue();
    if (u.includes('generativelanguage.googleapis.com')) {
      const req = route.request(), body = req.postData() || '';
      geminiCalls.push({ url: u, method: req.method(), key: req.headers()['x-goog-api-key'], body });
      if (req.method() === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ models: [{ name: 'models/gemini-3-flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-3-flash-preview', supportedGenerationMethods: ['generateContent'] }, { name: 'models/embedding-001', supportedGenerationMethods: ['embedContent'] }] }) });
      let text = 'ready';
      if (/Classify this support ticket/.test(body)) text = JSON.stringify({ category: 'Class link or access', priority: 'P1', sentiment: 'Negative', owner: 'Tech Support', reply: 'Hi {first}, sorry about the link. Tech Support is fixing it now.\n\nOperations Team' });
      else if (/Analyse these student feedback/.test(body)) text = JSON.stringify({ summary: 'Audio and pace are the main concerns.', tone: { positive: 6, neutral: 2, negative: 12 }, themes: [{ name: 'Audio and video', count: 3, negative: 3, quote: 'Video lags a lot and screen share is blurry.', fix: 'Run a sound check before class.' }] });
      else if (/Answer the question using only this data summary/.test(body)) text = 'Batch C has the lowest attendance at 69%.';
      else if (/phone opening/.test(body)) text = 'Hi {first}, it is the ops team. We missed you in class. {mentor} can set up a doubt session. Can you join tomorrow?';
      else text = 'Polished: ' + (body.match(/Text:\\n([\s\S]{0,60})/) || [,''])[1].replace(/\\n/g, ' ');
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }) });
    }
    return route.abort();
  });
  const go = async (v) => { await page.evaluate((x) => { location.hash = x; }, v); await page.waitForTimeout(80); };
  const txt = async (sel) => (await page.textContent(sel)) || '';
  await page.goto(base + '/index.html'); await page.waitForSelector('#main .page-head');

  console.log('1. every view renders cleanly');
  const views = ['today', 'overview', 'registrations', 'tickets', 'test-guardian', 'early-warning', 'mentors', 'message-studio', 'partner-reports', 'feedback', 'ask-data', 'playbook', 'settings'];
  for (const v of views) { await go(v); const t = await txt('#main'); ok(t.length > 300, v + ' has content'); ok(!/undefined|NaN|\[object|null/.test(t), v + ' has no undefined/NaN/object text: ' + (t.match(/.{20}(undefined|NaN|\[object|null).{20}/) || [''])[0]); ok((await page.$$('#main h1')).length === 1, v + ' has one h1'); }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth); ok(!overflow, 'no horizontal page scroll at 1440');

  console.log('2. today: tasks, add task, handover');
  await go('today'); const before = await page.$$eval('.task', (a) => a.length);
  await page.fill('#mt-title', 'Confirm Saturday workshop venue'); await page.click('[data-act="add-manual"]');
  ok((await page.$$eval('.task', (a) => a.length)) === before + 1, 'manual task added');
  await page.check('.task:has-text("Confirm Saturday") input'); ok((await txt('#main')).includes('Done today'), 'done section appears');
  await page.fill('#ho-notes', 'Call Rohan first thing'); ok((await txt('#ho-out')).includes('Call Rohan first thing'), 'handover note updates live');
  ok((await txt('#ho-out')).includes('Done today (1)') , 'handover counts done tasks');

  console.log('3. registrations');
  await go('registrations'); let t = await txt('#main'); ok(/Ready to enrol/.test(t), 'kpis'); ok(/Waitlist/.test(t), 'waitlist shown'); ok(/Duplicate email/.test(t) && /Already enrolled/.test(t) && /typo/.test(t), 'issue types shown');
  await page.click('[data-act="rg-welcome"]'); await page.waitForTimeout(100); ok(page.url().endsWith('#message-studio'), 'welcome goes to Message Studio'); t = await txt('#st-preview'); ok(/Welcome to/.test(t) && /Preview for 7 recipients/.test(t), 'welcome preview for 7: ' + t.slice(0, 80));

  console.log('4. tickets: triage, note, reassign, resolve');
  await go('tickets'); const n0 = await page.$$eval('table.t tbody tr', (a) => a.length);
  await page.click('[data-act="tk-sample"][data-i="1"]'); await page.fill('#tk-by', 'Neha Joshi'); await page.click('[data-act="triage"]');
  ok((await page.$$eval('table.t tbody tr', (a) => a.length)) === n0 + 1, 'ticket added'); t = await txt('#tk-detail'); ok(/T-1050/.test(t) && /P1/.test(t), 'detail opens for new P1 ticket'); ok(/Hi Neha/.test(await txt('#reply-out')), 'reply addresses Neha');
  await page.fill('#nt-T-1050', 'Sent backup link to batch group'); await page.click('[data-act="tk-note"]'); ok(/Sent backup link/.test(await txt('#tk-detail')), 'note in handover log');
  await page.selectOption('#ro-T-1050', 'Mentor Coordinator'); await page.click('[data-act="tk-reassign"]'); ok(/Reassigned from Assessment Lead to Mentor Coordinator/.test(await txt('#tk-detail')), 'reassign logged with history');
  await page.click('[data-act="tk-status"]'); await page.click('[data-act="tk-status"]'); ok(/Resolved/.test(await txt('#tk-detail')), 'resolved');
  await page.click('[data-act="tk-filter"][data-f="breach"]'); ok((await page.$$eval('table.t tbody tr', (a) => a.length)) === 3, '3 past-SLA tickets in filter');

  console.log('5. test guardian release gate');
  await go('test-guardian'); t = await txt('.verdict'); ok(/Blocked/.test(t) && /4 blocking errors/.test(t), 'messy sheet is blocked'); ok((await page.$$('.step.cur')).length === 1, 'one current step');
  await page.click('[data-act="gd-clean"]'); t = await txt('.verdict'); ok(/second person must review/.test(t), 'clean sheet needs review');
  await page.click('[data-act="rl-approve"]'); ok(/Enter the second reviewer/.test(await txt('#toast')), 'empty reviewer refused');
  await page.fill('#rl-reviewer', 'you'); await page.check('[data-k="rows"]'); await page.check('[data-k="max"]'); await page.check('[data-k="roster"]'); await page.click('[data-act="rl-approve"]'); ok(/different person/.test(await txt('#toast')), 'same person refused');
  await page.fill('#rl-reviewer', 'Mr Rao'); await page.click('[data-act="rl-approve"]'); ok(/Approved by Mr Rao/.test(await txt('.verdict')), 'approved by different reviewer');
  await page.fill('#gd-in', (await page.inputValue('#gd-in')).replace('Aarav', 'Aaraw')); ok(await page.isVisible('#gd-dirty'), 'dirty hint shows after edit');
  await page.click('[data-act="gd-run"]'); ok(/second person must review/.test(await txt('.verdict')) && /changed after the last sign-off/.test(await txt('#main')), 'edit after approval resets the gate');
  await page.fill('#rl-reviewer', 'Mr Rao'); await page.check('[data-k="rows"]'); await page.check('[data-k="max"]'); await page.check('[data-k="roster"]'); await page.click('[data-act="rl-approve"]'); await page.click('[data-act="rl-release"]'); ok(/^Released/.test((await txt('.verdict')).trim()), 'released');
  await page.click('[data-act="gd-sample"]'); ok(/Blocked/.test(await txt('.verdict')), 'back to blocked with messy sheet');

  console.log('6. early warning');
  await go('early-warning'); t = await txt('#main'); ok(/Confirmed at risk/.test(t), 'kpis'); const calls0 = await page.$$eval('[data-act="ew-log"]', (a) => a.length); ok(calls0 >= 3, 'log buttons present: ' + calls0);
  const roll = await page.$eval('[data-act="ew-log"]', (b) => b.dataset.roll); await page.selectOption('#oc-' + roll, 'Not reached'); await page.fill('#on-' + roll, 'Phone busy'); await page.click(`[data-act="ew-log"][data-roll="${roll}"]`);
  ok(/Waiting for follow-up|Escalate/.test(await txt('#r-' + roll)), 'call logged and next step changes: ' + (await txt('#r-' + roll)).replace(/\s+/g, ' ').slice(0, 160));
  await go('settings'); await page.click('[data-act="shift"][data-h="48"]'); await go('early-warning'); ok(/Follow-up call is due/.test(await txt('#main')), 'follow-up due after +48h');
  await go('settings'); await page.click('[data-act="shift"][data-h="0"]');

  console.log('7. mentors, message studio, partners, feedback, ask');
  await go('mentors'); await page.fill('#clock', '19:30'); await page.dispatchEvent('#clock', 'change'); ok(/not checked in/.test(await txt('.note.crit')), 'late alert at 19:30');
  await page.click('[data-act="mentor"][data-id="m1"][data-s="present"]'); ok(/Present/.test(await txt('#main')), 'mentor marked present');
  await go('message-studio'); await page.click('[data-act="tpl-pick"][data-id="test"]'); await page.selectOption('#st-aud', 'batch:B'); ok(/Preview for 12 recipients/.test(await txt('#st-preview')), '12 recipients in Batch B');
  await page.click('#tpl-body'); await page.evaluate(() => { const t = document.getElementById('tpl-body'); t.setSelectionRange(0, 0); }); await page.click('[data-act="ins"][data-ph="college"]'); ok(/^\{college\}/.test(await page.inputValue('#tpl-body')), 'placeholder inserted at cursor');
  await page.click('[data-act="st-sent"]'); ok(/Test reminder/.test(await txt('.log')), 'send log entry');
  await page.selectOption('#st-aud', 'colleges'); await page.click('[data-act="tpl-pick"][data-id="partner"]'); await page.selectOption('#st-aud', 'colleges'); ok(/Preview for 5 recipients/.test(await txt('#st-preview')) && /attendance \d+%/.test(await txt('#st-preview')), 'partner template fills numbers');
  await go('partner-reports'); await page.selectOption('#pr-col', 'Beas Valley College'); ok(/Beas Valley College/.test(await txt('#pr-email')), 'college switches'); await page.click('[data-act="pr-sent"]'); ok(/Sent/.test(await txt('#main')), 'marked sent');
  await go('feedback'); await page.click('[data-act="fb-run"]'); ok(/Suggested fix/.test(await txt('#main')), 'feedback themes');
  await go('ask-data'); await page.click('[data-act="ask-chip"]'); ok(/Lowest attendance/.test(await txt('.qa')), 'ask answers'); await page.fill('#ask-in', 'what is the weather'); await page.press('#ask-in', 'Enter'); ok(/Gemini key/.test(await txt('.qa')), 'unknown question without key explains');

  console.log('8. persistence');
  await page.reload(); await page.waitForSelector('#main .page-head'); await go('tickets'); ok(/T-1050/.test(await txt('#main')), 'ticket survives reload'); await go('message-studio'); ok(/Test reminder/.test(await txt('.log')), 'send log survives reload');

  console.log('9. Gemini (mocked API)');
  await go('settings'); await page.fill('#ai-key', 'TESTKEY123'); await page.click('[data-act="ai-save"]'); ok(/Gemini is on/.test(await txt('#ai-state')), 'sidebar shows Gemini on');
  ok(await page.evaluate(() => !localStorage.getItem('cipherops.ai.key') && sessionStorage.getItem('cipherops.ai.key') === 'TESTKEY123'), 'key in sessionStorage only by default');
  await page.click('[data-act="ai-test"]'); await page.waitForSelector('.note:has-text("Connected to")'); ok(/Connected to gemini-2.5-flash/.test(await txt('.note.good')), 'test connection ok');
  ok(geminiCalls[0].key === 'TESTKEY123' && /models\/gemini-2\.5-flash:generateContent$/.test(geminiCalls[0].url), 'key sent in header, not URL: ' + geminiCalls[0].url);
  await page.click('[data-act="ai-models"]'); await page.waitForSelector('text=Using gemini-3-flash.'); ok(await page.inputValue('#ai-model') === 'gemini-3-flash', 'picks stable newest flash, skips preview');
  await go('tickets'); await page.fill('#tk-by', 'Neha Joshi'); await page.fill('#tk-text', 'Hi, Neha Joshi here, roll CS26004, call me on 98765 43210 or neha.joshi@example.com, my zoom link fails and class is live'); await page.click('[data-act="triage"]'); await page.waitForSelector('text=Written by Gemini');
  const tri = geminiCalls[geminiCalls.length - 1].body; ok(!/neha\.joshi@example\.com|98765|CS26004|Neha Joshi/.test(tri) && /\[email\]/.test(tri) && /\[phone\]/.test(tri) && /\[roll\]/.test(tri) && /\[name\]/.test(tri), 'ticket text redacted before sending');
  ok(/Hi Neha, sorry about the link/.test(await txt('#reply-out')), 'AI reply personalised locally with first name');
  await page.click('[data-act="tk-reply-ai"]'); await page.waitForSelector('#tk-detail >> text=improved by Gemini'); ok(true, 'reply polish');
  await go('feedback'); await page.click('[data-act="fb-ai"]'); await page.waitForSelector('text=Audio and pace are the main concerns'); ok(/Written by Gemini/.test(await txt('#main')), 'feedback via Gemini');
  await go('ask-data'); await page.fill('#ask-in', 'which cohort should I worry about'); await page.press('#ask-in', 'Enter'); await page.waitForSelector('text=Batch C has the lowest attendance at 69%'); const ab = geminiCalls[geminiCalls.length - 1].body; ok(!/"name"|@example|CS26/.test(ab.split('Question')[0]) && /attendance_pct/.test(ab), 'ask sends an anonymous summary only');
  await go('early-warning'); await page.click('details:has(.out) summary >> nth=0'); await page.click('[data-act="ew-script-ai"] >> nth=0'); await page.waitForSelector('text=it is the ops team'); ok(!/CS26|@/.test(geminiCalls[geminiCalls.length - 1].body), 'call script prompt has no identifiers');
  await go('overview'); await page.click('[data-act="report-ai"]'); await page.waitForSelector('#rep-out:has-text("Polished")'); ok(true, 'report polish');
  await go('settings'); await page.click('[data-act="ai-clear"]'); ok(/Gemini is off/.test(await txt('#ai-state')), 'key removed');
  await go('tickets'); await page.fill('#tk-text', 'cert wrong'); await page.click('[data-act="triage"]'); ok(/Rule-based/.test(await txt('#tk-detail')), 'falls back to rules without key');

  console.log('10. screenshots and layout');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await page.reload(); await page.waitForSelector('#main .page-head');
  const shot = async (name) => page.screenshot({ path: SHOTS + '/' + name + '.png', fullPage: false });
  for (const v of ['today', 'test-guardian', 'early-warning', 'tickets', 'message-studio']) { await go(v); await page.evaluate(() => window.scrollTo(0, 0)); await shot('d-' + v); }
  await go('test-guardian'); await page.click('[data-act="gd-clean"]'); await shot('d-guard-clean');
  await page.emulateMedia({ colorScheme: 'dark' }); await go('today'); await shot('dark-today'); await go('overview'); await shot('dark-overview'); await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const v of ['today', 'early-warning', 'test-guardian', 'tickets', 'message-studio']) { await go(v); await page.evaluate(() => window.scrollTo(0, 0)); const of = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(of <= 1, 'no horizontal scroll at 390 on ' + v + ' (' + of + ')'); await shot('m-' + v); }
  await page.click('[data-act="menu"]'); ok(await page.isVisible('#nav'), 'mobile menu opens'); await shot('m-menu');

  console.log('11. case study page');
  await page.setViewportSize({ width: 1440, height: 900 }); await page.goto(base + '/case-study.html'); await page.waitForSelector('#bp-svg a');
  ok((await page.$$('#bp-svg a')).length === 7, 'diagram has 7 clickable steps');
  ok((await page.$$('section.step')).length === 7, 'seven step sections');
  const stats = await page.$$eval('#stats .stat b', (a) => a.map((x) => x.textContent)); ok(stats.length === 4 && stats[0] === '4 + 2', 'live stats computed from the logic: ' + stats.join(' | '));
  ok(/^7 of 16$|^\d+ of 16$/.test(stats[1]), 'registration stat: ' + stats[1]);
  ok(!(await page.evaluate(() => document.body.innerText.match(/undefined|NaN|\[object/))), 'no undefined/NaN text');
  await page.click('#bp-svg a[href="#step-4"]'); await page.waitForTimeout(500); ok(page.url().endsWith('#step-4'), 'clicking a box jumps to its step');
  const links = await page.$$eval('a[href^="index.html#"]', (a) => a.map((x) => x.getAttribute('href').split('#')[1])); const vs = ['today', 'overview', 'registrations', 'tickets', 'test-guardian', 'early-warning', 'mentors', 'message-studio', 'partner-reports', 'feedback', 'ask-data', 'playbook', 'settings']; ok(links.every((l) => vs.includes(l)), 'every link into the app targets a real view');
  await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'})); await page.waitForTimeout(400); await page.screenshot({ path: SHOTS + '/cs-top.png' });
  await page.evaluate(() => document.getElementById('step-2').scrollIntoView({behavior:'instant'})); await page.waitForTimeout(400); await page.screenshot({ path: SHOTS + '/cs-step2.png' });
  await page.evaluate(() => document.getElementById('step-6').scrollIntoView({behavior:'instant'})); await page.waitForTimeout(400); await page.screenshot({ path: SHOTS + '/cs-step6.png' });
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(base + '/case-study.html'); await page.waitForSelector('.bp-list');
  ok((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1, 'case study has no horizontal scroll at 390');
  await page.screenshot({ path: SHOTS + '/cs-m-top.png' }); await page.evaluate(() => document.getElementById('step-3').scrollIntoView({behavior:'instant'})); await page.waitForTimeout(400); await page.screenshot({ path: SHOTS + '/cs-m-step3.png' });

  console.log('\nconsole/page errors:', errors.length ? errors : 'none');
  console.log(`\n${pass} passed, ${fail} failed`);
  await browser.close(); srv.close(); process.exit(fail || errors.length ? 1 : 0);
})().catch((e) => { console.error('RUNNER ERROR', e); process.exit(2); });
