# CLAUDE.md

Guidance for Claude Code in this repository. Read the document a change
touches before making it:

* [`docs/page.md`](docs/page.md) — the one shape every exhibit's page has: its
  parts' order, the bars that name them, the stage on a phone;
* [`docs/experiments.md`](docs/experiments.md) — each exhibit: what it is, how
  it is modelled, what checking the models found, the overview and the pick
  of the day;
* [`docs/course.md`](docs/course.md) — the basics, the course's lessons 0–6
  that moved in from Kurvenschmiede: what moved, what was cut, the formula
  rule's second step;
* [`docs/translations.md`](docs/translations.md) — the seven languages, who
  wrote which, what a reviewer should look at;
* [`docs/plan.md`](docs/plan.md) — the decisions this site was set up on;
* [`deploy/README.md`](deploy/README.md) — Cloud Run, the accounts, the domain.

Keep this file short: a rule here is a line or two, and its reasons go in the
document it points to.

## What this is

**Staunlabor** (staunlabor.app): hands-on exhibits, computed. The exhibits,
each a page in one shape (at the exhibit, try it with its examples to work out,
the trick, the mathematical background, how it is computed), and an overview
with the experiment of the day. Free,
open source (code MIT, texts and drawings CC BY 4.0), **no cookies, no
tracking, and no account needed for any exhibit**. A FastAPI backend holds the
exhibits' engine behind a few public routes; a React SPA on `@eifi1/ui-kit`
draws them. The second stage (`docs/plan.md`) adds invitation-only accounts on
a database of its own, server-kit's account layer; no exhibit needs it (the front page's day falls back on its own reckoning).
It began as the "Experiments" area of Kurvenschmiede (`../kurvenschmiede`);
the first lessons of its differential-equations course moved here too, as the
**basics** under `/basics` (`docs/course.md`).

**The museum is the model, never the source.** Many exhibits are *inspired
by* exhibits at the Swiss Science Center Technorama; the site says so in one
line ("many … inspired by"), never "from the Technorama" or "aus dem Technorama", uses no
logo, photo or text of theirs, and every drawing is its own.
`catalogues.test.ts` holds the German credit to it.

## Commands

From the repo root. **In VS Code, Ctrl+Shift+B starts the site** and *Run
Test Task* is `npm run check`; `.vscode/tasks.json` has the rest, and
`staunlabor.code-workspace` opens the site with the two kits' clones.

