# The plan: Staunlabor, from the experiments area to a site of its own

Staunlabor's eight exhibits were first built as the public "Experiments" area
of an engineering app (setpoint curves for test rigs, control, a course on
differential equations). They hold nothing of anybody's and need no account,
so they move to a site of their own: free, open source, without accounts,
without a database.

## Decisions (2026-11-13)

- **Scope:** the experiments only, not the course they link to; the course
  lessons a page names become plain explanations or links out.
- **Free, and open:** a public repository. Code under MIT, texts and drawings
  under CC BY 4.0 (`LICENSE`, `LICENSE-CONTENT.md`).
- **Name and address:** Staunlabor, `staunlabor.app`.
- **Not commercial,** and not affiliated with the museum whose exhibits
  inspired it; it names that museum as its model in one line, with no logo and
  no photo.

## The site

- **The front page is the overview:** the experiment of the day (of the week
  since 2026-11-20), playing by itself; the earlier ones on request; every exhibit, filtered by topic,
  ticked once tried on this device.
- **Eight exhibits,** each page in the same shape: at the exhibit, try it
  (the exhibit's twin), what happens, how it is computed, the trick.
  - the chair seen through a peephole;
  - the magnet car through a coil;
  - the ball pumped round a hanging sphere;
  - the spinning platform;
  - the race of six curves;
  - the Bernoulli elephant;
  - the smoke ring;
  - the ball cannon.
- **Seven languages:** de-CH (the fallback), en, es, fr, it, hu, zh.
- **What the browser keeps:** the language, the light or dark theme, and
  which exhibits were tried. No cookies, no account, no tracking.
- **Feedback** through this repository's issues.
- **Legal pages:** an imprint and a short privacy policy.

## How it is built

The stack of the apps it comes from, so the same people and tools work on it:

- **Backend:** FastAPI with the exhibits' engine (`domain/experiments/`, pure
  functions over floats, the standard library only), no database. It answers
  the public computations within a request budget.
- **Frontend:** React and Vite on `@eifi1/ui-kit`, with the time loops ported
  to the browser and held to the engine by shared reference cases.
- **The kits:** `@eifi1/ui-kit` (npm) and `eifi1-server-kit` (a wheel pinned
  by sha256). Both are public and MIT, so this repository builds without
  secrets.
- **Checks:** Conventional Commits, a pre-push hook running the whole check,
  CI and releases through `Eifi1/shared-workflows`.
- **Hosting:** Google Cloud Run in the project `staunlabor`, scaled to zero.
  It is deployed from `main` by a GitHub workflow that signs in without a key
  (Workload Identity Federation, limited to this repository's `main`). The
  build runs as an account with only the rights a deploy needs; the web
  service runs as one with none.

## Steps

1. **The repository:** licences, README, this plan. *(done)*
2. **The skeleton:** *(done)*
   - backend and frontend workspaces, the kits, lint, format and types;
   - the test runners, the check script, the hook, CI and the release workflow;
   - CLAUDE.md and `docs/`.
3. **The exhibits:** *(done)*
   - the engine and its tests;
   - the browser ports and their reference cases;
   - the eight pages and the overview, the daily pick;
   - the seven catalogues and the docs on each exhibit.
4. **The frame:** *(done)*
   - a header with the language and theme;
   - the overview as the front page;
   - the about page with the credit, the imprint and the privacy policy;
   - the 404 page, SEO and the icons.
5. **The deploy:** *(done 2026-11-13: v0.1.3 on https://staunlabor.app)*
   - the Artifact Registry repository and the service accounts;
   - Workload Identity Federation for GitHub;
   - Cloud Build;
   - the domain mapped through Cloudflare.
6. **The old address:** *(done 2026-11-13: Kurvenschmiede v0.4.0)* the engineering app's experiments area redirects to
   `staunlabor.app` and is then removed there.

## The second stage: accounts, feedback and the translation review (decided 2026-11-13)

Native readers should review the five machine-translated languages on the same
page the sibling apps use, and visitors should be able to give feedback the
same way. Both need to know who someone is, so the site gets accounts and a
database. Until it ships, the live site stays without both, and the pages that
say so stay as they are.

- **The database:** a database of its own, `staunlabor`, on the shared Cloud
  SQL instance `keksdose:europe-west4:keksdose-db`, the way Kastlan does it:
  an owner role for the migrations, a DML-only app role for the service, the
  URLs in Secret Manager, migrations as a Cloud Run job. The instance is a
  db-f1-micro of about 22 usable connections shared by every app on it, and
  every app gets the same cap: one connection and one more per instance, a
  request waiting at most 10 s for one (the owner, 2026-11-13; it was 2 + 2).
- **Accounts as in Keksdose, Kastlan and Kurvenschmiede,** on the same kit
  parts. Visitors still need none to use the exhibits.
- **The scope of Kurvenschmiede:** public feedback (comments, votes, the public
  list), passkeys, the data export and account deletion, the mail switches, the
  reviewer role and `/translations`. No teams (Marcel confirmed it again on
  2026-11-15), no billing, no demo.
- **Two-factor sign-in as an option (Marcel, 2026-11-15):** every account may
  switch it on in its settings, none has to; server-kit 0.32's authenticator
  codes, ten backup codes, and an admin's reset for a lost authenticator. Its
  secrets are sealed under a key of the deployment's own
  (`STAUNLABOR_TOTP_KEYS`).
- **What comes first (Marcel, 2026-11-14):** the site stays open to every
  visitor, exhibits and all, with no account; that matters most. Accounts stay
  invitation-only, so a visitor gives no feedback unless invited; an open
  sign-up or an anonymous form would need its own spam protection and is not
  planned. Feedback is not a priority now: the reviewer's `/translations` comes
  before it.
- **Mail through Resend,** in the account the sibling apps send from: its plan
  verifies three domains, and Kastlan, taken offline on 2026-11-13 for the
  time being, gave its place to `staunlabor.app` (region Ireland, sending
  access for this domain only). Until the domain is verified the console
  backend stands in: the admin page shows an invitation's or a reset's link
  once, to be handed on in person.
- **The kit first:** feedback and the translation review mount the
  server-kit's routers (Layer 2). Accounts and user administration are asked of
  the kit as a Layer 2 of their own before anything is written here, so the
  site does not become a fourth copy of the same sign-in code; Staunlabor is
  its first user.
- **The request budget's proof:** the edge token Keksdose uses, once the
  server-kit carries it (0.28); the internal ingress stays only if a cold start
  keeps its first `/api` request.

Steps, each its own commits:

1. The database's ground: the engine, Alembic, a Postgres database per test
   worker, `npm run db:setup`, CI's Postgres. *(on `feat/accounts`: the engine
   and the request's unit of work, the kit's `[sql]` tables, migration 0001 and
   its check against the models, a database per test worker, `npm run
   db:migrate`, a Postgres service in CI's backend job, not yet run on GitHub)*
2. Accounts and user administration on the kit's Layer 2. *(on
   `feat/accounts`: server-kit 0.30's `auth_router`,
   `invitations_admin_router` and `user_admin_router` behind one admin guard,
   with the kit's signer and hasher; invitation-only with the first admin
   through the allow-list, an invitation naming a MEMBER or a REVIEWER and an
   admin made by a role change in the roster; the reviewer's seven languages
   and the areas `experiments` and `legal`; an operator's erasure of an
   account that asked; passkeys; the console transport, the whole mail on a
   laptop and its kind alone on a deployment; every route under the address
   budget; the kit's contract checks on PostgreSQL. On server-kit 0.31: the
   kit's daily call, `POST /api/v1/ops/accounts/daily` behind the jobs token,
   deleting ended sessions, expired links and invitations 30 days after, not
   yet scheduled. On server-kit 0.32: two-factor sign-in, offered and never
   required, on the account's row, migration 0004.)*
3. Feedback and the translation review on the kit's routers. *(feedback on
   `feat/accounts`: server-kit 0.31's `feedback_router` on `feedback.sql`'s
   tables, migration 0002, the kit's contract suites on PostgreSQL; files in a
   local directory until a bucket; the planned exhibits filed as ideas. The
   review too: `translation_review_router` on `translation_review.sql`'s table,
   migration 0003, an admin every language, a reviewer what an admin granted.)*
4. The pages: sign-in, settings, admin, feedback, `/translations`.
5. The texts: the privacy policy, the terms, the about page, in all seven.
   The privacy policy names the 30 days an ended session keeps its address
   (server-kit's `ACCOUNT_ROWS_RETENTION`). *(the privacy policy and the about
   page rewritten on 2026-11-15: the exhibits without an account, what an
   account keeps, the sealed second factor, Resend, the 30 days, and what an
   erasure anonymises and deletes — the person's feedback files too, which an
   erasure now removes from the store. Marcel, the same day: the erasure runs
   by itself, 30 days after the request, in the daily call; no terms page, but
   one sentence under the translation review and the feedback pages that a
   contribution is sent under CC BY 4.0.)*
6. The deploy: the database and its roles on keksdose-db, the secrets, the
   migrate job, the bucket for feedback files, the daily call's scheduler job
   and its token (`deploy/README.md` §6).

## The third stage: the front page, the header and the course (decided 2026-11-19)

Marcel, 2026-11-19, with anyplot.ai as the reference ("Nicht 1:1 übernehmen
aber das finde ich besser"): a landing that says what the project is, the
experiment of the week beside it, some figures about the whole project under
both, and a fixed header with a few entries, not every exhibit. The course on
differential equations comes over from Kurvenschmiede rather than being linked
("nicht als Link sondern aus Kurvenschmiede herausziehen und in Staunlabor
einfügen"). This reverses two decisions of the same morning: the header holding
only the name, the language and the theme, and the day's question as the
biggest thing on the first screen (`docs/experiments.md`, "The overview").

- **The header, fixed at the top:** the name, **Exponate · Grundlagen · Über**,
  and on the right a search that goes to an exhibit (Ctrl+K too), the language
  and the theme. On a phone, the mark, a menu, the language and the theme. The
  account stays in the footer, never in the exhibits' way (second stage). A
  fixed header covers what a link jumps to (`#try-it`, a check's "Set it up"):
  those targets get a scroll margin.
- **The front page, `/`** (Marcel's spec, "Spec: Redesign Startseite &
  Layout-Raster", a Claude doc of 2026-11-19, and his choice of 2026-11-20
  among three drafts: "Ansicht A, drei Abschnitte"):
  - on the left the project: "Staunlabor" as the `h1`, the claim "Erst
    spielen, dann rechnen." under it, one paragraph, the way into the week's
    exhibit and down to the exhibits;
  - on the right the week's exhibit (one a week since 2026-11-20, Marcel:
    "Stelle auf Experiment of the week um"), playing, in a frame: the week
    and "Alle Exponate" above (the dialog of earlier weeks went on 2026-11-20:
    Marcel wanted the list instead), its name, its question and "Ausprobieren"
    below; a click on the drawing opens it too; on a phone the picture stands
    above the question (Marcel, 2026-11-20: "Bild über Frage beim Handy");
  - under both, five figures counted from the code, none kept by hand: the
    exhibits, the fields, the equations worked through, how many are checked
    (from the server), the languages; and one quiet line: no cookies, no
    tracking, no account needed;
  - then three sections, each a title with "›", a link on the right, a
    hairline and two sentences at most: **Exponate** (the five latest, whole
    cards as links, "+ 30 weitere im Katalog"), **Gebiete** (each field as a
    chip with its count, into the catalogue filtered by it) and **So
    funktioniert's** (try, watch, work it out: three steps);
  - no `100vh` and no vertical centring; at 1440×900 the hero and the
    figures show without scrolling.
- **One width everywhere** (Marcel, 2026-11-20: "Überall 1160 px"): a
  container of 1160 px with a 32 px gutter (20 px below 640 px) holds the
  header, every page, the exhibits' pages too, and the footer, so every left
  edge lines up; prose at most 64ch; lines rather than boxes between sections.
  An exhibit's drawing and its controls then stand side by side within it.
- **Type** (the spec; Fraunces kept in its comment): Fraunces for the name,
  the claim and the section titles, Inter for the text, JetBrains Mono for
  figures, labels and dates, all three hosted here (no request to Google).
- **The footer** keeps one quiet line, "Beta: Die Berechnungen werden noch
  geprüft.", beside the status line under each exhibit's title.
- **Checked by** the spec's criteria at 1280×800, 1440×900 and 375×812: one
  left edge, no horizontal scroll, AA contrast, a visible focus everywhere,
  Lighthouse accessibility ≥ 95 and CLS < 0.1.
- **Exponate, `/exhibits`:** the list from the front page, grouped by
  **field**, the topics a finer filter kept in the address (`?topic=…`), "n of
  35 tried" with it. Every exhibit's page links back to it (`exhibit-frame.tsx`,
  one place) instead of `/#all-exhibits`.
- **Fields over topics:** each exhibit is in exactly one field — mechanics;
  oscillations and waves; flow and pressure; electricity and magnetism; light;
  perception — and keeps its one or two topics. Only a field with an exhibit is
  shown: there is no thermodynamics yet.
- **Grundlagen, the course:** lessons 0–6 and the cheat sheet of Kurvenschmiede's
  course on differential equations (the recipe, first order, second order,
  eigenvalues and the pole plane, Laplace and Bode, numerics, the two-mass
  oscillator) move here, with their engine (`domain/dynamics/` there: the ODE
  solvers, the linear algebra, the LTI and frequency parts), their exercises,
  their seven catalogues and the reader's progress on this device (a key in
  `storage-keys.ts`, a line on the privacy page). Lessons 7–10 (the reduction,
  the worm rig, the vacuum, the valve) and the explorer stay in Kurvenschmiede
  and link here for the basics. The exhibits' "How it is computed" links the
  lessons here instead of at kurvenschmiede.app, and more of them than the
  three it links now (coupled pendulums → the two-mass oscillator, resonance →
  Laplace and Bode, stability → eigenvalues). Kurvenschmiede writes
  "Differenzialgleichungen", with a z.
- **Über:** the about page with the project's facts, and at length what the
  front page's "So funktioniert's" says in three steps: how the site computes (the engine as the authority, the browser's loops held
  to it by the reference cases) and how it is checked (the cases and which
  exhibits are checked), in place of the "n of 35 checked" line on the front
  page.
- **The footer** in groups: the site, the legal pages, the code and the issues,
  the account; the version under them.

### What the kits and Kurvenschmiede are asked for

