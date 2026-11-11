/* CipherOps Copilot: optional Gemini layer. Every feature works without it (rules). With a key it calls the Gemini API straight from the browser.
   The key is never written to the page or the repo. It lives in sessionStorage (this tab) or localStorage (only if you tick "Remember on this device"). */
(function (root) {
  'use strict';
  var BASE = 'https://generativelanguage.googleapis.com/v1beta/';
  var CFG = 'cipherops.ai.cfg', KEYN = 'cipherops.ai.key';
  var AI = { key: '', model: 'gemini-2.5-flash', remember: false, redact: true, names: [], calls: 0, lastError: '' };

  function get(store, k) { try { return store.getItem(k); } catch (e) { return null; } }
  function set(store, k, v) { try { store.setItem(k, v); } catch (e) { /* storage blocked */ } }
  function del(store, k) { try { store.removeItem(k); } catch (e) { /* ignore */ } }

  AI.load = function () {
    var c = null;
    try { c = JSON.parse(get(localStorage, CFG) || 'null'); } catch (e) { c = null; }
    if (c) { if (c.model) AI.model = c.model; if (typeof c.redact === 'boolean') AI.redact = c.redact; AI.remember = !!c.remember; }
    AI.key = get(sessionStorage, KEYN) || get(localStorage, KEYN) || '';
  };
  AI.save = function () {
    set(localStorage, CFG, JSON.stringify({ model: AI.model, redact: AI.redact, remember: AI.remember }));
    del(sessionStorage, KEYN); del(localStorage, KEYN);
    if (AI.key) set(AI.remember ? localStorage : sessionStorage, KEYN, AI.key);
  };
  AI.clear = function () { AI.key = ''; del(sessionStorage, KEYN); del(localStorage, KEYN); };
  AI.enabled = function () { return !!AI.key; };

  /* Remove personal details before anything leaves the browser. Names can only be removed when they are in the known list. */
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  /* `extra` holds names typed in the current form (for example the person who raised a ticket). Their full name and each word of 4+ letters are removed too. */
  AI.scrub = function (text, extra) {
    var t = String(text == null ? '' : text);
    if (!AI.redact) return t;
    t = t.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]');
    t = t.replace(/(?:\+?91[\s-]?)?0?[6-9]\d{4}[\s-]?\d{5}\b/g, '[phone]');
    t = t.replace(/\bCS26\d{3}\b/g, '[roll]');
    var list = (AI.names || []).slice();
    (extra || []).forEach(function (n) {
      n = String(n || '').trim(); if (!n) return;
      list.push(n); n.split(/\s+/).forEach(function (p) { if (p.length >= 4) list.push(p); });
    });
    list.filter(function (n) { return n && n.length > 3; }).sort(function (a, b) { return b.length - a.length; }).forEach(function (n) {
      t = t.replace(new RegExp(reEsc(n), 'gi'), '[name]');
    });
    return t;
  };

  function AIError(kind, msg) { var e = new Error(msg); e.kind = kind; return e; }
  AI.friendly = function (e) {
    if (!e) return 'Something went wrong.';
    switch (e.kind) {
      case 'nokey': return 'Add a Gemini key in Settings first.';
      case 'network': return 'Could not reach the Gemini API. Check your internet connection or whether a network filter blocks it.';
      case 'badkey': return 'Gemini rejected the key. Check it in Settings.';
      case 'nomodel': return 'That model name was not found. Use "Find a working model" in Settings.';
      case 'rate': return 'Gemini free-tier limit reached. Wait a minute and try again, or use the rule-based result.';
      case 'blocked': return 'Gemini declined to answer this text. The rule-based result is shown instead.';
      case 'format': return 'Gemini replied in an unexpected format. The rule-based result is shown instead.';
      default: return e.message || 'Something went wrong.';
    }
  };

  function request(path, opts) {
    return fetch(BASE + path, opts).catch(function () { throw AIError('network', 'network'); }).then(function (res) {
      if (res.ok) return res.json();
      return res.json().catch(function () { return {}; }).then(function (j) {
        var m = (j && j.error && j.error.message) || ('HTTP ' + res.status), st = res.status;
        if (st === 429) throw AIError('rate', m);
        if (st === 404) throw AIError('nomodel', m);
        if (st === 401 || st === 403 || (st === 400 && /api key/i.test(m))) throw AIError('badkey', m);
        throw AIError('http', m);
      });
    });
  }
  function textOf(j) {
    var c = j && j.candidates && j.candidates[0];
    if (!c || !c.content || !c.content.parts) throw AIError('blocked', 'blocked');
    return c.content.parts.map(function (p) { return p.text || ''; }).join('').trim();
  }
  function parseJson(t) {
    var s = String(t).replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    try { return JSON.parse(s); } catch (e) {
      var a = s.indexOf('{'), b = s.lastIndexOf('}');
      if (a >= 0 && b > a) { try { return JSON.parse(s.slice(a, b + 1)); } catch (e2) { /* fall through */ } }
      throw AIError('format', 'format');
    }
  }
  AI.call = function (prompt, o) {
    o = o || {};
    if (!AI.key) return Promise.reject(AIError('nokey', 'nokey'));
    var body = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: o.temperature == null ? 0.3 : o.temperature } };
    if (o.system) body.systemInstruction = { parts: [{ text: o.system }] };
    if (o.json) body.generationConfig.responseMimeType = 'application/json';
    AI.calls++;
    return request('models/' + encodeURIComponent(AI.model) + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': AI.key }, body: JSON.stringify(body) })
      .then(function (j) { var t = textOf(j); return o.json ? parseJson(t) : t; });
  };
  AI.listModels = function () {
    if (!AI.key) return Promise.reject(AIError('nokey', 'nokey'));
    return request('models?pageSize=200', { method: 'GET', headers: { 'x-goog-api-key': AI.key } }).then(function (j) {
      return (j.models || []).filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0; }).map(function (m) { return String(m.name).replace(/^models\//, ''); });
    });
  };
  AI.pickModel = function (list) {
    var ok = list.filter(function (n) { return /flash/i.test(n) && !/(lite|preview|exp|image|tts|audio|live|vision|8b|thinking)/i.test(n); });
    var pool = ok.length ? ok : list.filter(function (n) { return /flash/i.test(n); });
    if (!pool.length) pool = list;
    pool.sort(function (a, b) { return b.localeCompare(a, undefined, { numeric: true }); });
    return pool[0] || '';
  };
  AI.test = function () { return AI.call('Reply with the single word: ready', { temperature: 0 }).then(function (t) { return t; }); };

  /* ---------- tasks ---------- */
  var SYSTEM = 'You are an operations assistant at an Indian EdTech company that runs live cohort programs for college students. Be concise, polite and factual. Never invent facts, dates, links or numbers that are not given. Write plain text with no markdown.';

  AI.triage = function (text, cats, owners, extraNames) {
    var p = 'Classify this support ticket. Return JSON with keys: category (one of: ' + cats.join(' | ') + '), priority (P1 live class or test blocked right now, P2 needs action today, P3 can wait a day), sentiment (Positive | Neutral | Negative), owner (one of: ' + owners.join(' | ') + '), reply (a polite draft reply of at most 60 words that acknowledges the issue and says who will act; do not promise refunds or dates). The reply must start with "Hi {first}," and end with "Operations Team".\n\nTicket: ' + AI.scrub(text, extraNames);
    return AI.call(p, { system: SYSTEM, json: true, temperature: 0.2 });
  };
  AI.polish = function (text, instruction) {
    return AI.call('Rewrite the text below. ' + instruction + ' Keep every placeholder in curly braces, such as {first}, exactly as written. Do not add facts.\n\nText:\n' + AI.scrub(text), { system: SYSTEM, temperature: 0.4 });
  };
  AI.feedback = function (comments) {
    var p = 'Analyse these student feedback comments. Return JSON with keys: summary (two sentences), tone (object with integer counts positive, neutral, negative), themes (array of up to 8 objects with name, count, negative, quote copied exactly from a comment, fix with one concrete action doable within a week). Order themes by negative count, highest first.\n\nComments:\n' + AI.scrub(comments);
    return AI.call(p, { system: SYSTEM, json: true, temperature: 0.2 });
  };
  AI.ask = function (question, summary) {
    var p = 'Answer the question using only this data summary. If the data does not contain the answer, say so in one sentence. Use at most 60 words.\n\nData summary (JSON):\n' + JSON.stringify(summary) + '\n\nQuestion: ' + AI.scrub(question);
    return AI.call(p, { system: SYSTEM, temperature: 0.1 });
  };
  AI.callScript = function (facts) {
    var p = 'Write a warm 40-second phone opening for an operations executive calling a student who has been missing classes. Open with a question, never blame, offer recordings and a doubt session, and end by asking to confirm the next class. Use the placeholder {first} for the student name and {mentor} for the mentor. Facts: ' + AI.scrub(facts);
    return AI.call(p, { system: SYSTEM, temperature: 0.5 });
  };

  AI.load();
  root.AI = AI;
})(typeof self !== 'undefined' ? self : this);