| Command | What it does |
| --- | --- |
| `npm install` | The workspace, `@eifi1/ui-kit` included |
| `npm run dev` | The API (`:8002`) and the site (`:5176`) |
| `npm run check:push` | The pre-push hook's: the quick checks (lint and format from a cache by content, CI's without), the site's own tests and those of every exhibit the branch touches (`scripts/check-changed.py`, `--list` to see which) |
| `npm run check` | The whole suite here, over an hour; CI runs it on every pull request, the frontend's tests on eight machines and with coverage: the six below, in order |
| `npm run check:versioning` | The versions agree across the release's files; the branch's commits are Conventional Commits |
| `npm run check:security` | server-kit's dependency audit + the UI kit's `eifi1-npm-audit` (`npm audit`, high and up; `--ignore-until-fixed ID=reason` as server-kit's) |
| `npm run check:deadcode` | vulture and ts-prune against their baselines (empty, and to stay so) |
| `npm run check:size` | Files, functions and complexity against the two `.code-size-baseline` ratchets, both empty (`scripts/check-code-size.py`, `.cjs`) |
| `npm run check:frontend` | prettier + eslint + tsc + build (`:static`), then vitest (`:tests`); the coverage floors are CI's to hold |
| `npm run check:backend` | `scripts/check-backend.sh`: ruff check + ruff format + pytest with coverage (the accounts' tests on PostgreSQL) |
| `npm run format` | Prettier rewrites the frontend (120 columns) |
| `npm run db:setup` | Once: the local role `staunlabor` (CREATEDB) and the databases `staunlabor` and `staunlabor_test` |
| `npm run db:migrate` | `alembic upgrade head` on `STAUNLABOR_DATABASE_URL` (default: the local `staunlabor`) |

```bash
cd backend && uv run pytest tests/unit/test_experiments.py -q
cd frontend && npx vitest run src/features/experiments/daily.test.ts
cd backend && uv run python ../scripts/write-experiments-cases.py         # after an engine change
cd backend && uv run python ../scripts/write-test-fixtures.py             # after a change to a route's answer
cd backend && uv run python ../scripts/write-checks.py                   # after a change to an engine with checks
cd backend && uv run python ../scripts/write-course-fixtures.py           # after a change to the course's engine or routes
node scripts/write-catalogue.mjs                                         # after a new exhibit: the server's list for the days
cd backend && uv run python ../scripts/write-daily-cases.py              # after a change to the day's rule
node scripts/write-previews.mjs                                          # link-preview pictures, after a new exhibit
node scripts/write-clips.mjs cone                                        # moving cards for posts, into clips/ (not committed)
cd backend && uv run alembic revision -m "…" --rev-id 0002                # a new migration, written by hand
```

Coverage floors: `test.coverage.thresholds` in `frontend/vite.config.ts` and
`fail_under` in `backend/pyproject.toml`; quote them from the config.

## Architecture

```
backend/staunlabor/
  domain/experiments/   the engine: pure functions over floats, the standard
                        library only; raises ValueError, which main.py makes a 400
  domain/schemas/       pydantic wire shapes with the per-field bounds
  api/                  the routes: shapes in, schemas out, no physics
  domain/course/        the course's engine (the basics, lessons 0–6), pure as the
                        exhibits'; no exhibit imports it
  security.py           the request budgets, per address
  answer_cache.py       the calculation routes' answers kept by question: one
                        calculation per question and process, free of the budget
  request_log.py        one JSON line per API call: route, status, time, CPU; nothing
                        of the visitor's (deploy/grafana reads them as metrics)
  accounts.py           server-kit's account and admin routes wired: the stores, the mail,
                        the policy, roles, languages and review areas, the daily call's prune
  feedback.py           server-kit's feedback routes wired: feedback.sql's stores, the files
  translations.py       server-kit's review routes wired: who reviews what, the store
  exhibit_checks.py     the exhibit checks' routes: the public list, an admin's verdict
                        kept with the engine's fingerprint (domain/checks/)
  settings.py           the environment, read once (with server-kit's DatabaseSettings:
                        pool 1 + 1, the request's unit of work is server-kit's too);
                        bootstrap.py the first admin's setup
  daily_exhibit.py      the experiment of the day: decided 14 days ahead by domain/daily_pick.py and kept
                        in a table, public up to today, an admin's to change after it
  models.py             the tables: server-kit's [sql], feedback.sql and translation_review.sql
                        mixins, named here, the exhibit checks' and the days'
backend/alembic/        the migrations (0001: the accounts' tables, 0002: the feedback's,
                        0003: the translation review's, 0004: two-factor sign-in's,
                        0005: the exhibit checks', 0006: the days' exhibits)
frontend/src/
  app/                  routes (every page but the overview lazy), router link
  features/experiments/ the pages, the views, the overview, the page of every
                        exhibit (a long one as <id>-page: the play, -sections:
                        the text, -views: the drawings), the pick of the day,
                        simulate/ (the time loops, ported from the engine)
  features/course/      the basics: the course's lessons 0–6 and its cheat sheet
  features/site/        the footer, the about page, the imprint, the privacy policy
  shared/               api, i18n, state, charts, ui, lib (storage-keys.ts)
```

## Rules

* **The engine stays pure** and is the authority. A number on a page is the
  engine's: the time loops that must answer a hand at 60 frames a second are
  ported to `simulate/` and **held to the engine** by
  `scripts/write-experiments-cases.py` → `simulate/cases/`, checked from
  both sides (`tests/unit/test_experiments_browser.py`, `simulate.test.ts`).
  Change both sides and rewrite the cases in one commit.
* **A checked exhibit's engine is changed only on purpose**: an admin's check
  holds for the fingerprint of the exhibit's Python engine modules, those they
  import and its cases (`domain/checks/`); any code change there, a pure
  refactor too, brings "not yet checked" back. Do refactors of an engine
  before its exhibit is checked, and name the exhibits a change unchecks
  (Marcel, 2026-11-19). Docstrings, comments and `simulate/` do not count.
* **The prose states only what a test asserts**: a figure in a catalogue
  sentence is one `tests/unit/test_experiments.py` checks (the third series'
  exhibits, each in its own `tests/unit/test_experiment_<exhibit>.py`).
* **No formula stands alone**: every one is an `Equation` with a sentence and
  a legend of its symbols with units.
* **Every route is public**, so every route's cost is a stranger's: new
  routes go under the budget in `security.py`.
* **Seven languages** (`de-CH` formal, Swiss spelling, the fallback; `en`,
  `es`, `fr`, `it`, `hu`, `zh`): every visible string is a key in all seven;
  a new wording gets a line in `docs/translations.md`. An exhibit's own words stand in
  `locales/exhibits/<exhibit>/<code>.json` and load with its page, as its checks do
  (`features/experiments/checks/`): nothing of one exhibit goes into the entry chunk.
* **Every key the browser stores** is spelt once in
  `shared/lib/storage-keys.ts` and listed on the privacy page.
* **Reuse the kits before writing anything**: `@eifi1/ui-kit` (npm) for every
  component, the legal pages and the language menu; `eifi1-server-kit` (a wheel
  pinned by URL and sha256 in `uv.lock`) for the limiter, the error handlers
  and the accounts (routes, tables, stores, the signer and the hasher;
  `accounts.py` holds only what the kit leaves to an app). What the kit lacks
  is an ask upstream.
* **It works on a phone**: a grid says `grid-cols-1` before its breakpoint;
  check a page at 390 px and 360 px. One appearance, light and dark.
* **Size limits** (Marcel, 2026-12-11), in code lines (comments and docstrings
  are free): a file 600 (aim 400), a function 100 (50), a component 250 (150);
  complexity at most 15 in Python, 20 in TypeScript. What was over on that day
  was listed in `backend/` and `frontend/.code-size-baseline`; both are empty
  since 2026-12-12 and stay so: split before a file or function reaches a limit.
* **Conventional Commits**, headers of at most 100 characters; a release is
  cut by `release.yml` on main, a deploy is `deploy.yml`, by hand.

## Style

Comments explain **why** and name the failure the code prevents; a module's
docstring says what it is for and what it deliberately does not do. Tests are
named as sentences about behaviour. The frontend is formatted by Prettier and
linted by eslint (the React Compiler's lint rules on, the compiler off); the
backend by ruff.
