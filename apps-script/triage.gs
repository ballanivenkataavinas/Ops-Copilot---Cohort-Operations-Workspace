// CipherOps Copilot: AI ticket triage for Google Sheets + Google Forms (the production path for the web prototype).
//
// Setup
// 1. Create a Google Form for issues with a question titled exactly "Issue" (plus Name, Role, Batch if you like).
//    Link it to a Sheet. In that Sheet open Extensions > Apps Script and paste this file.
// 2. Get a free key from Google AI Studio.
// 3. In Apps Script: Project Settings > Script properties > add GEMINI_KEY. Never put the key in a sheet or in code.
// 4. Triggers > Add trigger > onFormSubmit > From spreadsheet > On form submit.
//
// Privacy: the free Gemini API may use prompts to improve Google products and may be read by human reviewers.
// Use dummy data while testing. For real student data, get approval and use an organisation-approved setup.
// A person should review every draft reply before it is sent.

const MODEL = 'gemini-2.5-flash'; // check Google AI Studio for the current free model name
const CATEGORIES = ['Mentor absent or delayed', 'Test or marks', 'Class link or access', 'Certificate or documents', 'Fees or payment', 'Content or doubts', 'General query'];
const OWNERS = ['Mentor Coordinator', 'Tech Support', 'Assessment Lead', 'Admin Desk', 'Finance Desk', 'Content Team', 'Ops Desk'];

function scrub(text) {
  return String(text)
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]')
    .replace(/(?:\+?91[\s-]?)?0?[6-9]\d{4}[\s-]?\d{5}\b/g, '[phone]');
}

function triageTicket(text) {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_KEY');
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent';
  const prompt = 'You are an operations assistant at an EdTech company. Classify this support ticket. Return JSON with keys ' +
    'category (one of: ' + CATEGORIES.join(' | ') + '), priority (P1 live class or test blocked right now, P2 needs action today, P3 can wait a day), ' +
    'sentiment (Positive | Neutral | Negative), owner (one of: ' + OWNERS.join(' | ') + '), and reply (a polite draft of at most 60 words ' +
    'that starts with "Hi {first}," and does not promise refunds or dates).\n\nTicket: ' + scrub(text);
  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-goog-api-key': key },
    payload: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
    }),
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) throw new Error('Gemini error ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200));
  const body = JSON.parse(res.getContentText());
  return JSON.parse(body.candidates[0].content.parts[0].text);
}

// Trigger: runs on each form submission and writes the suggestion next to the response (columns F to I).
// The sheet holds a suggestion only. Someone on the team confirms it before acting.
function onFormSubmit(e) {
  const sheet = e.range.getSheet();
  const row = e.range.getRow();
  const text = e.namedValues['Issue'][0];
  let t;
  try { t = triageTicket(text); }
  catch (err) { sheet.getRange(row, 6).setValue('AI triage failed: ' + err.message); return; }
  const category = CATEGORIES.indexOf(t.category) >= 0 ? t.category : 'General query';
  const owner = OWNERS.indexOf(t.owner) >= 0 ? t.owner : 'Ops Desk';
  const priority = /^P[123]$/.test(t.priority) ? t.priority : 'P2';
  sheet.getRange(row, 6, 1, 4).setValues([[category, priority, owner, t.reply || '']]);
}
