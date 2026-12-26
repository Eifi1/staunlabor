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

## The twelfth series: twenty more exhibits, every topic to twenty-three (decided 2026-12-21)

Marcel, 2026-12-21, after the eleventh series and the clips: "Bitte die
nächsten 20 vorbereiten". Twenty exhibits bring every topic from 21 to 23: six
of them count in two topics, fourteen in one. The candidates were checked
against all 190 and the museum's Explorer list; most come from the earlier
reserves (the escapement Marcel asked about on 2026-12-18, the stone on a
film of water, the hydraulic ram, the falling chain on a scale, Iceland spar,
the glass that vanishes in oil, the grease-spot photometer, the surface
tension ring, the staircase echo, the Curie wheel, music through the bone,
Benford's law).

| Topic | 190 | +20 | 210 |
| --- | --- | --- | --- |
| every one of the 13 | 21 | 2 | 23 |

The rows are the builders', rewritten after the sources were read.

| # | Exhibit (id) | At the exhibit | To be checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 1 | The pendulum clock's escapement (escapement) | A seconds pendulum kept swinging by 12 lb falling 5 ft in eight days (118 µW, a quarter of it, 29.4 µJ a beat, to the pendulum): at Q 10,000 the swing settles at 3.05° within 3.9 h of a hand's 5°, unhooked it dies to 1/e in 1 h 46 min; Graham's push at the middle costs nothing (the clock loses only its circular error, 15.26 s a day, 1.53 s more with a tenth more weight), a degree before it gains 1.50 s a day, after it loses as much, 23.4 s at Q 2000; the anchor gains 6.32 s and at 2 kg nearly cancels the circular error (0.01 s a day a tenth heavier against Graham's 0.56); a whole percent, 14 min a day, at 0.4 rad | Airy 1826/1830 (the lowest point, the recoil; transcription); Hoyng 2014 (eq. 1, model escapement eqs. 19–20, single impulse C6, working point A); Wikipedia "Pendulum" (Q by counting, 10,000, 15 lb bob, the circular error's series, 3° → about 15 s a day), "Anchor escapement", "Escapement"; Antiquarian Horological Society blog (12 lb, 5 ft, eight days, about 1/8500 W); Headrick | oscillation, energy | – |
| 2 | The wheel turned by heat (curie) | Kishore et al.'s gadolinium ring (50.5/44.5 mm, 1.5 mm) beside a 0.22 T magnet, 10 mm of rim in water at 40 °C, room 20 °C: the rim cold at 227 kA/m, in the water 44 kA/m, 2.56 mN·m at rest; against an assumed drag of 1.5 µN·m·s it turns at 29.5 rpm, the rim back at the magnet at 35.5 °C and out of the water at 35.8 °C, giving 14.3 µW of the water's 0.196 W (0.0073 % where Carnot allows 6.4 %); the same ring in nickel needs a flame: 45.4 rpm at 700 °C, creeping at 580 °C and below, slowed to 12.0 rpm at 900 °C when the whole rim passes 354 °C | Weiss's mean field with Brillouin's function (Wikipedia "Mean-field theory", "Brillouin and Langevin functions", "Curie temperature" β = ½; "Spontaneous magnetization": nickel 0.51); 627 K (Wikipedia, after Kittel) and 293.2 K, 7.55/7.98 µB (Nigh, Legvold & Spedding 1963); Ni 0.61 µB (Wikipedia "Exchange interaction"); Kishore et al. 2019 (ring, 0.22 T, 3.5 J/kg, 5.8 %, ~0.1 %); Tantillo et al. 2023 (W = μ₀∮M dH, η_C); Thompson et al. 2026 (f = (M·∇)B, H − N·M); Wikipedia "Demagnetizing field" (N = ½), "Heat transfer coefficient", "Newton's law of cooling"; the force along the rim, the soft rim's cap and the closed loop derived; the field's shape, the heater's length, the flame's h and the drag assumed | heat, electricity | – |
| 3 | The stone on a film of water (stone) | A granite column of 8 t (foot of 0.5 m radius, 3.70 m tall) on a plinth whose pocket (0.53 of the radius) a pump fills with 20 L/min: 1.76 bar carry it (3.56 bar to lift it first) on a film of 0.132 mm, for 58.8 W; a hand's 100 N for 5 s turn it at 2.38 rpm, held back by 0.34 N at the rim, slowing with τ = 24.3 min (to a tenth in 56 min, 57.9 turns to come); twice the weight thins the film to 0.105 mm (3.53 bar); with the pump off, stone on stone needs 37.1 kN at the rim, more than 100,000 times the film's | Hamrock, NASA RP-1255 (1991), ch. 14 (eqs. 14-2, 14-5, 14-6, 14-7, 14-9, lift-off, self-compensation, r_i/r_o = 0.53); Snoeijer & van der Weele 2014 (granite, water, f ≈ 0.6, T = I·dω/dt, I = ½MR², eq. 31's inertia: 0.64 %; measured 0.30 mm and 220 s against about 400 s on a 1 m ball); Mechanics Map "Disc Friction" (collar bearing); the hand's push derived | flow, angular momentum | Tanzende Steine |
| 4 | Music through the bone (bone) | A rod 8 mm across, its end moving 100 nm at 500 Hz: in the air 30 cm off −5.0 dB, 9.4 dB under the threshold, not heard (0.34 pW); bitten it pushes the skull with 0.165 N, 46.4 dB above the threshold force; ears plugged 19.6 dB more, 66.0 dB; at 1 kHz the teeth hear 0.088 nm where the air needs 58.8 nm (666 times); at 4 kHz the air hears it too; air into water passes 0.112 %, steel into air 0.0036 % | Leach via Wikibooks (simple source, ka < ½) and Wikibooks' monopole power; ISO 389-7:2005 and ISO 389-3:1994, Table 1 each (free samples); Håkansson et al. 2020 (skull impedance, Table 2); Stenfelt & Håkansson 1999 (teeth ≈ mastoid, abstract); Wang, Stenfelt et al. 2022 after Aazh et al. 2005 (occlusion 27.1 → 4.7 dB, the line between derived); Moore's lecture 18 (`T = 4Z₁Z₂/(Z₁+Z₂)²`), Physclips (water), Wikipedia (air, steel); Stenfelt & Goode 2005 (abstract) | sound, perception | Musik mit Biss |
| 5 | Sticks standing in the air (tensegrity) | Burkhardt's table prism, 7 in sticks and 3 in end strings: the side strings just fit at 157.82 mm (6.2135 in), shortest at a twist of 150°; tied 1 mm short the nylon side strings pull 3.41 N, the end strings 0.95 N, the sticks push 3.84 N (force densities √3 : 1 : −√3); turned to 140° the hand needs 50.2 mN·m and the top springs back to 150°, 0.218 N·m a radian; the stiffness matrix has six eigenvalues naught and the twist's 73.4 N/m, naught too without pull; a millimetre too long it flops from 132.3° to 167.7° | Burkhardt, A Practical Guide to Tensegrity Design (2004, §2.2, after Kenner 1976, not read: 150°, 6.2135 in); Wikipedia "Tensegrity" (5π/6, the self-stress); Tibert & Pellegrino 2003 (eqs. 1–4, 30° from upright; force densities, eqs. 40–42; Pellegrino's and Motro's 1.468); Aloui et al. 2019 (eq. 20, √3); Tibert's thesis 2002 (Maxwell's rule as Calladine extended it, prestress stiffness); Guest 2006 (K = AĜAᵀ + S); Wikipedia "Young's modulus" (nylon, beech); both stiffness cases derived | equilibrium, geometry | – |
| 6 | The pump without a motor (ram) | Water falls 3 m through 11.9 m of steel pipe 38 mm wide (Tacke's rig at Delft) until the waste valve slams at 1.2 m/s, 0.62 s after it opened: Joukowsky's 165 m of hammer (ceiling 168.5 m) opens the delivery valve, and three waves of 17.6 ms lift 30.2 mL at 0.968, 0.504 and 0.040 m/s against 35 m; 0.677 s a beat, 88.6 a minute, 3850 L a day, 7.25 % of the water where energy allows 8.57 %, 83 % efficient (Rankine); a valve at 2.2 m/s never shuts (the water tops out at 2.17 m/s), a tank at 170 m gets nothing | Verspuy & Tijsseling 1993 (eqs. 2, 3, 6, 7b; Tacke's data; measured ~0.70 s, three surges; 165 m); Montgolfier 1803 (6¾ lignes a beat); Wikipedia "Hydraulic ram" (60–80 %, 2 m → 10 m: 14 %), "Hydraulic shock", "Traditional French units"; de Jong (Rankine's efficiency, a drive pipe 4–7 times the fall); the rigid-column rise and the waves' end rule derived | flow, momentum | – |
| 7 | The grease spot between two lamps (photometer) | A sheet with a grease spot on a 1.2 m bench between two 25 W bulbs (15.9 cd): 40 cm from the left one it gets four times the light, the spot 36.9 % darker from the left and 61.7 % brighter from the right; at the middle it vanishes, unseen over 7.7 mm by an eye that needs 1 % of contrast, the lamps' ratio read to ±2.6 % (15.6 mm at 2 %, 2.0 mm for the best laboratory eye's 0.272 %); the paper throws back 69.3 % and lets through 28.3 %, the spot 31.7 and 65.9 %; a disc half open before the left bulb moves the balance to 49.7 cm; a candle balances a 25 W bulb at 24.05 cm, a 60 W one at 13.4 cm | Encyclopædia Britannica 1911 "Photometry" (A : B = a² : b², Talbot's t/(t + t′) and disc, Bunsen's spot turned round, "usually very close together"); English Wikipedia "Photometer", "Candela", "Lumen (unit)", "Hefner lamp", "Grammage", "Weber–Fechner law" (C = ΔB/B), "Talbot-Plateau law", Dahm's ART function; German Wikipedia "Fettfleck-Photometer", "Weber-Fechner-Gesetz" (1–2 %); Hubbe, Pawlak & Koukoulas 2008 (Kubelka–Munk eqs. 1, 2, 5, 6, 8; Table 2); Kubelka & Munk 1931 (eq. 9); Crumey 2014 (Blackwell/Taylor, 0.272 %); the grease's fifth of the scattering assumed; the stretch derived | perception | Fettfleck-Fotometer |
| 8 | The simplest motor (homopolar) | An AA cell on a 15 × 6 mm neodymium disc (0.483 T in its middle, 118.5 µWb through its rim, 39 % more than an even field) and a copper frame whose legs touch its side with 5 mN each: 3.33 A push it with 62.8 µN·m against 28.7 µN·m of friction; it spins up to 5620 rpm, 90 % in 2.34 s, held back by the air (33.6 µN·m), not by the back-voltage (11.1 mV, 0.74 % of the cell, enough to stop the current only near 760 000 rpm); 99.3 % of the cell's 4.96 W is heat; a copper ring round the magnet moves the contact out where the field turns back: 1 mm 3870 rpm, from 3.1 mm it no longer starts (Härtel's 5 mm: 32.6 against 46.8 µN·m) | Faraday 1821 (QJS 12: the wire round the pole, "more slowly as the distance increased"); Stewart 2007 (eqs. 5–7, 15; 0.3 Ω; 1.5 V; 5 A "only briefly"; >5000 rpm); Do & Nguyen 2023 (eq. 1); Derby & Olbert 2010 (cel, B_z, Φ = ∫B_z·2πρ dρ); Wikipedia "Solenoid" (A_φ with K, E, Π), "Magnetization", "Neodymium magnet" (1.3 T), "Internal resistance" (0.15 Ω) after Energizer's bulletin (150–300 mΩ), "Drag coefficient" (wires 1.0–1.3), "Friction" (copper on steel 0.36); Härtel (the ring, ~5 rps, 1–2 A); Schlichting & Ucke 2004; the push as I·Φ/2π derived, the air along the frame derived, the press, the pivot and the frame assumed | electricity | – |
| 9 | The bungee jump (bungee) | 75 kg on four military shock cords of 20 m (kL 800 N each, 16.7 kg of rope) from a 50 m bridge: while the rope hangs folded its falling side drags the jumper to 1.117 g, at the rope's end after 2.002 s, 17.5 ms before a stone, at 20.3 m/s; the rope stops them 39.3 m down (196 %), 10.7 m above the water, pulling 3.08 kN, 4.19 times their weight; first rebound to 7.4 m under the bridge, hanging at last at 24.6 m; the pull follows from the stretch alone, 2·(L + x)/x: the same cords cut to 40 m pull 4.27, a 100 kg jumper 3.79 at 43.2 m, one cord 2.79 but down to 71.3 m; MIT's 200 lb on four cords 41.48 m, 207 %, 3436 N; a rope as heavy as its jumper 1.625 g | Heck, Uylings & Kędzierska 2010 (Phys. Educ. 45, 63; eqs. 1, 7, 9, 10, 12; the students' block on a chain 5.44 times as heavy, 7.42 g); MIT RELATE "Bungee Jump" (MIL-C-5651D cords kL 800–1500 N, three to five cords, about 210 %, 200 lb on four, part B, 150 lb on three); TU Delft AE3-914 (½k(r − l)², slack carries nothing); How Products Are Made, "Bungee Cord" (14 lb per 100 ft); Fehren, Stallkamp & Nicol, ISBS 1998 (2.7 g on average, 3.0 g at most, lower for heavier jumpers); Wikipedia "Bungee jumping" (249.9 m cord to 610 m); the rope's own drop in the energy and the time to the rope's end derived; the rope's loss (ζ = 0.1) assumed | energy | – |
| 10 | The pendulum with a free disc (clutch) | A 1 m rod of 0.5 kg with a 3 kg disc of 35 cm radius 50 cm down, let go at 20°: free, the disc's mark stays straight up and the pendulum swings as if the disc were a point, 1.463 s; clamped, the disc's own turning is 16.7 % of the inertia, 1.603 s, 9.6 % longer: against each other after 8.4 s, a whole swing apart after 16.8 s; the clutch thrown at the bottom either way keeps 83.3 % of the swing (18.24°), clamping turns 0.173 J of 1.035 J into heat, releasing leaves the disc spinning at 13.1 rpm, at a turning point it costs nothing; clamped it is fastest with the disc 26.8 cm down (free 16.7 cm); a wheel on a light rod takes 1.221 times as long tied down | English Wikipedia "Pendulum (mechanics)" (compound pendulum, 4K, equivalent length, heavy simple pendulum), "Moment of inertia" (thin disc on a thin rod), "List of moments of inertia", "Parallel axis theorem", "Angular momentum", "Inelastic collision"; University of Maryland Lecture-Demonstration, Question of the Week 35 (bicycle wheel tied down and free, mL² + mr² against mL²); Estupiñán, Pico & Ortiz 2018, arXiv:1812.04140 (1.880 s measured at 95 cm against 1.867 s); the clutch thrown mid-swing derived from angular momentum; Kater's pendulum read, not used | oscillation | Umschalt-Pendel |
| 11 | The cat that turns as it falls (cat) | A cat let go upside down from 20 inches lands on its feet with no angular momentum: two cylinders twice as long as thick (α = 6/19), bent by 60° and the bend sent once round the body in 0.3 s, turn it 157.8° while the bend goes 202.2° round in space; 67.3° turns it over in one round, 90° past it (237.8°); the round takes 44.1 cm of the 50.8 cm drop, landing after 0.322 s on its feet, a round of 0.5 s lands it at 121.3°; each half carries up to 0.142 kg·m²/s along the bend, together naught; halves with α = 1 turn by their cone's solid angle (48.2°); the astronaut's thinner halves want 46.0° | Montgomery 1993 (Kane & Scher's model, the no-twist constraint, eq. 11, the Rademaker–ter Braak meridians and ψ₀, α = 1's Levi-Civita connection); Iwai 2010 (α = 6/19); English Wikipedia "List of moments of inertia", "Equations for a falling body", "Cat"; Gerathewohl & Stallings 1957 (about 20 inches, upright without exception); Guyou 1894 (the sum of areas stays naught); Marey 1894; Essén & Nordmark 2018 (the other school); the round's profile, the 30° "on its feet" and the astronaut assumed; each half's angular momentum derived | angular momentum | – |
| 12 | The chain falling on a scale (scale) | A chain hung with its foot on a scale's pan is let go: the scale reads three times the weight already on the pan, 300 g for a 100 g chain as the last link lands; a real ball chain falls faster than a ball let go with it, its last link 37 ms early | Hamm & Géminard 2010 (eqs. 1–13, measured 38 ms); Pantaleone 2019 (eq. 9) and 2021; Wesleyan demo | momentum | – |
| 13 | The ring the water holds (tension) | The NBS ring of 1949 (6.014 cm round, R/r 53.5, platinum) drawn out of water at 20 °C (72.74 mN/m, a = 2.73 mm): the film pulls 9.28 mN at most, the weight of 0.95 g, 6.0 % over the thin-ring rule's 4πRγ = 8.75 mN, 3.86 mm up, and tears at 5.09 mm still pulling 4.85 mN; f = 0.943 against Zuidema and Waters' 0.937 (which reads it back as 72.26 mN/m); in the NBS soap solution (30.0 mN/m) 4.07 mN, 0.887 against 0.891, torn at 3.46 mm; a ring of 50 mm with a 0.05 mm wire pulls hardest at 3.88 mm, where two straight edges do at √2·a = 3.85 mm, and tears at 5.40 mm, short of their 2a = 5.45; at the start the water lifts the wire by 0.0592 mN | English Wikipedia "Du Noüy ring method" (F = w + 2π(r_i + r_a)γ, 4πRγ, the Zuidema–Waters constants), "Young–Laplace equation" (axisymmetric), "Capillary length", "Surface tension", "Water (data page)", "Archimedes' principle", "Platinum", "Ethanol", "Glycerol"; IAPWS R1-76(2014) (σ = Bτ^μ(1 + bτ), Table 1); Hattiangdi, Walton & Hoffman, J. Res. NBS 42 (1949) (the ring; soap T3 30.0 dyn/cm); Dorsey, NBS S540 (1926) (Timberg's two perimeters; V = P/ρg); Maxwell & Rayleigh, EB1911 "Capillary Action" (cos θ = const − ½gρy²/T; weight raised = T(sin θ₂ − sin θ₁)); KRÜSS glossary (contact angle 0); Abramowitz & Stegun 9.8.6, 9.8.8; Harkins & Jordan 1930, Zuidema & Waters 1941, Huh & Mason 1975 not read (paywalls); OECD TG 115 and EU A.5 not read (403, bot challenge); the volume rule, the tear as the family's fold and the wide-ring limit derived | equilibrium | Oberflächenspannung |
| 14 | The crystal that sees double (spar) | A cleaved calcite rhomb 30 mm thick on a printed sheet shows every letter twice: the second image 3.28 mm along the principal section (its ray leaning 6.24° in sodium yellow, 6.62° in violet, 6.14° in red), circling the first as the crystal turns; the axis 44.6° off the face's normal from the 74°55′ cleavage (Huygens: 45°20′ from the face); the largest split 6.27° at 41.9°, the rhomb 99.5 % of it, a 45° plate 6.23°, none along or across the axis; a filter along the principal section leaves only the circling image, across it only the steady one, at 45° 25 % each; a second crystal: aligned two images 6.56 mm apart, at 90° two swapped, at 45° four of 25 %, half round one, never more light than one | Ghosh 1999 (Sellmeier-2 via the refractiveindex.info database); English Wikipedia "Birefringence" (590 nm table 1.658/1.486/−0.172, eq. 8, the shift at normal incidence), "Calcite" (74°55′ after Klein & Hurlbut), "Huygens principle of double refraction", "Polarizer" (Malus), "Rasmus Bartholin" (1669); Huygens 1690, *Treatise on Light* (101°52′, 6°40′, 45°20′, 9 : 8, the two pieces); Raveendran et al. 2015, arXiv:1506.08252 §3.5 (45° cut, 6.22°, d = t tan θ); atoptics "Two for one"; the rhomb's lean by Huygens' construction derived | light | Doppelbrechung im Kalkspat |
| 15 | The glass that vanishes in oil (cloak) | Six look-alike rods in a tank with a striped back wall; in water a borosilicate face throws back 0.24 % (window glass 0.43 %, in air 3.6 %), the stripes behind visibly shifted over 98 % of the rod's width, the rod a lens of 26.6 mm turning them round; in a liquid of the borosilicate's own index, 1.4713, five rods vanish, nothing thrown back or bent, and the window-glass rod stays, its stripes 2.78 times as wide; matched in yellow the liquid is 0.0009 off in blue, edges left over 6.6 % of the width; vegetable oil (1.47) leaves 0.00002 % and edges over 13 %, equal to the glass at 451 nm | English Wikipedia "Fresnel equations", "Index-matching material", "List of refractive indices", "Ball lens", "Lens", "Cauchy's equation", "Abbe number", "Christiansen effect", "Soda–lime glass", "Visual acuity"; SCHOTT BOROFLOAT 33 technical details (six indices, n_d, n_F−n_C); Daimon & Masumura 2007 and Cargille's datasheets via refractiveindex.info (liquids' Abbe number); The Physics Factbook (vegetable oils 1.4665–1.4740); the immersion ratio in the lens, the crossing and the eye's criterion derived; the liquids' Abbe number 56, the rods, wall and eye assumed | light | Glasstäbe mit Tarnkappe |
| 16 | The one comes first most often (benford) | Lists from the world (237 countries' populations, CODATA 2022's 355 constants, Benford's 20 tables) and made ones (powers of two, house numbers, a stick broken again and again): 30.1 % ones, 4.6 % nines, in any unit; the second digit; Pearson's χ² | Newcomb 1881; Benford 1938 (Tables I, IV); Hill 1995 (author's version); Wikipedia's 2ⁿ and χ² tables; the product of uniforms (derived) | chance | – |
| 17 | When to take it? (secretary) | A hundred applicants come one by one in random order, each taken or turned away at once, only its place among those so far known: look at 10, then take the first better than all before, and the best comes in 23.5 %; look at 37, 37.1 %, the best rule, the last reached in 37.4 %; 25 to 49 all keep 35 %; three applicants 1/2, eight 41.0 % (3 looked at), Kepler's eleven from the fifth, twenty 38.4 %, a thousand 368 and 36.82 %, the limit 1/e = 36.79 % for share and chance alike; for one of the best two look at 34 and from the 67th take a second best too, 57.96 % (limit 57.36 %, y = 2/3, x = 0.3470); the plain rule gets one of the two in 51.0 %; a thousand rounds from seed 1960: 372 with the best | Ferguson, Optimal Stopping and Applications ch. 2 (eqs. 1–4, the table to eight, §2.2's places so far and Lemma, exercise 3 after Gilbert & Mosteller and Gusein-Zade: its ".3475" is 0.34698 by its own equation, ".574" holds); Ferguson 1989, Statistical Science 4 (eqs. 2.1–2.3, Kepler decided on the fifth, Gardner's googol; read from a JSTOR copy, Project Euclid behind a bot challenge); English Wikipedia "Secretary problem" (the 37% rule, the table to ten); German Wikipedia "Sekretärinnenproblem" (three applicants, ln 2/2, 1/e²); Gilbert & Mosteller 1966 and Lindley 1961 not read (paywalls) | chance | – |
| 18 | The rubber band warms up (rubber) | Stretched quickly to three times at 20 °C it warms by 0.71 K and, let go once cool, cools as much; under the lamp at 60 °C it lifts 0.6 kg by 7.4 mm | Joule 1859 (his thong's table, Thomson's formula); English Wikipedia "Rubber elasticity"; Xie, Sebald & Guyomar 2016; Wood & Martin 1964 | heat | – |
| 19 | The echo that chirps (stairs) | A clap 10 m in front of a long stone staircase comes back as a chirp, 795 to 471 Hz in 177 ms: every step returns it a little later, and two neighbouring echoes sound as the tone one over their gap, lower the higher the steps are seen | Bilsen 2006 (eqs. 1–4: 796 → 471 Hz in 177 ms); Lubman 1998 (26.2/26.4 cm; his c/T is the second harmonic); Huygens 1693 and Bilsen's Chantilly recording (2.704 ms, 370 Hz); the projected step (derived) | sound | – |
| 20 | The table that stops wobbling (table) | A café table 70 cm square on legs of 72 cm, on a terrace nowhere steeper than 5°: legs 1–3 stand, leg 4 hangs 5.39 mm (legs 2 and 4 hover 2.69 mm in the construction, the top tilted 0.40°); turned 30.7° to the left all four stand, again at 120.7°; leg 2 points at 90.0°, where the construction finds the table pushed down, −2.69 mm, so the hover passes naught on the way; a 70 × 140 table needs up to 104.4° one way (from 148° only after 103.6°); on tiles with a 4 mm step the leg hangs 8.0 mm at every turn, jumping across naught at 60.6°, and the table never stands; on a plane of 20° and on a hump under the middle it stands at every turn; on the steepest ground the theorem allows, 35.26°, the leg hangs 43.5 mm and all four stand after 30.5°; legs of at least 35 and 70 cm | Baritompa, Löwen, Polster & Ross 2005 (arXiv:math/0511490; Math. Intelligencer 29(2), 49, 2007: the construction, the end position, figure 1's quadrants and tiled floors, "Balance Everywhere", 1/√2 and the cube's tripod, legs 1/√(1+r²)); Martin 2006 (arXiv:math-ph/0510065; Phys. Lett. A 360, 495, 2007: 14.4°, then 35.26°, eqs. 5–6); English Wikipedia "Intermediate value theorem" (Bolzano, the wobbly table); Devlin 2007 (three legs always stand, "free of steps", 35 degrees); Gardner 1973 and Fenn 1970 not read; the tiles' hover and the tilted plane derived | geometry | Tisch mit losen Beinen, in part |

In reserve: the rocking block, the resonance pendulum moved by a small magnet
(Resonanzpendel), the ringing steel rings, the wave between two liquids, the
drum that lifts water, the pinhole magnifier, the eye model, the light spiral,
Kepler's telescope, the settling column, Penney's game.

The open points, settled with the series' start:

- **One release** for the twenty, one start date, `TWELFTH_SERIES`, the
  deploy's day (or the day after, if that is a Monday).
- **"Inspired by" only where it holds,** checked per exhibit against the
  museum's own description.
- **The sources are read before an exhibit is built,** as since the eighth.
- **The size limits hold from the first line.**

## The thirteenth series: three new topics, life, the earth and the sky, information (decided 2026-12-21)

Marcel, 2026-12-21, while the twelfth was being built: "Anschließend den
branch um weitere 20 Experimente erweitern", and on the proposal of three new
topics: "Lieber 8+6+6". So the branch of the twelfth series takes twenty more,
in one release with it: eight about life, six about the earth and the sky, six
about information. The three topics are new in `exhibits.ts` (`life`, `earth`,
`information`), last in the sidebar's order, each with its own exhibits; a few
exhibits count in one of the thirteen older topics too.

The rows are the builders', rewritten after the sources were read.

| # | Exhibit (id) | At the exhibit | To be checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 21 | The lynx and the hare (predator) | On a screen a northern forest's snowshoe hares and lynxes, the Lotka–Volterra equations with Howard's fit to the Hudson's Bay pelts (α 0.5486, β 0.0283, γ 0.8375, δ 0.0264 a year) from 1900's 30.0 and 4.0 thousand: balance at 31.7 and 19.4 thousand, T₀ 9.27 years but the page's cycle 10.30, the lynxes 1.49 years (14 %) behind the hares, a quarter only near the balance (0.249 one per cent beside it); hares 9.4–75.6, lynxes 4.0–54.8 thousand, their means the balance; tops in 1902.7/1913.0 and 1904.2/1914.5 against the pelts' 1903/1913 and 1904/1915; α at 1.10 raises only the lynxes' balance (38.9); food for 100 thousand hares spirals in to 13.24 thousand lynxes, halving every 7.97 years; at most 30 thousand and the lynxes die out | English Wikipedia "Lotka–Volterra equations" (equations, balance, V, ±i√(αγ), T = 2π/√(λ₁λ₂), 90°); German Wikipedia "Lotka-Volterra-Gleichungen" (Volterra's means; intraspecific term, N₂*, asymptotically stable); Lotka 1925 ch. VIII p. 90, eq. 36, note 8; Howard 2009 §2.6 (Table 2.6, fit, E = 744.7935); Carpenter 2018 (provenance, pelts a proxy); Krebs et al. 2001 (9.6 years after Elton & Nicholson, 1–2 years' lag, other predators and food) | life, oscillation | – |
| 22 | How a flu spreads (epidemic) | In a boys' boarding school of 763 (England, January 1978) one boy brings the flu: 298 in bed on the sixth day, over within a fortnight. Fitted to the beds (R₀ 3.77, 2.26 days): 292 ill at once, the wave turning at 73.5 % immune and stopping with 19 never ill; the school counted 512 ill, not the model's 744 | SIR (Kermack & McKendrick 1927, via Wikipedia), R₀ = β/γ, herd immunity 1 − 1/R₀, I_max, the final size; BMJ 1978;1(6112):587 via Grinsztajn et al. 2021 and the R package outbreaks; Li 2023; Avilov et al. 2024 | life | – |
| 23 | The compost heap that heats itself (compost) | A heap of grass and leaves heats itself: a cubic metre is at 50 °C after 2.6 days and hottest at 68.4 °C on day 4.7, a quarter of one stays below 30 °C; turned on day 21 it peaks again at 58.3 °C | Rosso's cardinal temperatures with Mason's 5, 55, 80 °C (2009); first-order decay (Mason 2006); glucose's 2805 kJ/mol, 14.6 kJ/g O₂ against Kaiser's 14.0 (Chapman 2008); Cornell's 40–50 °C in 2–3 days; Heissrotte at 60–70 °C (Wikipedia de) | life, heat | Heisser Haufen |
| 24 | The pulse in the artery (heart) | A heart ejects 70 ml in 0.3 s of each 0.8 s beat into its elastic aorta (Frank's two-element Windkessel, R 1.08 mmHg·s/ml, C 1.1 ml/mmHg): 116/75 mmHg, never naught, the mean 94.5 = CO·R; τ = RC 1.19 s, halving in 0.82 s against the 0.5 s between beats; 43.3 ml (62 %) of each stroke flow on after the valve has closed, a rigid pipe would peak at 396 mmHg; from an empty aorta settled to 1 % in 7 beats, a skipped beat leaves 38.4 mmHg; three elements (Z_c 6 % of R) 123/70; stiff arteries (R +15 %, C halved) 152/71, the pulse pressure almost doubled | English Wikipedia "Windkessel effect" (two- and three-element equations, diastolic decay, Hales, Frank 1899), "Diastole" (0.3/0.5 s at 75/min), "Cardiac output" (70 ml), "Vascular resistance" (18 Wood units), "Pulse pressure" (40 mmHg); German Wikipedia "Windkesseleffekt" (about 35 ml, half the stroke); Westerhof, Lankhaar & Westerhof 2009 (decay time RC, Z_c 5–7 %, ageing 10–20 % and 2–4, SV/PP up to 60 % over); Klabunde, Cardiovascular Physiology Concepts (MAP ≈ CO × SVR, pulse pressure, compliance); Bikia et al. 2024 (Asklepios: τ 1.2 ± 0.3 s, C 1.4 ± 0.5 ml/mmHg, k′ 0.64); Shi, Lawford & Hose 2011, Table 5 (Liu et al. 1986's ranges) | life, flow | – |
| 25 | The spark in the nerve (nerve) | A stimulus at one end of a fibre sends a pulse all or nothing (threshold 18.0 mV, 18.4 with myelin); Hodgkin & Huxley's fibre runs at 18.61 m/s (their 18.8 computed, 21.2 measured), spike 90.3 mV; four times thinner, half as fast; a 1 µm pain fibre 0.853 m/s, a metre in 1.17 s; with myelin 15.1 µs node to node in every fibre, a 10 µm touch fibre 66.2 m/s, a metre in 15.1 ms, 24.5 times the bare fibre; a second stimulus 2 ms later starts nothing, 3 ms later a slower pulse | Hodgkin & Huxley 1952 (eqns. 26, 29, 34, Tables 3 and 4, Q₁₀ 3); Rushton 1951 (√D without myelin, ∝ D with it, g 0.6); Boyd & Kalu 1979 (5.6 m/s per µm, Aβ); Ford et al. 2015 (L/D ≈ 100); Wikipedia "Nerve conduction velocity" (C fibres 0.5–2.0 m/s), "Myelin" (node about 1 µm) | life, electricity | – |
| 26 | Ants find the shorter way (ants) | Over Goss et al.'s double bridge, branches of 12.5 and 25 cm, ants at 2 cm/s, one a second, each choosing a branch by Deneubourg's (k + A)ⁿ/((k + A)ⁿ + (k + B)ⁿ) of the marks behind the fork (k 20, n 2): the short branch's end at the food is marked 6.25 s sooner; the page's run is decided from minute 1, 99.9 % on the short branch; 67 of 100 runs settle on it (Goss et al.'s ants 13 of 14), 30 on the long; equal branches are each won 50 times; with n = 1 none settles; a short branch put in after 30 minutes faces 3576 marks and draws one ant in 32 300 | Goss et al. 1989 and Deneubourg et al. 1990 through Dorigo, Bonabeau & Theraulaz 2000 (Fig. 4: 12.5 cm, r = 2, 14 and 18 runs, trapped); Dorigo, Di Caro & Gambardella 1999 (eq. 1, k ≈ 20, h ≈ 2, evaporation negligible); Dorigo, Birattari & Stützle 2006 (about 50 % each); Perna et al. 2012 (eq. 1, a ≈ 2, a = 1, a = 4, 2 cm/s); Dussutour et al. 2004 (marks behind each choice point); German Wikipedia "Ameisenalgorithmus" | life, chance | Ameisen, in part |
| 27 | Why the elephant has thick legs (scaling) | Kleiber's 21 g mouse made as heavy as Benedict's 3672 kg elephant (a safety of 3): built like the mouse its bones carry 55.9 times the load and break past 0.57 kg; as thick as needed 418 times the mouse's bone, 7.48 for its length; the measured bones (C ∝ M^0.364) 26.8 times, breaking past 1.18 kg; upright (EMA ∝ M^0.25 to 300 kg) 1.24 times at 300 kg, 2.45 at the elephant, a safety of 1.22 left; at rest 1599 W against the mouse's 0.187 W, 1/20.4 per kilogram, the surface law's 585 W; the pulse 489 against 23.9 a minute, 1.09 J a kilogram each beat | English Wikipedia "Square–cube law" (A₂ = A₁k², V₂ = V₁k³) and "Kleiber's law" (70 w^3/4 kcal/d, 3.4 W, the cat's 32); Galileo 1638, Second Day (Wikisource; the tripled bone, 5.2 derived); Haldane 1928 (the giant's tenfold load); Kleiber 1947 (Physiol. Rev. 27, 511: 70 kcal per kg^3/4, table 2's 26 groups and his 0.756, the elephant, the pulse 186 W^−1/4 after Rihl); Campione & Evans 2012 (BMC Biol. 10, 60, eq. 1); Biewener 1989 and 2005 (abstracts: safety 2 to 4, EMA ∝ W^0.25, stresses fairly constant 0.04–300 kg) | life, geometry | – |
| 28 | How the zebra gets its stripes (zebra) | A skin of 1,610 cells, a body and a tail narrowing from 8 to 2 cells, starts even with a hundredth of noise; Schnakenberg's two substances (A 0.05), the inhibitor twenty times as fast (D_u 0.25, D_v 5): the zebra's B 1.55 grows stripes in 150 time units and 6 rings where the tail is 4 cells wide, the cheetah's B 1.0 grows 45 spots in 40 and 3 rings at its 2-cell tip; a pattern only above D_v/D_u 16.66 (cheetah 7.63), equal speeds damp every wave; the chemical wave-length 4.83 cells (cheetah 5.97); Turing's ring of 20 cells grows 4 peaks for 4.14, of 40 cells 8 for 8.28; only rings on a strip narrower than 1.79 cells | Turing 1952 ((6.1), (6.8), the chemical wave-length p. 51, the peaks' rule p. 67, read from the JSTOR scan); Khudhair, Zhang & Fukawa 2021 (Schnakenberg (1.1), even state, Jacobian, Turing space (2.5)–(2.6), stripes between hexagons); Maini, Painter & Chau 1997 (the reactions); Woolley, Baker & Maini 2017 ((12), (13), (16), (19), (20), the cheetah's tail, the lemur); Nakamasu et al. 2009, Kondo & Asai 1995, Kondo & Miura 2010 (abstracts); Wikipedia "Turing pattern", "Reaction–diffusion system", "Zebra" | life | – |
| 29 | Why the earth does not freeze (greenhouse) | On a screen the earth's radiation budget under one layer of air: today's sun (1361 W/m²) and albedo 0.30 leave the bare ground at −18.6 °C; air absorbing 0.78 of its heat radiation makes it 14.9 °C, 33.5 K warmer, the layer sending 152.3 W/m² back down; twice the CO₂ (556 ppm) 3.71 W/m², the layer absorbing 0.019 more, 1.13 K warmer, 2.29 K with the water vapour counted twice; the ocean's 70 m mixed layer follows with τ 2.0 years, 63 % of the way after 2 years | English Wikipedia "Idealized greenhouse model" (255 K, 288.3/242.5 K, 303 K, Δε .019, 2.4 K), "Radiative forcing" (Myhre 1998's 5.35·ln(C/C₀), 278 ppm), "Greenhouse effect" (398/239/159 W/m² after IPCC AR6), "Earth's energy budget", "Climate change feedbacks"; Myhre et al. 1998 (abstract); Penn State METEO 469 one-layer model; Kleeman's zero-dimensional EBM (70 m mixed layer) | earth, heat | – |
| 30 | Ebb and flow (tides) | The moon pulls the near side 1.13·10⁻⁶ m/s² harder than the earth's middle and the far side 1.07·10⁻⁶ m/s² less: two bulges, the moon's 35.7 cm high, 54 cm from low to high water, high water every 12 h 25 min; the sun adds 46 % of it, 78 cm at spring tide and 29 cm at neap tide (2.7 times less), 93 cm with both at their nearest; the Bay of Fundy's 16 m is thirty times the moon's range | English Wikipedia "Tidal force" (2Δr·G·M/R³, its table, 1.1×10⁻⁷ g), "Tide" (54, 25, 79, 29 and 93 cm, 46 %, 12.4206 h), "Theory of tides" (M₂ 12.4206012 h, MSf 14.765294442 d); Hendershott, WHOI GFD lecture 1 (h = a⁴m/(r³M) = 35.8 cm, the potential, Doodson's 26.75 cm); German Wikipedia "Gezeiten" (masses and distances, 0.459, the lunar day); "Lunar distance" (Meeus' extremes), "Earth's orbit", "Standard gravitational parameter", "Sidereal time", "Lunar month", "Tropical year", "Bay of Fundy" | earth | – |
| 31 | Why winter is cold (seasons) | The sky over Winterthur (47°29′56″ N) through 2026: on 21 June the noon sun at 65.9°, 15 h 58 min of day, 483 W/m² over the day at the top of the air (11.6 kWh); on 21 December 19.1°, 8 h 26 min, 103 W/m², a fifth; a beam of a square metre on 1.10 and 3.06 m²; on 3 January the earth nearest, 147.1 million km, 3.4 % more light than at the mean distance (93.5 % of that at the aphelion, 5 July, 152.1 million); with the axis upright 283–303 W/m² all year, most on 3 January; the summer half-year 186.4 days against 178.8; Tromsø 49 polar nights and 69 polar days, 41 at 69°; on 21 June the pole 524 W/m², the equator 385 | English Wikipedia "Position of the Sun" (the Astronomical Almanac's L, g, λ, R; 23.44°), "Solar irradiance" (Q̄day, cos h₀ = −tan φ tan δ), "Sunrise equation" (−0.833°, after Meeus), "Season" (7 %, 92.75/93.65/89.85/88.99 days, 7.56), "Apsis" (0.9833/1.01664 au, 93.55 %), "Polar night" (dates by latitude), "Effect of Sun angle on climate" (twice the area at 30°), "Solar constant" (1361 W/m², IAU 2015); German Wikipedia "Sonnenstand" (63.44°/16.56° at 50°, Munich's 16.726°), "Jahreszeit"; U.S. Naval Observatory API (Winterthur's sunrise and sunset, the 2026 equinoxes, solstices and apsides) | earth | – |
| 32 | The phases of the moon (phases) | Half the moon always lit, seen more or less from the side: 9.8 % three days after new moon, half at the quarters (7.38 days), all at full moon; 29.53 days from new to new moon against the sidereal 27.32 (the earth 26.9° on, 2.21 days more), 13.37 rounds but 12.37 new moons a year, 12.19° a day, rising 50.5 minutes later; the path tilted 5.145°, the earth's umbra 0.69° (2.65 moon radii) at the moon, so an eclipse only within 16.6° of a node for the sun, 10.6° for the umbra, 4.8° for a total one; eclipse seasons every 173.31 days, 32.0 days long, the nodes round in 18.6 years; four to seven eclipses a year; at the mean distances a central eclipse of the sun is annular (the moon 2.8 % smaller) | English Wikipedia "Lunar phase" ((1 − cos θ)/2, the lit shares, four to seven a year), "Lunar month" (the J2000 table), "Orbital period" (1/T_syn), "Year" (sidereal and eclipse year), "Eclipse cycle" (Meeus's months, EY = SM·DM/(SM − DM)), "Eclipse season" (31 to 37 days), "Orbit of the Moon" (IAU 1976 constants, 18.6 years), "Moonrise and moonset" (50 minutes); NASA, Espenak, "Eclipses and the Moon's Orbit" (5.145°, 2.21 days) and "Periodicity of Solar/Lunar Eclipses" (about 17°, 15.39–18.59°, 173.3 days); German Wikipedia "Finsternis-Limit" (±16.6°, ±10.6°, ±4.7°), "Mondfinsternis" (f₂ = π_s + π_m − r_s, the contacts, 2.63, 1.03), "Sonnenfinsternis" (two to five solar) | earth | – |
| 33 | Where did the earth shake? (quake) | A quake 8 km under the middle of Switzerland, magnitude 4, sends its P and S waves through the IASPEI 1991 upper crust (5.80 and 3.36 km/s, 1.73 times) to three stations of the Swiss network: 0.125 s of lag on every km, 7.99 km for every second (the rule's 8); Zürich 8.77 s → 70.1 km, Davos 16.04 s → 128.1 km, the Sanetsch 10.57 s → 84.4 km, Davos's S wave last after 38.1 s; three circles find the epicentre and three spheres the depth exactly, read to whole seconds 1.7 km off and 20.5 km deep; swings 8.1 and 3.2 µm, 16.9 mm on a Wood–Anderson; Richter's zero 0.998 µm; straight above a quake 33 km deep 4.13 s against the USGS table's 4.0, at 111 km 14.5 against 13.5 s | English Wikipedia "Seismic wave" (multiply by 8 km/s, three circles), "Epicenter" (one circle, two places, the third), "P wave", "S wave" (Poisson's a/√3), "Richter scale" (1 µm at 100 km, hundredfold from 3 to 5); Kennett & Engdahl 1991 (IASP91, ObsPy's iasp91.tvel); Bormann & Dewey 2012, NMSOP-2 IS 3.3 (ML = log A + 1.11 log R + 0.00189 R − 2.09, 2080); USGS "Earthquake Travel Times" (iasp91, 33 km); SED FAQ (6–8 and 3–4 km/s, hypocentre, depths, magnitudes) and FDSN station service (ZUR, DAVOX, SENIN); Michigan Tech (the method); Natural Earth 1:50m (the border) | earth | – |
| 34 | Why it is colder on the mountain (mountain) | Zürich-Fluntern's yearly mean air (9.8 °C, 76 %, 556 m) driven over the Säntis (2502 m): clear it cools by 9.77 K/km, from its cloud base at 1058 m (502 m up, Espy 504 m) only by 5.6 to 6.4 K/km, −3.8 °C at the summit, 7.0 K/km on average; 2.21 g/kg rained out, it comes down the lee dry to 15.3 °C, 5.5 K warmer, 34 % humidity, the Föhn; saturated air 4.2 K/km at 20 °C, 9.3 at −40 °C; 11.3 % less pressure a kilometre up, 746.7 hPa at 2501 m against the WMO's 750.9; the standard 6.5 K/km against the 5.40 measured between Zürich (9.8 °C) and the Säntis (−0.7 °C) | English Wikipedia "Lapse rate" (g/c_p, Γ_w and its constants, ~5 °C/km, ISA 6.50 °C/km, the Föhn), "Lifting condensation level" (Espy 125 m/K, ~1 %), "Dew point" and "Clausius–Clapeyron relation" (Magnus, Alduchov & Eskridge 1996), "Barometric formula"; German Wikipedia "Föhn" (1,0 and 0,6 °C/100 m, the condensation enthalpy kept); MeteoSwiss "Föhn" (30–40 %) and Steinacker 2006 (the rain a small extra); WMO normals 1991–2020 for Zürich/Fluntern and Säntis (NOAA NCEI); Rolland 2003 (abstract: Alpine 0.54–0.58 °C/100 m) | earth, heat | – |
| 35 | Who sorts faster? (sorting) | Twenty cards shuffled from the seed 1945 and raced by four methods, one comparison a step: bubble sort asks 190 (181.0 on average, at most 190), insertion sort 106 (111.4), merge sort 61 (63.5, at most 69), quicksort 80 (71.1, and 190 on a sorted deck); on average no method gets below log₂ 20! = 61.1 bits, and the worst deck needs 62; a comparison tells 0.34, 0.55, 0.96 and 0.86 bit; a million cards at 10⁸ comparisons a second take 83.3 minutes by bubble sort and 0.187 s by merge sort | English Wikipedia "Bubble sort", "Insertion sort", "Merge sort", "Quicksort" (Lomuto, the recurrence), "Comparison sort" (2^f(n) ≥ n!, the table of ⌈log₂ n!⌉ to 22 and to 10⁶), "Stirling's approximation", "Harmonic number"; German Wikipedia "Bubblesort" (n(n − 1)/2), "Insertionsort" (n(n − 1)/4 swaps), "Mergesort" (S_m(n), 2l₀²/(l₀ + 1) and its table of means) | information | – |
| 36 | Moving the tower of Hanoi (hanoi) | Five discs from peg A to another, one at a time, never a larger on a smaller: 31 moves at the least, and only one way that short (243 positions, 32 on it); each disc more doubles the moves plus one (7, 15, 31, Lucas's eight 255, ten 1023); move m moves the disc one more than the times m halves, the smallest every other move (16 of 31), the largest once, at move 16; move 216 of eight discs (11011000) takes disc 4 from C to B; a scrambled tower is 13 moves from B, 18 from C; at a move a second eight discs take 4.25 minutes, the legend's 64 take 18 446 744 073 709 551 615 moves, 584.5 billion years, 42.4 times the universe; longer than a minute from 6 discs, an hour from 12, a day from 17, a year from 25, the universe from 59 | English Wikipedia "Tower of Hanoi" (2ⁿ − 1, T_h = 2T_{h−1} + 1, the only shortest way, the binary solution and move 216, the Gray code, 3ⁿ nodes, 585 billion years, 42 times); German Wikipedia "Türme von Hanoi" (the moves for 3 and 4 discs, the table to 64, 2ⁿ⁻ᵏ moves of disc k, 3ⁿ positions, one optimal way, eight discs originally); Lucas 1883 in P. K. Stockmeyer's translation (eight discs, doubled plus one, the table to 255, more than four minutes, 18 446 744 073 709 551 615, more than five billion centuries); "Age of the universe" (13.787 billion years), "Julian year (astronomy)" | information | Turm von Hanoi |
| 37 | The Game of Life (conway) | A field of 112 × 56 cells and Conway's B3/S23: the R-pentomino's 5 cells grow to 319 in generation 821 and settle after 1103 at 116, six gliders flying off (1710 on the torus); pi settles at 173 with 55 cells, the heptomino is the pulsar of period 3 after 32 (48, 56, 72), diehard is gone at 130, the glider is itself again a cell on after 4 (c/4); Gosper's gun lets its first glider go at 15 and grows by 5 cells every 30 (236 after 1200), on the torus its stream wrecks it (62 cells from 605); the page's soup (30 %, seed 1970) settles in a cycle from 4253 at 2.87 %, twenty soups 1.82–3.79 %, mean 2.96 %; 2⁶²⁷² states on the torus | English Wikipedia "Conway's Game of Life" (rules, R-pentomino 1103/116/six gliders, gun 15/30, diehard 130, Turing complete, torus and dead edges); Gardner 1970, Scientific American 223 (glider c/4, pi 173, pulsar CP 48-56-72 in 32, T and rows of 7 and 10); Cornu & Hilhorst 2019, J. Stat. Mech. 013212 (ρ* = 0.02872, 0.15–0.75); Wikimedia Commons drawings (patterns) | information | – |
| 38 | All the lights on (lights) | Seven lamps in a ring, each key switching its own lamp and the two beside it: pressing adds mod 2, twice is none, the order immaterial; all 128 starts solvable in exactly one way (the first start, lamps 3 and 5 on, lit by keys 2, 4, 6, put out by the other four); five keys switch one lamp alone, 3 times against 2; with either goal never more than three presses, 2.41 on average; six lamps 16 of 64 starts, four ways each (keys 1, 2, 4, 5 change nothing), every multiple of three a quarter; the 5 × 5 grid rank 23, 2²³ of 2²⁵ starts in four ways, Anderson and Feil's f in 6, all on to all off in 15, the most any start needs; 4 × 4 a sixteenth, 9 × 9 one in 256 and 256 ways | Anderson & Feil 1998 (Math. Mag. 71:300, archived scan: observations 1–2, rank 23, Theorems 1–2, Rf, n₁, n₂, the null-space table); Sitaraman 2016 (MJUM 2(1), Lemma 3.4: a ring completely solvable iff n ≢ 0 mod 3, the kernel 1,1,0,…); "Lights Out on Graphs" seminar notes (BGU 2004: 2^(\|V\|−δ)); OEIS A075464, A075462, A159257; Jaap's Puzzle Page (15 presses at most, quiet patterns); English Wikipedia "Lights Out (game)" | information | Lights ON |
| 39 | An error that gives itself away (hamming) | Four bits travel with three check bits at positions 1, 2 and 4, each making its circle even: Wikipedia's 1011 as 0110011; flip any one of the seven and the odd circles spell its position in binary (Hamming's symbol 12 with position 5 flipped: 101), the receiver flips it back; two flips are mended into three wrong bits (all 21 pairs), 7 of the 35 three-flip patterns (15 of 127) pass unseen; an eighth bit finds all 28 pairs and mends none; 57.1 % of the line is message; on a line flipping 2 % four bare bits arrive right 92.2 times in a hundred, Hamming's seven 99.2, at MacKay's 10 % 65.6 against 85.0, a block wrong 0.1497 and 6.69 % of the message's bits; the seven beat the four at every noise below a half; an ISBN's (93 → 7, the 6–1 swap unnoticed) and an IBAN's check (1; swapped 49) find a mistake but not where | Hamming 1950 (BSTJ 29, 147–160, §§2–4, Tables II–IV, the example p. 153; Internet Archive scan); MacKay 2003, ch. 1 (binary symmetric channel, two-flip rule, eq. 1.46, "about 7%", ex. 1.7); English Wikipedia "Hamming(7,4)" (1011 → 0110011, syndrome 101, bits 4 and 5), "Hamming code" (index-XOR, SECDED), "Parity bit", "ISBN" (978-0-306-40615-7, the 6–1 swap), "International Bank Account Number" (mod 97, GB82 WEST …) | information | – |
| 40 | How much is in a message? (entropy) | Joining the two rarest characters again and again gives each a code word: German letters take 4.10 bits instead of 5, and no code of one word a letter gets below their entropy, 4.06; the e carries 2.52 bits and gets 3, the q 12.29 and gets 11; a coin holds 1 bit, a die 2.58; a coin with 90 % heads holds 0.469 bits a toss and takes 1 coded singly, 0.533 in threes, 0.470 in sixes; one's own text is coded in the browser, read back, and the tree's own cost told | Shannon 1948 (½, ¼, ⅛, ⅛: 7/4 bits; Theorem 9) and 1951 (English 4.14, 3.56, 3.3 bits; 0.6 to 1.3 with 100 letters known); Huffman 1952 (thirteen messages, 3.42); MacKay 2003 (English 4.11 and 4.15 bits; three tosses 1.598); German Wikipedia "Entropie (Informationstheorie)" (4.0629) and "Buchstabenhäufigkeit" (after Beutelspacher 2005); English Wikipedia "Huffman coding" (a sentence in 135 bits) | information | – |

The open points, settled with the series' start:

- **One release** with the twelfth, one start date, `THIRTEENTH_SERIES` the
  same day as `TWELFTH_SERIES`.
- **Each new topic** gets its icon, its picture, its three examples and its
  text on the topics' page from its own exhibits at the integration.
- **"Inspired by" only where it holds; sources before code; size limits from
  the first line,** as since the eighth.

## The fourteenth series: twenty more for the three youngest topics (decided 2026-12-22)

Marcel, 2026-12-22, before the branch of the twelfth and thirteenth series went
up: "Vorher noch eine neue Seite [Serie] als Workflow beginnen mit 20 weiteren
Exponaten". The twenty follow the wish of the day before, "um besser und
gleichmäßiger aufgestellt zu sein": the thirteen older topics hold 23 to 26
each, life 8, the earth and the sky 6, information 6, so all twenty go there,
and no new topic is opened.

| Topic | 230 | +20 | 250 |
| --- | --- | --- | --- |
| life | 8 | 7 | 15 |
| the earth and the sky | 6 | 7 | 13 |
| information | 6 | 6 | 12 |

Some count in one of the older topics too. The rows are the builders',
rewritten after the sources were read.

| # | Exhibit (id) | At the exhibit | To be checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 41 | Growth with a limit (yeast) | A flask of yeast doubles, slows and levels off; set the pace, the flask, the yeast sown and a steady harvest | Carlson's 19 amounts and Pearl's fit of 1925 (506.9 after 10 h, 93.4 in the best hour), ln 2/r, r·K/4 = 89.0 per hour; a harvest of 50 settles at 552.6, 100 empties it at hour 44.2 | life | – |
| 42 | Chance in heredity (drift) | 107 bottles of fruit flies: a harmless eye colour is lost in some and takes over in others, by the draw alone; set the flies in a bottle and the share at the start | Buri 1956, read: 30 lost, 28 taken over, 49 with both after 19 generations, the model 50.2 with nine flies; the share as the chance to take over; 4N generations for a new copy | life, chance | – |
| 43 | The sunflower's spirals (sunflower) | Every floret turned by one angle from the last; turn it by hundredths of a degree, let the head grow, count the numbered spirals at the rim | 137.50776°; 34 and 55 at 226 to 569 florets; narrowest place 84 % of a honeycomb, 58 % at 137.3°; 47 and 76 at 99.502°; 137.45° found by the iteration (Douady and Couder 137.47°) | life, geometry | – |
| 44 | How blood loads and unloads oxygen (oxygen) | Haemoglobin circles between lung and tissue; set the height, the breath, the tissue's pressure and pH, and the carrier | Severinghaus' fit of 1979 (75 % at 40 mmHg, 32 % at 20), 46.3 ml a litre, 35 mmHg in the lung on Everest, the Bohr shift to 33.2, the best p50's 114.3 ml | life | – |
| 45 | How long the coffee lasts (dose) | A day of coffee: the level in the blood climbs for three quarters of an hour after each cup and halves every four hours, so half of the cup at 19:00 is still there at bedtime; cups, milligrams, mass, half-life and bedtime are set by the reader | EFSA's draft opinion of January 2015 (complete uptake, tmax 30-120 min, half-life 4 h in a range of 2-8, V 0.671 L/kg, linearity to 10 mg/kg, ~100 mg near bedtime), Liu & Xu 2026 (smokers 3.5 h, non-smokers 6 h, pregnancy 11.5 h), Wikipedia's 2-10 mg/L in plasma | life | – |
| 46 | Why one gets tired (sleep) | A week of sleep pressure between two thresholds an inner clock moves; a night without sleep, a nap, night shifts or a flight on day 2; at noon one is more awake than at five. | Åkerstedt & Gillberg 1981 (six men at seven bedtimes, sleepiest 5 to 7), Torsvall et al. 1981 (3.3 h less by day), the equations from Skeldon et al. 2014, the numbers from Hagenauer & Lee 2013 and Rajdev et al. 2013; Borbély 1982 not read, Daan et al. 1984 as an abstract | life, oscillation | – |
| 47 | When an eye sees sharply (eye) | A book and a mountain seen by an eye that is too long, too short or fits; its lens bulges for the book, a glass slides its sharp range back, age narrows it. | Emsley's reduced eye through course notes, Atchison and others 2004 (0.35 mm a dioptre in 88 people, abstract), Duane's near point and Hofstetter's formula through Wikipedia, Strasburger and others 2018, Xiang and others 2021 | life, light | "Augenmodell" |
| 48 | How big is the earth? (eratosthenes) | Two sticks a metre long at noon, one far north of the other: their shadows' angles and the ground between them give the earth's girth; a third stick decides between a ball and a disc under a near sun. | Cleomedes in Heath's translation; Wikipedia's Earth's circumference, Meridian arc, Great-circle distance, Axial tilt, Flat Earth | earth | – |
| 49 | How far is a star? (parallax) | From one side of the earth's path to the other a near star shifts against the far ones by under two seconds of arc; three photographs part the shift from the star's own motion and give the distance, with the eye, Bessel's heliometer, Hipparcos or Gaia. | Reid & Menten 2020 on Bessel's 0.314″; ESA's Hipparcos and Gaia pages; Wikipedia's Stellar parallax, 61 Cygni, Proxima Centauri, Barnard's Star, Tycho Brahe | earth | – |
| 50 | The wave nobody notices at sea (tsunami) | A tsunami crosses the ocean at 713 km/h and half a metre high, and nobody on board notices; as the floor rises it slows down, closes up and comes to the coast 17 km long instead of 238 and nearly four times as high. | NOAA JetStream; George, Ketcheson & LeVeque 2019; University of Washington on 1960; Wikipedia's Green's law, Dispersion (water waves), 1960 Valdivia earthquake | earth, flow | – |
| 51 | The glacier flows (glacier) | A glacier 800 m thick runs through five years in ten seconds: poles set upright bend just above the bed, rows of painted stones bow out, the surface comes a kilometre along; half as thick it is a sixteenth as fast. | Greve's lecture notes 2010; Cuffey & Paterson's table in the ETH's notes; Nye 1965; Nishimura et al. 2013; Perutz 1950; Jouvet et al. 2011 | earth, flow | – |
| 52 | Why mountains have roots (iceberg) | Slices off an iceberg and a mountain range, the rest comes up; the land under an ice sheet, melted and today | 89.8 % under water (Lomonosov 90), Tibet's crust 82 km, 0.17 km lower per km removed (Molnar & England), the Alps' 30 km root, the mantle's 12,000 years (King), 11 mm a year at the Gulf of Bothnia | earth, equilibrium | – |
| 53 | How old is Ötzi? (carbon) | Count the carbon-14 left in Ötzi, coal or a sample of one's own, by decays or by atoms; the age's band narrows, tree rings give the years BC | Half after 5568 years (Stuiver & Polach), 60 million atoms in 1 mg, ± 1.9 ‰ in 48 min (AWI), 52,160 years at most (Zagreb), 1 % fresh carbon 4000 years too young, 3359 BC at the earliest (Bonani and others) | earth, chance | – |
| 54 | The shadow of another world (transit) | A star 157 light-years away gets 1.6 % dimmer for three hours every three and a half days: a planet nobody can see passes in front of it. Its size, its distance and how its path lies follow from the dip, and transits laid on top of one another bring an earth out of the noise. | Mandel & Agol 2002; Charbonneau et al. 2000; Winn 2010; Gilliland et al. 2011; the Nobel Committee 2019; Wikipedia's 51 Pegasi b, Limb darkening, Kepler | earth, light | – |
| 55 | A secret agreed in public (keys) | Two people call four numbers across a room and hold the same key (p = 23, g = 5: 8 and 19 called, key 2); a listener tries exponents round a clock of remainders (6 tries, or a table of 5 and one leap); a forger in the middle holds a different key with each; safe primes of 5 to 26 bits really broken, to 256 bits estimated (200 bits: 400 multiplications against about 10^30 steps) | Diffie & Hellman 1976 (IEEE Trans. Inf. Theory 22: 644, Hellman's copy at Stanford: the 18th power in 5 steps, 2^100 at 200 bits); English Wikipedia (key 18, order of 4 mod 7, ten primitive roots of 23); German Wikipedia (11^x mod 29 = 3, x = 17); RFC 3526, RFC 7919; Boudot et al. 2020 (795 bits) | information | – |
| 56 | The surfer who throws dice (surfer) | Eleven web pages and their links; a surfer clicks by dice, now and then jumps; links to draw, boredom to set, a link farm to build | Wikipedia's eleven pages as exact fractions (B 38.4, C 34.3, E 8.1 %) and for any d; the report's three pages 0.4, 0.2, 0.4; the textbook's farm; 0.85 a round | information, chance | – |
| 57 | The shortest round trip (salesman) | A string round the pins of ten Swiss towns, by hand, always to the nearest, untangled, or every one of the 181,440 ways tried; a circle, thrown pins, burma14, a hundred pins | (n − 1)!/2; the TSPLIB's burma14, 3323 km; Johnson and McGeoch's 25.6 % for the nearest-town rule; Held and Karp's additions; the average of all trips and a circle (derived) | information, geometry | – |
| 58 | A machine that learns from its mistakes (perceptron) | Twenty dots, circles and squares, shown one by one; after a wrong guess the machine moves its line, after 21 mistakes every dot is right; own dots, the four corners no line parts (with a second layer they are), Fisher's irises | Raschka's published weights for the irises (1.82); 14 of 16 patterns of the corners; 32 of 64 colourings of six dots; Novikoff's limit reached and a step of 2.64 (derived) | information | – |
| 59 | Reckoning with switches (adder) | Eight switches set two numbers, five lamps show the sum; the carry runs gate by gate; a place opened, of five gates or nine NAND; rows to 64 places | Leibniz 1703 (5 + 11); Shannon 1937 (eight rows); Wikipedia's nine NAND, 65 delays, −1 + 3; Burks, Goldstine, von Neumann 1946 (4.62) | information | – |
| 60 | The machine of four rules (turing) | A tape of 0 and 1, a head and cards of two rules: run the record machines of two to five cards, change a rule, ask whether it ever stops; a map of all 20,736 machines of two cards | S(2) = 6, S(3) = 21, S(4) = 107, S(5) = 47,176,870 and the number of five-card machines (bbchallenge 2026), Wikipedia's copying machine | information | – |

In reserve: walking and running (the moon walk, `moon`, has the Froude number),
the prime sieve, the queue at the till, the four-colour map, the loop of Mars,
raindrops, the lightning's distance, enzymes, copying DNA; and the twelfth's
reserve.

- **One start date,** `FOURTEENTH_SERIES`, the deploy's day (or the day after,
  if that is a Monday); provisional until then.
- **"Inspired by" only where it holds; sources before code; size limits from
  the first line,** as since the eighth.

## The fifteenth series: thirty more, every topic to twenty-three (decided 2026-12-23)

Marcel, 2026-12-23, as the fourteenth was being finished: "Und wenn du es
fertig hast starte gleich die nächste Serie in diesem branch für 30 Exponate
als Workflow". The thirty bring the three youngest topics level with the
others, by the same wish ("gleichmäßiger aufgestellt"), and open no new topic:

| Topic | 250 | +30 | 280 |
| --- | --- | --- | --- |
| life | 15 | 8 | 23 |
| the earth and the sky | 13 | 10 | 23 |
| information | 12 | 12 | 24 |

Some count in one of the older topics too, which hold 23 to 27. The rows are
the builders', rewritten after the sources were read; none has a model at the
museum.

| # | Exhibit (id) | At the exhibit | To be checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 61 | A helper with only two hands (enzyme) | An enzyme's places split table sugar one piece at a time: twice the sugar is 1.81 times as fast at 2 mM, a third faster at 16.7 mM (half the top speed) and 1.03 times at 256 mM, where the hands are nearly always full; 58.8 mM of fructose leaves a third of the half at 16.7 mM but 94 of 97 % at 512 mM; the law's 50 % is 49.96 % with a place to a thousand pieces and 33 % with one to one; 29 readings of 1913 lie 1.8 percentage points off the curves | Johnson & Goody 2011 (Biochemistry 50, 8264, PMC3381512: the 1913 paper's constants 16.7, 58.8 and 91 mM, 0.0454 ± 0.0032 a minute, table 1); Wikipedia "Michaelis–Menten kinetics", "Competitive inhibition", "Turnover number"; the scarce enzyme derived; a piece a second, one in two let go and the fructose's second assumed; the 1913 paper itself and Briggs & Haldane 1925 not read | life | – |
| 62 | From one to billions (`copies`) | Heat, cool, copy: the strands of one piece of DNA part and are completed, round after round, until the tube shines and the primers run out; pieces at the start 1 to 1 000 000, copied per round 50 to 100 % | 2³⁰; 2ⁿ − 2n of the wanted length (derived); 3.32 rounds for ten times less; Svec 2015: 24 readings, 17.2 rounds over 10⁵; Jansson and Hedman 2019: 3.3·10¹² copies at the end | life | – |
| 63 | Mendel's peas (`peas`) | Choose the grandparents (RR, Rr, rr), sow one of the eight children, left to itself or dusted by a wrinkled one, and harvest up to 7324 of its peas; look inside to see R and r | Mendel 1866: 5474 and 1850 of 7324, 372 of 565, 102 of 208; Punnett's square; Fisher 1936: 0.75¹⁰ = 0.0563 | life, chance | – |
| 64 | The moth that turned black (`moth`) | Let two centuries pass over a hundred moths on a trunk; set what camouflage brings in sooty and in clean air, the pale newcomers and the year the air clears; show the hidden pale gene | Haldane 1924 by way of Cook and Turner 2020: 1 to 99 % in 50 generations at 50 % more young (45 here); 40 counts at Caldy Common 1959–1998; 25.8 % of 933 in 1991 | life | – |
| 65 | The flock without a leader (flock) | Four hundred birds fly any way; each takes over the heading of its seven nearest, a little wrongly, and soon nearly all fly one way that nobody chose; set the error, the spacing and whom a bird watches, or startle them. | Vicsek et al.'s figure of 1995 (0.91 at ±30°; 0.69 at ±60°, where the engine has 0.77), the ceiling sin a/a = 0.827, chance's √(π/4N) = 0.044, 12.5 birds within sight; pulled apart, the seven nearest keep the very same flight (Ballerini et al. 2008) | life | – |
| 66 | The dance that shows the way (`waggle`) | Put flowers on a map and a clock beside it and see how the bee dances for them on the comb; let the hours pass and the dance turns; or read a dance and plant a flag where the flowers should be | Von Frisch 1973: 40° left of the sun is 40° left of up, about 4 s at 4500 m (4.1 here); Kohl and Rutschmann 2021: 2.20 s at 1.7 km; 33° an hour at noon in June | life, geometry | – |
| 67 | How the water gets up the tree (`tree`) | Let a redwood grow, dry its soil, heat its day and widen its pores until its threads of water tear or slip; at night they hang still, and still with more than any pump has | A pore of 10 nm bears 145.5 bar (Venturas 2017); 0.096 bar a metre before sunrise over ten redwoods (Koch; 0.098 here); noon 18.4 bar at 110 m, fitted; threads tear from 116 m, the tallest tree is 116.22 m | life, flow | – |
| 68 | Seeing with the ears (`bat`) | Fly a bat at a moth in the dark, 50 times slower, and watch each call and its echo; set the call's pitch and loudness and the insect's size, and hear the calls come faster until the buzz | Echo from 85 cm in 5 ms (4.98 here); Surlykke and Kalko 2008: a small moth heard at 7 m (6.3 in our air), all 27 ranges of their table within 13 %; Schoeppler 2023: 625 Hz lower at 3.8 m/s (644) | life, sound | – |
| 69 | How fast does rain fall? (`raindrop`) | Four drops let go together (the reader's, 5 mm, 0.5 mm, one without air), the reader's magnified with weight and drag; diameter, height | van Boxel's model, Gunn and Kinzer's measured speeds (by Dingle's table), Stokes, √(2gh) | earth, flow | – |
| 70 | Why thunder rolls (`thunder`) | A flash kilometres long and a ring of sound growing over it: cracks where a stretch lies across, rumbles elsewhere; distance, run through the cloud, new flash, sound | Few's string of pearls and parabola (1986), Glassner's 5 km bolt (2000), US National Weather Service, speed of sound | earth, sound | – |
| 71 | The wind that goes round (lows) | Air should rush straight into a low, and on the equator it would. At 47.5° north the turning earth bends it until it circles the low against the clock, in the south with it. | Stull, Practical Meteorology 2017, ch. 10 (inertial oscillation 17.45 h, geostrophic 18.9 m/s, gradient 8.54 m/s, drag 31.4°); two derived (nearest 387.7 km, equator 41.2 m/s) | earth, flow | – |
| 72 | When does an avalanche start? (`avalanche`) | A slab of snow on a weak layer: let it crack at 29° and at 31°; slope, thickness, friction; the avalanche runs down and stops | van Herwijnen and Heierli's 34 field tests, Gaume et al.'s layer strength, Bartelt, Salm and Gruber's Voellmy fluid, SLF | earth | – |
| 73 | Why a geyser takes breaks (`geyser`) | A shaft cut open fills with hot water and is heated from below, beside it each depth's temperature against its boiling point; the splash, the jet, the wait; depth, heat, inflow, long or short eruptions | O'Hara and Esawi 2013, Hurwitz et al. 2026, the park's leaflet of 2004 (93 °C, 105 °C, 92 and 65 min, 4.5 % steam, 28 m/s) | earth, heat | – |
| 74 | The shadow of the earth's core (`core`) | The earth cut open, a quake on top: without a core, with a liquid one, with the inner core, and Lehmann's sketch of 1936; the station moves; the ring where the waves are missing tells how deep the core lies | TauP's times for IASPEI 1991 (781.33, 1435.77, 1212.08 s), de.wikipedia's 145°, Lehmann's 112° and 154° | earth | – |
| 75 | Nine metres down, summer comes in January (`cellar`) | The ground cut open to 15 m under a year of air, a thermometer to pull down, the year outside and at its depth, one curve for what is left against how late; five grounds, Bern and Davos | Kelvin's Edinburgh series 1837-1854, Ingersoll and Zobel 1913 (Japan), Canadian Building Digest 180 (140.9 d, 1.34 K, 177.5 d, 14.5 m, 0.80 m), frost derived | earth, heat | – |
| 76 | The island drifts away (`hawaii`) | The plate slides over a hot spot; the reader sets speed and direction, or drags the row's end, until the volcanoes hit the real islands; with the bend, a turn; the ages over the distance | Clague and Dalrymple 1987 (86, 91, 78 and 65 mm a year, Midway 2432 km), the GPS station on Mauna Kea (71.89 mm a year) | earth | – |
| 77 | The planet that turns back (`retrograde`) | Two planets run round the sun with the line of sight from the earth to the stars; below, the loop on the sky; the reader slides the days, goes from loop to loop, takes Mars, Jupiter or Venus | JPL's approximate elements, almanac of the 2027 opposition (19 February, 15:45 UT; 0.677919 au), 779.94 days, Tatum's standstill formula | earth, geometry | – |
| 78 | Everything flies away from us (`hubble`) | A field of galaxies seen from any of them, back in time, with own motions; Hubble's 24 nebulae and the reader's line | one growth factor, flat universe (Planck 2018), least squares through the origin, Hubble 1929 | earth | – |
| 79 | The sieve of primes (primes) | A table up to 100 (30 to 1000, 4 to 30 a row): take a number and its multiples are struck out; 2, 3, 5 and 7 leave the 25 primes, six a row shows two columns; beside it a list of primes whose product plus 1 always shows one that is missing (30,031 = 59 · 509) | OEIS A006880, A007508, A000945; Wikipedia 'Sieve of Eratosthenes', 'Prime number theorem', 'Euclid number'; Euclid IX.20 (Joyce); GIMPS 2024 | information | – |
| 80 | Four colours are enough (fourcolours) | Paint Switzerland's 26 cantons (56 borders), a ring, twelve countries with five neighbours each or a drawn map of 5 to 40; or let the page paint by the first free colour (5 colours in the constitution's order, 6 in an unlucky one, 4 in the peeled one) or by a search that takes back; three colours proved too few, 6,314,112 ways with four | swisstopo swissBOUNDARIES3D; Wikipedia 'Four color theorem', 'Greedy coloring', 'Wheel graph', 'Planar graph', 'Kanton Bern', 'Kanton Schwyz' (de); OEIS A218514; Gonthier 2005; Robertson et al. (Georgia Tech page) | information, geometry | – |
| 81 | Why one always waits (queue) | A till with six minutes an hour to spare, and nine people at it on average; chance switched off, nobody waits; one line for all or a line at each till | Adan & Resing 2015; Erlang 1909 (transl. 1948); Little 2011; Abate & Whitt 1987; Wikipedia "M/M/1 queue", "M/D/1 queue", "Pollaczek–Khinchine formula" | information, chance | – |
| 82 | The jam out of nothing (jam) | Twenty cars on a ring, nothing in their way, and soon some stand while the jam runs backwards; cars, dawdling and top speed by hand, or one car made to stop | Nagel & Schreckenberg 1992; Schreckenberg et al. 1994; Eisenblätter et al. 1997; Chowdhury et al. 2000; Sugiyama et al. 2008 | information | – |
| 83 | Eight queens at peace (queens) | Eight chess queens on a board so that none threatens another: 4,426,165,368 ways to put them down, 92 are right; set by hand or searched row by row and back, with the tree of all boards | Wikipedia; OEIS A000170, A002562, A319235, A319283; Wirth, table 3.2; the Q27 project; Bowtell & Keevash 2021 | information | – |
| 84 | A million in twenty questions (halving) | Think of a whole number up to a million: the page asks "is it greater than …?" and has it after at most 20 answers, 19.95 on average; or ask yourself, for a number the page drew or against a page that settles on none and always leaves the larger part. A thousand 10, a thousand million 30, ten thousand million 34; cut at a quarter 24.81 on average, 48 at most; one after another 500,000.5; 25 if one answer may be a lie | English Wikipedia "Twenty questions" (2²⁰ = 1,048,576), "Binary search" (Knuth's means), "Linear search" ((n+1)/2), "Binary entropy function"; Osthus & Watkinson 2007, arXiv:0705.1220 (Pelc's theorem, 25; the answerer who does not settle); Bloch 2006 (the overflow in Java's binary search) | information | – |
| 85 | Seven bridges, one walk (`bridges`) | Through Königsberg over all seven bridges, over each just once: walk it, build a bridge more or fewer, turn the town into its net, or draw a net of one's own | Euler 1736, §14 (9 entries, room for 8) and §15 (16 for 15 bridges); the house in 44 ways (Sillke); the star in 2640 (OEIS A135388); 12 walks today; 9 crossings for a round trip | information, geometry | – |
| 86 | The last digit keeps watch (`barcode`) | Change a digit under a bar code, change over two neighbours or type a packet's own number, and see whether the till notices; five rules compared | GS1's rule (89 + 1 for 4006381333931), the swap of 6 and 1 (10), 10 of 90 pairs missed, ISBN-10 (132 = 12 · 11), IBAN (remainder 1), the AHV number (7, derived) | information | – |
| 87 | A picture made of waves (`pixels`) | Drag a line between a picture and what a JPEG leaves of it, set the quality or add the 64 waves of its blocks one by one | Wikipedia's block (first number -415.375, mean error 4.875), Wallace's block (34 bits, derived), equal sums of squares (200,537, derived), T.81's halved steps (8), a hard edge's seventh wave (tan(pi/16), derived) | information, perception | – |
| 88 | The text nobody wrote (`babble`) | Set how many letters a die looks back at and read what it writes with the odds of four Grimm tales: words that almost exist, and with more memory only copies | Shannon 1951's 4.76, 4.03 and 3.32 bits (27 signs, frequency, one letter before), his .12 for the e (1948), "abrakadabra" by hand (0.80 and 1/6 bit, derived) | information, chance | – |
| 89 | Who goes with whom? (matching) | Apprentices and firms each have a list of wishes: placed by hand, or by asking, putting off and turning down, until no two would rather have each other; whoever asks comes off best | Gale & Shapley 1962; the Nobel committee's texts of 2012; Wayne's slides to Kleinberg & Tardos; Knoblauch 2007 | information | – |
| 90 | There are no half seats (seats) | The votes of four lists shared out as 1 to 60 seats by three rules: one seat more, and the Cherry list loses one; Alabama 1880 and the National Council of 2023 | Wikipedia; the federal ordinance of 1.9.2021 and its population table; Balinski & Young, IIASA WP-80-131 | information | – |

In reserve: the honeycomb, the gecko's foot, the water strider, islands and
their species; Roche's limit, the dark night sky, the stars' colours, the
meteor; the vote without a winner, rule 30, sampling a sound, the proof that
tells nothing; and the fourteenth's reserve. After this series the three topics
are level, so the next could open one of the fields noted below (chemistry,
atoms, mechanisms), if Marcel wants it.

- **One start date,** `FIFTEENTH_SERIES`, the deploy's day (or the day after,
  if that is a Monday); provisional until then.
- **"Inspired by" only where it holds; sources before code; size limits from
  the first line,** as since the eighth. **New:** each topic's exhibits are read
  by an independent reviewer and corrected before the integration, as the
  fourteenth's were (38 findings in twenty exhibits; 27 in these thirty).

## The sixteenth series: chemistry, and atoms and quanta (decided 2026-12-23)

Marcel, 2026-12-23, with the fifteenth nearly built: "Baue gleich die nächste
Serie mit 40 Exponaten und 8 Agenten parallel". Asked where from, now that the
sixteen topics are level, he chose "Zwei neue Themen": chemistry (20) and atoms
and quanta (20). Three standing exhibits join each as a further topic (the
pulsing reaction, the heat pad, the enzyme; the dice that decay, the cloud
chamber, Ötzi's carbon), so both open with 23, level with the others. Two
of the forty stand in both, so chemistry opens with 25. The rows are the
builders', rewritten after the sources were read.

| # | Exhibit (id) | At the exhibit | To be checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 91 | The drop that turns it all (titration) | Lye drips into 25 mL of acid with a dye in it; nothing shows for 500 drops, and drop 501 turns the glass pink. Methyl orange fails in acetic acid; a hundred times thinner the leap shrinks. | Checked against OpenStax's Chemistry 2e §14.7 (38 table values within 0.02), pKa of acetic acid and phenolphthalein (Wikipedia); two cases derived | chemistry | – |
| 92 | Current from lemons (voltaic) | A copper coin and a zinc nail in lemons light a diode, if there are enough lemons: the electrons come from the zinc, which dissolves, not from the lemon. | Goodisman, J. Chem. Educ. 78 (2001) 516; IUAC ExpEYES-17 'Voltage of a lemon cell'; Wikipedia 'Daniell cell', 'Nernst equation', 'Light-emitting diode', 'Maximum power transfer theorem'; PR2 data sheet | chemistry, electricity | – |
| 93 | Water taken apart into two gases (electrolysis) | Two upturned tubes over two wires and a battery: set the current, the voltage and the room, and one side always has twice the gas | Faraday's law; Nicholson and Carlisle's reading of 1800 (142 to 72); 1.229 V (OpenStax); 39.4 kWh/kg; the US Department of Energy's 51 kWh/kg at 1.9 V | chemistry, electricity | – |
| 94 | Bread from the air (ammonia) | Nitrogen and hydrogen become ammonia over hot iron, and ammonia falls apart again: heat makes both quick but leaves little, pressure helps; the best temperature lies between. | Larson and Dodge's measurements (in Glasstone), Haber's Nobel lecture 1920, NIST-JANAF, Ernst 1928, Månsson and Andresen 1986 | chemistry, equilibrium | – |
| 95 | Cold slows the glow (glowstick) | Two glow sticks, one in ice water and one in hot water: heat makes the reaction fast, so the light is strong and soon gone; the sum of the light is the same. | Clark (chemguide), Smith and Kraft (AACT), Task 1998 (AFRL), Xu and Sun 2022 | chemistry, heat | – |
| 96 | Where does the wax go? (candle) | A candle on a balance: in the open it grows lighter, with its fumes caught heavier by the oxygen of the air (3.45 g a gram of wax), under a closed glass nothing changes and the flame is out at about 14 % oxygen, not at none | Hamins, Bundy and Dillon 2005 (NIST), Faraday's lectures, Universität Rostock 2008, Universität Bayreuth, RSC on Kempa 1967, CIAAW 2024, Wikipedia | chemistry, heat | – |
| 97 | Balls that order themselves (`packing`) | Shake a layer of 195 balls and let it come to rest, at once or slowly; lay them in squares or rows, take one out | π/(2√3) = 90.7 % and π/4 = 78.5 % of the plane; six neighbours round a gap; π/(3√2) = 74.05 % of space; copper 8.93 against NIST's 8.96 g/cm³; a lone ball's mean height | chemistry, geometry | same: the exhibit on crystals (id 3219), small balls shaken into patterns |
| 98 | Why salt melts ice (saltice) | Salt on 100 g of ice at 0 °C: it melts and grows colder, with 5 g already to −21.1 °C and no further; the room's heat melts the rest. | Checked against Clarke and Glew 1985, Ullmann and Blagden's law (Wikipedia), a winter services' chart (UW-Green Bay), Oró et al. 2012; one case derived | chemistry, heat | – |
| 99 | The egg that grows in water (`osmosis`) | An egg without its shell, a red blood cell or a leaf's cell in water, salt or sugar water swells, shrinks, bursts or goes limp | OpenStax 0.30 mol/L 7.6 atm; van 't Hoff's 1 % sugar 2/3 atm; saline 308 mmol/L; blood cells burst at 4.2 to 4.7 g/L; sea 27 atm | chemistry, life | none |
| 100 | The black pen is many-coloured (chromatography) | A black stroke on a paper strip, its foot in water: the climbing water carries each dye on in its own measure, and black comes apart into blue, red and yellow; the distance of the spots grows as the way, their width only as its root. The pens are invented | LibreTexts (Harvey) 26.3 and 26.4, Espinosa 2022, Kalish 2020, Chemguide, Wikipedia | chemistry, chance | – |
| 101 | The last water boils along (still) | Water with 10 % of alcohol boils and its vapour is half alcohol; caught and boiled again it gets stronger, plate by plate, until just under 96 % it stops. Above that boiling makes it weaker; benzene and toluene have no such stop. | Checked against Cornell and Montonna's 46 measured pairs of 1933 (within 2.2 points, 0.6 on average), the azeotrope at NIST (95.63 %, 78.2 °C) and Fenske's equation; two cases derived | chemistry, heat | – |
| 102 | How soap carries grease into water (`soap`) | Let soap into a piece of water 40 nm wide: single molecules up to a limit, then balls with grease in them; make the tail longer | Limits of 11 and 12 carbons (NBS 1971), mass action at 50 mmol/L, 62 a micelle, hexadecane in 3 % SDS, soap a gram of oil (derived) | chemistry | – |
| 103 | A thread out of a beaker (polymer) | Molecules with a hand at each end join up: at nine tenths done the chains are ten links long, only in the last per cent do they become a thread; three hands make a net. | Wikipedia (Carothers equation, Flory–Schulz distribution, Gelation, Flory–Stockmayer theory); Carothers' patents US 2,071,250 and 2,130,523; NASA-CR-129505 (1971); Chimia 20 (1966) | chemistry, chance | – |
| 104 | Why water is bent (molecules) | Pairs of electrons push each other away; set how many hold an atom and how many none, throw them, and see whether the molecule is straight, flat, a pyramid or bent. The rule fits water and ammonia with one chosen number, and gets xenon tetrafluoride wrong. | Wikipedia 'Thomson problem' (table), 'VSEPR theory'; NIST CCCBDB (H2O, NH3, H2S, NF3, SF4, XeF4) | chemistry, geometry | – |
| 105 | Caesar's last breath (`breath`) | A breath mixed evenly into the atmosphere, or a drop or a glass of water into Lake Constance or the sea: portions taken one by one, and how many of its molecules each holds | Jeans 1940: one molecule a breath; the molar volume; the atmosphere weighed by the barometer; Poisson's 63 %; 5·10²¹ atoms in a drop; Kelvin's glass in the sea, a thousand and not his hundred | chemistry, chance | none |
| 106 | Why the bottle fizzes (`soda`) | In a closed bottle nothing bubbles; one turn of the cap and 3.8 litres of gas want out of a litre, but only through hollows above half a micrometre | Kuntzleman and Kuntzleman 2021 (6 g at 4 bar, 0.5 µm, the mint's 3.2 g/L), Sander's compilation, the University of Florida's table (3.72 atm); one case derived | chemistry | none |
| 107 | Scale in the kettle, stone in the cave (limescale) | A drop takes carbon dioxide from the soil, dissolves limestone and lays it down again: a stalagmite in the cave, a crust in the kettle. Without soil no stalagmite grows. | Checked against the PHREEQC manual's example 3 (0.6 %, pH within 0.005) and own PHREEQC runs at 15 points (0.1 % to 50 °C, 0.7 % to 90 °C); three cases derived | chemistry, earth | – |
| 108 | Same formula, another shape (isomers) | Join carbon atoms on squared paper; the page says which molecule it is and whether it was there before, however it is drawn. Six make five molecules, ten 75, thirty more than four thousand million. | OEIS A000602; Henze and Blair 1931; Rains and Sloane 1999; Wiener 1947; NIST WebBook (boiling points) | chemistry, information | – |
| 109 | Sugar turns the light (sugarlight) | A tube of sugar water between two polarising filters glows from the side in leaning coloured stripes; other sugars and mirror molecules turn the light the other way. | OIML R 14 (the sugar scale), NIST SRM 17f, Mahurin, Compton and Zare 1999, Bureau of Standards Circular 44 | chemistry, light | Lichtspirale |
| 110 | The thin shield (ozone) | All the ozone above us, pressed to the ground, is about three millimetres thick; the sun keeps splitting and rebuilding it, and one ClO at 40 km catches free oxygen atoms 18,900 times as fast as an ozone molecule. | Jacob, Introduction to Atmospheric Chemistry, ch. 10; JPL 15-10; UNEP/WMO Twenty Questions 2022; WMO 2022; Wikipedia 'Ozone–oxygen cycle', 'Dobson unit' | chemistry, earth | – |
| 111 | Light gives the element away (`balmer`) | A tube of glowing hydrogen looks pink; through a prism four lines are left, and sunlight has dark lines in the same four places. | NIST Atomic Spectra Database (H, He, Ne, Na, Hg; ionization energy), Balmer 1885 in translation | atoms, light | «Spektren» (OG 2), the same in its core |
| 112 | Light knocks electrons out (photoeffect) | Bright red light frees not one electron from zinc; an ultraviolet lamp a hundred thousand times weaker does it at once. | Millikan 1916 (Phys. Rev. 7, 355): his slope for sodium and his line at 2535 Å; HyperPhysics' work functions; Wikipedia 'Photoelectric effect', 'Planck constant' | atoms, electricity | – |
| 113 | The shot that came back (goldfoil) | Aim alpha particles at one nucleus or shoot 100,000 times at a gold leaf, and choose how closely the positive charge sits together: only a ball under 44 fm sends one back (29.5 fm head-on at 7.7 MeV; 1 in 62,000 back from 0.4 µm in the model). | Rutherford 1911 (table, energy of a charged ball), Geiger & Marsden 1913 (counts, small screen), Wikipedia (27 fm, 0.02°) | atoms | – |
| 114 | Through the wall (tunnel) | A ball that is too slow rolls back from the hill, always. An electron is sometimes on the other side: at 4 eV against 5 eV and half a nanometre 17 of 1000. | Wikipedia "Rectangular potential barrier"; OpenStax, University Physics 3, §7.6; Binnig and Rohrer's Nobel lecture 1986 | atoms | – |
| 115 | The colour comes from the size (quantumdot) | One substance in six vials: grains of 2 nm glow blue, of 7 nm red; the electron shut in is a wave, and the narrower its room, the more energy. The simple box gets the direction right, not the numbers. | Yu and others' curve of 2003, after UW–Madison's and UConn's instructions; US patent 10,831,066 B2, table 1; Masadeh and others 2007; Wikipedia 'Brus equation', 'Particle in a box' | atoms, light | – |
| 116 | One electron after another (electrons) | Each electron makes one dot, seemingly anywhere; after some thousands stripes stand there, though each was sent alone. Shut a slit or tell the way, and they are gone. | Bach et al. 2013 (New J. Phys. 15: 033018); Tonomura et al. 1989 (Am. J. Phys. 57: 117); Wikipedia "Wave–particle duality relation" | atoms, chance | in part (Doppelspalt-Experiment I) |
| 117 | Up or down, never between (spin) | Silver atoms fly along a magnet's edge onto a plate: two lines 0.19 mm apart instead of a band full in the middle, however the magnet is turned; up, sideways, up again and one half comes out down. | Gerlach and Stern 1922; Friedrich and Herschbach 2003; Schmidt-Böcking et al. 2016; Mostafaeipour et al. 2024; Wikipedia "Stern–Gerlach experiment", "Bloch sphere" | atoms, chance | – |
| 118 | Two coins that made no agreement (entangled) | Set a plan for two partners who may not talk: eight of the sixteen win 75 % of the rounds, none more. Then give them an entangled pair and turn the filters: 85.4 % (S = 2.83), 158 rounds until it shows, and nothing to be seen on one side alone; below 70.7 % entangled no better than a plan. | Cleve et al. 2004 (3/4, cos^2(pi/8)), Hensen et al. 2015 (196 of 245, p = 0.039), Storz et al. 2023 (S = 2.0747), Wikipedia (2 sqrt 2, Werner states, no-communication) | atoms, chance, information | – |
| 119 | The eavesdropper who gives herself away (`photonkey`) | A key sent in single photons: whoever reads them on the way spoils a quarter of the bits kept, however she turns her filter, and the comparison shows it. | Bennett & Brassard 1984 (arXiv:2003.06557), Shor & Preskill 2000 (arXiv:quant-ph/0003004), Wikipedia "Quantum key distribution" | atoms, information | – |
| 120 | Light that makes light (laser) | Pump weakly and the atoms between two mirrors only glimmer; past a threshold each flash calls the next, and a beam stands there; with plain glass for a mirror it never does. | Wikipedia 'Lasing threshold', 'Population inversion', 'Planck's law', 'Helium–neon laser'; Saldutti, Yu and Mørk 2023 (arXiv 2305.15888) eq. 5; RP Photonics 'Gain Clamping' | atoms, light | – |
| 121 | The gas in the cellar (radon) | A house in section: uranium in the ground turns step by step into lead, radon, the one gas on the way, creeps into the cellar; let the days run, change the air changes, air for an hour. 437 Bq/m³ at a tenth of an air change an hour, 56 at one, 6089 sealed; airing takes as much as the decay at one change in five and a half days. | UNSCEAR 2000 annex B (tables 21–23), Spotar et al. 2018, LNHB's half-lives, Wikipedia "Bateman equation"; the Federal Office of Public Health for the reference value and the words on health | atoms, earth | – |
| 122 | Paper, sheet metal or lead? (shielding) | Alphas, betas and gammas fly at one plate; the reader chooses its material and thickness. The first two can be stopped, the third is only halved and halved again. | NIST's attenuation coefficients and ASTAR; a half thickness of lead measured in 2016; a laboratory's alpha range; NASA's electron range; four measured beta coefficients | atoms, chance | none |
| 123 | The chain reaction on a leash (reactor) | Pull the rods a little out: 1001 neutrons follow on 1000 and the lamp doubles every 38 s; without the 6.5 late ones it is away in 0.7 s. | Wikipedia 'Delayed neutron', 'Inhour equation', 'Nuclear reactor physics'; DOE-HDBK-1019/2-93 | atoms, equilibrium | – |
| 124 | Why the sun shines (binding) | Four hydrogen atoms on a pair of scales become one helium atom, and the pan rises: 0.7 per cent is gone, and that is the sunlight; two iron nuclei joined come out heavier. | AME2020's masses (mass_1.mas20); Wikipedia 'Proton–proton chain', 'Semi-empirical mass formula', 'Nuclear fission', 'Nickel-62', 'Sun'; IAU 2015 Resolution B3 | atoms, energy | – |
| 125 | An atom afloat (`iontrap`) | In a still field a charged atom hits a rod after 36 ns; in one that flips 23.5 million times a second it stays, up to q = 0.908, 2624 V for calcium-40 | Paul's Nobel lecture 1989; Wineland and others 1998; Schmidt-Kaler and others 2003; DLMF ch. 28 | atoms, oscillation | «Atome sehen», in part |
| 126 | Where is the electron? (orbitals) | The electron does not circle like a planet. Look ten thousand times where it is and a cloud appears: a ball, a dumb-bell, a ring. | NIST CODATA (Bohr radius); Wikipedia "Hydrogen atom"; HyperPhysics; Stodolna et al. 2013 (Phys. Rev. Lett. 110: 213001) | atoms, chance | – |
| 127 | Oil, one molecule thin (`oilfilm`) | The spoon measures the volume, the pond the area, and oil makes itself one molecule thin: divide, and a millionth of a millimetre is measured without a microscope | Langmuir 1917 (Table I), Rayleigh 1890 (0.81 mg, 84 cm, 1.63 nm), the Royal Society of Chemistry on Franklin's spoon, Bayreuth's sheet (7.4·10²³); two cases derived | atoms, chemistry | none |
| 128 | First red, then white, never green (glow) | A hot body and its light behind a prism: dark red, orange, white, bluish white, never green. By the physics without quanta it would shine light blue at every temperature, even cold. | CODATA's b; Lummer and Pringsheim's 2940 µm·K of 1900 (in Planck 1901); illuminant A; the Planckian locus' end; 54.7 lm/W at 4000 K | atoms, light, heat | – |
| 129 | The pattern behind the crystal (bragg) | X-rays through a turning grain of salt leave dots on a film; from where they lie one reads how far apart the rows of atoms are. Graphite, a pattern that never repeats and glass beside it; with green light no dot is left. | NBS Circular 539 (1953); W. L. Bragg's Nobel lecture 1922; Wikipedia "Scherrer equation", "Structure factor"; Nobel press release 2011 | atoms, light, geometry | – |
| 130 | Why the table has such gaps (periodic) | Electrons put in one by one: two fill the first row, eight the second; neon is full, sodium's eleventh sits alone in a new one, and argon is a noble gas with ten seats of its level still free. | NIST ASD (ground states, ionisation energies); Slater 1930 (Phys. Rev. 36: 57); Wikipedia "Aufbau principle", "Periodic table" | atoms, chemistry | – |

In reserve: the buffer in the blood, rust and the sacrificial zinc, flame speed,
the silver mirror, why a dye has its colour; the sodium lamp that takes the
colours away, uncertainty at a slit, magnetic resonance, the atomic clock, the
plasma ball. Mechanisms and technique (102 of the museum's exhibits) stay the
field not yet opened.

- **One start date,** `SIXTEENTH_SERIES`, the deploy's day (or the day after, if
  that is a Monday); provisional until then.
- **Sober where it could hurt:** principles, no recipes, no weapon design, no
  advice on health; one reading of quantum theory is never told as settled.
- **As since the fifteenth:** each topic is reviewed by independent readers and
  corrected before the integration. The lists at the size limit continue in
  `exhibit-modules-latest.ts` and `_catalogue_latest.py`.

## The seventeenth series: technique, and all the others (decided 2026-12-23)

Marcel, 2026-12-23, with the sixteenth integrated: "Nach dem Commit starte einen
workflow mit 60 neuen Exponaten und 20 parallelen Agents". Asked which topics, he
chose the last open field, mechanisms and technique, as a topic of its own (24), and
the other 36 for the eighteen standing topics, the smaller ones first. Three standing
exhibits join the new topic (the clock's escapement, the rope round the bollard, the
pump without a motor). The rows were the plan's, written from memory; they are the
builders' now, rewritten after the sources were read.

The same night, after twenty builders' test runs had used up the machine's memory and
ended the session, he had it go on differently: "Erweitere auf 100 Exponate
parallelisiert aber nur mit 10 Agenten. Und das testen vielleicht nach hinten
schieben". So forty more (191–230) over the standing topics, ten builders, and the
frontend's tests and the browser in a phase of their own, one heavy run at a time.

| # | Exhibit (id) | At the exhibit | To be checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 131 | Why gears have curved teeth (gears) | One toothed wheel turns another, half as fast and twice as strong: evenly with curved teeth, by fits with round pegs | Wikipedia "Gear", "Gear train", "Involute gear"; tec-science on meshing, contact ratio and undercut | technique, geometry | – |
| 132 | Three gears in one hub (planetary) | Sun, planets, ring: with 20 and 60 teeth and the sun held the output turns 0.75 or 1.33 times, with the ring held 0.25, with the carrier held a third backwards; the axle holds the difference of the torques | Sheldon Brown, "Internal-Gear Hubs" (3:4, 4:3) and the SW hub's page; Wikipedia "Epicyclic gearing", "Hub gear", "Sturmey-Archer" (SW 38.4 %); the axle's torque derived | technique, angular_momentum | – |
| 133 | How a car gets round the bend (differential) | Steer a car and watch its bevel gears; a wheel on ice, open or locked | Wikipedia (Differential, Turning radius, Locking differential, Limited-slip differential), raw.org's Ackermann, ToolBox and SAE grips | technique, momentum | – |
| 134 | A hundred kilos with one hand (pulleys) | The more often the rope runs to and fro, the lighter the load and the longer the rope: 306 N lift 100 kg on four strands, 222 N on six, for six metres of rope a metre; friction sets a limit of 11.1 times, and the sheaves' weight a best number, 43. | W/n and n·h; the sheave friction factor's geometric sum (API RP 9B as Wikipedia quotes it); the Crosby Group's tables for lifting and lowering; Plutarch, *Marcellus* XIV | technique, equilibrium | – |
| 135 | Five pins and one key (lock) | Five little pins stand in the way; only when all are at the right height at once does the cylinder turn: 7^5 = 16,807 cuts, 10,483 by the rule for neighbours; a master key opens 32 | Wikipedia 'Pin tumbler lock', 'Master keying'; the counts by the rule derived | technique, information | – |
| 136 | What carries a wing (wing) | The air above a wing gets to the rear edge first and never waits for the air below; tilt it, bend it, make it a board. | NASA Glenn "Equal Transit Theory Interactive", Wikipedia "Joukowsky transform", "Airfoil", "Wing loading", Ladson's NACA 0012 data | technique, flow | – |
| 137 | Four clocks in the sky (gps) | Take milliseconds off a phone's wrong clock until three rings round three satellites meet, drag the satellites and watch the place blur | Ashby 2003 (eq. 1, eq. 35), GPS.gov's 20,200 km, Wikipedia 'Dilution of precision' | technique, earth, geometry | – |
| 138 | The wind gives no more than 59 per cent (windturbine) | Brake the wind harder and more of it goes round the wheel: with a third of the speed left the wheel catches 16 of 27 parts, 9 go round, 2 move on; a published 5-MW turbine beside it makes 25 % of its full power in a year with a mean of 6 m/s. | Wikipedia 'Betz's law', 'Wind power'; Jonkman et al., NREL/TP-500-38060; NREL FLORIS's table; wind-data.ch | technique, energy, flow | – |
| 139 | Heat uphill (heatpump) | One kilowatt-hour of electricity brings 2.79 kWh of heat into the house at -7 °C, 1.79 of them out of the cold air; radiators at 55 °C cost 39 % more than a floor heating at 35 °C; a fridge leaves the kitchen its electricity. | Carnot's limit (Wikipedia 'Coefficient of performance'); the medians of 26 machines at the Swiss test centre WPZ (EN 14511); NIST's propane | technique, heat, energy | – |
| 140 | The balls that throttle the steam (governor) | Two balls swing out when the engine runs faster and close the steam; at 80 % load it settles at 46.8 turns a minute instead of 50. Set more eagerly it loses less, until it hunts to and fro. | Vyshnegradsky's condition as Sotomayor, Mello and Braga (arXiv:math/0604177) and Ball and Holmes (arXiv:nlin/0702044) give it; Maxwell 1868, On Governors; Wikipedia, Conical pendulum, Droop speed control | technique, oscillation | – |
| 141 | Too cold, too hot, too cold (shower) | The water comes 8 s late, so an eager hand gets it 50.8 °C hot, then 32.5 °C cold, right after 83 s; a patient one takes 47 s, one that counts the water in the pipe 36 s. | the shower equation's limits 1/e and π/2 (Budd, Plus 2021; Peet); four delays a swing (Ohira 2023); Wikipedia's method of steps and "Smith predictor"; pipe table to DIN EN 1057 | technique, oscillation | – |
| 142 | Straight out of nothing but circles (linkage) | Pull a pen held by Watt's three rods or Peaucellier's seven and see its error forty times enlarged; set the pins a millimetre wrong and the line becomes a circle of 26 m radius | Kempe 1877, Ferguson 1962, Wikipedia 'Watt's curve' | technique, geometry | – |
| 143 | The crank that walks (strider) | A crank turns evenly; ten rods make its circle a step: flat along the ground, then a lift and quickly forward. One rod 2 % too long, and the crank sticks. | Jansen's own page (archived 2018); Wikipedia 'Jansen's linkage', 'Theo Jansen'; Sünkün et al. 2022 (doi:10.53070/bbd.1173829) | technique, geometry | – |
| 144 | Four strokes, one of them pushes (engine) | A cylinder cut open, its loop of pressure and volume, the torque of one to six cylinders: 60 % of the heat becomes work at 10:1, the rest leaves at 471 °C; a flywheel of 1 kg lets one to four cylinders stop | 1 − r^(1−γ) = 51 % at 6:1 (OpenStax, University Physics 2, ch. 4); 786 K and 451.5 kJ/kg at 8:1 (Urieli, Ohio University); Wikipedia "Piston motion equations", "Mean effective pressure", "Flywheel" | technique, heat, energy | – |
| 145 | Twice as fast, four times as far (brakes) | Two cars brake for one ball after 2 s of reaction: where the one from 50 km/h stands (37.6 m), the one from 60 still does 50; with 1 s 42, with none 33, on every road; ABS against locked wheels on four roads | BFU's Bremswegberechnungen 2022 (37.6, 14.2, 39.3 m) and its sheet on 30 km/h zones 2023; Pacejka's Magic Formula with a typical set of constants (Wikipedia, x-engineer.org); √(60² − 50²) (derived) | technique, momentum | – |
| 146 | Nothing but triangles (truss) | Let a load roll over the bridge and see rods change from pull to push; take out one that carries and the bridge folds. | Wikipedia "Truss", "Truss bridge", "Euler's critical load"; Baker/Haynes, Engineering Statics; Meriam/Kraige sample 4/1 | technique, equilibrium | Balkenbrücke (in part) |
| 147 | A finger lifts a car (press) | Oil between a narrow and a wide piston, pumped stroke by stroke: 34 N on 1 cm carry 2000 kg on 24 cm (576 times), 0.17 mm a stroke, 1153 strokes and 115 m of way for 20 cm; 3 mL of air in the pump take 31 % of each stroke, 10 mL all of it | F1/A1 = F2/A2 (OpenStax College Physics 2e 11.5 and problem 25: 136 N on 2 cm); Pascal 1663, ch. II (one man against a hundred, a hundredth of the way); mineral oil's 0.4-0.5 % per 1000 psi (Casey, Machinery Lubrication); Boyle's law for the air (derived) | technique, equilibrium | David gegen Goliath, in part |
| 148 | Silence from two sounds (silence) | Headphones play the noise once more, turned upside down, and the two put each other out; the counter-sound comes a little late, which costs a drone almost nothing and leaves a good third of a hiss. | Rafaely 2001 (arXiv 2310.04191), arXiv 2310.04249, US patent 2,043,416, Wikipedia "Active noise control" | technique, sound | – |
| 149 | Hot and cold on one plate (microwave) | cheese melting in spots at rest, evener on the turntable; a ruler between two spots | Wikipedia, Stauffer, SciELO box, Püschner, second sum | technique, heat, light | – |
| 150 | The finger in the field (touch) | A finger dragged over 12 x 9 crossed wires takes 230 of a crossing's 1000 fF; a 1 mm glove leaves 39 %, under the threshold of 50 %; a drop raises the reading; two fingers read wire by wire give two ghosts | Microchip AN2934 (eq. 2-1, 8 mm disc, 0.89 pF) and TB3064 (0.5 to 1.0 pF, ghosts, example time of 1 ms a node); US 8,766,948 (glove in series); the bridge derived, the bell curve assumed | technique, electricity | – |
| 151 | Sharp and blurred (camera) | Close the hole stop by stop and the lamps' discs shrink, until the light spreads; take the glass out; compare with a phone. | Wikipedia "Circle of confusion", "Hyperfocal distance", "Pinhole camera"; Nasse, Depth of Field and Bokeh (Zeiss 2010); Zeiss depth-of-field tables; Wadhwa et al. 2018 | technique, light | Loch-Lupe (in part) |
| 152 | Why the power goes so high (powerline) | A small town needs 10 MW over 50 km: at 400 V no more than 6.7 kW get there, at 16 kV 37 % is lost, at 380 kV 0.04 %. | American Electric Power's line losses (Transmission Facts), Alfanar's conductor data sheet, the maximum power transfer theorem, Huber's readings of Lauffen–Frankfurt 1891, Swissgrid on grid levels, BFE's electricity statistics 2025 | technique, electricity, energy | – |
| 153 | Fifty times a second (mains) | A power station drops out: all generators, one wheel lit 50 times a second, slow down (3 of 300 GW: 49.61 Hz after 18 s) until the reserve holds them at 49.83 Hz and the second reserve brings back 50 | UCTE handbook, Policy 1 (2009) and Appendix 1 (2004); ENTSO-E on inertia (2020) and on the clocks of 2018 | technique, electricity, energy | – |
| 154 | The thread that goes round the whole bobbin (sewing) | Turn the handwheel and follow the loop round the bobbin; put the bobbin on a fixed axle, and no stitch forms. | US patents 2,394,511 (1946), 2,583,538 (1952) and 5,784,989; Coats' thread consumption ratios; T. Phillips, "Math and the Sewing Machine"; Wikipedia "Lockstitch", "Bobbin", "Rotary hook" | technique, geometry | – |
| 155 | The rocket that throws itself away (staging) | Of 100 t, 88 are fuel: in one piece it reaches 7.3 km/s, too slow for an orbit's 9.4, in three stages 10.9; the Saturn V gets 11.8 km/s, and 7.7 had it kept its empty tanks. | Wikipedia 'Tsiolkovsky rocket equation', 'Multistage rocket', 'Delta-v budget'; NASA SP-4029, Apollo 11 | momentum, energy | – |
| 156 | A boost from Jupiter (slingshot) | A probe falls towards Jupiter, flies past behind it and is faster than before, without a drop of fuel. | Wikipedia 'Gravity assist', 'Hyperbolic trajectory'; NASA 'Basics of Space Flight' ch. 4 and its gravity assist primer; JPL Horizons (Voyager 2 and Jupiter, 1979) | momentum, energy, earth | – |
| 157 | Stopping in a tenth of a second (airbag) | A crash test thirty times slowed: a car crumples by 45 cm from 50 km/h; its dummy is stopped at 16 g by a belt, 14 with an airbag, 28 with 5 cm of slack, 131 without a belt | HyperPhysics' Seatbelt Physics (30, 20, 150 g); a fall from 10 m (ISB Bayern); NHTSA test M20255204 (46.5 g, the model 18); the loose belt's way (derived) | momentum, technique | – |
| 158 | The hoop that does not fall (hulahoop) | The hips circle by 3 cm, twice a second, and a hoop of 80 cm hangs 11.7 cm below the waist; below 1.72 circles a second it falls. A straight figure carries nothing, a cone holds it nowhere. | Zhu, Pomerenk and Ristroph, PNAS 122, e2411588121 (2025); Seyranian and Belyakov, arXiv:1101.0072; Balasubramaniam and Turvey, Biol. Cybern. 90, 176 (2004) | angular_momentum, oscillation | in part: «Kugelschwingen» |
| 159 | The wood that comes back (boomerang) | Thrown upright and spinning, it flies a circle, leans over by itself and comes back into reach; flat, hardly spinning or without lift it does not | Hunt 2001 (radius, lift, spin of the circle); a flight summed strip by strip | angular_momentum, flow | – |
| 160 | The Moon brakes the day (moonbrake) | The tides rub: run billions of years and see one turn of the earth grow longer and the Moon move out, 3.83 cm a year today, until turn and month are equally long. | Laser ranging (Williams & Boggs 2016, in Farhat et al. 2022), G. E. Williams 2000 (rocks of 620 million years ago), Stephenson, Morrison & Hohenkerk 2016 | angular_momentum, earth | – |
| 161 | The lamp that takes all colours (sodium) | Under one yellow lamp a red shirt and a green one differ only in how bright they are; almost the same yellow mixed from red and green light makes the red one red again. | NIST ASD (Na D), the CIE's 1931 observer, Ohta's ColorChecker reflectances, D65 and LED-B3 | atoms, light, perception | Die gelbe Toilette - Herren |
| 162 | The clock whose pendulums are all alike (atomclock) | A cloud of caesium atoms tossed through a microwave box: ask with one flash or two, set the microwave by hand, then let the clock steer itself, also onto the wrong peak | PTB's 0.545 s and 0.92 Hz (Weyers 2018), Paris's 1.6e-14 (Guéna 2012), Rabi and Ramsey formulas, the red shift per millimetre (Bothwell 2022) | atoms, technique | – |
| 163 | The echo out of the water (mri) | A second radio pulse calls the faded signal of water's protons back as an echo; one row through a made-up head is read from it | CODATA 2022; Hahn 1950; Carr and Purcell 1954; Wikipedia's relaxation table for 1.5 T | atoms, life, technique | – |
| 164 | Half a tennis court in the chest (lung) | A tube divides 23 times, beside it a tennis court with the ends' wall laid out; one ball or 57 alveoli at each end, how fast the tubes narrow, how hard the breath | Weibel 2009 (23 divisions, 0.79, 130 m²), Ochs 2004 (480 million alveoli), Weibel's table by Schmidt 2022 (0.80 cm/s in division 17), Murray's law, Haut 2023 (Pe) | life, geometry | – |
| 165 | The one that is left (resistance) | 87 dishes of bacteria grow, then get what kills them; who is left is counted, by two stories from the same dice: resistant before by chance, or made so by the drug; rate and cells as sliders | experiment 23 of Luria and Delbrück 1943 as Zheng 2024 and Holmes et al. 2017 give it; Zheng 1999's moments; Lea and Coulson's algorithm and median | life, chance | – |
| 166 | Six corners save wax (honeycomb) | A comb cut as triangles, squares, round cells or hexagons, its wall counted; bend a cell's roof or let the squares' corners give way to the hexagon; push out the bottom | 1.140, 1.000, 0.931 m for a hundred cells of 25 mm² (Hales, arXiv:math/9906042); 120° (Plateau); 109.47° and 18 % at the bottom; 6.66 to 8.80 kg of honey a kilogram of wax (Whitcomb 1946) | life, geometry | – |
| 167 | A lake for a battery (reservoir) | Too much electricity and the water goes up the mountain, too little and it comes down again: a town of 100 000 households lives through the night on a lake of 0.67 million m³ if the sun feeds it, 0.10 if a plant runs round the clock; too narrow a pipe leaves part of it dark. | E = ηρgVH against Nant de Drance (operator; Swiss Federal Office of Energy): 19.8 against 20 GWh, 81 against 81.6 %; Darcy–Weisbach, Colebrook–White; ElCom's typical household | energy, flow | – |
| 168 | The falling weight that throws (trebuchet) | A box of five tonnes sinks 1.5 m, never faster than 2.8 m/s, and a ball of 50 kg leaves at 49 m/s and flies 250 m, with 91 % of the energy. The sling brakes the beam; without it 87 m. | Horsdal, arXiv:2303.01306 (Eq. 3, table 3, app. B); Horsdal, Johnsen and Rasmussen, arXiv:2502.19442 (the machine built: 42.8 and 32.2 m computed) | energy, technique | – |
| 169 | The small one that topples the big (dominoes) | Nudge a domino of 8 mm; twelve steps later one of 1.04 m and 49 kg falls. At 1.8 times a step the second stays standing. | van Leeuwen 2013 and 2004 (arXiv); Larham 2013; U. Toronto; Whitehead 1983 (by an account) | energy, momentum | – |
| 170 | The rock that flows upwards (waterfall) | Look at falling water for half a minute, then at the rock in its place: it seems to climb and gets no higher; the visitor times his own illusion beside a model of tiring cells. | Wohlgemuth 1911 and Addams 1834 (archive.org), Hershenson 1993 (abstract), Wikipedia "Motion aftereffect" | perception | Wasserfall-Effekt (klein), in part |
| 171 | It says red and it is blue (stroop) | Name the colour of a word that names another, 24 or 48 cards, two heaps of times and how sure their difference is; in a model the word leads for 55 ms and costs 183 | Stroop 1935 (63.3 s for 100 coloured squares, 110.3 s on clashing words; reading +2.3 s); Lee and Sewell 2024 (eq. 3, 4); gambler's ruin, Wald's equation; the slider values assumed | perception, information | – |
| 172 | The colour that is not there (afterimage) | Stare at the dot in a coloured cross for twenty seconds; on the empty grey stands another cross, pale and not quite in the opposite colour. | Witzel 2025; Koenderink et al. 2020; Kelly & Martinez-Uriegas 1993 (abstract); Wikipedia "Emmert's law" | perception, light | Farbumkehrung (in part) |
| 173 | Where does the sound come from? (locate) | A bird sits somewhere round a head: one ear hears it a third of a thousandth of a second earlier, which fits two places, one in front and one behind; turning the head leaves one. | Woodworth's formula and the rigid ball's series (MIT 6.551J; Treeby et al. 2006); Hartmann & Macaulay 2014; Carlini et al. 2024; McAnally & Martin 2014 | sound, perception, geometry | – |
| 174 | Twelve fifths do not meet (temperament) | Go up twelve pure fifths and you should be back home seven octaves higher; you miss by nearly a quarter of a semitone, and every tuning hides it somewhere. | Steck, Musical Temperament; Wikipedia 'Pythagorean comma', 'Wolf interval', 'Werckmeister temperament', 'Piano key frequencies' | sound, geometry | – |
| 175 | What the ear does not miss (masking) | A loud tone hides a soft one just above it but not below; a chord drops the partials nobody hears, and the rest needs 3 to 5 bits a number instead of a CD's 16. | Painter & Spanias 2000 (10.1109/5.842996), Wikipedia "Bark scale", "MP3", "Quantization (signal processing)" | sound, information, perception | – |
| 176 | Blood does not turn sour so easily (buffer) | The same acid drips into water, into blood's bicarbonate under a lid and into the same with a lung; the breath and the drops by hand, a real sprint by a button | pH 7.40 from 24 mmol/L and 40 mmHg (Wikipedia); 2.63 mmol/L per step of pH (Van Slyke's formula); pH 7.14 ten minutes after a sprint (Merrells 2019) | Chemistry, life | – |
| 177 | The zinc that gives itself up (rust) | A scratched steel sheet under a drop, bare, with zinc or with tin; rain, tap or sea water; the scratch 0.5 to 16 mm wide, a clock of days | 11.6 µm a year for 1 µA/cm²; the tin's factor of ten from the areas; full protection up to 2 mm in town air (the page: 2.4 mm); 85 µm of zinc for 87 years | Chemistry, electricity | – |
| 178 | The ball in the tower (damper) | High up in the tower hangs a ball of 660 tonnes; when the wind rocks the house, it swings a quarter of a sway behind and brakes it. | Wikipedia 'Q factor', 'Pendulum'; ESC2016-603 (0.15 Hz); Štěpánek & Máca 2021; Habib et al. 2016 (0.134); NPTEL | oscillation, technique | – |
| 179 | The washboard in the gravel road (washboard) | a blade over sand, pass after pass: above a critical speed ripples grow, below it they are smoothed; speed, mass, grading | critical speeds given by Percier and others 2013; its growth formula by hand and stepped | oscillation, momentum | – |
| 180 | The body that always gets up (gomboc) | No weight inside, no dent: however one lays it down, it rolls back to the one spot; a flat slice cannot. | Várkonyi & Domokos 2006 (Math. Intelligencer 28(4)); Sloan 2023 (arXiv:2306.14914); the lever and the volume's sum (derived) | equilibrium, geometry | – |
| 181 | The heap gets no steeper (sandpile) | Pour sand, dry or wet: it grows but gets no steeper than about 34°; on a grid of cells a grain sets off a slide of any size or none. | Halsey & Levine 1998; Richefeu et al. 2006; Dhar 1999; Levine & Peres 2011; Wikipedia, Angle of repose | equilibrium, chance | Sandbilder (in part) |
| 182 | The shadow mostly misses (eclipse) | Every month the moon's shadow flies past the earth, mostly above or below; run the months of a century, or level the moon's path. | NASA eclipse catalogue and "Periodicity of Solar Eclipses" (Espenak); Meeus's series in S. Keys's transcription; Wikipedia "Solar eclipse" | earth, geometry, light | – |
| 183 | The star that shifts (lensing) | Seven stars of the eclipse of 29 May 1919 beside the hidden sun, each shifted outwards, and one the visitor drags: 1.75″ at the rim after Einstein, half after Newton; from beyond 548 au a star behind the sun is a ring. | Dyson, Eddington & Davidson 1920 (Phil. Trans. A 220: 291); Will 2015 (arXiv:1409.7812); Fomalont et al. 2009 (arXiv:0904.3992); Wikipedia 'Einstein radius', 'Solar gravitational lens' | earth, light | – |
| 184 | A tap for the current (transistor) | A voltage on a plate that touches nothing opens a channel for the lamp's current: 32 mA at 2.6 V, 97 at 5 V; two on one input make a pair that rests without current. | onsemi's 2N7000 data sheet (0.14 V at 75 mA); MIT 6.012 (the gradual channel, the CMOS inverter); Wikipedia "MOSFET", "Subthreshold slope" | electricity, technique, information | – |
| 185 | The field that turns (rotor) | Three coils stand still, their field goes round 3000 times a minute and takes the wheel along at 2986; more load, more lag; two wires swapped, backwards; one coil only hums until pushed | German Wikipedia "Drehfeld"; Kloss' formula (TH Nürnberg); solved exercises of Rostock and TU Darmstadt | electricity, technique, angular_momentum | – |
| 186 | Shorter, and nothing missing (zip) | Type a text: its repeats become pointers, its common letters short words; the file is put together again piece by piece, and packed five times in a row | RFC 1951 (tables, worst case 5 bytes a block); Feldspar 1997 ("Blah b[D=5, L=18]!"); Python's zlib unpacks every file; the counting argument | information | – |
| 187 | A hand on the wall (maze) | A hand on the wall leads out of every maze without an island, of 24 in 50 with six; the counter leads out of all, chalk leads anywhere, water knows the shortest way | OEIS A007341 (100352), Tarry 1895 (390 steps a round), exterior angles (-4), Sylvester 2016 (630 steps there and back), Hladky et al. 2017 (0.2945 dead ends), dead-end filling (122) | information, geometry, chance | – |
| 188 | Further with dents (golfball) | One stroke, two balls: 227 m with dents, 100 m smooth. Take the spin off, or give the smooth ball the same lift: 155 m. | Smits and Smith's fit (US patent 10,118,696); Davies 1949 (abstract); TrackMan; Scientific American 2005 | flow, momentum | – |
| 189 | The picture you can look round (hologram) | A film with 1117 stripes to the millimetre and nothing else; in the laser it was taken with a card stands 80 mm behind it, and an eye 60 mm aside sees the ball the card hid; a broken piece still shows it all, through a smaller window. | d = λ/sin θ (University of Edinburgh, Modern Optics); the twin 2k_R − k_O (Wikipedia, "Physics of optical holography"); the single slit | light, geometry | The Kiss II (in part) |
| 190 | Greenland is not that big (worldmap) | Push Greenland down Mercator's map: 16.6 times too large at home, 1 % on the equator; two other maps keep the area or a middle way | Snyder 1987, Wikipedia 'Mercator projection', 'Equal Earth projection', 'Rhumb line', Natural Earth | geometry, earth | – |
| 191 | Two lights, one movement (phi) | Two small lights flash one after the other; with the right delay one sees a single light jump across, and the visitor's own answers stand beside a cell that compares two places. | University of Würzburg on Wertheimer 1912; Wikipedia "Motion perception"; Gepshtein & Kubovy 2007 | perception | Phenakistoskop; Skulpturen im Stroboskoplicht (in part) |
| 192 | A gram more or less (weber) | Two lines, which is longer, short pairs and pairs four times as long; two weights in the hand | Checked against DeWind & Brannon 2012, Hiramatsu 2015, Levitt's staircase | perception, information | – |
| 193 | The same grey twice (samegrey) | Two equal patches, one looks darker; cover the rest and they are alike; match them by eye and see by how much; in stripes a simple filter points the wrong way. | Gilchrist 1988 (0.64 Munsell units); Yu, Yamauchi and Choe 2004; Ross and Pessoa 2000; Wikipedia "Lightness", "sRGB", "68-95-99.7 rule" | perception, light | in part: Graustufenschieber, Farb-Kontrast |
| 194 | The triangle that cannot be (impossible) | Three beams at three right angles; the ends that look like one corner are 173 cm apart, and only one line of sight closes them. | A cube's space diagonal; the isometric view's 120°; The Illusions Index (Gregory 1968); Perth's two places | perception, geometry | in part: Eschers Unendliche Treppe, Unmögliche Muttern |
| 195 | More keys, more thinking time (choice) | One, two, four or eight lamps, a key for each: the visitor's own times rise by about as much with every doubling; the opposite key as a harder rule; one lamp preferred brings fewer bits and less time | Sleimen-Malkoun, Temprado & Berton 2013 (Table 1, slopes 76.9, 89 and 134.9 ms/bit; pilot 31 and 68); Wikipedia "Entropy"; Proctor & Schneider 2018 (abstract); Anwyl-Irvine et al. 2021 (80 ms) | perception, information | – |
| 196 | One tone made of many (timbre) | Slide one overtone after another into a pure tone: the note stays, the sound turns hollow or sharp; without its fundamental the wave still repeats as often. | Helmholtz, On the Sensations of Tone; Wikipedia 'Timbre', 'Missing fundamental', 'Gibbs phenomenon', 'Ohm's acoustic law' | sound, oscillation | "Obertöne machen die Musik; Ton Klang Geräusch" (in part) |
| 197 | The bang that flies along (boom) | A jet at Mach 2 and 18 km drags an edge of sound over three people: each hears it 49.7 s after the jet, in a strip 89 km wide; below Mach 1.15 no one on the ground does | Wikipedia "Sonic boom"; OpenStax 17.8; Maglieri and Plotkin (NASA); DLR, AIAA 2019-3387; NASA FS-2003-11-016 | sound, flow | – |
| 198 | Ten violins, twice as loud (decibel) | The visitor brings in violins and walks off: two are 3 dB and 1.23 times as loud, ten twice, and the eleventh is not noticed; how many decibels are "twice as loud" is chosen among three studies. | Edinburgh Musical Acoustics Tutorial 5, Warren 1970 (10.1121/1.1912298), Poulton et al. 1980 (10.3758/BF03204295), Wikipedia "Sone", "Sound pressure", "Inverse-square law", Suva 84001 | sound, perception | – |
| 199 | How long a hall rings on (reverb) | Clap in a church: 12.2 s; seat 200 people in it: 5.5 s; five times smaller it takes the same 395 hits in 2.4 s | Sabine's own reckoning of the Leipzig Gewandhaus (2.30 s) and Boston (2.31 s), his mean free path (7.8 m), Wikipedia's Sabine and Eyring formulas; twice as large, twice as long (derived) | sound, geometry | – |
| 200 | Fast when near, slow when far (areas) | Halley's comet spends 36 of its 76 years beyond Neptune and 78 days nearer the sun than the earth; its lap cut into pieces of equal time, all of one area | Wikipedia 'Kepler's laws of planetary motion', 'Kepler's equation', 'Halley's Comet', 'Season'; NASA fact sheets; JPL Horizons (1P/Halley 1986, 2000, 2023); Newton, Principia I, prop. I | angular_momentum, earth | Gravitationsmodell oder Der Potentialtopf (in part) |
| 201 | The star that becomes a top (pulsar) | Let the core of a massive star fall in from 1350 to 12 km and see it turn 12,656 times as fast, hang if it is too fast, slow down with age; one button gives the Crab pulsar. | Ott et al. 2006, Lattimer & Prakash 2004, Lyne et al. 2015 (Crab), Wikipedia (Pulsar, Crab Pulsar, Angular momentum) | angular_momentum, earth | – |
| 202 | The wheel that catches the train (flywheel) | A train brakes into a spinning ring and leaves on what it held: 100 kg of stainless steel are full after 15 % of the stop, 100 kg of carbon composite take it all. | Wikipedia, Flywheel energy storage (E/m = K·σ/ρ, 11 MJ for 200 t to 38 km/h, 85 % round trip), Specific strength, Gyrobus (de) | energy, technique, angular_momentum | – |
| 203 | The compass without a magnet (gyrocompass) | A fast wheel with a level axle, let go in the east, swings to north, 14 s a swing, and stands there after 45; flown north at 900 km/h it settles 38° beside it; at the pole nothing directs it | UC Santa Barbara demonstration 28.66; Chalmers 1920; Wikipedia "Gyrocompass" (en, de); Christou 1983 | angular_momentum, earth, technique | – |
| 204 | The pole star will not stay (precession) | Run forty thousand years and see the earth's axis go round like a slow top's and the celestial pole pass from star to star; set the bulge and who pulls. | Wikipedia "Axial precession" (after Williams 1994), "Pole star", "Thuban", "Vega"; the long-term path of Vondrák, Capitaine & Wallace 2011 as ERFA's code; Yale Bright Star Catalogue | angular_momentum, earth | "Rodeo-Kreisel", in part |
| 205 | In a zigzag against the wind (sail) | The sail's force is mostly sideways; the keel takes that and leaves the part ahead. In 5 m/s a keelboat gains most at 42° off the wind and makes no way nearer than 28°; an ice yacht goes 3.2 times as fast as the wind. | ORC VPP Documentation 2023; ORC's J/24 prediction; Dill 2003; NASA TM-82944; Wikipedia 'High-performance sailing' | momentum, flow, technique | – |
| 206 | Light that pushes (lightsail) | Sunlight pushes a sail of foil round the Sun; tilt it, and it climbs as far out as Mars or falls towards the Sun. | Wikipedia 'Solar sail', 'Radiation pressure', 'IKAROS', 'Crookes radiometer'; JAXA, 9 July 2010; Macdonald and McInnes, 'Realistic Earth Escape Strategies for Solar Sailing' | momentum, light | – |
| 207 | Does falling sand weigh? (hourglass) | An hourglass runs on a scale: 143.8 g too little while the first grains fall, 7.9 g too much in full flow, 128.7 g too much at the last grain, for 801 g of bronze powder in 1.16 s; over the whole run exactly the weight | Sack & Pöschel 2017 (0.087 N measured, 0.0777 here); Becker & Pöschel 2008 (2F²/ρA); Kassandrov & Silagadze (the sand in the air); two by the centre of mass (derived) | momentum, equilibrium | – |
| 208 | Where the blow does not sting (sweetspot) | A loose rod struck along its length: the grip stays for a blow on the centre of percussion, 48.7 of 72 cm, and does not quiver for one on the node, 55.9; a hand's mass moves the first to 41.1 cm, the node by 1; in the hand the node feels best | Cross 2004 (*Am. J. Phys.* 72, 622): 23.3 cm, nodes at 15.8 cm, 33 cm with a hand of 0.5 kg, 193 and 171 Hz; Wikipedia "Center of percussion", "Euler–Bernoulli beam theory" | momentum, angular_momentum | – |
| 209 | Work laid by (bow) | The arm draws a bow for a second; the string gives 48 J back in 13 ms, and an arrow of 20 g leaves at 61 m/s and flies 231 m. The javelin of the 1999 final had nine times the energy and half the speed; from this bow it would leave at 11 m/s. | Meyer, arXiv:1511.02250; Tuijn and Kooi, Eur. J. Phys. 13, 127 (1992); Kooi's thesis (Groningen 1983); Campos et al. on Seville 1999 | energy, technique | – |
| 210 | What a car's own headwind costs (cruising) | At 50 km/h the tyres take 70 % of the work at the wheels, at 120 the air 71 %; both cost alike at 76, and what runs besides sets the speed with the least electricity for the way. | Wikipedia 'Drag (physics)', 'Rolling resistance'; US DOE fueleconomy.gov; EPA Test Car List 2025; SAE 2020-01-1064; Mamala et al. 2023 | energy, flow, technique | – |
| 211 | Scales for atoms (massspec) | Weigh a thousand atoms of neon, chlorine, krypton or sodium: a voltage speeds them up, a magnet bends the light ones more than the heavy ones, and the plate shows a line for every isotope; a slit too wide runs them together. | Dempster 1918 (sodium, the slit's limit), Aston's Nobel lecture 1922, NIST isotopic compositions, Wikipedia (Time-of-flight mass spectrometry) | atoms, chemistry, technique | – |
| 212 | The narrower, the wider (uncertainty) | Close a slit on light, electrons or C70: the spot narrows to 0.57 mm (red light, 2 m, slit 1.57 mm), then widens to 7 mm behind 0.1 mm. | Nairz, Arndt, Zeilinger 2001 (arXiv:quant-ph/0105061): a·Δp = h, 43 µm behind 0.07 µm; Wikipedia, Fraunhofer diffraction, Diffraction, Fresnel integral, Uncertainty principle | atoms, light | in part: Lichtbeugung beim Laser |
| 213 | Two flashes, one place (positron) | Let pairs of flashes come from a hidden spot, three spots or a ring, up to 20,000, and make a picture of their lines: smeared, sharpened first, or cut to pieces by a clock; the ring's empty middle falls from 81 to 6 % once the lines are sharpened. | Konstantinou & Lecoq 2026, Zhu et al. 2026, Toussaint et al. 2024, Kak & Slaney 1988, NIST, Wikipedia (Positron emission tomography, Electron–positron annihilation, Radon transform) | atoms, life, technique | – |
| 214 | Why the Sun does not go out (fusion) | Protons run at the hill of their repulsion and turn back; per cubic metre the Sun's middle gives less heat than people do. | Wikipedia 'Proton–proton chain', 'Gamow factor', 'Solar core', 'Nuclear fusion'; Adelberger et al. 2011; Woosley's lecture 10; NASA's Sun fact sheet | atoms, earth, energy | – |
| 215 | The beat of the ice ages (iceage) | The earth's axis nods, its path stretches and its nearest point wanders through the seasons; the midsummer light of the far north rises and falls, and beside it stands the ice's record from the sea floor. | Berger and Loutre 1991 (NOAA: June light at 60° north), NASA (23 % at the most stretched path; the tilt's 41,000 years), the abstracts of Hays and others 1976 and Abe-Ouchi and others 2013 (the ice's 100,000), LR04 data | earth, oscillation | – |
| 216 | Too close to Saturn (roche) | Draw a moon inwards: a loose heap grows longer, comes apart at one distance and spreads into a ring; a firm one holds. | Wikipedia 'Roche limit', 'Hill sphere', 'Clohessy–Wiltshire equations'; Chandrasekhar 1963; Leinhardt et al. 2012; NASA's Saturn, ring and satellite fact sheets; JPL | earth, equilibrium | – |
| 217 | Six arms from one grain of ice (snowflake) | A flake grows cell by cell; change the weather and all six arms show it, make the air uneven and they part. | Reiter 2005 (preprint); Li & Schaposnik 2015; Libbrecht 2019 | chemistry, earth, geometry | Eisblumen; Im Kleinen steckt das Grosse: Kristalle (in part) |
| 218 | The battery as a rocking chair (lithium) | A phone's cell cut open: on charging 1.04 g of lithium goes from cobalt oxide to graphite, in use it comes back; 10 to 80 % in 42 min at 4 A, the rest in another 50 | Wikipedia (372 mAh/g, 13,901 C a gram, the end at 3 %); Li et al. 2025 (140 mAh/g); the fits in PyBaMM's Marquis2019; an integral over the level (derived) | chemistry, electricity, energy | – |
| 219 | Heavy goes slowly (muscle) | A muscle lifts a weight over a wheel with two rims: 5 g fly up in 0.16 s, 60 g take 3.8, 71 stay down; the most power comes at 20.6 g, 29 % of what it can hold, and a gear brings 150 g to that pull. | Hill, Proc. R. Soc. B 126, 136 (1938); Seow, J. Gen. Physiol. 142, 561 (2013); Douglas et al., Sports Med. Open 7:48 (2021) | life, energy | – |
| 220 | Three letters, one building block (codon) | The start of beta-globin's strand: change a letter and about one time in four nothing happens, leave one out and every later word is another, leave out three and the rest is right again; and codes drawn by lot against the real one | NCBI genetic code 1 and NM_000518.5; MedlinePlus HBB; Novozhilov et al. 2007 (69 %); Santos and Monteagudo 2011 (5.19); Haig and Hurst 1991 and Freeland and Hurst 1998 (abstracts) | life, information | – |
| 221 | Red light through the finger (oximeter) | A clip shines two colours through a fingertip and reads the blood's oxygen only from what dims with the pulse; hardly any red light does not fool it, a moving hand does. | Prahl's haemoglobin table; Blaney, Sassaroli and Fantini 2024; Quaresima, Ferrari and Scholkmann 2024; Yossef Hay and others 2018; FDA 'Pulse Oximeter Basics'; CDC on carbon monoxide | life, light, technique | – |
| 222 | Who takes the last match (nim) | Three or four heaps, take as many as you like from one; laid out in eights, fours, twos and ones, the heaps show who can win before the first move. | Bouton 1901 (35 lost starts of 680, his example, the last match that loses); Wikipedia 'Nim' | information | – |
| 223 | Down to the valley in fog (descent) | Under fog one feels only the slope underfoot and steps against it: too short a step is slow, beyond 2/λ it swings out; two hollows, momentum, and the error of a line through fifteen points as a land | Goh 2017 (steps up to 2/λ, with momentum (2 + 2β)/λ, best rate); Wikipedia "Simple linear regression" (61.272, 0.5762), "Gradient descent", "Backpropagation", "AlexNet"; Lemaréchal 2012 on Cauchy 1847 | information, geometry | – |
| 224 | Two coils and no wire between (transformer) | 6 V on 600 turns light a lamp on 1200 turns with 11.4 V, joined by iron alone; a battery gives only a flash, though its flux is 48 times as strong. | OpenStax University Physics 2, 15.6; Wikipedia 'Transformer', 'Magnetic circuit', 'Inductance', 'Inductive charging'; Faraday, Experimental Researches §§27–30 | electricity, technique | – |
| 225 | The tuning fork in the watch (quartz) | A fork of quartz swings 32,768 times a second, fifteen switches halve it to one step of the hand; a thousandth of a millimetre too long costs 52.6 s a day, 5 °C 35.3 s a month | Wikipedia 'Quartz clock' (the chain, the beam, −110 s a year); Blaauwgeers et al. 2007 (36,293 Hz reckoned); CTS TF32 data sheet (−13.6 ppm at 45 °C); two derived | electricity, oscillation, technique | – |
| 226 | Uphill first, then down (siphon) | Filled once, a 12 mm hose empties four litres over the rim in 33 s; the air carries 10.04 m at the sea, and a 1.52 m siphon boils at its crest at 38 600 feet and parts at 40 800. | Hughes & Gurung 2014 (5.6 l/min, waterfall at 39 000 ft, parted by 41 000); Boatwright et al. 2015 (9.94 m at 99.8 kPa); Wikipedia 'Siphon', 'Pythagorean cup' | flow, equilibrium | – |
| 227 | Nothing keeps warm (thermos) | Tea at 95 °C in a double-walled flask: after six hours 33 °C with air and bare glass, 40 only pumped empty, 43 only silvered, 80 with both; water from the fridge stays cold alike. | Lasance 2002 (thin air); Wikipedia 'Multi-layer insulation', 'Low emissivity', 'List of thermal conductivities'; Thermos FFX-902 (80 °C after 6 h, fitted) | heat, technique | – |
| 228 | Two lenses and the moon (telescope) | One lens throws a small picture, the other shows it like a magnifying glass: the moon stands upside down and 40 times as wide, but never finer than the front lens draws it. | OpenStax University Physics 3, 2.8; Wikipedia 'Magnification', 'Angular resolution', 'Exit pupil', 'Refracting telescope'; NASA on eclipse safety | light, technique | Teleskop nach Kepler |
| 229 | After the best comes the middling (regression) | A crowd tested twice: the best tenth, praised, falls back, the worst, scolded, catches up, though the words do nothing unless the visitor gives them an effect; by lot half is left alone; Galton's families | Galton 1886 (Table I, slopes 2/3 and 1/3); Wikipedia "Regression toward the mean", "Truncated normal distribution"; Kahneman's autobiography (the flight instructor) | chance, life | – |
| 230 | A sheet with only one side (mobius) | Twist a paper strip 0 to 3 times by half a turn, let an ant walk and paint it, cut it down the middle or at a third and pull the pieces apart | Four half-twists after the cut (Wikipedia), the table of the paradromic rings and the surface (MathWorld), √3 (Schwartz 2023, arXiv:2308.12641) | geometry | Möbius-Band; Möbius-Würfel-Schlinge (in part) |

- **One start date,** `SEVENTEENTH_SERIES`, the deploy's day (or the day after, if
  that is a Monday); provisional until then.
- **Sober where it could hurt:** principles, no recipes, no picking of locks, no
  advice on health or driving but in an official body's words.
- **Reviewed by independent readers** in groups of five and corrected before the
  integration, as since the fifteenth.

## The eighteenth series: sky and space, and the smaller topics (decided 2026-12-24)

Marcel, 2026-12-24: "Wenn es beendet ist bevor ich mich wieder melde starte die
nächsten 50 Exponate, gleichverteilt. Neues Thema wenn es sich lohnt, oder
unterrepräsentierte auffüllen." The sky is worth a topic: 23 standing exhibits belong
to it and stood under earth, energy or momentum. Twenty exhibits open it; thirty fill the
smaller topics (atoms and chemistry had 30 each, sound 33, most others 34 to 38). The rows
were written from memory; the builders rewrite them after reading the sources.

| # | Exhibit (id) | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 231 | So close that light goes round (blackhole) | Aim a ray of light past a black hole that does not spin: far out it is bent, at 2.6 of its radii it runs once round, closer it never comes back; below, the dark disc one sees, 2.6 times as wide as the hole, for Sgr A* (53 µas) and M87* (38 µas) with the rings measured | EHT, ApJL 875 L1 (2019) and 930 L12 (2022); Iyer & Petters 2006 (arXiv:gr-qc/0611086); Wikipedia 'Photon sphere', 'Schwarzschild geodesics' | space, light | – |
| 232 | A crumb that lights up the sky (meteor) | A crumb of comet, 5 mm and 0.05 g, comes in at 59 km/s: brightest 103 km up, burnt up at 96, bright for 0.7 s. It crashes into air, it does not rub. | Peña-Asensio & Gritsevich 2025 (single body), Campbell-Brown & Koschny 2004, Wikipedia 'Meteor', 'Perseids', 'TNT equivalent' | space, heat, flow | – |
| 233 | Big stars live short lives (starlife) | A star cluster grows old and its heaviest stars go out first: ten suns after 23 million years by a rule of thumb, the Sun after 10 thousand million; the heaviest still burning tells the age. | Wikipedia "Mass–luminosity relation", "Main sequence"; Ekström et al. 2012; Sandquist et al. 2020 | space, atoms, energy | – |
| 234 | The star that trembles (wobble) | Measure a star's speed night after night and fold the nights on a trial year until they fall on a wave: 51 Pegasi, 56 m/s every 4.23 days; an earth would take 488 readings over 24 years | 55.77 m/s of 51 Pegasi b and 469.22 of HD 80606 b (NASA Exoplanet Archive), 12.48 and 0.089 m/s for Jupiter and the earth (Trifonov 2024), the least mass of 1995 | space, light, momentum | – |
| 235 | Five places to keep pace (lagrange) | Set a probe beside one of the five Lagrange points and let it go: 15,000 km beside the earth's L2 it is gone after 122 days, at L4 and L5 it loops by itself, once in 222 years, as long as the larger body has 24.96 times the smaller one's mass; the hill it does not roll down, with and without the Coriolis force | Wikipedia 'Lagrange point', 'Trojan (celestial body)'; Cornish 1998 (NASA/WMAP); Greenspan 2014; Baldomá, Giralt & Guardia 2021 (arXiv 2107.09942) | space, equilibrium | – |
| 236 | The bus to Mars runs every 26 months (mars) | Start when Mars is nearest and you miss it by 85 days: the most sparing flight takes 259 days and must begin 96 days before, or 780 days later; more push halves the flight but hardly moves the launch day. | NASA "From Stargazers to Starships" 21b–21d, NASA fact sheets, Wikipedia 'Hohmann transfer orbit' | space, energy | – |
| 237 | The clock that runs slow in flight (muon) | A hundred muons fall 1917 m three times over: if all clocks ran alike 5 arrive, in fact 75, seen by us by their slow clock, seen by them by a way of 188 m | The factor at 0.8, 0.98 and 0.9952 c (Wikipedia, after Stewart and Frisch & Smith 1963), 456 m for half without dilation, 64.4 µs in CERN's storage ring (Bailey 1977) | space, atoms | – |
| 238 | Too fast at the edge (darkmatter) | The galaxy NGC 3198 from above: at its edge gas goes round at 149 km/s where its stars and gas could hold 65; heavier stars put the edge right and the inside wrong, an unseen halo of 5.7 times their mass fits, another law of gravity comes near | SPARC's table and paper (Lelli, McGaugh, Schombert 2016), Li et al. 2020 (the halo), McGaugh et al. 2016 (the relation), Wikipedia 'Circular orbit' | space | – |
| 239 | The star that tells how far it is (cepheid) | a pulsating star; the span from crest to crest on its light curve gives its true brightness, and that the distance | Benedict 2007 (law, parallax), Leavitt 1912 (0.48), Hubble 1929 (275,000 pc), the eclipsing pair in Andromeda (2.52 million ly), the two kinds (1.995) | space, light, oscillation | – |
| 240 | Gaps that Jupiter sweeps (kirkwood) | 121 bodies under 857,193 real asteroids counted by distance: in 10,000 years Jupiter clears the three at 3:1, and every other body stays. | JPL (elements, asteroid counts); Wikipedia 'Kirkwood gap', 'Jupiter'; Lecar et al. 2001 | space, oscillation, chance | – |
| 241 | The tail that flies ahead (comet) | On the way in the comet's gas tail streams behind, on the way out it flies ahead; the dust tail starts away from the sun and curves back | Krivov 2010 after Burns 1979 (0.574 at 1 µm), the gas tail's angle of comet Erasmus on three days (Li, Kim & Jewitt 2023), the wind-sock rule (Brandt & Rothe), Kepler's equations | space, light, flow | – |
| 242 | The moon shakes its head (libration) | The moon turns evenly but goes round unevenly and leans: its face rocks 8° sideways and nods 6.7°, and over six years 58.6 % of it come into view | 6.29° by the ellipse alone (German Wikipedia), 7°54′ with the sun and 59 % in all (Wikipedia, Stern), 6.688° of tilt (Cassini's laws), two lunes by hand | space, perception | – |
| 243 | A day longer than the year (mercury) | On Mercury the sun stops, goes back a bit and goes on; from noon to noon two years pass. The visitor sets the turns, the orbit's shape and the place. | NASA's fact sheets (175.94 and 116.75 days), Wikipedia 'Mercury (planet)' (still four days before the nearest point; 23.65° of 1896) and 'Astronomy on Mercury' (1.733°) | space, angular_momentum | – |
| 244 | To float is to fall (weightless) | A person on a scale in a cabin on an imagined rail 400 km up: gravity is still 88.5 % of the ground's and the scale shows 62 of 70 kg; make the cabin faster and at 7.67 km/s it shows nothing. The same in a lift with its rope cut and for 21 s in an aeroplane on its arc | NASA 'What is Microgravity?'; OpenStax University Physics 1 §6.1; Wikipedia 'Weightlessness', 'International Space Station', 'Clohessy–Wiltshire equations', fr 'Vol parabolique' | space, momentum | – |
| 245 | A crater far bigger than its stone (crater) | A rock from space strikes at a slant and leaves a round crater: 40 m of iron at 10 km/s one of 1.2 km, 29 times as wide by the rule; the bigger the rock, the fewer times its size. | Collins, Melosh & Marcus 2005; Wikipedia "Meteor Crater", "Impact event", "Impact crater" | space, energy, earth | – |
| 246 | The rain that comes from ahead (aberration) | All stars trace ellipses 41″ wide in a year, near ones and far ones alike: the earth runs through their light. Bradley's star stands furthest south in March, not in December as the parallax would have it. | Wikipedia 'Aberration (astronomy)', 'James Bradley', 'Gamma Draconis', 'HD 40873' | space, light | – |
| 247 | Why the night is black (nightdark) | A wood that grows deeper until a trunk stands wherever one looks, 67 m on average; among the stars a line of sight would need 6.9·10²⁴ light years, and light has come 1.4·10¹⁰: 5·10¹⁴ times too short | Lord Kelvin's Baltimore Lectures (1904), GAMA's fourth data release (2022), Wesson 1991 (abstract), Wikipedia 'Olbers's paradox', 'Mean free path' | space, light | – |
| 248 | The tone of two black holes (chirp) | Two black holes circle, draw closer and speed up until they touch; hear their wave rise: GW150914 from 35 to 150 Hz in 0.16 s and 8.4 waves, two neutron stars for minutes | chirp mass 28.6 (GWOSC), 350 km at 150 Hz and 8 cycles (PRL 116, 061102), 100 s from 24 Hz (PRL 119, 161101), 918 turns, LIGO's arms by the quadrupole formula | space, sound, oscillation | first_order |
| 249 | The moon that came late (romer) | Io's eclipses are seen later the further the earth is from Jupiter; the reader allows light minutes for the earth's orbit until his timetable fits, and has its speed | 8 min 19 s from the sun; Rømer's 22 min as 226,663 km/s; his four rounds of March 1672; the ten minutes foretold for 16 November 1676 (Bobis & Lequeux 2008) | space, light | – |
| 250 | Stars twinkle, planets do not (twinkle) | A star and a disc through the same restless air: the star's light varies by 29 %, Jupiter's by 0.5 %, because its disc is 29 patches of light wide up there | Patches of 0.07 m (Osborn 2015), a point's index 19.21·λ^(−7/6)·z^(5/6) (Kornilov 2021), a large mirror's 17.34·D^(−7/3), (cos γ)^(−11/6) towards the horizon | space, light, chance | – |
| 251 | The blue glow in the water (cherenkov) | An electron flies through water, waves of light run out from its way; faster than they are, it drags a cone of light behind it, though light in empty space still wins the race. | Cherenkov's Nobel lecture (1958), PDG 2024, Rädel and Wiebusch (2013), Wikipedia 'Frank–Tamm formula' | atoms, light | – |
| 252 | Drops that carry whole helpings only (millikan) | A droplet of oil is held still between two plates by the voltage and let fall; the two give its charge, and ten charges are whole multiples of 1.60·10⁻¹⁹ C, or of 1.59 with Millikan's viscosity of the air | Millikan 1913, drop no. 16 (0.545 mm/s, 2484 V, 6 % by Stokes alone) and his 1.5924·10⁻¹⁹ C; the SI's elementary charge; Bond's viscosity (1936) | atoms, electricity | – |
| 253 | The cup that empties itself (helium) | A cup of liquid helium that empties itself over its rim, half an hour a second; warmed above 2.18 K the film stands still; temperature, width and depth | Duthler's film flow at 1.65 and 1.28 K, Daunt and Mendelssohn's rate below 1.5 K; derived: the film's speed, the time to empty, the same film with friction | atoms, flow | – |
| 254 | The shirt that shines brighter than white (fluorescence) | A dark room, a lamp of one wavelength: under invisible light a shirt, tonic water and the two inks of an invented banknote glow, on average redder than what fell on them; green makes no blue; by day the brightened shirt gives back 115 % of the blue. | PhotochemCAD spectra (omlc.org); Wikipedia "Quinine", "Optical brightener", "Absorbance"; Sci. Rep. 2026 on brightened cotton | atoms, chemistry, light | – |
| 255 | A clock made of two clocks (zircon) | Two kinds of uranium in one zircon turn into lead, each at its pace: if both clocks agree the age holds, if not lead was lost, and a line through several grains still finds both moments. | Patterson 1956; Valley et al. 2015; Aleinikoff et al. 2011 (USGS); Wikipedia "Uranium–lead dating", "Age of Earth" | atoms, earth | – |
| 256 | A pinch of salt turns the flame yellow (flamecolour) | choose a metal, add salt, hold blue glass before the flame, see its light by wavelength | NIST's lines, the glass of NBS Report 3078, Harvey's 4 % for 10 K, Boltzmann | chemistry, atoms, light | – |
| 257 | The helper that stays behind (catalyst) | Exhaust runs through a coated ceramic honeycomb: warm it, set the air, take the coating away, and see how much carbon monoxide and nitric oxide comes out as carbon dioxide and nitrogen | Dryer & Glassman's rate against 90 % in 250 ms at 750 °C; the 2.74 m² a litre of a 400-cell honeycomb; the window's lean edge at F/A 0.997 (Pundir, NPTEL); 107 kJ/mol on platinum (Depcik et al. 2013) | chemistry, technique | – |
| 258 | The jet that bends (polarwater) | A charged comb bends a thread of water and hardly moves lamp oil: not the molecules' polarity does it but the charge the comb draws into the drops. | Ziaei-Moayyed et al., J. Chem. Educ. 77, 1520 (2000); Brindle and Tomlinson, J. Chem. Educ. 52, 382 (1975); Wikipedia 'Dielectrophoresis', 'Bjerrum length', 'Capacitance' | chemistry, electricity | – |
| 259 | The reaction that runs back (lechatelier) | Press the brown gas together: it turns 2.7 times as dense and pales to 1.5 times within seconds, not because the reaction is slow (2 µs) but because the heat of pressing has to leave | The equilibrium constant at 25 and 77 °C (NIST-JANAF) and in a textbook (ChemPRIME), green light through 3 cm (Dixon 1940); derived: 1.52 times as dense at half the volume, 2.1 µs (after Borrell 1988) | chemistry, equilibrium | first_order, numerics |
| 260 | Clear until the first grain falls (crystalgrow) | Brine holds 1.4 times the salt that stays dissolved: a grain of 1 nm vanishes in it, one of 2 nm grows until the surplus is out. | Desarnaud et al. 2014 (arXiv 1401.7761), Cedeno et al. 2023 (arXiv 2301.11088), Wikipedia 'Classical nucleation theory', 'Solubility table', 'Sodium chloride' | chemistry, earth | – |
| 261 | The flame behind the net (fireflame) | A flame runs through methane and air at the pace of a slow stroll; a fine wire net stops it, a coarse one lets it through. | Hermanns (2007), Hayashi (1983), Gutkowski and Parra-Santos (2014), Bureau of Mines Bulletin 627, NACA Report 1300, Thomas on Davy (2015) | chemistry, heat, flow | – |
| 262 | Why the octave melts together (consonance) | Slide one note past another: rough, smoother, rough again, and calm wherever partials meet, at 3:2 and 2:1; stretch the partials and the calm octave moves to 1284 cents | Sethares 1993 and his program after Plomp and Levelt 1965, listeners' peaks at 12.04 and 12.78 semitones (Marjieh et al. 2024), a free bar's partials | sound, perception | – |
| 263 | A picture made of echoes (ultrasound) | A click of less than a millionth of a second goes in, echoes come out, and line by line they make a picture. The visitor slides the probe, sets the pitch and swaps the gel for air. | OpenStax 17.7 (1.4 % from fat to muscle, impedances), Univ. of Michigan SOCR ch. 3 (99.9 % at air, 130 µs for 10 cm, 0.31 mm and 12 cm at 5 MHz) | sound, life, technique | – |
| 264 | The tone that carries a drop (soundlift) | A drop hangs in a tone nobody hears, and the tone squeezes it flat: under 155.8 dB it falls, over 167.5 dB a water drop of 1.5 mm finds no shape any more and bursts (in the model); small drops withstand more. | Anilkumar, Lee, Wang 1993 (abstract); Saroj, Thaokar arXiv:2307.00400; Andrade, Marzo 2019; Andrade et al. 2018 | sound, equilibrium | – |
| 265 | The channel that carries the whale's song (whalesong) | Close to a thousand metres down sound is slowest: flat rays are bent back there from above and below and touch neither surface nor bottom; a whale singing near the surface is heard again some 50 km on. | Wikipedia 'SOFAR channel', 'Speed of sound' (Mackenzie); Discovery of Sound in the Sea; Munk et al. 1994 | sound, earth | – |
| 266 | One station out of many (radio) | Turn the knob, and of five equally strong stations one remains; make the circuit sharper, and the neighbour 9 kHz off goes, but so does the treble | f0 = 1/(2π√(LC)), Δf = f0/Q, Q = R√(C/L), Δω = 2α (Wikipedia); the neighbour's 48 % and the treble's 34 % from the circuit's admittance | oscillation, electricity; second_order | – |
| 267 | The bridge that began to sway (footbridge) | A crowd on a footbridge from above, number, damping and spread of rhythms by slider, a crowd test, a dial of everybody's step | Strogatz et al. 2005 (SI): 148 people, 200 s at 164; Dallard et al. 2001: 73 | oscillation, technique, chance | in part («Hängebrücke») |
| 268 | The wave from ahead that tips sideways (rolling) | a container ship steams into the waves; speed, course, waves, roll period and damping are set, the ship rolls with every second wave; a map shows where a small roll grows | IMO's encounter period (12.83 s), ABS' sample ship (8.29 s) and edge of the tongue (11.15 m), France and others 2001 on the storm of 1998 (two waves a roll), the growth e^{2π(C/4 − ζ)} (derived, 1.66) | oscillation, flow | – |
| 269 | Into a twist in mid-air (twist) | A diver turns the arms like a steering wheel, leans 7.5° and twists 2.5 times a somersault; the arms back after a whole number of twists stop it, half a twist off they speed it up. | Bharadwaj et al. 2015 and Tong & Dullin 2016 (arXiv), Ng (tilts of 5° and 10.8°), Wikipedia 'Diving (sport)' | angular_momentum, energy | – |
| 270 | The reel that follows its thread (yoyo) | Pull the thread gently and flat, and the reel rolls to you and winds it up; gently and steeply, and it rolls away; at 60° for a hub half the rim it does neither. | MIT 8.01L study guide, problem 10.11; Alberding, "Yo-yo Pull"; Allain 2010 | angular_momentum, energy, momentum | – |
| 271 | The satellite that lay down (explorer) | America's first satellite was to spin like a pencil about its length; within its first lap its axis reeled on a cone of about 60°, and by March it tumbled once every 7 seconds. | Likins, JPL TR 32-860 (1966); Van Allen's journal, 6 March 1958; Bloch et al. 1996; Wikipedia 'Tennis racket theorem', 'List of moments of inertia' | angular_momentum, technique | – |
| 272 | The rope walker's pole (ropewalk) | Let go, he falls in 1.4 s without a pole and in 2.2 s with 12 m of it; held by himself, who answers late, or by the reader's hand | Morasso's 0.3477 and 0.5417 s; Kovacs, Milton and Insperger's latest answer and their 10 % (2019) | equilibrium, life | – |
| 273 | The wall that feels only the depth (dam) | A lake ten kilometres long presses no harder on its dam than one of ten metres; the visitor shapes a gravity dam until it neither slides nor tips: at the foot about three quarters as thick as high, if drains take away half the water's pressure under it. | US Army Corps of Engineers EM 1110-2-2200; UFC 3-220-20, Table 4-1; OpenStax College Physics 2e; Grande Dixence SA; Wikipedia 'Grande Dixence Dam', 'Arch dam' | equilibrium, flow, technique | – |
| 274 | Quicksand does not swallow you (quicksand) | Water presses up through sand and a figure sinks in: quicksand is twice as dense as a person, so in the model it stops just below the navel. The danger is the tide. | Wikipedia 'Soil mechanics', 'Quicksand', 'Seepage'; Nature 437:635 (summary); arXiv:1304.4895; de Leva 1996 | equilibrium, earth, flow | – |
| 275 | A balance of balances (mobile) | One gram more on a leaf tips every rod above it, by 16.7°, 10.8° and 14.4°, and no other; shift the threads until all four hang level, or find the weights in three puzzles. | Wikipedia 'Lever', 'Center of mass', 'Mechanical equilibrium'; Museo Galileo on a balance's sensitivity; Calder's "I begin with the smallest and work up" (quoted by M. Mahler) | equilibrium, geometry | – |
| 276 | The thermometer that chirps (cricket) | Count a tree cricket's chirps for 7 seconds and add 5: that is about the degrees Celsius. The wrong recipe, or a look-alike cricket, misses by several. | Walker 1962; Dolbear 1897; Bessey and Bessey 1898; Fulton 1925 | life, heat, sound | – |
| 277 | How chance makes an eye (eyesteps) | Two flat strips of cells meet the same blind one-per-cent changes: the one that keeps only what sees finer is a lens eye after some 500 tries, the one that keeps everything gets nowhere. | Nilsson and Pelger 1994 (abstract, and as others report it); Nilsson 2009; Nilsson et al. 2014; Wikipedia "Evolution of the eye" | life, information, chance | – |
| 278 | Where the vessel forks (vessels) | Make a forking vessel wider or narrower and find where it costs least: there, in the model, the blood drags on every wall alike and the cubes of the widths add up. | Wikipedia 'Murray's law', 'Hagen–Poiseuille equation'; Alarcón, Byrne and Maini 2005; Reneman and Hoeks 2008; Taylor et al. 2024; McCulloh et al. 2004 | life, flow | – |
| 279 | The hammer without a kick (hammer) | A solid head and one with loose shot strike an anvil side by side, slowed 250 times; share of shot, its way, springiness and face by slider | Morrison & Petry's hammers (0.95, 0.70); US 7,134,363 B2: 30 to 60 % shot | momentum, technique | – |
| 280 | Two on the ice and a rope (tugofwar) | Only one of the two hauls, and both slide: on ice without friction 40 kg and 80 kg meet 6 m and 3 m from their places, whoever pulls and however hard; on wood the one whose feet hold better wins | OpenStax University Physics 1 §5.5, §6.2; Wikipedia 'Center of mass', 'Recoil', de 'Actio und Reactio'; two textbook exercises on Physics Forums | momentum, energy | – |

- **One start date,** `EIGHTEENTH_SERIES`, the deploy's day; provisional until then.
- **As the seventeenth:** ten builders at most, the heavy tests last, independent readers
  in groups of five. The black hole, the crater and the medical exhibits stay sober:
  a model's result is told as one, no advice.

## The nineteenth series: the smallest topics once more (decided 2026-12-24)

Marcel, 2026-12-24: "Im Anschluss nach der 18. noch eine 19. Serie nachschieben mit
noch einmal 75 Exponaten", and later that day: "Alle Serien in den nächsten Pull
request." No new topic: the seventy-five go where the fewest exhibits stand. The rows
were written from memory; the builders rewrite them after reading the sources.

| # | Exhibit (id) | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 281 | Why carrots are orange (dyecolour) | Make a chain of carbon atoms longer, double bond by double bond, and the glass turns from clear to yellow, orange and red, with what is left of daylight beside it | Gupta 2015 (peaks of phytoene, lycopene, lutein), Kuhn 1949 (abstract), Lakehead University's manual, PhotochemCAD | chemistry, light, atoms | – |
| 282 | Lemon on the apple (browning) | Two bowls of grated apple: one turns brown, the other stays pale until the vitamin C of the lemon is used up. | Uno and others 2000; Murata and others 1992; Jiang and Penner 2021; Wikipedia 'PH' | chemistry, life | – |
| 283 | The white ring in the tube (whitering) | Ammonia and hydrogen chloride start from the two ends of a tube of air; a white ring appears where they meet, and it wanders. Its place depends on the sources' strengths, not on the speeds alone. | Tang, Cox and Kalberer 2014 (diffusivities); J. Shinn's thesis, Colorado State 2012, with S. Thompson's 17 measurements; Einarsrud et al. 1998; RSC Education; Wikipedia 'Graham's law', 'Maxwell–Boltzmann distribution' | chemistry, heat, chance | – |
| 284 | Red cabbage, blue cabbage (cabbage) | The same juice is red with vinegar, blue with baking soda, green with washing soda and yellow with lye. | Fenger and others 2021; Seco and others 2024; Chigurupati 2002; Ahmadiani 2016; OpenStax Chemistry 2e | chemistry, light | – |
| 285 | Strom aus Wasserstoff, ohne Feuer (fuelcell) | Hydrogen on one side, air on the other, a skin between them: out come current, water and heat; draw more current and see how much turns to heat | 83 % and 0.675 per volt (Fuel Cell Handbook); 0.60 V at 6.04 A, 0.40 V at 14.78 A, 0.23 W/cm² (Özsan 2012); 2.5 times the electricity of a battery car (PSI 2025) | Chemistry, electricity, technique | – |
| 286 | Concrete hardens under water (concrete) | A cube of concrete in a tub of water and a wall that warms itself, over 28 days; dried after a day the cube stays at 5.7 MPa instead of 24.1, the middle of a metre-thick wall gets to 52 °C. | Miarka 2024 (Schindler's model); Bentz 2009 (Powers' model); Siew 2003; Huang 2025; Wikipedia 'Portland cement' | chemistry, heat, technique | – |
| 287 | Flour that goes up in a flash (surface) | The same flour as one ball and as grains, lit at the same moment: a kilogram's grains of 0.05 mm have 2163 times the ball's surface and, in the model, burn in 2.5 ms, the ball in 3.2 h. | Wikipedia 'Dust explosion' (120 and 0.048 m²); Dasappa et al. 1994; Motiei et al.; Panahi et al. 2019; HSE, OSHA | chemistry, energy | – |
| 288 | Caraway and mint, mirrored (mirrormolecule) | Turn a molecule's mirror image as one likes: at most two of four neighbours find their place; one form smells of caraway, the other of mint. | Wikipedia 'Carvone', 'Chirality (chemistry)', 'Glycine', 'Tetrahedral symmetry', 'Cahn–Ingold–Prelog priority rules'; Laska and Teubner 1999, Friedman and Miller 1971 (abstracts); PubChem | chemistry, life, geometry | – |
| 289 | A fish up close, a cat from afar (hybrid) | Step back and the fish turns into a cat: a picture 8 cm wide changes at 2.1 m in the model, at 2.2 degrees whatever its size. | Oliva, Torralba and Schyns 2006; Mannos and Sakrison's curve after Matkovic (1998); Wikipedia "Contrast (vision)", "Visual angle", "Parseval's theorem" | perception, light | – |
| 290 | The missing window (changeblind) | Two pictures of a row of houses take turns with a blink between, one window comes and goes, and one looks for it, with the blink and without; a model that holds five of 48 needs 5.3 alternations (3.4 s) on average. | Rensink, O'Regan & Clark 1997 (10.9, 4.7 and 0.9 s); Rensink 2000 (abstract), 2001; Wikipedia 'Geometric distribution'; WCAG 2.1, 2.3.1 | perception, information | – |
| 291 | Two points, one touch (twopoint) | Two blunt points on the skin at eleven places: in one measurement 2.5 mm were enough at the fingertip to feel two, the calf took 37.5; the textbooks' rule of a calm nerve fibre between fits the hand and asks too little elsewhere. | Mancini et al. 2014; Corniani & Saal 2020; Tong et al. 2013; Wikipedia 'Two-point discrimination' | perception, life | – |
| 292 | Equally long by eye (misjudge) | Set two lengths equal by eye, then lay the ruler on: with arrowheads, between rails, among circles, and plain; the errors gather on one side, and repeating closes the range round the wrong value. A model of the arrowheads: 9.8 % too long, none with upright wings. | Bulatov et al. 2009 (eq. 8, Table I); Student's t; Segall 1963 via Wikipedia; Knol 2015; Axelrod 2016 | perception, geometry | in part: Gleich und ungleich |
| 293 | You see sharply only a thumb's width (fovea) | A page of letters before resting eyes: of 63 letters of 3 mm at 40 cm 25 are large enough to read, 9 with their neighbours counted; then a letter flashes beside a cross and shrinks until one just reads it. | Anstis 1974; Strasburger et al. 2011 (Bouma's rule); Yu et al. 2026; O'Shea 1991 (abstract); Wikipedia 'Peripheral vision', 'Visual acuity' | perception, information | «Achtung: Bewegung», in part |
| 294 | The beat in the head (tapping) | Tap on after the metronome falls silent: random errors add up as the root of the beats, a wrong tempo with every beat; carried on over 30 beats, the measured untrained tempo is 745 ms ahead, more than a beat. | Wing and Kristofferson 1973; Baer et al. 2013; Delignieres et al. 2009; Repp 2005 and van der Steen and Keller 2013 (in part) | perception, sound | Rhythmus-Karussell (in part) |
| 295 | Yellow without yellow (metamer) | Half a lemon in daylight, half on a screen with a red, a green and a blue lamp: at 58, 47.5 and 6 % all three kinds of cones answer alike, and the halves are one. | ITU-R BT.2020-2; the CIE's 1931 observer; Wikipedia 'LMS color space', 'ColorChecker', 'CIE 1931 color space' | perception, light, technique | in part («Additive Farbmischung») |
| 296 | The wind makes the day longer (daylength) | The air runs ahead and the ground lags: run a year and see November's day a thousandth of a second longer than August's; turn the wind off, or set the El Niño of 2016. | Rosen and Salstein 1983; Wikipedia 'Day length fluctuations'; Lambert and others 2017; USNO's formula for UT2 | angular_momentum, earth | – |
| 297 | Wozu der kleine Rotor hinten? (helicopter) | Stop the tail rotor and the cabin turns the other way; hold the nose with the push, load more, switch the engine off | 130 lb and 93 lb of push, 20.9 of 215 hp read in free hover (NASA CR-114761); momentum theory; inertia and yaw damping (NASA CR-3144) | Angular momentum, technique, flow | – |
| 298 | Why a cloud becomes a disc (disc) | 800 clumps round a young star, from the side and from above; the share going one way and the rebound | Brahic 1974/75; the planets' angular momentum (Shirley 2023) | angular momentum, space | – |
| 299 | Going right begins with left (countersteer) | Push the bars to the left and the motorbike leans right into a right-hand bend, the bars turning after it by themselves; force them right at once and it lies 30° to the left after half a second. | Fajans 2000 (Am. J. Phys. 68, 654): his equations, both machines, the gyroscopes' share of 0.029 and 0.0046; Wikipedia 'Bicycle and motorcycle dynamics' | angular_momentum, momentum, technique | in part («Drehstuhl mit Velokreisel») |
| 300 | The ball that does not tumble (spiralpass) | Throw a football with a spin and without, with air and without: with 600 turns a minute it lands at 50 m nose first, without a spin it tumbles to 43 m; at least 437 turns at 27.4 m/s | Price, Moss, Gay 2020; Dzielski, Blackburn 2022; Alam and others 2011; Horn, Fearn 2007 | angular_momentum, flow, momentum | – |
| 301 | The washing machine that walks (spindryer) | Half a kilogram of wet towel on one side pulls like 274 kg at 1400 turns: bolted the drum drives the machine off from 371 turns, on soft springs it stands. | Wikipedia 'Rotating unbalance', 'Washing machine', 'Wäscheschleuder' (de); Nguyen et al. 2014; Nygårds & Berbyuk 2011; COMSOL's walking washing machine | angular_momentum, technique | – |
| 302 | The spinner between two fingers (spinner) | One flick and it runs and runs; turn your hand over and it pushes against your fingers. | Somogyi and others 2021 (run-down in air and at 17 kPa), Wikipedia 'Parallel axis theorem', 'Rotational energy', 'Precession' | angular_momentum, energy | – |
| 303 | Seeing without light (electronmicroscope) | A flu virus is lost in light of any colour; electrons at 100 kV show it: their waves are 150 000 times shorter, the picture 700 times finer, since a round magnetic lens must stay nearly shut; only a corrected one separates two atoms. | Ruska 1986; Rose & Wan 2005; Weyland & Muller 2005; Northwestern notes; Liao's table; Wikipedia 'Electron microscope' | atoms, light, technique | in part: Love is in the air |
| 304 | Feeling out atoms (stm) | A needle glides over copper without touching it; its current lifts it over every atom, and line by line the picture comes about. | Wikipedia 'Scanning tunneling microscope', 'Landauer formula'; arXiv:2310.18833; arXiv:1505.05127; OSTI 6182356 | atoms, technique, electricity | – |
| 305 | A click at the dark exit (twoways) | Block one of the two ways, and a quarter of the photons click where none ever came before; a covered box can be tested without a hit in a third of the cases. | Elitzur and Vaidman 1993; Wikipedia "Mach–Zehnder interferometer"; Grangier, Roger and Aspect 1986; Kwiat and others 1999 | atoms, light, information | – |
| 306 | Cooling with light (lasercooling) | Tune the laser a touch below the atoms' line and the cloud slows to a crawl, a touch above and it heats. | Steck 'Rubidium 87 D Line Data', 'Sodium D Line Data'; Chang and others 2014; Wikipedia 'Optical molasses', 'Doppler cooling' | atoms, light, momentum | – |
| 307 | Click, pause, click, click (geiger) | The clicks of a counter come in bunches, though nobody bunches them. | Rutherford, Geiger, Bateman 1910; Penn State's counting-statistics sheet; Wikipedia 'Dead time', 'Poisson distribution', 'Exponential distribution' | atoms, chance | – |
| 308 | The particle that goes through the earth (neutrino) | 65 thousand million go through your thumbnail every second, and 22,500 tonnes of water notice 44 a day. | Super-Kamiokande-IV (arXiv:2312.12907); SNO (nucl-ex/0502021); Bahcall and others (astro-ph/9502003); Wikipedia 'Neutrino' | atoms, space, chance | – |
| 309 | Licht aus einem Kristall (led) | Turn up the voltage: infrared and red start first, blue last; read Planck's constant off four colours and four voltages | 6.41 and 5.79 · 10⁻³⁴ J·s by the line, 5.48 on the mean (UC Santa Barbara 88.10); 28.4 nm at 870 nm (NPTEL); 1.63 to 2.03 V for red (Wikipedia) | Atoms, electricity, light | – |
| 310 | A coil that sings (loudspeaker) | Slide the tone down, make the box smaller, the magnet stronger | 20 L lift the resonance from 36 to 61 Hz, 44 L leave no hump; Visaton W 170 S's own table, Wikipedia "Thiele/Small parameters" | electricity, sound, oscillation | – |
| 311 | Why bulbs die when switched on (inrush) | Switch on a bulb whose wire is a tenth thinner at one place: it melts after 21 ms, though it would bear steady light; let the voltage rise slowly or warm the wire first | 144 and 9.5 Ω, 25 % of the life for 1 % of the diameter (Wikipedia); 2814 K, 0.13 s and 0.67 s to 90 % of the light (Agrawal 2017, after General Electric) | Electricity, heat, light | – |
| 312 | Weighed by a wire (straingauge) | Nobody is on the scale and it shows 25 kg: balance the bridge, step on, and 75 kg stretch a wire by four ten-thousandths, 3.76 mV; one gauge alone takes ten degrees for 24.6 kg, two or four do not. | Wikipedia 'Strain gauge', 'Wheatstone bridge', 'Load cell', 'Constantan'; Cimbala, Penn State; data sheets of the HX711 and the SEN-10245 | electricity, technique, equilibrium | – |
| 313 | The card without a battery (rfid) | A card glides up to a reader's loop; its chip lights up from 8.5 cm on and answers; distance, tilt, loop, current, capacitor | Microchip AN710, Atmel 2056B, Infineon's coil guide, Rohde & Schwarz 1MA113, Finkenzeller 2011 | electricity, information, technique | – |
| 314 | The lightning and the ball (lightningrod) | A ball as large as lightning's last jump rolls over a house; what it cannot touch is protected, and the weak flash slips between the rods. | DEHN Lightning Protection Guide 5.1.1, DEHN Formblatt 2219, VDE Blitzschutz tables 2024, Adekitan 2022 | electricity, earth | – |
| 315 | The train that floats on current (maglev) | A car with magnets rolls over coils without a supply; at walking pace their current first brakes it hard, then lifts it off its wheels. | Post & Ryutov 2000 (UCRL-JC-138593) and 1996 (UCRL-ID-124115); Wikipedia 'Maglev', 'SCMaglev' | electricity, momentum, technique | – |
| 316 | The current that steps aside (hall) | A magnet at a strip with a current: a meter from edge to edge swings, one way with copper, the other with zinc | 10 µV in copper and 7 µV in zinc foil (PHYWE 11803, 11804); −0.540 and +0.33 · 10⁻¹⁰ m³/C (EPFL H6); 0.144 V/T and 14.9 · 10²⁰ holes/m³ in germanium (PHYWE P2530201, P2530101) | Electricity, atoms, technique | – |
| 317 | Pictures made of dust (copier) | Light wipes the charge off a drum, and black dust stays where it was dark: 700 V are gone after 7.6 mJ/m², and greys live only between 38 and 58 % of the white paper's light. | US patents 5,173,384 and 7,471,909; Fan (Xerox) 2004; Christy 1997 | electricity, technique, chance | – |
| 318 | The voice in helium (heliumvoice) | The vocal folds beat as before, only the room above them answers higher; in sulphur hexafluoride lower. | Wikipedia 'Helium', 'Speed of sound', 'Heat capacity ratio', 'Sulfur hexafluoride'; NIST WebBook; G. Duncan, ECST 1987; UNSW 'Speech and helium speech'; ACCC and EIGA for the danger | sound, life | – |
| 319 | Why the clarinet sounds so low (clarinet) | Send a puff through flute, clarinet and cone of one length; halve the clarinet; blow too softly and too hard | 146 Hz against 292 at 60 cm, a tone from 36 % of the pressure that shuts the reed; UNSW Music Acoustics, arXiv:1310.8045 | sound, oscillation | – |
| 320 | The bow that sticks and slips (bowedstring) | Press too lightly, too hard, go nearer the bridge; drag the dot in Schelleng's diagram | One slip a round, 0.032 to 0.65 N at a tenth of the string, 0.13 to 1.3 N half as far; Euphonics 9.1 to 9.3, Schoonderwaldt et al. 2007 | sound, oscillation | – |
| 321 | The note the bell does not have (churchbell) | Strike a bell of 1866: one hears 362 Hz, and none of its measured partials has that frequency; make it higher or deeper, let only three partials sound, try Berlin's Freedom Bell with two strike notes and Freiburg's Hosanna, where the octave rule fails | Hibbert's thesis (Open University 2008); Fleischer (DAGA 2000) | sound, perception | – |
| 322 | Where noise comes round the corner (noisewall) | Behind the wall a seventh of a lorry's deepest octave is left and a hundredth of the highest: what counts is the detour over the edge in waves; light would get 14 mm into the same shadow. | Maher et al. 2021 (Maekawa's chart); RIVM 2019-0023 (CNOSSOS-EU); Pallas et al. 2019; Strutt help; FHWA | sound, light, technique | – |
| 323 | Wie viel Licht braucht ein Blatt? (leaf) | The same dim light starves a leaf grown in the sun and feeds one from the shade; set light and hours and compare a day's sugar made with a day's sugar used up | Break-even 32 and 20, 21.8 and 13.1 at 2000 µmol/(m²·s), 95 % points (Huang et al. 2014); 0.22 mol a day (Sugano et al. 2024); 1.09 CO₂ for a thousand green photons (Liu & van Iersel 2021) | life, light, chemistry | – |
| 324 | Why the shrew is always eating (shrew) | At 10 °C a shrew eats its own weight a day, an elephant a fiftieth; colder air, a better coat, fat, a cold sleep. | Pernetta 1976; Herreid and Kessel 1967 (abstract); Speakman 1997; Wikipedia 'Kleiber's law', 'Elephant', 'Thermal neutral zone' | life, heat, energy | – |
| 325 | The gecko on the pane (gecko) | One foot under glass whose sole is divided into ever more tips of the same total area: a hundred times the tips hold ten times as much, and from 220 000 on the gecko hangs. | Autumn et al. 2000 and 2002 (40.4 µN a hair, 0.218 N/mm² a toe, 576 kPa); Arzt et al. 2003 (√n); Huber et al. 2005 | life, atoms, equilibrium | – |
| 326 | Why big islands have more kinds (islands) | Ten times the island, about twice the kinds; new ones arrive, others vanish, and the number settles. | MacArthur and Wilson 1963; Gotelli and Graves, ch. 8 (Darlington's rule); the plants of 30 Galápagos islands (Johnson and Raven 1973 in the R package faraway) | life, chance, earth | – |
| 327 | Billions of keys in the blood (antibody) | Cell after cell tries a random key on a germ; the 70,914th fits and is a million after 6.6 days, the second time after 4.4. | VBASE; Altan-Bonnet, Mora, Walczak 2020; Georgiou 2014; Pape 2003; Wikipedia 'V(D)J recombination', 'Clonal selection' | life, chance, information | – |
| 328 | A thousand fireflies, one flash (firefly) | Each flashes when it likes, moves its clock on a little at every flash it sees, and after ten rounds a thousand flash as one; set the push, the bend of the rise, the sight and how many, down to two. | Mirollo and Strogatz (1990) | life, oscillation, light | – |
| 329 | A thread that folds itself (folding) | Fold a thread of 8 beads by hand, let one of 20 fold itself, too cold and too hot; lengthen a real protein until the universe is too young | 9 contacts and 3 (arXiv:2211.14939), 40,617 shapes (OEIS A001411), 3^200 (Wikipedia), 32 amino acids | life, chemistry, chance | – |
| 330 | A line made of nothing but circles (epicycles) | Circles riding on circles draw a square, a heart or your own line, closer with every circle, its corners never quite. | Wikipedia 'Fourier series', 'Triangle wave', 'Deferent and epicycle' | information, geometry, oscillation | – |
| 331 | The code with a hole in it (qrcode) | Drag a blot over a real QR code: level H still reads the text with 14 of its 44 bytes wrong, a corner lost ends it; two numbers sent as six points show why | ISO/IEC 18004:2006, Denso Wave, Wikipedia 'QR code', 'Reed–Solomon error correction' | information, geometry, technique | – |
| 332 | The padlock anyone can close (padlock) | Everybody may press it shut with a public sum, 65 to 2790; only the secret key makes it 65 again, and a burglar needs half the root of n in divisions. | Rivest, Shamir and Adleman 1978; Wikipedia "RSA cryptosystem", "Trial division", "RSA numbers" | information | – |
| 333 | Three counts, three winners (vote) | 21 invented ballots, counted by most votes, by a run-off and by points, give three winners; with a third each of three orders every choice loses to another, as 8.77 % of large elections by lot do. | Stanford Encyclopedia "Voting Methods", "Arrow's Theorem"; Wikipedia "Condorcet paradox", "Borda count" | information, chance | – |
| 334 | How often must one listen? (sampling) | Let a tone climb while it is measured 8000 times a second: from 4000 Hz on it comes back falling, 7000 Hz as 1000 Hz; choose the rate, the bits and a filter, and hear both tones | Wikipedia "Aliasing", "Nyquist frequency", "Quantization (signal processing)", "Compact Disc Digital Audio", "G.711" | information, sound | – |
| 335 | Flip, mirror, find (grover) | Among a million boxes a quantum computer needs some 800 questions, not half a million; and whoever asks on for too long loses the find again. | Grover 1996; Boyer, Brassard, Høyer and Tapp 1996; Figgatt and others 2017; Zalka 1997; Wikipedia 'Grover's algorithm' | information, atoms | – |
| 336 | Which machine pays more often? (bandit) | Try too little and you easily pick the worse one; try too long and you waste your coins. | Auer, Cesa-Bianchi, Fischer 2002; Slivkins, Introduction to Multi-Armed Bandits; Villar, Bowden, Wason 2015; Wikipedia 'Multi-armed bandit' | information, chance | – |
| 337 | The bay that swings with the tide (fundy) | Set a bay's length and depth and watch 1 m of tide outside become 5.0 m at the inner end, 6.8 m at a quarter of the wave, 2.4 m without the gulf | 13.3 h with the Gulf of Maine, 9.05 h without: Rao 1968, Garrett (WHOI 2004), Pelling and Green 2013; Merian's formula, Lake Geneva 63 min against 73 | oscillation, earth, flow | – |
| 338 | The house on cushions (baseisolation) | One quake under two equal houses: on soft bearings the roof feels a sixth of the jolt, on a lakebed hardly less than without. | Kelly's DOE short course 1992, Chen, Sun and Li 2022, Wikipedia 'Duhamel's integral', '1985 Mexico City earthquake', Te Papa | oscillation, technique, earth | – |
| 339 | The indicator and the heart (ticking) | A battery fills a store, a lamp empties it, 73 times a minute; change the parts until it sticks dark or lit, send pulses that lead it or do not, and take van der Pol's equation from round to jerky | the dark time's formula (Wikipedia, Pearson-Anson effect); the period at mu = 10, 19.07837 (Zonneveld 1966), and at 0.5 (Wikipedia's series) | Oscillation, electricity, life | – |
| 340 | Long waves come first (swell) | Of a far storm the long swell arrives days before the short; two readings at the beach give its distance and its day; a crest runs through its set. | Munk's slides "Where the Swell Begins"; Munk and others 1963 and Barber and Ursell 1948 (abstracts); Wikipedia 'Swell (ocean)', 'Dispersion (water waves)' | oscillation, flow | – |
| 341 | Falling twice, braking twice (parachute) | After a quarter of a minute the jumper falls no faster; then the canopy opens. | 208 km/h after 16 s, 21 at the landing; 379 m/s from 39 km against 377.1 measured; Guerster and Walter 2017, Webster (NACA TN 1315) 1947 | momentum, flow | – |
| 342 | The air that pushes the plane (jetengine) | Take the fan off the engine, or give it back: the same fuel pushes 42 or 111 kN. | NASA Glenn 'Thrust Equation', Wikipedia 'Propulsive efficiency', 'Turbofan', Jenkinson's engine data file (21 engines) | momentum, technique, flow | – |
| 343 | The egg in the sheet (eggcatch) | Against the wall it breaks, in the sheet it does not, at the same speed. | Sutanto and others 2025 (Communications Physics: breaking force, energy, drops), Wikipedia 'Impulse (physics)', 'g-force', 'Egg tossing' | momentum, energy | – |
| 344 | A nudge, years ahead (asteroid) | A probe as heavy as DART nudges 150 m of rock by 2.7 mm/s: ten years ahead that is a hit in this model, 32 years ahead a miss. | Cheng et al. 2023 (arXiv:2303.03464); Thomas et al. 2023 (arXiv:2303.02077); Makadia et al. 2026 (doi:10.1126/sciadv.aea4259); Rathke and Izzo 2006; Park and Mazanek (NASA) | momentum, space | – |
| 345 | Warm in the snow house (igloo) | Forty below outside, just above freezing inside with two people and a lamp; a wall too thick melts until it lets out what comes in. | Sturm 1997, Kershaw 1996, Elsner and Pruitt 1959, USAP field manual | heat, technique, earth | – |
| 346 | Why 35 degrees are not 35 degrees (wetbulb) | At 35 °C and 40 % humidity the sweat evaporates and suffices; at 90 % most of it only runs down, and the body warms. In the model it tips at 74 %. | Fisher et al. 2025 (heat balance, limits); Vecellio et al. 2022 (30.55 ± 0.98 °C); Cottle et al. 2023 (159 W); Sherwood & Huber 2010; Vanos et al. 2023; Wikipedia 'Latent heat' | heat, life | – |
| 347 | The hob that stays cold (inductionhob) | A coil under glass heats the pan above it: steel gets 1800 W, thick aluminium 106, a foil of it as much as steel; metal, thickness, distance, frequency, power | Acero et al. 2020, Wikipedia "Induction cooking", "Skin effect", "Aluminium foil", Sweeney et al. 2014 | heat, electricity, technique | – |
| 348 | The pipe that beats copper (heatpipe) | Tilt a sealed tube with a sip of water: it carries a chip's 40 W with 1.6 K between its ends where a copper rod needs 334, until the wick runs dry at 28°. | Gomes' thesis (Auburn 2020; six measured limits), Wikipedia 'Heat pipe', 'Latent heat', 'Thermal conduction' | heat, flow, technique | – |
| 349 | The tower the wind has drawn (towershape) | Bend a tower's legs until the diagonals have nothing to carry: that is the curve of the wind's bending moment, and the lower part of the Eiffel Tower follows it. | Weidman & Pinelis 2004 (with Eiffel's rule of 1885); Wikipedia 'Eiffel Tower' | equilibrium, geometry, technique | – |
| 350 | The rope and the road (suspension) | A bare rope hangs in the chain line; hang a level road on it and it goes towards the parabola. A Golden Gate cable, in this model, hangs at most 13 cm under the parabola on 1280 m, a bare one 58 cm. | Wikipedia 'Catenary', 'Suspension bridge'; the bridge district's statistics and its chapter of Sheppard and Tongue's 'Statics' | equilibrium, geometry | – |
| 351 | Ten kilos in the hand, over a hundred in the arm (forearm) | The muscle pulls four centimetres from the elbow, the bag hangs thirty-eight away; bend the arm, move the load, hook the muscle on farther out. | OpenStax College Physics 2e §9.6 and University Physics 1 §12.2 (470, 407, 1927 N); Murray et al. 1995, 2000, 2002 and Kawakami et al. 1994 (abstracts) | equilibrium, life | – |
| 352 | The sun that laps itself (sunspots) | Seen from the earth, a spot at the sun's equator goes round in 26.6 days, one at 30° in 28.1; after 507 days the first has lapped the other. | Lößnitz et al. 2025 (Howard et al. 1984); Poljančić Beljan et al. 2017; Babcock 1961; Wikipedia 'Solar rotation' | space, electricity, oscillation | Sonnenfänger (in part) |
| 353 | Why a river winds (meander) | Give an almost straight river one bend of 100 m: after 76 years it meanders, after a little over 100 it cuts off its first loop, nine by year 300 | Howard and Knutson 1984 (abstract) as computed by meanderpy; 11.2 widths against Leopold and Langbein's 10 to 14; a sine's sinuosity 1.216 | earth, flow, geometry | Wasserläufe (in part) |
| 354 | The well that flows by itself (wellwater) | Between two layers of clay the rain of a hill stands under pressure and rises 20 m over the valley's floor: an open well gives 22 l/s without a pump, and from 31 l/s on the neighbour's, 1.75 km away, stops flowing. | USGS Open-File Report 90-183 (Thiem, superposition); USGS Circulars 1186 and 1139; NPTEL Well Hydraulics (image well); Wikipedia 'Aquifer test', 'Darcy's law', 'Potentiometric surface' | earth, flow, equilibrium | – |
| 355 | A bar of chocolate lifts a car (foodenergy) | The energy in 100 g of milk chocolate would lift a one-tonne car 228 m; a person climbs 815 m of stairs on it, three quarters become heat. | FAO Food and Nutrition Paper 77; Wikipedia "Atwater system", "Calorimeter", "Human power", "Chocolate", "Potential energy", "Calorie" | energy, life, heat | – |

- **One start date,** `NINETEENTH_SERIES`, the deploy's day; provisional until then.
- **As the eighteenth:** ten builders at most, the heavy tests last, independent readers
  in groups of five. Exhibits about the body or about risk stay sober: a model's result
  is told as one, no advice.

## The twentieth series: the smallest topics once more (decided 2026-12-24)

Marcel, 2026-12-24: "Wenn es durch ist die nächste Serie mit 100 Exponaten
vorbereiten." No new topic: most of the hundred go where the fewest exhibits stand. The rows
were written from memory; the builders rewrite them after reading the sources.

| # | Exhibit (id) | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 356 | The disc that does not tip over (frisbee) | Throw a disc with a spin and without: with eight turns a second it keeps its nose up and glides 26 m, rolling slowly to the side; without one its nose sinks and it lands after 15 m; a stone gets 9 | Hummel 2003 (with Potts and Crowther's wind tunnel); Potts, Crowther 2000; Wikipedia 'Projectile motion' | angular_momentum, flow, equilibrium | – |
| 357 | Turning with nothing to push on (reactionwheel) | A wheel inside runs up, and the telescope turns the other way; or hold a star until the wheel is full. | NASA: about 90° in 15 min (model 14.1); 264 N·m·s | angular momentum, space, technique | – |
| 358 | The stone that skips over water (stoneskip) | Throw a flat disc at a pond: at 12 m/s, 10° down and tilted by 20° it skips ten times over 9.3 m; steep or slow it does not skip, with little spin it topples after two. | Nagahiro & Hayakawa 2004 (arXiv physics/0411125), Bocquet 2003 (arXiv physics/0210015), Clanet, Hersen & Bocquet 2004 (abstract only), Wikipedia "Stone skipping" | momentum, angular_momentum, flow | – |
| 359 | The stone that bends the wrong way (curling) | A glass turned on a table drifts against its turn, a curling stone with it; even all the friction at the rearmost point brings the stone only 42 cm where real ones go 70 to 130 | Maeno 2010 (measured drift, ring, friction); Murata 2022 (dry friction, mass, inertia); Keating, UNSW 2022; Uppsala University 2013; Nyberg and others 2013 (abstract) | angular_momentum, momentum, heat | – |
| 360 | Struck low, it comes back (cueball) | Struck low at 3 m/s, a billiard ball hits another 60 cm away and rolls back 139 cm; at half the speed the cloth has used up its backspin and it runs on 19 cm. | Alciatore, technical proofs TP 4.1 and TP B.8; his "Pool Physics Property Constants" | angular_momentum, momentum | – |
| 361 | The free kick round the wall (freekick) | The ball starts 2.6 m wide of the post, passes the wall and lands in the net | Filmed free kicks' drag (0.25–0.30), a wind tunnel's lift coefficient 0.32, a force of about 3.5 N, 0.9 s for a straight kick, the steepest angle 17.5°, the circle of 67.3 m | flow, angular_momentum, momentum | – |
| 362 | One wing, no engine (mapleseed) | Two seeds fall from a tree, one turning, one flat; the turning one goes 44 m with the wind, the flat one 29. | 1.07 m/s against 1.10 ± 0.24 measured, 14.7 turns a second against 14.9; Nave et al. 2021, Lentink et al. 2009, Schaeffer et al. 2024 | life, flow, angular_momentum | – |
| 363 | The race with the soup can (souprace) | Ball, cylinder, ring and a can of soup start together down a ramp; the can of broth wins, with thick soup it falls behind ball and cylinder. | Wikipedia "Rolling", "List of moments of inertia"; Bankhead, "Soup Can Races", ASEE 2013; Supekar and Panchagnula, arXiv:1408.6654 | angular_momentum, energy | – |
| 364 | The chimney that breaks as it falls (chimneyfall) | A 50 m brick chimney let go at 5 degrees breaks 22 m up, leaning by 19 degrees; the same at 2 m comes down whole. | Varieschi and Kamiya 2003 (arXiv:physics/0210033); UCSB Lecture Demonstrations 28.37 | angular_momentum, equilibrium, technique | – |
| 365 | The gyro against rolling (shipgyro) | A yacht rolls in waves that meet its own beat; only when the spinning wheel below deck may tip does the roll drop from 15.6° to 2.1°. | Sathit, Chatchapol and Phansak 2021 (the coupled pair, its transfer functions); Seakeeper 14 and 4.5 data; Wikipedia "Metacentric height", "Anti-rolling gyro" | angular_momentum, oscillation, technique | – |
| 366 | What others do not see (colourblind) | A digit in coloured dots differs for one kind of cone alone: take that kind from the eye and it is gone. A thousand men and women beside it: 79 and 4 affected. | Viénot, Brettel and Mollon 1999 (table II); Birch 2012 (abstract); Tait and Carroll 2009; Wikipedia 'Congenital red–green color blindness' | perception, life, light | – |
| 367 | Half an hour in the dark (darkadapt) | Six cats, each a tenth as bright as the last, appear one by one in 24 minutes; a minute of white lamplight costs 6.6, equally bright red none. | Lamb and Pugh 2006 (10.1167/iovs.06-0849); Webvision "Light and Dark Adaptation"; HyperPhysics "Luminous Efficacy Tables" | perception, light, chemistry | – |
| 368 | The flash that lags (flashlag) | Both stand side by side, and yet the moving one seems ahead. | Eagleman and Sejnowski 2000; Subramaniyan and others 2013; Wang and others 2021 | perception, chance | – |
| 369 | The tone nobody plays (missingtone) | Strike out the lowest partials, or play them through a loudspeaker that begins at 300 Hz: the pitch stays; shift them all and it moves by a fraction. | Wikipedia "Missing fundamental", de "Residualton"; Cartwright, González and Piro, arXiv:nlin/0210065, chao-dyn/9505001; Pressnitzer et al. 2001 (abstract) | perception, sound | – |
| 370 | The picture in the pattern (magiceye) | A page of dots repeats every 80 places, every 64 where the figure is; looked through, the ring stands out 16.7 cm. One's own drawing is hidden the same way, and a slid copy shows it to one eye. | Thimbleby, Inglis and Witten, *Computer* 27(10), 1994; Wikipedia "Autostereogram"; Chopin and others 2019 | perception, geometry | – |
| 371 | The cube that flips by itself (neckercube) | Look at twelve lines for a minute and press at every flip; a model of two readings that tire and are jolted flips every 4.8 s, fatigue alone never, jolts alone five times in ten minutes | Pastukhov et al. 2013; Polgári et al. 2020; Stetza, Kayser 2026; Wikipedia 'Gamma distribution', 'Exponential distribution' | perception, chance | Kipp-Körper (in part) |
| 372 | How much fits into your head? (sevendigits) | Digits a second each, typed back; the lists grow and shrink until right and wrong take turns, singly or in threes. | G. A. Miller 1956; N. Cowan 2001; Wikipedia 'Memory span', 'Chunking (psychology)' | perception, information | – |
| 373 | When a light holds still (flicker) | A lamp as bright as a screen looks steady from 59 Hz, one ten times dimmer from 43; a gaze that jumps lays its flashes side by side. | Rider, Henning and Stockman 2019; Fernandez-Alonso et al. 2023; Davis et al. 2015; Kang et al. 2023 | perception, light, technique | "Geisterbilder", in part |
| 374 | Stripes nobody drew (machbands) | Where a dark grey rises to a light one the eye sees a dark and a bright line; the meter finds none, and at a hard edge they are gone. | Kingdom 2014 (equations 1 and 2, no bands at a step edge); Wikipedia "sRGB", "Normal distribution", "68–95–99.7 rule" | perception, life, light | – |
| 375 | One voice in the crowd (cocktail) | A noise walks round a listener; a tone one ear loses in it comes out with both ears, except when the noise stands ahead or right behind. | 14.1, 10.7 and 6.1 dB against Hirsh's 13.6, 10.8 and 7.6 (1948); Culling, Lavandier & Jelfs 2009, Auditory Modeling Toolbox | sound, perception, life | – |
| 376 | When the ladder slips (ladder) | Up to its middle the ladder stands firmer than empty; at 65 degrees and a friction of 0.3 it slips at 67 % of its length. | OpenStax, University Physics 1, 12.2; MIT RELATE wiki; Chang et al. 2016 (PMC5044762); HSE, 1-in-4 rule | equilibrium, technique | – |
| 377 | The crane that leans back when empty (crane) | Empty, the counterweight pulls a tower crane back with 42 t·m, full the load pulls it forward with 43; it stands while its whole weight is over the base. | Liebherr, data sheet 85 EC-B 5 FR.tronic; Wikipedia (de) "Turmdrehkran", (en) "Crane (machine)", "Counterweight" | equilibrium, technique | – |
| 378 | The dome that cracks at the foot (dome) | Down to 52 degrees from the crown each ring of stones is pressed, below it is pulled apart; building thicker does not help, and a flat cap needs almost the same iron ring at its edge. | Manara University, Membrane Theory for Shells; BME Solution Manual 11.2; Masi and others 2018 (hal-01719997); Wikipedia 'Dome', 'Pantheon, Rome' | equilibrium, geometry, technique | – |
| 379 | Three tonnes that float (balloon) | At 99 °C inside and 20 °C outside a bag of 2832 m³ carries itself and five people, 724 kg; at 0 °C outside 67 °C is enough, at 40 °C 120 °C is not. | Wikipedia "Hot air balloon", "Density of air", "Lifting gas", "Buoyancy"; PolyU AAE Virtual Lab "Hot-air balloon" | equilibrium, heat, flow | – |
| 380 | Is the crown gold? (crown) | A crown and as much gold balance in air; under water the crown rises. | C. Rorres, "The Golden Crown"; Vitruvius IX; LBMA "Density of Gold"; Wikipedia 'Hydrostatic weighing' | equilibrium, flow, chemistry | – |
| 381 | The boat that weighs nothing (boatlift) | A boat sails into one of a wheel's two troughs, and both still weigh 300 t; the motors bring 1.5 kWh for a half-turn, a thirteenth of what one trough alone would take. | Wikipedia "Falkirk Wheel" (en, de), "Peterborough Lift Lock", "Archimedes' principle"; ASME landmark #205 | equilibrium, technique, flow | – |
| 382 | The tree that gives way (treewind) | The same pine twice in the same wind: with a stiff crown it would be down at 85 km/h, with one that folds it stands up to 120; thin trees snap, thick ones are uprooted | ForestGALES 2.5 manual and fgr; Gosselin 2019; Virot and others 2016; Rudnicki and others 2004 (abstract); Wikipedia 'Windthrow' | equilibrium, life, flow | – |
| 383 | One gets up head first (standup) | With a straight back the centre of mass is 15 cm behind the heels: it takes 46° of lean, or a swing; knee and hip share the same moment at any lean | Yoshioka and others 2007; Sloot and others 2020; Cacciatore and others 2014; Sultan and others 2021; Hof and others 2005 (abstract) | equilibrium, life | – |
| 384 | More grain, but no more pressure below (silo) | Wheat beside water in two equal silos: 25 m of wheat press on the wall's foot with 26 kPa, water with 245; the floor carries a fifth, the rest hangs on the wall | Janssen 1895 (Sperl's translation), Gutiérrez and others 2014 | equilibrium, technique, earth | – |
| 385 | The tower that does not fall (pisa) | Its centre is far inside the base, and yet it nearly fell: the soft ground held it only 1.12 times as fast as its weight tipped it. | Burland, Jamiolkowski, Viggiani 2003 (Soils and Foundations 43(5)) and 2009 (IJGCH 1(3)); Wikipedia 'Leaning Tower of Pisa' | equilibrium, earth | – |
| 386 | A piano in the ear (cochlea) | A tone runs along the unrolled membrane to its own place, high ones at the entrance, deep ones near the tip; the piano's keys lie under it, and one filter takes up nearly the same piece everywhere. | Wikipedia "Greenwood function", "Equivalent rectangular bandwidth", "Basilar membrane", "Psychoacoustics"; Reichenbach and Hudspeth, arXiv:1408.2085; Robles and Ruggero, Physiol. Rev. 81 (2001) 1305 | sound, life, perception | – |
| 387 | The hole that shortens the flute (fluteholes) | Lift a finger and the tube ends almost at the hole, 21 to 28 mm beyond it; fingers below still lower the tone | A drilled pipe's intended notes (Rochester lab manual), its hole correction after Coltman, Joly's equation of a tube with one hole, UNSW's v/2L | sound, technique | – |
| 388 | The shrimp with the bang (pistolshrimp) | A jet of 21 m/s pulls a bubble of 3.6 mm into the water; it falls in within a third of a millisecond, and only then is there a bang, 190 dB at a metre; below 12.5 m the same jet makes none. | Versluis et al., Science 289, 2114 (2000); Rayleigh's collapse time; Wikipedia "Alpheidae"; DOSITS; McKenna et al. 2012 (abstract) | sound, flow, life | – |
| 389 | A song as a groove (vinyl) | A lens on a record: one tone as the wave in the groove's two walls, the needle's ball riding in it. Without the recording curve a 50 Hz tone fills a side in 5 minutes, with it in 19; the needle follows the reference level up to 9.7 kHz at the rim, 3.8 kHz at the innermost groove. | NAB disc standard 1964 (curve table, levels, channels); RIAA bulletins E 3, E 4; Pspatial Audio "Stylus and groove geometries"; Di Toro 1937 (abstract); Wikipedia "Phonograph record", "RIAA equalization", de "Schallplatte" | sound, technique, information | – |
| 390 | Sound that takes aim (soundbeam) | Eight loudspeakers in a row, each 248 millionths of a second later than its neighbour, and the tone goes 30° to the side | radartutorial's worked example (347.1°) and its second beam (−1.4°), Blunt's 13 dB (12.8), c·τ = d·sin θ (30°), first silence (14.5°), eight against one (18 dB) | sound, technique, oscillation | – |
| 391 | Voices across the lake (nightsound) | Make the air above the lake a degree warmer or colder and see whether the voice comes back down to the ear or passes overhead | The shadow's distance (NACA TN 3494, 1955), wind against warmth (Wikipedia), direct and reflected sound (Klug, 1990), Snell's law | sound, heat, earth | – |
| 392 | The dune that hums (singingsand) | Dry sand slides, and a magnifier shows its layers falling over one another: 99 times a second at 0.16 mm; in step the slope sings, too thin it only rustles, mixed it rumbles over half an octave | Douady and others 2006; Vriend and others 2007; Andreotti, Bonneau and Clément 2007; Dagois-Bohy and others 2012 (abstract) | sound, earth, oscillation | – |
| 393 | The piano that is out of tune on purpose (pianostretch) | Tuned by the numbers its octave beats; widen it until one pair of partials is quiet, and see what that adds up to over the keyboard. | Rigaud's thesis (Télécom ParisTech 2013), ch. 4; Wikipedia "Piano acoustics", "Piano tuning" | sound, oscillation, technique | – |
| 394 | The whip outruns sound (whipcrack) | A hand throws at 10 m/s and pulls back at 5; in the model the tip reaches 727 m/s, and it cracks when the loop, half as fast, passes sound. An even cord never cracks. | Goriely and McMillen 2002 (doi 10.1103/PhysRevLett.88.244301) | sound, momentum, energy | – |
| 395 | The figure eight of the noon sun (analemma) | One photo a week, always at 12 noon: the suns stand on an eight; switch off the tilt or the ellipse to see which makes it | Wikipedia "Equation of time", "Analemma", "Solar time"; NASA's Mars24 notes; Allison & McEwen 2000 | space, geometry, earth | – |
| 396 | Braking until the tank is empty (moonlanding) | One picks the height at which the engine is lit, or flies by hand: too early and the tank runs dry, a second too late and it strikes at 15 m/s. | NASA TN D-6846, SP-238, TN D-7143, TN D-6850; Meditch 1964 (abstract); Wikipedia 'Tsiolkovsky rocket equation', 'Gravity loss' | space, momentum, energy | – |
| 397 | Blunt flies cooler (heatshield) | A capsule falls out of orbit: a pointed nose takes 60 times the heat of a blunt one; from the Moon the angle decides too. | NACA Report 1381, NASA TR R-376, NASA on Stardust, Wikipedia on Vostok | space, heat, flow | – |
| 398 | The satellite that stands still (geostation) | A dish aimed once at a satellite: at 35,786 km above the equator it stays in the beam; higher, lower or on a tilted orbit it wanders out. | Wikipedia 'Geostationary orbit', 'Orbital period', 'Parabolic antenna'; Soler & Eisemann 1994 | space, technique, information | – |
| 399 | A rope into space (spaceelevator) | It hangs by itself from the geostationary orbit, if it is thicker there than at its foot: 1.7·10³³ times for steel, 19 times for the best nanotube bundles at half their strength, and those are centimetres long. | Aravind 2007 (AJP 75(2)); Pearson 1975 (Acta Astronautica 2); Bai and others 2018 (Nature Nanotechnology 13); Wikipedia 'Space elevator', 'Specific strength' | space, equilibrium, technique | – |
| 400 | Junk that makes junk (spacejunk) | Fill a band round the Earth with satellites, let a thousand years run, set off a crash: do the heavy fragments settle or grow without end? | Kessler & Anz-Meador 2001; Lewis & Kessler 2025; U.S. Standard Atmosphere 1976 | space, chance | – |
| 401 | Green below, red above (aurora) | The same oxygen atom glows green after 0.75 s or red after more than two minutes; low down something strikes it before the red. | NIST ASD, U.S. Standard Atmosphere 1976, NPS 'The Colors of the Aurora', Chiang 2018, GLOW | space, atoms, light | – |
| 402 | The heavier, the smaller (whitedwarf) | Pour matter onto a white dwarf and it shrinks, until at 1.46 solar masses it can no longer stand. | Wikipedia 'White dwarf'; Bond et al. 2017 (Sirius B); Bond, Bergeron & Bédard 2017 (40 Eridani B); Even & Tohline 2009, table 2 | space, atoms, equilibrium | – |
| 403 | Every sunset on the moon (redmoon) | Only the earth's air can bend sunlight into its shadow, and the further a ray is bent, the more air has taken its blue. | García Muñoz et al. 2012; Mallama 2022; Wikipedia 'Lunar eclipse', 'Danjon scale'; GeoMIP | space, light, earth | – |
| 404 | A telescope as large as the earth (radiodish) | Tick dishes on a turning earth: each pair measures one stripe pattern, and after twelve hours the five places of 2017 have 250 of them and the ring of M87; four dishes have only blots. | Event Horizon Telescope Papers I, II, IV (2019); arXiv:2205.14883; Wikipedia "Aperture synthesis", "Messier 87" | space, technique, light | – |
| 405 | A spoon of powder holds a glass of water (diaper) | Pour a glass in, turn it over, and nothing comes out; then add salt. | Arens et al. 2019 (Soft Matter); Fennell et al. 2020 (Polymers); Purdue demo sheet 25.5 | chemistry, life | – |
| 406 | Glue needs closeness (superglue) | A glass cube hangs under a block without glue if the faces are 1 nm apart; rough faces need superglue. | Rouweler & Overbeek 1971 (abstract); Persson et al. 2005; Loctite 401 data sheet; Wikipedia 'Optical contact bonding', 'Gauge block' | chemistry, atoms | – |
| 407 | Four atoms of silver (darkroom) | A picture is in the film and cannot be seen; the magnifier finds four atoms of silver in a grain, the developer turns the whole grain black, and light through the negative makes the print. | Silberstein's formula (Wightman, Trivelli and Sheppard 1922), NIST's chi-square table, US patent 4,812,390, Wikipedia 'Latent image', 'Silver bromide' | chemistry, light, information | – |
| 408 | Hard by quenching (steel) | One glowing blade cooled in furnace, air, oil or water: 4 mm get 15, 35, 59 or 64 HRC; a 25 mm bar in water gets a hard skin of 1.3 mm only | French and Klopsch 1925, Wijnen and others 2024 (after Li 1998), Ghosh (NPTEL) | chemistry, technique, heat | – |
| 409 | Chocolate that snaps (chocolate) | Take melted chocolate through cold and warmth: 2 % of seeds of form V and only 3 % of the bar is rebuilt later, without seeds 69 %. | Chen et al. 2021; Stobbs et al. 2025; Wikipedia "Tempered chocolate", "Cocoa butter" | chemistry, heat | – |
| 410 | The sea is turning more acidic (oceanacid) | Sea water under air with more and more carbon dioxide, a bare shell in it: from 1750 to 2025 the water gains 85 µmol/kg of carbon and loses 54 of carbonate; at 0 °C the shell dissolves from 582 ppm | Guide to Best Practices 2007 (Weiss, Lueker), Mucci's formula, Jiang and others 2019, Sasse and others 2015 | chemistry, earth, life | – |
| 411 | Lime swapped for salt (softener) | Half a litre of beads softens 165 L of water of 30 °fH, then the hardness comes through at once; 100 g of salt frees 91 % of them as strong brine, 35 % in 50 L. | US patent 8,663,476; SVGW W10 027; Amberlite IR120 data sheet; de Dardel | chemistry, technique, life | – |
| 412 | Together they melt sooner (solder) | Tin melts at 232 °C, lead at 327, and a melt of both stays liquid down to 182 (tables: 183); every other mixture turns to paste first, and the thermometer halts while the last of it freezes. | NIST Pb-Sn page and solder database; Wikipedia 'Solder', 'Lever rule', 'Tin', 'Enthalpy of fusion' | chemistry, heat, technique | – |
| 413 | Curls that hate water (haircurl) | In water a curl set with water goes straight, a perm keeps 63 % of its bend. | Wortmann et al. 2010 (ring test) and 2006 (abstract); Wortmann & Kure 1990 | chemistry, life | – |
| 414 | Sulphur makes the tyre (vulcanise) | Forty long chains get bridges one by one: first small pieces that flow, then one net that carries a kilogram. | L. A. Wood 1976 (J. Res. NBS 80A), Wikipedia 'Giant component', 'Rubber elasticity' | chemistry, technique, energy | – |
| 415 | Walk in a boat and it slides away (boatwalk) | Three steps towards the jetty, and the boat is 98 cm further off; let the water brake it, and it comes back. | A worked canoe exercise (1.15 m); Chang and Jeon, arXiv:1302.2109; a towing-tank table | momentum, equilibrium | – |
| 416 | The hose that takes three people (firehose) | At 5 bar 12.1 kg of water a second leave a 22 mm nozzle at 31.7 m/s and push it back with 383 N, the weight of 39 kg; the same water through 30 mm pushes with 206 N. | Chin, Sunderland and Jomaas (2017); FwDV 1; Wikipedia (en) "Fire hose", (de) "Mehrzweckstrahlrohr" | momentum, flow, technique | – |
| 417 | Half as fast as the jet (pelton) | A bucket that runs away at half the jet's speed and turns the water back leaves it almost no energy. | Wikipedia 'Pelton wheel', 'Bieudron Hydroelectric Power Station'; Memorial University lab handout; NPTEL lectures 26–27; ABB Review 2/1998 | momentum, technique, energy | – |
| 418 | The jump on the scale (forceplate) | Before the jump the scale shows 18 of 70 kg, in the push 196, in the air nothing; on average over the whole jump exactly the weight | Linthorne 2001 (188 N·s, 0.553 s, the clock's 2 cm); force times distance; the mean by hand | momentum, life | – |
| 419 | Not how far, but how much rope (climbingrope) | Two equal weights fall side by side, 4 m on 5 m of rope and 16 m on 20 m: both ropes pull with 6.33 kN; more rope pulls less, a static rope one and a half times as hard | Custer (MIT ES.255), Beverly and Attaway, UIAA 110, Wikipedia "Fall factor" | momentum, energy, technique | – |
| 420 | A push like two sheets of paper (iondrive) | An ion engine pushes with 92 mN, the weight of two sheets of paper; behind a chemical one with as much propellant until day 390, in the end ten times as fast. | Goebel & Katz 2008 (formulas, NSTAR, XIPS); Dawn's first 270 days, 1.81 km/s; Tsiolkovsky with the R-4D | space, momentum, electricity | – |
| 421 | Always at a right angle (rightangle) | Two discs of equal weight on an air table part at 90° at every offset; one a quarter as heavy at 44°, four times as heavy at 136° (half offset); with a restitution of 0.9 at 85°. | Alciatore, technical proof TP 3.1; Wikipedia "Elastic collision", "Coefficient of restitution"; Blackett's Nobel lecture (1948) | momentum, geometry | – |
| 422 | The kernel as a boiler (popcorn) | Its water gets hotter than 180 degrees and does not boil, until the hull gives way; what blows up the flake is the water that boils only then. | Wu and Schwartzberg, Cereal Chem. 69 (1992); Quinn, Hong and Both, arXiv:cond-mat/0409424; Wikipedia 'Vapor pressure of water', 'Ideal gas law' | heat, energy, life | – |
| 423 | When the mirror fogs (fogmirror) | Glasses from the cold fog up, are thickest as they reach the room's dew point of 10.2 °C and dry off again; airing in winter keeps them clear. | Wikipedia 'Dew point', 'Psychrometrics', 'Heat transfer coefficient', de 'Taupunkt', 'Luftfeuchtigkeit'; Margrain & Owen 1996 (abstract) | heat, life, earth | – |
| 424 | Heat finds the gap (thermalbridge) | A wall with 10 cm of glass wool and a concrete floor through it: 10 cm more wool saves 13 W, closing the gap 23; with 5 cm of wool or less it is the other way round. | Wikipedia 'Thermal transmittance', 'R-value (insulation)', 'Dew point'; Austrian mould guide 2019; ISO 10211 test case 2 (via SimScale, QuickField) | heat, technique | – |
| 425 | Hotter than boiling (pressurecooker) | A locked pot with 1 bar and an open one: 120.6 against 100 °C softens potato 11.5 times as fast, but cubes of 2 cm are done after 4.5 instead of 10.3 min, for the heat must get in; on Mont Blanc 5.6 instead of 51 | Kasai and Shimada 1985, Okazaki and others 1992, IAPWS vapour pressure (Wikipedia) | heat, chemistry, technique | – |
| 426 | Warm in the crowd (penguins) | Nobody leads, and yet in the wind everyone gets a turn in the middle. | Waters, Blanchette and Kim 2012 (PLoS ONE); Zitterbart et al. 2011 (PLoS ONE); Gilbert et al. 2006 | heat, life, equilibrium | – |
| 427 | Cooling without power (claycooler) | Two clay pots, wet sand between them, and the vegetables stay at 23 °C in dry air of 38, until the sand is dry. | Rehman et al., Int. J. Heat Mass Transf. 162 (2020) 120270; MIT D-Lab's Mali report; Luniachek et al., arXiv:1710.00667; Wikipedia 'Evaporative cooler' | heat, technique, life | – |
| 428 | The taller, the better it draws (chimneydraft) | Eight metres of air at 150 °C weigh 3.5 kg less on a square metre than eight at 5 °C: 34 Pa push 3.7 kg of air a minute through the fire. Most would pass at 283 °C; twice as tall pulls twice as hard and lets a third more through. | Rankine (1866), Art. 233, with Péclet's formula; Babcock & Wilcox, "Steam"; Schlaich and Schiel (Manzanares); Engineering ToolBox; Wikipedia "Stack effect" | heat, flow, technique | – |
| 429 | Four degrees at the bottom (lakefreeze) | A lake cut open cools, layers itself and freezes: ice on day 5.1, 99 cm on day 100, 4 °C below; without the density peak ice on day 8.4 over water at 0 °C; if ice sank, solid on day 106 | Wikipedia 'Properties of water', 'Dimictic lake', 'Newton's law of cooling'; Olsthoorn 2023; Zhaka and others 2022 | heat, earth, life | – |
| 430 | Smoke swallows the current (smokealarm) | Two alarms in the same smoke: ions stick to fine droplets and the current falls, coarse ones throw light into an eye; the size decides which sounds first. | Mulholland and Liu 1980 (NBS); NIST's home smoke alarm tests; miepython; BAG | atoms, technique, light | – |
| 431 | Where X-rays come from (xraytube) | Electrons hit metal at a high voltage: about a hundredth of their energy becomes rays, the rest heat; the voltage sets the spectrum's end, the metal its lines. | Wikipedia 'X-ray tube'; Sprawls; LA-4624; Nicholas 1930; NIST | atoms, light, technique | – |
| 432 | When all atoms do the same (condensate) | Cool a trapped cloud and below 289 nK most atoms suddenly share one single state. | Dalfovo and others 1999 (cond-mat/9806038), Anderson and others 1995, Wikipedia 'Thermal de Broglie wavelength' | atoms, heat, chance | – |
| 433 | Light bounces like a ball (compton) | A quantum of light hits an electron and goes on with longer waves, 2.43 pm more at 90° whatever the light: 3.4 % for X-rays, 0.0004 % for green light. | Compton 1923 (Phys. Rev. 21, 483) and Nobel lecture (1927); NIST; Wikipedia "Compton scattering", "Compton edge" | atoms, light, momentum | – |
| 434 | The energy that was missing (betadecay) | Nuclei of one kind give off the same energy, yet every electron brings a different amount; a calorimeter shows the rest is really gone. | Ellis and Wooster's 344 ± 40 keV (Franklin 2010); the IAEA's mean energies of ³H, ¹⁴C, ³²P; KATRIN's Fermi function and spectrum end | atoms, energy, chance | – |
| 435 | The reactor nobody built (oklo) | A seam of uranium ore at any time in three billion years: with 3.7 % uranium-235 and water 117 neutrons follow on 100 two billion years ago, and it ticks half an hour on, two and a half off; today at most 84 | Lamoreaux and Torgerson 2004; Davis, Gould and Sharapov 2014; Meshik and others 2004 (abstract); Wikipedia 'Natural nuclear fission reactor', 'Uranium-235', 'Uranium-238' | atoms, earth, chance | – |
| 436 | Iron is already magnetic (domains) | A nail of 1728 domains in a coil: the field turns them in jumps, 91 % stays, four blows undo it; steel keeps 99 %. | The exact chain (Dhar, Shukla, Sethna 1997), return-point memory (Sethna et al. 1993), 2.15 T (Crangle, Goodman 1971) | atoms, electricity, chance | «Innere Magnetstrukturen», in part |
| 437 | The dice nobody can know (quantumdice) | A machine finds a computer's secret seed after 18 bits and wins every later bet; on a photon's bits it wins half. | C++ standard (minstd_rand0), NIST SP 800-22 Rev. 1a, Jennewein et al. 2000, Wikipedia 'Bernoulli process', 'Lehmer random number generator' | atoms, chance, information | – |
| 438 | The mass that stays put (seismometer) | Two swings a second: the pen writes 5.0 of 5 mm, the weight moves 0.7. One in ten seconds: 1.2 mm, the weight goes along. | Wielandt, NMSOP-2 chapter 5; Wikipedia 'Seismometer' | oscillation, earth, technique | – |
| 439 | The wind that shook a bridge apart (flutter) | A steady wind, no gusts: above 30 km/h each twist of the deck is larger than the last | Billah and Scanlan 1991 (flutter derivative, table I); Green and Unruh 2006 | oscillation, flow, technique | – |
| 440 | Springs alone will not do (shockabsorber) | Without a damper a car's body still bounces 3 cm ten seconds after the bump, with a good one it is calm after 0.7 s; the least shaking wants a damping ratio of 0.20, the steadiest grip 0.42. | B. Mason, Ride Dynamics notes (after Gillespie); Gutiérrez Burgos, thesis (Concepción 2025); arXiv:2605.05235; Wikipedia "Shock absorber" | oscillation, technique | – |
| 441 | Why coffee spills (coffeespill) | In the cup the coffee swings nearly twice per step, and the hand's small second beat meets it. | Han 2016; Reclari et al. 2014; Dodge 2000 | oscillation, flow | – |
| 442 | The clock runs slow in the mountains (gravitypendulum) | Carry a pendulum clock up the Zugspitze and it loses 23 seconds a day. | Richer 1679; Timmen et al. 2021 (absolute gravity); NIMA's WGS 84 formulas; Britannica 1911 'Gravitation', 'Clock' | oscillation, earth | Pendel mit Gegengewicht (in part) |
| 443 | Noise one does not hear (fmradio) | One tune in the height of a radio wave and in its beat, the same crackle, hiss or second station on both: the height crackles, the beat stays quiet while the disturbance is weaker. | Armstrong, Proc. IRE 24, 689 (1936); MIT 6.661 lecture 17; Carson's rule | oscillation, information, technique | – |
| 444 | Important, seen from where? (pagerank) | A link farm of eight pages puts a shop nobody links to in front, 23.4 %, as long as every page is a start page; seen from the news alone it has nothing, and one link from a page taken in gives it 11.1 % again. | Page, Brin, Motwani & Winograd 1998; Haveliwala 2003; Leskovec & Ghashami's CS246 lecture; Wikipedia "TrustRank" | information, chance | – |
| 445 | How far is house from mouse? (editdistance) | Change, drop, add: a table filled box by box finds the shortest way from one word to another, and the nearest word to a slip. | Wikipedia 'Levenshtein distance', 'Delannoy number'; Jurafsky & Martin 2026, 2.9; P. Norvig; NCBI NM_000492.4 | information, life | – |
| 446 | The switch that counts what returns (rcd) | Both wires run through one iron ring; what flows out must come back, and if thirty thousandths of an ampere are missing it cuts off. | BEAMA RCD Handbook 2025; IEC 479-1 (1984) as IS 8437-1:1993; Wikipedia (de) 'Fehlerstrom-Schutzschalter' | electricity, technique, life | – |
| 447 | The jolt that stops the chaos (defib) | Waves chase one another through a sheet of tissue; one jolt on all cells brings silence, and the pacemaker beats again. | Wikipedia 'Defibrillation'; Sugimura & Kori 2015; Barkley 2008; Philips; OpenStax | electricity, life, energy | – |
| 448 | Warm feet would be costly (countercurrent) | A duck's leg on ice: artery and vein apart, side by side the same way, or against each other; the blood coming back takes the warmth before the foot loses it. | Wikipedia 'Countercurrent exchange', 'NTU method', 'Fish gill'; Kilgore and Schmidt-Nielsen 1975 (abstract); Johansen and Bech 1983 | life, heat, flow | – |
| 449 | Why geese fly in a wedge (vformation) | Beside the wing tips of the goose ahead the air rises; set gap, distance and number and read what each goose is spared | Blake & Multhopp 1998 (AIAA 98-4343); Pahle et al. 2012; Hainsworth 1987, Cutts & Speakman 1994 (abstracts) | life, flow, energy | – |
| 450 | The dune walks (dunes) | Two crescent dunes: 3 m high goes 17.7 m a year, 15 m only 5.1, and the low one runs into the high one after 4.7 years; one is cut open, its grains resting until the back frees them | Andreotti, Claudin and Douady 2002; Andreotti and Claudin 2002; Kok and others 2012 | earth, flow | in part (Wind-Landschaften) |
| 451 | The warm wind from the cold mountain (foehn) | Air crosses a mountain from any height: from the valley it rains out and arrives at 25.7 °C, from the crest's height without a drop of rain at 26.3 °C, against 15 °C before the mountain. | Steinacker, promet 32 (2006); MeteoSwiss 'Foehn'; Elvidge & Renfrew, BAMS 2016; Wikipedia 'Lapse rate', 'Potential temperature', (de) 'Föhn' | earth, heat, energy | – |
| 452 | Positive, and mostly healthy still (bayestest) | A thousand people tested, three of them ill: the test is right in 99 of 100 cases, and 10 of 13 alarms are false. | Manrai et al. 2014; Balayla 2022; Graham 2003; Wikipedia 'Bayes' theorem', 'Positive and negative predictive values' | chance, life, information | – |
| 453 | Whoever has less is likelier to lose (ruin) | Ten chips against thirty and a fair coin: the smaller purse is empty first in three games of four; with a roulette's zero in nine of ten. | Wikipedia 'Gambler's ruin', 'Roulette'; Siegrist, Random ('Timid Play', 'Bold Play'); Grinstead and Snell, section 12.2 | chance, information | – |
| 454 | First nothing, then all of it (ketchup) | In a tube of 14 mm the weight pulls with 39.5 Pa where 45 are needed: it stays; after a jolt it runs out under the same weight, 12 cm in 35 s; twice the push makes flowing ketchup 52 times as fast | Ha and Choi 1988, Panovská and others 2009, Herschel-Bulkley pipe flow (arXiv:2410.07214) | flow, chemistry | – |
| 455 | Why a knot holds (knots) | At a friction of 0.22 the reef knot holds itself; its upper half tied the other way round, each free end needs 6.2 N of a 100 N pull. Three colours prove the closed trefoil no ring. | Leuthäusser 2023 'Frictional mechanics of knots'; Patil et al. 2020; Crowell 'The physics of knots'; Wikipedia 'Reef knot', 'Fox n-coloring' | geometry, equilibrium, technique | – |

- **One start date,** `TWENTIETH_SERIES`, the deploy's day; provisional until then.
- **As the nineteenth:** ten builders at most, the heavy tests last, independent readers
  in groups of five. Exhibits about the body or about risk stay sober: a model's result
  is told as one, no advice.

## The twenty-first series: every topic to about ninety (decided 2026-12-25)

Marcel, 2026-12-25: "Anschließend mit dem nächsten 200 Exponaten fortfahren." The two
hundred are two series of a hundred, dealt so that each spreads over the topics; no new
topic. The rows were written from memory; the builders rewrite them after reading the sources.

| # | Exhibit (id) | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 456 | The ball on a fingertip (fingerball) | A basketball stays up above 5.8 turns a second, a solid one only above 8.8; it rubs its spin away and slips off after 9.0 s (patch of 3 mm assumed). | Routh 1892, art. 233; Fowler's notes after Landau; Mechanics Map; Seo and Armstrong 2009 | angular_momentum, equilibrium | – |
| 457 | Small means fast (somersault) | A diver tucks in and turns 4.4 times as fast; the visitor picks the moment she opens out, beside the same diver stretched. | Heck et al., Physics Education 60, 025004 (2025); Tong and Dullin, arXiv:1801.07828, 1612.06455; Frohlich, Scientific American 1980 | angular momentum, energy | – |
| 458 | When the front wheel rises (wheelie) | Open the throttle and the load moves back; at 1.00 g (centre of mass 70 cm ahead of the rear wheel and 70 cm up) the front wheel lifts, and at 11 m/s² held it is at its balance point in 0.99 s; an upright bicycle's rear wheel lifts at 0.5 g of braking. | Wikipedia "Wheelie", "Weight transfer", "Bicycle and motorcycle dynamics"; Fork and Borrelli (arXiv:2406.01726); Fatzinger et al. (SAE 2019-01-0426, abstract) | angular_momentum, momentum, technique | – |
| 459 | The Earth is not round (earthbulge) | Spin a ball of fluid faster and it grows a belly: the Earth evenly filled 1/232 (27.5 km), all pulling to the middle 1/580, measured 1/298 (21.4 km), met with 19 % of the mass in the middle; no shape below a day of 2.42 h. | Wikipedia "Maclaurin spheroid", "Equatorial bulge"; Todhunter 1873, art. 297 (Clairaut's 230:231 and 576:577); NASA fact sheets | angular_momentum, earth, space | – |
| 460 | The magnet that turns (einsteindehaas) | Reverse a hanging iron rod's magnetism and it turns a little; in time with its swing, a lot more. | Einstein & de Haas 1915; Wikipedia 'Einstein–de Haas effect', 'Gyromagnetic ratio'; Scott 1962 | angular_momentum, atoms, electricity | – |
| 461 | The ball that turns late (bowlinghook) | A bowling ball with side spin slides almost straight over the oil and turns on the dry boards before the pins; take the oil away and it turns as far, but too soon. | Ivanov and Erdakova (arXiv:1509.01413), Ji et al. (arXiv:2210.06753), Hooper (Physics Today 2025), real-world-physics-problems.com | angular_momentum, momentum | – |
| 462 | The cord that winds up (tetherball) | Two balls circle on cords that shorten alike: the one pulled in through a tube is twice as fast at half the cord, the one wound round a pole as fast as before. | Univ. of Maryland Phys 161 problem; SFU Phys 120 Lecture 20; Wikipedia "Work (physics)", "Involute"; Kleppner and Kolenkow's post problem (as quoted on Physics Forums) | angular_momentum, energy | – |
| 463 | To space by sling (spinlaunch) | An arm of 45 m at 2.1 km/s turns 7.4 times a second and its load weighs ten thousandfold; how heavy the arm must be depends on speed and material, not on its length; straight up the model's load reaches space, but no orbit. | US patents 10,202,210 and 6,290,186, Wikipedia "SpinLaunch", Aerospace Testing International, Auckland report 1187 | space, energy, angular_momentum | – |
| 464 | Two weights stop the satellite (despin) | Two weights unwind on cords, swing out and unhook; 4 m of cord stop the satellite from any spin, 3 m are too short, 5 m turn it backwards. | Fedor, NASA TN D-708 (1961): cord length, S-30 (100.8 for 100 rpm); JPL on Dawn: 4 s (model 4.13) | angular_momentum, space, momentum | – |
| 465 | The bread falls on its butter (toast) | Nudged off a 76 cm table a slice turns two thirds round and lands on its butter; from 1 m to 2.9 m, or with a push of 0.93 m/s and more, it does not. | Bacon, Heald and James, Am. J. Phys. 69, 38 (2001); Borghi, Eur. J. Phys. 33, 1407 (2012); Matthews, Eur. J. Phys. 16, 172 (1995) | angular_momentum, chance | – |
| 466 | Light from the wheel (bikedynamo) | Ride twice as fast: the coil holds its own current back, and the lamp gets 7.1 V instead of 6.0. | Schmidt, Fahrradzukunft 1 (2006); Magdowski's measurements of a hub (Magdeburg 2006/07); Wikipedia "Lamp rerating" | electricity, angular_momentum, energy | – |
| 467 | The asteroid that flies apart (rubblepile) | Turn a heap of rubble faster than once in 2.2 hours and the loose stones at its equator lift off, whatever its size. | Carbognani and Chang et al. after Pravec and Harris (2000); Hirabayashi and Scheeres (2015) on 1950 DA; Rubin Observatory on 2025 MN45; Wikipedia "YORP effect" | space, angular_momentum | – |
| 468 | Always at half past ten (sunsync) | Tilt an orbit until the time stays: straight over the poles the satellite comes 3.9 minutes earlier every day, tilted 98.54° at 786 km always at 10:30 over the equator and 11:07 over 47° north; above 5974 km no tilt will do. | Wikipedia "Sun-synchronous orbit", "Nodal precession"; Copernicus SentiWiki (Sentinel-2, 98.62°); Boain 2004 (JPL) | space, angular_momentum, earth | – |
| 469 | Speeding up or climbing? (falseclimb) | In the dark an aircraft that speeds up in level flight feels as if its nose rose; a steady climb and a dive with the same surplus thrust feel nearly alike. | Groen et al. (Safety 2022), Ng's teaching module (Hong Kong PolyU), Correia Grácio et al. 2013, Clément et al. 2001 | perception, momentum, equilibrium | – |
| 470 | One flash, two beeps (soundflash) | A disc flashes once while two beeps sound; count the flashes, blind, sixteen times, and compare with a model of eye and ear. | Zhu et al. 2026 (Psychon. Bull. Rev.); Shams et al. 2002, 2005; Mishra et al. 2007 | perception, sound | – |
| 471 | Small and heavy? (sizeweight) | Two boxes weigh the same, and the small one feels 105 g heavier; sand in the large one until both feel alike, 61 g more on the scale. | Pisu, Graf & Adams, PLOS Comput. Biol. 2025 (eq. 2, fig. 3D) | perception, equilibrium | Das Auge hebt mit (same) |
| 472 | The one red thing pops out (findred) | Is the red T there? Among blue, mixed or red Ls, 6 to 30 letters, against the clock, with what one letter more costs; a model that looks only at the red ones: 460, 910 and 1330 ms among 30 | Treisman & Gelade 1980; Wolfe & Horowitz 2017; Wolfe 1998 | perception, information | – |
| 473 | The hill everyone sees differently (contrastchart) | Stripes get finer to the right and fainter upwards; the edge of what you see is a hill, and it moves to the left as you step back. | Tardif et al., Front. Neurosci. 15, 626466 (2021); Campbell and Robson, J. Physiol. 197, 551 (1968) | perception, light | – |
| 474 | Which way do the stripes go? (barberpole) | The pole turns sideways and the stripes seem to climb; tip the window over and the same stripes go sideways. | Pack, Gartland and Born 2004; Adelson and Movshon 1982; Stone, Watson and Mulligan 1989; Wikipedia "Barberpole illusion", "Screw thread" | perception, geometry | – |
| 475 | The triangle nobody drew (illusorytriangle) | Three notched discs, and a white triangle lies on top; turn the notches by more than about 2° and, in the model, nothing joins their edges. | Kellman, Guttman and Wickens (2001); Shipley and Kellman, J. Exp. Psychol. HPP 18, 106 (1992); Takiura, Tohoku Psychol. Folia 72, 26 (2013) | perception, geometry | – |
| 476 | Turning in the head (mentalrotation) | Is it the same shape turned, or its mirror image? The further it is turned, the longer the answer takes. | Shepard and Metzler 1971; Ganis and Kievit 2015 | perception, geometry | – |
| 477 | The tone behind the noise (tonethroughnoise) | The tone drops out, noise fills the gap, and it seems to go on; the same noise an octave higher, and the gap is back. | Warren, Obusek and Ackroff 1972; Verschuure 1978; Patterson and Rice 1987; Hirsh 1948 | perception, sound | – |
| 478 | White and gold, or blue and black? (thedress) | The dress's two pixel colours never change; divided by a dim cool lamp they leave white and gold, by a bright warm one blue and black. | Rabin et al., PLoS ONE 2016 (pixels); Lafer-Sousa & Conway, J. Vis. 2017; von Kries' rule | perception, light | – |
| 479 | How many balls can one follow? (trackballs) | Four of ten balls light up, all move alike, the visitor names the four; a model with one look going round loses them as speed or number grows. | Pylyshyn and Storm 1988, Alvarez and Franconeri 2007, Holcombe and Chen 2013 (abstracts), Hulleman's correction | perception, information | – |
| 480 | Catch the ruler! (rulerdrop) | A metre stick falls on the screen, five times, and the centimetre is the time; a real ruler read off (20 cm: 202 ms) and a banknote that is gone after 118 ms, on the Moon after 291 | Caccese et al. 2020; Woods et al. 2015; Eckner et al. 2010; SNB; Wikipedia 'Equations for a falling body' | perception, momentum | – |
| 481 | Equally loud is not equally strong (equalloud) | A low and a high tone sound equally loud; turned down by the same decibels, the low one falls behind until it is gone. | Suzuki, Takeshima and Kurakata, Acoust. Sci. & Tech. 45, 1 (2024); ISO 226:2003's table through two open programs; Wikipedia "A-weighting" | perception, sound | – |
| 482 | Hot like heat (chilli) | Warm the mouth or add chilli: 10 nmol/L of capsaicin at 37 °C open as many heat channels as 43 °C would; a mouth cooled to 31 °C undoes it. | Voets et al., Nature 2004 (figs 3e, 4, 6c); Wikipedia 'TRPV1' | chemistry, perception, heat | – |
| 483 | The hole in the pavement (streetpainting) | From one spot a painted pit opens; a step of 0.8 m aside and it fits a pit leaning by 26.6°. | Math4U 'Anamorphosis'; Sedgwick, NASA N90-22932; Wikipedia '3D projection' | perception, geometry | – |
| 484 | Light in slices (dimmer) | The dimmer switches the current off a hundred times a second; half the time blocked leaves half the power, and the filament does not go out. | Teccor AN1003; BTU Cottbus-Senftenberg E26; Miller and others 2022; Wikipedia "Dimmer", "Lamp rerating" | electricity, light, oscillation | – |
| 485 | The bird on the wire (birdwire) | 11,500 volts under both feet, 3.8 thousandths of a volt between them; then the beak touches the mast. | Physics Van (University of Illinois); Avian Power Line Interaction Committee 1996, 2006; Beutel et al. 2019; General Cable's conductor table | electricity, life | – |
| 486 | A battery made of cells (electriceel) | 4000 cells of 0.15 V in a row make 600 V; in fresh water 255 V are left and 163 W arrive outside, in the sea 1 W, until the same cells are stacked 154 in a row. | Catania 2017, Yamada et al. 2024, Wikipedia 'Electric eel' | electricity, life | – |
| 487 | The metal that current sets free (aluminium) | In a modern cell a kilogram takes 14.4 kWh, 58 % of it lost as heat; with the carbon a centimetre nearer 8 % less. Melting old metal takes at least 0.39 kWh. | "U.S. Energy Requirements for Aluminum Production", for the U.S. Department of Energy, 2007; Wikipedia, "History of aluminium", "Aluminium recycling" | chemistry, electricity, energy | – |
| 488 | Saving up for a flash (flashcharge) | 1.2 W fill a camera's capacitor for 6.8 s, the tube empties it in 0.16 ms at 51 kW; flash too early and half the light is missing. | Heimann, "Xenon FlashTubes, Application Notes"; RPI's flash camera lab; Energizer (2005); Wikipedia "Flashtube", "Flash (photography)", "RC circuit" | electricity, energy, light | – |
| 489 | The coil that throws sparks (teslacoil) | Two circuits in tune hand their energy over in about five swings; a tenth out of tune, 30 % of the voltage is missing. | Wikipedia 'Tesla coil'; R. Burnett; Drude 1904 (arXiv:1303.1588); Paraliev 2011 (arXiv:1109.3081) | electricity, oscillation | – |
| 490 | The guitar that hardly sounds (guitarpickup) | The pickup hears how fast the steel string moves right above it: deaf to 330 Hz by the neck, 1293 Hz by the bridge; nylon is silent; a second coil turned round takes the hum away. | Tillman 2000; Horton and Moore 2009; Wikipedia 'Pickup (music technology)', 'Humbucker'; Russell | sound, electricity | – |
| 491 | Where is the cable broken? (cableecho) | A pulse is back after 12 microseconds, so the break is 1025 m off; set the speed wrong and dig 54 m beside it, measure from both ends and it comes right. | EXFO application note 168; Radiodetection "The ABCs of TDRs"; NEETRAC CDFI Phase II ch. 5; Megger application note 58; Wikipedia 'Time-domain reflectometer' | electricity, oscillation, technique | – |
| 492 | Braking fills the battery (recuperation) | Down the pass the battery gains 3.3 of the 7.0 kWh the climb took; twice the height leaves the share, half the slope does not. | ADAC and ÖAMTC 2024, three cars on the Kesselberg; Boretti, SAE 2013-01-2872 (abstract) | energy, electricity, momentum | – |
| 493 | Two wires measure a glow (thermocouple) | Join two metals and heat the joint: a few millivolts tell how much hotter it is than the cold end. | NIST ITS-90 thermocouple tables, types K and S; Wikipedia 'Thermocouple' | heat, electricity | – |
| 494 | A spark from a crystal (piezolighter) | A thumb on the crystal gives 120 V; a small hammer gives 12,000, and a spark jumps 3 mm. | Philips data handbook C19 (1986); Jaenicke and others, Appl. Phys. Lett. 117, 093901 (2020); Wikipedia "Electrical breakdown", "Flammability limit" | electricity, technique, energy | – |
| 495 | The memory that keeps forgetting (dram) | A heart of 40 charged cells stays while it is read and rewritten every 64 ms; without power half is gone after 10 s, refreshed every 10 s half as well. | Liu et al., ISCA 2013 and 2012; Halderman et al., USENIX Security 2008; Wikipedia 'Memory refresh' | information, electricity | – |
| 496 | The storm that cuts the power (solarstorm) | A magnetic swing of 100 nT drives 155 A through a 300 km line and back through the ground; in 1989 Québec was dark within 90 seconds. | ORNL-6665 (1991); Blake et al. 2016; Ngwira & Pulkkinen (NASA); Wikipedia 'March 1989 geomagnetic storm', 'Skin effect' | space, electricity, earth | – |
| 497 | Wind without a fan (ionwind) | Thin wires at 20,000 volts lean a candle's flame, and nothing turns: ions push the air along. | Vaddi and others 2020 (arXiv:2002.11662); Wikipedia "Ion-propelled aircraft", "Momentum theory"; MIT News 2013, 2018 | electricity, flow, momentum | – |
| 498 | Hearing with 20 wires (implant) | A tune and five vowels through 4 channels, then through 20: the vowels stay, the melody comes back only in part. | Zeng and others 2008; Shannon and others 1995; Friesen and others 2001; Kong and others 2004; NIDCD; Wikipedia 'Greenwood function' | sound, electricity, perception | – |
| 499 | The drum with a note (timpani) | Many drums only go boom; a kettledrum's air pulls its tones to nearly 2 : 3 : 4 : 5 : 6. | Rossing, "Acoustics of Drums", Physics Today 1992; Packer's thesis, Durham 1993; HyperPhysics | sound, oscillation, flow | – |
| 500 | The gong that blooms (gong) | A soft stroke stays at 22 Hz; a hard one begins at 42 Hz and is four times as bright within a second, while the energy only falls. | Legge and Fletcher 1989; Ducceschi, Touzé and Bilbao, SMAC 2013; Ducceschi and Touzé, DAFx-15 | sound, oscillation, energy | – |
| 501 | Wires that sing in the wind (aeolian) | Thinner wire or stronger wind, higher tone; length and tension do not change it. | Rayleigh, Theory of Sound II § 372 and his law of 1915 (Wesfreid, arXiv 1712.07039); two power lines (arXiv 2601.17327); Roshko, NACA 1191 | sound, flow, oscillation | – |
| 502 | The lake that whistles (lakeice) | A crack 200 m off arrives as a whistle falling to 311 Hz, and that last tone tells the ice is 10 cm thick. | Romeyn et al., The Cryosphere 15, 2939 (2021); Romeyn, DataverseNO doi:10.18710/C2ONEX | sound, earth, oscillation | – |
| 503 | Blood one can hear (bloodflow) | A probe over an artery: the echo from blood flowing towards it is a little higher, a tone in time with the heart; across the flow it falls silent, too fast it runs backwards. | OpenStax 17.7 (649 Hz); Meola 2021; Uppal & Mogra 2010; US patent 4,817,618; Wikipedia "Aliasing" | sound, life, flow | – |
| 504 | One voice against the orchestra (singersformant) | A singer draws three resonances together near 3 kHz, where the orchestra is weak, and partials stand out of it at the same loudness. | Sundberg 1970, 1972, 1995 (STL-QPSR) and 1988 (NATS Journal) | sound, perception | – |
| 505 | Every key two tones (dtmf) | Seven filters find a key's two tones in noise as strong as they are; listening longer helps, but too long makes the exchange deaf to a telephone off pitch. | Schenker (Bell System Technical Journal 1960); STMicroelectronics AN5647; ETSI ES 201 235-2; Wikipedia 'DTMF signaling', 'Goertzel algorithm' | information, sound | – |
| 506 | The voice between the speakers (stereo) | Nobody stands there, and yet the voice comes from the middle. | Wittek and Theile 2002; Pulkki 1997; Sengpiel's listening test of 1992; Wikipedia "Summenlokalisation", "Precedence effect" | sound, perception, geometry | – |
| 507 | Louder without a battery (megaphone) | A funnel lets 95 % of a 1000 Hz tone out of the mouth instead of 21 and bundles it: 3.1 times as far; at 100 Hz it does little, at 4000 Hz it only aims, and from the side the bare voice carries farther. | Olson 1940 (piston, conical and exponential horn, beam); Kolbrek 2008; Webster's equation solved in steps; Wikipedia 'Horn loudspeaker', 'Megaphone' | sound, technique, geometry | – |
| 508 | What cracks in a finger? (knucklecrack) | Pulled at 80 N the fluid in the joint tears and gas fills the gap; until it has dissolved, 13 minutes in the model and about 20 as reported, the joint opens in silence. Birth or collapse of the bubble: open. | Chandran Suja and Barakat, Sci. Rep. 8, 4600 (2018); Kawchuk et al., PLoS ONE 10, e0119470 (2015); Evans, Chiropr. Man. Therap. 30, 51 (2022); arXiv:1706.00979 | sound, life, flow | – |
| 509 | The chalk that squeaks (chalksqueak) | Pushed at 45° it squeaks at 1888 Hz; dragged, quicker or broken in half it is quiet; at 55° it writes a dot every 9.9 mm, from 59° it wedges. | Elmer 1997 (critical speed 0.26 m/s, 1546 Hz slow), Champneys and Várkonyi 2016 (dragged: a whole line), Zlokapa's recording (2 kHz), beam theory (1926 Hz), friction angle (59.04°) | sound, oscillation, equilibrium | – |
| 510 | Not too hot, not too cold (goldilocks) | Move the Earth a twentieth nearer to the Sun and by the climate model its seas in time evaporate; outwards the zone reaches 1.68 times as far, if the air grows with it. | Kopparapu et al. 2014 and 2013; NASA's planetary fact sheets; Wikipedia "Planetary equilibrium temperature", "Kepler-186f", "Proxima Centauri b" | space, heat, earth | – |
| 511 | Where gold comes from (goldorigin) | Iron and 141 neutrons always end as gold, in millennia or in seconds; one neutron more makes mercury slowly, platinum fast. | NUBASE2020; Möller et al. 2019; Prantzos et al., arXiv 1911.02545; Bisterzo et al., arXiv 1403.1764; Cowan et al., arXiv 1901.01410 | atoms, space, chemistry | – |
| 512 | The moon that Jupiter kneads (io) | Watch Io stretch and shrink every 42 hours on an orbit 0.41 % off a circle: 68 TW, 18 times the Earth's heat per square metre; on a circle none; take Europa and Ganymede away and the ellipse fades to 37 % in 211 000 years. | Wikipedia "Tidal heating", "Io (moon)", "Orbital resonance"; Park et al. 2025 (Juno's k2/Q); Tobie et al. 2025 (65-125 TW) | space, heat, earth | – |
| 513 | Brake to catch up (docking) | Push a ship towards the station 5 km ahead and after a lap it is 10 km behind; brake by 0.30 m/s and it arrives, below and round from the front, its lap 0.65 s shorter. | Wikipedia "Clohessy–Wiltshire equations", "Orbit phasing", "Space rendezvous"; MIT OCW 16.346; NASA SP-4203 (Gemini 4) | space, momentum, energy | – |
| 514 | The mirror that wobbles (adaptivemirror) | 1129 pushers bend a mirror 1000 times a second as the air bends the starlight; in the model 95 % of the sharpness is left in the infrared, 34 % in visible light, 64 % with 10 pushers in a row, 42 % set 100 times a second. | C. Max, UC Santa Cruz lecture 7; Berdeu et al. 2023; Wikipedia "Fried parameter", "Greenwood frequency", "Adaptive optics"; ESO | space, light, technique | – |
| 515 | Circles round the pole star (startrails) | Leave the shutter open under the night sky and travel: at the pole the trails run flat round, on the equator straight up; the celestial pole stands as high as the latitude, 47° in the middle of Switzerland. | Wikipedia "Star trail", "Diurnal motion", "Circumpolar star", "Sidereal time", "Sunrise equation" | space, geometry | – |
| 516 | The day that comes every four years (leapyear) | Without leap days Christmas is in the northern summer after 383 years; with one every fourth year the calendar is a day off in 128, with today's rule in 3333. | US Naval Observatory 'Leap Years'; Wikipedia 'Gregorian calendar', 'Julian calendar', 'Tropical year', 'Season' | space, information | – |
| 517 | The planet found by reckoning (neptune) | Uranus's 21 real errors of 1780 to 1840: place an unseen planet until they vanish. At Neptune's distance they lead to 326.5°, 0.9° from where it stood (partly luck: the model's circles alone cost some 4°); any distance from 25 to 45 au does as well, always with Uranus overtaking in 1823. | Adams 1846; Wikipedia "Discovery of Neptune"; Krajnović 2016; Laskar 2017; JPL | space, angular_momentum, information | – |
| 518 | Where the air has gone (airless) | On the Moon at noon one nitrogen molecule in 7.4 billion is fast enough to leave for good, at the top of the Earth's air one in 10⁸⁴; light gases go by heat, heavy ones by sunlight and the solar wind. | Gronoff et al. 2020; Tucker et al. 2021; Grava et al. 2021; Catling and Kasting 2017; NASA's fact sheets; Wikipedia "Atmospheric escape" | space, heat, chance | – |
| 519 | The lake that rocks (seiche) | A gale tilts Lake Geneva and drops: there and back in 62 minutes as an even lake, 79 through its shallow and its deep basin, 73 measured. | Fischer 2012; Le Thi et al. 2012; Wikipedia "Seiche", "Wind setup" | oscillation, flow, earth | – |
| 520 | The pendulum that always takes the same time (cycloidpendulum) | Two equal pendulums, one let go wide, one narrow: on free strings they drift apart, between two curved cheeks they stay in step. | Wikipedia "Cycloid", "Tautochrone curve", "Pendulum (mechanics)", "Escapement"; Huygens, Horologium oscillatorium (1673), part one | oscillation, geometry, technique | in part: «Gleiche Laufzeit» |
| 521 | Weighing the Earth (weighearth) | Two lead balls of 158 kg draw two small ones 3.8 mm aside; that and the time of a swing give the Earth's density. | Cavendish 1798; Wikipedia 'Cavendish experiment', 'Torsion spring' | oscillation, earth, equilibrium | – |
| 522 | Glug, glug, glug (glugging) | Half a litre upside down glugs out in 8.5 s, air and water in turns; round an air core half as wide as the opening it takes 2.6 s in the model, but a swirl whose core fills 80 % or more is slower than glugging. | Clanet and Searby, J. Fluid Mech. 510, 145 (2004), abstract; Mayer, Fluids 4, 183 (2019); Schwefler et al., Fluids 8, 225 (2023); Perez et al., J. Fluid Mech. (2026) | flow, oscillation, sound | Flaschen Wirbel |
| 523 | Candles that flicker in time (candlesync) | Three candles together flicker 9.8 times a second, one or two burn calmly; two bundles flicker together up to 3 cm apart and in turn beyond, and between 2.4 and 3 cm the start decides. | Gergely et al. 2022 (arXiv:2207.02019); Manoj et al. 2018, Chen et al. 2019 (Sci. Rep.); Kitahata et al. 2009 (abstract) | heat, oscillation, flow | – |
| 524 | The gas that swallows heat (carbondioxide) | A heat ray takes hold of a molecule only where its swing shifts charge: carbon dioxide's bend and one stretch, never nitrogen or oxygen. | Wordsworth, Seeley, Shine 2024; NIST CCCBDB; HITRAN; Wikipedia "Greenhouse effect" | atoms, oscillation, heat | – |
| 525 | The clock in the head runs late (jetlag) | Six time zones east take an inner clock 8.7 days in this model, six west 5.9; from nine east on it goes the long way round. | Lu et al. 2016 (Chaos 26, 094811); Czeisler et al. 1999; Eastman and Burgess 2009 | life, oscillation, light | – |
| 526 | The warm water that sloshes back (elnino) | Every few years the middle Pacific warms, until its own wave comes home from Asia after 349 days and cools it; without weather like clockwork, with it every 2.2 to 7.5 years. | Boutle, Taylor and Römer (arXiv:physics/0603083), Wikipedia 'El Niño–Southern Oscillation' | earth, oscillation, heat | – |
| 527 | The atom that takes no halves (franckhertz) | The voltage climbs: ever more electrons arrive, from 4.9 volts on almost none, and again from 9.8. | Franck and Hertz 1914; Rapior and others 2006; Wikipedia 'Franck–Hertz experiment' | atoms, electricity, energy | – |
| 528 | Fourteen steps to lead (decaychain) | A pure sample ages from ten seconds to ten billion years; in the end all of uranium's daughters decay equally often, and a gram keeps three atoms of polonium-214. | NUBASE2020; Rosholt, USGS Bulletin 1084-A; EPA EMSL-19; EPA's uranium equilibrium report; Wikipedia 'Decay chain', 'Bateman equation', 'Uranium-238' | atoms, chance, earth | – |
| 529 | Sent, not copied (teleportation) | Atom 1's arrow vanishes here and stands at atom 3 there: always with a call of two bits, only half the time (like a tossed coin) without it. | Wikipedia 'Quantum teleportation', 'No-cloning theorem'; J. Barrett 2001; Barrett et al. and Riebe et al. 2004; Ren et al. 2017 | atoms, information | – |
| 530 | When the lattice gives way (melting) | A sheet of 224 argon atoms is heated: the atoms tremble more, then the rows dissolve and the thermometer falls from 53 to 48 K while the heater goes on; with a hole it gives way sooner; cooled, the rows come back, sometimes with flaws. | Asenjo et al. 2011 (arXiv:1101.4337); Patrykiejew 2012 (arXiv:1207.2995) | atoms, heat, geometry | – |
| 531 | Soap bubbles as metal (bubbleraft) | One gap wanders through the row, and in the model it slips at an eighteenth of the push. | Bragg and Nye 1947; DoITPoMS; Fan et al. 2020; Wikipedia "Dislocation", "Frenkel-Kontorova model" | atoms, geometry, technique | – |
| 532 | The old pane with the thick foot (windowglass) | A pane stands 800 years, or as long as the universe, and its foot gains less than an atom; heated, it does flow. | DGG Standard Glass 1 data sheet; Gulbiten et al. 2018 (abstract); Wikipedia 'Glass transition', 'Viscosity' | atoms, heat, chemistry | – |
| 533 | The molecules' doorman (maxwelldemon) | A demon sorts 60 molecules at a door: from 300 K one side goes to 599, the other to 127 K, worth 81·10⁻²¹ J; wiping his 412 notes costs at least 1183·10⁻²¹ J. | Bérut et al. 2015 (arXiv:1503.06537); Wikipedia 'Maxwell's demon', 'Landauer's principle', 'Ideal gas' | information, heat, energy | – |
| 534 | The banana that ticks (banana) | Thirteen atoms a second in the banana, nearly 4000 in whoever eats it, before and after. | UNSCEAR 2008 annex B; LNHB K-40; USDA FoodData Central; Youn 2013; Wikipedia 'Banana equivalent dose', 'Potassium-40' | atoms, life, chance | – |
| 535 | Eighty per cent oil, and it stands (mayonnaise) | Whisk oil, yolk and vinegar: with a pinch of yolk the drops merge, with too much oil it breaks; one yolk could coat 1.1 L, but the water runs out at 194 mL. | Lund thesis on mayonnaise 2017; Schmitt et al. 2014; Scheffold et al. arXiv:1305.5182; Katsaros et al. 2020 | chemistry, geometry, flow | – |
| 536 | Water that stands (jelly) | Two grams of gelatine make 100 g of water stand on a plate; warmed, it slumps and runs at 26 °C. | M. Djabourov, J. Leblond, P. Papon 1988, I and II (J. Phys. France 49, 319 and 333); T. Baumberger et al. 2006 (arXiv:cond-mat/0607113); Wikipedia 'Gelatin dessert' | chemistry, heat, atoms | – |
| 537 | Half the match is stuck on the box (matchstick) | One stroke lights the match on its strip; on sandpaper it would have to be almost four times as fast. | Wikipedia "Match", "Autoignition temperature", de "Streichholz"; US patent 4,832,766; Müser and Persson, arXiv:2603.29547 (2026) | chemistry, heat, technique | – |
| 538 | Drinking water from the sea (seawater) | A litre of salt water under a piston on a membrane: nothing comes below 28 bar, 53 of 100 litres at 60; the rest gets saltier and pushes back harder | US Department of Energy 2017 (1.06 kWh/m³ at least); Membranes 12 (2022) 1045 (1.6) and 432 (the plant with and without a pressure exchanger); Wikipedia 'Reverse osmosis' | chemistry, energy, flow | – |
| 539 | The wine climbs the glass (wineglass) | It creeps up at 0.68 mm/s, gathers and weeps back down; under a lid it only runs down. | Venerus and Nieto Simavilla, Sci. Rep. 5, 16162 (2015); Dukler et al., arXiv:1909.09898; Hosoi and Bush, J. Fluid Mech. 442, 217 (2001) | flow, chemistry, heat | – |
| 540 | The sulphur leaves, the silver stays (silver) | A black spoon on kitchen foil in salt water: 200 nm of black on 100 cm² give back 12.6 mg of silver for 1.05 mg of aluminium, but as a film with 40 % pores; a cloth takes the silver away. | Canadian Conservation Institute, Notes 9/7 and "Understanding how silver objects tarnish"; Schalm and others 2018; Ramírez Barat and others 2026; Wikipedia, "Standard electrode potential (data page)" | chemistry, electricity | – |
| 541 | A football pitch in a spoon (activecarbon) | Six grams of finely hollowed charcoal have 7044 m² of wall; blue dye sticks to it one molecule thick, and 150 L of water come out clear before the blue breaks through. | Lawtae and Tangsathitkulchai, Molecules 26, 6521 (2021); Kipling and Wilson 1960; Myers and Font, arXiv:2009.08902 | chemistry, geometry, atoms | – |
| 542 | Ice that never gets wet (dryice) | Warmed under the air's pressure, dry ice turns to gas at −78.5 °C without a puddle; under 10 bar it melts and boils; a kilogram becomes 547 litres, 5.3 % of an unaired room of 10 m³. | Span and Wagner 1996 (doi:10.1063/1.555991); NIST WebBook; BfR 047/2020 | chemistry, heat, atoms | Icy Bodies (in part) |
| 543 | The balloon leans forwards (carballoon) | You are pressed back, and the balloon leans to the front. | Pickett arXiv:1407.7562; Purdue demo 1E-02 "Balloon Paradox"; Wikipedia "Archimedes' principle", "Added mass" | momentum, flow, equilibrium | – |
| 544 | A sail in one's own wind (fanboat) | A flat sail takes back the fan's 0.340 N and the cart stands; a cup turning the air by 120° leaves 39 % forward, no sail gives all of it backward. | NACA RM E53L15b (1954) and E55E18 (1955); University of Maryland and PASCO fan carts | momentum, flow | – |
| 545 | A bang in the wall (waterhammer) | A valve that shuts in 5 ms sends 20 bar through the pipe; shut in a blink, only 3, for the wave is back after 15 ms; then the water tears from the tap and strikes again. | SimScale "What is Water Hammer?"; Bergant and others 2008, 2006; KSB "Der Druckstoß"; Wikipedia 'Hydraulic shock' | flow, momentum, technique | – |
| 546 | The bus is always late (buswait) | A bus every ten minutes on average: like clockwork one waits 5 minutes, at pure chance 10, since 74 % of the people come during the 37 % of gaps that are long. | Masuda and Porter 2021; Masuda and Hiraoka 2020 (Terada's trams, Tokyo 1922); VanderPlas 2018 (Seattle); Wikipedia 'Wartezeitparadoxon' | chance | – |
| 547 | The holes one does not see (planeholes) | The planes that came back have the fewest holes per square metre where a hit is deadliest; armour a part and count again. | A. Wald 1943 (CRC 432, 1980), parts I and V; Mangel & Samaniego 1984; Wikipedia 'Survivorship bias', 'Poisson distribution' | chance, information | – |
| 548 | Fifty weathers for tomorrow (forecast) | Fifty runs of a toy atmosphere start almost alike and agree for days; an error doubles every 2.05 days, a start twice as good buys two days, and 70 % rain is 35 runs of 50. | Lorenz & Emanuel 1998 (J. Atmos. Sci. 55, 399), ECMWF fact sheet 2020, Zhang et al. 2019, Wikipedia 'Ensemble forecasting', NOAA/NESDIS, MeteoSchweiz | earth, chance, information | – |
| 549 | The house of cards (cardhouse) | At 25° and an assumed friction of 0.35 two storeys stand and the third slides: weight from above pushes the feet apart faster than it presses them down. | OpenStax, University Physics 1, 12.2; Fitzpatrick, Ladders and walls; OEIS A005449; Wikibooks, Building a House of Cards | equilibrium, geometry | – |
| 550 | Two nails, and one is not enough (picturenails) | Wind the cord turn by turn so that the picture hangs on two nails and falls whichever is pulled. | Demaine et al., "Picture-Hanging Puzzles" (arXiv:1203.3602); every shorter word tried | geometry, information | – |
| 551 | Backing into the gap (parking) | Back a car into a gap on two arcs: a compact car needs its own length and 1.66 m, a tiny one 1.25 m, if the wheel goes over at the right moment. | S. R. Blackburn, "The Geometry of Perfect Parking" (2009); Wikipedia "Parallel parking", de "Wendekreis (Fahrzeug)"; Volkswagen UK; auto-data.net | geometry, technique | – |
| 552 | A hat that never repeats (hattile) | One shape covers the floor; a copy on foil slid over it fits up to 92 %, never whole; one hat in eight lies mirrored. | Smith, Myers, Kaplan, Goodman-Strauss 2024, arXiv 2303.10798 and 2305.17743; Wikipedia 'Einstein problem' | geometry, information | – |
| 553 | Three of five open the safe (secretshare) | Any three of five shares give the safe's number; with two, all 101 numbers stay possible, but without remainders only 12; the same takes 10 padlocks. | Shamir 1979; Wikipedia 'Shamir's secret sharing' | information, geometry, chance | – |
| 554 | The opponent who never loses (tictactoe) | Noughts and crosses against a page that plays all 255,168 games to their end; best play is a draw, and with half its moves by lot a guesser who begins wins 28 %. | Wikipedia 'Game complexity', 'Tic-tac-toe', 'Alpha–beta pruning', 'Minimax'; OEIS A061527 | information, chance | – |
| 555 | Leaving the fridge open (fridgeopen) | 200 W drawn in front, 300 W given off behind: after a day the closed kitchen is at 22.9 °C instead of 20; only with its back outdoors does the fridge cool. | Wikipedia 'Coefficient of performance', 'First law of thermodynamics', 'Refrigerator'; Physics Van (Illinois); RP-Energie-Lexikon; ISO 13790's classes after the Buildings library | heat, energy | – |

- **The experiment of the day** comes with it (Marcel, 2026-12-25: "Mit der Anzahl sollte
  vielleicht auf ein Experiment des Tages umgestellt werden. Dann wird live geloggt, welche
  schon dran waren"), in place of the week's: `docs/experiments.md`, "The pick". Before the
  deploy, `DAILY_FROM` is set to its day and the weeks shown until then go into `SHOWN_WEEKS`.
- **One start date,** `TWENTYFIRST_SERIES`, the deploy's day; provisional until then.
- **As the twentieth:** ten builders at most, the heavy tests last, independent readers
  in groups of five. Exhibits about the body or about risk stay sober: a model's result
  is told as one, no advice.

## The twenty-second series: every topic to about ninety (decided 2026-12-25)

Marcel, 2026-12-25: "Anschließend mit dem nächsten 200 Exponaten fortfahren." The two
hundred are two series of a hundred, dealt so that each spreads over the topics; no new
topic. The rows were written from memory; the builders rewrite them after reading the sources.

| # | Exhibit (id) | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 556 | The thrower as a counterweight (hammerthrow) | A hammer thrower and the ball circle a common axis; let go at 28 m/s the wire pulls with 3348 N, three times the weight of a thrower of 110 kg, whose centre of mass is 11 cm behind the axis at every speed. | Brice 2014 (ranges, pulls), Huang et al. 2024 (the turns' time), Castaldi et al. 2022 (the flight) | angular_momentum, momentum | – |
| 557 | The car on two wheels (gyrocar) | A heavy wheel holds a two-wheeled car up, standing still, only while a motor pushes its frame the way it already gives: held fast the car falls in 1.1 s, free in 28 s, with the wheel drawn back to the middle in 13 s. | Spry and Girard 2008 (the equations, the rest position, the conditions for standing and for turns); Self, "The Schilovski Gyrocar" (the wheel); Wikipedia "Gyrocar", "List of moments of inertia" | angular_momentum, technique, equilibrium | – |
| 558 | The wheel that steers itself (railwheel) | Two cone-shaped wheels on one axle steer back to the middle and swing, once in 16.5 m; a bend of 2000 m needs 3.45 mm of offset, one tighter than 862.5 m the flange; cones reversed run off. | Klingel 1883 and Redtenbacher 1855 after Shevtsov (TU Delft 2008) and de.wikipedia; The Contact Patch; Antali et al. 2015 | geometry, technique, oscillation | – |
| 559 | The storm with an eye (hurricane) | Air drawn in from 500 km spins up until it can get no nearer: 27 km from the middle; on the equator it runs straight in. | Emanuel 1991; Smith & Vogl 2008; Chen & Chavas 2022; Wikipedia 'Eye (cyclone)', 'Maximum potential intensity', 'Bernoulli's principle' | angular_momentum, earth, heat | – |
| 560 | The club takes the swing (golfswing) | The arms slow from 10.5 to 9.7 m/s and the club head shoots ahead, 47.1 m/s at the ball; a push of the wrists from the start costs speed (45.8), a late one gains (49.7). | Chen, Inoue and Shibara 2007 (47.0741 m/s, 142.7 J, 386.0 J, +5.6 %); White 2006 (1.005 kg) | angular_momentum, momentum, energy | – |
| 561 | The ball that turns back (superball) | Thrown under a table, a super ball bounces off floor, tabletop and floor and comes back with 67 % of its speed along the floor; a perfect one with 97 %, a smooth one flies out on the other side. | Cross, Physics Today (Sept. 2008) and Am. J. Phys. 70, 482 (2002, abstract); Garwin, Am. J. Phys. 37, 88 (1969, abstract); Cox, Feres, Zhao, arXiv:2009.05890; Wikipedia 'Super Ball' | momentum, angular_momentum | – |
| 562 | The sprinkler in reverse (sprinkler) | Blowing, the arms back away from their jets. Sucking, they jerk and then turn the other way, about 50 times slower. | Jenkins 2004 and 2011 (arXiv); Wang et al. 2024 (abstract), NYU release; Wikipedia "Feynman sprinkler", "Euler's pump and turbine equation", "Drag coefficient" | flow, momentum, angular_momentum | – |
| 563 | Gravity made by turning (spinhabitat) | In a ring of 10 m a ball let go lands 65 cm behind your feet, however fast the ring turns, and your head weighs 17.5 % less; only a larger ring helps. | 1 G at 56 m and 4 rpm (Clément 2015); 224 m at 2 rpm (Jensen); von Braun's wheel; a hopping ball's lag of a sixth of a turn (Fraundorf); centrifugal and Coriolis force stepped | angular_momentum, space, perception | – |
| 564 | Raw or boiled? (eggspin) | Stop two spinning eggs for a fifth of a second: the boiled one stays put, the raw one comes back to 43 % of its speed. | Bertho, Darbois Texier, Pauchard 2022 (Phys. Fluids 34, 033101); Gautron and others 2021; Wikipedia "Bessel function", "List of moments of inertia" | angular_momentum, energy, flow | – |
| 565 | A motor that counts (steppermotor) | 200 steps make one turn, 40 mm at a printer's belt, and nobody measures: from a standstill it follows up to 1200 steps a second, at 1250 it stands at 16 of 200; at 130 to 160 whole steps shake it off. | 1.8 degrees, the resonance formula, the jump of four steps (Wikipedia 'Stepper motor'); the sine and √2 (Jones, University of Iowa); 12.5 µm (RepRap wiki); 43 N·cm, 54 g·cm² (17HS4401S) | electricity, technique, angular_momentum | – |
| 566 | Particles going round (cyclotron) | Each half turn a push, wider and faster, in time until the particle nears the speed of light. | Lawrence's patent US 1,948,384, Wikipedia 'Cyclotron', PSI's ring cyclotron, Seidel arXiv:2105.04477 | atoms, electricity, angular_momentum | – |
| 567 | Mercury's orbit turns (perihelion) | The planets turn Mercury's ellipse by 532 arcseconds a century, 575.3 are measured: 43 are left over. Switch planets and Einstein on and off, or give Vulcan a weight: it would take 3.3 Mercuries, and was never found | Park et al. 2017, abstract (575.3100); Wikipedia "Tests of general relativity" (532.3035, 42.9799); Clemence 1947 by way of Berche & Medina, arXiv:2402.04643 (Venus 277.856, Jupiter 153.584); JPL's orbits and masses; the orbit's equation stepped round | space, angular_momentum, geometry | – |
| 568 | And then everything spins (dizzy) | You brake the chair after a minute and feel yourself turn backwards for another 31 s: the ear reports the stop as a start the other way. | Time constants 8.89 and 7.24 s (Nigmatullina 2015), 4.2 s of the cupula (Dai 1999); stop as strong as start; Steinhausen's pendulum of 1933 stepped; turns felt summed up | perception, angular_momentum, flow | – |
| 569 | The big moon on the horizon (moonillusion) | Set two moons equal by eye, then measure: low down the real moon is even 1.7 % narrower than overhead. | NASA Moon Fact Sheet; NASA episode 50 (2025); Kaufman & Kaufman 2000 (abstract); Wikipedia 'Moon illusion', 'Angular diameter', 'Atmospheric refraction' | perception, space | – |
| 570 | The puppet speaks (ventriloquist) | The voice seems to come from the mouth that moves; blur the picture and it goes back to the performer. | Meijer et al. 2019 (Cortex 119, 74), eqs. 1 and 2; Körding et al. 2007 (PLoS ONE 2, e943), the spreads; Alais and Burr 2004, abstract only | perception, sound, chance | – |
| 571 | The blind moment (attentionblink) | Two digits in a row of letters, ten signs a second: one names both and often misses the second when it comes three signs later, less often right after the first or eight signs on; a model with a counter that takes one at a time keeps 37 % after 300 ms, 75 % without the first task. | Grassi et al. 2021 (98 and 29 people, Table 2); Chun & Potter 1995, Raymond et al. 1992, Giesbrecht & Di Lollo 1998, Vogel et al. 1998 (abstracts); Wikipedia 'Attentional blink', 'Binomial proportion confidence interval'; WCAG 2.2, 2.3.1 | perception, information | – |
| 572 | Legible alone, lost in a crowd (crowding) | Look at the cross: the letter beside it is clear until neighbours join it; then find your own limit. | Pelli & Tillman 2008; Kurzawski et al. 2023; Wikipedia 'Peripheral vision', 'Visual acuity' | perception, geometry | – |
| 573 | Eleven dots, one person (pointwalker) | Still they are only dots; moving they are somebody walking. Upside down, scattered or with dots left out. | Wikipedia 'Lower-limb walking pattern' (hip 30°, knee 60°); Kahn et al. 2019 (arm 16.7°); Troje and Chang 2023 (clockwise is to the right); Lange and Lappe 2007 (the eleven dots); derived: 11 of 55 pairs keep their distance, the mirror turns the ankles' way round | perception, life | – |
| 574 | It stands still and yet it turns (driftillusion) | Two still wheels of four greys seem to creep as the gaze jumps; let them vanish and return, swap the greys, or really turn them back until they seem still. | Bach & Atala-Gérard 2020 (the model's equation, its naughts and signs), Atala-Gérard & Bach 2017 (measured greys, 1° a second, the opposite pair) | perception, light | in part: «Pinna-Illusion» |
| 575 | Stare until it is gone (troxler) | Keep looking at the cross and the pale ring disappears; with a sharp edge it holds out far longer. | Levinson et al. 2025, Burbeck and Kelly 1984, McCamy et al. 2012 | perception, light | Kanten übertragen Informationen |
| 576 | How fast one forgets (forgetting) | An hour after learning half the work must be done again, then it slows; with one repeat of 32 facts the best gap grows with the time to the test. | Ebbinghaus 1885 §29; Murre and Dros, PLoS ONE 2015; Cepeda et al., Psychological Science 2008 | perception, information, life | – |
| 577 | One tune becomes two (twostreams) | High, low, high, rest: slow it is a gallop, fast it is two voices; a fifth breaks at 147 ms from tone to tone. | van Noorden's thesis (Eindhoven 1975), with Miller & Heise 1950 and Dowling 1967 as it quotes them; Wikipedia 'Semitone' | perception, sound, information | – |
| 578 | Motion hides the change (motionsilence) | The dots change colour all the time; turn the ring and the change seems to stop. Then match its rate yourself. | Choi, Bovik & Cormack 2014 (threshold fit, 14.57°/s) and 2016 (165.0°/s with 15 dots) | perception, light | – |
| 579 | Four at a glance (glancecount) | Dots flash for a fifth of a second: up to about four you know the number at once, beyond that you estimate. | Cheyette and Piantadosi, *Nat. Hum. Behav.* 2020: 4.2 bits a glance, a range of about four, scatter 0.17; Revkin et al., *Psychol. Sci.* 2008 | perception, information | – |
| 580 | The tone only the young hear (hearingage) | A tone climbs, and six people from 20 to 70 lose it one after the other. | Jilek, Šuta, Syka 2014; ISO 7029:2017; Kurakata et al. 2005, 2011 | perception, sound, life | – |
| 581 | The first sound wins (precedence) | Two loudspeakers say the same, the right one 10 ms later, and only the left one is heard; much later it becomes an echo. | Haas 1949 (JAES 20, 146, 1972); Brown, Stecker and Tollin 2015; Wikipedia 'Precedence effect' | perception, sound | – |
| 582 | The picture that keeps looking (followinggaze) | Walk past: the painted eyes follow, a head of clay does not. | Horstmann & Loth 2019; Hecht, Boyarskaya & Kitaoka 2014; Koenderink et al. 2016; Wikipedia 'Projected area' | perception, geometry | – |
| 583 | Two switches, one lamp (staircaseswitch) | Either switch changes the lamp, whatever the other says; put in up to six, or try plain switches, where most flips do nothing. | Shannon's thesis 1937, p. 46; Wikipedia 'Multiway switching', 'Exclusive or', 'Series and parallel circuits' | electricity, information | – |
| 584 | The wire that gives itself up (fuse) | A wire of 0.5 mm melts after 18 s at 29 A, after 10 ms at 566 A, never at 28 A; one of 0.8 mm wins a short circuit but lets the cable reach 160 °C first between 33 and 62 A | Brooks and Adam 2015, Brooks 2023 (Preece, Onderdonk), Bayerische Kabelwerke after HD 603 S1, German Wikipedia "Grenzlastintegral"; Mersen after IEC 60269; two derived | electricity, heat | – |
| 585 | The lightning in the ground (stepvoltage) | The strike is 20 m away, and between two feet there are still hundreds of volts; with the feet together far fewer, for a cow more. | Wikipedia 'Earth potential rise', 'Lightning', German 'Erdungswiderstand'; VDE 'Reiten, Fahren, Säumen bei Gewitter'; US National Weather Service 'Ground Current'; MeteoSwiss | electricity, earth, geometry | – |
| 586 | A breath of silver (electroplating) | One ampere for one minute lays 67 mg of silver on a spoon. | Wikipedia 'Electroplating', 'Electrochemical equivalent', 'Versilbern', OpenStax Chemistry 2e §17.7, arXiv:1908.00051 | chemistry, electricity | – |
| 587 | Full in seconds, empty in minutes (supercapacitor) | At 1000 W it is full in 9 s, a battery of its weight in 20 minutes, with 34 times as much in it. | The makers' data sheets (Maxwell BCAP3000, Molicel P28A), Wikipedia 'Supercapacitor', 'Ragone plot' | electricity, energy, chemistry | – |
| 588 | The tube that shines unseen (tubelight) | Mercury shines invisibly, the white powder makes it light: 79 of 100 quanta get out, yet only 29 % of the power; without powder 3 % of the light is left. | Srivastava and Sommerer 1998 (3400 lm, four grains); Wikipedia 'Germicidal lamp', 'Fluorescent lamp', 'Standard illuminant'; CIE FL10-FL12 | electricity, atoms, light | in part: Strömende Licht-Kugeln |
| 589 | Sound becomes voltage (microphone) | At the sound of a conversation the skin moves by half an atom's width, 0.13 nm on average, and a charge that cannot get away makes 0.9 mV of it. | Brüel & Kjær, Microphone Handbook vol. 1 (BE 1447-12): 10 kHz, Q = 1, 50 mV/Pa (44 here), e = E₀·d/D, thermal noise; COMSOL's model of the type 4134 (radius) | sound, electricity | – |
| 590 | The dead spot in the room (wifihole) | A phone on a table loses the Wi-Fi; a hand's breadth further on the signal is back. | ITU-R P.2040-4 (wall reflection, concrete and plasterboard); Wikipedia 'Free-space path loss', 'Standing wave', 'Fading', 'Multipath propagation', 'List of WLAN channels'; IEEE 802.11-2020 table 21-25 as MathWorks quotes it | electricity, oscillation, geometry | – |
| 591 | The bell that switches itself off (doorbell) | The arm opens the magnet's own contact and closes it again, 21 strokes a second; take the coil's lag away and it falls still, as the magnet then takes back all it gave. | the work undone on the return and the lag (Rayleigh, Theory of Sound, § 64); the standstill without lag (de.wikipedia 'Wagnerscher Hammer'); L/R, B squared, ½LI² (Wikipedia) | electricity, sound, oscillation | – |
| 592 | Three wires instead of six (threephase) | Three currents a third of a cycle apart add up to nothing, so alike houses need no way back; unlike ones do. | Wikipedia 'Three-phase electric power', 'Mathematics of three-phase electric power', 'Millman's theorem', de 'Dreiphasenwechselstrom' | electricity, oscillation, geometry | – |
| 593 | Current makes one side cold (peltier) | Under 10 W of load the plate is at 6 °C with 2 A, at −12 °C with 5.1 A and at 15 °C with 10 A; 10 W of cold cost 7.1 W at 1.8 A and 19.9 W at 6.4 A | Hebei's data sheet of the TEC1-12706, Snyder et al. (NPO-30553; arXiv:1111.5300), PNNL-19259, Wikipedia "Thermoelectric heat pump"; two derived | heat, electricity, energy | – |
| 594 | Trapped electrons (flashmemory) | 110 electrons go through 8 nm of glass in 0.26 ms at 16 V and in the model stay for good without power; 4.5 nm forget after 109 days | Spinelli et al. 2017, US patent 8 163 626, Wikipedia "Multi-level cell", Islamov et al. 2016, Gehring's dissertation; two derived | information, atoms, electricity | – |
| 595 | The head that flies over the disc (harddisk) | 100 MB in one piece take 0.8 s, in a thousand 14.4 s: for each the arm swings and waits half a turn, 14 ms; at 3 nm the head still gets 67 % of the signal, at 10 nm 27 % | H. Wong's measurements of a Samsung HD103SJ (2019), Samsung's data sheet, Ruemmler & Wilkes 1994, US 7,852,581 B2 (Wallace's rule); one derived | information, electricity, technique | – |
| 596 | A seam of liquid steel (welding) | At 200 A a seam goes through 5 mm of steel and stays in place between 4.8 and 6.1 mm/s: faster it stops short, slower it falls out; 2 mm forgive a factor of six, 8 mm only 4 % | Rosenthal's two equations with HY-80's values after Fuerschbach and Eisler 2002; a weld measured by Gurev 1962 (the model 21 % shallower); Wikipedia "Heat-affected zone"; two derived (Nunes and Coan, Blecher and others 2015) | heat, electricity, technique | – |
| 597 | One heart, three views (ecg) | One electric arrow turns with the beat; each pair of electrodes sees its shadow, and two curves give the arrow back, unless cables are swapped (120° for 60°). | the triangle and I + III = II (Malmivuo and Plonsey ch. 15); leads along and across (Klabunde); the direction's formula (Novosel et al. 1999); 80 to 100 ms (Wikipedia 'QRS complex') | life, electricity, geometry | – |
| 598 | The frets move closer (frets) | Each fret takes one part in 17.8 of what is left; pressed, the low string is 15 cents sharp at the octave until the saddle stands 5.4 mm further back, and the old rule of 18 nearly forgives it | Mottola's fret page and compensation calculator, Buckland 2021, Varieschi and Gower 2009; one derived | sound, geometry | – |
| 599 | Many notes without a valve (trumpet) | The lips choose, but only among the tube's own notes: a bare pipe misses all six notes of a fanfare; mouthpiece and bell put the tones on steps of 77.5 Hz from the third on; the melody lacks 6 of 14 notes low down, 2 an octave higher. | Openwind (Inria), measured impedance and bore of the trumpet Besson E.0925; UNSW 'Brass acoustics'; arXiv 2601.01981; Wikipedia 'Natural trumpet', 'End correction' | sound, oscillation | – |
| 600 | Two holes, and the steam sings (kettlewhistle) | Two small holes, one behind the other, and steam sings; more heat, higher tone | Henrywood & Agarwal 2013 (abstract), arXiv 2201.12128, arXiv 2302.08037, NIST steam | sound, flow, oscillation | – |
| 601 | Loud before it boils (kettlesong) | A litre warms up: steam bubbles collapse in the cooler water and roar, loudest well before the boil, then they come up whole and it goes quiet; set power and bubble width, with sound if asked. | Ondrejčák & Lumnitzer 2014 (loudest at 60-70 °C, model 57); Samkhaniani & Stroh 2022; Brennen 1995; Wikipedia 'Nucleate boiling', 'Heat transfer coefficient' | sound, heat, flow | – |
| 602 | The heart in a tube (stethoscope) | The same skin heard through a tube and through open air; press the bell and the lows go. | UNSW 'Acoustic compliance'; Rienstra & Hirschberg (Kirchhoff's damping); arXiv:2403.13401; Wikipedia 'Vibration of a circular membrane'; Nowak & Nowak 2018 | sound, life, technique | – |
| 603 | Hearing the sea floor (echosounder) | A call comes back from 3700 m after 4.95 s; over a trough the walls answer first, and 4810 m sound like 4027 m. | Shalowitz, Int. Hydrographic Review; Simons & Snellen, TU Delft; NOAA; Wikipedia 'Echo sounding', 'Speed of sound' | sound, earth, technique | – |
| 604 | Two notes from one mouth (overtonesing) | The drone stays and a flute-like tune floats above it. | Bergevin et al., eLife 9, e50476 (2020), text and appendix; Wikipedia "Overtone singing", "Tuvan throat singing", "Harmonic series (music)"; University of New South Wales, "Harmonic singing" | sound, oscillation | – |
| 605 | Which note was that? (pitchfinder) | Shift 25 ms of a string against itself until it fits; the first fit that is good enough is the note, the best may be an octave too low. | de Cheveigné and Kawahara 2002, McLeod and Wyvill 2005, Wikipedia 'Piano key frequencies', 'Cent (music)', 'Missing fundamental' | sound, information | – |
| 606 | Singing a glass to pieces (glassbreak) | A tone on a wine glass's own note or beside it, a voice or a loudspeaker, until the rim breaks or the breath ends. | Skeldon, Nadeau, Adams, Am. J. Phys. 66 (1998) 851; Wiederhorn NBSIR 74-485; Wikipedia "Stress intensity factor" | sound, oscillation, energy | «Schwingendes Glas» (in part) |
| 607 | A voice on a thread (cupphone) | A taut cotton thread brings a quiet voice over 30 m at 65 dB where the air brings 15; hold it, or let it hang, and it is silent; pulling harder than 0.7 N makes it worse. | the echo's 37.4 ms over 60.4 m, 0.1 dB a metre, the best pull (Onizuka 1986, doi 10.11639/formersjst.27.1_69); 6.02 dB a doubling (Wikipedia 'Inverse-square law') | sound, oscillation | – |
| 608 | The bang that came by seven times (krakatoa) | A volcano explodes and barometers all over the world twitch, seven times in five days. | Strachey in the Royal Society's report of 1888; Matoza et al., Science 2022; Deutscher Wetterdienst 2022 | sound, earth, space | – |
| 609 | The ruler on the table's edge (rulerbuzz) | Half as far over the edge, four times as fast; with the finger 1 cm behind the edge only 3.7 times, as a ruler in the air and one on the table take turns | the cantilever's tone (Wikipedia; Selfridge et al. 2022), beech (Wood Database); two derived for the finger behind the edge | oscillation, sound | – |
| 610 | How many are calling out there? (drake) | Seven guesses multiplied give 20 or 50 million; drawn from the ranges they could lie in, half of all answers fall below one. | Sandberg, Drexler & Ord 2018 (arXiv:1806.02404, preprint); Wikipedia 'Drake equation', 'Fermi paradox' | space, chance, information | – |
| 611 | The oldest light (cosmicglow) | Let space grow 1089 times and watch the young universe's glow of 2968 K turn from a filament's orange to microwaves of 2.73 K, dark for an eye after 3.1 million years; then lay a black body over the 43 points the satellite COBE measured | Wikipedia "Cosmic microwave background" (411 photons, 380 000 years, 1089), "Chronology of the universe"; Fixsen 2009, arXiv:0911.1955 (2.72548 K); NASA LAMBDA, FIRAS spectrum; Srianand et al. 2008, arXiv:0804.0116 (9.15 K); Loeb 2013, arXiv:1312.0613; Planck 2018 | space, light, heat | – |
| 612 | One, two, four (moonresonance) | While Ganymede goes round once, Europa goes nearly twice and Io nearly four times; the places where they overtake lie opposite one another and stay so. Put Io ahead or make its lap longer: the angle swings in 5.6 years, or slips through; without the moons' pull nothing brings it back | NASA's Jovian Satellite Fact Sheet (1.769138 and 3.551181 days); Paita, Celletti, Pucacco 2018, arXiv:1807.02516 (0.73955° a day); Wikipedia "Orbital resonance" (180°, about 2000 days); Kepler's third law | space, oscillation, angular_momentum | – |
| 613 | Fire where it is fastest (oberth) | Two probes fall round the Earth and fire the same 2.7 km/s: at the lowest point it leaves 8.1 km/s far away, two hours later 5.6, in empty space 2.7; the gas pays the difference | Wikipedia "Oberth effect" (Jupiter: 5 become 22.9 km/s), "Hohmann transfer orbit" (10.93 km/s), "Parabolic trajectory"; Adams and Richardson, NASA 2010; Newton's law stepped | space, energy, momentum | – |
| 614 | A shadow shows the shape (starcover) | Twenty people time how long a star is gone; their times draw the outline of an asteroid no telescope shows as more than a dot, and wrong clocks leave its size alone. | Herald et al. 2020; Ďurech et al. 2011; Buie et al. 2020 (Arrokoth); Dutra et al. 2024 (Diomedes); IOTA's observing primer; Wikipedia 'Cavalieri's principle' | space, geometry, light | – |
| 615 | When is Easter? (easter) | A calendar sheet for any year: the full moon out of the table, the Sunday after it, and where the real moon disagrees. | US Naval Observatory "The Date of Easter"; van Gent's tables after Meeus; Espenak's full moons; Wikipedia "Date of Easter" | information, space | – |
| 616 | A mirror on the Moon (moonmirror) | Of 3·10¹⁷ photons in a flash about one is counted, after 2.57 seconds; one tells the distance to 33 mm, eleven to a centimetre. Widen the beam, change the telescope, take the mirror away: the ground sends back 225 times less | Murphy 2013, arXiv:1309.6294 (2.56 s, one in 25 million, 5·10⁻⁹, 14 and 30 mm); Murphy et al. 2008, arXiv:0710.0890 (3·10¹⁷); Wikipedia "Geometric albedo", "Moon" (0.169) | space, light, geometry | – |
| 617 | Falling through the Earth (gravitytunnel) | Two capsules fall through airless tunnels, one through the middle, one slanting: together in an evenly dense Earth (42.2 min), not in the layered one (38.2 through the middle). | Wikipedia 'Gravity train'; Klotz 2015; Dziewonski & Anderson 1981 | oscillation, earth, space | – |
| 618 | A teaspoon as heavy as a mountain (neutronstar) | Squeeze a sun to the size of a town: a teaspoon of it goes from 7 g to over a billion tonnes, a granite cube of 770 m; at 1.4 suns 1.7 billion. Below 9/8 of the Schwarzschild radius nothing holds it | Wikipedia "Neutron star" (3.7 and 5.9×10¹⁷ kg/m³), "Sun" (1408 kg/m³, 274 m/s²), "Interior Schwarzschild metric"; Miller et al. 2021, arXiv:2105.06979, abstract (12.45 and 12.35 km); the TOV balance stepped | space, atoms, equilibrium | – |
| 619 | Power from the swell (wavepower) | A buoy in a wave turns a generator: brought in step it takes about seven times as much with the same brake, 190 kW instead of 27, at 1.5 m and 8 s. | Khedkar et al., arXiv:2005.06108; Falnes & Kurniawan, R. Soc. Open Sci. 2 (2015) 140305; Stansell & Pizer, arXiv:1112.3494; Kuchly et al., arXiv:2501.04857; Wikipedia "Wave power" | energy, oscillation, earth | – |
| 620 | Higher with every jump (trampoline) | The legs stretch when the mat is deepest: in this model 7 cm then lift the body by 66 cm, and twenty jumps lead from 0.3 to 3.3 m. | Pendrill and Eager 2015 (times), Burke 2015 (180 ms to the deepest point), Wikipedia 'Elastic energy' | energy, oscillation, momentum | – |
| 621 | The heart of the watch (watchbalance) | A wheel and a hair-thin spring tick eight times a second; turn the watch, lay it flat, warm it: seconds a day. | Wikipedia 'Balance wheel'; patents US 10,120,341 B2, US 7,682,068 B2, US 3,041,163 | oscillation, technique, angular_momentum | – |
| 622 | The flag in the wind (flag) | In a light wind a bulge in the sheet stays small, from 3.9 m/s on it grows and the paper flag flaps; a heavier sheet flaps sooner, a massless one never | Shelley et al. 2005 (the threshold), Eloy et al. 2008 (film in a wind tunnel), Raynaud and Mulleners 2026 (paper); two derived | flow, oscillation | – |
| 623 | The vibration that comes back (fpu) | 31 masses should share the energy; after 146 swings the first vibration has 98 % of it back. | LA-1940 (1955); Dauxois, Peyrard, Ruffo 2005; Pace, Campbell 2018 | oscillation, energy, information | – |
| 624 | The wave that does not spread (soliton) | A hump of water runs down a canal and keeps its shape; a tall one passes a low one, and at the meeting the water stands 28 cm high, not 52. | Wikipedia 'Cnoidal wave', 'Korteweg–De Vries equation', 'John Scott Russell', "Burgers' equation"; Hereman, arXiv 1308.5383; Suret et al., arXiv 2304.06541 | flow, oscillation | – |
| 625 | Why after 17 years? (cicadas) | A calendar of a swarm's cycle and a rival's: a prime cycle has no bad start, but on average it is met as often as any other. | Markus, Schulz and Goles 2002; Tanaka et al. 2009; Toivonen and Fromhage 2020; Simon et al. 2022 | life, chance, information | – |
| 626 | The numbers of the elements (moseley) | Leave places empty until every element's X-ray line lies on one straight line: four elements were missing. | Moseley, Phil. Mag. 1913 and 1914; NIST X-ray Transition Energies; CIAAW | atoms, light, information | – |
| 627 | The magnet on the sun (zeeman) | One dark line of iron becomes two or three over a sunspot; a ruler reads the field from their distance, as Hale did in 1908. | Hale 1908; arXiv 2508.09030, 1301.5601, 2106.05084, 1610.10039, astro-ph/9711351; Wikipedia 'Doppler broadening' | atoms, space, light | – |
| 628 | Looking keeps it still (quantumzeno) | A hundred atoms turn slowly from bright to dark; four looks on the way leave 37.5 % dark, 64 only 3.7 %. | Itano, Heinzen, Bollinger, Wineland, Phys. Rev. A 41, 2295 (1990), table I; Itano, arXiv:quant-ph/0612187 | atoms, chance | – |
| 629 | When a gas turns liquid (condensing) | Squeeze 216 argon atoms at 180 K and they only crowd; at 120 K they fall into a drop. | NIST WebBook (argon), Wikipedia 'Van der Waals equation', 'Lennard-Jones potential', 'Maxwell construction' | atoms, heat, chemistry | – |
| 630 | It gets no colder (gasthermometer) | Three gases, three lines, and all point close to −273 °C: the thinner the gas, the closer; with a simple gauge give or take five degrees. | Chappuis' and Regnault's coefficients (Burgess and Le Chatelier 1912), Callendar's correction (Encyclopædia Britannica 1911), Amontons' −240 °C (Wikipedia 'Absolute zero') | heat, atoms, momentum | – |
| 631 | Pencil or diamond (diamond) | The same atoms, once in sheets and once in a net: cut both and count the bonds that break. | Wikipedia 'Allotropes of carbon', 'Diamond cubic', 'Graphite', 'Graphene', Freitas 'Nanomedicine' 9.3.5.3.2, doi:10.1038/ncomms8853 | atoms, chemistry, geometry | – |
| 632 | How fast is air? (gasspeeds) | Two hundred balls start equally fast or one in ten moving, and after 5 to 10 collisions each have Maxwell's spread; nitrogen at 20 °C is at 471 m/s on average, one in 59 at twice, one in 24 000 at three times that; hydrogen at 1755 m/s | Wikipedia "Thermal velocity", "Maxwell–Boltzmann distribution", "Mean free path", "Kinetic theory of gases"; one derived | atoms, heat, chance | – |
| 633 | The ice cube that sinks (heavywater) | It looks like ice, and it goes to the bottom; from 82.5 % heavy water on. | Maitra and Zare, Resonance May 2016; arXiv:1211.1529; Wikipedia 'Heavy water', 'Semiheavy water', 'Deuterium' | atoms, chemistry, equilibrium | – |
| 634 | Nothing, then blue (iodineclock) | Two clear mixtures: nothing for a minute and a half, then dark blue within seconds. | Deoudes 2010 (Montgomery College), Cartwright (Oxford 5.02), Ahmed et al. 1979, Wikipedia 'Iodine clock reaction', 'Arrhenius equation' | chemistry, oscillation | – |
| 635 | Borrowed steam (bakingpowder) | A teaspoon of baking powder gives 0.4 litres of gas; at 85 °C, with steam, more than a litre. | Wikipedia 'Baking powder', 'Molar volume', 'Vapor pressure of water', Foods 12, 946 (2023) | chemistry, heat, flow | – |
| 636 | The trousers that turn blue in the air (indigo) | They come out of the vat yellow and turn green, then blue, while you watch; short dips add up, long ones do not. | Shin, Cho and Yoo 2010; US patents 5 337 586, 11 578 457; Wikipedia 'Indigo dye', 'Vat dye', 'Denim' | chemistry, light | – |
| 637 | Rusting to keep warm (handwarmer) | A bag of iron powder rusts and warms; the visitor sets the air through its cloth, 19.6 h above 40 °C with 2.7 L/h, 16 h but 69 °C with 4, and shuts it airtight to keep the rest. | US patent 5 046 479; Bützer 2003; Science in School 35 (2016); Wikipedia "Iron(III) oxide" | chemistry, heat | – |
| 638 | Foam falls by the clock (beerfoam) | A beer's foam loses half of what is left every 191 s (Erdinger), 116 s (Budvar) or 85 s (Augustiner); the same amount every second misses all three. | Leike, Eur. J. Phys. 23 (2002) 21; Durian and Raghavan, Physics Today 2010; Sauerbrei et al. 2006 (abstract) | chemistry, chance, flow | – |
| 639 | The stain with the dark rim (coffeering) | A drop dries with its edge held fast: half of the coffee is at the rim after 70 % of the time; under a lid with a hole no rim forms. | Deegan et al., Phys. Rev. E 62, 756 (2000); Popov, Phys. Rev. E 71, 036313 (2005); Marín et al., PRL 107, 085502 (2011) | flow, chemistry, geometry | – |
| 640 | Coffee without caffeine (decaf) | A gas almost as dense as a liquid takes the caffeine out, and water picks it out of the gas; all a matter of pressure. | US patents 4,820,537 and 4,260,639; Burgos-Solórzano et al. 2004; Pietsch 2018; NIST WebBook | chemistry, heat, flow | – |
| 641 | One tap and it freezes (supercooling) | Ten tubes at −8 °C stay liquid until a tap; then a tenth is ice at 0 °C. | Heneghan, Wilson and Haymet 2002, Marcolli 2017, Sanz and others 2013, Wikipedia 'Nucleation' | heat, chemistry, atoms | – |
| 642 | Which thread snaps? (whichthread) | Pull slowly and the upper breaks; jerk and the lower does. In this model the border for 500 g on sewing thread is a pull of 0.114 s, a third of the ball's swing. | Shima 2014 (arXiv:1408.6393), Baek 2018 (arXiv:1808.08668), Wikipedia 'Simple harmonic motion' | momentum, equilibrium | – |
| 643 | Backwards over the bar (highjump) | The body bends round the bar: with the centre of mass at 2.32 m it clears 2.31 m, stretched out only 2.20 m. | Nicholson et al., Front. Sports Act. Living (2024); Dapena (2002) | equilibrium, geometry, momentum | – |
| 644 | More balls than hands (juggling) | Two hands, a row of throws: five balls go four times as high as three; 543 crashes. | Beek & Lewbel 1995; Tiemann & Magnusson 1991; Wikipedia 'Siteswap', 'Juggling' | momentum, information, oscillation | – |
| 645 | A hundred drawers (hundredprisoners) | A hundred look for their number, each may open 50 drawers; blind all never succeed, from slip to slip in three rounds of ten; swap two slips and all win. | Curtin and Warshauer, 'The Locker Puzzle' (2006); Mendlovic, arXiv 2407.07190; Wikipedia '100 prisoners problem', 'Random permutation statistics' | chance, information | – |
| 646 | Better, and yet worse (simpson) | One side is ahead with easy cases and with hard ones; put together, the other is, until both get the same mix. | Charig et al. 1986 (abstract), Bickel et al. 1975 (abstract), R `UCBAdmissions`, Wikipedia 'Simpson's paradox', Stanford Encyclopedia of Philosophy | chance, information | – |
| 647 | Six numbers and a lucky one (lottery) | Mark a slip, let it play up to ten thousand years a second and wait for the jackpot. | Swisslos's rules (version 3.6), German Wikipedia "Lotto", Wikipedia "Lottery mathematics", Wang et al. 2016 | chance, information | – |
| 648 | One false among twelve (twelvecoins) | Lay coins on a balance, see what each answer would leave of the 24 cases, find the false one and its kind in three weighings. | MacKay, Information Theory, section 4.1; Wikipedia "Balance puzzle"; Khovanova, arXiv 1310.7268 | information, equilibrium | – |
| 649 | The line never gets straight (clothesline) | A towel of 1 kg on 5 m of line pulled with 100 N sags by 10.7 cm; each halving of the sag doubles the pull, at 2.5 cm it is 50 times the weight. Or a slackline. | OpenStax, College Physics 2e §4.5; Conley 2006; Bergfreunde's table; Dranger 2016; Steeneken et al. 2021 | equilibrium, geometry | – |
| 650 | The sofa round the corner (sofa) | A half disc gets round, a hole in the front lets the sofa be longer, and Gerver's shape has more than twice a square's seat. | Romik, arXiv:1606.08111; Wikipedia 'Moving sofa problem'; MathWorld; Baek, arXiv:2411.19826 | geometry | – |
| 651 | The coast that keeps growing (coastline) | Dividers walk round Britain: 3095 km at a stride of 100 km, 5310 at 10; round a circle the growing stops. | Mandelbrot 1967 (reprint); Wikipedia 'Coastline paradox', 'Fractal dimension', 'Koch snowflake', 'Hexagon'; British Geological Survey; Natural Earth | geometry, earth | – |
| 652 | How the satnav reckons (routefinder) | It spreads like ink or aims at the goal: 263 crossings looked at or 126, the same 11.5 minutes; a hasty guess takes 17 and finds a way of 16. | Dijkstra 1959; Bast et al., arXiv:1504.05140; Wikipedia 'A* search algorithm', 'Dijkstra's algorithm' | information, geometry | – |
| 653 | Proving without telling (zeroknowledge) | A map in three colours, two countries uncovered a round: on 20 borders a bluff survives 20 rounds with 35.8 %, 90 with 1 %, and the notes still say nothing. | Cornell CS 6830 lecture 17 (2011); Green 2014; Wikipedia 'Zero-knowledge proof' | information, chance | – |
| 654 | Left and right, but not up and down (mirrorswap) | You before a mirror, your image, and you again, turning to stand as it does: walk round and the right hand is wrong, go over and the head is; the mirror itself turned round only the nose. Lay it on the floor, set it beside you, or take two in a corner: they do not mirror at all | Wikipedia "Mirror image", "Mirror" (lake), "Reflection (physics)", "Reflection (mathematics)" (det −1), "Non-reversing mirror" (the image turns twice as far); half the angle derived | light, geometry, perception | in part: «Umkehr-Spiegel» |
| 655 | The V behind the ship (shipwake) | Duck or tanker, the V is 39 degrees wide; behind a speedboat at 54 km/h the strongest waves run only 6 degrees beside the way, and one sees a V of 12. | Rabaud and Moisy, arXiv 1304.2653; Darmon, Benzaquen and Raphaël, arXiv 1309.6751; Wikipedia 'Kelvin wake pattern' | flow, geometry, oscillation | – |

- **One start date,** `TWENTYSECOND_SERIES`, the deploy's day; provisional until then.
- **As the twentieth:** ten builders at most, the heavy tests last, independent readers
  in groups of five. Exhibits about the body or about risk stay sober: a model's result
  is told as one, no advice.

## The twenty-third series: three hundred, over all the topics (decided 2026-12-25)

Marcel, 2026-12-25: "Nein, vorher noch eine Serie mit 300 Experimenten anstoßen", then
"300 jetzt zusätzlich": beside the hundred of the twenty-second. Fifteen a topic, no new
topic. The rows were written from memory; the builders rewrite them after reading the sources.

| # | Exhibit (id) | At the exhibit | Checked against | Topic | Model at the museum |
| --- | --- | --- | --- | --- | --- |
| 656 | Full in 30 milliseconds (gasgenerator) | A handful of solid turns into 60 litres of gas before you hit the wheel. | Wikipedia 'Airbag', 'Gas generator' | chemistry, momentum | – |
| 657 | A car on four postcards (tyrepressure) | The whole car stands on four patches as large as a hand. | Wikipedia 'Contact patch', 'Tire' | equilibrium, technique | – |
| 658 | The right gear (bicyclegears) | Each turn of the pedals carries you two metres or eight. | Wikipedia 'Bicycle gearing', 'Cadence (cycling)' | technique, energy, life | – |
| 659 | The fence that only ticks (electricfence) | Thousands of volts, and it only gives a slap: a ten-thousandth of a second. | Wikipedia 'Electric fence' | electricity, life | – |
| 660 | Why cells are small (cellsize) | Through a cell in a millisecond, through a finger in days. | Wikipedia 'Diffusion', 'Surface-area-to-volume ratio' | life, chemistry, geometry | – |
| 661 | A hand through the board (karate) | The hand must be fast at the board, not strong behind it. | Wikipedia 'Breaking (martial arts)', 'Flexural strength' | momentum, equilibrium | – |
| 662 | The hall wraps you in (concerthall) | A reflection after 20 milliseconds helps; after 80 it disturbs. | Wikipedia 'Concert hall', 'Architectural acoustics' | sound, perception | – |
| 663 | The cord winds itself up (bolas) | Three balls on cords fly past, touch a post, and wind round it ever faster. | Wikipedia 'Bolas', 'Angular momentum' | angular_momentum, energy | – |
| 664 | Two states of one ocean (oceancurrent) | Add fresh water slowly, and one day the current stops. | Wikipedia 'Stommel box model', 'Atlantic meridional overturning circulation' | earth, flow, heat | – |
| 665 | The shadow of a four-dimensional cube (tesseract) | A cube's shadow is flat; a hypercube's shadow is a solid, and it turns inside out. | Wikipedia 'Tesseract', 'Four-dimensional space' | geometry, perception | – |
| 666 | The sextant (sextant) | Bring the Sun down to the horizon with a mirror, and you know your latitude. | Wikipedia 'Sextant', 'Celestial navigation' | space, geometry, earth | – |
| 667 | The bump in the data (databump) | Two hundred extra in thousands, and a particle is found. | Wikipedia 'Higgs boson', 'Statistical significance', 'Look-elsewhere effect' | atoms, chance, information | – |
| 668 | How many are there, if one saw five? (taxinumbers) | From five taxi numbers one guesses the size of the fleet. | Wikipedia 'German tank problem' | chance, information | – |
| 669 | Cooking with the Sun (sunoven) | A shiny dish of a metre boils a litre in half an hour. | Wikipedia 'Solar cooker', 'Parabolic reflector' | energy, heat, light | – |
| 670 | The drop on the pane (rainwindow) | A small drop sticks, a large one runs and eats the others. | Wikipedia 'Contact angle', 'Wetting' | flow, equilibrium | – |
| 671 | The stripe across the screen (rollingshutter) | Film a screen with a phone, and dark bars roll through it. | Wikipedia 'Rolling shutter', 'Flicker (screen)' | information, perception, light | – |
| 672 | The jacket does not warm (downjacket) | A jacket keeps an ice cream cold just as well. | Wikipedia 'Down feather', 'Clo', 'Thermal insulation' | heat, life | – |
| 673 | The green flash (greenflash) | For a second the setting Sun's last edge is green. | Wikipedia 'Green flash', 'Atmospheric refraction' | light, earth | – |
| 674 | Two indicators in step (blinkers) | Two cars blink, apart, together, apart again. | Wikipedia 'Beat (acoustics)', 'Vernier scale' | oscillation, perception | – |
| 675 | The missing piece one hears anyway (missingpiece) | Cut out a syllable and cough over it: the word is whole. | Wikipedia 'Phonemic restoration effect', 'Auditory scene analysis' | perception, sound, information | – |
| 676 | Floats or sinks (plasticsort) | A tub of water sorts plastic: the cap floats, the bottle sinks. | Wikipedia 'Plastic recycling', 'Density' | chemistry, flow | – |
| 677 | The peg and the shallow line (tentpeg) | The flatter the line, the harder it pulls at the peg. | Wikipedia 'Guy-wire', 'Tent peg' | equilibrium, technique | – |
| 678 | Braking without a skid (stutterbrake) | A locked wheel slides farther and cannot steer. | Wikipedia 'Anti-lock braking system', 'Slip ratio' | technique, momentum | – |
| 679 | The speedometer on a bike (bikecomputer) | A magnet passes the fork, and the counter clicks. | Wikipedia 'Cyclocomputer', 'Reed switch' | electricity, technique | – |
| 680 | Two metres in every cell (dnathread) | The thread in one cell is two metres long and holds as much as a CD. | Wikipedia 'DNA', 'Human genome' | life, information | – |
| 681 | The suitcase on the belt (conveyor) | Drop a suitcase on a moving belt: half the motor's work turns to heat, whatever the friction. | Wikipedia 'Conveyor belt', 'Kinetic friction' | momentum, energy | – |
| 682 | Elephants talk in the bass (elephantcall) | At night the call carries four times as far as at noon. | Wikipedia 'Infrasound', 'Elephant communication' | sound, life, earth | – |
| 683 | Leaning out of the bend (leanoff) | A motorcyclist's knee is at the ground, and the bike leans less for it. | Wikipedia 'Bicycle and motorcycle dynamics', 'Lean angle' | angular_momentum, geometry | – |
| 684 | The slope after the rain (landslide) | The same slope stands in summer and slides in a wet week. | Wikipedia 'Slope stability', 'Landslide' | earth, equilibrium | – |
| 685 | Which solids fill space? (spacefill) | Cubes do, tetrahedra leave a crack of seven degrees. | Wikipedia 'Honeycomb (geometry)', 'Weaire–Phelan structure' | geometry, chemistry | – |
| 686 | A star writes what it is made of (starspectrum) | Dark lines in its rainbow name the gases. | Wikipedia 'Stellar classification', 'Fraunhofer lines' | space, light, atoms | – |
| 687 | Current without a voltage (squid) | A gap a few atoms wide, and the current flows on with no push. | Wikipedia 'Josephson effect', 'SQUID' | atoms, electricity | – |
| 688 | What is this game worth? (stpetersburg) | On average you win endlessly much, and nobody pays 20 francs for it. | Wikipedia 'St. Petersburg paradox' | chance | – |
| 689 | The lift lifts itself (liftweight) | Going up empty, the lift gives power back. | Wikipedia 'Elevator', 'Counterweight' | energy, equilibrium | – |
| 690 | The boat driven by soap (soapboat) | A drop of soap at the stern, and the paper boat shoots off. | Wikipedia 'Marangoni effect', 'Surface tension' | flow, chemistry, momentum | – |
| 691 | Who likes what you like (recommender) | From five films rated it guesses the sixth. | Wikipedia 'Collaborative filtering', 'Recommender system' | information, chance | – |
| 692 | The rail without a gap (longrail) | A kilometre of rail wants to grow by half a metre in summer, and may not. | Wikipedia 'Thermal expansion', 'Continuous welded rail' | heat, technique | – |
| 693 | The rainbow on the CD (cdrainbow) | Hold a disc to a lamp: its track is a ruler for light. | Wikipedia 'Diffraction grating', 'Compact Disc' | light, information | – |
| 694 | The wave comes back upside down (ropewave) | Flick a rope tied to a wall: the hump returns as a dip. | Wikipedia 'Reflection phase change', 'Wave equation' | oscillation, sound | – |
| 695 | Writing that shows when warmed (invisibleink) | Lemon juice dries clear, and browns before the paper does. | Wikipedia 'Invisible ink' | chemistry, information | – |
| 696 | Among giants (ebbinghaus) | The same disc looks smaller among large ones. | Wikipedia 'Ebbinghaus illusion' | perception | – |
| 697 | The can on its edge (canedge) | Tip a half-full can onto its edge, and it stays there. | Wikipedia 'Center of mass', 'Mechanical equilibrium' | equilibrium, chance | – |
| 698 | The gears that know eclipses (antikythera) | Two thousand years ago somebody built the sky from bronze wheels. | Wikipedia 'Antikythera mechanism', 'Metonic cycle' | technique, information, space | – |
| 699 | Twelve volts make a spark (ignition) | Break the current through a coil, and it leaps across the gap. | Wikipedia 'Ignition coil', 'Inductor' | electricity, energy | – |
| 700 | The bird takes the curved way (migrationbird) | The straight line on the map is not the shortest way to Africa. | Wikipedia 'Bird migration', 'Great-circle navigation', 'Magnetoreception' | life, earth, information | – |
| 701 | How to get about with nothing to push on (spacethrow) | Throw a tool away in space, and you drift off the other way. | Wikipedia 'Momentum', 'Simplified Aid For EVA Rescue' | momentum, space | – |
| 702 | The third tone (thirdtone) | Two flutes play, and one hears a third that nobody plays. | Wikipedia 'Combination tone' | sound, perception | – |
| 703 | Round the wall on a motorbike (wallrider) | Fast enough, a rider circles an upright wall and does not slide down. | Wikipedia 'Wall of death', 'Friction' | angular_momentum, equilibrium | – |
| 704 | The wind pushes the water sideways (upwelling) | A wind along the coast brings up cold water from below. | Wikipedia 'Ekman transport', 'Upwelling' | earth, flow | – |
| 705 | The golden ratio, measured (goldenratio) | In the pentagram each line cuts the other in the same way; in the Parthenon it depends where you lay the tape. | Wikipedia 'Golden ratio' | geometry, information | – |
| 706 | A day 40 minutes longer (marsday) | After five weeks the rover's driver works at night. | Wikipedia 'Timekeeping on Mars' | space, information | – |
| 707 | Glasses that darken by themselves (photochrom) | In the sun they darken in a minute, and better in the cold. | Wikipedia 'Photochromic lens', 'Photochromism' | chemistry, light | – |
| 708 | Testing without touching (bombtest) | In a quarter of the tries one knows the thing is there, though no light met it. | Wikipedia 'Elitzur–Vaidman bomb tester', 'Mach–Zehnder interferometer' | atoms, light, information | – |
| 709 | Random points draw a triangle (chaosgame) | Always go half way to a corner drawn by lot, and a lace appears. | Wikipedia 'Chaos game', 'Sierpiński triangle' | chance, geometry | – |
| 710 | More than half goes into the river (coolingtower) | No power station turns all its heat into electricity, and it never can. | Wikipedia 'Carnot's theorem', 'Cooling tower', 'Thermal efficiency' | energy, heat | – |
| 711 | The ball drops into the court (topspin) | Hit with topspin, a hard shot still lands in. | Wikipedia 'Topspin', 'Magnus effect' | flow, momentum, angular_momentum | – |
| 712 | The message in pieces (packets) | Every piece finds its own way, and lost ones are asked for again. | Wikipedia 'Packet switching', 'Transmission Control Protocol' | information, chance | – |
| 713 | The fridge without a motor (flamefridge) | A gas flame at the back makes cold inside. | Wikipedia 'Absorption refrigerator' | heat, energy | – |
| 714 | The Sun is already gone (sunsetlate) | When it touches the sea, it is really below the horizon already. | Wikipedia 'Atmospheric refraction', 'Sunset' | light, earth, space | – |
| 715 | The chimney with the spiral (chimneyspiral) | A spiral of sheet metal keeps a chimney from swinging. | Wikipedia 'Vortex-induced vibration', 'Strouhal number', 'Helical strake' | oscillation, technique | – |
| 716 | The bridge on slanting cables (cablestay) | Each cable carries its piece of road and presses the deck against the pylon. | Wikipedia 'Cable-stayed bridge' | equilibrium, technique | – |
| 717 | The flush that stops itself (flush) | A siphon starts by itself, empties the bowl, and stops. | Wikipedia 'Flush toilet', 'Ballcock', 'Siphon' | technique, flow | – |
| 718 | The dot runs on (overshootdot) | The dot vanishes, and you place it too far ahead. | Wikipedia 'Representational momentum' | perception, information | – |
| 719 | The chimney catches the smoke (smokefilter) | Switch it on, and the black smoke stops. | Wikipedia 'Electrostatic precipitator' | electricity, chemistry | – |
| 720 | The bird that stands still (hummingbird) | To hang in the air a hummingbird drinks its own weight in a day. | Wikipedia 'Hummingbird', 'Hovering' | life, flow, energy | – |
| 721 | The flea draws the bow (fleajump) | A flea leaves the ground faster than any muscle can pull. | Wikipedia 'Flea', 'Resilin', 'Power amplification' | momentum, life, energy | – |
| 722 | How the vocal folds flutter (vocalfolds) | Blow between two sheets of paper: they come together. | Wikipedia 'Vocal cords', 'Phonation' | sound, life, flow | – |
| 723 | The nose finds one in a billion (faintsmell) | A few billionths of a gram spoil a bottle of wine. | Wikipedia 'Odor detection threshold', 'Cork taint', '2,4,6-Trichloroanisole' | chemistry, perception | – |
| 724 | The pole goes for a walk (chandler) | The pole wanders round a circle of some metres in about fourteen months. | Wikipedia 'Chandler wobble', 'Polar motion' | angular_momentum, space, energy | – |
| 725 | The smog that needs the Sun (smog) | At noon there is most ozone, and in the park more than in the street. | Wikipedia 'Tropospheric ozone', 'Leighton relationship' | earth, chemistry, light | – |
| 726 | Folded, and open in one pull (origami) | Pull two corners, and the whole map lies open. | Wikipedia 'Miura fold', 'Origami' | geometry, space | – |
| 727 | The stars that were too faint (expandingspace) | The far explosions were dimmer than allowed, and so space speeds up. | Wikipedia 'Accelerating expansion of the universe', 'Type Ia supernova' | space, light, information | – |
| 728 | How does one count atoms? (countatoms) | A perfect ball of silicon, a kilogram of it, and every atom counted. | Wikipedia 'Avogadro constant', 'Alternative approaches to redefining the kilogram' | atoms, chance, chemistry | – |
| 729 | Six handshakes round the world (smallworld) | A few long links, and everyone is near. | Wikipedia 'Small-world network', 'Watts–Strogatz model', 'Six degrees of separation' | chance, information | – |
| 730 | Power from ebb and flood (tidalpower) | Shut the gate at high water, wait three hours, and open. | Wikipedia 'Tidal power', 'Rance Tidal Power Station' | energy, earth, flow | – |
| 731 | Hovering between up and down (submarine) | A submarine that sinks a little gets heavier, and sinks on. | Wikipedia 'Submarine', 'Neutral buoyancy' | equilibrium, flow | – |
| 732 | Oil calms the waves (oilwave) | A spoonful of oil, and half a pond lies still. | Wikipedia 'Storm oil', 'Marangoni effect' | flow, chemistry, oscillation | – |
| 733 | The computer that plays by dice (randomplayer) | It plays a thousand random games in its head, and picks what won most. | Wikipedia 'Monte Carlo tree search' | information, chance | – |
| 734 | A solid from a thousand layers (layerprint) | A thread of plastic draws the thing slice by slice. | Wikipedia 'Fused filament fabrication', '3D printing' | technique, geometry, information | – |
| 735 | Does hot water freeze faster? (mpemba) | One experiment says yes, the next says no. | Wikipedia 'Mpemba effect' | heat, chance | – |
| 736 | Cooler than the air, in full sun (coolroof) | A special white roof stays below the air's temperature at noon. | Wikipedia 'Passive daytime radiative cooling' | light, heat | – |
| 737 | The wave in the stadium (stadiumwave) | One stands up when the neighbour does, and a wave runs at twelve metres a second. | Wikipedia 'Mexican wave', 'Excitable medium' | oscillation, life | – |
| 738 | Water is heaviest at four degrees (fourdegrees) | Cooled below four degrees, water swells again. | Wikipedia 'Properties of water', 'Ice' | chemistry, heat | – |
| 739 | How long must an aerial be? (antenna) | Radio needs a metre and a half, the phone five centimetres. | Wikipedia 'Dipole antenna', 'Antenna (radio)' | electricity, light | – |
| 740 | The runner on the water (waterstrider) | A water strider's six feet could carry fifteen of them. | Wikipedia 'Gerridae', 'Surface tension' | life, equilibrium, flow | – |
| 741 | The hailstone and the dent (hailstone) | Twice as wide, the hailstone hits with some sixteen times the energy. | Wikipedia 'Hail', 'Terminal velocity' | momentum, earth | – |
| 742 | Plucked in the middle (pluckpoint) | Pluck in the middle, and every second overtone is missing. | Wikipedia 'String harmonic', 'Plucked string' | sound, oscillation | – |
| 743 | The dots that vanish when all else turns (vanishingdots) | Yellow dots stand there all the time, and one stops seeing them. | Wikipedia 'Motion-induced blindness' | perception | – |
| 744 | Heavier than on Earth (centrifuge) | What takes a day to settle in a glass takes minutes in a spinning tube. | Wikipedia 'Centrifuge', 'Relative centrifugal force', 'Sedimentation' | angular_momentum, life | – |
| 745 | The Earth as a snowball (snowball) | A little dimmer Sun, and the ice does not stop at the poles. | Wikipedia 'Snowball Earth', 'Ice–albedo feedback' | earth, heat, space | – |
| 746 | The fastest way is curved (fastestslide) | race has the ramps; here you draw your own track against the best one. | Wikipedia 'Brachistochrone curve' | geometry, energy, momentum | – |
| 747 | The Sun on the scales (weighsun) | A year and a distance are enough to weigh a star. | Wikipedia 'Kepler's laws of planetary motion', 'Solar mass' | space, geometry | – |
| 748 | The wall against the slope (retainingwall) | Wet soil pushes twice as hard as dry soil. | Wikipedia 'Retaining wall', 'Lateral earth pressure' | equilibrium, earth | – |
| 749 | The track bends (curvedtrack) | Left or right, tight or wide: the track gives away charge and speed. | Wikipedia 'Bubble chamber', 'Cloud chamber', 'Lorentz force' | atoms, momentum | – |
| 750 | How many children until a girl? (firstgirl) | Every family stops at the first girl, and still there are as many boys. | Wikipedia 'Boy or girl paradox', 'Optional stopping' | chance, life | – |
| 751 | The detour over hydrogen (hydrogenstore) | Of three kilowatt-hours one comes back. | Wikipedia 'Hydrogen economy', 'Power-to-gas' | energy, chemistry | – |
| 752 | Honey coils itself up (honeycoil) | A thread of honey piles up in neat turns, faster from higher. | Wikipedia 'Liquid rope coiling' | flow, oscillation | – |
| 753 | Twelve points are enough (fingerprint) | Where lines end and fork is enough to tell a finger from a million. | Wikipedia 'Fingerprint', 'Minutiae', 'False acceptance rate' | information, chance | – |
| 754 | The combination lock (numberlock) | Four wheels, ten thousand ways, and a wrench on the bolt tells more. | Wikipedia 'Combination lock' | technique, information | – |
| 755 | When a gas will light (gaslimits) | Too little gas does not burn, and too much does not either. | Wikipedia 'Flammability limit', 'Odorizer' | chemistry, technique | – |
| 756 | The balloon sticks to the wall (clingballoon) | Rub it on your hair, and it stays up for minutes. | Wikipedia 'Static electricity', 'Electrostatic induction' | electricity, equilibrium | – |
| 757 | The winter on a low flame (hibernate) | The marmot's heart beats five times a minute, and its fat lasts till April. | Wikipedia 'Hibernation', 'Marmot', 'Torpor' | life, heat, energy | – |
| 758 | One ball in, a much faster one out (gaussgun) | A slow steel ball hits a magnet, and the last ball shoots off. | Wikipedia 'Gauss rifle (magnetic linear accelerator)', 'Newton's cradle' | momentum, energy, electricity | – |
| 759 | Twice as heavy, six decibels quieter (heavywall) | A small gap undoes a thick wall. | Wikipedia 'Sound transmission loss', 'Mass law' | sound, technique | – |
| 760 | The can gets cold (spraycan) | Spray for ten seconds, and there is frost on the can. | Wikipedia 'Aerosol spray dispenser', 'Evaporative cooling' | heat, chemistry | – |
| 761 | The ring round the Sun (halo) | Hexagons of ice bend light by at least 22 degrees. | Wikipedia '22° halo', 'Sun dog', 'Minimum deviation' | light, earth, geometry | – |
| 762 | Weighing without weight (weighinorbit) | In orbit scales show nothing, and a swinging chair tells the kilos. | Wikipedia 'Body mass measurement device', 'Simple harmonic motion' | oscillation, space | – |
| 763 | Why the knot holds (knothold) | The harder one pulls, the harder the knot grips itself. | Wikipedia 'Knot', 'Capstan equation', 'Hitch (knot)' | equilibrium, geometry | – |
| 764 | Sailing with cylinders (flettner) | Two turning drums push a ship ahead in a side wind. | Wikipedia 'Rotor ship', 'Magnus effect', 'Flettner rotor' | angular_momentum, flow | – |
| 765 | The ground that never thaws (permafrost) | Each summer only the top metre thaws, and below it is ice for good. | Wikipedia 'Permafrost', 'Active layer', 'Stefan problem' | earth, heat | – |
| 766 | Corners minus edges plus faces (eulersolid) | Cut and glue the solid as you like: the answer stays two. | Wikipedia 'Euler characteristic', 'Truncated icosahedron', 'Platonic solid' | geometry, information | – |
| 767 | The firefly beside the lighthouse (hiddenplanet) | A planet is a billion times fainter than its star. | Wikipedia 'Coronagraph', 'Methods of detecting exoplanets' | space, light | – |
| 768 | The mug that changes colour (magicmug) | Pour in hot tea, and the black mug shows a picture. | Wikipedia 'Thermochromism', 'Leuco dye' | chemistry, light, heat | – |
| 769 | One tune turns into two (splittune) | Play it faster, and it splits into a high and a low line. | Wikipedia 'Auditory stream segregation', 'Auditory scene analysis' | perception, sound | – |
| 770 | Rolling, not sliding (ballbearing) | The balls go round at not quite half the wheel's speed. | Wikipedia 'Ball bearing', 'Rolling-element bearing' | technique, angular_momentum, geometry | – |
| 771 | Why copper conducts and glass does not (bandgap) | Bring atoms together, and their levels spread to bands. | Wikipedia 'Electronic band structure', 'Band gap' | atoms, electricity, light | – |
| 772 | Your friends have more friends (friendsfriends) | It is true for most people, and not because of you. | Wikipedia 'Friendship paradox' | chance, information, life | – |
| 773 | A pellet like a ton of coal (uraniumpellet) | A thimble of uranium holds as much heat as a truck of coal. | Wikipedia 'Uranium dioxide', 'Burnup', 'Energy density' | energy, atoms | – |
| 774 | Water climbs by itself (papertowel) | In a hair-thin tube water climbs a metre, in paper it crawls ever slower. | Wikipedia 'Capillary action', 'Jurin's law', 'Washburn's equation' | flow, life | – |
| 775 | The chain nobody forges (blockchain) | Change an old entry, and every later link breaks. | Wikipedia 'Blockchain', 'Proof of work' | information | – |
| 776 | From to-and-fro to forwards (rectifier) | Four one-way valves turn alternating into direct current. | Wikipedia 'Rectifier', 'Diode bridge', 'Switched-mode power supply' | electricity, technique | – |
| 777 | Protected without a jab (herdimmunity) | With measles 95 in 100 are needed, with flu far fewer. | Wikipedia 'Herd immunity', 'Basic reproduction number' | life, chance, information | – |
| 778 | Twice 50 is not once 100 (headon) | Two equal cars head on at 50 each: each fares as against a wall at 50. | Wikipedia 'Head-on collision', 'Inelastic collision', 'Delta-v (physics)' | momentum, chance | – |
| 779 | The fence sings back (picketfence) | Clap by a picket fence, and a note comes back. | Wikipedia 'Acoustic diffraction', 'Reflection (physics)' | sound, geometry | – |
| 780 | A shelf that does not tip (drawers) | Pull out two full drawers, and the chest falls forward. | Wikipedia 'Center of mass', 'Furniture tip-over' | equilibrium, geometry | – |
| 781 | The city gives its heat back at night (warmcity) | At midnight the town centre is degrees warmer than the field. | Wikipedia 'Urban heat island' | heat, earth | – |
| 782 | The shadow with a halo (glory) | From the plane one sees one's shadow on the cloud, ringed in colour. | Wikipedia 'Glory (optical phenomenon)', 'Corona (optical phenomenon)' | light, earth | – |
| 783 | The door that shuts gently (doorcloser) | Too little oil slams it, too much takes for ever. | Wikipedia 'Door closer', 'Damping' | oscillation, technique | – |
| 784 | The fire that melts iron (thermite) | Aluminium takes the oxygen from rust, and white-hot iron runs out. | Wikipedia 'Thermite', 'Exothermic welding' | chemistry, heat, energy | – |
| 785 | The discus flies farther against the wind (discusthrow) | A headwind carries the discus some metres farther. | Wikipedia 'Discus throw', 'Lift (force)' | angular_momentum, flow | – |
| 786 | Three degrees warmer every hundred metres (warmrock) | A kilometre down a tunnel, one works at 40 degrees. | Wikipedia 'Geothermal gradient', 'Gotthard Base Tunnel' | earth, heat, energy | – |
| 787 | The island with an endless shore (kochisland) | Each step adds a third to the edge, and it still fits on a stamp. | Wikipedia 'Koch snowflake', 'Fractal dimension', 'L-system' | geometry, information | – |
| 788 | Saturn's ring is thinner than paper (saturnrings) | To scale, a ring as wide as a town would be thinner than a sheet. | Wikipedia 'Rings of Saturn' | space, momentum, geometry | – |
| 789 | Stand on the right, walk on the left? (escalator) | When it is full, more get up if nobody walks. | Wikipedia 'Escalator', 'Escalator etiquette' | technique, energy, chance | – |
| 790 | The start and the end stay (wordlist) | Of fifteen words the middle ones go first. | Wikipedia 'Serial-position effect' | perception, information | – |
| 791 | Hydrogen's whisper (hydrogenline) | Once in ten million years an atom sends this wave, and the sky is full of it. | Wikipedia 'Hydrogen line' | atoms, space | – |
| 792 | The best schools are small, and the worst too (smallvillages) | Small groups swing more, by chance alone. | Wikipedia 'Funnel plot', 'Law of large numbers' | chance, information | – |
| 793 | Up the Eiffel Tower for a bar of chocolate (stairclimb) | All those stairs burn off little more than a row of chocolate. | Wikipedia 'Muscle efficiency', 'Work (physics)' | energy, life | – |
| 794 | The kite finds its angle (kitefly) | Let out line, and it climbs; pull it in fast, and it climbs too. | Wikipedia 'Kite', 'Aerodynamics' | flow, equilibrium | – |
| 795 | Nine numbers find every edge (edgedetect) | Slide a small grid of numbers over a picture: it blurs, sharpens or draws outlines. | Wikipedia 'Kernel (image processing)', 'Edge detection' | information, light, perception | – |
| 796 | The treasure in the sand (metaldetector) | A coin answers later than a ring-pull, and the device hears it. | Wikipedia 'Metal detector', 'Eddy current' | electricity, technique | – |
| 797 | The trap counts to two (flytrap) | Touch one hair: nothing. Touch it again within 20 seconds: shut. | Wikipedia 'Venus flytrap', 'Snap-buckling' | life, information, equilibrium | – |
| 798 | Why nobody jumps at 45 degrees (longjump) | Long jumpers leave the board at about 20 degrees. | Wikipedia 'Long jump', 'Projectile motion' | momentum, geometry | – |
| 799 | Your ears pop (earpop) | A few hundred metres up, and everything sounds muffled. | Wikipedia 'Eustachian tube', 'Barotrauma' | sound, life, earth | – |
| 800 | Two books, inseparable (phonebooks) | Leaf two phone books into each other, and two cars cannot pull them apart. | Wikipedia 'Self-amplification of friction in interleaved books', 'Friction' | equilibrium, momentum | – |
| 801 | The dough rises (dough) | Yeast gives the gas, and gluten keeps it in. | Wikipedia 'Leavening agent', 'Gluten', 'Baker's yeast' | chemistry, life, heat | – |
| 802 | The banked curve (bankedcurve) | At one speed a car takes the slope without any grip at all, even on ice. | Wikipedia 'Banked turn', 'Cant (road/rail)' | angular_momentum, equilibrium | – |
| 803 | The column that stays up (ashcloud) | The ash cloud rises 30 kilometres, or collapses and races downhill. | Wikipedia 'Eruption column', 'Plinian eruption' | earth, flow, heat | – |
| 804 | Ball, cone, cylinder (archimedes) | The cone fills the cylinder three times, and with the ball it fills it once. | Wikipedia 'On the Sphere and Cylinder', 'Cavalieri's principle' | geometry | – |
| 805 | Steam is worse than water (steamburn) | A gram of steam gives off five times what boiling water would down to ice-cold. | Wikipedia 'Enthalpy of vaporization', 'Milk frother' | heat, chemistry | – |
| 806 | The spy hole in the door (doorviewer) | From inside one sees the whole hallway; from outside nothing. | Wikipedia 'Peephole', 'Fisheye lens' | light, geometry | – |
| 807 | The waves overtake their group (groupwave) | Watch one crest: it is born at the back, runs through, and dies at the front. | Wikipedia 'Group velocity', 'Dispersion (water waves)' | oscillation, flow | – |
| 808 | The telescope looks into the past (lookback) | The Moon as it was a second ago, Andromeda before there were people. | Wikipedia 'Light-year', 'Observable universe' | space, atoms | – |
| 809 | Three knobs hold the course (autopilot) | Too eager, and it swings; too timid, and it never gets there. | Wikipedia 'PID controller', 'Cruise control' | technique, equilibrium, oscillation | – |
| 810 | The ball of sparks (fireworks) | Every star flies equally fast, so the burst is round. | Wikipedia 'Fireworks', 'Pyrotechnic star' | chemistry, light, momentum | – |
| 811 | The screw is a ramp (screwthread) | Finger-tight, a screw presses with the weight of a person, and does not turn back. | Wikipedia 'Screw thread', 'Screw (simple machine)' | equilibrium, technique | – |
| 812 | Charging without a plug (wirelesscharge) | Shift the phone two centimetres, and half the power is gone. | Wikipedia 'Inductive charging', 'Resonant inductive coupling' | electricity, technique | – |
| 813 | Sugar after a meal (sugarcurve) | Two hours after lunch the blood is back where it was. | Wikipedia 'Blood sugar regulation', 'Minimal model (glucose)' | life, equilibrium | – |
| 814 | Falling from the tenth floor (mousefall) | After a few floors a mouse falls no faster; a horse still does. | Wikipedia 'On Being the Right Size', 'Terminal velocity' | momentum, chance, energy | – |
| 815 | Far thunder only rumbles (distantthunder) | Close by it cracks, far off only the bass is left. | Wikipedia 'Acoustic attenuation', 'Foghorn' | sound, earth | – |
| 816 | Every nucleus signs its name (gammaspec) | From the energies one tells granite from bananas. | Wikipedia 'Gamma spectroscopy' | atoms, information | – |
| 817 | A thousand for eight million (polling) | A thousand people tell almost as much about a country as about a town. | Wikipedia 'Margin of error', 'Opinion poll', 'The Literary Digest' | chance, information | – |
| 818 | A kilo of petrol, forty kilos of battery (batterycar) | For the same range the battery weighs as much as five people. | Wikipedia 'Energy density', 'Electric vehicle battery' | energy, chemistry | – |
| 819 | The leaf that washes itself (lotus) | Drops roll off like marbles and take the dirt along. | Wikipedia 'Lotus effect', 'Ultrahydrophobicity' | flow, life, chemistry | – |
| 820 | I know your number (binarycards) | Say on which cards your number stands, and it is found at once. | Wikipedia 'Binary number' | information | – |
| 821 | The first number pulls (firstnumber) | Shown a high number first, people guess higher. | Wikipedia 'Anchoring effect' | perception, chance | – |
| 822 | The arm reckons backwards (robotarm) | To reach a point the robot asks: which angles take me there? | Wikipedia 'Inverse kinematics', 'Robotic arm' | technique, geometry, information | – |
| 823 | Two on the ice, one circle (deathspiral) | He stands, she sweeps round him just above the ice. | Wikipedia 'Death spiral (figure skating)', 'Center of mass' | angular_momentum, equilibrium | – |
| 824 | The hundred-year flood (hundredflood) | In a house's thirty years the chance is one in four. | Wikipedia 'Return period', '100-year flood' | earth, chance | – |
| 825 | One line, a whole universe (mandelbrot) | z squared plus c, again and again: stay or fly off? | Wikipedia 'Mandelbrot set', 'Julia set' | geometry, information | – |
| 826 | Half full is not half as bright (halfmoon) | The half moon gives not a half but a tenth of the full moon's light. | Wikipedia 'Opposition surge', 'Moonlight' | space, light | – |
| 827 | Egg white turns to snow (eggwhite) | One drop of yolk, and it will not stand. | Wikipedia 'Egg white', 'Meringue', 'Foam' | chemistry, life | – |
| 828 | The bicycle pump gets hot (bicyclepump) | Pump hard, and the valve end is too hot to touch. | Wikipedia 'Adiabatic process', 'Bicycle pump' | heat, energy | – |
| 829 | A hole makes a picture (pinhole) | Under a tree every sunspot is a picture of the Sun. | Wikipedia 'Pinhole camera', 'Camera obscura' | light, geometry | – |
| 830 | The butterfly's wing (butterflyeffect) | Two paths a thousandth apart, and soon nothing alike. | Wikipedia 'Lorenz system', 'Butterfly effect' | oscillation, earth, chance | – |
| 831 | The mountain pulls the plumb line (plumbline) | Beside a mountain a plumb line hangs a hair's breadth askew, and that weighed the Earth. | Wikipedia 'Schiehallion experiment', 'Vertical deflection' | equilibrium, earth | – |
| 832 | The coiled cable reel (cablereel) | Unrolled it takes 3500 watts, rolled up only 1000. | Wikipedia 'Extension cord', 'Joule heating' | electricity, heat | – |
| 833 | The plant knows which way is down (upwardstem) | Lay the pot on its side, and by evening the stem points up again. | Wikipedia 'Gravitropism', 'Clinostat' | life, equilibrium | – |
| 834 | Why one strikes and does not press (hammernail) | A swung hammer pushes with the weight of a car, for a thousandth of a second. | Wikipedia 'Hammer', 'Impact (mechanics)' | momentum, technique | – |
| 835 | The lever in the ear (earbones) | Three tiny bones make the sound's push twenty times stronger. | Wikipedia 'Ossicles', 'Middle ear', 'Impedance matching' | sound, life | – |
| 836 | Milking atoms (atommilk) | Every morning the clinic draws fresh atoms from older ones. | Wikipedia 'Technetium-99m generator', 'Transient equilibrium' | atoms, chance | – |
| 837 | The second player wins (threeflips) | Name any three heads or tails, and I name three that come first. | Wikipedia 'Penney's game' | chance, information | – |
| 838 | Bright on little power (lumens) | The old bulb is a heater that glows a little. | Wikipedia 'Luminous efficacy', 'Incandescent light bulb' | energy, light, perception | – |
| 839 | The jet breaks into drops (tapbeads) | A thin stream from the tap turns into beads a hand below. | Wikipedia 'Plateau–Rayleigh instability' | flow, oscillation | – |
| 840 | King minus man plus woman (wordvectors) | Words become points, and meaning becomes a direction. | Wikipedia 'Word embedding', 'Distributional semantics' | information | – |
| 841 | The long spanner (boltstretch) | A pipe on the spanner, and the bolt turns, or snaps. | Wikipedia 'Torque wrench', 'Bolted joint', 'Preload' | technique, equilibrium | – |
| 842 | Sour keeps it fresh (sauerkraut) | Salt and time, and cabbage lasts the winter without a fridge. | Wikipedia 'Sauerkraut', 'Lactic acid fermentation' | chemistry, life | – |
| 843 | Two things at once (twotasks) | Do both, and each takes longer; the switch costs a fifth of a second. | Wikipedia 'Task switching (psychology)', 'Human multitasking' | perception, information | – |
| 844 | The vacuum cleaner without a bag (dustcyclone) | Air whirls down a cone, and the dust is thrown to the wall. | Wikipedia 'Cyclonic separation' | angular_momentum, flow | – |
| 845 | The river sorts its stones (riverstones) | Boulders in the gorge, gravel in the valley, mud in the sea. | Wikipedia 'Hjulström curve', 'Shields formula', 'Sediment transport' | earth, flow | – |
| 846 | What ruler and compass cannot do (rulercompass) | One can halve any angle, and not cut every one in three. | Wikipedia 'Angle trisection', 'Straightedge and compass construction', 'Neusis construction' | geometry, information | – |
| 847 | Blue stars are the hot ones (starcolour) | Red on the tap means hot, in the sky it means cooler. | Wikipedia 'Color index', 'Hertzsprung–Russell diagram' | space, light, heat | – |
| 848 | The iceberg turns over (turnedice) | A tall block of ice floats lying down; a flat one stays flat. | Wikipedia 'Metacentric height', 'Iceberg' | equilibrium, flow | – |
| 849 | Hot in front, cold behind (bonfire) | At a bonfire the face burns, and the back freezes. | Wikipedia 'Thermal radiation', 'View factor' | heat, light | – |
| 850 | Glasses without a glare (noglare) | A layer a ten-thousandth of a millimetre thick, and the reflection is gone. | Wikipedia 'Anti-reflective coating' | light, technique | – |
| 851 | The creaking door (creakingdoor) | Pull slowly, and it jerks; pull fast, and it glides. | Wikipedia 'Stick–slip phenomenon', 'Burridge–Knopoff model' | oscillation, earth | – |
| 852 | The shock from the door handle (doorhandle) | The spark has ten thousand volts and is harmless. | Wikipedia 'Electrostatic discharge', 'Triboelectric effect' | electricity, technique | – |
| 853 | 180 litres a day (kidney) | The kidneys filter all the blood's water many times a day, and give back almost all. | Wikipedia 'Renal function', 'Kidney dialysis', 'Clearance (pharmacology)' | life, chemistry, flow | – |
| 854 | The horse and the cart (horsecart) | The cart pulls back just as hard, and still they set off. | Wikipedia 'Newton's laws of motion', 'Reaction (physics)' | momentum, equilibrium | – |
| 855 | Faster, without the chipmunk (speedyvoice) | At double speed the voice stays a voice. | Wikipedia 'Audio time stretching and pitch scaling' | sound, information | – |
| 856 | The green copper roof (patina) | Brown for years, then green, and then hardly anything more. | Wikipedia 'Patina', 'Copper', 'Verdigris' | chemistry, electricity | – |
| 857 | The machine that writes (writingdoll) | A stack of cams moves a hand, and it writes your name. | Wikipedia 'Jaquet-Droz automata', 'Cam' | technique, information | – |
| 858 | Fast though frozen (fermisea) | At absolute zero the electrons in copper still race at 1500 kilometres a second. | Wikipedia 'Fermi energy', 'Pauli exclusion principle' | atoms, heat | – |
| 859 | Chance comes in clumps (poissonrain) | Three accidents in one week and none in the next is just what chance does. | Wikipedia 'Poisson distribution', 'Clustering illusion' | chance | – |
| 860 | The light that never goes out (standbypower) | One watt all year long is nearly nine kilowatt-hours. | Wikipedia 'Standby power', 'Kilowatt-hour' | energy, electricity | – |
| 861 | The pillar before the exit (exitcrowd) | Everyone hurries, and it takes longer. | Wikipedia 'Crowd dynamics', 'Social force model' | flow, information, chance | – |
| 862 | Spam or not? (spamfilter) | Each word tips the scale a little, and the sum decides. | Wikipedia 'Naive Bayes spam filtering' | information, chance | – |
| 863 | The wheelbarrow carries half (wheelbarrow) | Move the load towards the wheel, and it gets lighter. | Wikipedia 'Lever', 'Wheelbarrow' | equilibrium, technique | – |
| 864 | The diabolo stays level (diabolo) | Pull on one stick only, and the spool on the string turns instead of tipping. | Wikipedia 'Diabolo', 'Precession' | angular_momentum, technique | – |
| 865 | Sweden is still rising (risingland) | The ice has been gone for 10,000 years, and the land still comes up a centimetre a year. | Wikipedia 'Post-glacial rebound' | earth, equilibrium | – |
| 866 | The shortest network (shortestnet) | Four towns, and the shortest roads cross where no town is. | Wikipedia 'Steiner tree problem' | geometry, information | – |
| 867 | One jump, and you are gone (jumpoff) | On a small asteroid a jump is for ever. | Wikipedia 'Escape velocity' | space, energy | – |
| 868 | How long is a minute? (oneminute) | Press when you think a minute is over. | Wikipedia 'Time perception', 'Scalar expectancy' | perception, information | – |
| 869 | The string of lights with a gap (lightstring) | One lamp fails and all go out, or none does. | Wikipedia 'Series and parallel circuits', 'Holiday lighting' | electricity, technique | – |
| 870 | The fish and its bubble of gas (fishbladder) | Dragged up fast, a fish swells and cannot get back down. | Wikipedia 'Swim bladder', 'Boyle's law' | life, equilibrium, flow | – |
| 871 | The rower pushes the boat back (rowingboat) | Between strokes the boat goes fastest, while nobody pulls. | Wikipedia 'Rowing (sport)', 'Drag (physics)' | momentum, flow | – |
| 872 | A thousand clap in time (applause) | Applause falls into step all by itself, and out again. | Wikipedia 'Synchronization', 'Applause' | sound, chance | – |
| 873 | The drop that defies the hammer (glasstear) | Hammer its head, and nothing happens; snip its tail, and it is dust. | Wikipedia 'Prince Rupert's drop', 'Tempered glass' | chemistry, equilibrium | – |
| 874 | Ninety degrees, and no burn (sauna) | Air at 90 degrees is bearable; water at 60 is not. | Wikipedia 'Sauna', 'Heat transfer coefficient' | heat, life | – |
| 875 | Where the bubble turns black (bubblecolours) | Just before it bursts, the bubble's top goes black. | Wikipedia 'Soap bubble', 'Thin-film interference', 'Newton black film' | light, chemistry, flow | – |
| 876 | The load hangs still (craneload) | Move, wait half a swing, move again: the load does not swing at all. | Wikipedia 'Overhead crane', 'Input shaping' | oscillation, technique | – |
| 877 | The lift does not fall (liftsafety) | Cut the rope, and two wedges bite the rails. | Wikipedia 'Elevator', 'Elisha Otis', 'Wedge' | technique, equilibrium | – |
| 878 | An atom as large as a speck (giantatom) | Lift the electron high enough, and the atom is a thousand times larger. | Wikipedia 'Rydberg atom' | atoms, space, light | – |
| 879 | Everyone gets the wrong present (wrongpresent) | Whether ten or ten thousand guests: one chance in three that nobody draws their own. | Wikipedia 'Derangement' | chance | – |
| 880 | Steel on steel rolls on (rollingtyre) | Let go at 50, a train rolls for kilometres, a car for some hundred metres. | Wikipedia 'Rolling resistance' | energy, technique | – |
| 881 | The wedge splits (wedge) | A thin wedge pushes sideways far harder than the blow comes down. | Wikipedia 'Wedge', 'Splitting maul' | equilibrium, technique | – |
| 882 | Better much air, slowly (propeller) | With four times the disc the same thrust costs half the power. | Wikipedia 'Propeller', 'Momentum theory', 'Disk loading' | flow, momentum | – |
| 883 | The last digit keeps watch (checkdigit) | Mistype one digit of an account number, and the till knows. | Wikipedia 'Check digit', 'Luhn algorithm', 'International Bank Account Number' | information | – |
| 884 | The hoop that comes back (backspinhoop) | Throw a hoop forwards with backspin: it slides away, stops and rolls home. | Wikipedia 'Rolling', 'Sliding (motion)' | angular_momentum, momentum | – |
| 885 | Where the sea's salt comes from (seasalt) | Rivers bring four billion tonnes a year, and the sea does not get saltier. | Wikipedia 'Salinity', 'Residence time', 'Age of Earth' | earth, chemistry | – |
| 886 | Why A4 has such odd measures (papersize) | Halve it, and it keeps its shape. | Wikipedia 'ISO 216', 'Paper size', 'Exponential growth' | geometry | – |
| 887 | Round the Moon and home by itself (freereturn) | Apollo 13 came back without an engine worth the name. | Wikipedia 'Free-return trajectory', 'Apollo 13' | space, momentum | – |
| 888 | Sand that turns to liquid (glassmaking) | Add soda, and sand melts at hundreds of degrees less. | Wikipedia 'Glass', 'Soda–lime glass', 'Viscosity' | chemistry, heat | – |
| 889 | Steps that turn into music (numbersound) | A handful of resistors turns numbers into sound. | Wikipedia 'Digital-to-analog converter', 'Resistor ladder' | electricity, information, sound | – |
| 890 | The web catches without bouncing (spidersilk) | A fly at full speed stops within a few centimetres and is not thrown back. | Wikipedia 'Spider silk', 'Spider web' | life, equilibrium, energy | – |
| 891 | The drop jumps back (dropjet) | A drop falls into the milk, and a jet throws one up again. | Wikipedia 'Worthington jet', 'Splash (fluid mechanics)' | momentum, energy | – |
| 892 | One pipe, one tone, a hundred colours (didgeridoo) | One note for minutes, and the mouth paints on it. | Wikipedia 'Didgeridoo', 'Circular breathing' | sound, life | – |
| 893 | One colour, two colours (greystrip) | A grey strip looks green on red and red on green. | Wikipedia 'Contrast effect', 'Chubb illusion' | perception, light | – |
| 894 | The room felt out with light (lidar) | A pulse out and back in a hundred millionth of a second gives fifteen metres. | Wikipedia 'Lidar', 'Simultaneous localization and mapping' | technique, light, information | – |
| 895 | The buttress holds the cathedral (buttress) | The vault pushes the walls apart, and a stone arm pushes back. | Wikipedia 'Flying buttress', 'Line of thrust' | equilibrium, technique | – |
| 896 | The lid on the pot (potlid) | Without a lid the pot needs several times the power just to keep boiling. | Wikipedia 'Evaporation', 'Energy conservation' | heat, energy | – |
| 897 | What no light microscope sees (microscopelimit) | Two points closer than half a wave run into one, however good the lens. | Wikipedia 'Diffraction-limited system', 'Airy disk' | light, life | – |
| 898 | Half as fast as it is pushed (faradaywaves) | Shake a dish up and down, and the ripples swing half as fast. | Wikipedia 'Faraday wave', 'Parametric oscillator' | oscillation, energy | – |
| 899 | Mass that is not in the parts (protonmass) | Three quarks weigh one hundredth of the proton they make. | Wikipedia 'Proton', 'Quantum chromodynamics binding energy' | atoms, energy | – |
| 900 | How full does the street get? (randomparking) | Parked at random, a street is full at three quarters. | Wikipedia 'Random sequential adsorption', 'Rényi's parking constant' | chance, geometry | – |
| 901 | The crane that stores power (blocktower) | A 35-tonne block raised 100 metres stores about as much as two hot baths need. | Wikipedia 'Gravity battery' | energy, technique | – |
| 902 | In the slipstream (slipstream) | Behind another rider one saves a third of the push. | Wikipedia 'Drafting (aerodynamics)' | flow, technique | – |
| 903 | Eight rules, a pattern without end (eightrules) | Rule 30 looks like chance, rule 90 like lace. | Wikipedia 'Elementary cellular automaton', 'Rule 30' | information, chance | – |
| 904 | The thread from two liquids (nylonrope) | Where two clear liquids touch, a thread can be drawn, metre after metre. | Wikipedia 'Nylon 66', 'Interfacial polymerization' | chemistry, technique | – |
| 905 | The swing ride does not ask your weight (chairoplane) | A child and a grown-up hang at the same angle. | Wikipedia 'Conical pendulum', 'Swing ride' | angular_momentum, equilibrium | – |
| 906 | The line in the sky (contrail) | One plane draws a line, the next none, at the same height. | Wikipedia 'Contrail', 'Schmidt–Appleman criterion' | earth, heat, chemistry | – |
| 907 | Whose field is this? (voronoi) | Everyone gets what lies nearest, and a giraffe appears. | Wikipedia 'Voronoi diagram', 'Lloyd's algorithm', '1854 Broad Street cholera outbreak' | geometry, life, information | – |
| 908 | Ninety percent fuel (rocketequation) | To add a little speed one must also carry the fuel for the fuel. | Wikipedia 'Tsiolkovsky rocket equation' | space, momentum, energy | – |
| 909 | Switching a magnet off (magnetswitch) | Turn a knob, and the strong magnet lets go, with no current at all. | Wikipedia 'Magnetic switchable device', 'Magnetic circuit' | electricity, technique | – |
| 910 | The calendar in the wood (treerings) | Overlap old beams with living trees, and the years run back 12,000. | Wikipedia 'Dendrochronology' | life, earth, information | – |
| 911 | The squid is a rocket (squidjet) | One squeeze, and the squid is several body lengths away. | Wikipedia 'Squid', 'Jet propulsion' | momentum, life | – |
| 912 | The string nobody plucks (pianoanswers) | Sing into a piano with the pedal down, and it answers. | Wikipedia 'Sympathetic resonance', 'Sympathetic string' | sound, oscillation | – |
| 913 | The joint that jerks (cardanjoint) | Turn one shaft evenly, and the bent one runs fast and slow twice a turn. | Wikipedia 'Universal joint', 'Constant-velocity joint' | technique, geometry, angular_momentum | – |
| 914 | A ton of stone on water (granitefountain) | A child turns a granite ball that weighs more than a car. | Wikipedia 'Kugel fountain', 'Fluid bearing' | equilibrium, flow, angular_momentum | – |
| 915 | The brown crust (crust) | Boiled meat stays grey; at 140 degrees it turns brown and smells. | Wikipedia 'Maillard reaction', 'Arrhenius equation' | chemistry, heat | – |
| 916 | One reads whole words (wholewords) | A letter in a word is seen better than the letter alone. | Wikipedia 'Word superiority effect', 'Transposed letter effect' | perception, information | – |
| 917 | The roast goes on cooking (roast) | Out of the oven, the middle gets hotter for another quarter of an hour. | Wikipedia 'Thermal diffusivity', 'Resting (cooking)' | heat, life | – |
| 918 | Light under the ocean (glassfibre) | After 100 kilometres one hundredth of the light is left, and that is plenty. | Wikipedia 'Optical fiber', 'Submarine communications cable' | light, information | – |
| 919 | The road to chaos (perioddoubling) | Turn one knob: one beat, two, four, eight, then none. | Wikipedia 'Logistic map', 'Bifurcation diagram', 'Feigenbaum constants' | oscillation, chance | – |
| 920 | One gram of antimatter (antimatter) | Half a gram meets half a gram, and a city has power for days. | Wikipedia 'Annihilation', 'Antimatter' | atoms, energy, space | – |
| 921 | Rock, paper, scissors against you (rockpaper) | Play thirty rounds, and the computer starts to win. | Wikipedia 'Rock paper scissors', 'Markov chain' | chance, information, life | – |
| 922 | A person runs like a light bulb (candlepower) | Sitting still you use about as much power as an old light bulb. | Wikipedia 'Basal metabolic rate', 'Human power' | energy, life | – |
| 923 | The standing wave in the river (riverwave) | A surfer rides a wave that does not move. | Wikipedia 'River surfing', 'Hydraulic jump', 'Froude number' | flow, earth | – |
| 924 | The fingerprint of a text (hashing) | Change one letter, and half of all bits flip. | Wikipedia 'Cryptographic hash function', 'Avalanche effect' | information | – |
| 925 | The hit that turns (airhockeyspin) | Hit a puck off-centre: it flies just as fast, and spins as well. | Wikipedia 'Impulse (physics)', 'Center of percussion' | angular_momentum, momentum | – |
| 926 | Why clouds are flat below (cloudform) | The base of the cloud is where the air has cooled to its dew point. | Wikipedia 'Lifted condensation level', 'Cumulus cloud' | earth, heat | – |
| 927 | Two squares fill a third (pythagoras) | Tip the wheel, and the water of the two small boxes just fills the big one. | Wikipedia 'Pythagorean theorem' | geometry | – |
| 928 | The arm is a traffic jam (galaxyspiral) | The stars pass through the spiral arm, and the arm stays. | Wikipedia 'Density wave theory', 'Spiral galaxy' | space, angular_momentum, flow | – |
| 929 | The magnet with a switch (electromagnet) | Current on, and a car hangs; current off, and it falls. | Wikipedia 'Electromagnet', 'Magnetic circuit' | electricity, technique | – |
| 930 | Who can give blood to whom (bloodtype) | Two parents with A and B can have a child with none of either. | Wikipedia 'ABO blood group system', 'Hardy–Weinberg principle' | life, chance | – |
| 931 | The shot starts at the shoulder (shotput) | From two metres up the best angle is below 45 degrees, and lower still for a real arm. | Wikipedia 'Shot put', 'Projectile motion' | momentum, geometry | – |
| 932 | The crack before the shot (gunshot) | A supersonic bullet cracks first, and the gun is heard later. | Wikipedia 'Supersonic speed', 'Gunfire locator' | sound, earth, momentum | – |
| 933 | The zip (zipper) | A slider bends the rows open just enough for one tooth at a time. | Wikipedia 'Zipper' | technique, geometry | – |
| 934 | Why the hare does not sink in (snowshoe) | A stiletto heel presses harder than an elephant. | Wikipedia 'Snowshoe', 'Ground pressure' | equilibrium, life | – |
| 935 | The egg without a shell (vinegaregg) | A day in vinegar, and the egg is soft as rubber, and bigger. | Wikipedia 'Eggshell', 'Calcium carbonate' | chemistry, life | – |
| 936 | The giant at the end of the corridor (corridor) | Two equal figures, and the far one looks huge. | Wikipedia 'Ponzo illusion', 'Size constancy' | perception, geometry | – |
| 937 | The glass cracks (crackedglass) | Boiling water cracks a thick glass sooner than a thin one. | Wikipedia 'Thermal shock', 'Borosilicate glass' | heat, technique | – |
| 938 | Blue without a dye (morpho) | Wet the wing and it turns green; grind it and it is brown. | Wikipedia 'Morpho', 'Structural coloration' | light, life | – |
| 939 | The Brazil nut comes to the top (brazilnut) | Shake the muesli, and the big nuts are on top. | Wikipedia 'Granular convection' | oscillation, chance, momentum | – |
| 940 | Why the ruby is red (ruby) | One atom in a hundred swapped, and a clear stone turns red. | Wikipedia 'Ruby', 'Crystal field theory', 'Emerald' | atoms, light, chemistry | – |
| 941 | Counting fish without catching them all (capturefish) | Mark a hundred, catch a hundred again: ten marked means a thousand. | Wikipedia 'Mark and recapture' | chance, life | – |
| 942 | The revolving door keeps the heat (revolvingdoor) | An open swing door lets a whole room of warm air out. | Wikipedia 'Revolving door', 'Stack effect' | energy, heat, flow | – |
| 943 | The thread in the pipe tears (inkthread) | The ink runs as a straight thread, a little faster and it is torn to a cloud. | Wikipedia 'Reynolds number', 'Laminar flow', 'Pipe flow' | flow, energy | – |
| 944 | Four words beat eight characters (password) | Each extra word multiplies the thief's work by thousands. | Wikipedia 'Password strength', 'Diceware' | information, chance | – |
| 945 | The Catherine wheel (firewheel) | Two small rockets on a rim spin a wheel until the air holds it. | Wikipedia 'Catherine wheel (firework)', 'Torque' | angular_momentum, momentum, energy | – |
| 946 | North was once in the south (polereversal) | The compass has turned round hundreds of times, and the seabed kept count. | Wikipedia 'Geomagnetic reversal', 'Rikitake dynamo', 'Vine–Matthews–Morley hypothesis' | earth, electricity, chance | – |
| 947 | The shape of the tooth (gearshape) | Peg teeth rattle; curved teeth pass the turning on evenly. | Wikipedia 'Involute gear' | geometry, technique | – |
| 948 | How often does one hit us? (impactodds) | Every day dust by the ton, every century a Tunguska, every hundred million years the end of an age. | Wikipedia 'Impact event', 'Tunguska event' | space, chance | – |
| 949 | The lights go out across a country (blackout) | One line drops out, and the next takes its load, until nothing is left. | Wikipedia 'Cascading failure', 'Power outage' | electricity, chance | – |
| 950 | The skin as a screen (camouflage) | A cuttlefish changes its pattern in under a second. | Wikipedia 'Chromatophore', 'Cuttlefish' | life, light, information | – |
| 951 | The ball in the moving train (movingtrain) | Dropped from the mast, the ball lands at its foot, not behind. | Wikipedia 'Galilean invariance', 'Galileo's ship' | momentum, space | – |
| 952 | The bird sings in two voices (birdduet) | One bird, two tones at once that belong to no chord. | Wikipedia 'Syrinx (bird anatomy)', 'Bird vocalization' | sound, life | – |
| 953 | Pins that are music (musicbox) | A drum full of pins plucks a comb, and the tune comes round. | Wikipedia 'Music box' | technique, sound | – |
| 954 | Three kinds of lever (levers) | Scissors, nutcracker, tweezers: what one gains in force it pays in way. | Wikipedia 'Lever', 'Mechanical advantage' | equilibrium, life | – |
| 955 | One litre becomes seven hundred (liquidnitrogen) | Liquid nitrogen poured on a table boils away without wetting it. | Wikipedia 'Liquid nitrogen' | chemistry, heat | – |

- **One start date,** `TWENTYTHIRD_SERIES`, the deploy's day; provisional until then.
- **As the ones before:** in three parts of a hundred, ten builders at most, the heavy tests last, independent readers
  in groups of five. Exhibits about the body or about risk stay sober: a model's result
  is told as one, no advice.

## Areas not yet touched, for the next series (noted 2026-12-21)

Asked "Sind noch Themenbereiche gar nicht angetastet?", the thirteen topics
turned out even (21 each, 23 with the twelfth), but whole fields of the
museum's list (as fetched on 2026-12-17) are barely touched: biology and life
(117 of its exhibits; here only through the senses), the earth, weather and
climate (33 and 16), the sky (orbits, seasons, the moon's phases), chemistry
(16), atoms and quanta (9 and 2), information and logic (informatics 10, logic
22, puzzles 10), mechanisms and technique (102). Marcel: "So weiterbauen. Für
die nächsten Serien vormerken, dann erst einmal nur Biologie bspw. Oder die
anderen Bereiche um besser und gleichmäßiger aufgestellt zu sein." So the
twelfth series stays as planned; the thirteenth (same branch, decided the same
day) opens three topics, 8 + 6 + 6 (above); a later one could go on with
biology first (the predator and its prey, an epidemic, growth that levels
off, the heartbeat, the nerve's impulse, ants finding the shorter way, why an
elephant is not built like a mouse), the others after it. A new topic stands
on its own exhibits rather than squeezing them into the thirteen. The
experiment of the week takes such a topic's exhibits at once, the topic never
shown being the least shown (`weekly.ts`).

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
