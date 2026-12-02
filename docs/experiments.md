# The exhibits

Staunlabor is a site of hands-on exhibits, computed: each page lets the reader
play the visitor in a simulation of the exhibit, then shows the computation
behind what they felt, every number from the engine, `domain/experiments/`,
and asserted in `tests/unit/test_experiments.py`. Most exhibits are inspired
by ones at the Swiss Science Center Technorama in Winterthur: 34 of the first
35, all but the slow LC circuit, a classroom classic Marcel asked for
(2026-11-15) and its page says so. From the third series on an exhibit names
the museum only where it shows one like it, which each section below says:
the standing string and the square wheels do, and the light in the water jet,
the stroboscope, moiré and the Faraday cage share the idea in part, so 36 of
the 65 clearly and 40 with those (counted 2026-12-02). The first eight,
which Marcel played with there, were first built from 2026-11-07 as the
"Experiments" area of an engineering app, Kurvenschmiede, and moved here on
2026-11-13 (`docs/plan.md`). The overview credits the museum in one line
("most exhibits are inspired by exhibits at the Swiss Science Center
Technorama, Winterthur"; "most" since the LC circuit, Marcel's word of
2026-11-15), with no logo and no photo: every drawing and text is the site's
own.

This document says what each exhibit is, how it is modelled, what checking the
models found before the engine was written, and what is left to build.

## The page

Every exhibit gets one page in one shape:

1. **At the exhibit** — a drawing of the setup and what the visitor does, all
   of it shown. From 2026-11-19 (the review of the coil's page) only its first
   paragraph stood open and the rest behind "More about the exhibit"; on
   2026-11-23 the fold went again (Marcel: "ein bisschen sinnlos"): every
   exhibit's text is two or three short paragraphs, at most some 600
   characters, so the fold hid a sentence or two and cost a click.
2. **Try it** — the exhibit's twin, played with a mouse or a finger.
3. **What happens** — the derivation step by step, KaTeX, the engine's numbers.
4. **The sweet spot** — the one insight that explains the trick, as a chart.
5. **Change the exhibit** — sliders for its size, mass, voltage and so on.
6. **Further** — the lessons it stands on, in the differential-equations
   course under `/basics` (`docs/course.md`; at kurvenschmiede.app until
   2026-11-20); at the foot, back to every exhibit, on to the next one in
   the list's order, and to a random one.

**The random exhibit** (from 2026-12-01, the fourth series; Marcel: "Bei
steigender Zahl an Exponaten wäre auch eine Zufallstaste … sinnvoll"): a
button, "Zufälliges Exponat", where a visitor looks for the next exhibit,
not a bar of its own: at an exhibit page's foot, first in the header's search
while its field is empty, beside the topic chips (within the chosen topic) and
under the front page's six cards. Each is a link to `/random`
(`random-exhibit.ts`, `random-page.tsx`), which draws on arrival and goes on
in place of itself, so "open in a new tab" works and the back button skips
it. It never leads to the exhibit the visitor comes from (`?from=`), keeps to
a topic asked (`?topic=`), and shows none twice before all have been shown,
counting every exhibit page opened in the tab, by any way in. That list lives
in the tab's memory only, nothing in the browser's storage. A bottom bar on a
phone was ruled out: the first screen is measured to the pixel, and an
exhibit page has two bars at the top already.

Under the title a bar names the parts, held under the site's header while
the page scrolls and marking the part being read (Marcel, 2026-11-24): Try
it, What happens, How it is computed (not on the chair, which does not
move), The trick, Check it yourself. It is the kit's `PageContents
variant="bar"` (0.66, built from this site's first one). Its entries are the
parts' own headings; a jump to one adds no entry to the browser's history,
and the mark is worked out in the browser alone, so nothing of it leaves
the page.

The prose reads at 75 characters a line at most (a paragraph across a wide
screen ran to some 250); the figures, charts and equations keep the page's
full width. The frame (`exhibit-frame.tsx`) owns all of this, so every page
has it.

On a wide screen (`2xl`, 1536 px and up) the controls stand in a column
beside the views, and the two are capped as one group at the views' own width
and centred (`SIDE.cap` in `stage.ts`, 2026-11-19). Before that, the views
stood centred in all the width the column left them, with the column at the far
edge: at 1920 px the sliders stood 400 to 620 px from the drawing on twenty
pages. `stage.test.ts` holds every page's cap to its views' width. No drawing
is taller than 60 % of the screen (`STAGE`), and only `stage.ts` spells that
share: eight drawings had written `max-h-[60dvh]` themselves and would have
kept it when the share changed, so they take `STAGE.wide` and `stage.test.ts`
fails on a `60dvh` anywhere else (2026-11-22). The frame they stand in is
`VIEW_FRAME`, one string for the 35 drawings that repeated it. The gravity well and the water
parabola, whose views fill the row, are capped the way the sphere's are.

**How it is computed** (Marcel, 2026-11-07: "are these differential
equations?"). Each exhibit that moves has a section between what happens and
the trick that writes its whole model as one system and says how it is solved:
the coil's three coupled equations (position, speed, current — `k(x)` in both
the mechanics and the circuit) and the sphere's six (the ball centre's position
and velocity), stepped by classical Runge–Kutta every 0.2 and 1 ms, the same
steps in the browser; the platform's one, `dL/dt = −τ_f`, solved exactly. Each
links to the course's lessons it stands on (first and second order,
numerics), under `/basics`.

**No formula stands alone** (Marcel, 2026-11-07: "if there are equations
involved, are they also explained?"). Every one is an `Equation` block
(`features/experiments/equation.tsx`): the formula, one sentence saying what it
means in words, and a legend of every symbol in it with its meaning and unit.

## The overview

The front page, `/`, is the overview. It was a grid of eight cards until
2026-11-12, when Marcel asked for it to be redone now that there were "schon
einige Experimente". Since 2026-11-19 the first screen is the experiment of
the day's alone (Marcel: "Das erste was ein neuer Nutzer auf staunlabor.app
sieht soll das Experiment des Tages sein und nicht überladen werden"); since
2026-11-20 it is the experiment of the **week** (Marcel: "Stelle auf
Experiment of the week um"), and since the
same day it is the "stage" Marcel chose of three drafts (a design canvas with
an exhibition, a stage and a lab overview, each for a desktop and a phone):
"Das zweite und passe es so an, dass das Experiment der Woche ganz zu sehen
ist". The header stays at the top and holds the name, the three ways in
(**Exponate** `/exhibits`, **Grundlagen** `/basics`, **Über** `/about`), the
kit's `GlobalSearch` over the exhibits (Ctrl K), the language and the theme
(`features/site/site-layout.tsx`); every page sits in a column of at most 1160 px
(`page-shell.ts`). Top to bottom (`overview-page.tsx`):

* **The headline** across the page, "Erst *spielen*, dann *rechnen*."
  (`experiments.overview.claim`, the two verbs in Fraunces italic), and one
  line under it, what the site is (`experiments.overview.lead`, cut on
  2026-11-20 to "Exponate wie im Science Center – zum Ausprobieren und
  Nachrechnen.": the old one was "zu lang und nicht relevant für das
  Experiment", Marcel). It replaced the week's question as the page's `h1`.
* **The experiment of the week on a stage**, under the headline, as an
  exhibit stands in a museum with its label under it: the drawing, playing, in
  a box at most 52 rem wide whatever the window (Marcel: the picture should
  stop growing with the screen), and under it the week, Monday to Sunday
  ("23.–29. Nov."), the exhibit's name, the question to guess at (Fraunces,
  24 px; the 36 px question in the middle of the screen "sieht schlecht aus"),
  and the two ways on: into the exhibit, and to the page of all exhibits.
  The whole stage fits the first screen (Marcel: "so, dass das Experiment der
  Woche ganz zu sehen ist"): the drawing's height is the window's less what
  stands above it and the caption below it, between 180 and 400 px, and no
  more than half the stage's width (16 : 10 on a phone). Measured on
  2026-11-20 the stage ends at 779 px of 900, 754 of 768, 675 of 844 and
  653 of 667 (1440, 1366, 390 and 375 px wide). On a phone the drawing stands
  above the question (Marcel, 2026-11-20, of three orders shown: "Bild über
  Frage beim Handy"). The summary and the text at the exhibit,
  which stood beside the drawing before, are the card's and the page's.
* **The site in figures**, a band across the window (Marcel: "Wo ist die
  bottom line mit den key facts zur Seite?"): the built exhibits, their
  topics, the equations the pages write out (`facts.ts`, held to a count of
  the pages' sources by `facts.test.ts`), the exhibits an admin has checked
  (the server's answer; it replaced the sentence "n of 35 are checked"), and
  the languages, in the kit's `StatTile`s; under them "0 Cookies · 0 Tracking
  · kein Konto nötig · frei und quelloffen".
* **Exponate**, a part of its own (Marcel: "nicht alle Exponate gleich sofort
  … sondern nur eine Auswahl"): six drawn at random, new on every visit and
  kept while the page is open (`sampled` in `exhibits.ts`; Marcel,
  2026-11-22: "random sechs Exponate", after the six "newest" had been the
  list's six oldest), the same cards as the list,
  and the way to all of them.
* **Grundlagen**, likewise, under them (Marcel: "Genauso wie die Grundlagen
  unten drunter"): the lessons the exhibits build on (all three an exhibit
  can name, `CourseLesson`), and the way to the course, which moved in from
  Kurvenschmiede (`docs/course.md`).

**The page of every exhibit**, `/exhibits` (`exhibits-page.tsx`; Marcel:
"es soll doch weiterhin eine separate Seite mit allen Exponaten geben"):
filtered by topic chips (`TOPICS` in `exhibits.ts`: an exhibit is about one or
two — momentum, angular momentum, energy, oscillation, equilibrium, geometry,
flow, heat, sound, electricity (induction until 2026-12-01; `?topic=induction`
still filters), chance — the Galton board's, from 2026-11-23 —, light,
perception; a chip shows once an exhibit has its topic), the filter in the address (`?topic=flow`), with
"n of 35 tried on this device" and a "Forget" once one was tried (before,
"0 of 35" read as homework). Each card (`exhibit-cards.tsx`), the whole of
which opens the exhibit (its title is the link, stretched over it), shows its
drawing, its summary, its topics, a tick once tried, "This week" on the
week's, and "Builds on:" with links to the course's lessons, small and grey,
for the technically minded. The drawing is the live preview, held still and
playing while the card is pointed at or has the focus, fitted to one height
(`fitted-preview.tsx`); not the link-preview picture, since it draws in the
reader's language and appearance and its code is about 5 kB a page against
20–80 kB a picture.

The list grows as the reader scrolls (Marcel: "beim Scrollen mit Transition
unten anheften, auch eine Art von Virtualisierung, die wichtig ist, wenn es
mehr werden"): nine cards, then nine more each time its end comes within
480 px, each new card rising into place. A card off screen is skipped by the
browser's layout and paint (`content-visibility: auto`), and its drawing is
not mounted until it comes within 200 px (`exhibit-preview.tsx`), so the
page costs what is on the screen. How far a list grew is remembered per
filter for the tab, so the way back from an exhibit lands where it was.

**Back where one clicked.** Every way in is a page (Marcel: back with the
mouse's side button should return to where one was before the click), and
`app/scroll-memory.ts` does what the browser's own memory cannot for a
single-page site: it keeps each history entry's position and, on the way
back, scrolls there once the page is tall enough again (trying for a
second), and starts every new page at its top. Measured on 2026-11-20 in
Chromium: clicked at 800 px, back at 800 px; at 1100, back at 1100. A new
page fades in (`page-in`), a reader whose system asks for less motion sees
no fade, no rising card, no smooth scroll and no playing preview: on
2026-11-20 that was the reason Marcel saw no transition at all, his
Windows' animation effects being off. A link to the list's old place,
`/#all-exhibits`, goes on to `/exhibits`.

**The pick: random, with a memory** (`weekly.ts`; Marcel chose it over a fixed
rotation and over an admin's choice). Since 2026-11-20 it is **one exhibit a
week**, Monday to Sunday (Marcel: "Stelle auf Experiment of the week um");
from 2026-11-12 it was one a day, drawn by the same rule. The weeks from the
epoch on (`WEEKLY_EPOCH`, 2026-11-23, fixed once it ships, since moving it
would change the week's exhibit under the readers) are cut into rounds of one week per
exhibit, so every exhibit has its turn before any has a second. A round is
drawn week by week, by a generator seeded with the round's number (moving the
epoch moves only the dates), from the exhibits whose last turn is at least
half a round back: a shuffle alone guards only its own round, and the first
week drawn that way, still a day each, showed the chair on a Friday and again
on the Sunday. Among those, Marcel's **bonus and malus** ("dass es
unwahrscheinlicher wird, dass gleiche Experimente aufeinander folgen") lean
the draw (`WEEKLY_WEIGHTS`): half the weight for an exhibit about a topic last
week's was about, a quarter for one that came right after last week's in the
round before. Until 2026-11-23 a bonus added a quarter per week waited beyond
the spacing (see below for why it went). Those
are the halved maluses (Marcel, 2026-11-15: "Tagesminus sollte weniger
zählen"); the first eight were drawn with a quarter and a tenth. Measured over
400 rounds of all 35, with the bonus (a plain shuffle in brackets): repeated pairs 0.45 a
round (1.20), repeated triples 0.013 (0.023), neighbours sharing a topic 17.4
weeks in a hundred (24.7), a wait of more than a round and two weeks 35.7 % of
turns (36.6 %). With eleven exhibits about energy, ten about oscillation and
eight about angular momentum, the stronger maluses held a topic back on most
turns. With the first eight, over 2000 rounds against a plain shuffle, the
first maluses cut pairs of the round before repeated in order from 0.9 a round
to 0.27, triples from 0.12 to 0.01, neighbours about one topic from 14.5 in a
hundred to 7.9. A stricter first version — six apart, a full point of bonus
each — turned out a rotation in disguise, repeating triples five times as
often as a shuffle, and was dropped the same evening. They are weights, so
"rarer" is not "never": the first two days, the smoke ring and then the
elephant, were a 3 % draw that came up. The bonus weighs less with every
exhibit: with eight it cut the turns that come after more than a round and two
more by a quarter, with fifteen by an eighth, with sixteen by a tenth, with 26
by a twentieth, with 35 by a thirty-sixth (14966 against 15376 over 1200
rounds), with 45 by a hundredth (20503 against 20709); `weekly.test.ts` holds
it only to a two-hundredth. Its weight a turn was
fixed while a round grew longer (Marcel weakened the maluses instead,
2026-11-15), so with more exhibits to come it went on 2026-11-23 (Marcel:
"Wochenbonus kann dann gestrichen werden"); the first round, all the live site
has shown, drew every exhibit with the same bonus, so its weeks are as they
were. The week is Zurich's, so one week has one exhibit
whoever asks; the pick needs no server, no table and no admin, and the past
weeks are the rule run backwards (the tests walk them; no page lists them). A new exhibit joins at the first round that starts
on or after its `since` day, never mid-round, which would redraw weeks already
shown; so `since` is the day it **ships** — a past date puts it into a round
already under way on the live site. A round of 35 weeks (45 from the third series' first round) is most of a year, so
a new exhibit is first shown in the list of all of them and among the front
page's six drawn at random, not by this pick (Marcel agreed, 2026-11-20; the
front page's "newest" became random on 2026-11-22).

**The previews are the pages' own auto modes** (`preview-mode.tsx`): each
page's play component takes `preview` and `paused`, and in a preview it starts
in its auto mode, draws its views only — no buttons, sliders or figures — and
runs while `paused` is false. The motion on the overview is the motion on the
page, from the same browser port, so it cannot drift from what it advertises.
The chair, whose turning lived in its page with a `ChairPreview` of its own
beside it, has a `ChairPlay` like the others since 2026-11-22. One table,
`exhibit-modules.ts`, names each exhibit's page module, its `<X>Page`, its
`<X>Preview` and its card's icon; the routes, the previews and the cards all
read it, so a new exhibit is one line there. `exhibit-preview.tsx` takes each
preview lazily from its page's module — the chunk a click would load
anyway — mounts it once it comes near the screen, stops it off screen, and
shows the first frame as a still under `prefers-reduced-motion` or where that
cannot be read. The coil's keyboard (its two buttons on `+`/`−` and the
arrows) is off in a preview: the keys belong to the page it stands on.

**One clock, one set of buttons** (2026-11-22). Every twin's frame loop is
`useFrameLoop` in `play.ts`: it owns the `requestAnimationFrame`, clamps a
frame's step to [0, 0.05] s and always calls the page's latest step, so a new
speed or build does not restart it. Thirty-three pages had written the loop
out by hand, and seven had lost the zero guard, so a frame stamped before the
loop began could step their time backwards. `useRunning` holds who runs the
clock (the page's Run/Pause, or the overview's `paused`). The header's
Run/Pause and Restart, the sound switch and the speed choice are
`play-controls.tsx`, on the shared `experiments.play.*` words, where each
exhibit had kept its own and they had drifted ("Anhalten" and "Pause"; a
quarter speed as "Zeitlupe (¼)", "¼" and "4× langsamer"). A speed is named
by its factor; Foucault's time-lapse ("1 min pro s") keeps its own labels.
A check case's "Set it up" reaches the page through `useTakeCheckRequest`
in `check-setting.ts`, which remembers the request it took.

**Tried, not opened** (`tried.ts`, `STORAGE.experimentsTried`, a line of the
privacy page in all seven languages): an exhibit counts once the reader does
something in its "Try it" — a pointer or a key in that section, caught by
`ExhibitFrame` — and a page only opened and scrolled past does not. The
exhibits hold nothing of anybody's, so the browser is the whole record and
nothing is sent anywhere.

## The ball in the hanging sphere (`experiments.sphere`)

**The exhibit.** A clear sphere hangs between a rope to the ceiling and one to
the floor, with a ball inside. The visitor pushes the sphere left and right,
forward and back, or round in circles; done right, the ball climbs the inner
wall until it runs round the equator, in that plane only.

**The model.** The ball rolls without slipping on a shell that the hand moves
but does not turn. Its centre then moves exactly like a spherical pendulum of
length ρ = R − r under **5/7 of gravity** (3/5 for a hollow ball); the other
2/7 spin the ball up. The hand's push enters the same way, as a second gravity
`−A`. The ropes, top and bottom, are there to keep the sphere moving in the
horizontal plane (Marcel, 2026-11-07): for a push of a few centimetres on ropes
much longer than that, the sphere rises by only `x²/2L` and hardly tilts, so it
translates in the plane without turning — which is what the model takes. What
the ropes' tension pushes back with is the hand's to overcome, not the ball's
to feel: the hand moves the sphere where it likes.

**What it shows.**

* A circle at rate Ω rides **g'/Ω² below the equator, whatever the sphere's
  size** — 4.4 cm at 2 Hz, 2.0 cm at 3 Hz. Below Ω₀ = √(g'/ρ) (0.99 Hz for the
  default Ø 40 cm sphere and 4 cm ball) there is no circle; the equator itself
  would take an infinite rate.
* So **the resonance moves while you pump**: to take the ball higher the hand
  has to circle faster, *with* the ball. A slow sweep from 0.7 to 2.5 Hz over
  30 s on a 2 cm circle carries it to 81°, the 2.5 Hz orbit; jumping straight
  to 2.5 Hz leaves it below 20°. This is what the visitor feels as "finding the
  sweet spot and moving faster" — autoresonance.
* A push does the most work a quarter turn ahead of the ball. Once the ball is
  up, holding it needs a circle of under a millimetre against rolling
  resistance; a bigger one lets it ride nearly in step.
* A tilted orbit — the ball above the equator on one side, below it on the
  other — bobs at Ω·√(1 + 3cos²θ), near the equator once a revolution: the
  visitor's "not in the plane yet".
* Back and forth is the opposite: a pendulum swings *slower* the wider it
  swings (0.84 Hz at ±90° against 0.99 Hz small). The chart ends there: past
  90° the wall's push turns negative before the turning point and the ball
  falls off the wall, so no such swing exists (`SWING_TO_DEG`; it once ran to
  175°). Rolling at the turning point asks a grip of `(2/7)·tan θ₀`, 0.49 at
  60°.
* Rolling needs at most 0.16 of friction anywhere on the default sweep.

## The magnet car and the coil (`experiments.coil`)

**The exhibit.** A track of two ramps, left and right — circular arcs curving
up from the flat, not straight slopes (Marcel) — with a coil round the flat
between them and a car carrying a magnet. A digital meter, ±100 mA, shows what
the car induces as it rolls through, and nothing while a button is held: the
page takes a button to switch the coil from the meter to the battery. On a
keyboard, + or ← and − or → work as the two buttons, for a desktop where a
mouse cannot jump between them in fifty milliseconds. Beside the exhibit's meter
the page has a second one the exhibit lacks (Marcel, 2026-11-08: "one what the
car induces and the other one what is done by pushing the buttons"): the
current a held button drives, on a ±1 A scale, and nothing while the car
coasts — so the two never read at once. Two buttons switch the coil on, one each way;
pressed at the right moments the car goes higher with every pass, until it
reaches the top of each ramp.

**The model.** One curve does both jobs: `Ψ(x)`, the magnet's flux through the
coil's turns with the car at `x`, and its slope `k = dΨ/dx`. The car induces
`e = k·v` rolling through (the meter's two opposite swings), and feels
`F = k·i` when a current flows. `k` changes sign in the middle, so the current
that pulls the car in pulls it back once it is past: **plus coming in, minus
going out**, whichever way the car goes. The circuit is `L·di/dt = u − R·i − k·v`,
the car `m·dv/dt = k·i − m·g·slope − rolling`; a run carries its energy
account, which closes to a part in a million.

**The default build is assumed**, since the exhibit's dimensions are not
published, and fitted to what Marcel remembers of the meter: digital, −100 to
+100 mA, and reading as the car coasts through with no button pressed — so the
coil stays closed through the meter (`Idle.CLOSED`). A Ø 20 × 10 mm NdFeB magnet
(B_r 1.3 T); a 1600-turn coil of 0.26 mm wire, 60 mm mean diameter and 50 mm
long (94 Ω, 118 mH); a 9 V block; a 150 g car; ramps 30 cm along an arc of 0.9 m radius, 49.5 mm high and 19° steep at the top,
either side of a 20 cm flat. With a button held the coil draws 96 mA (the meter,
switched out, reads nothing); coasting through, the meter reads about 9 mA from
halfway up a ramp and 19 mA from the top (the first version said 14), and the car needs a handful of good passes to reach the top (the auto mode: six, from halfway up the left ramp). More
turns of the same wire lower the current without lowering what a pass gains,
because `Ψ` grows with the turns as fast as `1/R` falls (of thinner wire, as
the first version said, `R` grows faster and a pass gains less); a first guess of 400
turns at 3 V drew 455 mA, off the meter's scale. All of it is a slider.

**The aim on the track** (the review of the coil's page, 2026-11-19: the
start was unclear and "reached the top 0" in the figures too abstract). Over
the track one line says the aim, "get the car up to both flags", and says it
is done once it is. A flag lights when the car has reached it, and a dot marks
on its ramp how high the car came at its last turn, so a better pass shows
where the eye already is. A reader who asked for less motion finds the car
standing still with "Let the car go" on the track itself, not only "Run" in
the header. The track, the buttons and the meters stand in one column at most
64rem wide: across a wide screen the buttons stood over 1000 px apart. The
auto mode says only "let the rule press, and watch when it does"; how it
presses is the trick's to show.

**What it shows.**

* **The coil is fast and the hand is slow.** At the exhibit each button has its
  own hand, left and right (Marcel), so the two presses can follow each other
  as closely as the car asks — down to no gap at all. `L/R` is 1.3 ms; at the speed
  that reaches the top the car takes 53 ms from one peak of `k` to the other.
  The sweet spot is about ±20 ms wide: switching 20 ms late still gives two
  thirds of the best pass, 30 ms late never reaches the top, 60 ms late brakes.
* **Wrong way round traps the car** at the coil within a pass.
* **The meter's swing is a brake**: with the coil closed through the meter the
  coasting car stops sooner than with it open (Lenz).
* **There is a top speed however well you press**, `U·Ψ(0)/∫k² dx`: the car's
  own current brakes it, the harder the faster it goes, and past that speed the
  brake takes more from a pass than the battery can give, even with plus the
  whole way in and minus the whole way out. 7.2 m/s for the default build; the
  formula leaves the inductance out, and stepped with it the zero lies about
  7 % higher. `U/k_max`, 4.8 m/s, given here before the mathematics check, is
  only where the car's voltage first beats the battery's, at the peaks of `k`:
  the flanks still push, and a pass there still gains 40 % of what it gains at
  1 m/s.
* A perfect pass at full current gains `2·I·Ψ(0)`, 16 mJ (11 mm of height);
  rolling resistance and the induced voltage take some of it.

## The chair (`experiments.perspective`)

**The exhibit.** One long box on a table with three peepholes side by side
(Marcel, 2026-11-07: "only one chamber with all three side by side"): behind
them a chair, a skewed chair, and rods that touch nowhere. Through each hole it
is the same chair. The magic, as Marcel put it, comes when one sees the boxes
from outside — how the rods really lie in space: the picture is always a chair,
the thing is far from one. Plato's cave in a box: the hole shows the shadow,
the side view shows the thing.

**So the page shows the three side by side, each in perspective from one
viewpoint that the reader turns a full 360° and tilts** — the same for all
three — round a point inside the chamber. At no turn and no tilt that
viewpoint is the hole, and the three pictures become one chair; anywhere else
they come apart (`chair-views.tsx`: the hole's own projection, from a turned
viewpoint). The lines of sight from the hole through every corner are drawn in,
the one thing the three objects share (`perspective.sight_lines`). A first
version had the holes and a box view apart, with a slider moving the eye off
the hole; the effect of that slider was not recognisable, so it went. Each box is its own size and its
object stands on its floor (`perspective.box`): 49, 72 and 76 cm deep. The
chair is turned 30° and stands low enough that the eye looks down onto its
seat: square-on and edge-on, as the first drawing had it, a chair is a few
rectangles, and the picture has to read as a chair for the trick to work.

**The model.** An eye at a hole sees directions, not distances; every point
can slide along its line of sight, `P' = E + λ·(P − E)`. The skewed chair is
one projective map that keeps every line through the eye
(`P' − E = (P − E)/(1 + w·(P − E))`), so its rods stay straight and its joints
joined; the scattered rods each slide by their own `λ`. The three are one
picture to 10⁻¹² of the image.

**What it shows.** Two points that line up at distances `d₁` and `d₂` come
apart by `δ·|1/d₁ − 1/d₂|` when the eye moves δ. For the default box a joint
of the scattered rods opens to one minute of arc — what the eye resolves —
after **0.16 mm**, less than the hole or the pupil, and the second eye 65 mm
away sees the gaps 6.6° wide. The skewed chair never opens; moving the eye
only changes its shape. That the scattered rods still read as a chair through
a hole a few millimetres wide is the brain's part, which the page tells in
words: a pupil blurs each point, and a blurred gap at the wrong depth is read
as a chair.

## The spinning platform (`experiments.platform`)

**The exhibit** (added by Marcel on 2026-11-07). A round platform turns on a
bearing at floor level, a handlebar fixed across its middle; a visitor stands
on it, both hands on the bar, and gets a push. The feet stay put; only the body
leans back or stands upright (Marcel: "you have to hold your arms at the
handle bar"). Leaning out, they turn slowly; upright, fast — "conservation of
angular momentum".

**The model.** Only the bearing turns the visitor from outside, so between
pushes `L = I·ω` changes only by its friction (`dL/dt = −τ_f`), and the rate is
`L/I`. `I` is summed from lumps, each by its shape's formula: the platform a
disc `½·M·R²`; the legs at the axis about their own axis (the feet do not
move); the trunk with the head about its own axis and shifted out by the lean
(`+ m·d²`); each arm a rod from the hand on the bar, `s` to the side of the
axis, to its shoulder, out by the lean: `m·(s² + d²/3)`. The visitor (70 kg,
segment shares of the usual tables) and the platform (15 kg, 60 cm, 0.2 N·m of
friction) are assumed. (A first version let the arms swing out and the hands
hold weights; at the exhibit the hands stay on the bar.)

**What it shows.** Leaning out 30 cm the default visitor turns at 0.5 rev/s;
upright, 1.6 — 3.2 times as fast, `I` falling from 5.3 to 1.7 kg·m². And the
**energy** `E = L²/2I` rises: the 58 J are the work the arms do pulling the
body upright against what holds it out, `m·ω²·x` per piece, which the test
checks by adding that pull up along the way in. Leaning out, the hands pull
inwards with 124 N on the bar, what keeps the body on its circle; upright,
nothing. Holding the leaning body up against its own weight comes on top and
does not grow with the turn; the page called the 124 N the pull on the bar,
which is more (the mathematics check, 2026-11-17). The bearing stops a spin after about 84 s.
The auto mode leans out, stands up, holds and leans out again.

**Sentences with fixed numbers** (Marcel, 2026-11-07): where the prose quotes a
number that the sliders change — the coil's "20 ms late still gives two
thirds, 30 ms never reaches the top", the sphere's "81° after a slow sweep" —
it says that it holds for the default build; everything else on the pages is
the engine's answer for the build on screen.

## The race of the curves (`experiments.race`)

**The exhibit** (Marcel, 2026-11-07: "three balls on different ramps … let
loose at the very same moment", and the curve "where the ball always needs the
same amount of time, no matter where it was first started"). Six tracks run
from one start to one finish, a ball on each, let go together; on 2026-11-08
he chose the six: the **line**, the **cycloid**, a **circular arc** level at
the finish, a **parabola** with its vertex there, a **hyperbola** that drops
steeply first, and a **hump** that rises on the way. Below them a **cycloid
valley**, four balls let go together from different heights, beside a
**circular bowl** with the same curvature at the bottom.

**The model.** Nothing drives the balls but gravity and the track only steers,
so a ball `h` below the start has `v = √(2·g'·h)` whatever the track did on the
way, and a track's time is `T = ∫ ds/v` — no time stepping at all. A rolling
ball feels `g' = g/(1 + k)` (the sphere's 5/7 for a solid one), which stretches
every time by `√(1 + k)` and changes no ranking. The integral is singular at the
start, where `v = 0`; the substitution `p = u²` removes that, and the trapezoid
rule over 1440 intervals, kept as it goes, is both the time and each track's
time table of 241 points, which the page looks the running time up in
(`race-views.positionAt`, linear between two points) — so the browser needs no
port: the table is the whole motion.

**What it shows**, for the default build (drop 50 cm, run 120 cm, a solid
ball): the cycloid 0.747 s, the hyperbola 0.756, the circle 0.803 (Galileo's
guess of 1638, close), the parabola 0.823, the line 0.982 (the shortest track,
and slow) and the hump 1.371. The cycloid dips 5.2 cm below the finish and
climbs the last part, as it does whenever the run is more than π/2 times the
drop. On the valley (radius 30 cm) every ball reaches the bottom after
`π·√(r/g')` = 0.650 s, from 59, 46, 18 or 2 cm; on the bowl, from the same
heights, 0.697, 0.685, 0.663 and 0.651 s — the wider swing is the slower one.
The page plays the race in real time, a quarter or a tenth; the auto mode runs
it again a moment after the last ball arrives, and the valley swings on, the
balls mirrored up the far side (`swingAt`, a period of four times the table).

**Past the flag, a ball pit** (Marcel, 2026-11-08: a ball that froze at the
flag at full speed "just ends with no deceleration"; then "It shall be
according to physics. Maybe create a ball pit where they realistically end
up", and "Make it look nice. Maybe jump into a ball pit where the other balls
also shall end up"). Each track ends at the finish, and its ball flies on with
the velocity it left with, under `g` alone, into a padded pit: a funnel, its
sides sloping at 30° to a rounded bottom, a wall up from each rim. There the
balls bounce, roll and knock into each other until all six lie together at
the bottom (`domain/experiments/pit.py`). They are discs in the race's plane —
the pit is a trough one ball wide that every lane runs into — and above the
rim still in their own lanes, so they meet only once they are down in it (all
leave the same finish; a ball close behind another would otherwise start
inside it). A contact is a stiff spring with a damper that keeps a share of the
speed of approach (0.3 off the lining, 0.6 ball on ball), friction up to 0.4
times the push, which turns the ball, and a rolling resistance of 0.08 on the
lining, without which a ball in a bowl never stops; semi-implicit Euler every
0.1 ms. The 30° sides are steeper than friction can hold even the block that
slides (tan 30° = 0.58): a first bowl, shallow enough to catch a long throw,
left balls lying apart wherever they had slowed down. The default race's balls
lie still 2.74 s after the start, heaped in the bottom.

It is a time loop, some thirty thousand steps, so the page runs it, ported
line for line (`features/experiments/simulate/pit.ts`), once per build, and the
API sends only the pit's shape; `engine-cases.json` holds the port to the
engine on three races (the default, hollow balls on the shortest run, blocks
that slide on the longest) — exactly, not within a margin: balls knocking into
balls is chaotic, and a last bit rounded the other way would part the two runs
within a second. So the engine uses only what rounds the same in Python and in
a browser: `+ − × ÷`, `sqrt` (not `hypot`), and `sin`, `cos`, `log` of inputs
that were checked to agree to the bit. The engine's tests: the throw, energy
only ever leaving, and every ball at rest in the pit, below the rim, touching
another, for all three kinds at both ends of the run.

Which way the cycloid's ball leaves is the build's: upwards only where it dips
below the finish and climbs back to it, run/drop > π/2 — a side check caught a
sentence that said "upwards" for every build, so the trick now has two
(`sweet.throw_up`, `throw_down`), as the dip has.

Before this the page ran the balls onto a flat with a brake and lined them up
against a buffer, which made a later ball brake harder and the winner the
softest; then into a sand pit that stopped each where it fell, leaving balls
hidden behind each other. Two side checks and Marcel's word replaced both.

**Velocity and acceleration as arrows** (Marcel, 2026-11-08: "printed as arrows
in a coordinate system and as values beside … also the absolute amount", so
that it would show which balls brake harder; by physics, none does). Two coordinate systems under the race,
every ball's velocity in one and its acceleration in the other, drawn from one
point in the ball's colour (`race-motion.tsx`), and a table of the numbers by
rank — time, `|v|`, `vₓ`, `v_y`, `|a|`, `aₓ`, `a_y` — which took the ranking
list's place. On a track they are the engine's (`Track.motion`, at each sample):
the velocity `v·T` along the tangent, the acceleration `g'·(−T_y)·T + v²·κ·N`,
gravity's share along the track and the turn it forces, `κ` exact from each
shape's second derivatives (`race._bend`). Tests hold them to the time table's
own slopes and, for a block that slides, to a push square to the track. In the
air every ball's acceleration is the same `g` straight down. The scale is the
build's for the whole race — the fastest any ball goes and the hardest any is
pushed on its track or by `g` — so an arrow growing is the ball, not the axes;
in the pit a knock is a jolt far off it (the pit's samples give the mean over
5 ms, since a contact lasts about 3), drawn to the edge and dashed, its size in
the table.

**The track holds the ball** — the model assumes it, so the race allows only
runs where it is true. A side check on 2026-11-08 asked where the track's push
on the ball, `g·cos α + v²·κ`, turns negative (it depends on run/drop alone):
below a run equal to the drop the circular arc, level at the finish, curls back
over its own start, and below 1.04 times the drop a sliding block comes over
the hump's crest too fast for gravity to bend its path and flies off (a solid
ball below 0.77). The default build, at 2.4, holds every ball with half its
weight to spare at the crest. The race was allowed down to a fifth of the
drop; it now stops at 1.1 (`race.SHORTEST_RUN`), and a test holds every track
to a positive push at both ends of the range.

**Checked before it was written** with SciPy: each track's time by adaptive
quadrature (`REFERENCE_S` in the test, held to 10⁻⁵; the trapezoid sum is
within 6·10⁻⁸); the line and the cycloid by their closed forms; the bowl by
the pendulum's `√(R/g')·K(sin φ₀/2)`. The hump's first height, 0.4 of the drop,
came within half a millimetre of the start, where `v` is nearly zero and the
ball all but stops; it is 0.35.

## The Bernoulli elephant (`experiments.elephant`)

**The exhibit** (asked for by Marcel on 2026-11-12). An elephant blows a steady
jet of air straight up through its raised trunk; a visitor sets an inflatable
ball on the opening, and it lifts off and floats. Marcel: an opening of about
10 cm, a ball of 10 to 15 cm, floating 30 to 35 cm up; at the exhibit nothing
else can be done, "for the app it would be great if one could set more", the
trunk's tilt included, "also to see when the ball would fall".

**The model** (`domain/experiments/elephant.py`, whose docstring is the long
form). The jet is a round turbulent free jet as Pope has it: a Gaussian profile
`u = u_c·exp(−r²/b²)` whose width grows as `b = D/√2 + k·s`, `k = 1/(√2·B)`
with the decay constant `B = 6`, and whose momentum flux `ρ·U₀²·π·D²/4` is
conserved, which fixes `u_c = U₀·D/(√2·b)`. On the ball:

* the drag of a sphere (`C_d = 0.47`) on the air's speed relative to the ball,
  the air's speed being the root mean square of `u` over the ball's
  cross-section;
* a sideways suction toward the faster air, the first moment of `½·ρ·u²` over
  the cross-section times one coefficient `C_B` (the slider "Sideways suction
  (model)", 1 by default: the order a sphere's surface gives);
* the weight less the buoyancy of the displaced air (a fourteenth of the
  default ball's weight), and half the displaced air as added mass.

The ball sits on the opening's rim until the air lifts it; it has fallen once it
is below the opening and beside it. The integral over the cross-section is a
fixed rule of 288 points (twelve rings of equal area, 24 spokes, each node
summed with the one opposite, so a ball on the axis feels exactly no sideways
pull); the time loop is RK4 at 2 ms, ported to `simulate/elephant.ts` and held to
the engine by `engine-cases.json` like the others.

**What it shows.** At 14.5 m/s out of the 10 cm trunk (410 m³ an hour) the
default ball (15 cm, 30 g) floats with its centre 36 cm above the opening, its
underside 28 cm, where the air reaching it has 7.4 m/s. It lifts off from
12.1 m/s. It floats where the lift crosses its weight because higher up the
jet is wider than the ball and the ball catches less of it: the lift falls with
height, so the ball comes back to that height, bobbing at 0.50 Hz as the air
damps the bob (undamped 0.54, which the page first gave; across, 1.84 Hz for
1.85 — the mathematics check, 2026-11-17). Off the axis the suction pulls it back, strongest about 7 cm
out. Tilted, it hangs lower and to the low side, and from 31.7° it rocks:
the limit is where the motion linearised about the balance (`stable`: its
Jacobian by central differences, the characteristic polynomial by Faddeev and
LeVerrier, Routh–Hurwitz) first lets a disturbance grow, a pair of roots
crossing to growth (a Hopf bifurcation). Held 1.5° below it the ball stays,
1.5° above it it rocks out. The first version asked only that the lift fall
with height and the suction pull back, each alone, which holds to 43.7°; the
mathematics check (2026-11-17) found the ball, held at 34°, falling after
10 s. The rocking takes time to grow: the auto mode's 3° a second, from the
opening, drops the ball only at about 47°.

**What is assumed, and said on the page.** The jet's first diameters: a real
jet keeps `U₀` on its axis for about five of them, and this one's virtual
origin lies `B·D` behind the opening, so its centre speed at the ball is about
a third lower than a real jet's. What the ball feels is the momentum within its
radius, which the jet's width decides, and that grows at the textbook rate.
`C_d` is a smooth sphere's below the drag crisis (the ball's Reynolds number is
about 7·10⁴). `C_B` is a guess of the right order. The exhibit's blower is not
published, so the default air speed is the one that floats the default ball as
high as Marcel saw it.

**Checked by** the tests rather than by SciPy this time:
`tests/unit/test_experiments.py` sums the jet's momentum flux across the whole
plane with a radial rule of its own (it is conserved to 10⁻⁴ at every height),
holds the 288-point rule to the closed form on the axis (0.2 %), and runs the
ball from the rim to the stated height and back from a push, holds it 1.5°
below the stated limit and drops it 1.5° above, and finds the jet alone
holding it to 43.7°.

## The smoke ring (`experiments.smoke`)

**The exhibit** (asked about over 2026-11-11 and 12). A wide flat
drum full of smoke, about 1.9 m across and 30 cm deep, at hip height; its top a
stretched skin with a 30 cm hole, rimmed by a rigid ring the visitor presses
down, at most about 8 cm. Marcel's observations:
- any ring is a success;
- pressing too fast gives none ("too turbulent, the smoke mixes with the air and
  is gone"), and a slow press does nothing;
- about half a second is best;
- air comes back only when the skin is let go, and the smoke flows in slowly
  all the while.

**The model** (`domain/experiments/smoke.py`).
- **The press:** pressing the ring pushes the skin into a stretched membrane's
  log profile, so the drum loses `A_eff ≈ 0.80 m²` per metre of press, 11.3
  times the hole. The hole goes down with the ring, so the air leaves it at that
  ratio plus one times the hand's speed (the ratio in the room).
- **The ring** is the slug model's: circulation `Γ = ½∫(u² − ẋ²)dt`, what
  leaves the hole's moving edge, taken up only
  until the slug is four hole diameters long (the formation number; a full
  press here is 3.3, the moving hole's ratio plus one). Its radius is 0.6 hole
  diameters and its core 0.35 of that; it flies at Kelvin's speed for a thin
  core, `Γ/(4πR)·(ln(8R/a) − ¼)`, and has Reynolds number `Γ/ν`.
- **Too fast, too slow:** both the circulation and the speed grow in
  proportion to the pace of the press. So the two failures are two thresholds on
  one scale: past `Re = 1.9·10⁵` the ring is turbulent and smears; slower than
  the hall's draught, 0.6 m/s, it is carried off before it forms. Neither is a
  textbook number for a ring this size in a museum hall; both are set to
  Marcel's half second and offered as sliders that say so. Either end of the
  window can be open: with a draught of a few cm/s even a 20 s push outruns it
  (`open_slow`), and every full press slower than 0.21 s makes a ring; with a
  threshold high enough even a 10 ms jab stays laminar (`open_fast`). The page
  said then that no press makes a ring at all (the mathematics check,
  2026-11-17).
- **The hand** feels the skin's spring (tension 150 N/m assumed) and the air's
  back pressure `½ρu²` over `A_eff`.
- **The flight:** a laminar ring slows only as its core thickens viscously; a
  turbulent one widens at 1 % of the distance and slows with the cube of its
  size; the draught carries both sideways.

**What it shows.** A full press makes a ring between 0.21 and 1.26 s, best at
0.51 s: Re 77,000, the ring at 1.48 m/s, the air out of the hole at 3.0 m/s. A
jab of 0.1 s gives Re 396,000 and needs 140 N on the hand, where a slow press
needs only the skin's 48 N. The jet is taken relative to the hole, which goes
down with the ring: `u = (r + 1)·ẋ`, and the circulation leaving its moving
edge `½·∫(u² − ẋ²)·dt`, `(r + 2)/r` = 18 % more than the room's frame, in
which the first version took it (Re 67,000 and 1.28 m/s at half a second; the
mathematics check, 2026-11-17). The two thresholds, set to the exhibit's half
second, rose by the same 18 %, from 1.6·10⁵ and 0.5 m/s.

In the page, the reader presses with a button (a
smooth half cosine of the length they set), by dragging the ring down in the
drawing (the page samples the hand and the browser's port makes the ring from
those samples), or with an auto mode of three presses: a jab, the best, and a
slow push.

**Left out, and said:** the skin's own mass and ringing (Marcel saw no air come
back while pressing), the suction when let go, the smoke's buoyancy, and a
turbulent ring's wake, which the page draws as smoke spreading rather than
computing it.

**Checked by** the tests:
- `tests/unit/test_experiments.py` integrates the membrane's volume with a
  radial sum of its own;
- it holds the circulation to the half cosine's closed form `π²d²/8T`, and the
  trailing jet to the formation number;
- the window is held to the half second;
- a turbulent ring keeps its impulse in flight: its speed falls with the cube of
  its size.

## The ball cannon (`experiments.cannon`)

**The exhibit** (2026-11-12), inspired, like the other seven, by one at the
Technorama. Three elastomer balls of
about 10, 7 and 5 cm, threaded on a steel wire, dropped stacked; the small one
on top is catapulted up. Marcel: the wire is only there to keep them in line
and may be left out; the sizes should be adjustable, and two balls as well as
three. Asked the same day whether the balls are modelled with equations of
motion and whether the forces between them are shown, he chose contact forces
as differential equations; and he kept the name, which the page explains (the
textbook's "Galilean cannon": the small ball shot straight up as if out of a
barrel).

**The model** (`domain/experiments/cannon.py`).
- **The balls:** solid elastomer spheres of 1100 kg/m³ (assumed), numbered from
  the bottom, in one line — the wire's job. The exhibit's weigh about
  8 : 3 : 1 (576, 198 and 72 g).
- **Equations of motion**, one per ball, solved together:
  `m_i·ÿ_i = −m_i·g − ½ρC_dA_i·ẏ_i|ẏ_i| + F_i − F_{i+1}`, `F_i` the contact under
  ball `i` (the floor's for the bottom one).
- **A contact is Hertz's**, `F = K·δ^{3/2}`, `K = (4/3)·E*·√R*` with the floor
  rigid and two balls of one elastomer halving `E*`; Young's modulus 3 MPa and
  Poisson's ratio 0.5 (rubber), both assumed. **Damped as Flores et al. (2011)
  give it**, `·(1 + 8(1 − e)/(5e)·δ̇/δ̇₀)`, so a contact gives back about the
  share `e` (0.85, assumed) of the speed it closed at — to 2 % from 0.85 up;
  fitted near 1, it gives back less the lower `e`, 9 % less at 0.5 and a fifth
  less at the slider's 0.3, which the slider's hint says (the mathematics
  check, 2026-11-17). Hertz's law is for small dents, where the exhibit's
  bottom ball squashes by a fifth of its radius; the page says so among what
  is assumed. `δ̇₀` is the
  fastest the contact has been struck in this compression: in a touching stack
  the contacts above close gently in the fall or as the bottom ball slows, and
  are then pressed far faster (the middle one closes at 1.1 m/s and is struck
  at 4.3); pressed again after it began to part, a contact is struck anew.
  - The first version took the gentle closing throughout, which made the
    damping up to four times too strong (the contacts above peaking at 0.56
    and 0.28 kN, the top ball off at 6.6 m/s) and, with a heavy ball settling
    onto a small one in the fall, a hundredfold, where the steps blew up (20, 2
    and 20 cm at 100 MPa; the crash sweep, 2026-11-17).
  - The second took the faster of the gentle closing and the present rate,
    which still held the gentle closing on the way back: the contacts above
    gave back too little (0.69 and 0.37 kN, the top ball off at 7.0 m/s,
    2.4 times the drop), and the big ball on top, its contacts closed in the
    fall, gave back nothing — the balls flew off 19 mm into each other, stuck,
    and the stack "sent nothing up" (found by the cost of it, 2026-11-18).
  - Held at the fastest of the episode instead, a contact pressed again and
    again (the big ball on top, cushioned by the light ones) was damped too
    little from the second time on, and came back as high as it fell.
- **Stepped with RK4**: 0.5 ms while every ball flies free, 10 µs while a
  contact is struck or about to be (fifty small steps for one large, the time
  grid unchanged). A contact that rests — opening or closing slower than
  1 mm/s, its swing (`1.5·K·√δ` on the pair's reduced mass) and its damping
  slow enough that a large step takes at most 0.5 of a radian — is stepped
  large as well: a ball settled onto another in the fall moves at some
  0.02 mm/s and swings a twentieth of a radian a step. In small steps the big
  ball on top from 3 m took 243 000 of them, 11 s of the server (6.4 s in the
  version then live), where the budget allows a couple of hundred
  milliseconds; now 9 300, against the exhibit's 7 800, with the same figures
  to a millionth. The whole stack is run once for its launch and its forces
  (it was run twice, a fifth to a third of the cost). A launch is bounded
  before it begins: its fall and at most 0.5 s after the floor, at worst all
  in small steps, 385 000 steps for the three from 3 m and 180 000 from 5 cm.
  The dearest of the page's own corners come near it. Three 20 cm balls at
  0.5 MPa and a restitution of 0.3, from 5 cm, take 151 000, some 4 s of a
  laptop's core: they do not bounce but sink into each other at 1 to 4 mm/s,
  faster than a resting contact moves, and the top ball never leaves, so the
  whole window is stepped small. A 2 cm ball under two of 20 cm at 200 MPa
  from 3 m takes 140 000, nearly all before the floor: the air brakes the
  small ball harder than the big one on it, which presses on it through the
  fall, and that contact, still to 0.6 µm/s, swings more than half a radian
  a large step. Letting a resting contact's step take a whole radian cuts
  that one to 9 000 and leaves the soft ones as they are; where it moved the
  figures most, a drop a nanometre higher moves them as much. The impact's
  forces, overlaps and positions are recorded every 0.1 ms for 30 ms.
- **The textbook's model** is kept beside it for comparison: instantaneous hits
  one after another (`sequential_launch`), with and without losses, and the
  `(2ⁿ − 1)·v` of each ball far lighter than the one below.

**What it shows.** From a metre the stack meets the floor at 4.42 m/s. The
floor pushes back with 1.24 kN (about 220 times the bottom ball's weight), the
ball squashed by 10 mm for 11 ms; the two contacts above peak at 0.60 and
0.32 kN. Touching, the three contacts overlap — the middle ball presses into the
bottom one 1.7 ms after that one met the floor — and the top ball leaves at
8.9 m/s and climbs 3.9 times the drop, where instantaneous hits one after
another would send it off at 10.9 m/s (5.7 times). A few millimetres apart the
contacts come one after another: 5 mm gives 5.1 times, 2 cm 5.4. The
elastomer's stiffness changes the forces and the durations much and the climb
little (1 MPa 3.8 times, 50 MPa 4.3). Turned over, the stack is no cannon: the
big ball on top climbs back about 0.8 of its fall, the light balls below only
cushioning it — one hit after another would leave it still going down.
In the page the reader drags the stack up in a close-up and lets go, or drops it
with a button; a column beside it holds the whole climb; slow motion plays the
impact a hundred times slower, the balls squashing into each other; a table and
a chart give each contact's force; the auto mode drops one, two and three balls
from the same height.

**Left out, and said:** the wire's friction, the balls' spin, and an
elastomer's real, speed-dependent damping.

**Checked by** `tests/unit/test_experiments.py`:
- one lossless ball against Hertz's closed form — the deepest squash, the peak
  force and the duration `2.94·δ_max/v`, each to 1 %, and the impulse to the
  momentum turned round;
- the damping gives back e to 2 %;
- the exhibit's forces and launch, the overlap of its contacts, and a gap that
  parts them and nearly reaches the sequential model;
- the sequential model's closed form, and the stack turned over;
- a contact struck after it closed parting again within the impact, and a
  resting one stepped large at the cost of a fall, with the figures of small
  steps throughout.

## The pendulum (`experiments.pendulum`), the block the swinging ones stand on

**Why a block** (Marcel, 2026-11-14, choosing the order of the next exhibits:
all six of the plan's first stage, the shared pendulum first). The pendulum
wave, the harmonograph, the coupled pendulums and Galileo's interrupted
pendulum are each a plane pendulum with something added, so the pendulum is
written once (`domain/experiments/pendulum.py`, ported to
`simulate/pendulum.ts`) and answered two ways that check each other:

- **exactly**, undamped and let go from rest: `sin(θ/2) = k·cd(ω₀t | k²)`,
  `k = sin(θ₀/2)`, Jacobi's elliptic functions by the AGM (Abramowitz & Stegun
  16.4), the argument taken modulo the period so a minute in is as exact as a
  second; the period `T = T₀·2K(k²)/π`;
- **stepped**, by classical Runge–Kutta over any system at a fixed step (1 ms),
  for what has no closed form: damping, a peg, a spring between two pendulums.
  The step itself has lived in `numerics.py` since 2026-11-22 (see "Shared
  code out of the pendulum" below).

**Checked by** `tests/unit/test_experiments.py`: Jacobi's identities, its limits
(sin and cos at `m = 0`, tanh and sech at `m = 1`) and its slope; `K(½)` from
A&S's table (a swing to the horizontal takes 18 % longer than a small one) and
the series `1 + θ₀²/16 + 11θ₀⁴/3072` for small swings; the exact pendulum
against the stepped one to 10⁻⁷ degrees over ten seconds, at 5°, 60° and 150°;
a minute in as exact as a second; a damped swing dying away as `e^(−ct/2)`.

## The pendulum wave (`experiments.wave`)

**The exhibit.** A row of pendulums, the longest at one end, each next a little
shorter, let go together from a board: they swing together, pull apart into a
wave, snakes, apparent chaos, two, three, four groups — and after a minute all
swing in step again.

**The model** (`domain/experiments/wave.py`). No pendulum knows of the others;
the pattern is in the lengths. The `n`-th swings `N + n` times in the cycle `Γ`,
so its period is `Γ/(N + n)`; after `Γ` all are back, at `Γ/k` they stand in
`k` groups. The default row is fifteen pendulums, `Γ` a minute, `N = 51`: from
34 cm to 21 cm.

**What the textbook leaves out**, and the page shows: a wider swing takes
longer (1.7 % at 30°), so a row is tuned for one swing. Here the lengths are
the exact ones for `tuned_deg` (15°), and a release wider *or narrower* comes
back skewed — every pendulum off by nearly the same share, which after a cycle
is the most degrees for the short ones. The skew after a cycle (the largest lag
less the smallest, in degrees of a swing) is 22° let go at 0°, nil at 15°, 65°
at 30°; tuned by the small swing's formula, the default row let go at 15° comes
back 22° skewed.

**The page.** The row from above (the waves and snakes) and from its end (the
lengths fanning out), at true scale; a clock in real time, double or fivefold,
and buttons to stop at ½, ⅓, ¼ and the whole cycle — the exact pendulum is
answered for any instant, so a jump costs nothing; the release swing in the
play, the count, cycle, `N` and the tuning in "Change the exhibit"; the skew
over the release swing as the trick's chart. `POST /experiments/wave` answers
the lengths, each pendulum's lag and the skew curve; the browser tunes the row
itself (`simulate/wave.ts`) so a slider moves the drawing at once. The preview
runs at double speed.

**Left out, and said:** air and the pivots' friction, which in a real row damp
the swing over minutes and so slowly change its period too; the bobs' size; a
string that stretches.

**Checked by** `tests/unit/test_experiments.py`: each pendulum swings its whole
number in a cycle; let go at the tuned swing the row is together after `Γ`
(to 10⁻⁶ degrees) and at `Γ/2` stands at ±15°, even and odd; at `Γ/3` three
groups in two angles; the skew curve's numbers above and its two sides; the
short ones fall behind the most.

**Joins the experiment of the week** with its first round, as every exhibit
of the second series does: `SECOND_SERIES` in `exhibits.ts`, the day of the
joint deploy (Marcel, 2026-11-15), is before `WEEKLY_EPOCH`.

## The harmonograph (`experiments.harmonograph`)

**The exhibit.** Two pendulums side by side, a pen on one swinging across, a
drawing board on the other swinging along; both let go, the pen draws what the
two swings make together, a spiral that grows smaller as both die away — a
rosette, a loop or a star depending on their beats.

**The model** (`domain/experiments/harmonograph.py`). Two plane pendulums from
the block, each with its length, swing, phase and linear damping, stepped
together by Runge–Kutta at 1 ms (the full `sin θ`, so no closed form); the pen
at `(L₁·sin θ₁, L₂·sin θ₂)` on the board. A phase starts a pendulum part way
through its *exact* swing, at the rate its energy leaves it, so a phase never
widens the swing (the small swing's `θ' = −ω₀θ₀ sin φ` did, by a little, and
the first closure test caught it: an exact 2:3 missed by 14 µm).

**What it shows.** At a simple ratio, both let go equally wide and undamped,
the figure closes on itself after two of the pen's swings (to 10⁻⁹ m); let go
at 30° and 5° it drifts open, the wider swing being the slower one. Near a
ratio `p:q` it keeps its shape and turns once every `1/|q·f₁ − p·f₂|`: the
default pair, 0.67 % off 2:3, turns once in 90 s; it fades to a tenth in
`2·ln 10/c`, 230 s at `c = 0.02/s`. The beats `f₁, f₂` are the swings' as they
are let go, `1/T(L, θ₀)`: the first version took the small swing's for both,
and a pen at 30° over a board at 5° was said to turn in 90 s where it turns in
26 at first, slowing towards 90 as both die away (the mathematics check,
2026-11-17).

**The page.** A canvas the pen draws on, a few hundred steps a frame, in real
time, fivefold or twentyfold; "Finish the drawing" draws the rest at once (to
300 s); "Save picture" writes a PNG in the browser, nothing sent. The ratio
(1:1, 1:2, 2:3, 3:4) and its detune set the board's length, `L₂ =
L₁·(p/(q·(1+d)))²`; the board's phase, both swings, the friction and the pen's
length are sliders. **No route:** the build comes with `/experiments/defaults`
and everything shown — the path and the figures — is the port's
(`simulate/harmonograph.ts`), held to the engine by `engine-cases.json`;
`write-test-fixtures.py` lists it as `UNROUTED`.

**Left out, and said:** the board's swing in the second direction (a real board
hangs on a gimbal), the pen's friction on the paper, damping that grows with
speed.

**Checked by** `tests/unit/test_experiments.py`: the closure and the drift
above, the fade against `e^(−ct/2)`, the default figures, the nearest simple
ratio in lowest terms; the port draws frame by frame exactly what it draws in
one go (`simulate.test.ts`).

## The double cone (`experiments.cone`)

**The exhibit.** Two straight rails spread apart in a V and rise as they go; a
double cone laid across them at the narrow, low end rolls by itself up to the
wide, high end.

**The model** (`domain/experiments/cone.py`). The cone thins by `tan α` per
metre from its middle (radius `R`); each rail spreads by `tan β` and rises by
`tan γ` per metre along the centre line. Wider apart, the rails hold the cone
on a thinner part, so its axis stands at `z(x) = x·tan γ + c·(R − d(x)·tan α)`,
a straight line of slope `m = tan γ − c·tan α·tan β`: the cone rolls up when
`m < 0`. **The exact contact:** a sloping rail that runs skew to the cone
touches it a little off the point under its axis; where the line just grazes
the solid cone is a quadratic, `c = (√(sec²γ − k²) − k·tan γ)/(1 − k²)`,
`k = tan α·tan β` — held in the tests to a scan of the rail that knows nothing
of the formula (10⁻⁸ m). `c` is 1.002 for the default build and exactly 1 where
`m = 0`, where the contact lies right under the axis: so the textbook's
`tan γ* = tan α·tan β` is the exact boundary, though its heights are not. The
contact lies square to the axis's path, so the cone rolls on it without
slipping (checked in the scratchpad before it was written: `s*/h* = m` to the
last digit). **The roll:** Lagrange's equation for
`½(1 + m²)(1 + (3/10)R²/ρ²)ẋ² + g·m·x`, `ρ` the contact radius, which shrinks
up the rails — so the cone rolls up quickly and slows near the top though it is
still falling; Runge–Kutta at 1 ms, energy kept to 10⁻¹⁰ J/kg; stops hold it at
the ends.

**What it shows** (the default: R 6 cm, α 20°, β 20°, γ 4°, rails 30 cm from
6 cm apart). The rails rise 2.1 cm while the axis falls 1.9 cm; up to 7.5° the
cone rolls up; it reaches the top in 1.5 s at 0.17 m/s, spinning 2.8 times a
second on its thin part. At 10° it rolls down, and is laid at the top. The
contact lies `s*·r₀` along the rails from the axis's place, behind it where the
cone rolls up, so laid at the very end it would touch the rails before they
begin and rest on their ends, which the model does not have: it is laid, and
stopped, where its contact lies on them (`on_rails_m`) — 3 mm up in the
default build, which changes the run by 2 ms, and 84 mm of a 10 cm rail at the
sliders' corner, where the first version had it roll from nowhere (the
mathematics check, 2026-11-17).

**The page.** The cone from the side (the rails one rising line, the middle
disc, the circle it rolls on, a turning spoke, and the dashed path of its axis)
and from the front (the rails spreading as they climb, the rhombus sinking
between them), in real time or a quarter; "Let go" lays it where it can roll
from. The three angles, the radius, the rails' length and their gap at the
bottom are sliders; a build whose rails reach the tips says the cone would fall
through. The trick's chart: the rails' height and the axis's along the rails.
**No route**, as the harmonograph: everything is the port's (`simulate/cone.ts`).

**Left out, and said:** rolling resistance, the rails' thickness, the wobble of
a cone laid on askew.

**Checked by** `tests/unit/test_experiments.py`: the contact against the scan,
the heights and the boundary, the roll's energy, time and end speed, and the
cone laid at the top of steep rails.

## The water parabola (`experiments.parabola`)

**The exhibit.** A round vessel of water on a turntable: as it spins, the water
sinks in the middle and climbs the wall — until the middle runs dry.

**The model** (`domain/experiments/parabola.py`). Water turning with the
vessel as one body has a surface square to gravity and the centrifugal pull
together, the paraboloid `z = z₀ + ω²r²/(2g)`; its volume fixes `z₀ = h −
ω²R²/(4g)`, so the middle sinks as far as the rim rises. Past `2·√(g·h)/R` the
middle is dry inside `r₀² = R² − 2R·√(g·h)/ω`, the rim at `R·ω·√(h/g)`; past
the vessel's top it spills. As a mirror its focus is `g/(2ω²)` above the vertex.
**Spinning up:** the water follows the vessel over Greenspan and Howard's
spin-up time `τ = h/√(νΩ)` (one Ekman layer at the bottom, `Ω` the faster
rate), a relaxation of the water's rate — a model of how long, said as such,
not of the flow meanwhile; the surface is drawn as rigid rotation at the
water's rate.

**What it shows** (the default: 30 cm across, 30 cm high, filled 10 cm deep).
The middle runs dry at 126 turns a minute and the water spills at 189; the
water takes about half a minute to follow (28 s at the dry rate). One turn in
8.5 s puts the mirror's focus 9 m up.

**The page.** The vessel cut through (the surface, the level at rest dashed,
two vertical rays reflected to the focus) and from above, from outside or
turning along with the vessel — then the vessel's marks stand still and specks
in the water show how far it lags; a turntable slider in turns a minute, real
time or tenfold. The page's water turns with the vessel on arrival; the
overview's preview switches the turntable on and off. The trick's chart is the
middle's and the rim's height over the speed. **No route**: the port's
(`simulate/parabola.ts`).

**Left out, and said:** surface tension and the meniscus, the vessel's wobble,
the swirl after a sudden change.

**Checked by** `tests/unit/test_experiments.py`: the volume against a sum over
rings at five rates, wet and dry; the equal sink and rise; the dry rate and the
rim's continuity past it; the mirror's focus; the spill rate both ways; the
spin-up against `1 − e^(−t/τ)`.

**Exactly dry** (from 2026-12-01; Marcel: "es wäre sinnvoll die w_dry
automatisch einstellen zu können"): a button under the turntable's slider
sets the table to `ω_dry = 2√(g·h)/R` itself, 126.1 turns a minute for the
page's vessel, which the slider's whole turns never hit. The same day the
focus's dot lost a stroke it had taken from its group, 1.5 drawing units, a
ring 1.5 m wide: a browser that did not carry the group's non-scaling stroke
over to it painted the whole side view red whenever the focus stood in the
picture (Marcel's phone, at 135 turns a minute). A scan of every page's
strokes as drawn on screen found no other.

## The coupled pendulums (`experiments.coupled`)

**The exhibit.** Two equal pendulums side by side joined by a soft spring; one
pushed, the swing wanders to the other and back, again and again.

**The model** (`domain/experiments/coupled.py`). Two plane pendulums from the
block and a spring of stiffness `k` at the distance `a` below the pivots, taken
horizontal: `θ₁'' = −(g/L₁)·sin θ₁ + κ₁·(sin θ₂ − sin θ₁)·cos θ₁ − c·θ₁'`
and its mirror, `κᵢ = k·a²/(mᵢ·Lᵢ²)`, the full sines stepped by Runge–Kutta at
1 ms, energy kept to 10⁻⁹ of itself. **The modes** for small swings: together
at `√(g/L)`, against each other at `√(g/L + 2κ)` (equal pendulums; the 2 × 2
system's roots in general); a push to one is half of each, and the swing
wanders over and back once in the beat `2π/(ω₂ − ω₁)`. Unequal pendulums hand
over only `4κ₁κ₂/((a₁ − a₂)² + 4κ₁κ₂)`, `aᵢ = g/Lᵢ + κᵢ` (Rabi's formula).

**What it shows** (the default: 50 cm, 200 g, 1 N/m at 25 cm). Over and back
in 23 s, all of it reaching the other; let go together, the spring never
stretches; 50 against 55 cm, 0.56 of it reaches the other, which a two-minute
run confirms to 1.5 %. The shares on the page are of everything put in, the
spring's stretch at the start included — pulled aside alone, the left pendulum
stretches the spring too (6 % of the default push; the first chart had divided
by the pendulum's energy alone and climbed past 100 %). So from 10° the chart
of 50 against 55 cm peaks at 54.5 %, two points under Rabi's 56, which is for
small swings and of the pushed pendulum's own (of that, 58 % reach the other
at 10°); the page says "about" (the mathematics check, 2026-11-17).

**The page.** The pair from the front with the spring, let go one way, both
alike or against each other, real time or threefold; bars of each pendulum's
share as it wanders; the two modes' periods, the beat and the share handed
over. The spring, its height, the right pendulum's length, the mass and the
damping are sliders. The trick's chart is the two shares over two beats. **No
route**: the port's (`simulate/coupled.ts`).

**Left out, and said:** the spring's mass, its sag and slant; air beyond one
linear damping.

**Checked by** `tests/unit/test_experiments.py`: the two modes' rates, the beat,
the full exchange at half a beat, nothing exchanged together, Rabi's share
against a run, the energy kept without damping.

## Galileo's interrupted pendulum (`experiments.peg`)

**The exhibit.** A pendulum whose string, swinging through the vertical, is
caught by a peg below the pivot; the bob goes on round a smaller circle and
still rises to the height it was let go from — or, the peg low enough, swings
right over it or lets the string go slack.

**The model** (`domain/experiments/peg.py`). Three motions, one at a time:
round the pivot (`θ'' = −(g/L)·sin θ`), round the peg (`φ'' = −(g/r)·sin φ`,
`r = L − d`, the speed kept at the catch), free while the string would have to
push (`r·φ'² + g·cos φ < 0`), until the string round the peg is straight again
and jerks taut, taking the speed along it — the one place energy is lost. In
flight the string follows the bob round the peg (its angle round the peg,
unwrapped): a bob that flies over the peg to the other side winds the string
round it for good, one that flies under it takes the string off it, and the
string then jerks taut at `L` from the pivot. The first version took every
taut string as round the peg and unwound, so the page's slack string (a metre,
the peg at 55 cm, from the horizontal) flew over the peg and was then swung as
a 1 m pendulum again, saying the string came off the peg; the mathematics
check (2026-11-17) found it. Each
switch is found within its 1 ms step by bisection on the stepped state (40
halvings) and the step split there; the port does the same, switch for switch.

**What it shows.** Round the peg the bob rises exactly to its starting height
(3·10⁻⁸ m in a run sampled every millisecond). It goes over the peg from
`h ≥ 2.5·r`; between `r` and that, the string goes slack at `(r + 2h)/3`, which
the engine's slack event meets to 10⁻¹²: let go from the horizontal on a metre,
over the top with the peg at 61 cm, slack at 59.

**The page.** The pendulum, the peg — dragged with a finger or set by a
slider — the starting height dashed across both sides and, where it goes slack,
the slack height; a trail of the last 2.5 s; what just happened in words (the
peg catches the string, it goes slack, jerks taut, winds round the peg); the
three cases as buttons in the trick. **No route**: the port's
(`simulate/peg.ts`).

**Left out, and said:** the peg's thickness, a string that stretches, air.

**Checked by** `tests/unit/test_experiments.py`: the same height, energy kept
until the jerk, the threshold both sides, the slack height, the jerk's loss,
and the string wound over the peg in flight (at 55 cm) or taken off it (at
45 cm).

## Maxwell's wheel (`experiments.maxwell`)

**The exhibit.** A heavy wheel on a thin axle hangs from two strings wound round
the axle; let go, it unwinds slowly, turns round at the bottom with a jerk and
winds itself nearly back up — a large yo-yo.

**The model** (`domain/experiments/maxwell.py`), all of it a closed form. The
strings come off without slipping, so `a = g/(1 + k)`, `k = I/(M·r²)` (`I` ½·M·R²
for a disc, M·R² for a ring), the strings pull `M·(g − a)`, and `k/(1 + k)` of
the energy of motion is in the spin. **Losses:** the strings bend round the
axle and rub, a braking torque of `c·T·r` that opposes the spin both ways: the
fall at `g/(1 + k/(1 − c))`, the climb slowed at `g/(1 + k/(1 + c))`, each
climb `a↓/a↑` of the height before. The page's formula first left `c` out,
which gives 3.23 s for the fall the page shows as 3.3 (3.28; the mathematics
check, 2026-11-17). **The turn-round:** a first sketch had the
centre swing round a half-circle about the strings' ends, the textbook picture
— but the strings hang straight down and can pull only up, so nothing pushes
the centre sideways; it was dropped before it was written. Instead, as the plan
asked, the strings' stretch is the model's parameter: a spring of stiffness `s`
(both strings) stops the fall and throws the wheel back up at the same speed,
the spin going on through; it lasts `(2π − 2·atan(v·w/g))/w`, `w = √(s/M)`,
and peaks at `M·g + s·A`. The jerk itself loses nothing in the model.

**What it shows** (the default: a 0.5 kg disc of 6.5 cm on a 5 mm axle, 60 cm
of strings, `c` 3 %, `s` 10 kN/m). 98.8 % of the energy of motion is in the
spin; the fall takes 3.3 s; the jerk 22 ms at 30.7 N, 6.3 times the weight, the
strings stretched 3.1 mm (25 ms, 31.2 N and 6.4 times from slack strings); each climb reaches 94 % of the height before. A ring
of the same size puts 99.4 % into its spin.

**The page.** The wheel from the front on its strings, spokes turning, in real
time, a quarter or a twentieth (where the jerk shows); the strings' pull and
its multiple of the weight; the energy of motion split between falling and
spinning; the shape, axle, wheel, mass, strings' length, rubbing and stiffness
(logarithmic) as controls; the trick's chart, height and pull over two bounces,
sampled 400 times a second so the jerk's spike shows. **No route**: the port's
(`simulate/maxwell.ts`).

**Left out, and said:** the axle's own spin, a wobble, the strings' mass, air,
the strings winding on during the jerk itself.

**Checked by** `tests/unit/test_experiments.py`: the fall's energy, a lossless
climb back to the start, the same share lost each climb, the jerk against a
stepped spring (duration, end speed, peak to 10⁻⁹), and the closed form at its
seams.

## The chaotic pendulum (`experiments.chaos`)

**The exhibit.** A pendulum hung from the end of another; pushed gently both
swing calmly, pushed hard the lower arm flails and never repeats, and whoever
pushes it twice "the same" sees two different dances.

**The model** (`domain/experiments/chaos.py`). Two point masses on light rods,
Lagrange's equations in their usual closed form, stepped by the block's
Runge–Kutta at 1 ms; the energy is the check (in twenty wild seconds it drifts
by less than 10⁻⁷ of (m₁ + m₂)·g·(L₁ + L₂), the scale `run` divides by; against
the wild start's own 2.2 J that is 1.008 · 10⁻⁷, just over a ten-millionth,
which the check case reads). Where a light upper arm under a heavy lower one
whips round, the millisecond is cut into equal parts (`step_for`): as many as
keep each arm's turn in a step within 0.035 rad, by a bound on its rate from the
energy (all of it above the lowest hang as motion, through the inertia matrix's
least eigenvalue). The first version kept 1 ms everywhere, and the mathematics
check (2026-11-17) found the energy off by 28 % to 110 % at the page's corners:
at 50 g over 2 kg on 10 cm rods from 120°, 80 % in 10 s; cut to a seventh,
5·10⁻⁴. The default build keeps its millisecond. For small swings the two modes are
`ω² = (g/L)(2 ∓ √2)` (equal arms and masses; the general quartic's roots), and
a start in the slow mode comes back after its period. **Chaos, measured:** the
page lets go the pendulum and a twin whose upper arm is nudged (1° down to
10⁻⁵°) and draws the gap between them — angles and rates, each rate over
`√(g/L₁)` — on a logarithmic scale. The largest Lyapunov exponent is measured
Benettin's way, a twin a hundred-millionth away whose gap's growth is summed in
logarithms every tenth of a second before it is set back: from 120°/120° over a
minute, 2.82 a second whatever the gap (10⁻⁶ to 10⁻¹⁰); gently (5°/7°), under
0.01. A first version fitted a slope to one pair's gap, which gave 1.9 to 3.8
with the nudge — one stretch of one path says little — and was dropped. The
step matters as the gap does not: over half a minute 2.4 at 1 ms and 3.1 at
0.5 ms, over two minutes 2.7 (and 2.64 to 2.71 over four, at 1, 0.5 and
0.25 ms). The page measures over 30 s, after the sliders settle — four minutes
would hold the main thread for a second, three with a light upper arm — so it
shows one decimal and says it is a few tenths either way; it showed two (the
mathematics check, 2026-11-17); the port is held to the
engine with a twin 10⁻⁴ away, since at 10⁻⁸ the gap's subtraction loses eight
digits that chaos then magnifies.

**The page.** The pendulum and its paler twin with the lower weight's trail;
starts gentle, wild or nearly upside down, both arms' starts and the twin's
nudge as controls; the gap as a power of ten as they part. The trick: the gap
over twenty seconds, a straight line on the logarithmic scale, the measured
exponent and the doubling time `ln 2/λ`. **No route**: the port's
(`simulate/chaos.ts`).

**Left out, and said:** the rods' mass and the bearings' friction (one linear
damping), air; the exhibit's arms are physical pendulums, the same chaos with
other numbers.

**Checked by** `tests/unit/test_experiments.py`: the modes, the slow mode's
return, the energy, the twin's parting wild and not gently, the exponent's
independence of the gap.

## The chaotic waterwheel (`experiments.waterwheel`)

**The exhibit.** Leaking cups round a wheel, water pouring into the top one:
the wheel turns, slows, stalls, turns back, and never repeats.

**The model** (`domain/experiments/waterwheel.py`), Malkus's wheel as Strogatz
writes it (§9.1): the water's spread round the rim by its first harmonic
`A sin θ + B cos θ`, the wheel's rate `Ω`, inflow `q` at the top, leaks `K`
everywhere, the axle's brake `ν`. With `τ = K·t`, `x = Ω/K`, `y = c·A`,
`z = ρ − c·B`, `c = π·g·r/(ν·K)` these are exactly Lorenz's equations with
`σ = ν/(K·I)`, `ρ = π·g·r·q/(ν·K²)` and `b = 1` — the test integrates the
wheel's own equations in seconds and finds the engine's `x`, `y`, `z` in them to
10⁻⁸. Stepped by the block's Runge–Kutta at 0.01 τ, from rest with the water
heaped at the top and a nudge of 10⁻³.

**What it shows** (σ 10, K 0.2/s). Below ρ = 1 the wheel stands; up to
`ρ_H = σ(σ + 4)/(σ − 2)` = 17.5 steady turning at `√(ρ − 1)` (in units of `K`)
is stable, and at ρ 10 the wheel settles to it; above, it wanders — at the
default ρ 28 twenty-odd reversals in 200 s at gaps that range more than
threefold. What the page says the wheel does is read from the 200 s it shows
(`behaviour`, from the run's last third: steady, a pattern whose gaps repeat
some `p ≤ 4` on to 2 %, chaotic, or not yet settled), not from `ρ_H` alone,
which the first version did: the mathematics check (2026-11-17) found the
wheel at ρ 15–17, below `ρ_H`, still wandering after 250 of 300 s, and at
σ 15, ρ 32, above its `ρ_H`, locked into reversals at equal gaps. Above `ρ_H`
most taps stay chaotic (σ 10, ρ 20 to 200).

**The page.** The wheel with eight cups hanging upright, each as full as the
harmonic says at its place, the stream from the tap, beside Lorenz's butterfly
(`x` against `z`) drawn as the wheel runs; the tap (ρ) and the brake (σ), real
time or fourfold, the regime in words and the speed in turns a minute. The
trick's chart is the speed over 200 s and the number of reversals. **No route**:
the port's (`simulate/waterwheel.ts`).

**Left out, and said:** the cups themselves (the water is spread smoothly, only
its first harmonic counts), the wheel's tilt, splashing.

**Checked by** `tests/unit/test_experiments.py`: the wheel's equations against
Lorenz's, the three regimes and the steady rate, the reversals' spread, the
cups full at the top at rest, and what the page says from the run it shows.

**The butterfly's axes** (from 2026-12-01; Marcel: "Ja, Vorschlag … mit
schaltbar. Damit man auch für Ansicht ohne Achsen haben kann um nur den
Schmetterling zu sehen"): across, the rate `x` in turns a minute (ticks of 1, 2
or 5 times a power of ten), right of the dashed middle clockwise, left
anticlockwise (`x > 0` turns the cups, drawn at `(R·sin θ, −R·cos θ)`, the
clock's way); up, `z` in words only, "water lower down" above and "water
higher up" below (`z < ρ` makes the top cups the fuller, `cupLevel`); two rings
where the wheel would turn steadily, `x = ±√(ρ − 1)`, `z = ρ − 1`. A switch,
"Achsen", on by default and kept by the page across new settings, shows the
butterfly alone. The trail's view box follows ρ and fits the square unevenly,
so the axes are a square drawing of their own over it, placed by the same fit,
and their words are page text, not drawn.

## Foucault's pendulum (`experiments.foucault`)

**The exhibit.** A long pendulum swinging for hours whose plane turns against
the floor, knocking over a ring of pins: the floor turns under it with the
Earth.

**The model** (`domain/experiments/foucault.py`). The linear swing on the
turning Earth, `x'' = −ω₀²x + 2Ω_z y'`, `y'' = −ω₀²y − 2Ω_z x'`,
`Ω_z = Ω·sin φ`, `Ω` once a sidereal day; let go from rest it has the closed form
`ζ = A·e^(−iΩ_z t)(cos ω′t + i(Ω_z/ω′) sin ω′t)`, `ω′ = √(ω₀² + Ω_z²)` — held to
the stepped equations to 10⁻⁹ m over a hundred swings, so the page shows any
hour without stepping. **What it shows:** in Winterthur (47.5°N) 11.1° an hour
clockwise, once round in 32.5 hours; at the pole once a sidereal day (23.93 h),
at the equator never, in the south the other way.

**The page.** The pendulum from above (12 m, 50 cm swing), the plane dashed,
the bob's trail, a ring of 24 pins that fall as either end of the plane reaches
them; real time, a minute, ten minutes or an hour a second; Winterthur, the
North Pole, the equator and Sydney, or any latitude; hours gone by, the plane's
turn and the full turn's hours. The trick's chart is the turn an hour against
the latitude, a sine. **No route**: the port's (`simulate/foucault.ts`).

**Left out, and said:** air, which stops a real swing within hours unless it
is kept going; the ellipse of a careless release; Airy's extra turn of a wide
swing.

**Checked by** `tests/unit/test_experiments.py`: the closed form against the
stepped equations, the turn in Winterthur and its direction, the pole, the
equator and the south.

## The Coriolis carousel (`experiments.coriolis`)

**The exhibit.** Two people opposite each other at the edge of a turning
platform roll a ball across; it curves away and misses, though nobody pushes
it. Seen from outside there is no curve to explain.

**The model** (`domain/experiments/coriolis.py`), two things to throw, both in
closed form. A sliding puck keeps its velocity — the throw plus the seat's own
`Ω × r` — and goes straight seen from outside. A rolled ball must keep up with
the turning surface under it; the friction that keeps it rolling turns its
velocity at `(k/(1+k))·Ω`, 2/7 of the platform's rate for a solid ball, so seen
from outside it runs on a circle (checked against the closed form's own
derivative). Turned back by `−Ω·t` either is what a rider sees; the puck's
turned-back path is held to the stepped Coriolis and centrifugal equations to
10⁻⁹ m. **The lead:** where the ball leaves the edge (by bisection on the
distance) against the other seat; the aim that hits it, found by scanning the
aim a degree apart for a true change of the miss's sign — not its jump from
+180° to −180° where the ball leaves past the thrower's own seat, which a
plain bisection had first taken for a hit — then bisecting.

**What it shows** (2 m radius, 6 rpm, a 3 m/s throw). A straight throw misses
the other seat by 86° clockwise as the riders see it; aiming 50° ahead hits
(a rolled ball, 43°). Too fast a platform for too slow a throw: no aim does.

**The page.** The carousel from above riding along or from outside, the seats
and the aim, the path drawn as the throw replays; a puck or a ball; aim, speed
and the platform's turns a minute; the miss, the flight's time, and "Aim
ahead" setting the lead. **No route**: the port's (`simulate/coriolis.ts`).

**Left out, and said:** rolling resistance and slipping (the ball rolls from
the start), the ball's size, air.

**Checked by** `tests/unit/test_experiments.py`: the riders' view against the
stepped equations, the straight puck and the ball's 2/7 turn, the misses and
the leads.

## Newton's cradle (`experiments.cradle`)

**The exhibit.** Five steel balls on strings, just touching. Let one fall and
one flies off at the far end; two in, two out; after a while the middle ones
swing too.

**The model** (`domain/experiments/cradle.py`). Each ball a pendulum along its
arc, neighbours pushing only where they overlap, by Hertz's law
`F = K·δ^{3/2}` with `K = (4/3)·E*·√R*` for two equal steel balls, damped
Hunt and Crossley's way, `(1 + α·δ̇)` with `α = 8(1 − e)/(5e)` per metre a
second (Flores et al.), so a lone pair meeting at 1 m/s parts with `e` of that
speed. Not the ball cannon's damping, which divides by the speed a contact
closed at: the cradle's balls touch at rest, their contacts close at next to
nothing, and that damping glued the row. Stepped by Runge–Kutta, a
millisecond while all swing free; while any two press or are closing on each
other within two milliseconds' travel, a microsecond at a time, and the rest
of the millisecond in one step once none are (the whole millisecond in
microseconds cost four times the work for the same swings to a tenth of a
degree over twenty seconds). **The impact:** swung down free until the first
pair is near, then followed a microsecond at a time until every contact has
stayed open for 200 µs.

**What it shows** (25 mm steel balls, 15 cm strings, `e` = 0.95, one lifted
by 30°). The ball comes in at 0.63 m/s; the contact lasts 0.2 ms at nearly
900 N; 97 % of the energy the collision leaves is in the last ball (89 % of
what came in, 8 % going into the dents) and the first bounces back a little.
With 0.1 mm between the balls they meet one pair at a time: 99.9 % of what is
left, but only 87 % of what came in, every hit taking its share. The page said
"97 % of the energy" without saying of which (the mathematics check,
2026-11-17).
Two lifted leave as a train of two waves, the last at 0.70 m/s and the next at
0.49 m/s, 97 % between them (92 % of what came in) — the solitary waves of a Hertzian chain, which a
heavier striker sends as a train. With `e` < 1 what stays in the row grows
until all swing (the middle ball 2.5° wide in the fourth second); with
`e` = 1 it stays nearly still — the row's coming together is the losses'
doing.

**The page.** The row from the front, the balls in the chart's colours;
how many are lifted, touching or 0.1 mm apart, three speeds, the angle and
`e`; the first collision's far share, length and largest force, and every
ball's speed after it; a chart, second by second, of each ball's widest
swing. The loop spends at most 10 ms a frame stepping: a row pressing on
itself for long stretches is a thousand steps a millisecond, and the clock
slips a moment rather than the page stutter (said under "How it is
computed"). **No route**: the port's (`simulate/cradle.ts`); the engine's
`run` is not ported, the test samples the port's steps the engine's way.

**Left out, and said:** the strings' stretch and the frame's give, the balls
rolling and twisting, air.

**Checked by** `tests/unit/test_experiments.py`: a gapped row against one in,
one out exactly; the touching row's momentum and energy kept at `e` = 1 and
its far share; a lone pair's peak force against Hertz's closed form; the
page's figures — 97 %, 99.9 %, 0.2 ms, under 900 N, 0.70 and 0.49 m/s, 2.5°
against nearly nothing.

## The gravity well (`experiments.well`)

**The exhibit.** A wide funnel, almost flat at the rim and ever steeper
towards the hole; a ball pushed off at the rim circles for a long time, ever
lower and faster, and drops in.

**The model** (`domain/experiments/well.py`). The wall `z = −k/r`; a small
ball rolling without slipping, its spin 2/5 more inertia (`T = (7/10)·m·v²`,
the sphere exhibit's way, every push along the wall moving it at 5/7);
Lagrange's equations in `(r, φ)` on the surface, stepped by Runge–Kutta a
millisecond at a time. Rolling resistance `C·N` against the motion, `N` the
wall's whole push: the weight's share across it and what holds the ball on its
curved path (meridian convex, parallel concave), faded below 1 mm/s as on the
sphere. A lap is counted where φ crosses a whole turn, interpolated within the
step; its radius is the time-mean over the lap. **Why Kepler:** on a circle
`r·φ̇² = (5/7)·g·k/r²`, an inverse square, so `T² = 28π²r³/(5gk)` exactly.
Off the circle the steepness `1 + z′²` and the wall's curvature enter, and
the path is a turning rosette, not an ellipse.

**What it shows** (k = 0.01 m², rim 40 cm, hole 3 cm, `C` = 0.002, started
at 0.9 of the rim). The circle at the start takes 0.44 m/s and 5.1 s a lap;
at the hole 0.12 s, 42 times less for twelve times nearer. From that circle
the ball drops in after 46 s and 75 laps, 42 of them in the last 10 s, every
lap within 3 % of Kepler's period for its mean radius, and its top speed more
than three times the start's: braked, it runs faster (a satellite's drag
paradox). Without resistance, pushed at 0.30 m/s, the nearest point turns 40°
a lap. The defaults were picked from a sweep: at `C` = 0.003 and
k = 0.005 m² the first lap already fell a fifth of the way in, and laps
strayed 10 % from Kepler; the chosen pair spirals for 46 s.

**The page.** The funnel from above (rings 2 cm of height apart, crowding
where it is steep) with the whole track, and cut through from the side;
the push's speed and direction, the rolling resistance, real time or four
times faster; "Circle" pushes off at the circle's speed; laps, the last lap's
time, the distance and speed; a chart of every lap's time against its mean
distance beside Kepler's circle. **No route**: the port's (`simulate/well.ts`);
the engine's `run` is not ported, the test samples the port's steps the
engine's way.

**Left out, and said:** the ball's spin about the wall's normal and every term
of its radius over the wall's curvature, air; a coin, which rolls on its edge
and leans.

**Checked by** `tests/unit/test_experiments.py`: energy and angular momentum
without resistance to 10⁻⁹ over 30 s; the circle held to 1 µm and its period;
the 40° rosette; the spiral's laps against Kepler; its time to the hole
against an independent Simpson count of the circles' energy drained by
`C·N·v` (46.09 s against the engine's 45.90 s); the speed-up ten laps apart.

## The resonant rods (`experiments.resonance`)

**The exhibit.** Steel rods of different lengths clamped upright in a table a
motor shakes a little; at one beat one rod swings wide and the others hardly
stir.

**The model** (`domain/experiments/resonance.py`). Each rod a clamped-free
beam, only its first mode kept: `β₁` found by bisection on
`cosh β·cos β = −1` (1.8751), the shape 1 at the tip, its participation
`Γ = ∫φ/∫φ²` by Simpson (1.566), both held to the textbook; `ω₀ =
β₁²/L²·(d/4)·√(E/ρ)` for a round rod. **Its own weight**: standing upright, a
rod carries it along its length, which softens it — the mode's Rayleigh
quotient loses `ρAg·∫(L − x)·φ'²`, so `ω² = ω₀² − Λ·g/L`,
`Λ = ∫(1 − ξ)·φ'²/∫φ²` = 1.571. Against Rayleigh–Ritz in twelve polynomials
that is the frequency to 0.01 % for the exhibit's rods (by hand, 2026-11-18),
and where `ω²` reaches nothing it puts the buckling load `ρAgL³/(EI)` at
`β₁⁴/Λ` = 7.87, within half a per cent of Greenhill's 7.837; such a rod is
refused. The first version left the weight out, and its rods rang up to 10 %
high (the mathematics check, 2026-11-17). The table `Y·sin θ`, `θ̇ = Ω`; per
rod `q̈ + 2ζω·q̇ + ω²·q = −Γ·ÿ_b`, stepped by Runge–Kutta a millisecond at a
time with the drive held through each step (a sweep moves it between steps;
the neglected `Ω̇` term is a few thousandths at 0.05 Hz/s). The steady swing
in closed form; the live swing `√(q² + (v/ω)²)`.

**What it shows** (six 2 mm steel rods, 1.0 to 0.5 m, ζ = 0.01, the table
1 mm each way). They ring at 1.27, 1.61, 2.09, 2.78, 3.84 and 5.58 Hz, their
weight taking 10 % from the metre rod and 5 % from the 80 cm one. In step with
the 80 cm rod its tip swings 78 mm, the neighbours at most 4; 3 % off, 26 mm.
From rest a swing grows to 1 − 1/e in `1/(ζω)`, 7.6 s at 2.09 Hz. A sweep from
1 Hz at 0.05 Hz/s gives the same rod only 38 mm, half, and at 2.3 Hz. The page measures a rod's swing as `√(q² + (v/Ω)²)`, at the drive's
frequency, which a steady swing keeps exactly; the first version took the
rod's own `ω`, and the mathematics check (2026-11-17) found the dashed record
of a sweep up to 4.6 times above the steady curves for rods driven well above
their tone (and the sweep's widest at 40 mm).

**The page.** The rods on their table (the table's millimetre true to scale,
which is the point), each rod's frequency under it; the table's beat, a sweep
from 1 to 6.5 Hz that records every rod's swing, "Settle", real time or four
times faster, the damping; the widest swing; the steady curves of all rods
with the sweep's record dashed over them and a line at the beat. The chart is
redrawn every half second of the run, not every frame: its points made the
page stutter. **Sound**, muted until switched on (Marcel's call, 2026-11-15):
`shared/lib/use-tones.ts`, one sine per rod at its frequency seven octaves up
(162 to 714 Hz), as loud as it swings; no audio graph exists while off, the
context is closed when switched off, nothing is stored. **No route**: the
port's (`simulate/resonance.ts`); the engine's `run` is not ported, the test
samples the port's steps the engine's way.

**Left out, and said:** the higher modes (the second at 6.27 times the
first), the rod's stiffening at wide swings, the table's give.

**Checked by** `tests/unit/test_experiments.py`: β₁, β₁² and Γ against the
tables; the second mode's ratio found independently; Λ found again from the
shape by differences, its buckling load against Greenhill's, the tenth and the
twentieth the weight takes; the six frequencies; the 78, 4 and 26 mm; the
stepped swings settling on the closed form within 1 %; the build-up to
1 − 1/e in 7.6 s; the sweep's 38 mm at 2.3 Hz, the widest `|q|` itself; a rod
driven at 5.0 times its tone measured as it swings.

## The gyroscope wheel (`experiments.gyroscope`)

**The exhibit.** A heavy wheel hung on a string by one end of its axle: still,
it drops; spun, it stays up and wanders slowly round the string. Beside it a
suitcase hiding such a wheel tips sideways when carried round a corner.

**The model** (`domain/experiments/gyroscope.py`). Lagrange's heavy symmetric
top with the axle's end as the fixed point; the wheel a hoop (`I₃ = m·r²`,
`I₁ = m·r²/2 + m·d²` about the pivot). Euler's angles; `ω₃` and `p_φ` kept,
so `φ̇` follows from `θ`, and only `θ` (with `ψ` beside it for the drawing) is
stepped by Runge–Kutta, a millisecond at a time. The steady turn at a tilt is
the slow root of the quadratic; level, `m·g·d/(I₃·ω₃)`. A run stops where the
axle hangs within 10° of straight down: the equations hold there, the string
would long have swung.

**What it shows** (2 kg hoop of 30 cm on a 15 cm axle, 200 rpm, level). Still,
it hangs nearly straight down after 0.37 s. Spun, it turns once round the
string in 8.1 s, and twice as slowly spun twice as fast; let go from rest it
keeps that pace on average to half a per cent, dipping 3.2° — the turning
point of energy and the two kept momenta, `2I₁mgd·u² − L₃²·u − 2I₁mgd = 0`,
`u = cos θ` — and nodding 4.4 times a second, its track arches with points
at the starting height. The suitcase turned a quarter turn a second: 5.9 N·m
across, 600 g at the end of a metre rule.

**The page.** The wheel on its string seen a little from above, one spoke
coloured so the spin shows; under it the axle's dip against its turn over the
last round; the spin, the tilt at release, released at rest or already
circling, real time or four times slower; the round's time, the nods a
second, the dip, the suitcase's torque. **No route**: the port's
(`simulate/gyroscope.ts`); the engine's `run` and `energy_j` are not ported
(the page shows neither; the energy is held in Python), the test samples the
port's steps the engine's way.

**Left out, and said:** the string's swing and stretch, friction in the
bearing and at the string, air; spokes and hub beside the hoop.

**Checked by** `tests/unit/test_experiments.py`: the drop in 0.37 s; energy
to 10⁻⁸ over 20 s and a steady release keeping its tilt to 10⁻⁶ degrees; the
8.1 s round, its halving, the mean pace; the dip against the kept quantities'
quadratic to 0.02°; the 4.4 nods a second; the 5.9 N·m.

## The chain and the arch (`experiments.arch`)

**The exhibit.** An arch of loose stones, no mortar, that carries itself and a
load once the keystone is in; beside it a chain hanging between two hooks,
whose shape, upside down, is the best shape for an arch.

**The model** (`domain/experiments/arch.py`), Heyman's: masonry takes no
tension, friction holds, the stones do not crush. The centre line
(semicircle, pointed — two arcs of the span's radius — or the upside-down
chain `y = h − a·(cosh(x/a) − 1)` through the springings and as high as the
semicircle) is cut into equal stones by joints across it; a stone's weight is
its quadrilateral's, at its centroid; a load stands on the extrados. Left of
joint `j`, the support's `(H, V)` and its moment `M` about the first joint,
with the weights, give `e_j = −M̄_j/N_j`, all linear in `(H, V, M)`. The arch
stands if some `(H, V, M)` keeps `|e_j| ≤ t/2` everywhere; the least `λ` that
keeps `|e_j| ≤ λ·t/2` is found exactly: for a fixed `V`, a polygon in `(H, M)`
cut from a box by every joint's two half-planes, `λ` bisected 40 times; `V`
is half the load when the load is symmetric and otherwise found by 40 golden
steps (the least `λ` over `V` is quasi-convex, the feasible set convex). The
drawn line crosses the joints at the polygon's centroid's `e_j`; joints within
2 % of the widest reach are marked (amber standing, red breaking), from a
reach of half the thickness up.

**What it shows** (2 m span to the centre line, 25 cm stones, 16 of them).
A semicircle needs `t/R` ≥ 0.1075 (Milankovitch 1907; 0.10746 in 100 stones,
0.107 in 16): at 10 cm on its metre it breaks, where a pointed arch stands.
A catenary arch of sixteen stones over 2 m keeps its line within a hundredth
of half the thickness from 3 cm thick to 50; at the slider's 2 cm it is 0.014,
the straight stones' own bend telling against so thin a line. The reach goes
with the thickness over the span (16 stones: under a hundredth from a
seventieth of the span to about a third) and with the stones' number (eight
stones at 5 cm: 0.018). The page said "however thick" (the mathematics check,
2026-11-17). A load at the quarter point breaks the semicircle at 80 % of
its own weight, the catenary arch at 141 %; at the crown the catenary arch
has no limit in this model (the thrust line fits as two straight struts).

**The page.** The arch from the front with its stones, abutments, the thrust
line, the marked joints and the load's arrow; the shape, the thickness, the
stones, the load (to twice the arch's weight) and where it stands, the
upside-down chain on demand; the safety `1/λ`, the push at the foot as a
share of the weight, the arch's weight. A new topic, "equilibrium", for the
overview's filter. **No route**: the port's (`simulate/arch.ts`), held to the
engine exactly, the bisection and the golden section included.

**Left out, and said:** sliding, crushing, the abutments' give, and what
happens after the hinges form: the page shows where an arch opens, not how it
falls.

**Checked by** `tests/unit/test_experiments.py`: the chain's rise and ends;
the catenary arch's line within 1 % at four thicknesses; Milankovitch's
0.1075 and the 16 stones' 0.107; the semicircle falling and the pointed arch
standing at 10 cm; the quarter-point loads, 80 % and 141 %.

## The Chladni figures (`experiments.chladni`)

**The exhibit.** A square metal plate fixed at its middle on a shaker, sand on
it, the shaker's tone rising slowly; at certain tones the plate rings and the
sand runs into lines, a different pattern each time.

**The model** (`domain/experiments/chladni.py`). Kirchhoff's thin plate with
free edges, ν = 0.3. Ritz's method on products of normalised Legendre
polynomials up to degree 20 on `[−1, 1]²` (a free edge's conditions are the
energy's own, so any complete basis serves); the 1D integrals by
Gauss–Legendre, exact; the stiffness matrix per symmetry kind — even or odd
across each middle line, and for equal parities kept or changed by the swap
of x and y — and its eigenpairs by cyclic Jacobi rotations (the mass matrix
is the identity in this basis). Rigid motions (κ ≈ 0) are dropped by κ > 1,
the lowest true κ being about 11. λ = 4√κ. Each mode is scaled to 1 at its
largest on a 41-point grid and signed positive at the middle. Shaken at its
middle, only the doubly even, swap-kept modes move there and are driven; the
answer is `|Σ φ_k·φ_k(0)/(μ_k·(ω_k² − Ω² + 2iζω_kΩ))|`, ζ = 0.002, with
`μ_k = ∫φ_k² = Σ c²` the mode's mass (the products are orthonormal). The first
version left `μ_k` out, which made the answer hang on each mode's scale: the
mathematics check (2026-11-17) found the middle's swing at the fourth tone,
711 Hz, at 2.0 % of the lowest tone's; it is 4.7 % (test).

**What it shows.** Leissa's free square plate: 13.468, 19.596, 24.270,
34.801, 61.093, 63.686 to the third place. The driven modes of a 24 cm, 1 mm
steel plate ring at 102, 269, 517, 711, 1186, 1266, 1455, 1973, 2346 and
2529 Hz — 2.62 and 5.05 times the lowest, no harmonics. The lowest tone of all
(13.468, the twist) has a still middle and is not driven. Ten driven modes at
degree 20 agree with degree 24 to 0.1 in λ.

**The route.** `GET /experiments/chladni` (under the budget) sends the driven
modes as Legendre coefficients, the same for every plate: its size and steel
only scale the tones, which the page does. Computed once a process (about two
seconds), cached after. `write-test-fixtures.py` calls it with the chair (its
`FETCHED`), and `test_page_fixtures.py` knows that the plate's build comes
with the defaults while its modes come from the route.

**The page.** The plate from above with 2500 grains on a canvas; the tones as
buttons, the shaker's tone on a logarithmic slider, the sand strewn again; a
sound switch (off by default, `use-tones.ts`, one voice at the shaker's tone,
loud at a resonance); the plate's nearest tone and the middle's swing against
its swing at the lowest tone. **The sand is a drawing rule**, said so on the
page: a grain drifts down the swing's slope and is tossed in proportion to the
swing where it lies; the swing is worked out on an 81-point grid and read
between. The preview is a canvas, so the preview test accepts one.

**Left out, and said:** the shaker's hold (its mass and stiffness shift the
tones), the plate's thickness beside its size, and how sand really jumps.

**Checked by** `tests/unit/test_experiments.py`: Leissa's six values; driven
modes moving the middle and every other kind still there; the three tones and
their ratios; the swing on the ring mode's node under 2 % of the middle's.
`tests/api`: the route's modes lowest first, 24.270 at the bottom.

## The floating top (`experiments.levitation`)

**The exhibit.** A small top with a magnet in its disc, spun on a plate over a
base with a ring magnet in it; lifted slowly with the plate, it leaves it and
floats, spinning, a few centimetres up. Only a top of the right weight does:
the toy is tuned with washers on the spindle, and a warm room undoes it.

**The model** (`domain/experiments/levitation.py`; Berry 1996, Simon,
Heflinger and Ridgway 1997). A still magnet over fixed ones flips or slides
(Earnshaw). The spinning top's magnet stays against the field it sits in and
turns slowly with it (the adiabatic approximation), so its energy is
`U = m·g·z + μ·|B|`: it is pushed towards a weaker field, whose minimum free
space allows. The ring's field on its axis is exact, an outer solenoid minus
an inner one, `B = μ₀M/2·[F_r₂ − F_r₁]`, `F_a = f_a(z + t) − f_a(z)`,
`f_a(u) = u/√(u² + a²)`, with its slope and curvature in closed form; off the
axis Laplace's equation gives `|B| = B + r²·(B′²/B − 2B″)/8` to second order.
The balance is `m·g = −μ·B′`; it holds up and down where `B″ > 0` and sideways
where `B′² > 2·B·B″`, both only in a window found on a millimetre grid to
30 cm and bisected 60 times at each edge; the balance is bisected likewise
above the window's foot, where the lift only falls. It bobs at
`√(μB″/m)/2π` and drifts round at `√(μ(B′²/(4B) − B″/2)/m)/2π`. Ferrite loses
0.2 % of its magnetisation a kelvin, the base's and the top's alike, so a
warming scales the lift by `(1 − 0.002·ΔT)²`.

**What it shows** (an illustrative ferrite ring 10 cm across, a 3 cm hole,
1.5 cm high, M = 320 kA/m; the top's magnet 2 cm³ of it, μ = 0.64 A·m²). The
window runs from 4.36 to 4.81 cm and holds a top of 23.11 to 23.81 g, a margin
of 3 %. Its foot is the lift's peak, so a heavier top lands; a lighter one
balances only above the window, held upright but not sideways, and slides
off. The exhibit's top of 23.5 g floats at 4.6 cm, bobs at 1.5 Hz and drifts
round at 0.6 Hz. Two kelvin warmer move the window 0.8 % towards lighter tops
and never its heights; three and a half kelvin warmer the top lands, four and
a half colder it slides off. Turned with the field instead (a still magnet),
no height holds it.

**The page.** The top over the ring, cut through its axis, with the window's
band and the top where it is: floating, lying on the ring, or slid past the
rim; the top's weight in hundredths of a gram and the room's warming; the
floating height, the lightest and the heaviest top, the bobbing and the
drifting; a chart of the lift against the height with the top's weight, the
window's two edges and the balance. Topic "equilibrium". **No route**: the
port's (`simulate/levitation.ts`), held to the engine exactly, the grid and
the bisections included.

**Joins the experiment of the week** on `SECOND_SERIES`, with the second series.

**Left out, and said:** the spin itself (taken fast enough for the magnet to
follow the field and slow enough for the axis to follow its turns; that speed
window is the paper's, not computed), the air, the top's wobble, and any
particular toy's magnets.

**Checked by** `tests/unit/test_experiments.py`: the axis field against a
dipole's far up and its slope and curvature against differences; the window's
heights and masses, the 3 %, the exhibit's height and frequencies; the foot as
the lift's peak; landing and sliding off; the warmings of 3.5 and 4.5 K and the
0.8 % that leaves the heights; and Earnshaw, no height for a magnet turned with
the field.

## The slow LC circuit (`experiments.circuit`)

**The exhibit.** A physics room's classic, built large: a capacitor, a coil on
a closed iron core, a battery, a changeover switch and a meter with its zero in
the middle. On the battery the switch charges the capacitor; thrown over to
the coil, the capacitor discharges through it and the needle swings one way,
back through zero and back again, about once a second, each swing smaller,
for some ten seconds. Marcel asked for it (2026-11-15, "Ich habe Mal etwas von
Schwingkreis gehört"); no Technorama exhibit was found for it, so its page says
it comes from the classroom.

**The model** (`domain/experiments/circuit.py`). Round the loop
`L·di/dt + R·i = q/C` with `i = −dq/dt`: `L·q̈ + R·q̇ + q/C = 0`, the damped
spring's equation with `L` the mass, `1/C` the stiffness and `R` the friction.
Solved exactly from `q₀ = C·U₀` at rest: with `ω₀ = 1/√(LC)` and `γ = R/2L`,
`q = q₀·e^{−γt}·(cos ω_d t + γ·sin(ω_d t)/ω_d)` and
`i = q₀·ω₀²·e^{−γt}·sin(ω_d t)/ω_d` while `γ < ω₀`; `cosh`/`sinh` (with
`β = √(γ² − ω₀²)`) above the critical `R = 2·√(L/C)`, `1` and `t` exactly at
it. Creeping, the growing exponential is taken out first,
`e^{(β−γ)t}·(1 ± e^{−2βt})/2`, so `βt` of 10¹⁰ does not overflow, and `expm1`
keeps `sinh(βt)/β` exact as `β` shrinks to the edge. The swings counted are the
needle's peaks of at least a tenth of the first, each `e^{−γπ/ω_d}` of the one
before.

**What it shows** (an illustrative build: 200 H with 90 Ω of wire on a closed
iron core, 125 µF of film capacitors, 10 V). A period of 0.99 s; 21 swings
before the needle's peaks fall under a tenth, after some 10 s; at most 7.5 mA,
0.24 s after the switch. A swing there and back keeps 64 % of the energy, and
after 10 s 1 % is left. From 2530 Ω it no longer swings (with 300 Ω 7 swings,
with 1000 Ω 2). Four times the capacitance doubles the period; the battery
changes only the size. Its twin: 200 kg on a spring of 8000 N/m with a
friction of 90 N·s/m.

**The page.** The circuit as a diagram — battery, switch, capacitor with its
charge's signs, the coil and its iron core, the resistance, the meter's
needle — over the spring that obeys the same equation, its block out as far as
the capacitor is charged; a throw of the switch, pause and recharge, real time
or a quarter of it; a bar of where the energy is (capacitor, coil, heat) and
the time, current and voltage. Rebuilding (the coil 20–400 H, the capacitor
20–1000 µF, the resistance 10–4000 Ω, the battery 1–20 V) recharges it and
says whether it swings, with the period, the swings, the strongest current,
the quality and the critical resistance, and the needle's current over three
of its slowest decay times. "The trick" has the energy in the capacitor, in
the coil and both together over time. Topics "oscillation" and "electricity",
lesson `second_order`. **No route**: the port's (`simulate/circuit.ts`), held
to the engine exactly in all three regimes and a hair either side of the edge.

**Joins the experiment of the week** on `SECOND_SERIES`, with the second series.

**Left out, and said:** the iron core's losses (its magnetisation lags, eddy
currents) and its saturation (a fixed `L`), the capacitors' leakage; the
meter's resistance is counted in `R`.

**Checked by** `tests/unit/test_experiments.py`: the exhibit's period, swings,
current, critical resistance, quality, decay and energy, and its spring twin;
the closed form against the loop's equations stepped (RK4) swinging, at the
edge exactly and creeping back; the three solutions meeting at the edge; the
energy account to 10⁻⁹ (Simpson's heat) and the 64 % and 1 %; four times the
capacitance, twice the battery; fewer swings with more resistance, no turning
back over the edge and no overflow far out.

## The falling plates (`experiments.plates`)

**The exhibit** (2026-11-15, the first of stage 4, local feedback entries
#20–28; inspired by "Fallende Platten" at the Technorama). A tall column of
magnets in two rows, north and south taking turns, a narrow gap between them;
plates of copper, of aluminium and of aluminium cut with slots dropped into
the gap sink through it slowly, though none of them is magnetic; the slotted
one falls much faster.

**The model** (`domain/experiments/plates.py`). The plate thin and slow, its
currents in its plane, their own field left out; the magnets' field
`B₀·cos(k·z)` along the fall and the same across the plate. In a rectangular
piece `W × h` the currents are then exact, all four edges included: the
charge `φ` solves Laplace's equation with no current through the edges, and
with the field over the piece written as a cosine series
`b₀ + Σ b_m·cos(mπy/h)` the mean `b₀` drives nothing and each other term a
loop known in closed form (`cosh`, `sinh` across the width). The brake is the
heat over the speed: `c = σ·d·[W·(∫B² − h·b₀²) − Σ h·b_m²·tanh(q_m·W/2)/q_m]`,
`q_m = mπ/h` — the endless sheet's part exactly, the edges' as a series whose
terms fall as the fifth power of their number; `_edge_terms` takes forty
times as many as reach the field's own wavenumber and the width's, and 400
more, so the rest changes the brake by under 10⁻⁸ anywhere in the bounds
(2.4·10⁻¹⁰ at worst, measured against 20 000 more). A whole plate is one
piece; slots leave teeth, each a piece (the spine is counted as cut). The fall
uses the brake's mean over the poles, `⟨b_m²⟩ = (2B₀/h)²·(C_m² + S_m²)/2` in
closed form, and `m·v̇ = m·g − c̄·v` then has the exact solution; the fall
time is Newton's from past the root, where the fall's convexity brings it
down without overshooting. The page draws the currents from the stream
function, `J = (∂ψ/∂y, −∂ψ/∂x)`, zero on every edge and in the slots.

**What it shows** (an assumed build: magnets 20 mm high, 0.15 T in the gap,
90 cm of fall, plates 10 × 12 cm and 3 mm, the pure metals). Copper through
in 5.9 s at 15 cm/s, aluminium in 12.3 s at 7.3 cm/s — 0.48 of copper's
speed, as copper conducts 1.6 times as well but is 3.3 times as heavy — the
slotted aluminium in 1.8 s at 53 cm/s, plastic freely in 0.43 s. The whole
plates keep 85 % of an endless sheet's brake, the slotted one 12 %: a seventh,
and it falls 7 times as fast. The thickness cancels exactly; a wider plate
falls a little slower (half as wide, faster, by under a fifth). Brass, a
quarter of copper's conductivity at nearly its weight, falls 3.8 times as fast.
Each plate is at its speed within a few hundredths of a second; the copper
turns not quite half a watt (0.49 W) into heat; the currents' own field stays
under 4 % of the magnets'. The brake ripples by 5 % as a whole plate passes
the poles and not at all for the slotted one, whose twelve teeth sit a
quarter period apart.

**The page.** The column from the front, schematic: four gaps with their
magnets in the chart's red and green, the four plates let go at once, a
stopwatch each, real time or a quarter; beside it one plate up close, riding
along with it, the field passing behind it in bands and its eddy currents in
front, coloured by the way they turn (a canvas, the stream function on a
4-pixel grid from twelve loops). Rebuilding (the field 0.05–0.4 T, a magnet
10–50 mm high, a plate of copper, aluminium, brass or plastic 1–10 mm thick,
whole or cut into teeth 2–60 mm high) moves the column for the race too and
times the reader's own plate, with its terminal speed, its share of the
brake, mass, heat and time constant, and a chart of its time through the
column over the height of a tooth, between the whole plate and no magnets at
all (the time, not the terminal speed: fine teeth would reach theirs only far
below the column's end). Where the currents' own field passes a tenth of the
magnets' — fine teeth, fast — the page says so, as the model leaves it out. "The trick" has the four
plates' times over the field. Topic "electricity", lesson `first_order`. **No
route**: the port's (`simulate/plates.ts`), held to the engine to 10⁻⁹ over
three columns and eight plates, the currents' stream function included.

**Joins the experiment of the week** on `SECOND_SERIES`, with the second series.

**Left out, and said:** the field's true shape and its fraying at the column's
ends (its strength is an assumption), the currents' own field, the spine of
the slotted plate, the air (the plastic plate falls freely), the guides'
friction.

**Checked by** `tests/unit/test_experiments.py`: the four plates' times and
speeds, the ratios the page states and the heat; the ripple, and the mean
against a sampled period; the brake against the heat the currents make,
summed over the plate on a grid from the stream function (to 2·10⁻³); teeth
as wide as can be against `1 − sinc²(kh/2)`, the endless strip's closed form,
written in the test; the fall against Newton's law stepped (RK4), and with the
rippling brake at every depth the same fall time to a thousandth; the
thickness, the width, finer slots and brass; the currents never crossing a
slot or an edge, and none in plastic; the refusals.

## The bouncing ball (`experiments.bounce`)

**The exhibit** (2026-11-16, the second of stage 4, local feedback entry #22;
inspired by "Hüpfende Stahlkugel" at the Technorama). A steel ball and a
table-tennis ball over a hard plate; dropped, each clicks on it ever faster
until the clicks run together and stop. The steel ball clicks much longer.

**The model** (`domain/experiments/bounce.py`). A strike keeps the share `e`
of the speed (the restitution, constant). Between strikes the ball flies
straight up and down with its weight and the air's quadratic drag, solved
exactly: up `v = v_T·tan(atan(v₀/v_T) − g·t/v_T)` to
`v_T²/(2g)·ln(1 + v₀²/v_T²)`, down `v = −v_T·tanh(g·t/v_T)`, written with
`log1p`, `expm1` and `ln cosh u = log1p(2·sinh²(u/2))` so that the last tiny
hops do not cancel. Flight after flight until one is shorter than 0.1 ms; the
rest of the series, `2u/(g·(1 − e))` for a ball thrown back at `u`, in closed
form, the air long negligible there. At a strike's own moment the state is the
one leaving it.

**What it shows** (from 30 cm: a steel ball of 20 mm, 33 g, `e = 0.95` on
hardened steel, an assumption; a regulation table-tennis ball, 2.7 g, 40 mm,
`e = 0.92`, which with the air rises from 305 mm to 240 mm, at the lower limit
of the 240–265 mm the rules of table tennis demand of today's balls, dropped
onto a standard steel block: ITTF Technical Leaflet T3, *The Ball* (2018), B.7,
240–260 mm for celluloid. The first version said 230–250 mm and its middle;
the mathematics check, 2026-11-17, found it). The steel ball lands after
0.25 s, rises to 27 cm and lies still after 9.6 s, 75 of its bounces longer
than a hundredth of a second; the table-tennis ball rises to 24 cm and is
still after 5.2 s, with 44. The air carries the table-tennis ball whole at
8.6 m/s and the steel one at 60 m/s: the steel ball's second flight over its
first is its restitution, 0.95; the table-tennis ball's is 0.89, not 0.92.

**The page.** The plate with the two balls at true scale (never smaller than
a dot) and, below, a strip with every strike on a time line, lit as it comes;
let go together, real time or a quarter, a count of strikes each. **Sound**,
off until switched on (`shared/lib/use-clicks.ts`, the tones' rules: no audio
graph while off, the context closed when turned off, nothing stored): a
knock at each strike, as loud as the strike was hard, the steel one at
2800 Hz, the hollow one at 1100 Hz; the quickest strikes, many to a frame,
knock once. Rebuilding: one of the two balls with its restitution 0.5–0.98 and
the height 5–100 cm (the height moves the race too), the time until still,
the bounces over 0.01 s, the first rise and flight, the rhythm and the
terminal speed, and the ball's height over time. "The trick" has the time
until still over the restitution for both, and without air
(`√(2h/g)·(1 + e)/(1 − e)`). Topic "momentum". **No route**: the port's
(`simulate/bounce.ts`), held to the engine to 10⁻⁹ over seven balls and
heights, from a dull one with 10 strikes before the closed-form rest to one with
723.

**Joins the experiment of the week** on `SECOND_SERIES`, with the second series.

**Left out, and said:** the restitution's dependence on the speed; the time on
the plate at each strike (under 0.1 ms), which in reality ends the series with
a buzz before its sum; spin; the plate giving way.

**Checked by** `tests/unit/test_experiments.py`: the two balls' times, counts,
rises, terminal speeds and rhythms, and the rules' 240 mm; every flight
against the weight and the air's drag stepped (RK4), the drop and the first
three; a ball the air cannot touch against the geometric series, its flights
each `e` times the last; the turn at each strike keeping `e` of the speed, the
ball never below the plate, and still after the sum; the refusals.
`shared/lib/use-clicks.test.ts`: silent while off, a knock per click at its
pitch and level, the context closed when turned off, and said where there is
no Web Audio.

## The overhang (`experiments.overhang`)

**The exhibit** (2026-11-16, the third of stage 4, local feedback entry #23;
inspired by "Ausladungen – wer kommt am weitesten raus" at the Technorama).
Nine identical wooden blocks and an edge, no glue: how far out can the top one
reach? Most build even steps and stay short of a block's length.

**The model** (`domain/experiments/overhang.py`). Rigid blocks of one length,
one to a layer; a layer holds while the centre of mass of it and all above lies
over its footing (where it overlaps the block below; the table's top, edge at
zero, for the lowest), its ends included. The furthest stack is built from the
top, the `k`-th block from the top `1/(2k)` over the next: `H_n/2`. Even steps
`1/(n + 1)`, the lowest block that far over the edge too, put the whole
stack's centre on the edge first and reach `n/(n + 1)`; with the lowest block
set back to `1/2 − (n − 1)/(2n)`, even steps of `1/n` reach `(2n − 1)/(2n)`,
nine 0.94 — the page said "in even steps only 0.9" without the first condition
(the mathematics check, 2026-11-17). In lengths; the blocks are 20 × 4 cm only to draw and measure.

**What it shows.** Nine blocks reach 1.41 lengths, 28.3 cm; four already more
than one (1.04); even steps 0.9 with nine, 0.94 with the lowest set back,
never a whole length. One length
takes 4 blocks, two 31, three 227, four 1674. The furthest stack stands at
every edge at once: a block pushed a breath further out tips its own layer and
every one below it, so the whole stack goes over the table's edge.

**The page.** The stack from the front over the table, each block dragged
(pointer) or moved with the arrow keys (a millimetre, a centimetre with
Shift; each block a slider for a screen reader, its overhang in cm), 1 to 20
blocks; each layer's centre of mass a dot on its footing, green where it
holds, red where it tips, and the part from the lowest failing layer up drawn
turned 9° about the end of the footing it passed; the overhang in cm; flush,
even steps and furthest at a press. "The trick" has the blocks one, two,
three and four lengths take, and the furthest and the even reach over the
number of blocks. Topic "equilibrium". **No route**: the port's
(`simulate/overhang.ts`), held to the engine over the furthest and even
stacks of 1 to 20, eight stacks that hold or tip, one a block off its footing,
and nine reaches. The preview pushes the nine out to the furthest and back,
every stack on the way holding (each condition is linear along it).

**Joins the experiment of the week** on `SECOND_SERIES`, with the second series.

**Left out, and said:** stacks with several blocks to a layer, some as
counterweights, which reach further (Paterson and Zwick); friction (the blocks
only tip); the wood giving way; a shaking hand.

**Checked by** `tests/unit/test_experiments.py`: the furthest stacks of 1 to
20 against `H_n/2` in exact fractions, nine at 1.41 (28 cm), three short of a
length and four past it; even steps at `n/(n + 1)` and, the lowest set back,
at `(2n − 1)/(2n)`, holding, and tipping a step wider; the blocks for one to four lengths; the furthest stack at every
edge at once and a nudge tipping its layer and all below; a blind search of
20 000 random stacks of three and of four, none holding past the harmonic; the
refusals.

## The Cartesian diver (`experiments.diver`)

**The exhibit** (2026-11-16, the fourth of stage 4, local feedback entry #24;
inspired by "Kartesischer Taucher" at the Technorama). A small glass tube,
open below, with a bubble of air that just keeps it afloat in a bottle of
water. Squeezed, the bottle sinks it; let go, it rises; in between there is a
depth where it would hover, and it never stays there.

**The model** (`domain/experiments/diver.py`). The bubble by Boyle's law,
`V = V₀·p₀/(p₀ + Δp + ρ·g·z)`, `Δp` the hand's squeeze; buoyancy less weight
`ρ·g·(V_g + V) − m·g`; the hover depth where it vanishes,
`z* = (p₀·V₀/(m/ρ − V_g) − p₀ − Δp)/(ρ·g)`, unstable (the lift falls with
depth). The motion with half its volume of water dragged along and a blunt
tube's quadratic drag (`c_d = 1`), Runge–Kutta at 2 ms with the squeeze as it
is at each step; past the surface it floats there, past the bottom it lies.

**What it shows** (an assumed diver: 3 g of glass, 1.2 cm³, 2 cm³ of air,
12 mm across, in 30 cm of water). It floats on 0.19 g of spare buoyancy and
hovers with a bubble of 1.81 cm³; a squeeze of 10.9 kPa sinks it from the top,
and under 7.9 kPa it rises even from the bottom. Each kilopascal of squeeze
lifts the hover depth 10.2 cm (`1/(ρ·g)`). Half a centimetre off the hover
depth, at 9, 10 or 10.5 kPa, it goes all the way, up or down, within 10 s.

**The page.** The bottle with its water and the diver (drawn larger, its
bubble's share of the tube following Boyle), the hand's push as arrows, the
hover depth dashed while it lies in the bottle; a slider for the squeeze
(0–25 kPa, keys for fine steps), the motion running all the time, paused or
sent back to the surface; whether it floats, rises, hovers (for now), sinks
or lies on the bottom, its depth, speed and bubble. Rebuilding (air
1.85–2.5 cm³, water 10–100 cm) restarts it, with the spare buoyancy, the
bubble it hovers with, the squeezes that sink it from the top and lift it from
the bottom, and the hover depth over the squeeze. "The trick" has buoyancy
less weight over depth for 9, 10 and 11 kPa, each crossing zero falling. The
preview's hand squeezes and eases off around 9.4 kPa. Topic "equilibrium",
lesson `second_order`. **No route**: the port's (`simulate/diver.ts`), held to
the engine over six runs of 1500 steps (both ways off the hover depth, from the
surface unsqueezed and squeezed hard, a deep bottle, a heavy wide diver in a
short one), the bubble, the lift, the hover depths and the figures.

**Joins the experiment of the week** on `SECOND_SERIES`, with the second series.

**Left out, and said:** the water that must run into the tube before the
bubble shrinks; the water's and the bottle's give; the air in the neck,
whose pressure is the hand's squeeze here; the diver poking out at the
surface; temperature.

**Checked by** `tests/unit/test_experiments.py`: the spare buoyancy, the
hover bubble, the two squeezes and the 10.2 cm a kilopascal; Boyle's
`p·V` kept; the lift vanishing at the hover depth, lifting above and pulling
below; all the way up or down from half a centimetre off, floating
unsqueezed and lying on the bottom squeezed hard; the steps against the same
equation written in the test and stepped twenty times finer; the refusals.

## The glass-bead rainbow (`experiments.rainbow`)

**The exhibit** (2026-11-16, the fifth of stage 4, local feedback entry #25;
inspired by "Glasperlen-Regenbogen" at the Technorama). A wall coated with
tiny glass beads, lit by a lamp beside one's head: round the shadow of one's
head a coloured ring, red outside and blue inside, brighter within — a
rainbow half the size of the sky's. The first exhibit about light, and with it
the topic "light".

**Colour, for every light exhibit** (`domain/experiments/colour.py`). A
spectrum at 81 wavelengths (380–780 nm, 5 nm) becomes the eye's `X, Y, Z` by
the CIE 1931 observer, the CIE's own table every 5 nm (360–830 nm, CIE
018:2019), straight between its steps. The multi-lobe fit of Wyman, Sloan and
Shirley (2013) was used first and dropped in the mathematics check
(2026-11-17): it halves `x̄` past 680 nm, so a laser at 690–700 nm and the red
end of the rainbow came out orange; with the table every wavelength from
610 nm on is the screen's pure red (test). Then the screen's linear red, green
and blue by the sRGB matrix, relative to the lamp's own white (each channel
divided by the lamp's: the eye takes its lamp as white), a channel below zero
shown as zero, a colour brighter than white dimmed as a whole, and sRGB's
curve. Lamps are Planck's glowing bodies by their temperature. Mixing an
out-of-gamut colour with grey of its own brightness was tried first and
dropped: it keeps the brightness exactly but makes a spectral red a dull
crimson.

**The model** (`domain/experiments/rainbow.py`). A ray meeting a bead of
index `n` at `b` of its radius off centre goes in at `sin i = b`, on at
`sin r = b/n`, is reflected once at the back and leaves `θ = 4r − 2i` from the
straight way back to the lamp (below zero: across that way, to the other
side). The largest `θ`, at `cos² i = (n² − 1)/3`, is the rainbow angle; it
exists for `1 < n < 2` and closes to nothing at `n = 2`. The index by Cauchy,
`n(λ) = n_D + B·(1/λ² − 1/λ_D²)`, `λ_D` the sodium line. The ring as seen: the
bead's face in 2000 rings of equal area, each ring's light (Fresnel's
reflectance `R` for both polarisations, `(1 − R)²·R` each, averaged; inside,
the ray meets the surface at `r`, where it reflects what it does at `i`
outside) spread evenly over the angles between its edges' rays, in bins of
0.1°; blurred by a lamp of 0.25° radius (the sun's), light blurred below zero
folded back; over each bin's solid angle; and per bin the colour of the lamp's
light (3000 K) by every wavelength's profile, exposed so that the ring's
brightest bin is the screen's brightest.

**What it shows** (soda-lime glass, `n_D = 1.52`, `B = 4200 nm²`; water
1.333 and 3140 nm²). The glass ring at 21.1°, from violet at 19.9° to red at
21.4°, 1.5° wide; water's at 42.1°, 1.9° wide: the glass ring is half the
sky's (the ratio 0.50). The rainbow ray meets a glass bead 75 % out; of the
light meeting the bead 5.5 % leaves after one reflection, and 24 % of that
within a degree of the rainbow angle. The angle falls with the index: 42.5° at
1.33, under 0.1° at 1.99; at `n = 2` a ray near the centre comes straight
back, off only by a term in `b³`.

**The page.** One bead, much enlarged, in a dark room (both themes alike):
the lamp's light from the left, a fan of 19 rays through it bunching where
they leave, the rainbow ray dashed, the chosen ray bright or split into seven
colours, and the angle it leaves at from the way back. Beside it the wall as
one sees it, a canvas coloured from the ring's bins round the shadow of one's
head and shoulders, at a fixed 50° to its edge so that the ring visibly
shrinks and grows, its radius written on it. A slider for where the ray meets
the bead (0–99 % of the radius), a button to the rainbow ray, whether the ray
comes back inside the ring, at it, or across the way back; the angles in, on,
out and the rainbow angle. Changing the material (water drop or glass bead,
which set the index and the dispersion; the index 1.30–1.95, keeping the
dispersion) gives the ring's radius, its two edges and width, where the
rainbow ray meets the bead, the light back after one reflection and the share
near the rainbow angle, and the angle out over where the ray meets the bead for
violet and red. The ring is recoloured from 81 wavelengths (about 50 ms) on a
deferred value, so the slider never waits for it. "The trick" has the rainbow
angle over the index from 1.30 to 1.99. The preview sweeps a ray across a
glass bead's face. Topic "light", no lesson (geometry, not a motion). **No
route**: the ports' (`simulate/colour.ts`, `simulate/rainbow.ts`), held to the
engine over the observer, five lamps through three filters, the screen's
mapping, and four beads (glass, water, a dense one at 1.9, one without
dispersion at 1.3): angles, shares, traced paths, profiles, the ring's colours
and the figures.

**Joins the experiment of the week** on `SECOND_SERIES`, with the second series.

**Left out, and said:** the beads' size (in very small beads the waves widen
the ring and add faint rings inside it); light reflected twice or more inside
or not at all; the wall behind the beads; the screen's own deviations from
sRGB, so the colours are close, not exact.

**Checked by** `tests/unit/test_experiments.py`: the observer's peak at 555 nm
and its sum against the CIE's table; equal energy, illuminant A and the
Planckian locus at 6500 K within 0.002; the lamp's own light white and a
spectral red shown red; a negative channel to zero and a bright colour dimmed
whole; the glass and water rings, their edges, widths and the half; the ring
shrinking to nothing at 2; the rainbow angle against a search over the face;
the traced ray against Snell's law and `4r − 2i`; Fresnel's 4 % straight on;
the profile's light against Simpson's rule over the face, dark past the red
edge, brightest at the rainbow angle; the ring red outside, blue inside and
whitish within; the refusals.

## Why the sky is blue (`experiments.sky`)

**The exhibit** (2026-11-16, the sixth of stage 4, local feedback entry #26;
inspired by "Warum ist der Himmel blau" at the Technorama). A long tube of
water made faintly cloudy with particles far smaller than the wavelength, a
white lamp shining in at one end: from the side the tube is bluish by the
lamp and white, yellow and orange further along; seen through the far end the
lamp is orange. The blue sky and the red setting sun for the same reason.

**The model** (`domain/experiments/sky.py`, colours by `colour.py`). Rayleigh
scattering `β(λ) = β₅₅₀·(550 nm/λ)⁴`, the cloudiness given as `β₅₅₀` per
metre; the light going on `S(λ)·e^{−β(λ)·x}` (Beer–Lambert); the side light at
`x` what is scattered there, `(550/λ)⁴·e^{−β(λ)·(x + a)}` relative to `β₅₅₀`,
`a` the tube's half-width it still crosses to the wall; the end light
`e^{−β(λ)·L}`. The lamp a 3000 K glow, each colour relative to its white. The
sky: the air's optical depth straight up 0.097 at 550 nm, scaled as `1/λ⁴`;
the sun at height `h` through Kasten and Young's air mass `m` (37.9 at the
horizon), its light `S·e^{−m·τ}`; the sky straight overhead as sunlight
scattered once at every height on its way down, `(e^{−τ} − e^{−m·τ})/(m − 1)`
for an air whose density falls alike for every wavelength, written with
`expm1` so that it holds at `m = 1` (`τ·e^{−τ}`), and turned into the eye
through `Θ = 90° − h`, which Rayleigh's `1 + cos²Θ` weighs: `(1 + sin²h)/2`
of the sky with the sun overhead, half with it on the horizon. The first
version left it out and drew the evening sky up to twice as bright against
noon's (the mathematics check, 2026-11-17); the colours do not change. The sun a 5778 K glow above
the air, taken as white. **Ozone** (added the same day, Marcel's "Ja" after a
side agent found the sky overhead at sunset nearly white without it): the
layer absorbs rather than scatters, most in the orange (the Chappuis band,
strongest at 600 nm), `T₃ = e^{−m₃·σ(λ)·N}`. `σ` is measured, Serdyuchenko et
al. (Atmos. Meas. Tech. 7, 2014) at 223 K, the layer's cold, from the MPI-Mainz
UV/VIS Spectral Atlas, averaged over each 5 nm around the engine's 81
wavelengths (`OZONE_CROSS_SECTION_E21_CM2`); `N` 300 Dobson units. The layer is
a thin shell 22 km up, `m₃ = 1/√(1 − (R/(R + H))²·cos² h)`; it lies above
nearly all the air, so the sun's light and the sky's, which is that light
scattered further down, both carry `T₃`. A switch on the page takes it out.

**What it shows** (an assumed tube: 1 m long, 6 cm across, `β₅₅₀` 1.5 per
metre). Blue (450 nm) scatters 4.4 times as strongly as red (650 nm); half the
blue is gone after 21 cm, past 54 cm the side light holds more red than blue;
the end lets through 28 % as bright as the lamp, 3.5 % of its blue and 46 % of
its red. The side light fades along the tube; cloudier, the end goes redder
while the side by the lamp stays blue. The sun at the horizon keeps 3 % of its
light (4 % without the ozone), orange; overhead it is near white. The sky
overhead at noon is sky blue, more green in it than red (the sun's spectrum and
the eye's, not violet). Ozone's optical depth straight up is 0.041 at 600 nm;
the sun's light crosses 12 times as much of it at the horizon, where it takes
39 % of the orange: with it the sky overhead at sunset stays blue, without it
it is almost white.

**The page.** The tube in a dark room: the lamp, the side as a gradient from
65 places, each place's colour as bright as the screen allows (the caption
says the tube darkens in reality), the window at the end in the colour that
comes through, and marks where half the blue is gone and where red wins while
they lie in the tube. A slider for the cloudiness (0.1–4 per metre), the
figures beside it. Lengthening the tube (0.2–3 m) with the side light along
it for blue, green and red, crossing where it turns yellowish. "In the sky":
the sun's height (0–90°) with the sky overhead in its colour, as bright as
against the sky with the sun overhead, and the sun's disc in its own; the air
mass and how much of the sun's light, its blue and its red reach the ground,
and a switch for the ozone layer with how much of the orange it takes.
"The trick" has the sun's blue and red at the ground over its height. The
preview's tube clouds over and clears again. Topic "light", lesson
`first_order` (Beer–Lambert is the first-order decay). **No route**: the port's
(`simulate/sky.ts`), held to the engine over three tubes (the exhibit's, a long
cloudy one, a short clear wide one) at four places each, eight heights of the
sun (one where the air mass is within a hair of 1) with the ozone and without,
and the light scattered down at exactly one air and near it.

**Joins the experiment of the week** on `SECOND_SERIES`, with the second series.

**Left out, and said:** light scattered more than once (it whitens a very
cloudy tube and the horizon); larger particles that scatter every colour
alike (milk); the direction of scattering, which changes only the brightness;
for the sky, dust and haze (which redden the sunset further), the sun below the
horizon (the sky overhead then lit only high up, through more ozone still),
and how much ozone there is, which changes with the season and the place.

**Checked by** `tests/unit/test_experiments.py`: the 4.4, the 21 cm and the
54 cm, the light at the end; the side light along the tube and the end light
adding up to all the lamp's, by Simpson's rule, at every tenth wavelength; the
tube blue by the lamp and orange at the end, redder when cloudier, fading
along; the air mass at the horizon, overhead and against `1/sin h` high up;
the sun near white overhead and orange at the horizon with 3 % left, 4 %
without the ozone; the sky overhead against its integral over the heights, at
one air exactly too; sky blue at noon and almost white at sunset without the
ozone; the ozone band strongest at 600 nm, its 0.041 straight up, its shell
once overhead, against `1/sin h` high up and 12 times at the horizon, its 39 %
of the orange there, the sun's and the sky's light both carrying it, and the
sunset sky blue with it; the refusals.

## The double slit (`experiments.slits`)

**The exhibit** (2026-11-16, the seventh of stage 4, local feedback entry #27;
inspired by "Doppelspalt-Experiment" at the Technorama). A laser on a plate
with two narrow slits and a wall behind: a row of bright and dark stripes, not
two bright lines. Cover one slit and the stripes go, a broad patch is left —
bright where the two made it dark.

**The model** (`domain/experiments/slits.py`, colours by `colour.py`).
Fraunhofer, the wall far away: each slit of width `a` sends `sinc(β)`,
`β = π·a·sin θ/λ`, the pair `2·sinc(β)·cos(α)`, `α = π·d·sin θ/λ`; the
intensity the square, relative to the middle of the pair's pattern,
`sinc²(β)·cos²(α)`, and one slit covered `sinc²(β)/4`; a point `y` on the wall
at `L` at `sin θ = y/√(y² + L²)`. Bright stripes at `sin θ = k·λ/d`, dark at
`(k + ½)·λ/d`. The laser's colour is its wavelength's (`colour.matching`), its
brightest channel full, scaled by the intensity; white light is a 3000 K
lamp's spectrum with every wavelength its own pattern, by `colour.seen`, so
the middle is the lamp's white.

**What it shows** (a red laser, 650 nm, slits 0.25 mm apart and 0.05 mm wide,
the wall 2 m behind). Stripes 5.2 mm apart, the first dark 2.6 mm beside the
middle; one slit's middle band 26 mm to its first dark, nine bright stripes
within it, the fifth lying on that dark and missing; at the pair's first dark
stripe one slit alone gives 97 % of its own middle; one slit lights the middle
a quarter as brightly as two. With white light the middle is white and the
red's first dark blue. Fraunhofer holds to a per cent of the middle once the
wall is more than 35 times `a²/λ` away, 13 cm here (0.8 %; at 30 times 1.1 %): summed
strip by strip on each strip's own path, the near field included, the formula
is off by about `10·(a²/λL)²`. The slit's width sets it, not the spacing (the
spacing's own term is the same for both slits and drops out), so the sliders'
corner of 1 mm and 0.5 m is off by only 0.3 %, while 0.2 mm slits at 400 nm
need 3.5 m. Nearer than that the page says so; it had named `d²/λ` and said
nothing (the mathematics check, 2026-11-17).

**The page.** The setup, small, in a dark room (the beam in the laser's
colour, the second slit shown covered when it is), and under it the wall as
one sees it: a canvas strip, a column per place, across one slit's middle
band and a half again at the reddest light (`1.5·λ·L/a` at 700 nm, so a
colour change shows the stripes widen while the frame stays), its scale in
millimetres. Laser or white light, the laser's wavelength 400–700 nm, a
switch to cover one slit; whether stripes show and how far apart, the figures
beside. Changing the slits (spacing 0.1–1 mm, width 0.02–0.2 mm, each slider
stopping short of the other, the wall 0.5–5 m) with the brightness along the
wall for two slits and one. "The trick" has one slit open and two side by
side at the same brightness. The preview's laser runs through the colours.
Topic "light", no lesson (a pattern, not a motion). **No route**: the port's
(`simulate/slits.ts`), held to the engine over four pairs of slits (the
exhibit's, a wide pair near the wall, a far one, one barely wider apart than a
slit) and three lasers: intensities, stripes, colours, both patterns and the
figures.

**Joins the experiment of the week** on `SECOND_SERIES`, with the second series.

**Left out, and said:** the wall's nearness; the laser beam's width and
spread, which make the stripes fade up and down; the slits' edges and
thickness; polarisation.

**Checked by** `tests/unit/test_experiments.py`: the 5.2 and 2.6 mm, the 26 mm
band and its nine stripes, the 97 %, the quarter in the middle and the tenth
of a metre; the pattern against Huygens' waves summed strip by strip (400 to
a slit) for two slits and one; dark stripes dark where one slit lights the
wall with at least 40 % of its middle, bright stripes four times one slit; the
missing stripe; the laser's colour, white light's white middle and blue at
red's dark; the refusals.

## Beats (`experiments.beats`)

**The exhibit** (2026-11-16, the eighth and last of stage 4, local feedback
entry #28; inspired by "Schwebung" at the Technorama). Two tuning forks on
their sounding boxes, alike but for a small rider clamped to one fork's
prongs: struck together they sound as one tone that slowly swells and fades;
slide the rider and the swelling quickens or slows.

**The model** (`domain/experiments/beats.py`). Each fork rings down as
`e^{−t/τ}`, both struck alike, so the sum is `½·e^{−t/τ}·(sin 2πf₁t +
sin 2πf₂t) = e^{−t/τ}·cos(π·(f₁ − f₂)·t)·sin(π·(f₁ + f₂)·t)`, its loudness
`e^{−t/τ}·|cos(π·(f₁ − f₂)·t)|`, peaking `|f₁ − f₂|` times a second. The prong
a clamped beam in its first mode, `1 + cos βL·cosh βL = 0`, `βL = 1.8751`, its
shape `φ` scaled to 1 at the tip, where the prong weighs a quarter of its mass
(`∫φ² = ¼`); a rider `m` on each prong at `s` along it slows the fork by
Rayleigh's estimate with the mode kept, `f₂ = f₁/√(1 + m·φ(s)²/(m_prong/4))`.

**What it shows** (an assumed fork: 440 Hz, prongs of 20 g, ringing down in
6 s; a 1 g rider 30 % up the prongs). The second fork at 439.18 Hz: 0.82
beats a second, one every 1.22 s, 3.2 cents apart, 23 beats while the sound
falls to a hundredth; the same gram at the tip, 38 Hz down. Rayleigh comes
out 0.04 % above the exact frequency of a beam with a mass at its end for 1 g
at the tip, under 0.4 % for 5 g.

**The page.** The two forks (their prongs blurred as wide as they swing, the
rider drawn on the second), their pitches, and under them the sum around now
over 12 ms, a slow motion of a few swings; under that the loudness over ten
seconds since the strike, both together and one alone dashed, now marked. A
button to strike, a switch for the sound (off at first; `useTones` plays the
two forks and the ear makes the beats), whether they wait, ring or have died
away, the two pitches, the beats and the time between them. Moving the rider
(0–2 g, from the stem to the tip) gives the second fork, the beats, the time
between them, the cents and the beats heard, and the loudness over ten
seconds. "The trick" has the beats over the rider's place for 0.5, 1 and 2 g.
The preview strikes again every nine seconds, silent. Topics "oscillation" and
"perception", lesson `second_order` (each fork a damped oscillator). **No
route**: the port's (`simulate/beats.ts`), held to the engine over the mode's
shape, three forks (the exhibit's, a low heavy one ringing long, a high light
one ringing short) with five riders each, and the loudness and the sound over
five seconds.

**Joins the experiment of the week** on `SECOND_SERIES`, with the second series.

**Left out, and said:** the sounding boxes and the room; the rider's own pull
on the mode's shape; the prongs' coupling and the stem; the ear, which hears
fast beats as roughness and then as two tones.

**Checked by** `tests/unit/test_experiments.py`: the 439.18 Hz, 0.82 Hz,
1.22 s, 3.2 cents and 23 beats, and the 38 Hz at the tip; the mode's root and
its quarter by Simpson's rule; Rayleigh against the exact beam with a mass at
its end, solved by bisection in the test; the sum against the mean tone times
the beating envelope, and ten silences in four seconds at 2.5 beats; a rider
at the stem or of no mass in tune, the pitch falling along the prong; the
refusals.

## The Wilberforce spring (`experiments.spring`)

**The exhibit.** A weight on a long coil spring, four nuts on arms at its
sides. Pulled down and let go, it bobs; the bobbing dies away while the weight
starts to twist, until it only twists, and then the bobbing comes back, over
and over. Moving the nuts tunes it: in one place the exchange is complete,
elsewhere partial. A lecture demonstration since Wilberforce (1894); no
exhibit like it was found at the Technorama (its explorer, 2026-11-23), so the
page stands without the "inspired by" line (`docs/plan.md`, "The third
series").

**The model** (`domain/experiments/spring.py`), Berg and Marshall's
(*Am. J. Phys.* 59 (1991) 32, §II, read from the scanned article): a massless
spring of stiffness `k` against stretch and `δ` against twist, the weight's `m`
and `I`, and a linear coupling `ε·z·θ/2` in the energy, so
`m·z'' = −k·z − ε·θ/2` and `I·θ'' = −δ·θ − ε·z/2` (their Eqs. 1–3), plus one
linear damping `c` on both. `z` counts down from where the weight hangs at
rest (gravity only sets that place), `θ` the twist. Stepped by the block's
Runge–Kutta (`numerics.rk4`) at 1 ms. `I = I₀ + 4·m_n·r²`: the body and four
nuts, each a point at its radius `r`, which is the page's slider. **The modes**
are the roots of the 2 × 2 system, their Eq. (7), the faster first (their ω₁,
ω₂); a mode alone starts from `z₀ = (2I/ε)(ωᵢ² − ω_θ²)·θ₀` (Eqs. 28–29), and
the energy goes over and back once in `2π/(ω₁ − ω₂)` (`ω_B = ω₁ − ω₂`, after
their Eq. 12; `None` with no coupling, where two free motions drift in and out
of step but hand nothing over). **Tuned** when `ω_z = ω_θ`, `I = δ·m/k`;
detuned, the share a pull hands to the twist is Rabi's
`4c²/((ω_z² − ω_θ²)² + 4c²)`, `c = ε/(2√(m·I))`.

**The page's spring** is Berg and Marshall's Leybold pendulum, their values
corrected for the spring's mass (§III): `m = 0.5164 kg`, `k = 2.80 N/m`,
`δ = 7.86·10⁻⁴ N·m`, `ε = 9.27·10⁻³ N` (§V), and `I = 1.45·10⁻⁴ kg·m²` with
the nuts 20 mm out. The nuts' 10 g each and the body's `I₀ = 1.29·10⁻⁴ kg·m²`
are the page's own choice, made so their measured `I` falls at 20 mm; the paper
does not give the nuts.

**What it shows.** Over and back in 27.3 s, all of it reaching the twist
(Rabi's share 99.9998 %); a run pulled down 2 cm puts 99.8 % into the twist at
half a beat (13.6 s), the rest the coupling's energy and the sampling. The
nuts tune it at 20.0 mm (19.976 mm: the paper's pendulum is that close to
tuned, ω_z = 2.32855 against ω_θ = 2.32824 rad/s). At 35 mm only 48 % goes
over and the bobbing returns after 19.9 s; at 15 mm 94 %. Rabi's share is of
the normalised amplitude: the twist's energy at its peak in a run differs by
the two rates' mismatch (43 % at 35 mm against Rabi's 48), so the page says
"about". A mode alone keeps `z/θ` fixed to 10⁻⁶ over 30 s; its start is the
paper's `z₀ = ±0.0168·θ₀` (their Eqs. 36–37).

**The page.** The weight from the front, the coils stretching with `z` and the
four arms turning with `θ` (those behind faint), drawn in millimetres with the
spring shortened. A hand takes the weight: down and up pull (±6 cm), sideways
twists (the arm's end follows the finger, ±half a turn); let go, it runs.
Four starts: pulled down 2 cm, twisted 1 rad, the faster and the slower mode
(twisted 1 rad and pulled as Eq. 28/29 says, scaled back to 6 cm if a far
detuned mode asks more). Real time or threefold; bars of the bobbing's and the
twist's share of everything put in (the coupling's share at the start
included). Tiles: the two periods alone, where the nuts tune it, and, held
back until the page has run half a beat from "Pulled down" or the reader asks,
the beat and the share. The nuts (15–40 mm) and the damping are sliders. The
trick: the two shares over two beats, the sentence with beat and share, Rabi's
formula, and the share along the arm. **No route**: the build comes with
`/experiments/defaults` and everything shown is the port's
(`simulate/spring.ts`), held to the engine by `engine-cases.json` (six cases:
every start, a hand with no coupling at a coarse step, detuned and damped, a
far detuned mode scaled back); `write-test-fixtures.py` lists it as
`UNROUTED`.

**Left out, and said:** the spring's mass beyond the third added to the
weight's, the pendulum swing a long spring can also take (Berg and Marshall's
§I, Freier and Anderson's third mode), every nonlinearity of a real coil; air
beyond the one linear damping.

**Checked by** `tests/unit/test_experiment_spring.py`: the modes as roots of
the 2 × 2 system, the paper's Eq. (12) to 0.2 % when tuned, the whole exchange
at half a beat, Rabi's share against a run, a mode alone trading nothing, the
loop against the tests' own integrator, the energy kept and fading as
`e^(−ct)`, the refusals; every figure of the prose against the German
catalogue; the browser cases' reach.

**The check** (five cases, 2026-11-23), every source Berg and Marshall's
article, quoted from the scan
(`http://faraday.physics.utoronto.ca/PHY182S/WilberforceRefBerg.pdf`, the
copy Wikipedia links; cited by its DOI): the faster and the slower mode, each
timed on the page's loop from the paper's Eq. (28)/(29) start against
`2π/ωᵢ` from Eq. (7) as printed (2.574328 s and 2.842581 s, 5 · 10⁻¹²); the
beat tile against `2π/(ω₁ − ω₂)` from Eq. (7) (27.27920 s, rounding only); the
beat against the paper's measured `ω_B = 0.232 rad/s` (27.08 s; the model's
27.28 s is 0.7 % off, their ε having been worked out with the measured
ω = 2.31 where k/m gives 2.33 rad/s, both within their ±0.02; 2 % allowed);
and the energy of their Lagrangian kept over 60 s from a 2 cm pull
(0.560000 mJ, 10⁻¹³). "Set it up" sets the nuts and the damping and lets the
weight go as the case says.

## Kapitza's pendulum (`experiments.kapitza`)

**The exhibit.** A stiff rod with a weight at its end on a pivot that a motor
shakes up and down by a centimetre, some forty times a second. Switched off,
the rod stood upright falls over; shaken, it stands upside down, and nudged it
wobbles back to the top. No line names the museum: no Kapitza pendulum was
found among the Technorama's exhibits (`docs/plan.md`, "inspired by" only where
it holds).

**The model** (`domain/experiments/kapitza.py`). A point mass on a light rod
of length `l`, the pivot at `y = a·cos ωt` below its middle (y down, as Landau
and Lifshitz and Fowler's notes write it), `θ` from hanging: in the pivot's
frame `θ'' = −(g + a·ω²·cos ωt)/l · sin θ − c·θ'`, stepped by the shared
Runge–Kutta (`numerics.rk4`, imported) at a hundredth of the drive's period,
never longer than 1 ms (`step_for`): the step a whole share of the period, so
the drive's phase falls on the same steps every period. **The top's
stability** is the engine's own, not Kapitza's: near `θ = π` the equation is
Mathieu's, and `monodromy` steps the two columns `(1, 0)`, `(0, 1)` of the
linearised equation through one period in 1000 steps; its eigenvalues, the
Floquet multipliers, are both inside the unit circle exactly when
`|tr M| < 1 + det M` (`det M = e^(−cT)`, Liouville, which a test holds to
10⁻¹⁰). `least_frequency_hz` halves the bracket from half to twice Kapitza's
frequency 40 times; `swing_up_band_hz` finds the two edges of the hanging
rod's parametric resonance about twice its own frequency the same way, `None`
where the damping holds the rod even there. Kapitza's averaged potential
`U/m = −g·l·cos θ + (a·ω·sin θ)²/4`, his bound `a²ω² > 2gl` and his slow
rates `Ω² = a²ω²/(2l²) ∓ g/l` are there for the page's words and chart, and
`floquet_rate_top` reads the exact slow rate off the multipliers. The stroke
is kept below 0.3 of the length (`MAX_SHARE`): past about 0.45 the top turns
unstable again however fast the shaking (Mathieu's `b₁` curve), and below it
"stable from the least drive on" holds, which the halving relies on.

**What it shows** (the default: 20 cm, 1 cm, 40 Hz, damping 0.3/s). Kapitza's
bound is 31.52 Hz, the multipliers' 31.54; the drive holds the top, and the
rod wobbles about it in 1.15 s. The exact boundary lies above Kapitza's by
about `(7/32)(a/l)²`: without damping 0.002 % at a/l = 0.01, 0.055 % at 0.05,
0.86 % at 0.2, and it meets DLMF's series of `a₀(q)` to 10⁻¹¹ at the first two and to
7.5 · 10⁻⁷ at the third (the series cut at q⁸). Damping raises it a little
(0.3/s: by 1.1 · 10⁻⁶). Hanging, the rod swings at 1.11 Hz and swings itself up between
2.14 and 2.34 Hz at the page's damping (2.126 to 2.351 Hz without), DLMF's
`b₁` and `a₁` to 10⁻¹².

**The page.** The rod on its post, the motor's block, the upright dashed; the
pivot drawn where it is, or, above six shakes a second on the screen (where a
60 Hz screen would strobe it), as the blur of its travel, true to scale. The
motor a switch, its frequency (1–200 Hz) and the stroke (1–40 mm, at most 0.3
of the length) as sliders; "Stand upright" (3° off the top), "Nudge" (2 rad/s,
one way then the other), and the weight held by mouse or finger; real time, a
tenth and a twentieth. Three presets: fast and fine (40 Hz, 1 cm), slow and
wide (9 Hz, 4 cm, visible in real time), swing up (2.23 Hz from hanging). The
verdict (stands, falls, swings up) and the least drive by Floquet and by
Kapitza are held back until the motor has held the rod or not for three
seconds, or the reader asks. A change of drive starts the drive's clock again
with the rod where it is, so the drive stays the engine's `cos ωt` on that
clock. The trick: Kapitza's potential over a whole turn, gravity's hill, the
shaking's two hollows and their sum, with the top in the middle; the two least
drives and their gap; the largest Floquet multiplier's size at the top (below
one, the top holds); the swing-up band in words. **No route**: the port's
(`simulate/kapitza.ts`), which computes the multipliers in the browser too
(the least drive is some 80 periods of stepping, debounced). The port holds
`advance`, the engine's `run` steps exactly (`t = i·h`), which the page's
frame loop counts on; `simulate.test.ts` builds `run` from it and compares the
trajectory with the engine's in every case, so the contract covers the stepping
the page does (2026-11-23, the dead-code check: a `run` only the test called
went).

**Left out, and said:** the rod's own mass (a real rod is a physical pendulum;
its length here is the reduced length `I/(m·d)`, as Butikov notes), a motor
that slows under the load, play in the pivot, air beyond the linear damping,
and strokes past 0.3 of the length, where the top's upper limit lies.

**Checked by** `tests/unit/test_experiment_kapitza.py`: the default and its
31.5 Hz, the three gaps and `(7/32)(a/l)²`, the step, Liouville's
determinant, the boundary against DLMF's `a₀(q)` at three strokes, the slow
wobble by the multipliers against Kapitza's, the multipliers' pairs, the
potential's hill and hollow, the band and its preset, what it refuses, the
cases' figures and their words in all seven languages.

**Its checks' four** (2026-11-23). Landau and Lifshitz, *Mechanics* §30
(problem 1), could not be read: the archive's copy is lending-only. Its bound
is quoted from Butikov, *Am. J. Phys.* 69, 755 (2001), Eq. (7), read in the
author's PDF, and from Fowler's UVa notes, which follow Landau's §30 (they
point out its misprint on p. 95). The cases hold the least drive at
a/l = 0.01 to Kapitza's 157.61 Hz (2.2 · 10⁻⁵ above it, the expansion's next
term; within 5 · 10⁻⁵); at a/l = 0.2 to the edge of Mathieu's stable region
from DLMF 28.6.1's `a₀(q)` (7.9478 Hz, 7.5 · 10⁻⁷; derived: the change of
variables `ωt = 2z`, `λ = −4g/(lω²)`, `q = 2a/l` is the step); the page's
time loop, strobed once a period, wobbling about the top in 1.1483 s against
Butikov's Eq. (10), 1.1486 s (3.0 · 10⁻⁴, within 3 · 10⁻³: Kapitza's
averaging drops terms in `(a/l)²` and `(Ω/ω)²`); and the swing-up band's
width, 0.22469 Hz, from DLMF 28.6.2 and 28.6.3's `a₁` and `b₁` (derived, to
3 · 10⁻¹²). Butikov's "more precise" lower boundary,
`m_min = √(−2k(1 − k))` (his parametrically forced pendulum, Eq. (5)), comes
from a truncated trial function and gives `(8/32)(a/l)²` where Mathieu's
series gives `(7/32)`; the cases use the DLMF's. Mathieu's parameter `a` is
written λ in the cases, so it is not the stroke. "Set it up" sets the rod,
the stroke, the drive (and switches the motor on), the damping and where the
rod starts, and lets it go.

## The metronomes that agree (`experiments.metronomes`)

**The exhibit.** Five metronomes on a light board that rests on two empty
cans, all set to one tempo and started at random: they tick out of step, and
in less than a minute all swing together while the board rocks along. With the
board on the table they never come together.

**The source, read before building** (2026-11-23). `docs/plan.md` named
Pantaleone, *Am. J. Phys.* 70 (2002) 992, from memory; it holds. Read in the
author's proof copy (University of Alaska Anchorage,
`…/physics-and-astronomy/_documents/metro.pdf`): the model is his Eq. (1) and
(6) (a van der Pol escapement, the board's inertial force), the board's
motion his Eq. (5), the coupling `β = (m·r/(M + 2m))·(r·m/I) = x₀ω²/g`
(Eqs. (11)–(13)); his numbers are θ₀ = 0.39 rad, μ = 0.010 (fitted), γ = θ₀²/6,
x₀ = 0.088 cm, β = 0.011, a 94 g metronome, a 58 g board, 208 ticks a minute
(his "ω_pen = 10.9 Hz" is rad/s: 104 swings a minute). The closed forms he
states are first-order averaging: the uncoupled drift at Δ (after Eq. (25)),
the locked lag ψ* ≈ arcsin(μΔ/(β(3γ + β))) (Eqs. (32)–(33)), the Kuramoto
form for N (Eqs. (34)–(39)) with the order parameter of Eq. (38). The plan's
"in step above a least coupling" is his Eq. (32): locked while
|Δ| ≤ (β/μ)(3γ + β) in that approximation (beyond it, he says, the threshold
is where s* turns imaginary); the page states the lag, not a threshold.

**The model** (`domain/experiments/metronomes.py`). His Eq. (6) for `N`
metronomes, time in swing radians `τ = ωt`:
`θᵢ'' + (1 + Δᵢ) sin θᵢ + μ((θᵢ/θ₀)² − 1)θᵢ' − β cos θᵢ (Σⱼ sin θⱼ)'' = 0`,
the board at `x = −x₀ Σ sin θⱼ`, `x₀ = m·r/M`, `M` everything on the cans
(board and metronomes; the cans' mass left out, as he does), `m·r` a
pendulum's (21.6 g·cm, from his x₀ for two on his board). The board's
acceleration depends on every pendulum's, so the equations are implicit; all
share one board, and `S = (Σⱼ sin θⱼ)''` comes out of one sum,
`S = Σ(Fⱼ cos θⱼ − θⱼ'² sin θⱼ)/(1 − β Σ cos² θⱼ)`, after which each
`θᵢ'' = Fᵢ + β cos θᵢ S` is explicit; the shared RK4 (`numerics.py`) at 4 ms
(144 steps a swing; halving it moves the locked lag by 3 · 10⁻⁶ of itself).
`Δᵢ` spread evenly from `−spread` to `+spread` (the fastest and slowest rates
then differ by about `spread`). A held board is `β = 0`. A metronome the hand
has not started is held at rest: part of the board's mass, no push, no
pull — the van der Pol term would start a resting pendulum by itself, a real
escapement does not catch below a swing. Kuramoto's R from the phases
`φ = atan2(−θ', θ)`.

**What it shows** (the default: five, his 58 g board, 0.4 % spread, the
exhibit's scattered start, R = 0.015). On the cans R stays above 0.99 from
53 s on; on the table R reaches at most 0.21 in the same two minutes. In step
the board swings about ±1.4 mm (his "a couple of millimeters"). A lone
metronome settles at 44.8° (2θ₀ = 44.7°). His two at Δ = 0.5 % lock with the
faster 3.27° ahead; Eq. (33) says 3.11°.

**The page.** The board on its cans from the front, the metronomes on it, the
board's motion drawn ten times larger (said in the hint) and the cans rolling
by half of it; each metronome a button (and a row of numbered buttons) that
starts it from its full swing or stops it upright; "Start all at random",
"Stop all"; the board on the cans or on the table, switched while they swing;
real time or fourfold. Beside it a dial of the phases with their mean as an
arrow (R·e^{iψ}), the tiles R, time and β, and R over the last minute. The
answer ("now they agree") is held until R passes 0.99 or the reader asks. The
count (1–7), the board's mass (0–2 kg) and the spread (0–3 %) are sliders.
The trick's chart is R over two minutes from the scattered start, on the cans
and on the table, run by the port. **No route**: the port's
(`simulate/metronomes.ts`), held to the engine through `engine-cases.json`
(five builds, the hand's three-of-five, the 70 s run to in-step).

**Left out, and said:** the cans' mass, the board's friction (which, as he
found on a wet table, lets them settle in antiphase, as Huygens's clocks
did), the ticks as kicks, the spring running down.

**Checked by** `tests/unit/test_experiment_metronomes.py`: his β = 0.011 and
x₀ = 0.088 cm for two; ω = 10.9 1/s; 144 steps a swing; a held board neither
couples nor moves; the scattered start's R = 0.015; in step after 53 s on the
cans, below 0.21 on the table; the board's 1.4 mm; the lone 45°; a held
metronome stays upright while the others rock the board; the refusals; every
check case's figures as its words state them; the port's cases cross every
start, held and free, one and seven, a coarse step.

**The checks** (five, 2026-11-23), all against Pantaleone's proof copy, every
quote verbatim. *Lone*: one metronome on a held board from 10° settles at
44.84° against 2θ₀ = 44.69° (his "amplitude of approximately 2θ0"; 0.3 %, the
full sine, within 1 %). *Drift* (derived): two 0.5 % apart on a held board
gain a swing in 119.96 s against 2π/(ωΔ(1 − 3γ/2)) = 119.95 s — his drift at
Δ, slowed by his Eq. (8)'s 1 − 3γ/2 (1.4 · 10⁻⁴, within 10⁻³). *Lag*: his two
on his board, 0.5 % apart, lock 3.27° apart against Eq. (33)'s 3.11°: 5.4 %,
within 8 %. That tolerance is wide by this page's standards and says why: the
averaging keeps the swing's size only in its rate, and takes the sine and
cosine of a 45° swing in the board's push as for a small one, a term of γ's
order times a few. *Inphase*: two identical started 170° apart (his Fig. 2) are
0.0006° apart after 200 s (expected 0, within 0.01°). *Five*: five identical
at the scattered start reach R = 1 − 5 · 10⁻⁶ in two minutes (within 10⁻⁴).
"Set it up" sets the count, the board, the spread, free or held, and lets them
go as the case says.

**"Inspired by"**: not claimed. Whether the Technorama shows synchronising
metronomes was not checked (no source read for it), so the page names no
museum, per `docs/plan.md`'s rule.

**Joins the experiment of the week** with the third series: `THIRD_SERIES` in
`exhibits.ts`.

## The Galton board (`experiments.galton`)

**The exhibit** (2026-11-23, the third series, `docs/plan.md` #4). A funnel
of balls over twelve rows of pins and thirteen bins: each ball bounces left or
right at every pin, and the bins fill into a bell, high in the middle, flat at
the edges, every run different and the heap always the same; a slanted board
moves the bell to one side. **No museum credit**: no Galton board at the
Technorama could be found (a web search and its park booklet), so the page
stands without the "inspired by" line, as `docs/plan.md` settled for the series.

**The model** (`domain/experiments/galton.py`). `n` rows, at every pin the
same share `p` to the right (½ level). A ball that went right `k` times lands
in bin `k`, whatever the order, so a bin's share is its number of paths
`C(n, k)` times the chance of one, `pᵏ(1 − p)ⁿ⁻ᵏ`: the binomial distribution,
middle `n·p`, variance `n·p·(1 − p)`, for many rows the normal curve of the
same middle and spread (de Moivre–Laplace). The shares are built **row by
row**, as the balls fall, each bin of the next row getting `p` of the bin up to
its left and `1 − p` of the one above (Pascal's rule with weights; with both
weights one it counts the paths, `paths`), not from factorials: no overflow,
and the port's floats are the engine's in the same order. The balls come from
a generator of the module's own, **Mulberry32** (32-bit integer steps, so
`Math.imul` and `>>>` give the same draws bit for bit): ball `i` takes draws
`i·n … i·n + n − 1` and goes right where a draw is below `p`. A seed is a run:
the exhibit's is 12 rows, ½, 500 balls, seed 1874. Bounds: 1–24 rows,
1–5000 balls, `p` in [0, 1] (the curve in (0, 1)), seeds 0 to 2³² − 1.

**What it shows.** Twelve rows have 4096 paths, one into each edge bin, 924
into the middle: 22.6 % of the balls land there, one in 4096 at an edge; the
three middle bins take 61 %, the three at each edge together 3.9 %. The middle
is bin 6, the spread 1.73 bins; 24 rows widen it only 1.41 times, to 2.45, and
their middle bin lies 1.0 % under the normal curve (1.036 %). The exhibit's run
of 500 has its middle at 5.876, 1.6 standard errors left of 6.

**The page.** The board drawn: the funnel, the triangle of pins, the bins with
the landed balls as bars, scaled so the expected peak fills 80 % of a bin; the
balls in flight (one every 1/20 s, 0.15 s to the first pin, 0.06 s from pin to
pin, 0.25 s into the bin, drawn, not computed), each hopping to the side its
seeded turn says. Drop, Run/Pause, "All at once" (the clock to the run's end),
"Back into the funnel" (the same run again), "New balls" (the next seed,
dropping at once); real time, five and twenty times; the caption counts the
run. Figures: the balls fallen, the run's middle and spread; the expected
middle `n·p` and spread `σ`, with the expected heap as a dashed outline on the
bins, **held** until the run has poured out or the reader asks. "Rebuild the
board": rows 1–24, the share to the right 0.05–0.95, balls 50–5000, each a new
run waiting in the funnel. "The trick" has the paths through the board, into
its likeliest bin and to an edge, and the bins' shares over the normal curve for
the board as built. Topic **"chance"** ("Zufall"), a new chip between
induction and light. **No route**: the port (`simulate/galton.ts`), held to the
engine over ten boards (one row to 24, `p` from 0 to 1, 0.13 and 0.999), the
paths of 1 to 24 rows, 64 draws from six seeds (0, 1, 1874, 2³¹ − 1, 2³¹,
2³² − 1), and seven runs (the exhibit's, a tilted one, one row, 24 rows from
the last seed, all left, all right, 5000 balls): the heap, the first hundred
bins, the first five balls' turns, the middle and variance. The preview pours
run after run at five times real time, each from the next seed, and its first
frame stands at 60 % of the first run, a half-grown heap.

**Joins the experiment of the week** on `THIRD_SERIES`, with the third series.

**Left out, and said:** how a tilt or the pins' shape sets `p` (the page takes
`p` as given, the same at every pin); balls that skip a pin or knock into each
other, which on a real board widens the heap; bins that fill up; the balls' flight.

**Checked by** `tests/unit/test_experiment_galton.py`: the shares of every
board of 1 to 24 rows at five `p` against `C(n, k)pᵏ(1 − p)ⁿ⁻ᵏ` in exact
fractions; the paths against `math.comb`, summing to 2ⁿ; the middle and the
variance; the likeliest bin, ⌊(n + 1)p⌋ when tilted; the normal curve a density;
the generator against Mulberry32's published first draw from seed 1
(0.6270739405881613), the same draws from the same seed; a run its balls'
turns counted, ball `i` on draws `i·n …`; 5000 balls with every bin within four
standard deviations of its count; every figure the prose names; the refusals.

**The check cases** (`domain/checks/galton.py`, six): `eight_rows`, the middle
bin of eight rows against the 70/256 Wikipedia's "Pascal's triangle" states for
a Galton box; `paths`, 924 paths into the middle of twelve by factorials;
`tilted_mean` and `tilted_spread`, a board at `p` = 0.7 against `n·p` = 8.4 and
`n·p·(1 − p)` = 2.52; `seeded_run` (derived), the exhibit's run against `n·p`
within three standard errors `σ/√N` (3.87 %; it lies at 2.07 %);
`de_moivre` (derived), the middle of 24 rows against de Moivre–Laplace's
`1/√(2πnpq)`, allowed the first correction of the central binomial
coefficient's series (Luke, as Wikipedia quotes it), 1/(8m) = 1.042 % at
m = 12, where the share lies 1.036 % under. Sources, quoted from the pages'
wikitext: Wikipedia "Galton board" (§Distribution of the beads),
"Pascal's triangle" (the figure's caption), "Binomial distribution" (the mass
function; expected value and variance), "Standard error" (exact value),
"De Moivre–Laplace theorem" (§Theorem, citing Papoulis–Pillai and Feller VII.3)
and "Central binomial coefficient" (§Asymptotic growth, citing Luke 1969).

## The soap film between two rings (`experiments.film`)

**The exhibit** (2026-11-23, the third series). Two wire rings, dipped
together into soap solution and drawn apart: a film hangs between them,
drawn in to a waist that narrows as they part, until at about two thirds of a
ring's diameter it suddenly gives way and leaves a flat disc in each ring. No
"inspired by" line: no page of the Technorama's showing it was found, so it
stands without one (`docs/plan.md`, the third series' open points).

**The model** (`domain/experiments/film.py`). The film is a minimal surface
(its energy is the surface tension times its area, and the air inside is open
to the room); between two coaxial rings of radius `R` a distance `h` apart it
is the catenoid `r(z) = c·cosh(z/c)` with `R = c·cosh(h/(2c))`. With
`t = h/(2c)` that is `h/R = 2t/cosh t`, which rises, peaks where
`t·tanh t = 1` (`t ≈ 1.1997`) at `h/R ≈ 1.3255`, and falls: below the peak a
wide (stable) and a thin (unstable) catenoid, above it none. Each `t` is found
by halving a bracket 100 times on its side of the peak, the peak itself and
the distance where the wide film's area `π·c·(h + c·sinh(h/c))` equals the two
discs' `2πR²` (`2t − e^(−2t) = 1`, `h/R ≈ 1.0554`) likewise; the engine has its
own halving rather than `checks/_hand.py`'s, which the engine must not import.
Nothing steps in time: the hand sets the distance. The rings are 0.1 mm to
2 m apart (below that the thin catenoid's `cosh` would overflow) and 1 mm to
1 m in radius.

**What it shows** (rings of 5 cm radius). A centimetre apart the film is
nearly a cylinder, its waist 4.97 cm, 31.4 cm² against the discs' 157.1. From
1.055 radii (5.28 cm) the discs would have less area, but the film stays: to
reach them it would first have to grow. At 1.3255 radii (6.63 cm) no film
with a waist reaches both rings; the two catenoids meet there, the waist at
55 % of the radius and the area a fifth more than the discs' (exactly
`t·2πR²`, `Ā = t` where `t·tanh t = 1`). Real films do the same: Ito and
Sato (2010) filmed the jump to the discs failing to come at 1.05 R and the
film holding to just short of 1.33 R.

**The page.** The rings from the side, to scale (a ring drawn as an ellipse
0.22 as wide as tall), on stands; the film shaded with seven cross-sections,
its waist dashed, the thin catenoid dashed on demand; past the tear a flat disc
in each ring, which stays when the rings are pushed back until "Dip again"
(which sets them back to the start). The right ring is dragged (pointer) or
moved with the arrow keys (a millimetre, a centimetre with Shift; a slider for
a screen reader), and a distance slider (0.2 to 12 cm) and the rings' radius
(3 to 8 cm) do the same; a smaller ring can tear the film at once. The status
says the least area, "the discs would now have less" (amber), or torn; the
figures are the waist, the film's area, the two discs' and the tearing
distance, held until the reader has torn a film (`held.tsx`). "The trick" has
the equal-area distance, the tear and `t` as tiles and the film's area over
the discs' against `h/R`, both catenoids and the discs' line, ending where
the two meet. Topic "equilibrium", no lessons (no lesson of the course is the
page's material). **No route**: the port's (`simulate/film.ts`), held to the
engine over the constants, `2t/cosh t` at 33 points and fourteen pairs of rings
(touching, a hair either side of the equal-area and the tearing distance,
past the tear, the smallest and largest), every catenoid, figure and five
points of each profile. The preview draws the rings apart past the tear in
6 s and back in 2, torn, and dips again.

**Left out, and said:** gravity, which sags a real film; the film's thickness,
draining and early bursting; the rings' wire; how the waist pinches once it
has nothing to go to.

**Checked by** `tests/unit/test_experiment_film.py`: both catenoids reaching
the rings, the wide one the smaller; the area against a midpoint sum of the
profile; `t·tanh t = 1` at 1.1997, the tear at 1.3255 (6.63 cm, two thirds of
a diameter) and a hair either side; the two catenoids meeting there, the waist
at 55 %, the area `t` times the discs'; 1.055 (5.28 cm) and `least` turning
there; the start's 4.97 cm, 31 and 157 cm²; MathWorld's waists and areas a
radius apart; the thin catenoid's area tending to the discs'; the refusals;
every check case within its tolerance.

## The draining vessel (`experiments.vessel`)

**The exhibit** (2026-11-23, the third series). A clear tube a metre high and
8 cm wide on a stand 20 cm over a long basin, filled to 90 cm, three holes in
its side at 5, 35 and 65 cm, each with a plug. A plug pulled, a jet shoots far
into the basin, lands ever nearer the tube, and the level falls ever more
slowly; the last few centimetres take longest. With all three open the middle
jet reaches farthest and the top and the bottom one land in the same spot. A
classroom classic: no exhibit like it was found at the Technorama (its park
booklet and a search, 2026-11-23; the nearest is Ned Kahn's draining whirlpool
bowl), so the page says it comes from the classroom and names no museum.

**The model** (`domain/experiments/vessel.py`). Torricelli's law,
`v = √(2g·(h − y))`, and the jet's contraction just past a sharp-edged hole,
the discharge coefficient `μ` (0.61): `A·dh/dt = −μ·a·Σ √(2g·(h − y_k))` over
the open holes below the level, a first-order equation in the level `h`. A
hand opens and closes the holes at any moment, so the level is stepped
(classical Runge–Kutta at 5 ms, written out for one number, not `numerics.rk4`)
and held at the lowest open hole below it, which a step's sum could otherwise
overshoot. One hole open from the start has the exact solution
`√(h − y) = √(h₀ − y) − (μa/A)·√(g/2)·t`, empty after
`T = (A/μa)·√(2(h₀ − y)/g)` (`level_exact`, `drain_time_s`): half the depth
gone after `(1 − 1/√2)·T`, the last tenth taking `√(1/10)·T`. The jet leaves
the wall level at Torricelli's speed and lands `2·√((h − y)·(s + y))` from it,
`s` the stand: a quadratic Bézier with its control above the landing's middle
is that parabola exactly. With one hole its range falls linearly in time.

**What it shows** (the default build). The bottom hole alone: empty in 68 s
(68.25), half the depth gone after 20 s (19.99), 29 % of the time; the last
tenth takes 32 %. The first jet leaves at 4.1 m/s, 7.5 litres a minute, and
lands 0.92 m away; after half the time, 34 s, at 0.46 m. All three open: down
to the bottom hole after 57 s, hardly sooner, since the upper holes soon run
dry; the middle jet reaches 1.1 m, the stand plus the fill (its hole sits
exactly at `(h₀ − s)/2`), the other two 0.92 m each. Twice the tube takes four
times as long, twice the hole a quarter. The water's own speed down the tube,
`(μa/A)² = 3.7·10⁻⁵`, is left out (under half a percent for the widest hole
allowed, a quarter of the tube's diameter).

**The page.** The tube on its stand over the basin, drawn to scale, cut open:
the water, the dashed mark it was filled to, the plugs, the jets as parabolas
and a ruler along the basin's floor; a click on a plug (or one of the three
buttons beside it, `aria-pressed`) pulls it or puts it back, the clock starting
at the first one pulled; real time, fivefold or twentyfold; "Fill again". The
figures: the time, the level, the outflow, the farthest jet, and the moment the
depth over the bottom hole fell past half, once it has. Rebuilding (the tube
4–20 cm, the holes 3–15 mm and at most a quarter of the tube, the filling
20–100 cm, `μ` 0.5–1, the stand 0–60 cm; the holes stay at 5, 35 and 65 cm)
fills the tube again, gives the bottom hole's time to empty, to half the depth,
its first speed and outflow, the water above it and the farthest jet possible,
says when holes stand dry above the water, and charts the range over the
hole's height under the full tube. "The trick" charts the depth over the bottom
hole (a parabola in time) and its jet's range (a straight line) on two axes.
The preview pulls all three plugs at eight times real time and fills the tube
again 1.5 s after it is down. Topic "flow", lesson `first_order`. **No route**:
the port's (`simulate/vessel.ts`), which has no run of its own: the engine's
four runs (a hand that pulls, puts back and pulls again; all three at once; a
wide hole in a narrow tube on no stand with a dry hole; a ten-minute run in a
fat tube, a plug put back with the level stopped between two holes) are
replayed through the page's own frame stepping (`advance`, whole steps counted
from the fill) and held to the engine to 10⁻⁹, and frames of any length step
to the bit as whole steps do.

**Left out, and said:** the water's speed down the tube itself; the jet's
slowing by viscosity and the air (a velocity coefficient of one: Lienhard and
Lienhard 1984 measured it within 0.1 % above a Reynolds number of 10 000, which
the jet keeps until the last 8 cm or so); the water column's inertia as a hole
opens or closes; the surface tension that breaks the thin jet into drops at the
end; the plugs' width.

**Checked by** `tests/unit/test_experiment_vessel.py`: every figure above; the
steps against the closed form to 10⁻⁹ of the depth until a second before the
end and empty within one step; all three open against the tests' own RK4
(`tests/unit/ode.py`); the water out of the holes against the water the tube
loses (Simpson over a step); the jet landing where its range says; closed and
dry holes, a plug put back, the level stopping at the lowest open hole; the
refusals; the browser's cases crossing every branch.

**The check cases** (`domain/checks/vessel.py`), the sources read on
2026-11-23: the first outflow, `μ·A_A·√(2gH)` (Wikipedia, "Torricelli's law",
the introduction and §Discharge experiment, coefficient of discharge;
"Vena contracta", §Coefficient of contraction, 0.611 for a sharp orifice); the
time to empty, `T = (A/A_A)·√(2H/g)` with the contracted area (derived:
§Discharge and time to empty a cylindrical vessel); half the depth after
`(1 − 1/√2)·T` (derived from that section's `h(t) = H·(1 − t/T)²`); the
farthest jet, `D_max = H` from `h* = H/2` (§Horizontal distance covered by the
jet of liquid). The brief's "vena contracta ≈ 0.61–0.62" holds as Wikipedia's
0.611; its Torricelli article gives "in the order of 0.65" for a round hole in
a tank, and Lienhard's paper (read in full) reports the textbooks' 0.611 and
0.595 measured for large, accurately made orifices at high heads, so the page
says "about 0.61" and leaves `μ` to a slider.

## The standing string (`experiments.string`)

**The exhibit** (inspired by "Stehende Schnurwellen", no. 10411, at the
Technorama, itself after the Exploratorium's "Vibrating Strings": its sheet,
read 2026-11-23, has a spring-steel blade shake the cord's end a hundred times
a second while the visitor leads the cord over a bolt and pulls it down). A
thin elastic cord, one end on the vibrator, the other over a peg in the
visitor's hand. Slack, it only quivers in a blur; pulled slowly tighter, at
certain pulls it stands still in one, two, three loops with quiet nodes
between; the harder the pull, the fewer the loops. The plan had the tone
turned up at a fixed weight; the museum's visitor pulls at a fixed tone, so the
page's hand is the pull, and the tone has its own slider.

**The model** (`domain/experiments/string.py`). The damped wave equation
`μ·y_tt + μγ·y_t = T·y_xx` between the vibrator, `y(0, t) = A·sin θ`,
`θ̇ = Ω`, and the peg, `y(L, t) = 0`; `v = √(T/μ)`, the modes `sin(nπx/L)`
at `fₙ = n/(2L)·√(T/μ)` (the eigenvalues of `−v²∂²/∂x²` with both ends held,
`(nπv/L)²`), and at a fixed tone the pull for `n` loops `T = μ·(2Lf/n)²`.
**Steadily** the cord swings `Im[A·sin(k(L − x))/sin(kL)·e^{iθ}]`,
`k = (Ω/v)·√(1 − iγ/Ω)`: the transfer function `sinh(κ(L − x))/sinh(κL)`,
`κ = √(s² + γs)/v`, at `s = iΩ`, its poles `−γ/2 ± i√(ωₙ² − γ²/4)` the
modes. Near `kL = nπ` the antinodes swing about `2vA/(γL)`. **In time** the
cord is the vibrator's line `A·sin θ·(1 − x/L)` plus 40 modes, each
`q̈ₙ + γq̇ₙ + ωₙ²qₙ = (2A/(nπ))(Ω² sin θ − γΩ cos θ)`, carried over each step
exactly (its steady swing in phase plus its free swing decaying at its damped
tone), the drive held through the step: a frame of any length up to 50 ms
adds no error, and two runs of different frames agree to 10⁻¹³. The modes
left out answer as `(Ω/ωₙ)²/n`: 10⁻⁴ of the widest swing at three loops,
under 10⁻³ at six or between two loop counts, a few micrometres. The widest
swing (`widest_m`) by golden section in the last stretch before the vibrator
(`|sin(ks)|² = sin²(as) + sinh²(bs)` grows with `s`), the peaks over the tone
(`resonance_hz`) and over the pull (`resonance_pull_n`) and the nodes
(`node_spacing_m`) by golden section too; the loops counted along a 401-point
line (`loops`).

**What it shows** (a metre of cord, half a gram a metre, `γ` = 12/s, the
vibrator 2 mm each way at 100 Hz). One loop at 20 N, two at 5 N, three at
2.22 N (and 1.25, 0.8, 0.56 N for four to six); the peak the hand finds lies
2.7·10⁻⁴ above each, the swing growing with the wave's speed as well. One
loop swings 67 mm, two 33, three 22, eleven times the vibrator, each about
`1/n` of one (to 1 %), the limit `2vA/(γL)` to 0.2 %; at 3.2 N, two and a half
half-waves, nowhere more than the vibrator's own 2 mm. The page starts at
3 N, 2.58 half-waves. Four times the pull doubles every tone. From rest a
loop grows to 1 − 1/e of its swing in 0.14 s.

**The page.** The cord from the vibrator to the peg, drawn three times
taller than it is (said in the caption: true to scale, 2 cm on a metre is a
hair on a phone), at a scale fixed by the strongest pull so the drawing
holds still while the hand pulls; the hand's pull on a logarithmic slider
(0.3 to 25 N, a loop count every few millimetres of track), the vibrator's
tone (20 to 200 Hz), Run/Pause and "Calm it". **The drawing is a
strobe**, said on the page: a cord swinging a hundred times a second cannot
be drawn at a screen's frames, so the band is the blur the eye sees,
`√(y² + (ẏ/Ω)²)`, and the line in it the cord as a lamp 0.6 Hz off the tone
shows it, `y·cos(φ − θ) + (ẏ/Ω)·sin(φ − θ)`, which takes out the fast phase.
Held back until the cord swings four times the vibrator's stroke: the
half-waves `2Lf/v` and the pull for three loops at the tone, and the steady
swing over the half-waves, peaks at whole numbers. "Change the cord": the
length, the mass per metre, the damping, the stroke; the lowest tone, the
pull for one loop at 100 Hz and a loop's swing. The trick's chart: the swing
over the tone for 1.25, 5 and 20 N. The preview: the cord pulled for three
loops. **No route**: the port's (`simulate/string.ts`), the defaults from
`GET /experiments/defaults`; the searches for peaks and nodes are not ported
(their places a last bit can move further than the cases' 10⁻⁹), the page
names the tones by the formula.

**Left out, and said:** that an elastic cord stretches and thins as it is
pulled (here `L` and `μ` stay); its stiffness; swings so wide that the pull
changes along the cord; the vibrator's give; swings out of the plane. Melde's
own experiment varied the tension at twice the cord's tone (Wikipedia,
"Melde's experiment"), which makes it swing at half the fork's; here the
vibrator shakes it across.

**Checked by** `tests/unit/test_experiment_string.py`: the page's cord, the
100 Hz and the 40 modes; the pulls for one to three loops and the loops
counted there; the 67, 33, 22 mm, eleven times, the 2 mm between; four times
the pull doubling every tone; the steady swing solving the damped wave
equation (by differences) and holding both ends; the widest swing against a
4001-point search; the time loop independent of its frames, settling on the
closed form (10⁻⁴ along the cord, 10⁻⁷ at the middle), the strobe at the
vibrator's phase the cord itself; the rise in 0.14 s; whole half-waves at the
tones; every refusal. The check cases (`domain/checks/string.py`): the lowest
and the third tone against Mersenne's laws (Wikipedia, "String vibration"),
the pull for three loops against the same solved for `T`, three loops and
four nodes (Wikipedia, "Standing wave", two fixed ends), the wave's speed from
the nodes' spacing (`λ/2`, the same article), and the time loop after five
seconds against the closed form by hand. Wikipedia's "Melde's experiment",
the plan's reference, states no formula (it names the nodes and loops and the
parametric drive), so the formulas are quoted from "String vibration" and
"Standing wave".

**Joins the experiment of the week** with the third series: `THIRD_SERIES` in
`exhibits.ts`.

## The third polarising filter (`experiments.polarizer`)

**The exhibit** (2026-11-23, the eighth of the third series, `docs/plan.md`).
A lamp behind two polarising filters. Turn the back one until the two are
crossed: dark. Slide a third filter, slanted, between them, and it is bright
again, though a filter can only take light away. A classroom classic; a
search of the Technorama's pages (2026-11-23) found polarisation exhibits
(mirrors at Brewster's angle) but not this one, so the page names no model
(`docs/plan.md`: "inspired by" only where it holds).

**The model** (`domain/experiments/polarizer.py`). Malus's law along a chain
of linear polarisers. Each filter is a Jones matrix,
`R(−θ)·diag(√k₁, √k₂)·R(θ)`, `k₁` the share it passes of light polarised
along its axis, `k₂ = ε·k₁` across (`ε` the extinction ratio); the lamp's
light is unpolarised, the even mix of two crossed polarisations, so after a
stack `J` its share of the lamp is `½·(|J·x̂|² + |J·ŷ|²)`, half the sum of the
squares of `J`'s four entries (`through`, the light after each filter in
turn). An ideal sheet (`k₁ = 1`, `k₂ = 0`) makes that Malus's law exactly:
half after the first, then `cos²Δθ` at each next. Three filters, the middle at
`φ`, the last crossed: `⅛·sin²2φ`, at most an eighth at 45° (`three`). `n`
filters evenly between a crossed pair: `½·cos^{2(n+1)}(90°/(n+1))`
(`stacked`, multiplied out filter by filter; the tests hold it to the closed
form), which tends to a half, the loss about `π²/(8(n + 1))`. The real sheet is Polaroid as Wikipedia's
"Polarizer" gives it: an extinction ratio of 1 : 500 and about 38 % of
unpolarised light through one sheet, so `k₁ = 0.76` (38.08 %).

**What it shows.** Ideal sheets: half through the first; crossed, nothing
(10⁻³³, the rounding of cos 90°); the middle at 45°, 12.5 % of the lamp, a
quarter of what the first lets through; at 30°, 9.4 %; ten filters between,
40 %; sixty, 48 %. Polaroid: one sheet 38 %, two parallel 29 %, crossed
0.12 %; with the third at 45°, 5.0 %, 44 times the crossed pair; and more is
not better: two between is the best, 6.6 %, each further sheet swallowing
more than its smaller turn saves, ten between down to 1.5 %.

**The page.** The stack in a dark room: the lamp, the three filters drawn
face on (each as one sees it looking through, its lines along its axis, a
knob at its rim), the window at the end in the light that comes through; the
beam between them as bright as the light there (white is the half behind the
first filter), and above each stretch the light's direction as a double
arrow as long as its amplitude, a star before the first. The middle filter
slides in with a switch; the middle and the back one are turned by a slider
or taken by mouse or finger at the drawing (0–180°, whole degrees); a switch
for real sheets. The status says how much of the lamp's light comes through
("practically dark" under 0.2 %), the figures behind the front, the middle
and the back filter. "More filters, real filters": the count between the
crossed pair (0–60), the sheet's transmission along its axis (50–100 %) and
its extinction ratio (1 : 10 to 1 : 100 000, a log slider), with the light
through over the count, ideal and real, and the best count. "The trick" has
the light through the three over the middle's angle, ideal and real. The
preview's middle filter turns half a turn in ten seconds: dark, bright, dark.
Topic "light", no lesson (a chain of products, not a motion). **No route**:
the real sheet comes with the defaults (`polarizer` in
`/experiments/defaults`), everything else from the port
(`simulate/polarizer.ts`), held to the engine over three sheets (ideal,
Polaroid, a poor one passing a tenth across) by five stacks (one filter to
five, angles below 0° and past 180°), the middle over half a turn behind a
crossed and a slanted last, six counts between up to sixty, and the figures.

**Joins the experiment of the week** on `THIRD_SERIES`, with the third series.

**Left out, and said:** colour (a real sheet's `k₁` and `k₂` change with the
wavelength; crossed Polaroid looks slightly blue); light reflected between
the sheets; sheets that also shift the phase (retarders).

**Checked by** `tests/unit/test_experiment_polarizer.py`: the Jones chain
against a Mueller chain on the Stokes vector (I, Q, U) for three sheets and
five stacks, to 10⁻¹⁵; an ideal chain filter by filter against Malus; the
middle's curve against `⅛·sin²2φ` at every whole degree, its best at 45°;
the middle filter turning the light to its own axis (a last along it takes
all, one across it nothing); the stacks against the closed form, rising to
48 % at sixty and the loss against `π²/(8(n + 1))`; every figure above; the
refusals; the eight check cases.

## The light in the water jet (`experiments.jet`)

**The exhibit** (2026-11-23, the ninth of the third series, `docs/plan.md`).
A tank of water with a hole low in its front wall and a laser behind it,
shining through the water into the hole the water leaves by. The jet arcs
down into a basin, and the light does not go on straight: it follows the
bending jet, which glows, and comes out where the jet meets the basin or
breaks into drops. Daniel Colladon's experiment, which he reported in the
Comptes rendus of the Paris Academy in 1842 (Wikipedia, "Jean-Daniel
Colladon"; "Optical fiber": Colladon and Babinet "in Paris in the early
1840s"); a forerunner of the optical fibre. **Inspired by, in part:** the
Technorama shows laminar jets that glow in its park ("Wasserhüpfer", exhibit
46 of its *Parkbuch*: "Die laminaren Wasserstrahlen verhalten sich wie
Lichtleiter … Dieses Phänomen nennt man Totalreflexion"), lit from below
rather than by a laser through the tank, so the line "inspired by" holds for
the glow, and the setup is Colladon's. The second light exhibit of the third
series.

**The model** (`domain/experiments/jet.py`). The jet leaves the hole level at
Torricelli's speed `v = √(2gh)` (`h` the water above the hole) and falls as a
thrown stone: its axis `y = −k·x²`, `k = g/(2v²) = 1/(4h)`, bends most
sharply at the hole, with the radius `v²/g = 2h`, and meets the basin `H`
below at `x = v·√(2H/g) = 2√(h·H)`. The jet is the band as wide as the hole
round that axis, in the plane it falls in (a 2-D section). Nine rays start
evenly across the hole at the laser's tilt in the water (±60°), each straight
until it meets the band's edge: the edge is where the distance from the axis
is the hole's radius, the axis's nearest point found by Newton's method on
the cubic `2k²u³ + (1 + 2k·y)·u − x = 0` (warm-started from the last one),
the step as long as the ray's distance from the nearer edge (it cannot reach
it sooner) but at least a sixteenth of the radius, and the meeting point by
the Illinois method (false position; it replaced 48 halvings per hit, which took
most of the time of a grazing ray's hundreds of hits, and made the longest
jet's beam some three times faster). At the edge the law of reflection; beyond the
critical angle `arcsin(1/n)` all of it, below it the share `1 − R` leaves,
`R` the mean of Fresnel's `R_s` and `R_p`, refracted out by Snell's law in
vector form. A ray with less than 10⁻⁶ of its light left is given up, the
rest counted where its last light left. The level is at least 5 mm, so even a
10 mm hole's jet bends with twice its own radius (a tighter bend would fold
the band over itself); the hole 2–10 mm, the basin 10 cm–1 m below, the index
1.2–1.6.

**What it shows** (the exhibit: 15 cm of water, a 6 mm hole, the basin
40 cm below, water's 1.333). The jet leaves at 1.72 m/s, bends at the hole
with a radius of 30 cm and meets the basin 49 cm out. With the laser straight
every ray meets the edge at 79° from the normal or flatter and all the light
reaches the basin. Tilted, it holds up to 40.1° (at 40° the steepest hit is
48.7°, a tenth of a degree beyond the critical angle 48.6°), less than the
straight jet's 41.4° (90° − 48.6°) because the bend steepens the hits; at 42°
none arrives, most of it out within the first few centimetres. Below a level
of about 6 mm (6.3 mm) the jet bends too sharply for the straight beam: at
5 mm 17 % gets out about a centimetre after the hole. Tilted down as far as
up, the same, to a tenth of a degree: over its width the jet bends little.

**The page.** In a dark room (both themes alike): the whole exhibit, the tank
with its level and the laser, the jet glowing green as far as its light goes
(in 40 bins along the way), circles where light leaves, and the basin lit by
the light that arrives; beside it the hole much enlarged (24 hole widths
across), the jet's two edges as it bends away, the nine rays reflected inside
it and dashed the light that gets out. Sliders for the level (0.5–50 cm) and
the laser's tilt (±60°); a status: all in (with the steepest hit and the
critical angle), some out (how much, how much arrives) or none arrives;
tiles: the speed, the bend radius at the hole, the critical angle, the
steepest hit, the light in the basin, where the first thousandth of it gets
out. Changing the exhibit: the hole, the height above the basin and the
liquid's index, with where the jet lands, the middle ray's reflections, and
the light still in the jet along the way. "The trick" has the share a water
surface reflects from inside over the angle of incidence, little below the
critical angle, all of it from there on. The preview tilts the laser from
straight to 48° and back over 12 s: the glow, then the light leaving at the
hole. Topic "light", no lesson (geometry and a thrown stone, no equation of
motion). **No route**: the port (`simulate/jet.ts`) is held to the engine over
four jets and eleven beams — the exhibit's straight, at 30°, 41°, 45° and
−50°; the sharpest bend straight, at 20° and −60°; a level of 6 mm; a fast
thin jet of index 1.5 at 10° and 45° — every ray's path, hits and escapes,
the beam's light in its bins, and the figures; past the laser's cosine and
sine the trace is arithmetic and square roots only, so the two agree to the
last bits.

**Joins the experiment of the week** on `THIRD_SERIES`, with the third series.

**Left out, and said:** the round jet's other direction (the page computes in
the section the jet falls in, and rays outside it are missing); the jet's
thinning as it speeds up; its breaking into drops (the model's jet stays whole
to the basin, where the light comes out as it does at the drops); the surface
tension that holds a very slow jet to the wall; the laser's polarisation and
the beam's width and spread; waves on the surface; the light the water
absorbs.

**Checked by** `tests/unit/test_experiment_jet.py`: Torricelli's speed, the
bend radius `2h`, the landing `2√(h·H)` and the radius growing along the
axis; the critical angles of water (48.6°) and glass (41.8°); the reflectance
against `((n − 1)/(n + 1))²` straight on (2 %), whole beyond the critical
angle and rising towards it; a traced ray's hits a radius from the axis by a
search of the test's own, the angles in and out equal; the figures above
(79°, 40°/40.1°/40.2°/42°, −40°/−42°, 7 mm and 1 cm all in, 6 mm
leaking, 5 mm 83 % at 1.1 cm); the light adding up to one with none lost and no ray trapped over
five corners of the bounds; an escaping ray against Snell's law and `1 − R`;
the refusals; the four check cases.

## The ship that rights itself (`experiments.ship`)

**The exhibit** (2026-11-23, the tenth of the third series, `docs/plan.md`).
A model hull floats in a basin; a weight slides up a mast or down into a
keel. With the weight low, the hull tilted by hand rocks back upright; with it
high up the mast, a small push turns it keel up. No "inspired by" line: no
such exhibit at the Technorama could be confirmed (a search on 2026-11-23
found none), so the page stands without one.

**The model** (`domain/experiments/ship.py`). The hull's cross-section, a
closed box (no water comes over the deck), prismatic over its length, in
fresh water of 998 kg/m³; G from the hull's own centre and the weight's, the
roll's moment of inertia about G by Steiner (the hull's own radius of
gyration, the weight as a point). For a heel φ the waterline is the level
line that leaves the displaced area under water, found exactly: between two
corners' heights the width along a level line is linear, the area under it
quadratic, so the stretch is found where the area passes the displacement and
the quadratic solved there (corners a rounding apart, as at 90°, taken as
one). The part under water is clipped from the section (Sutherland–Hodgman,
one edge), B is its centroid, and `GZ = y_B·cos φ + (z_B − KG)·sin φ` in the
hull's own frame. Pure geometry to any angle: the bottom coming out, the deck's
edge going under, the hull on its side or keel up. The roll is
`I·φ'' = −m·g·GZ(φ) − 2β·I·φ'`, the hull turning about G, stepped by
`numerics.rk4` at 2 ms. The figures: KB, BM (the upright waterline's chord
cubed over twelve, over the area), KM, KG, GM, the small roll's period
`2π·√(I/(m·g·GM))`, the weight's height where GM is zero, and the stability
curve from 0° to 180° sampled every half degree, its sign changes halved 50
times: the greatest arm, the angle of vanishing stability, a lolling angle
where GM ≤ 0, and whether it floats keel up.

**What it shows** (an assumed model: a box 20 cm wide, 12 cm deep, 50 cm
long, 2 kg, its own centre 5 cm up and 7 cm radius of gyration; a 1 kg weight
from 15 cm under the hull to 40 cm up the mast). It floats 3.0 cm deep
(3.006), B 1.5 cm up, BM 11.1 cm, M 12.6 cm above the bottom. The weight on
the deck (12 cm): KG 7.3 cm, GM 5.3 cm (5.259), a roll every 0.58 s
(0.5774), back from up to 75°. At the keel's foot: G 1.67 cm below the bottom,
GM 14.3 cm, back from any heel, from its side by an arm of 7.7 cm (7.667). 25 cm
up: GM 0.9 cm, a roll every 2.3 s. Above 27.8 cm G passes M; at 35 cm GM is
−2.4 cm, it has no lolling angle (the bottom comes out first, at 16.7°) and a
push of 2° turns it keel up, where it floats stably. Only within a few
millimetres of the limit does it loll (2.2° at 27.8 cm). The wall-sided
formula holds exactly to 16.7°; at 15° GM·sin φ alone is 7 % short of the arm,
1.464 cm.

**The page.** The basin from the end: the hull in section, the part under
water shaded, the keel and the mast with the weight, G and B with their lines
of action and the arm between them, the heel. The hull is turned by a finger
or the mouse about G (a slider for a screen reader: the arrow keys tilt it,
1° or 5° with Shift, and set it free when let go); "Push" lets it go 10°
over, "Upright" sets it upright at rest; the weight's height a slider
(−15 to 40 cm); real time or a quarter. Beside it: held, upright, on a
knife's edge, lolling, capsizing, keel up or rolling; the heel, GZ, GM and the
roll period. "Change the exhibit": the beam (12–40 cm), the weight's mass
(0.2–3 kg; a build that would sink is not taken) and the damping (0–2 1/s),
with draft, KB, BM, KG, the weight's limit and the angle of vanishing
stability, and the stability curve against GM·sin φ. "The trick" has the
curve for the weight at the keel's foot, on the deck and 35 cm up the mast.
The preview lets the hull go 25° over every 4 s, the weight on the deck.
Topic "equilibrium", lesson `second_order`. **No route**: the defaults carry
the hull, the weight and the damping; the port's (`simulate/ship.ts`), held
to the engine over seven runs of 1000 steps (on the deck at 20° and, undamped,
at 0.5°; in the keel from 90°; 35 cm up from 2°; at 27.8 cm, lolling; on the
deck from 80°, over; a 30 cm hull with 2.5 kg at 30 cm from −30°), each
build's arm, B and waterline at 49 heels over a whole turn, G, I and the
figures.

**Joins the experiment of the week** on `THIRD_SERIES`, with the third series.

**Left out, and said:** the water the rolling hull carries along (the roll
period's a₄₄), heave (it floats on its displacement at every angle at once),
sway and the waves the roll makes, the keel's and the mast's volume and
weight, water coming in.

**Checked by** `tests/unit/test_experiment_ship.py`: Archimedes' draft,
KB = d/2 and BM = b²/(12d) from the clipped section; B on the wall-sided
parabola (`y_B = BM·tan φ`, `z_B = KB + ½·BM·tan²φ`) and GZ on Scribanti's
formula to 10⁻¹² up to 16.7°, overshooting past it; B against a brute-force
grid of 400 × 400 cells at six heels to 180°; the displacement under every
waterline every 5°; the curve odd and zero upright and keel up; on its side
`H/2 − KG`; undamped energy kept to 10⁻⁶ from 60°; the small roll dying away
at `e^(−β·T_d)`; back from 60° and over from 80° on the deck, keel up from 2°
at 35 cm, back from 90° in the keel; a loll just past the limit; every figure
of the page; its four checks; the refusals.

**Its checks** (four, `domain/checks/ship.py`), every source read on
2026-11-23 and quoted verbatim: GM of the box from GZ/sin φ at 0.01° against
`KB + I_t/∇ − KG` with `I_t = L·b³/12` (Techet, MIT 13.012 Reading #3, and de
Jong's TU Delft Offshore Hydromechanics slides; derived for `KB = d/2`); the
arm at 15° against Scribanti's `GN_φ = KB + I_t/∇·(1 + ½tan²φ) − KG`,
`GZ = GN_φ·sin φ` (the Delft slides, which give it for 5 to 15°; derived:
exact for a box while both sides stand in the water); the hull on its side
with the weight in the keel against `H/2 − KG` (Techet's centre of buoyancy as
the centre of the part under water, Wikipedia's GZ as the horizontal distance
of the two lines; derived); the small roll's period, read off the time loop
undamped from 0.5°, against Wikipedia's `T = 2π√((a₄₄² + k²)/(g·GM))` with
a₄₄ = 0 (derived), 2.5·10⁻⁵ short from the curve's stiffening. The brief's
"BM = I/V and GM = KB + BM − KG" held as written (Wikipedia gives
`KM = KB + BM` and `BM = I/V`, Techet `GM = KM − KG`); its roll period
`T ≈ 2πk/√(g·GM)` is Wikipedia's with the added radius of gyration a₄₄ left
out, which the case says.

## Cold or warm? (`experiments.contact`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md`). On a table
lie blocks of aluminium, steel, glass, plastic, wood and foam, all at the
room's 21 °C. A hand laid on them finds the metal cold and the foam almost
warm. An ice cube on an aluminium plate melts far sooner than one on a
plastic plate, though the aluminium "feels colder". A classroom classic (the
"ice melting blocks"): the Technorama's explorer site has a home experiment
"Cold Metal" (palms on metal, wood, Styrofoam, glass; no ice), but no exhibit
like it was found (its explorer pages and a search, 2026-12-01), so the page
names no museum.

**The model** (`domain/experiments/contact.py`). Each side a half-space: the
closed form of the heat equation for a surface held at a fixed temperature
(the error function). Two half-spaces touching meet at once at
`T_c = (e₁T₁ + e₂T₂)/(e₁ + e₂)`, `e = √(k·ρ·c)` the thermal effusivity, and
stay there while both are half-spaces; the fingertip feels `T_c`, not the
block's temperature. A surface held at `T₀` draws `q = e·ΔT/√(π·t)` from a
block `ΔT` warmer, `Q = 2·e·ΔT·√(t/π)` in all. The ice sits at 0 °C, holds the
plate's surface there and takes no heat into itself, so `Q` melts it from
below at 333.55 kJ/kg (917 kg/m³): `s(t) = Q/(ρ_ice·L)`, the cube sinking onto
the plate, the whole cube at most. The same layer takes `(e₁/e₂)²` as long on
the block of smaller `e`. How deep the heat comes from is the penetration
depth `δ ≈ 2√(α·t)`, `α = k/(ρc)`; a block must be that thick for the model to
hold. The blocks' `k`, `ρ`, `c` are Thermtest's rows ("aluminum", "steel
stainless 304", "glass (avg prop)", "polyvinyl chloride rigid", "norway pine
wood (across grain)", "expanded polystyrene foam (NIST 1453)"), the skin's
Lasance's (0.40, 1000, 2500: `e` = 1000, Wikipedia's figure). No time loop:
the ice is the closed form at the page's clock.

**What it shows** (room 21 °C, hand 33 °C, cube 3 cm). `e`: aluminium 23 694
(some 24 000, 24 times skin's), steel 7630, glass 1420, plastic 590, wood 440,
foam 38 (a 27th of skin's). The fingertip: 21.5, 22.4, 26.0, 28.5, 29.3 and
32.6 °C; a hand at 36 °C on the aluminium 21.6 °C. In the first second the
fingertip loses 1.3 J/cm² into the aluminium, 0.05 J/cm² into the foam, 26
times less. The ice after a minute: 14.2 mm off the aluminium's cube (47 %),
0.36 mm off the plastic's; the aluminium melts the cube in 4.5 minutes
(267 s), the steel in 43, the plastic (without the air) in almost five days;
for any layer the plastic takes some 1600 times as long (1591, `e`'s ratio
39.9 squared); in the page's ten minutes the plastic melts 1.1 mm (4 %). After
a minute the aluminium's heat comes from 15 cm deep, the plastic's from
6.5 mm.

**The page.** "The hand on the blocks": the six blocks in a row on the table,
a finger on the one chosen (a toggle or a click on the drawing), its tip
coloured by its warmth, a thermometer at the tip reading `T_c` with dashed
marks at the skin's and the room's temperature; a slider for the skin
(20–42 °C); the fingertip, the block's `e` and the heat out of the fingertip
in the first second. "Two ice cubes": two plates chosen side by side
(aluminium and plastic to start), a cube on each melting from below with a
puddle growing beside it; Run/Pause, new cubes, real time, tenfold or
twentyfold; the clock stops at ten minutes; the melted layers, the depth the
heat comes from under each, the melted share of both over the ten minutes as
a chart, and how many times as long the slower plate takes for the same
layer. "Change the room and the ice": the room (5–40 °C) and the cube
(1–6 cm), with the fingertip on every block and the time the aluminium and the
steel take to melt the cube. "The trick" charts the heat out of a fingertip
into each block over its first five seconds: every curve `√t`, its slope the
block's `e`. The preview melts the aluminium's and the plastic's cubes at
twenty times real time and lays new ones 1.5 s after the aluminium's is gone.
Topic "heat", no lesson (closed forms, not a motion). **No route**: the table
and its blocks come with the defaults (`contact` in `/experiments/defaults`),
everything else from the port (`simulate/contact.ts`), held to the engine on
three tables (the exhibit's; a warm room, warm hand and small cube; a cold
room, cold hand and the largest cube), every block on each at eight times
from naught to an hour (none, part and all of a cube melted). The engine's
figures are built in `simulate.test.ts` from the page's own calls for one
block at a time, on the engine's blocks, and the flux is written out there
(2026-12-02, the dead-code check: `TABLE`, `figures` and `fluxWM2`, only the
test's, went, and with them the port's copies of the blocks, the skin and the
table's constants).

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** the blocks' size (the half-space holds only while the
penetration depth is smaller than the block; under a small cube heat also
comes from the sides); the blood that warms the fingertip, and the skin's
layers; a rough contact's resistance; the meltwater between ice and plate;
the air, which warms the cube from its other five sides and is what melts a
real cube on the plastic; ice colder than 0 °C.

**Checked by** `tests/unit/test_experiment_contact.py`: the contact
temperature and the heat through the face against a finite-volume run of two
bodies laid together (skin on glass, plastic and wood; glass and plastic
against a body of 400 times their effusivity at 0 °C, as the ice), within
0.03 °C and 1 %; `Q` growing as `√t` and `q` its derivative; the melted layer
and the time to melt it one law; every figure above; the refusals; the six
check cases and every number their words give.

**The check cases** (`domain/checks/contact.py`), the sources read on
2026-12-01: the fingertip on the aluminium, `T_m = (e₁T₁ + e₂T₂)/(e₁ + e₂)`
(Wikipedia, "Thermal effusivity", §Temperature at a contact surface; the same
with `√(kρc)` in PyChemEngg's `SemiInfinite`; Lasance's "a metal feels cold
… a sensitive heat flux sensor"); aluminium's `e` against Wikipedia's table
(23.7 kJ/(m²·K·√s), 0.02 % off) and rigid PVC's against Thermtest's 594; the
ice after a minute from the half-space's mean surface flux,
`q̄ = (2/√π)·k·ΔT/√(α·t₁)` (Yovanovich's ME 353 worksheet, Waterloo; with
PyChemEngg's `q_s = k·ΔT/√(παt)`), Wikipedia's 333.55 kJ/kg and Thermtest's
917 kg/m³ (derived: heat = mean flux × time, over `ρL`); the plastic's time
against the aluminium's, `(e₁/e₂)²` (derived from `Q ∝ e·√t`); the penetration
depth `2√(a·t)` (Lasance) with Thermtest's 91 mm²/s, 0.04 % off. The brief's
"Heat equation" article does not state the half-space's surface flux (only its
Green's functions); Wikipedia's "Thermal effusivity" gives the contact
temperature and the table but not the flux, so the flux is quoted from
PyChemEngg and Waterloo. Lasance's page prints the product sign in `2√(a·t)`
as a broken character, which the case's citation says.

## Doppler and the sonic boom (`experiments.doppler`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md`). A car with a
horn drives past a listener at the side of a straight road: as it comes the
note is higher than the horn's, as it goes lower, and the drop is the quicker
the closer the listener stands. Made faster than sound, the car overtakes its
own waves: the listener hears nothing until a cone of crowded fronts sweeps
over them. No exhibit like it was found at the Technorama (a web search and
its exhibits database under "Schwingungen und Wellen", 2026-12-01: sound
made visible, a bell in a vacuum, a temporary sound exhibition, but no
Doppler and no boom), so the page names no museum.

**The model** (`domain/experiments/doppler.py`). The horn sends its sound out
at every instant from where the car is; each bit spreads as a circle at
`c = 343 m/s` (dry air, 20 °C), whatever the car does after. What the listener
at `d` from the road hears at `t` left the horn at `τ` with
`t = τ + √((vτ)² + d²)/c`; squared, a quadratic in `τ`, solved in closed form
and written so that it neither cancels near the speed of sound nor divides by
`c² − v²` at it (below the speed of sound the squared equation's other root
lies after `t`, a sound from the future, and is no answer). The pitch is the
horn's over the crests' stretch, `f′ = f/|1 − (v/c)·cos θ|`, `θ` the angle at
sending: far ahead `f·c/(c − v)`, far behind `f·c/(c + v)`, from the closest
point `f`, heard `d/c` after the car passed. Above the speed of sound the
arrival time has a least value: before it silence, at it the cone
(`sin α = c/v`), after it two notes, the one sent while the car came heard
backwards. The loudness is only spread, `1/r` beyond 10 m. No time loop:
every instant is a closed form.

**What it shows.** The exhibit's car (100 km/h, Mach 0.081, a 440 Hz horn,
the listener 20 m from the road): 478.8 Hz coming, 407.0 Hz going, a ratio of
1.176, 281 cents; right in front of the listener still 442.9 Hz,
`f/(1 − (v/c)²)`, the horn's own 440 Hz 0.058 s later, the car 1.6 m on. At
0.7 c, 3.33 and 0.59 times the horn, 1.96 times as the car passes. The middle
half of the drop takes 0.21 s at 5 m and 3.3 s at 80 m: the pass is the same
in `t/d`, so its drop lasts in step with the distance. At 1.5 c a cone of
41.8°, reaching the listener 0.043 s after the car passed, 22.4 m on.

**The page.** The road from above at true scale, 150 m either side of the
listener: the fronts, one every 0.04 s, the cone's edges above the speed of
sound, the car, and the listener, taken by mouse or finger (`holdTouch`) and
moved 0–100 m from the road; under it the pitch heard over the pass, the
horn's own dashed, now marked, and above the speed of sound the backwards
note dashed in colour. The car's speed (0–1852 km/h, 1.5 c) and the horn
(100–1000 Hz) are sliders in the play; Run/Pause, Restart, real time, ¼ and
⅒; the status says what is heard (higher, lower, the horn's own; nothing yet;
the boom, for 0.05 s of the twin's time; two notes); the figures are Mach,
the pitch heard and where the car is, and, held until the horn's own pitch has
been heard or the reader asks, the pitch as the car passes and when the horn's
own note comes. **Sound**, off at first as on every sounding exhibit: a sine
per note heard, retuned every frame (`doppler-sound.ts`, not `useTones`,
which builds its graph anew for every set of pitches: a click a frame for a
moving pitch), a volume slider, nothing stored, at most 4000 Hz played.
"Change the exhibit" has the listener's distance and the far pitches, the
cents, how far on the car is when the horn's own note comes, the cone and the
boom. "The trick" has the pitch over time heard 5, 20 and 80 m from the road.
The preview runs at 1.5 c at a tenth of real time: the cone. Topic "sound",
no lesson (closed forms, no differential equation). **No route**: the port
(`simulate/doppler.ts`), held to the engine over eight passes (the
exhibit's; 0.7 c beside the road and on it; at c; 1.5 c beside the road and on
it; a standing car; 0.99 c 5 m off) at eleven times: when what is heard was
sent, the notes, the figures, the window, the pitch at five angles and the
fronts at four instants. The pitch at an angle, which the page hears from
`heard`, is written out in `simulate.test.ts` (2026-12-02, the dead-code
check: `pitchHz` and `EXHIBIT_SPEED_M_S`, only the test's, went, and with
`pitchHz` its refusal of a cosine past one and of the fronts' pile-up).

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** wind and a moving listener; that an approaching source
also gets louder, not only higher; air's absorption of high notes and the
road's echo; the car's size. The boom is the horn's fronts piling up; a real
sonic boom is the shock wave (an N-wave) the vehicle's body pushes through
the air, which a point source cannot make.

**Checked by** `tests/unit/test_experiment_doppler.py`: when what is heard
was sent, against a scan of the arrival time bisected at every crossing, for
nine passes at fourteen times (the squared equation's other root never
returned); the pitch against the crests' spacing, the arrival time
differentiated, and against `f·c/|c − v·cos θ|`; every figure above; on the
road the pitch constant until the car arrives and then the other; the pitch
falling all the way below the speed of sound; the drop 4 and 16 times as long
at 4 and 16 times the distance; at c no sound before the car and the cone
across the road; at 1.5 c nothing before the boom, the listener on the cone's
edge at it, two notes after, the earlier backwards, both tending to the far
pitches; every front touching the cone above the speed of sound and holding
the car below it; the fronts 40 ms apart; the window; a standing car; the
loudness; the refusals; the six check cases.

**Its checks** (six, `domain/checks/doppler.py`), every quote taken from the
Wikipedia articles' source text on 2026-12-01, their formulas written out:
the pitch straight ahead and straight behind at 0.7 c, the listener on the
road half a second either side of the car, against "Doppler effect" §General
(`vₛ` subtracted towards, added away), its gallery's `3.33 f₀` and `0.59 f₀`,
and Dobson's siren ("the pitch would remain constant … until the vehicle hit
them"); their ratio for the exhibit's car (derived: the two divided); the
horn's own pitch `d/c` after the car passed (derived: "through equality when
it is coming from a direction perpendicular to the relative motion", and
`v_radial = vₛ cos(θ)`); the cone's half-angle read off the fronts the page
draws at 0.25 s against "Mach wave" `μ = arcsin(1/M)` and "Sonic boom"
`sin α = v_sound/v_object`; when the listener first hears anything, by
bisection over the page's arrival times, against the cone's edge reaching
them, `d/(v·tan α)` (derived; "Observers hear nothing until the shock wave, on
the edges of the cone, crosses their location"). The article's lead says the
pitch is "identical at the instant of passing by"; that is the sound sent at
that instant, heard `d/c` later, as its §General says, which the cases quote
instead.

## The buckling ruler (`experiments.buckling`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md`). A thin steel
ruler stands upright, clamped at its foot, a dish on its top end; weights go
on one after another. Nothing happens, nothing happens, and at one weight it
bows out sideways, far and all at once. No exhibit like it was found at the
Technorama (two web searches, 2026-12-01: none), so the page names no museum.

**The model** (`domain/experiments/buckling.py`). Euler's column: below the
critical load `P_cr = π²EI/(KL)²` the straight ruler is the only equilibrium,
at it a bent one is one too. `I = b·h³/12` about the thin side; `K` = 2
clamped below and free above, 1 hinged at both ends, ½ clamped at both (the
top end held sideways, sliding down a guide). The critical load is found
again as an eigenvalue: `EI·w'''' + P·w'' = 0` on a grid of `N` pieces
(4 to 200) becomes `A·w = P·B·w`, `A` from the bending energy (the squared
central second difference at every inner node, a clamped end's by a mirrored
node, none at a pinned or free end: zero moment is the natural condition
there), `B` from the load's work (the squared first difference on every
piece); both symmetric and banded, so the eigenvalues below a load are the
negative pivots of `A − σB` (Sylvester), and each is bracketed by doubling
and halved 64 times. The grid's eigenvalue is exactly
`4EI/h²·sin²(πh/(2KL))` for all three ends (for pinned ends the discrete
second derivative's), a little under Euler's, its gap falling as `1/N²`.
Past the critical load the ruler is Euler's elastica,
`EI·θ'' + P·sin θ = 0`, exact for any bend: its shape is one, two or four
quarter waves of length `L/n`, each carrying `P = EI·K(k)²/ℓ²`, so
`P/P_cr = (2K(k)/π)²` with `k = sin(α/2)`; a quarter wave's points are
`(2k/λ)·(1 − cos φ)` across and `(2E(φ, k) − F(φ, k))/λ` along the load,
`λ = K(k)/ℓ`. `K` and `E` complete by the arithmetic-geometric mean (12
steps), `F` and `E` incomplete by Carlson's `R_F` and `R_D`, the modulus by
halving its bracket 64 times. The load runs to twice the critical load at
most (a little further and the ends of a ruler held at both would pass each
other, at 2.18).

**What it shows** (an assumed ruler: spring steel of 200 GPa, 30 cm free above
the clamp, 25 mm wide, 0.8 mm thick). It carries 596 g clamped below (5.85 N),
2.39 kg hinged at both ends, 9.54 kg clamped at both: one, four and sixteen
times. Twice as thick, eight times the load; twice as long, a quarter. Just
2 % past the critical load the top end stands 7.5 cm out (23° off the
vertical, 1.2 cm lower), 10 % past it 15 cm: near the critical load the
bend's angle grows as `√(8·(P/P_cr − 1))`. The grid lies 0.2 % under Euler's
at 10 pieces and 5 parts in a million at 200 (clamped below), the gap
quartering as the pieces double; its second eigenvalue is nine times the
first clamped below (8.9996 at 200), four times hinged, 2.046 times clamped
at both ends (`tan u = u`).

**The page.** The ruler from the side: the clamp or the hinge at its foot,
the guide at its top when held there, the weights stacked on its top end
(dragged down to add more, `holdTouch`; the slider in grams beside it, to
1.6–2 times the critical load, rounded), the line it stands on when straight
and how far it stands out. The ends a toggle; "Push over" sends a bowed ruler
to the other side, "Take all off" empties the dish. Held until the ruler has
buckled once (`held.tsx`): the critical load's mark on the slider ("Euler"),
the critical load and the share of it, Euler's figure in the grid card and
the build's three loads. "The eigenvalue on a grid": the pieces (4–200), the
grid's load, Euler's, the gap and the second eigenvalue over the first, and
the grid's load as a share of Euler's from 4 to 60 pieces. "Change the
ruler": length (10–50 cm), width (10–40 mm), thickness (0.3–2 mm), with `I`,
`EI` and the critical load each way. "The trick" draws how far the ruler
stands out by the weight on top, both bent branches and the straight line,
the critical load marked. The preview loads the ruler to 1.25 times its
critical load and back every 8 s. Topic "equilibrium", lesson `eigenvalues`.
**No route**: the defaults carry the ruler; the port (`simulate/buckling.ts`)
is held to the engine over three rulers held each way, the grid at 4, 5, 37
and 200 pieces, the elastica at eight loads from nothing to twice the
critical one, bowed either way, and the elliptic integrals.

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** a ruler never quite straight and a load never quite
central (a real ruler bends a little before the critical load and its flaw
picks the side; the page picks it here); the ruler's own weight; the steel
yielding, so a ruler bent far stays bent; its squeeze along its length, and
twisting.

**Checked by** `tests/unit/test_experiment_buckling.py`: the three critical
loads and their 1 : 4 : 16, eight times for twice the thickness and a quarter
for twice the length; the grid against `4EI/h²·sin²(πh/(2KL))` for every
count from 4 to 10 to 10⁻¹² and on to 200 to 10⁻⁷ (the elimination's
rounding grows as `N⁴`); its gap quartering as the pieces double, from
below, and the page's 0.2 % and 5 parts in a million; the second modes, 9,
4 and the root of `tan u = u`; the complete and incomplete integrals against
`Γ(1/4)²/(4√π)` and a plain sum; the elastica at six loads against a
Runge–Kutta shooting from the clamp (no bend left at the top, its angle, its
reach and its drop); straight up to the critical load; the page's 7.5 cm,
23°, 1.2 cm and 15 cm, and `α² ≈ 8·(P/P_cr − 1)`; one, two and four quarter
waves, symmetric, mirrored to either side; the ends apart at the most load;
its six checks; the refusals.

**Its checks** (six, `domain/checks/buckling.py`), every source read on
2026-12-01 and quoted verbatim: the grid at 200 pieces against Euler's load
with K = 2.0, 1.0 and 0.50 (Wikipedia, "Buckling", §Columns; within 10⁻⁵,
3·10⁻⁵ and 10⁻⁴, the grid's own error); ten pieces, hinged, against the
discrete second derivative's smallest eigenvalue `−4/h²·sin²(πj/(2(n + 1)))`
(Wikipedia, "Eigenvalues and eigenvectors of the second derivative", with
"Euler's critical load" §General approach for the ends; derived: with hinged
ends `A` is the square of the second difference and `B` the second
difference itself, so `P = −EI·λ`), to 10⁻¹²; the second eigenvalue
clamped below over the first against the mixed Neumann–Dirichlet case's
`(2j − 1)²` (the same page; derived: `u = δ − w` turns the clamped and free
ruler into `EI·u'' + P·u = 0` with `u'(0) = 0`, `u(L) = 0`), within 10⁻⁴; and
the top end turned square, 22.88 cm out under 1.393 times the critical load,
against Levien's closed form of the inflectional elastica (R. Levien, "The
elastica: a mathematical history", UC Berkeley EECS-2008-103, §13.1;
derived: the free end where the curvature first vanishes, `s = K(m)`), with
`K(m)` summed by hand. The brief's "second mode 9× the first" held as
written; Euler's formula is quoted from "Buckling", where the K values stand
in the text ("Euler's critical load" has them only in a figure).

## The Faraday cage (`experiments.cage`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md`). A person
sits in a cage of metal bars while a high-voltage generator throws sparks at
it; inside nothing happens, though the cage has holes, and a radio inside
falls silent. At the Technorama a Faraday cage is part of the live show
"Un·touchable electricity – a high-voltage journey" (its page, read
2026-12-01, names one), not a standing exhibit; whether that is "inspired
by" is the main session's to decide.

**The model** (`domain/experiments/cage.py`). Electrostatics in a
cross-section: a long cage of `n` round bars on a circle of radius `R`, all
at one potential, in a uniform outside field `E₀` across them; Laplace's
equation between the bars, `E = −∇φ`. Solved by successive over-relaxation
on a grid of rings and spokes, 120 points round the circle and the rings
evenly spaced in `u = ln(r/R)`, from `0.05 R` to `54 R`: in `(u, θ)` the
equation keeps its form, so the five-point mean is the whole update, and the
ring of bars is a straight row (Feynman's grid). The field's symmetry (odd
across the middle line facing it, even along it) leaves a quarter; the
cage's potential is that line's, nought (a neutral cage). Outermost, the
outside field's `−E₀·x` is held; innermost, the grid's own uniform field
(`λ` with `cosh ln λ = 2 − cos h`): the bars' ripple, falling as
`(r/R)^(n−1)`, is down to 10⁻⁴ there with four bars. Each bar is one held
grid point, which acts on the field as a round wire of `e^(−γ)/√8` grid
steps (the square lattice's Green's function, Cserti, Eq. B9): 1.04 cm for
a 1 m cage, so the bars' thickness is the grid's, not a slider. The closed
shell is a bar at all 120 points; the cages the grid can hold with the
symmetry are the even divisors of 120 from 4 to 60. `ω` = 1.92, found by
trying; 500 sweeps for every cage (a fixed count, so the port's arithmetic
is the engine's to the last bit and no sweep count hangs on a rounding),
starting from the outside field everywhere, inside the shell too. Every
cage's largest change falls under 10⁻¹² of `E₀·R` within 350 sweeps; what is
left after is rounding. The field at each point by central differences
(mirrored across the symmetry lines), read bilinearly in `(u, θ)`.

**What it shows** (a 1 m cage in 100 kV/m). The closed shell: nothing
inside, of the field the relaxation starts with less than 10⁻¹²; at the
shell, facing the field, twice the outside field (2.000; the wall at 54 m and
the grid's step move it by 1.2 · 10⁻⁴); round it the conducting cylinder's
field to half a per cent. Bars: a uniform field inside, 26 % of the outside
field with 12 bars (25.9 kV/m in the middle), 10.5 % with 24, 1.8 % with 60;
doubling 12 to 24 leaves 0.40, not the exponential sliver a grid of
Feynman's would suggest. Chapman, Hewett and Trefethen's homogenized
formula, `1/(1 + n/(2 ln(1/(r n))))`, with `r` the held point's radius,
agrees to 1.2 % up to 24 bars; at 60, a grid step apart, the grid gives
18 % more. The ripple from bar to gap dies inwards as the grid's own power
of `r` (`cos 3θ` with four bars, to 0.7 % of `r³` over twenty rows).

**The brief's physics, read against its sources.** The brief named
Feynman's `e^(−2πz/a)` (Lectures II §7-5) as the leak through a grid. It
holds for what Feynman computed, a row of equally charged wires, and for
the ripple near the bars; it does not hold for the field a cage lets in.
Chapman, Hewett and Trefethen (SIAM Review 57, 2015) show the shielding of
a ring of wires at one potential is only linear in their number and
logarithmic in their radius, and say Feynman's analysis, applied to a cage,
"is incorrect"; Subbarao and Mahajan (arXiv:1609.05567) defend Feynman for
the row and agree the ring "is different". The page states both: the
ripple as Feynman's, the field inside as Chapman, Hewett and Trefethen's.
Feynman's page could not be fetched (feynmanlectures.caltech.edu refuses
automated readers), so the ripple's case quotes Subbarao and Mahajan's
account of the row and the ring instead.

**The page.** A cut across the cage, a canvas of the field's strength (one
hue, dark for none, light past twice the outside field) under an SVG of the
bars at their thickness (or the shell), the field's direction and a probe:
dragged (`holdTouch`), placed by a tap, or moved by the arrow keys (5 cm a
press, four times that with Shift), reading kV/m and the share of the
outside field. Beside it the shell switch, the bars (the kit's
`Slider` over the ten counts), the outside field (10–1000 kV/m, log; it only
scales), and figures: the middle's field, the bar spacing or the shell's
surface field, the bars' thickness and the sweep it settled after. "Show the
relaxation" runs the 500 sweeps again from the outside field, one a frame
for the first 60 (where the picture changes) and eight a frame after.
"Across the cage" charts the field along a line through the middle and a
gap, beside the closed shell's. "The trick" charts the middle's field
against the bars, the grid's and the formula's. The preview steps through
four bars, twelve, sixty and the shell every 2.5 s. Topic "electricity",
lesson `numerics`. **No route**: the defaults carry the cage; the port
(`simulate/cage.ts`) is held to the engine over four cages (4, 12, 60 bars
and the shell): the first three sweeps, the relaxed potential and field, the
sweep it settled after, the middle's and the surface's fields, the figures,
and the field read at twelve points from the middle to far outside.

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** the third dimension (a cut through a long cage of
bars, the field across them, where a real cage is a mesh closed on every
side); the bars' thickness, which the grid sets; waves, the radio's and the
sparks' light; the sparks themselves and the charge they bring onto the
cage.

**Checked by** `tests/unit/test_experiment_cage.py`: the grid's reach; a
held point's radius and the bars' 2.1 cm and 52.4 cm; every cage settled
within 350 sweeps; `λ` the five-point stencil's `r cos θ`; nothing inside the
shell; twice the field at it and the 1.2 · 10⁻⁴; the cylinder's field round
it; the 26, 10.5 and 1.8 %; a uniform field inside; fewer bars, more field;
the 0.40; the formula to 1.2 % up to 24 bars and 18 % over at 60; the
formula as its authors wrote it (their Table 5.1's 0.1577); the ripple on the
grid's own power and on `r³`; `e^2π ≈ 535`; the mirrors; the outside field
far off; the size and field only scaling; the refusals; and the six checks
with every figure their words state.

**Its checks** (six, `domain/checks/cage.py`), each quote read on 2026-12-01:
nothing inside the closed shell (Chapman, Hewett and Trefethen's footnote on
Franklin and their Table 3.1's "continuous shell … shielding is perfect");
twice the field at the shell (Haus and Melcher, *Electromagnetic Fields and
Energy*, Example 5.8.1); the middle's field with 12 bars against their
(5.14) (derived: the point charge's `1/|zs|` as the outside field, the bar's
radius a held grid point's by Cserti's B9), 0.6 % apart; 24 bars over 12
against the same formula, quoting their "with each doubling of n … only by
approximately a factor of 2" (derived); the ripple's `cos 3θ` part with four
bars against `(r₂/r₁)³` (Subbarao and Mahajan's row and ring; derived: the
field's `cos θ` charges turn `N` into `N − 1`), 0.7 % slow on the grid; the
relaxed shell against the grid's exact `A(λ^k − λ^−k) cos θ` to 10⁻¹²
(Wikipedia's Ostrowski–Reich; derived).

## The stroboscope (`experiments.strobe`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md`). A wheel
with spokes spins in the dark, lit only by a lamp whose flash rate the
visitor sets: at some rates the wheel stands still, at others it creeps
backwards, though it turns forwards all the time. The Technorama shows the
stroboscopic effect with its "Stroboskop-Brunnen" (drops of water, by Allan
Wilson) and with John Edmark's "Skulpturen im Stroboskoplicht" (sculptures
turning under a lamp whose frequency the visitor chooses); no spoked wheel
under a lamp of the visitor's rate was found among the explorer's exhibits
(its sitemap, 2026-12-01), so whether "inspired by" holds is the main
session's to decide.

**The model** (`domain/experiments/strobe.py`). The eye sees the wheel only
at the flashes; between two it turns `f/f_s` of a turn. With `k` spokes alike
the picture is the same after a `k`-th of a turn, and the eye takes each
spoke for the nearest one of the flash before (beta movement, as Wikipedia's
"Wagon-wheel effect" has it): the step seen is `k·f/f_s − n` spokes, `n` the
nearest whole number, taken as `⌈x − ½⌉` so the step lies in `(−½, ½]`, and
the turn seen `f′ = (k·f − n·f_s)/k`, the alias of the picture's `k·f` into
`(−f_s/2, f_s/2]`, divided by `k`. It stands still at `k·f = n·f_s`; within
10⁻⁹ of a spoke a flash counts as standing (100 turns a minute is 1.666…
a second, and six spokes of it at ten flashes miss two whole spokes by
2·10⁻¹⁶), and within as much of half a spoke as undecided, with no speed
given. A marked spoke is the same with `k = 1`. The flash rates the spokes
stand at, `k·f/n`, are listed within the lamp's dial (1–100 Hz), the highest
four. No time loop and no differential equation: closed forms; the page's
frame loop only turns the wheel steadily and draws it where it stood at the
last flash.

**What it shows** (the exhibit's wheel: six spokes, 300 turns a minute,
30.5 flashes a second). The wheel turns 59.0° a flash, 0.98° short of the
spokes' 60°: it creeps backwards at 5 turns a minute, a turn in 12 s. It
stands at 30, 15, 10 and 7.5 Hz (one to four spokes a flash), creeps
forwards at 5 a minute at 29.5 Hz. The marked spoke goes round at the true
300 (59.0° a flash) and stands only at 5 Hz, once a turn (then 2.5, 1.67,
1.25); at 30 Hz it jumps a spoke, 60°, a flash while the spokes stand. Above
60 Hz, twice the 30 spokes a second, every spoke is seen where it goes, the
true 300; at 60 Hz exactly the direction is undecided; just under, at
59.9 Hz, the wheel turns fast backwards.

**The page.** "The wheel under the flashing lamp": the wheel in a dark room
(dark in either appearance, as at the exhibit), the lamp's rate (1–100 Hz,
its slider ticked at the rates the spokes stand at, which also stand below
it as buttons), a switch that marks one spoke (and lists the rates it
stands at), the motion in words for the spokes and the mark, and figures:
the turn from flash to flash, the step seen, the speed seen, the time for a
turn seen, the mark's speed seen. Run/Pause; the wheel waits for Run under
reduced motion. "Change the wheel": its speed (30–3600 turns a minute, log)
and its spokes (1–12). "The trick": the wheel at five flashes in a row with
one spoke marked, so the true turn and the step seen stand side by side,
and the speed seen against the flash rate across the dial, the spokes'
sawtooth and the mark's, a gap where the nearest spoke changes, the
reader's rate marked. **The drawing does not blink:** the picture stays
until the next flash moves it, since a page flashing a dozen times a second
can bring on a seizure; only where the wheel stands changes, and above the
screen's own rate it shows the latest flash. The preview is the exhibit's
wheel creeping backwards. Topics "perception" and "oscillation", no lesson.
**No route**: the defaults carry the wheel; everything shown is the port's
(`simulate/strobe.ts`), held to the engine over thirteen wheels (the
exhibit's, the check cases', a wheel at rest, half a spoke a flash exactly
and a float's hair from it, a whole spoke a hair off, a fast wheel standing
high on the dial, a lamp slower than the dial, a mark undecided while its
spokes stand), each over 268 flash rates across the dial, and where it
stands at the first flashes and an hour on.

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** the eye beyond the nearest spoke: at half a spoke a
flash no direction; where a picture comes back only after two or more fast
flashes, the pictures seen on top of each other (the spokes doubled,
standing) instead of the motion the formula gives; a flash's few
microseconds and the blur in it; a wheel speeding up or slowing down.

**Checked by** `tests/unit/test_experiment_strobe.py`: the step seen against
the nearest spoke found by looking, spoke by spoke, for 1 to 12 spokes at
seven speeds and twelve flash rates (and "undecided" exactly where two are
as near); the turn seen as the picture's alias, a whole number of flash
rates off and within half of one; standing at every rate listed; every
figure above; the literature's examples (60 turns under 59, 60 and 61
flashes, twelve spokes at 24 frames and a little slower, the four-spoke
wheel's 75°, 90° and 105°); the float's hair at a whole and a half spoke;
the nearest whole number taking a half down; the angle at each flash, an
hour on too; the rates of a fast wheel high on the dial; the refusals; and
the six checks with every figure their words state.

**Its checks** (six, `domain/checks/strobe.py`), each quote fetched on
2026-12-01 from the articles' wikitext: an object at 60 turns a second under
60 flashes stands still, under 61 turns backwards once a second (Wikipedia,
"Stroboscopic effect", §Explanation); twelve spokes at two turns a second
filmed at 24 frames stand still (§Wagon-wheel effect); the four-spoke wheel
whose spoke moves from 9 o'clock to 11:30 turns backwards, −15° a flash
(Wikipedia, "Wagon-wheel effect", with its beta movement's nearest spoke;
derived: the dial's 75° less a spoke's 90°); the marked spoke of the
twelve goes round at 2 turns a second while they stand ("a different actual
spoke in each successive frame"; derived); and the exhibit's own wheel
against the alias nearest naught, `k·f + N·f_s` tried for `N` from −50 to 50
(Wikipedia, "Aliasing", complex sinusoids and negative frequency, with the
nearest spoke; derived). The plan's `f − n·f_s/k` is the engine's
`(k·f − n·f_s)/k`, with `n` the whole number nearest `k·f/f_s`.

## Buffon's needle (`experiments.needle`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md` #7). A floor
ruled with parallel lines and a box of needles as long as the lines are
apart: the visitor drops them and counts the ones lying across a line, and
twice the needles over the crossings comes out near π. Buffon put the
question to the Paris Academy in 1733 (Wikipedia's lead cites the Academy's
*Histoire* of 1733 and the *Histoire naturelle* of 1777). **No museum
credit**: no needle-throwing exhibit could be found at the Technorama (the
explorer's Mathmagic exhibition and its mathematics topic, 2026-12-01: its
π exhibits are a poster of the digits, "The Circle's the Limit!" and "Your
birthday in Pi"), so the page stands without the "inspired by" line, as the
Galton board does.

**The model** (`domain/experiments/needle.py`). Lengths in line spacings, the
lines at every whole `y`, the needle `λ = l/d` long. Each needle draws its
centre on a floor of 9 × 6 spacings and its direction from the module's own
Mulberry32 (the Galton board's generator, copied, not imported, so neither
exhibit's check falls with the other's code): two draws for the centre, then
pairs of draws as a point in the square from −1 to 1 until one lies inside
the unit circle, the needle pointing where it lies. **The direction takes no
π**, the circularity Siegrist's notes point out in simulations that draw the
angle as `π·U` (Wikipedia cites Szyszkowicz 2024 for the circle instead).
A needle crosses as many lines as there are whole numbers between its ends'
heights, `⌊y + h⌋ − ⌈y − h⌉ + 1`, `h = (λ/2)·|sin θ|`. The needles do not
depend on their length: the slider grows and shrinks the same throw. Buffon's
chance `2λ/π` up to one spacing; beyond, his long-needle formula (the source's
first form, with the arcsine). **The long needle counts every crossing**
(Barbier's "noodle": `2l/(πd)` crossings on average for any length), so the
estimate `π ≈ 2λN/C` holds for every length the page offers (0.2 to 3
spacings). Its band, `π·s/(m·√N)` to first order, `m = 2λ/π`, needs the
variance `s²` of one needle's count: `P(1 − P)` for a short needle; for a long
one the engine integrates `(2m + 1)·x − m(m + 1)` over the angle in closed
form, band by band where `m = ⌊λ·sin θ⌋` stands still (a needle spanning `x`
crosses `⌊x⌋` lines or one more with the chance `x − ⌊x⌋`). No source states
that variance; the tests hold it to a sum over 200 000 angles and to 100 000
needles. Bounds: 1 to 100 000 needles, `λ` in (0, 3], seeds 0 to 2³² − 1.
The exhibit's needles are one spacing long, its first seed 1777.

**What it shows.** A needle as long as the spacing crosses with the chance
2/π, 63.7 %; twice the spacing, 83.7 % cross at least one line and the
crossings average 1.27. The estimate scatters by 2.37/√N: 0.24 at a hundred
needles, 0.075 at a thousand, 0.024 at ten thousand, a digit for a hundred
times the needles. That is first order; the true spread (the binomial
distribution summed term by term in the tests) is 3 % wider at a hundred,
0.3 % at a thousand, and the estimate lies above π on average (Siegrist:
"positively biased"). The trick tells **Lazzarini's** 1901 report: 3408
needles 5/6 of the spacing long, 1808 crossings, 355/113 = 3.1415929, where
honest needles scatter by 0.051; he landed 190 000 times closer, 3408 being
213 × 16, a count at which 355/113 can come out at all (Wikipedia, after
Badger 1994); coming that close honestly would take some 1.2·10¹⁴ needles.

**The page.** The floor from above, the latest thousand needles drawn (the
count takes them all), those across a line in colour, the latest press
darker than the rest. Buttons drop 1, 10, 100 and 1000 needles from the
throw's seed; "Pick up" clears the floor for the next seed. Figures: the
needles, the crossings, the share across, the estimate; the expected share
and the band **held** until a hundred needles have fallen or the reader asks.
A chart of the running estimate against the needles (logarithmic, from ten
on), with π and the band either side once the answer is out. "Change the
needles": the length 0.2–3 spacings, a tick at one, the same needles growing
about their centres. "The trick": the ring as wide as the spacing, which
always crosses twice and is π·d long, whence `2l/(πd)`; the 1/√N; Lazzarini,
with his estimate, the spread at 3408 and his distance from π as figures; a
chart of the needles across and the crossings per hundred needles against
the length, one line up to a spacing, then apart. The preview lays a throw of
600 needles at 60 a second, each from the next seed; its first frame a floor
a third full. Topics **"chance"** and **"geometry"**, no lesson. **No route**:
the port (`simulate/needle.ts`), held to the engine over 64 draws from six
seeds (0, 1, 1777, 2³¹ − 1, 2³¹, 2³² − 1), the first 20 needles of each, the
chance, mean, variance and band of eight lengths (0.2, ½, 5/6, 1, 1.5, 2, 2.5,
3) at 1 to 100 000 needles, and six drops (the exhibit's thousand, long and
short needles, the longest from the last seed, Lazzarini's 3408, 20 000 from
the next seed): hits, crossings, the first 200 counts, the estimate. The
draws are held through the needles they lay, and the drops as the page makes
them, `needles` and then `crossings` (2026-12-02, the dead-code check:
`uniforms` and `drop`, only the test's, went).

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** needles that bounce, roll or land on one another;
lines with a width; a hand that does not throw at random. The drawing clips
the needles at the floor's edge, the count does not; a long needle may cross
a line outside the drawn floor.

**Checked by** `tests/unit/test_experiment_needle.py`: the generator against
Mulberry32's published first draw from seed 1; a needle's centre and the
first point inside the circle drawn by hand; 100 000 needles even on the
floor and in direction (a third within 30° of the lines); the same needles at
every length; crossings by hand (upright, flat, on a line); a drop counted;
the short chance against `2λ/π`, the long one against the source's second
form and rising with the length; the mean crossings `2λ/π` from 100 000
needles at five lengths; the variance as `P(1 − P)`, against a sum over
200 000 angles and the needles' own; the band against Siegrist's formula
turned into π's, and 1/√N; the first-order band narrower than the true
spread and the estimate biased high; every figure above; the refusals; and
the six checks with every figure their words state.

**Its checks** (six, `domain/checks/needle.py`), the quotes fetched on
2026-12-01, Wikipedia's from the articles' wikitext: `buffon`, the exhibit's
100 000 needles against `p = (2/π)·(l/t)` (Wikipedia, "Buffon's needle
problem", the lead), 63 691 across, 0.05 % above, three standard errors of
the share allowed (0.72 %, Siegrist's `var(N_n)`; derived); `long`, the same
needles twice as long against the long-needle formula's arccos form,
0.83725 (§Case 2), 0.006 % off within 0.42 % (derived); `noodle`, their
crossings against Barbier's `2ℓ/(πD)` for any length (Wikipedia, "Buffon's
noodle", §Bending the needle), 1.2735 a needle, allowed three standard
errors under the bound `2μ − μ²` of a count of 0, 1 or 2 (derived);
`lazzarini`, the estimate on 3408 needles and the 1808 crossings `x = 113n/213`
asks for, against 355/113 (§Estimating π, citing Lazzarini 1901 and Badger
1994); `spread`, the band at Lazzarini's needles, 0.0506, against Siegrist's
mean square error of the estimate of 1/π turned into π's by the propagation
table's `f = aA^b` (K. Siegrist, *Random*, §9.1; Wikipedia, "Propagation of
uncertainty"; derived); `scatter`, the exhibit's needles cut into 10 000 runs
of ten, their variance 2.3541 against `n·p·(1 − p)` = 2.3134, allowed three
standard deviations of a sample variance (`Var[S²]` from Wikipedia,
"Variance", with the binomial kurtosis from "Binomial distribution"; 4.06 %;
derived). The statistical cases are the page's own needles at its own seed,
not chosen: the seed is the year of the *Histoire naturelle*, fixed before
the cases were run.

## The Stirling engine (`experiments.stirling`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md`). A
low-temperature Stirling engine of the desk kind stands on a cup of hot
water: two metal plates with air between them, a foam displacer, a small
power piston and a large flywheel. After a while the flywheel turns,
sometimes only after a nudge, as long as the water is warm; on ice it runs
the other way. No exhibit like it was found at the Technorama (two web
searches, 2026-12-01: a Stirling engine at phaeno in Wolfsburg, none in
Winterthur), so the page names no museum.

**The model** (`domain/experiments/stirling.py`). Schmidt's isothermal
analysis of a gamma engine: the air below the displacer at the plate's
temperature, above it and in the power cylinder at the room's, each taking
its temperature at once; sinusoidal volumes `V_u = V_d + (V_D/2)(1 − cos θ)`
and `V_o = V_d + (V_D/2)(1 + cos θ) + (V_P/2)(1 − cos(θ − φ))`; one pressure
`p = MR/(V_u/T_u + V_o/T_o)`, the air `MR` such that the pressure's mean over
a turn is the room's (the piston is not tight; the mean of the reciprocal of
`d₀ + d₁ cos θ + d₂ sin θ` is `1/√(d₀² − d₁² − d₂²)`). The work and heats of a
turn, `∮ p dV`, `∮ p dV_u` and `∮ p dV_o`, by the trapezoid rule over 360
steps of the crank, exact to rounding for a smooth periodic integrand; the
efficiency the work over the warm plate's heat, which in Schmidt's model is
Carnot's exactly (the heat comes back as from a perfect regenerator), nought
for a loop of no area. Beside it the ideal Stirling cycle with the same air
between the same volumes, `MR·(T_u − T_o)·ln(V_max/V_min)`. The time loop is
the flywheel: `I·ω̇ = (p − p₀)·dV/dθ − τ_R·sgn ω − b·ω`, stepped by classical
Runge–Kutta at 1 ms with the dry friction's direction held over each step (a
sign that flipped between the stages kicked on a flywheel that should have
stopped: found in testing, at a plate as warm as the room it crept on at
10⁻⁴ rad/s); a flywheel whose speed changes sign within a step stops there,
and one at rest stays while the gas's torque is within the dry friction.
Settled, a turn's work pays for the friction, `ω ≈ (W/2π − τ_R)/b` if it
turned evenly. The plates it keeps running at are where `|W| = 2π·τ_R`, the
bracket halved 50 times.

**What it shows** (an assumed desk engine: a chamber of 10 cm, the displacer
moving 8 mm with a millimetre of air left above and below, a piston of 16 mm
bore and stroke a quarter turn behind, a flywheel of 10⁻³ kg·m², dry
friction 0.5 mN·m and a brake of 0.35 mN·m per rad/s; the room at 20 °C and
1013 hPa). Swept 62.8 cm³ by the displacer and 3.2 by the piston, 7.9 left
either side; 78.5 to 81.8 cm³ in all (4 %). On hot water at 80 °C the
pressure runs from 939 to 1093 hPa, a turn gives 37.2 mJ at 17.0 %
(Carnot's), the ideal cycle 61.0 mJ (Schmidt's loop is 61 % of it); settled,
148 turns a minute and some 92 mW, nine tenths of that speed some 6 s after
starting from rest. On a hand at 33 °C 8.7 mJ and 24 a minute; on ice
−14.2 mJ forwards and 48 a minute backwards, at 6.8 %. It keeps running with
the plate below 15.4 °C or above 24.6 °C, 4.6 K either way. A quarter turn's
lag is best, 30° or 150° give half, 0° and 180° nothing; without air beside
the displacer 46.3 mJ, with 3 mm of it 26.8 mJ; twice the stroke nearly
twice the work; at 95 °C 45.5 mJ and 184 a minute. From the rest angle
(2 rad) it starts by itself on hot water and stays on ice; pushed forwards on
ice, it stops and turns round; set on ice while running, it may stop where
the dry friction holds it, and a push backwards starts it.

**The page.** "The engine on the cup": the engine from the side and its
flywheel face on – the cup (its water coloured by its warmth, or ice cubes),
the two plates, the displacer and the piston moving with their crank pins a
quarter turn apart, the air below and above tinted by its temperature –
beside the p–V diagram: the engine's loop filled (its area the work), the
ideal cycle dashed round it, the room's pressure dotted, the point the air is
at with the last three quarters of a turn behind it, the axes held for every
plate the slider offers. The plate 0–95 °C with marks for ice, a hand and hot
water; pushes either way, "Hold", Run/Pause, real time or a quarter; the
status says which way it turns and how fast, and which way the air gives
work; the speed, the work per turn, the settled speed and Carnot's limit.
"Change the engine": the lag (0–180°), the stroke (4–30 mm), the air beside
the displacer (0–5 mm) and the dry friction (0–3 mN·m), with the volumes,
the work, the ideal cycle's, the settled speed and power, and the plates it
runs at. "The trick" charts the work per turn (the ideal cycle's dashed) and
the settled speed over the plate from 0 to 95 °C, the room marked. The
preview sets the engine on hot water at rest: it starts by itself. Topics
"heat" and "energy", lesson `numerics`. **No route**: the defaults carry the
engine; the port (`simulate/stirling.ts`) is held to the engine over ten
engines (hot water, a hand, ice, the room's own temperature, 150 °C under a
room at 0 °C and −40 °C under one at 40 °C, a piston at 2°, one at 120°
without air beside the displacer, much air with a long stroke and stiff
bearings, a light flywheel without dry friction): each one's turn, loop and
ideal loop, volumes, pressure and torque at fourteen angles, figures, and its
flywheel from rest, pushed forwards and pushed backwards for five seconds.
The flywheel's runs are replayed through the page's own `step`
(2026-12-02, the dead-code check: `advance` and `run`, only the test's, went;
the page's colours take the room from `ROOM_C`).

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** that the air takes time to warm and cool, which in a
real engine sets its speed and thins its loop (the brake `b` stands in for
it); a displacer that is no perfect regenerator, so a real engine reaches a
fraction of Carnot's efficiency; the plates' own warming (the page's take
their temperatures at once); air leaking past the piston within a turn; the
connecting rods' slant (pure sines); the flywheel's wobble.

**Checked by** `tests/unit/test_experiment_stirling.py`: the work per turn
against Schmidt's closed form written out afresh (the textbooks' form
normalised by the displacer's sweep) for nine engines to 10⁻¹², and against
the area of the loop as a polygon of 3600 sides; the heats adding up to the
work and the efficiency Carnot's on either side of the room; the mean
pressure the room's; the gas law over both spaces; the ideal cycle's work its
loop's area; no work at the room's temperature, negative below, rising with
the plate; the flywheel's step against the tests' own Runge–Kutta at a tenth
of the step; starting by itself on hot water and held on ice; pushed against
the work, stopping and turning round; a push dying away at the room's
temperature; every figure above; the refusals; the five check cases and the
figures their words give.

**Its checks** (five, `domain/checks/stirling.py`), the sources read on
2026-12-01 and quoted verbatim: `work`, the page's `∮ p dV` on hot water,
37.25 mJ, against Schmidt's closed form as Urieli's summary gives it for the
alpha engine (I. Urieli, *Stirling Cycle Machine Analysis*, Ohio University,
Ch. 3b; the summary's equations are an image on the page, written out in the
case), the desk engine's spaces turned into his equivalent sinusoids (derived,
on his note that beta and gamma engines are analysed so), to 10⁻¹²; `carnot`,
the work over the heat taken in below, 16.99 %, against `η = W/Q_H =
1 − T_C/T_H` (Wikipedia, "Carnot cycle", §Efficiency, Eq. 3; Urieli's
`η = W/Qe = 1 − Tk/Th`; W. Yeadon and M. Quinn, arXiv:2105.08142, Eq. A.3);
`ideal`, the dashed loop's work, 60.99 mJ, against `nR(T_H − T_C)·ln CR`
(Yeadon and Quinn, Eq. 8), `nR` from Urieli's mean pressure (derived);
`speed`, the flywheel stepped from rest and timed over 20 turns after 30 s,
15.51 rad/s, against the even turn's `(W/2π − τ_R)/b` with Urieli's `W`
(derived from Wikipedia, "Torque", §Relationship with power and energy:
`W = ∫τ dθ` changes `½Iω²`), within 10⁻³ (the ripple costs 9·10⁻⁵); `ice`,
pushed forwards on ice and turned round to −5.02 rad/s, against
`−(|W|/2π − τ_R)/b` (Yeadon and Quinn §5: dry ice on the top plate "will
cause the wheel to spin in the opposite direction"; derived), within 3·10⁻³
(0.15 %). Hirata's Schmidt-theory page refused the connection, so Urieli's
summary stands for the closed form; Wikipedia's "Stirling cycle" states no
work formula, so the ideal cycle's comes from Yeadon and Quinn.

## Unstirring (`experiments.unstir`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md`). Two upright
glass cylinders, one inside the other, glycerine in the gap and a drop of ink
in it. Four turns of a crank on the inner cylinder draw the drop out into a
thin streak wound round the gap; four turns back gather it again, almost as
it was. A classic of the lecture hall: Wikipedia's "Stokes flow" cites J. P.
Heller's "An Unmixing Demonstration" (Am. J. Phys. 28, 1960), and G. I.
Taylor shows it in his film "Low Reynolds Number Flows" (1967; reviewed in
J. Fluid Mech. 29), which the page's origin line names. No such exhibit was
found at the Technorama: its explorer lists "Taylor-Couette Vortices", the
same two cylinders with a kalliroscope liquid turned fast enough for Taylor's
vortices, the regime this exhibit has to stay out of. So the page says
"a classic of the lecture hall", not "inspired by"; the main session decides.

**The model** (`domain/experiments/unstir.py`). The circular Couette flow
between an inner cylinder of `R₁` = 3 cm turning at `Ω` and an outer one of
`R₂` = 4.5 cm at rest, `v(r) = A·r + B/r`, `A = −Ω·R₁²/(R₂² − R₁²)`,
`B = Ω·R₁²·R₂²/(R₂² − R₁²)`; a ring at `r` turns by the share
`s(r) = R₁²(R₂² − r²)/(r²(R₂² − R₁²))` of the cylinder's angle, whatever the
rate. The drop is 800 points on a sunflower's spiral filling a disc of 4 mm
radius in the middle of the gap. Each step turns every point exactly by
`s(r)·Δα` and then kicks it across and along the gap, each component uniform
with variance `2·D·Δt` (a sum of uniform kicks is normal in the end, and
needs no logarithm a browser rounds differently), reflected at the walls,
from Mulberry32 seeded 1960 (the galton board's generator, written again in
the module so no change to galton's unchecks this one). `D = k_B·T/(6π·η·a)`,
`a` = 0.5 nm assumed for a dye molecule, 20 °C. `Re = ρ·Ω·R₁·d/η` and the
narrow gap's `Ta = 2·Ω²·R₁²·d³/((R₁ + R₂)·ν²)` say where it holds. The
liquid is glycerine at 20 °C (1.412 Pa·s, 1261 kg/m³, Wikipedia's
"Glycerol"); the page's slider moves the viscosity alone, from 1 mPa·s to
10 Pa·s (water 1.0016 mPa·s and honey's 2–10 Pa·s from Wikipedia's
"Viscosity" as its marks), the density kept.

**What it shows** (glycerine, a turn in 4 s). The drop's middle turns 0.352
of each turn, its inner edge 0.64, its outer 0.14: four turns draw it over
2.01 turns of the gap (inner edge round 2.57 times, outer 0.56). Re = 0.63,
Ta = 0.16, friction crosses the gap in `d²/ν` = 0.20 s. `D` = 3.0·10⁻¹³
m²/s, 6.0 µm a minute. Turned back without time passing, every point lands
exactly where it started (exactly 0.0 in floating point); four turns there
and back at the pace, 32 s, leave the drop 0.15 mm off, root mean square, and
that is the shear acting on the ink's wandering: `r·|s'(r)|·Θ·√(4DT/3)` at the
drop's middle (`Θ` = 8π, `T` = 16 s; the integral of a random walk against
the turn there and back) agrees with the run to a tenth. With water's
viscosity (glycerine's density kept) Re = 890 and Ta = 320,000; the ink
wanders 0.23 mm a minute.

**The brief's physics, read against its sources.** The brief wanted Re ≪ 1
"with glycerine's viscosity". At a museum's pace in a 1.5 cm gap it is 0.63:
below 1, not far below, and the page says so (four times faster leaves the
model's range). What the reversal needs is that the flow follow the cylinder
at once and stay laminar: `d²/ν` = 0.2 s against a turn's 4 s, and Ta ten
thousand times short of 1708. Wikipedia gives the critical 1708 for the narrow
gap; 1.5 cm round 3 cm is not narrow, so the case calls it a guide. Taylor's
name in the plan's row stands for his film; the check quotes Wikipedia's
"Stokes flow", which cites Heller.

**The page.** The two cylinders from above (SVG): the glycerine, the drop's
points as one path of round dots, dashed where it was put in, the inner
cylinder with four marks and the crank's yellow knob, dragged round
(`holdTouch`) or turned by the keys (`role="slider"`; arrows a 24th of a turn,
page keys a quarter, at the exhibit's pace). Buttons: four turns, back to the
start, a new drop. Figures: the cylinder's turns, the ink's rms distance from
where it was put in, the Reynolds number at the hand's pace (smoothed over
0.3 s; above 1 a banner says the model leaves inertia out) and the time
since the drop went in. "Change the exhibit": the viscosity, log, with water,
glycerine and honey marked; a new liquid is a new drop; past Re = 1 at the
pace a banner says why water would not come back (it coasts, and past 1708
Taylor's vortices carry the ink across the gap) and that the page's model does
not hold there. "The trick" charts the turns each ring makes in four turns
across the gap, the drop's edges marked. The preview turns four times
forward, waits, four back, waits. Topic "flow", no lesson (no differential
equation is stepped: the flow is exact at every instant). **No route**: the
defaults carry the exhibit; the port (`simulate/unstir.ts`) is held to the
engine over three builds (glycerine, water in a 2 mm gap whose points hit
both walls, honey in a wide gap): profile, shares, Re, Ta, wandering, the drop
as put in and after a visitor's moves (forward at the pace, back faster, a
rest, a timeless turn, an uneven hand), the generator bit for bit, the walls
and the crank's frames. The drop is moved by the page's own `step`; the
profile's coefficients and speed, the crank and the wander each way are
written out in `simulate.test.ts` (2026-12-02, the dead-code check: `run`,
`cranked`, `coefficients`, `speedMS`, `wanderedM` and four constants, only
the test's, went).

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** the liquid's inertia (all that water does: lag,
coasting, Taylor's vortices); the cylinders' ends, top and bottom; the ink's
weight; the drop's height (the gap from above); the density's change with the
viscosity.

**Checked by** `tests/unit/test_experiment_unstir.py`: the build; the profile
at both walls and as a solution of the azimuthal Stokes equation by
differences; the shares, 0.352, 0.64, 0.14, 2.57, 0.56 and 2.01 turns; Re
0.63, Ta 0.16, 0.20 s, 20.7 mm/s; water's 1410, 890 and 320,000, honey's
0.09; `D`, 6.0 µm and 0.23 mm a minute; the drop as put in; the exact
return without time, whatever the path; the 0.15 mm at the pace and its
estimate from the shear; `√(2Dt)` for a drop left alone; the walls; the
generator against galton's; the crank's frames; the refusals; and the five
checks with every figure their words state.

**Its checks** (five, `domain/checks/unstir.py`), each quote read on
2026-12-01 from Wikipedia's wikitext: the speed in the middle of the gap,
20.73 mm/s, against "Taylor–Couette flow" §Flow description's
`v_θ = Ar + B/r` with `μ = 0`, to 10⁻¹²; four turns there and back with no
time passing, against "Stokes flow" §Time-reversibility and §Demonstration,
0 to a picometre; glycerine's Re at the pace, 0.63, against "Reynolds number"
§Definition with "Glycerol"'s infobox (derived: `u = Ω·R₁`, `L = R₂ − R₁`);
Taylor's number, 0.16, against §Taylor's criterion's thin-gap `Ta` and its
1708; the drop left alone for 10 s, 2.51 µm against `√(2Dt)` = 2.47 µm
("Mean squared displacement" and "Einstein relation (kinetic theory)"'s
Stokes–Einstein–Sutherland), within three standard errors, 5.3 %.

## Square wheels (`experiments.wheels`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md` #9). A
tricycle with square wheels on a road of identical bumps: pedalled along, it
rolls as smoothly as on round wheels, its axles and its rider at one height
the whole way; on flat ground the same wheels would tip from corner to
corner. The plan said "a bicycle"; the task, and Stan Wagon's model at
Macalester (1997, Wikipedia's "Square wheel"), a tricycle. The Technorama
shows "Unrunde Räder" in its Mathmagic (explorer.technorama.ch, fetched
2026-12-01): loose polygon wheels, a square and a pentagon, on wavy
catenary tracks, no tricycle; whether "inspired by" holds is the main
session's to decide.

**The model** (`domain/experiments/wheels.py`), Hall and Wagon's (*Roads and
Wheels*, Math. Magazine 1992). A regular `n`-gon at the inradius `a` from
its axle (the half-side of a square) reaches `a/cos φ` straight below the
axle, turned by `φ` from a side lying flat. Rolling without slipping, it
turns about its contact, so for a level axle the contact lies straight
below it, and the side rolled off from its middle, `a·tan φ`, is the road
rolled over. The road `y = −a·cosh(x/a)` below the axle (`x` from a bump's
top) has the arc `a·sinh(x/a)`, so `tan φ = sinh(x/a)` and
`a/cos φ = a·cosh(x/a)`: the wheel reaches exactly as deep as the road
lies. A bump is cut where its arc is half a side, `x₁ = a·arsinh(tan(π/n))`;
there its slope is `tan(π/n)`, so two bumps meet at the wheel's corner
angle, `180° − 360°/n`. The engine sets the wheel down for an axle over `x`:
the bump under it, the length rolled, the turn `k·2π/n − atan(slope)` and
the axle's height from where the side touches (the road's height plus
`a·cos α − s·sin α`), which comes out constant (to 10⁻¹⁴ in the tests) only
because the road is the catenary: a parabola through the same top and
valleys lets it wander by 3 mm. On flat ground the wheel pivots on a corner,
the axle on a circle about it, from `a` to `a/cos(π/n)`. How far the outline
stays above the road is found side by side (a line less a bump is convex:
its ends or where the slopes match), and the deepest cut along half a bump
by 361 places and the golden section. Every wheel with the same `a` rolls on
the same catenary, cut shorter the more sides it has. No time loop, no
differential equation: the page's frame loop moves the tricycle at a steady
0.6 m/s, the rider's pace, not a sum of forces.

**What it shows** (the page's square, 40 cm sides, `a` = 20 cm). The axle
stands 28.3 cm above the valleys; on flat ground it goes up and down by
8.3 cm with every side, every 40 cm, and the bumps are exactly that high,
8.3 cm, and 35.3 cm long, their arc 40 cm, a side; the valleys are right
angles, as its corners. At a steady ride the wheel turns 71 % as fast in a
valley as over a top. The hexagon's bumps are `a·ln 3` = 21.97 cm long
(sides 23.09 cm). **The triangle** does not fit: before a corner reaches its
valley it swings past and goes 1.9 cm (0.095 `a`) into the next bump, with
its axle two thirds of `a` past a bump's top; Wikipedia's "Catenary" says
"any regular polygon except a triangle", MathWorld that the vertices "would
get stuck in the ruts". From four sides on nothing of the wheel comes down
to the road but the side it rolls on (to 10⁻¹⁵ m, three to twelve sides).

**The page.** "The tricycle on the bumpy road": the road from the side,
four metres of it, both wheels set down where they stand (the rear one
1.1 m behind, each in its own phase), the frame between their axles, a
grown-up rider whose pedals turn with the front wheel, a dot on one corner
of each wheel. The tricycle is pushed by mouse or finger (`holdTouch` on the
frame and rider) or rides at a steady pace and starts again at the road's
end; the wheel (triangle, square, pentagon, hexagon) and the road (bumps,
flat) are chosen above the drawing; "Axle's trace" draws the front axle's
path and, dashed, the height it keeps on the bumps. On the triangle's
bumps, what of a wheel lies inside the road is coloured, and a line says
how deep the corner goes. Held until the tricycle has gone a bump, or the
reader asks: the verdict (level at 28.3 cm; up and down by 8.3 cm; level,
were the triangle not stuck) and the axle's rise and fall. Figures: the
front axle's place, height and turn. "Change the wheel": `a`, 10–25 cm (two
triangles of 25 cm still clear each other under the frame), with the side,
corner, bump length, height and arc, the flat bob and the valley's angle.
"The trick": how far the wheel reaches below its axle and the road's height
under it over two bumps, their sum flat, the flat ground's axle dashed. A
"geometry" exhibit, no lesson. **No route**: the defaults carry the wheel;
everything shown is the port's (`simulate/wheels.ts`), held to the engine
over seven wheels (three to twelve sides, three sizes) on both roads at
fifteen places each, a valley exactly and a float's hair before one among
them, each place's road, slope, pose, corners, reach and cut, and the
figures and the deepest cut; the near-zero values (a corner on the ground,
a side touching) compared at each curve's scale, since no two libms round
10⁻¹⁷ alike. The road's slope is written out in `simulate.test.ts` on the
port's `arc` (2026-12-02, the dead-code check: `roadSlope` and the bounds of
the sides, only the test's, went).

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** everything but the geometry: slipping, the give of
wheel and road, the forces (the pace is a steady pedalling, though the
wheel turns faster over a top than in a valley, which the legs would make
up); the wheels must stand in step with the road, as the exhibit's do.

**Checked by** `tests/unit/test_experiment_wheels.py`: every figure above;
the axle's height on the bumps for three to twelve sides at three sizes,
and the contact straight below it, the side along the road and the length
rolled off equal to the road's arc; a parabola's wandering axle; the turn
steady across the valleys and a side a bump on both roads; the flat
ground's circle about the corner stood on; the bumps as high as the flat
bob; a bump's arc as long as a side, summed along the drawn road; the
valley's angle the corner's; the same catenary cut shorter; nothing below
the road from four sides on; the triangle's cut, its place, its mirror and
none on flat ground; the deepest cut pinned between its neighbours; the
turn's rate over a top and in a valley; the reach plus the road the axle;
the refusals; and the six checks with every figure their words state.

**Its checks** (six, `domain/checks/wheels.py`), the quotes fetched on
2026-12-01: the square's bump, 35.25 cm, against MathWorld's "Roulette"
(`y = −cosh x` cut at `±sinh⁻¹ 1` for a square of side 2, and `A = r` for an
`n`-gon) with Wikipedia's "Square wheel" (derived: scaled to `a`); the arc of
the drawn road over a bump, summed over 20,000 chords, against the side's
40 cm (New Trier High School's catenary road, cited by "Square wheel", in the
Wayback Machine: "the length of each catenary curved section of the road
exactly equals the length of one side of the square"), to 10⁻⁹; the axle's
height, the furthest of a thousand places, against the circumradius 28.28 cm
(the same page's "constant distance above the table" and Wikipedia's
"Square"; derived); the flat bob against `ℓ/√2 − ℓ/2` = 8.28 cm ("Square";
derived); the hexagon's bump against `a·ln 3` (MathWorld's `A = r` and equal
arcs, "Catenary"'s `s = a·sinh(x/a)`; derived); and the triangle's cut,
1.90 cm, against its leading corner followed by hand over 200,001 places of
half a bump (MathWorld's "stuck in the ruts", "Catenary"'s "except a
triangle"; derived). Hall and Wagon's paper itself could not be fetched
(JSTOR); it is cited through "Catenary", which names it.

## Brownian motion (`experiments.brownian`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md` #11). A
microscope over a drop of diluted milk: the droplets of fat in it tremble
on the spot and slowly wander off, each its own way, with nothing visible
pushing them; warmer, they tremble harder, small ones more than big ones.
No such exhibit was found at the Technorama (a web search, its park
booklet and its explorer's "Mikroskopieren" page, whose list did not load
without JavaScript), so the page stands without "inspired by"; the main
session decides.

**The model** (`domain/experiments/brownian.py`). A sphere of radius `r` in
water at `T`: along each direction a random walk whose mean squared distance
grows as `⟨x²⟩ = 2·D·t`, with `D = k_B·T/(6π·η·r)` (Stokes, Einstein,
Sutherland), `k_B` the SI's exact 1.380649·10⁻²³ J/K. Water's viscosity by
the Vogel–Fulcher–Tammann formula `η = A·e^(B/(T − C))` with the constants
Wikipedia's "Viscosity" gives (A = 0.02939 mPa·s, B = 507.88 K, C = 149.3 K,
Viswanath and Natarajan): within 0.6 % of the table of measured values
printed beside it at all six of its rows, 10 to 90 °C, the page's range
(0.57 % at 90 °C, 0.19 % at 20 °C). Each droplet steps every 0.05 s, along
`x` and `y` a normal displacement of variance `2·D·Δt` each, so its mean
square grows by exactly `2·D·Δt` a step on average. The normals come in
pairs from Marsaglia's polar method (a point in the square from −1 to 1,
drawn until it lies inside the unit circle, stretched by `√(−2·ln s/s)`),
fed by Mulberry32 seeded 1905 (galton's generator, written again in the
module so no change to galton's unchecks this one). The draws come in one
stream: every droplet's start first (two draws each), then the droplets'
steps one droplet after the other. The walk is kept in units of one step's
spread, sums of standard normals, and a droplet's place is that sum times
`√(2·D·Δt)`: a new radius or temperature stretches the same draws, so a
slider shows only what it changes. A run is 500 droplets over 400 pictures
(20 s); its measured `⟨x²⟩` is the mean of `x²` and `y²` over all 500, both
directions counted, and it scatters about `2·D·t` by `2·D·t/√N`, 4.5 %.
Bounds: radius 0.2–2 µm, 10–90 °C, 1–2000 droplets and steps, seeds 0 to
2³² − 1.

**What it shows** (0.5 µm, 20 °C). `η` = 1.0035 mPa·s, `D` = 0.43 µm²/s: a
droplet typically wanders 0.93 µm in a second (one direction), 4.1 µm in the
run's 20 s; a step's spread is 0.21 µm. Four times as long is twice as far.
From 10 to 90 °C `η` falls from 1.31 to 0.32 mPa·s, so `D` grows 5.3 times:
`k_B·T` only 28 %, the thinning water 4.1 times. The smallest droplet has ten
times the largest's `D` and gets √10 = 3.2 times as far. The exhibit's run
ends at 17.27 µm² after 20 s, 0.7 % above `2·D·t` with the table's
viscosity. The momentum relaxation time `m/(6π·η·r)` of the largest droplet
in the coldest water, as dense as water, is 0.68 µs: under a microsecond,
against the 0.05 s between two pictures.

**The page.** "Through the microscope": the field of view, 40 µm across,
drawn to scale in a circle with the eyepiece's dark round it and a 5 µm
scale bar; 39 droplets placed by the run's starts, wrapped at the field's
square so one that leaves comes back on the other side, and the first
droplet from the middle with its whole track, unwrapped and clipped to the
circle. The run plays in real time or five times faster; Run/Pause, start
again, "To the end", "New droplets" (the next seed, moving at once).
Figures: the time, the measured `⟨x²⟩` and its root, `D` and `η`; the
expected `2·D·t` and the line on the plot are **held** until the run has
gone its 20 s or the reader asks. Under it the plot of the measured `⟨x²⟩`
over the run against the dashed line, averaged over all 500 droplets and
redrawn every fourth picture. "Droplet and water": radius 0.2–2 µm,
temperature 10–90 °C, each a new run from its start with the same draws, `D`
and the distance after a second said under them. "The trick": why the
pushes cancel and only the squares add, the spread after 1, 4 and 16 s for
the droplet as set, and `D` over 10–90 °C as it is and as `k_B·T` alone
would make it (the water kept at 20 °C's viscosity). Topics heat and
chance, no lesson (no differential equation is stepped). **No route**: the
defaults carry the droplet; the port (`simulate/brownian.ts`) is held to the
engine over the constants, 64 draws from five seeds (bit for bit), 32 pairs
of normals from each (to a part in 10⁹, the logarithm's last bit), six
droplets (the exhibit's, the smallest and largest in the coldest and warmest
water, one between) with their figures and spreads, and four runs (the
exhibit's, 40 droplets from the last seed, three droplets, one droplet of one
step): the first starts, three droplets' ways, the squares and the measured
`⟨x²⟩`. The draws are held through `walk`'s starts, the normals through the
polar method written out on the port's draws and through sixteen droplets of
one step, and the measured `⟨x²⟩` as the squares times a step's variance
(2026-12-02, the dead-code check: `uniforms`, `normals`, `measuredUm2` and
five constants, only the test's, went). The preview runs run after run at five times real time from a
quarter into the first, so its still has a track.

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** the droplet's momentum (under a microsecond); its
slow rise towards the cover glass, across the picture; droplets touching
each other or the glass; that milk is thicker than pure water (the model
takes water); the depth of focus, through which real droplets drift out;
the drag's change near a wall. The drawing wraps a droplet at the field's
edge; the measurement counts its whole way.

**History, sourced:** Robert Brown described the motion in 1827, looking
at pollen in water through a microscope; Jean Perrin verified Einstein's
explanation by experiment in 1908 and received the 1926 Nobel Prize in
Physics "for his work on the discontinuous structure of matter" (Wikipedia,
"Brownian motion"). The page names the years only.

**Checked by** `tests/unit/test_experiment_brownian.py`: the formula against
the table's six rows (worst 0.57 % at 90 °C); `η` falling from 1.31 to 0.32
mPa·s; `D` against `k_B·T/(6π·η·r)` written out; every figure above; √t;
the relaxation time under a microsecond; the generator against Mulberry32's
first draw and galton's; the polar method redone by hand; 50,000 normals'
mean, variance, correlation and share beyond 2σ; the walk's stream, starts
and steps; the same seed the same run; the squares recomputed; the run
within three standard errors at a quarter, half and the end; twenty runs
scattering about the line by about `1/√N`; the refusals; and the five checks
with every figure their words state.

**Its checks** (five, `domain/checks/brownian.py`), each quote read on
2026-12-01 from Wikipedia's wikitext: `viscosity`, the formula at 20 °C
against the table's 1.0016 mPa·s ("Viscosity" §Water, the Vogel–Fulcher–
Tammann sentence and the table citing Rumble), allowed 0.6 %;
`stokes_einstein`, the exhibit's `D` against `k_B·T/(6π·η·r)` with the
table's viscosity ("Einstein relation (kinetic theory)" §Stokes–Einstein–
Sutherland equation, "Boltzmann constant"), 0.4288 µm²/s, allowed 0.6 %;
`warm`, `D` at 70 °C over 20 °C with the table's viscosities, 2.905 (the
page 2.910), allowed 1.2 %; `small`, 0.2 µm against 2 µm, ten, to rounding;
`run` (derived), the exhibit's run after 20 s against `2·D·t` = 17.15 µm²
("Brownian motion" §Einstein's theory, `E[x²] = 2Dt`), allowed three
standard errors, 3/√500 = 13.4 %, from "Chi-squared distribution" (a square
of a normal is χ² of one degree, variance 2) and "Standard error". Perrin's
measurement is history on the page, not a case: its figures (radius
0.53 µm, a point every 30 s, from "Brownian motion"'s figure caption) would
need his viscosity and temperature, which the page does not have.

## The floating image (`experiments.mirage`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md` #10). Two
identical hollow mirrors lie rim on rim, the upper one with a round hole in
the middle; a coin on the bottom of the lower one is seen lying in the hole,
as solid as a real one, and the hand that reaches for it closes on nothing.
The toy sold as the "Mirage"; the page's is the one Adhya, Noé and Metcalf
measured at Stony Brook's Laser Teaching Center (2006): mirrors that fit a
parabola whose osculating circle has R = 6.35 in, so f = 3.175 in (8.06 cm),
one focal length apart, an opening of 2.45 in (6.22 cm). No exhibit like it
was found at the Technorama: the 517 exhibits of its explorer site's sitemap
have "Reell-Virtuell", a bulbous glass vessel lit from below that, as a
concave mirror, shows a real, inverted image of a small object hanging in it,
but no pair of mirrors; so the page names no museum, and the main session
decides.

**The model** (`domain/experiments/mirage.py`). A section through the axis:
the lower mirror `y = x²/(4f)`, the upper `y = d − x²/(4f)`, `d = f + lift`;
the rims meet at `x = √2·f` when the upper lies on the lower, so the toy is
`2√2` ≈ 2.83 times as wide as high. A ray goes straight until it meets a
mirror (a quadratic in the distance along it, solved in the form that keeps
its small root; the nearest root past 10⁻⁹ f, so not the mirror it leaves)
and is reflected about the normal there, `u′ = u − 2(u·n)n`; it leaves
through the hole where it would meet the upper mirror closer to the axis than
the hole's edge, between the rims where it reaches their radius first (only
with the mirror lifted), and is given up after 40 reflections. A point's fan:
241 rays evenly over the angles from it to the upper mirror's rims, the hole
included. Its image: the point nearest the lines of the rays out through the
hole after two reflections (least squares), none if fewer than two make it,
if they are as good as parallel, or if the point lies behind a ray's last
reflection; its blur the root mean square of their distances; after four
reflections, the second image. The coin: a chord of the lower mirror (a flat
disc in a bowl rests on its rim), 23 mm across, which a stand may raise; its
left edge, middle and right edge each imaged. The mirror equation twice, near
the axis, for the comparison. No time loop.

**What it shows** (the toy, the coin in the middle). The image floats 3.4 mm
above the hole's edge (the coin's middle lies 0.4 mm up on its rim, its image
0.4 mm above the upper vertex), as wide as the coin and turned round (−1.00),
sharp to under a micrometre; 69 % of the fan make it, the other 31 % go
straight out through the hole. The coin 1 cm to the right: its image 1.0 cm
to the left, 2.9 mm above the edge; above the edge up to 2.6 cm out, under it
from 2.7 cm, none past 3.4 cm (its light meets the upper mirror where the
image would be). Lifted 2 mm, the image is already below the hole's edge (at
first it sinks by the lift while the edge rises by it); lifted 1 cm, 1.56 cm
below (the mirror equation 1.57), 0.93 as wide; lifted 3.25 cm, a second
image after four reflections floats 1.5 mm above the edge. On a 1 cm stand
the image floats 1.47 cm above the edge, 4 % wider; on 2 cm, 3.03 cm, 22 %
wider. A point beside the axis is imaged as far on the other side, a point
above the lower vertex as far above the upper one (upright), to second order.

**The page.** In a dark room (both themes alike), the section: the two
mirrors, the coin in two colours (so its image shows turned round), a fan of
3 to 41 rays from its middle (yellow out through the hole after two
reflections, grey straight out, blue after four, red otherwise), the image as
the coin's two halves where its edges are imaged, and a ring at the second
image. The coin is dragged (`holdTouch`) or moved by the arrow keys; sliders
for the upper mirror's lift (up to half a focal length) and the fan; a status
(the image so many mm above the edge, below it, or none) and the second
image's; tiles: the coin and the image from the middle, the image above the
edge, the width ratio, the blur, the rays to the image. "Rebuild the toy":
the hole, the coin's diameter, a stand, with the mirrors' width, the height
vertex to vertex and the image by the mirror equation. "The trick" charts the
image's height above the hole's edge over the lift, traced, by the mirror
equation, and the second image. The drawing is a `group` while the coin in it
is a slider (an `img`'s parts are hidden from a screen reader), an `img` in
the preview. The preview slides the coin 2.8 cm either way over 9 s. Topic
"light", no lesson (geometry, no equation of motion). **No route**: the
defaults carry the toy and its coin (`mirage` in `/experiments/defaults`),
the port (`simulate/mirage.ts`) the rest, held to the engine on five toys
(the exhibit with the coin in the middle, beside it, near the hole's edge,
under the upper mirror and raised; lifted 1 cm and 3.25 cm; a large one
lifted a whole focal length with the widest hole; a small one with the
narrowest hole): every point's image after two and four reflections and a fan
of nine rays, numbers below a picometre compared as nought (an image's x on
the axis is the rounding of a fan's sines).

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** the third dimension (the mirrors are round, and rays
outside the section are missing; by the axis's symmetry, "on the other side"
in each section is half a turn about the axis); the brightness (the fan is
even in angle, not in the light a coin sends, and the coating takes a share
at each reflection); the eye, which takes only the rays that reach it; the
light on the coin; its thickness.

**Checked by** `tests/unit/test_experiment_mirage.py`: the rims at `√2·f` and
`f/2`, the toy's 22.8 cm, 8.06 cm, 2.83 and the hole's edge 7.76 cm up; a ray
from the lower vertex at six angles straight down off the upper mirror and
through the upper vertex; every reflection's point against a search by
halving and its angles against a normal by a difference quotient; points
beside and above the vertex imaged at `−x` and `f + y` to second order; every
figure above; the mirror equation against the hand's; rays out between the
rims and trapped; the refusals; the four check cases and every number their
words give.

**The check cases** (`domain/checks/mirage.py`), the sources read on
2026-12-01: `parallel`, a ray from the lower vertex (the upper mirror's
focus) at 30° leaves the upper mirror parallel to the axis (Wikipedia,
"Parabola", lead: the reflective property), to rounding; `focus`, the same
ray crosses the axis `f = c²/(16d)` above the lower vertex, `c` and `d` the
lower mirror's width and depth at its rim (Wikipedia, "Parabola" §Focal
length calculated from parameters of a chord; Adhya, Noé and Metcalf's
abstract: "the mirrors are exactly one focal length apart"), to rounding;
`turned` (derived), a point 1 mm beside the axis imaged at −1 mm by the ray
matrices `S·M·S·M·S` with `R = 2f` (Wikipedia, "Ray transfer matrix
analysis", free space and the curved mirror; "Parabola" §Focal length and
radius of curvature at the vertex; Adhya's research journal: "When B=0, then
the element A is the magnification"), allowed 10⁻⁴ (the second order, 6·10⁻⁶
here); `lifted` (derived), the upper mirror lifted 1 cm, the mirror equation
twice (Wikipedia, "Curved mirror" §Mirror equation) gives 7.16 cm and the
traced image lies 0.05 mm higher, allowed 10⁻³ (the image's rays meet the
mirrors far from the axis). The Stony Brook pages are plain text, quoted as
fetched; the brief's "Optical illusion" was not used, the toy's geometry
being in them.

## Kelvin's thunderstorm (`experiments.kelvin`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md`). Two thin
jets fall from one reservoir, each breaking into drops inside a metal ring
and dripping into a metal can on an insulating foot; the left ring is wired
to the right can, the right ring to the left. Between the cans two balls
stand a few millimetres apart. Nothing is switched on; after some seconds a
spark cracks across the gap, then again every few seconds. Kelvin described
it in 1867 as his "water-dropping condenser" (Wikipedia, "Kelvin water
dropper"), which the page's origin line says. No such exhibit was found at
the Technorama: none of the 517 exhibit pages in its explorer's sitemap
(`explorer.technorama.ch/sitemap.xml`, read 2026-12-01) names Kelvin, a drop
generator or influence; its electrostatics are the "Hochspannungsrutsche"
and the "Elektrostatischer Tanz". So the page claims no model there; the main
session decides on the credit line.

**The model** (`domain/experiments/kelvin.py`). Each can with its ring and
wires is a capacitor `C` = 10 pF to its surroundings; the reservoir is at
none. A drop tearing off inside a ring at `V` takes `q = −c·V`, `c` = 0.2 pF
(the coupling), the left jet's from the right can and the right's from the
left; `n` = 50 drops a second from each jet. So `C·dV_L/dt = −n·c·V_R`,
`C·dV_R/dt = −n·c·V_L`: the difference `U = V_L − V_R` grows as `e^{αt}`,
`α = n·c/C` = 1/s, the sum fades as `e^{−αt}`. At air's 3 MV/m over the gap
(5 mm: 15 kV) a spark carries charge from can to can, leaving the sum as it
was and `U` at `V_r` = 100 V, its sign kept, which is assumed. The step is
exact over any `Δt` (`advance`): the sum and the difference apart, a spark
placed at `τ = ln(V_b/|U|)/α` inside the step; the page steps it a frame at a
time, so a hand on the drop rate or the gap is answered in the next frame,
and a gap narrowed under the voltage sparks at once. The start is a stray
volt on the left can.

**What it shows.** The voltage grows by `e` ≈ 2.7 every second; the first
spark after 9.6 s at 15 kV, the cans at ±7.5 kV, then one every 5.0 s
(`ln 150`); a spark takes 0.56 mJ (`C·(V_b² − V_r²)/4`). Twice the gap
doubles the voltage but adds only `ln 2/α` = 0.69 s, with four times the
spark: 1 mm sparks every 3.4 s at 3 kV, 10 mm every 5.7 s at 30 kV. Twice the
drops halve every wait (100 a second: 2.5 s; 10: 25 s). A drop at the spark
carries 1.5 nC, 75 nA a jet; the field takes 7.6 % of its fall's energy
(0.05 g from 30 cm; 31 % at 10 mm), and at 54 kV between the cans it would
take all of it: there the drops would no longer arrive. That is the page's
answer to where the energy comes from: the drops do `q·V` of work against
the can they fall into, exactly what the cans gain (`drops_power_w`).

**The brief's physics, read against its sources.** The brief wanted
Wikipedia's "Kelvin water dropper" quoted for the exponential growth; the
article describes the reinforcing loop but never says "exponential". The
growth is quoted instead from T. Knapen's MSc thesis (University of Twente,
2015), whose induction model (2.2) with `R_L = 0` and `R_g` infinite (his
"traditional Kelvin setup") is exactly the page's two equations, its
eigenvalues `−a ± b` with `a = 0`, `b = n·C_ind/C_L`; it also quotes Kelvin's
own "the charges augment in proportion to e^(ρt)". Garg et al.
(arXiv:1707.06861) measured the time between sparks against the gap (2.1 s
at 1 mm to 6.2 s at 7 mm in one run, nearly flat in another) and fit it
linearly or quadratically, not logarithmically as the model has it; the
model's logarithm rests on its assumed remainder and on a breakdown field
that does not change with the gap, and the page does not claim their data.

**The page.** The exhibit as a drawing (SVG): the reservoir, the two jets
whole down into their rings, the drops falling at `g` from the rings into the
cans, coloured by the sign of their charge and stronger with its size (on a
logarithmic scale from the stray volt to the spark, so the steady growth
shows as a steady brightening), the rings and the cans tinted and signed the
same way, the wires crosswise, the gap drawn wider as it is set, the spark as
a flash. Under it the voltage between the cans over the last 20 s, the
breakdown voltage dashed: the saw-tooth. Beside it the drop rate (10–100 a
second) and the gap (1–10 mm), both changing the running twin, and the time,
the voltage, the sparks, the wait for the next and a drop's charge now;
"Dosen entladen" starts again from the stray volt; real time or a quarter.
A second card gives the build's growth rate, breakdown voltage, first spark,
spark energy, a drop's charge at the spark and the field's share; the time
between sparks, the page's question, is held until the first spark. "The
trick" charts the voltage from the start on a logarithmic scale: every rise
a straight line of slope `α`. The preview starts 2.9 s before the first
spark, so the link preview, held after 3 s, catches its flash. Topic "electricity", lesson `first_order`. **No route**: the defaults
carry the build; the port (`simulate/kelvin.ts`) is held to the engine over
four builds and six starting cans (even, alike, past a narrowed gap, a hair
under the breakdown) at four steps, and a 30 s run each. The run is replayed
through the page's own `advance`; the energy and the drops' power are written
out in `simulate.test.ts` (2026-12-02, the dead-code check: `run`, `energyJ`,
`dropsPowerW` and three constants, only the test's, went).

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** the drops as drops (each pair adds 2 % at once, which
makes the first spark some 1 % later than the steady current); the drops'
repulsion, the jets fanning out, drops pulled onto the rings or pushed away
by the cans, the leakage through air and feet, all of which limit a real
dropper first; the breakdown field's rise in narrow gaps and its dependence
on humidity and the balls' shape; the spark's own course, whose remainder is
assumed (ten times less would add 2.3 s).

**Checked by** `tests/unit/test_experiment_kelvin.py`: the build; the growth
by `e` a second to 15 kV and the ±7.5 kV; the 9.6 s and 5.0 s and five
sparks in 30 s, each at 15 kV; the exact step against Runge–Kutta over the
two equations; the cans ending equal and opposite, the other sign, even and
alike cans; the drops' charges and the 1.5 nC and 75 nA; the energy account
by differences; the 0.56 mJ across a spark, the 7.6 %, the 54 kV; the 1 mm
and 10 mm gaps, `ln 2` and four times the spark; twice and a fifth the
drops; drop by drop 1 % later; frames against one long step, a narrowed gap,
many sparks in a step; the wait to the next spark; the refusals; and the
five checks with every figure their words state.

**Its checks** (five, `domain/checks/kelvin.py`), each quote read on
2026-12-01: the voltage between the cans after 5 s from 1 V, 148.41 V,
against Knapen's (2.2)–(2.5) and Kelvin's `e^(ρt)` (derived: `R_L = 0`,
`R_g` infinite), to 10⁻¹²; their sum after 3 s, 49.79 mV, against his (2.4)
(derived, `a = 0`), to 10⁻⁹; the first spark at 8 mm, 24 kV, against
Wikipedia's "Electrical breakdown" §Gases ("about 3 MV/m or 3 kV/mm") and
Garg et al. §III ("Breakdown voltage of air is 3 kV/mm"), to 10⁻¹²; the time
between sparks at 80 drops and 2 mm, 2.559 s, against `ln(V_b/V_r)/b`
(derived from the two, the remainder the model's), averaged over three, to
10⁻⁹; the cans' energy after 9 s, 164.1 µJ, against the drops' work summed
by Simpson's rule (derived from Wikipedia's "Kelvin water dropper"
§Principles of operation, OpenStax University Physics 2 §8.3 and Knapen's
(2.4)), to 10⁻⁹. Knapen's thesis and Garg et al. were read as PDFs, their
formulas transcribed in plain text; Wikipedia from its wikitext.

## Rubens' flame tube (`experiments.rubens`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md` #13). A long
pipe, closed at both ends, a row of small holes along its top, filled with a
burnable gas and lit: a row of small flames, all alike. A loudspeaker at one
end plays a tone; at certain tones the flames stand in waves, tall and short,
always the same distance apart, and between those tones they are nearly
level again. No flame tube was found at the Technorama (a web search and its
exhibits' sheets, 2026-12-01); its "Schallwellen werden sichtbar" (no. 10370,
after the Exploratorium's "Visible Effects of the Invisible"; the sheet at
explorer.technorama.ch) is a near relative: a tube with a loudspeaker at one
end, closed at the other, a liquid in it that sprays up in small fountains at
the standing wave's antinodes as the visitor turns "Lautstärke" and
"Frequenz". Whether "inspired by" holds is the main session's to decide.

**The model** (`domain/experiments/rubens.py`). The sound in the pipe obeys
the damped wave equation `p_tt + γ·p_t = c²·p_xx`, the cap rigid
(`∂p/∂x = 0` at `L`), the loudspeaker a piston that sends a wave of `P₀` in
(`∂p̂/∂x = −ik·P₀` at 0, all there would be in an endless pipe). Steadily
`p̂(x) = −i·P₀·cos(k(L − x))/sin(kL)`, `k = (ω/c)·√(1 − iγ/ω) = a − ib`,
its modulus `P₀·√(cos²(a(L − x)) + sinh²(b(L − x)))/√(sin²(aL) + sinh²(bL))`:
the tones `n·c/(2L)` of a pipe closed at both ends (the eigenvalues
`(nπc/L)²` of `−c²∂²/∂x²` with both ends `∂p/∂x = 0`), pressure antinodes at
both ends, nodes half a wave apart, in tune about `2c·P₀/(γL)` at the cap.
The speeds of sound at 20 °C: propane 246.59 m/s and methane 445.01 m/s
(NIST Chemistry WebBook), air 343 m/s. **The flames:** a hole's flow goes as
the square root of the pressure difference (Bernoulli) and a flame stands as
tall as its flow (Wikipedia, "Rubens tube", §Explanation), so a flame's
height over one without sound is `⟨√max(0, 1 + r·sin θ)⟩`, `r = |p̂|/p_g`,
nought while the pressure inside is below the room's. A closed form in the
complete elliptic integrals: `(2/π)·√(1 + r)·E(2r/(1 + r))` up to `r = 1`,
`(2/π)·√(2r)·(E(q) − (1 − q)·K(q))`, `q = (1 + r)/(2r)`, beyond, both by the
arithmetic–geometric mean. It falls to 0.844 at `r = 1.53` and is back at 1
at `r = 4.33`: the square root's bend makes a flame lower where the pressure
swings, and past the gas pressure the outflow's half of the swing wins. The
holes sit every 2.5 cm, the first and last half a spacing from the ends (60
on 1.5 m), never on a node of the sixth tone. No time loop: everything is a
closed form; the page's frame loop only turns the strobe's phase.

**The brief's reading, corrected.** The task had the flames grow with the
local pressure swing ("higher time-averaged gas flow where the pressure
oscillates most"). The sources say the opposite for normal use: Ficken and
Stephenson (*Phys. Teach.* 1979) found the flame maxima at the pressure
nodes, the time-averaged flow greatest there by Bernoulli, and saw it reverse
at low gas pressure or high amplitude (Gardner, Gee and Dix, *JASA* 2009,
who add "This phenomenon has not been fully explained"; Gee, *POMA* 2011, on
Rossing's 140–150 dB and Ficken and Stephenson's "gulping"). Wikipedia's
article says both (its Overview and History: tallest at the antinodes; its
Explanation: lower where the pressure oscillates). The model is the
Explanation's, and its own turn-over is the square root's; the page says it
reproduces a turn, not that it explains the real one.

**What it shows** (1.5 m of propane, `γ` = 40/s, `P₀` = 25 Pa, the gas
150 Pa above the room). Tones 82.2, 164.4, 246.6 … Hz, 114.3 Hz in air and
148.3 Hz in methane; the peaks lie 7.5·10⁻⁴ (propane) and 3.9·10⁻⁴ (air)
below the lowest tone. At the sixth tone, 493.2 Hz, half a wave is 25 cm,
the cap swings 205 Pa (137 dB), 8.2 times the loudspeaker's wave, every tone
as loud (one loss rate); between two tones 25 Pa. Six tall flames stand at the
six nodes; the shortest are 0.847 of a flame without sound, 15 % below the
tallest. At the third tone three tall flames and four short ones, as Gardner
et al.'s tube showed. The page starts at 450 Hz, between the fifth and sixth
tones, the flames level to 0.2 %. Turned up to 300 Pa the row turns over:
tallest, 1.64, where the pressure swings, seven tall flames (it turns between
70 and 75 Pa at the sixth tone, a little before the cap reaches 4.33 times
the gas pressure, the holes never quite on a node). With the page's 150 Pa
the turn is a sound of 147 dB, inside the 140–150 dB at which Rossing
expected the flames to change (Gee 2011); the 150 Pa are the page's choice,
no source found gives a tube's gas pressure ("since absolute static gas or
acoustic pressures were not reported", Gee).

**The page.** The pipe from the side: the loudspeaker on the left, the cap
on the right, a flame over every hole as tall as the model's flow (a propane
flame's own colours, the same in light and dark), and inside the pipe the
pressure's swing along it as a band, scaled to the swing in tune, the
pressure as a strobe lamp 0.5 Hz off the tone shows it, and the gas pressure
dashed (where the band passes it, gas stops for part of each swing). The
pitch (50–1000 Hz, the pipe's tones `n·c/(2L)` ticked under the track), the
loudspeaker (2–300 Pa, logarithmic), the gas (propane, methane, air; air
lights nothing and the page says so); Run/Pause for the strobe. **Sound**,
off at first: the loudspeaker's tone as a sine through `doppler-sound.ts`'s
`useGlidingTones` (retuned, not rebuilt, as the slider moves; used as it is),
the site's `SoundSwitch` and a volume slider, nothing stored. Figures: the
nearest tone, half a wavelength, the swing and level at the cap, the gas's
speed of sound. Held until a tone of the pipe is found (the cap at half its
swing in tune) or the reader asks: the verdict (tall at the nodes, or turned
over), the tallest and shortest flames, the count of tall flames, and the
resonance curve, the cap's swing over the pitch with a line at the tone.
"Change the pipe": length (0.5–5 m), losses (5–200/s), gas pressure
(20–1000 Pa); the lowest tone, the swing in tune `2cP₀/(γL)` and the swing
at which the flames turn, `4.33·p_g`. "The trick": the flame over the swing
in units of the gas pressure, the lowest and the turn marked. Topics sound
and oscillation, the lesson eigenvalues. **No route**: the defaults carry the
pipe; the port (`simulate/rubens.ts`) is held to the engine over six pipes
(the page's, loud, methane, air, short and lossy, long and nearly lossless)
at up to seven tones each — the wavenumber, the swing, the complex pressure
and the strobe at five places, every hole's flame, the count, the figures —
and the flow at thirteen swings and the elliptic integrals at five
parameters. The searches for the resonance peaks and the flames' spacing are
not ported; the page names the tones by the formula.

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** how tall a real flame stands for its flow and how it
flickers (the height is taken in step with the flow); the holes, which as
many small necks shift a real tube's lower tones upwards (Gardner's capstone
report saw one 58 % high) and stretch the flames' spacing past half a wave there;
the loudspeaker's mechanics (its end is no rigid cap, and what it sends
depends on the gas); losses that grow with the pitch (one rate here); the
flames' heat, which warms the gas and raises its speed of sound (Gardner et
al. estimated 256 m/s in their running tube).

**Checked by** `tests/unit/test_experiment_rubens.py`: the page's pipe, its
60 holes and the three speeds; the tones and their peaks below them; the
steady sound against the damped wave equation by differences, the cap held,
the loudspeaker's wave taken in; the swing as the pressure's modulus and the
strobe as its turned real part; both ends crests, six nodes 25 cm apart; the
205 Pa, 137 dB, 8.2 times, `2cP₀/(γL)` and the 25 Pa between; the flow's
closed form against a 200,000-point sum from no swing to 16.4 times the gas
pressure, `2√2/π` at 1, the elliptic integrals against their tables; the
0.844 at 1.53, the turn at 4.33 and 147 dB, falling before and rising after;
the level start; six tall flames at the quietest holes and the 15 %; three
tall and four short at the third tone; the turn at 300 Pa and between 70 and
75 Pa; the spacing and the speeds it gives; air without flames; the
refusals; and the six checks with every figure their words state.

**Its checks** (six, `domain/checks/rubens.py`), every quote fetched on
2026-12-01: the lowest tone in propane, 82.13 Hz against `nv/(2L)` =
82.20 Hz with NIST's 246.59 m/s ("Acoustic resonance" §Closed at both ends,
"Standing wave" §Standing wave in a pipe, which names the Rubens tube), to
10⁻³; the same in air, 114.29 against 114.33 Hz with "Speed of sound"'s
343 m/s, to 10⁻³; the spacing of the two tall flames nearest the cap at the
sixth tone, 24.998 cm against `c/(2f)` = 25 cm (derived: Gardner's capstone
report, "the distance between two peaks is one-half a wavelength", and
"Standing wave"'s `λ/2`), to 5·10⁻⁴; three tall flames at the third tone
(derived: Gardner, Gee and Dix's "four pressure antinodes and three pressure
nodes", Ficken and Stephenson's maxima at the nodes as they quote them, and
`λ = 2L/n`), exact; the speed of sound in methane read off the flames, 2·d·f
= 445.00 m/s against NIST's 445.01 (derived), to 5·10⁻⁴, the loudspeaker
turned down to 12 Pa so the tall flames stay at the nodes; and the flame at
the cap where the sound swings twice the gas pressure, the closed form
against a 100,000-point midpoint sum of Wikipedia's "Rubens tube"
§Explanation (derived), 0.8555, to 10⁻⁷. Wikipedia's "Rubens tube" states no
formula for the tones, so they are quoted from "Acoustic resonance" and
"Standing wave"; the papers were read as PDFs from physics.byu.edu, NIST's
tables as their text output.

## The falling slinky (`experiments.slinky`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md` #14). A
slinky hangs from a hand, stretched by its own weight, its turns wide apart
at the top and touching at the bottom. The hand lets go: the top falls, the
turns close one after another from the top down, and the bottom end hangs
where it was until the closed turns reach it; then all of it falls. No such
exhibit was found at the Technorama: its explorer's Mechanicum list
(`https://www.explorer.technorama.ch/en/ausstellung/mechanicum`, 44
exhibits, read 2026-12-01) has "Waves in springs (Big Slinky)", a
twelve-metre spring for waves along it, and nothing dropped; the page
stands without "inspired by", and the main session decides.

**The model** (`domain/experiments/slinky.py`). Cross and Wheatland's ideal
slinky (*Am. J. Phys.* 80 (2012) 1051, read in the accepted text,
arXiv:1208.4629v1, after Calkin 1993) as a tension spring: closed at `ℓ₁`,
parted only under more than the pretension `f₁`, Hookean with the whole
slinky's `k` once open. Hanging, each piece carries the weight below it, so
the turns are open down to the share `ξ₁` where `mg·(1 − ξ₁) = f₁` and touch
below; the closed forms are their Eq. (11) `X_B = ℓ₁ + mg·ξ₁²/(2k)`, Eq. (12)
for the centre of mass and Eq. (18) `t_c = √(m·ξ₁³/(3k))`. The fall itself
is not their closed form but a chain: 43 pieces of two turns (the 86 of
their slinky A), 44 point masses (half a piece at either end), springs of
`43·k` that pull with `f₁` at the closed spacing `ℓ₁/43`. Closer than that,
the turns touch: a contact spring 100 times quicker than the chain's quickest
swing (`ω_c = 100·2·43·√(k/m)`, for two joints of a piece's mass) and a
damper at half the critical one, pushing, never pulling. Stepped by the
block's Runge–Kutta (`rk4_second_order`) at a fifth of a contact's swing,
`h = 2π/(5ω_c)`: the steps to a collapse depend on `ξ₁` alone, not on the
mass or the stiffness, 3298 of 82 µs on the page's slinky. The fastest motion of a closed stack,
`√2·ω_c` damped so, sits at `h·|λ| = 1.78`, inside RK4's 2.70 in its
direction. The bottom counts as moving at a micrometre.

**The page's slinky** is Cross and Wheatland's metal slinky A: 215.5 g,
58 mm closed, 86 turns (their Table I), `k` = 0.69 N/m from their fit to its
fall (Table II); the pretension, which they do not give, is the page's
0.24 N, chosen so the model hangs 1.26 m as their Table I measured (ξ₁ =
0.8864, their fit 0.89; 9.8 turns closed at the bottom, their Table III
counts 10). Their plastic slinky B (48.7 g, 66 mm, `k` = 0.22, ξ₁ = 1) gives
`t_c` = 0.2716 s against their 0.27 and hangs 1.151 m against the measured
1.14 m (1 %).

**What it shows.** Hanging 1.26 m (the chain 1.26131 m against Eq. (11)'s
1.26133). `t_c` = 0.26928 s by Eq. (18); the chain's bottom moves 1 µm at
0.26958 s, 0.11 % later, and within 0.5 % after `t_c` at the sliders' corners
and for slinky B. Up to 99 % of `t_c` the bottom moves by rounding only,
10⁻¹⁴ m; in the last per cent a tenth of a nanometre, the front's push
through the closed bottom turns. The centre of mass falls as `½gt²` to
10⁻¹⁵ m all the way (the pieces' pulls and the contacts cancel in pairs):
0.36 m in the 0.27 s the bottom waits, while the top falls 1.20 m, to the
closed slinky's length above the bottom. Closed turns press into each other
by an eighth of their spacing at most (0.875). Without the damper the turns
hand the blow on as Newton's cradle does and the bottom moves after 0.19 s,
72 % of `t_c`: the collapse front of Calkin's model needs turns that stay
together once they meet, which a real slinky's do.

**The page.** The slinky from the side, the hand above it, each of the 86
turns an ellipse seen a little from above (halves behind faint), its top
and bottom turn marked, the centre of mass a dot, a dashed line where the
bottom hung, and the clock; drawn to fit the hanging slinky and its fall to
1.5 `t_c`. "Let go" and "Hang it up again"; a tenth, a twentieth of real
time or real time (a tenth to start with; it waits for the button, so
reduced motion needs nothing more). Under it the heights of top, centre of
mass and bottom against the hand, drawn as far as the clock has come (40
stages over the fall, not every frame) on a pinned axis, `t_c` marked once
the answer is out. Figures: the hanging length, the turns closed at the
bottom, and, **held** until the clock passes the chain's bottom moving or
the reader asks, how long the bottom waits. Sliders: mass 100–300 g,
stiffness 0.5–2 N/m (the pretension and the closed length stay; with them
ξ₁ runs from 0.76 to 0.92 and the hanging length from 0.20 to 2.54 m). What
happens: the hanging shares (`mg·(1 − ξ₁) = f₁`), Eq. (11), Eq. (18) and the
centre of mass's `½gt²`, and what is left out. How it is computed: the
chain's equation and the contact's, 88 first-order equations, the step. The
trick: the whole fall with a stone let go where the centre of mass hangs
(Eq. 12), dashed, which falls on the centre's own line; the two times
(formula and chain) and the centre's drop in words. Topic
oscillation, lesson numerics (the step set by the stiff contacts, as the
lesson's Euler past `2τ`). **No route**: the defaults carry the slinky; the
port (`simulate/slinky.ts`) is held to the engine over the constants and
three builds (slinky A, slinky B with no pretension, the sliders' heavy and
soft corner at 2.54 m): every closed form, the masses, the contact, the
step, the hanging chain, its centre, the bottom's start and a run of 1.25
`t_c`, bit for bit (only `+ − × ÷` and `sqrt` in the loop). The preview
hangs 0.8 s, falls at a tenth of real time and holds its end 1.2 s; its
still is two thirds into the collapse.

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** air; any swing or twist of the slinky; the hand,
which lets go of the top turn at once; a real slinky's turns closing over a
few turns behind the front (Cross and Wheatland's finite collapse, which
leaves `t_c` as it is) where the chain's front is as sharp as its pieces are
short; the closed turns' give.

**Checked by** `tests/unit/test_experiment_slinky.py`: the page's slinky as
slinky A; Eqs. (11) and (12) as integrals of Eq. (10) by a midpoint sum; the
hanging chain at rest and against them; slinky B; the bottom still to
10⁻¹² m up to 99 % of `t_c` and under a nanometre to `t_c`; the centre's
`½gt²` to 10⁻¹² m; the contacts' give; the bottom within 0.5 % after `t_c`
at four builds and 0.11 % on the page's; the loop against the tests' own
integrator; the damper's 0.19 s; the refusals; every figure of the prose and
the cases' words against the German catalogue; the browser cases' reach.

**Its checks** (five, `domain/checks/slinky.py`), every quote from the
arXiv text read on 2026-12-01 (`https://arxiv.org/abs/1208.4629`, the PDF's
text and the abstract page): `collapse` (derived: `ξ₁` from
`mg·(1 − ξ₁) = f₁`, from their Eqs. (5)–(6) and §III A), Eq. (18) against
the chain's bottom moving, 0.26928 against 0.26958 s, allowed 0.5 %;
`measured`, the chain's 0.2696 s against Table II's 0.27 s for slinky A,
allowed 2 % (two digits); `still` (derived), the bottom at 0.9 `t_c` against
the abstract's "the bottom of the slinky does not begin to fall until …",
4·10⁻¹³ mm, allowed a nanometre; `centre`, the chain's centre of mass after
2449 steps (0.2 s) against Eq. (19)'s `½gt²`, 196.1 mm to 4·10⁻¹⁵, allowed
10⁻⁹; `hanging` (derived), the hanging chain against Eq. (11), 1.26131
against 1.26133 m, allowed 10⁻⁴. "Set it up" sets the mass and the
stiffness and lets go; `still` and `centre` stop the clock at their time.

## Decay with dice (`experiments.decay`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md` #15). A box
of a hundred dice: throw them all, take out every die that shows a six,
throw the rest, again and again. Nobody can say which die goes next, yet the
box empties the same way every time, by about half every four throws, as a
radioactive sample does. A classroom classic (the University of Toronto's
first-year module "Radioactive Half-Life", D. M. Harrison 2005, is this
exhibit with a hundred dice, and asks for "six or one" too). No such
exhibit was found at the Technorama: a web search, and its park booklet
(`explorer.technorama.ch/media/dokumente/Parkbuch_Deutsch.pdf`), which names
no dice, decay, half-life or radioactivity; its exhibit list does not load
without JavaScript. So the page stands without "inspired by"; the main
session decides.

**The model** (`domain/experiments/decay.py`). A die of `s` faces goes out
when it shows one of its `m` highest, the chance `p = m/s` (`1/6` for the
exhibit's sixes), and it has no memory. So `N₀` dice leave
`⟨N_k⟩ = N₀·(1 − p)ᵏ` on average after `k` throws, the decay law `N₀·e^(−λk)`
at every whole throw with `λ = ln(1/(1 − p))`, and half are gone after
`k½ = ln 2/λ`. One throw of `N` dice takes out a binomial number, spread
`√(N·p·(1 − p))`; the count after `k` throws is binomial too,
`B(N₀, qᵏ)`. The engine steps the mean (`× q`) and the variance
(`q²·Var + p·q·⟨N⟩`, the law of total variance) throw by throw; the closed
forms are the tests' and the checks'. The smooth curve between the throws
is `N₀·e^(−λt)`; the trick's dashed one, `N₀·e^(−p·t)` (`continuous`), is
what taking the chance for the rate would give. The throws until the box is
empty, on average, `Σₖ (1 − (1 − qᵏ)^N₀)`, summed until a term is below
10⁻¹⁶ of the sum. The dice are thrown from Mulberry32 seeded 1907 (the year
Wikipedia's "Half-life" gives for Rutherford's discovery of the principle;
galton's generator, written again in the module so no change to galton's
unchecks this one): throw after throw, the dice still in, in their places'
order, take the next draw `u` and show `⌊u·s⌋ + 1`. Bounds: 1–1000 dice
(the page 10–1000), the dice 4, 6, 8, 10, 12, 20, 1 to `s − 1` faces out,
seeds 0 to 2³² − 1, at most 1000 throws (a d20 die outlives them with the
chance 5·10⁻²³).

**What it shows** (100 dice, the sixes). `p` = 0.167, `λ` = 0.182 per
throw, `k½` = 3.80 throws (twice: 7.60); a die stays 1/p = 6 throws on
average, the last counted. A throw of a hundred takes out 16.7 ± 3.7; after
four throws 48.2 ± 5.0 are left. Taking 1/6 for the rate gives
6·ln 2 = 4.16 throws instead (the IMA's puzzle, below); a d20 with one face
13.51 against 13.86. At one half-life the band is ±√N₀/2: 5 dice of 100,
15.8 of 1000. The box is empty after 29 throws on average (28.95), a
thousand dice only 12.6 throws later (41.56). Six or one out: 1.71 throws.
The exhibit's run: 100, 88, 78, 63, 51, 44 … half gone after the fifth
throw, empty after 23, a die staying 6.19 throws on average.

**The page.** "Throw the dice": the box from above, each die at its place
in a grid, showing the face of its latest throw (pips on a d6, the number on
the others, drawn as the die's face: a triangle, a square, a diamond, a kite,
a pentagon, a hexagon, schematic), the dice the latest throw takes out in
colour, the places of those already out empty; each throw sets the dice a
little askew (drawn). "Throw once", "Throw until empty" (a throw every
0.8 s, real time or five times; Pause), "To the end", "All back in the
box", "New dice" (the next seed, throwing at once). Figures: the throws, the
dice in the box, out on the latest throw, a die's stay once the box is
empty; the expected count `⟨N_k⟩`, its spread `σ_k` and the half-life are
**held** until half the dice are gone or the reader asks. Under it the
count after each throw as dots, with (held) the decay law, the band one
spread either side and the half line; its frame four half-lives, on with
the throws past them (the run's own end would tell when the box empties).
"Fill the box": the die (d4 to d20), 10–1000 dice, the faces taken out,
the chance said under them. "The trick": a die's lack of memory, the
4.16-against-3.80 puzzle, the figures for the box as set, the share left
against the throws for the dice and for the rate `p`, the band's √N₀ and
the throws until empty. Topic chance; lesson first-order (`dN/dt = −λN`, the
steps' limit). **No route**: the defaults carry the box; the port
(`simulate/decay.ts`) is held to the engine over the constants, 64 draws
from six seeds (bit for bit), ten boxes (every die, one to five faces of
the d6, one die and a thousand) with their figures, 40 throws of mean and
spread and the two curves at six times, and five runs (the exhibit's, a
thousand from the last seed, one die, a slow d20 and a quick d4): the
counts, the first hundred dice's stays and five dice's faces. The draws are
held through `throwDice`: a die of 2³² faces, none taken out, gives every
draw back exactly (2026-12-02, the dead-code check: `uniforms` and
`EXHIBIT_SEED`, only the test's, went). The preview
throws run after run, a throw every half second, from three throws into the
first.

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** dice that are not fair or stay on an edge; a hand
that miscounts; the time between the throws (a die goes only at a throw, an
atom at any instant): the dice are a model of decay, not a sample. Which
faces go is only their number: the page takes out the highest.

**Checked by** `tests/unit/test_experiment_decay.py`: the mean against
`100·(5/6)ᵏ` in exact fractions for 30 throws, and the law through it; the
stepped spread against the binomial `√(N₀·qᵏ·(1 − qᵏ))` for four boxes; the
emptying against the sum by exact fractions for three dice, and one die's
1/p; the generator against Mulberry32's first draw and galton's; a run's
draws in place order, each die's last face its only marked one, the counts
from the stays; a thousand dice within four spreads of the curve from three
seeds; the first throw of a thousand over a hundred seeds a sixth, its
scatter about 11.8; no memory (the dice left after five throws stay six
more); every figure above; the refusals; and the six checks with the
figures their words state.

**Its checks** (six, `domain/checks/decay.py`): `half_life`, the engine's
3.8018 throws against τ = ln(2)/ln(6/5) ≈ 3.80, quoted from the
Institute of Mathematics and its Applications' "Radioactive Dice" solution
sheet (2011, Method 2, with its Method 1, 6·ln 2 ≈ 4.16, the wrong answer
it sets beside it), and Wikipedia's "Exponential decay" (`t½ = ln(2)/λ`);
`four_throws`, the stepped mean after four throws against the sheet's
`(5/6)ᵗ·N₀`, 48.23 by the exact fraction; `three_half_lives`, the curve
`N₀·e^(−λt)` at 3·k½ against the 1/8 "Exponential decay" states for three
half-lives, 12.5 dice; `spread` (derived), the stepped band after four
throws against the binomial spread of the dice still in, 4.997
("Binomial distribution" §Expected value and variance, "Law of total
variance"); `stay` (derived), a thousand dice from the seed against the
geometric distribution's mean 1/p = 6 ("Geometric distribution" §Moments
and cumulants, whose example is exactly a die rolled to its first face),
allowed three standard errors, 8.66 % ("Standard error"), at 6.017 (0.1
standard errors); `six_or_one` (derived), the six-or-one die of the
Toronto module's Part Three, which asks for its half-life without giving it,
against ln 2/ln(3/2) = 1.71. Every quote read on 2026-12-01: the
Wikipedia pages from their wikitext, the two PDFs from their text.

## Moiré (`experiments.moire`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md` #16). Two clear
sheets printed with fine black lines, a millimetre apart, lie on each other
on a light box. Turn the top one by a few degrees: broad dark bands appear
nearly across the lines, many lines wide, and crowd together as it turns
further; slide it by a hair and the bands run far. The Technorama has a
"Moiré" (10290, in "Mathmagic", `explorer.technorama.ch/en/exhibit/moire`):
two perforated plates mounted one behind the other at a distance, whose
"black point clouds" change with the viewing distance, so dots, not lines,
and moved by the visitor's own position, not by turning a sheet; its
experiment page "Moire Patterns" suggests two transparencies turned on an
overhead projector at home. Whether "inspired by" holds is the main
session's to decide.

**The model** (`domain/experiments/moire.py`). Each sheet's lines are counted
across from its middle: `u₁ = x/a₁` on the bottom sheet (its lines up the
page), `u₂ = ((x − x₀)·cos θ + (y − y₀)·sin θ)/a₂` on the top one, turned by
`θ` counter-clockwise about its own middle `(x₀, y₀)`. Where `δ = u₁ − u₂` is
whole, lines lie on lines and the gaps let the light through (pale); where it
is a half, each sheet's lines cover the other's gaps (dark). Each line is as
wide as its gap (`LINE_SHARE` ½), so the light seen from afar, the share of
a gap lying over a gap, is `T = ½ − |δ − n|`, `n` the whole number nearest
`δ`. `δ` grows by `G = (1/a₁ − cos θ/a₂, −sin θ/a₂)` a metre, so the dark
bands lie across `G`, `D = 1/|G| = a₁a₂/√(a₁² + a₂² − 2a₁a₂·cos θ)` apart:
`a/(2·sin(θ/2))` for sheets alike, `a₁a₂/|a₁ − a₂|` for parallel ones, the
difference of their lines a metre, as two forks beat `|f₁ − f₂|` times a
second. Sliding the top sheet by `s` across its lines adds `s/a₂` to `δ`
everywhere: the bands move `s·D/a₂`, a whole band for a line. Bands count as
broad from three line spacings of the coarser sheet (`BROAD`); sheets alike
and parallel (within 10⁻¹² bands a line) have none. No time loop and no
differential equation: closed forms.

**What it shows** (lines 1 mm apart, the top sheet turned by 5°). Bands
11.5 mm apart (11.463), 87.5° to the lines, nearly across (`90° − θ/2` for
sheets alike); slid by a line, 1 mm, every band moves on by a whole band,
11.5 times as far; 6° closes them to 9.6 mm, 1° opens them to 57.3 mm; at
20° they are 2.9 mm apart, under three lines, not broad (broad up to
`2·asin(1/6)` = 19.2°). Parallel sheets of 1 and 1.05 mm: 21 mm, the 21st
line of the one meeting the 20th of the other, 20 times as far as the sheet
and the other way. 1000 and 800 lines a metre (1 and 1.25 mm): 200 bands a
metre, every 5 mm. 1 and 1.1 mm turned by 10°: 5.279 mm, at 56.4° to the
lines.

**The page.** "Two sheets of lines": a light box (bright in either
appearance, as at the exhibit), the bottom sheet a square 44 mm across, the
top one a disc 36 mm across over it; the lines are drawn as they are, each as
wide as its gap, and the bands are what the eye makes of them (no band is
drawn). An orange knob near the disc's rim turns it (to ±20°), the grip at
its middle slides it (the disc itself too, with a mouse; a finger on the disc
away from the grip scrolls the page), both by `holdTouch`; sliders for the
turn and for the slide across its lines, a button that puts the sheet back in
the middle, a switch that marks the predicted dark bands (dashed, within the
disc). The status gives the bands' spacing or says there are none; under
three lines a notice says the bands are no broader than the lines. Figures:
the spacing, the bands' angle to the lines and (**held** until the sheet is
slid, the page's question) how many times as far as the sheet the bands run,
said in words too. "Change the sheets": the two line spacings, 0.8–1.25 mm.
"The trick": the bands printed nowhere, the beat of 1000 and 800 lines a
metre, the speedup, and the band spacing against the turn (1°–20°) for the
reader's sheets, the turn marked. The preview turns the top sheet 2.5° either
way about 5° over ten seconds. Topics "perception" and "light", no lesson.
**No route**: the defaults carry the sheets; the port (`simulate/moire.ts`)
is held to the engine over nine pairs of sheets (the exhibit's, the check
cases' three, sheets alike and parallel, turned the other way and slid off
the middle, turned too far for broad bands, a coarse sheet on a fine one at a
slant, a quarter turn): figures, `G`, the dark bands within 22 mm, the lines,
`δ` and the light at 45 places, and the spacing over 81 turns from 0° to 20°.
The light at a place is written out in `simulate.test.ts` on the port's `δ`
(2026-12-02, the dead-code check: `seen` and `nearest`, only the test's,
went).

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** the eye's averaging taken as ideal, over a patch some
lines wide but smaller than a band (under three lines the page says the
bands are not broad); moirés of higher order, where every second or third
line meets one (spacings near 2:1 or 3:2), not in `δ`, kept faint by the
sliders' 0.8–1.25 mm; the gap between the sheets (parallax from a slant);
ink not quite black and sheets not quite clear; the screen's own grid of
pixels, which the drawing lies on and which can make fine lines shimmer.

**Checked by** `tests/unit/test_experiment_moire.py`: the light through both
sheets' lines, integrated exactly along each row and blurred by a Gaussian of
1 mm (the eye a step back), against the formula's light blurred alike,
within 10⁻³ of the light box's at three places for five pairs of sheets (what
is left is the higher orders, a few 10⁻⁴); parallel sheets alike letting
through the overlap of their gaps however far one is slid, and no bands; the
dark bands where the light is none, along their length, as far apart as the
general formula; the bands of sheets alike at `90° − θ/2`; sliding by a line
giving the same bands, by a hair moving them `s·D/a₂`; every figure above;
the broad edge at `2·asin(1/6)`; the nearest whole number taking a half up;
the refusals; and the five checks with the figures their words state.

**Its checks** (five, `domain/checks/moire.py`), each measured on the page's
light seen from afar, its dark bands found along a cut by golden-section
search, never by the engine's closed forms; every quote read on 2026-12-01
from the articles' wikitext: `rotated`, the exhibit's 11.463 mm along the cut
at `90° + α/2` the source gives, against `D = (p/2)/sin(α/2)` (Wikipedia,
"Moiré pattern", §Rotated patterns), so a band turned the wrong way would
come out wider; `parallel`, 1 and 1.05 mm against `2d = p²/δp + p` = 21 mm
(§Moiré of parallel patterns, its geometrical approach); `speedup`, the dark band before and after a slide of
0.01 mm, −20 against `v_m/v_r = p_b/(p_b − p_r)` and "moves in the opposite
direction" (Wikipedia, "Line moiré", §Speedup of movements with moiré);
`inclined`, 1 and 1.1 mm at 10°, 5.279 mm along the cut at `α_m + 90°`,
against "Line moiré"'s general `T_m` and `α_m`; `beat` (derived), 200 dark
bands a metre counted along 10 cm for 1 and 1.25 mm against `|f₁ − f₂|`
(the envelope `cos(Bx)`, `B = (k₁ − k₂)/2`, and the beat as an acoustic
moiré, "Moiré pattern" §Mathematical function approach; the envelope
perceived at twice its frequency, `f_beat = f₁ − f₂`, Wikipedia, "Beat
(acoustics)"). The plan's "magnification: shifting one grating by a moves the
bands by D" is the speedup case.

## The heart in the coffee cup (`experiments.caustic`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md` #17). A cup of
coffee in sunlight, or a ring on a table under a lamp: inside, a bright curve
with a sharp point, the top of a heart, pointing away from the light; with
the lamp at the rim, a rounder heart, its point nearer the middle. No such
exhibit was found at the Technorama: its list of physics exhibits
(`explorer.technorama.ch/en/thema/physics`, read 2026-12-01) has "Delta
Phi", light reflected off a wavy metal surface into caustics on the ceiling
that spell Δ and Φ, and "The Circle's the Limit!", a laser reflected round
inside a circle, but no cup or ring. So "inspired by" does not hold; a
kitchen classic, as the LC circuit is a classroom one. The main session
decides how the site's one line stays true.

**The model** (`domain/experiments/caustic.py`). The cup seen from above, its
radius 1 (every length in it), the light in the plane of the coffee: the sun's
parallel rays, or a lamp's from a point on the rim or further out (1 to 1000
radii). Each ray is followed with vectors from where it crosses the rim to the
wall, reflected there (`r = d − 2(d·n)n`), across to the wall again, and once
more for two reflections; there it stops. On each reflected stretch, the point
where the ray touches the bright curve, the envelope of the rays, lies `s′`
along it by Coddington's equation for a round mirror in the plane of the
rays, `1/s + 1/s′ = 2/(R·cos θ)`, `θ` the angle to the wall's normal (the
same at every reflection in a circle), `s` the distance back to the light:
infinite for the sun (`s′ = R·cos θ/2`, a quarter of the chord), the lamp's
distance for a lamp (on the rim `2R·cos θ`, so `s′` a third of the chord),
the rest of the chord from the last curve after a reflection. The sun's rays
evenly across the cup's width, a lamp's evenly over the angles it shines into
the cup at, each carrying an equal share of the light. The picture is each
ray's length in each cell of a grid over the cup, cut where it crosses the
grid's lines, times its share over the cell's area. Where each once reflected
ray crosses the line from the light through the middle, for "the trick". No
time loop and no differential equation: geometry.

**What it shows.** The sun's curve is half a nephroid, `(R/4)(3 cos φ − cos 3φ,
3 sin φ − sin 3φ)` for the ray reflected at `φ` round the cup (light from the
left), its point `R/2` from the middle, away from the sun, 3 R long, one and a
half times the cup's width. A lamp on the rim draws the whole cardioid,
`r = (2R/3)(1 + cos ψ)` about its point `R/3` from the middle, away from the
lamp, 16/3 R long. Moved away, the lamp's point goes `d/(2d + 1)` from the
middle, from `R/3` towards the sun's `R/2` (0.49975 R at a thousand radii).
After a second reflection the middle rays meet again on the light's side,
`R/4` from the middle for the sun, `R/5` for a lamp on the rim. A ray a fifth
of the radius off the middle crosses the middle line only 0.01 R beyond the
point, half the radius off 0.58 R, seven tenths 0.70 R: the flat start of that
curve is the bright point. The brightest cell of the sun's picture lies at the
point. The point and the curve do not move as the light goes round the cup.

**The page.** "Light into the cup": the cup from above in a dark room (both
themes alike), a porcelain rim round the coffee, the light's picture from the
engine's grid (240 cells a side, each cell's light exposed by the cup's mean
light; on the screen each cell is softened 1–2–1 with its neighbours across
and down, since evenly spaced rays light neighbouring cells by one ray more or
less, and at 400 rays that showed as stripes and a fine lattice of a quarter
of the light over the coffee), the sun or the lamp outside the rim to drag
round it (`holdTouch`; a lamp further than 1.2 radii is drawn there, its
distance written beside the light's name in the drawing's corner), the sun's
way in as four faint parallel lines, a lamp's as its two grazing rays.
Toggles for the sun or the lamp and for one or two reflections, a slider for
the rays (10–2000, opening at 1000, some four rays a cell: few show each ray,
many only where they pile up) and one for the light's direction; a switch
draws the computed curves dashed and rings where the middle rays meet. The
status
(**held** until the light is tried, the page's question) says how far from
the middle the middle rays meet, and after a second reflection where they
meet again; figures: the point and the curve's length for each reflection.
"Move the lamp away": its distance (1–10 radii; moving it switches to the
lamp) and the point against the distance, the sun's `R/2` beside it. "The
trick": where each once reflected ray crosses the middle line against how far
off the middle it runs, sun and lamp on the rim. The preview: the sun once
round the cup in 24 s, 300 rays. Topics "light" and "geometry", no lesson.
**No route**: the defaults carry the light; the port (`simulate/caustic.ts`)
is held to the engine over five lights (the sun, a lamp on the rim, a lamp
2.5 radii away with two reflections, the sun from below right with two, a lamp
a thousand radii away): eight rays from grazing to grazing through the middle
one, a fan of seven, the curves at 41 points, the crossings, the points, the
figures and a picture of 60 rays on 12 × 12 cells. The page keeps the lamp
between `LAMP_NEAREST` and `LAMP_FARTHEST` itself (2026-12-02, the dead-code
check: the port's `check`, only the test's, went, and with it its refusal of
a lamp inside the rim and of three reflections).

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** the third dimension (the light comes in from above
over the rim; the upright wall turns its way across the cup as here and leaves
its slant alone, so the curve from above is this one, but the near wall shades
part of the coffee, and with the sun high, light reflected low on the wall
reaches the coffee before the curve); the wall's reflectance (here all the
light at every angle; glaze reflects part, a polished ring most); reflections
past the second; the sun's size, which blurs the point a little; colour.

**Checked by** `tests/unit/test_experiment_caustic.py`: each ray's point of the
curve against where two rays a hair apart cross (to 10⁻⁹, five lights, both
reflections); every reflection keeping the angle and ending on the wall; the
quarter and the third of the chord; the sun's points against the nephroid and
the lamp's against the cardioid about `(R/3, 0)`; the points `R/2` and `R/3`
wherever the light comes from; the second points `−R/4` and `−R/5`; the
lengths 3 R and 16/3 R; the lamp's point `d/(2d + 1)` and rising with the
distance; the crossings; the picture's light against the rays' lengths and
its brightest cell within a cell of the sun's point; the fan's even shares;
the refusals; and the five checks with the figures their words state.

**Its checks** (five, `domain/checks/caustic.py`), every quote read on
2026-12-01 from the articles' wikitext: `nephroid`, the sun from below and
the ray reflected at `φ` = 60° (half the radius off the middle), its traced
point √7/4 = 0.661 R from the middle against the tangent point
`(3 cos φ + cos 3φ, 3 sin φ + sin 3φ)` on the circle of radius 4 (Wikipedia,
"Nephroid", §Nephroid as caustic of one half of a circle); `cusp`, the point
`R/2` against a spherical mirror's focal length, half its radius (Wikipedia,
"Focal length"); `length` (derived), 3 R measured as 2000 straight pieces
(4·10⁻⁷ short) against half of `L = 24a`, `a = R/4` (§Metric properties,
§Orientation); `cardioid`, the lamp on the rim's point `R/3` against the cusp
of `r = 2(1 + cos φ)` at the origin, the circle of radius 3 about (1, 0),
the lamp on the right (Wikipedia, "Cardioid", §Cardioid as caustic of a
circle, and its figure's caption); `twice` (derived), the second point
`−R/4` against the mirror equation used twice, `d_o = 3R/2`, `d_i = 3R/4`
(Wikipedia, "Curved mirror", §Mirror equation). The plan's "the light source
at the rim gives a cardioid with the cusp at the rim's opposite" holds as
the source says it: the cusp lies `R/3` from the middle on the side away from
the lamp, and the cardioid passes through the lamp's point smoothly.

## Rollers of constant width (`experiments.rollers`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md` #19). A
board lies on rollers whose cross-section is a Reuleaux triangle; pushed,
it glides flat and level, as on round rollers, though the rollers' centres
go up and down, so the same shape would make a poor wheel on an axle. The
Technorama's explorer shows "Non-round Wheels" (10455, square and pentagon
wheels on catenaries, fetched 2026-12-01) but no constant-width rollers that
a search found; the Exploratorium has "Non-Round Rollers". Whether "inspired
by" holds is the main session's to decide.

**The model** (`domain/experiments/rollers.py`). Every shape is its support
function `h(θ)`, the distance from its centre to the line that touches it
with its outward normal along `θ`. Under the board a roller is held between
two parallel touching lines, the floor and the board, `h(θ) + h(θ + π)`
apart: the board's height at that roller. For a curve of constant width
that sum is `w` in every direction. A Reuleaux polygon of `n` (odd)
corners, its corners `R = w/(2·cos(π/(2n)))` from the centre, has
`h = R·cos δ` while a corner touches and `w − R·cos δ` on an arc of radius
`w` about the opposite corner, `δ` the angle from the nearest corner's
direction or its opposite. Rolling without slipping, the roller turns about
its floor contact; with constant width the board's contact lies straight
above it, so the board moves `w·dψ` while the roller turns `dψ`: `X = w·ψ`.
The floor contact moves on by the outline rolled, `S(θ) = ∫ρ dθ` with
`ρ = h + h″` (`w` on an arc, naught at a corner), and the centre stands
`h′` behind it. **The counterexample** is an oval, `h = w/2 + d·cos 2θ`,
`d = 0.075·w`: smooth and convex, its width running from `0.85·w` to
`1.15·w`; its board moves `b(ψ)·dψ` with `b = w − 2d·cos 2ψ`, so
`X = w·ψ − d·sin 2ψ`, turned back into `ψ` by twelve Newton steps (five
reach the last bit). No time loop, no differential equation: the page's
frame loop pushes the board at a steady 0.15 m/s.

**What it shows** (the page's triangle, 20 cm wide). The board stays at
20.0 cm, the centre goes from 8.5 to 11.5 cm (corners 11.5 cm out), up
and down by 3.1 cm, 15.5 % of the width, three times a turn; the pentagon's
by 1.0 cm, 5.1 %; the circle's stays at 10.0 cm. All three, and the oval,
are π·w = 62.8 cm round, and the board goes 125.7 cm in a turn of the
rollers, twice their way. The areas: the triangle 281.9 cm² (0.705·w²),
the pentagon 303.4, the circle 314.2 (0.785·w²). On the oval the board goes
from 17.0 to 23.0 cm, 6.0 cm, and its centre by 3.0 cm. **Barbier cannot be
turned round:** the oval is π times its mean width round too.

**The page.** "The board on the rollers": the floor, two rollers 45 cm
apart, the board 1 m long on them with a grip at its rear end, pushed by
mouse or finger (`holdTouch` on the board) up to 50 cm, or gliding at a
steady pace and starting again (for every shape at 10 to 30 cm the rollers
stay 9 cm apart at the closest and the rear one's top 10 cm inside the
board's end, scanned in the scratchpad, not a test). The rear roller lies turned by
`π/n` (a corner down where the front one has an arc's middle on the floor)
for the constant-width shapes; the two ovals lie in step, since turned
against each other they would tilt the board, which the model cannot. Each
roller's dashed line joins its floor and board contacts (straight up for
constant width, askew on the oval). "Traces": the front roller's centre
and the board's underside at its front end, the width dashed. Held until
the board has gone a quarter turn (`w·π/2`), or the reader asks: the
verdict per shape and the centres' (or the board's) rise and fall. "Change
the rollers": the width, 10–30 cm (the rear roller still carries the board
pushed all the way), with perimeter, area, centre to corner, both rises and
falls, and the board's way per turn. "The trick": the two touching lines,
the centre between them but not midway, Barbier, the areas, the oval; a
chart over one turn of the board's height, the centre's, and a round
roller's centre dashed. A "geometry" exhibit, no lesson. **No route**:
everything shown is the port's (`simulate/rollers.ts`), held to the engine
over seven rollers (the four shapes, three other widths), five starting
turns and thirteen pushes each, the support, outline, poses and figures.
The width across a direction is the support's two sides, added in
`simulate.test.ts` (2026-12-02, the dead-code check: `widthM`, only the
test's, went).

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** everything but the geometry: slipping, the give of
rollers, board and floor, the forces; the rollers lie parallel, and the
ovals in step; nothing of the rollers' length or ends.

**Checked by** `tests/unit/test_experiment_rollers.py`: every figure above;
the width of the three constant-width shapes in every direction at three
sizes, and the board at the width for five starting turns, its contact
straight above the floor's; the oval's widths and its board's rise and fall,
its contacts askew; the outline on the floor and under the board where the
pose says, nothing below the floor or above the board; rolling without
slipping on both sides, push by push; a turn's way π·w and the board's
2π·w; the centre's peaks per turn (three, five, two for the oval); the
centre highest on a corner and lowest on an arc's middle; the outline's
length and area summed from its points; the Reuleaux polygon's corners at
`R` and arcs at `w` from the opposite corner; the areas' order; the oval's
Newton steps against their equation; the refusals; and the six checks with
every figure their words state.

**Its checks** (six, `domain/checks/rollers.py`), the quotes fetched on
2026-12-01 from Wikipedia's raw wikitext and MathWorld's pages: the
triangle's outline summed over 30,000 chords against Barbier's `π·w`
(Wikipedia, "Barbier's theorem", lead and §Examples), to 10⁻⁹; its area by
the shoelace formula against `½(π − √3)·w²` (Wikipedia, "Reuleaux
triangle", §Extremal measures, and MathWorld's "Reuleaux Triangle", Eqs.
1–4), to 10⁻⁸; the board's height, the furthest of 6001 places over a turn,
against the width (Wikipedia, "Reuleaux triangle", §Mathematical properties,
and "Curve of constant width", §Applications, "supporting a level plane and
keeping it flat"); the pentagon's centre after one turn against `π·w`
(Barbier with MathWorld's "Roulette", "the arc lengths of wheel and road …
are equal as a consequence of no slipping"; derived); and the triangle's and
the pentagon's centre's rise and fall, 3.09 and 1.03 cm, against MathWorld's
polar equation of a Reuleaux polygon, `r(θ) = √(w² − sin²δ) − cos δ`,
scanned in 60,000 directions, its farthest reach less its nearest, scaled
to the width ("Reuleaux Polygon"; "the center of the roller moves up and
down" from "Curve of constant width"; derived: no source states the amount).

## Newton's cannon (`experiments.orbit`)

**The exhibit** (2026-12-01, the fourth series, `docs/plan.md` #18). Newton's
own thought experiment (*De mundi systemate*, 1728): a cannon on a mountain
so high it rises above the air fires a ball level, ever faster. The ball
lands ever farther away; at one speed it falls round the Earth and comes back
over the mountain; faster, its path is an ellipse reaching ever higher; and
from √2 times that speed it never comes back. No such exhibit was found at
the Technorama: a web search for Newton's cannon, orbit and satellite there,
and the site's `llms.txt` (`technorama.ch/llms.txt`), find only its
gravitation model, the gravity well's (`docs/plan.md`). So the page stands
without "inspired by"; its first paragraph says it is Newton's thought
experiment. The main session decides.

**The model** (`domain/experiments/newton_cannon.py`; not `orbit.py`: the
engine's barrel exports `orbit`, the hanging sphere's function, and a module
of that name would replace it on the package once imported, breaking
`test_experiments.py`'s `x.orbit`). The Earth a sphere, `R` = 6371 km (the
"globally averaged value"), pulling with `GM/r²`, `GM` = 3.986004418·10¹⁴
m³/s² (the IAU's geocentric gravitational constant); the ball a point fired
level from the mountain's top. Two coordinates in the plane of the shot,
`ẍ = −GM·x/r³`, `ÿ = −GM·y/r³`, stepped by Runge–Kutta at 1 s (written out,
as the funnel's: four numbers and a cheap pull). Over the 10 km/s ellipse's
lap (25 000 s) the 1 s step lies 0.05 mm from a ten times finer reference.
The ball has landed once its distance is a millimetre below `R` (a ball
fired on the circle from a mountain of no height skims the ground, and
rounding must not land it); the landing is found within the step by halving
a Runge–Kutta step from the last state forty times (the straight line
between the two steps missed the curved path by 1.7 m at 7 km/s, which the
check's tolerance had to cover) and put on the ground. A lap is counted
where the swept angle passes a whole turn, interpolated within the step. A
run ends where the ball lands or passes six Earth radii, the picture's
edge, or after two days. Closed forms beside the loop: the circle's speed
`√(GM/r)`, the escape speed `√(2GM/r)`, the circle's lap `2π√(r³/GM)`, the
grazing speed `√(2GM·R/(r(r + R)))` (the ellipse whose far side touches the
ground), the far apsis `r²v²/(2GM − r·v²)` and the path's lap by Kepler's
third law. Bounds: 0–2000 km, 0–15 km/s (the page's sliders 0–2000 km and
0–13 km/s; a typed value past the bounds is refused on the page, "Fire"
greyed).

**What it shows** (the page's mountain, 200 km). The pull at the ground
9.82 m/s²: a stone falls 4.9 m in the first second, and over 7.9 km the
ground drops 4.9 m below the horizontal, the circle's 7.91 km/s at the
ground. The circle takes 7.79 km/s from 200 km (7.91 at the ground), a lap
88.4 min (84.3 at the ground, Schuler's 84.4 with g = 9.81); the escape
11.01 km/s (11.19, the source's 11.186, at the ground). Slower than the
circle the ball lands: at 6 km/s after 1936 km and 5.4 min (the page's
default shot), at 7 km/s after 3310 km, at 7.5 km/s after 5911 km; from the
grazing speed, 7.73 km/s, it no longer lands, below the circle's own. At
10 km/s an ellipse out to 4.8 Earth radii, back over the mountain after
7.1 h.

**The page.** "Fire the cannon": the Earth, the mountain to scale with a
cannon drawn a fixed share of the picture, the ball and its path; up to
four earlier shots stay faint (cleared when the mountain changes, or by
"Clear the paths"). The picture is fitted to the shots as they are fired,
not to the slider (one that widened as the speed passed the circle's would
give the answer away): the Earth and the mountain, a whole ellipse, or six
Earth radii for a ball that leaves it. Time-lapse 2 min, 10 min or 1 h of
flight a second. Figures: speed, height, flight time, distance over the
ground, laps, the last lap; the circle's and the escape speed for this
mountain and the two marks on the speed slider are **held** until a shot
has gone round once or left the picture, or the reader asks. Said under
the picture: where it landed, or that it left the picture and comes back
after its lap or never. "The trick": the falling ball and the falling
ground, the landings, and a chart of the path's lowest and highest point
against the speed for the reader's mountain (below zero it lands; the two
meet at the circle; the highest leaves the chart before the escape). Topic
energy; lessons second order and numerics. **No route**: the defaults
carry the mountain and the shot; the port (`simulate/orbit.ts`) is held to
the engine over the constants, the closed forms at 0, 200 and 2000 km, and
nine shots (the default, a ball let fall, the circles from 200 km and from
the ground, 7.74 km/s just above grazing, the 10 km/s ellipse, 10.8 km/s
bound past the picture, 11.1 km/s escaping, 3 km/s from 2000 km), each run
27 000 s; and the page's own stepping to each run's end. Each run is
replayed through the page's own `advance`, and the circle's lap, the grazing
shot, the energy and the angular momentum are written out in
`simulate.test.ts` (2026-12-02, the dead-code check: `run` and those four,
only the tests', went, and with `run` its refusal of a run past `MAX_S`).
The preview fires
Newton's picture: 5, 6.5 and 7.4 km/s, the circle and 9 km/s, each until it
lands or has gone round once, and again.

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** the air (Newton's own assumption); the Earth's
turning (the speeds are against the stars); its flattening, the Moon and the
Sun.

**Checked by** `tests/unit/test_experiment_orbit.py`: the closed forms
against Wikipedia's 11.186 km/s, "about 11.0 km/s at a low Earth orbit of
200 km", "approximately 7.8 km/s" and Schuler's 84.4 min; the far side and
the lap against vis-viva and Kepler's third law; the grazing ellipse
touching `R`; the 1 s loop against the tests' own Runge–Kutta at 0.1 s over
25 000 s (under a millimetre); energy and angular momentum over the
ellipse's lap to 10⁻⁹; the circles from the ground and from 200 km held
within a micrometre over three laps; six landings from 200 km and one from
2000 km against the orbit equation (to 6 cm, the millimetre of slack on the
shallowest way down); a ball let fall against the radial Kepler fall; just
below and above the grazing speed; leaving the picture bound and free; the
run's sampling; the refusals; every figure the German prose states; and
the five checks with the figures their words state.

**Its checks** (five, `domain/checks/orbit.py`, the Earth's `GM` and `R`
written out again): `circle`, the speed half a lap after a shot at the
circle mark from 200 km, 7.788 km/s against `v = √(GM/r)` (Wikipedia
"Circular orbit" §Velocity; "Newton's cannonball": "If the speed is the
orbital speed at that altitude, it will go on circling … and return to the
mountain"), which a wrong mark or a wrong pull would move; `low_lap`, the
first lap at the circle mark from a mountain of no height, 84.347 min
against `T = 2π√(r³/μ)` ("Circular orbit"; "Schuler tuning": "about 84.4
minutes", reckoned there with g = 9.81 m/s²); `escape`, the escape mark at
the ground against √2 times the circle's speed, 11.186 km/s, as "Escape
velocity" states both; `energy`, `½v² − GM/r` a step past the first lap of
the 10 km/s ellipse (25 440 steps) against the launch's, −10.661 MJ/kg
("Specific orbital energy"); `lands` (derived), the landing of a 7 km/s shot
from 200 km, 3309.53 km, against the orbit equation `r = p/(1 + e cos θ)`
with the mountain as the far end ("Orbit equation" §Central, inverse-square
law force, and §Categorization of orbits: a level throw slower than the
circle has the Earth's centre as the far focus), 3·10⁻⁹ off: the
millimetre of slack, 9 mm along the shallow way down. Every quote read on
2026-12-01 from the Wikipedia pages' wikitext, the rendered sentences
checked for the constants' two.

## The pulsing reaction (`experiments.reaction`)

**The exhibit** (2026-12-02, the fourth series, `docs/plan.md` #20). The
Belousov–Zhabotinsky reaction: a stirred beaker of a clear liquid that turns
from red to blue and slowly back, by itself, every few minutes; poured as a
thin layer, blue rings spread from single spots, die where two meet, and a
broken ring's ends curl up into spirals. No such exhibit was found at the
Technorama (a web search for the reaction there finds none), so the page says
"a classic of the chemistry lecture" and not "inspired by"; the main session
decides.

**The model** (`domain/experiments/reaction.py`). The Oregonator of Field
and Noyes in Field's scaled form (Scholarpedia 2(5):1386, Eqs. (4)–(6)) with
Tyson and Fife's reduction, bromide at its steady value (Eqs. (7)–(9)):
`ε·dx/dτ = x(1 − x) − f·z·(x − q)/(x + q)`, `dz/dτ = x − z`, `x` the
autocatalytic HBrO₂, `z` the oxidised catalyst (the colour). `ε`, `q` and the
time `τ = k_c·B·t` come from Field's own rate constants and concentrations
(Fig. 2: `k₁`–`k₄`, `A` = 0.06 M, `B` = 0.02 M, `k_c` = 1/(M·s)): `ε` =
0.00992, `q` = 0.0000762, one `τ` 50 s. Field rounds `ε` to 9.90·10⁻³; his
own constants give 9.92·10⁻³ (0.2 % more), and the engine takes the
constants. The one knob is `f`, the stoichiometric factor. **The eigenvalues
decide**: the resting state `z = x`, `x` from `x² + (f + q − 1)x − q(1 + f) =
0`; the Jacobian there has a positive determinant at every `f` (0.1 to 4),
so its trace decides, positive between the Hopf points `f` = 0.505 and 2.397
(found by bisecting the trace); as `k_c → 0` the range goes to 0.5 < f < 1 +
√2, Field's own limit. At `f` = 1 both eigenvalues are real and positive (96
and 0.026 per `τ`). **Stiff**: on the cycle's low branch `|∂ẋ/∂x|` reaches
180 000 per `τ` (`z`'s own rate is 1), so classical Runge–Kutta would need
steps under 1.5·10⁻⁵ `τ` (an RK4 with its step bounded by that rate took
2.9 million steps for 25 `τ`). The engine steps by **implicit Euler** at
2.5·10⁻⁴ `τ`: `z₁` is linear in `x₁`, and the step's equation times `x₁ + q`
is a cubic, convex on `x ≥ 0` and negative at 0 while `h < ε`, so it has one
positive root, which Newton's method reaches from above without
overshooting (a Rosenbrock step was tried first: its linearisation threw `x`
below zero on the fast fall, where the pull grows as `x` shrinks). Implicit
Euler is first order: the period at the page's step runs 1.2·10⁻⁴ short of
Richardson's extrapolation (7.4469 against 7.4478 `τ`, which an RK4 with
the bounded step confirms to 3·10⁻⁷). The run starts at the resting state,
`x` raised by 10⁻³ (Field: the trajectory "originates at the unstable steady
state"); a flash is `x` rising through 0.1.

**What it shows.** At `f` = 1 the beaker flashes blue every 7.45 `τ`, 6.2
minutes, the first flash within a tenth of `τ`; past 2.397 it rests red,
below 0.505 blue (at 0.3, `z` = 0.70, blue to 84 %); at 2.39, unstable by a
hair, the deviation grows too slowly to flash twice in the 25 minutes (30
`τ`) the page shows, and the page says so. What the page says the beaker
does is read from that run (`behaviour`: flashing at two flashes, else
resting where the trace is negative, else starting). **Found while
building**: Field's full three equations (Eqs. (4)–(6), `ε'` = 1.98·10⁻⁵)
swing 3.9 % slower, every 7.74 `τ` — Scholarpedia calls the agreement of the
two forms "excellent", but at these numbers `ε'/q` is 0.26, and bromide on
the low branch relaxes at `(q + x)/ε'` ≈ 8 per `τ`, not much faster than
`z`. The page says so under "left out".

**The thin layer.** The same two equations on 100 × 100 cells 0.4 apart in
a round dish (no flux across the rim), `x` and `z` diffusing equally
(Scholarpedia: travelling waves "when Dx ~ Dz"); each step of 0.03 `τ`
diffuses explicitly (under a quarter of a cell squared), then reacts by the
beaker's implicit Euler per cell. Its own numbers, `ε` = 0.05, `q` = 0.002,
`f` = 2.5, past its upper Hopf point, so it rests until a tap oxidises a
spot (`x` = 0.8 within 3 cells): at Field's `ε` a front would be far
thinner than any grid a phone steps (a front's width against the wave's
length goes about as `ε`). A drag wipes the cells within 8 cells back to
rest: a band 8 cells wide healed (the fronts met across it), 16 cut a ring
whose ends curl and keep turning — when the cut misses the ring's centre; a
cut exactly through it leaves two ends that mirror each other cell for cell,
and they meet and die. A step of the whole dish takes 1.3 ms in Node; the
page takes at most three a frame (1.5 `τ` a second) and goes slower on a
slow phone. The layer's numbers are not to scale in space or time, and the
page says so.

**The page.** "The stirred beaker": a beaker drawn from the side, its
liquid red to blue by `4·f·z` (the share of `z` at the top of a swing,
`1/(4f)`), the clock, a minute or four a second; the factor's slider (0.3 to
3); the concentrations `x` and `z` over the 25 minutes on a logarithmic axis,
the play's time marked; what it does in words, the larger real part of the
eigenvalues, the two edges; how often it turns blue is **held** until the
play has flashed twice or the reader asks. "The thin layer": the dish as a
canvas of cells (the solution's own red and blue in both appearances), a
tap starts a wave, a drag wipes (the canvas holds the finger, `holdTouch`),
"Fresh layer". The trick: the larger real part against `f`, the edges and
the reader's `f` marked. Topic oscillation; lessons eigenvalues and
numerics. **No route**: the defaults carry `f` and `k_c`; the port
(`simulate/reaction.ts`) is held to the engine over the constants, seven
builds (the page's, 2.3, 2.39, 3, 0.3, `k_c` = 3, and `k_c` = 10⁻⁶ unrun),
fifteen implicit steps and a 16-cell layer tapped and wiped (2026-12-02, the
dead-code check: the equations' right side, `rates`, which neither the page
nor a test called, went). The preview is
the beaker at four minutes a second.

**Joins the experiment of the week** on `FOURTH_SERIES`, with the fourth series.

**Left out, and said:** bromide's own pace (above); the catalyst's total
(`z` is not bounded by it, Field's Eqs. (10)–(12)); the reagents used up over
hours; the air; in the layer its depth, the air above it, bubbles, and the
scale.

**Checked by** `tests/unit/test_experiment_reaction.py`: Field's constants
and the scales; the rates; the resting state; the determinant's sign; the
edges and their limit; the eigenvalues at 1 and 2.3; each implicit step on
its root; the period, its first-order error and the 25 minutes; the
stiffness; resting red and blue; the slow start at 2.39; the colour; the
three-variable period (the test's own implicit Euler with bisection,
Richardson-extrapolated); the refusals; the layer at rest, a tap's ring
running out at the rim, a wipe; and the six checks.
`reaction-page.test.tsx` holds the page's figures and the layer's broken
ring that keeps turning for 40 `τ` while a whole one has left.

**Its checks** (six, `domain/checks/reaction.py`, Field's constants written
out again): `rates` (derived), one implicit Euler step of 10⁻⁹ `τ` from a
mix of 0.1 mM HBrO₂ and 1 mM oxidised catalyst, scaled back to mol/(l·s),
against the published rate equation for `d[X]/dt` with `d[Y]/dt = 0` solved
for bromide by hand, 1.436·10⁻⁴ mol/(l·s), 5·10⁻⁸ off (the step's own lag),
quoting Wikipedia "Oregonator" (its wikitext) and Scholarpedia's scaling,
numbers and Eqs. (7)–(9); `resting` (derived), the page's run at `f` = 3
against the quadratic's root, 1.524·10⁻⁴, 4·10⁻¹³ off; `growth` (derived),
at `f` = 2.3 a nudge of 10⁻⁷ (the page's 10⁻³ is bent 0.7 % in its first
turn, the resting state lying at 2.5 `q`, by the nullcline's knee) stepped
at the page's step, grown between its first two maxima, against `T/2` from
the hand Jacobian, 2.873 per `τ`, 3.5·10⁻³ off: implicit Euler's own
damping of a turning deviation, `h·(Im²λ − Re²λ)/2`, quoting Wikipedia
"Eigenvalue algorithm" §2×2 and "Hopf bifurcation"; `edge` (derived), the
page's upper edge against the cubic `2x³ − (1 − ε + 2q)x² + 2q(1 − q)x +
(1 − ε)q² = 0` (the trace's zero with `f` eliminated through the resting
state) turned back into `f`, 2.3965, 2·10⁻¹⁶ off; `limit`, the edge at
`k_c` = 10⁻⁶ against Scholarpedia's "As k_c → 0 the instability range
approaches 0.5 < f < 1 + 2^1/2", 3.1·10⁻⁴ off (the source's limit has
`q → 0` too); `period` (derived), the page's period, 6.2057 min, against the
same equations by the check's own implicit Euler (Newton on `(x + q)·G`
inside a bracket) at 10⁻³ and 5·10⁻⁴ `τ`, Richardson-extrapolated, 6.2065
min, 1.2·10⁻⁴ off. Every quote read on 2026-12-01 from Scholarpedia's page
and the Wikipedia pages' wikitext (fetched as text, the math transcribed).

## The link previews

A link to the site or to an exhibit, shared in WhatsApp, Signal, Mastodon or
the like, shows a picture with it (Marcel, 2026-11-16: one per exhibit). Those
readers take the title, the text and the picture from the HTML as it is sent
and run no script, so each exhibit's route has its own copy of the page:

* **The pictures**, `frontend/public/previews/<exhibit>.jpg` and
  `overview.jpg`, 1200 × 630 (Open Graph's large card), JPEG under 300 kB so
  WhatsApp shows them large. Each is a card (`preview-card.tsx`) with the
  exhibit's own preview, the overview's still, beside its title, its question,
  its summary and its address; the overview's card has the site's line beside
  four previews. Since 2026-11-20 (Marcel: "eine feste Grösse für die
  Vorschaubilder … annähernd gleich viel Text pro Exponat … Besser aufgeteilt
  ist besser") the picture is one box of 600 × 534 on every card, the drawing
  fitted into it with its own frames and grounds taken off: before, each
  drawing brought a frame of its own size, a wide track a small strip in an
  empty frame. And the summary joined the question: in German 177 to 325
  characters of text a card (median 245), the column 60 to 88 % full where it
  had been half empty. The still is the page's preview mode, played for a moment and held,
  so the picture cannot drift from the exhibit; a tall one is scaled down to
  fit. `scripts/write-previews.mjs` photographs the cards in a headless
  Chromium (Playwright) from a dev server of its own, and the pictures are
  committed: a deploy never needs a browser. Run it after a new exhibit or a
  changed drawing; `link-pages.test.ts` fails while an exhibit has no picture,
  or one of the wrong size or weight.
* **The pages**, written by the build (`frontend/link-pages.ts`, the plugin in
  `vite.config.ts`): the built `index.html` once per exhibit, `dist/sky.html`
  and so on, with the exhibit's title, summary, address and picture in place
  of the overview's tags and nothing else changed. Caddy serves `/sky` from
  `sky.html` and falls back to `index.html` for every other route
  (`deploy/Caddyfile`).

German only: a link preview's request names no language, and de-CH is the
site's fallback. The pictures cost nothing to serve to speak of: a few
megabytes in the web image, fetched when a link is shared.

**No moving picture in a link's preview.** Marcel asked (2026-11-20) whether
a link shared on LinkedIn could show the exhibit moving. It cannot, as far as
anything published says: LinkedIn shows `og:image` as a still, does not read
`og:video` for a site's own pages, and an animated GIF there stays on its
first frame. A video uploaded into the post plays, with the link in its text.
For that, `scripts/write-clips.mjs` writes `clips/<card>.mp4`: the same card,
moving, ten seconds at 1920 × 1008, MP4 (H.264), the format every guide to
LinkedIn's uploads agrees on. The page runs under Playwright's clock, paused,
one frame's time per photograph, so the clip never stutters; Chromium's
MediaRecorder encodes, so it needs no ffmpeg. The clips are not committed
(`clips/` is ignored): nothing on the site uses them. The first clips ran
about four times too fast (Marcel noticed on his phone): an installed clock
keeps running in real time unless paused, and each screenshot's own time went
into the clip. The script now pauses it and checks that the page's time over
the frames equals the clip's length. A clip keeps its preview's pace, which
for a few exhibits is faster than the exhibit's own: the pendulum wave twice,
the coupled pendulums three times, the waterwheel and the well four times, the
parabola and the harmonograph ten times, Foucault's pendulum 3600 times.

## The check, exhibit by exhibit

From 2026-11-15 the overview and every exhibit's page carried a warning
banner under their heading: the calculations still await their check. Since
2026-11-19 each exhibit says it in one line under its title, "not yet
checked" or the day an admin checked it (`CheckStatus`,
`check-status.tsx`), and the front page says how many are checked, below
its first screen. The two reviews of that day (Marcel's Claude docs of the
front page and of the coil's page) found that a warning in second place costs
more trust than it earns, and asked for it where the calculation is.

**The cases** (`backend/staunlabor/domain/checks/`, Marcel: "Für die
anstehende Überprüfung und Nachvollziehen sind Edge Cases besonders
geeignet"). Each is a limiting case a reader can work out by hand: what is
set, the formula, its value by hand, the value the page computes (the time
loop at the page's step, or the function the page calls), and the deviation
allowed and why. Every case names its sources, where in them and the words
verbatim, untranslated (Marcel, on a side agent's point that cases written by
the agent who wrote the engine can share its mistakes: "Bitte
Quellenangaben implementieren"); its expected value is computed from that
formula in the case's module, not by the engine's closed forms. Where no
source states the formula exactly as used, the case is marked "derived" and
its words give the one step, so a reader checks the step rather than trust a
citation. The first three exhibits have them: the sphere (eight), the coil
(seven), the chair (four); Newton's cradle followed on 2026-11-20 (five), the
first of the rest (Marcel: "Prüffälle für alle Exponate ergänzen"), drafted by
subagents with every quote fetched and found verbatim and run against the
engine before they went in. `tests/unit/test_checks.py` holds every case to its
tolerance; their runs take seconds, so the pages read them from
`checks.json` (`scripts/write-checks.py`, held current by
`tests/unit/test_checks_file.py`).

**Where the sources are thin**, and the cases say so: the hollow ball's
frequency only through the general formula and the hollow sphere's moment of
inertia; the ball's centre as a spherical pendulum under g/(1 + k) only
through Routh's conserved spin, the reduction itself a step of ours; where
the ball leaves the wall only through an educational site's string tension;
Wheeler's formula as printed lies 0.28 % under the SI form the engine uses,
within his own 1 %; the second eye's small-angle disparity overshoots the
exact angle by 1.7 %.

**The cradle's** five are all derived: no source states the first impact of
a row as the page reads it, so each case puts two together (the pendulum's
fall and the exchange of equal balls, Hertz's force and Patrício's deepest
dent and contact time, arXiv:physics/0402036, whose equations are transcribed
from the PDF's layout). Its energy case allows 4 · 10⁻⁵ over 2 s: the
microsecond step loses up to 7 · 10⁻⁶ of the energy at each impact, where
Hertz's force has no second derivative as a contact closes. Writing them found
that Flores et al.'s damping parts a lone pair with about e, not e (0.947 for
0.95, 0.47 for 0.50), so the restitution's hint says "about" (Marcel chose the
word over an engine change).

**The waterwheel's** five (2026-11-20) hold Lorenz's equations with b = 1 to
Knill's eigenvalue at the origin, the steady turn √(b(ρ − 1)), the threshold
of chaos σ(σ + b + 3)/(σ − b − 1) on the page's tile, the shrinking volume of
states e^(−(σ + 1 + b)Kt), and Illing et al.'s own wheel equations in seconds
(arXiv:1202.5508, which gives b = 1), integrated in the case. A test holds the
case's sentence that any radius and brake with the same σ and ρ give the same
rate. Its `volume` case is about a box of states, not the one wheel: "Set it
up" sets the tap and the brake, and the box is the case's own.

**The pendulum wave's** five (2026-11-20) hold the textbook lengths and the
lengths tuned for 15° (the complete elliptic integral K, from the DLMF), the
row together again after one cycle, the exact swing at a third of the cycle
(Jacobi's sn, found in the case from its integral, in the engine by the
arithmetic-geometric mean), and how far a textbook row comes back skewed.
"Set it up" sets the row and, for the two read at a moment, stops the clock
there.

**The carousel's** four (2026-11-20) hold a throw at rest to its aim, the
straight throw's miss on a turning platform, the Coriolis push 2Ωv at the
throw, and the rolled ball's turn at 2/7 of the platform's rate. "Set it up"
sets the platform's turn, the throw, what is thrown and the view, and throws.

**The sky's** five (2026-11-20) hold the tube to Rayleigh's λ⁻⁴ (blue against
red), the light kept between the side and the end, the air mass of a high sun,
the noon sky without ozone and the ozone's share at the horizon. "Set it up"
sets the tube on the page and the sun on the sun's card, each taking only its
own cases.

**The Chladni plate's** four (2026-11-20) hold its two lowest tones to Leissa's
table (NASA SP-160, Table 4.65, after Iguchi), the sharpness of the lowest, and
the fourth's swing. The engine finds a driven mode at λ = 281.11 (the 1186 Hz
button) that the table leaves out between its 168.49 and 299.93; it stays at
Ritz degrees 16, 20 and 24, and Ritz values are upper bounds, so the table
skipped it, and the cases rest on the two lowest. "Set it up" sets the shaker
to the case's tone, to the hundredth of a hertz.

**The peg's** four (2026-11-20) hold the bob to the same height on both
sides (Galileo, quoted for that alone: in the same passage he puts the loop at
h > 2r, where it needs 2.5r), the caught swing's period, the loop at its very
edge and the slack string just below it. The engine spots a slack string by
its pull changing sign between the ends of a step, so right at the edge it can
miss a dip below zero shorter than a step: a band of about 7 · 10⁻⁷ m in the
peg's depth, which the loop case's tolerance of 2 · 10⁻⁶ covers.

**Foucault's** four (2026-11-20) hold the plane's turn to sin φ times the
Earth's rate against the stars, at Winterthur, at the pole and in the south,
and the full turn's day. The engine's Earth rate lies 2 · 10⁻⁸ off the
stellar day, in its eighth digit. Its drawing is scaled to the swing, so it
has no gesture: pulled out further, everything would grow with it.

**The falling plates'** five (2026-11-20) hold a plastic plate's free fall, a
late start's fall with the engine's own mass and brake (as the coil's rise
uses its L and R), the brake's growth with thickness, copper against aluminium
by their conductivities, and fine teeth against the endless strip. That last
one is the loosest: the engine lies 1.26 % under 1 − sinc²(kh/2), within
1.5 %, the teeth's ends at the plate's edges taking about 0.63·h/W of the
brake; a plate up to 50 cm wide would bring it to 0.25 %. Aluminium's
conductivity is 3.77 · 10⁷ S/m, the value of Wikipedia's resistivity-density
table (26.50 nΩ·m), not of its main table (28.2 nΩ·m).

**The Maxwell wheel's** five (2026-11-20) hold its fall time and the bands'
pull to the rolling fall under g/(1 + I/mr²), the climb back up, the jerk's
duration and its peak at the bottom; "Set it up" builds the wheel and lets it
go. **The arch's** three hold the thinnest semicircle that stands (40 stones
at 0.10743 of the radius against Milankovitch's 0.1075; the case's source
cites his dissertation of 1904, the line above his paper of 1907), the hanging chain's line inside a thin catenary arch, and the
weight; the thinnest arch's 10.75 cm lies between the thickness slider's whole
centimetres, so "Set it up" sets it exactly.

**The resonance rods'** five (2026-11-20) hold a rod's tone to the clamped
beam's first mode lowered towards Greenhill's buckling load (that lowering
along a straight line is a step of ours, marked derived, and kept to the
50 cm rod, where it differs by 5 · 10⁻⁵), the buckling length itself (which
the page has no input for, so the case has no "Set it up"), the swing in step
at a rod's beat, its neighbour's, and the growth from rest. The docs' simple
rule for the growth, 1 − 1/e after 1/(2πζ) cycles, is 0.5 % off the exact
solution the engine follows to 10⁻⁷. **The well's** four hold the circle's lap
to Kepler's third law under g·5/7, equal areas in equal times, the energy, and
the felt's brake. A case without a setting shows no "Set it up" button
(`check-section.tsx`).

**The double slit's** five (2026-11-21) hold the stripes' spacing to λD/d,
one slit's first dark beside the middle to a sin θ = λ, the middle of one slit
at a quarter of two (amplitudes add, not brightnesses), the first bright stripe
at the envelope's sinc²(πa/d) and the fifth order missing where it falls on the
envelope's zero (d = 5a). The page measures the wall with sin θ = y/√(y² + D²),
not the textbook's small angle, so the spacing between the first and second
dark lies 1.1 · 10⁻⁵ over λD/d, inside the case's 3 · 10⁻⁵. "Set it up" sets
the light, the covered slit, the wavelength and the build in one go, on the
light's card.

**The Cartesian diver's** four (2026-11-21) hold its reserve of lift (the
water it displaces, glass and air, less the glass's 3 g: 0.1936 g), the squeeze
that sinks it from the surface (Boyle and Archimedes: 10.884 kPa, so the docs'
10.9 sinks it and 10.85 does not), the squeeze under which it rises even from
the bottom (ρgH less: 7.947 kPa) and how fast it leaves its hover depth. That
last one lets the diver go at rest a micrometre under the hover depth and
reads the growth of cosh(√k·t) over five seconds, with the added mass of half
the glass's water; started further off, the drag bends the curve. The thresholds
are found by bisection on one step of the engine's own loop. "Set it up" sets
the hand and where the diver starts: at the surface, on the bottom, or that
micrometre under the hover depth, which no hand on the slider could find.

**The double cone's** three (2026-11-21) hold the axis's path, the slope
where the cone stops rolling up (7.54628°, found by halving the rails' rise on
the sign of the engine's own fall, not by its closed form) and the speed after
a second's roll, against Gandhi and Efthimiou (Eur. J. Phys. 26 (2005) 681),
who reach the contact by another route: the cone's surface square to the rail.
Their angles lie in the rails' plane; the cases convert them (θ = γ, ψ = α,
tan φ = tan β·cos γ). **The paper has a slip**: after its Eq. (9) it prints the
path's intercept as b = L tan ψ(cos α − tan α sin α), while its own Eqs. (7),
(8) and Z = a cos α give b = L tan ψ/cos α, a plus where the minus stands. With
the printed b the axis lies 2.1 mm lower everywhere and the speed case fails by
5 · 10⁻⁴; with (7) and (8) it agrees to 10⁻¹⁴. The cases quote (7), (8) and
Z = a cos α, not the printed b, so nobody should "fix" the engine to it. "Set
it up" sets the build's six sliders and lets the cone go.

**The beats'** three (2026-11-21) hold the silences to |f₂ − f₁| (read off the
very sum the page draws and plays, at the crests of the mean tone), a gram at
the prong's tip to 440/√1.2 = 401.663 Hz (the prong felt there as a quarter of
its mass, from its clamped mode) and the gram a third up to 439.183 Hz, the
page's 0.82 beats a second. No case holds the docs' "Rayleigh 0.04 % above the
exact beam with a mass at its tip": the one fetchable source for that equation
(Labuda et al., arXiv:1604.00601, App. B) prints the bare beam's equation with a
sign the clamped-free beam does not have, so the comparison stays in
`tests/unit/test_experiments.py`. "Set it up" sets the rider and strikes the
forks; the sound stays as the reader left it.

**The water parabola's** five (2026-11-21) hold the middle's depth at 90 rpm
(the paraboloid's ω²/(2g) and the volume kept), the rate where the middle runs
dry (126 rpm), the rim past it (through the dry patch's radius, another route
than the engine's R·ω·√(h/g)), the focus of a slow dish at 7 rpm and the
spin-up, run in the engine's own loop at the page's 10 ms step, to
1 − e^(−t/τ) with τ = h/√(νΩ). That last one checks the model as the docs state
it: Greenspan and Howard's small-change result applied to a start from rest.
"Set it up" sets the vessel and the turntable; for the spin-up it also stops
the water, with the table already at speed, which the page's own controls
cannot do (they keep the water turning with the table).

**The floating top's** five (2026-11-21) hold the lift at 4.6 cm, the window's
foot (where B″ turns positive) and head (where B′² = 2BB″, Berry and Geim's
horizontal condition), the bob's and the drift's frequencies at the balance.
The hand side builds the ring's field another way than the engine: loop by loop
from its bound surface currents (K = M × n̂) with OpenStax's loop formula, summed
by Simpson's rule, with its own bisections for the edges and the balance; the
two agree to 5 · 10⁻¹³. Berry and Geim's paper (Eur. J. Phys. 18 (1997) 307) is
cited from a copy on a University of Bielefeld course page, not the publisher's
site, so that link may not last. The ring is illustrative: the cases check the
computation, not a real top's numbers. "Set it up" sets the top's mass and the
warming.

**The slow LC circuit's** four (2026-11-21) hold the period to 2π/ω′ with the
damping's share (without it 0.9935 s, not 0.9941), the energy kept over one
period (e^(−RT/L), the docs' 64 %), the account after ten seconds (what is
stored plus the wire's heat R∫i²dt, summed by the case on the page's current,
is the start's 6.25 mJ: the heat bar the page draws as the rest is the Joule
heat) and the strongest current at the edge, R = 2√(L/C) = 2529.822 Ω, against
q₀ω₀/e. In floating point γ lands one ulp above ω₀ there, so the engine takes
its creeping branch (β ≈ 10⁻⁷/s, kept exact by expm1) and the page says
"creeps", not "critical", at the exact edge; the engine's critical branch is
all but unreachable. The resistance slider steps by 10 Ω, so a reader gets
2530 Ω (peak 4.7 · 10⁻⁵ lower); "Set it up" sets the exact value. It sets the
build, which recharges the capacitor, and throws the switch.

**The race's** four (2026-11-21) hold the straight line's time (0.982374 s),
the brachistochrone's through the finish (0.747261 s, its end angle found by
the case's own halving of (φ − sin φ)/(1 − cos φ) = D/H), and in the valley the
cycloid's time from 59 cm to the bottom (0.650151 s, the time table the
animation runs, not the closed form π√(r/g′)) and the circular bowl's from the
same height (0.696484 s, through the pendulum's K). The last two sum smooth
integrands by the trapezoid rule over 1440 intervals: 7 · 10⁻⁸ off at that
count, a quarter of it at twice the count, so the error is the sum's, within
the engine's own claim of a part in 10⁷. The engine imports the pit and the
sphere's inertias, so a change to `pit.py` or `sphere.py` unchecks the race
too. "Set it up" sets the build, which the valley shares; the race waits for
its start, as at the exhibit.

**The chaotic pendulum's** three (2026-11-21) check that the loop the page runs
is the double pendulum's; chaos itself (the Lyapunov exponent, the gap) has no
hand formula, so no case touches it. They hold the slow mode's period at small
swings (let go at 1° and √2°, the mode's shape; 2.5 · 10⁻⁵ off from the
amplitude's own effect), the energy over twenty wild seconds at 120°/120°
(from the weights' positions and speeds, not the engine's `energy`; 1.008 · 10⁻⁷
of itself, RK4's drift) and the damping, c·θ′ off each angular acceleration,
which makes every mode decay at c/2. The start slider steps by whole degrees,
so √2° is not on it: "Set it up" sets 1.414° exactly and the slider shows 1°.
It sets the build and the start and lets go.

**The bouncing ball's** four (2026-11-21) hold the table-tennis ball's first
landing from 30 cm with quadratic drag (0.249 s, 0.7 % later than in a
vacuum), its first apex (23.66 cm), its first flight (0.439 s) and the steel
ball's time until still at half its bounce from 5 cm. The first three solve
each formula in another form than the engine (arcosh where it takes atanh,
ln(1 + …) where it takes `log1p`) and agree to 10⁻¹⁵, which confirms the
engine's rewrites against cancellation. The last is the vacuum's geometric
series, 2u/(g(1 − e)), at a height where the air is nearly nothing
((v/v∞)² = 2.7 · 10⁻⁴): 5.7 · 10⁻⁵ off, within 3 · 10⁻⁴, a bound on the air's
share rather than its first-order effect. No case holds the ITTF's 240–265 mm
from 305 mm (the leaflet was not fetched). "Set it up" sets the build card's
ball, its bounce and the height; the play card's two always race as the
exhibit's presets, from that height.

**The spinning platform's** four (2026-11-21) hold the moment of inertia
leaning out (5.3412 kg·m², the arms summed by the parallel-axis theorem from
the rod's middle where the engine writes m(s² + d²/3)), the rate standing up
against the rate leaning out (the momentum kept, 3.2056 times), the hands'
pull at half a turn a second (124 N) and the bearing's stop after one push
(L/τ = 85 s). All four agree to 10⁻¹³ or better. "Set it up" sets the
bearing's friction and the lean, from rest and without the auto mode; the
push and the standing up are the reader's.

**The coupled pendulums'** four (2026-11-21) hold the period in step and the
period against each other, both timed on the page's own loop at its 10°
against the exact periods at 10° (the lone pendulum's 4K√(L/g), and a
quadrature of the mode's energy; the RK4 step leaves 2.5 · 10⁻¹⁰), the beat
of 22.94913 s to Eyler's formula for equal pendulums, and the energy kept over
30 s to 10⁻¹⁰. The tiles are small-swing figures: at 10° the loop's modes run
0.19 % and 0.26 % slower, and the beat timed on the loop comes to about 23.0 s,
which the page's "about" covers. "Set it up" sets the build and lets the pair
go as the case says.

**The smoke ring's** three (2026-11-21) hold the drum's effective area to a
Simpson sum over the stretched skin's log profile (11.3 holes), the slug's
length for a full half-second press to continuity with the moving hole's plus
one ((A_eff/A_hole + 1)·d/D = 3.2803; the model's line above said 3.0, a figure
from before that fix), and the ring's speed to Kelvin's formula for a thin
core, Γ/(4πR)·(ln(8R/a) − ¼), on the engine's own circulation. The engine's
docstring called that speed Saffman's until 2026-11-21; Saffman's viscous ring
has −0.558, and the number here is Kelvin's. The circulation itself, Γ = ½∫(u² − ẋ²)dt, the
exhibit's central number, has no case: the slug model's sources are behind
paywalls, and no quote was invented. "Set it up" sets the drum and a full
press of half a second; the reader presses.

**The glass-bead rainbow's** four (2026-11-21) hold a water drop's ring at
42.0781° by the source's route (the extremum cos β = 2√(n² − 1)/(√3 n)), not
the engine's, the glass ring's width of 1.4918° to Cauchy's dispersion between
700 and 400 nm, the drawn ray halfway out (16.8196°, the traced vector against
the tiles' angle formula) and the light back after one reflection to Fresnel's
formulas. That last one is the loosest: the engine's midpoint sum over 2000
rings of equal area lies 6.3 · 10⁻⁶ over the integral, within 2 · 10⁻⁵; it is
the ring count, not the formula (20,000 rings bring it to 10⁻⁷). "Set it up"
sets the material and its index and, for the drawn ray, the ray's impact.

**The ball cannon's** four (2026-11-21) hold the stack's speed at the floor
(4.42019 m/s, the fall with quadratic drag) and three numbers of the bottom
ball alone on a lossless floor, where the Flores damping is off and the contact
is Hertz's own: its peak force (1325.2 N, with the weight's work in the dent,
a step of ours marked derived: without it the hand lies 0.64 % low), its
duration to Patrício's τ (the engine counts it in 10 µs steps: 9.5 · 10⁻⁴,
within 2 · 10⁻³) and its impulse, 2mv plus the weight's share. No case holds
the launch itself: the engine meets the textbook's one-after-another model
only with a gap and no losses, and the rest (gravity in the contact, the
contacts overlapping) has no clean bound. "Set it up" sets the stack, its
height and its contacts; the reader drops.

**The harmonograph's** four (2026-11-21) hold the pen's period at 30° to the
exact pendulum's 4√(L/g)·K(sin 15°) (1.017 times the small swing's), an exact
2 : 3 at 12° each closing on itself after two of the pen's periods (to
10⁻¹¹ m; the first version's start widened the swing and missed by 14 µm), the
detuned pair's turn of 25.675 s from the exact periods (the small swings'
frequencies would give 89.7 s, the first version's mistake), and the swing's
fade to a tenth in 2 ln 10/c. The fade is timed at 2°, where the pendulum's
own non-linearity leaves 1.4 · 10⁻⁵, within 5 · 10⁻⁵. "Set it up" sets the
build with the board's length exact, where the detune slider's 0.05 % steps
would miss the page's opening 0.667 %, and the drawing starts over.

**The overhang's** four (2026-11-21) hold nine blocks' furthest reach to half
the harmonic number as an exact fraction (7129/5040 lengths, 28.2897 cm), every
layer of that stack exactly at its limit (to 10⁻¹⁶), nine blocks in even steps
at 9/10 of a length (18 cm), and the 1674 blocks it takes to reach four lengths
(the engine's float sum is safe there: half the harmonic number passes 4 by
2.4 · 10⁻⁴ at 1674 and misses it by 5.6 · 10⁻⁵ at 1673). Only the even stack
has "Set it up": the furthest stack is the page's held answer, shown once the
reader has tipped a stack, so its two cases set nothing, and the count of 1674
is a figure in the trick.

**The elephant's** three (2026-11-21) hold the jet's momentum, summed over the
engine's Gaussian profile where the ball floats, to the trunk's ρU₀²πD²/4
(1.98 N, to 10⁻¹³: the centre speed and the width keep it together), the
lift-off speed from the closed-form mean of u² over the ball at rest on the rim
(12.0664 m/s against the route's 12.0725) and the speed of the air at the
floating ball to drag = weight − buoyancy (7.407 m/s, after 20 s of the
page's loop). The lift-off's 5.1 · 10⁻⁴ is the model's 288-point rule, which
lies 10⁻³ high in ⟨u²⟩ at the rest height, within 10⁻³; the jet's B = 6 and
its Gaussian are the model's choices, not sourced numbers. "Set it up" sets
the build, the trunk upright and the ball back on the rim.

**The gyroscope's** four (2026-11-21) hold the steady turn's time round the
string, level at 200 rpm, to L₃/(m·g·d) (8.0514 s; level, the slow root is
exactly that, so OpenStax's ω_P ≪ ω costs nothing), the axle's dip let go
from rest to the kept quantities (3.1940°), the nod's rate to L₃/I₁ and the
suitcase's torque at a quarter turn a second (5.92 N·m). The moments of
inertia are worked out in the cases from the hoop's and the parallel-axis
theorem, not read from the engine. The nods are counted at 600 rpm, the
slider's top: at 200 rpm the dip of 3.2° is no longer small and quickens the
nod by 0.23 %; at 600 it leaves 2.9 · 10⁻⁵, within 10⁻⁴. "Set it up" sets the
spin and the release and lets the wheel go; the suitcase's sets the spin only.
With the gyroscope every exhibit has its cases; a case with nothing to set
(the overhang's furthest stack, the resonance's buckling rod) shows no button.

**On the page** a section "Check it yourself" (`check-section.tsx`) lists the
cases, each with its formula as an `Equation` (`check-formulas.ts`), both
values to seven digits, the deviation, why the case would catch a mistake,
and the sources linked and quoted. It is public and meant to teach (Marcel,
the same day: "Wenn der Aufwand für Überprüfung getan wird kann der auch
gleich zu Lehrzwecken dienen").

**Set it up** (Marcel, the same day, on a side agent's note that many cases
used values no slider reached: "Regler erweitern"). Every case has a button
that sets the exhibit above to it and scrolls up to it (`check-setting.ts`);
its setting is in the page's own inputs, written into `checks.json` by the
case's module. The page sets the build while it renders, and the twin, built
anew for it, sets how it starts. For that the sliders grew:
- **the sphere** a fourth "who pushes", **No hand**: the ball let go at a
  start angle (0–150°) and rolling sideways (0–8 m/s), and its sphere up to
  1 m across;
- **the coil** where the car is let go (from the coil's middle to the top of
  the ramp), and its mass on a logarithmic slider from 50 g to 20 kg (the
  route takes up to 20). The brake's case is a 15 kg car on the page's own
  track, measured as the height it falls short on the other side, against
  (1/R)·∫k²v dx with v from the drop alone (to 4 · 10⁻⁴);
- **the chair** the eye moved sideways, 0.01 to 70 mm on a logarithmic slider
  with a stop at zero: 0.16 mm is the parallax case, 65 mm the other eye; "one
  picture" holds only below the engine's tolerance.

**The verdict is an admin's** (Marcel chose a button over a commit): signed
in as an admin, an exhibit with cases shows "Confirm as checked" and "Take
the check back" (`PUT`/`DELETE /admin/experiments/checks/{exhibit}`). The
verdict is stored with the fingerprint of the code it was given on
(`staunlabor.domain.checks.fingerprint`: the exhibit's check module and every
module it imports, and so on down, engine modules and the checks' shared
`checks/_hand.py` alike, without docstrings and comments),
and `GET /experiments/checks` counts it only while that is still the
deployed code's. An engine change brings "not yet checked" back by itself.
The public answer gives the day and nothing of who checked (Marcel: only the
date).

**Refactors uncheck** (Marcel, 2026-11-19, on a side agent's note: "Das ist
sinnvoll. Und sollte bei zukünftigen Refactorings berücksichtigt werden").
The fingerprint changes with any code change in the exhibit's engine
modules, a renamed variable or a function split as much as a new constant;
only docstrings and comments are left out. A change to a helper several
engines import unchecks all of them, and so does a change to the cases. So
the refactors of the engine (the audit's) go before an exhibit is checked,
and a change after says which exhibits it unchecks. The browser ports in
`simulate/` are not in the fingerprint: they are held to the engine by
`engine-cases.json`, not by the check.

**Shared code out of the pendulum** (2026-11-22, Marcel's go-ahead while no
exhibit was yet checked, so that every exhibit is unchecked once and for
nothing). `pendulum.py` had held, besides the pendulum's physics, gravity, the
general RK4 step, the sampling and the run bounds, and fifteen engine modules
imported it for those; since the fingerprint follows imports, a change to the
pendulum's AGM would have unchecked all fifteen, though only the pendulum wave
and the harmonograph use it. Now:

- `experiments/constants.py` holds what several exhibits share and none owns:
  `G`, `SOLID_BALL_INERTIA` (2/5), `HOLLOW_BALL_INERTIA` (2/3),
  `RESISTANCE_FADE_M_S`. It is **meant never to change**; everything an exhibit
  might tune stays in its own module. The ten modules that wrote `G` out, and
  sphere, coriolis, race, coil and well for the others, import it; the well no
  longer imports the sphere, the race no longer the sphere (`well.SHARE` is
  `1/(1 + SOLID_BALL_INERTIA)`, the same bits as 5/7).
- `experiments/numerics.py` holds `rk4`, `rk4_second_order` (the two-list
  form of the cannon's and the cradle's contact steps), `sample_every`,
  `check_run` and the pendulums' `STEP_S`, `SAMPLES_PER_S`, `MAX_DURATION_S`.
  The coil, the sphere and the smoke ring now take the shared `rk4`, the cannon
  and the cradle `rk4_second_order`; the funnel, the gyroscope, the elephant,
  the diver, the cannon's free flight and the resonance rack keep their step
  written out, because the generic one cost them 20 % to twice the time
  (measured old against new in one process) under a request's budget.
- `checks/_hand.py` holds the checks' own `G`, `elliptic_k_by_sum` /
  `elliptic_f_by_sum` (the midpoint sum, 20 000 steps) and `bisect`, kept
  apart from the engine on purpose. 24 check modules took `G` from it, seven
  their K sum, twelve their plain halving; the halvings that differ (the
  arch's thickness returning `hi`, Maxwell's early stop, every golden-section
  search) stay as they were.
- The checks' `ENGINE` tuples are gone: the fingerprint walks from the check
  module alone, whose `import … as engine` names the same modules.

Every number stayed to the bit: the four writers' files (`engine-cases.json`,
the two `test-fixtures.json`, `checks.json`) came out unchanged, and the
check results agreed to the last bit. The commit unchecks all 35 exhibits
with checks: arch, beats, bounce, cannon, chair, chaos, chladni, circuit,
coil, cone, coriolis, coupled, cradle, diver, elephant, foucault, gyroscope,
harmonograph, levitation, maxwell, overhang, parabola, peg, plates, platform,
race, rainbow, resonance, sky, slits, smoke, sphere, waterwheel, wave, well.
From now on a change to the pendulum's own physics unchecks only the pendulum
wave and the harmonograph.

The browser's ports followed the same day (frontend only, so nothing
unchecked): `simulate/constants.ts` and `simulate/numerics.ts` mirror the two
modules (the same steps shared and the same ones left written out, chaos,
coupled and peg calling `checkRun`), and `simulate/python.ts` holds the
Python built-ins every port copies to the last bit (`roundHalfEven`, the
degree conversions, `fmod`, Python's `%`, `copysign`), where each port had
its own and the pendulum took its rounding from the sphere. `engine-cases.json`
now carries what its cases were asked at (`inputs`, and each run's
`duration_s` and sampling `every`), so `simulate.test.ts` no longer keeps
copies of those lists; every number it held before stayed as it was.

**The film's** five checks (2026-11-23) hold the tearing distance, halved on
the engine's own `catenoids` (not read off its constant), to MathWorld's
`u = coth u`, `h/R = 2·csch u` (1.32549, 6.6274 cm, to 10⁻¹⁶; Jia et al.'s
1.3255 and Ito and Sato's 1.33 beside it); the area a hair (10⁻¹⁰ R) short of
the tear to Ito and Sato's area formula at the waist `R/cosh u`, 1.19968 times
the discs (6 · 10⁻¹¹; Jia et al. state `Ā_max ≈ 1.1997`); MathWorld's rings a
radius apart (x₀ = ½, y₀ = 1) on the page's 5 cm rings, the wide film's
149.795 cm² and the thin one's waist of 1.1755 cm, each root of
`y₀ = a·cosh(x₀/a)` found by the case's own halving either side of its least
value; and the equal-area distance, halved on the engine's `least`, to
MathWorld's (48)–(50) (1.05539, 5.2770 cm). MathWorld's figures are cut off,
not rounded ("0.2350..." is 0.23509). "Set it up" sets the rings' radius and
distance and dips the film anew: 6.5 cm for the tear (the reader draws the
rest), 6.6 cm for the area, 5 cm for the two films (the thin one is switched
on by hand), 5.4 cm just past the equal areas. The pull the film exerts,
`F = 2πμc` (Jia et al.), is not on the page and not checked.

**The third polarising filter's**
eight (2026-11-23) hold unpolarised light to a half through one ideal sheet
(Wikipedia "Polarizer"; OpenStax University Physics 3 §1.7, "decreasing its
intensity by a factor of 2"), the second of two at 30° to Malus's cos²θ
(OpenStax Eq. 1.6), the crossed pair to dark ("no light is passed by the
second filter"), the third at 45° to an eighth of the lamp (UCSB's lecture
demonstration, "one-eighth of the light from the projector reaches the
screen"; HyperPhysics, "25%" of what the first passes), the middle at 30° to
3/32 and ten between to ½·cos²²(90°/11) (both derived, Malus filter by
filter), and Polaroid's sheet to about 38 % through one (1 % leeway for the
source's "around") and to `k₁²·ε` crossed (derived from the extinction
ratio's definition). The plan's reference for the series' line ("I =
I₀·cos²θ₁·cos²θ₂, at most I₀/8 at 45°") held; Hecht's *Optics*, named in the
brief, was not read (not online), and is cited nowhere. "Set it up" sets the
middle filter in or out, its angle, the back one's and the sheet on the
stack's card, and the count between on "More filters".

**The light in the water jet's** four
(2026-11-23) hold the angle from which the page reflects all the light (found
by halving on its `reflectance`, 48.6066°) to the critical angle
`arcsin(n₂/n₁)` (Wikipedia, "Total internal reflection", §Critical angle:
"for incidence from water (n1 ≈ 1.333) to air (n2 ≈ 1), we have θc ≈ 48.6°"),
the drawn light leaving at the first hit of a laser tilted 45° to Snell's law
(Wikipedia, "Snell's law": 68.9° from the normal, the angle in taken from the
drawn path and the normal from the axis's nearest point found by halving, not
the engine's Newton steps), the share let out there to Fresnel's formulas
(Wikipedia, "Fresnel equations": 87.8 %, derived: `1 − (R_s + R_p)/2`, from
the source's `R_s`, `R_p`, transmission as what is not reflected, and the
mean for unpolarised light) and where the jet meets the basin to Torricelli's
`√(2gh)` and a stone's fall time `√(2H/g)` "independent of any initial
horizontal velocity" (Wikipedia, "Torricelli's law" and "Projectile motion";
derived, `x = v·t`). All four agree to rounding (under 10⁻¹⁵). The plan's
reference ("arcsin(1/1.333) ≈ 48.6° (Colladon 1842)") held: Wikipedia's
"Jean-Daniel Colladon" has him report the experiment in the Comptes rendus in
1842, and Tyndall's 48°27′ for water (quoted in "Optical fiber") is the same
angle to a sixth of a degree; Colladon is named on the page, not in a case, since
he states no formula. "Set it up" sets the level, the hole, the drop, the
index and the laser's tilt.

## Checking the mathematics

Before the engine was written each model was checked independently with SciPy
(scripts in the session's scratchpad, not kept):

* **The 5/7 rule**: the full rigid body — centre, angular velocity, the contact
  force solved from the rolling constraint each instant — against the reduced
  pendulum, free and driven: equal to 2·10⁻¹¹ m, the spin about the normal
  staying at zero. `test_a_rolling_ball_s_centre_moves_like_a_pendulum_under_five_sevenths_of_gravity`
  repeats it in pure Python with a test-only RK4 (`tests/unit/ode.py`).
* **The orbit depth** `g'/Ω²` and **the wobble** `Ω·√(1 + 3cos²θ)` against
  simulated orbits; **autoresonance** with a sweep and a jump.
* **The dipole flux** against the dipole's field integrated over each turn
  (10⁻⁵); **a finite magnet** (a current sheet, Maxwell's coaxial-loop mutual
  inductance) against the dipole: 1 % in `Ψ(0)` and 3 % in the peak of `k` for
  the default proportions (a ratio of geometry, so the number of turns does
  not change it) — the module says so; **Wheeler's inductance**
  against the current sheet's double integral: 0.3 %.
* **The car** with the full circuit (SciPy's LSODA): the press rule climbing
  both ways, the reversed rule trapping it, the closed coil braking it.

Two things the first engine run found and fixed: a sign in the sphere's wall
force (rolling resistance had been nearly switched off), and a kink where each
ramp met the flat, which a fixed-step integrator crosses with a first-order
error — the energy account closed to 10⁻⁴ J with it. The track now bends over
4 cm, as real ones do, and the account closes to 10⁻⁶ of the battery's energy,
falling with the fourth power of the step. A press rule asked about a car
standing still had flipped the buttons every step; it now presses nothing
below 1 cm/s.

## How it was built

1. **The API**, done 2026-11-07: `GET /experiments/defaults`, `POST
   /experiments/sphere` (the orbits and the swing), `POST /experiments/coil`
   (the figures, Ψ and `k`), `GET /experiments/chair` (the three boxes), all
   public under one budget (`security.EXPERIMENT_RUNS`, 90 per ten seconds then,
   180 since 2026-11-20, a kept answer free;
   the dearest was the chair at about 10 ms, and is now the race, `POST
   /experiments/race`, at about 45 ms with its velocities and accelerations
   written out; its pit runs in the browser). `tests/api/test_experiments_api.py` covers them.
2. **The two loops in the browser.** Done 2026-11-07: `features/experiments/simulate/` (`sphere.ts`, `coil.ts`),
   `scripts/write-experiments-cases.py` writing `engine-cases.json`,
   `tests/unit/test_experiments_browser.py` and `simulate.test.ts`; the port
   agrees with the engine to 1.2·10⁻¹⁴ at worst, the coil's cases bit for bit.
   What follows was the plan: The sphere and the car have to answer a
   hand at 60 frames a second, so their steps are ported to TypeScript and run
   in the page (not a worker: a round trip per frame is the lag the port is for).
   They are held to the engine: a script writes
   `engine-cases.json` (scripted drives and presses, the runs' samples), a
   backend test holds the file to the engine, and a frontend test holds the
   port to the file. The course's notes in Kurvenschmiede suggest generating a
   third port from one description instead of copying again; these two are small (six and
   six states), so they are copied, and that remains the option for the next.
3. **The pages**, chair first (no time loop, so it settles the page frame) —
   done 2026-11-07: the overview and `/chair`, the frame
   (`exhibit-frame.tsx`), the three holes with an eye that moves and the box
   turned round (`chair-views.tsx`) — then the coil, done 2026-11-07:
   `/coil`, the track drawn at true scale with the car and the coil
   lit in the colour of the button held (`coil-track.tsx`), two buttons held by
   pointer or keyboard, the ±100 mA meter, the rule as an autopilot, real time,
   a quarter or a tenth, the build's sliders, every equation explained, Ψ and
   `k` from the server and the timing curve from the port — then the sphere,
   done 2026-11-07: `/sphere`, the sphere from above (where the
   reader pushes) and from the side (how high the ball rides), the ball the
   port's, the hand between finger and ball a critically damped spring at
   6 Hz (`sphere-hand.ts`: a finger gives positions in jumps, the ball needs a
   smooth acceleration), the orbits and the swing on one chart with where the
   reader is.

   **Every page has an auto mode with the timing done right** (Marcel,
   2026-11-07): the coil presses plus over the whole flat and minus from the
   middle, switched exactly at the middle (the engine: 13.0 mJ a pass against
   11.4 for the 6 cm window, the top a pass sooner); the sphere is pushed
   always a quarter turn ahead of the ball, plus the hand's own lag
   `2·atan(f/6 Hz)`, so the tempo rises exactly as the ball climbs —
   past 75° within 15 s, where the slow sweep needs some 40 — up to 4 Hz, as
   fast as an arm goes, where the ball settles at that tempo's orbit, 86°;
   the chair, which has no timing, lets the eye drift off the holes and back
   while the box turns, so the effect plays without a hand on it. Touch first: the sphere is circled
   with a finger, the coil has two big buttons, the eye is dragged. Every
   animation pauses, and starts paused for a reader who asked for reduced motion.
   There, a twin's main action starts its clock: a push, a press, a let-go, a
   tilt, a tone, a new rate, an automatic mode switched on (2026-11-19). The
   reader is asking to see it move, and before this, on eight pages, the action
   did nothing until the Run button in the header. Actions that only reset
   leave the clock as it is. A play card's hint says what to do and what to
   watch, never what will happen: the page's question is the reader's to answer
   (2026-11-19: the hints of the waterwheel, of the smoke ring's and the
   sphere's automatic modes and of the cone gave it away, the sphere's with
   "a quarter turn ahead" and "up to about 4 Hz").

   **The answer waits for a try** (`held.tsx`, 2026-11-19): nine play cards
   showed the answer to their page's question from the first frame. Each now
   holds it back until the exhibit has shown it, and says where it will stand,
   with "Show the answer" for the reader who wants it at once. What "shown"
   means is the page's: Foucault, an hour under the pendulum (the full turn and
   the turn per hour); Coriolis, a throw at an aim of the reader's own (the
   aim that hits, and the button that sets it); the peg, whatever follows the
   catch (the outcome, the height a loop needs, the slack height and its line);
   the cone, a roll to its end (the verdict, the axis's dashed path); the
   elephant, the ball falling (its tilt limit); the overhang, a stack tipped
   (the furthest reach, and its button); the coupled pendulums, half a beat
   (the beat and the share that goes over); the cradle, the first second after
   letting go (the speeds after the knock, the far share); the race, every
   ball arrived in a race the reader started (the table by rank; before, the
   tracks' own order, each place and time shown as its ball arrives). Once out,
   an answer stays out for the visit, across new settings: hiding it again on
   every slider would only be in the way. The cone still lies at the high end
   of rails it will roll down (`start_for`, the engine's, with figures in the
   prose): moving it would change the engine and its catalogue. The
   resonance rods followed on 2026-11-20: their play card's beat started in
   step with the third rod, the rods' frequencies stood under the drawing and
   the chart drew every peak, so "Find the beat" was found before anybody
   looked. The beat now starts at 1 Hz, below every rod (the overview's
   preview stays in step), and the frequencies and the chart wait for a rod
   swinging 2 cm, twenty times the table's millimetre, or a sweep.
   **The goal on the drawing** (2026-11-20): three play cards asked for
   something their drawing did not show. The sphere's side view names the
   dashed equator "Goal: the equator"; the carousel rings the other seat and
   names it "Target"; the overhang draws a line a whole block past the edge,
   "Goal: 1 block length", which nine blocks pass (they reach 1.41) and four
   are the fewest for, so it gives the furthest away no more than the
   trick's own "four blocks for one length".
4. **Seven languages**, the pages since, and the move to this site on
   2026-11-13 (`docs/plan.md`).