- `@eifi1/ui-kit` (UI-Kit's answer, 2026-11-19): the search is the kit's
  `GlobalSearch` (a `TopBar` button, Mod+K, accent-folding match) and a figure
  is its `StatTile` (with `loading` for the checked count), both in 0.65.1; a
  `nav` slot with `TopBarNav` (collapsing into a menu below md) and a quiet
  `StatStrip` are proposed for 0.66, which Marcel schedules. Until then a plain
  row of links stood in the header's brand slot; since 2026-11-30 the links are
  `TopBarNav`, in the site's own header rather than the kit's `TopBar`, which
  would take the 1160 px column and the 56 px height the exhibits' bar of parts
  sticks under. On a phone the three fold into one menu button. Its landing parts (`Hero`,
  `PublicHeader`) are an app's with "request access" and are not used.
- Kurvenschmiede: the move of lessons 0–6 and the cheat sheet, its redirects
  from the old paths to `staunlabor.app`, and its remaining lessons' links,
  with its own release and Marcel's go for both deploys.

### Order

1. The exhibits' sweep under way (the spoiler texts, the answers held back
   until a first try, the goals on the drawing) is finished first.
2. The header, the front page, `/exhibits`, the fields and "Über".
3. The course, in its own branch.

## The third series: ten more exhibits (decided 2026-11-23)

Ten exhibits built the way the 35 are: a pure Python engine, a port to
`simulate/` where a hand must be answered at 60 frames a second, and check
cases against a result in the literature. Chosen also because the basics'
lessons 3, 4 and 6 had no exhibit yet. Marcel, 2026-11-23: "Starte mit allen
10 Experimenten im nächsten Lauf", all ten in one series.

| # | Exhibit | At the exhibit | Model (engine) | Checked against | Topic · lesson |
| --- | --- | --- | --- | --- | --- |
| 1 | The Wilberforce spring | A weight on a coil spring bobs, then only twists, then bobs again. | Two coupled oscillations (stretch and twist), RK4; a port | The exchange's period from the two normal frequencies (Berg & Marshall, *Am. J. Phys.* 1991) | oscillation · two_mass, eigenvalues |
| 2 | Kapitza's pendulum | A pendulum stands upside down while its pivot shakes fast enough. | A pendulum with a driven pivot; the stability bound by Floquet | Stable for a²ω² > 2gl (Landau & Lifshitz, *Mechanics* §30) | equilibrium · eigenvalues |
| 3 | The metronomes that agree | Five metronomes on a board on two cans tick in step after a minute. | N pendulums with an escapement, coupled through the moving board | In step above a least coupling (Pantaleone, *Am. J. Phys.* 2002) | oscillation · numerics |
| 4 | The Galton board | Balls fall through a field of pins and pile up into a bell. | A random walk, seeded so it repeats; no time loop | The binomial distribution, its mean and spread exactly | chance (new) · – |
| 5 | The soap film between two rings | A film with a waist between two rings tears all at once as they are drawn apart. | The catenoid's boundary problem (kin to the arch's chain) | Tears at a distance over radius of about 1.3255 | equilibrium · – |
| 6 | The draining vessel | A tube of water with a hole below: the jet shortens, the tube empties ever more slowly. | Torricelli, a first-order equation | The time to empty in closed form, t = (A/a)·√(2h/g) | flow · first_order |
| 7 | The standing string | A taut cord on a vibrator stands still in 1, 2, 3 … loops at certain tones. | The damped wave equation, its modes; a port for the drawing | f_n = (n/2L)·√(T/μ) (Melde's experiment) | oscillation · eigenvalues, laplace |
| 8 | The third polarising filter | Two crossed filters let no light through; a third, slanted between them, brings it back. | Malus's law along a chain of filters; no time loop | I = I₀·cos²θ₁·cos²θ₂, at most I₀/8 at 45° | light · – |
| 9 | The light guide in a water jet | A laser shines into a jet of water, and the light follows the bending jet into the basin. | The jet's parabola and a ray traced by Snell's law | The critical angle arcsin(1/1.333) ≈ 48.6° (Colladon 1842) | light · – |
| 10 | The ship that rights itself | A hull in a basin rights itself with its ballast low and capsizes with it high. | Buoyancy and the metacentre of a hull's section | The metacentric height GM = BM − BG with BM = I/V | equilibrium · second_order (the roll) |

The open points, settled with the series' start:

- **A topic of its own for the Galton board,** "chance" ("Zufall"), a new chip
  in all seven languages; no other exhibit fits under the mechanics' topics.
- **"Inspired by" only where it holds:** an exhibit names the museum as its
  model only if the museum shows one like it, checked per exhibit; otherwise it
  stands without that line.
- **The sources are read before an exhibit is built:** the references above
  were written from memory; each check case quotes its source as the 35 do,
  and a reference that does not hold is replaced or its claim dropped.
- **In reserve:** a pendulum clock's escapement, the Doppler effect, the
  parabolic mirrors' floating image, and a Stirling engine (heat, a field of
  its own).

## The fourth series: twenty more exhibits and a random button (decided 2026-12-01)

Twenty exhibits, built the way the 45 are (a pure Python engine, a port to
`simulate/` where a hand must be answered at 60 frames a second, check cases
against a result in the literature), and a button to a random exhibit, all in
one release. Chosen to fill what the 45 leave out: heat, electrostatics, sound
in air, elasticity, gravitation's orbits, atoms and chemistry had no exhibit,
chance and perception one or two, while oscillation had fourteen. Marcel,
2026-12-01: "Klingen alle interessant, baue alle 20 Experimente und den
Zufallsknopf in ein release" (he chose one release over the two batches of
ten proposed).

| # | Exhibit | At the exhibit | Checked against | Topic |
| --- | --- | --- | --- | --- |
| 1 | Cold or warm? | Metal and wood at the same temperature: the metal feels cold, and an ice cube melts faster on aluminium than on plastic. | The contact temperature of two half-spaces, T = (e₁T₁ + e₂T₂)/(e₁ + e₂), e = √(kρc) | heat |
| 2 | The Faraday cage | Sparks strike a cage of wire; inside, the field stays out, holes and all. | Zero in a closed conductor; a cage of n bars lets in a field that falls about as 1/n, not as Feynman's e^(−2πz/a), which is only the ripple near the bars (Chapman, Hewett & Trefethen, *SIAM Review* 2015; found while building) | electricity |
| 3 | Doppler and the sonic boom | A horn drives past and its note drops; faster than sound, it overtakes its own waves. | f′ = f·c/(c − v); the Mach cone, sin α = c/v | sound |
| 4 | The buckling ruler | A rod pressed ever harder does nothing, then bows out all at once. | Euler's load, F = π²EI/(4L²) for a rod fixed at one end | equilibrium |
| 5 | The Stirling engine | An engine runs on the warmth of a hand. | At most Carnot's 1 − T_c/T_h; the work per turn by Schmidt's analysis | heat |
| 6 | The stroboscope | A spinning wheel stands still under a flashing light, or turns backwards. | The apparent turn f − n·f_s/k for k spokes (aliasing) | perception |
| 7 | Buffon's needle | Needles dropped on lines: π comes out of chance. | P = 2l/(πd) | chance |
| 8 | Unstirring | Ink stirred into glycerine comes back as a drop when the stirring is turned back. | The Couette profile v(r) = Ar + B/r; Stokes flow runs backwards (G. I. Taylor) | flow |
| 9 | Square wheels | A tricycle with square wheels rides smoothly over a road of bumps. | The road is a row of catenaries; the axle keeps one height (Hall & Wagon, *Math. Magazine* 1992) | geometry |
| 10 | The floating image | Two hollow mirrors show a coin above the opening that the hand cannot take. | The rays of two parabolic mirrors, each vertex at the other's focus; the real image stands in the opening (the Stony Brook toy, Adhya et al. 2006) | light |
| 11 | Brownian motion | Droplets of fat in milk jitter under the microscope with nothing pushing them. | ⟨x²⟩ = 2Dt, D = kT/(6πηr) (Einstein 1905) | heat, chance |
| 12 | Kelvin's thunderstorm | Two dripping jets of water charge themselves until a spark jumps. | The charge grows exponentially up to the breakdown voltage | electricity |
| 13 | Rubens' flame tube | A row of small flames on a pipe stands in waves to a tone. | A standing sound wave, f_n = n·c/(2L) | sound |
| 14 | The falling slinky | A hanging spring is let go, and its bottom end stays in the air. | The bottom rests until the collapse reaches it (Cross & Wheatland, *Am. J. Phys.* 2012) | oscillation |
| 15 | Decay with dice | A hundred dice thrown, every six taken out: the count falls as a radioactive sample's. | A half-life of ln 2 / ln(6/5) ≈ 3.8 throws | chance |
| 16 | Moiré | Two fine gratings, one turned a little, show broad bands that wander. | The band spacing a/(2·sin(θ/2)), beats in space | perception, light |
| 17 | The heart in the coffee cup | Light on a cup draws a bright curve with a cusp. | The caustic of a circle (a nephroid), its cusp at R/2 | light, geometry |
| 18 | Newton's cannon | A cannon on a mountain fires ever faster, until the ball no longer comes down. | A circular orbit at √(gR) ≈ 7.9 km/s, escape at √2 times that | energy |
| 19 | Rollers of constant width | A board rolls flat over rollers that are not round. | Constant width; Barbier's theorem, perimeter = π·width | geometry |
| 20 | The pulsing reaction | A solution changes colour by itself, in spirals (Belousov–Zhabotinsky). | The Oregonator's steady state and the onset of its oscillation | oscillation |

The open points, settled with the series' start:

- **Four new topics, not one per exhibit:** heat ("Wärme"), electricity
  ("Elektrizität", which takes in the three induction exhibits), sound
  ("Schall") and geometry ("Geometrie"), in all seven languages. The 45 keep
  their topics: the weekly pick weighs them, and its first round is held as
  drawn (`weekly.test.ts`); renaming induction to electricity moves no week. Gravitation, the atom and the
  reaction go under energy, chance and oscillation: a chip for one exhibit
  would be too fine.
- **The random button** goes where a visitor looks for the next exhibit, not
  into a bar of its own: at each exhibit page's end beside "next", first in
  the search while its field is empty, beside the topic chips on the page of
  every exhibit (within the chosen topic), and under the front page's six
  cards. It never leads to the exhibit the visitor is on, and shows none
  twice before all have been shown; that list lives in the open tab's memory,
  not in the browser's storage. A bottom bar was ruled out: the phone's
  first screen is measured to the pixel (the week's stage ends at 653 of
  667 px), and an exhibit page already has two bars at the top.
- **"Inspired by" only where it holds,** checked per exhibit, as in the third
  series; the site's one line ("most … inspired by") must stay true of 65.
- **The sources are read before an exhibit is built:** the references above
  were written from memory; each check case quotes its source, and a
  reference that does not hold is replaced or its claim dropped.
- **One start date,** `FOURTH_SERIES`, the deploy's day (or the day after,
  if that is a round's Monday, as with the third series).

## The fifth series: twenty more exhibits, chosen for the topics (decided 2026-12-03)

Twenty exhibits, built the way the 65 are (a pure Python engine, a port to
`simulate/` where a hand must be answered at 60 frames a second, check cases
against a result in the literature), for the release after the kits' 0.68.
Marcel, 2026-12-03: "Erstelle noch mehr Experimente, die beim nächsten
Release in frage kommen. Achte dabei auf eine gute Bereichsabdeckung." The
65 lean on oscillation (18) and energy (14), while sound had two, heat three,
and momentum, chance, geometry and perception four each. So the twenty bring
none to energy, one to oscillation, and two to five to each of the thin
ones. After them the topics run from 6 to 10 exhibits, oscillation's 19 and
energy's 14 aside:

| Topic | 65 | +20 | 85 |
| --- | --- | --- | --- |
| sound | 2 | 4 | 6 |
| heat | 3 | 4 | 7 |
| momentum | 4 | 3 | 7 |
| chance | 4 | 2 | 6 |
| geometry | 4 | 5 | 9 |
| perception | 4 | 2 | 6 |
| electricity | 5 | 3 | 8 |
| flow | 6 | 4 | 10 |
| light | 8 | 2 | 10 |
| angular momentum, equilibrium | 8 each | 0 | 8 each |
| energy | 14 | 0 | 14 |
| oscillation | 18 | 1 | 19 |

Eighteen of the twenty were chosen with a model in the Swiss Science
Center Technorama's own list of its exhibits (its Explorer, named in the last
column). Checked as each was built: thirteen show the same as an exhibit
there, two more (the glass and the hot-air organ) the same as exhibits of its
special exhibition «Klangwelten», and three only in part (the electron beam,
the convection cells, the window); the coffee and the water rocket are
classroom classics. So the site's line "most … inspired by" holds of 85 with
room to spare: 51 clearly, 58 with those in part.

