# 🛡️ Data Broker Removal

A self-hosted dashboard for tracking and managing opt-out requests across data
brokers (the companies that collect and sell your name, address, phone, and
relatives). It comes seeded with **50+ major data brokers** and personalised
**CCPA / GDPR deletion-request templates** built from a single config file.

> **Status: Phase 1.** This release is a *manual tracker* — it gives you the
> broker list, the opt-out links, ready-to-send removal emails, and a dashboard
> to record your progress. The automated form-filling, email monitoring, and
> scheduling come in Phases 2 and 3.

Everything you need to personalise lives in **one file: `config.yaml`**. To hand
this off to someone else, copy the folder, have them edit `config.yaml`, and run
one command. No code changes required.

---

## Table of contents
1. [What you need](#what-you-need)
2. [Step 1 — Install Docker](#step-1--install-docker)
3. [Step 2 — Edit `config.yaml`](#step-2--edit-configyaml)
4. [Step 3 — Run it](#step-3--run-it)
5. [Using the dashboard](#using-the-dashboard)
6. [Privacy & safety notes](#privacy--safety-notes)
7. [Running without Docker (developers)](#running-without-docker-developers)
8. [Project layout](#project-layout)
9. [What's in each phase](#whats-in-each-phase)
10. [FAQ / troubleshooting](#faq--troubleshooting)

---

## What you need
- A computer running **Windows, macOS, or Linux**.
- About **15 minutes**.
- (Recommended) A **brand-new email address** used only for these removals — a
  free Gmail or Proton account is perfect. Verification links will go there.

You do **not** need to know how to code.

---

## Step 1 — Install Docker

Docker is a free program that runs this app in a self-contained box so you don't
have to install Node, databases, or anything else by hand.

- **Windows / macOS:** Download **Docker Desktop** from
  <https://www.docker.com/products/docker-desktop/> and install it like any
  other app. Launch it once so it's running (you'll see a whale icon).
- **Linux:** Install **Docker Engine** and the **Compose plugin** — see
  <https://docs.docker.com/engine/install/>.

To confirm it works, open a terminal (on Windows use **PowerShell**) and run:

```bash
docker --version
```

If you see a version number, you're ready.

---

## Step 2 — Edit `config.yaml`

This is the **only** file you edit. It holds the personal information the app
uses to find and remove your listings.

1. In the project folder you'll see `config.yaml`. Open it in any text editor
   (Notepad, TextEdit, VS Code — anything).
2. Replace the example values with **your** information. Each field is explained
   with a comment. The most important ones:
   - `full_name` — your full legal name.
   - `aliases` — maiden names, nicknames, common misspellings.
   - `current_address` and `past_addresses` — brokers index by address.
   - `email_addresses` and `phone_numbers`.
   - `removal_email` — the dedicated inbox you created (optional for Phase 1).
3. Save the file.

> 💡 A reference copy with full documentation lives in `config.example.yaml`.
> If you ever want to start over, copy it back over `config.yaml`.

You can leave `twocaptcha_key`, `removal_email_password`, and the proxy settings
**blank** — they're only used by the later automated phases.

---

## Step 3 — Run it

Open a terminal **in the project folder** and run:

```bash
docker compose up --build
```

The first run downloads and builds everything (a few minutes). When it's ready
you'll see the backend and frontend start up. Then open your browser to:

### 👉 http://localhost:8080

To stop the app, press `Ctrl+C` in the terminal (or run `docker compose down`).
To run it in the background, use `docker compose up --build -d`.

Your progress is saved on your own computer in `data/db/`, so it survives
restarts.

---

## Using the dashboard

| Tab | What it does |
|-----|--------------|
| **Overview** | At-a-glance counts: contacted, confirmed, pending, manual action needed. |
| **Broker List** | Every broker with its opt-out link, difficulty, and status. Click **Update** to record progress. |
| **Manual Queue** | Brokers that require a photo ID or phone call, with instructions. |
| **Email Templates** | Personalised CCPA/GDPR/generic deletion emails — copy & send. |
| **My Profile** | A read-only view of your `config.yaml`. Click **Reload** after editing the file. |
| **Activity Log** | A full history of every status change. |

**A typical workflow for one broker:**
1. In **Broker List**, click the broker name to open its opt-out page.
2. Search for yourself, follow their removal steps (for email-method brokers,
   grab a message from the **Email Templates** tab).
3. Back in the dashboard, click **Update** and set the status to **Submitted**.
4. When the broker confirms removal, set it to **Confirmed**. The app
   automatically schedules a re-check based on how often that broker re-lists
   people.

Status meanings: `pending → submitted → verified → confirmed`, plus
`reappeared` (they re-listed you) and `manual action needed` (needs your ID).

---

## Privacy & safety notes
- **Your data never leaves your computer** except when *you* submit it to a
  broker's own website. There is no external server.
- `config.yaml` contains sensitive personal info. If you put this project under
  version control (git), it is committed by default so the folder stays
  portable — **remove it from any public repository** or add it to
  `.gitignore` first.
- When a broker demands a **government ID**, redact everything except your name
  and photo before uploading.
- Use a **dedicated email** for removals so verification messages stay separate
  from your real inbox.

---

## Keeping the broker list healthy

Broker sites move and shut down. To check that every opt-out and search link
still works, open the **Overview** tab and click **Check broker links** — the
results appear in a sortable table (errors and warnings float to the top).

- `error` — dead link (404/410/5xx), timeout, or DNS failure. Needs fixing in
  `data/brokers.json`.
- `warning` — a `403`/`429` (the site likely blocks bots but still works), or a
  redirect to a different domain (possible restructure). Worth a manual look.
- `ok` — reachable.

You can also run it from the command line, which writes
`data/link-check-report.json` and exits non-zero if any hard errors are found:

```bash
cd backend
npm run check-links
```

---

## Running without Docker (developers)

You need Node.js 20+.

```bash
# Terminal 1 — backend (http://localhost:4000)
cd backend
npm install
npm start

# Terminal 2 — frontend dev server (http://localhost:5173)
cd frontend
npm install
npm run dev
```

The backend reads `../config.yaml` and `../data/brokers.json` by default; the
Vite dev server proxies `/api` to the backend automatically. Paths can be
overridden with the `CONFIG_PATH`, `BROKERS_PATH`, and `DB_PATH` environment
variables.

---

## Project layout

```
.
├── config.yaml             # 👈 YOU edit this (your personal info)
├── config.example.yaml     # Documented reference copy
├── docker-compose.yml      # Runs everything with one command
├── data/
│   ├── brokers.json        # Seed database of 50+ brokers
│   └── db/                 # SQLite database (created at runtime)
├── backend/                # Node + Express API, SQLite, template generator
│   └── src/
│       ├── config.js       # Loads & validates config.yaml
│       ├── db.js           # SQLite schema + broker seeding
│       ├── templates.js    # CCPA / GDPR / generic generator
│       └── routes/         # REST API
└── frontend/               # React + Tailwind dashboard
    └── src/
```

---

## What's in each phase

**Phase 1 (this release):**
- ✅ Broker database seeded with 50+ brokers
- ✅ `config.yaml` loading + validation
- ✅ CCPA / GDPR / generic template generator
- ✅ React dashboard with manual status tracking
- ✅ SQLite database (`submissions` + `status_log`)
- ✅ One-command Docker setup

**Phase 2 (planned):** Playwright automation for the ~20 easiest brokers, IMAP
email monitoring for verification links, scheduler skeleton.

**Phase 3 (planned):** 2captcha integration, stealth tuning, the remaining
broker scripts, and the full automatic re-submission loop.

---

## FAQ / troubleshooting

**The dashboard shows a yellow warning banner.**
You're still using the example data, or a required field is missing. Edit
`config.yaml`, then open **My Profile** and click **Reload config.yaml**.

**Port 8080 is already in use.**
Edit `docker-compose.yml` and change `"8080:80"` to e.g. `"9090:80"`, then open
`http://localhost:9090`.

**I edited `config.yaml` but the dashboard didn't change.**
Click **Reload config.yaml** on the My Profile tab (no restart needed).

**Is this legal / will it work?**
Opting out is your right under laws like the CCPA and GDPR. Some brokers comply
quickly; others are slow or re-list you later — which is exactly why this tool
tracks recheck dates. It automates the bookkeeping, not any guarantees.

**How do I reset everything?**
Stop the app and delete the `data/db/` folder. The broker list re-seeds on next
start; your `config.yaml` is untouched.
