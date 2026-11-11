# CipherOps Copilot

An operations workspace for running cohort-based programs, built as a portfolio project for an Operations Associate role. It is an independent project, not a CipherSchools product.

**Every student, mentor and ticket in it is invented.** There is no real personal data in this project.

- `index.html` is the app (13 screens).
- `case-study.html` is the seven-step write-up: the problems found, the research behind them, and what was built.

## What is inside

| Screen | What it does |
|---|---|
| Today | One prioritised task list built from live alerts in every module, your own tasks, and an end-of-day handover note |
| Overview | Batch scorecard, attendance chart, weekly report for leadership |
| Registrations | Checks form responses for duplicates, bad contacts and students already enrolled, tidies names, assigns batches by free seats, waitlists overflow |
| Tickets | Triage into category, priority and owner, SLA timers, escalation, reassignment, and a handover log that travels with each ticket |
| Test guardian | Result-sheet error checker plus a release gate: a different reviewer must sign off, and any edit cancels the sign-off |
| Early warning | Watch, Confirmed, Follow-up and Escalate stages, a two-classes-in-a-row rule, 48-hour follow-ups, call outcome log, call scripts |
| Mentors | Check-in commands, 10-minute late alert, daily update message |
| Message Studio | Templates with placeholders, audience picker, preview, copy, CSV download, send log |
| Partner reports | One-page update per university coordinator, with a student list and email draft |
| Feedback | Themes, tone and a fix for each theme |
| Ask your data | Plain-English questions answered from the live data |
| Playbook | Prompt library and standard operating procedures |
| Settings | Optional Gemini key, privacy options, demo clock, reset |

## Run it

No build step. Open `index.html` in a browser. Your work is saved in that browser only.

## Put it live on GitHub Pages

1. Create a new repository on GitHub, for example `cipherops-copilot`.
2. In this folder run:

   ```bash
   git init
   git add .
   git commit -m "Add CipherOps Copilot"
   git branch -M main
   git remote add origin https://github.com/<your-username>/cipherops-copilot.git
   git push -u origin main
   ```

3. In the repository open **Settings, Pages**. Under **Build and deployment** choose **Deploy from a branch**, then **main** and **/ (root)**, and save.
4. After a minute the site is live at `https://<your-username>.github.io/cipherops-copilot/`.

You can also drag the files into a new repository using **Add file, Upload files**, then do step 3.

## Make it yours

Open `case-study.html` and edit the block that starts with `var PROFILE`:

- `name`: your name, shown in step 1.
- `manualCheckMinutes`: time yourself checking the messy sample sheet by hand (Test guardian, "Load messy sample"), then enter the minutes. A line comparing it with the tool appears in step 6. Leave it `null` to hide the line.

Keep the claims on that page true. It says what was measured and what was not.

## Turn on the AI features (optional)

Every feature works without AI, using plain rules. To add Gemini:

1. Create a free key in Google AI Studio.
2. Open **Settings**, paste the key, choose **Save**, then **Test connection**.
3. If the model name is rejected, choose **Find a working model**. Free-tier model names change, so this picks one your key can use.

With a key, these get an AI option: ticket triage and reply drafts, message rewrites, feedback analysis, free-form questions, call scripts, the weekly report and partner updates.

**How the key is handled:** it stays in your browser (this tab only, unless you tick "Remember on this device"). It is never in the files, so it cannot end up in your repository. Do not put a key in the code.

**Privacy:** the free Gemini API terms say prompts and replies can be used to improve Google products and may be read by human reviewers, and ask you not to send sensitive or personal information (see <https://ai.google.dev/terms>). This app removes emails, phone numbers, roll numbers and known names before sending, sends only totals for questions, and keeps student names on your device for partner emails. That lowers the risk but does not remove it. Use dummy data for demos. For real student data, get permission and use an organisation-approved setup.

**What was and was not verified:** the Gemini flows were tested against a mock of the API, which checks exactly what is sent and how replies are handled. They have not been run against the live service in this build, so test with your own key. If your browser or network blocks the call, use the Google Sheets and Apps Script path below.

## Google Sheets and Apps Script path

`apps-script/triage.gs` is the production-style version of ticket triage: a Google Form feeds a Sheet, and Apps Script asks Gemini for a category, priority, owner and draft reply. The key is a script property, sent in a header. The sheet holds a suggestion that a person confirms.

## Tests

```bash
npm install
npx playwright install chromium   # only if Chromium is not installed yet
npm test
```

`tests/e2e.js` starts a local server, opens the site in headless Chrome, clicks through every screen and workflow, and checks what is sent to the (mocked) Gemini API. `node tests/smoke.js` prints the output of the logic module.

## How it is built

Plain HTML, CSS and JavaScript. No server, no framework, no build.

- `js/data.js`: data and logic (triage, checks, risk, release gate, registrations, templates, reports). No DOM, so it can be tested alone.
- `js/ai.js`: optional Gemini layer with redaction and rule-based fallback.
- `js/core.js`, `js/views-a.js`, `js/views-b.js`: state, routing and screens.
- `css/app.css`: styles, with light and dark themes.

Rules you may want to change are at the top of `js/data.js`: batch list and seats, SLA hours (`SLA`), ticket categories (`CATS`), the risk score (`riskAt`), the confirmed-at-risk rule (`warnStatus`) and message templates (`TEMPLATES`).

## Research behind the features

The case study links every source. In short: results are checked by a second person because spreadsheet research finds individual reviewers miss many errors; early warnings need several days of evidence to avoid false alarms; tickets need priority, an owner and preserved context; and repeated writing should be templated. Figures are quoted from those pages as read. Check the originals before reusing them.