| # | Exhibit | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 1 | The singing glass | A wine glass rubbed on its rim sings; with water in it, lower. | The glass's ring mode loaded by the liquid, (f₀/f)² = 1 + (α/5)(ρ_l/ρ_g)(R/a)(h/H)⁴ with α ≈ 1.25 (French, *Am. J. Phys.* 1983, as Terwagne & Bush give it), and measured liquids (Jundt et al. 2006) | sound, oscillation | Glasklänge |
| 2 | The hot-air organ | A glowing grid a quarter of the way up a vertical tube makes it howl; at the middle it stays silent. | The tube's tone, f ≈ c/(2L) at the gas's temperature; Rayleigh's criterion, the drive greatest at L/4 and none at L/2 (Rijke 1859) | sound, heat | Heissluftorgeln |
| 3 | The endless scale | A scale climbs and climbs and is never higher. | Octave-spaced partials under one fixed raised-cosine envelope, its peak at C5: twelve semitone steps give the same spectrum (Shepard, *JASA* 1964, as Deutsch and Wikipedia give it) | sound, perception | Finde den höchsten Ton |
| 4 | The whispering dishes | Two dishes 40 m apart in the open: a whisper at one focus is heard at the other. | A paraboloid's focus, f = D²/(16 s); a dish gains e·(πD/λ)² over open air, which falls to nothing only near λ ≈ 2.3 D, so a whisper carries and a hum hardly | sound, geometry | Flüsterstrecke |
| 5 | The dancing drop | A drop on a plate hisses away at 150 °C, and dances for a minute at 250 °C. | The Leidenfrost point of water, about 193 °C, where a drop lives longest; its life on its vapour film (Biance, Clanet & Quéré 2003, through Sobac et al., *Phys. Rev. E* 2014) | heat, flow | Tanzende Wassertropfen |
| 6 | The convection cells | Oil heated from below lies still, then breaks into cells. | The onset at a Rayleigh number of 1708 and a roll pair 2.016 d wide (Reid & Harris; Chandrasekhar 1961), solved by the engine itself; buoyancy, as the museum's exhibit is, not Marangoni | heat, flow | Wärmeströmungs-Zellen, in part (far past the onset) |
| 7 | Milk now or later? | Coffee to drink in ten minutes: pour in the cold milk now, or just before? | Newton's law of cooling and the mixture's heat: milk now is warmer (3.4 °C after ten minutes), as the hotter black coffee loses heat faster and the fuller mug cools slower; at ten minutes not even milk left out on the table turns it | heat | – |
| 8 | The jumping ring | An aluminium ring on a coil's iron core shoots up when the current comes on; a slit ring stays put; a cooled one flies higher. | The ring's current lagging the field by atan(ωL/R), the force from the two currents (Elihu Thomson 1887) | electricity, momentum | Elektromagnetkanone |
| 9 | The bent electron beam | An electron beam in a glass bulb curls into a circle between two coils. | r = mv/(eB), v = √(2eU/m), Helmholtz coils' B = (4/5)^(3/2)·μ₀NI/R; e/m = 1.7588·10¹¹ C/kg (CODATA) | electricity | Elektronen ablenken, in part (a magnet only) |
| 10 | Current from the Earth's field | A large coil turned by a crank: the needle swings, and the Earth is the magnet. | U = N·B·A·ω·sin ωt, B at Winterthur from the World Magnetic Model | electricity | Der Dreh mit der Spule |
| 11 | The lasso chain | A loop of chain runs round a spinning wheel; a knock makes a kink that stands still, and a thrown loop keeps its shape in flight. | In a chain running along itself at v, T = λv² makes any shape a solution, and a wave runs at √(T/λ) = v, so a kink stands still (Routh; Biggins & Warner, *Proc. R. Soc. A* 2014) | momentum | Lasso-Kette |
| 12 | The water rocket | A bottle with water, pumped to 4 bar: how much water for the highest flight? | Tsiolkovsky's Δv = u·ln(m₀/m₁) as the limit; the model held to Fischer et al.'s measured rocket (2020); the best fill near the rule of thumb's third (the model: 28.5 %) | momentum, flow | – |
| 13 | The dice without a winner | Four dice: whichever one you pick, your opponent picks one that beats it two times in three. | Efron's dice, each beating the next with probability exactly 2/3, C beating A 5/9 (Gardner, *Sci. Am.* 1970, through Wikipedia, MathWorld and Grime) | chance | Efronsche Würfel |
| 14 | The dice snake | A row of dice; start anywhere and step on by the eyes shown: two starting apart almost always end on the same die. | The Kruskal count, the chance two paths meet (Lagarias, Rains & Vanderbei 2009) | chance | Würfelschlange |
| 15 | The hyperbolic slot | A straight rod, slanted on a turning axle, passes through a curved slot. | The rod sweeps a hyperboloid of one sheet; its section with the pane is a hyperbola | geometry | Hyperbelschlitz |
| 16 | The mirror angle | Two hinged mirrors: close them and what stands between them multiplies. | 360°/α − 1 images where 360°/α is even; where it is odd, as many as 360°/α off the middle line | geometry, light | Spiegelwinkel |
| 17 | The oloid | A body of two discs rolls down a slope, wobbling, touching the floor with every point of its surface. | Its area is the sphere's of the discs' radius, 4πr², its volume about 3.0524 r³ (Dirnböck & Stachel 1997) | geometry | Taumelroller – das Oloid |
| 18 | The Pulfrich pendulum | A pendulum swinging in a plane, seen with a dark glass over one eye, circles. | The darker eye sees later, about 15 ms for a tenth of the light; the delay times the speed is a disparity, the depth of the near-ellipse seen (Pulfrich 1922) | perception | Drehschatten |
| 19 | The water bell | Water from a nozzle against a disc closes into a glassy bell. | The sheet's path under its surface tension, the pull round its ring and gravity, and where it closes (Taylor 1959 through Bush's lectures; Clanet, *J. Fluid Mech.* 2001) | flow | Wasserglocke |
| 20 | The window to the sky | Seen from under water, the whole sky lies in a round window overhead, a mirror around it. | Snell's window, a half-angle of arcsin(1/1.333) ≈ 48.6°, 97° across; its radius d·tan 48.6° at a depth d | light, geometry | Grenzwinkel, in part (its «Himmelsfenster» is a mirror in the park) |

The open points, settled with the series' start:

- **No new topic:** the twenty fit under the thirteen there are.
- **"Inspired by" only where it holds,** checked per exhibit against the
  museum's own description, as in the third and fourth series.
- **The sources are read before an exhibit is built:** the references above
  were written from memory; each check case quotes its source, and a
  reference that does not hold is replaced or its claim dropped.
- **Sound** (the glass, the organ, the scale, the dishes): muted until the
  reader turns it on, as Doppler's and Rubens' are.
- **One start date,** `FIFTH_SERIES`, the deploy's day (or the day after, if
  that is a round's Monday): Friday 2026-12-04.
- **Built on the kits' 0.68** (`chore/kits-0.68`, waiting for its PR): the
  series' branch starts from it, so the twenty use the kit's slider, log
  axes and test helpers from their first line.

## The sixth series: fifteen more exhibits, chosen for the topics (decided 2026-12-10)

Fifteen exhibits, built the way the 85 are (a pure Python engine, a port to
`simulate/` where a hand must be answered at 60 frames a second, check cases
against a result in the literature), in one release. Marcel, 2026-12-10:
"Mache einen Plan für die nächsten 15 Exponate, die in Frage kommen", then
"Ja, bitte die Exponate umsetzen". Chosen, as the fifth, for the topics the
85 leave thin: angular momentum and equilibrium got none in the fifth series,
perception, chance and sound have six each. Every one of the fifteen has a
model in the Swiss Science Center Technorama's Explorer list (last column),
to be checked against the museum's description as each is built.

| Topic | 85 | +15 | 100 |
| --- | --- | --- | --- |
| perception | 6 | 2 | 8 |
| chance | 6 | 2 | 8 |
| sound | 6 | 4 | 10 |
| momentum | 7 | 1 | 8 |
| heat | 7 | 1 | 8 |
| angular momentum | 8 | 3 | 11 |
| equilibrium | 8 | 3 | 11 |
| electricity | 8 | 1 | 9 |
| geometry | 9 | 2 | 11 |
| light | 10 | 1 | 11 |
| flow | 10 | 0 | 10 |
| energy | 14 | 1 | 15 |
| oscillation | 19 | 1 | 20 |

| # | Exhibit | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 1 | The chair and the wheel | On a swivel chair, tilt a spinning bicycle wheel: the chair turns, and a little more than twice as fast when the wheel is turned over. | Angular momentum about the vertical kept, the tilted wheel's own inertia counted; turned over from upright: Ω = 2·I_w·ω / I_chair (HyperPhysics' rotating stool) | angular momentum | Drehstuhl mit Velokreisel |
| 2 | The millstone in a circle | Wheels rolling round in a circle press on their track harder than they weigh. | The gyroscopic moment I·ω·Ω with rolling ω = Ω·R/a, the extra push I·Ω²/a whatever the track's radius (Dourmashkin's grain mill, MIT 8.01; Magnus, *Kreisel*) | angular momentum, equilibrium | Kollergang |
| 3 | The whirring disc | A spinning disc whirs ever faster and then lies still all at once (Euler's disk). | Still within a finite time, its tilt ∝ (t₀ − t)^(1/3) (Moffatt, *Nature* 2000, through Bildsten and Wikipedia); measured runs end sooner than air alone gives | angular momentum | Magischer Ring |
| 4 | The balancing forks | Two forks and a toothpick stand on a glass's rim, almost all of them in the air. | The common centre of mass below the point of support; the tilt at rest | equilibrium | Gabelstapler, in part (forks on a block, no toothpick) |
| 5 | Leonardo's bridge | Loose sticks, woven without nail or string, carry a person. | The statics of the woven frame: what each bank carries, which statics fixes (Aummonier et al., *C. R. Mécanique* 2025), a school kit's span and rise; the sideways push is left open, as statics does not fix it | equilibrium, geometry | Leonardo Brücke |
| 6 | The trapezoid window | A window turns all the way round; seen with one eye it only swings to and fro. | Central projection; the eye takes the long edge for the near one (Ames 1951) | perception | Das Trapezfenster |
| 7 | The distorted room | Through the peephole an ordinary room, in which a child stands taller than an adult. | The slanted room gives the same picture as a rectangular one; size ∝ 1/distance (the Ames room) | perception, geometry | Verzogener Raum |
| 8 | Your birthday in π | Is your date of birth among the first million digits of π? | 1 − e^(−N/10^k); 111111 comes later on average than 123456, by its self-overlaps (the martingale argument); the six 9s at decimal 762 | chance | Geburtstag in Pi |
| 9 | Mozart's dice game | Sixteen throws of two dice compose a waltz. | The dice's sums (a 7 six times as often as a 2); 2·11¹⁴ different waltzes in the table Simrock printed in Bonn in the 1790s, two parts of eight columns | chance, sound | Musikalisches Würfelspiel |
| 10 | The siren | A jet of air on a spinning disc of holes whistles; four rings of holes give a major chord. | f = holes × turns per second (the siren disc); 24:30:36:48 = 4:5:6:8; Seebeck's ring with uneven gaps (1841) | sound | Lochscheiben-Sirene |
| 11 | The plucked string | Where the string is plucked decides its sound; plucked in the middle, every even overtone is missing. | The triangle's Fourier series, aₙ ∝ sin(nπp/L)/n² (Young) | sound, oscillation | Insaiterwissen; Obertöne machen die Musik |
| 12 | The organ pipes | Blown harder, the tone jumps; the stopped pipe sounds an octave lower. | Open n·c/2L′, stopped (2n−1)·c/4L′, end correction 0.6133·r (Levine & Schwinger 1948); the jump by Fletcher's (1998) window for the jet | sound | Orgelpfeifen |
| 13 | The electrostatic dance | Under a rubbed plate, beads of polystyrene hop up and down. | A sphere's charge on the plate, q = (2/3)π³ε₀Er², and its lift-off with (ζ(3) + 1/6) (Aranson et al.), hence the beat and the current | electricity, momentum | Elektrostatischer Tanz |
| 14 | The moon walk | On the Moon one cannot walk at the usual pace; one hops. | Walking as an inverted pendulum, never past v²/(gL) = 1; people change to running at about 0.42 on Earth, rising to 0.9 at the Moon's gravity (Kram et al. 1997, through Carr & McGee 2009) | energy | Mond-Spaziergang |
| 15 | The heat picture | A mirror and a black mug, equally warm, glow differently bright in a heat picture. | Stefan–Boltzmann with the emissivity; Wien (skin at 34 °C brightest at 9.4 µm) | heat, light | Infrarotkamera |

Checked as each was built: fourteen show the same as an exhibit there (the
siren, the organ pipes and the plucked string's two in its special
exhibition «Klangwelten», as the glass and the hot-air organ were), the
forks only in part (forks on a block, no toothpick and no glass). So the
site's line holds of 100 with 65 clearly, 73 with those in part. The rows
above give what the sources said, where the plan's first wording, written
from memory, did not hold.

In reserve: the rattleback (Chembongo), the bell in a vacuum (its
computation still uncertain), the sugar spiral (Lichtspirale), the soap
film's colours, conic sections by laser, the Penrose tiling, the ink
fractals, the sundial «Mensch als Zeiger», the theremin, and the tautochrone
(Gleiche Laufzeit), better as an addition to the race of the curves.

The open points, settled with the series' start (Marcel took the
recommended answer to each):

- **One release** for the fifteen, as with the fourth and fifth series, and
  one start date, `SIXTH_SERIES`, the deploy's day (or the day after, if that
  is a round's Monday).
- **No new topic:** the fifteen fit under the thirteen there are.
- **"Inspired by" only where it holds,** checked per exhibit against the
  museum's own description, as in the third to fifth series; the site's line
  "most … inspired by" holds of 65 of 100 clearly.
- **The sources are read before an exhibit is built:** the references above
  were written from memory; each check case quotes its source, and a
  reference that does not hold is replaced or its claim dropped.
