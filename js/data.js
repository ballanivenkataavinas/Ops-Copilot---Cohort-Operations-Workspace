/* CipherOps Copilot: data and logic (no DOM). Works in the browser (window.Ops) and in Node (module.exports). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); } else { root.Ops = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var H = 3600000, CLASSES = 12, TEST_MAX = 50, TEST_AT = [4, 8, 12];
  var SLA = { P1: 4, P2: 12, P3: 24 };
  var OWNERS = ['Mentor Coordinator', 'Tech Support', 'Assessment Lead', 'Admin Desk', 'Finance Desk', 'Content Team', 'Ops Desk'];
  var BATCHES = [
    { id: 'A', name: 'Full Stack Web', course: 'Full Stack Web Development', keys: /full ?stack|\bweb\b|mern|react|node/i, cap: 15 },
    { id: 'B', name: 'DSA with Java', course: 'DSA with Java', keys: /dsa|java|data struct|algo/i, cap: 15 },
    { id: 'C', name: 'Data Science', course: 'Data Science and ML', keys: /data ?sci|\bds\b|\bml\b|machine|analytics/i, cap: 15 },
    { id: 'D', name: 'Python Foundations', course: 'Python Foundations', keys: /python|foundation/i, cap: 15 }
  ];
  var COLLEGES = ['Sutlej Institute of Technology', 'Malwa College of Engineering', 'Doaba University College', 'Shivalik Institute of Computing', 'Beas Valley College'];
  var MENTORS = [
    { id: 'm1', name: 'Ritika Sood', batch: 'A', start: '18:00', status: 'pending' },
    { id: 'm2', name: 'Nikhil Rana', batch: 'B', start: '17:30', status: 'present' },
    { id: 'm3', name: 'Amandeep Bedi', batch: 'C', start: '19:00', status: 'pending' },
    { id: 'm4', name: 'Sourav Das', batch: 'D', start: '16:00', status: 'late' },
    { id: 'm5', name: 'Pallavi Jain', batch: 'A', start: '20:00', status: 'pending' },
    { id: 'm6', name: 'Harsh Vardhan', batch: 'B', start: '18:30', status: 'pending' }
  ];

  /* ---------- small helpers ---------- */
  var sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
  var avg = function (a) { return a.length ? sum(a) / a.length : 0; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toMin(s) { var p = s.split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function fmtT(s) { var p = s.split(':'), h = Number(p[0]); return (h % 12 || 12) + ':' + p[1] + ' ' + (h >= 12 ? 'PM' : 'AM'); }
  function fmtAge(h) { var m = Math.round(h * 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; }
  function fmtDate(ms, o) { return new Date(ms).toLocaleDateString('en-IN', o || { weekday: 'short', day: 'numeric', month: 'short' }); }
  function fmtDT(ms) { return new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); }
  function batchOf(id) { return BATCHES.filter(function (b) { return b.id === id; })[0]; }
  function bname(id) { return batchOf(id).name; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fnv(str) { var h = 0x811c9dc5; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16); }
  function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function titleCase(s) { return String(s || '').trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|[\s'-])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }); }

  /* ---------- students ---------- */
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function buildStudents() {
    var r = mulberry32(2026);
    var F = ['Aarav', 'Ishita', 'Rohan', 'Simran', 'Karan', 'Priya', 'Harpreet', 'Mehak', 'Arjun', 'Naina', 'Vikram', 'Tanya', 'Gurpreet', 'Riya', 'Aman', 'Kritika', 'Dev', 'Sneha', 'Jashan', 'Pooja', 'Manav', 'Anjali', 'Sahil', 'Diya'];
    var L = ['Sharma', 'Gill', 'Verma', 'Kaur', 'Singh', 'Mehta', 'Bansal', 'Chopra', 'Sethi', 'Arora', 'Bedi', 'Kapoor'];
    var weak = { 5: 1, 13: 1, 22: 1, 31: 1, 40: 1, 46: 1 };
    var out = [];
    for (var i = 0; i < 48; i++) {
      var b = BATCHES[i % 4].id;
      var e = 0.7 + r() * 0.28; if (b === 'C') e -= 0.08; if (weak[i]) e = 0.38 + r() * 0.1;
      var att = [];
      for (var c = 0; c < CLASSES; c++) { var p = r() < e; if (weak[i] && c >= CLASSES - 3) p = false; att.push(p ? 1 : 0); }
      var tests = [0, 1, 2].map(function () { return Math.round(TEST_MAX * Math.min(0.98, Math.max(0.15, e * 0.85 + (r() - 0.5) * 0.35))); });
      var name = F[i % 24] + ' ' + L[(i * 7 + Math.floor(i / 24) * 5) % 12];
      out.push({ roll: 'CS26' + String(i + 1).padStart(3, '0'), name: name, batch: b, college: COLLEGES[(i * 3 + 1) % 5], email: name.toLowerCase().replace(' ', '.') + '@example.com', att: att, tests: tests });
    }
    return out;
  }
  function attPct(s) { return sum(s.att) / CLASSES * 100; }
  function testPct(s) { return avg(s.tests) / TEST_MAX * 100; }
  function consec(s) { return consecAt(s, CLASSES); }
  function attUpTo(s, k) { return sum(s.att.slice(0, k)) / k * 100; }
  function consecAt(s, k) { var n = 0; for (var i = k - 1; i >= 0 && s.att[i] === 0; i--) n++; return n; }
  function testPctAt(s, k) { var v = []; TEST_AT.forEach(function (r, i) { if (r <= k) v.push(s.tests[i] / TEST_MAX * 100); }); return v.length ? avg(v) : 70; }
  function riskAt(s, k) { return Math.round(0.4 * (100 - attUpTo(s, k)) + 0.4 * (100 - testPctAt(s, k)) + Math.min(consecAt(s, k), 4) * 5); }
  function riskScore(s) { return riskAt(s, CLASSES); }
  function riskLevel(s) { var r = riskScore(s); return r >= 45 ? 'High' : r >= 30 ? 'Medium' : 'Low'; }
  function isFlagged(s) { return consec(s) >= 2 || attPct(s) < 75; }
  /* Early warning: High on the last two classes in a row is Confirmed; a first High or a Medium is Watch. */
  function warnStatus(s) {
    var r12 = riskAt(s, CLASSES), r11 = riskAt(s, CLASSES - 1);
    if (r12 >= 45 && r11 >= 45) return 'Confirmed';
    if (r12 >= 30 || isFlagged(s)) return 'Watch';
    return 'Clear';
  }
  function trendOf(s) { var d = riskAt(s, CLASSES) - riskAt(s, CLASSES - 2); return d >= 5 ? 'Rising' : d <= -5 ? 'Falling' : 'Steady'; }
  function reasons(s) { var o = []; if (attPct(s) < 75) o.push('Attendance ' + Math.round(attPct(s)) + '%'); if (consec(s) >= 2) o.push('Absent ' + consec(s) + ' classes in a row'); if (testPct(s) < 50) o.push('Test average ' + Math.round(testPct(s)) + '%'); if (!o.length && warnStatus(s) !== 'Clear') o.push('Risk score ' + riskScore(s)); return o; }
  function batchSeries(students, b) { var g = students.filter(function (s) { return s.batch === b; }); var o = []; for (var c = 0; c < CLASSES; c++) o.push(sum(g.map(function (s) { return s.att[c]; })) / g.length * 100); return o; }

  var OUTCOMES = ['To call', 'Reached, will rejoin', 'Reached, needs support', 'Not reached', 'Call back later'];
  function followUpDue(o) { return o && (o.status === 'Not reached' || o.status === 'Call back later') ? o.at + 48 * H : 0; }
  /* The next action for a flagged student, from status and call history. */
  function nextStep(s, o, now) {
    var st = warnStatus(s);
    if (st === 'Clear') return { key: 'none', label: 'No action', tier: 0 };
    if (o && o.status && o.status.indexOf('Reached') === 0) return { key: 'monitor', label: 'Monitor this week', tier: 0 };
    if (st === 'Watch') return { key: 'nudge', label: 'Send a nudge', tier: 1 };
    if (o && o.attempts >= 2 && (o.status === 'Not reached' || o.status === 'Call back later')) return { key: 'escalate', label: 'Escalate to mentor and lead', tier: 3 };
    if (o && followUpDue(o) && now >= followUpDue(o)) return { key: 'followup', label: 'Follow-up call is due', tier: 2 };
    if (o && followUpDue(o)) return { key: 'wait', label: 'Waiting for follow-up on ' + fmtDate(followUpDue(o)), tier: 2 };
    return { key: 'call', label: 'Call today', tier: 2 };
  }

  /* ---------- ticket triage (rules; the AI layer can replace this) ---------- */
  var CATS = [
    { n: 'Mentor absent or delayed', owner: 'Mentor Coordinator', re: /(mentor|teacher|instructor|sir|ma'?am).{0,40}(absent|not (join|come|show|attend)|did ?n'?o?t (join|come|show|attend)|late|missing)|no mentor|class (was |got )?(cancel|not start)|waiting for (the )?mentor/i },
    { n: 'Test or marks', owner: 'Assessment Lead', re: /\b(test|exam|assessment|marks|scores?|scored|results?|quiz|proctor\w*)\b/i },
    { n: 'Class link or access', owner: 'Tech Support', re: /\b(link|zoom|meet|join|access|login|log in|password|otp|portal)\b/i },
    { n: 'Certificate or documents', owner: 'Admin Desk', re: /\b(certificates?|lor|letter|id card|documents?)\b/i },
    { n: 'Fees or payment', owner: 'Finance Desk', re: /\b(fees?|payments?|paid|refund|invoice|receipt)\b/i },
    { n: 'Content or doubts', owner: 'Content Team', re: /\b(doubts?|recordings?|notes|ppt|slides|material|assignments?|syllabus)\b/i }
  ];
  var CATEGORY_NAMES = CATS.map(function (c) { return c.n; }).concat(['General query']);
  function ownerFor(cat) { var c = CATS.filter(function (x) { return x.n === cat; })[0]; return c ? c.owner : 'Ops Desk'; }
  function triage(text) {
    var cat = null; for (var i = 0; i < CATS.length; i++) { if (CATS[i].re.test(text)) { cat = CATS[i]; break; } }
    var cn = cat ? cat.n : 'General query', owner = cat ? cat.owner : 'Ops Desk';
    var urgent = /\b(urgent|asap|immediately|live now|right now|starts? (at|in|today)|today|everyone|all students|whole batch|cannot|can'?t|unable)\b/i.test(text);
    var neg = /\b(frustrat\w*|angry|worst|waste|disappoint\w*|unacceptable|pathetic|nobody|no one|again|still|twice|complain\w*|not happy)\b/i.test(text);
    var pos = /\b(thanks|thank you|great|appreciate\w*)\b/i.test(text);
    var sent = neg ? 'Negative' : pos ? 'Positive' : 'Neutral';
    var p = 3;
    if (cn === 'Mentor absent or delayed' || cn === 'Test or marks' || cn === 'Class link or access') p = 2;
    if (urgent && p <= 2) p = 1;
    if (cn === 'Mentor absent or delayed' && /\b(class|live|today|yesterday|now)\b/i.test(text)) p = 1;
    if (sent === 'Negative' && p === 3) p = 2;
    return { cat: cn, owner: owner, pri: 'P' + p, sentiment: sent };
  }
  function draftReply(t) {
    var first = t.by.split(' ')[0];
    var m = {
      'Class link or access': 'We are checking the class link and will send a working one shortly. If the class is already live, please use the backup link pinned in your batch group.',
      'Test or marks': 'The assessment team is reviewing this and will confirm the schedule or your marks. We check every result sheet for errors before it is shared.',
      'Mentor absent or delayed': 'We are sorry about the disruption. The mentor coordinator is contacting the mentor now and will confirm a replacement or a makeup session.',
      'Certificate or documents': 'The admin desk will verify your details and share the corrected document.',
      'Fees or payment': 'The finance desk will check the transaction and confirm the next step, including any refund timeline.',
      'Content or doubts': 'The content team will share the material you asked for and arrange a doubt session if needed.',
      'General query': 'The operations desk is looking into this and will come back with the details you need.'
    };
    return 'Hi ' + first + ',\n\nThanks for flagging this. ' + (m[t.cat] || m['General query']) + '\n\nYour ticket ' + t.id + ' is marked ' + t.pri + ' and assigned to ' + t.owner + '. You will get an update within ' + SLA[t.pri] + ' hours.\n\nRegards,\nOperations Team';
  }
  function ageHours(t, now) { return ((t.resolvedAt || now) - t.created) / H; }
  function isBreach(t, now) { return t.status !== 'Resolved' && ageHours(t, now) > SLA[t.pri]; }
  function addEvent(t, who, type, text, at) { t.events = t.events || []; t.events.push({ t: at || Date.now(), who: who, type: type, text: text }); }
  function seedTickets(now) {
    var raw = [
      ['T-1042', 'Simran Kaur', 'Student', 'Zoom link for the DSA class is not opening and says the meeting has not started. Class is live now.', 'B', 'Nikhil Rana', 'Sutlej Institute of Technology', 1.2, 'Open'],
      ['T-1043', 'Ritika Sood', 'Mentor', 'Students in my batch cannot see the test link. The test starts at 7 PM today.', 'A', 'Ritika Sood', '', 5, 'Open'],
      ['T-1044', 'Rohan Sharma', 'Student', 'I paid the fee twice and need a refund. Very frustrated, nobody has replied.', 'C', '', 'Doaba University College', 30, 'Open'],
      ['T-1045', 'Anita Mehra', 'University coordinator', 'Please share the attendance report for the students from our college.', 'B', '', 'Malwa College of Engineering', 10, 'In progress'],
      ['T-1046', 'Priya Mehta', 'Student', 'My certificate has the wrong spelling of my name.', 'A', '', 'Sutlej Institute of Technology', 20, 'Open'],
      ['T-1047', 'Aman Chopra', 'Student', 'The mentor did not join yesterday\'s class. We waited for 30 minutes.', 'D', 'Sourav Das', 'Beas Valley College', 3, 'Open'],
      ['T-1048', 'Diya Bansal', 'Student', 'I need the recording and notes from last Friday\'s doubt session.', 'C', 'Amandeep Bedi', 'Shivalik Institute of Computing', 7, 'In progress'],
      ['T-1049', 'Karan Gill', 'Student', 'My marks in Test 2 look wrong. I think I scored more.', 'A', 'Ritika Sood', 'Sutlej Institute of Technology', 15, 'Open'],
      ['T-1036', 'Tanya Arora', 'Student', 'Cannot log in to the portal, password reset mail is not coming.', 'B', '', 'Doaba University College', 70, 'Resolved', 3],
      ['T-1037', 'Dev Kapoor', 'Student', 'Need LOR letter format for internship.', 'C', '', 'Shivalik Institute of Computing', 60, 'Resolved', 9],
      ['T-1038', 'Harsh Vardhan', 'Mentor', 'Test link is not working for my batch today.', 'B', 'Harsh Vardhan', '', 50, 'Resolved', 2],
      ['T-1039', 'Mehak Singh', 'Student', 'Mentor was absent in the live class today.', 'D', 'Sourav Das', 'Beas Valley College', 40, 'Resolved', 5]
    ];
    return raw.map(function (x) {
      var tr = triage(x[3]);
      var t = { id: x[0], by: x[1], role: x[2], text: x[3], batch: x[4], mentor: x[5], college: x[6], cat: tr.cat, owner: tr.owner, pri: tr.pri, sentiment: tr.sentiment, created: now - x[7] * H, status: x[8], events: [] };
      addEvent(t, x[1], 'created', 'Ticket raised by ' + x[2].toLowerCase(), t.created);
      addEvent(t, 'Ops Desk', 'assign', 'Triaged as ' + tr.pri + ' and assigned to ' + tr.owner, t.created + 0.1 * H);
      if (x[8] === 'In progress') { addEvent(t, tr.owner, 'status', 'Started work', t.created + 1 * H); addEvent(t, tr.owner, 'note', 'Waiting on details from the other team', t.created + 2 * H); }
      if (x[8] === 'Resolved') { t.resolvedAt = t.created + x[9] * H; addEvent(t, tr.owner, 'status', 'Started work', t.created + 0.3 * H); addEvent(t, tr.owner, 'note', 'Fixed and confirmed with the person who raised it', t.resolvedAt - 0.1 * H); addEvent(t, tr.owner, 'status', 'Resolved', t.resolvedAt); }
      return t;
    });
  }

  /* ---------- test guardian ---------- */
  function parseTable(txt) { return String(txt).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return l.split(/\t|,/).map(function (c) { return c.trim().replace(/^"|"$/g, ''); }); }); }
  function runChecks(txt, max, students) {
    var rows = parseTable(txt), issues = [], valid = [], seen = {}, roster = {};
    students.forEach(function (s) { roster[s.roll] = s; });
    var start = (rows.length && !/\d/.test(rows[0][0])) ? 1 : 0, count = 0;
    for (var i = start; i < rows.length; i++) {
      var r = rows[i], line = i + 1, roll = r[0] || '', name = r[1] || '', mark = r[2] === undefined ? '' : r[2]; count++;
      var bad = false;
      var add = function (sev, msg, fix) { issues.push({ line: line, roll: roll || '(blank)', sev: sev, msg: msg, fix: fix }); if (sev === 'error') bad = true; };
      if (!roll) add('error', 'Roll number is missing', 'Look up the student by name and fill the roll number.');
      else if (seen[roll]) add('error', 'Duplicate roll number, first seen on row ' + seen[roll], 'Keep the correct row and delete the other, or fix the roll number.');
      else if (!roster[roll]) add('error', 'Roll number is not in the roster', 'Check for a typo in the roll number.');
      if (roll && !seen[roll]) seen[roll] = line;
      if (roll && roster[roll]) {
        if (!name) add('warn', 'Name is blank', 'Fill from the roster: ' + roster[roll].name + '.');
        else if (norm(name) !== norm(roster[roll].name)) add('warn', 'Name differs from roster ("' + roster[roll].name + '")', 'Confirm it is the same student before sharing.');
      }
      if (mark === '') add('error', 'Marks are missing', 'Enter the marks, or AB if the student was absent.');
      else if (/^(ab|absent)$/i.test(mark)) add('warn', 'Marked absent', 'Confirm the absence with the mentor.');
      else if (isNaN(Number(mark))) add('error', 'Marks are not a number ("' + mark + '")', 'Replace with a number between 0 and ' + max + '.');
      else if (Number(mark) < 0) add('error', 'Marks are negative', 'Correct the value.');
      else if (Number(mark) > max) add('error', 'Marks ' + mark + ' exceed the maximum of ' + max, 'Check the mark sheet for a typo, then correct the value.');
      if (!bad && mark !== '' && !isNaN(Number(mark)) && roster[roll] && seen[roll] === line) valid.push({ roll: roll, name: roster[roll].name, mark: Number(mark) });
    }
    var nums = valid.map(function (v) { return v.mark; });
    var bands = [{ l: 'Below 40%', n: 0 }, { l: '40 to 59%', n: 0 }, { l: '60 to 79%', n: 0 }, { l: '80% and above', n: 0 }];
    valid.forEach(function (v) { var p = v.mark / max * 100; bands[p < 40 ? 0 : p < 60 ? 1 : p < 80 ? 2 : 3].n++; });
    var sorted = valid.slice().sort(function (a, b) { return b.mark - a.mark; }), rank = [], lastM = null, lastR = 0;
    sorted.forEach(function (v, i) { var rk = (v.mark === lastM) ? lastR : i + 1; lastM = v.mark; lastR = rk; rank.push({ rank: rk, roll: v.roll, name: v.name, mark: v.mark }); });
    return {
      count: count, issues: issues, errors: issues.filter(function (x) { return x.sev === 'error'; }).length, warns: issues.filter(function (x) { return x.sev === 'warn'; }).length,
      valid: valid, mean: avg(nums), hi: nums.length ? Math.max.apply(null, nums) : 0, lo: nums.length ? Math.min.apply(null, nums) : 0, bands: bands, rank: rank
    };
  }
  function sampleSheet(students) {
    var L = ['Roll,Name,Test 2 marks (max 50)'];
    var rows = students.slice(0, 18).map(function (s) { return [s.roll, s.name, String(s.tests[1])]; });
    rows[3][2] = ''; rows[6][2] = '58'; rows[11][1] = 'Priya Sethy'; rows[14][2] = 'AB'; rows[16][0] = 'CS26099';
    rows.splice(9, 0, [rows[8][0], rows[8][1], '31']);
    return L.concat(rows.map(function (r) { return r.join(','); })).join('\n');
  }
  function cleanSheet(students) {
    var L = ['Roll,Name,Test 2 marks (max 50)'];
    return L.concat(students.slice(0, 18).map(function (s) { return [s.roll, s.name, s.tests[1]].join(','); })).join('\n');
  }
  function sheetFingerprint(txt) { return fnv(parseTable(txt).map(function (r) { return r.join('|'); }).join('\n')); }
  /* Release gate: blocked -> needs-review -> approved -> released. Any edit to the sheet changes the fingerprint and resets the gate. */
  function gateStatus(guard, rel, txt) {
    var fp = sheetFingerprint(txt);
    if (guard.errors > 0) return { step: 'blocked', fp: fp };
    if (rel.released && rel.released.fp === fp) return { step: 'released', fp: fp };
    if (rel.approval && rel.approval.fp === fp) return { step: 'approved', fp: fp };
    return { step: 'needs-review', fp: fp };
  }
  function canApprove(preparer, reviewer, checks) {
    var p = norm(preparer), r = norm(reviewer);
    if (!r) return { ok: false, why: 'Enter the second reviewer\'s name.' };
    if (r === p) return { ok: false, why: 'The reviewer must be a different person from the preparer.' };
    if (!(checks.rows && checks.max && checks.roster)) return { ok: false, why: 'Tick all three review checks.' };
    return { ok: true, why: '' };
  }

  /* ---------- registrations ---------- */
  var EMAIL_TYPOS = { 'gmial.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.con': 'gmail.com', 'gmai.com': 'gmail.com', 'yahho.com': 'yahoo.com', 'hotmial.com': 'hotmail.com' };
  function normPhone(p) { var d = String(p || '').replace(/\D/g, ''); if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2); if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1); return d; }
  function sampleRegistrations(students) {
    var enrolled = students[2];
    return [
      'Name,Email,Phone,College,Course',
      'aarush kohli,aarush.kohli@example.com,90000 10001,Sutlej Institute of Technology,Full Stack Web',
      'ISHITA VERMA,ishita.v@example.com,+91 90000-10002,Malwa College of Engineering,Full Stack',
      'Jaspreet Kaur,jaspreet.k@example.com,90000 10003,Doaba University College,Full Stack Web Development',
      'Manpreet Singh,manpreet.s@example.com,90000 10004,Shivalik Institute of Computing,MERN stack',
      'Ritu Sharma,ritu.sharma@example.com,090000 10005,Beas Valley College,Web development',
      'Ishita Verma,ishita.v@example.com,90000 10002,Malwa College of Engineering,Full Stack Web',
      'Tarun Bansal,tarun.b@example.com,90000 10006,Sutlej Institute of Technology,DSA with Java',
      'Kritika Sharma,kritika.sharma@gmial.com,90000 10007,Doaba University College,Java and DSA',
      'Rohit Mahajan,rohit.mahajan,90000 10008,Malwa College of Engineering,Data Science',
      'Navneet Gill,navneet.g@example.com,90000 1012,Shivalik Institute of Computing,Data Science',
      ',unnamed.student@example.com,90000 10009,Beas Valley College,Python',
      'Lovepreet Arora,lovepreet.a@example.com,90000 10010,,Python Foundations',
      'Sakshi Kapoor,sakshi.k@example.com,90000 10011,Sutlej Institute of Technology,',
      'Yuvraj Sethi,yuvraj.s@example.com,90000 10002,Doaba University College,Python',
      enrolled.name.toLowerCase() + ',' + enrolled.email + ',90000 10012,' + enrolled.college + ',' + batchOf(enrolled.batch).name,
      'Palak Chopra,palak.c@example.com,90000 10013,Malwa College of Engineering,Data Science and ML'
    ].join('\n');
  }
  function checkRegistrations(txt, students) {
    var rows = parseTable(txt), issues = [], out = [], seenE = {}, seenP = {};
    var emails = {}; students.forEach(function (s) { emails[s.email.toLowerCase()] = s; });
    var start = (rows.length && /email/i.test(rows[0].join(' '))) ? 1 : 0;
    for (var i = start; i < rows.length; i++) {
      var r = rows[i], line = i + 1, name = titleCase(r[0] || ''), email = (r[1] || '').trim().toLowerCase(), phone = normPhone(r[2]), college = (r[3] || '').trim(), course = (r[4] || '').trim();
      var row = { line: line, name: name, email: email, phone: phone, college: college, course: course, batch: '', status: 'Ready', flags: [] };
      var add = function (sev, msg, fix) { issues.push({ line: line, who: name || email || '(blank)', sev: sev, msg: msg, fix: fix }); if (sev === 'error') row.status = 'Fix'; };
      if (!name) add('error', 'Name is missing', 'Fill the name from the original form.');
      if (!email) add('error', 'Email is missing', 'Ask the student for an email address.');
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) add('error', 'Email looks invalid ("' + email + '")', 'Fix the email format, for example name@example.com.');
      else {
        var dom = email.split('@')[1];
        if (EMAIL_TYPOS[dom]) add('warn', 'Email domain looks like a typo (' + dom + ')', 'Did they mean ' + email.split('@')[0] + '@' + EMAIL_TYPOS[dom] + '?');
        if (emails[email]) add('error', 'Already enrolled in Batch ' + emails[email].batch, 'Do not register again. Check whether this is a batch change request.');
      }
      if (!phone) add('error', 'Phone number is missing', 'Ask the student for a phone number.');
      else if (!/^[6-9]\d{9}$/.test(phone)) add('error', 'Phone number is not a valid 10-digit mobile number', 'Check the number with the student.');
      if (!college) add('warn', 'College is missing', 'Fill the college so partner reports include this student.');
      if (email && seenE[email]) { add('error', 'Duplicate email, first seen on row ' + seenE[email], 'Keep one registration.'); row.status = 'Duplicate'; }
      else if (phone && seenP[phone]) { add('error', 'Duplicate phone number, first seen on row ' + seenP[phone], 'Check whether two students share a number or this is a repeat.'); row.status = 'Duplicate'; }
      if (email && !seenE[email]) seenE[email] = line;
      if (phone && !seenP[phone]) seenP[phone] = line;
      var b = null;
      for (var k = 0; k < BATCHES.length; k++) { if (BATCHES[k].keys.test(course)) { b = BATCHES[k]; break; } }
      if (!course) add('warn', 'No course given', 'Ask which course they want, then assign a batch by hand.');
      else if (!b) add('warn', 'Course not recognised ("' + course + '")', 'Match it to one of the four programs.');
      row.course = b ? b.name : course; row.want = b ? b.id : '';
      out.push(row);
    }
    var seats = BATCHES.map(function (b) { var ex = students.filter(function (s) { return s.batch === b.id; }).length; return { b: b, existing: ex, left: b.cap - ex, assigned: 0 }; });
    out.forEach(function (r) {
      if (r.status !== 'Ready' || !r.want) { if (r.status === 'Ready' && !r.want) r.status = 'Fix'; return; }
      var s = seats.filter(function (x) { return x.b.id === r.want; })[0];
      if (s.left > 0) { s.left--; s.assigned++; r.batch = r.want; } else { r.status = 'Waitlist'; }
    });
    var count = function (st) { return out.filter(function (r) { return r.status === st; }).length; };
    return { rows: out, issues: issues, seats: seats, counts: { total: out.length, ready: count('Ready'), fix: count('Fix'), dup: count('Duplicate'), wait: count('Waitlist') }, errors: issues.filter(function (i) { return i.sev === 'error'; }).length };
  }
  function registrationsCsv(rows) { return ['Name,Email,Phone,College,Batch'].concat(rows.filter(function (r) { return r.status === 'Ready'; }).map(function (r) { return [r.name, r.email, r.phone, r.college, r.batch].join(','); })).join('\n'); }

  /* ---------- message templates ---------- */
  var TEMPLATES = [
    { id: 'class', name: 'Class reminder', aud: 'batch:A', body: 'Hi {first}, a reminder that your {course} class starts at {time} today with {mentor}. Join here: {link}. Please be on time.' },
    { id: 'test', name: 'Test reminder', aud: 'batch:A', body: 'Hi {first}, your {test} for {course} is on {date} at {time}. Join 10 minutes early with your ID ready: {link}.' },
    { id: 'nudge', name: 'We missed you (first nudge)', aud: 'watch', body: 'Hi {first}, we noticed you missed some recent {course} classes. Is everything okay? Recordings are in your portal, and {mentor} can arrange a doubt session. Reply here if you need help.' },
    { id: 'results', name: 'Results released', aud: 'batch:A', body: 'Hi {first}, results for {test} are out. Check your portal. If you think your marks are wrong, reply with your roll number and we will review within 24 hours.' },
    { id: 'welcome', name: 'Welcome to the batch', aud: 'new', body: 'Welcome to {course}, {first}! Your batch is {batch}. Classes start {date} at {time} with {mentor}. Join link: {link}. Save this number for support.' },
    { id: 'resched', name: 'Reschedule notice', aud: 'batch:A', body: 'Hi {first}, the {course} class on {date} is moved to {time}. Join link: {link}. The recording will be available if you cannot attend.' },
    { id: 'mentor', name: 'Mentor schedule', aud: 'mentors', body: 'Hi {first}, your class on {date}: {time} for {course}. Please send /present when you join. If you cannot take it, tell us at least 2 hours before so we can arrange cover.' },
    { id: 'partner', name: 'University coordinator update', aud: 'colleges', body: 'Dear {name}, here is this week\'s update for {college}: attendance {attendance}%, average test score {score}%, students needing support: {flagged}. The full report is attached.' }
  ];
  function renderTemplate(body, ctx) {
    var missing = [];
    var text = String(body).replace(/\{(\w+)\}/g, function (m, k) { if (ctx[k] === undefined || ctx[k] === '') { if (missing.indexOf(k) < 0) missing.push(k); return m; } return ctx[k]; });
    return { text: text, missing: missing };
  }
  function tomorrow(now) { return fmtDate(now + 24 * H, { weekday: 'long', day: 'numeric', month: 'short' }); }
  function studentCtx(s, c) {
    var m = c.mentors.filter(function (x) { return x.batch === s.batch; })[0];
    return { name: s.name, first: s.name.split(' ')[0], batch: 'Batch ' + s.batch, course: bname(s.batch), mentor: m ? m.name : '', college: s.college || '', time: m ? fmtT(m.start) : '', date: tomorrow(c.now), test: 'Test 3', link: 'https://meet.example.com/batch-' + s.batch.toLowerCase() };
  }
  /* audience keys: all, batch:X, college:Name, watch, confirmed, new, mentors, colleges */
  function audience(key, c) {
    var S = c.students, out = [], p = key.split(':'), kind = p[0], arg = p.slice(1).join(':');
    if (kind === 'all') out = S.map(function (s) { return { name: s.name, ctx: studentCtx(s, c) }; });
    else if (kind === 'batch') out = S.filter(function (s) { return s.batch === arg; }).map(function (s) { return { name: s.name, ctx: studentCtx(s, c) }; });
    else if (kind === 'college') out = S.filter(function (s) { return s.college === arg; }).map(function (s) { return { name: s.name, ctx: studentCtx(s, c) }; });
    else if (kind === 'watch') out = S.filter(function (s) { return warnStatus(s) === 'Watch'; }).map(function (s) { return { name: s.name, ctx: studentCtx(s, c) }; });
    else if (kind === 'confirmed') out = S.filter(function (s) { return warnStatus(s) === 'Confirmed'; }).map(function (s) { return { name: s.name, ctx: studentCtx(s, c) }; });
    else if (kind === 'new') out = (c.newStudents || []).map(function (r) { var b = batchOf(r.batch), m = c.mentors.filter(function (x) { return x.batch === r.batch; })[0]; return { name: r.name, ctx: { name: r.name, first: r.name.split(' ')[0], batch: 'Batch ' + r.batch, course: b.name, mentor: m ? m.name : '', college: r.college, time: m ? fmtT(m.start) : '', date: tomorrow(c.now), test: '', link: 'https://meet.example.com/batch-' + r.batch.toLowerCase() }, }; });
    else if (kind === 'mentors') out = c.mentors.map(function (m) { return { name: m.name, ctx: { name: m.name, first: m.name.split(' ')[0], batch: 'Batch ' + m.batch, course: bname(m.batch), time: fmtT(m.start), date: tomorrow(c.now), mentor: m.name, college: '', test: '', link: '' } }; });
    else if (kind === 'colleges') out = COLLEGES.map(function (col) { var st = partnerStats(col, c); return { name: col, ctx: { name: 'Coordinator', first: 'Coordinator', college: col, attendance: Math.round(st.att), score: Math.round(st.t3), flagged: st.flagged.length, batch: '', course: '', time: '', date: '', mentor: '', test: '', link: '' } }; });
    return out;
  }
  function audienceOptions() {
    var o = [{ v: 'all', l: 'All students' }];
    BATCHES.forEach(function (b) { o.push({ v: 'batch:' + b.id, l: 'Batch ' + b.id + ', ' + b.name }); });
    COLLEGES.forEach(function (n) { o.push({ v: 'college:' + n, l: n }); });
    o.push({ v: 'watch', l: 'Students on watch (first nudge)' }, { v: 'confirmed', l: 'Confirmed at-risk students' }, { v: 'new', l: 'New registrations (from Registrations)' }, { v: 'mentors', l: 'Mentors' }, { v: 'colleges', l: 'University coordinators' });
    return o;
  }

  /* ---------- partner reports ---------- */
  function partnerStats(college, c) {
    var g = c.students.filter(function (s) { return s.college === college; });
    var flagged = g.filter(function (s) { return warnStatus(s) !== 'Clear'; }).sort(function (a, b) { return riskScore(b) - riskScore(a); });
    var tk = c.tickets.filter(function (t) { return t.college === college; });
    return {
      college: college, n: g.length, att: avg(g.map(attPct)), t3: avg(g.map(function (s) { return s.tests[2] / TEST_MAX * 100; })), flagged: flagged, confirmed: g.filter(function (s) { return warnStatus(s) === 'Confirmed'; }).length,
      open: tk.filter(function (t) { return t.status !== 'Resolved'; }).length, resolved: tk.filter(function (t) { return t.status === 'Resolved'; }).length,
      byBatch: BATCHES.map(function (b) { var x = g.filter(function (s) { return s.batch === b.id; }); return { b: b, n: x.length, att: avg(x.map(attPct)) }; }).filter(function (r) { return r.n > 0; })
    };
  }
  function partnerNarrative(st, allAtt) {
    var d = Math.round(st.att - allAtt);
    var L = [];
    L.push(st.n + ' students from ' + st.college + ' are enrolled across ' + st.byBatch.length + ' programs. Their attendance is ' + Math.round(st.att) + '%, which is ' + (d === 0 ? 'in line with' : Math.abs(d) + (Math.abs(d) === 1 ? ' point ' : ' points ') + (d > 0 ? 'above' : 'below')) + ' the overall average of ' + Math.round(allAtt) + '%. The average score in the latest test is ' + Math.round(st.t3) + '%.');
    if (st.flagged.length) L.push(st.flagged.length + ' student' + (st.flagged.length > 1 ? 's' : '') + ' need support' + (st.confirmed ? ' and ' + st.confirmed + ' ' + (st.confirmed > 1 ? 'are' : 'is') + ' confirmed at risk. We are calling them this week and will share progress.' : '. We are sending them a first nudge and will review again after the next two classes.'));
    else L.push('No student from your college is currently flagged for support.');
    L.push(st.open + ' support request' + (st.open === 1 ? ' is' : 's are') + ' open and ' + st.resolved + ' ' + (st.resolved === 1 ? 'has' : 'have') + ' been resolved.');
    return L.join(' ');
  }
  function partnerEmail(st, allAtt, now) {
    return 'Subject: Weekly program update for ' + st.college + ' (' + fmtDate(now, { day: 'numeric', month: 'short' }) + ')\n\nDear Coordinator,\n\n' + partnerNarrative(st, allAtt) + '\n\nStudents needing support:\n' + (st.flagged.length ? st.flagged.slice(0, 8).map(function (s) { return '- ' + s.name + ' (Batch ' + s.batch + '): ' + reasons(s).join(', '); }).join('\n') : '- None this week') + '\n\nPlease let us know if you would like to speak to a student or a mentor directly.\n\nRegards,\nOperations Team';
  }
  function partnerCsv(st) { return ['Name,Batch,Status,Attendance %,Test average %,Reasons'].concat(st.flagged.map(function (s) { return [s.name, s.batch, warnStatus(s), Math.round(attPct(s)), Math.round(testPct(s)), '"' + reasons(s).join('; ') + '"'].join(','); })).join('\n'); }

  /* ---------- run-sheet ---------- */
  function mentorAlerts(mentors, clock) { return mentors.filter(function (m) { return m.status === 'pending' && toMin(clock) >= toMin(m.start) + 10; }); }
  function buildRunSheet(c) {
    var T = [], now = c.now;
    function add(key, pri, title, detail, source, view, extra) { T.push({ key: key, pri: pri, title: title, detail: detail, source: source, view: view, extra: extra || null, done: !!c.done[key] }); }
    c.mentors.forEach(function (m) {
      if (m.status === 'pending' && toMin(c.clock) >= toMin(m.start) + 10) add('mentor:' + m.id, 1, 'Call ' + m.name + ', not checked in', (toMin(c.clock) - toMin(m.start)) + ' minutes after the ' + fmtT(m.start) + ' class for Batch ' + m.batch, 'Mentors', 'mentors');
      if (m.status === 'absent') add('cover:' + m.id, 1, 'Arrange cover for ' + m.name + '\'s class', 'Batch ' + m.batch + ' at ' + fmtT(m.start) + '. Offer a substitute or a makeup session.', 'Mentors', 'mentors');
    });
    c.tickets.forEach(function (t) {
      if (t.status === 'Resolved') return;
      var age = ageHours(t, now), sla = SLA[t.pri];
      if (age > sla) add('ticket:' + t.id, 1, 'Resolve or escalate ' + t.id + ': ' + t.cat, 'Open for ' + fmtAge(age) + ', ' + fmtAge(age - sla) + ' past its ' + sla + ' hour limit. Owner: ' + t.owner + '.', 'Tickets', 'tickets', { ticket: t.id });
      else if (age >= 0.75 * sla) add('ticket:' + t.id, 2, 'Check ' + t.id + ' before it breaches', 'Due in ' + fmtAge(sla - age) + '. Owner: ' + t.owner + '.', 'Tickets', 'tickets', { ticket: t.id });
      else if (t.pri === 'P1' && t.status === 'Open') add('ticket:' + t.id, 1, 'Start work on ' + t.id + ': ' + t.cat, 'Urgent and not started. Owner: ' + t.owner + '.', 'Tickets', 'tickets', { ticket: t.id });
    });
    var calls = 0, nudge = 0, more = [];
    c.students.slice().sort(function (a, b) { return riskScore(b) - riskScore(a); }).forEach(function (s) {
      var st = nextStep(s, c.outcomes[s.roll], now);
      if (st.key === 'nudge') { nudge++; return; }
      if (st.key === 'call' || st.key === 'followup' || st.key === 'escalate') {
        if (calls < 5) { calls++; add((st.key === 'call' ? 'risk:' : st.key === 'followup' ? 'fu:' : 'esc:') + s.roll, st.key === 'escalate' ? 1 : 2, (st.key === 'escalate' ? 'Escalate ' : st.key === 'followup' ? 'Follow up with ' : 'Call ') + s.name, reasons(s).join(', ') + '. Risk score ' + riskScore(s) + '.', 'Early warning', 'early-warning', { roll: s.roll }); }
        else more.push(s);
      }
    });
    if (more.length) add('risk:more', 2, more.length + ' more students need a call', 'Open the early warning list and work down by risk score.', 'Early warning', 'early-warning');
    if (nudge) add('nudge:all', 3, 'Send a first nudge to ' + nudge + ' students', 'Use the "We missed you" template in Message Studio.', 'Message Studio', 'message-studio');
    if (c.gate) {
      if (c.gate.step === 'blocked') add('gate:block', 2, 'Fix ' + c.gate.errors + ' errors in the ' + c.gate.test + ' result sheet', 'Results cannot be released until the checker passes.', 'Test guardian', 'test-guardian');
      else if (c.gate.step === 'needs-review') add('gate:review', 2, 'Get a second reviewer to sign off ' + c.gate.test + ' results', 'The checker passed. A different person must confirm before release.', 'Test guardian', 'test-guardian');
      else if (c.gate.step === 'approved') add('gate:release', 2, 'Release ' + c.gate.test + ' results', 'Signed off by ' + c.gate.reviewer + '. Ready to release.', 'Test guardian', 'test-guardian');
    }
    if (c.regIssues > 0) add('reg:issues', 2, 'Resolve ' + c.regIssues + ' registration issues', 'Duplicates, invalid contacts or full batches are blocking batch assignment.', 'Registrations', 'registrations');
    COLLEGES.forEach(function (col) { if (!c.partnerSent[col]) { var st = partnerStats(col, c); add('partner:' + col, 3, 'Send this week\'s update to ' + col, st.n + ' students, ' + st.flagged.length + ' needing support.', 'Partner reports', 'partner-reports', { college: col }); } });
    (c.manual || []).forEach(function (m) { add('manual:' + m.id, m.pri, m.title, 'Added by you', 'Your task', 'today'); });
    T.sort(function (a, b) { return a.pri - b.pri || (a.title < b.title ? -1 : 1); });
    return T;
  }
  function handoverNote(c, tasks, notes) {
    var open = tasks.filter(function (t) { return !t.done; }), done = tasks.filter(function (t) { return t.done; });
    var tk = c.tickets.filter(function (t) { return t.status !== 'Resolved'; }), br = tk.filter(function (t) { return isBreach(t, c.now); });
    var L = ['END OF DAY HANDOVER, ' + fmtDate(c.now, { weekday: 'long', day: 'numeric', month: 'long' }), ''];
    L.push('Done today (' + done.length + ')'); L.push.apply(L, done.length ? done.map(function (t) { return '- ' + t.title; }) : ['- Nothing marked done yet']); L.push('');
    L.push('Still open (' + open.length + ')'); L.push.apply(L, open.length ? open.slice(0, 10).map(function (t) { return '- [P' + t.pri + '] ' + t.title; }) : ['- Nothing open']); if (open.length > 10) L.push('- and ' + (open.length - 10) + ' more'); L.push('');
    L.push('Tickets: ' + tk.length + ' open, ' + br.length + ' past SLA' + (br.length ? ' (' + br.map(function (t) { return t.id; }).join(', ') + ')' : '') + '.');
    var al = mentorAlerts(c.mentors, c.clock); L.push('Mentors: ' + (al.length ? al.map(function (m) { return m.name; }).join(', ') + ' have not checked in.' : 'all checked in for classes that have started.'));
    L.push('Students: ' + c.students.filter(function (s) { return warnStatus(s) === 'Confirmed'; }).length + ' confirmed at risk, ' + c.students.filter(function (s) { return warnStatus(s) === 'Watch'; }).length + ' on watch.');
    if (c.gate) L.push('Results: ' + c.gate.test + ' is ' + ({ blocked: 'blocked by checker errors', 'needs-review': 'waiting for a second reviewer', approved: 'approved and ready to release', released: 'released' }[c.gate.step]) + '.');
    if (notes && notes.trim()) { L.push(''); L.push('Notes for tomorrow'); L.push(notes.trim()); }
    return L.join('\n');
  }

  /* ---------- dashboard and questions ---------- */
  function batchStat(c, b) {
    var g = c.students.filter(function (s) { return s.batch === b; }), ser = batchSeries(c.students, b);
    return { n: g.length, att: avg(g.map(attPct)), t3: avg(g.map(function (s) { return s.tests[2] / TEST_MAX * 100; })), flag: g.filter(function (s) { return warnStatus(s) !== 'Clear'; }).length, open: c.tickets.filter(function (t) { return t.batch === b && t.status !== 'Resolved'; }).length, delta: avg(ser.slice(-6)) - avg(ser.slice(0, 6)) };
  }
  function weeklyReport(c) {
    var S = c.students, all = BATCHES.map(function (b) { return batchSeries(S, b.id); });
    var last = avg(all.map(function (s) { return avg(s.slice(-6)); })), prev = avg(all.map(function (s) { return avg(s.slice(0, 6)); }));
    var d = BATCHES.map(function (b) { return { b: b, d: batchStat(c, b.id).delta }; }).sort(function (a, b) { return a.d - b.d; });
    var t2 = avg(S.map(function (s) { return s.tests[1] / TEST_MAX * 100; })), t3 = avg(S.map(function (s) { return s.tests[2] / TEST_MAX * 100; }));
    var open = c.tickets.filter(function (t) { return t.status !== 'Resolved'; }), br = open.filter(function (t) { return isBreach(t, c.now); }), done = c.tickets.filter(function (t) { return t.status === 'Resolved'; });
    var avgRes = avg(done.map(function (t) { return ageHours(t, c.now); }));
    var conf = S.filter(function (s) { return warnStatus(s) === 'Confirmed'; }).length, watch = S.filter(function (s) { return warnStatus(s) === 'Watch'; }).length;
    var dd = Math.abs(Math.round(last - prev));
    var L = ['WEEKLY OPERATIONS REPORT, week ending ' + fmtDate(c.now, { day: 'numeric', month: 'short', year: 'numeric' }), ''];
    L.push('Headline', 'Attendance across the last 6 classes is ' + Math.round(last) + '%, ' + (last >= prev ? 'up ' : 'down ') + dd + (dd === 1 ? ' point' : ' points') + ' from the 6 classes before.');
    L.push('Biggest drop: Batch ' + d[0].b.id + ' (' + d[0].b.name + ') at ' + Math.round(d[0].d) + ' points. Best trend: Batch ' + d[3].b.id + ' (' + d[3].b.name + ') at ' + (d[3].d >= 0 ? '+' : '') + Math.round(d[3].d) + ' points.', '');
    L.push('Assessments', 'Average score moved from ' + Math.round(t2) + '% (Test 2) to ' + Math.round(t3) + '% (Test 3).', '');
    L.push('Tickets', open.length + ' open, ' + br.length + ' past SLA' + (br.length ? ' (' + br.map(function (t) { return t.id; }).join(', ') + ')' : '') + '. Average resolution time on closed tickets: ' + avgRes.toFixed(1) + ' hours.', '');
    L.push('Students at risk', conf + ' confirmed at risk and ' + watch + ' on watch.', '');
    L.push('Actions for next week', '1. Review class timing and delivery in Batch ' + d[0].b.id + ' with its mentors.', br.length ? '2. Clear the ' + br.length + ' tickets past SLA first, starting with P1.' : '2. Keep ticket response inside SLA.', '3. Call the ' + conf + ' confirmed at-risk students and log outcomes.', '4. Release every result sheet only after the checker and a second reviewer pass.');
    return L.join('\n');
  }
  function summaryForAI(c) {
    var S = c.students;
    return {
      students: S.length,
      batches: BATCHES.map(function (b) { var s = batchStat(c, b.id); return { batch: b.id + ' ' + b.name, students: s.n, attendance_pct: Math.round(s.att), latest_test_avg_pct: Math.round(s.t3), flagged: s.flag, open_tickets: s.open, attendance_trend_pts: Math.round(s.delta) }; }),
      tickets: { open: c.tickets.filter(function (t) { return t.status !== 'Resolved'; }).length, past_sla: c.tickets.filter(function (t) { return isBreach(t, c.now); }).length },
      at_risk: { confirmed: S.filter(function (s) { return warnStatus(s) === 'Confirmed'; }).length, watch: S.filter(function (s) { return warnStatus(s) === 'Watch'; }).length },
      mentors_not_checked_in: mentorAlerts(c.mentors, c.clock).length
    };
  }
  function answerQuestion(q, c) {
    var s = q.toLowerCase(), S = c.students, now = c.now;
    var bs = BATCHES.map(function (b) { return { b: b, s: batchStat(c, b.id) }; });
    if (/college|university|partner/.test(s)) { var cs = COLLEGES.map(function (n) { return partnerStats(n, c); }).sort(function (a, b) { return a.att - b.att; }); return 'Lowest attendance by college is <b>' + esc(cs[0].college) + '</b> at ' + Math.round(cs[0].att) + '%, with ' + cs[0].flagged.length + ' students needing support. Highest is ' + esc(cs[cs.length - 1].college) + ' at ' + Math.round(cs[cs.length - 1].att) + '%.'; }
    if (/attendance/.test(s)) { var hiw = /(high|best|top|most)/.test(s); var o = bs.slice().sort(function (a, b) { return hiw ? b.s.att - a.s.att : a.s.att - b.s.att; }); return (hiw ? 'Highest' : 'Lowest') + ' attendance is <b>Batch ' + o[0].b.id + ' (' + esc(o[0].b.name) + ')</b> at ' + Math.round(o[0].s.att) + '%. Next is Batch ' + o[1].b.id + ' at ' + Math.round(o[1].s.att) + '%.'; }
    if (/(top|best|highest).*(scor|mark)|top scorer|toppers?|rank/.test(s)) { var t = S.slice().sort(function (a, b) { return avg(b.tests) - avg(a.tests); }).slice(0, 3); return 'Top 3 by average test marks: ' + t.map(function (x) { return '<b>' + esc(x.name) + '</b> (Batch ' + x.batch + ', ' + avg(x.tests).toFixed(1) + '/' + TEST_MAX + ')'; }).join(', ') + '.'; }
    if (/(low|worst).*(scor|mark|test)/.test(s)) { var o2 = bs.slice().sort(function (a, b) { return a.s.t3 - b.s.t3; }); return 'Lowest Test 3 average is <b>Batch ' + o2[0].b.id + ' (' + esc(o2[0].b.name) + ')</b> at ' + Math.round(o2[0].s.t3) + '%.'; }
    if (/mentor/.test(s) && /ticket/.test(s)) { var cn = {}; c.tickets.filter(function (t) { return t.status !== 'Resolved' && t.mentor; }).forEach(function (t) { cn[t.mentor] = (cn[t.mentor] || 0) + 1; }); var k = Object.keys(cn).sort(function (a, b) { return cn[b] - cn[a]; }); return k.length ? '<b>' + esc(k[0]) + '</b> has the most open tickets (' + cn[k[0]] + '). ' + (k[1] ? 'Next: ' + esc(k[1]) + ' (' + cn[k[1]] + ').' : '') : 'No open ticket is linked to a mentor.'; }
    if (/(not|haven.?t).*(check|mark)|late|absent|no check/.test(s) && /mentor/.test(s)) { var al = mentorAlerts(c.mentors, c.clock); return al.length ? 'Not checked in at ' + fmtT(c.clock) + ': <b>' + al.map(function (m) { return esc(m.name); }).join(', ') + '</b>.' : 'Every mentor whose class has started has checked in.'; }
    if (/risk|drop ?out|call list|at-risk|watch/.test(s)) { var cf = S.filter(function (x) { return warnStatus(x) === 'Confirmed'; }).sort(function (a, b) { return riskScore(b) - riskScore(a); }); return '<b>' + cf.length + ' students</b> are confirmed at risk and <b>' + S.filter(function (x) { return warnStatus(x) === 'Watch'; }).length + '</b> are on watch. Highest risk scores: ' + cf.slice(0, 3).map(function (x) { return esc(x.name) + ' (' + riskScore(x) + ')'; }).join(', ') + '.'; }
    if (/sla|overdue|past|breach/.test(s)) { var b = c.tickets.filter(function (t) { return isBreach(t, now); }); return b.length ? '<b>' + b.length + ' tickets</b> are past SLA: ' + b.map(function (t) { return t.id + ' (' + esc(t.cat) + ', ' + fmtAge(ageHours(t, now)) + ' old)'; }).join(', ') + '.' : 'No ticket is past SLA.'; }
    if (/ticket|issue/.test(s)) { var o3 = c.tickets.filter(function (t) { return t.status !== 'Resolved'; }); return '<b>' + o3.length + ' tickets</b> are open, ' + c.tickets.filter(function (t) { return isBreach(t, now); }).length + ' of them past SLA.'; }
    return null;
  }

  /* ---------- feedback ---------- */
  var THEMES = [
    { n: 'Audio and video', re: /\b(audio|video|sound|mic|lag\w*|blurr\w*|buffer\w*|screen share)\b/i, fix: 'Run a 5-minute audio and video check before each class and keep a backup meeting link ready.' },
    { n: 'Pace and depth', re: /\b(pace|fast|slow\w*|rush\w*|beginners?)\b/i, fix: 'Add a short recap at the start and split heavy topics across two sessions.' },
    { n: 'Mentor quality', re: /\b(mentors?|explain\w*|patient|teach\w*)\b/i, fix: 'Keep a substitute mentor roster and tell students at least 2 hours before a mentor change.' },
    { n: 'Content and practice', re: /\b(content|syllabus|projects?|practical|examples?|assignments?|practice|topics?)\b/i, fix: 'Add a weekly practice set with solutions for each module.' },
    { n: 'Tests and results', re: /\b(tests?|exam|marks|results?|quiz)\b/i, fix: 'Run the result error check before release and announce schedule changes 48 hours ahead.' },
    { n: 'Timing and schedule', re: /\b(timing|schedule[d]?|reschedul\w*|evening|hostel|8 pm)\b/i, fix: 'Fix a weekly timetable, avoid late slots, and confirm any change in the batch group.' },
    { n: 'Support response', re: /\b(support|reply|replied|response|certificate|resolved)\b/i, fix: 'Reply to every ticket within its SLA and send a status update when a ticket crosses it.' },
    { n: 'Recordings and doubts', re: /\b(recordings?|doubts?|notes)\b/i, fix: 'Upload recordings within 2 hours of class and schedule a weekly doubt session.' }
  ];
  function sentimentOf(c) {
    var pos = (c.match(/\b(great|good|loved|excellent|helpful|thanks|thank|perfect|quick\w*|useful|well|patient|clear\w*)\b/gi) || []).length;
    var neg = (c.match(/\b(break\w*|broken|hard|too|late|delay\w*|wrong|absent|lag\w*|blurr\w*|slow\w*|rush\w*|frustrat\w*|again|unresolved|without|not|poor|bad|confus\w*|need)\b/gi) || []).length;
    var s = pos - neg; return s >= 1 ? 'Positive' : s <= -1 ? 'Negative' : 'Neutral';
  }
  function analyzeFeedback(txt) {
    var cs = String(txt).split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    var items = cs.map(function (c) { return { text: c, sent: sentimentOf(c) }; });
    var split = { Positive: 0, Neutral: 0, Negative: 0 }; items.forEach(function (i) { split[i.sent]++; });
    var themes = THEMES.map(function (t) {
      var m = items.filter(function (i) { return t.re.test(i.text); }), ng = m.filter(function (i) { return i.sent === 'Negative'; });
      return { n: t.n, fix: t.fix, count: m.length, neg: ng.length, quote: ng.length ? ng[0].text : (m[0] ? m[0].text : '') };
    }).filter(function (t) { return t.count > 0; }).sort(function (a, b) { return b.neg - a.neg || b.count - a.count; });
    return { total: items.length, split: split, themes: themes };
  }
  var SAMPLE_FEEDBACK = [
    'Mentor explains concepts really well, doubts get cleared quickly.', 'Audio keeps breaking in the evening class, very hard to follow.', 'The pace is too fast for beginners, please slow down on recursion.',
    'Test 2 result was delayed and marks looked wrong for some of us.', 'Great practical projects, loved the examples.', 'Class timing at 8 PM is too late for hostel students.',
    'Support team took two days to reply to my certificate query.', 'Recordings are uploaded late, sometimes the next day.', 'Content is good but we need more assignments and practice questions.',
    'Video lags a lot and screen share is blurry.', 'Mentor was absent twice this week without notice.', 'Thanks for the quick help with the link issue, resolved in 10 minutes.',
    'Pace is perfect, mentor is helpful and patient.', 'Too many topics rushed in one session.', 'The test schedule changed without informing us, very frustrating.',
    'Syllabus coverage is good and the doubt sessions are useful.', 'Audio issue again today, mentor mic was muted for ten minutes.', 'Class timing keeps getting rescheduled, hard to plan.',
    'Support reply was slow and the issue is still not resolved.', 'Excellent content and helpful mentor, thank you.'
  ].join('\n');

  /* ---------- seed state ---------- */
  function seedState(now) {
    var students = buildStudents();
    var out = {};
    var conf = students.filter(function (s) { return warnStatus(s) === 'Confirmed'; }).sort(function (a, b) { return riskScore(b) - riskScore(a); });
    if (conf[0]) out[conf[0].roll] = { status: 'Not reached', at: now - 50 * H, attempts: 1, note: 'Phone switched off' };
    if (conf[1]) out[conf[1].roll] = { status: 'Call back later', at: now - 20 * H, attempts: 1, note: 'Asked to call after 6 PM' };
    if (conf[2]) out[conf[2].roll] = { status: 'Reached, will rejoin', at: now - 30 * H, attempts: 1, note: 'Was unwell, will join tonight' };
    return {
      savedAt: now, tickets: seedTickets(now), mentors: clone(MENTORS), clock: '18:45', outcomes: out, done: {}, manual: [], notes: '',
      release: { test: 'Test 2', preparer: 'You', reviewer: '', checks: { rows: false, max: false, roster: false }, approval: null, released: null, log: [] },
      sent: [], partnerSent: {}, ai: { reportPolished: '' },
      f: { 'gd-in': sampleSheet(students), 'gd-max': '50', 'fb-in': SAMPLE_FEEDBACK, 'rg-in': sampleRegistrations(students), 'tk-by': '', 'tk-text': '', 'tk-role': 'Student', 'tk-batch': 'A', 'ask-in': '', 'tpl-body': TEMPLATES[0].body }
    };
  }

  return {
    H: H, CLASSES: CLASSES, TEST_MAX: TEST_MAX, SLA: SLA, OWNERS: OWNERS, BATCHES: BATCHES, COLLEGES: COLLEGES, MENTORS: MENTORS, TEMPLATES: TEMPLATES, THEMES: THEMES, CATEGORY_NAMES: CATEGORY_NAMES, OUTCOMES: OUTCOMES,
    sum: sum, avg: avg, esc: esc, toMin: toMin, fmtT: fmtT, fmtAge: fmtAge, fmtDate: fmtDate, fmtDT: fmtDT, batchOf: batchOf, bname: bname, clone: clone, fnv: fnv, norm: norm, titleCase: titleCase,
    buildStudents: buildStudents, attPct: attPct, testPct: testPct, consec: consec, riskAt: riskAt, riskScore: riskScore, riskLevel: riskLevel, isFlagged: isFlagged, warnStatus: warnStatus, trendOf: trendOf, reasons: reasons, batchSeries: batchSeries, followUpDue: followUpDue, nextStep: nextStep,
    triage: triage, draftReply: draftReply, ownerFor: ownerFor, ageHours: ageHours, isBreach: isBreach, addEvent: addEvent, seedTickets: seedTickets,
    parseTable: parseTable, runChecks: runChecks, sampleSheet: sampleSheet, cleanSheet: cleanSheet, sheetFingerprint: sheetFingerprint, gateStatus: gateStatus, canApprove: canApprove,
    sampleRegistrations: sampleRegistrations, checkRegistrations: checkRegistrations, registrationsCsv: registrationsCsv,
    renderTemplate: renderTemplate, audience: audience, audienceOptions: audienceOptions, tomorrow: tomorrow,
    partnerStats: partnerStats, partnerNarrative: partnerNarrative, partnerEmail: partnerEmail, partnerCsv: partnerCsv,
    mentorAlerts: mentorAlerts, buildRunSheet: buildRunSheet, handoverNote: handoverNote, batchStat: batchStat, weeklyReport: weeklyReport, summaryForAI: summaryForAI, answerQuestion: answerQuestion,
    analyzeFeedback: analyzeFeedback, SAMPLE_FEEDBACK: SAMPLE_FEEDBACK, seedState: seedState
  };
});