- **Sound** (the siren, the string, the pipes, Mozart's waltz): muted until
  the reader turns it on, as Doppler's and Rubens' are.
- **Mozart's table:** the 176 bars come from a public-domain edition, written
  into the engine as data.
- **π:** the engine computes the first million digits, where the museum
  searches ten million, so its chances are smaller than the museum's 99 %,
  and the page says why.
- **The Ames family:** the window and the room are kin to the chair (the
  perspective) but show other illusions; both stay.

## The seventh series: twenty more exhibits, every topic to twelve (decided 2026-12-13)

Twenty exhibits, built the way the 100 are (a pure Python engine, a port to
`simulate/` where a hand must be answered at 60 frames a second, check cases
against a result in the literature), in one release. Marcel, 2026-12-13:
"Evaluiere [welche] 20 Exponate als nächstes hinzugefügt werden können? Für
eine gleichmässigere Verteilung der Themen", then "Ja, beginnen". The 100
leave heat, momentum, chance and perception at eight each and electricity at
nine, against oscillation's 20 and energy's 15. So the twenty bring nothing
to those two, and after them the eleven others stand at 12 or 13:

| Topic | 100 | +20 | 120 |
| --- | --- | --- | --- |
| heat | 8 | 4 | 12 |
| momentum | 8 | 4 | 12 |
| chance | 8 | 4 | 12 |
| perception | 8 | 4 | 12 |
| electricity | 9 | 3 | 12 |
| flow | 10 | 3 | 13 |
| sound | 10 | 2 | 12 |
| light | 11 | 1 | 12 |
| geometry | 11 | 1 | 12 |
| equilibrium | 11 | 2 | 13 |
| angular momentum | 11 | 2 | 13 |
| energy | 15 | 0 | 15 |
| oscillation | 20 | 0 | 20 |

The museum's own exhibits for chance, heat and momentum are nearly all
used by the 100 (of chance's, only the sweets in the jar are left), so seven
of the twenty are classics without a model there, more than in the fifth
series (two) and the sixth (none). Checked as each was built: nine show what
an exhibit there shows (the theremin in «Klangwelten»), the bicycle, the warm
front, the jar and the ball launcher only in part, so the site's line "most …
inspired by" holds of 74 of 120 clearly, 86 with those in part. Chosen from
the museum's Explorer list as saved on 2026-12-03. The rows give what the
sources said, where the plan's first wording, written from memory, did not
hold.

| # | Exhibit | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 1 | The bicycle that steers itself | A bicycle nobody steers (its rider sits stiffly, hands off), pushed off, stays upright between 4.29 and 6.02 m/s; slower it falls over, faster it slowly topples. | The benchmark's linearised Whipple bicycle and its eigenvalues (Meijaard, Papadopoulos, Ruina & Schwab, *Proc. R. Soc. A* 2007); without the wheels' spin it is unstable at every speed, while Kooijman et al.'s skate bicycle is stable without it (*Science* 2011 and its supplement) | equilibrium, angular momentum | Velokreisel, in part (a spinning wheel balanced on a rod) |
| 2 | The theremin | A hand near the antenna raises the tone, nothing touched. | Two oscillating circuits, f = 1/(2π√(LC)), the hand a ball before a wall; a player's instrument by its maker's guide: about 285 kHz, a difference up to about 3 kHz, the hand less than a picofarad (Moog 2003) | electricity, sound | Theremin (Klangwelten) |
| 3 | The spikes in the ferrofluid | Above a certain field the flat surface of a magnetic liquid breaks into spikes about a centimetre apart. | The Rosensweig instability: onset 17.22 mT and λ_c = 9.98 mm for the fluid APG512a, measured 16.75 mT (Gollwitzer et al., *J. Fluid Mech.* 2007); the growth rates (Lange et al.) | electricity, equilibrium | Ferrofluid-Aquarium |
| 4 | The compass needles | Compass needles close together turn one another into rows and patches. | The dipole field; the ground-state energies of dipoles on the square and the triangular lattice, −2.549 and −2.759 (Batle & Ciftja, *Sci. Rep.* 2020) | electricity | 847 Kompassnadeln |
| 5 | The warm front | Cold air pushes under warm; where the warm air is lifted, a cloud forms. | A lock-exchange current at ½·√(g′H) (Benjamin 1968, through Politis & Priede); the lapse rate g/c_p; the cloud base 125 m per kelvin of dew-point spread (Espy; Lawrence, *Bull. Am. Meteorol. Soc.* 2005) | heat, flow | Warmfront, in part (the fog already in the warm air) |
| 6 | The breakfast egg | How long for a soft egg, and why longer on the Jungfraujoch, where water boils at 88.5 °C? | Heat conduction into a sphere; Williams's formula t = β·M^(2/3)·ln(0.76·(T_egg − T_water)/(T_yolk − T_water)), β = 27 s/g^(2/3) (University of Exeter); the boiling point by the barometric formula and Antoine's | heat | – |
| 7 | When does the ice hold? | Ice on a lake grows with the square root of the frost days; the Swiss Lifesaving Society waits for 10 to 12 cm before ice is opened. | The Stefan problem (Stefan 1889) with the air's heat transfer and snow (Zhaka et al., *J. Glaciol.* 2022); the Corps of Engineers' rule of thumb (CRREL 2004); Neumann's exact solution. What ice carries is not said: Gold's formula is for ice roads | heat | – |
| 8 | The felt temperature | At −5 °C and 30 km/h of wind, the face feels −13 °C. | The wind chill index of 2001 and its face model, calm being a walking pace (Bluestein & Osczevski 2002); Environment Canada's chart and risk bands; the NWS formula | heat, perception | – |
| 9 | The hollow face | A hollow mask looks raised and turns to follow the visitor, overtaking. | A hollow face turned one way gives the picture of a raised one turned the other, so it seems to turn twice as fast (Gregory, *Phil. Trans. R. Soc. B* 1997) | perception | Hohlkopf |
| 10 | The blind spot | One eye on a cross: at one distance the dot beside it vanishes. | The optic disc 15.5° to the temple side and 1.5° below the fovea (Rohrschneider, *IOVS* 2004), about 5.5° × 7.5°; the screen measured against a bank card (85.60 mm, ISO/IEC 7810) | perception | Blinder Fleck |
| 11 | The slanting mortar lines | Parallel rows of tiles look slanted, most with grey mortar. | Gregory & Heard, *Perception* 1979; a difference-of-Gaussians filter at the eye's scale (Nematzadeh & Powers); wide mortar reverses the tilt (Earle & Maskell 1993) | perception | Schiefe Kacheln |
| 12 | How many in the jar? | One guess is far off; the middle of many is close, though not exact. | Galton's ox (*Nature* 1907) as Wallis re-read it (2014): median 1208 lb, the ox 1197 lb; guesses of a count log-normal and leaning (Kao et al., *J. R. Soc. Interface* 2018) | chance | Weisst Du wieviele Smarties stehn, in part (it counts a hundredth and multiplies) |
| 13 | The three doors | Behind one door a car: switching after the host opens a goat's door wins two times in three. | Selvin 1975 and vos Savant, as Wikipedia gives them; n doors (Ferguson); "Monty Fall", 1/2 (Rosenthal, *Math Horizons* 2008) | chance | – |
| 14 | The sticker album | How many packets of five to fill an album of 680, alone or swapping? | The coupon collector, n·Hₙ, and the exact chain: 963 packets for 680; Sardy & Velenik (Geneva, 2010): 931 for their 660 | chance | – |
| 15 | The forest fire | Trees planted at random: past a density near 59.3 % the fire crosses the forest. | The site-percolation threshold 0.592746 (Newman & Ziff, *Phys. Rev. Lett.* 2000); a square crossed with chance 1/2 at it (Cardy 1992; Langlands et al. 1994); the triangular lattice's 1/2 | chance, geometry | – |
| 16 | Galileo's bells | A ball rolls past bells down a slope: an even beat needs spacings 1 : 3 : 5 : 7. | Galileo's *Discorsi* (1638, in Crew & de Salvio's translation); a rolling ball's a = g·sin α/(1 + (2/5)·(r/r_c)²) in a groove | sound, momentum | Im Rhythmus ist die Kraft |
| 17 | The ball launcher | Two wheels throw a ball; turning at different speeds, they give it spin and it curves. | Rolling contact, v = (v₁ + v₂)/2 and ω = (v₁ − v₂)/(2r); a baseball's lift (Sawicki et al.'s fit, through Nathan, *Am. J. Phys.* 2008, and Meyer & Bohn) and drag (Kagan & Nathan 2014); Nathan's 21 in after 55 ft | momentum, flow | Zwei Räder und ein Ball, in part (no flight) |
| 18 | The dancing hose | With little water the hose's end sways; turned full on, it whips. | The flutter of a hanging pipe conveying fluid, u_cr ≈ 6.1 (Dehrouyeh-Semnani, after Païdoussis); Beck's column, 20.05; a garden hose's stiffness as measured by Guo et al. | momentum, flow | Tanzender Wasserschlauch |
| 19 | The coloured shadows | Red, green and blue lamps throw shadows of six colours. | Additive mixing of the sRGB primaries, the sRGB curve, mixtures on a line in the CIE 1931 chart | light | Farbige Schatten |
| 20 | Coriolis at the billiard table | Struck without spin, the balls part at a right angle; rolling, the cue ball bends to at most 33.7°. | Coriolis's parabola (1835); Alciatore's technical proofs (the 90° and 30° rules, the maximum 33.75° at a cut of 28.1°); the sliding distance 12/49·v²/(μg) | momentum, angular momentum | – |

In reserve, each with a model: the depth amplifier (Tiefenverstärker), the
tea-leaf paradox (Teetassen-Experiment), the vortex street (Strömungswanne),
superconducting levitation, the terrella, the vestibular illusion (Steigend
sinken), the Hermann grid; and the sixth series' reserve.

The open points, settled with the series' start:

- **One release** for the twenty, as with the fourth to sixth series, and one
  start date, `SEVENTH_SERIES`, the deploy's day (or the day after, if that
  is a round's Monday).
- **No new topic:** the twenty fit under the thirteen there are.
- **"Inspired by" only where it holds,** checked per exhibit against the
  museum's own description; the seven classics stand without the line.
- **The sources are read before an exhibit is built:** the references above
  were written from memory; each check case quotes its source, and a
  reference that does not hold is replaced or its claim dropped.
- **Sound** (the theremin, Galileo's bells): muted until the reader turns it
  on, as Doppler's and Rubens' are.
- **No brand in a title:** the jar's sweets and the album's stickers are
  named as what they are, not by their makers.
- **The size limits hold from the first line:** each page is split into its
  play, its text and its drawings, as the 100 are since 2026-12-12.

## The eighth series: fifteen more exhibits, the inverted pendulum among them (decided 2026-12-15)

Fifteen exhibits, built as the 120 are, in one release with the uniform held
answers (below). Marcel, 2026-12-15: "Zusammen mit 14 neuen Experimenten. Das
inverse Pendel ist das 15.", then, on the proposal: "Vorschläge passen", and
for the pendulum "Gleich alle Stufen mit dem aufschaukeln von 2 und 3
Gliedern." The 120 leave eight topics at twelve and three at thirteen; after
the fifteen, the eleven stand at 14 or 15, oscillation and energy unchanged:

| Topic | 120 | +15 | 135 |
| --- | --- | --- | --- |
| perception | 12 | 3 | 15 |
| electricity | 12 | 3 | 15 |
| light | 12 | 3 | 15 |
| geometry | 12 | 3 | 15 |
| equilibrium | 13 | 2 | 15 |
| angular momentum | 13 | 2 | 15 |
| momentum | 12 | 2 | 14 |
| chance | 12 | 2 | 14 |
| heat | 12 | 2 | 14 |
| sound | 12 | 2 | 14 |
| flow | 13 | 1 | 14 |
| energy | 15 | 0 | 15 |
| oscillation | 20 | 0 | 20 |

Twelve of the fifteen have a model in the museum's Explorer list (as saved on
2026-12-03); the random walk, the drinking bird and the pendulum are classics.
Checked as each was built: ten show what an exhibit there shows, the
superconductor and the sinking platform only in part, so with Kapitza's now in
part the line "most … inspired by" holds of 84 of 135 clearly, 99 with those in
part. Two titles were the museum's own words and were renamed («Mensch als
Zeiger» → the sundial you stand in, «Tinten-Fraktale» → the branching ink),
three more before they were built (the depth amplifier, rising while sinking,
the fire tornado).
The museum's «Invertiertes Doppel-Pendel» is held up by a shaking base, which
is the Kapitza pendulum's mechanism, not a controller's: the Kapitza page may
now name it, and the controlled pendulum stands without the line. The rows were
written from memory; each builder reads the sources first, and the rows are
rewritten from what they said at integration.

| # | Exhibit (id) | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 1 | The inverted pendulum (cartpole) | One, two or three links on a cart, upright: a controller moves the cart so they stay up, and swings them up from hanging. | Lagrange's equations of the n-link pendulum on a cart, √(g/l) for one link; the zero-order hold and the discrete Riccati equation (solved by doubling: plain iteration drifts); the latency planned into the gain, so the verdict is a run, not the eigenvalues; energy swing-up of one link (Åström & Furuta, IFAC 1996), with a centring term for the rail; two and three links on paths found offline and held by a time-varying LQR (Glück, Eder & Kugi, *Automatica* 2013; Käpernick & Graichen 2013): 42 cm of rail for two, 30 cm for three | equilibrium | – (see above) |
| 2 | Eyes three metres apart (depth) | Mirrors set far apart widen the eyes' distance from 65 mm to almost 3 m: the world looks like a model, depth seen out to 20 km instead of 450 m. | Helmholtz's telestereoscope (*Ann. Phys.* 1857): a base b shows the scene shrunk by 65 mm / b; the vergence angle; a stereo acuity of 30″ (Coutant & Westheimer 1993) | perception, light | Tiefenverstärker |
| 3 | The sparkling grid (hermann) | Grey spots at a white grid's crossings; with white discs on them, black dots flash. | A difference of Gaussians, today's form of Baumgartner's account, with Spillmann's field sizes (*Perception* 1994); wavy lines undo the spots (Geier et al., *Perception* 2008), and the filter explains neither that nor the flashing dots, and far out makes the crossings brighter: the page says so | perception | Szintillierendes Hermann-Gitter |
| 4 | Sinking with closed eyes (sinking) | On a sinking platform, eyes closed: the start is felt, the steady sinking not, and the stop as rising. | The otoliths sense the specific force; upright thresholds 0.065 m/s² up, 0.067 down (Nesti et al. 2014; Benson's 0.154 was lying down); the felt speed leaks with 2 s, a tilt's time constant (Correia Grácio et al. 2013), assumed for up-and-down | perception, momentum | Steigend sinken, in part (it also names the feet's and the joints' senses) |
| 5 | The floating superconductor (superconductor) | A cooled superconductor floats above a magnet, or hangs below it, locked in place. | Kordyuk's frozen-image model (*J. Appl. Phys.* 1998): a mirror image pushes, the frozen one pulls back; the dipole force; YBCO's 93 K against nitrogen's 77 K | electricity, equilibrium | Supraleitung, in part (its text names neither floating nor hanging) |
| 6 | The terrella (terrella) | Electrons rain on a magnetised globe; light glows in patches within two bands round its poles. | The gyroradius; the dipole field; Störmer's length and forbidden region (Shepherd & Kress, *Space Weather* 2007), held by a Boris step turned over the mean of two steps | electricity, light | Terrella |
| 7 | The coin sorter (coins) | Magnets swept under coins throw them off; aluminium flies farthest, not silver. | The eddy-current lift and drag on a thin plate, w = 2/(μ₀σd) (Reitz 1970; Kraftmakher, *Eur. J. Phys.* 2008); slow sweeps sort by σ/ρ, fast ones by less; the Swiss coins' alloys (Swissmint) | electricity, momentum | Sortiermaschine |
| 8 | The sundial you stand in (sundial) | One stands on today's date on a scale; the shadow shows the true local time, 25 min 5 s and the equation of time off the clock in Winterthur. | The analemmatic sundial (Budd & Sangwin; Wikipedia): hour points at M·sin H, M·sin φ·cos H, the date at M·tan δ·cos φ; the Sun and the equation of time after the US Naval Observatory's approximation | geometry, light | Mensch als Zeiger |
| 9 | The branching ink (ink) | Ink between two plates grows branching fingers. | Diffusion-limited aggregation (Witten & Sander 1981), dimension about 1.71 off the lattice (Halsey 2000; a square lattice drifts to 3/2); the fastest-growing finger λc = πb√(σ/µV) (Saffman & Taylor, through Ristroph et al. 2006); the finger's half width (Saffman 1986) | chance, geometry | Tinten-Fraktale |
| 10 | The random walk (wander) | A walker who steps at random comes home for sure on a line or a street grid; a bird in space, only one time in three. | Pólya's recurrence theorem (1921), the return chance in space 0.3405 (MathWorld); the exact home chances and the first returns by Novak's renewal (*Am. Math. Monthly* 2014); Durrett's sums | chance | – |
| 11 | The fire whirl (tornado) | A flame in a ring of slanted slats turns into a whirl twice as tall as the plain flame and more. | Heskestad's flame height (NRC NUREG-1805); the Rankine vortex; the whirl's height 3.4·D·√Γ* measured on a tabletop (Hartl, Blackburn & Smits 2014; Lei et al.'s constants could not be read); Rayleigh's criterion on angular momentum (Tohidi, Gollner & Xiao 2018) | heat, angular momentum | Feuer-Tornado (far taller there; the page stays at tabletop scale) |
| 12 | The drinking bird (bird) | A toy bird dips its beak into water again and again, by itself; in saturated air it stops. | Güémez et al.'s measured bird (*Am. J. Phys.* 2003); Stull's psychrometric wet bulb; NIST's Antoine for dichloromethane; Carnot's limit; the model dips too often in humid air, as they found the bird fans itself | heat | – |
| 13 | The echo tube (echo) | A shout into a long tube comes back late and changed; a clap returns with a falling whistle. | The delay 2L/c; Kirchhoff's wall loss (Rienstra & Hirschberg); the open end's reflection and 0.6133·a (Silva et al. 2009); the first cross mode's cut-off 1.841·c/(π·d), 503 Hz in a 40 cm tube | sound | Echorohr |
| 14 | The vibrating drumhead (drum) | A round membrane rings; under a strobe its rings and spokes stand still. | The circular membrane's modes, f = j_mn·c/(2πa), 1 : 1.593 : 2.136 : 2.295 (Wikipedia; Russell, Penn State); the strobe's aliasing | sound, geometry | Schwingendes Trommelfell |
| 15 | The tea leaves (teacup) | Stirred tea: the leaves gather in the middle of the bottom, not at the rim; a cup spun up sends them out. | Einstein 1926; the Ekman spiral's inflow at the floor, 45°, and its thickness; a stirred cup stops as ω₀/(1 + t/2τ)² (Davidson & Pothérat 2002), a turning cylinder by Greenspan & Howard (1963) | flow, angular momentum | Teetassen-Experiment |

In reserve: the laser's conic sections, the light spiral, the vortex street
(Strömungswanne), the oscillating reaction in a drum (Chembongo), Euler's
disk's ring, the Penrose tiling, the standing water bell, the birthday
paradox.

The open points, settled with the series' start:

- **One release** for the fifteen and the held answers, one start date,
  `EIGHTH_SERIES`, the deploy's day (or the day after, if that is a round's
  Monday).
- **The pendulum in full:** swing-up of one link by energy control, balance of
  two and three, and their swing-up on a precomputed trajectory, all in this
  release. Derived from the literature; nothing is taken from Kurvenschmiede's
  unpublished code.
- **"Inspired by" only where it holds,** checked per exhibit against the
  museum's own description.
- **The sources are read before an exhibit is built,** as in the seventh.
- **The size limits hold from the first line.**

**The held answers, made one rule.** Of the 78 pages that hold back an answer
behind «Antwort zeigen», five have a button that sets the answer (the
overhang's "farthest", the ramp's "space for an even beat", the resonance's
sweep, the elephant's tilt, the caustic's curve): there the button stands from
the start, as Coriolis's aim since 2026-12-14. Seven hold back a readout that
gives nothing away (the cradle, the metronomes, Kelvin's thunderstorm, the
hollow face, the moon walk, the distorted room, the pulsing reaction): it
stands open. The 66 others hold a real answer and no button sets it; they keep
«Antwort zeigen». The metronomes' "now they agree" waits for them to agree
(Marcel, 2026-12-15: "Ja").

## The ninth series: twenty more exhibits and a ball cannon of five, every topic to seventeen (decided 2026-12-17)

Marcel, 2026-12-17: "Starte einen neuen Lauf mit neuen Experimenten. Welche
20 Experimente würden als nächstes auf dem Plan stehen?", then, on the
proposal: "Haben wir die Impulsschleuder nicht schon? Aber vielleicht das
Experiment auf bis zu 5 Bälle erweitern. … Ansonsten so bauen." The stacked
balls are the ball cannon's (`cannon`, one to three balls), so the proposal's
sixth row went. Asked whether the cannon should take five (the cost, measured:
the server's part, the cascade up to the launch, from 0.12–0.20 s to
0.26–0.41 s, 1.2 s at worst; the browser's whole drop from 0.2 s to 0.4–0.8 s;
an engine change unchecks the cannon) and what should stand in the sixth place
instead, he said: "Ja, Kugelkanone auf 5 Bälle und Solarmobile als Nummer 20".
The 135 leave every topic but oscillation at 14 or 15; with the twenty below,
all but oscillation stand at 16 to 19:

| Topic | 135 | +20 | 155 |
| --- | --- | --- | --- |
| flow | 14 | 3 | 17 |
| chance | 14 | 3 | 17 |
| heat | 14 | 3 | 17 |
| sound | 14 | 3 | 17 |
| momentum | 14 | 2 | 16 |
| perception | 15 | 2 | 17 |
| electricity | 15 | 2 | 17 |
| angular momentum | 15 | 2 | 17 |
| energy | 15 | 2 | 17 |
| equilibrium | 15 | 3 | 18 |
| light | 15 | 4 | 19 |
| geometry | 15 | 3 | 18 |
| oscillation | 20 | 0 | 20 |

Eighteen of the twenty have a model in the museum's Explorer list (as
fetched on 2026-12-17, 514 entries); the tablecloth trick and the birthday
paradox are classics. Checked as each was built: fifteen show what an exhibit
there shows, the vortex street, the air cushion and the Penrose tiling only in
part (a tank with eddies behind several bodies; paper things built to float; a
tiling laid by hand), so the line "most … inspired by" holds of 99 of 155
clearly, 117 with those in part. A title that was the museum's own words was
renamed before it was built (the rattleback's «Wackelstein»), and "the hot
mirror", a filter's name, became the mirror's hot spot. The rows were written
from memory and are rewritten here from what the builders read.

| # | Exhibit (id) | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 1 | The vortex street (vortex) | Behind a round rod in a stream two eddies stand still; from Re ≈ 47 they break away by turns, left and right, and swim off in two staggered rows. | The onset Re ≈ 47 (Wikipedia, after Jackson 1987 and Provansal et al. 1987); Roshko's St = 0.212·(1 − 21.2/Re) and 0.212·(1 − 12.7/Re) (NACA Report 1191, 1954); the eddies from Re 6.29 (Sen, Mittal & Biswas 2009), 0.93 D at Re 20 (Coutanceau & Bouard); Kármán's h/λ = 0.281 (Lamb §156); the street at 0.81·U (Kim & Wu 2017) | flow | Strömungswanne, in part |
| 2 | The vortices in the gap (couette) | Two cylinders with water between: once the inner one turns faster than a limit (2.27 turns a minute here), the water breaks into stacked rings, each as tall as the gap; with the outer turning along at η² of its rate or more, or the inner still, they never come. | Couette's profile and Rayleigh's criterion (Wikipedia, after Davey 1962, Rayleigh 1917, Chandrasekhar); the onset as the least eigenvalue of the linearised equations by Runge–Kutta shooting (94.73 at η = 0.8); the narrow gap against Taylor's thin-gap 1708 (1707.76 as μ → 1) and k_c = 3.117 (Bian et al. 2026); the wide gap against Esser & Grossmann's eq. (7), 3 % above; Taylor 1923 not readable | flow, angular momentum | Doppelwand-Zylinder |
| 3 | The stone that spins back (rattleback) | Spun one way it turns on; the other way it pitches end over end, stops and turns back: anticlockwise after 1.37 turns (3.6 s), clockwise only after 10.9 turns (25.9 s). | Kondo & Nakanishi 2017 with Garcia & Hubbard's parameter set (ω_p 1.44 and ω_r 0.602·√(g/a), K_p 0.553, back at ≈112 and ≈810 t̃); Garcia & Hubbard 1988; Walker 1895 | angular momentum, equilibrium | Chembongo |
| 4 | Floating over graphite (graphite) | A magnet cube in a box with a graphite floor under a ring magnet: lowered, the ring lifts it off the floor, where it floats at most 2.25 mm up, within a window of 16.24 mm of the ring's height; lower still, it shoots up to the lid. | Simon, Heflinger & Geim 2001 (the image χ/2, one slab's force and gradient, eqs. 20–21; the ring's field, eq. 34; Table I's χ⊥ = −450·10⁻⁶); Earnshaw through Simon et al. and Berry & Geim 1997 (the frog's 1400.9 T²/m) | electricity, equilibrium | Magnetisches Gleichgewicht |
| 5 | Power from the legs (pedal) | A rider turns a generator; switching the cup's heater on makes the pedals heavy at once. 100 W boil 2.5 dl in 24.7 minutes and 142 kcal; from the socket the same heat costs 0.65 Rappen. | "Human power" (75 W a shift, 50–150 W and 440 W an hour, the muscles' 25 %); water's 4184 J/(kg·K) and Newton's cooling with the heater (derived); a DC generator's E = kω, τ = kI and Joule's I²R (machine assumed); ElCom's 2027 median, 26.5 Rp./kWh | energy, electricity | Tretgenerator |
| 6 | Solar cells in a row (solar) | A lamp on four cells in series turns a little motor (1301 rpm at 30 cm); cover nine tenths of one cell and it stops; a bypass diode on each cell keeps it above 1152 rpm. | PVEducation's single-diode cell and its commercial parameters, the series string (V1 + V2 = 0), the hot spot and the bypass diode; Green's fill factors; the DC motor's I = (V − kω)/R; Shockley & Queisser (30 % at 1.1 eV; about 32 % for silicon) | energy, light | Solarmobile |
| 7 | Floating on air (hover) | A disc lifts where the table's air pressure exceeds its weight per area (paper 0.78 Pa, the puck 52 Pa) and, pushed at 1 m/s, glides 47.5 m where the bare table stops it after 17 cm. | Leishman's plenum model (Δp = W/A, Bernoulli's leak, momentum drag ṁV; ERAU); plane Poiseuille flow in the film (derived); Couette shear; an orifice's C_d 0.61; the drag equation; v²/(2μg) | momentum, flow | Luftkissen, in part |
| 8 | The tablecloth trick (tablecloth) | Jerked away, the cloth leaves the plate nearly where it stood; pulled slowly, the plate comes along and falls. 3.07 m/s keeps it under 2 cm. | The German IPhO selection's «Zaubertrick» (2024): v_min = (√(1+μ_D/μ_T) + 1/√(1+μ_D/μ_T))·√(Rμ_D g/2) = 1.1 m/s, the slide (u²/2g)(1/μ_D+1/μ_T), κ ≥ 1; UCSB's measured μ_k 0.16; the friction's impulse μ_D·m·g·t (derived) | momentum | – |
| 9 | Muons in the mist (cloud) | Tracks of muons, about one a square centimetre a minute, and short thick alphas from radon, in supersaturated alcohol vapour above a plate colder than −25 °C; without time dilation hardly any muon would reach the ground. | PDG 2022 (1 cm⁻² min⁻¹, cos²θ, 15 km, 2.4 GeV → 15 km); Frisch & Smith 1963 (8.4; 563 → 412 an hour); Geiger's rule against NIST ASTAR; Antoine through the CRC points, Clausius–Clapeyron against 44.0 kJ/mol | chance, heat | Nebelkammer |
| 10 | Cracking Caesar's shift (caesar) | A text shifted on the wheel is cracked from its letters' counts; German nine times in ten from 14 letters, the commonest letter alone not at 100. | Wikipedia's example; Beutelspacher's German shares (Lewand's English); Pearson's χ² over the 26 shifts (Practical Cryptography's key 7); Shannon's unicity distance, 26! keys | chance | Das Rad Caesars; Knack den Code, in part |
| 11 | The birthday paradox (birthday) | People enter a room one by one and pin their birthdays on a calendar; among 23 two share one with 50.73 %; three on one day need 88, someone with your birthday 253 others. | Wikipedia "Birthday problem" (0.507297; 1 + Q(365) = 24.61659; 253); Diaconis & Mosteller 1989 (88 for three, after McKinney and Levin); US births 2000–2014 (SSA via FiveThirtyEight): still 23, three from 87 | chance | – |
| 12 | The tuning fork's pure tone (tuningfork) | Struck hard, the clang's overtones at 6.27 and 17.55 times the fundamental die within a second or two; the pure tone stays, quiet close by at about 55° from the tines' line, and across them far off. | The clamped beam's roots (Wikipedia); Russell 2000's linear quadrupole (54° and 5 dB at kr = 0.39); Russell 2020's 6.26 and the clang's node; a fork's Q ≈ 1000 | sound | Grosse Stimmgabeln |
| 13 | The sounding bars (xylophone) | A ball rolls down over eight bars on a slope and plays a tune; a bar's overtones stand at 2.76 and 5.40 times its tone and an octave up takes L/√2, 29 % shorter, until an undercut tunes them 1 : 3 : 6 or 1 : 4 : 9. | The free–free beam's roots (Wikipedia); a uniform bar's nodes at 22.4 % (Vibraphone); Murata, Matsumoto & Nakamura 2023's measured rosewood bars; Orduña-Bustamante 1991's parabolic undercut; the rolling ball's a = g·sin α/(1 + 2/5) | sound | Kugelbahnmusik |
| 14 | The talking tubes (vowels) | One reed's buzz through tubes shaped inside like a vocal tract comes out as a, e, i, o or u; a straight 17.5 cm tube gives 490, 1471 and 2452 Hz. | A closed tube's (2n−1)·c/4L with the speed of sound; Levine & Schwinger's end correction; Story's MRI tract against his calculated formants (JASA 2008); Arai's plate tubes (Acoust. Sci. & Tech. 2007) against Hillenbrand et al.'s 45 men (JASA 1995) | sound, perception | Vokaltröten |
| 15 | The pupil and the light (pupil) | One eye lit, both pupils narrow alike; of the eight decades from a moonless night to noon the pupil takes a factor of 12.3 (at most 17.1, at 20), the retina the rest. | Watson & Yellott's unified formula (*J. Vision* 2012): Stanley & Davies' D_SD of F = L·a·M(e), M(1) = 0.1, aged from 28.58 years; their Figures 17 (4.839 mm) and 19 (slope 0.836772); Winn et al.'s line; the troland T = L·p | perception, light | Automatische Augenblende |
| 16 | The Magdeburg hemispheres (magdeburg) | Pumped stroke by stroke, the air presses the halves together: 17.9 kN at 50 cm with a tenth of the air left after 79 strokes, more than 22 horses' steady pull; 19.9 kN with none. | (p₀ − p)·π·r² (English and German Wikipedia); the pump's strokes by Boyle's law with a dead space, p* = p₀·d/(v + d) (derived; *New International Encyclopædia* 1905); Watt's 180 lbf a horse, one team's pull (German Wikipedia; Guericke 1672, III.23); the standard atmosphere at the Säntis | heat, equilibrium | Magdeburger Kugel |
| 17 | The mirror's hot spot (hotspot) | A concave mirror gathers a heat lamp's light into the lamp's image, not the focus: there the hand gets hot and the whole mirror glows. | The mirror equation and magnification; radiance kept along the rays, E = R·L·π·sin²θ (étendue); Philips' 92 % and the reflector's doubling; Sunlight's 48.5 MW/m² limit; Stefan–Boltzmann for a black card | heat, light | Heisses Licht |
| 18 | Conic sections of light (conics) | A laser beam circling on a cone draws a circle, an ellipse, a parabola or a hyperbola's branch on a screen the visitor turns; parallel to the beam, the line no longer closes. | ε = cos β/cos α, p = s_z·tan α, the vertices x₁,₂ and the parabola's x_S = s_z/tan 2α (Wikipedia de, "Kegelschnitt"); Dandelin's spheres: foci, directrices, \|PF₁\| ± \|PF₂\| = 2a (Wikipedia, "Dandelin spheres", "Dandelinsche Kugel") | geometry, light | Kegelschnitt mit Laser |
| 19 | Kites and darts (penrose) | Two shapes, kite and dart, cut again and again from a sun or a star: after five cuts 445 kites to 275 darts, the ratio tending to φ; the pattern never repeats. | Wikipedia (after Gardner 1997): the substitution matrix [[2,1],[1,1]]ⁿ with Fibonacci numbers, the area ratio φ, the seven vertex figures, the ace; de Bruijn 1981's rhombs with Austin's thick:thin = τ (derived) | geometry | Penrose Parkett, in part |
| 20 | One shadow for every triangle (triangles) | Four cardboard triangles (equilateral, right-angled, long and thin, obtuse), each held right in a point lamp's light, throw a shadow that covers an equilateral triangle on the wall; from a lamp too close, shapes with two angles below the light's spread cannot. | The perspective-three-point problem (Grunert 1841, as given by Haralick et al. 1994; Wikipedia's P3P); the intercept theorem; the cross-ratio kept by central projection (Wikipedia, "Zentralprojektion") | geometry | Alle Dreiecke sind gleich |

In reserve: the bathtub vortex (Auslaufwirbel), the standing water sheet, the
slow bubbles, the settling column, the light spiral, Newton's rings, Iceland
spar, the grease-spot photometer, the cat's eye, «Was alles in den Würfel
passt», the prisoner's dilemma (Wer ist zuerst oben), three balls on a string,
the surface tension ring, the eye model; and the earlier reserves' escapement,
bell in a vacuum and tautochrone.

**The ball cannon takes one to five balls** (`cannon`, an engine change: its
check of 2026-12-01 is undone, and Marcel checks it again). The default stays
the museum's three; the page sets the textbook's (2ⁿ − 1)·v, 31·v and 961 times
the height for five, against what the contacts and the air leave (measured with
the limit lifted: 9.5 m from a 1 m drop, three balls 4.0 m). The browser
computes the drop in slices while it already falls, and the server's worst case
with five balls is swept and bounded.

The open points, settled with the series' start:

- **One release** for the twenty and the cannon, one start date,
  `NINTH_SERIES`, the deploy's day (or the day after, if that is a round's
  Monday). The 28 minor and patch updates (`build/deps-minor`) ship with it.
- **"Inspired by" only where it holds,** checked per exhibit against the
  museum's own description.
- **The sources are read before an exhibit is built,** as in the eighth.
- **The size limits hold from the first line.**

## The tenth series: fifteen more exhibits, every topic to nineteen (decided 2026-12-18)

Marcel, 2026-12-18: "Wir können die nächsten 15 Exponate planen". The
proposal put the three topics the 155 leave thinnest first: momentum (16) took
three, every topic at 17 two, equilibrium and geometry (18) one each, light
(19) and oscillation (20) none. On it he asked: "Tautochrone gibt es doch auch
schon bei den Rampen. Sollte es herausgezogen werden? Was sind Newtons Ringe?
Was ist die Hemmung der Pendeluhr?" The tautochrone stays in the race of the
curves (`race`, the cycloid valley, its own section and check): an exhibit of
its own would show the same and change `race`'s engine. For the fifteenth
place, between the slow bubbles, Newton's rings and the escapement, he chose:
"Die langsamen Blasen. Bitte beginnen mit der Umsetzung". With the fifteen,
every topic stands at 19, flow and oscillation at 20:

| Topic | 155 | +15 | 170 |
| --- | --- | --- | --- |
| momentum | 16 | 3 | 19 |
| flow | 17 | 3 | 20 |
| chance | 17 | 2 | 19 |
| heat | 17 | 2 | 19 |
| sound | 17 | 2 | 19 |
| perception | 17 | 2 | 19 |
| electricity | 17 | 2 | 19 |
| angular momentum | 17 | 2 | 19 |
| energy | 17 | 2 | 19 |
| equilibrium | 18 | 1 | 19 |
| geometry | 18 | 1 | 19 |
| light | 19 | 0 | 19 |
| oscillation | 20 | 0 | 20 |

Ten of the fifteen have a model in the museum's Explorer list (as fetched on
2026-12-17, 514 entries): seven show what an exhibit there shows, the ring
magnets, the prisoner's dilemma and the cube through the cube only in part
(the like poles' steep repulsion without a floating stack; a game for two whose
rules the list does not give; bodies that fit into a glass cube, not through
one); five are classics. So the line "most … inspired by" holds of 106 of 170
clearly, 127 with those in part. Five working titles were the museum's words
or too close to them and were renamed before they shipped: «Strom spüren»
became «Strom in den Fingerspitzen» (`feel`), the three balls on a string «Die
kreisende Schnur» (`whirl`), the bucket radio «Musik aus dem Eimer»
(`bucket`), the slow bubbles «Die Blasen im zähen Öl» (`bubbles`), and the
picture from two patterns «Das geteilte Bild» (`shares`; the museum's subtitle
is «Zwei Muster, ein Bild»). The rows were written from memory and are
rewritten here from what the builders read. Taken out before: the cloud rings
(the smoke ring, `smoke`), the magnet in the copper bars (the falling plates'
eddy currents, `plates`) and the gear melody (the siren's f = n·z, `siren`).

| # | Exhibit (id) | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 1 | The jumping water arcs (arcs) | Smooth jets leap from basin to basin; a valve cuts them into pieces, each flying the whole jet's arc: 2.00 m from a head of 1 m at 45°. An 8 mm jet stays whole 1.54 s of its 0.64 s flight; from a 4.5 mm nozzle up it lands whole. | Projectile motion and Torricelli (Wikipedia); the jet thicker at the top (Bush, MIT notes, lecture 5); the piece's centre of mass (derived); Rayleigh's λ ≈ 9.02·a (Wikipedia, Bush); the breakup from the thermal ripple (Kooij et al., PRL 135, 214001, 2025); calming the flow (Fuller, US 4,795,092) | flow, momentum | Wasserhüpfer |
| 2 | The ballistic pendulum (ballistic) | A tennis ball thrown at 15 m/s sticks in a 1 kg box of sand on 1 m rods, which swings to 15.0° (3.41 cm); off its hard board (e = 0.75) the ball bounces back at 9.82 m/s and the box swings to 26.4°, (1 + e)² = 3.06 times as high, though less energy turns to heat (41 % against 95 %); Robins' musket ball drew his ribbon out 17¼ in at 510 m/s | Robins 1742, Prop. VIII (Hutton's 1805 edition: 42 lb ½ oz, the 1/505, Hutton's rule, 1669 ft/s); English and German Wikipedia's derivations; Wikipedia's coefficient of restitution with the ITF's tennis ball; Wikipedia's 1 m pendulum at 10°, 2.0102 s; DLMF 22.19.3 | momentum, energy | – |
| 3 | The chain fountain (chain) | A ball chain siphons out of a beaker 1 m up and, pushed by the pile as each link starts moving, rises 15.6 cm above it at 3.57 m/s; without the push there is no fountain. | Biggins & Warner 2014 (h₂/h₁ = α/(1 − α − β), the three-bead link's α = 1/6, measured 0.14 h₁); Biggins 2014 (α = 0.12, β = 0.11, the start from rest, eqs. 10–12); Pantaleone 2017 (speed 0.69 of free fall); Mould 2013 as history | momentum | – |
| 4 | The bathtub vortex (drain) | A vortex over a drain, seen from the side: at 4 L/min under 50 cm of water, turning at 5 cm/s along the wall, the funnel is 11.0 cm deep; twice the outflow, twice as deep (22.0 cm); at 18.2 L/min it reaches the drain and draws air; without a swirl there is no funnel; turned as one body (the bucket) the middle sinks only 0.13 mm | Burgers' vortex as Odgaard applied it to a drain (Clemens & Duinmeijer 2016, eqs. 2, 7, 8, k ≈ 6·10⁻⁵); Lautrup's depth ln 2·Γ²/(4π²gc²) and his 2.8 cm (*Physics of Continuous Matter*, ch. 23); Wikipedia's Burgers vortex; Andersen et al. 2003 for the drainpipe and why measured funnels are shallower | flow, angular momentum | Auslaufwirbel |
| 5 | The whirling string (whirl) | Three light balls on a string a motor turns through a small crank: near 21.6, 50.6 and 83.9 turns a minute (pieces of 0.8 m) it flies out as a pendulum of one, two and three parts, the hanging string's own swings; the air ends each whirl, later on the way up than down | Müller 2007 (Laguerre zeros); Kolodner 1955 via Amore, Boyd & Márquez 2023; DLMF 18.16.10; the conical pendulum; the motion integrated | angular momentum | Three Balls on a string |
| 6 | The floating ring magnets (stack) | Ring magnets on a rod, every other one turned over, float one above another: five ferrite rings 13.4 to 27.4 mm apart, the top gap 2.04 times the bottom one (1.50 as point dipoles), as close up the force falls as the 2.5th power, not the dipole's fourth; with eight rings or a push the second gap is the smallest. | Vokoun, Beleggia, Heller & Šittner 2009 (eqs. 6–7, 10; Table 1's measured 2.63 N); the dipole force (Wikipedia, "Force between magnets"); Purdue demonstration 6A-02 | electricity, equilibrium | Magnetische Abstossung, in part |
| 7 | A current in the fingertips (feel) | Two fingertips on two contacts, the voltage raised by a knob: what is felt is the current, from 0.20 mA at a fingertip; with wet fingertips all of Thompson's 70 feel it by 24.2 V, with dry ones only the first from 16.1 V. | Thompson's and Carter & Coulter's fingertip thresholds (Turner, NASA-CR-128422, 1972); Lee's contact resistances; Fish & Geddes; IEC TS 60479-1 via EMF-Portal; Biegelmeier's fingertips | electricity, perception | Strom spüren |
| 8 | The picture split in two (shares) | Two sheets of random dots, each an even grey alone; stacked exactly, light pixels half black and dark ones whole (contrast 1/2): a heart. One dot aside a faint negative (79.2 % against 70.8 %), two dots aside nothing (75 % on both). Either sheet alone shows each of the six patterns with 1/6 on light and dark pixels: Pearson's χ² flags 5.9 % of 1000 sheets 2 at 5 %, mean 5.01 of 5; without chance, χ² = 400. | Naor & Shamir 1994 (EUROCRYPT '94, LNCS 950; their longer version, §2's α and §3's 2 × 2 shares); Wikipedia's "Visual cryptography"; Pearson's χ² test, the χ² table and its mean (Wikipedia); the phi coefficient; visual acuity's 1′ and 1.75 mm at 6 m, the visual angle | chance, perception | Zeichen im Nebel |
| 9 | The prisoner's dilemma (dilemma) | Two players decide round by round to cooperate or to cheat; the visitor plays one of seven strategies, then all seven meet in a round robin and a population, with and without mistakes: always cheat never loses a match, yet comes sixth of seven and dies out by generation 20. | Axelrod & Hamilton 1981 (Fig. 1, condition (1), w = .99654); Imhof, Fudenberg & Nowak 2007 (B.1); Molander's generosity and the proportional fitness rule (Stanford Encyclopedia) | chance | Wer ist zuerst oben, in part |
| 10 | Fire from air (piston) | A piston pushed into a narrow tube squeezes the air until cotton flashes: without loss a squeeze of 3.96 would do (235 °C from 20 °C), but as the wall takes the heat a push of a tenth of a second needs 5.7, one of a second 15.7, one of ten seconds not even 40; at 25:1 in a tenth of a second the air reaches 634 °C (789 °C without loss) and lights cotton up to a push of 2.3 s | Wikipedia "Adiabatic process" (T·V^(γ−1), the 10:1 engine's 753 K, the work integral); UCSB lecture demonstration 52.24 (15:1, 44.3 atm; slow is isothermal); Wikipedia "Fire piston" (about 25:1, 6–7 mm, cotton 455 °F); Oberlin 4B70.10 (paper 506 K); "Char cloth" (349 °C); the TPRC's conductivity of air; the wall's time constant derived (the heat equation's slowest pattern, Newton's cooling) | heat, energy | – |
| 11 | The wire through the ice (wire) | Two loaded wires sink side by side through one block of ice, and the block stays whole; by Nye, copper (401 W/(m·K)) sinks 24 times as fast as stainless steel (14.4), 14.7 mm a minute at 0.5 mm, 5 kg and 10 cm of ice; measured speeds part from it (below 1 bar all slower, above it copper down to an eighth) | Meyer, Bellamy & Rempel 2024 (Nye 1967's eqn. 7); the IAPWS R14-08 melting curve; Telford & Turner 1963's 45 atm; Drake & Shreve 1973's 1 bar (abstract) | heat | – |
| 12 | Music from a bucket (bucket) | A vibrating pin is all but silent; a cup, a jar or a bucket set on its tip sounds loud: at 440 Hz and the same pin speed the bucket is 78.0 dB louder (−17.7 → 60.3 dB at 1 m), its bass thinned below 294 Hz by the open top's short circuit. | A piston's resistance 1 − J₁(2ka)/(ka), ½(ka)² in a wall, half in the open (Aarts 2026, arXiv:2612.01816, 2610.20371); the short circuit as two opposite monopoles, Mellow & Kärkkäinen's free disc (Soares & Debut 2023, arXiv:2403.13401); the sound power level (Wikipedia) | sound | Eimerradio |
| 13 | The bottle organ (bottles) | Eight bottles blown across; their water levels make a scale, three quarters full an octave up. | Helmholtz's f = (c/2π)·√(A/(V·L′)), L′ = L + 1.5·r (Monteiro et al. 2018; Irvine 2004); Monteiro's tea bottle (c = 345(5) m/s), Irvine's 2-litre bottle blown at 106 Hz, Ra Inta's resonator (Wolfe); nearly full, the neck as a pipe, x·tan x = A·L′/V (derived), c/(4L′) full to the neck | sound | – |
| 14 | The cube through the cube (rupert) | Two cubes of one size: a square tunnel runs slantwise through one and the other slides through; along Wallis's diagonal a cube 1.0353 as large passes, along Nieuwland's (2, 2, 1)/3 one 1.0607 as large (3√2/4, 6 % larger); all five regular solids have such passages. | Wikipedia "Prince Rupert's cube"; Steininger & Yurkevich 2023 (Tables 3, 4); Bezdek et al. 2021; Jerrard, Wetzel & Yuan 2017 as they cite it | geometry | Was alles in den Würfel passt, in part |
| 15 | Bubbles in thick oil (bubbles) | Air bubbles rise slowly and nearly round through silicone oil (KF-96, 1000 mm²/s); a 6 mm bubble sent 10 s after a 4 mm one rises 2.25 times as fast (29.4 against 13.1 mm/s) and touches it after 17.7 s, 22.7 cm up, the two rising on as one 6.5 mm bubble; equal bubbles keep their distance; with a rigid surface two thirds as fast | Hadamard–Rybczynski (Wikipedia; Legendre & Zenit 2025, eq. 28) and Stokes's law (Wikipedia); the clean surface in KF-96 (Takemura, Magnaudet & Dimitrakopoulos 2009); Shin-Etsu's KF-96 catalogue; Taylor & Acrivos's shape and drag, the relaxation time d²/(24ν) (Legendre & Zenit); Stimson & Jeffery 1926 via Datt & Elfring 2018; Steinberger, Pruppacher & Neiburger 1968 (abstract) | flow | Langsame Luftblasen |

In reserve: Newton's rings, the escapement (and with it Huygens' cycloidal
cheeks, the tautochrone's use in a clock, linked to `race`), the standing water
sheet, the settling column, the light spiral, Iceland spar, the grease-spot
photometer, the cat's eye, the surface tension ring, the eye model, the bell in
a vacuum. The tautochrone leaves the reserve: `race` has it.

The open points, settled with the series' start:

- **One release** for the fifteen, one start date, `TENTH_SERIES`, the
  deploy's day (or the day after, if that is a round's Monday): Saturday
  2026-12-19. The backend's scale to zero (`deploy/cloudbuild.yaml`, decided
  2026-12-18) ships with it: Marcel, on that commit: "Erst mit dem nächsten
  deploy. Da kommen sicher noch Dinge dazu".
- **"Inspired by" only where it holds,** checked per exhibit against the
  museum's own description.
- **The sources are read before an exhibit is built,** as in the eighth and the
  ninth.
- **The size limits hold from the first line.**

## The eleventh series: twenty more exhibits, every topic to twenty-one (decided 2026-12-19)

Marcel, 2026-12-19, on the tenth series' deploy: "Ja, und danach gleich den
nächsten branch mit 20 neuen Exponaten vorbereiten". Twenty exhibits bring every
topic to 21: the eleven at 19 take two each, flow and oscillation (20) one, so
four of the twenty count in two topics and sixteen in one. The candidates were
checked against all 170 and against the museum's Explorer list (as fetched on
2026-12-17); among those dropped as already built: the edge-runner mill
(Kollergang, `mill`), the electron beam (`beam`), the water bell (`bell`), the
jar of sweets (`guess`), the vortex street (`vortex`), the steel ball's bounces
(`bounce`), Efron's dice (`dice`), and the big ear (Fernhörer), whose
parabolic dish the whispering dishes (`whisper`) already show.

| Topic | 170 | +20 | 190 |
| --- | --- | --- | --- |
| perception | 19 | 2 | 21 |
| electricity | 19 | 2 | 21 |
| energy | 19 | 2 | 21 |
| angular momentum | 19 | 2 | 21 |
| momentum | 19 | 2 | 21 |
| equilibrium | 19 | 2 | 21 |
| light | 19 | 2 | 21 |
| chance | 19 | 2 | 21 |
| heat | 19 | 2 | 21 |
| sound | 19 | 2 | 21 |
| geometry | 19 | 2 | 21 |
| flow | 20 | 1 | 21 |
| oscillation | 20 | 1 | 21 |

Seven of the twenty have a model in the museum's Explorer list that shows the
same (Newton's rings, the Faraday effect, the wire seen two ways, the prism
goggles, the pendulum pumped by its rope, the bell in a vacuum, the corner
reflector), three only in part (glowing gas without a gap for the spark, a
marble wall where a loop can be built, a beam bridge with no plank on its
edge), and ten are classics. So the line "most … inspired by" holds of 113 of
190 clearly, 137 with those in part. The titles are the site's own: the wire's
working title echoed the museum's description and became «Ein Draht, zwei
Gestalten»; the corner reflector is «Die Spiegelecke», neither the museum's
«Spiegel-Reflektor» nor its «Katzenauge». The rows were written from memory
and are rewritten here from what the builders read; where the sources said
otherwise the page says so (the colliding blocks' hits crowd round the heavy
block's turn, and a little loss brings more hits, not fewer; the prism
goggles' after-effect is smaller than what was learned; the heat pad's "about
54 °C" is in no source and was dropped; only the sliding block feels 6 g at
the loop's foot).

| # | Exhibit (id) | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 1 | The rings under the lens (rings) | A curved lens on a flat plate in sodium light: dark and bright rings round the contact, the middle dark; water draws them in to 0.87; Young's oil between crown and flint makes the middle bright, and so does light from below; a flat on a plate with a hollow draws contour lines λ/2 apart; the sodium rings wash out after 493.5 rings and return after 987 | Newton's Opticks II.I obs. 5, 6, 10; Young 1802 and Whittaker 1910 (the half wave, oil of sassafras); Fresnel at right angles and the Airy sum; NIST's D lines; Fizeau's 983 (D'Anna & Corridoni 2018); Wikipedia "Newton's rings", "Optical flat" | light | Newtonsche Ringe |
| 2 | The magnet that turns light (faraday) | Polarised white light through 30 cm of water in a coil (3000 turns, 10 A) between crossed filters: the field turns green light by 8.7°, blue by 13.3°, red by 6.2°, so 2.1 % comes through, bluish; the analyser turned 8.2° further is dark again but for a coloured trace of 0.05 %; reversed, the light turns the other way; there and back the turn doubles (17.5°) | Faraday 1846 (Phil. Trans. 136, §2152–2232, his ratios §2215); Turvey 1993 (water 3.98 µrad/A, λ^−2.1); Vojna et al. 2019 (TGG); Jain et al. 1999 (Malus, λ⁻²); β = V·∫B dz | light, electricity | Faraday-Effekt |
| 3 | One wire, two shapes (cylinder) | A bent wire between two eye points 1 m from its middle: a 30 cm square from the front one, a 30 cm circle from the back; behind the square's corners it comes 17.2 cm towards the front eye, it is 1.79 m long, and 1.1° round (2.0 cm aside) the square is already 5 mm off | Sugihara's crossing of two lines of sight (JJIAM 35, 2018, §2; his ambiguous cylinders, 2nd prize 2016); the pinhole projection (Wikipedia, "3D projection"); the intercept theorem; arc length | perception, geometry | Quadratur des Kreises |
| 4 | Throwing through prism goggles (goggles) | Goggles of 30 prism dioptres turn the view 16.70°: at 2 m the ring is seen 60 cm aside and the first ball misses by that; each throw corrects 11 % of the miss and keeps 99 % of what was learned, so the miss halves every 5.4 throws, settles at a twelfth (4.9 cm) and goes through a 40 cm ring from the 13th throw; with the goggles off after 30 throws the first ball misses 53.5 cm the other way; measured after-effects are smaller than what was learned | The prism dioptre and the thin prism (Wikipedia, "Prism correction"); van der Kooij, Brenner, van Beers & Smeets 2015 (learning and retention fractions, eq. 1.a, after Smith et al. 2006); Spang, Wischhusen & Fahle 2017 (~16° prisms at 2.0 m, scatter 2.2°, first throws 80–87.5 %, after-effects 63–69 %, block means, exponential fits); Fernández-Ruiz & Díaz 1999 (10–30 Δ at 2 m, the after-effect always smaller, Kitazawa's ~9 %); Kitazawa, Kohno & Uka 1995 (abstract); Martin et al. 1996 (abstract only) | perception | Voll daneben |
| 5 | When does the spark jump? (spark) | A centimetre of air in a tube, pumped down: 35.6 kV at normal pressure by Paschen's law (about 30 kV measured, 3 kV/mm), the least 313.7 V at 115 Pa (Naidu's measured 327 V at 0.567 torr·cm), no voltage below 42 Pa; 1 kV lights the gap from 1.23 kPa down to 48 Pa | Paschen 1889 (the product P·δ decides; his air, 0.2–45 cm·cmHg, as dots); English Wikipedia, "Paschen's law" (the formula, the minimum); German Wikipedia, "Paschen-Gesetz" (A, B and E/p ranges of six gases, after Lehr & Ron 2017); Lux's handbook (γ = 10⁻², Naidu's least voltages); Townsend's α | electricity | Plasmasäulen, in part |
| 6 | Pumping by the rope (pumping) | Pulling the rope in as the weight passes the bottom and giving it back at the turning points, twice a swing, makes 1 − cos A 1.166 times larger a pull on a 2 m rope pulled 5 %: past 45° in 35 s with friction. Pulled at the turning points it brakes, a pendulum at rest never starts, and the Botafumeiro's 20.6 m raised 2.9 m passes 82° at the 8th pull. | Butikov 2013 (angular momentum kept, E₂ = E₁((1+m)/(1−m))³, threshold π/(6Q), feedback and reversed phase); McMillan, Blasing & Whitney 2013 ((F_t − F_t′)·Δℓ); Sanmartín 1984 and Fernández González 2015 (Botafumeiro); Wikipedia "Parametric oscillator"; Wirkus, Rand & Ruina 1998 via Cornell slides | oscillation, energy | Phasenpendel |
| 7 | The ball in the loop (loop) | A ball let go on a 60° ramp runs round a 15 cm loop from 37.8 cm (2.7 ρ, ρ = 14 cm for a 2 cm ball); a sliding block from 35.0 cm (2.5 ρ), a hollow ball from 39.7 cm, a ball in a right-angled vee from 41.4 cm (2.9 ρ): the spin takes 2/7 of the energy, more on rails. From 36 cm the ball leaves the track at 157.6° and lands at 247.3°; from below 14 cm it rolls back. At its least start the block is pushed with 6 weights at the bottom, the ball with 4.86 | UCSB lecture demonstration 16.33 (2.5 R, 2.7 R, the rolling radius in its vee, 2.76 R = 0.455 m); Mamola & Dittrich 2021 via Physics Today (right-angled vee, 2.9 R, 58 cm, 91 cm needed); Pendrill 2005 (3g and 6g; loop shapes); Wikipedia "List of moments of inertia", "Rolling", "Vertical loop"; the leave and the flight derived | energy | Kugelbahnwand, in part |
| 8 | The racket that turns over (racket) | A racket (the Wilson T-2000), a phone or a book thrown end over end at 2 turns a second, 3° off: the wobble grows tenfold every 0.21 s, it turns over after 0.38 s and then every 0.77 s, 1.51 turns between; caught after one turn its face has turned 153° (166.8° at best, on the separatrix); thrown 0.0001° off it spins 5.2 turns between flips, 0.83 more for every tenfold smaller wobble (Dzhanibekov's nut); about its length or through its face it never turns over | Euler's equations, 2E and L² kept (English Wikipedia, "Tennis racket theorem"); the growth λ and the iPhone 8 Plus as a box (Wheatland et al. 2021, eqs. 19–20, Table I); Jacobi's elliptic solution T = 4K/a (German Wikipedia, "Euler-Kreisel"); the turns between flips (Mardešić et al. 2020, supplement); the ideal flip π(1 − 0.0732) (Van Damme et al. 2017, eq. 19, Table 1) | angular momentum | – |
| 9 | The top that stands on its head (tippe) | A ball cut off with a stem, its centre of mass below the middle, spun on its round side: Cohen's top (15 g, 2.5 cm, α 0.2) at 100 rad/s lies level after 1.14 s and stands on its head by 12 s, its centre of mass 10 mm higher; seen from above it still turns the same way, about its own axis backwards (−66.25 rad/s, Jellett) | Ueda, Sasaki & Watanabe 2005 (n₁ = 36 rad/s, θ_f = 2.21 rad, level after 2.33 s in Fig. 3); Bou-Rabee, Marsden & Romero 2004 (Theorem 4.1, Jellett's integral); Ebenfeld & Scheck 1995 (1 − α < A/C < 1 + α); Cohen 1977 via Rauch-Wojciechowski & Rutstam 2014 | angular momentum | – |
| 10 | Two blocks count π (blocks) | A light block between a wall and a heavy one pushed at 0.5 m/s: 3 hits with equal blocks, 31 at 100 times the mass, 314 at 10⁴, 3141 at 10⁶, 314,159 at 10¹⁰ (⌈π/θ⌉ − 1, θ = arctan √(m/M)); at 100 the hits crowd round the heavy block's turn (shortest pause 9.98 ms, 4.99 cm from the wall, the light block at 5.00 m/s), the last after 3.93 s; a little loss brings more hits (32 at e = 0.95, 37 at 0.9), and at and below 0.819 they never end; doubles count right to 100¹⁴ and one short at 100¹⁵ | Galperin 2003 (RCD 8, 375: Π(0) = 3, Π(1) = 31, the wedge tan α = √(m/M), Lemma 2, (8.2)/(8.3)); MathWorld "Galperin's Billiards" (⌈π/θ⌉ − 1, 3141 at 10⁶); Brown 2020 (Quantum 4, 357: 31, 3141, 31415926535 at 10²⁰, the turn by 2θ); Wikipedia "Elastic collision", "Inelastic collision", "Coefficient of restitution"; the hit times and the lap's eigenvalues derived | momentum | – |
| 11 | The jump in the sink (jump) | A tap's jet on a flat plate, 3 L/min from a 4 mm bore 20 cm up: the water runs out 0.32 mm thin at 45 cm/s and at 5.49 cm jumps to the 3.83 mm an open edge holds, twelve times deeper and slower (Fr 8.1 → 0.20, Bélanger's 10.9); a 6 mm wall draws the ring in to 4.07 cm, soap lets it out to 6.65 cm; without friction it would stand at 24.4 cm | Watson 1964 via De Cock et al. (the film) and Bush & Aristoff 2003 (eqs. 2.10, 2.11 with the curvature force; 3.1 the jet); Wikipedia "Hydraulic jump" (Bélanger, Froude); Bhagat et al. 2018 and Bhagat, Wilson & Linden 2020 (surface tension, R = 0.2705·R_ST·ζ, H = √(2γ/ρg)); Duchesne, Andersen & Bohr 2019; Duchesne & Limat 2022; Bohr, Dimon & Putkaradze 1993 (abstract) | flow, momentum | – |
| 12 | The rope round the bollard (capstan) | A boat's line round a steel bollard: one turn of climbing rope (μ 0.25) needs 4158 N to hold the boat's 20 kN; each turn divides by 4.81, so three turns hold with 180 N (111 times); once running, three turns stop it only at 262 N (sliding 0.23), or at 3¼ turns; hauling in round the fixed post takes 96.2 kN at one turn; with Euler's 1/3 a turn divides by 8.12 and a twelfth of a livre holds 1000 livres at 4½ turns; a thicker post changes the press on it (1333 N/cm at 15 cm), not the hold | Euler 1769 (Mém. Berlin 18 for 1762, §§ 7–14, his table); English Wikipedia "Capstan equation" (the range; 153,552,935 at 5 turns and 0.6); German Wikipedia "Euler-Eytelwein-Formel" (steel on steel 0.15, 5.9 % at three turns); Kane 2007 (climbing ropes on steel, static and sliding, 93 %); Samson's CoF bulletin (HMPE 0.10, 100 t to 0.7 t on the eighth wrap); Grandgeorge, Sano & Reis 2022 (stiffness) | equilibrium | – |
| 13 | The plank, flat and on edge (girder) | A spruce plank, 200 × 30 mm, across 3 m: flat it sags 4.3 cm under 30 kg and breaks at 273 kg; on its edge 0.97 mm, 44 times stiffer and 6.7 times stronger; the same wood as an I (76×) or a tube (60×) stiffer still; squeezed on top, stretched below | Euler–Bernoulli (Wikipedia: Deflection, Second moment of area, Flexural strength); Galileo 1638, Prop. II and the off-centre rule; wood from German Wikipedia "Holz" (Niemz 1993), steel A36 | equilibrium | Balkenbrücke, in part |
| 14 | Thrown or made up? (runs) | Two rows of a hundred heads and tails, one thrown, one made up: a thrown row of 100 holds a run of six or more in 80.7 % (in 200, Varga's length, 96.5 %), its longest run 6.98 on average (most often 6), its switches 49.5 ± 4.97; someone switching 60 % of the time makes 59.4 switches yet still a run of six in 45.6 %, so people avoid long runs beyond switching more; Schilling's printed rows: thrown 8 (twice), made up 5 | Schilling 1990 (CMJ 21: recursion (1), either face (2), the mean (5), 208/256, his two rows); Révész 1978 (ICM Helsinki §1.1: the experiment is T. Varga's, "runs longer than five"); Falk & Konold 1997 (P(A) = (r − 1)/(n − 1), "about .6", Table 1); Bar-Hillel & Wagenaar 1991 (abstract only); the binomial switches and the 60 % person derived | chance | – |
| 15 | Two losing games that win (parrondo) | Game A's coin wins with ½ − ε, game B's with 1/10 − ε at a capital divisible by three and 3/4 − ε otherwise: at ε = 0.005 each loses (A 0.01 a round; B 0.0087, its bad coin 38.4 % of the time against the 37.7 % at which it would break even); two of A and two of B win 1.39 chips in 100 rounds (0.0147 a round, the bad coin down to 34.7 %), a fair coin choosing 1.29; A B loses, A B A B B wins most (0.0757 a round at ε = 0); two and two stop winning at ε = 0.0121 after 100 rounds | Harmer & Abbott 1999 (Statistical Science 14, 206: eq. 5, Fig. 3, "about 0.012"; Nature 402, 864, first paragraph); Parrondo, Harmer & Abbott 2000 (PRL 85, 5226: 5/13, 245/709); Wikipedia "Parrondo's paradox" (0.3836); Key, Klosek & Abbott 2002 (the products' criterion); Ethier & Lee 2019 (18/709, 2416/35601, 3613392/47747645); Dinis 2008 (ABABB the best) | chance | – |
| 16 | The heat pad with the click (heatpack) | A pad of 150 g of supercooled sodium acetate trihydrate at 20 °C: a click sets 40 % solid at once, its heat lifting the pad to 58 °C and no further; it holds 58 °C for 34.6 min while the rest crystallises, stays above 40 °C for 44.7 min and gives 34.5 kJ (230 kJ/kg) in all; 5 mm of wool keep it at 58 °C for 62.3 min; recharged in boiling water (68.1 kJ) it cools as a liquid past 58 °C after 17.4 min, and clicked at 40 °C it sets 19 % at once and holds 58 °C for 46.8 min | Kong et al. 2016 (264 kJ/kg, 2.8/1.9 kJ/(kg·K), eqs. 1, 3, 7, 230 kJ/kg); Wikipedia "Sodium acetate" and German Wikipedia "Latentwärmespeicher" (58 °C, only up to the melting point); Rogerson & Cardoso 2003 I–III (abstracts: seeds in the disc's cracks, self-start below 256 K); Beaupère et al. 2021 (measured 253 kJ/kg, 2.02/3.26 kJ/(kg·K)); Mydske et al. 2025 (surface 56.2 °C); Wikipedia "Heat transfer coefficient" (1/U = 1/h + d/k) and "List of thermal conductivities" (wool felt); the share c_l·ΔT/L and the plateau derived | heat | – |
| 17 | The strip of two metals (bimetal) | Steel on brass, 0.5 mm each and 100 mm long, straight at 20 °C: warmed by 100 K brass would outgrow steel by 0.082 mm, so the strip bends, brass outside, its tip 6.0 mm up (73 times that), 3.6 mm down at −40 °C; 0.42 mm of steel on 0.58 mm of brass bend most (2.6 % more); a contact 3 mm above closes at 70.1 °C, turned over at −30.1 °C as it cools; invar on brass rises 13.2 mm; a dial thermometer's coil of invar on brass, 0.1 mm each and 300 mm long, turns 2.28° a kelvin | Timoshenko 1925 (JOSA 11, 233) as quoted by Pezzulla et al. (arXiv:1504.03010, App. B; the paper itself not read); Villarceau 1863 via English Wikipedia "Bimetallic strip"; Blonder (arXiv:1702.03243, eq. 6, the best ratio); Wikipedia "Thermal expansion" and "Young's modulus" tables, German Wikipedia "Invar" and "Bimetall"; "Deflection (engineering)"; the arc, the contact and the coil's κL derived | heat | – |
| 18 | The bell under the glass (vacuum) | An electric bell under a glass jar, the air pumped out: 20 dB quieter for each tenfold drop in pressure, 10 at the bell and 10 at the glass, while the speed of sound stays 343.2 m/s; heard 27.4 m off in full air, 2.7 m at a tenth; on a soft pad it stops 52.0 dB down (heard 6.9 cm off) below 255 Pa, on Boyle's stick against the glass only 3.0 dB quieter; the air's own loss counts only near 2.3 Pa, where it stops being a continuum for the 2 kHz ring (2.8 dB against 93) | Boyle 1660, exp. XXVII (read in the 1662 edition: the watch on a thread silent, the bell on a stick unchanged); Hauksbee 1705 (Phil. Trans. 24: the diminution at every stop; 30, 60, 90 yards at one, two, three atmospheres); the UCLA lecture demonstration (the two impedance mismatches); Wikipedia "Speed of sound", "Sound power", "Acoustic impedance", "Mean free path", "Sound pressure"; Tiwari's three media (NPTEL 35, the limp mass law); ISO 9613-1 eq. 5; Fischer & Marques 2013 (R = p/μω); German Wikipedia "Schwingungsisolierung"; Lindsay 1948 and the Physics Teacher notes not read | sound | Glocke im Vakuum |
| 19 | Floating in sound (acoustic) | Two arrays send 40 kHz at each other; foam beads float under the standing wave's nodes, 4.29 mm apart at 20 °C: a 1 mm foam bead needs 139.1 dB, a water drop 155.8 dB, whatever their size; at the least level a bead hangs λ/8 under its node | Gor'kov's potential (1962) as Bruus (Lab Chip 12, 1014, 2012, eq. 27–30) and Andrade, Pérez & Adamowski (Braz. J. Phys. 48, 190, 2018, eq. 37, 40, 41) give it; TinyLev's 8.65 mm at 25 °C (Marzo et al. 2017); Wikipedia's speed of sound and density of air | sound | – |
| 20 | The corner reflector (catseye) | Three square mirrors at right angles, a box's corner: a ray that meets all three goes back exactly the way it came, from any direction. All the light comes back head-on, 45.6 % at 20°, none past 54.7°. A bicycle's PMMA prism returns two thirds head-on and leaks past 19.0° towards an edge; the Moon's fused-silica cube is half as bright at 13° and leaks past 16.6°. Angles 1′ over 90° split the light into six beams 3.27·n·δ off the way back, and 12.0′ in the prism reach a driver's eye 0.85 m over the headlamp at 50 m. 2.57 s to the Moon and back, onto a 13.1 km spot | English Wikipedia "Corner reflector", "Retroreflector" (0.2° at 800 ft), "Total internal reflection", "Snell's law", "Airy disk"; Degnan's SLR school slides 2019 (η(θ), 50 % at 9° and 13°, TIR leaking > 17°, γ = (4/3)√6·nδ); Yoder 1958 (abstract: 3.26θ, 3.26Nθ); US patents 11,124,932 and 6,767,102 (the triangle's dead third, 66 %); Murphy 2013 (385,000.6 km, 2.56 s, 3.8 cm cubes); Eckhardt 1971 (abstract only); the overlap with the turned image derived | geometry | Spiegel-Reflektor |

In reserve: the rocking block, the stone turned on a water film (Tanzende
Steine), the hydraulic ram, the falling chain on a scale, the staircase echo,
Iceland spar, the light spiral, the ringing steel rings (Ringe in Resonanz), the
wave between two liquids (Wellenbalken), the drum that lifts water (Wildwasserrad),
music through the bone (Musik mit Biss), the Curie wheel, the glass that
disappears in oil (Glasstäbe mit Tarnkappe), the pinhole magnifier (Loch-Lupe),
the escapement, Benford's law; and the tenth's reserve.

The open points, settled with the series' start:

- **One release** for the twenty, one start date, `ELEVENTH_SERIES`, the
  deploy's day (or the day after, if that is a round's Monday): Saturday
  2026-12-19, the day the tenth shipped too, so the overview's «Neu» shows
  both series. Marcel, on the finished branch: "Ja, deploy".
- **"Inspired by" only where it holds,** checked per exhibit against the
  museum's own description.
- **The sources are read before an exhibit is built,** as in the eighth to the
  tenth.
- **The size limits hold from the first line.**

## The sidebar and the topics (decided 2026-12-05)

Marcel, 2026-12-05: "eine Sidebar, damit man einen weiteren Eintrag hat, in
dem die Themenbereiche aufgeführt sind, inklusive Beschreibung und
ansprechender Bebilderung". He chose the recommended answer to each of three
questions. This replaces the third stage's header with three links ("a fixed
header with a few entries"); the header keeps the name, the search, the
language and the theme.

- **The sidebar, fixed from 1024 px:** on the left, under the header, about
  15rem wide: Start, Exponate, **Themen** (new), Grundlagen, Über, each with
  an icon. Under Themen are the thirteen topics, each with its icon and its
  count; the group is open while a page of it is. "Zufälliges Exponat" is at
  the foot, small and centred as the kit draws a sidebar's footer, not on the
  line of the entries above it (Marcel, 2026-12-05, from both as pictures:
  "Variante A"). The sidebar folds to a column of icons, and the reader's choice
  is a key in `storage-keys.ts` and a line on the privacy page. The 1160 px
  column holds the content beside it.
- **Below 1024 px, a drawer:** the header's menu button opens the same
  sidebar from the left. On a phone the language and the theme go into it,
  which also ends the header's sideways overflow at the large text sizes. The
  bar along an exhibit page's foot stays as it is.
- **Kit first:** the kit's `AppShell` has this sidebar, but it scrolls in a
  container of its own, assumes the kit's 48 px `TopBar` and brings a phone
  bar of its own, which would stand against the exhibits' bar. UI-Kit is
  asked for the sidebar and the drawer as pieces of their own for a site that
  scrolls the window (2026-12-05).
- **The topics' page, `/topics`:** the thirteen topics as cards, in
  `TOPICS`' order. Each card has a picture, its name with an icon, two or
  three sentences on what it is about and what can be tried here, its count
  and three of its exhibits. A card leads to the catalogue filtered by the
  topic (`/exhibits?topic=…`), which gains a head with the topic's picture
  and text. The front page's "Themen" figure links to the page.
- **The pictures are the exhibits' own drawings:** each topic shows the view
  of one exhibit chosen for it, still, moving under the pointer as the
  exhibit cards do. They follow light and dark and carry no language. The
  link previews are not used: they carry the German title and text.
- **Order:** the topics' page first (until the sidebar, a fourth link in the
  header), then the sidebar and the drawer, then a sweep of every page at
  1440, 1280, 1024, 768, 390 and 360 px, the three text sizes, light and
  dark: the drawing kept in sight on all exhibits, and the front page's first
  screen at 1440×900 with the sidebar beside it.

**More ways in (Marcel, 2026-12-05, of what else would help a reader: "Die
Empfehlung ist gut. Fragen und für den Unterricht finde ich auch gut"):**

- **Neu**, an entry in the sidebar: the exhibits of the latest series, from
  each exhibit's `since`; nothing kept by hand.
- **Two filters on the page of every exhibit, not entries:**
  - **"not tried yet"**, from what this device has tried (`tried.ts`);
  - **the computation's level**, derived from what a page stands on, never
    given by hand: no formula (the chair), school mathematics, and
    differential equations and numerics (`ExhibitEntry.lessons`).
  Trying is the same for every reader, so a level says how deep the
  computation goes, not how hard the exhibit is.
- **Fragen**, an entry: every exhibit's question, without its answer, each a
  way into its exhibit ("Erst spielen, dann rechnen").
- **Für den Unterricht**, an entry: which exhibits suit which subject and level
  at school. It needs texts of its own, which Marcel checks, so a proposal of
  what it holds comes before any of them is written.
- **On a phone, the start and the menu at the top** (Marcel, 2026-12-05, of
  four layouts shown: the header's start and menu; a menu cell in the bar;
  the site's entries in the bar as in the other apps, the parts as tabs at the
  top; two rows at the foot): the header, which stays at the top, holds the
  drawer's ☰ and the name, which leads to the start; the bar along an exhibit
  page's foot stays as it is. A bar holds five at most and the site has ten or
  so ways in; the other layouts cost about 44 px of a 390×844 screen, taken
  from the controls under the drawing kept in sight.
