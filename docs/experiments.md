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
the 65 clearly and 40 with those (counted 2026-12-02). Of the fifth series'
twenty, thirteen show what an exhibit there shows, the glass and the hot-air
organ what two of its special exhibition «Klangwelten» show, the electron
beam, the convection cells and the window only in part, and the coffee and
the water rocket nothing: 51 of the 85 clearly, 58 with those in part
(counted 2026-12-03). Of the sixth series' fifteen, fourteen show what an exhibit
there shows (the siren, the organ pipes and the plucked string's two in
«Klangwelten»), the forks only in part: 65 of the 100 clearly, 73 with
those in part (counted 2026-12-11). Of the seventh series' twenty, nine show
what an exhibit there shows (the theremin in «Klangwelten»), the bicycle, the
warm front, the jar and the ball launcher only in part, and seven are classics
with no model there (the egg, the lake ice, the wind chill, the three doors,
the sticker album, the forest fire, the billiard table): 74 of the 120
clearly, 86 with those in part (counted 2026-12-14). The first eight,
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

The shape every exhibit's page has, its parts' order, bars and the stage on a phone, is
`docs/page.md` (moved there on 2026-12-14, when the order changed).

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
ist". The header stays at the top and holds the name, which leads to the
start, the kit's `GlobalSearch` over the exhibits (Ctrl K), the language and
the theme (`features/site/site-layout.tsx`). Since 2026-12-05 the ways in are a sidebar
beside the page from 1024 px, the kit's `SideNav` (`docs/plan.md`, "The
sidebar and the topics"): Start, **Exponate** `/exhibits` with its count,
**Neu** (the list with the latest series alone, `?new=1`, `LATEST_SERIES`),
**Themen** `/topics` with the thirteen topics under it, each filtering the
list, **Fragen** `/questions`, **Für den Unterricht** `/teaching`, **Grundlagen** `/basics` and **Über**
`/about`, and a random exhibit at its foot; below 1024 px the same entries
are a drawer behind the header's menu button, with the language and the
theme on a phone (Marcel: "Oben Start und Menü"). Every page sits in a column
of at most 1160 px (`page-shell.ts`). Top to bottom (`overview-page.tsx`):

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

**The topics' page**, `/topics` (`topics-page.tsx`; Marcel, 2026-12-05: an
entry "in dem die Themenbereiche aufgeführt sind, inklusive Beschreibung und
ansprechender Bebilderung"; `docs/plan.md`, "The sidebar and the topics"): a
card per topic an exhibit is about, in `TOPICS`' order. Each has the drawing
of one of its exhibits (`TOPIC_ENTRIES` in `topics.ts`: the cradle for
momentum, the Galton board for chance, …), held still until the card is
pointed at as on the exhibit cards, its icon, how many exhibits are about it,
two or three sentences on what it is about and what can be tried, and the
three exhibits those sentences name, as links. The whole card leads to the
page of every exhibit filtered by the topic, which then shows the same
picture and text at its head (`TopicHead`). The pictures are the live
drawings, not the link previews, which carry the German title. Until the
sidebar, the header holds the topics as a fourth way in, and the front
page's "Themen" figure links to the page.

**The questions' page**, `/questions` (`questions-page.tsx`; Marcel,
2026-12-05, of what else would help a reader): every exhibit's question,
without its summary or answer, each a link into its exhibit, grouped under
its first topic in `TOPICS`' order so an exhibit stands once, its name under
it and a tick once it was tried on this device. The answer stays the
exhibit's: a reader who read it here would have nothing left to find there.

**The page for teaching**, `/teaching` (`teaching-page.tsx`; Marcel,
2026-12-05: "Tabelle + Pilot 10"): every exhibit as a row a teacher can scan
and print, filtered by topic and level in the address: its question, its
topics, how deep the computation goes, the course's lessons it stands on and
the way to its checks and their sources (`#check-it`). For the ten of the
pilot (`TEACHING` in `teaching.ts`: the cradle, Galileo's pendulum, the
spinning platform, the ship, the Galton board, the blue sky, Doppler, the
jumping ring, the Stirling engine and the chair), listed first, a box "Im
Unterricht": the school levels it suits, about how long it takes, two
questions to follow on with and the misconception it shows up
(`experiments.teaching.<exhibit>`). The box is a judgement, not the
engine's: its misconception is the one the page's trick takes apart, its
questions ask what the page lets a class find out, and Marcel checks the ten
before it grows to every exhibit.

The box also names the areas of the **Lehrplan 21** an exhibit touches, to
place it and no more (Marcel, 2026-12-05: "Es soll nicht den Anschein
erwecken, als würde es einem Lehrplan folgen. Eher eine Information zur
Einordnung"); the page's lead says the exhibits follow no curriculum. Only the
Kompetenzbereiche, with their names as zh.lehrplan.ch gives them (read
2026-12-05): NT.4 "Energieumwandlungen analysieren und reflektieren" (the
cradle, Galileo's pendulum, the Stirling engine), NT.5 "Mechanische und
elektrische Phänomene untersuchen" (the cradle, the platform, the ship, the
ring), NT.6 "Sinne und Signale erforschen" (the sky, Doppler, the chair) and
Mathematik's MA.3 "Grössen, Funktionen, Daten und Zufall" (the Galton board).
Never a single competence: the titles of its competences name no collision,
rotation, induction or illusion, and a competence's code would read as a claim
the page meets it. The Gymnasium's framework (EDK, 2024) and the Plan d'études
romand are not named: the first names no topics fine enough to place an
exhibit in, and the box stays one line.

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

Beside the topics, two filters (Marcel, 2026-12-05), in the address as the
topic is and combined with it: **how deep the computation goes**
(`?level=`, `levelOf` in `exhibits.ts`), derived from the course's lessons an
exhibit stands on and never given by hand — formulas alone (no lesson; 35 on
2026-12-05), differential equations of the first or second order and their
numerical solution (42), and eigenvalues, Laplace or the two-mass oscillator
(8). Every page writes out three formulas at least, so there is no level
without them, and trying an exhibit is the same for every reader: the level
says nothing of how hard the exhibit is. And, once one was tried, **the
exhibits not tried yet** (`?untried=1`); a choice that leaves none says so.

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
itself (`simulate/wave.ts`) so a slider moves the drawing at once. Neither
view changes its frame with the swing, pulled or set (Marcel, 2026-12-08: from
16° on both used to, under the finger, and zooming out instead left them
mostly empty): the end view is framed for the widest swing, 45°, the pendulums
always at full height; the view from above keeps a 15° swing's frame, true to
scale up to it, and squeezes a wider swing's offsets across the row into it.
The preview runs in real time, as the exhibit (Marcel, 2026-12-08: at double
speed until then, it looked hurried), and so does a post's clip.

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
over the top with the peg at 61 cm, slack at 59. On the edge itself (the peg at
60 cm, the loop check's build) the start height comes out a last bit short of
`2.5·r`, so the page read "slack" while the bob went over; an edge now counts
to 10⁻⁹ of it (Marcel, 2026-12-04).

**The page.** The pendulum, the peg — dragged with a finger or set by a
slider — the starting height dashed across both sides and, where it goes slack,
the slack height; a trail of the last 2.5 s; what just happened in words (the
peg catches the string, it goes slack, jerks taut, winds round the peg); the
three cases as buttons in the trick. **No route**: the port's
(`simulate/peg.ts`).

**Left out, and said:** the peg's thickness, a string that stretches, air.

**Checked by** `tests/unit/test_experiments.py`: the same height, energy kept
until the jerk, the threshold both sides and on the edge, the slack height,
the jerk's loss, and the string wound over the peg in flight (at 55 cm) or
taken off it (at 45 cm).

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

## The dice without a winner (`experiments.dice`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #13). Four
dice with odd faces: A shows 4 4 4 4 0 0, B 3 3 3 3 3 3, C 6 6 2 2 2 2,
D 5 5 5 1 1 1. Two players take a die each, both roll, the higher number
wins. Let the other choose first, then choose: whichever die they took, the
one before it in the circle wins two games in three. Bradley Efron's dice,
which Martin Gardner described in *Scientific American* in December 1970
(MathWorld's and James Grime's references; the column itself, behind a
paywall, was not read). Inspired by "Efronsche Würfel – Der Zweite ist immer
der Erste" in the Technorama's Explorer (upper floor, "Mathemagie"): four
dice with numbers "not at all what we are used to", the first player
chooses, and among the other three there is always one that wins. The same
exhibit; its description gives no faces.

**The model** (`domain/experiments/dice.py`). A game is one roll each; each
of the 36 pairs of faces is equally likely, and a die's chance against
another is the pairs it wins over 36, counted in whole numbers (`odds`);
with two dice each, the ways each sum comes are counted first (6⁴ = 1296
pairs of sums). No two of the dice share a number, so one die each never
draws. The die to take against another (`counter`) beats it most often:
D against A, A against B, B against C, C against D, each 24 of 36. The games
come from Mulberry32 (galton's and decay's, written again in the module so a
change there unchecks nothing here): game `i` takes draw `2i` for the
reader's die and `2i + 1` for the opponent's, the face at place `⌊6u⌋`; a
seed is a run, the page's first 1970, Gardner's year. The opponent's share
of `N` games scatters about its chance `p` by `√(p(1 − p)/N)`
(`standard_error`). Bounds: the dice A to D, two different ones; one or two
dice each; 1–1000 games; seeds 0 to 2³² − 1. No time loop: the port is
there for the hundred games a press rolls.

**What it shows.** The circle A > B > C > D > A, each 2/3, 24 of 36: A
whenever it shows its 4, B whenever C shows a 2, C with its 6 (12 pairs) and
with its 2 against D's 1 (12), D with its 5 (18) and with its 1 against A's
0 (6). Across the circle C beats A 5/9 (20 of 36), and B and D are even (18
each). The averages, 2.67, 3, 3.33 and 3, decide nothing: A has the least
and beats B, C the most and loses to B. Two dice each, added up, make no
circle: B and D beat A (5/9), C beats B and D (5/9) and A (11/27 against
16/81, 32/81 drawn), B against D a quarter each way and half drawn; C beats
all, A loses to all. The share's standard error is 4.7 points after 100
games, 1.5 after 1000. The exhibit's run (A against D, seed 1970): the
reader wins the first game (4 against 1), D 8 of the first 10, 66 of 100,
637 of 1000, 2.0 standard errors under 2/3.

**The page.** The table: the two dice of the latest game, large, with the
face on top (pips; the 0 blank), the winner ringed in its colour, each die's
six faces beneath it with those of the number shown tinted, and the latest
30 games as dots, filled where the opponent won (drawn, not computed). "Your
die", A to D; "Your opponent's die", the other three, the counter taken and
said, any other choosable (the page then names the one it would have
taken); a new choice starts the count over. +1, +10, +100 games, up to 1000;
"New games" (the next seed). Figures: the games, the wins on each side, the
opponent's share; its chance `p` and the standard error **held** until 30
games or the reader asks. The opponent's share over the games on a
logarithmic axis, with (held) `p` and the band. "Every pair": the 4 × 4
table of each die's chance against each other, as fractions and per cent,
the pair being played shaded, one die each or two added up; held with the
answer, since it answers the page's question ("Is there a die that beats
every other one?") at a glance, and with no button of its own (one way to
the answer on a page). "The trick": the circle, the 36 pairs of the pair
being played as a 6 × 6 grid coloured by their winner, the four averages, and
two dice each. Topic chance; no lesson. **No route**: the defaults carry the
die and the seed; the port (`simulate/dice.ts`) is held to the engine over
every ordered pair, one die and two each (the counts and the chance), the
counters, the averages, seven standard errors and six runs (the exhibit's
thousand games; a thousand from the last seed; one game from 0; and runs
from 1, 2³¹ and 2³¹ − 1, two of them across the circle), face for face. The
preview rolls a game every 0.4 s, thirty a run, each run from the next seed,
its first frame twelve games in.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth series.

**Left out, and said:** dice that are not fair and a hand that rolls
unevenly; which die to take when both choose at once rather than one after
the other, a game of strategy of its own (Rump, *Mathematics Magazine*
2001, named in the engine's docstring only).

**Checked by** `tests/unit/test_experiment_dice.py`: Efron's faces; every
ordered pair, one die and two each, against every pair of faces (or sums)
listed with `itertools.product`, in exact fractions; the circle's 24 of 36
and its parts; the counters at 2/3, none better; across the circle; no
draws with one die; the averages; two dice each (no circle, C over all, A
under all, the draws); the standard errors; the generator against
Mulberry32's first draw and galton's; a run's draws (`2i`, `2i + 1`), the
first die's faces the same against another opponent; every counter's
thousand games within three standard errors from ten seeds; the share of a
hundred games over 200 seeds scattering as the binomial distribution says;
every figure above; the refusals.

**Its checks** (six, `domain/checks/dice.py`): `a_beats_b`, P(A = 4) = 2/3;
`d_beats_a`, 3/6 + 3/6·2/6 = 2/3, the circle closed; `c_beats_a`, 2/6 +
4/6·2/6 = 5/9; `b_against_d`, 1/2. The four by hand from the faces against
the engine's count, quoting Wikipedia's "Intransitive dice" (§Efron's dice:
the faces, "Each die is beaten by the previous die in the list with
wraparound, with probability 2/3. C beats A with probability 5/9, and B and
D have equal chances of beating the other."), MathWorld's "Efron's Dice"
(the four chances "all the same", "2:1 odds") and James Grime's
"Non-transitive Dice" (§Efron Dice and footnote 6). `two_dice`, two B
against two A, 1 − (4/6)² = 5/9, against Grime's footnote 7, "P(Blue > Red)
= 5/9". `seeded_run` (derived), the exhibit's thousand games against 2/3
within three standard errors, 6.71 % (it lies at 4.45 %, 2.0 standard
errors), quoting "Binomial distribution" and "Standard error". **What
checking found**: Grime's footnote 7 gives two A against two C as P(Red >
Magenta) = 0 and P(Magenta = Red) = 16/27; counted, two A beat two C in 256
of the 1296 pairs (16/81: both A a 4, both C a 2) and draw in 32/81; only
its P(Magenta > Red) = 11/27 holds. The quote leaves the two out (`[…]`) and
the case's words say so. The plan's "two dice at once reverse a cycle" holds
of Grime's own dice, not of Efron's: with two each, two of Efron's arrows
turn round and two stay ("this chain does not display the remarkable
property of flipping when you double the number of dice"; "There is no chain
like before"), and the page says what happens instead. Gardner's column
itself was not read; its date and title come from MathWorld's and Grime's
references. Every quote read on 2026-12-03: the Wikipedia pages from their
wikitext, MathWorld's and Grime's pages from their HTML.

## The singing glass (`experiments.glass`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #1). Wine
glasses on a table, some empty, some with water to different heights; a wet
finger drawn round a rim makes the glass sing, and the ripples on its water
show four places where the rim swings and four where it stays. Inspired by
"Glasklänge" in the Technorama's Explorer (first floor, the special
exhibition "Klangwelten"): "Welches Glas klingt höher, das leere oder das
volle?", a wet finger circling the rim, "je nach Füllstand ist die Frequenz
… höher oder tiefer". The same exhibit and the same question; it sits in a
special exhibition, which may not stay.

**The model** (`domain/experiments/glass.py`). The rim's lowest bending
mode, `n = 2`, `w = A·sin(n(θ − φ))·cos ωt`: four places swing in and out,
four nodes `π/2` apart stay, one at the finger, and the pattern turns with
the finger (Rossing, lay paper of 2004; Terwagne and Bush). A thin ring of
radius `R` and wall `a` sings at `ωₙ = n(n² − 1)/√(n² + 1)·√(EI/(ρAR⁴))`,
`I/A = a²/12`, the factor `6/√5` at `n = 2`: Terwagne and Bush's Eq. (5)
with no nodal circle, after French. The empty glass's `f₀` is French's
cylinder clamped at its base, their Eq. (3),
`f₀ = (1/2π)·√(3E/(5ρ_g))·(a/R²)·√(1 + (4/3)(R/H)⁴)`: an estimate from the
glass's dimensions, not a measured value, and the page says so. With liquid
to `h`, French's Eq. (4) as they give it,
`(f₀/f)² = 1 + (α/5)·(ρ_l/ρ_g)·(R/a)·(h/H)⁴`, `α ≈ 1.25`: the liquid moves
with the wall and adds mass, not stiffness (Jundt et al.'s
`ω² = E/(K + W(h))`, their Eq. (6)), and the wall's swing grows towards the
rim, so the water near the rim counts most. A closed form; no time loop.
The glass is an assumed one: soda–lime container glass, 72 GPa and
2520 kg/m³ (Wikipedia, "Soda–lime glass"), a rim of 3.5 cm radius, a 1.2 mm
wall, a bowl 9 cm tall, water at 1000 kg/m³.

**What checking found.** The plan's row, written from memory, had the
coupling as "α of order 1/5"; the source's term is `α/5` with `α ≈ 1.25`,
0.25 in all, and the engine takes it so. French's paper itself (*Am. J.
Phys.* 51, 688, 1983) was not read: its formulas are quoted from Terwagne
and Bush (arXiv:1106.6348), who cite it, and the APS abstract of a later
study writes it the same way, `(f₀/f)² = 1 + kF⁴`. The thin ring's formula
is confirmed as Eq. (5) at `m = 0`; that it is Rayleigh's, as the plan
wrote, no source read here says, so the page calls it the thin ring's. The
plan's "a typical empty wine glass's tone in the range the source states"
found no source that states a range: Arane et al. measured their glasses
from 700 Hz empty to 450 Hz with water, Jundt et al.'s sang near 890 Hz
(their figure 2), so that case became the empty glass against French's
Eq. (3), with Arane et al.'s 700 Hz in its words, and a sixth case holds
the model to a measurement (the liquids, below). Jundt et al. fitted their
glass better with an exponent of 5.5 than 4 (their Eq. (8), `n` between
`2β + 1` and `2β + 3` by the shape); the page says that the power depends
on the shape and keeps French's 4.

**What it shows.** The free ring at 645.5 Hz, the factor 6/√5 = 2.683;
the empty glass at 655.3 Hz, its base adding 1.5 %. Full to the rim,
332.1 Hz, 1177 cents lower, 23 cents short of an octave, the added term
2.89; half full, 603.0 Hz, 144 cents, a sixteenth of the full added term
(6.25 %); a quarter full, 10 cents; a fourth lower (498 cents) only at
72 % full. A thicker wall rings higher (as `a`) and drops less with water
(as `1/a`); a wider rim lower (about as `1/R²`); a lower bowl higher;
isopropanol, 790 kg/m³, drops less than water, in proportion to its
density (0.79).

**The page.** Two views side by side: the glass from the side, true to
scale, the water in it and a grip on its surface to drag (`holdTouch`), and
the rim from above, not to scale, its four lobes widened and slowed as a
strobe lamp just off the tone shows them, the dashed rim at rest, the four
nodes and the finger turning round together, and ripples on the water at
the four places that swing, drawn the stronger the higher the water stands.
How fast the drawn swing grows and fades is the drawing's, not computed, and
the caption and "How it is computed" say so. A slider for the water level, a
switch "Am Rand reiben", the sound (`useGlidingTones`, one sine at the tone
while rubbing, muted until switched on, a volume slider, nothing stored),
the tone now, the empty tone and the water's height. **Held back** until
the glass has been rubbed nearly empty (at most 20 %) and nearly full (at
least 80 %): the verdict and the tone over the water level with "you are
here". "Change the glass": the rim's radius, the wall, the bowl's height,
the liquid's density; the wall kept under an eighth of the radius and the
bowl at least as tall as it, as the engine refuses otherwise; the free ring,
empty, full, and the full glass's drop in cents. The trick's chart: the
share of the full added term over the level, `(h/H)⁴`, half full marked.
The preview pours and empties the glass every ten seconds, the finger on the
rim, silent. Topics sound and oscillation, lesson `second_order` (the rim as
a mass on a spring, the water adding mass). **No route**: the defaults carry
the glass; the port (`simulate/glass.ts`) is held to the engine over six
glasses (the page's, isopropanol, the heaviest liquid, the smallest and
thickest, the widest and thinnest, a squat one) at nine fills, the ring's
modes 2 to 8, the swing round the rim at three fingers and three modes, and
the cents.

**Left out, and said:** the bowl's true shape and its wall, thicker at the
foot; the exponent's dependence on the shape; the liquid's pull on the
mode's shape (Jundt et al.: a dense enough liquid would turn the effect
round); the stem; the finger, whose stick and slip feed the swing and set
how loud, never the pitch (Rossing's "stick-slip"), modelled no further; the
split tone of a glass not quite round; the air.

**Checked by** `tests/unit/test_experiment_glass.py`: the page's glass and
its constants; the ring's factor 6/√5 (and 24/√10, 60/√17 for the next
modes); 645.5 and 655.3 Hz, the 1.5 %; `a/R²`; a thicker wall dropping less,
a lower bowl singing higher; 332.1 Hz, 1177 and 23 cents, 2.89; the
sixteenth, 603.0 Hz, 144 cents, 10 cents at a quarter; the fourth at 72 %;
the added term growing as the fourth power, the tone falling all the way;
four nodes `π/2` apart, one at the finger, the widest swings between them in
and out by turns; isopropanol's 0.79; every refusal; and the six checks with
the figures their words state. `glass-page.test.tsx`: the views, the eleven
equations, the tones at half and full, the held answer, the isopropanol
case's "Set it up", the wall kept thin, the preview.

**Its checks** (six, `domain/checks/glass.py`, the glass's constants written
out again): `ring`, the engine's `n = 2` ring against Terwagne and Bush's
Eq. (5) at `m = 0`, 645.52 Hz; `empty`, the empty glass against their
Eq. (3), 655.28 Hz, with Arane et al.'s 700 Hz in the words; `full` and
`half`, the glass at the rim and half-way against Eq. (4) with `f₀` from
Eq. (3), 332.09 and 603.02 Hz; `nodes`, the rim's swing as the page draws
it, read at 3600 places round the rim, its four changes of sign against the
"4 nodes and 4 antinodes" of their figure 2 and Rossing's "four such
regions"; `liquids`, the page's full glass with isopropanol against water,
`((f₀/f)² − 1)` in the ratio 0.79, against Jundt et al.'s fitted
`α_iso/α_water` = 0.59/0.80 = 0.7375, 7.1 % off, a measurement, so 10 %
allowed. Every quote read on 2026-12-03: Terwagne and Bush and Arane et al.
from the arXiv PDFs, Jundt et al. from the authors' PDF at UNSW (the
equation and the ratios transcribed from the page), Rossing's lay paper
from its HTML.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth
series.

## The dancing drop (`experiments.leidenfrost`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #5). A metal
plate heated to a temperature a visitor sets, a dropper over it. A little
above 100 °C a drop spreads, boils and is gone with a hiss in a second or
two; past about 200 °C the drops ball up, skitter about and last a minute or
more; hotter still they go a little sooner, never as soon as on the cooler
plate. Inspired by "Tanzende Wassertropfen" in the Technorama's Explorer
(first floor, "Wasser, Natur, Chaos"): "Leidenfrost-Phänomen", a drop
skittering over a hotplate at 280 °C, carried and shielded by a layer of
vapour that delays its evaporation. The same exhibit; its text says nothing
of the cooler plate, which the page adds. The page names no museum.

**The model** (`domain/experiments/leidenfrost.py`). The drop is a ball of
water at 100 °C of radius `r`. Above the Leidenfrost point (193 °C,
Wikipedia's "approximately 193 °C"; a slider, since the surface sets it) it
floats on a flat film of vapour of thickness `e` as wide as the drop. The
heat conducted across the film, `k·ΔT/e`, boils water off the underside,
`J = k·ΔT/(L·e)`, and that vapour escapes sideways as a lubrication flow,
`q = −e³∇p/(12μ)` (both Sobac, Rednikov, Dorbolo & Colinet, *Phys. Rev. E*
90, 053011, 2014); the film's mean overpressure over `πr²` carries the
drop's weight, which sets `e⁴ = 9μ·k·ΔT·r/(8ρ_v·L·ρ_w·g)`, in Sobac et al.'s
evaporation number `E = k·μ·ΔT/(γ·ρ_v·ℓ_c·L)` the same as
`e⁴ = (9/8)·E·ℓ_c³·r`. The vapour round the drop is taken as hot as the
plate (Sobac et al.'s chapter in *Droplet Wetting and Evaporation*, 2015) and
warms its surface as it would a ball in it, `4π·k·r·ΔT` (the isolated drop's
temperature field, Celestini, Frisch & Pomeau 2012). Both into
`ρ_w·4πr²·dr/dt`: one first-order equation,
`dr/dt = −(k·ΔT/(ρ_w·L))·(1/(4e) + 1/r)`. It is stepped by classical
Runge–Kutta in `r²` (whose rate stays finite as the drop vanishes, `r/e` going
as `r^(3/4)`) every 10 ms, because the hand may turn the plate's knob while a
drop lives; its end within the last step is where `r²`, nearly straight
there, crosses naught. The chart's lifetime is the same law summed,
`τ = ∫₀^r₀ dr/|dr/dt|`, by Simpson's rule in `s = r^(1/4)` (256 pieces;
4096 change it by 10⁻⁹), where the integrand `16β·s⁷/(s³ + 4β)·ρ_w·L/(k·ΔT)`
is smooth. Below the point the drop touches, coarsely and said so on the
page: it spreads into a pool 3 times its radius and takes heat through it at
a fixed 40 000 W/(m²·K), so its radius falls at a steady
`s²·h·ΔT/(4·ρ_w·L)`, exactly. Water at 100 °C (958.37 kg/m³, 2256.44 kJ/kg,
0.058917 N/m) and the vapour at 1 atm (density, viscosity, conductivity, every
25 K from 373 to 573 K, linear between) are NIST's; the vapour's at the film's
mean temperature, as Sobac et al. take it.

**What it shows** (a 2 mm drop, 34 µl, the plate at 250 °C, the point at
193 °C). The drop floats on 62 µm of vapour (37 to 90 µm over the page's
plates and drops, inside the 30–100 µm Biance, Clanet & Quéré first measured)
and lives 148 s; 89 % of its heat comes through the film (74 % for a 0.5 mm
drop). The lifetime peaks at the point, 225 s, on 52 µm; just below it the
drop is gone in 0.52 s, 436 times as soon; at 150 °C in 0.96 s, at 120 °C in
2.4 s, the longest touching life on the page 9.6 s at 105 °C. Hotter plates
shorten the floating life slowly: 126 s at 280 °C, 77 s at 400 °C on 85 µm.
Across the point the heat flux into the underside falls 73-fold, from
3.7 MW/m² to 51 kW/m² (75 kW/m² at 250 °C): the boiling curve's minimum, the
trick's chart. `E` is 4.3·10⁻⁷ at 250 °C, 2.1·10⁻⁷ at the point. A 0.1 ml
drop at 300 °C lives 189 s here, 18 % under the 230 s of Sobac et al.'s fuller
model (the film's real pocket-and-neck shape, the vapour all round), whose own
lifetimes, they write, lie 25 % (335 °C) to 38 % (470 °C) above Bleiker and
Specht's measurements; Yim, Bouillant, Quéré & Gallaire (*Flow* 2022) measure a
3.7 mm drop shrinking linearly, `R = R₀(1 − t/τ₀)`, gone in 176.5 s, at
22 µm/s (their text says 300 °C, their figure 350 °C). The model's radius
falls nearly linearly too (`r^(5/4)` linearly with the film alone).

**The page.** "The hot plate": the plate from the side, coloured by its
temperature, a dropper over it with the drop hanging until "Let a drop fall";
floating, a ball over a film drawn ten times as thick, skittering (the wider
the hotter), steam above; touching, a flat pool three times the drop's
radius, bubbling. The plate's slider (105–400 °C) acts at once on a living
drop, so a floating drop on a plate turned below the point touches and is
gone; speeds 1×, 5×, 20×; the figures: time since the fall, radius, film,
lifetime on this plate; the chart of a fresh drop's lifetime over the
plate's temperature (logarithmic, the point as a line, "you are here").
"Change the plate and the drop": the drop's radius (0.5–2.5 mm) and the
plate's point (150–300 °C), with the lifetime at the point, just below it,
the film there and the ratio. "The trick" charts the heat flux into the
drop's underside over the plate's temperature, its fall at the point. The
preview lets the page's drop fall at 250 °C at twenty times real time and a
new one 1.5 s after it is gone. Topics "heat" and "flow", lessons
`first_order` and `numerics`. **No route**: the point, the drop and the
plate's start come with the defaults (`leidenfrost` in
`/experiments/defaults`), everything else from the port
(`simulate/leidenfrost.ts`), held to the engine on three hotplates at twelve
plates (just above boiling, touching, a hair below and at each point,
floating, the hottest), the steps that end a drop within them, and five
runs replayed through the page's frame stepping (a drop floating to its
end; the plate turned below the point mid-life; a touching drop lifted by a
plate turned up, then hotter; the largest drop outliving a short run; a
small drop at its point, the plate turned a hair below it). The page adds
six equations (four in the model, two in how it is computed).

**Left out, and said:** the film's real shape (a thin neck round a thicker
pocket, most of the evaporation at the neck; the model's film is flat and as
wide as the drop); a drop above the capillary length, 2.5 mm, flattening into
a puddle (the model keeps it a ball up to 3 mm); that under a small drop the
film grows as `E^(1/3)`, Biance et al.'s small-drop exponent, rather than the
model's `E^(1/4)`, their puddle's; air in the vapour round the drop and the
convection that warms its top; the plate cooling under the drop; radiation;
transition boiling below the point, where a real drop touches now and then
and its lifetime climbs over the last tens of degrees to the peak (the model
jumps); and that the point itself depends on the surface (Wikipedia gives
257 °C for a saturated water–copper interface).

**Checked by** `tests/unit/test_experiment_leidenfrost.py`: every figure
above; the film's quartic written out again and its pressure summed into the
drop's weight; the quarter powers in `E` and `r`; the steps against the
quadrature (to half a millisecond on four builds) and against the tests' own
Runge–Kutta in `r` itself (`tests/unit/ode.py`, 10⁻⁹); the touching drop's
steady fall and its exact end; the knob turned down and up mid-life; a drop
that outlives its run; the refusals; the five check cases and the numbers
their words give; the browser's cases crossing every branch.

**The check cases** (`domain/checks/leidenfrost.py`), the sources read on
2026-12-03: the lifetime's peak at the point, 193.0 °C on the chart's half
degrees (Wikipedia, "Leidenfrost effect": "approximately 193 °C", "the
temperature for which the hovering droplet lasts longest", and Fairbairn's
drop gone "almost immediately at 168 °C" that "persisted for 152 seconds at
202 °C"); `E` at 370 °C, 1.214·10⁻⁶ against Sobac et al.'s 1.21·10⁻⁶ (0.37 %,
their vapour at the film's mean temperature, NIST's rows); the film from the
lubrication balance (derived: Sobac et al.'s `q = −(h³/12μ)∇P` and
`J = λΔT/(Lh)`, the step to the weight written out; the order, 30–100 µm, from
de Wildt, Prosperetti, Diddens & Lohse, arXiv 2026, on Biance et al. 2003);
the film's growth from 250 to 400 °C, 1.365-fold, as `E^(1/4)` (derived:
Sobac et al.'s note [16], "Biance et al. predict this exponent [1/3] only for
Rmax ≪ 1, while an exponent 1/4 is found for Rmax ≫ 1"; the case's words say
the page keeps the puddle's 1/4 for every drop); the page's stepped lifetime,
148.41 s, against the same law summed by the midpoint rule in 20 000 pieces
(derived: Sobac et al.'s `J`, Celestini et al.'s isolated drop
`T(r) = T₁ + (T₀ − T₁)R/r`, Sobac et al.'s chapter's `T∞ = Tw` and
`τ = ρ∫dV/(−Ṁ)`), 5·10⁻⁷ apart. The brief's references were written from
memory: Biance, Clanet & Quéré's paper itself (*Phys. Fluids* 15, 1632) could
not be fetched (AIP; no open copy found), so its scaling laws are quoted as
two later papers report them, its prefactors are not used, and the model's
film is its own lubrication balance; the brief's "lifetime at a stated plate
temperature as a source gives it" became the stepped-against-summed case,
since no source's lifetime can be met to better than some 20 % by a model this
coarse (the comparisons above say by how much).

## The jumping ring (`experiments.ring`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #8). Elihu
Thomson's jumping ring (1887): a coil with a long iron core standing up out of
it, rings threaded on the core; a press of the button throws an aluminium ring
a metre or more, a ring cooled in liquid nitrogen higher, a slit ring not at
all; with the current turned up slowly and held, a ring floats. Inspired by
"Elektromagnetkanone" at the Technorama, whose description has the coil with
its iron core, the button that switches it on at once, the ring flung off by
its eddy current, and "which ring flies furthest?"; the float, the slit and
the cooled ring are not in it, but in the demonstration the checks quote
(Simon Fraser University's "Jumping Rings").

**The model** (`domain/experiments/ring.py`). Two circuits and the ring
between them: the coil (`L₁` = 60 mH, `R₁` = 2 Ω) on the mains (230 V,
50 Hz), the ring one turn of its own `L₂` and `R`, coupled by
`M(z) = k·√(L₁L₂)·e^{−z/ℓ}` (`k` = 0.5 at the coil's top, the flux reaching
`ℓ` = 4 cm up the core, an assumed profile). Each circuit's voltage is the
change of its flux linkage, with `dM/dt = M'·v`; the ring feels
`F = I₁·I₂·M'` (Poletkin's Eq. 13), its weight and a rub on the core,
assumed (Marcel, 2026-12-03: "Einverstanden"), 2 % of its weight against
its motion, faded in below 1 mm/s; it rests on the coil's top while the push
is less and stops there when it lands. Classical
Runge–Kutta every 0.1 ms (200 steps a cycle), written out, the energy account
in the state. The switch closes at the voltage's peak (no surge), a press
lets go after 0.2 s, "Leave the current on" turns the voltage up over 2 s;
it opens where the coil's current passes zero, as a triac does, the ring's
flux carried on into its current and the coil's last field energy booked to
the contact. Beside the loop the held ring's phasors: `I₁ = U/(Z₁ + (ωM)²/Z₂)`,
`I₂ = −jωM·I₁/Z₂`, `⟨F⟩ = Re(I₁·I₂*)·M'`, which is the brief's
`I₁²·ω²L₂·M·(−M')/(R² + ω²L₂²)` (asserted to 10⁻¹²); the float height is
bisected on it. The rings: 52 mm outside, 36 inside, 20 high, of the pure
metals at 293 K or 80 K (the CRC's resistivities as Wikipedia's data page
gives them; the tables have no 77 K row); `L₂` the loop formula for a round
wire of the ring's cross-section (`Y` = 1) times three, as Ladera & Donoso
measured their ring's inductance on their core at the coil's top (arXiv
1404.6024, read 2026-12-03), 0.121 µH.

**What it shows.** The aluminium ring (60 g, 22.9 µΩ) lags its EMF by 58.9°,
is pushed with 57 N on the coil, 98 times its weight, by 4.4 kA, the coil
drawing 14.4 A (12.1 A without a ring), jumps 1.38 m and floats at 8.5 cm.
Copper (198 g, 69.1°) is pushed harder, 75 N, but only 39 times its weight:
0.61 m, 6.5 cm — the page's question ("copper conducts better: does it fly
higher?") is answered by the reader's own jumps. Cooled aluminium (2.12 µΩ,
86.8°): 164 times its weight, 2.53 m, but floats only at 9.1 cm, the push
falling off so steeply. The slit ring stays put. After 30 ms the aluminium
ring is 12 cm up at 5.0 m/s. **Found while building:** switched on at the
voltage's zero, the coil's current carries a surge of direct current dying
away with `L₁/R₁` = 30 ms, and the rings fly much higher (aluminium 2.20 m,
cooled 7.48 m, as the cooled ring holds the surge's flux longest); a real
core would partly saturate under it, which the model leaves out, so the page
switches at the peak and says so. And without a loss the held ring is not
calm: it bobs about its float height, 2 cm across at 3 s and 3 cm at 7 s,
the bob growing as the currents follow its height a moment late
(electrodynamic levitation is known for weak or negative damping). So the
rub (2026-12-03, Marcel's "Einverstanden" to adding a small assumed loss):
2 % of the weight costs a launch 2 % of its height (the three rings above,
without it 1.40, 0.62 and 2.58 m), and calms the float within a tenth of a
second of the voltage being up, as the ring trembles at 100 Hz with the
force's ripple (hundredths of a millimetre) and so rubs at every bob's
speed; settled, its mean lies 10⁻⁴ above the float height. A viscous drag
calming the bob within a few seconds would, by a hand estimate (a drag rate
of 1.6/s on a 5 m/s launch), have cost the launch about a third.

**The page.** "Press the button": the four rings as a choice, the press and
"Leave the current on" (a switch), real time, a quarter and a twentieth (at
which the close-up's • and × follow the currents' directions). A tall view
up to 3 m with the highest point dashed, and a close-up of the coil's top,
the core and the ring with its float height dashed; a scope of both currents,
two cycles from a rising zero of the coil's current, redrawn ten times a
second, its caption the lag (149° for aluminium); the height, the highest
point, both rms currents over the last cycle, and the reader's best jump per
ring. "Change the voltage" (20 to 230 V): the chosen ring's mass,
resistance, inductance, lag, push in weights, float and jump heights and
`L₂/R`. The trick: the push in weights against the height on a logarithmic
axis for the three rings that feel one, the weight's line where they float.
Topics electricity and momentum; lessons first_order and numerics. **No
route**: the defaults carry the coil and the four rings; the port
(`simulate/ring.ts`) is held to the engine over four coils (230 V, 120 V, a
looser shorter field at 60 Hz, 20 V where only the cooled ring lifts itself)
times four rings — the phasors at four heights, the figures and a press's
run — a held run and a surge; the run's unaccounted energy is not written
(a few µJ of 65 J, where a last bit of a `sin` is a part in 10⁸), the
port closes its own account instead. The preview presses the rings in turn.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth series.

**Left out, and said:** the iron's saturation and losses; the ring's
inductance changing with height and the core's top end (the ring flies on
along the core); the current crowding into the cold ring's surface; the ring
warming as it floats; the air; the rub's true size. The rings are the pure
metals: an alloy ring cooled drops its resistance by far less than 10.8.

**Checked by** `tests/unit/test_experiment_ring.py`: the ring's resistance
and mass; the held ring's phasors where the stepped circuits settle (10⁻⁶);
the formula; a quarter period alone averaging to nothing; the push falling
faster than `e^{−2z/ℓ}`; the float heights and the 20 V coil; a press's
energy account and its free flight; the slit ring; the switch at a zero; a
landing; the rub's 2 % off a launch; without it the float bobbing ever
wider, with it settling as the voltage comes up; the refusals; every figure
the German page states; and the six checks. `ring-page.test.tsx` holds the
figures, a press to 1.38 m, the slit ring, 120 V and a check's "Set it up".

**Its checks** (six, `domain/checks/ring.py`, the ring's resistance and its
loop inductance worked out again): `lag` (derived), the held ring's currents
over ten cycles against `90° + tan⁻¹(ωL₂/R)`, 148.877°, 6·10⁻¹⁰ off, quoting
OpenStax UP2 §15.2 and §15.3 and Wikipedia "Inductance" (the loop formula and
`Y`); `push` (derived), the held ring's mean force against the formula with
the coil's current from both circuits' phasors, 57.296 N, 10⁻⁸ off, quoting
Poletkin (ar5iv, Eq. 13), Wikipedia "Inductance" (flux linkage, `M = k√(L₁L₂)`)
and OpenStax; `float` (derived), the floating ring's mean height from 3 to
4 s against the hand bisection, 8.481 cm against 8.482, 10⁻⁴ (the tremble);
`cold`, the cooled ring's resistance against the table's 26.50/2.45; `slit`,
the slit ring's peak, 0 m, quoting the SFU demonstration ("The slit ring,
iron ring, and acrylic ring will not jump at room temperature."); `energy`
(derived), a press's account, 65.50 J with 28 mJ to the rub, 2·10⁻⁸ off, quoting Wikipedia's
field energy of coupled circuits. Every quote fetched on 2026-12-03 (the
Wikipedia pages as wikitext, the math transcribed; the SFU and ar5iv pages
checked in their HTML). The brief's reference, Tjossem & Cornejo (*Am. J.
Phys.* 68, 238, 2000), could not be fetched (AIP; no open copy found), and
neither could Jeffery & Amiri; the time-averaged force is derived from the
sources above instead. The brief's "copper at 77 K a seventh" is at 80 K an
eighth (16.78/2.15 = 7.8); the page cools aluminium, 10.8.

## The hot-air organ (`experiments.rijke`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #2). Upright
tubes open at both ends, each with a wire grid inside, heated until it glows.
With the grid a quarter of the tube's length from the bottom, the tube howls
at its organ-pipe tone for as long as the grid is hot; with the grid in the
middle or in the upper half it stays silent. Inspired by "Heissluftorgeln" in
the Technorama's Explorer (first floor, the special exhibition "Klangwelten"):
"Rijke-Rohre: Wärme macht den Ton", tubes of different lengths, "Je nach
Rohrlänge ergibt sich ein anderer Ton". The same exhibit, Rijke tubes as an
organ; its text says nothing of where the grid sits or of the silent upper
half, which the page adds, and its explanation (the warm air rising "mit
Schallgeschwindigkeit" and reflected at the top) is not Rayleigh's. It sits in
a special exhibition, which may not stay. The page names no museum.

**The model** (`domain/experiments/rijke.py`). The page's tube is Rijke's own
(Wikipedia, "Rijke tube": glass, about 0.8 m long and 3.5 cm across, the gauze
about 20 cm from one end, about 1 kW electrically). **The tone**: half a wave
between the open ends, `f = c/(2L′)` ("Acoustic resonance"), the pressure's
node `0.6133·r` beyond each end (Levine and Schwinger, "End correction"),
`c = 331.3·√(1 + θ/273.15)` m/s ("Speed of sound"); the pressure swings as
`sin(π(x + Δ)/L′)`, the air as `cos`. **The draft**: the warm column above the
grid draws air in like a chimney, `ū = C·√(2gh·ΔT/(T₀ + ΔT))`, `h = L − x`,
`C` = 0.65 ("Stack effect", "usually taken to be from 0.65 to 0.70"), and the
heater gives that air its warmth, `P = ρ₀c_pSū·ΔT`. **The drive** by
Rayleigh's criterion: the grid's heat goes as the square root of the air's
speed past it (King's law), so it swings by half the speed's share, and lags
it by `τ = 0.2·d/ū` (Lighthill; both as Sayadi et al., arXiv:1312.3101, give
them), the wire 0.5 mm. Projected on the lowest mode (a Galerkin step, the
`n–τ` model with `n = 1/2`), the swing grows at
`D = (1/2)·sin(ωτ)·f·(ΔT/T₀)·sin(2π(x + Δ)/L′)` per second: the first-order
real part of the root near `iω` of `s² + ω² + K·e^(−sτ) = 0`, which the tests
solve by Newton and find within 10⁻³ at the page's place. The tube sounds where
`g = D − δ > 0`, the losses `δ` one rate, 10/s, the page's choice
("Combustion instability": the driving "must be larger than the sum of the
acoustic losses"). The knob is the air's warming `ΔT` (20–800 K), not the
heater's power, which is a figure: with the power as the knob the warming ran
to thousands of kelvin in a narrow tube near its top. The grid stays in the
lower three quarters, where the draft is fast enough for Lighthill's lag (it
stays under 60° over every tube the engine takes). Its best place is found by
bisection on the drive's slope written out (a search for the top itself is
only as sharp as the square root of the arithmetic, which would let the
browser's last bits move it further than its cases allow). **The drawn
swing** grows at `g` from a hush of 10⁻³ and is held full,
`ȧ = g·a·(1 − a²)`, or dies, `ȧ = g·a`, both exactly: how loud the tube gets,
the linear model does not say.

**What checking found.** The brief's references were written from memory.
Rayleigh's criterion is quoted as Sarpotdar, Ananthkrishnan and Sharma
(*Resonance* 8, 59, 2003, read as a PDF) quote it from *The Theory of Sound*,
and Wikipedia's "Thermoacoustics" gives it with "Sec. 322"; the Theory of
Sound itself was not read. Matveev's thesis (Caltech 2003) could not be
fetched (the thesis server refused the connection) and is not used beyond his
and Culick's title on a tube warmer above its heater. Heckl (1990) was not
read; Sayadi et al. report her finding that the heat turns nonlinear at a
third of the mean speed, and the journal the brief named (*J. Sound Vib.*) is
not confirmed. The end correction "0.61r" is Levine and Schwinger's 0.6133 r
per end ("Acoustic resonance" writes `0.6d` for both ends together); the
speed of sound's 331.3 m/s is the tables' (the formula there carries
331.32). The drive's shape `sin(2πx/L)` holds, with the end correction
`sin(2π(x + Δ)/L′)`, its top 5.4 mm below the quarter; the page's best place
is 20.9 cm, 4.5 % above it, as the draft is weaker and the lag longer for a
higher grid. Lighthill's lag is a few degrees, so the drive goes as `f²` and
a long tube is hard to drive; the build card's hint says so. The heat's
in-step part also shifts the tone, the exact root shows: 13 % up with the
grid at 20 cm, 15 % down at 60 cm, at 500 K; the page plays the cold tube's
tone and says that it leaves this and the warm column out.

**What it shows** (Rijke's tube, 20 °C, `δ` = 10/s). The tone 208.9 Hz,
343.2 m/s, the end corrections 1.07 cm each, 2.6 % below the bare 214.5 Hz;
201.7 Hz at 0 °C, 215.9 Hz at 40 °C, 7.1 % up. Warming the air by 500 K, the
tube howls with the grid from 11.3 to 30.0 cm, best at 20.9 cm; at 20 cm it
grows at 3.2/s (the drive 13.2/s), tenfold in 0.72 s, the air rising at
1.77 m/s, the lag 4.2°, the heater giving 1030 W (1190 W at the bottom, 595 W
at 60 cm). At 20 cm it takes 353 K and 678 W; at 800 K the zone runs from 6.8
to 33.9 cm. In the middle nothing drives it (it dies at the losses' 10/s); at
the page's start, 60 cm, it dies at 32.8/s; nowhere in the upper half does it
sound. Rijke's 1 kW at 20 cm warms the air by 488 K and grows the sound at
2.9/s.

**The page.** The tube upright, drawn wider than it is: the grid with a grip
beside it (`holdTouch`), glowing with its warmth; cool air rising to it in
blue and warm air above in orange, ten times slower than it flows; the sound
leaving both ends; beside the tube the standing wave, the pressure's swing and
the air's, as a strobe shows them, growing and dying at the engine's rate.
The grid's height (0 to three quarters, the quarter and the middle ticked),
"Gitter heizen", the air's warming (20–800 K), the sound (`useGlidingTones`,
one sine at the tone as strong as the drawn swing, muted until switched on, a
volume slider, nothing stored); figures: the tone, the growth rate, the
heater's power, the draft. Held until the grid stands where the tube howls
(or the reader asks): the verdict (the zone and the best place, or that this
warming makes it howl nowhere), the warming and power needed at the grid's
place, the time to grow tenfold, and the chart of the drive over the grid's
height with the losses dashed and where it howls shaded (the sounding stretch
rather than the silent one: the silent one is most of the tube). "Change the
tube": length (0.5–3 m), diameter (1–15 cm, at most a fifth of the length),
the air (−30 to 50 °C), the losses (1–100/s, logarithmic); the tone, the end
correction, the warming and power needed at a quarter. "The trick": the
pressure's swing, the air's and their product over the height in the tube.
The preview: the tube howling with its grid a quarter up, silent. Topics
"sound" and "heat", lesson `eigenvalues` (the tube's mode and the eigenvalue
the heat moves). **No route**: the tube, the grid's start (60 cm) and the
warming (500 K) come with the defaults, everything else from the port
(`simulate/rijke.ts`), held to the engine over seven tubes (the page's, the
coldest and the warmest room, the longest and widest, the shortest and
narrowest, one with hardly any losses, which sounds from its lower end, and
one that never sounds) at seven places and five warmings each, every figure,
the best places and zones, and six drawn swings. The page adds seven
equations (three in what happens, four in how it is computed), thirteen with
the checks'.

**Left out, and said:** the warm air above the grid, which raises a real
tube's tone and moves its best place (the whole tube is at the room's
temperature); the heat's part in step with the air, which shifts the tone as
well; the wall cooling the warm air; the losses as one rate; the grid's
resistance to the draft and its heat by conduction and radiation; how loud
the tube gets; the higher modes; the top quarter of the tube.

**Checked by** `tests/unit/test_experiment_rijke.py`: Rijke's tube and the
page's choices; the tone, the end corrections, the octave of a doubled tube;
the rise as the square root of the absolute temperature; the half wave
against `p″ + k²p = 0` by differences; Rayleigh's integral summed over a swing
at 3600 instants against the place's share, its top 5.4 mm below the quarter;
the drive against the exact root of the delay equation; the chimney's draft
and the heater's power written out; the lag under 60° everywhere; the zone,
the best place against a dense reading, the growth and the tenfold time at
500 K; 353 K and 678 W at 20 cm, the zone at 800 K; no sound in the upper
half, none in the middle, the death rate at the start; the grid cold; the
drawn swing exact over any frame and solving its equation; every refusal;
the six checks and the figures their words state.

**Its checks** (six, `domain/checks/rijke.py`), every quote fetched on
2026-12-03: `tone`, Rijke's tube against `nv/(2L′)` with the table's
343.2 m/s and Levine and Schwinger's 0.6133 r ("Acoustic resonance", "End
correction", "Speed of sound"), 208.90 against 208.89 Hz, 4.3·10⁻⁵ apart;
`warm`, the tone at 40 °C over 0 °C against `√(313.15/273.15)` = 1.0707
("Speed of sound"'s formula), exact; `middle`, no drive with the grid at the
middle (Sarpotdar et al., Box 1 and "a heat source placed at the middle of
the tube can neither drive nor damp"), 2·10⁻¹⁵ per second; `quarter`, the
page's best place, 20.9 cm, against the quarter (Sarpotdar et al.'s
"maximum for x ~ L/4" with Rayleigh's criterion; Wikipedia's "one quarter of
the way in from the bottom end … to come close"), 4.5 % off, 5 % allowed;
`upper`, no sound at 60 places of the upper half and 40 warmings
(Wikipedia's "When the gauze is in the upper half of the tube, there is no
sound"; Sarpotdar et al.'s flame moved up the tube), a count of nought;
`rijke`, Rijke's own tube with 1 kW at 20 cm sounds (Wikipedia, §Discovery),
derived, since the losses and the wire are the page's.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth
series.

## The bent electron beam (`experiments.beam`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #9). A
fine-beam tube: a glass bulb 16 cm across with a little gas in it and an
electron gun at its foot, the beam glowing where it strikes the gas; two
Helmholtz coils either side curl it into a closed circle, more current a
smaller one, more voltage a larger one; turned, the bulb shows a helix. The
museum's "Elektronen ablenken" (its Explorer, read 2026-12-03) is a
different exhibit on the same physics: a glowing beam and a magnet the
visitor holds near it ("Hältst du den Magnet in die Nähe der Elektronen,
verändern sie ihre Flugbahn. Was passiert, wenn du den Magnet umdrehst?"),
no coils, no circle. So the page has both: the classroom tube between its
coils, and the magnet held to the glass as a switch. Whether that is
"inspired by" is the main session's to decide.

**The model** (`domain/experiments/beam.py`). The gun: `e·U = ½·m·v²`. The
coils: each `μ₀·N·I·R²/(2(R² + x²)^{3/2})` on its axis (Wikipedia's
derivation), the pair's sum at `±R/2`, which in the middle is
`(4/5)^{3/2}·μ₀·N·I/R`; the engine takes the middle's field for the whole
bulb. The magnet: two poles at its ends, `q = m/ℓ`, each `μ₀·q·r̂/(4π·r²)`,
its axis pointing at the beam's plane, the near pole a gap in front of the
glass there. The path: `dv/dt = −(e/m)·v × B(r)`, classical Runge–Kutta
written out over six numbers, each step a 240th of a turn at the field where
it starts, or 2 mm (`STEP_M`) where the field is weak; it ends at the glass
(the last step cut there), in the gun's back (a cylinder 6 mm round and 3 cm
long behind its hole, once the beam has flown 2 cm), or after 6000 steps. The
tube is an assumed one after Leybold's instruction sheet 555 571 (read
2026-12-03: the bulb 16 cm, coils of 130 turns, 150 mm radius and spacing,
2 A at most, 150–300 V): the gun 5 cm below the middle, shooting sideways,
turned about the bulb's upright axis. The magnet is assumed too: 6 A·m², the
poles 6 cm apart, a strong bar of neodymium. The constants are CODATA 2022's
(NIST, read 2026-12-03): `e`, `m_e`, `μ₀` = 1.256 637 061 27·10⁻⁶ (no longer
4π·10⁻⁷: 1.3·10⁻¹⁰ apart), so `e/m` is its 1.758 820 008 38·10¹¹ C/kg.

**What it shows.** At 200 V the electrons fly 8388 km/s, 2.8 % of light's
speed; relativity would widen the circle by 0.01 % (0.015 % at 300 V). The
coils give 0.779 mT an ampere, 1.169 mT at 1.5 A, and the circle there is
4.08 cm in radius, 8.2 cm across; 5.8 cm at 100 V, 10.0 cm at 300 V. It
closes inside the bulb up to 13 cm across; at 1 A from 230 V the beam strikes
the glass first. The page's question, "more voltage, a larger circle: does a
round take longer?", has the cyclotron's answer: 30.6 ns at 1.5 A whatever
the voltage. The dots on the beam (electrons slowed down 10⁸ times, one every
5 ns of flight) make it visible: the same number on every circle. Turned
10°, a helix 4.02 cm in radius and 4.45 cm a turn. The magnet 1 cm off the
glass makes 1.49 mT under it, more than the coils: the north pole to the
glass bends the beam down, the south pole up; with the coils on, the north
pole works against them and the beam runs nearly straight, the south pole
with them and it curls tighter. The page's circle (its top is the 120th step
exactly) gives back `e/m` to 2.7·10⁻¹⁰; every path keeps its speed to 10⁻⁸.

**Found while building.** Wikipedia's "about 7 % variation in field strength
between the center and the planes of the coils" is the `x⁴` term alone,
`144/125·(1/2)⁴` = 7.2 %; the pair's exact field on the axis is 5.4 % weaker
there (2.5 % at 6 cm), which the page states. The plan's "μ₀" and "e/m from
CODATA" hold: the quotient as 2022 gives it, the plan's 1.758 820 01 its
rounding. And i18next reserves `ns` among `t()`'s options (the namespace): a
placeholder `{{ns}}` returned the key itself, so the verdict's is `{{time}}`.

**The page.** "Bend the beam": the voltage (100–300 V), the coils' current
(0–2.5 A), the bulb turned (0–90°), the view from the front or at a slant
(35°, where the helix shows); "Magnet at the glass", a switch, with "Turn the
magnet round" and its gap (0.5–30 cm); the magnet dragged over the bulb
(`holdTouch`), placed by a tap, or moved by the arrow keys (5 mm a press,
four times with Shift), kept in front of the bulb. The drawing: a dark room,
the bulb, the coils at their size, the gun and its scale (the circle's
diameter read up from the gun), the beam glowing, the magnet's two halves.
Figures: speed, the coils' field, the radius, the pitch when turned, the
magnet's field under it, and the time once round, held back until the
reader has seen a circle at 150 V or less and at 250 V or more. The trick:
`T = 2πm/(eB)` and a chart of the radius and the time once round over the
voltage at 1.5 A; and `e/m = 2U/(B²r²)`, the circle weighing the electron.
Topic "electricity", no lesson. **No route**: the defaults carry the tube and
the magnet; the port (`simulate/beam.ts`) is held to the engine over eight
tubes (the page's, the coils off, 300 V at 1 A, turned 1°, 10° and 90°,
10 V at 3 A, a smaller tube) and seven magnets (north and south with the
coils off and on, 30 cm off, 2 mm off on the bulb's other side, one strong
enough to catch the beam): figures, the axis field, the poles, the fields at
four points and the traced beam. Not ported: the point dipole, the checks'
alone. The preview swings the voltage from 120 to 300 V and back every 10 s.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth series.

**Left out, and said:** the gas (the electrons that make it glow lose a
little energy; the beam spreads); the field's unevenness across the bulb and
the Earth's field; the magnet's true shape, whose poles lie a little inside
its ends; the glass; relativity.

**Checked by** `tests/unit/test_experiment_beam.py`: the tube and the
magnet; CODATA's constants; the speed and the relativistic share; the field
per ampere, along the axis and Helmholtz's closed form; the circle at the
page's setting and the slider's ends, its scaling; the time once round; the
largest circle and 230 V at 1 A; the helix; the straight beam to the glass;
the circle's 220 steps and its 120th at the top; a circle too large meeting
the glass on it; the helix's pitch on the trace, the 1° helix into the gun,
the 90° beam; the magnet's bend both ways, its 1.49 mT, with the coils; two
poles against the dipole; the speed kept; a beam caught; the refusals; and
the six checks with every figure their words state. `beam-page.test.tsx`
holds the closed circle and its figures, the traced beam, 300 V, 0.5 A and
no current, the held answer, the magnet both ways and by the keys, the helix,
two checks' "Set it up" and the preview.

**Its checks** (six, `domain/checks/beam.py`), every quote read on
2026-12-03 (the Wikipedia pages as wikitext, the math transcribed; NIST's
page in its HTML): `charge_to_mass`, the traced circle's diameter at 200 V
and 1.5 A, `2U/(r²B²)`, against CODATA 2022's quotient (NIST "electron charge
to mass quotient"; Wikipedia "Teltron tube" for the formula), 2.7·10⁻¹⁰ off;
`helmholtz`, the two loops at 2 A against `(4/5)^{3/2}·μ₀nI/R` (Wikipedia
"Helmholtz coil"), 1.5586 mT, the source's `μ₀` 1.3·10⁻¹⁰ off; `radius`
(derived), 100 V and 1 A, 4.33 cm, from Wikipedia "Cyclotron motion"'s
`r_c = mv⊥/(|q|B)` and the Teltron page's energy; `pitch` (derived), the
trace's advance after 240 steps with the bulb turned 10°, 4.45 cm, from the
same page's period and its helix; `dipole`, the two poles 30 cm off the
glass against Wikipedia "Magnetic dipole"'s field, 1.2 % (the finite magnet's
`ℓ²/(2r²)`), allowed 2 %; `no_work`, the speed at the glass with the south
pole 1 cm off and the coils on (Wikipedia "Lorentz force"), 1.5·10⁻⁹.

## The dice snake (`experiments.snake`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #14). Sixty
dice thrown and laid out in a long row, a snake. Start on one of the first
six, read its eyes and count on by as many dice, again and again, until the
next count would run past the end: that is your last die. Someone who started
on another of the first six almost always ends on the same one. It is the
Kruskal count, Martin Kruskal's card trick (published by Martin Gardner and
Karl Fulves in 1975, Wikipedia's "Kruskal count"), analysed by J. C. Lagarias,
E. Rains and R. J. Vanderbei, "The Kruskal Count" (arXiv math/0110143, 2001;
in *The Mathematics of Preference, Choice and Order*, 2009). Inspired by
"Würfelschlange" in the Technorama's Explorer (upper floor, "Mathemagie"):
a snake of sixty dice; count from the head to the end, which "probably will
not come out"; take the surplus dice away; then (its own sheet, an idea of
the Mathematikum Giessen) re-roll the head die and count again: you land on
the last die. The same principle, told as a game in two acts: the second
count comes out exactly where it meets the first path. The page shows the
paths meeting directly, with the second act in its trick.

**The model** (`domain/experiments/snake.py`). A row of `N` dice of `s`
faces, each showing `⌊s·u⌋ + 1` for its draw `u` from Mulberry32 (galton's,
decay's and dice's, written again in the module so a change there unchecks
nothing here); row `k` of a run from the seed plus `k`, the first 1975, the
year of Gardner and Fulves. A path steps from its die by the eyes it shows
until the next step would leave the row. Two paths that share a die share
every die after it. The exact chance that the paths from given starts do not
all end on the same die comes from the chain of the gaps between them (the
paper's leapfrog chain, written for any number of paths): the state is the
other paths' offsets from the last one, as a bit mask (at most `2^(s−1)`
sets), and how many dice the front one has ahead; the last one steps by `a`
= 1 … `s`, each `1/s`, onto another path's die (one path fewer), short of the
front one, or past it, and a step past the row's end leaves them apart. A die
no path has stood on is a fresh throw, so the chain is exact for independent
dice. The chance to stay apart is computed as itself (`apart`, `apart_curve`
for every row length at once), so a row of 200 four-sided dice keeps it below
10⁻¹⁶. A path's chance to land on a die is the renewal sequence `u_n =
(1/s)·Σ u_(n−a)`, tending to `2/(s + 1)`; `fade` reads the rate at which the
chance to stay apart falls per die at 150 dice, where it has settled. The
card trick (`magician_misses`): the magician on the first die, the visitor on
one of the first `s` at random. Bounds: dice 4, 6, 8, 10, 12; rows of 1–200
dice (the page 12–120), starts on the first `s` and in the row; 1–10 000 rows
a run; seeds 0 to 2³² − 1. No time loop: the port is there for the rows a
press throws and the curves the chart draws.

**What it shows** (sixty six-sided dice). A path steps 3.5 dice on average and
lands on two dice in seven (28.6 % for the row's last die from the first).
Each step of the path behind meets the one in front with the chance 1/6; two
paths make about 34 steps between them. The paths from dice 1 and 5 end
together with 99.6 %, all six with 99.1 % (in a row of twenty 58.8 %, of
thirty 83.8 %); the magician is right 99.7 % of the time. Far down the row the
chance to stay apart falls by 0.908 a die, halving every 7.2 dice; with 4, 8,
10, 12 faces every 3.4, 12.4, 19.0, 27.0 (the rate times `s²` climbs toward
the paper's 4: 3.26 … 3.70). With ten-sided dice, a row of 52 is the paper's
deck of 52 cards valued 1 to 10: the magician misses 15.1 %. The exhibit's
first row: the paths from dice 1 and 5 meet on die 20 and end on die 56, as
do all six.

**The page.** "Throw and count": the row as a snake from the head at the top
left, twelve dice a line, back and forth, each die with its eyes (pips on a
six-sided die, the number on the others; schematic), the starts ringed in
their colours, each path's hops drawn as arcs hop by hop (0.3 s a hop, at
once under reduced motion), the common path from the meeting die on in one
colour, the meeting die lit and the last dice ringed. The starts are ticked
(a checkbox per die of the first `s`, or a click on the die in the row; never
none), "All 6" ticks every one; "New row" throws the next seed's row, +10,
+100, +1000 throw on (up to 10 000), and the rows are counted: thrown, ended
on one die, the share. The exact chance for the starts ticked and for all `s`
starts **held** until ten rows or the reader asks. "The row's length": the
chance against the row's length, 6 to 120 dice, for the starts ticked and for
all, the row as set dashed (held). "Change the snake": the row's dice 12–120,
the die d4–d12 (the starts beyond its faces dropped), the mean step said. "The
trick": Kruskal's card trick; figures for the row as set (the magician's
chance, the last die from the first, the factor per die and the halving); the
paper's 52 cards; the magician's chance to miss against the row's length on a
logarithmic axis, one line per die; the halvings; and the museum's game in
two acts, the first count missing the tail five times in seven. Topic chance;
no lesson. **No route**: the defaults carry the row, the starts (1 and 5) and
the seed; the port (`simulate/snake.ts`) is held to the engine over every
die's mean step, five landing chances, rate and magician's curve to 120 dice,
thirteen curves of the chance to stay apart (two paths to 200 dice and all
starts to 120 for every die, the exhibit's starts, three starts, one), six rows
(the exhibit's; seeds 0, 1, 2³¹ − 1, 2³¹, 2³² − 1; every die) with every
start's path and where the paths meet, and five tallies (the check's ten
thousand rows, one past 2³² − 1). The preview walks all six paths of a row,
holds it two seconds, then the next seed's.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth series.

**Left out, and said:** dice that are not fair or are laid out of order, a
visitor who miscounts; a real deck, whose cards are not independent (the
paper's simulations put that under one per cent for 52 cards); face cards
valued apart, as the trick's magician may count them.

**Checked by** `tests/unit/test_experiment_snake.py`: the chain against every
row of four to eight dice listed with `itertools.product` and walked by hand,
seven sets of starts; the curve row by row; one path, a start named twice; the
paper's Table 5.2 "uniform" column, every row and the mean, to six digits, and
the first card best; the magician's curve as the mean over the starts; the
chance kept below 10⁻¹⁶; the mean step; the renewal sequence in exact
fractions, its limit `2/(s + 1)` for every die, and the last die landed on
counted over every row of five and seven dice; the rate between the paper's
bounds for every die, the same for every set of starts, `α·s²` rising under
4; the generator against Mulberry32's first draw and galton's, die `i` the
`i`-th draw, a longer row keeping the shorter's dice; paths and meetings by
hand; tallies over consecutive seeds and past 2³² − 1; 4000 rows from a seed
within three standard errors of the chain for three sets of starts; every
figure above; the refusals; and the four checks with the figures their words
state.

**Its checks** (four, `domain/checks/snake.py`; the paper read from its arXiv
PDF, the Wikipedia pages from their wikitext, 2026-12-03): `landing`
(derived), the chance the path from the first die lands on the sixtieth,
0.2857142873, against 1/3.5 = 2/7 from the die's mean 3.5 (Wikipedia
"Expected value", §Examples) and the renewal theorem `m(t + h) − m(t) → h/μ`
with `h = 1` (Wikipedia "Renewal theory"), allowed 10⁻⁷ (it is 5.5·10⁻⁹
off); `cards`, the magician's miss for 52 ten-sided dice against Table 5.2's
exact "uniform" figure for row 1, 0.150944, allowed half a unit in its last
place; `rows` (derived), the page's 10 000 rows of sixty dice from the seed
1975, paths from dice 1 and 2, 9973 together, against the two-path leapfrog
chain written in the check module in exact fractions (the paper's (4.1) and
(4.2a)), 99.650 %, allowed three standard errors (0.18 %; it lies 1.4 above),
with "Binomial distribution" and "Standard error"; `rate` (derived), the
page's α = 0.0961 per die against Theorem 4.2's bounds for `B = 6`, α⁺ =
0.0901 and α⁻ = 0.1192 (the roots by bisection), their middle 0.1047 allowed
half their span, 13.9 %. **What checking found**: the plan's reference holds
(the 2009 book chapter is the 2001 arXiv paper); its model is exactly this one
(i.i.d. card values uniform on 1 … B, the "exact" Markov-chain columns of its
tables), and the engine's chain reproduces Table 5.2's every digit; the claim
"with dice the chance of meeting rises fast" holds, the rate is 0.096 per die,
not the asymptotic `4/B²` = 0.111, so the page says "roughly as the square of
the faces". The museum's sheet bounds the chance for sixty dice from below
by `1 − (5/6)^10` = 84 %; exactly, two paths meet with 99.6 % (not cited on
the page: a museum's text). No source states a figure for six-sided dice; the
cases for dice are derived, the one for cards is the paper's own.

## The convection cells (`experiments.convection`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #6). A flat
glass dish with 5 mm of silicone oil on a hot plate under a glass lid,
glittering flakes in it. Turned up a little at a time, the oil lies still,
the heat conducted through it; past one heating it breaks into rolls side by
side, a pair about two depths wide. The question: does it grow restless
little by little, or stay still up to a point? The plan names
"Wärmeströmungs-Zellen" in the Technorama's Explorer as its model: a piece
by Ned Kahn, «Convection Cells», warm air and warm liquid rising and so
forced down elsewhere, shapes like cauliflower, the convection cells of the
atmosphere and of a pot on the boil. That is buoyancy, so this exhibit is
Rayleigh–Bénard convection, not Bénard–Marangoni; but the museum's cells are
far past the threshold, plumes on their way to turbulence, where this page's
are the orderly onset. The same drive in another regime: "inspired by" in
part, the main session decides.

**The model** (`domain/experiments/convection.py`). Rayleigh's number
`Ra = g·α·ΔT·d³/(ν·κ)` (Wikipedia, "Rayleigh–Bénard convection"). The
threshold is the lowest point of the neutral curve of the linear problem
`(D² − a²)³W = −a²·Ra·W`, `W = DW = (D² − a²)²W = 0` at a rigid wall (a free
surface: `W = D²W = 0`), solved as S. Ghorai's lecture notes give
Chandrasekhar's: `W` a sum of `cos q₀z` and `cosh qz`, `cosh q̄z`,
`q₀ = a√(λ − 1)`, `q² = a²(1 + λ/2 ± iλ√3/2)`, `Ra = λ³a⁴`, the walls leaving
one equation in `λ`, halved to the last bit; the open layer the upper half of
the odd mode of a layer twice as deep (`Ra/16` at `2a`). The lowest `Ra`
over `a` by the golden section to 10⁻⁴ and then two parabolas, since
comparisons alone cannot find the last digits of a minimum this flat, and
the port must find the same ones. The rolls' amplitude follows the amplitude
equation without its spatial term, `τ₀·dA/dt = εA − A³`, `ε = Ra/Ra_c − 1`
(Mukherjee and Paul's Eq. (5), `g` = 1, so `A = √ε` and `A` is counted in
the rolls' strength at `ε = 1`), stepped frame by frame by its general
solution (Wikipedia, "Stuart–Landau equation"), exact for any frame; a
disturbance is always there, `A ≥ 10⁻³`. `τ₀` is computed from the critical
mode, the next order's solvability condition with the adjoint `(W, −Ra·a²·Θ)`:
`τ₀ = (⟨Θ²⟩ + (⟨W′²⟩ + a²⟨W²⟩)/(Pr·Ra_c·a²))/⟨WΘ⟩·d²/κ`. The oils are
Gelest's DMS-T11, T21 and T31 (10, 100, 1000 mm²/s): density, expansion and
conductivity from its table, the heat capacity its 0.35–0.37 cal/(g·°C) at
0.36; `κ = k/(ρ·c_p)` = 0.951, 1.064 and 1.087·10⁻⁷ m²/s, `Pr` = 105, 940
and 9199.

**What checking found.** The plan's numbers, written from memory, hold:
`Ra_c ≈ 1707.8` and `k_c ≈ 3.117/d` between rigid walls (Reid and Harris's
1707.762 and 3.117 in Ghorai's notes, Wikipedia's 1708, Mukherjee and Paul's
`λ_c = 2.016`), 1100.65 and 2.682 with a free top (Wikipedia; Ghorai), and the
amplitude's `√ε` (Stuart–Landau). The engine's minimum lies at
`a_c = 3.11632`, which rounds to 3.116, not the sources' 3.117 (the curve is
so flat there that `Ra` differs by 7·10⁻⁸ between the two); the page says
3.116, and the check holds the pair's width, 2.016 depths, instead.
Mukherjee and Paul print `Ra_c = 1707.6`; the check takes Reid and Harris's
1707.762. The plan's growth rate `σ` is the amplitude equation's `1/τ₀`:
Cross's `τ₀⁻¹ = 19.65·Pr/(Pr + 0.5117)` and `ξ₀² = 0.148` (1980, quoted by
Mukherjee and Paul, J. Fluid Mech. 2026) come out of the engine's own mode,
1/19.649, 0.5116 and 0.1480, so they are checks, not inputs. (The first
try, `⟨(MW)²⟩/(a²·Ra·⟨W²⟩)` without the adjoint, is right only between free
walls.) Pearson's Marangoni threshold, `Ma_c ≈ 80`, is not used: the
museum's exhibit is buoyancy, and the page names the open surface's pull as
left out. With no source read for an open top's time and curvature, those
(1/17.19, 0.695, 0.196) are the engine's own, held only by its tests.

**What it shows** (100 mm²/s, 5 mm, lid). `Ra` = 107.1 per kelvin, 1071 at
the page's 10 K (`ε` = −0.37); the threshold at 15.94 K, open 10.27 K (36 %
less: 1100.65 against 1707.76); a pair of rolls 10.08 mm, open 11.71 mm;
`τ₀` = 11.96 s, open 13.7 s, four times as long twice as deep. Past the
threshold the rolls settle at `√ε`, 0.32 at 10 % and 0.1 at 1 %, but slowly:
from the disturbance to nine tenths of that, 5.5 minutes at `ε` = 0.25, 12.9
at 10 %, 106 at 1 %, the growth rate `ε/τ₀` (the eigenvalue) going to nought
at the threshold. The thin oil moves at 1.23 K in 5 mm; the thick one needs
163 K there, past the plate's 40 K, and 2.54 K 2 cm deep (`Ra` as `d³`).

**The page.** Side by side, a cut through the layer two roll pairs wide,
true to scale (the plate, the lid or the open surface, the oil warm below
and cool above; once the rolls turn, their streamlines from the critical
mode's `W(ζ)·sin kx`, dashed, the dashes running round them, and the warm
plumes rising and cool ones sinking from `Θ(ζ)·cos kx`, the plainer the
larger `A`), and the whole dish from above, 12 cm across, with the rolls'
stripes at their true spacing. How fast the dashes run is drawn, not
computed, and the page says so. The heating on a log slider (0.01–40 K,
the threshold marked), Rayleigh's number as a bar against the threshold,
real time, tenfold or a minute a second (the default), "Still again", the
figures `Ra`, the threshold's heating, `A` and the oil's time. A banner
past `ε` = 1 (the model is the rolls' law near the threshold), another when
the threshold lies past the plate's 40 K. **Held back** until the rolls have
come (nine tenths of `√ε`): the verdict and the settled amplitude over `Ra`,
the layer now as a point lagging behind the curve while the rolls grow.
"Change the dish": the depth (2–20 mm), the oil (three), the lid; open, a
banner on the surface's own pull; the threshold's heating, the pair's width,
`τ₀` and `Pr`. A changed dish starts still. The trick's chart: the neutral
curves under a lid and open over the pair's width in depths, their lowest
points marked. The preview heats the page's layer 30 % past its threshold at
a minute a second and starts again still every nine seconds. Topics heat
and flow, lesson `eigenvalues` (the threshold is one). **No route**: the
defaults carry the layer; the port (`simulate/convection.ts`, Python's
complex numbers written out as pairs) is held to the engine over both tops'
onsets, shapes and neutral curves at nine wavenumbers, six layers (every
oil, both tops, below, near and far past the threshold) with their figures
and ten minutes of amplitude, and six exact steps (dying, at the threshold,
a hair past it, growing, long dead, far past it).

**Left out, and said:** where the rolls lie and how they bend (straight and
endless here; in a round dish they bend to meet the wall); the amplitude
equation's spatial term, so the rolls come everywhere at once; what happens
far past the threshold (wobbling, breaking up, turbulence); an open
surface's pull (Marangoni) and the heat it loses to the air (the model
holds it at one temperature); the oil thinning as it warms (Boussinesq,
properties at one temperature); how fast the plate warms.

**Checked by** `tests/unit/test_experiment_convection.py`: the page's layer
and Gelest's three oils, `κ` and `Pr`; 107.1 per kelvin, 1071, −0.37, `d³`;
1707.76, 3.116, 2.016, 10.08 mm, 15.94 K; 1100.65, 2.682, 2.342, 11.71 mm,
10.27 K, 36 %; the neutral curve rising either side and the lid's above the
open one's; `ξ₀²` 0.1480 (open 0.196); 1/19.649, 0.5116, 11.96 s, 13.7 s
(open 1/17.19, 0.695); the critical mode at its walls (rigid and free) and
against `(D² − a²)Θ = −W` by differences; its shape; `√ε` reached by the
page's loop; the step against itself in 300 pieces and against Runge–Kutta;
the disturbance's floor; 106, 12.9 and 5.5 minutes and the run reaching nine
tenths when `rise_s` says; 1.23, 163 and 2.54 K; every refusal; and the six
checks with every figure their words state. `convection-page.test.tsx`: the
views, the twelve equations, the meter at 1071 against 3416 (twice 1708),
the held answer at 22.31 K, the thick oil's banner, the far banner, the lid
off, two cases' "Set it up", the preview.

**Its checks** (six, `domain/checks/convection.py`, the sources' numbers and
Gelest's row written out again; every quote read on 2026-12-03): `onset`,
the lid's threshold, 1707.7618 against Reid and Harris's 1707.762 (Ghorai's
notes, archived; Wikipedia's 1708), half the source's last digit allowed;
`width`, the page's pair, 10.081 mm against 2.016 × 5 mm (Mukherjee and
Paul, after Chandrasekhar); `open`, 1100.6496 against 1100.65 (Wikipedia;
Ghorai); `settle`, the page's `τ₀`, 11.965 s, against Cross's formula with
`κ` and `Pr` from Gelest's table and Wikipedia's `κ = k/(ρ·c_p)`, 11.964 s;
`curve` (derived: the neutral curve's curvature is `ξ₀²` once the amplitude
equation is linearised about `k_c`), 0.1480 against 0.148; `root`, the
page's loop run at a second a step for 6000 s at `ε` = 0.1 and 0.4, the
amplitudes in the ratio 2 to 10⁻¹⁴ (Stuart–Landau's `|A|_max ∝ √(Re −
Re_cr)`; Mukherjee and Paul's Eq. (5)).

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth
series.

## The endless scale (`experiments.shepard`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #3). Twelve
keys, one octave as on a piano: each sounds a semitone higher than the one
before, and after the twelfth the first comes again and sounds higher too.
The question: which key plays the highest tone? Inspired by "Finde den
höchsten Ton" in the Technorama's Explorer (first floor, "Kopfwelten"):
keys pressed one after the other, "pro Taste werden sechs Töne – in
unterschiedlicher Höhe – gespielt", a scale that falls without end ("Wenn
die Tonleiter unendlich sinkt"), and the visitors asked whether they agree
on the highest. The same tones and the same question; the museum's runs
down, the page's both ways, and its six partials a key are the page's six.

**The model** (`domain/experiments/shepard.py`). Shepard tones (Shepard,
*JASA* 36, 2346, 1964): a key's tone is every octave of its note within an
envelope that never moves, `f = f_C0·2^(s/12 + n)` between the envelope's
edges, C0 at 16.35 Hz (A4 at 440 Hz), the step `s` 0 for C to 11 for B, any
real number while gliding (Risset's continuous version). Each partial's
intensity, as a share of the peak's, is a raised cosine of its distance from
the peak, `W = ½·(1 + cos(π·d/(w/2)))`, `d` in octaves, nothing beyond
`w/2`; its amplitude `√W`. The page's envelope peaks at C5, 523.25 Hz, and
spans six octaves, C2 to C8, so every key plays six partials, the museum's
number (Shepard's had ten, the widest the page allows). A step moves every
partial up by `2^(1/12)` under the fixed envelope; after twelve, every
partial stands where the next one up stood, and the spectrum is exactly the
first (in the engine, too: `φ`, where the note lies above the envelope's
bottom, is the same twelve steps on, to the bit). The intensities add up to
`w/2` at every step and between (the cosines of `w` points spaced evenly
round a turn add up to nothing). The spectrum's centre, the mean of the
partials' log frequencies weighted by intensity, strays from the peak by
`u/2 − sin(πu/w)/(2·sin(π/w))` octaves, `u = 2φ − 1`, at most where
`cos(πu/w) = (w/π)·sin(π/w)`. The ear: Shepard's listeners heard a pair the
shorter way round the circle of notes, the less surely the farther apart,
and half an octave apart as often up as down (Deutsch 2010, reporting
Shepard 1964); the engine has that rule (`direction`) and no more of
hearing, and the page reaches a pressed key the shorter way (`nearest_step`,
up at half a round). Closed forms; no time loop beyond the glide's clock.

**What checking found.** The plan's row and the task wrote the envelope as
"e.g. a Gaussian centred near 500 Hz"; Shepard's was a cosine curve (as
Wikipedia quotes him: "almost any smooth distribution … would have done as
well as the cosine curve actually employed"), Wikipedia gives a raised
cosine of the separation from a peak, and the ASA's demonstration 27 says
"cosinusoidally filtered", so the engine takes a raised cosine, peaked at
C5 (523.25 Hz, "near 500 Hz") so that the C key's weights come out 0, ¼,
¾, 1, ¾, ¼. Shepard's paper itself (paywalled) was not read: its ten
partials and the bell-shaped envelope are quoted from Deutsch's "The
paradox of pitch circularity" (*Acoustics Today*, 2010), its finding on
pairs and on the half-octave from the same, its prediction of a bistable
figure from Wikipedia. Whether Shepard's cosine shaped the amplitude, the
intensity or the level in decibels, no source read here says; the page
takes Wikipedia's "intensity". Wikipedia's example of the construction names
its peak "B4" but has F♯4 and F♯5 equally loud, which a raised cosine gives
only centred between them, at C5: the case `middle` takes it so and says
why.

**What it shows.** The C key: six Cs from 65.4 Hz to 2093 Hz, weighted 0,
¼, ¾, 1, ¾, ¼; the A key: 110 to 3520 Hz, loudest A4 at 440 Hz; the
envelope from 65.4 Hz to 4186 Hz. A step: ×1.0595. The intensities' sum: 3
at every step. The centre: at most 10.8 cents off C5 over a round (126 at
two octaves, 3.8 at ten), exactly on it at C and F♯, while every partial
climbs 1200 cents a round.

**The page.** Twelve keys drawn as a piano's octave (buttons, the sounding
one pressed); under them the spectrum, the partials as bars on a
log-frequency axis from 7.8 Hz to 32 kHz under the fixed, dashed envelope,
a triangle at its centre; beside it the twelve notes round a clock, C at the
top, the sounding one lit and a hand at the step. Buttons a semitone higher
and lower, the keys (reached the shorter way round), a glide up or down (an
octave in 16 s); a status line says how the ear takes the last step (higher,
lower, the same, or half an octave, either). **Sound**, off at first: one
sine per partial through `useGlidingTones` (its new `count`, one sine each,
each kept on its partial as it climbs, so a partial leaving at the top and
one entering at the bottom share a sine at no weight), amplitude `√W`, the
partials outside 20–4000 Hz silent, a volume slider, nothing stored. The
figures: semitones climbed, the spectrum's centre, the strongest partial.
**Held back** until a whole round has been climbed, up or down: the verdict
(no key is the highest; the spectrum after twelve steps is the first; the
centre's widest stray), how far climbed and that the key's spectrum is the
first time's, the widest stray and the intensities' sum. "Change the
envelope": its peak (250–1000 Hz) and width (2–10 octaves), with its edges,
the widest stray and the sum. The trick's drawing: every partial over 24
steps, its line fading in at the bottom and out at the top, the centre
dashed across them. The preview glides up without end, silent. Topics sound
and perception, no lesson (no differential equation). **No route**: the
defaults carry the envelope; the port (`simulate/shepard.ts`, with Python's
compensated `sum`, which a plain running sum misses at the centre's
near-zero cents) is held to the engine over six envelopes (the page's,
Wikipedia's two octaves, Shepard's ten, the lowest peak narrow, the highest
wide, a peak on no note) at sixteen steps, the envelope read at ten
frequencies, the notes, the ear's way between eight steps and the nearest
step of every key from six places.

**Left out, and said:** how loud a partial sounds to the ear, which is not
its intensity alone; the tritone paradox's dependence on the listener and
the note (Deutsch 1986); how sure an ear is of a step; the room; any
instrument's timbre.

**Checked by** `tests/unit/test_experiment_shepard.py`: the tuning (C0 at
16.35 Hz, A4 at 440 Hz) and the page's envelope (C5, six octaves, 65 Hz to
4186 Hz); the C and the A key's partials and weights, A4 the loudest; the
raised cosine and nothing beyond its edges, the bars on it; a step
×1.0595; twelve steps the first spectrum exactly, any twelve steps on the
same; the top partial fading and the bottom one growing; the sum 3, and
`w/2` for every width; the centre's widest stray 10.8, 126 and 3.8 cents,
against a scan; the centre on the peak at C and F♯; a moved peak keeping the
note; the figures; the ear's way round and the keys' nearest steps; the
nearest key while gliding; every refusal; and the six checks with the
figures their words state. `shepard-page.test.tsx`: the keys, the views and
the eleven equations, stepping up and down, the shorter way round, the held
answer after a round, Wikipedia's case's "Set it up", the preview.

**Its checks** (six, `domain/checks/shepard.py`): `octaves`, the A key's
neighbouring partials in the ratio 2, against Wikipedia's lead ("sine waves
separated by octaves") and Deutsch's "10 partials that were separated by
octaves"; `semitone`, every partial of C♯ over C's, `2^(1/12)` = 1.0595,
against the ASA demonstration's "shifted upward in steps corresponding to a
musical semitone (approx. 6%)" and Deutsch's figure 3; `cycle`, the twelfth
step's spectrum against the first, no difference, against Wikipedia's "The
thirteenth tone would then be the same as the first"; `weights`, C4's bar,
¾, against the raised cosine of its distance in semitones (12 of 36) and
Shepard's "almost any smooth distribution"; `middle`, Wikipedia's own
example, two partials round C5, F♯4 and F♯5 equally strong (½ each);
`half_octave` (derived: the source gives the listeners' judgements, the
case the centres), C's and F♯'s spectra centred on the peak alike, against
Deutsch's "ascending and descending judgments occurred equally often" and
Wikipedia's bistable figure. Every quote read on 2026-12-03: Wikipedia from
the article's source text, Deutsch from the *Acoustics Today* PDF (the
line-end hyphens joined), the ASA demonstration's description from its page
at Stanford's CCRMA.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth
series.

## Milk now or later? (`experiments.coffee`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md`). Two mugs of
coffee side by side, 200 g at 90 °C each, a thermometer in each, and a jug of
milk from the fridge at 5 °C; you will drink in ten minutes. The milk goes
into the left mug at once and into the right one just before drinking: which
is warmer then, and does it help to put the milk out on the table? A
classroom classic (George's exercise after Dudzic; Israel, Saltzman and Wagon
find it in "almost all differential equations texts"): the Technorama's list
of its exhibits has nothing on coffee, milk or cooling (2026-12-03; its
"Teetassen-Experiment" is Einstein's tea leaves), so the page names no
museum.

**The model** (`domain/experiments/coffee.py`). Newton's law of cooling for a
mug's contents as one body, `dT/dt = −k·(T − T_R)`, `k = hA/C` (Wikipedia:
`r = hA/C`, `τ = mc/(hA)`), solved in closed form, and Richmann's rule for the
pour, `T = (m₁c₁T₁ + m₂c₂T₂)/(m₁c₁ + m₂c₂)`. The mug's `hA` stays the same
with or without the milk, so the milk's heat capacity makes the mixture's `k`
smaller (the brief's "more liquid, smaller k"). The milk waits in the fridge
(as cold as it until poured), on the table (out with the coffee, warming
toward the room by the same law at a half-time the reader sets) or already as
warm as the room. The coffee is water (4184 J/(kg·K), Wikipedia), the milk
whole milk (3.77 kJ/(kg·K), Engineering ToolBox); `hA` = 0.5 W/K cools 200 g
of black coffee at 0.0359 a minute, the 0.036 of Kurzweg's measured curve for
black coffee in a cup (a figure's label; his cup's fill is not stated, so this
is a choice the docstring names, not a check). In heat: each mug ends with
what coffee and milk brought, less `hA·∫(T − T_R)dt`, plus what the milk took
up on the table. With milk from the fridge, milk at once always ends warmer
(both terms of the difference are positive: the hotter black coffee gives
off more, and the milk's cold poured at once has the wait to be made up);
milk on the table turns it only where `e^{−ln 2·t/t½}` can reach
`e^{−a} − C_K·θ_K·(e^{−a} − e^{−b})/(C_M·|θ_M|)` (`turning_half_s`, `a` and
`b` the mixture's and the black coffee's `k·t`). No time loop: every
temperature is a closed form at the page's clock.

**What it shows** (the exhibit's mugs, room 20 °C, ten minutes). Milk at once
74.4 °C as it goes in (a plain mean of the masses, 73.0); after ten minutes
60.6 °C against 57.2 °C for milk just before drinking, 3.4 °C warmer; the
black coffee at 68.9 °C before its milk. The black coffee gives off 17.6 kJ,
the milky one 14.1 kJ, 3.5 kJ apart. Of the 3.4 °C, 2.7 come from the mass
alone (about four fifths: milk at room temperature still loses by 2.7, where
the textbook's one `k` gives a tie and, for fridge milk, only 0.83) and 0.7
from the milk's cold. Rates 0.036 and 0.029 a minute, half-times 19.3 and
23.7 minutes. Milk on the table, half way to the room in 20 minutes (the
page's start, about the black coffee's 19.3), is at 9.4 °C after ten and its
mug ends at 58.0 °C, still 2.6 behind; no warming turns it at ten minutes,
since even room-warm milk loses. With a five-minute wait it turns below a
half-time of 165 s (2.75 minutes, some seven times as fast as the black
coffee cools); in a room at 30 °C, below 4.8 minutes.

**The page.** "Two mugs": the mugs drawn side by side with their
thermometers and steam, the jug between them reading the waiting milk;
a slider for when the right mug's milk goes in (0 to the wait, at the end
to start), a toggle for where the milk waits, the clock at 10×, 20× or a
minute a second, stopping at the wait; tiles for the time, both mugs, the
right mug's coffee before its milk and the milk. The verdict and a chart of
both temperatures over the wait, the pour marked, are held until the wait is
up (`held.tsx`) or the reader asks. "Change the coffee, the milk and the
room": the coffee (100–400 g), the milk (10–150 g), the room (10–30 °C), the
wait (2–30 min) and the milk's half-time on the table (1–60 min); both ends,
the gap, the mass's share, and the half-time that turns it or that none
does. "The trick" charts the heat each mug has given off, the black one
steeper. The preview pours at a minute a second and is pictured five minutes
in, the right mug still black. Topic "heat", lesson `first_order`. **No
route**: the mugs come with the defaults (`coffee`), everything else from the
port (`simulate/coffee.ts`), held to the engine on six cases (the exhibit's
with the milk in each place, a short wait with fast milk where later wins, a
long wait in a warm room with much milk, a little coffee in a cold room in a
fast mug), each poured at once, at a third and at the end, read at eight
times.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth
series.

**Left out, and said:** evaporation and radiation, which make hot coffee lose
more than its excess says (for hot coffee evaporation is the largest loss,
Israel et al.); they do not turn the answer, as Israel, Saltzman and Wagon
proved for every law whose loss per degree grows with the temperature, with
one law for coffee and mixture; the water evaporation takes; the milk raising
the level and wetting more wall (a larger `hA` with the milk, so a little less
of the mass's share); the mug's own warmth; stirring, at once here.

**Checked by** `tests/unit/test_experiment_coffee.py`: the closed forms
against the mug's and the milk's differential equations stepped by the tests'
own Runge–Kutta (`tests/unit/ode.py`), the end, the heat given off and taken
up to 10⁻⁹ °C and 10⁻⁶ J; the heat budget at every pour and time; Richmann
losing no heat; fridge milk always warmer the sooner over a grid of amounts,
rooms and waits; the room-warm milk's gap the mass's share, and the one-`k`
textbook's tie and 0.83; the turning half-time ending both mugs equal, faster
milk winning later and slower not; every figure above; the refusals; the six
check cases and every number their words give.

**The check cases** (`domain/checks/coffee.py`), the sources read on
2026-12-03: `black`, the black coffee after 600 s, against Wikipedia's
"Newton's law of cooling" (§Standard formulation, `T(t) = T_env + (T(0) −
T_env)e^{−rt}`, and the lumped section's `τ = mc/(hA)`) with Wikipedia's water
4184; `mix`, against Richmann's rule (German Wikipedia, §Allgemeine
Formulierung) with Engineering ToolBox's whole milk 3.77; `now` and `later`
(derived: George's two formulas mix by volume with one `k`; the step mixes by
heat capacity and gives each body its own `k`); `room` (derived), milk at room
temperature, 2.72 °C, against George's "no effect at all" for one `k` and
Israel et al.'s "the addition of milk changes the mass"; `turn` (derived), the
milk's half-time that ties the mugs after five minutes, 165 s, by 200
halvings of the hand's own temperatures against the engine's closed form,
with George's "delaying its addition cools the coffee down faster" and Israel
et al.'s milk that "simply sat beside the coffee". George and Israel et al.
read from their PDFs (George's formulas from the rendered page, the text
layer garbles them). What checking found against the brief: "evaporation and
radiation favour milk now even more" is not what the source says (Israel et
al. prove the verdict holds for them, not that the gap grows), so the page
says they do not turn it; "only milk on the table can turn the answer" holds
in this model only for fast-warming milk and short waits, not at the
exhibit's ten minutes, where the mass alone keeps milk now ahead; the brief's
"crossover time for milk left out" is the milk's half-time on the table at
which both mugs end equal, which at ten minutes does not exist, so the case
takes a five-minute wait. Kurzweg's 0.036 a minute is a figure's label, not
in his text layer, and his conclusion (that the time of the cream does not
matter) is not the page's; he is named for the rate only, in the docstring
and "How it is computed", not in a check.

## Current from the Earth's field (`experiments.inductor`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #10). A large
coil of many turns on an axle with a crank, wired to a meter with its zero in
the middle; turned, the needle swings to and fro, and there is no magnet but
the Earth. Inspired by "Der Dreh mit der Spule" at the Technorama, whose
description has exactly this: a coil turned in the Earth's field makes a
current, and how much depends on where the axle points against the field
("Die erzeugte Stromstärke hängt von der Position der Drehachse im Vergleich
zum Erdmagnetfeld ab"). Its build (size, turns, meter) is not published.

**The model** (`domain/experiments/inductor.py`). Faraday for a turning coil:
with the axle along `û` (north, east, down: an azimuth and a dip), `â` the
level across it and `b̂ = û × â`, the coil's normal `cos θ·â + sin θ·b̂`, the
flux `N·A·(B_a cos θ + B_b sin θ)` and the voltage
`U = N·A·θ̇·(B_a sin θ − B_b cos θ)` for any angle the hand gives, peaking at
`N·A·B⊥·ω`, `B⊥ = √(B_a² + B_b²)`, the field's part across the axle. The
field at Winterthur (47.50 °N, 8.72 °E, 0.44 km) for 2026-12-03 by the World
Magnetic Model 2025, as the British Geological Survey's calculator gives it
(read 2026-12-03): 21 464 nT north, 1390 east, 43 412 down; 48.4 µT, dipping
63.6°, 3.7° east of north. The current `U/R` through the coil's wire (copper,
1.68·10⁻⁸ Ω·m) and the meter. The meter's needle a damped pendulum on a
spring, `s̈ + 2ζω_n·ṡ + ω_n²·s = ω_n²·I/I_fs`, stepped by classical
Runge–Kutta at most 1 ms a step, the crank moving evenly through each step;
its steady swing `(I₀/I_fs)/√((1 − r²)² + (2ζr)²)`, widest at the needle's own
rate. The field's brake, `(μ × B)·û` with `μ = N·I·A·n̂`, computed apart, takes
exactly the wire's heat. Assumed build: 300 turns of 1 mm copper wire on a
ring 1.0 m across (236 m² of turns, 20.2 Ω), a meter of ±1 mA and 40 Ω whose
needle, undamped, would swing once a second, damped at 0.7 of critical.

**What it shows.** An upright axle cuts the level 21.5 µT, a north–south axle
the 43.4 µT down (and the 1.4 µT east), an east–west axle 48.4 µT, 99.96 % of
the field: at one turn a second 31.8, 64.3 and 71.7 mV, 1.19 mA east–west. The
page's question ("about which axle does the coil give the most current?") is
answered once the reader has tried all three. The needle swings 85 % of its
range east–west at a turn a second, a quarter period behind the current (38 %
upright, 76 % north–south); half and twice that rate swing alike, 58 %, four
turns a second only 30 % at four times the voltage. An axle along the field
(3.7° east of north, dipping 63.6°) gives nothing, the earth inductor's way of
measuring the dip; in that plane the axle cuts `B·|sin(δ − I)|`, all 48.4 µT
with its north end raised 26.4°. The brake on the crank is at most
13.6 µN·m, 43 µW on average.

**The page.** "Turn the crank": the axle as four presets and two sliders
(direction 0–180°, tilt −90–90°), the speed (0–4 turns a second), the crank
seen from its end to drag round (the speed it is let go at is kept; the arrow
keys change the speed a quarter turn a second a press, a whole one with
Shift), the
coil over a compass rose seen from the south-west with the field, its part
across the axle and the part along it, the meter, and a scope of the last
four seconds' voltage. "Change the coil and the meter": turns (50–1000),
diameter (0.3–2 m), the needle's own period (0.2–3 s), the swing and the peak
voltage over the crank's speed. The trick: the peak voltage at a turn a second
against the axle's tilt in the compass's plane. Topic electricity, no lesson.
**No route**: the port (`simulate/inductor.ts`) is held to the engine over
three builds, five axles (the one along the field held below 10⁻¹⁹ T on both
sides instead, its 10⁻²¹ T being the rounding's), six speeds, single frames as
a hand gives them and four steady runs, replayed frame by frame.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth series.

**Left out, and said:** the coil's own inductance, 0.24 H (the turns as one
bundle, the loop formula), which at a turn a second would delay the current
by 1.4°; the voltage the meter's own coil makes as its needle swings; the
bearings' friction; the field's daily ripples and iron nearby.

**Checked by** `tests/unit/test_experiment_inductor.py`: the field and its
parts, the build, the frame, each axle's part and peak voltage, the voltage as
the flux's change at any angle and rate, the generator's sine, the needle's
swing, lag and best rate, the stepped needle settling on the steady swing,
a hand's frames as a steady turn's, the brake against the heat, the
inductance left out, the dip, the refusals and every figure the German page
states; `inductor-page.test.tsx` the upright start, the three axles and the
held answer, the axle along the field, an axle of one's own, the crank from
the keyboard, the needle's period and a check's "Set it up".

**Its checks** (five, `domain/checks/inductor.py`): `peak`, the upright axle's
peak voltage at a turn a second (a golden-section search on the page's
voltage) against `N·A·H·ω` with the calculator's 21 509 nT, 31.84 mV,
1.8·10⁻⁶ off (the page's three parts rounded to a nanotesla), quoting OpenStax
UP2 §13.6 (Eqs. 13.16, 13.18), the BGS calculator's answer and Wikipedia
"World Magnetic Model"; `east_west` (derived), `√(X² + Z²)`, 71.70 mV,
quoting OpenStax, Wikipedia "Earth's magnetic field" (X, Y, Z) and the
calculator; `dip`, where the voltage changes sign as the axle tilts in the
compass's plane, 63.6434° against the calculator's 63.644°, quoting the
earth inductor in Wikipedia's "Inklination (Magnetismus)"; `needle` (derived),
the stepped needle after 20 s against the driven oscillator's amplitude,
85.12 %, 2·10⁻¹¹ off, quoting Wikipedia "Harmonic oscillator", "Galvanometer"
and the copper row of "Electrical resistivity and conductivity"; `energy`
(derived), the hand's work against the brake over ten turns at two a second
against `U₀²/(2R)·5 s`, 0.854 mJ, quoting OpenStax UP2 §11.5 (μ = NIA n̂,
τ = μ × B) and §13.6 (back emf, Lenz). Every quote fetched on 2026-12-03 (the
OpenStax pages in their HTML, the Wikipedia pages as wikitext, the calculator
as JSON). The brief's NOAA calculator needs a key for its web service; the
BGS's, which computes the same World Magnetic Model (the two built it
together), answers openly. The brief's "total ≈ 48 µT, inclination ≈ 63°"
holds (48.45 µT, 63.64°).

## The hyperbolic slot (`experiments.slot`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #15). A
straight rod fixed slanted on an upright axle; as the axle turns, the rod
passes through a curved slot in an acrylic pane, standing in a plane with the
axle, without touching it. Inspired by "Hyperbelschlitz" at the Technorama
(Mathemagie), whose description shows exactly this: "Gerader Stab geht durch
gebogenen Schlitz", the rod moving through the curve in the red Plexiglas
without contact, the surface it sweeps a hyperboloid round the upright axle,
and "Der Schnitt durch die räumliche Bewegung zeigt eine Hyperbel". Its sizes
are not published.

**The model** (`domain/experiments/slot.py`). The rod's axis passes the axle
at the least distance `a` (the waist, at height 0), slanted by `φ`; turned by
`θ`, its point `t` along it stands at
`(a·cos θ − t·sin φ·sin θ, a·sin θ + t·sin φ·cos θ, t·cos φ)`, at
`ρ² = a² + z²·tan²φ` from the axle whatever the turn: the hyperboloid of one
sheet `(x² + y²)/a² − z²/c² = 1`, `c = a/tan φ` (Wren's theorem; at turn 0
the rod is Wikipedia's ruling `(a, 0, 0) + t·(0, a, c)`). The pane, the
half-plane `y = 0, x > 0`, cuts it in one branch of `x²/a² − z²/c² = 1`; the
rod's axis meets it at `(a/cos θ, −c·tan θ)` while `cos θ > 0`, sliding down
as the axle turns. The asymptotes `x = ±z·tan φ` are as slanted as the rod,
which lies on one, seen front-on, a quarter turn from the waist, parallel to
the pane; the bend at the waist is `c²/a`. The rod, a cylinder of radius `r`,
cuts the pane's plane in an ellipse of semi-axes `r` and `r/(sin φ·cos θ)`.
What it sweeps of the pane is the band within `r` of the hyperbola (a point of
the pane lies nearest the hyperboloid in its own plane), its edges the
hyperbola's parallel curves; the slot is that band cut 2 mm wider each side
(`PLAY_M`). Each section reaches both edges of the band and no further, its
envelope, so the rod has the play to spare at every turn. The engine refuses a
rod whose `r` and play reach the bend at the waist (the parallel curve would
get a cusp), whose slot would reach the pane's edge by the axle (2 cm out) or
leave the pane by its far edge (50 cm out): the slot always runs from the
pane's top edge to its bottom one (±25 cm). **The wrong slot** is the
circular arc through the waist's point and the hyperbola's at the pane's top
and bottom edges, as wide. A circle and a conic meet at most four times, two
of them in the tangency at the waist, so between the waist and the edges the
arc runs nearer the axle all the way, and bends less at the waist. **The
room**: 360 points round the section, each one's distance from the slot's
middle (Newton's method on the hyperbola from the point at the same height,
stopping at a step under 10⁻¹², at most 12 steps; a subtraction for the
circle), the farthest of them on the pane against the slot's half-width.
**The tightest** over the rod's way: 91 turns from the waist to the edge (the
way up is the mirror, point for point) and 40 golden-section steps; the turn
is reported to the scan's step, since a flat bottom leaves where it lies to
the rounding (the port and the engine put it 10⁻⁸ apart). No time loop, no
differential equation: the page's frame loop turns the axle once in 12 s.

**What it shows** (the page's rod: 10 cm from the axle, 40°, 2 cm thick).
`c` = 11.92 cm; the slot 23.2 cm out at the pane's top and bottom edges, bent
14.2 cm round at the waist, its asymptotes 40° from the axle; the rod passes
the pane over 129° of a turn (±64.5°); its section at the waist 2.0 cm
across and 3.1 cm along; the slot 2.4 cm wide, the rod with 2.0 mm to spare
at every turn. The arc through the same three points, 30.2 cm round about a
centre 40.2 cm out, would have the rod cut 16.1 mm into the pane 15.8 cm
above and below the waist. A steep thin rod (15 cm, 15°, 5 mm) slips through
the arc too, with 1.8 mm to spare (its arc 219.6 cm round); a flat thick one
(5 cm, 55°, 3 cm) would cut more than 8 cm in.

**The page.** "The rod and the slot": two views side by side (one above the
other on a phone). From above at a slant (the camera 50° round the axle and
20° up): the axle, the rod held by arms at ±32 cm, its positions every 15°
(the hyperboloid's lines) and the circles at the waist and the rod's ends
faint, the pane with the slot cut out, the rod drawn behind or in front of it
as its parts lie. Front-on: the pane, the rod seen through the slot and in
front of the pane, its section where its axis passes the pane, and, with
"Guide lines", the slot's middle and the asymptotes dashed. The axle turns by
itself (once in 12 s, or a quarter as fast) or by hand: the rod dragged
sideways in the slanted view, or slid along the slot front-on (the pointer's
height sets the turn, `θ = −atan(z/c)`), both with `holdTouch`. The slot is
chosen above the views, the hyperbola or the circular arc; in the arc the
section's points past the edge are red and the ellipse filled red, and once
the answer is out the two tightest places are dashed. Held until the axle has
turned half a turn, or the reader asks: the verdict (2.0 mm to spare; stuck,
16.1 mm in at 15.8 cm; or through the arc too) and the room tile. Figures:
the turn, the height in the slot, the distance there, the room. "Change the
rod": distance 5–15 cm, slant 15–55°, thickness 0.5–3 cm (every rod these
make keeps its slot inside the pane without a fold, the bend at the waist at
least 2.45 cm against at most 1.7 cm), with `c`, the slot at the edge, the
bend, the turn through the pane, the width, the arc's radius and its room.
"The trick": the rod's points at different distances from the axle, the
hyperbola, the band, a chart of the room over the turn in both slots, and the
arc. The figures and the chart are worked out for the rod the sliders have
settled on (`useDeferredValue`): a rod's figures take some 60 ms in the port.
A "geometry" exhibit, no lesson. **No route**: the port (`simulate/slot.ts`)
is held to the engine over five rods (the page's, steep and thin, flat and
thick, and two beyond the sliders), eleven turns each (behind the axle,
parallel to the pane, through it and past its edge): the axis along the rod,
the crossing, the section and its outline, the room in both slots; thirty
points about the slot against both middles, both slots' edges, and the
figures.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth series.

**Left out, and said:** everything but the geometry: no forces, the turn the
hand's; the pane is thin (off the axle's plane the hyperboloid's sections are
other hyperbolas, so a thick pane needs a wider slot); the rod straight,
round and long enough to reach past the pane; how it is held and how the
pane's two parts, which the slot separates, are held.

**Checked by** `tests/unit/test_experiment_slot.py`: every figure above; the
rod's axis on the hyperboloid at every turn and along it, and its slant; the
crossing on the hyperbola, the rod's own point there, sliding down, none
behind the axle; the slot's line far down and the rod on the asymptotes a
quarter turn either side of the waist; the section's points at `r` from the
rod's axis; Newton's nearest point against 20,001 of the curve's; the edges
at the half-width, on either side; the arc through its three points, bending
less and running inside; the room the play at every turn, and the section's
farthest point, by 7200 points, the rod's radius; the arc's tightest pinned
between its neighbours, and mirrored; the steep rod through the arc; the
refusals; and the five checks with every figure their words state.
`slot-page.test.tsx`: the trick's figures and eleven legends, the held
verdict, the arc's, the rod dragged and slid, a check's "Set it up", the steep
rod and a flatter one.

**Its checks** (five, `domain/checks/slot.py`, all derived), the quotes
fetched on 2026-12-03 from Wikipedia's raw wikitext: `ruled`, the rod's point
at the pane's top edge's height over 360 turns, 23.24 cm, against
`a·√(1 + z²/c²)` with `c = a/tan φ` read off the ruling ("Hyperboloid", §Lines
on the surface, Wren's theorem, and its lead); `section`, the crossing at
45°, 14.14 cm, `√2·a` at `z = −c` (§Parametric representations, and the
lead); `asymptote`, the direction to the crossing at 89.99°, 682.8 m down,
40° from the axle, 1.1·10⁻⁸ off ("Hyperbola", §Asymptotes; "Hyperboloid", the
asymptotic cone); `bend`, the circle through the crossings at −0.1°, 0° and
0.1°, 14.20 cm against `c²/a`, 1.3·10⁻⁶ off ("Hyperbola", §Semi-latus rectum,
"the radius of curvature at the vertices"); `waist`, the sections at 4001
turns within ±20° cut by the waist's level line, from 9 to 11 cm, against
`r` = 1.00 cm ("Parallel curve", lead and §Geometric properties, the
Minkowski sum). The brief's references held as written; the asymptotes'
slope is `a/c = tan φ`, read off Wikipedia's ruling.

## The whispering dishes (`experiments.whisper`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #4). Two dishes
1.6 m across face each other 40 m apart in the open, a ring marking each
one's focus in front of its middle. A whisper with the mouth at one ring is
understood by an ear at the other; a few centimetres off the ring, far more
quietly. Inspired by "Flüsterstrecke" at the Technorama (outdoors, "Technorama
Draussen"), whose description shows the same thing: two satellite dishes, the
other person forty metres away, a dish gathering sound into the focus in
front of its middle and sending sound from the focus out parallel towards the
other. The page takes its 40 m; the dishes' size is not published, so 1.6 m
and 32 cm deep are the page's own. The brief's "some 15 m across a hall" gave
way to the museum's 40 m in the open.

**The model** (`domain/experiments/whisper.py`). *The rays*, in a section
through the axis: each dish `x = y²/(4f)` from its vertex, `f = D²/(16s)`
(0.5 m), the foci `d` apart (mouth to ear). A ray from the mouth goes straight
until it meets a dish within its rim (a quadratic, solved in the form that
keeps its small root), is reflected about the normal, `u′ = u − 2(u·n)n`, and
ends on the far dish, heading for the ear, or where it passes the far dish
(drawn on to its vertex plane, or a diameter out). A fan of 241 rays evenly
over the angles into the near dish, through its vertex; the share that comes
off the far dish, and their image (least squares over their lines, as the
floating image's). *The waves*: each dish gains `G = e·(πD/λ)²` over an ear in
the open (the parabolic antenna's, `e = 0.55`, the low end of the typical
0.55–0.70), `λ = c/ν` at 343 m/s; the dishes lift the level by Friis's
`G_t·G_r`; up to `A/λ = πD²/(4λ)` the beam stays as wide as the dish and the
ear gets at most `e²` of the mouth's sound, so the lift is capped at
`(e·4πd/λ)²` (the two meet exactly at `A/λ`); either dish is no worse than
none (`max(1, G)`), so where the formula falls below one (a long wave) the
dish does nothing. *The aim*: with the mouth off the focus the near dish's
gain is `η·G`, `η = |Σ w·e^{ikΔ}|²/(Σ w)²` over its opening, evenly lit (32
rings by 32 spokes over half a turn, the mouth lying in the section),
`Δ = |MQ| − x_Q − 2f`, nought for every point at the focus. Open air:
`L₁ − 20·log₁₀(d/1 m)`. The sounds: a whisper at 4 kHz and 30 dB at 1 m,
speech at 500 Hz and a hum at 100 Hz, both 55 dB (a conversation's 40–60 dB).
No time loop.

*Ideal and realistic* (added 2026-12-03, Marcel: "Gute Idee"). The above is
the ideal: an antenna's aperture efficiency, the ear a point at the far focus,
lossless air. The realistic estimate (`real_lift`, the figures' `real_*`)
takes three named losses from it. *A point, not a feed*: mouth and ear are
taken as points sending or hearing alike to every side; such a feed fills a
paraboloid with `e_P = ln²(1 + U)/U`, `U = (D/(4f))²` — the share of the
sphere the dish takes, `U/(1 + U)`, times the taper of an aperture lit as
`cos²(θ/2) = 1/(1 + u)`, `(1 + U)·ln²(1 + U)/U²` (the factors Wikipedia's
"Parabolic antenna" names as feed spillover and illumination taper, computed
here for a point source) — 0.38 for the page's dish, `ln²2` = 0.48 for the
deepest the bounds allow; both dishes take `e_P` instead of `e`, and the near
beam's cap too. *The ear 2 cm off the focus* (assumed: the head holds the
ear's opening there only roughly, and the dishes are aimed only roughly),
costed through the aim's sum at the far dish (reciprocity: 2 cm off at the
ear costs what 2 cm off at the mouth costs). *The air* by ISO 9613-1 (the
formula as Sengpiel writes it out, held in the tests to the standard's own
table 1 at 5 and 10 °C), on an assumed day of 20 °C, 50 % humidity, sea
level: 0.030 dB a metre at 4 kHz; it takes from the open air's level as from
the dishes'. Either dish still no worse than none. Left out of the realistic
estimate too: the head's shadow beyond keeping the ear off the focus, a real
mouth's forward bias, the dishes' surface errors (Ruze), the ground.

**What it shows** (the page's dishes, the mouth at the focus). One dish gains
1890 times (32.8 dB) for the whisper (8.6 cm waves), 29.5 (14.7 dB) for
speech, 1.18 (0.7 dB) for the hum (3.43 m, longer than the dish is wide); 64
times as much for eight times the pitch, four times (6 dB) for twice the
width. At 40 m the whisper arrives at 63.5 dB with the dishes and −2.0 dB
without, under the threshold of hearing; speech at 52.4 dB against 23.0 dB,
the hum at 24.4 dB against 23.0 dB: the whisper, 25 dB quieter at the mouth,
39 dB louder than the hum. Friis's formula holds from `2D²/λ`, 59.7 m for the
whisper and 7.5 m for speech; the whisper's beam stays dish-wide to 23.4 m,
and nearer than that it arrives at 68.1 dB however near; at 80 m 57.5 dB,
6 dB for every doubling with the dishes as without. The whisper's spot is
about a wavelength wide: `η` halves 1.9 cm beside the focus and is almost
nothing 4.3 cm out (−33 dB); speech halves at 15.5 cm, the hum loses 0.3 dB at
25 cm. 1 cm aside half the rays miss the far dish, yet the whisper loses only
0.8 dB (the waves spread); from 12.5 cm none reach it. 25 cm aside the whisper
still arrives at 38.9 dB: the far dish gathers what comes through the air.
Realistically the whisper at 40 m arrives at 55.8 dB, 7.6 dB short of the
ideal: the point instead of the antenna costs 3.2 dB (both dishes), the ear
2 cm off 3.3 dB, the air 1.2 dB; without the dishes −3.2 dB. Speech
realistically 49.0 dB, the hum 22.9 dB, as without the dishes (realistically
they do nothing for it); the answer stands, the whisper 33 dB louder than the
hum and, realistically, louder than the hum even ideally. Nearer than the
beam spreads, realistically some 61 dB; 2 cm aside 52.5 dB. A dish 1 m across
of the page's shape realistically gains 14.9 dB at 1 kHz, 20.3 at 2 kHz, 23.8
at 4 kHz and 10.4 at 8 kHz (the ear's 2 cm telling).

**The page.** The two dishes in section, each panel at true scale, the 40 m
between them shortened (a gap of fixed width, its length written in it): the
rays from the mouth, coloured where the far dish sends them to the ear, grey
where they miss; a pale band, the beam's half-power width `λ/D` (Wikipedia's
"Parabolic antenna", uniformly lit), drawn from the near rim along the beam's
tilt (the rays' average way after the near dish) — drawn, not computed; the
foci as dashed rings, the ear at the far one. The mouth is dragged
(`holdTouch`) or moved by the arrow keys (up and down aside, left and right
along), or set by two sliders, within half the focal length (and half the
radius) of the focus. A toggle for whisper, speech and hum, the distance
(5–100 m), a switch to take the dishes away; a level meter at the far ear,
realistic and ideal, with and without the dishes, from the threshold of
hearing to 80 dB; a status line, and the figures: the four levels, the aim's
loss, the rays that reach the far dish, and what the realistic estimate takes
off (the point's efficiency against `e`, the ear's 2 cm, the air). **Sound**,
off at first: one sine at the sound's pitch through `useGlidingTones`
(`doppler-sound.ts`), as loud as the realistic level at the far ear (70 dB
full, a tenth of the swing for every 20 dB less, nothing below 0 dB), a
volume slider, nothing stored. The answer (the whisper arrives louder, given
realistic and ideal) is held until the hum has been heard after the whisper
with the dishes standing. "Change the dishes": diameter, depth (a sixteenth to
a quarter of the width), efficiency (the ideal's), with the focal length, the
whisper's ideal gain, `e_P`, the far dish's realistic gain, `A/λ` and
`2D²/λ`. "The trick" charts the lift over the pitch, 50 Hz–10 kHz, at the
distance set, realistic and ideal, with Friis's formula alone dashed and the
three sounds marked on the realistic line, and the realistic level at the far
ear as the mouth moves aside, for each sound, the whisper's ideal dashed. The
preview sways the
mouth 6 cm either side over 8 s. Topics "sound" and "geometry", no lesson
(closed forms and a sum). **No route**: the defaults carry the dishes
(`whisper` in `/experiments/defaults`), the port (`simulate/whisper.ts`) the
rest, held to the engine on five builds (the page's at 40 m and at 10 m, the
smallest and flattest far off where the hum's gain falls below one, the
largest and deepest close, a flat one at 100 m) with eight mouths each, every
figure for the three sounds, the aim and both lifts at seven pitches, `e_P`,
the far dish's realistic gain and the air at those pitches, ISO 9613-1 on four
other days, a fan of nine rays, the image of 241 and the beam of 41.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth series.

**Left out, and said** (in the realistic estimate too): the ground and every
other echo; the head's shadow beyond keeping the ear off the focus; the
dishes' shape errors; that a mouth sends more forward than aside; speech as
one tone (a whisper is a hiss over several kilohertz); the opening evenly lit
in the aim's sum; the ripples of the level near a dish, smoothed into the cap;
how loud a level sounds, which depends on the pitch. The page says the ear's
2 cm and the weather are assumptions, and that even the realistic figure is
more likely high than low at the whisper's pitch. Not on the page: the
drawing's beam band is a sketch, and the ray picture's 50 % lost at 1 cm is
the geometric limit the waves do not keep.

**Checked by** `tests/unit/test_experiment_whisper.py`: the dishes, their focus
50 cm out and 18 cm before the rim, the reach; the sounds and their
wavelengths; every gain, level, lift and distance above; the cap meeting
Friis's level at `A/λ` and holding the whisper at 68.1 dB from 5 to 23 m; the
6 dB per doubling with and without; the half-power offsets and the null by
bisection and search; the aim one at the focus at every pitch, the same either
side, and within 0.15 dB of a sum on 128 rings and spokes; the far dish's
floor; the rays from the focus parallel between the dishes and meeting at the
far focus to 10⁻¹², a mouth beside the focus imaged on the other side; every
reflection's point against bisection and its angles against a normal by a
difference quotient; the rays that miss; the beam's tilt; the floor where the
gain falls below one; `e_P` against its two factors integrated apart, and
`ln²2` for the deepest dish; the air's absorption against ISO 9613-1's table 1
at 5 and 10 °C over all eleven humidities (the "4000 Hz" row at the exact
midband 3981 Hz), 0.030 dB/m on the page's day; every realistic figure above,
its losses adding up to the gap, the 1 m dish's gains; the refusals; the six
checks and every number their words give.

**Its checks** (six, `domain/checks/whisper.py`), the quotes fetched on
2026-12-03 from Wikipedia's raw wikitext: `parallel`, a ray from the focus 40°
off the way to the vertex meets the near dish 36 cm out and leaves parallel
to the axis, to rounding ("Parabolic reflector", lead and §Theory); `focus`, a
ray parallel to the axis 48 cm out crosses it after the far dish 0.5 m in
front of its vertex, against `F = R²/(4D)` from "4FD = R²" (§Theory);
`gain`, 32.76 dB at 4 kHz against `G = (πd/λ)²·e_A` ("Parabolic antenna",
§Gain); `level` (derived), speech at 40 m lifted 29.41 dB, against Friis's
formula twice, with the dishes and with `G = 1` ("Friis transmission
equation", §Friis' original formula for the far-field condition `d ≥ 2a²/λ`
and §Contemporary formula); `open_air`, the whisper without dishes,
realistically, 6.61 dB quieter at 40 m than at 20 m, against 6.02 dB
("Inverse-square law", §Sound in a gas) and ISO 9613-1's 0.59 dB over the
20 m between, written out by hand from Sengpiel's transcription
(sengpielaudio.com, "Formula for calculating the damping of air", fetched
2026-12-03; the standard itself is paywalled, its preview at
cdn.standards.iteh.ai gives the formula, garbled in the text layer, and table
1 for −20 to 15 °C, which the tests use); `practice` (derived), the realistic
gain of a 1 m dish of the page's shape at 1 kHz, 14.9 dB, against "about
15 dB" for a one-metre parabolic microphone dish above 1 kHz (Wikipedia,
"Parabolic microphone", after Rumsey and McCormick, *Sound and Recording*,
6th ed. 2009, p. 60), allowed a tenth. No measurement of whispering dishes
themselves was found (searched 2026-12-03: science centres' pages, acoustics
papers; Wahlström, "The parabolic reflector as an acoustical amplifier",
*JAES* 33 (1985), measures reflectors but is paywalled); the textbook's rule
is the nearest number, and above 1 kHz the page's realistic gain rises past
it (23.8 dB at 4 kHz), which the case's words say: practical dishes may fall
shorter still. The brief's references, written from memory: `f = D²/(16s)` held (the chord
formula, here as "Parabolic reflector"'s `4FD = R²`); `G = e·(πD/λ)²` held,
with `e` 0.55–0.70; "nothing for λ ≳ D" did not: the formula reaches one only
at `λ = πD√e`, some 2.3 D, so the hum, at 2.1 D, still gains 0.7 dB a dish,
and the engine floors the gain at one rather than cutting it at `D`; the
level difference is Friis's `G·G` only from `2D²/λ` — 59.7 m for the whisper,
beyond the exhibit's 40 m — so the level case uses speech, and the near beam
is capped (the model's own step, not a source's); the open air's
`20·log₁₀(r)` held.

## The water rocket (`experiments.rocket`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #12). An empty
1.5-litre PET bottle with fins and a nose, upside down on a launcher; some
water in through the neck, a bicycle pump to 4 bar over the outside
pressure, a pull on the release: the water shoots out and the rocket climbs
tens of metres. A classroom classic: the Technorama's list of its exhibits
(517 entries) has no rocket, no recoil and no compressed-air launcher
(2026-12-03; its "Fallendes Wasser" shows momentum with falling water), so
the page carries no museum line.

**The model** (`domain/experiments/rocket.py`), three phases, each a system
of ODEs stepped by classical Runge–Kutta (0.1 ms while it pushes, 5 ms
after), a phase's end placed within its step by halving the step 60 times.
- **The water.** Bernoulli's jet `u = √(2(p − p_a)/ρ)` (Finney's Eq. 2,
  Fischer et al.'s Eq. 7), the air expanding as `p·Vⁿ` constant (`n` = 1.4,
  dry air, adiabatic; a slider down to 1, isothermal, Finney's choice),
  thrust `ρAu² = 2A(p − p_a)`, `dV/dt = A·u`, the rocket's mass the empty
  rocket, the air and the water left, gravity and drag `½ρ_air·C_d·A_R·v|v|`.
  Until the thrust beats the weight the rocket stands on the launcher. The
  phase ends when the water is out or when the air has expanded to the
  outside pressure first, past `1 − (p_a/p₀)^{1/n}` (68 % at 4 bar), the rest
  carried up as ballast.
- **The air pulse.** The air left in the bottle rushes out, expanding with
  the same `n` in the bottle: choked at the neck's speed of sound above 1.893
  times the outside pressure (`ṁ = Aρ*c*`, thrust `ṁc* + (p* − p_a)A`), below
  it expanded to the outside pressure at the gas form of Bernoulli's speed.
  `pulse=False` leaves it out (the air leaves as the water runs out, pushing
  nothing), as Finney and Prusa do; the chart draws both.
- **The coast**, up and back down, gravity and the same drag both ways.
- **Tsiolkovsky** (`ideal_dv_m_s`): the water phase's own steps with `g` and
  the drag set to naught, `Δv = ∫ u·dm/m`; the first jet's `u₀·ln(m₀/m₁)`
  bounds it from above, the last jet's from below (`tsiolkovsky_m_s`).
- **The build, assumed:** 1.5 l, the neck's own opening of 22 mm, 100 g empty, 9 cm across, `C_d` = 0.5 (Fischer et al.
  measured 0.5 to 0.6 in a wind tunnel for their bottle rocket and estimate
  0.57), 101 325 Pa outside, the air pumped in at 20 °C.

**What it shows** (half full, 4 bar). The jet leaves at 28.3 m/s, 304 N of
thrust, 346 m/s² at launch (35 g). The water is out after 0.105 s at
35.2 m/s, only 1.7 m up; the air pulse pushes 16 ms more and adds 2.3 m/s;
the rocket climbs to 37.3 m in 2.5 s and lands after 5.6 s at 19.9 m/s;
34.2 m without the pulse. Without gravity and drag the water alone gives
36.6 m/s, between Tsiolkovsky with the first jet (59.4) and the last (28.0);
gravity and drag take 1.4 m/s in the tenth of a second. The water alone
pushes most at 38 %, 38.8 m/s. The highest flight at 4 bar is at 28 % water,
43.8 m (38 % and 36.4 m without the pulse); a third climbs 43.4 m, within
1 % of the best. Empty, the air alone lifts it 13.6 m; 80 % full, 3.1 m; 90 %,
0.5 m.

**The page.** "Fill, pump, launch": the bottle up close, upside down, its
water level, the jet while water leaves and a puff while air does, the
launcher while it stands there, and beside it the flight on a scale of 1, 2,
5 × 10ⁿ m above the best climb the bottle allows, the highest point dashed;
sliders for the water (0–95 %) and the pressure (0.5–8 bar), "Launch", "Back
on the launcher", Run/Pause, real time or 1/10 or 1/20; tiles for the time,
height, speed, highest point, water on board, pressure in the bottle. The
chart of the highest point against the fill, with the pulse and without, the
best fill marked and "your fill", is held until the first landing
(`held.tsx`) or the reader asks. "Change the rocket": the bottle (0.5–2 l),
the neck (4 mm to a third of the bottle), the empty weight (20–300 g), the
diameter (6–12 cm), `C_d` (0–1.2) and `n` (1–1.4), with the build's figures
and a line when the bottle is too full to empty. "The trick" charts the push
of the water alone against the fill with Tsiolkovsky's two bounds and the
68 % line. Topics "momentum" and "flow", lesson `numerics`. **No route**:
the build comes with the defaults (`rocket`), the rest from the port
(`simulate/rocket.ts`), held to the engine on seven rockets (the page's;
empty; four fifths full; one that never lifts; one that lifts late; Fischer
et al.'s; an isothermal one at 8 bar without drag), each launched with and
without the pulse and sampled frame by frame, the page's bottle at every
tenth and its best fill; frames of any length land on the steps' states. The
chart flies about 80 launches and two searches for the best fill when the
build or the pressure changes, never for the fill alone. The preview launches the page's bottle again and again; its
picture is taken 1.5 s in.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth
series.

**Left out, and said:** the water's own speed in the bottle (it would make the
jet 0.2 % faster here; the neck is held to a third of the bottle, under 1 %,
as Fischer et al. bound it); the water column's inertia and the apparent gravity
of the accelerating bottle (Gommes 2010: "none of these effects is
negligible, they mostly cancel each other"); air and water leaving mixed at
the end, which costs thrust while the other effects left out add some: with
the pulse the model comes within 4 % of three of Fischer et al.'s four
measured heights and 11 % short of the fourth, without it 10–24 % short of all
four (see below); the fog of condensing vapour (Gommes's moist
adiabat, `n` ≈ 1.31–1.35, which the slider reaches); the launcher's tube and
seal, the bottle stretching, wind, tilt, a parachute.

**Checked by** `tests/unit/test_experiment_rocket.py`: every figure above;
the water phase against the tests' own Runge–Kutta at a tenth of the step;
Tsiolkovsky's integral by Simpson for four rockets; the choked flow's mass
flow and thrust by hand and its smooth hand-over at the critical ratio; the
air pulse ending at the outside pressure; the climb against the closed form,
with and without drag; frames of any length; a rocket that never lifts and
one that lifts late; the refusals; Fischer et al.'s four measured flights and
Wheeler's flights C and N against the model, with the pulse and without (the
figures below).

**The check cases** (`domain/checks/rocket.py`), the sources read on
2026-12-03: `flight` (from 2026-12-03, in place of a near-tautological
`thrust` case, 2·A·Δp against ρAu², Marcel's decision), Fischer et al.'s
launch 1 (§9 and Table 2: 1 l, 350 ml of water, 3.5 bar absolute against
their 1 bar outside, 143 g, 8 cm across, measured 17.5 ± 0.5 m off a video
against a rod), flown with their 9-mm nozzle (§2.2), `C_d` = 0.6 (§9) and
`n` = 1.35 (their example, §3.1), all three taken from the rest of the paper:
17.4 m, 0.3 % low, a tolerance of 5 % (the measurement's 3 % and the assumed
build); without the pulse it would be 15.5 m, 11 % short, so the case holds
the pulse too; `burn`, the
water's 0.105 s, against Fischer et al.'s burn-time integral, Eq. (14), with
their `pVⁿ`, Eq. (11), by Simpson over the air's volume, and Bernoulli's jet
from Finney's Eq. (2) (read from the scanned paper's page images) and Fischer
et al.'s Eq. (7); `reference`, their
rocket (Remark 1: 1 l, 0.35 l of water, 3 bar absolute, 9 mm, 1/8 kg, 4 cm
radius, `C_d` = 1, their `n` ≈ 1.35) against their published Runge–Kutta
result, `v_b ≈ 15.32 m/s` at 2.71 m: the page gives 15.27 m/s at 2.70 m,
0.34 % low, from their 1 bar outside, `g` = 9.81 and 1.8 g of air; a 1 %
tolerance; `tsiolkovsky` (derived: Wikipedia's derivation takes `v_e` fixed,
the step lets it fall), 36.60 m/s; `coast`, 37.29 m, against Fischer et al.'s
Eq. (35), `h_c = (1/2ψ)·ln(1 + ψv²/g)`, from the end of the push; `best`,
28.5 % against the rule of thumb's third (German Wikipedia, "Wasserrakete",
§Wassermenge, and the Illinois Physics Van's answer), 15 % off, a tolerance
of a fifth. What checking found against the brief: **Finney does not give a
third** — his best fill is a curve for his toy rocket (Fig. 4, near 110 ml,
its volume not stated), and he expands the air isothermally and drops the air
pulse ("the air will contribute little to the thrust and is neglected"); the
third is a rule of thumb, sourced to German Wikipedia and the Physics Van,
both "best determined by experiment"; NASA Glenn's pages fetched state no
fraction. The model's best is 28 % with the pulse and 38 % without, a third
between them. "With no water it hardly lifts" holds without the pulse; with
the ideal pulse the empty bottle climbs 13.6 m at 4 bar (2.8 m at 2 bar,
where Fischer et al. saw "at least two meters" and Prusa "barely able to lift
off"), so the page says it "does not get far".

**How large is the air pulse really?** (Marcel, 2026-12-03: "Was ist
realistisch?") The model lets all the water out before the air and blows the
air down ideally (choked, then expanding to the outside pressure). Measured
flights do not show that this overrates it. Fischer et al.'s four launches
(Table 2, 1 l, 143 g; their nozzle, `C_d` and `n` as in `flight`): measured
17.5, 17.1, 14.1 and 17.4 m, the model with the pulse 17.4, 17.5, 12.6 and
16.8 m (within 4 % for three, 11 % short for launch 3), without it 15.5,
15.3, 10.7 and 13.8 m (10–24 % short of all four). Wheeler's high-speed
videos (BYU, 2.1 l bottles): flight C without a launch tube (166 g, 476 ml,
88 psi), "estimated final velocity from last four frames is 59 m/s", where
the model gives 38.9 m/s as the water is out and 53.3 m/s after the pulse;
his empty flight N (95 g, 88 psi) reached about 67 m/s against the model's
42 m/s, though his page does not say whether a launch tube was used there.
Wheeler's own model, with an ideal gas phase, puts the best fill "typically
around ¼ for 2-liter soda bottles". The mixing at the end costs thrust
(Thorncroft, Ridgely and Pascual 2009, as their abstract is summarised; not
read), and Wheeler leaves its effect open ("This is not known"); what the
model leaves out on the other side (the water's inertia and the apparent
gravity, Gommes; the fog) adds some, and on these data the ideal pulse comes
out nearest the measurements. Fischer et al.'s `η = (V₀/V_b)^μ` with
`μ ≈ 3` is a fit for their own simplified estimate (one exhaust speed, the
whole air mass, no gravity), not a measured efficiency of the pulse: put into
this model's blowdown it gives their four flights 10–21 % too low (computed
once for this note, not held by a test). The page
keeps the ideal pulse and draws both curves; a third, the rule of thumb, lies
between the best fills with the pulse (28 %) and without it (38 %).

## The lasso chain (`experiments.lasso`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #11). A light
chain closed into a loop runs over a wheel that a motor turns fast and hangs
below it as if it stood still; a stroke with a stick makes a kink that stays
where it was struck while the chain streams through it. Inspired by
"Lasso-Kette" at the Technorama («Travelling Chain», by Norman Tuck): a
bicycle chain running round, which a fleeting stroke sets winding and waving.
Its description says nothing of a loop thrown off the wheel and running over
the floor, which the plan's row had; the page throws the loop as an extra of
its own, said as the page's, and stops it at the floor (below). Norman Tuck's
original is the Exploratorium's "Lariat Chain" (1986, Wikipedia "Lariat
chain"; the Exploratorium's ExNET page, read in the Web Archive's copy of
2008, "a long chain hanging from a spinning, motorized bicycle wheel").

**The model** (`domain/experiments/lasso.py`). 80 beads of equal mass on a
closed loop of 2.4 m (3 cm apart at rest), in the wheel's plane, joined by
springs that pull when stretched and never push, so stiff that they stretch
4 % at the slider's top speed of 10 m/s (1.4 % at the page's 6 m/s), with a
damper at 0.3 of a link's critical one along each link; the wheel (radius
0.3 m, axle 1.5 m above the floor) a rim that pushes beads out, and on its
upper half teeth that hold the chain to the rim both ways and take it along
at the rim's speed (200 per second), fading in over 3 cm so no force jumps;
gravity and a linear drag `γ` (0.1 per second) on every bead. Classical
Runge–Kutta at 0.5 ms (`h·ω` = 1.67 for a link's quickest swing), 320
first-order equations. The start is the still chain's shape: over the rim's
upper part and between the points where it leaves, a catenary that leaves the
rim along it (its slope `sinh(x/c)` the rim's `cot φ`, its length the
chain's: bisection on `φ`), every bead running at the rim's speed. The page's
chain: 6 m/s, 0.1 kg/m. A knock: 4 m/s across the chain at the bead nearest
the stick, a raised cosine over four beads either side, away from the stick;
the page's button knocks beside the strand that runs down, at (0.36, −0.20) m.
The throw: 2 m/s forward and 2 m/s up added to every bead, the wheel's forces
gone (the loop slid off sideways); the run stops where a bead reaches the
floor.

**What it shows.** `T = λv²` = 3.60 N; without gravity and drag the hanging
shape stands (under a centimetre in 0.3 s, the start's stretch settling) and
every link pulls within 4 % of it, 3.550 N where the button knocks (the links'
1.4 % stretch). The loop hangs as the still chain does, leaving the rim 9.9°
below the axle and turning at the bottom in a bend of `c` = 12.1 cm, 0.94 m
from the wheel's top to its bottom; the pull along the strand runs from
`λv² + λgc` = 3.72 N at the bottom to 4.29 N where it leaves the rim (λv² is
84 % of that), and the model's links pull 1.3 to 3.2 % under the formula at
6 m/s, as much as they are stretched. A knock makes a step about 5 cm across:
without gravity its back edge stands (−0.014 m/s between 50 and 250 ms) while
its front runs with the chain at 12.01 m/s, `v + √(T/λ)` = 2v; on the hanging
loop the back edge, struck high up, creeps 5.6 cm up to the wheel in 0.35 s,
where the weight below adds to the pull. A short kink's creep
`√(v² + g(c + h)) − v` (0.10 m/s at the bottom, 0.55 m/s at the rim, at
6 m/s) is the engine's `drift_m_s`, a closed form the page does not show:
the model's broad step creeps slower than a short kink would, so the page
says only that it creeps. Thrown, the loop keeps its shape to 4.9 mm between
0.1 and 0.5 s of flight, and its centre of mass flies as one body under the
linear drag to 10⁻¹² m (its own place and speed at the throw); thrown from the
hanging loop after a second, it lands 0.67 s later, 1.30 m further on. The
mass per metre changes only the pull: the shape, the motion and every
acceleration are the same.

**The page.** "Run the chain": the wheel on its stand and the chain from the
front, a smooth curve through the beads with a dot every eighth bead so the
run is seen, the spot a knock struck marked a moment; tapping beside the
chain knocks it there (within 15 cm), "Knock" at the button's spot, "Throw",
"Hang it back", Run/Pause, a quarter, a tenth of real time or real time (a
quarter to start), and the wheel's speed (1–10 m/s) live, the chain taken
along by the teeth. Hanging, the view is the wheel and the loop, 1.1 m
across, so a 5 cm kink shows on a phone; thrown, it widens to the floor and
follows the loop. Figures: λv², the model's pull at the loop's bottom, and,
held until half a second of the chain's time after a knock or the reader
asks, the wave against the chain there, `√(T/λ)`, with a sentence that the
kink stays. "Change the exhibit": mass per metre (0.05–0.5 kg/m), gravity
(Earth or none), drag (0–0.5 per second). What happens: `T/r = λv²/r`, the
wave `√(T/λ) = v`, the pull `λv² + λg(a + h)` of the hanging loop, the
centre's flight `x(t) = (u₀/γ)(1 − e^(−γt))`. How it is computed: the beads'
equation and the teeth's grip, the step. The trick: the pull along the strand
that runs down after half a second, the model's links, the formula and λv²
alone, over the height above the lowest point. Topic momentum, no lesson.
**No route**: the defaults carry the chain; the port (`simulate/lasso.ts`) is
held to the engine over the constants, three builds (the page's, without
gravity and drag, and the sliders' slow, heavy, most dragged corner) — the
hanging shape, the start, the accelerations on and off the wheel, the knock,
the throw, a 0.25 s run knocked at 0.05 s and thrown at 0.15 s — and a flight
from the page's start thrown at once till it lands. The preview runs at a
quarter of real time, knocks at 0.3 s of the chain's time and hangs up afresh
1.5 s later.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth series.

**Left out, and said:** the links' stiffness and play (a bead chain bends
freely; a kink is as sharp as 3 cm allows); real air drag, which grows with
the square of the speed (here linear, a stand-in); any motion out of the
wheel's plane; the floor, where the model stops. A floor with Coulomb
friction was tried while building and left out: the hanging loop, tall and
narrow, collapsed on landing at the page's speeds instead of rolling away as
a hoop, and the model could not say which a real chain does.

**Checked by** `tests/unit/test_experiment_lasso.py`: the page's chain; the
catenary tangent to the rim and of the chain's length; the start along the
loop at the rim's speed; the shape standing and the pull λv² without gravity;
the 10°, the 12 cm, the 3.72 and 4.29 N; the links 1 to 3 % under the formula
along the strand; the bottom's pull; the mass per metre changing only the
pull; the drift formula's order; the kink creeping up to the wheel on the
hanging loop and standing without gravity; a tap too far; the thrown centre
of mass against `x(t)`, `y(t)` under linear drag to 10⁻¹²; the sway of
1.2 mm/s; the landing after 0.67 s, 1.30 m on; the run stopping at the floor;
the loop against the tests' own integrator; the step; every figure of the
computed section; the refusals; the five cases and their words; the browser
cases' reach. `lasso-page.test.tsx`: the drawing and the equations, the held
answer, the throw and the hanging back, λv² under the sliders, the trick's
numbers, a case's "Set it up", the preview.

**Its checks** (five, `domain/checks/lasso.py`): `pull`, the link at the
button's spot after 0.2 s without gravity or drag against `T = λv²` (Biggins
and Warner, "Understanding the chain fountain", *Proc. R. Soc. A* 470 (2014)
20130689, Eq. (0.1), read in arXiv:1310.4056v2), 3.550 against 3.6 N, 1.39 %,
allowed 2 % (the stretch); `running` (derived), the knock's front edge
between 12 and 28 ms after it against `v + √(T/λ)` = 2v, 12.01 against
12 m/s, allowed 3 %, quoting Biggins and Warner's wave speed ("the wave speed
on a chain is given by √(T/λ) … Backward propagating waves will appear
frozen") and Eq. (0.1); `standing` (derived), the back edge between 50 and
250 ms against `v − √(T/λ)` = 0, −0.014 m/s, allowed 0.1 m/s, quoting the
same and Wikipedia "Lariat chain" ("waves moving against the motion of the
chain appear to be standing still"); `shape` (derived), the page's loop
thrown after 0.2 s, its shape between 0.1 and 0.5 s of flight against
Biggins and Warner's "any shape", 4.9 mm, allowed 10 mm, the step being that
in free fall gravity drops out and linear drag slows every bead alike;
`travel` (derived), its centre of mass 0.5 s into the flight against
Wikipedia "Projectile motion" Eq. (1b) with μ = γ, 0.9760 against 0.9754 m,
6.1·10⁻⁴ (the loop's sway on the wheel, 1.2 mm/s, against the throw's
2 m/s), allowed 10⁻³. The kinks are read as where each bead's distance
across the chain as it ran before the knock crosses half the step. Every
quote fetched on 2026-12-03 (the arXiv PDF's text, the Wikipedia pages as
wikitext). The brief's references, written from memory: `T = λv²`, the wave
speed and the standing kink held (Biggins and Warner, after Routh 1860 and
the 1854 Cambridge tripos); "Aitken 1878" was not read and is not cited;
the loop "racing over the floor like a hoop" is neither in the museum's
description nor modelled (above). The travel against drag is the
projectile's closed form, the chain's own pulls cancelling.

## The mirror angle (`experiments.kaleidoscope`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #16). Two
upright mirrors hinged along one edge stand on a protractor, a coloured block
between them; closed, the block is seen again and again round the hinge.
Inspired by "Spiegelwinkel" at the Technorama (Mathemagie), whose description
shows exactly this: two mirrors set at various angles about an axis, figures
with many corners, regular ones at some angles, "Bei 60° ist ein Objekt
sechsmal zu sehen" (the block and its five images), and the questions at
which angle eight, at which ten, and how many at most.

**The model** (`domain/experiments/kaleidoscope.py`). From above: the first
(left) mirror along 0°, the second at `α`. A mirror through the hinge at `β`
sends the angle `φ` to `2β − φ` and keeps the distance, so two reflections are
a turn by `2α` and every image stands on the circle through the block at
`2kα ± θ`, `θ` the block's angle from the first mirror. Unfolded, the block's
copy in the `j`-th wedge past a mirror stands at `jα + θ` (`j` even) or
`(j + 1)α − θ` (odd), reached by `|j|` reflections, the last in that mirror;
it is an image while it lies less than half a turn past that mirror,
`−180° < φ < 0°` or `α < φ < α + 180°`. A copy on the edge lies on a mirror's
line behind the hinge and coincides with one inside, so the edge is left out
(by 10⁻⁹°, `SAME_DEG`), and copies on one place round the hinge are one image
(the fewer reflections kept, and both ways it is seen). The eye stands at the
mirrors' front edges, 40 cm from the hinge (`MIRROR_M`), so every reflection a
sight line asks for falls on a mirror: an image is seen along the straight
line from the eye to its copy, which crosses the copies' edges (`0, −α, −2α, …`
or `α, 2α, …`), each a reflection on the first mirror (an even multiple of
`α`) or the second (odd); folded back there it is the light's way, as long as
the line, and the eye sees the image while the line goes no more than half a
turn round the hinge (exactly half: through the hinge, the image in the seam).
`changes(α)`: the block's angles where a copy reaches the edge; `extremes(α)`:
the fewest and most images, counted on each stretch between them and at each.
No time loop: geometry, closed forms.

**What it shows** (the page's hinge: 60°, the block 20° from the left mirror
and 20 cm from the hinge, the eye on the middle line). Five images at −20°,
100°, −100°, 140° and 220° (one, one, two, two and three reflections), all
seen; the light to the third-order one runs 59.8 cm. Where `360°/α` is whole
and even, `360°/α − 1` wherever the block stands: three at 90°, five at 60°,
seven at 45°, nine at 36°, eleven at 30°, seventeen at 20°; with the block on
the middle line a square at 90°, a hexagon at 60°. Where it is odd, as many as
parts and one fewer on the middle line: five and four at 72° (the copy three
reflections past the left mirror lies at −180°, on the image at 180°), three
and two at 120°, nine and eight at 40°. Otherwise one of two neighbours: at
100° three within 20° of a mirror and four between, at 50° seven or eight;
over every angle, the fewest and most differ by one at most. One at 180°.
Where `360°/α` is even an eye anywhere at the front sees them all (from the
middle line, the one straight behind the hinge in the seam); at 72°, the block
20° from the left mirror, an eye on the middle line sees four of the five, the
fifth only from within 16° of the left mirror.

**The page.** "Close the mirrors": the view from above, 340 px, the hinge in
the middle and the middle line pointing down to the reader: the world in the
mirrors a grey disc, the wedge between them light, the copies of the mirrors'
lines up to half a turn past each (dashed), the circle the images stand on,
the protractor and the angle; every image as the block's two coloured halves
in the order the reflections leave them, numbered by its reflections, faint
where the eye does not see it; the eye's sight lines dashed and, with "The
light's ways" (on), the light's way to each image it sees, folded between the
mirrors. Either mirror's end, the block and the eye are dragged (`holdTouch`);
sliders for the angle (20–180°, whole degrees, eleven of them going a whole
number of times into a circle, 180° to 20°), the block from the left mirror (half
degrees, so the middle line of every whole-degree angle is reached) and the
eye (whole degrees); a new angle keeps the block's and the eye's share of it.
Held until the hinge is tried, the page's question (five at 60°): the count
and why (even; odd; odd with the block on the middle line; not whole, with the
fewest and the most) and how many the eye sees. Figures: images, seen from the
eye, `360°/α`, the most reflections. "The trick": the mirrors laid out like
slices of a cake, the last one behind the hinge reached from both sides; the
fewest and most images over the angle, 20° to 180° by degrees, with
`360°/α − 1`. The preview closes the mirrors from 120° to 30° and opens them
again in 16 s, the block at a third of the angle. Topics "geometry" and
"light", no lesson. **No route**: the defaults carry the hinge; the port
(`simulate/kaleidoscope.ts`) is held to the engine over ten hinges (the
page's; 90° with block and eye on the middle line, the seam; 72° with an image
the eye misses, and on the middle line; 100° in the middle and near a mirror;
30°; 180°; 37.3°, the block at the mirrors' reach; 10°, near the hinge), every
image, sight line and figure, and over fifteen angles (the counts at six
places, the copies, the changes, the extremes).

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth series.

**Left out, and said:** the third dimension (block and eye at one height, seen
from above); the block a point (a real one has a size, and near a mirror or
behind the hinge its images touch and overlap); perfect, thin mirrors (no
light lost, where a real one takes some per cent at each reflection and the
images further round are dimmer; no glass in front of the silver) and a hinge
of no width.

**Checked by** `tests/unit/test_experiment_kaleidoscope.py`: every figure
above; every image on the circle through the block at `2kα ± θ`, turned over
after an odd number of reflections; the counts at every place of the block for
the whole parts, even and odd, and the middle line; the changes at 100°; the
fewest and most within one of each other over 229 angles; the slider's eleven
whole parts; the square and the hexagon; the light's ways (on
the mirrors within their width, the mirrors in turn, the law of reflection at
every fold, as long as the straight line); the seam; the eye at 72° at every
whole degree; the refusals; and the six checks with the numbers their words
give. `kaleidoscope-page.test.tsx`: eleven legends and twelve block halves,
the held count, 90°, 45° and 30°, 72° and its middle line, 100°, the eye at
72°, the light's ways switched off, a check's "Set it up".

**Its checks** (six, `domain/checks/kaleidoscope.py`, none derived), the
sources fetched on 2026-12-03, the block a third of the way from the left
mirror: `right`, 90°, three images, against OpenStax's *University Physics*
vol. 3, §2.1 ("two mirrors at right angles form three images") and the
University of Colorado's demonstration 6A10.40 ("N = 360°/θ - 1", "three are
visible, consistent with N = 360°/90° - 1 = 3"); `sixty`, five, by the
Colorado formula; `eighth` (45°, seven) and `twelfth` (30°, eleven) by the
rule's even case as a Vedantu answer states it ("n = 360⁰/θ − 1, if the
integer 360⁰/θ is even"); `odd`, 72°, five, by its odd case off the bisector
("n = 360⁰/θ, if 360⁰/θ is an odd integer and the point is not
(asymmetrically) on the angle bisector"); `turned`, 60°, the block at 20°, the
image after the left mirror and then the right at 140° against `θ + 2α`
(Wikipedia, "Dihedral group", §Elements: two reflections are "a rotation
through twice the angle between the axes"). The brief's rule held as written;
its "check the rule in a source" for odd `360°/α` found the source's: `m` off
the bisector, `m − 1` on it. No source was fetched for an angle that divides
no circle (a forum post quotes Kulkarni, *Am. J. Phys.* 28, 317, 1960, not
read): the page states those counts as the model's, asserted by the tests,
with no check case.

## The Pulfrich pendulum (`experiments.pulfrich`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #18). A
pendulum swings left and right in a plane across the view. With a dark glass
before one eye, both eyes open, the bob seems to go round an ellipse, farther
away one way and nearer on the way back; the glass on the other eye turns it
round. The Technorama's "Drehschatten" (its Explorer, "OG 1 | Kopfwelten")
is the same effect on another moving thing: the shadow of a turning cube,
seen through Pulfrich glasses, takes on depth, "das Auge, das durch den
abdunkelnden Graufilter schaut, erhält weniger Licht. So empfängt es die
Nervenimpulse etwas später" (its description, 2026-12-03). So "inspired by"
holds; the page's third paragraph at the exhibit names the turning cube's
shadow as another case of it, without the museum.

**The model** (`domain/experiments/pulfrich.py`), closed forms, no time
loop. The bob's sideways swing `x = A·sin ωt`, `ω = √(g/L)` (the small-angle
pendulum; its rise at the ends moves it up, not in depth). The eye behind the
glass sees `x(t − Δt)`, `Δt = k·d` for a glass of optical density `d` (a
share `10^−d` of the light through it), `k` = 15 ms: "about a 15 ms delay for
a factor of ten difference in average retinal illuminance" (Wikipedia,
"Pulfrich effect", after Lit 1949 and Rogers & Anstis 1972), straight in the
density. The eyes `b` = 63 mm apart (Dodgson 2004), the pendulum's plane `D`
away. The bob is seen where the two lines of sight cross: both reach the plane
at the same share `s` of the way, `s = b/(b + x_L − x_R)`, `z = s·D`, the
pictures' distance taken first so that two eyes seeing one place cross at
the plane exactly. The pictures lie at most `2A·sin(ωΔt/2)` apart, `Δt/2`
after the bob passes the middle, and the ellipse reaches `D·Δx/(b − Δx)`
behind the plane and `D·Δx/(b + Δx)` in front. Which way it runs comes from
the area 240 points of the path seen enclose, the shoelace formula written
`½·Σ x_k·(z_{k+1} − z_{k−1})` so that a path at one depth encloses naught
exactly, in a plain loop (Python's `sum` adds floats with compensation, the
port does not). The engine refuses a bob out by more than half the length
and a lag as large as the eyes' distance, where the lines never cross.

**What it shows** (the page's pendulum: 1 m long, 20 cm out to either side,
2 m away, a glass of density 1 on the left eye). It swings in 2.01 s and
passes the middle at 0.63 m/s; in 15 ms it moves 9.4 mm, so the left eye
sees it 9.4 mm farther left than the right eye does, and the lines of sight
cross 35 cm behind the plane; on the way back 26 cm in front. The straight
path of 40 cm becomes an ellipse 61 cm deep, clockwise from above: farther
going right, nearer going left. At the ends, `T/4 + Δt/2` after the middle,
the two pictures meet and the depth is naught. Under a glass of density 2,
30 ms, it reaches 85 cm behind and 46 cm in front: behind the plane the lines
meet at a shallow angle. A light glass, density 0.1, gives 6.0 cm. `D/b` is
32 here.

**The page.** "The pendulum and the dark glass": the pendulum from above and
from the front, side by side from `sm` up. From above, the pendulum's plane,
its straight path, the ellipse dashed, the bob, a ring where the eye behind
the glass sees it, the coloured bob where the lines cross, and the two lines
of sight; the pendulum and the ellipse to scale (the scale set by the glass
on the left eye, so moving it keeps the drawing), the eyes below a break,
since 2 m against a 6.3 cm distance between the eyes would leave them a
pixel apart. From the front, the rod and the bob, and the late eye's bob
ringed. The glass starts put down ("none"), the visitor's first act as at
the exhibit; a choice of eye, the glass's density (0–2), a status line, Run/
Pause, Restart, real time or a quarter; tiles for the light through the
glass, the delay, the speed in the middle, the pictures' distance, how far
behind and in front, and the depth now; a chart of the depth seen over one
swing with the bob's sideways place. "Change the pendulum": length
(0.6–2 m), swing (5–30 cm), distance (1–4 m), the period. "The trick" charts
how far the ellipse reaches behind and in front against the density, the
reader's glass marked. Topic "perception", no lesson. **No route**: the
defaults carry the pendulum, the rest is the port's (`simulate/pulfrich.ts`),
held to the engine on eight pendulums (the page's; on the right eye; put
down; the light glass; a clear one on an eye; the page's far corner, where
the ellipse reaches 5.5 m behind; a long narrow swing close by on the right
eye; the engine's own far corner) at eleven times, their paths, the areas,
and six crossings directly. The preview is the page's pendulum with the
glass on the left eye; its picture is taken 2.25 s in, the bob on its way
right and seen behind the plane.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth
series.

**Left out, and said:** that the delay depends on how bright the scene is
and differs from person to person, and that the source gives it for a factor
of ten only (the straight line in the density is the model's); a shift too
large to fuse into one picture, seen double rather than deep; the other cues
to depth (the bob's size, the rod, the frame); the bob's rise at the ends of
its arc; a pendulum dying down.

**Checked by** `tests/unit/test_experiment_pulfrich.py`: the bob seen on
both lines of sight at 120 times for four pendulums; the late eye's picture
where the bob was `Δt` before; behind going right and in front going left
with the glass on the left eye, the other way on the right; the right eye's
path the left eye's mirrored half a swing on, and its area the opposite;
no glass or a clear one leaving the bob on its straight path; the farthest
and nearest the deepest and shallowest of 20 000 moments of a swing, and the
largest shift the largest found; every figure above and in the check cases'
words; the crossing behind for uncrossed pictures and in front for crossed
ones; the refusals; the six checks.

**Its checks** (six, `domain/checks/pulfrich.py`), each quote fetched on
2026-12-03, Wikipedia's from the articles' wikitext and Dodgson's from his
paper: `clockwise` and `anticlockwise`, the way round the page's path runs
with the glass on the left eye and on the right ("Pulfrich effect",
§Demonstration, both sentences); `delay`, 15 ms for a tenth of the light
(§Explanation, with "Neutral-density filter" for `10^−d`; derived: a factor
of ten is `d = 1`); `middle`, the bob in the middle seen 35.0 cm behind, the
two lines intersected by Cramer's rule (the article's plan view, "A′ its
previous position (as perceived by the darkened eye) and A* its apparent
position", the 15 ms, Dodgson's 63 mm and "Pendulum"'s `T ≈ 2π√(L/g)`;
derived); `small_delay`, half the depth of a light glass's ellipse against
`D·v·Δt/b` (§Explanation's "instantaneous spatial disparity"; derived), a
tolerance of 0.1 % for the terms the law leaves out (2·10⁻⁴); `ends`, no
depth where the bob turns ("If the movement stops, the eye looking through
the dark lens … will "catch up" and the effect will disappear"; derived).
What checking found against the brief: the delay is 15 ms for a factor of
ten as Wikipedia states it; it says the delays "increase monotonically with
decreased luminance over a wide (> 6 log-units) range", not that they are
straight in the density, so the straight line is the model's and the page
says so (Reynaud & Hess, *Sci. Rep.* 7 (2017) 5587, fit straight lines over
±1 ND, read but not quoted in a case). The path is only nearly an ellipse:
the exact crossing puts it deeper behind than in front, 35 against 26 cm.
Dodgson's 63 mm is quoted from the copy of the paper on his site (http only);
the case links the DOI.

## The oloid (`experiments.oloid`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #17). A body
of two crossed circles rolls down a gentle slope, wobbling, and touches the
floor with every point of its surface as it goes. The museum's "Taumelroller
– das Oloid" shows the same (its own description: on a slope it rolls
"torkelnd, taumelnd … aber auf einer geraden Bahn", every point of its
surface touching the floor once); its claim that it is the only known shape
to develop its whole surface is not repeated (the sphericon does too).

**The model** (`domain/experiments/oloid.py`). Two circles of radius `r` in
perpendicular planes, their centres `d` apart (`d = r` for Paul Schatz's
oloid, `√2·r` for Stewart's two-circle roller); the body is their convex
hull, a skin of straight segments, each joining the points `A(t)`, `B(u)`
whose tangents lie in one plane: `cos t + cos u + (d/r)·cos t·cos u = 0`,
`t` and `u` from each circle's point farthest from the other. Each arc
reaches `θ` either way, `cos θ = −r/(r + d)`: 120° for the oloid, 114.5° for
the roller. The segments form four congruent quarters, met in turn as the
body rolls; the progress `σ` runs `π` a quarter, `4π` a round, in a
quarter's first half the leading contact's angle on B, in its second the
one on A, so it is smooth where either contact stands still at its arc's
end. **The rolling:** without slipping the body turns about the segment it
lies on, so the floor receives the skin as it is: the segment's direction
on the floor turns at `dφ/dσ = (v_B − v_A)·m/ℓ` and its end on A moves at
`(v_A·e)·E + (v_A·m)·M`, `e` along the segment, `m = e × n` across it in the
skin, `E`, `M` their images on the floor; the strip it sweeps has the area
`½ℓ·(v_A + v_B)·m` (Dirnböck & Stachel, eq. 29) and is the foot of a pyramid
of height `h`, the centre's height, and volume `h/3` times its area (their
eq. 32). Classical Runge–Kutta, 64 steps an eighth of a round, never across
a half quarter's end; the page's pose is one step on from the node below.
The body starts with A upright, the segment across the way, the centre over
the origin; by its mirror symmetry in A's plane it rolls along `x` on
average. No closed form of the paper's is used: they are the tests' and the
checks'.

**What it shows** (circles of 10 cm). The segment on the floor is always
17.3 cm, `√3·r`; a round lays 1256.6 cm² on the floor, `4π·r²`, a ball's of
the same radius, a quarter in each quarter; 3052.4 cm³ inside, `3.0524·r³`,
72.9 % of the ball's 4188.8 cm³. The centre goes from 7.07 cm (`r/√2`, in a
quarter's middle) to 7.50 cm (`3r/4`, a circle upright at its ends), 4.3 mm
(`0.0429·r`), four times a round; the body comes 48.4 cm on in a round
(`8π√3/9·r`), its centre straying 5.6 cm from side to side, the segment
turning 38.9° either way. The two-circle roller: its centre at 7.07 cm all
round, its segment 20.0 to 22.0 cm (`2r` to `√(2 + 2√2)·r`), its skin
1392.4 cm² (`13.92·r²`), 3281.8 cm³ inside, 46.0 cm a round, 32.4° either
way.

**The page.** "The oloid on the floor": the floor in an oblique view, the
way level and the depth drawn askew (0.46 of its length, at 41°), 1.31 m
across: a camera looking straight along the depth showed a circle standing
across the way edge on, as each does where a quarter starts, and one turned
to see it tipped the plumb lines once the way was laid level. The body's
silhouette (the convex hull of its two arcs
on the screen), its arcs (seen in full, behind it dashed: an arc's point is
seen where the skin on either side faces the eye), 32 lines of its skin
where they face the eye, the lit segment, the centre and its plumb line.
"Traces": where the two circles touched the floor, the segments laid
between them every 32nd of a round, the strip filled, and the centre's
path. The body rolls a round in four seconds at 10 cm (a steady 12 cm/s
along the way), then starts again, or is dragged by mouse or finger
(`holdTouch`), the hand's place along the way read as the centre's, which
only ever goes on. The verdict is held until a whole round has touched the
floor: the skin's area, the ball's, the centre's 4.3 mm; for the roller, its
skin and its level centre. "Change the body": the radius, 5–15 cm (the
drawing holds the largest roller over a round, scanned in the scratchpad),
with the skin, the ball's, the volume, the segment (shortest and longest
for the roller), the centre lowest and highest, the way a round. "The
trick": the skin of segments laid one after another, the ball that touches
one circle only, the volume, the centre's rise and fall, a chart of both
bodies' centres over a round, the roller, the way. A "geometry" exhibit, no
lesson. **No route**: everything shown is the port's (`simulate/oloid.ts`),
held to the engine over four bodies (both at 10 cm, the oloid at 5, the
roller at 15) at fourteen progresses (each quarter, the ends and middles, a
float's hair before one), their poses, rotations, segments, arcs, drawn
points, a coarse track node by node, and the figures.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth
series.

**Left out, and said:** everything but the geometry: the slope (the floor is
level), the forces, slipping, the speed and the wobble's own dynamics (the
body rolls at a steady pace or as the hand drags it); the body is ideal and
rigid, the skin a thin hull over two circles.

**Checked by** `tests/unit/test_experiment_oloid.py`: every figure above;
the pairing rule both ways and the normal square to both tangents and the
segment, pointing out; every segment `√3·r` and the centre at Dirnböck &
Stachel's eq. (25) at every node, from either circle; the floor's traces
against their eqs. (11) and (18) (the developed circles, distances from
U^d, within 10⁻⁸ r) and the cusp at their `(2π√3/9, 2√3/9·(3 + ln 2))`; the
area `4π·r²` at four radii, a quarter's `π·r²` each quarter, and by the
shoelace formula round the traces; the volume against the elliptic
integrals (by the arithmetic–geometric mean) and, at 256 steps, to 10⁻¹¹;
rolling without slipping (the segment's points stand still, the centre
moves); the segment on the floor, its normal straight down, no point of
either arc below the floor; four lows a round in the quarters' middles and
the highs at their ends, a circle upright there; a round bringing it back
further along `x`, always going on; each quarter's way the cusp's `I`; the
contacts running on smoothly where quarters and halves meet; the arcs'
points and their normals; the refusals; the six checks.

**Its checks** (six, `domain/checks/oloid.py`), the quotes fetched on
2026-12-03, Wikipedia's from the articles' wikitext and Dirnböck & Stachel's
from the paper's PDF at the publisher's (formulas written out in Unicode):
`area`, the traces' area by the shoelace formula over 8192 places each
against `4π·r²` ("Oloid", §Surface area and volume; Theorem 5; §Kinetics,
"it develops its entire surface"), to 10⁻⁶ (the chords: 1.8·10⁻⁷); `volume`
against `(2/3)(2E(3/4) + K(3/4))·r³ ≈ 3.0524184684·r³` (§Surface area and
volume; the paper's pyramids and 3.05241), to 10⁻⁸; `line`, the traces'
distance at 513 places against `√3·r` (§Kinetics; Theorem 1), to 10⁻¹²;
`bob`, the centre's rise and fall against `r(3/4 − √2/2)` (§Kinetics, which
states it; the paper's eq. 25), to 10⁻¹²; `advance`, the centre's way in a
round against four times the cusp's `I = 2π√3/9·r` (the paper, after eq. 13,
and eqs. 14–17: the developed segment square to `I` at both ends of a
quarter; derived: a circle stands upright with the segment and the centre in
its plane at each quarter's end, so the centre stands over the segment); and
`level`, the two-circle roller's rise and fall against naught ("Oloid",
§Related shapes; "Developable roller", §Rolling motion, which "Two-circle
roller" redirects to). What checking found against the brief: everything
held. Wikipedia states the centre's height and its rise and fall, so that
case is not derived; its "two minima and two maxima in each rolling cycle"
counts `t` over one arc, half the page's round, which touches every point
once and has four of each. The paper gives the volume as a number (3.05241);
the closed form with `K` and `E` is Wikipedia's.

## The water bell (`experiments.bell`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #19). Water
rises in a pipe, leaves its nozzle as a jet and hits a small flat disc just
above it; the disc turns it outwards into a thin sheet that curves down and
closes on the pipe below, a bell of water, smooth as glass. A finger poked in
leaves a hole that is gone at once; more water makes a bigger bell. Inspired
by "Wasserglocke" at the Technorama (OG 1, Wasser, Natur, Chaos), whose
description shows the same thing: "Wasser strömt von unten gegen eine flache
Scheibe. Durch diese nach aussen gelenkt, formt das Wasser eine Glocke. Die
Form dieser Glocke hängt vom Druck des Wasserstrahls ab. Einen wesentlichen
Einfluss hat dabei auch die Oberflächenspannung des Wassers."

**The model** (`domain/experiments/bell.py`). The sheet leaves the disc's edge
(radius `R`) at the jet's speed `U = Q/(πD²/4)` and at the angle `θ₀` the hand
sets; along it the speed follows Bernoulli, `u² = U² − 2gz` (`z` up from the
disc's edge), the thickness continuity, `h = Q/(2πru)`; across it the balance
Bush writes after Taylor (1959), `(ρhu² − 2σ)κ = 2σ cos φ/r + ρgh sin φ − Δp`,
`φ` from the vertical, `Δp = 0` (an open bell). With `τ = ρQ/(4πσ)` that is
the turning of the tangent `(c, s)` along the sheet,
`dψ/ds = (s − (τg/u)c)/(τu − r)`, `τu` Taylor's radius at the local speed.
Position, tangent and the water's time are stepped in the arc length by
classical Runge–Kutta (the tangent as a vector, so past the exit angle's sine
and cosine the trace is arithmetic and square roots), 400 steps per Taylor
radius at the disc and at most a tenth of the way to the local Taylor radius
over `1 + τg/u`, so no stage reaches it; the widest point, the top and the end
are placed within their step by sixty halvings. The sheet ends on the pipe
below the disc (`closed`; the pipe the bore plus a millimetre's wall), on the
axis or the disc's top above it (`above`, an upside-down bell), in the basin
40 cm down (`basin`, open), or a millionth of Taylor's radius from its local
Taylor radius (`rim`, torn into drops); where `τU ≤ R` no sheet leaves
(`none`), below `Q = πD·√(Rσ/ρ)`. Without gravity the balance integrates to
`(L − r)·|sin ψ| = (L − R)·sin θ₀`, `L = τU`, the catenary
`L − r = a·cosh((z − z_e)/a)` with `a = (L − R) sin θ₀`, widest at `L − a`;
leaving level, a flat sheet to Taylor's radius. The thrown water without
surface tension, `z = tan θ₀·x − gx²/(2U²cos²θ₀)`, is "the trick"'s
comparison. Water at 20 °C: 998.2 kg/m³, 72.8 mN/m.

**What it shows** (the page's bell: 5 l/min through an 8 mm nozzle onto a 3 cm
disc, the sheet leaving level). The jet at 1.66 m/s (We 301), Taylor's radius
15.07 cm, half a millimetre of sheet at the disc's edge (`D²/(8R)`), 57 µm
where it is widest, 11.5 cm from the axis and 6.8 cm down: the bell 23.0 cm
wide, closed on the pipe 21.3 cm below the disc, the water 0.16 s on its way.
It bends at once with a radius of 25.2 cm, sooner than a stone thrown as fast
(28.0 cm); without surface tension the water would land in the basin 48.9 cm
from the axis. 4 l/min: 15.0 cm wide, 13.1 cm deep; 6 l/min: 32.8 and 31.3 cm;
7 l/min: open into the basin, 44.4 cm wide; under 1.58 l/min no sheet. Tilted
up 20°, the sheet climbs 1.95 cm and closes 11.7 cm down; down 30°, 14.4 cm
wide and 23.8 cm deep, bending at once with 7.11 per metre (14.1 cm). On the
Moon 28.2 cm wide and 7.7 cm deep; without gravity, down 30°, the catenary,
8.29 cm from the axis at its widest and closed 18.43 cm down; level, a flat
sheet to 15.07 cm; up 30°, its mirror image closing on the axis over the disc.
Soapy water (30 mN/m) no longer closes before the basin. Taylor's radius goes
with `Q²`: twice the water, four times as far.

**The page.** "Turn up the water, poke the bell": the bell in a section
through its axis, to scale, 66 cm across (widened upwards for a sheet that
climbs over the disc): the basin, the pipe and its nozzle, the jet in the gap,
the disc on its holder, the sheet as a glassy shell (a radial sheen in the
palette's cyan) with its two edges, and by its end: the water running down
the pipe, splashes in the basin, drops off a torn rim, the water trickling
over the disc's edge. A tap on the sheet (or "Poke") pokes it there: a hole
and two rings carried down the sheet at the water's own time along it, drawn
ten times slower; the poke is drawn, not computed, and the page says so.
Sliders for the flow (1–8 l/min), the disc (1.5–6 cm) and the angle (−45° to
30°); a status for each of the five ends; figures: the jet's speed, the width,
where it closes, the thickness at the disc and at the widest, the water's
time. The chart: width and depth to the closing over the flow, for this disc,
angle and build. "Change the exhibit": the nozzle (5–12 mm), the surface
tension (25–75 mN/m) and gravity (none to the Earth's); figures: Taylor's
radius, the least flow, the first bend's radius, the Weber number. "The
trick": the bell's right half beside the water thrown without surface
tension, to scale, and the catenary. The preview swings the flow between 3
and 6.5 l/min in 8 s. Topic "flow", lesson `numerics`. **No route**: the
defaults carry the bell; the port (`simulate/bell.ts`) is held to the engine
over ten bells crossing every end (the page's; the catenary and the flat
sheet without gravity; the upside-down bell on the axis and a trickle back
onto the disc's top; up 20°, over its top and down past the disc's edge; open
into the basin; too little water; a fast thin jet off a wide disc in soapy
water, a few long steps; a soapy bell on the Moon): every thinned point, the
ends, the figures and the thrown water, to 10⁻⁹.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth series.

**Left out, and said:** the air inside (a closed bell traps it, and a pressure
difference across the sheet makes it fatter or slimmer; here none, as in an
open bell); where the exit angle comes from (Clanet derives it from the disc
and the jet; here it is the hand's); the jet slowing between the nozzle and
the disc and the water's friction on the disc; the air's drag on the fast
sheet and the flapping it raises; that the sheet is no longer thin where it
closes; how the water runs down the pipe.

**Checked by** `tests/unit/test_experiment_bell.py`: every figure above; the
steps against the balance as Bush writes it, in the angle `ψ`, stepped by the
tests' own Runge–Kutta (`tests/unit/ode.py`) at 10 µm, the widest radius and
the closing to 10⁻⁶ for three bells; without gravity every point down to the
widest on the catenary and the width and depth to 10⁻⁹ for three flows and
angles; the flat sheet ending within a millionth of Taylor's radius; the
upside-down mirror; the first bend against the balance by hand; continuity,
Bernoulli and the water's time against a trapezoid sum over the path; the
least flow, a sheet just above it and none just below; every end reached over
a grid of the bounds, none taking all the steps; the refusals; the five
checks. `bell-page.test.tsx`: twelve legends, the closed bell, too little and
too much water, a poke carried away, the preview, the flat sheet's "Set it
up".

**Its checks** (five, `domain/checks/bell.py`), the sources fetched on
2026-12-03: `taylor`, the flat sheet without gravity, its rim at 15.07 cm,
against Taylor's radius `R_T = ρQu/(4πσ)` (Bush's MIT 18.357 notes, Lecture 13,
§13.2, eqs. 13.4–13.6) and Clanet's `L ≡ D₀We/16` (*J. Fluid Mech.* 430, 2001,
abstract), within 2·10⁻⁶ (the page stops a millionth short of the rim);
`exit_bend`, down 30°, the curvature where the sheet leaves, 7.11 per metre,
against Bush's eq. 13.17 with the thickness from 13.14, by hand; `thickness`,
57.1 µm where the page's bell is widest, against 13.14 and Mohd, Yadav and Das
(*J. Fluid Mech.* 999, A96, 2024, §2: "ṁ/(2πrρu)", "u² = v0² − 2gz");
`catenary_width` and `catenary_depth` (derived), without gravity, down 30°:
8.29 cm and 18.43 cm against the catenary the balance becomes, Clanet's
abstract stating that the bell "is shown to be a catenary, first analytically
described by Joseph Boussinesq in 1869" and "characterized by the length
L ≡ D0We/16" (its formula for the shape is not in the abstract, so the step
from 13.17 is the case's). The brief's balance, `(ρU²h − 2σ)κ = Δp + ρgh·cos`,
lacked the pull round the ring, `2σ cos φ/r`, which is what closes the bell;
Bush's form is used. The brief's "the bell's size against the flow rate in a
source's example" found no example with numbers that could be fetched
(Taylor's paper and Clanet's full text are behind the Royal Society's and
Cambridge's walls); Taylor's radius, `∝ Q²` for a nozzle, and the catenary's
width stand in for it.

## The window to the sky (`experiments.window`)

**The exhibit** (2026-12-03, the fifth series, `docs/plan.md` #20). A diver
in calm water looks up: the whole sky, horizon to horizon, lies in one bright
round window overhead, and round it the surface is a mirror that shows the
pool's bottom. Deeper down the window is wider on the surface; its angle
stays. Snell's window. **Not the museum's "Himmelsfenster"**: its description
("Kreisrundes Oval. Ein Loch in der Landschaft. Es zeigt den Himmel. Von
weitem betrachtet ist dieser Spiegel kreisrund. Erst aus der Nähe offenbart
sich seine elliptische Form.") is an oval mirror lying in the park, round
from afar by perspective, which is another exhibit. The critical angle at the
window's rim is what the museum's "Grenzwinkel" (OG 2, Licht und Sicht: "Wann
beginnt die totale Reflexion?") shows, so the line "inspired by" holds only in
part, for the critical angle; the window seen from under water is the
textbooks'. The site names neither.

**The model** (`domain/experiments/window.py`). Closed forms, no time. A
point of the sky `ε` above the horizon sends light that meets the water
`α = 90° − ε` from the vertical and goes on at `θ`, `sin α = n·sin θ`; the
horizon's light comes in at the critical angle `θ_c = arcsin(1/n)`, so the
sky is a cone `2θ_c` across, meeting the surface in a circle `r = d·tan θ_c`
round the point above the eye `d` deep. A line of sight further out than
`θ_c` is reflected wholly and meets the bottom (`H` deep) `(d + H)·tan θ`
out. The light let through is `1 − (R_s + R_p)/2` by Fresnel's formulas for
light entering from the air, `((n − 1)/(n + 1))²` reflected straight on and all
of it at the horizon. The index by colour is Cauchy's two terms through the
index at the sodium line (589.3 nm), `n(λ) = n_D + B(1/λ² − 1/λ_D²)`; each
colour has its own rim, `arcsin(1/n(λ))`, and beyond it that colour sees the
mirror. Water 1.333 with `B` = 3140 nm² (the rainbow's water, within a third
of a per cent of Daimon and Masumura's measured water at the rim), glass 1.52
(window glass, the List of refractive indices) with BK7's 4200 nm² (Wikipedia,
"Cauchy's equation"), diamond 2.417 with 13 465 nm², its gemmological spread
of 0.044 between Fraunhofer's B and G lines (Wikipedia, "Diamond";
"Dispersion (optics)", §"In gemology") through Cauchy's terms. The eye at
least 10 cm from the surface and the bottom, the pool 0.5–10 m deep, the
index 1.1–2.5.

**What it shows** (water 1.333, the eye 2 m deep in a pool 4 m deep). The
rim at 48.6°, the window 97.2° across (Wikipedia: "97°") and 4.54 m wide on
the surface, 1.13 times the depth each way: 2.27 m at 1 m deep. The sky
squeezed towards the rim: its upper half (45° to 90°) in the middle 32°, the
lowest 10° within 1.0° of the rim (0.98°), the lowest 20° within 3.8°.
Straight up 2.0 % is reflected, 98 % gets in; from 10° above the horizon about
two thirds (0.65), from 5° two fifths (0.42), from the horizon nothing. The
mirror shows the bottom from 6.8 m out. The rim for blue (F, 486.1 nm) at
48.4°, for red (C, 656.3 nm) at 48.7°: a fringe 0.29° wide where only red
still comes through. Glass: 41.1°, 82.3° across, 4.3 % straight up; diamond:
24.4°, 48.9° across, 17 % straight up, 1.82 m wide at 2 m.

**The page.** "Dive deeper, look up": the pool in section, to a fixed scale
(13 m of surface), the air, the water and the bottom with a tick every metre;
the sky's rays at 0°, 15°, …, 75° on both sides (the 30° one on the right the
sun's, golden, the sun drawn where it starts), bent at the surface towards the
eye, each in the water as bright as the light it lets in, the horizon's dashed;
three of the eye's lines on each side beyond the rim, dashed in turquoise,
mirrored down to the bottom; the surface bright over the window and turquoise
beyond; the eye, dragged up and down (`holdTouch`), with its depth. Beside it
the view looking up, equidistant (equal angles from the vertical equally far
from the middle), coloured from the light that reaches the eye at each angle:
for each of the colour module's 81 wavelengths the sky's daylight (a 6500 K
body, as white as the screen) times what the surface lets in at that colour,
plus a dim bottom times what it reflects, through the CIE observer
(`simulate/colour.ts`); rings every 15° of the sky's height, crowding to the
rim, the sun at 30°, the bottom's metre lines in the mirror. Under them the
rim stretched out, from 1° inside blue's rim to 0.4° past red's, the two rims
marked in their colours. Sliders for the depth (0.1–3.9 m) and the index
(1.1–2.5), and water, glass and diamond (index and dispersion; the index
slider keeps the dispersion). The answer is held: a status with the window's
width on the surface and its angle, and where the mirror starts, and the tiles
"width" and "whole angle", until the eye moves or the reader asks; the other
tiles: the critical angle, the lowest 10° at the rim, the share reflected
straight up, the fringe. "The trick": where a point of the sky is seen under
water over its height, against where it stands without the water, and the
light let in, for the index chosen. The preview sinks the eye from 0.5 m to
3.5 m and back over 12 s. Topics "light" and "geometry", no lesson (geometry
and Snell's law, no equation of motion). **No route**: the defaults carry the
pool; the port (`simulate/window.ts`) is held to the engine over seven pools
(the page's; water just under the surface of a shallow pool; glass; diamond at
1 m; a thin liquid of 1.1 without dispersion; the densest and most dispersive
the engine takes; the eye at the deepest pool's bottom): the figures, what the
eye sees at ten angles from straight up past both rims to 89.9° (never on a
rim, where an arcsine's sine may round to either side of one), the sky's
elevations, the light let in at eight heights, the index and the light at five
wavelengths, to 10⁻⁹.

**Joins the experiment of the week** on `FIFTH_SERIES`, with the fifth series.

**Left out, and said:** waves (a rippled surface breaks the window up); the
sky's own brightness and colour (every part as bright, and white); the
water's blue and the light it scatters, which veils the window in murky
water; the diving mask, which puts air in front of the eye; the sun's glitter.
The view's colours put the bottom's dim light into the window where the
surface reflects it, the engine's figures do not.

**Checked by** `tests/unit/test_experiment_window.py`: every figure above; the
horizon at the rim and the zenith straight up; Snell's law there and back for
seven heights; the source's 47.6° and 44.8° for 80° and 70° in the air; the
light let in against Fresnel's sine and tangent laws by hand, falling towards
the horizon to nothing; sky inside the rim and mirror beyond, the bottom at
`(d + H)·tan θ`; red let in and blue mirrored between the two rims, one rim
without dispersion; the materials' constants, diamond's 0.044 back from its
`B`; the refusals; the six checks and what their words say.
`window-page.test.tsx`: thirteen legends, the answer held until asked or the
eye moves, 4.54 m and 2.27 m, glass and diamond, the mirror's six lines and
the sky's 24, the critical angle's "Set it up".

**Its checks** (six, `domain/checks/window.py`), the sources fetched on
2026-12-03: `critical`, where the page's view turns from sky to mirror,
halved 80 times between 30° and 70°, 48.6066°, against `θc = arcsin(n₂/n₁)`
and its 48.6° for water (Wikipedia, "Total internal reflection", §"Critical
angle"); `span`, the window's 97.21°, against "whose angular diameter is twice
the critical angle" (the same article, §"Everyday examples") and "a 97° angle
of view below water" (Wikipedia, "Snell's window"); `squeeze`, a point 20°
above the horizon seen 3.78° inside the page's rim, against the article's
"the image of a point 20° above the horizon is 3.8° from the edge of Snell's
window", by Snell's law by hand; `radius` (derived), where the cross-section's
horizon ray meets the surface, 2.27 m, against the cone and `tan θc = r/d`;
`straight_up`, 2.04 % reflected at the window's middle by the general
formulas, against Fresnel's normal-incidence `R₀` (Wikipedia, "Fresnel
equations", §"Normal incidence") and the window's brightness falling "to
nothing at the circumference/horizon" (Wikipedia, "Snell's window"); `fringe`
(derived), the page's 0.2916° between the red and the blue rim against
0.2906° from Daimon and Masumura's measured water at 20 °C (Appl. Opt. 46,
3811, 2007, their Sellmeier formula through RefractiveIndex.INFO) at
Fraunhofer's C and F lines (Wikipedia, "Abbe number"), within half a per cent
(the page's Cauchy water stands 0.0003 below the measured at the sodium line,
and its spread differs by 0.35 %), the fringe itself named by the "Total
internal reflection" article ("the color-fringing of the edge of Snell's
window"). The brief's "Snell's window radius `r = d·tan θc`" has no source
that states it, so the case is derived; the brief's 97° holds (97.2°, and the
Snell's window article also says "about 96 degrees" in its first line, which
the page does not quote).

## The chair and the wheel (`experiments.swivel`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #1). A chair
turns freely on its column; the visitor sits on it and holds a bicycle wheel
by handles at both ends of its axle, spun with the axle upright. Tilting the
axle turns the chair; upside down it turns about twice as fast as with the
axle level; brought back, the chair stops again, almost. The museum's
"Drehstuhl mit Velokreisel" (EG, Mechanikum: a swivel chair with a bicycle
wheel, "wie sich drehende Räder des Fahrrads im System verhalten, mit dem sie
verbunden sind") and "Drehstuhl mit elektrischem Doppelkreisel" (two motor-driven
discs; "Drehen sie beide in die gleiche Richtung, gleicht der drehbare Stuhl den
Drehimpuls des Kreisels aus … je nachdem wie geneigt oder gekippt der Kreisel
gehalten wird") show the same thing, so "inspired by" holds. The page's title,
"Der Stuhl und das Rad", and its prose echo neither description.

**The model** (`domain/experiments/swivel.py`). About the vertical only the
bearing's friction acts from outside, so `L_z = I_c(θ)·Ω + I_w·ω·cos θ` changes
only by it. The wheel: the rim with its tyre a thin hoop, `I_w = m·r²` about the
axle, `m·r²/2` about a diameter; its bearing free, so the spin's part along the
axle, `ω`, is kept (the hands turn the axle, not the wheel about it). What
turns with the chair: `I₀`, the chair and the seated person without the arms,
assumed (2.0 kg·m²: no published measurement of a seated person about the
vertical was found; a rough sum of segments, trunk with head 0.55, thighs
forward 0.74, shanks on the foot ring 0.84, chair 0.1, gives some 2.2); each
arm a rod from the shoulder `(±s, 0)` to the hub `(0, d)`, `m_a·(s² + d²)/3`
(3.5 kg, a twentieth of 70 kg as the platform's arms, `s` = 0.20 m); the rim
carried round at `d`, `m·d²`; and the tilted wheel's own turn about the
vertical, `(m·r²/2)·sin² θ`, which the brief's `I_c` asked to say how it is
counted: it is naught upright and upside down, whole when level, so level the
chair turns at `I_w·ω/(I_c + m·r²/2)`, a little less than half the flip's
`2·I_w·ω/I_c`. The hands turn the axle (sideways, about the line from the
column to the hub) towards the tilt asked for at most half a turn a second;
the bearing's friction, a steady 0.1 N·m (assumed), takes from the chair's part
`h = L_z − I_w·ω·cos θ` towards naught and never past it, and `L_z` changes by
what it took and nothing else (so without friction it stays the very number it
started as, and a wheel brought back upright leaves the chair at exactly 0).
One step a frame, a sixtieth of a second; the friction's step is exact. The
hands' torque turning the axle at `θ̇` is `I_w·ω·θ̇` (τ = Ω × L for the axle
turned across itself), its vertical part `I_w·ω·θ̇·sin θ` the push the chair
gets; the loop's push over a step is the upright part given up in it over its
time.

**What it shows** (2 kg of rim at 33 cm, three turns a second, the hub 50 cm in
front). `I_w` = 0.218 kg·m², `I_w·ω` = 4.11 kg·m²/s; `I_c` = 3.18 kg·m²
upright, 3.29 level. Turned over from rest the chair turns at 0.41 turns a
second (2.58 rad/s), the way the wheel spun at the start; level at 0.20, so the
flip is 2.07 times as fast. Turned over in a second, the hands give 12.9 N·m;
the chair then holds 10.6 J, which only the person's muscles can have given
(the wheel's spin is what it was). The replay (over after a second, held ten,
brought back): the bearing has taken 1.05 kg·m²/s, so brought back the chair
turns backwards at 0.053 turns a second until it stops some ten seconds
later; turned over and held, it stops after 82 s. Arms out (70 cm) the flip
gives 0.31 turns a second, pulled in (45 cm) 0.44; pulling the wheel in while
the chair turns speeds it by the ratio of the inertias, as on the platform.
Two turns a second at 45 cm: 0.29. Without friction the chair keeps its turn
while the wheel is held over and stops exactly when it is back.

**The page.** "On the swivel chair": the person from the front, the view
turning with the chair, the wheel edge-on with a coloured spoke's end sliding
along it, the arms (bent at the elbow when the hands are near) to both
handles, the upper handle to take (`holdTouch`; dragged to either side, drawn
to that side, the engine taking the tilt's size); the chair from above, the
floor's 24 marks still, the seat with a mark, the person, the wheel an ellipse
`r·|cos θ|` across, an arrow round the seat as long as the turn is fast (a view
group). "Umdrehen" aims the axle upside down, or back if it is past level;
sliders for the tilt asked for (0–180°), the wheel in front of the body (45–70
cm, live) and its spin (1–5 turns a second, a new start). The answer held until
the wheel has been over or the reader asks; the chair's turn, the tilt, the
torque in the hands, the torque on the chair, the chair's angular momentum
and the wheel's upward part (the two add up to `L_z`); under them the chair's
turn against the tilt, from rest without friction, the tilt now marked.
"Change the exhibit": the rim (1–4 kg), the chair and seated person (1–4
kg·m²), the bearing (0–0.5 N·m), with `I_w`, `I_w·ω`, `I_c` and the stop.
"The trick": the flip against level, `Ω = 2·I_w·ω/I_c`, the hands' torque and
the chair's energy, the replay chart (the turn and the tilt against time);
without friction its paragraph says the chair stops exactly. Topic "angular
momentum", no lesson. **No route**: the defaults carry the wheel and the chair;
the port (`simulate/swivel.ts`) is held to the engine over four builds (the
page's; 45 cm, no friction, five turns; 70 cm, a 4 kg rim at 30 cm, 4 kg·m², 1
N·m; a wheel at rest on the lightest chair, 2 N·m) at seven tilts, seven uneven
frames with the reach changing (one of a whole second), three runs (the replay;
level and halfway back; wishes changed before the axle gets there) and the
figures, to 10⁻⁹. The preview: over after a second, back after six, from rest
after ten.

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

**Left out, and said:** the spokes and the hub, the wheel's bearing, the arms'
own motion while tilting, the handles' offset from the hub, air; the twist
across the hands feel while the chair carries the tilted wheel round
(`Ω·I_w·ω·sin θ`, 5 N·m level at the default build), left out of the readout;
`I₀` and the friction assumed, and said so.

**Checked by** `tests/unit/test_experiment_swivel.py`: every figure above; an
arm's rod summed piece by piece against `m_a·(s² + d²)/3`; `L_z` kept to 10⁻¹³
under six changing wishes, and the turn at every tilt the turn from rest; the
push the torque times the sine of the step's middle tilt; the energy
`(2·I_w·ω)²/(2·I_c)` and the loop's chair having it; the stop after 82 s and
the steady fall; what the bearing took the chair's backward turn; the arms
pulled in by the inertias' ratio; the hands' half turn a second landing on the
wish; the refusals; a wheel at rest; the checks and the figures their words
give. `swivel-page.test.tsx`: eleven legends, the trick's figures, the answer
held until asked, "Umdrehen", the wheel pulled in and a slower wheel, a case's
"Set it up".

**Its checks** (five, `domain/checks/swivel.py`), the sources fetched on
2026-12-10 (HyperPhysics, the UT Austin demonstration page, LibreTexts and
Wikipedia's article read verbatim from their HTML; the OpenStax passages read
from the book's pages, the parallel-axis one as the platform's check quotes
it): `wheel`, `I_w·ω` = 4.105 kg·m²/s against the hoop's `m·r²` (Wikipedia) and
`L = Iω` (OpenStax Eq. 11.9); `flip`, the loop turned over without friction,
2.585 rad/s, against HyperPhysics' "The man and the stool begin to rotate with
angular momentum twice that of the wheel", with OpenStax's conservation, the
chair's `I_c` summed here with the arms by the parallel-axis rule; `level`,
1.250 rad/s, the kept vertical part with the hoop about a diameter; `push`, the
loop's largest push, 12.892 N·m, against `θ̇·I_w·ω` = 12.898 from Tatum's
`τ = Ω × L` and OpenStax's bicycle wheel, within the step's `sin x/x`
(4.6·10⁻⁴ for 3°); `bearing`, 2.270 rad/s ten seconds after a flip began
against `(2·I_w·ω − τ_f·t)/I_c` with OpenStax's `dL/dt = Στ` and the UT Austin
note "This does not work perfectly because there is friction in the stool
bearings". Four are derived (all but `wheel`). What checking found against the
brief: the conservation law holds as written once `I_c` carries the tilted
wheel's `(m·r²/2)·sin² θ`, and with the spin `ω` the absolute one along the
axle (kept by a free bearing); "twice as fast" upside down against level is
2.07, a little more than twice, for that reason; `Ω = 2·I_w·ω/I_c` holds with
`I_c` the upright value; `I_w = m·r²` and the gyroscopic `I_w·ω·θ̇` hold. No
OpenStax page states the stool and the wheel (its §11.4 has the bicycle wheel
held in the hands only); HyperPhysics and the demonstration pages do. No
source for a seated person's moment of inertia about the vertical was found
(Santschi, DuBois and Omoto's AMRL report was not reachable); 2.0 kg·m² is
assumed, and the page says so.

## The millstone in a circle (`experiments.mill`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #2). Heavy
wheels stand upright on a circular track, each on a level axle hinged to an
upright shaft; turned, they roll round and press on the track harder than they
weigh, whichever way round. The museum's "Kollergang" (EG, Mechanikum: three
brass wheels turned round like a carousel, each a gyroscope on its own axle;
"Verändert sich ihre Position, reagieren die Räder mit einer Kippbewegung
(Präzession). Dadurch wird der gefederte Untergrund nach unten gedrückt.")
shows the same thing, so "inspired by" holds. The page's title, "Der Mühlstein
im Kreis", and its prose echo neither its title nor its description: `de-CH`
calls the machine "Kollermühle" (Grammel's and Wikipedia's word), the track
"ruht auf Federn".

**The model** (`domain/experiments/edge_mill.py`). One wheel, a solid disc
(`I_s = m·a²/2`, a millstone) or a thin ring (`m·a²`), its middle `R` from the
shaft, its axle level and hinged at the shaft at the height of its middle, free
to rise and fall. Rolling without slipping, `ω = Ω·R/a`. Its spin `L = I_s·ω`
lies along the axle and turns with the shaft: that takes `L·Ω` about the level
line through the hinge, square to the axle; the hinge gives none about it, so
the track does, `ΔN·R = L·Ω`, `ΔN = I_s·Ω²/a`. The lever is `R`, as the brief
guessed, and `R` cancels. Exact for the level axle hinged at the wheel's
height, not only for a fast wheel: the wheel's own turn about the vertical keeps
its direction, and the pull to the middle acts at the hinge's height (held in
the tests to the angular momentum about the hinge as a vector, the transverse
inertia in it, differentiated numerically). Both ways round the same, `Ω²`.
The hinge pulls the axle in by `m·R·Ω²` and holds it down by `ΔN`: the scale
under the track reads `m·g + ΔN`, the shaft is lifted by `ΔN`, the mill as a
whole weighs no more. `ΔN/(m·g) = k·a·Ω²/g`, `k` ½ or 1, the mass and `R`
gone; twice the weight at `Ω₂ = √(g/(k·a))`. Closed forms, no time loop.

**What it shows** (a stone disc of 50 cm and a tonne, 80 cm from the shaft,
30 turns a minute). The wheel turns 48 times a minute, 1.6 times the shaft;
`L` = 628 kg·m²/s, `L·Ω` = 1974 N·m, `ΔN` = 2.47 kN, 25.2 % of the weight: the
scale reads 1252 kg. The pull to the middle is 7.9 kN. A ring of the same mass
50.3 %, 1503 kg. Twice the weight from 59.8 turns a minute, the ring from
42.3. Magnus's wheel (20 cm, 100 a minute) 111.8 % more. Turned the other way
the same; still, the weight alone.

**The page.** "The mill": from above, the track, the shaft, two wheels on their
axles with their tread rolling, each wheel's spin as an arrow along its axle
(in one way round, out the other, full length from a turn a second), and the
crank to drag (`holdTouch`; the shaft follows the hand, its turn is the hand's
smoothed over a quarter of a second and kept on release); from the side,
square to an axle and a little from in front, the shaft, the hinge, the wheel
(a disc filled, a ring with four spokes) with a mark on its rim, its piece of
track on a scale reading the push in kg, the push stacked grey `m·g` and
coloured `ΔN`, at the hinge `ΔN` up and `F` out, all to one scale, the largest
90 px (a view group). Start/Pause: paused, the mill stands and presses with its
weight alone. Sliders: the shaft's turn (−120 to 120 a minute, below zero the
other way; it starts the mill), the wheel's radius (0.1–1 m), its distance from
the shaft (0.3–2 m), its mass (50–3000 kg), disc or ring. The answer held until
the shaft has gone once round or the reader asks. Tiles: the scale, more than
the weight, the wheel's turn, the gyroscopic torque, the pull to the middle,
the pull on the shaft upwards, twice the weight from. The chart: the push
against the turn both ways, the weight dashed, the mill now marked. "The
trick": `ΔN/(m·g) = k·a·Ω²/g`, disc and ring at the set turn, `Ω₂`, Magnus's
example, the turn for twice the weight against the radius for both. **No
route**: the defaults carry the mill; the port (`simulate/mill.ts`) is held to
the engine over five builds (the page's disc and its ring, Magnus's wheel on a
light build, a 100 t ring at 5 m at −600 a minute, a toy at rest), each turned
at six rates, to 10⁻⁹. Topics "angular momentum" and "equilibrium", no lesson.
The preview turns the mill at 30 a minute.

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

**Left out, and said:** the wheel's width (a wide cylinder cannot roll on a
circle without slipping across, which is what grinds; German Wikipedia's
"Kollergang": clean rolling needs cones with their tips on the shaft), the
axle's mass (Grammel, *Der Kreisel*, 1920, §14: it adds about half its weight),
rolling resistance, the drive's torque, air, the track's give and the tilt of
the axle it brings (the museum's wheels tilt, its sprung track sinks; the
page's track is stiff and its scale reads the force), a steady turn only. Each
wheel has its own hinge: on one stiff axle through the shaft two wheels ask
equal and opposite torques of it, which only bend it (Grammel §14: on the
two-runner mills it "sucht … die Mittelachse zu biegen"; only "in der
gelenkigen Ausführung" does it raise the pressing).

**Checked by** `tests/unit/test_experiment_mill.py`: every figure above; the
push from the vector angular momentum about the hinge to 10⁻⁸; `ΔN·R = L·Ω` for
four builds; the share free of the mass and the track, linear in `a`, square in
`Ω`; the ring twice the disc; twice the weight at the engine's `twice_rpm` for
both; at rest the weight alone; the refusals; the checks and the figures their
words state. `mill-page.test.tsx`: fourteen legends, the model's, the trick's
and Magnus's figures, the scale at 1000 kg standing and 1252 kg turning, the
answer held until asked and the same at −30, the still verdict at 0, a ring and
twice the mass, Magnus's case's "Set it up".

**Its checks** (six, `domain/checks/mill.py`), the sources fetched on
2026-12-10 (Dourmashkin's and Tatum's LibreTexts pages, OpenStax and
Wikipedia's "List of moments of inertia" read verbatim from their HTML, German
Wikipedia's "Kurvenkreisel" from its wikitext and rendered page): `spin`,
`ω` = 5.027 rad/s (48 a minute), against Dourmashkin's grain mill (MIT 8.01,
Example 22.5) `ω = ΩR/b`; `magnus`, a wheel of 0.2 m at 100 a minute,
`ΔN/(m·g)` = 1.118, against "Kurvenkreisel" § Kollermühle, `N/G = r/(2g) ψ̇²`
and "Bei r = 0,2 m und einer Drehzahl von 100/min übersteigt die Normalkraft N
bereits die Gewichtskraft" (Magnus, *Kreisel*, 1971, p. 98, as Wikipedia gives
it); `twice`, the engine's 59.81 a minute against Dourmashkin's `Ω = √(2g/b)`
for a wheel pressing with twice its weight; `ring` (derived: `N = Cψ̇²/r` with
the loop's `C = m·r²`), 0.5032; `couple` (derived: Tatum's `τ = Ω × L`, `L =
I·ω` of the cylinder, over the lever `R`, with Dourmashkin's hinge and its
"downward force F₁"), 2467 N; `pull`, 7896 N, against OpenStax's `F_c = m r
ω²`. What checking found against the brief: `ΔN = I_s·ω·Ω/R = I_s·Ω²/a` holds as
written, with the lever `R` for an axle hinged at the height of the wheel's
middle, and exactly (with the axle level the transverse inertia drops out, as
Magnus's `ρ₀` does at `cos θ = 0`); "turning the other way changes both signs"
holds. Klein and Sommerfeld's *Theorie des Kreisels* was not fetched. Grammel's
*Der Kreisel* (§14, archive.org's text of the scan) was read and gives the
hinge's importance and the stiff axle's bending, but its worked example (a
1000 kg runner at a turn a second pressing with 2240 kg) does not follow from
its own inputs and formula (`M` = 1215 mkg against the printed 1120), so no
case stands on it.

## The whirring disc (`experiments.disk`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #3). A heavy
disc or ring of steel spun on a smooth, slightly concave base rolls round on
its edge ever flatter, its whirr rising, and then lies still all at once
(Euler's Disk, the toy). The museum's "Magischer Ring" (Innenhof: "Kommt nicht
zur Ruhe, dieser Ring … Der dreht sich, dann rollt er, gerät ins Taumeln und
dann, irgendwann, doch noch – liegt er.") shows the same motion with a large
ring, and its "Kreisel in der Schüssel" (discs in a flat, slightly curved
bowl that "eiernd zu Boden gehen") with discs on a concave base, so "inspired
by" holds. The page is "Die surrende Scheibe" (`en` "The whirring disc"): the
plan's first title, "Der Ring, der nicht zur Ruhe kommt", was close to the
museum's own first line, and the model is a disc (changed 2026-12-10). The
model is a solid disc, where Moffatt's air works best; under a ring it hardly
works, which the page says.

**The model** (`domain/experiments/euler_disk.py`; the page and the check
module are `disk`, the fingerprint's name). Moffatt's (*Nature* 404, 833
(2000)), as the open sources restate it (the paper itself is behind a
paywall and was not read): a thin uniform disc of radius `a`, mass `M`, in the
steady motion with its centre at rest, small tilts throughout. The contact
runs round at `Ω² = 4g/(a·α)` (exactly `Ω²·sin α = 4g/a`, `k = 1/4`), the face
turns at `Ω·α²/2` (exactly `Ω(1 − cos α)`), the energy is
`M·g·a·α + ½·(M·a²/4)·(Ω·α)² = (3/2)·M·g·a·α`, a third of it motion. Moffatt's
air in the wedge, `Φ = π·μ·g·a²/α²`, gives `α³ = α₀³ − (2π·μ·a/M)·t`:
`α = A·(t₀ − t)^(1/3)`, `A = (2π·μ·a/M)^(1/3)`, `Ω ∝ (t₀ − t)^(−1/6)`, flat at
`t₀ = α₀³·M/(2π·μ·a)`. The turns in closed form, `φ = (6/5)·Ω₀·t₀·(1 − (1 −
t/t₀)^(5/6))` and the face's `(Ω₀·α₀²·t₀/3)·(1 − (1 − t/t₀)^(3/2))`. The run
ends where the centre's fall `a·|α̈| = (2/9)·a·A·(t₀ − t)^(−5/3)` reaches `g`,
`τ = (2a/9g)^(3/5)·(2π·μ·a/M)^(1/5)` before `t₀` (Moffatt's criterion); from
there the disc lies flat. The toy: 3.75 cm and 400 g (Bildsten, from Moffatt's
figure); the page's other sizes the toy scaled, mass with the cube of the
radius. The air at 20 °C, `μ = 1.82·10⁻⁵ Pa·s` (Wikipedia's "Viscosity",
`2.791·10⁻⁷·T^0.7355`, 1.821·10⁻⁵). Nothing stepped, no lesson.

**What it shows** (the toy from 10°). It whirrs at 12.3 Hz at the start and
lies flat after 495.9 s (8 min 16 s); 38.5 mJ, a third in motion; a second
before the end 1.26° and 34.7 Hz; it leaves the table 1.46 ms before the end,
at 0.14° and 103 Hz, after 7332 rounds of the contact and 62 of the face. The
exact steady motion is 0.25 % faster at 10°, 0.6 % at 15° (the sliders' top).
From 5°: 62.0 s; 141.1 s at 2 cm (60.7 g), 881.6 s at 5 cm (948.1 g). At a
quarter of the tilt the contact runs round twice as fast.

**What measurements found.** The page says it in words only (the tilt falls
otherwise than Moffatt computes, the end comes sooner than the air alone
gives, the air brakes most in the last seconds in a thin layer) and gives
one figure, the toy's tested 496 s against the measured 150 s; the
measurements' exponents stand here, with their sources, and not on the page,
whose prose states only what a test asserts. Moffatt's air is not what
stops a real disc. In a vacuum a disc spins hardly longer (van den Engh,
Nelson and Roach, *Nature* 408, 540 (2000), through Wikipedia; Petrie, Hunt
and Gray, *Am. J. Phys.* 70, 1025 (2002)); a ring loses its energy as fast as
a disc (Petrie et al.; Thorne et al. 2026's steel annulus shows rolling
friction throughout); the tilt falls with `n = 2/3` (Easwar et al., *PRE* 66,
045102 (2002)), `n = 1/2` (Caps et al., *PRE* 69, 056610 (2004)) or 2/3 early
and 1/2 late (Leine, *Arch. Appl. Mech.* 79, 1063 (2009)), as Thorne et al.
list them; Thorne, Zareei, Mahadevan, Rubinstein and Amir (arXiv:2603.14520,
2026) find `n = 0.46 ± 0.04` in the last 0.1 s, close to Bildsten's
boundary-layer 4/9 (*PRE* 66, 056309 (2002)), and no clear Moffatt 1/3; air
drag dominates the last seconds, rolling friction the rest. The toy spins
"for up to 150 s" (Thorne et al.); Moffatt's air from 10° gives 496 s, more
than three times that. Moffatt's own estimate, "about 100 seconds" for the toy
(Physics World, 20 April 2000; Ruina's comment, "a total shuddering time of
100 seconds"), needs a start of about 5.9° in his formula, a start no source
we read states; the page does not repeat it.

**The page.** "The disc on the plate": the disc from the side, 20° from
above, on a flat plate (the toy's mirror drawn flat, as the model takes it),
and from straight above, with the circle its contact runs round dashed, the
contact a dot, a mark on its face a line from the middle (a view group, both
at 2000 px a metre, the disc drawn a tenth of its radius thick). While the
contact runs faster than about a tenth of a turn a frame, the top view draws
its arc in a sixtieth of a second of the clock and the side view the disc in
eight places across it, as a camera with that exposure would. The disc waits
tilted until "Spin it" (or Run); speeds a twentieth, real time and twenty
times (the default, the whole run in 25 s); "The last 10 s" sets the clock ten
seconds before `t₀` at real time. The status, the answer held until the disc
lies still or the reader asks ("Higher": from 12.3 to 103 Hz, still after
495.9 s), the time since the spin and until it lies still, the tilt, the whirr
`f = Ω/2π`, the mark's turns a minute, the energy; under it the whirr against
time to the lift-off, 400 points crowded to the end, the clock marked.
"Change the disc": the start tilt 3–15° and the radius 2–5 cm, with the mass,
`t₀`, the whirr at the start and at the end, the lift-off and the rounds.
"The trick": the energy, the air's finite time, the tilt and the whirr against
the time left on two logarithmic axes (two straight lines), the lift-off, what
measurements found, the 496 s against 150 s. Topic "angular momentum", no
lesson. **No route**: the defaults carry the disc; the port
(`simulate/disk.ts`) is held to the engine over six discs (the toy from 10°
and 3°, the page's smallest at 15° and largest at 3°, a tiny heavy disc at 1°
and a wide light one at 20°) at ten times each (the start, shares of the run,
a hair before the lift-off, the lift-off, past it, `t₀`, past `t₀`), the tilt
up to `t₀` itself, the energy, the figures, and the scaled toys, to 10⁻⁹.

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

**Left out, and said:** everything but Moffatt's air: rolling friction and
slipping at the contact, the boundary layer the air forms in a wider gap
(Bildsten), the disc's thickness and rounded edge, the concave base, the spin
from upright and the wobble about the steady motion; small tilts throughout.

**Checked by** `tests/unit/test_experiment_disk.py`: every figure above; the
whirr against `Ω² = 4g/(aα)` and the exact steady motion's 0.25 % and 0.6 %;
the energy and its third in motion; the energy lost at Moffatt's
`π·μ·g·a²/α²` by a difference of the engine's energy, to 10⁻⁵; `α³` falling
in a straight line; the exponents 1/3, −1/6 and the face's 1/2 over six
decades of the time left; the lift-off where the fall reaches `g`; the closed
turns against a midpoint sum of `Ω` and `Ω·α²/2` to 10⁻⁸; lying still from the
lift-off on, turned as far as it went; 496 s against the 150 s measured; the
scaled toys; the air's viscosity from the formula; the refusals; the six
checks. `disk-page.test.tsx`: fourteen legends, the trick's figures, the
answer held until asked, the last 10 s, a smaller disc, a case's "Set it up".

**Its checks** (six, `domain/checks/disk.py`), the sources fetched on
2026-12-10, Wikipedia's from the articles' wikitext, the arXiv papers from
their HTML: `steady`, the page's whirr at the start, 12.32 Hz, against
Bildsten's "Ω² = 4g/aα" (with Thorne et al.'s Eq. 1 and Wikipedia's
`Ω² = g/(ak sin α)`, `k = 1/4`, quoted beside it); `energy`, 38.51 mJ, against
Bildsten's "E = 3Mgaα/2" (with Thorne et al.'s "1/3 of the energy is
kinetic"); `tilt_law`, the slope of `ln α` over `ln(t₀ − t)` between 10 s and
10 ms before the end, against `n = 1/3` (Thorne et al.'s restatement of
Moffatt, Eq. 3, with `A = (2πηR/m)^(1/3)`); `whirr_law`, the same for `Ω`,
against −1/6 (Wikipedia; Bildsten's "Moffatt's scaling, which had an exponent
of −1/6"; Thorne et al.'s `n_Ω = −n_θ/2`); `stop`, the toy from 5°, 62.0 s,
against Wikipedia's `t₀ = α₀³M/(2πμa)` with `μ` from the "Viscosity" article's
formula at 293.15 K; `lift_off`, the toy scaled to 2.5 cm, where the second
difference of the engine's tilt alone reaches `g`, 1.344 ms before the end,
against Wikipedia's `τ` and Bland-Hawthorn and Sudiwala's Eq. 19, within
2.3·10⁻⁷ (the difference's own error), with Physics World's "about 100 times
per second" beside it (this disc: 112 Hz; the toy: 103 Hz). None derived. What
checking found against the brief: the relations held (`Ω² sin α = 4g/a` for
the uniform disc, `E ≈ (3/2)·M·g·a·α`, `α ∝ (t₀ − t)^(1/3)`,
`Ω ∝ (t₀ − t)^(−1/6)`); Wikipedia's "precession rate … power law with exponent
approximately −1/3" is the measurements', not Moffatt's; Wikipedia's figures
for the toy at the breakdown ("τ is about 10⁻² seconds … α … approximately
0.005 radians and … Ω, is about 500 Hz") do not follow from its own `τ`
formula with the toy's 3.75 cm and 400 g (1.46 ms, 0.0025 rad, 647/s = 103 Hz,
which agrees with Physics World's report of Moffatt), and Ruina reads
Moffatt's 500 as 500/s, "misprinted as 500 Hz"; the page uses neither. The
brief's spin time "over 100 s" is the measurements' (up to 150 s, typically
some 120 s, Thorne et al.); Moffatt's model gives that only from about 6°, so
it is the page's comparison, not a check.

## The balancing forks (`experiments.forks`)

**The exhibit** (2026-12-11, the sixth series, `docs/plan.md` #4). Two table
forks pushed into each other by their tines, a toothpick wedged between the
tines, its tip laid on a glass's rim: the forks hang beside the glass in the
air and stay there; nudged, they rock back; the toothpick's part over the
glass can be burnt away to the rim. The museum's "Gabelstapler" (EG,
Tinkering) has one line of description, that a fork is for more than eating
and balances well, and its picture shows a heap of forks hooked into each
other on a small wooden block: the same principle, but not this trick (no
toothpick, no glass). So "inspired by" holds only loosely, and the page's
title, "Die balancierenden Gabeln", and its prose echo neither the museum's
title nor its line.

**The model** (`domain/experiments/balance_forks.py`), a side view of rigid
bodies, the rim's point the pivot. Every part is placed in the body's frame,
from the rim along the toothpick outwards (`x`) and across it (`z`). Each fork
is straight in the side view, leaving the toothpick at the joint, `crossing_m`
out from the rim, at `angle_deg` below it, back towards the glass: its head (6
cm, a block 1 cm high) and its handle (a rod), its mass spread evenly along
it. The two forks lie one behind the other: for a swing about the rim, whose
axis runs across the side view, only how far each part lies along and across
the toothpick counts, so the side view is exact for that swing. The toothpick
runs from the joint back across the rim into the glass; burnt, it ends at the
rim. The centre of mass `Σ mᵢrᵢ/Σ mᵢ`; it can hang only while the centre lies
below the toothpick's line (`z_S < 0`), since the rim pushes on the toothpick
only from below: then it rests at `tan θ₀ = x_S/(−z_S)` (outer end down for
`θ₀ > 0`), the centre `d` straight below the rim; above the line no tilt of
less than a right angle brings it below the rim, and it tips. The moment of
inertia about the rim is each part's own plus `mᵢrᵢ²` (Steiner); a small
swing is the compound pendulum's `2π√(I/(m·g·d))`, and the nudge's swing a
cosine about the rest (`swing_rad`, undamped). The friction the rim must give
to hold the toothpick where it rests is reported, `μ ≥ |tan θ₀|`; sliding is
not modelled. Nothing is stepped, so the port (`simulate/forks.ts`) is closed
forms only.

**The values.** The fork is the ZWILLING Nova dinner fork (07141-002-9) as
its maker's page states it, "Net weight: 0.038 kg", "Length of product: 20.5
cm" (zwilling.com, read 2026-12-10), close to the "about 35 grams" Chad Orzel
gives for the forks of this trick (ScienceBlogs, 2007, read). The head's 6 cm and its
1 cm height, and the mass spread evenly along the fork, are assumed: no maker
gives a fork's balance point. The toothpick is assumed: 6.5 cm, 2 mm thick,
birch at about 650 kg/m³, 0.13 g (Orzel: "less than one gram"). Wood on glass
has no friction coefficient in any table found (Wikipedia, the Engineering
ToolBox, engineersedge), so the page never says where the toothpick slides.
It gives the friction needed, and from 0.05 on (the coordinator's review,
2026-12-11: "hält" for a rest that needs μ ≈ 4 misled) its verdict is not
"Es hält" but "Es hängt nur, wenn der Rand … mit einer Haftreibungszahl von
mindestens μ hält", μ the engine's figure. The 0.05 is a choice, named here
and in the page's `LEANING_FRICTION`: the line between a toothpick nearly
level (the page's build needs 0.014, a tilt of 0.8°) and one leaning on
friction (0.05 is a tilt of 2.9°), not a property of wood or glass.

**What checking found while building it.** The brief's references held:
Wikipedia's "Center of mass" (the weighted average, the plumb line, "The center
of mass (C) settles below its support (P)"), "Mechanical equilibrium" (a
minimum of the potential stable) and "Pendulum (mechanics)" (`T = 2π√(I_O/(m g
r⊕))`), all read from their wikitext. The brief's model kept the forks'
handles "back towards the glass"; built so, the handles' ends always reach as
far behind the rim as the tines reach out past it, to two tenths of a
millimetre: the middle of each fork hangs under the rim with the common
centre, the toothpick's 0.13 g the only difference. Orzel's "a hundred
microns or so" for the burnt toothpick is his estimate for "less than one
gram"; with 0.13 g the centre moves 35 µm, and mostly down, away from the
toothpick's line, not towards the tines. Steve Spangler's instructions
("Both handles will be curving downward below the rim of the glass and the
toothpick will be almost horizontal", read) agree with the page's rest.

**What it shows** (the joint 5 cm out from the rim, the forks 60° below the
toothpick). Two forks and a toothpick, 76.1 g (76.13); the centre of mass
0.12 cm behind the rim along the toothpick and 8.86 cm across it, 8.9 cm
straight below the rim at rest; the toothpick almost level, its outer end
0.8° up (−0.787°); the tines 5.0 cm out past the rim, the handles' ends 5.0 cm
back behind it and 17.8 cm below; a small swing takes 0.72 s (0.7186); the
rim must hold it with a friction of 0.01 (0.014). Burnt back, the toothpick's
1.5 cm over the glass, 30 mg, go: the centre moves 35 µm, the tilt 0.002°.
Hung straight down (90°), the forks tilt the toothpick 26°, and the rim needs
a friction of 0.49. With the handles 20° up the centre lies 3.5 cm above the
toothpick: it tips. The further out the joint, the more the toothpick tilts
outer end down. The 5° nudge's real swing is longer than the closed form's
by `A²/16`, 0.05 %.

**The page.** "Hang the forks": the glass (a tall wine glass, drawn), the
toothpick on its rim and the two forks from the side (the one behind drawn
fainter), a grip at the handles' ends that turns the forks (−30° to 100°) and
one at the joint that moves them along the toothpick (1 cm to its 6.5 cm),
each a slider for a screen reader (the arrow keys: 1° or 5°, 1 or 5 mm) and
taken with `holdTouch`; the same two as sliders. The drawing at its rest, or
swinging after "Anstossen" (5° either side, on the frames' clock) until "Zur
Ruhe"; "Abbrennen" takes the toothpick's part over the glass (a new joint
brings a new toothpick). The centre of mass, a dot, with the vertical through
the rim, held back until the reader has moved, nudged or burnt something, or
asks; the verdict under the drawing: "Es hält" while the rest needs a
friction below 0.05, "Es hängt nur, wenn der Rand … mindestens μ hält" from
there on (straight down: 0.49, 26.0°), "Es kippt" with the centre of mass
above the toothpick. Tiles: the tilt
(outer end down), how far the forks reach out past the rim and the handles
back behind it, the centre below the rim (held), the period, the friction
needed. "The trick": the reach and the drop, the burnt toothpick, the forks
straight down, and the height of the centre above the rim against the tilt
for the forks as set and with the handles 20° up, a valley and a hill. Topic
"equilibrium", no lesson. **No route**: the defaults carry the forks, the
toothpick, the joint and the angle; the port is held to the engine over ten
builds (the page's, burnt, straight down, out from the glass at the
toothpick's end, along the toothpick, 30° up, 20° up and burnt, the joint
nearest the rim, a steep rest, another fork and toothpick), their parts'
places, centres, heights at eight tilts, swings and figures. The preview
swings the page's forks 6° either side.

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

**Left out, and said:** the toothpick sliding along the rim (the friction it
needs is given), the rim's roundness, the swing dying away, turning about the
vertical and rocking sideways, the glass and the table in the handles' way
(the handles pass the glass on either side in the drawing), the forks
bending, a fork's real shape (its mass evenly spread, its head a block).

**Checked by** `tests/unit/test_experiment_forks.py`: the fork's and the
toothpick's values; the centre as two even forks and the toothpick, a fork's
head and handle summing to its middle; the rest straight below the rim at
8.9 cm, 0.8° up, friction 0.01; reach and drop; the rest the lowest the
centre can hang, `h = −d·cos(θ − θ₀)` at four tilts; no rest with the centre
on or above the toothpick, 3.5 cm above with the handles 20° up; the moment
of inertia against rods about their ends; the period 0.72 s, against a swing
stepped by Runge–Kutta at 0.1 ms to 10⁻⁵ from 0.5°, and longer by `A²/16`
from 5°; the swing's cosine; the burnt toothpick's 30 mg, 35 µm and 0.002°;
straight down 26° and 0.49; the tilt growing with the joint's distance; the
handles' ends as far back as the tines out over twenty builds; the refusals;
the checks and their figures. `forks-page.test.tsx`: the model's figures and
eleven legends, the answer held until asked, tipping with the handles up,
the nudge and the rest, burning and a new toothpick, the grips on the keys,
the trick's figures, two cases' "Set it up".

**Its checks** (five, `domain/checks/forks.py`), every source read on
2026-12-10 from Wikipedia's wikitext and quoted verbatim: `centre`, 8.862 cm,
the engine's heads and handles against two whole even forks and the
toothpick by `R = Σ mᵢrᵢ/Σ mᵢ` ("Center of mass": a system of particles; a
symmetric body's centre at its symmetry; the weighted average of simpler
shapes), exact; `rest_tilt` (derived), −0.787°, against the plumb line
through the rim and "The center of mass (C) settles below its support (P)",
`tan θ₀ = x/(−z)`; `stable` (derived), the forks straight down, the curvature
of the engine's potential at its rest by a second difference against
`m·g·d = 0.0850 N·m/rad` ("Mechanical equilibrium": a positive second
derivative is stable), to 10⁻⁶; `period` (derived), 0.7186 s against the
compound pendulum's formula with rods about their ends (`m·ℓ²/3`), the
toothpick about its middle (`m·L²/12`), the head's height as a plate's
`(h² + w²)/12`, moved by the parallel axes ("List of moments of inertia",
"Parallel axis theorem"), exact; `burnt` (derived), 35.0 µm, the toothpick's
part over the glass as a negative mass ("Center of mass": "objects with
holes, which can be accounted for as negative masses"), exact. The fork's
data are the maker's page, not a case: no source states a balanced fork's
tilt or period.

## Leonardo's bridge (`experiments.leonardo`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #5). Equal
wooden sticks woven so that each pair of long ones rests at its ends on two
crossbars and carries a third on its middle span a ditch and carry a walker,
nothing nailed, tied or notched. The museum's "Leonardo Brücke" (OG 1,
Mathemagie: a bridge of a few boards, no screws, nails or string, with
Leonardo's letter of 1483 to Ludovico Sforza) shows the same thing, so
"inspired by" holds. The page's title, "Leonardos Brücke", and its prose
echo neither its title nor its description: the page names the Codex
Atlanticus, not the letter, and says "Nichts ist genagelt, gebunden oder
verleimt".

**The model** (`domain/experiments/leonardo_bridge.py`), the bridge from the
side, each pair of long sticks one strip, every crossbar a circle, all `d`
thick, a long stick reaching one thickness past the crossbar it rests on (its
two end contacts `ℓ = L − 2d` apart), a stick lying on each bank as the outer
pairs' support. A pair lies under its own crossbar and on the two at its ends,
so the row bends by the same `θ` at every crossbar and the crossbars lie on a
circle: `R(1 − cos θ) = 2d`, `2R sin θ = ℓ`, `tan(θ/2) = 4d/ℓ`, the span
between the bank sticks `2R sin((n + 1)θ/2)`. Past a half circle,
`(n + 1)θ > π`, the arch would curl in under its own feet: the engine refuses
it. The forces: every stick rigid, at each contact a push square to the long
stick and a friction along it, and under each crossbar, lying flat on its pair
and not rolling, how far the push stands off the middle: `7n` unknowns against
`6n` equations of balance (along, across, turning, for every pair and every
crossbar). Statics leaves `n` of them open; the engine takes the state that
needs the least friction, `min ½ΣF²`, one linear solve of the equations with
their Lagrange multipliers (Gaussian elimination, partial pivoting, at most 208
equations for sixteen crossbars). The walker stands on the crossbars, the weight shared between the
two either side by the lever rule; the sticks weigh `ρ·π(d/2)²·L`, pine's
500 kg/m³ or nothing. At each contact the friction needed is `|F|/N`, against
wood on wood's 0.25 (smooth) to 0.62 (rough) dry and 0.2 wet (Wikipedia's
"Friction" table): smooth, rough, slips, or apart where a push would have to
pull (never found in the page's range; idle where nothing is carried).

**What checking found while building it.** The brief's geometry ("from stick
length, thickness and the number of members") had no source that states
`tan(θ/2) = 4d/ℓ` for round sticks; it is derived here from the stacking, and
held to a school kit's printed span and height (below). Humenberger's
didactic material on the "Leonardo-Brücke" (Kepler-Symposium Linz 2008, read)
gives the circle and, for flat boards of another layout (the Freiburg one, with
merged crossbars), `L/2 = b/2 + 2d/tan α + 2d/sin α + b/(2cos α)`; its kink
for thin boards is twice this model's, so it is not this layout and no case
stands on it. The brief's "each member a beam on three contacts, solved member
by member" is the paper's flat model: Aummonier et al. (*C. R. Mécanique* 353,
2025) put every force vertical and get the lever chain `C_N = F(N + 1)/4`
(odd), `B_N = FN/4` (even) under the middle; the engine gives it to 10⁻⁵ for a
bridge bent 0.57° a crossbar. With the arch's real bend statics alone does not
decide: three models were tried. Round crossbars that may roll make the system
square: determinate for an even number of crossbars, but for an odd number a
self-stress (the arch squeezed tighter) and a mechanism (the crossbars rolling
alternately while the bridge sways) appear, and an off-centre walker finds no
balance at all. Equal stiffness of every contact across and along (the
least-work state of all the forces) gave pushes that pull and frictions of 10
and more. Contacts rigid across and soft along, the crossbars seated flat,
gave the paper's chain exactly in the flat limit and frictions of 0.2 to 0.7
for built bridges: kept.

**The sideways push at the banks is not a result** (asked by the coordinator,
2026-12-10, before taking the exhibit in). What the banks carry down follows
from statics alone, the whole bridge balanced about one bank (639 N each for
the page's bridge, whatever the friction does). How hard and which way it
pushes them sideways depends on how the friction divides, so on the closing
rule: the least-friction state presses the bank sticks 81 N towards the gap
(the outer sticks slope down onto them; the rolling-crossbar model, too, gave
inward), the least squares of all the contact forces balances the same bridge
with 768 N outward (`test_statics_fixes_what_the_banks_carry_down_…`, with
`balance` exposed for it; that state needs a friction of 5.6 and one push
near nought, so it is the worse model, but statics does not rule it out). No
source read gives the sign: Aummonier et al. put every reaction vertical
("the reaction forces are supposed to all be aligned with the direction z"),
the kit and Humenberger say nothing of it, Wikipedia only that the bridge is
held "solely by the compressive forces from its own weight and the friction".
So the page draws and states only the pushes down and says that the sideways
share, and its direction, depend on how the friction divides; the engine still
reports `left_thrust_n` and `right_thrust_n` (the port is held to them). The
brief's "the arch's horizontal thrust as statics gives it" has no answer here;
the lever case holds the banks' pushes instead.

**What it shows** (twelve sticks 2 m long, 8 cm thick, pine, a 70 kg walker in
the middle). The reach 1.84 m, the bend 19.7° a crossbar, the circle 2.725 m,
the span 4.13 m, the height 1.09 m; the twelve sticks weigh 60.3 kg. Each bank
takes 639 N down. The bridge needs a friction
of 0.41: it holds on rough dry wood, not on smooth or wet. Six and nine sticks
hold on smooth wood (0.25 and 0.22); fifteen slip (0.68): with these sticks the
longest bridge that holds is twelve sticks, 4.13 m, though the half circle
allows 24 and 5.45 m. From twelve sticks up the contact that needs the most
friction is where the outer pairs rest on the bank sticks, and it grows with
every pair. Half as thick, the bend is 9.5°. The span grows with every pair,
by less each time. The push under a crossbar stays within half a thickness of
its middle wherever the bridge holds.

**The page.** "The bridge": from the side, the banks and their sticks, the
pairs in two colours by family, the crossbars as circles, a dot at every
contact (its area the push, green within smooth wood's friction, amber within
rough wood's, red beyond), the push down on each bank stick as an arrow, and the
walker (not to scale), dragged along the crossbars (`holdTouch`) or moved with
the arrow keys as a slider; from above, the woven pattern, odd pairs outside,
even ones inside, each crossbar over its own pair and under its neighbours'
ends, not to scale across (it docks beside the side view on a phone). The
verdict under the side view. Sliders: the sticks (6 up to the half circle, in
threes), their length (0.2–4 m), their thickness (0.5 cm up to 8 % of the
length, where three crossbars still fit), the walker (0–150 kg); the sticks
with their weight or weightless. The answer (how far these sticks go) held
until the sticks are changed or the reader asks. Tiles: span, height, bend,
wood in all, friction needed (warning past 0.62), the push down on a bank, the
strongest contact. "The trick": the bend for these sticks and for half as
thick, the span growing by less with every pair until the friction runs out,
the banks' pushes down, fixed by statics, and the sideways share left open,
and a chart of span and friction needed against
the number of sticks, the two wood lines and the bridge now. **No route**: the
defaults carry the bridge; the port (`simulate/leonardo.ts`) is held to the
engine over seven sticks and ten bridges (the page's, its walker over a bank
and a heavy one off centre, the flat bridges of the checks, the kit, the half
circle, short heavy sticks that slip, sixteen crossbars, an idle bridge), every
force and place compared against the largest of its row, to 10⁻⁹. Topics
"equilibrium" and "geometry", no lesson. The preview walks the walker from bank
to bank and back in ten seconds.

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

**Left out, and said:** the width (each pair one stick, every crossing counted
half), tipping and twisting sideways, the sticks bending and the wood crushing,
the bank sticks giving way, what happens once a contact slips (the page only
says where friction falls short), the flat seat's own shape (the contacts stay
those of round sticks), rolling crossbars. That statics leaves the forces open
is said on the page, and that the least-friction state is a choice.

**Checked by** `tests/unit/test_experiment_leonardo.py`: every figure above;
the circle, `θ` and `R` from the stacking, every contact one thickness from its
pair's axis on the side the layout puts it; the flat limit; the half circle and
its refusal; the recurrence for 2 to 9 crossbars to 5 · 10⁻⁴; flat, a pair's
ends each half its middle's push; every pair and crossbar balanced along and
across and the whole bridge about a bank recomputed from the forces; the
walker's lever shares; the banks' pushes down the same under a second closing
rule whose sideways push points the other way; the verdicts and the idle
bridge; the refusals; the checks and the figures their words state.
`leonardo-page.test.tsx`: eleven
legends, the model's and the trick's figures, rough at twelve, slips at
fifteen, smooth at nine, the answer held until asked, the walker on the keys,
the weightless sticks, the kit's "Set it up".

**Its checks** (five, `domain/checks/leonardo.py`), the sources fetched on
2026-12-10: Aummonier et al.'s PDF read verbatim; Wikipedia's "Lever" from its
wikitext; the Winkler kit's instructions from their PDF. `odd`, 980.66 N under
the middle crossbar of three, against `C_N = F(N + 1)/4`, to 10⁻⁴ for the
bend; `even`, 980.64 N under a middle crossbar of four, against `B_N = FN/4`;
`lever`, the right bank's 513.2 N for the weightless page's bridge with the
walker halfway out, against `F_B/F_A = a/b` (exact); `kit_span` (derived), the
kit's 10 lime strips of 240 × 15 × 10 mm and 5 crossbars 5 mm thick as round
sticks of 7.5 mm, 0.613 m against "eine Spannweite von ca. 60 cm"; `kit_height`
(derived), 0.145 m against "eine Bogenhöhe von ca. 15 cm", both to 5 %.
Wood's friction is a table's range, not a case: no source gives a friction a
built Leonardo bridge needs. Not found: a published build of round poles with
their count, length, thickness and span.

## The trapezoid window (`experiments.trapezoid`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #6). A flat
window, one end twice as tall as the other, its bars painted in the
perspective of a rectangle seen at a slant, hangs on a thread and turns
steadily one way; seen with one eye it swings to and fro instead, its tall end
always in front (the Ames window; Ames, *Psychological Monographs* 65 (7),
1951, as Project LITE cites it). The museum's "Das Trapezfenster" (its
Explorer, "OG 2 | Licht und Sicht": a window drawn in perspective, a trapezoid,
turning on a nylon thread, that seen with one eye changes direction after half
a turn) shows the same thing, so "inspired by" holds. The page's title, "Das
Trapezfenster", is the thing's plain German name and the museum's title as
well (the series' plan chose it); its prose echoes neither the museum's
subtitle ("Halbe Drehung vor, halbe zurück") nor its description. The chair (`experiments.perspective`) is kin but
another illusion: there one picture is three still things; here one turning
thing gives a picture whose only reading is a swing.

**The model** (`domain/experiments/ames_window.py`; the page's name
`trapezoid`). A flat window `w` wide, its ends `h₁` and `h₂ = k·h₁` high,
turning about a vertical axis through its middle `D` from the eye, the eye
level with the window's middle and looking at the axis. Its turn `α` is
measured from the tall end pointing at the eye. The picture is the central
projection onto a pane `f` = 1 m before the eye: an end at `(x, z)` appears at
`f·x/z`, `f·h/z` tall. The eye takes it for a rectangle: in a rectangle's
picture an end `y` tall is `f·H/y` away, so each end slides along its line of
sight to equal height, `(x/y, f/y)·H`, the short end back, the tall end
forward, and the direction between them is the believed turn `β`, whatever `H`
(`believed_rad`, from the picture alone). Worked out, `tan β = sin α/(cos α +
D/D₀)` with `D₀ = (w/2)·(h₁ + h₂)/(h₁ − h₂)`: the believed tall end is a point
running round a circle seen from a point `D/D₀` from its middle. Beyond `D₀`
that point is outside: the believed window swings through `2·arcsin(D₀/D)`,
centred on the tall end pointing at the eye, and turns back where `cos α =
−D₀/D`, where it stands square on the true window; nearer, it turns all the
way round, unevenly. `D₀` is the distance from which the tall end turned
straight away appears as tall as the short end turned straight at the eye. The
bars are painted as the equal panes of a rectangle (`1/y` straight in the
pane's count, so at `k·t/(1 − (1 − k)·t)` of the width from the short end);
the composition of two projective maps is one, and in every picture the bars
stand exactly where the believed rectangle's equal panes would (held in the
tests at 120 turns of four windows): the rectangle is the painted window's
picture throughout, not only at its ends. Closed forms, no time loop.

**What it shows** (60 cm wide, its ends 40 and 20 cm high, the eye 1.2 m from
the thread, five turns a minute). `D₀` = 0.9 m, `D/D₀` = 4/3. It swings
through 97.2°, 48.6° to either side, and turns back when the true window
stands at 138.6° and 221.4°, its tall end passing behind. Square-on it is
taken for a rectangle turned 53.1°, its tall end 36.9° from pointing at the
eye. Turned straight away, its tall end still appears 1.2 times as tall as the
short end (3.33 times turned straight at the eye), and to the eye it then
points straight at it, as it does when it truly does. In the model the swing
back is quicker than the swing on: 2.8 s of the twelve against 9.2 s.
Nearer than 0.9 m (0.8 m) it turns all the way round; a rectangle (`k` = 1)
turns as it turns. The swing narrows with distance and with a stronger taper:
at 1.2 m a taper of 0.65 already turns.

**The page.** "The window turns": three squares, a view group. From above as
it turns: the circle the ends run on, the thread, the window as a bar with its
tall end a coloured dot, the two lines of sight to its ends, the eye below a
break (the 1.2 m are not to scale, the window's circle is). From above as the
eye takes it: the believed window at the window's own width on the thread,
turned to `β`, and the stretch it swings over shaded. What one eye sees: the
picture on the pane, the window's outline, its three bars and the middle line,
the tall end's edge coloured, the thread above; scaled to the largest picture
at this distance. Run/Pause, Restart, the turn speed (1–20 a minute); the
answer (the status and the swing's tiles) held until the window has gone once
round or the reader acts or asks. Tiles: the true angle, the believed angle,
tall to short in the picture now, the swing, where it turns back. The chart:
the believed angle over a whole turn, the turning points marked. "Change the
window and the eye": the taper (0.3–1, 1 a rectangle), the eye's distance
(0.5–4 m); tiles `D₀`, the slant seen square-on, one turn. "The trick" charts
the picture's tall-to-short ratio over a turn for the window and for a
rectangle as wide, as tall and as far, against the line at 1: the rectangle's
ends change places twice a turn, the trapezoid's never. Topic "perception", no
lesson. **No route**: the defaults carry the window; the port
(`simulate/trapezoid.ts`) is held to the engine over seven windows (the page's,
a rectangle, the page's at 0.8 m, a strong taper at 4 m, a wide weak one at
3.5 m, the page's just beyond `D₀`, the engine's small corner) at ten turns,
their ends, pictures, five points along each picture and believed turns, the
bars, the believed path and the figures, to 10⁻⁹. The task said "no port"; the
page computes every number it shows sixty times a second, so it has one, as
the siren's and the galton board's closed forms do. The preview shows the two
views from above; its picture is taken 2.5 s in, the tall end at 165°.

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

**Left out, and said:** the second eye, whose disparity shows which end is
nearer, and the eye's focusing up close, both weakening the illusion (Project
LITE: it swings "viewed either monocularly from a short distance or
binocularly from a large distance"); the eye's guess of the window's size and
place, which change as it swings (Project LITE: "the window also appears to
change size and shape"; the rectangle with the same picture, centred at the
thread's distance, would grow and shrink some sixfold over a turn, so the page
draws it at the window's width and the model claims only its direction); the
painted shadows and the thread; an eye off the axis or off the middle's
height; how far people really see it swing, which Wikipedia says "varies with
the dimensions of the trapezoid" and which no fetched source gives for a
window like the page's.

**Checked by** `tests/unit/test_experiment_trapezoid.py`: the picture's ends
by similar triangles at 120 turns of five windows; the believed turn from the
picture against the closed form; the believed rectangle's equal panes against
the painted bars' picture; the tall end taller in the picture all the way round
beyond `D₀`, the ends changing places twice nearer and the believed window
square-on there, equal at `D₀` turned away; no turn beyond `D₀`, one nearer, a
rectangle as it turns; the swing and the turning points as the sampled
extremes, the believed window square on the true one there, less than 180°; the
swing narrowing with distance and taper; the bars at 1/7, 1/3 and 3/5; every
figure above; the refusals; the checks and their words' figures.
`trapezoid-page.test.tsx`: three views, ten legends, the model's and the
trick's words, the answer held until asked and then 97.2° and 138.6°, the
first two cases' "Set it up" (180°: 1.20 and 0°; 90°: 37° and 2.00), the eye
at 0.8 m turning, a rectangle, a faster turn.

**Its checks** (five, `domain/checks/trapezoid.py`), the sources fetched on
2026-12-10 (Wikipedia's "Pinhole camera model", "Perspective (graphical)" and
"Ames window" from their wikitext, the Exploratorium's exhibit page and Project
LITE's sheet as published): `farthest` (derived), the tall end turned straight
away still 1.2 times as tall in the picture, by similar triangles (the pinhole
model's `y = f·x/x₃`, rendered from its `<math>` as text in the quote, and
perspective's "objects appear smaller as their distance from the observer
increases"); `slant` (derived), square-on the rectangle turned 53.13°, the
short end slid to twice its distance by hand (the Exploratorium: "your brain
assumes that all windows are rectangular and that the shorter edge is always
the edge farthest away"); `oscillates`, the believed window's turns over one
true turn, 0, counted a tenth of a degree at a time (Wikipedia: "misperceived
to be oscillating"; Project LITE: one eye from a short distance); `swing`
(derived), 97.18°, the believed angle's highest less its lowest found by a
golden-section search over the engine's values, against the tangent from a
point outside a circle (Wikipedia: "less than 180 degrees … varies with the
dimensions of the trapezoid"); `reversal` (derived), 138.59°, where that
search finds the top, against `cos α = −D₀/D` ("It seems that the rotation
stops momentarily and reverses its direction"), to 10⁻⁶ since a flat top's
place is known to about the square root of a float's precision. What checking
found against the brief: "Ames 1951" holds (Project LITE cites the monograph;
Wikipedia dates the discovery 1947); "one eye" holds, with Project LITE's
"or binocularly from a large distance"; "the moments where the picture's two
ends are equal are where the swing reverses" does not: while the window
swings the picture's ends are never equal (that is why it swings), and the
believed window turns back where it stands square on the true one, `cos α =
−D₀/D`; equal ends happen only nearer than `D₀`, twice a turn, where the
believed window is square-on and turns on through. "Swings through half a
turn" holds only as a bound: the swing is `2·arcsin(D₀/D)`, under 180°, as
Wikipedia says. Ames's monograph itself was not fetched.

## The distorted room (`experiments.room`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #7). A room
seen with one eye through a peephole in its front wall: a straight back wall,
two square windows, a tiled floor. A child in the right corner looks taller
than an adult in the left one, and a person walking along the back wall grows
or shrinks. The room is built askew so that it gives a rectangular room's
picture (the Ames room). The museum's "Verzogener Raum" (its Explorer, "OG 1 |
Kopfwelten": a room seen through a peephole in which a younger brother looks
taller than his older sister, its floor, back wall and windows askew, one eye
seeing depth only poorly, sizes judged against the room) shows the same
thing, so "inspired by" holds. The page's title, "Der verzogene Raum", is the
series' plan's and close to the museum's own title; the short name is
"Verzogener Raum". The prose echoes neither the museum's subtitle nor its
description. The chair (`experiments.perspective`) and the trapezoid window
(`experiments.trapezoid`) are kin: there one picture is three still things, or
a turning thing is read as a swing; here one picture is two rooms, and the
eye reads sizes against the wrong one.

**The model** (`domain/experiments/ames_room.py`; the page's name `room`). A
pinhole eye at the peephole, looking straight in: `x` to the right, `y` up
from the eye, `z` away from the peephole's wall. The rectangular room the eye
believes is `W` wide, its back wall `D` away, `H` high, the eye `e` above its
floor. The real room is that room with every point slid along its line of
sight, `P' = λ·P`, by `λ = 1/(1 + a·x)`: one projective map keeping every line
through the eye, so walls stay flat, edges straight and the picture the same.
`λ = 1` on the middle line, where the real back wall crosses the believed one;
the slant `a = (2/W)·(ρ − 1)/(ρ + 1)` puts the far corner (left) `ρ` times as
far from the peephole as the near one, at `(ρ + 1)/2` and `(ρ + 1)/(2ρ)` of the
believed corners' distance. The real back wall runs away at a slant, the floor
`y' = −e·(1 − a·x')` drops and the ceiling `y' = (H − e)·(1 − a·x')` rises
towards the far corner, both tilted sideways only; the side walls stay square
on the front wall. A person `h` tall at the back wall, placed by where the eye
sees them along it, stands `z' = λ·D` deep; their picture on a pane `f` before
the eye is `f·h/z'`; read at the believed wall, `D` away, they seem
`h_s = h/λ` (`seen`). Two people in the corners seem their true ratio times
`ρ`. Closed forms, no time loop.

**What it shows** (4 m wide, the back wall 3 m from the hole, 3 m high, the
hole 1.5 m up, `ρ` = 2). The far corner stands 4.5 m deep (5.41 m from the
hole), the near one 2.25 m (2.70 m); the back wall turned 26.6° from square on,
floor and ceiling tilted 14.0° each; the room 4.5 m high in the far corner,
2.25 m in the near one. The adult, 1.80 m, in the far corner: a picture 0.40 m
tall on a pane 1 m before the eye, seeming 1.20 m. The child, 1.20 m, in the
near corner: 0.53 m, seeming 1.60 m, a third taller than the adult. The adult
walked to the near corner seems 2.40 m; in the middle, everyone seems as tall
as they are. At the slider's end, `ρ` = 3, the wall turns 36.87°, the near
corner is 2 m high (the adult still fits, 0.2 m to spare), the child there
seems 1.80 m and the adult in the far corner 0.90 m.

**The page.** "Through the peephole": two views, a view group. The peephole's
view (320 × 240, the pane from −1 to 1 m across): ceiling, side walls, floor
with its chequered tiles, the back wall and its two windows, each point the
real room's projected onto the pane, the frame clipping what lies outside;
the adult and the child as figures, the child with a child's larger head,
labelled. The room from above, at one scale for every slant up to the
slider's end: the real room with its floor's tiles (the cross lines a fan),
the back wall and its windows, the rectangular room dashed, the lines of
sight through the corners, the peephole, each person's line of sight and a
ring where the eye takes them to stand. Either person is dragged along the
back wall in either view (`holdTouch`): in the peephole's view the picture's
place is the place along the wall (`u = f·x/D`), from above the pointer's
nearest point on the real wall and the line of sight through it. Beside them
the answer (held until the room is tried or the reader asks), the switch
"Raum verzogen" (off: the room is the rectangular one and both are as tall as
they are; the slant is kept), a slider for each person's place (0 to 4 m from
the far corner as the eye sees the wall), and the tiles: the adult and the
child as they seem and their ratio (held), each one's distance from the hole.
"Den Raum verziehen": the far corner's distance over the near one's (1 to 3)
and the tiles: both corners' distances, the wall's slant, the floor's tilt,
the height in each corner. "The trick" charts how tall the adult and the
child seem at each place along the back wall of the room as distorted, the
middle marked where the walls cross. Topics "perception" and "geometry", no
lesson. **No route**: the defaults carry the room and the two people; the
port (`simulate/room.ts`) is held to the engine over six rooms (the page's, a
rectangular one, `ρ` = 3 and 4, a wide shallow low one with the eye low, a
narrow deep tall one with the eye high): figures, corners, windows, 45 real
points and their pictures each (the front wall's without), and people of
three heights at five places, the corners included, to 10⁻⁹. The task said
"no port"; the page answers every drag with new pictures and heights, so it
has one, as the trapezoid window's closed forms do. The preview has the adult
walk from the far corner towards the child and back in 8 s; its picture is
taken 0.4 s in, the adult barely out of the far corner.

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

**Left out, and said:** the second eye and a moving head, which see the true
distances (Wikipedia: the peephole "forces the observer to use one eye … It
prevents the observer from moving"); focusing, different in the near and the
far corner; the lighting, which a real room keeps even; the pupil, a point
here; people as upright lines against the back wall, where real ones stand a
little in front of it and have a width. How large people really seem: the
model gives the picture and the height the rectangular room makes of it.
Measured (Gehringer & Engel 1986, as the blog post the `disc` case quotes
reports it), a 30 mm disc in the near corner was matched in the far one,
twice as far, by a disc larger by 21.61 mm under the peephole's conditions
(the illusion's size, "with 30mm equal to a 100% effect", where the picture
alone asks for 60 mm): about 72 % of the full effect; it fell to 7 mm with
both eyes and a free head and to 2.6 mm walking about. The page says this in
words only ("large but less than the picture gives, and smaller still with
both eyes and a free head"), since no test holds those figures.

**Checked by** `tests/unit/test_experiment_room.py`: every point of the real
room on the rectangular room's line of sight and with its picture, over a grid
through six rooms; walls flat, the back wall `z' = D·(1 − a·x')`, floor and
ceiling tilted sideways only, side walls square on the front; the far corner
`ρ` times as far as the near one, the walls crossing on the middle line, the
corners at `(ρ + 1)/2` and `(ρ + 1)/(2ρ)`; a person's picture `f·h/z'` and
the height seen `h·D/z' = h/λ`, their feet on the believed floor line; two
people in the corners seeming their true ratio times `ρ`; a person growing
all the way along the wall, linearly in the place the eye sees; a rectangular
room showing everyone as they are; the windows square, halfway up, a quarter
of the width from the middle; every figure above; the refusals; the checks
and their words' figures. `room-page.test.tsx`: two views, eleven legends, the
model's and the trick's words, the answer held until asked and then the child
1.60 m and the adult 1.20 m, the room's tiles, the switch to a rectangular
room (1.80 m and 1.20 m, the wall at 0°), the adult walked to the near corner
(2.40 m), the slider's end (36.9°, 2.00 m, the child 1.80 m, the adult
0.90 m), the wall case's and the child case's "Set it up".

**Its checks** (five, `domain/checks/room.py`), the sources fetched on
2026-12-10 (Wikipedia's "Pinhole camera model" and "Ames room" from their
wikitext, the Exploratorium's exhibit cross reference "Distorted Room", the
blog post "Runeson, the Ames Room and the Irrelevance of Equivalent
Configurations" on *Notes from Two Scientific Psychologists* (2010), which
reports Gehringer & Engel, *J. Exp. Psychol.: Hum. Percept. Perform.* 12
(1986) 181, and Ittelson's *The Ames Demonstrations in Perception* (1952) as
archive.org's text of the scan): `picture`, the adult in the far corner, a
picture 0.40 m tall, `f·h/z` with the corner's depth worked by hand (the
pinhole model's `y = f·x/x₃`, rendered from its `<math>` as text in the
quote, and "the relative size of projected objects depends on their distance
to the focal point"); `disc`, 60 mm in the far corner to look like 30 mm in
the near one, twice as far, as the measurement's room had it ("The far corner
was twice the distance of the near one, so a disc at A should be actually
60mm diameter to look like the 30mm disc at B"), from the engine's two
pictures; `child` (derived), the child seeming 1.33 times as tall as the
adult, `(h_c/h_a)·ρ` (Wikipedia: one eye, a giant in one corner and a dwarf in
the other); `sight_lines` (derived), at `ρ` = 3 no angle at the eye between a
real point and its rectangular one over the corners, the windows' and the
tiles' corners (Wikipedia: "the image projected onto the retina … is the same
as that of an ordinary room"; Ittelson: "any particular pattern of retinal
stimulation … can be provided by an infinite number of external
configurations", the OCR's line breaks joined; the Exploratorium: the far
wall "recedes", its tiles and frames "proportioned so that the far wall looks
as if it were the opposite wall of a cube"); `wall` (derived), at `ρ` = 3 the
back wall turned 36.87°, `tan γ = 0.75`, the corners worked by hand (the
Exploratorium). What checking found against the brief: "the far corner about
twice as far" holds as one room's build, not as a rule: Wikipedia gives no
ratio ("one corner of the room is farther from an observer than the other"),
the measurement's room had twice; "one eye" holds (Wikipedia, the
Exploratorium, Ittelson: "Each room is viewed monocularly from the proper
point"); "picture height ∝ height/distance" holds on a flat pane for the depth
`z`, which for two corners at the same angle off the middle line is the
distance's ratio too; the rest is the model's construction and is marked
derived. Ames's patent and Gehringer & Engel's paper themselves were not
fetched.

## Your birthday in π (`experiments.pi`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #8). A computer
station: type six digits, a date of birth say, and it finds them among the
decimals of π. Written as day, month and year, a date is six digits
(`DDMMYY`, 15.07.1970 is 150770) or eight (`DDMMYYYY`). Inspired by "Geburtstag
in Pi" in the Technorama's Explorer (OG 1, "Mathemagie"): "Diese
Computerstation findet jede sechsstellige Zahlenkombination. Zumindest beträgt
die Wahrscheinlichkeit dafür 99 Prozent. Denn, durchforstet werden zehn
Millionen Stellen nach dem Komma." The same exhibit. Its "99 Prozent" is
cautious: for random digits six given digits stand in ten million decimals
with 99.995 %, and of the million six-digit strings some 45 are missing on
average (`1 − e^(−10)`). The page searches a tenth of that, a million, where
six digits are found with 63.2 % and eight with 1.0 %, and says why; the title
"Ihr Geburtstag in π" and the short "Datum in π" keep clear of the museum's
own.

**The digits** (`domain/experiments/pi_digits.py`). The first million decimals
are computed on the server, the standard library only, by the Chudnovskys'
series (each term some 14.18 decimals, 70 515 terms) summed by binary
splitting: below 64 terms the halves are Python's integers, above them
`decimal`'s whole numbers in a context as wide as `decimal` goes (exact), whose
products of a million digits take libmpdec's number-theoretic transform; the
square root `1/√10005` by Newton's steps at doubling precision, then one
division, all to 20 guard digits past the million. Measured on the machine it
was written on (2026-12-10, other sessions busy): **about 5 s** for the million
(4.9–5.1 s in three runs; the same series in Python's integers alone took
12.8 s, `decimal`'s own square root 19 s); while it runs, tracemalloc counts a
peak of some 12.5 MB of allocations (the process's peak resident memory rose
from 35.6 to 38.8 MB); the digits kept are a `str` of **1 000 041 bytes** (a
million ASCII digits). `million()` computes
them once per process under a lock: a question while it runs waits for it
(tested with eight threads at once), so no number of questions computes them
twice; the answer cache keeps every date asked. A search is a `str.find`
loop, some 8 ms for a date and the table together.

**The route** `POST /experiments/pi` (under `limit_run`, kept by the answer
cache): a date `{day, month, year}` (the calendar's bounds; 31 April is the
engine's 400) answered with where its six and its eight digits first stand,
how often (overlapping finds counted), their first ten places and twenty
decimals either side, and the five strings of the trick's table. The browser
never loads the digits. The defaults carry the page's first date, 15.07.1970
(150770 from place 142 782, 15071970 not in the million). The fixture writer
posts it, so `test_page_fixtures.py` computes the million once (5 s).

**The chance** (the port `simulate/pi.ts`, held by `engine-cases.json`): for
random digits each of the `N − k + 1` places holds a `k`-digit string with
`10^−k`; the finds are near enough Poisson, `P = 1 − e^(−(N−k+1)/10^k)`. A
string that overlaps itself comes in clumps, so its first find waits longer:
the mean wait is `Σ 10^L` over its borders, the ends that are also its
beginnings, its whole length included (the fair casino's payout of the
ABRACADABRA problem): 1 000 000 digits for 123456, 1 111 110 for 111111,
1 010 100 for 121212, 1 001 000 for 123123. The real digits agree: each digit
stands between 99 548 and 100 359 times; 631 548 of the 10⁶ six-digit strings
stand in the million (63.15 % against the model's 63.21 %, 1.2 standard
errors); of the 36 525 days 1925–2024, 22 986 as six digits (62.9 %) and 331
as eight (0.91 %, the model 0.995 %). And luck: 123456, which waits least, is
not in the first million at all; 111111 stands from 255 945, the six 9s from
762 and again from 193 034.

**The page.** "Look for a date": the kit's date field (`Input type="date"`)
and a random date (1925–2024); the strip of decimals round each find, the six
digits above and the eight below, lit where found, dashed where not, "3."
ahead of the first decimal; the places as figures, the chances held until a
date is searched. "How many places it takes": the chance against the places
searched, logarithmic, six and eight digits, the page's million and the
exhibit's ten million marked (held). What happens: `λ = (N−k+1)/10^k`,
`P = 1 − e^(−λ)`, the four chances as tiles, the station's 45 missing strings,
the real digits' counts. How it is computed: the series and the binary
splitting's join, the once-per-process keeping, the tests. The trick: the
wait `W = Σ 10^L`, a table of five strings (borders, wait from the port, first
place from the server), the clumps, the luck of a single case, the Feynman
point's 0.08 %. Five equations. Topic chance; no lesson. The preview searches
the first thousand decimals the browser computes itself (BigInt, the same
series and splitting, an integer Newton root, held to the engine's first 2000):
the date 230781 lit at place 63, the six 9s at 762.

**Left out, and said:** that π is normal (unproven: the chances are for random
digits, the real ones tested only in their first million); the Poisson
approximation's independence (a little too high for a string that overlaps
itself); a date written another way.

**Checked by** `tests/unit/test_experiment_pi.py`: the first thousand decimals
against Wikipedia's printed ones, the first fifty and the ten digit counts
against the University of Exeter's page, eleven lengths and the first 20 000
decimals against Machin's formula in whole numbers, the millionth decimal a 1,
shorter runs as the million's beginning; the million computed once by eight
threads at once; the search (overlaps, places from 1, the context, the
refusals of anything but 1–12 ASCII digits), the six 9s at 762 and 193 034 and
888888 at 222 299 (Wikipedia), Exeter's 123456 absent, eight 12345s and two
012345s; the date's strings and the calendar; the chance against every row of
four to six digits listed (within 3 %), steepest on a log axis at `N = 10^k`;
the waits against the chain of a string's matched digits solved in exact
fractions; every figure above.

**Its checks** (six, `domain/checks/pi.py`): `feynman`, 762 against Wikipedia's
"Six nines in pi"; `counts`, the ten counts one by one against the University
of Exeter's "Digits of pi" (all ten agree); `million` and `station`, the
page's chance against the Pi-Search page's `1 − (1 − 0.1^d)^N` (D. Andersen,
angio.net, whose table gives 63 % for eight digits in 10⁸ and 99.995 % for
seven, the same ratios), within 10⁻⁵ for the page's `N − k + 1` and
exponential (3.2·10⁻⁶ at a million); `share` (derived), the real 63.155 %
within three standard errors (0.23 %) of that chance, with Wikipedia's
"Binomial distribution" and "Standard error"; `wait` (derived), 1 111 110 by
paying out the fair casino of A. Lelkes's "Martingales and the Optional
Stopping Theorem" (Math ∩ Programming, 2014), `26^11 + 26^4 + 26` for
ABRACADABRA. **What checking found**: the plan's Guibas & Odlyzko (1981) was
not fetched, and Wikipedia's "Penney's game" names their paper but does not
state the wait; the casino's payout, which does, replaced it. A χ² of the
counts was dropped as the `counts` case: swapping a 3 and a 4 leaves it
unchanged. The task's question, "in den ersten Million Stellen", became
"in der ersten Million Stellen". Every quote read on 2026-12-10 (Wikipedia
from its wikitext, the others from their HTML).

## Mozart's dice game (`experiments.mozart`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #9). Two dice, a
table of numbers and a sheet of 176 numbered bars: throw sixteen times, and in
each column of the table the sum names the bar to play; the sixteen bars, one
after the other, are a waltz in C major, 3/8. The print, "Anleitung Walzer
oder Schleifer mit zwei Würfeln zu componiren, so viele man will, ohne
musikalisch zu seyn, noch von der Composition etwas zu verstehen … par W. A.
Mozart … chez N. Simrock à Bonn" (its title page), holds the instructions in
four languages, the table in two parts of eight columns A–H (rows 2 to 12),
and the 176 bars, plate 48. English Wikipedia: "The best-known was published
in 1792, by Mozart's publisher Nikolaus Simrock in Berlin (K. 294d K3 or K.
516f K6). On its cover, the game was attributed to Mozart, but this
attribution has not been authenticated." German Wikipedia: "erst 1793, also
nach seinem Tod verlegt"; IMSLP lists the British Library's copy as "Bonn: N.
Simrock, n.d.(1793). Plate 48." and files the waltz print under K. Anh. C
30.01, noting that the waltz version is not in Köchel's catalogue (K. 516f is
the manuscript of the 176 bars). The page says only "printed by N. Simrock in
Bonn in the 1790s under Mozart's name; that Mozart wrote it has never been
shown". Inspired by "Musikalisches Würfelspiel" in the Technorama's Explorer
(OG 1, "Mathemagie"): "16 Mal würfeln, 16 Takte auswählen … Aus 176 Takten,
in zwei Tabellen angeordnet, durch Würfeln 16 Takte auswählen. Resultat ist –
mit höchster Wahrscheinlichkeit – ein Musikstück, das so noch nie gehört
wurde." The same exhibit; its "höchste Wahrscheinlichkeit" is the page's
chance of the same waltz twice.

**The notes** (`domain/experiments/mozart_dice.py`, `SCORE`). Each bar as
the print has it, treble `|` bass, a note its name and octave and its length
in sixteenths (`c4` middle C), chords joined by `+`, `r` a rest; parsed to
MIDI keys. Taken from Tim Mendoza's `mozart-dice-game` (2016,
github.com/timmydoza/mozart-dice-game, `lib/notes.js`, released into the
public domain under The Unlicense), compared bar by bar with Aswin van
Woudenberg's MusicXML (2023, github.com/afvanwoudenberg/musical-dice-game, MIT,
used only for the comparison), whose repository also holds a seven-page scan
of the Simrock print (plate 48 on its p. 6). The two agreed on 164 bars. Where
they did not, the scan was read again at 600–1200 dpi and decided: bars 13
(c5 g4 e4), 34 (e5 c5 d5 b4 g4), 56's treble (… g4), 75 (d5 + f♯5), 120's bass
(c3 + f♯3 at the end) and 128's bass (g2) as van Woudenberg; 56's and 92's bass
(g2 + g3), 103 (… g4 e4), 119 (e5 c5 g5 e5 c6 g5), 132 (… g4 + b4) and 150's
bass (c3 b2 c3 d3 e3 f♯3) as Mendoza; bar 102 as neither (f♯5 d5, then a4, not
a5 or c5). Column H of the first part: every bar is the same G-major chord
with the bass g2 g3 f3 e3 d3 before the repeat and g2 b3 g3 f♯3 e3 (the second
ending, `SECOND_ENDING`) before the second part, in all eleven (van
Woudenberg's 123 and 127 have b3 a3 g3 f♯3; the scan does not). The table
(`TABLE`) read off the scan's "Zahlentafel"; Mendoza's has 136 for 139 (sum
4, column B of the second part), van Woudenberg's agrees with the scan. Left
out: the ornaments (trills among them) and the slurs.

**The model.** Two fair dice: a sum `S` from `min(S − 1, 13 − S)` of the 36
pairs (`ways`, `chance`). A column's different bars (`groups`): bars with the
same notes, treble and bass, are one, their sums' pairs added, named by the
bar of the likeliest sum. Fourteen columns hold eleven different bars, column H
of the first part one, column H of the second part two (bar 78 at 11 closes
c5 c4 over c3 c2, the other ten c5 over c3 g2 c2): `waltzes()` = 2·11¹⁴ =
759 499 667 166 482, not `naive()` = 11¹⁶ = 4.59·10¹⁶ (121/2 ≈ 60 times more).
`likeliest()`: sixteen sevens, `(6/36)¹⁴·34/36` = 1.21·10⁻¹¹, once in 83
billion; `same_chance()`: `∏ Σ p²` = `(146/1296)¹⁴·(34² + 2²)/36²` =
4.75·10⁻¹⁴, once in 21 trillion; `waltz_chance(sums)` for any waltz (the
exhibit's first: 8.61·10⁻¹⁶). The throws: Mulberry32 (dice's and galton's,
written again), throw `i` of a waltz from draws `2i` and `2i + 1`, the face
`⌊6u⌋ + 1`; waltz `k` of a visit from the seed `seed + k` (past 2³² − 1 from
0); `tally` counts the sums of whole waltzes. The waltz as played
(`performance`, `notes`): the first part twice, its column H the first time as
printed and the second time with the second ending, then the second part once
(the instructions set the repeat sign after the first part only): 24 bars, a
bar in `BAR_S` = 0.75 s (the print gives no tempo), 18 s; a key sounds at
`440 Hz·2^((k − 69)/12)`, middle C 261.6 Hz. Nothing stepped, no lesson.

**What it shows.** The page's first waltz (seed 1787, the year Wikipedia
gives for Mozart's manuscript): 6 + 4 = 10, bar 98, then sums 5, 4, 12, 3, 9,
12, 3 | 7, 10, 10, 7, 3, 6, 7, 8. A thousand waltzes from 1787: 16 000 throws,
433 twos, 2680 sevens (16.75 %, within one standard error, 0.29 points, of a
sixth), 499 twelves.

**The page.** "Try it": the table drawn as the print has it, two parts of
eight columns A–H, the sums down both sides, the latest throw's two dice and
their sum above it, each thrown column's bar lit (the latest strongest), the
next column's letter marked; under it the waltz as a roll of notes, sixteen
bars, treble and bass in two colours, middle C dotted, each bar's number
above, the eighth bar's second ending hollow, a line where the music is while
it plays (it docks beside the table on a phone). Throw, All sixteen, New waltz
(the next seed), +10 waltzes; Listen/Stop once the waltz is whole; **sound**
off at first, then a volume: each note its own short triangle tone with a
plucked decay, handed to the audio clock 0.2 s ahead (`mozart-sound.ts`, the
page's own scheduler; `doppler-sound.ts`'s gliding sines retune and cannot
strike notes), nothing stored. Figures: throws, waltzes, the share of sevens,
held until a waltz is whole: the 7's expected 16.7 % and the different waltzes,
with the answer (2·11¹⁴, not 11¹⁶). The chance of the waltz thrown, as a power
of ten. A chart of how often each sum came in all the visit's throws, bars,
and (held) the expected `N·ways(S)/36`, dashed. "The trick": the sixteen
columns with their counts of different bars, the two short ones coloured; the
likeliest waltz's and the same waltz's chances. Six equations (four in the model, two in how it is computed).
Topics chance and sound; no lesson. **No route**: the defaults carry the seed
and the bar's length; the port (`simulate/mozart.ts`) holds the table and the
score as strings, parses them as the engine does and is held to it bar for
bar, column for column, over five runs (seeds 1787, 0, 1, 2³¹, 2³² − 1; 16, 16,
1, 8, 16 throws), four tallies (one waltz, a thousand, seven across 2³² − 1,
ten from 0) and four waltzes as played, note for note. The preview throws a
waltz at a throw every 0.35 s, each from the next seed.

**Left out, and said:** the print's ornaments and slurs; the 1790s' tuning
(the page plays equal temperament at A = 440 Hz); a repeat of the second part;
dice that are not fair.

**Checked by** `tests/unit/test_experiment_mozart.py`: the table (11 × 16, each
of 1–176 once, the print's example 148 and 84), every voice of every bar six
sixteenths, the waltz in C (first bars on C or E, column H of the first part on
G, the last bars on C and G only); the pairs listed with `itertools.product`;
each column's different bars found again from the score's text; the counts,
the likeliest waltz and the same waltz's chance in exact fractions; the
generator against Mulberry32's first draw and galton's; the exhibit's first
waltz; tallies (across 2³² − 1 too) and the thousand waltzes' 2680 sevens; the
waltz as played (24 bars, the two passes of bar 8 alike in the treble, apart in
the bass); the pitch; every figure above; the refusals.

**Its checks** (six, `domain/checks/mozart.py`, named after the exhibit as
the fingerprint walks it; the engine is `mozart_dice`): `seven`, the 36 pairs
listed, 6/36, against Wikipedia's "Random variable" (§Dice roll, `f_X(S) =
min(S−1, 13−S)/36`); `table_size`, 11·16 = 176 against the engine's table
naming each bar of its score, quoting "Musikalisches Würfelspiel" ("consisting
of 176 one-bar fragments", of the manuscript); `different_waltzes`, 2·11¹⁴
against the engine's count from the notes, quoting the same article ("All
measures except 8 and 16 have different possibilities for each roll … This
gives a total of 2×11¹⁴ = 759,499,667,166,482 different yet similar
waltzes."); `likeliest` and `same_waltz` (derived) by hand from the two
sources and the table's odd bar at 11; `seeded_tally` (derived), the thousand
waltzes' sevens within three standard errors of 1/6 (5.30 %; they lie at
0.50 %), quoting "Binomial distribution" and "Standard error". **What checking
found**: Wikipedia's 2·11¹⁴ holds when the bars are compared by their notes,
which it states without saying where measure 16's second bar lies (at 11, bar
78). The plan's "K. 516f, Simrock 1792" is English Wikipedia's; the print's
own title page says Bonn, IMSLP and German Wikipedia 1793, so the page names
neither year nor catalogue number. Every quote read on 2026-12-10 from the
articles' wikitext.

## The siren (`experiments.siren`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #10). A disc
with rings of holes turns; a nozzle held to a ring blows air through the holes
as they pass, and the disc whistles, higher as it turns faster. Four rings of
24, 30, 36 and 48 holes blown together give a major chord. The question: the
disc turns twice as fast; is the major chord still a major chord? Inspired by
"Lochscheiben-Sirene" in the Technorama's Explorer (first floor, the special
exhibition "Klangwelten"): a turning disc, a nozzle held to it, "Die Löcher in
der Scheibe zerhacken den Luftstrom", the pitch set by the holes passing the
nozzle a second, faster is higher, "spiel das Luftklavier!". The same thing;
the museum's description gives no hole counts, so the page's are the siren
disk's scale (Wikipedia, "Siren disk": 24, 27, 30, 32, 36, 40, 45, 48), of
which it takes the major chord's four, and adds Seebeck's ring, which the
museum does not show.

**The model** (`domain/experiments/siren.py`). A ring of `N` holes on a disc
turning `n` times a second puffs `f = N·n` times a second (German Wikipedia,
"Sirene (Gerät)": the turns a second times the ports; its E 57, 9 ports at
2800 a minute, 420 Hz). The rings stand at radii in the ratio of their holes,
so one hole and one nozzle are the same share of the spacing on every ring:
the hole `a` = 0.2 (Seebeck's holes "gegen 2 Grad" every 10°), the nozzle
`b` = 0.1 (his glass tube "etwas enger als die Löcher"). A puff is the overlap
of hole and nozzle taken as straight-edged slits, a trapezoid (a rectangle at
`b = 0`, a triangle at `a = b`), its spectrum `G(ν) = max(a, b)·sinc(πνa)·sinc(πνb)`;
an evenly spaced ring's lines `2|G(k)|` at `k·f`. **Seebeck's ring**, 18 holes
inside the chord's, every second gap `ε` = 10 % shorter and the next as much
longer (his 36 holes alternately 9° and 11°): the pattern repeats at `f/2`,
its lines `2|G(m/2)|·|cos(πm(1 − ε)/2)|` at `m·f/2`. A tone's name is the
nearest equal-tempered note, A4 at 440 Hz, and its cents. No time loop: closed
forms; the drawing turns with the frame clock, forty times slower than the disc.

**What checking found.** The plan and the task wrote `f = N·n` "(Seebeck
1841)": Seebeck's paper (read in the Gallica scan) states no such formula;
German Wikipedia's "Sirene (Gerät)" does, with the E 57 as a real siren, and
English Wikipedia's "Siren (alarm)" says only that the frequency "is
controlled by the speed of its rotor, and the number of openings". The task's
rectangular pulse, amplitudes `∝ |sin(πkd)|/k`, is the narrow nozzle's end of
the engine's puff (Wikipedia, "Pulse wave"); "Siren (alarm)" calls a
mechanical siren's sound a triangle wave with harmonics at odd multiples, which
the engine gives with hole and nozzle each half the spacing, the odd lines
falling as `1/k²` ("Triangle wave"; "Siren (alarm)" says the harmonics' power
rolls off "in an inverse square to their frequency", which a triangle wave's
amplitudes do, its power falling as `1/k⁴`; the case does not quote that
sentence). Seebeck's alternate gaps are his own: 1841, p. 422, a disc of four
rings (18 every 20°, 36 every 10°, 36 alternately 9½° and 10½°, 36 alternately
9° and 11°), the last two giving both tones, "auf der dritten der höhere, auf
der vierten der tiefere mehr hervortrat"; 1843 (Wikisource), §20, the 5° and
7° ring's lower tone "sehr viel stärker", the holes "gegen 2 Grad". The
task's "the lower repetition rate" heard is Seebeck's both tones, the lower
one at the pattern's rate; the engine gives the lines and says no more of the
ear.

**What it shows.** At 11 turns a second (660 a minute, within Seebeck's 6 to
12 a second) the rings play 264, 330, 396 and 528 Hz, C4 +15.6 cents, E4
+2.0, G4 and C5: 4 : 5 : 6 : 8 at every speed (at 5 turns 120 to 240 Hz, at 22
528 to 1056 Hz), the just third 386.3 cents, the fifth 702.0 (the piano's 400
and 700). The page's puffs' first four lines 0.37, 0.28, 0.17, 0.07, the fifth
and the tenth missing (five holes' widths fit a spacing). Seebeck's ring: 198
Hz and its repeat at 99 Hz, the 99 Hz line 17.5 % of the 198 Hz line (8.5 %
with gaps 5 % unequal, 31.8 % with a sixth), the odd line at 297 Hz more than
twice the 99 Hz line. The E 57's 420 Hz from the ring of 36 at 700 a minute.

**The page.** The disc from the front, its five rings of holes to scale, turning
forty times slower than it does; the nozzle on its ring at the top, lit as far
as a hole opens it, a grip to drag from ring to ring (`holdTouch`), or four
nozzles on the chord's rings; under it the puffs over two repeats of the
pattern and the lines, each ring in its colour, a single puff's spectrum
dashed over them (it docks beside the disc on a phone). The ring (18 Seebeck,
24, 30, 36, 48, or the chord), the speed (60–2400 turns a minute, the ten-grid
holding every case), Run/Pause. **Sound**, off at first: one sine per line
through `useGlidingTones` (its `count`, one sine each: eight lines a ring,
sixteen of Seebeck's), each as strong as its share of the strongest, outside
20–4000 Hz silent, a volume slider, nothing stored. Figures: the tone, the
turns a second, Seebeck's lower line's share; the status names the tone and
its cents, or Seebeck's two tones, or the chord's four. **Held back** until
the chord has sounded at two speeds 1.5 times apart: the verdict and the
chord's third, fifth and octave. "Change the disc": hole (5–50 %), nozzle
(0–50 %), Seebeck's gaps (0–25 %, his 5 %, 10 % and a sixth marked). "The
trick": the four tones over the speed, both axes logarithmic, four parallel
lines. Topic sound, no lesson. **No route**: the defaults carry the disc and
the start's speed; the port (`simulate/siren.ts`) is held to the engine over
six discs (the page's, a narrow nozzle, the triangle, the narrowest hole under
the widest nozzle with Seebeck's widest gaps, his 5° and 7° on 60 holes, a ring
of two) at six speeds: every ring's repeat, lines, open share at fifteen
places and figures, the chords, the puff's spectrum, the tones, the E 57, the
notes from 5 Hz to 9 kHz and five intervals.

**Left out, and said:** the round shapes of hole and nozzle, which open and
close more gently than straight edges; how a puff becomes sound in the room,
the room and the ear's loudness; the air a puff carries; the disc speeding up
and slowing down; what the ear makes of the lines.

**Checked by** `tests/unit/test_experiment_siren.py`: the page's disc and
speed; `f = N·n`, 264 Hz and the E 57's 420 Hz; the chord at 5, 11 and 22
turns and its ratios at six speeds; 386.3, 702.0, 400, 700 and 13.7 cents; the
names of 264, 330, 396, 528, 198 and 99 Hz; the 0.37, 0.28, 0.17, 0.07 and the
missing fifth and tenth; the lines against a 20,000-point Fourier sum of the
open share for three discs and Seebeck's ring; the rectangle's `(2/π)·sin(πkd)/k`
and 0.2018; the triangle's odd lines `1/k²`; 198 and 99 Hz; 17.5, 8.5 and
31.8 %; the 297 Hz line; equal gaps vanishing the half-lines; the refusals;
and the six checks with every figure their words state. `siren-page.test.tsx`:
the views and the eleven equations, the tone and its name as the ring and the
speed change, Seebeck's ring, the held answer, two "Set it up"s, the sound's
range and the preview.

**Its checks** (six, `domain/checks/siren.py`), every quote read on
2026-12-10: `ports`, the page's ring of 36 at 700 turns a minute against the
E 57's 9 ports at 2800, 420 Hz (German Wikipedia, "Sirene (Gerät)", from the
article's source text); `tone`, 24 × 11 = 264 Hz ("Siren disk"'s "the
frequency of the impulses of compressed air passing through the openings in a
rotating disk", Seebeck 1841 p. 418's 6 to 12 turns a second and his glass
tube); `chord`, the ring of 30 over the ring of 24 at 22 turns, 5/4 ("Major
chord"'s 4:5:6 in just intonation, "Siren disk"'s scale divided by 24);
`pulse`, a narrow nozzle on holes a fifth wide, the third line against
"Pulse wave"'s `(2A/π)(1/n)sin(πnd)`, 0.2018; `triangle`, hole and nozzle
each half the spacing, the third line over the first, 1/9 ("Siren (alarm)",
"Triangle wave"); `seebeck` (derived), the lower line's share on Seebeck's
ring against a 100,000-point Fourier sum of the case's own trapezoids, 0.1751
(Seebeck 1841, p. 422, from the Gallica scan, transcribed from the page
image, and 1843, §20, from Wikisource). All within 1e-12 but the sum's 1e-7.

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

## The plucked string (`experiments.pluck`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #11). A long
steel string over a box, from the nut to the bridge, and a fret that slides
under it and presses it down: two thirds of it sound a fifth higher, half an
octave. Plucked in the middle or near the bridge, it sounds the same note and
not the same sound. Inspired by two exhibits in the Technorama's Explorer, both
in the special exhibition "Klangwelten" (first floor): "Insaiterwissen" ("Halblang
gezupft", a big steel guitar, the length halved and the frequency doubled, the
frequency in inverse proportion to the length) and "Obertöne machen die Musik"
(a "Syntharp": plucked, bowed or struck, a string sounds different each time,
its overtones and their loudness shaping the sound). The first is the fret's
half of the page; the second says how a string is excited changes its sound,
not where, so the pluck point, the page's own focus, is in neither
description, and "inspired by" holds for the two together. The page's title
and prose echo neither museum text. The museum's "Oszylinderscope" (a rotating
striped drum that shows plucked strings' waves, the tension set by a pedal)
draws strings too and is not the model.

**The model** (`domain/experiments/plucked_string.py`; the page and its id are
`pluck`). An ideal string of sounding length `L = s·L₀` (the fret leaves the
share `s`), tension `T`, `μ` kilograms a metre: `f₁ = (1/2L)·√(T/μ)`, `fₙ =
n·f₁`. Pulled aside by `h` at `p = β·L` from the bridge and let go from rest,
`y = Σ aₙ·sin(nπx/L)·cos(2πfₙt)` with `aₙ = 2h/(n²π²·β(1 − β))·sin(nπβ)`;
`sin(nπβ)` is taken from the nearest whole number of half-turns, so a pluck
point on the page's grid gives a node's nought exactly, and `missing` names the
harmonics with `n·β` whole (to 10⁻⁹). The drawing needs no series: the string
is d'Alembert's `½·[y₀*(x − vt) + y₀*(x + vt)]`, `y₀*` the triangle continued
oddly about each end with period `2L`, straight between its ends and at most
four kinks (`corners`), so the line through them is the string exactly. The
sound: the sounding box is driven by the string's pull on the bridge, `T·∂y/∂x`
at the bridge, whose `n`-th harmonic is `Fₙ = T·(nπ/L)·aₙ` (derived from the
same series); the speaker plays the first 16 as sines in the shares
`|Fₙ|/max|F_k|` (`heard`), as loud as `|h|/1 cm`, each fading as
`e^(−n·t/τ)`, `τ` = 2 s (`ring_down`), an assumption the page states. The
pluck is held at least a twentieth of the length from either end, at most 1 cm
high and never steeper than 1 in 10 (`sounding_m` refuses it), so the tension
stays the tension. The exhibit's string: 1 m, 121 N, 2.5 g a metre, 220 m/s,
110 Hz (A2); the first pluck a fifth from the bridge, 5 mm high. Closed forms;
no time loop.

**What checking found.** The task's formulas, written from memory, hold: the
coefficient is Russell's `Aₙ = (2h/(n²π²))·L²/(d(L − d))·sin(dnπ/L)` ("The
Plucked Fixed-Fixed String", Penn State, read 2026-12-10), Young's law is
quoted as Helmholtz gives it (Ellis's translation, ch. IV, citing the
Philosophical Transactions of 1800; Young's paper itself was not read),
Mersenne's laws as Wikipedia's "String vibration" and "Mersenne's laws" give
them, the fifth's 3 : 2 from "Perfect fifth". "The shape after half a period
is the triangle mirrored" is derived (one step from d'Alembert's formula,
Wikipedia, and Russell's parallelogram "formed by the initial shape and its
flipped, mirrored image"): turned over and mirrored end to end, `−y₀(L − x)`.
The task's "the harmonics' amplitudes" for the sound became the pull on the
bridge, `n·aₙ`: a string moves almost no air, and the swing alone (falling as
`1/n²`) would undersell the high harmonics a sounding box hears (falling as
`1/n`); Russell names the force at the string's end as what a force pickup
measures but gives no formula, so the page derives it and says so.

**What it shows.** Open, 110 Hz; at two thirds 165 Hz (702.0 cents), at three
quarters 146.7 Hz (498.0 cents), at half 220 Hz, at a quarter 440 Hz; four
times the tension or a quarter of the mass an octave up. The first pluck
swings 3.72, 1.51 and 0.67 mm in its first three harmonics, its fifth and
tenth missing; in the middle the first swings `8h/π²` = 4.05 mm, the third a
ninth of that, every even one missing, the pulls 1 : 1/3 : 1/5; at a third
the 3rd, 6th, 9th and 12th are missing; at a tenth the second pulls with 95 %,
the third with 87 % of the first. After half a swing (4.5 ms at 110 Hz) the
first pluck's peak stands 0.8 m from the bridge, 5 mm below the line.

**The page.** The string from the nut (left) to the bridge (right), the fret
under it and the silenced part pressed straight, the sounding part drawn
exactly through its corners, 250 times slower than it swings and 15 times
taller than it moves (said in the caption), its kinks dotted and the dashed
parallelogram they run round; a finger takes it anywhere along the sounding
part (`holdTouch`, a band ±16 units round the string, so a swipe above or below
scrolls), holds it in its triangle and plucks it when let go. Under it the
first twelve harmonics as bars, filled the swing, outlined the pull on the
bridge, both as shares of the first's, a cross under each missing one (it
docks beside the string on a phone). The pluck point and the fret on sliders on
a grid of 1/120 (so a half, a third and a fifth are hit exactly), the height,
"Pluck", Run/Pause; the sound off at first (`useGlidingTones` with 16 voices,
levels set each frame, silent while held or paused, a volume slider, nothing
stored). Figures: the fundamental, its ratio and cents over the open string,
the first harmonic's swing; the status names where it was plucked and what is
missing. **Held back** until it has been plucked within 5 % of the middle and
within 15 % of an end: the verdict and the second and third harmonics' pulls
as shares of the first's. "Change the string": tension (30–490 N, log) and mass
per metre (0.6–10 g/m, log); the wave speed, the open string's fundamental
and one swing in ms. The trick: the first six modes, the pluck point across
them, each mode's height there and its swing's share. Topics sound and
oscillation, lesson `eigenvalues` (the modes as such, in the trick). The
preview: the first pluck swinging. **No route**: the defaults carry the string
and the first pluck; the port (`simulate/pluck.ts`) is held to the engine over
three strings and nine plucks (the first, the middle, a third, a tenth, the
nearest ends pulled up and down, off the grid, under the fret at two thirds
and at a quarter): figures, played shares, missing harmonics, corners and
places at fourteen times from before the pluck to past three periods, and the
ring-down of all sixteen.

**Left out, and said:** the string's stiffness (inharmonicity); the stretch a
pluck adds to the tension (kept small by the slope's bound); fingers and
plectra, which leave no sharp corner; the bridge's give and the box's
resonances; every loss, which the drawing leaves out altogether and the sound
only assumes; the swing out of the drawing's plane. A fret moved while the
string rings keeps its phase and shape in shares, as a slide would roughly;
the page claims nothing for it.

**Checked by** `tests/unit/test_experiment_pluck.py` (16 tests): the string and
its 220 m/s and 110 Hz; the octave by tension, mass and length; the fret's
165, 146.7, 220 and 440 Hz and 702.0, 498.0 and 1200 cents; the 3.72, 1.51 and
0.67 mm and the missing 5th and 10th, each harmonic's share against
`sin(nπβ)/(n²·sin πβ)`; the middle's even ones nought, 4.05 mm and the triangle
wave's ninth and twenty-fifth, the pulls 1 : 1/3 : 1/5; a third's and a
quarter's missing; a tenth's 95 and 87 %; the pull against the cosine
coefficients of the drawn string's slope at the bridge over a period; half a
period 4.5 ms, the string the mirrored triangle at 101 places for three plucks
and the peak at 0.8 m, 5 mm down; the closed form against a 4000-term series at
60 places; the line through the corners against the closed form at 201 places
and ten times, the kinks on the parallelogram; the ring-down; the slope's and
the height's bounds; every refusal; the six checks and their words' figures.
`pluck-page.test.tsx` (8 tests): the views and the thirteen legends (seven
equations on the page, six in the checks), the
fret's fifth and octave, the middle's and a third's missing harmonics, a drag
and a let-go, the held answer, three "Set it up"s, the sound off and its
sixteen, the preview.

**Its checks** (six, `domain/checks/pluck.py`): `open`, 110 Hz against
Mersenne's `f = (1/2L)·√(T/μ)` ("String vibration"); `fifth`, two thirds of
the length against `f ∝ 1/L` ("Mersenne's laws") and the fifth's 3 : 2
("Perfect fifth"); `swing`, the second harmonic of the first pluck, 1.51 mm,
against Russell's `Aₙ`; `young`, the middle's largest even swing, nought,
against Young's law (Helmholtz, ch. IV) and Russell; `mirror` (derived), the
string half a swing on at 0.8 m, −5 mm, against d'Alembert's formula and
Russell's parallelogram; `series`, the drawn string at 35 cm and 0.3 periods
against Russell's series summed to 10,000 terms, −2.1875 mm to 6·10⁻¹¹
(allowed 10⁻⁸). Every quote read on 2026-12-10: Wikipedia from the articles'
source text, Russell's page from its HTML, Helmholtz from the saltire.com
edition of Ellis's translation (its footnote marker and a clause skipped with
"…", `\(\tfrac13\)` written "1/3").

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

## The organ pipes (`experiments.pipes`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #12). A bellows
sends wind into short tin organ pipes and into a wooden one whose length can
be set; the longer the air column, the lower the tone, and pressed harder, the
bellows makes a pipe's tone jump up. Inspired by "Orgelpfeifen" in the
Technorama's Explorer (first floor, the special exhibition "Klangwelten"): four
short tin pipes and an adjustable wooden pipe sounded by pressing a bellows,
its text asking about the jumps of the tone and how the pitch goes with the
air column's length. The same exhibit; its description says nothing of a
capped (stopped) pipe or of the end corrections, which the twin adds, and the
page's words do not echo its three sentences. It sits in a special exhibition,
which may not stay. The page names no museum.

**The model** (`domain/experiments/organ_pipes.py`, the page `pipes`). **The
resonances**: open, `fₙ = n·c/(2L′)`, all harmonics; stopped, `fₙ = (2n −
1)·c/(4L′)`, the odd ones only, the lowest nearly an octave down ("Acoustic
resonance", "Organ pipe"). `L′ = l + M + Δ` open and `l + M` stopped
(Fletcher's two sums), `Δ = 0.6133·r` at the open top (Levine and Schwinger,
"End correction"), `M = 0.6·d²/√(w·h)` at the mouth (Ingerslev and Frobenius
1947 as Fletcher gives it), the mouth a quarter of the circumference wide
(Töpfer's standard scale, "Organ flue pipe scaling") and cut up a quarter of
its width (Fletcher's "usual case"), so `M` = 4.8/π = 1.53 diameters, his
"nearly 1.5". `c = 331.3·√(1 + θ/273.15)` m/s, the air's density `p₀/(R·T)`,
dry air at one standard atmosphere (1.2041 kg/m³ at 20 °C, "Density of air").
**The jet**: `U = √(2p/ρ)` (Bernoulli; Fletcher's `13√p` m/s, `p` in cm of
water, is 12.76√p at 20 °C). **The jump**: the disturbance travels the cut-up
at half the jet's speed, and a resonance sounds while a quarter to three
quarters of its wavelength lies on the cut-up, `¼ ≤ h·fₙ/(U/2) ≤ ¾`
(Fletcher), a window of pressures from `(ρ/2)(8hfₙ/3)²` to `(ρ/2)(8hfₙ)²`,
nine to one; neighbouring windows overlap, and the engine lets the lowest
resonance whose window holds the pressure sound, the one a bellows pressed
ever harder from rest reaches. Below the lowest window the pipe is silent;
past the eighth resonance's (`MODES`) the engine says too much wind and no
more. The standing waves for the drawing: the pressure `sin(k(x + M))`, the
air's displacement `cos(k(x + M))`, `k = 2πfₙ/c`, `x` from the mouth. No time
loop: every number is a closed form; the drawn wave swings with the frame
clock, one swing in 2 s.

**What checking found.** The task's references were written from memory.
Levine and Schwinger's 0.6133·r holds ("End correction"); "Acoustic resonance"
writes the corrected open tube as `nv/(2(L + 0.6d))`, both ends alike, which
the page does not use (its mouth is no plain open end). "The mouth's larger
(Fletcher & Rossing)": the book was not read; Fletcher's own article for organ
builders ("Organ pipes — a physicist's view", ISO Journal No. 3, 1998, a scan
at ANU Open Research, its formulas images, read from the page images) gives
Ingerslev and Frobenius's `M`, "nearly 1.5 times the pipe diameter" for a
typical diapason, and the two sums for `L`. Wikipedia's "End correction" cites
Liljencrants's "End Correction at a Flue Pipe Mouth" (fetched from the
archive; its formulas are images and its own coefficients were not read): the
correction goes as the pipe's area over the square root of the mouth's, used
by Ising (1969) after Ingerslev and Frobenius. The speed of sound's 331.3 m/s
is the tables' (the formula there carries 331.32). **The overblowing:** "Cremer
& Ising; Fletcher 1976" were not read. The one relation read is Fletcher
1998's: the disturbance at "just about half the speed of the air in jet
itself" (so also Wolfe, UNSW "Flute acoustics": "about half the air-speed of
the jet"), and the window of a quarter to three quarters of a wavelength,
"a pressure range of nearly 10 to 1". Fletcher states the window for the
pipe's primary regime; the engine applies it to every resonance, which his
figure of overblown regimes suggests but his text does not give (the check
cases `jump` and `range` are `derived`), and the choice of the lowest
resonance in its window, the rising branch without hysteresis, is the
engine's. **A gap the model does not close:** with the usual cut-up the
window puts the page's pipes' lowest tones at tens to a few hundred pascals
(the wooden pipe 47 to 423 Pa, 0.5 to 4.3 cm of water), while Fletcher's
typical diapason is blown at "about 10 cm water gauge": computed here, a tenor
C diapason of Töpfer's scale at 10 cm would carry some 0.12 wavelengths on a
cut-up of a quarter of its mouth, outside his window. His window is "about",
and the jet's further phases are left out; the page's pressures are the
model's, and its words claim no organ's wind.

**What it shows** (the wooden pipe, 50 cm long, 6 cm across, 20 °C, 80 Pa).
Open 281.3 Hz (C♯4 +25 cents), capped 145.0 Hz (D3 −22 cents), 1147 cents
apart, 53 short of an octave since only the open pipe has the top's
correction; `Δ` 1.8 cm, `M` 9.2 cm; 343.2 m/s, 1.204 kg/m³. At 80 Pa the jet
runs at 11.5 m/s and 0.57 wavelengths lie on the cut-up. The lowest tone's
window: open 47 to 423 Pa, then an octave up to 562.6 Hz, the third harmonic
from 1693 Pa; capped 12.5 to 112 Pa, then a twelfth up to 435.1 Hz, the fifth
harmonic from 1012 Pa. At 80 Pa every pipe on the page sounds its lowest tone
open and capped. The tin pipes: C5, E5, G5 and C6 within 5 cents, 26.8, 21.0,
17.5 and 12.8 cm long, 3.27, 2.75, 2.41 and 1.94 cm across (Töpfer's scale,
155.5 mm at 8′ C halving on the 17th note). Bernoulli at 10 cm of water: 40.4
m/s, Fletcher's rounded 41.1.

**The page.** The pipe from the side, stretched to the view's width (a ruler
in centimetres under it), the foot with the wind coming in and the mouth with
its jet; above it the standing wave of the sounding resonance, the pressure's
or the air's motion, slowed down as a strobe shows it and dashed beyond the
pipe's ends to the sound's ends, `M` and `Δ`; in it the air's parcels swinging
and crowding. Under it the ladder: the tone over the pressure, both
logarithmic, each resonance's window a pale band, what sounds thick, the bellows a
dot (it docks beside the pipe on a phone). The pipe (wood, or one of the four
tin pipes, named by their notes), the length (10–120 cm), the cap, the
bellows (5–3000 Pa, logarithmic, the lowest tone's jump ticked), what is
drawn (pressure or the air's motion), Run/Pause. **Sound**, off at first: one
sine at the sounding tone through `useGlidingTones` (as it is), silent when
the pipe is, the site's `SoundSwitch` and a volume slider, nothing stored.
Figures: the tone, the harmonic, the jet's speed, the pressure in cm of water;
the status names the note and its cents, or why the pipe is silent. **Held
back** until the cap has been put on: the verdict (lower, nearly an octave)
with both lowest tones and the cents between. "Change the pipe": diameter
(1–8 cm, at most a quarter of the length), cut-up (15–45 % of the mouth's
width), the air (−10 to 40 °C); the end corrections, the speed of sound, the
lowest tone's window. "The trick": the wavelengths on the cut-up over the
pressure for the first four resonances, the band from a quarter to three
quarters shaded, thick where each sounds. Topic sound, no lesson. **No
route**: the defaults carry the wooden pipe, the four tin pipes and the start's
80 Pa; the port (`simulate/pipes.ts`) is held to the engine over six pipes
(the page's open and capped, the highest tin pipe open and capped, the
longest and narrowest with the lowest cut-up in the coldest air, which runs
out of resonances, the shortest the widest allows with the highest cut-up in
the warmest) at twelve pressures: every figure, every resonance with its
harmonic, window and wavelengths, the standing waves at eleven places, the
air, the jet, the notes and the intervals. Not ported: Töpfer's scale, from
which only the engine's tin pipes take their sizes. The page adds eight
equations (six in what happens, two in how it is computed), fourteen with the
checks'.

**Left out, and said:** the hysteresis; what a pipe does below its lowest
window and how loud it is; the drive's further phases, which set where in its
window a pipe speaks best; the mouth's correction falling at high
frequencies, so a real pipe's higher resonances are sharp (Fletcher); the
wind's own shift of the tone; walls, ears and beard; humid air; the pipe's
timbre (the sound is one sine). The wooden pipe is taken as round.

**Checked by** `tests/unit/test_experiment_pipes.py`: the page's pipe and
pressure; 343.2 m/s, 1.204 kg/m³; the end corrections and the 1.53; 281.3 and
145.0 Hz, 1147 and 53 cents; every harmonic open, the odd ones capped, for six
pipes; the standing waves against `p″ = −k²p` by differences, still at the
mouth's end, the cap's antinode and the top's node; the jet by Bernoulli,
12.76 and 40.4 m/s against Fletcher's 41.1; every pipe sounding its lowest
tone at 80 Pa, 0.57 wavelengths; the windows 47–423 and 12.5–112 Pa against
bisection, the octave's 562.6 and the twelfth's 435.1 Hz, 1693 and 1012 Pa;
every window nine to one and overlapping, the tone only climbing; silence for
too little and too much wind; the tin pipes' notes, lengths and Töpfer's
diameters; warmer air and a higher cut-up; the notes; the refusals; and the
six checks with every figure their words state. `pipes-page.test.tsx`: the
views and the fourteen equations, the cap and the held answer, the octave at
430 Pa and silence at 20 Pa, the twelfth from a check case, the tin pipes, the
sound off and the strobe's two seconds, the preview.

**Its checks** (six, `domain/checks/pipes.py`), every quote fetched on
2026-12-10 (Wikipedia from the articles' source text, Fletcher from the scan's
page images): `tone`, the wooden pipe open, 281.29 Hz against
`v/(2(l + M + 0.6133r))` = 281.28 Hz with the table's 343.2 m/s ("Acoustic
resonance", "End correction", Fletcher p. 35, "Speed of sound"), 4.3·10⁻⁵
apart, 10⁻⁴ allowed; `stopped`, capped, 145.02 against `v/(4(l + M))` =
145.01 Hz ("Acoustic resonance" §Closed at one end, "Organ pipe", Fletcher),
likewise; `twelfth`, the capped pipe at 200 Pa over 80 Pa, 3 ("Acoustic
resonance"'s overblown twelfth, "Organ pipe"'s odd partials), exact;
`jet`, Bernoulli at 10 cm of water with the table's 1.2041 kg/m³, 40.36 m/s
("Bernoulli's principle", "Density of air", Fletcher p. 39), 7.6·10⁻⁶ apart;
`jump` (derived), the open pipe's jump to the octave by bisection, 423.1 Pa,
against `(ρ/2)(8hf₁)²` from a quarter wavelength on the cut-up (Fletcher p. 39
and p. 41, "Acoustic resonance"'s overblown octave), 1.0·10⁻⁴ apart (the
tables' numbers), 2·10⁻⁴ allowed; `range` (derived), the lowest tone's window
by two bisections, 9 against `(¾/¼)²`, Fletcher's "nearly 10 to 1", to 10⁻⁹.

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

## The electrostatic dance (`experiments.dance`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #13). A plastic
plate is rubbed with leather and laid on a copper plate with a rim; small
beads of polystyrene foam in the gap jump between the two, many times a
second, then slower, until they lie still. The question: when the beads lie
still, has the plate lost its charge? Inspired by "Elektrostatischer Tanz" in
the Technorama's Explorer (ground floor, "Strom und Magnete"): a plastic plate
rubbed on leather, laid on a copper plate, the foam pieces under it hopping.
The same thing; the museum gives no sizes, so the page's are assumptions, and
its pieces are spheres here. Its title and prose keep clear of the museum's
words ("Styropor-Ballett", "hüpfen auf und ab").

**The model** (`domain/experiments/electrostatic_dance.py`). The plate's
charge `Q` over the earthed copper makes `E = Q/(ε₀·A)` (20 × 20 cm, the
parallel plates' field). A bead touching a plate takes Maxwell's
`q = (2/3)·π³·ε₀·E·r²`, `π²/6` times its own surface's share of the plane's
charge; on the copper it is pushed up by `F₀ = (ζ(3) + 1/6)·4π·ε₀·r²·E²`,
83 % of `q·E`, and leaves once that outweighs it. In flight each bead is a
point charge in one dimension: `m·dv/dt = −q·E − m·g − ½·ρ_air·c_d·π·r²·v|v|`,
a constant push and quadratic drag between touches, solved exactly (the
Riccati equation's `tanh`/`tan` with the addition theorems; `log1p`/`expm1`
against cancellation; without air the ordinary throw). A touch keeps `e` of
the speed and gives the bead the touched plate's charge at the field of the
moment; at the plastic plate the exchanged charge leaves the plate, which
lowers `E` for every bead at once (each flight restarted from where it is),
at the copper the earth supplies it. Event by event, never stepped: the next
touch of all 25 beads is found, the clock goes there, the touch is applied. A
bead falling back on the copper whose next hop would last under 0.1 ms
without air lies still, and lies until `F₀` lifts it. "Held" wires the plate
to a supply that keeps its charge (the classroom's coated ball between a
capacitor's plates). The beads are 0.8 to 1.2 of the middle radius, evenly:
equal beads would hop in step. Assumed: expanded polystyrene of 20 kg/m³
(Wikipedia, "Polystyrene": EPS "with a normal density range of 11 to
32 kg/m³"), `e = 0.5`, `c_d = 0.47` and air of 1.204 kg/m³ as the bouncing
ball's, 25 beads, a plate of 20 × 20 cm, 100 nC after rubbing, a 3 cm gap.

**What it assumes for polystyrene, and says.** The formulas are a
conductor's; foam insulates. The model takes each bead to conduct along its
surface well enough to take the full charge while it touches, and the
plastic plate's underside to give up charge where a bead touches it. Fish
(1967, §VI) says the formulas presuppose the contact lasts until the
equilibrium charge is reached, "realized in the case of good conductors",
while a material with "a finite relaxation time for surface charge" may be
"repelled from the surface before the equilibrium charge is transferred";
Sydney's "Ball in a Capacitor" demonstration: without its foil the ball "will
then only bounce extremely slowly or stick to the one plate". So the real
foam dances slower and longer than the model's 4.5 s; the page says so in
what happens and in the trick, and gives no figure for it.

**What checking found.** The task wrote `q = (2/3)π³ε₀Er²` "(Maxwell; Lebedev
& Skalskaya 1962)": confirmed, as Maxwell's solution, by B. R. Fish's MSc
thesis (Tennessee 1967, abstract and Eq. (4), p. 9, read from the scanned
pages' images) and as `1.644·q₀` by Mednis (arXiv:0904.0760, Eq. (25)).
Lebedev and Skal'skaya's paper itself was not read; their force constant
`ζ(3) + 1/6` is Aranson et al.'s (arXiv:cond-mat/9909459, Eq. (1), "≈ 1.36";
Mednis's Eq. (26) gives 1.368). The task's lift-off condition,
`E² > 2ρgr/(π²ε₀)`, is `q·E = m·g`: it holds in flight, but a bead lying on a
plane is held back by its image, and the sources' lift-off is
`E² = ρgr/(3·(ζ(3) + 1/6)·ε₀)` (Mednis, Eq. (28); Aranson et al., Eq. (2)),
9.6 % more field. The engine uses both: `F₀` to leave the copper, `q·E` in
flight. "I = 2q·f (a demo page)": the classroom demonstrations found (Idaho
State, Indiana, Rowan and BCIT by their search results, Sydney's activity read
whole) describe the shuttle but state no formula; the IPhO 2004 problem "Ping-Pong Resistor" does, with `∆Q = 2q` a
round trip and `I = 2q/∆t`, and it also gives the steady round trip with a
restitution and the stop below the lift-off (its `V_c` and `V_th`). The plate's
charge does not run down "as a first-order decay": `q` and the round trips a
second both grow with `E`, so the current goes as `E²` (twice the charge, 4.00
times the current) and the charge halves in 0.48 s, then the next half in
1.0 s more; so no lesson `first_order`. Aranson et al. name the same
"hysteretic first order phase transition" for copper powder between
capacitor plates.

**What it shows** (the page's box). 282 kV/m; the middle bead (1.5 mm,
0.28 mg) holds 116 pC and leaves the copper at 90.0 kV/m, 31.9 nC on the
plate (the smallest bead at 28.5 nC, the largest at 34.9); in flight `q·E`
outweighs it from 82.1 kV/m (29.1 nC). Its first flight takes 23.3 ms over
27 mm; held at 100 nC it crosses 35.5 times a second, 8.3 nA (40.1 and 9.3
without air); all 25 held, 890 round trips a second, 0.21 µA. Rubbed, half the
charge is gone after 0.48 s (304 round trips), the dance is over after 4.5 s
and 651 round trips, the largest beads first (1.8 s), the smallest last; the
plate keeps 22.2 nC, 22 %, too little to lift even the smallest bead again,
since a hopping bead stops below its lift-off: the middle one at 69.1 kV/m
with air, 63.6 without (`√(3/5)` of 82.1, IPhO's `(1 − e²)/(1 + e²)`), 29.1 nC
if it kept none of its speed. Without air the dance runs down to 20.1 nC. A
plate holding more than 1062.5 nC would spark across the gap.

**The page.** The two plates from the side, the gap always 130 px and the
beads to its scale, each lit by its charge's sign and size, plus signs on the
plate and minus signs on the copper by the charge, a supply drawn when held;
under it the last 6 s of the plate's charge and of the round trips a second,
the smallest bead's lift-off charge dashed (it docks beside the drawing on a
phone). "Reiben" lays the plate on anew; the plate rubbed or on a supply; the
air on or off; the charge after rubbing (10–600 nC), the middle radius
(0.5–3 mm), the gap (10–60 mm), each a new dance; real time, a tenth (the
start) or a twentieth. Figures: the time, the plate's charge, the field, the
round trips a second and the current over the last 0.25 s. A second card:
the field, a bead's charge, its lift-off charge, its first flight, its round
trips and current held, and, **held back** until the dance has stopped (or
asked for), the charge it stops at, when the dance is over and what stays on
the plate, with the verdict. "The trick": the middle bead's round trips a
second over the plate's charge, held, from rest and already hopping, the
lift-off and the stop marked: the loop between them. Topics electricity and
momentum, no lesson. **No route**: the defaults carry the box; the port
(`simulate/dance.ts`) is held to the engine over seven boxes (the page's,
held, held without air, 30 nC, dull beads in a narrow gap, five large beads at
600 nC without air, one steel bead that never lifts): the start, steps of
none, a frame, a quarter and a whole second, 6 s run frame by frame with the
last state, the figures, and one bead's round trip at seven fields.

**Left out, and said:** the flying beads' charges acting on the field and on
one another; their sideways motion and collisions; the plate's edge; their
shapes and spin; the force near a plate (`q·E` in flight, `F₀` at rest); leaks
through the air; and the foam's slow charging, above.

**Checked by** `tests/unit/test_experiment_dance.py`: the box and the
breakdown's 1062.5 nC; the radii, the foam and the 27 mm; Maxwell's
`π²/6` and 116 pC; the 83 % and `ζ(3)` from its series; the lift-off's
90.0 kV/m, 31.9, 28.5 and 34.9 nC and Mednis's 14.51 kV/cm for steel; the
balance in flight, 82.1 kV/m and 29.1 nC, 9.6 % under the lift-off; the
first flight, the held round trips and currents with and without air; four
times the current at twice the field; the dance's 4.5 s, 651 round trips,
22.2 nC and the charge's account; the halving times; the largest beads first;
no bead lifting on the leftover charge; the stop with and without air and
with none of the speed kept, and 20.1 nC without air; 890 round trips and
0.21 µA held, and the held bead's period against `steady`; every flight
against Runge–Kutta, every time to a plate landing on it; frames against one
long step; the beads inside the gap; the exchange at the plate; the refusals;
and the five checks with every figure their words state.
`dance-page.test.tsx`: the views and the thirteen equations, every bead lifted
at the start, the figures, the held answer, the supply, a charge too weak,
and the stop's "Set it up".

**Its checks** (five, `domain/checks/dance.py`), each quote read on
2026-12-10: `charge`, the middle bead on the copper, 116.27 pC, against Fish's
`(2/3)π³R²σ₀` (abstract; Eq. (4), p. 9, from the page images) and Mednis's
Eq. (25), to 10⁻¹²; `lift` (derived: Gaussian to SI, `ζ(3)` summed), the least
charge at which the page's middle bead leaves the copper, 31.86 nC, halved
from the engine's own step, against Aranson et al.'s Eqs. (1)–(2) and Mednis's
(26), (28), to 10⁻⁹; `across` (derived: the net push for `g`), the first
flight held, 23.26 ms, found by halving the frame of the first touch, against
Wikipedia's "Free fall" with air resistance, to 10⁻⁹; `current` (derived: the
sphere's charge and travel for the disk's), held without air, 9.335 nA,
against the IPhO 2004 solution's (d6), (e), (f17)–(f22), to 10⁻⁹; `stop`
(derived), without air, 22.51 nC, against its (f1)–(f4), to 10⁻⁹. Mednis and
Aranson et al. were read as PDFs (the equations from the rendered pages), the
IPhO solution as a PDF, Wikipedia from its wikitext.

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

## The moon walk (`experiments.moon`)

**The exhibit** (2026-12-11, the sixth series, `docs/plan.md` #14). A harness
on a rope carries five sixths of a visitor's weight; walking as at home does
not quite work, each step lifts one off, soon one hops, and a jump goes far
higher and lasts far longer. The museum's "Mond-Spaziergang" (Technorama
Draussen, outdoors, closed in winter) is that harness: its description says
the effort of a hop and gravity reduced to a sixth, nothing about walking
turning into hopping at a speed. So "inspired by" holds; the walk–run
computation is the page's own. The page's title, "Der Mondspaziergang", is
the one decided in the series' task and nearly the museum's; its prose
echoes none of the museum's three sentences (it says "Schon in Ihrem
gewohnten Tempo hält die Schwerkraft Sie nicht mehr auf dem Bogen", "Ein
Sprung … viel höher als zu Hause").

**The model** (`domain/experiments/moon_walk.py`). Walking is an inverted
pendulum: the hip, the body's whole mass, vaults over the straight stance leg
`L` (hip to ground) on a circle about the foot. At the top it moves at `v` and
needs the pull `v²/L` towards the foot, which only gravity gives, so walking
ends at `v²/L = g`, `Fr = v²/(g·L) = 1`, `v = √(g·L)`. Along the arc the energy
is kept, `½·v(θ)² + g·L·cos θ = ½·v² + g·L`. People change to running at
`Fr* = min(1, 0.42·(g/g₀)^(−0.42))`, Carr & McGee's power law through Kram,
Domingo & Ferris's harness measurements from 1 g to 0.1 g, capped at the
limit (the fit crosses it below 0.127 g, 1.24 m/s²; in the harness the legs
swung with Earth's weight, so it measured 1.1 at 0.1 g). Gait: walk below
`Fr*`, run past it while walking would still hold, "beyond" from `Fr = 1`. A
walking step sweeps the leg ±20° (assumed), `2·L·sin 20°` long; its time
`∫ L/v(θ) dθ` by Simpson's rule over 512 panels (a slow walker in strong
gravity has a sharp peak over the top: at the engine's corner, 0.05 m/s at
25 m/s², 64 panels missed by 0.8 %, 512 keep 10⁻¹⁰). Running, as drawn: a contact over ±15° crossed
at `v` (drawn, not modelled) and a flight after a light push of 0.6 m/s
(assumed), `2w/g`: a jog's eighth of a second on Earth, three quarters on the
Moon. A jump at `w` rises `w²/(2g)` in `2w/g`. Earth's `g` is standard
gravity (the site's `constants.G`, which NASA's Earth sheet names), the
Moon's 1.62 and Mars's mean 3.73 m/s² NASA's fact sheets'. Closed forms, no
time loop: the page's port (`simulate/moon.ts`) is held to the engine by
`engine-cases.json` (nine walkers, seven angles through the step's ends and
past them, ten gravities through the cap for three legs, sixteen flights).

**What checking found while building it.** The brief's numbers came from a
change at `Fr ≈ 0.5` everywhere (Kram et al.'s abstract: "at approximately
the same Froude number"), which gave 2.1 m/s on Earth, 0.85 on the Moon and
1.3 on Mars for a 0.9 m leg. Carr & McGee (PLoS ONE 2009, read in full) report
Kram's own values: about constant down to 0.4 g, then rising steeply, "0.9
in 1/6 g", 1.1 at 0.1 g, the Moon not measured. With 0.5 the page would have
its walker run on the Moon at 0.85 m/s, long before people do; it takes the
power law instead: 1.93 m/s on Earth (Fr* 0.42, against Wikipedia's "around
2.0 m/s"), 1.14 on the Moon (0.89), 1.45 on Mars (0.63). Kram et al.'s paper
itself could not be read (the journal refuses automated reading); its
abstract is quoted from NASA's NTRS record. Mars's gravity is 3.73 on the
sheet now (3.71 before its 2025 update). The task's "hops (as Apollo
astronauts did)" holds (Carr & McGee: "astronauts used a variety of
hopping-like gaits often referred to in prior studies as loping"), but
suited they changed to running at `Fr* = 0.36 ± 0.11`, which the page says
and does not model. The stiff leg's flank: at the step's ends the leg would
have to pull from `Fr = 3·cos θ₀ − 2` (0.82 for 20°), below the Moon's 0.89;
real walkers have both feet down there, and the model, as its sources, takes
the limit at the top. `v` is the hip's speed over the top, so the mean pace
of the drawing is a little more (1.48 m/s at 1.4 on Earth; more than `v`
below `Fr` 0.91).

**What it shows** (a 0.9 m leg, 1.4 m/s, a usual pace on Earth, Wikipedia's
1.1–1.65 m/s). On Earth it walks (`Fr` 0.22); on the Moon the same pace is
past the walking limit, 1.21 m/s (`Fr` 1.34), and people would change at
1.14; Mars still walks (0.58 against 0.63). The limit falls with `√g`: 6.05
times less gravity, 2.46 times slower. A step of 0.62 m lifts the hip 5.4 cm
and swaps 0.53 J/kg on Earth, 0.088 on the Moon. A push of 1.5 m/s jumps
11 cm and 0.31 s on Earth, 30 cm and 0.80 s on Mars, 69 cm and 1.85 s on the
Moon. In suits, the astronauts' 0.36 is 0.72 m/s for this leg.

**The page.** "The walker": a stick figure (the site's own, plain: head,
torso, arms that swing against the legs, legs with a knee bent by the leg's
two halves) from the side, to scale, the ground scrolling under it with marks
and footprints, the hip's path behind it in colour (arcs walking, flights
running); the world and its `g` written in a corner; a jump's top dashed with
its height. Choices Erde, Mond, Mars, Eigene; sliders for `g` (1–10 m/s², its
move makes the world the reader's own) and speed (0.2–2.5 m/s); a Jump
button, off while in the air. The status sentence (walks, would run, cannot
walk) and the change and the limit held until tried (a world chosen, a slider
moved, a jump) or asked. "Change the walker": the leg (0.5–1.1 m) and the
jump's push (0.5–2.5 m/s), the step's length, time, mean pace and swap, and
the kinetic and potential energy over one step with their sum (a note
instead where no step can be walked). "The trick": the pull nobody feels,
`√g`, the Moon's limit under a usual pace, the run's flight six times as
long, the harness's legs; a chart of the change and the limit against `g`
for the leg, Earth, Mars and the Moon marked, the walker's speed across.
**No route**: the defaults carry the walker. Topic "energy", no lesson. The
preview walks on the Moon at 1.4 m/s, hopping.

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

**Left out, and said:** the legs' own weight and swing, knee, ankle and the
foot's roll, both feet on the ground between steps (with which people walk
on where a stiff leg would have to pull), the air, the suit; that people
change at `Fr*` on the Moon is the fit's estimate, nobody was measured there
without a suit; the running contact is drawn, not computed.

**Checked by** `tests/unit/test_experiment_moon.py`: every figure above; the
Froude number as the arc's pull over gravity; the leg's push at the top naught
at `√(g·L)`, positive below, negative above; the energy kept at every angle
and the swap the rise; the step's time against a 20 000-point midpoint sum,
and the arc's length over `v` for a fast walker; the fit and its cap (1.1 at
0.1 g, 0.9 at a sixth, the cap at 0.127 g); the three worlds' change and
limit; a usual pace past the Moon's limit; the gaits; a jump as a throw; the
step's length, rise, swap and mean pace; the flank's 0.82; the running
stride; the refusals; the checks and the figures their words state.
`moon-page.test.tsx`: twelve legends, the answer held until asked, Earth
walking and the Moon beyond at 1.4 m/s, Mars walking, the check cases' "Set
it up" (running just short of the Moon's limit), a shorter leg, the reader's
own world, the Jump button.

**Its checks** (six, `domain/checks/moon.py`), the sources fetched on
2026-12-10/11: Kram et al.'s abstract verbatim from NASA's NTRS record (its
API); Carr & McGee from Europe PMC's full text (their inline formulas are
pictures, left out of the quote as "…"); Wikipedia's "Transition from walking
to running", "Walking" and "Projectile motion" from their wikitext; NASA's
Earth, Moon and Mars fact sheets. `earth` (derived), the change for a 0.9 m
leg, 1.93 m/s, against "around 2.0 m/s", to 5 %; `moon`, the fit at a sixth
of `g₀`, 0.891, against "rising to 0.9 in 1/6 g", to half the source's last
digit; `mars`, 1.455 m/s from NASA's 3.73 and the fit by hand, exact; `limit`,
the Moon's 1.207 m/s from `v²/L = g`, exact; `jump_height`, 0.694 m, and
`jump_time`, 1.852 s, a throw straight up on the Moon, exact. Not found: a
measured walk–run change without a suit at the Moon's own gravity (the
parabolic flights' 1.39 ± 0.45 that Carr & McGee cite was not read).

## The heat picture (`experiments.thermal`)

**The exhibit** (2026-12-10, the sixth series, `docs/plan.md` #15). A heat
camera looks at a table: a black-painted and a white-painted mug, a polished
steel mug and a glass, all filled with the same hot water, and a visitor's
hand held beside them. On its screen the painted mugs and the glass glow hot,
the white as bright as the black; the steel mug, as hot, looks almost like
the room, and the hand shines warm in it. Inspired by "Infrarotkamera" in the
Technorama's Explorer (second floor, "Et Cetera"): a heat camera that turns
warm and cold into a coloured picture, with simple experiments on which
materials reflect heat radiation strongly or weakly and which surfaces absorb
it. The same exhibit in substance; its description names no cups, paints or
numbers, and the page's words do not echo its sentences. The plan's second
model, "Heisses Licht", is another exhibit (a large concave mirror that
gathers the infrared of heat lamps into a hot spot); it shares only Wien's
law, which the page uses in one sentence (a filament brightest near 1 µm). The
page names no museum.

**The model** (`domain/experiments/thermal_image.py`, the page `thermal`). The
camera sees 8 to 14 µm, a common long-wave band (Wikipedia's "Thermography"
gives 7–14 µm for long-wave cameras, its "Infrared" 8–15 µm for LWIR): a
choice the physics does not fix, which the page states as its camera's band,
not as a finding. A surface is opaque and grey within the band; it sends
`ε·L(T) + (1 − ε)·L_U`, `L(T)` Planck's law summed over the band, `L_U` the
room's light (a black body at its temperature: walls and table all at one
temperature are a cavity) or, where the hand is mirrored, the hand's (skin at
its temperature, ε 0.98, mirroring the room). The camera shows `T_S`, the
black body's temperature with `L(T_S) = L`, its own emissivity set to 1. `L(T)`
is `σT⁴/π` times the share of the light between the band's ends, the share
below a wavelength by the series `(15/π⁴)·Σ e^(−nx)(x³/n + 3x²/n² + 6x/n³ +
6/n⁴)`, `x = c₂/(λT)`, summed until `e^(−nx)` falls below `e^(−42)` (refused
past λT = 0.06 m·K, beyond any band at the page's temperatures); `T_S` by
halving 100–1000 K sixty times. σ from the SI's exact h, c and k,
`2π⁵k⁴/(15c²h³)`; Wien's `b = c₂/x`, `x` the root of `x = 5(1 − e^(−x))`. The
cups' walls and the water's surface at the water's temperature. Emissivities:
Wikipedia's "Emissivity" table (paint, white included, 0.9; glass, smooth,
0.95; water 0.96; skin 0.97–0.999, here 0.98) and Engineering ToolBox's
(stainless steel, polished, 0.075). Both give total emissivities; the model
takes them for the band. No time loop: every number is a closed form or a
halving.

**What checking found.** The task's references were written from memory. σ
5.670 374 419 × 10⁻⁸ W/(m²·K⁴) and b 2.897 771 955 × 10⁻³ m·K hold (NIST,
CODATA 2022, exact); the engine's σ from h, c, k and its b from the root
differ from CODATA's printed digits by 3·10⁻¹¹ and 6·10⁻¹¹. "Skin at 34 °C
brightest near 9.4 µm": 9.43 µm (the plan's 9.3 µm is skin at 37 °C, 9.34).
"Black paint and white paint about 0.9–0.95": Wikipedia gives 0.9 for paint,
white included, and its Leslie's cube caption says black versus white paint
has a negligible effect; the page takes 0.9 for both, so they show alike
(Engineering ToolBox's "Paint" is 0.96, its black epoxy 0.89). "Polished
aluminium or steel about 0.05–0.1": Wikipedia's polished aluminium 0.04 and
polished iron 0.06, Engineering ToolBox's polished stainless steel 0.075 and
polished steel 0.07; the steel mug takes 0.075. "Glass about 0.9": Wikipedia's
smooth glass 0.95 (Engineering ToolBox 0.92–0.94). "Skin 0.98": inside
Wikipedia's 0.97–0.999. "A heating lamp's filament near 1 µm": 1.16 µm at
2500 K, a temperature the page names as an example, not as a lamp's measured
one. The share of a 34 °C body's light in 8–14 µm, derived from Planck: 38.05 %.
Wikipedia's percentiles (Planck's law, λT in µm·K) against the series: 0.49996
at 4107 (50 %), 0.0001 at 910, 0.01 at 1448, 0.1 at 2195, 0.9 at 9376, 0.999
at 51613, and 0.25005 at the peak's 2898 (25.0 %).

**What it shows** (water 60 °C, room 21 °C, hand 34 °C). The painted mugs
56.6 °C, white and black alike; the glass 58.3 °C; the steel mug 24.4 °C; the
hand 33.8 °C; where the hand is mirrored in the steel, 35.9 °C, warmer than
the hand itself, since the mug adds its own 7.5 %; on a painted mug the hand
adds about a degree (57.6 °C); the water's surface 58.6 °C. Mixing the
temperatures instead of the light would say 23.9 °C for the steel mug. Skin
brightest at 9.43 µm, the water at 8.70, the room at 9.85; a black body at
34 °C sends 505 W/m², skin 495. With the water at the room's temperature every
surface shows the room's, whatever its ε, all but the hand's mirrored patch;
ice water (0 °C) shows the painted mugs at 2.3 °C and the steel mug at 19.6 °C.

**The page.** "The table before the camera": the camera's picture and, beside
it (on a phone docked beside it), the eye's. The camera starts switched off,
so the question (which mug glows brightest?) can be guessed; a switch, or a
tap on its dark screen, turns it on, and the readings it gives are held back
till then. The false colours are matplotlib's "inferno", eleven stops of it
from a little above its black: its lightness rises evenly, so the order of the
temperatures reads in grey and for colour-blind readers, and its hues run
close to the iron scale many cameras show. The picture brings its own ground,
the room's colour, so it reads alike on a light page and a dark one; its
range is a camera's automatic one, the coldest to the warmest thing in it out
to steps of 5 °C, at least 10 °C wide; the scale bar with its °C ticks stands
inside the picture, white with a dark edge, and goes with it when it sticks on
a phone; the things' edges are drawn faintly, as some cameras lay the visible
edges over the heat; a spot meter marks what was tapped. A tap on a cup (or the
row of choices) reads it and holds the hand beside it, the hand's mirrored
patch on that cup in the camera's colour (on the steel mug in the eye's
picture too); a tap on the hand reads the hand. Sliders: the water 0–95 °C,
the room 10–35 °C. Figures: ε, the true temperature, what the camera shows,
where the hand is mirrored. "The light the camera counts": Planck's curves
(W/(m²·sr·µm), 2–30 µm) for the water and the room, the light of what was
tapped, `ε·B(T) + (1 − ε)·B(T_room)`, the band shaded under the water's curve
and its ends marked; the peaks of the water, the skin and the room, the
skin's share in the band, `σT⁴` and the skin's `εσT⁴`. "The trick": what the
camera shows of a cup of the page's water against ε, from a mirror to a black
body, mirroring the room and the hand, the table's surfaces marked. The
preview: the camera's picture, the hand moving from cup to cup every 1.6 s.
Topics heat and light, no lesson (closed forms). **No route**: the defaults
carry the scene and the cups' emissivities; the port (`simulate/thermal.ts`)
is held to the engine over five scenes (the page's; hot water, a cold room and
a warm hand; ice water in a warm room with other skin and water; boiling water
in a freezing room seen at 3–5 µm; everything at the room's temperature in the
widest band, 1–30 µm), six surfaces from a mirror to a black body mirroring
the room and the hand, Planck's curve at ten wavelengths and eight
temperatures (100 K to a 2500 K filament), the share wherever the series is
summed, the peaks, the light sent out, and the bracket's ends. Not ported: the
cups and the scene, which come with the defaults, and the figures of a whole
scene (`simulate.test.ts` builds them from the page's calls). The page adds
five equations, all in what happens, eleven with the checks'.

**Left out, and said:** how ε changes with the wavelength and with the angle
a surface is seen at; whether a reflection is sharp or blurred (the model
gives every surface its share 1 − ε of what is in front of it; on a painted
mug that light is spread, so the patch drawn there pictures the share, not a
sharp image); the air between camera and cup; the cup's wall, whose outer
face is cooler than the water; the camera's emissivity setting, here 1. Not
said on the page: glass is taken as opaque in the band (Wikipedia's table is
for optically thick materials; a glass wall of a millimetre or more lets no
8–14 µm through, which no test here asserts).

**Checked by** `tests/unit/test_experiment_thermal.py`: CODATA's c₂, σ and b
and the page's 2898 µm·K; Wien's root against Wikipedia's 4.965114231744276;
the series against Planck's law summed by the midpoint rule in three bands at
three temperatures, and against Wikipedia's percentiles from 0.01 % to 99.9 %;
the peak where Planck's curve is highest, a quarter of the light below it;
the apparent temperature undoing the band's light, a black body showing its
own temperature and a mirror the room's or the hand's, half and half warmer
than the mean; a room all at one temperature showing no difference whatever
ε; the tables' emissivities; every figure above; the refusals; and the six
checks with every figure their words state. `thermal-page.test.tsx`: the
camera off and the question held, the eleven equations, the steel mug at
24.4 °C with the hand at 35.9 °C in it and the hand's own 33.8, the white mug
read as the black, every mug lost in the room at 21 °C, a check case's "Set it
up".

**Its checks** (six, `domain/checks/thermal.py`), every quote fetched on
2026-12-10 (Wikipedia from the articles' source text, the formulas written
out from their markup; NIST's CODATA pages, their superscripts written with
^; Engineering ToolBox's table): `sigma`, a black body at 34 °C, `σT⁴` against
CODATA's σ, 504.68 W/m², 3·10⁻¹¹ apart, 10⁻⁹ allowed (CODATA prints ten
digits); `wien`, skin's peak against CODATA's b, 9.434 µm, 6·10⁻¹¹ apart;
`median`, the share below 4107 µm·K / T, 0.49996 against Wikipedia's 50 %,
2·10⁻⁴ allowed (four digits of λT); `band` (derived), the share in 8–14 µm
against Planck's law summed in 2000 midpoint steps over `σT⁴/π`, 38.05 %,
1.2·10⁻⁸ apart; `polished` (derived), the steel mug at 60 °C in a room at
21 °C against emission plus reflection ("Thermography") with Engineering
ToolBox's 0.075, Planck summed and inverted by forty halvings, 24.42 °C,
5·10⁻¹⁰ apart, 10⁻⁶ allowed; `mirror` (derived), the hand at 34 °C mirrored
in it, skin 0.98 inside Wikipedia's range, 35.93 °C, 2·10⁻¹⁰ apart. Kirchhoff
(what is not absorbed is reflected) is quoted from "Emissivity" ("Mirror-like,
metallic surfaces that reflect light will thus have low emissivities") and the
Leslie's cube caption; no source states the polished mug's or the mirrored
hand's apparent temperature, hence `derived`.

**Joins the experiment of the week** on `SIXTH_SERIES`, with the sixth series.

## The bicycle that steers itself (`experiments.bicycle`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #1). A bicycle
that nobody steers (a rider sits stiffly on it, hands off the handlebar),
pushed off, rolls on; a push from the side starts it
falling, but its handlebar turns towards the fall by itself, the wheels run
back under it and it rights itself, if it runs fast enough. Too slow, it
wobbles more and more and falls; much faster, it catches itself and then lies
down very slowly to one side. The plan's model is "Velokreisel", in part: the
Explorer's text asks the same question (why is a slow bicycle hard to balance
and a fast one easy?) but shows a spinning wheel balanced on a rod and answers
with the wheels' spin alone; "Drehstuhl mit Velokreisel" beside it is a
wheel-gyroscope on a turning chair. Neither shows a bicycle steering itself,
and the answer they give is the one the 2011 paper below refutes as necessary;
the page names no museum.

**The model** (`domain/experiments/bicycle.py`). The linearised Whipple
bicycle of the benchmark (Meijaard, Papadopoulos, Ruina & Schwab, *Proc. R.
Soc. A* 463, 1955–1982, 2007): rear wheel, rear frame with a rider rigidly
attached, front frame, front wheel, knife-edge wheels rolling without slip,
frictionless hinges. `M·q'' + v·C₁·q' + (g·K₀ + v²·K₂)·q = 0` for the lean and
the steer, the matrices from the 25 parameters by the paper's Appendix A
(`matrices`, written in the paper's own order, its A1–A27); `S_R = I_Ryy/r_R`
and `S_F = I_Fyy/r_F` are where the wheels' spin enters, nowhere else
(`without_spin` zeroes both axle inertias). The quartic
`det(M·λ² + v·C₁·λ + g·K₀ + v²·K₂) = 0` (`characteristic`) and its four roots by
Durand and Kerner's iteration over plain float pairs, so the port repeats it to
the bit (`polynomial_roots`; conjugate pairs made exact, roots below 10⁻⁹ of
their size in the imaginary part taken as real); `stable` is Routh and
Hurwitz's test on the five coefficients, `stable_band` scans 0–10 m/s in steps
of 0.01 m/s and halves each change 50 times; `modes` names the roots as the
paper does (a complex pair the weave, below 0.68 m/s the two largest real
roots; the larger remaining real root the capsize, the smaller the castering).
The time loop (`run`): `(φ, δ, φ', δ')` with the heading `ψ' = (v·δ +
c·δ')·cos λ/w` and the rear contact's track `x' = v·cos ψ`, `y' = v·sin ψ` (the
paper's B6, B8), the shared RK4 at 1 ms; a push sets the lean rate to 0.5 rad/s
(the paper's Figure 4 start); the run stops at 30° of lean or 45° of steer.
Two bicycles: `BENCHMARK`, Table 1 exactly (g = 9.81, as the table has it);
`SKATE`, the theoretical two-mass-skate bicycle of Kooijman, Meijaard,
Papadopoulos, Ruina & Schwab (*Science* 332, 339–342, 2011), its supplement's
Table 7.1 (wheelbase 1 m, tilt 5°, no trail, 10 kg at (1.2, −0.4) m, 1 kg at
(1.02, −0.2) m, skates; the table gives no g, the benchmark's is taken).

**What checking found.** The task's references were written from memory; the
paper and its supplement were read in the authors' preprint (the
"preprint+ESM" on Schwab's TU Delft page, kept by the Internet Archive, byte
for byte the file the site serves; the site's own https certificate is not for
its name). The matrices agree with the paper's (6.1)–(6.4) to 10⁻¹³, every root
of Table 2 to 10⁻¹², `vw` 4.29238253634111 and `vc` 6.02426201538837 m/s to
10⁻¹⁴ (the task's "about 4.29 and 6.02" hold; it named no digits). **Not
riderless:** the benchmark's rear frame B carries "the rider Body rigidly
attached", 85 kg of its 94; the plan's row and the task call the bicycle
riderless. So the exhibit was renamed from the task's "Das Velo ohne Fahrer"
to "Das Velo, das sich selbst lenkt" (the coordinator, 2026-12-13), and the
page says what is computed: a rider sitting stiffly, hands off the handlebar,
"nobody steers"; Kooijman et
al. write that bicycles self-steer "with no rider … likewise with a rigid
rider whose hands are off the handlebars", and the page says a riderless
bicycle has other masses and so another band. Kooijman's statement is
confirmed and sharper in the supplement: the benchmark with the wheels' spin
removed "is unstable at all forward speeds" (S6.1), so the switch "wheels
without spin" is offered; the engine finds no stable speed to 30 m/s. The
supplement's experimental bicycle (Table 8.1) does not reproduce its own
matrices (10.1) beyond three digits, and its band from Table 8.1 starts at
2.22 m/s against the paper's "v > 2.3 m/s" (2.26 from the printed matrices);
the page takes the theoretical design (Table 7.1) instead, stable "for forward
speeds of 2.8 m/s < v < ∞": the engine finds 2.841 m/s and stability at 100 and
1000 m/s too, and its matrices equal the supplement's closed forms (7.1)–(7.4)
to 10⁻¹². Found on the way, not used: the Russian reprint of the benchmark
(*Nelineinaya Dinamika* 9, 2013) misprints Table 2(b)'s weave at 2 m/s as
2.268 (2.682 in the original); the benchmark without trail keeps a band from
2.93 to 3.13 m/s; with the steer axis 9 mm behind (S6.2) none.

**What it shows** (the benchmark at the page's 5 m/s, a push of 0.5 rad/s to
the right). It leans 6.0° within 0.36 s, the handlebar turning right with it
from the start, 6.6° at 0.40 s; the lean dies away with the capsize root,
−0.323/s (3.10 s), the weave swinging in 1.41 s, and it rolls on upright 17°
off its first heading after 20 s. At 2 m/s it falls in 0.68 s (the steer
reaches 45° first); at 7 m/s the capsize grows e-fold in 9.74 s and it lies
down after some 27 s. The band 4.29–6.02 m/s is 15.5–21.7 km/h; below 0.68 m/s
the weave's two roots are real and it falls without wobbling.

**The page.** "The bicycle, from behind and to one side": an orthographic view
from 35° to the left of straight behind, 15° above, true to scale, of the
bicycle drawn from its own parameters (the wheels at their radii, a skate as a
blade, the steer axis through the ground at the trail's point, the frames as
lines, each frame's mass a ball sized by its cube root; the benchmark's rider
is its rear-frame ball), on a ground grid fixed to the ground with the rear
wheel's track; push (alternating sides; a fallen bicycle is set upright
first), set upright, real time or a quarter; the bicycle (reference, skate)
as a choice above; the speed 0–10 m/s with its km/h. Figures: lean, steer,
the slowest motion's time, and, held until a push has played 4 s (or asked),
the verdict (steers itself, falls, topples slowly) and the band's ends; the
roots' real parts against the speed below it, held with them, the band shaded
(two areas to ±10/s, the paper's Figure 3 window; the castering leaves it at
high speed), "here" at the reader's speed. "Change the bicycle": wheels with
spin (a switch), the trail −10 to 20 cm, the band in words, S_R and S_F. The
trick: lean and steer after the push at the reader's speed (8 s), the
handlebar turning into the lean. The preview: the benchmark at 5 m/s pushed
every 5 s. Topics equilibrium and angular momentum, lesson `eigenvalues`.
**No route**: the defaults carry both bicycles, the start speed and the push;
the port (`simulate/bicycle.ts`) is held to the engine over six bicycles
(benchmark, without spin, without trail, trail −5 cm, skate, skate with 4 cm of
trail) at eleven speeds (matrices, quartic, roots, modes, Routh, band,
figures), four polynomials for the root finder (a double root among them), and
six runs (steering back, falling, toppling, at standstill, without spin, the
skate), the page's frame-by-frame `advance` landing on every sample. The page
adds six equations, twelve with the checks'.

**Left out, and said:** tyres that slip or deform, frame flex, play and
friction in the head, air drag and rolling resistance (the speed is constant;
the energy of a dying lean goes into the forward speed at second order, which
the linear equations do not see), a moving rider, shimmy, large angles; a
riderless bicycle's own masses.

**Checked by** `tests/unit/test_experiment_bicycle.py`: the matrices against
(6.1)–(6.4); every root of Table 2; the roots against the quartic (Vieta and
the residual); `vw`, `vc` and `vd`; Routh and Hurwitz against the roots on a
grid; the verdicts and the slowest time; the spin through S_R and S_F alone;
no band without spin or with −9 mm of trail, a narrow one without trail; the
skate against the supplement's closed forms and its band; the push at 5 m/s
(peaks, heading), the late decay at the capsize root's rate, the falls, the
step halved; the refusals; the six checks with every figure their words state.
`bicycle-page.test.tsx`: the view and the twelve equations, the held verdict
and band, falling at 2 and toppling at 7 m/s, the band gone without spin and
narrow without trail, the skate's band, a push, a check case's "Set it up".

**Its checks** (six, `domain/checks/bicycle.py`), every quote read on
2026-12-13 in the three PDFs (the preprint, the 2011 paper's authors' version,
its supplement), cited at their Internet Archive copies: `weave` and
`capsize`, the band's edges against Table 2(a), 2 · 10⁻¹⁵ and 3 · 10⁻¹⁶ apart;
`slowest`, the capsize root at 5 m/s against Table 2(c), 10⁻¹⁵; `matrix`,
`K₂φδ = ((S_T − m_T·z_T)/w)·cos λ` from Table 1 by hand (A1, A3, A18, A24),
76.597345895732, equal to the last bit and to the printed (6.3); `no_spin`, the
stable width over 0–10 m/s without the wheels' spin, naught, against the 2011
paper and S6.1 (the supplement's JBike6 `Izz` of a wheel is the benchmark's
`Iyy`: its axes quoted); `skate`, the skate's least stable speed, 2.841 against
the supplement's 2.8 (a tenth, 1.8 % allowed). None is `derived`.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

## The theremin (`experiments.theremin`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #2). An
instrument played without touching it: a box with an upright antenna, and a
hand brought towards the antenna raises the tone, from a growl far off to a
whistle close by. Inspired by "Theremin" in the Technorama's Explorer (first
floor, the special exhibition "Klangwelten"): "Nichts angefasst. Macht aber
Musik!", Termen's instrument, every movement of the hand towards it, up and
down, changing its sound. The same thing; the museum's description gives no
numbers and no circuit, and the page leaves out the hand's "up and down" (the
volume antenna). The page's title and prose echo nothing of the museum's text.

**The model** (`domain/experiments/theremin.py`). Two tuned circuits of the
same coil `L` swing at `f = 1/(2π√(LC))` (Wikipedia, "LC circuit"): the fixed
one with `C` = its capacitor and the antenna's own capacitance, the variable
one with the hand's `C_h` added, the antenna joined straight to the circuit
(Wikipedia, "Theremin": "the simplest designs"; the classic instruments put a
coil between the two). A mixer and a filter leave the difference, `f₁ − f₂`
(Wikipedia, "Heterodyne"), computed as `f₁·x/((√(1 + x) + 1)·√(1 + x))`,
`x = C_h/C`, so two numbers near 284 kHz are never taken from each other; for
a small `x` it is `f₁·C_h/(2C)`. The fixed oscillator is tuned to the variable
one with no hand near. The hand's capacitance: the hand a ball of radius `b`,
the antenna a flat conductor, the capacitance between a ball and a wall its
middle `d = b + s` from it Maxwell's series `4πε₀b·Σ sinh u/sinh(nu)`,
`cosh u = d/b` (Wikipedia, "Capacitance", "Sphere in front of wall"), less its
first term, the ball's own; summed until a term no longer changes the sum (81
terms at 5 mm), `u` as `log1p` so a small gap keeps its digits. Far off it is
the first image, `2πε₀b²/d`; near, it grows as `−2πε₀b·ln(2d/b − 2)`. Notes by
the nearest equal-tempered one, A4 at 440 Hz; `gap_for_tone`, where the hand
plays a tone, by halving the gap on a log scale. The page's instrument,
illustrative: a coil of 1.35 mH, a capacitor of 220 pF, an antenna of 12 pF
(Moog's "typically 10-15 picofarads"), the hand a ball 10 cm across; the hand
from 5 mm (3.86 kHz, under the 4 kHz the site's speaker plays) to 80 cm,
starting at 30 cm. Closed forms, no time loop.

**What checking found.** The task's "Skeldon et al., *Am. J. Phys.* 66, 945
(1998), 'The physics of the theremin'" is "Physics of the Theremin" (K. D.
Skeldon, L. M. Reid, V. McInally, B. Dougan, C. Fulton, pp. 945–955); its text
could not be fetched (the publisher offers the abstract alone), so nothing on
the page rests on its measured pitch against distance and no case quotes it.
"A hand capacitance of a few pF": Physics Today's Quick Study (2025) says
"typically only a few picofarads", the Open Theremin's page "usually only a
few picofarads", Moog's guide to his Etherwave "less than one picofarad" in
normal playing, for an instrument whose antenna coil makes a tenth of a
picofarad count; the model's hand adds 0.17 pF at 80 cm to 6.43 pF at 5 mm,
under 1 pF from 12 cm out. "Near some hundred kHz": Wikipedia "below 500 kHz",
Physics Today "between 170 kHz and 1 MHz", Moog 285 kHz. No published build's
`L` and `C` were found in a text (the Etherwave's schematic is a picture); the
Open Theremin's page gives Clara Rockmore's coil, 1165 µH at 170 kHz, which as
a directly coupled circuit would hold some 750 pF and give the tone only about
110 Hz for each picofarad of the hand (not asserted), so the page's instrument is its
own, tuned to the Etherwave's fixed 285 kHz (284.4) and its "about 3 kHz" (2.9
kHz with the hand a centimetre off). No source gives a hand before a rod in
closed form; the ball before a wall is the model's largest simplification, and
the page names it and what it does: a wall reaches farther than a rod, so far
off the real tone falls faster.

**What it shows.** The fixed oscillator at 284.4 kHz (284.39); the hand adds
0.17 pF at 80 cm, 0.43 at 30, 1.12 at 10, 4.81 at 1 cm and 6.43 at 5 mm; the
tone 103.3 Hz (G♯2), middle C at 30 cm (262.0 Hz, 3 cents up), 683 Hz, 2.9 kHz
and 3.86 kHz: 5.2 octaves. The A's sound at 75, 36, 17, 7 and 2.6 cm (A2 to
A6): the octave from A2 to A3 takes 39 cm of the hand's way, from A5 to A6
under 5. The variable oscillator falls from 284.28 to 280.53 kHz, at most
1.4 % (3.9 kHz). `f₁·C_h/(2C)` is at most 2.1 % above the tone (at 5 mm); the
first image alone is 3 % short at 80 cm. Half the capacitor plays more than
twice as high; a smaller coil higher; a larger hand adds more.

**The page.** The theremin from the side, to scale (`theremin-views.tsx`): the
box on its stand, the antenna, the hand as a ball on its forearm, the field
between them dashed and darker as the capacitance grows, a ruler from the
antenna to 80 cm with the hand's near side and, above it, where the A's sound;
the hand a grip along its path (`holdTouch`, a band round the path, so a swipe
above or below scrolls). Under it the tone against the distance, the tone on a
logarithmic axis (`logAxis`), the hand marked; it docks beside the drawing on
a phone. The distance on a logarithmic slider (5 mm to 80 cm); the sound, off
at first (`useGlidingTones`, one sine at the tone, silent outside 20–4000 Hz, a
volume slider, nothing stored); figures: the hand's capacitance, both
oscillators, the tone; the status names the tone, its note and cents.
**Held back** until the hand has come within 5 cm: the verdict (higher) and how
much slower the variable oscillator runs. "Change the instrument": the coil
(0.1–10 mH, log), the capacitor (10–2000 pF, log), the antenna (1–50 pF, Moog's
10 and 15 marked), the hand's diameter (2–20 cm); the fixed oscillator, the
tones at 80 cm and 5 mm and the octaves between. "The trick": a difference of
two large numbers, both oscillators against the distance. Topics electricity
and sound; no lesson (the page shows no circuit equation). The preview swings
the hand from 60 cm to 1 cm and back every six seconds, silent. **No route**:
the defaults carry the instrument and the start; the port
(`simulate/theremin.ts`) is held to the engine over five instruments (the
page's, half the capacitor, the Etherwave's 285 kHz, the smallest and the
largest of everything) at nine gaps, six added capacitances, eleven tones'
gaps (below and above the reach), the hand's capacitance for three balls,
three tuned circuits and eleven notes. The page adds six equations, five in
what happens and one in how it is computed, ten with the checks'.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

**Left out, and said:** the antenna's real shape, a rod; the arm and the
body; the volume antenna and its loudness; the coil that evens out the pitch
field in the classic instruments; the oscillators' drift and pulling on each
other; the mixer's other products and the waveform (a pure sine is played);
air's permittivity, 0.06 % above the vacuum's.

**Checked by** `tests/unit/test_experiment_theremin.py` (19 tests): the
instrument; 284.4 kHz against the formula by hand; every capacitance, tone,
note and the 5.2 octaves; the tone and the capacitance rising all the way in;
the A's and their crowding; the variable oscillator's fall and 3.9 kHz; the
near-proportion's 2.1 %, at the nearest gap; the first image's 3 %; Maxwell's
series against Kelvin's images placed one by one (400 of them) at four gaps and
three balls; the near logarithm within 8 %; the 81 terms; the capacitor, the
coil and the hand; every refusal; the four checks and their words' figures.
`theremin-page.test.tsx` (9 tests): the views and the ten legends, the tone by
the number box at 10 cm and 5 mm, a drag, the held answer, two "Set it up"s
(80 cm; the Etherwave's 285 less 282 kHz), half the capacitor, the sound off,
the preview.

**Its checks** (four, `domain/checks/theremin.py`; every quote fetched on
2026-12-13: Wikipedia from the articles' wikitext, Moog's guide from the PDF
(Moog's own copy, `moogmusic.com/manuals/`, as the Internet Archive kept it in 2007,
byte for byte the file read), Physics
Today from its HTML): `fixed`, the page's fixed oscillator against
`1/(2π√(LC))` ("LC circuit"; Moog's antenna capacitance), 284.39 kHz, 1e-12;
`etherwave`, the coil set to 1.344 mH so the fixed one stands at 285 kHz, the
hand adding the 4.96 pF that brings the variable one to 282 kHz, the engine's
tone against Moog's 285 − 282 = 3 kHz ("Heterodyne", "Theremin"), 1e-9;
`hand`, the hand at 10 cm against Maxwell's series as Wikipedia writes it
(`ln(D + √(D² − 1))`, 2000 terms), 1.119 pF, 1e-12, with Physics Today's "a
few picofarads"; `far` (derived), the hand at 80 cm against the expansion
Wikipedia gives for two equal spheres, the same sum of `D`
(`1/(2D) + 1/(4D²) + …`), 0.169 pF, 1e-5 (the first term left out some
1.4·10⁻⁶ of the whole).

## The spikes in the ferrofluid (`experiments.ferrofluid`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #3). A flat
dish of black magnetic liquid, oil with grains of magnetite, over a coil.
Turned up, the surface stays smooth; past one field it stands all at once
full of spikes about a centimetre apart, in hexagons seen from above. The
question: how far apart are they, and does a stronger magnet push them
closer? The plan names "Ferrofluid-Aquarium" at the Technorama: "In einer
durchsichtigen Flüssigkeit schwimmt das sogenannte Ferrofluid … eine schwarze
Flüssigkeit, die sich mit Magneten beeinflussen lässt und im Magnetfeld
stachelige Formen bildet." The same spikes, under a clear liquid and in a
magnet's uneven field where the page has air above and a uniform field:
"inspired by" holds, the main session decides.

**The model** (`domain/experiments/ferrofluid.py`). The normal-field
(Rosensweig) instability of a deep layer, Cowley and Rosensweig 1967, in the
forms Lange, Reimann and Richter (*Phys. Rev. E* 2000) and Gollwitzer,
Matthies, Richter, Rehberg and Tobiska (*J. Fluid Mech.* 2007) print: a
ripple of wavenumber `k` has `ρω² = ρgk + σk³ − C·k²`, the pull
`C = μ₀M²·r₀/(1 + r₀)`; it grows where `ω² < 0`, first where
`C = 2√(ρgσ)`, at `k_c = √(ρg/σ)`, so `M_c² = (2/μ₀)(1 + 1/r₀)√(ρgσ)` and
`λ_c = 2π√(σ/(ρg))`, whatever the field. The magnetisation is Gollwitzer et
al.'s Langevin fit, `M = M_S(coth γH − 1/(γH))`, `γ = 3χ₀/M_S`, with
`r₀ = √(μ_c·μ_t)/μ₀`; on the straight line of `χ₀` it is Lange et al.'s
`B_c² = 2μ₀μ_r(μ_r + 1)√(ρσg)/(μ_r − 1)²`. The coil's induction passes into
the flat layer unchanged, `B = μ₀(H + M)`: the fluid's `H` by halving, the
onset by halving `H` until the pull is critical. How fast a ripple grows is
Lange's deep-layer dispersion relation with viscosity (*Europhys. Lett.* 2001,
eq. 2) at `ω = i·s`, `(1 + x/2)² − √(1 + x) = d`, `x = s/(νk²)`, one positive
root by halving; without viscosity `s = √(−ω²)`. The fastest ripple by halving
the band on the sign of `ds/dk` (closed form without viscosity). The spikes
are three ripples at 120°, six neighbours `2λ/√3` apart. Three fluids, each
from the paper that measured its onset: thick, Gollwitzer et al.'s (1236
kg/m³, 30.57 mN/m, 120 mPa·s, `χ₀` 1.172, `M_S` 14.59 kA/m; 16.747 mT
measured), medium and thin, Knieling, Richter, Rehberg, Matthies and Lange's
(*Phys. Rev. E* 76, 2007: 1097 and 1005 kg/m³, 28.9 and 24 mN/m, 51.9 and
4.2 mPa·s, `χ₀` 0.91 and 0.65, `M_S` 12.12 and 10.92 kA/m; 21.7 and 25.7 mT
measured in a layer 5 mm deep). Water at 25 °C (Wikipedia, "Properties of
water": 0.99704702 g/mL, 71.99 mN/m) for the slowest ripple. No time loop:
the spikes' drawn rise is `dA/dt = s·A·(1 − A)` from a seed of 10⁻³, solved
exactly per frame, sinking below the onset at a drawn 4 per second.

**What checking found.** The plan's dispersion relation and critical
magnetisation hold as written (with `r` the permeability ratio `r₀`, which is
`μ_r` on a straight line), and the onset's wavelength `2π√(σ/(ρg))`. The plan
named EMG 901 or 909 data sheets and Gollwitzer et al. with Richter and
Barashenkov 2005: Gollwitzer et al. measured APG512a, not an EMG fluid, and
their numbers reproduce exactly (17.2208 mT by the page against their 17.22,
the wavelength 9.978 against 9.98 mm); Ferrotec's current EMG 901 and 909
pages give no surface tension and differ from the older sheets (EMG 909: 22
mT and `χ` 1.38 now, `μ_r` 1.8 in Lange et al.'s table), so the page takes
Knieling et al.'s measured EMG 909 and APG J12 instead; Richter and
Barashenkov was not needed. Wikipedia's "Ferrofluid" and "Rosensweig
instability" give no formula (the latter is no article; "Ferrofluid" has the
instability in words only), so the wavelength's case is Gollwitzer's. The
measured onset lies 2.8 % under the page's (the paper's own "3%"); Knieling
et al.'s own theory (24.9 and 20.3 mT, with their 5 mm layer) does not
reproduce with a deep layer (24.81 and 20.39 here) and is not used. The
instability is subcritical, a jump and a hysteresis of 0.17 mT in the
experiment: left out and said. Wikipedia's "Capillary length" gives water's
2.71 mm at 20 °C, 0.6 % under what its own formula gives with 72.8 mN/m; the
water case takes "Capillary wave"'s 1.7 cm instead.

**What it shows** (the thick fluid). Onset 17.22 mT by the curve, 15.6 mT by
the line, 16.747 measured; `M_c` 6.86 kA/m; the first ripple 9.98 mm long,
the spikes 11.5 mm apart, the capillary length 1.59 mm; the medium fluid
20.4 mT (21.7 measured), the thin 24.8 mT (25.7). At 20 mT ripples from 4.9
to 20.1 mm grow, the fastest 8.7 mm at 28.5 per second, without viscosity
6.9 mm at 69.6. Water's slowest ripple 1.7 cm, the ferrofluid's 1.0 cm.

**The page.** "The dish over the coil": side by side (`view-group`), the
dish cut along a row of spikes over its coil, 6 cm across to scale in the
plane, the field's arrows above, and the dish from above with the spikes as
lit cones on their triangular lattice, the cut dashed. The fluid (thick,
medium, thin), the field (0–40 mT, the onset marked once held), real time or
a tenth; the status: flat, or the band and the fastest ripple and its rate;
tiles `H`, `M`, the onset and the spacing (held), the fastest and its rate.
Held until the spikes have risen to nine tenths (or asked): the onset, the
spacing and the verdict, "about a centimetre … the magnet decides whether
they come". "Which ripples grow": the growth rate against the wavelength (2–40
mm) at the reader's field, with viscosity and without, `λ_c` and the fastest
marked. "The fluid in numbers": the onsets by curve, line and measurement,
`M_c`, `λ_c`, the spacing, the capillary length, water's ripple, and at the
field `H`, `M`, `r₀`, the pull against the critical one, the band and both
rates. "The trick": the band and the fastest ripple against the field, opening
at `λ_c`. How tall the spikes stand is drawn, not computed (0.15 of `λ_c` at
the onset, up to 0.5 at twice it), the shape the three ripples' fundamental
mode; the page says so. The preview swings the thick fluid's field a quarter
either side of its onset over 8 s. Topics electricity and equilibrium, no
lesson. **No route**: the defaults carry the dish (thick, 10 mT); the port
(`simulate/ferrofluid.ts`) is held to the engine over every fluid at nine
fields (none, 0.5, 10, 17.2 and 17.3 either side of the thick one's onset, 20,
25 past the thin one's, 30, 40 mT) with its figures, `H` and pull by either
law, band and growth at seven wavelengths, both onsets, the Langevin functions
either side of their series' edge, the laws and `r₀` at four fields, water,
the spacing and five rises. The page adds five equations, eleven with the
checks'.

**Left out, and said:** the subcritical jump and hysteresis; the spikes'
height and pointed shape far past the onset; a finite layer; a magnet's
uneven field (uniform here, as between two coils); the dish's rim. The
inviscid growth beside the viscous one is drawn for comparison only: no real
ferrofluid is without viscosity.

**Checked by** `tests/unit/test_experiment_ferrofluid.py`: the fluids' and
water's data; the Langevin functions against the library and across their
series' edge; the curve, the line and `r₀` by a difference; `B = μ₀(H + M)`
for every fluid, field and law; 17.22, 15.6, 16.7, 2.8 %, `M_c` 6.86 and its
formula; 20.4, 24.8, 6 % and 3.5 %; the line against Lange's closed form; 9.98
mm, 0.630 /mm, 11.5 mm, 1.59 mm, 10.3 and 9.8 mm; the band closing on `k_c`;
water's 1.7 cm and 2.71 mm; the hexagons' six crests `2λ/√3` away; the band's
edges and no growth outside; the viscous rate against Lange's complex
equation; a fluid of no viscosity growing as the frictionless one; the
fastest the top of a 4000-point grid; the page's 20 mT figures and the thin
fluid's 36.2; the flat start; the logistic rise against fine steps; the
refusals; the six checks; the prose's remaining figures. `ferrofluid-page.test.tsx`:
flat at 10 mT with eleven legends, breaking up at 20 mT, the spikes rising to
2.1 mm and the answer, the onsets asked, the thin fluid flat at 20 mT, two
cases' "Set it up", the preview.

**Its checks** (six, `domain/checks/ferrofluid.py`), every quote fetched on
2026-12-13 (ar5iv's HTML of the four arXiv papers, Wikipedia's pages): `wavelength`,
9.978 mm against Gollwitzer et al.'s 9.98, half a unit of the last digit;
`onset`, 17.2208 mT against their 17.22 (their eqs. 2.4–2.6, the paper
printing `B_c = H + M(H)` where SI has `μ₀(H + M)`); `measured`, against the
measured 16.747 mT within the paper's 3 %; `line`, the straight line's onset
against Lange, Reimann and Richter's eq. 2.15 by hand, 10⁻¹²; `growth`
(derived: Lange's eq. 2 at `ω = i·s` turned into the quartic
`y⁴ + 2y² − 4y + 1 − 4d = 0` and maximised over the band by the golden
section, `r₀` for `μ_r` as in Gollwitzer's eq. 2.5a), the thin fluid's fastest
rate at 27 mT, 36.17 per second, 10⁻⁹; `water`, water's slowest ripple, 17.05
mm, against Wikipedia's 1.7 cm, half a unit of the last digit.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

## The compass needles (`experiments.compass`)

**The exhibit** (2026-12-14, the seventh series, `docs/plan.md` #4). A disc
set with hundreds of small compass needles on pivots, so close their ends
almost touch; swept with a magnet they spin, and left alone they settle not to
the north but into whirls and patches pointing together. Inspired by "847
Kompassnadeln" at the Technorama, whose description has exactly this: 847
needles on a disc, so close they act on one another, set dancing with a magnet
and forming new domains each time ("bilden danach immer neue Strukturen
(Domänen)"). Its needles' size and spacing are not published.

**The sources, read before building** (2026-12-14). The plan named Belobrov,
Gekht and Ignatchenko (*JETP* 1983) for the lattices' ground states; that paper
was not read. The numbers come instead from J. Batle and O. Ciftja, *Sci. Rep.*
10, 19113 (2020), open access: the square lattice's lowest energy per dipole
−2.54944 μ₀μ²/(4πa³) in stripes pointing left and right by turns, the
hexagonal (triangular) lattice's −2.75854. I. Stanković et al., *Nanoscale*
2018 (arXiv:1808.10390), give the square lattice's continuous family with the
"vortex state for θ = π/4" (the microvortex) at −2.549459, its uniform state
at −2.26, and the triangular −2.758658 (4 · 10⁻⁵ off Batle's, which the checks
use). P. Politi, M. G. Pini and R. L. Stamps, *Phys. Rev. B* 73, 020405(R)
(2006, arXiv:cond-mat/0510534): the endless triangular lattice is held to be
ferromagnetic, a vortex is favoured in the large limit, and a finite cutoff of
the dipole sum can mislead — which is why the page counts every pair. The
plan's "microvortex (antiparallel columns)" is two members of one degenerate
family, not one state. The Earth's field is the World Magnetic Model 2025 by
the British Geological Survey's calculator, fetched for 2026-12-14 (21 464 nT
north, 1391 east, 21 509 horizontal, 3.709° east): the inductor's numbers of
2026-12-03 but for the east part's one nanotesla.

**The model** (`domain/experiments/compass_needles.py`). Each needle a point
dipole `m` turning in the disc's plane about its pivot, in the field of every
other needle (`μ₀/(4π)·(3(m·r̂)r̂ − m)/r³`, no cutoff: 19 306 pairs on the
square disc of 197 needles, 28 920 on the triangular of 241, eight spacings
out), the Earth's horizontal 21.5 µT and, while held, the hand magnet's, an
upright dipole of 1 A·m² north pole down 3 cm above the needles (its field in
the plane `3μ₀Mhρ/(4π(ρ² + h²)^{5/2})`, at most 3.2 mT 1.5 cm from under it,
150 times the Earth's). `I·θ̈ = m·(n̂ × B)·ẑ − γ·θ̇`. Assumed, the exhibit's
needles being undescribed: 2 cm, 0.1 g, `m` = 0.01 A·m², a thin rod's
`I = Mℓ²/12` = 3.3 · 10⁻⁹ kg·m², `γ` such that a lone needle's swing falls to
1/e in a second; alone in the Earth's field it swings once in 0.79 s. The step:
each frame cut into equal steps of at most 4 ms (five of 3.3 ms at 60 frames a
second), one field per step; the spin half a step ahead of the angle
(leapfrog), the brake taken halfway between the old spin and the new, then the
needle turned by `φ` with `tan(φ/2) = ω·h/2`, a unit vector kept with sums,
products, quotients and square roots alone. The first version braked with the
new spin only and put the lone needle's period 1.6 · 10⁻³ off; the halfway
brake brings it to 2.7 · 10⁻⁵. No sine or cosine anywhere in the loop, so the
port lands on the engine's bits, which a chaotic swarm needs: the cases are
held to naught, as the pit's are. The stir: Mulberry32 from a seed (the
page's first stir 1, each further one the next), Marsaglia's rejection for a
direction. The endless lattices (`lattice_energy_eps`) are summed in a circle
of 100 spacings, parallel needles getting the rest beyond as a sheet,
`−π·ρ/(2R)`: −2.549446 and −2.758549.

**What it shows.** A neighbour's field `μ₀m/(4πa³)` is 64 µT at the page's
2.5 cm, 2.98 times the Earth's; the two would be equal at 3.6 cm. On the page's
discs, among themselves per needle: square all north −1.76 ε, rows −2.35 ε,
whirl −2.12 ε; triangular all north −2.20 ε, rows −1.91 ε, whirl −2.63 ε, every
one above its endless lattice's (the rim's needles miss neighbours). Counting
the Earth, all north beats the square's rows above 3.0 cm, its whirl above
2.6 cm, the triangular whirl above 2.7 cm, and the triangular rows always.
Stirred at 2.5 cm (seeds 1 and 2, 12 s), the square disc rests in rows (its
neighbour pairs at −1.34 ε and −1.41 ε on the average, perfect rows −1.5 ε), the
triangular in patches (neighbours 0.81 and 0.85 alike, the whole disc 0.54
and 0.41): the exhibit's patches and whirls. Two 2 cm needles end to end at
2.5 cm, as pairs of poles at their tips, bind 2.8 times as strongly as two
points.

**The page.** "Try it": the disc from above, north up (a lone needle's
direction), red north halves; the magnet in the corner, dragged over the disc
(`holdTouch`), acting while held and lifted when let go, or brought on with the
arrow keys and lifted with Escape; "Umrühren"; the lattice; the spacing
(2.5–8 cm, the needles moved apart keeping their directions); the time, the
energy among neighbours and in the Earth's field per needle in ε, the share
within 45° of north; under the disc the energy among neighbours over the last
20 s against the endless lattice's lowest and this disc all north. "The disc in
numbers": the fields, ε in µJ, the lone needle's swing, the orders' energies,
and, held until the needles first rest (no needle faster than 0.1 rad/s after
the first second) or the reader asks, where north takes over and the answer.
The trick: each order against all north over the spacing, in units of `m·B_E`,
the zero line, the reader's spacing and the takeover. Topic electricity, lesson
numerics. **No route**: the defaults carry the disc; the port
(`simulate/compass.ts`) is held to the engine over the sites, the stir, the
arrangements, the fields, frames of odd lengths, the endless sums, the
takeovers, the figures and three runs (both lattices, a magnet held and
lifted, the widest spacing), every run to the last bit. The page adds eight
equations (three in what happens, four in how it is computed, one in the
trick), thirteen with the checks'. The preview stirs the square disc from seed
1 and again 3 s after it rests; its picture is taken at 2.5 s.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

**Left out, and said:** that a needle is no point (the 2.8 times above; the
exhibit's neighbours are stronger than the page's, its Earth weaker against
them); the pivots' dry friction, which stops a needle where the viscous brake
only slows it; the needles tilting out of the plane; the magnet's pull on the
disc. Not said on the page: the exhibit's 847 needles against the page's 197
and 241, chosen for a phone's sixty frames a second.

**Checked by** `tests/unit/test_experiment_compass.py` (17 tests): the discs
and their pairs; the needle and the Earth; a needle's field ahead and beside;
the pair energies (−2ε, +2ε, −ε, +ε) and ε = 0.64 µJ; 64 µT, 2.98, 3.6 cm and
eight times weaker; the endless sums against Batle and Ciftja, Stanković's
−2.26, the sheet; the lone needle's 0.79 s; the magnet's 3.2 mT; the step's
five steps and unit needles; two needles settling end to end; the stir; the
arrangements and the takeovers; the figures; a run with the magnet; the
refusals; the checks and their words' numbers; the 2.8 times and the sources'
words. `compass-page.test.tsx` (8 tests): the square disc and thirteen legends,
the held answer and −2.549, 6 cm, the triangular 241 and −2.759, the magnet by
keyboard, the needles turning, a "Set it up", the preview. `simulate.test.ts`
(6 tests): the constants, the layout, the fields, frames and runs to naught,
the settling at 2.5 cm, the refusals.

**Its checks** (five, `domain/checks/compass.py`; every quote fetched on
2026-12-14: Batle and Ciftja's PDF from nature.com, Stanković et al. and
Politi et al. from arXiv cited by their DOIs, Wikipedia's "Magnetic dipole",
"Magnetic dipole–dipole interaction" and "Harmonic oscillator" from their
wikitext, the BGS calculator as JSON, the University of Jyväskylä's
DigiPhysLab "Coupled compass oscillations" as PDF): `field`, a needle's field
at the triangular neighbour 60° round, 84.66 µT against
`μ₀m/(4πa³)·√(4cos²θ + sin²θ)`, to 10⁻¹²; `pair` (derived), two needles side by
side turned opposite gain 2ε = 1.28 µJ, to 10⁻¹²; `square`, −2.549446 against
−2.54944, 2.3 · 10⁻⁶, a hundred-thousandth allowed; `triangular`, −2.758549
against −2.75854, 3.2 · 10⁻⁶ (the sheet beyond 100 spacings is 0.018 of it);
`swing` (derived), the lone needle's period frame by frame, 0.78830 s against
`2π/(ω₀√(1 − ζ²))` with the calculator's 21 509 nT, 2.7 · 10⁻⁵, 10⁻⁴ allowed.

## The warm front (`experiments.front`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #5). A long
tank of air, cold on one side and warm on the other, the warm made visible
with fog, a gate between them; lifted, the cold air creeps along the floor
under the warm, and the warm fog rises over it and flows the other way along
the ceiling. In the weather the same lifts warm air kilometres, and if it is
moist enough a cloud forms. The question: two bodies of air 2 km deep, one
8 °C colder; how fast does the cold one push under? Inspired by "Warmfront" in
the Technorama's Explorer (OG 1, "Wasser, Natur, Chaos"): "Treffen zwei
Luftmassen unterschiedlicher Temperatur aufeinander, so drückt die kalte Luft
die warme nach oben … wie der wärmere Nebel über die Kaltfront steigt". The
same flow; the museum's fog is put in, where the page's cloud forms by
lifting, which only the weather's scale can do, and the page says so. "Inspired
by" in part, the main session decides.

**The model** (`domain/experiments/warm_front.py`; the page and its id are
`front`). A full-depth lock exchange: a channel `H` deep and four depths long,
the gate in the middle. At one pressure air's density goes as `1/T` (ideal gas),
so the densities' difference over their mean is exactly `ΔT/T̄`, the reduced
gravity `g′ = g·ΔT/T̄` (Boussinesq: it matters for the weight only). Without
losses the current fills half the depth (Benjamin 1968, abstract) and runs at
`U = ½·√(g′H)` (Politis & Priede, arXiv:2002.02699: the exact shallow-water
solution of the full lock exchange, Froude number 1/2 in `√(2Hg[ρ]/{ρ})`,
mass, momentum and energy kept); both fronts leave the gate at `U` and reach
the walls together after `2H/U`, where the model ends. The cloud: the warm air
that lay on the floor ahead of the cold front lies along the cold air's top
once the front has passed, lifted by `H/2`; it cools at `Γ_d = g/c_p`
(`c_p` = 1003.5 J/(kg·K), Wikipedia, "Lapse rate": 9.772 K/km), its dew point
falls about 1.8 K/km (Wikipedia, "Lifting condensation level"), so it is
saturated at `z_B = (T − T_d)/(Γ_d − Γ_τ)`, 125.4 m per kelvin; a cloud forms
where `z_B < H/2`. Only the air from the ground is followed: a well-mixed warm
air under a lid would be cloudy above `z_B` before and after alike, so the page
follows the humid ground air, which only the front lifts. Closed forms; the
port draws each frame from them.

**What checking found.** The plan's `U = Fr·√(g′H)`, `Fr = ½` holds, with
`g′` over the two densities' mean (Politis & Priede's scale); Benjamin's own
paper could be read only in its abstract ("the asymptotic level of the
interface is midway"), Shin, Dalziel & Linden only in theirs (dissipation
"reducing the current speed by a few percent"; their numbers could not be
read, and the page uses none). `g/c_p ≈ 9.8 K/km` holds (9.772 with Wikipedia's
1003.5). The cloud-base rule is Espy's (Wikipedia; Lawrence 2005 uses it and
prefers 125 to 120); "125 m per kelvin" holds for `Γ_d − Γ_τ` = 8 K/km, the
engine's own 7.97 K/km giving 125.4. Lawrence's table 3 gives an iterated
parcel, 429.3 m at 15 °C and 80 %; the engine says 429.30 there. The plan's
"slopes 1:100 to 1:300" is replaced by Wikipedia's "Warm front": "a gradual
slope of 1:200".

**What it shows** (2 km, 20 °C warm, 8 K colder, dew point 15 °C).
`g′` = 0.271 m/s² (8 K on 289.15 K); `U` = 11.65 m/s, 41.9 km/h; the walls 4 km
from the gate after 343 s, 5.7 min; 698.8 m after a minute. The cold air lifts
the ground air 1000 m; its cloud base 627 m: a cloud; with a dew point of
12 °C, 1003 m: none; a cloud while the spread is under 7.97 K. The tank of
50 cm: 18 cm/s, the walls after 5.4 s, a lift of 25 cm that cools the air by
0.0024 K: never a cloud. Four times as deep, twice as fast.

**The page.** The tank from the side (`front-views.tsx`): the cold air under
the warm, their heads quarter ellipses (drawn, not computed, and said), the
gate down and then up, the air from the ground dotted, the cloud base dashed
where it lies inside the tank, puffs of cloud where that air lies at or above
it; heights at the side. Scale (tank 50 cm, weather 2 km), the temperature
difference (0.5–20 K), the warm air's dew point (up to 0.5 K below the air);
Run/Pause and "Gate down"; the clock runs as a share of the way, 6 s to the
walls at either scale, the time shown the real one. Figures: the time, each
front's way, the cloud base, the cold air's top, and **held back** until the
fronts reach the walls or the reader asks: the speed, with the way against
time. "Change the tank": the depth (0.1 m–5 km, log) and the warm air's
temperature (the dew point keeps its distance); `g′`, the speed in km/h, the
length, the time to the walls. "The trick": the lifted air's temperature and
dew point against height, the cloud base and the cold air's top marked. Topics
heat and flow, no lesson. The preview lifts the gate again and again; its
picture 3 s in. **No route**: the defaults carry the front; the port
(`simulate/front.ts`) is held to the engine over six fronts (the page's
weather and tank, the shallowest and coldest with the widest spread, the
deepest and warmest saturated, one between, one just short of a cloud), each
front's way at eight shares of the way to the walls, the lifted air at six
heights, and five cloud bases. The page adds six equations, eleven with the
checks'.

**Left out, and said:** real fronts' gentle slope (about 1 in 200 for a warm
front); the Earth's turning; the mixing at the interface (a few percent
slower); the lid; the heads' shape; the humidity of the air above the ground;
the heat condensation releases; the cloud's thickness; what happens at the
walls.

**Checked by** `tests/unit/test_experiment_front.py` (9 tests): the air and
the two depths, 12 °C, 289.15 K, 8 km and 2 m, 1 in 200; `g′` against the
ideal gas's densities at three airs, 0.271; 11.65 m/s, 41.9 km/h, 343 s,
5.7 min, 18 cm/s, 5.4 s, twice as fast four times as deep, 698.8 m; the fronts
steady to the wall and stopping there; 9.77 K/km, 125.4 m/K, the lifted air's
temperature meeting its dew point at the base; 627 m, 1000 m, 1003 m, 7.97 K,
25 cm and 0.0024 K; the figures; every refusal; the five checks and their
words' figures. `front-page.test.tsx` (6 tests): the gate down, the speed
held, the eleven legends; the minute case (699 m, a cloud); the dew point of
12 °C (no cloud at 1003 m); the speed asked for and the tank's 0.18 m/s; the
Lawrence case; the preview.

**Its checks** (five, `domain/checks/front.py`; every quote fetched on
2026-12-13, Wikipedia from the articles' wikitext, Politis & Priede and
Lawrence from their PDFs, Benjamin and Shin et al. from their abstracts at
Cambridge): `froude`, the page's speed over Politis and Priede's `C` from the
ideal gas's densities, 0.5 exactly, against their "Froude number equal to 1/2"
and Benjamin's interface "midway"; `minute` (derived), the way after 60 s,
698.8 m, against `½·C·t`; `lapse`, 9.772 K/km against Wikipedia's 9.8 °C/km,
half its last digit allowed; `espy`, 125.43 m/K for a spread of 4 K (501.7 m)
against Espy's 125, half its last digit allowed; `lawrence`, Lawrence's parcel
(15 °C, 80 %, its dew point 11.58 °C by the Magnus formula with his
coefficients) at 429.30 m against his iterated 429.3 m, within Espy's 1 %.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

## The breakfast egg (`experiments.egg`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #6). A kitchen
classic, not a museum's exhibit: a pot at a rolling boil, an egg from the
fridge and a clock. How many minutes for a soft egg, and does it matter how
big it is, whether it comes from the fridge or the table, and where the pot
stands? On the Jungfraujoch the same egg takes a good quarter longer, though
the water bubbles just as hard. The museum's list of exhibits (as saved on
2026-12-03) has nothing on eggs, boiling or the boiling point (the heat
exhibits there are "Heiss - Kalt", "Heisser Haufen", "Kälte-Test",
"Wärmeströmungs-Zellen", "Heisses Licht" and "Infrarotkamera"), so the page
stands without the "inspired by" line.

**The model** (`domain/experiments/boiled_egg.py`, the page `egg`). The egg is
a ball of its own mass and of one material, egg white, with Williams's values
(after Polley, Snyder and Kotnour, *Food Technol.* 34(11), 1980): `c` 3.7
J/(g·K), `κ` 5.4·10⁻³ W/(cm·K), `ρ` 1.038 g/cm³, so `R = (3M/(4πρ))^(1/3)` and
`α = κ/(ρc)` = 1.41·10⁻⁷ m²/s. Put into the water, its surface is held at the
water's temperature; the temperature inside is Williams's series (his
equation 11), `T(r,t) = T_W + (T₀ − T_W)·(2R/(πr))·Σ(−1)ⁿ⁺¹/n·sin(nπr/R)·
e^(−n²π²αt/R²)`, at the centre `2·Σ(−1)ⁿ⁺¹·e^(−n²π²Fo)` of the start's excess,
summed while a term's exponential is 10⁻¹⁸ or more (refused for Fourier
numbers between naught and 10⁻⁶, a few milliseconds, where it would need more
than 2000 terms). The yolk is 33 % of the egg (Williams), its edge at
0.33^(1/3) = 0.691 of the radius. Done: **soft**, the yolk's edge at 63 °C
(Williams's `T_yolk`); **medium**, the edge at 70 °C, where yolk solidifies
(Wikipedia, "Boiled egg": it thickens at 65 °C and solidifies at 70 °C), the
centre still below 65 °C; **hard**, the centre at 70 °C. A time to a
temperature is found by halving a bracket 64 times; the bracket's end starts
at the first term's answer and doubles until past. The first term alone is
Williams's egg formula, `t = R²/(π²α)·ln(2·sin(πx)/(πx)·(T₀ − T_W)/(T − T_W))`,
its factor at the yolk's edge 0.760 (his 0.76). The water boils where its
vapour pressure meets the air's: the U.S. Standard Atmosphere's lowest layer
(Wikipedia, "Barometric formula": 101 325 Pa, 288.15 K, −6.5 K/km, `g₀M₀/(R*L)`
with 9.80665 m/s², 28.9644 kg/kmol and 8.31432·10³ J/(kmol·K)) and Antoine's
equation with Wikipedia's constants for water (8.07131, 1730.63, 233.426; °C
and mmHg). The page's white turns from glassy to white across 60–85 °C (the
same article: white begins to set in the 55–60 °C range and is "tender but
solid" at 85 °C), the yolk from deep orange to pale across 65–70 °C; the
drawing only. No time loop: every number is the series or a halving.

**What checking found.** The task's references were written from memory.
Williams's formula is not `t ≈ 0.15·d²·ln(2(T₀ − T_W)/(T_yolk − T_W))`: his
page and notes give it in the mass, `t = βM^(2/3)·ln(0.76·(T_egg − T_water)/
(T_yolk − T_water))`, `β = cρ^(1/3)/(κπ²(4π/3)^(2/3))`, 27 s/g^(2/3) for the
white (0.451 min/g^(2/3)); in the diameter it would be `d²/(4π²α)` = 0.300·d²
min with `d` in cm, and the factor is 0.76, the first term's at the yolk's
edge (0.69 of the radius), not 2, the centre's. With it Williams's medium egg
(57 g, 4 °C, 100 °C) takes 4.53 min, his "four and a half minutes"; his room
egg (21 °C) 3.23 min, where his page says "three and a half" (not used). The
whole series says 4.94 min: the soft egg is done at Fo = 0.075, short of the
0.1 past which his notes say the first term is enough, so the second term
still adds 9 %; the hard egg, done at Fo = 0.19, is 0.2 % off. "The yolk sets
near 63–70 °C, the white near 80 °C": Williams's page has yolk 65–70 °C and
fresh white 62–65 °C, his `T_yolk` ~63 °C at the yolk's edge; Wikipedia has
white beginning at 55–60 °C and solid at 85 °C (not 80), yolk thickening at
65 and solid at 70 °C; the page takes 63 °C (Williams) for soft and 70 °C
(Wikipedia) for medium and hard. "Zürich ~98.6 °C, Jungfraujoch (3454 m) ~88
°C": 98.6 °C at 408 m (Zürich's main station, Wikipedia) and 88.5 °C at 3454 m
(the railway station; the saddle is 3463 m); NOAA's table in Wikipedia's
"High-altitude cooking" gives 89.8 °C at 10 000 ft, the model 89.87 °C, and
87.6 °C at 12 000 ft against the model's 87.83 °C. The diffusivity is
Williams's table's, 1.41·10⁻⁷ m²/s; no second published value was fetched.
The size classes are Wikipedia's EU table (S under 53 g, M 53–63, L 63–73, XL
73 and over); the page takes 48, 58, 68 and 78 g, a choice.

**What it shows** (an M egg, 58 g, from the fridge, in Zürich). A ball 4.74 cm
across (S 4.45 cm, XL 5.24 cm); soft after 5.1 min, medium 6.4, hard 12.7; on
the Jungfraujoch soft after 6.5 min, 26 % later, the water 25.5 °C over the
63 °C there against 35.6 °C in Zürich; from the kitchen table (20 °C) 4.1 min;
XL 6.2 min, S 4.5 min, the times in the ratio of the diameters squared. Water
boils at 98.6 °C in Zürich, 94.0 °C in St. Moritz (1822 m), 88.5 °C on the
Jungfraujoch at 661.5 hPa, 83.3 °C at 5000 m.

**The page.** "The egg in the pot": the egg cut in half, its two faces side by
side, drawn to scale (100 g is 80 px across its radius): on the left a heat
picture (blue at 0 °C through pale yellow to deep red at 100 °C, a scale bar
under it, the yolk's edge dashed and the centre a dot), on the right as it
looks, the white glassy until it sets, the yolk deep orange until solid;
choices for the size (S, M, L, XL), the start (fridge 4 °C, table 20 °C), the
place (Zürich, St. Moritz, Jungfraujoch, or another height, which opens a
slider) and the wish (soft, medium, hard); the clock at ½, 1 or 2 minutes a
second runs until the wish is reached and stops. The minutes to the wish and
the chart of the centre's and the yolk's edge's temperatures against time
(63 °C, 70 °C and the water across, the wish's time marked) are held until the
egg is done or the reader asks. "The egg and the pot, exactly": the mass
(40–90 g), the start (0–30 °C) and the height (0–5000 m); the ball's diameter,
the air's pressure, the boiling point, the time constant, the three times and
Williams's formula. "The trick": the minutes to each wish against the height
(0–5000 m), the three places marked. The preview: the page's egg boiled hard
at two minutes a second, the next one in after 1.5 s. Topic heat, no lesson
(closed forms). **No route**: the defaults carry the egg (58 g, 4 °C, 408 m);
the port (`simulate/egg.ts`) is held to the engine over six eggs (the page's;
a small one from the room at sea level; an XL one on the Jungfraujoch; 30 g at
0.5 °C at 5000 m; 100 g at 30 °C in St. Moritz; Williams's at sea level), each
read at six places at seven times, its figures and every wish's time and
first term, the series on a grid of Fourier numbers from naught and its floor
to 5, the air and the water from sea level to 11 km, and Williams's egg in
water at 100 °C. The page adds six equations, all in what happens, twelve with
the checks'.

**Left out, and said:** the shell; the egg's shape (a ball of the same
weight); the yolk's own, slower diffusivity (Williams's table: 1.22·10⁻⁷ m²/s
against the white's 1.41); the water cooling when the egg goes in; the heat
setting takes; setting over a range and with time, not at one temperature
(Williams's reason why his formula's mountain times come out short); the
weather, which moves the air's pressure and with it the boiling point. Not
said on the page: the height is taken as the standard atmosphere's
geopotential height.

**Checked by** `tests/unit/test_experiment_egg.py`: Williams's table and α;
the ball's mass; the diameters; the yolk's edge and the factor 0.760; β
27.05 s/g^(2/3); the boiling points and the pressure; the series' limits, its
centre against the off-centre form, its fall with time; the series against
the heat equation stepped by finite volumes (60 shells, explicit Euler,
within 0.05 °C at 2, 5 and 10 minutes); every time the page states; the
times in the ratio of the diameters squared; each wish's place at its
temperature at its time; Williams's formula against the series; the
refusals; and the six checks with every figure their words state.
`egg-page.test.tsx`: the egg in Zürich's water with the minutes held and the
twelve equations, 5.1 and 6.5 minutes, a small egg from the table and a
height of the reader's own, the centre, hard and NOAA cases' "Set it up".

**Its checks** (six, `domain/checks/egg.py`), every quote fetched on
2026-12-13 (Williams's page at Exeter, its formula in its picture's text;
his notes CW061201/1 from the Internet Archive's copy of 11 November 2020, as
newton.ex.ac.uk refused the connection, the formulas written out; Wikipedia
from the articles' rendered text): `formula`, his medium egg by his equations
15 and 16 and his table, 272.0 s, against the engine's first term, 4.7·10⁻⁴
apart (his 0.76 against 0.7602), 10⁻³ allowed; `centre`, the centre after
600 s in water at 100 °C, his equation 11 summed by hand a millionth of the
radius off the centre, 57.53 °C, 10⁻¹² apart; `scale`, his β of 27 s/g^(2/3)
against the engine's R²/(π²α)/M^(2/3), 27.05, half a unit of his last digit
allowed; `jungfraujoch` (derived), the boiling point at 3454 m by the
barometric formula and Antoine's equation by hand, 88.51 °C; `noaa`, NOAA's
89.8 °C at 10 000 ft against the model's 89.87, 7.7·10⁻⁴ apart, 10⁻³ allowed;
`hard` (derived), the hard egg by the series, 742.2 s, against his equation
13 at the centre, 743.7 s, 2.1·10⁻³ apart, 5·10⁻³ allowed. The cases' "Set it
up" puts Williams's egg at sea level, where the water boils at 99.997 °C,
shown as 100.0; the centre's holds the clock at ten minutes, the hard egg's
sets it past its time, so the page stops at it with the answer out.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

## When does the ice hold? (`experiments.ice`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #7). A winter
classic, not a museum's exhibit: after a few cold nights a lake freezes over.
How thick is the ice after a week at −10 °C – and after two? The page states
no load the ice carries (below). The museum's "Eisblumen" ("Watch Water Freeze") grows crystals on a
cold plate seen through polarising filters: frost flowers, not ice growing on
a lake, and nothing on its thickness or what it carries; the list (as saved on
2026-12-03) has no other exhibit on lake ice, so the page stands without the
"inspired by" line.

**The model** (`domain/experiments/lake_ice.py`, the page `ice`). The water
under the ice stays at 0 °C; the heat it gives off as it freezes goes up
through the ice and whatever lies on it, one resistance after the other:
`ρ_i·L·dh/dt = (T_F − T_A)/(h/k_i + R)`, `R = 1/h_ia + d_s/k_s`. From
`h = 0` it solves exactly to `h = √((k_i·R)² + 2k_i·θ/(ρ_i·L)) − k_i·R`,
`θ = (T_F − T_A)·t` the frost's degree-days (Zhaka, Bridges, Riska and
Cwirzen's review, *J. Glaciol.* 2022, equations 12 and 21, after Ashton), written
as `a²θ/(√((k_i·R)² + a²θ) + k_i·R)` so thin ice loses no digits. Without
`R` it is Stefan's `h = √(2k_i·θ/(ρ_i·L))` (the review's equations 6, 7, 7b),
the page's √t curve. Neumann's exact solution of the one-phase problem
(Wikipedia, "Stefan problem": `s = 2λ√(αt)`, `βλ = e^(−λ²)/(√π·erf λ)`), the
phases swapped (water at 0 °C freezing from a cold wall), puts the edge at
`2λ√(α_i·t)` with `λ·e^(λ²)·erf λ = St/√π`, `St = c_i·(T_F − T_A)/L`;
`√π·λ·e^(λ²)·erf λ` is summed as its power series of positive terms
`Σ 2ⁿ⁺¹·λ^(2n+2)/(2n+1)!!` (the port needs no `erf`) and `λ` found by 64
halvings. The ice at 0 °C is Engineering ToolBox's (916.2 kg/m³, 2.22
W/(m·K), 2.050 kJ/(kg·K)), the heat of fusion Wikipedia's (333.55 kJ/kg). The
air's `h_ia`, "between 10 and 25 W m⁻² °C⁻¹ and is usually assumed to depend
on the wind speed" in the review, is the page's wind slider, its middle (17.5)
the start; the review ties no wind to either end, so the slider's ends are not
named "still" and "windy" (the coordinator, 2026-12-13), only its label says
"Wind"; the snow is settled
snow, 300 kg/m³, `k_s = 2.22362·ρ_s^1.885` (Yen in the review, 0.23
W/(m·K)), 5 cm of it lying on the ice from the first night (a choice), the
air's `h_ia` taken for the snow's top (the review leaves `h_sa` open). The rule
of thumb is the U.S. Army Corps of Engineers', `t_i = C·√AFDD` in inches and
°F·days (ERDC/CRREL TN 04-3, 2004, its table 1 from the Ice Engineering Manual
of 2002): 0.8 for a windy lake without snow, 2.73 cm/√(°C·d); 0.5 to 0.7 for
an average lake with snow, the page taking 0.6 (the note's own example), 2.04.
Across the charts, two lines at 10 and 12 cm: the Swiss Lifesaving Society
SLRG "empfiehlt, eine Eisdicke von 10 bis 12 Zentimetern abzuwarten, bis ein
Gewässer für die Bevölkerung freigegeben werden kann" (SRF, 7 January 2026,
"Zürcher Seen bleiben vorerst gesperrt"), attributed on the page
(`OPEN_LOW_M`, `OPEN_HIGH_M`, held by the engine's test); its brochure
"Tragverhalten von Eis" (3rd ed. 2012, by Röthlisberger, ETH, with the Zürich
cantonal police; the copy on slf.ch) lists 10–12 cm for "grosser Andrang"
among the thicknesses an authority needs before opening ice, and its first ice
rule is "Eisflächen nur betreten, wenn sie von der Behörde freigegeben worden
sind." No time loop: every thickness is a closed form at the clock's day.

**What the page does not say: what the ice carries** (the coordinator,
2026-12-13: a public page must not suggest that 4.8 cm of lake ice carries a
person). The first build drew a person and a group on the ice by Gold's
formula `P = A·h²` with the guidelines' safe `A` = 3.5 kg/cm² (Wikipedia, "Ice
road"; Barrette 2015: 2.5 to 10, recently 3.5 to 7), so a person of 80 kg from
4.8 cm, and the page's lake from day 1.1. Gold's formula is for engineered ice
roads, fitted to breakthroughs and applied by crews who measure the ice; public
advice is far more cautious. So the page has no load, no figures on the ice and
no "from day …"; the engine has no Gold function. The same SLRG brochure,
written for the authorities, puts "vereinzelte Personen" at 5 cm (its own
`5·h²` formula); the page shows only the 10–12 cm before a lake is opened to
the public, and says to go only onto ice that the authorities have opened.

**What checking found.** The task's references were written from memory.
Stefan's quasi-steady law and Neumann's solution hold as written (Wikipedia
writes `β` as latent over sensible heat, the inverse of the usual Stefan
number, and solves melting, not freezing: the case says the step). Ashton's
and Michel's own texts were not fetched: the air's and the snow's resistance
come from the 2022 review that cites Ashton (1986, 1989), and the empirical
`α` from the Corps of Engineers' note, whose table gives `C` in inches per
√(°F·day) for "windy lake with no snow" and "average lake with snow" (no
metric `α`; the page converts, 0.8 → 2.73 cm/√(°C·d)); the same table's
"average river with snow 0.12 to 0.15" stands below its "sheltered small river
0.21 to 0.41", likely a misprint, not used. Ice's `k`, `L`, `ρ`: the review's
own "pure ice" uses Yen's 2.07 W/(m·K) at 0 °C, 917 kg/m³ and "3.88 W d⁻¹
kg⁻¹" (a misprint for W·d/kg, 335 kJ/kg) and states 34.12 mm °C^(−0.5) d^(−0.5),
which the engine's coefficient reproduces with those inputs (34.124); the page's
own ice (Engineering ToolBox's 2.22) gives 35.43. Gold's formula was
confirmed with `A` = 3.5 to 10 kg/cm² (Wikipedia) and 2.5 to 10 (Barrette)
and then left out (above); Gold's 1971 paper itself was not fetched. No page
of the bfu or a cantonal police states a thickness; the Zürich cantonal police
says "keinesfalls dürfen Eisflächen auf Gewässern betreten werden, wenn sie
nicht zum Betreten freigegeben sind" (zh.ch, 2026). The page is not a safety
guide and says so on the play card and in "what happens".

**What it shows** (a week at −10 °C, 70 degree-days, the page's wind 17.5,
no snow). Stefan's ice 29.6 cm, Neumann's 29.3 cm (1.0 % less, St = 0.061),
the lake's 19.6 cm (14.8 at `h_ia` = 10, 22.1 at 25), the rule of thumb's
22.8 cm (17.1 for a snowy lake); the air worth 22.2, 12.7 and 8.9 cm of ice, 5
cm of snow worth 48 cm, the ice under them 6.8 cm after the week (about a
third), its top at −1.0 °C against −6.1 °C bare. Only the degree-days count:
19.6 cm also after 3.5 days at −20 °C or two weeks at −5 °C; two weeks at
−10 °C make 31.1 cm, not 39, where Stefan's ice grows by √2 to 41.9 cm. The
deepest frost the page offers, −30 °C for sixty days at 25 W/(m²·K), makes
1.42 m.

**The page.** "The lake, cut open": the cut drawn to scale against a ruler in
cm from the ice's top (the depth shown the smallest of 20, 30, 40, 60, 80,
100, 150 and 200 cm that holds the frost's last ice), the air's temperature and
the wind's streaks (one to four) above, 5 cm of snow if chosen, the ice's
top's temperature and 0 °C at its bottom, and the thickness; nobody stands on
it. Sliders for the air (−30 to −1 °C), the days (1 to 60) and the wind (10 to
25, the unit in the label: behind the number it left "17.5" two characters on
a desktop), a choice of snow (none, 5 cm); the clock at ½, 1 or 2 days a
second runs to the frost's last day and stops. Tiles for the day, the ice and
its top; the chart of the lake's ice, Stefan's √t and the rule of thumb against
the days, the SLRG's 10 and 12 cm across, is held until the frost is over or
the reader asks. "The frost in numbers": the degree-days, the ice by each law,
the top, the air and snow as ice, Stefan's and the rule's coefficients, St.
"The trick": the ice against the days at −5, −10 and −20 °C with the reader's
wind and snow, the SLRG's lines across. The preview: the page's frost at two
days a second, the picture at day 5 (15.4 cm). Topic heat, lesson `first_order`
(the page writes `dh/dt` as one equation and solves it by separation). **No
route**: the defaults carry the lake (−10 °C, 7 days, no snow, 17.5); the port
(`simulate/ice.ts`) is held to the engine over six lakes (the page's; under
its snow; 10 W/(m²·K) at −1 °C for a day; 25 at −30 °C for sixty days; 20 cm
of snow at −20 °C; −5 °C for thirty days at 12.3), each read at seven times
from naught to sixty days and its top at six thicknesses, Neumann's series and
`λ` across their range (a Stefan number of 50, past the first bracket), the
review's ice, the snow's conductivity and the rule's coefficients. The page
adds six equations, five in what happens and one in how it is computed, eleven
with the checks'.

**Left out, and said:** the time the lake takes to freeze over (the clock
starts with the first skin of ice); the water's heat from below and currents;
sunshine and the clear night sky; colder ice conducting a little better (2.30
W/(m·K) at −10 °C in the same table); snow falling over the winter instead of
lying from the start, its weight pressing the ice under water and the slush
freezing on top as white ice (the review's §2.4); ice that is not even; and
what the ice carries (above). The snow's top takes the air's heat transfer.

**Checked by** `tests/unit/test_experiment_ice.py`: the ice's values and
Stefan's 3.54 cm/√(°C·d) and 35.43 mm, the review's 34.12 from its inputs;
Stefan's √t and its own equation; Neumann's series against `math.erf`, `λ`
against the transcendental equation, the ratio to Stefan's against its
expansion `√(1 − St/3 + 7St²/45)`; the closed form against the differential
equation stepped by the tests' own Runge–Kutta for four lakes over two weeks
(10⁻⁹); every figure above; the degree-days' law; the rule in its own units
and the note's own example (0.6 and 300 °F·days, 10.4 in, "a 10-inch-thick
sheet"); the SLRG's 10 and 12 cm, and that the engine has no load function;
the refusals; the five checks and every number their words give.
`ice-page.test.tsx`: a lake just frozen over with its chart held and eleven
equations, the chart asked for, snow chosen and a colder air, and the snow's
and the air's "Set it up".

**Its checks** (five, `domain/checks/ice.py`), every quote fetched on
2026-12-13 (the review from Cambridge's PDF, CC BY 4.0, its formulas written
out; the Corps' note from the University of North Texas's archive of federal
websites, 9 January 2009; Wikipedia from the articles' markup; Engineering
ToolBox's table): `stefan`,
Stefan's coefficient with the review's pure ice, 34.124 against its printed
34.12, half a unit of its last digit allowed; `neumann` (derived: Wikipedia
melts, the page freezes), Neumann's thickness after the week, 29.35 cm, by a
hand bisection with the library's `erf`, 10⁻⁹; `windy`, the rule for a windy
lake in its own inches and °F (14 °F, 126 °F·days, 8.98 in, 22.81 cm),
10⁻¹²; `air`, the review's equation 12 at `h_ia` = 10, 14.83 cm; `snow`, its
equations 15, 18 and 21 with 5 cm of snow, 6.82 cm. A sixth case, `person`
(Gold's `√(80/3.5)` = 4.78 cm), went with Gold's formula.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

## The felt temperature (`experiments.chill`)

**The exhibit** (2026-12-14, the seventh series, `docs/plan.md` #8). A
weather-report classic, not a museum's exhibit: −5 °C and a wind of 30 km/h,
and the weather app says it feels like −13 °C. What does that number mean, and
how cold does a thermometer get in that wind? The museum's list (as saved on
2026-12-03) has wind and cold, but not this: "Windmaschine" lets a visitor feel
force 9 on the body (topics Wärmelehre and Wetter, but no word of temperature
or heat loss), "Windy Pictures II" photographs a face in a fan's headwind,
"Kälte-Test" is about the pain of cold metal, "Heiss - Kalt" about the
receptors. The page stands without the "inspired by" line.

**The sources, read before building** (2026-12-14). The plan's index of 2001
holds: `13.12 + 0.6215·T − 11.37·V^0.16 + 0.3965·T·V^0.16`, T in °C, V in km/h
at 10 m (Wikipedia, "Wind chill"; Bluestein and Osczevski's Table 2 prints it
in its caption), defined at or below 10 °C and above 4.8 km/h (Wikipedia; the
National Weather Service's 50 °F and 3 mph). −5 °C and 30 km/h gives −13.0
(their table) and −13 (Environment Canada's chart). The plan's reference,
Osczevski and Bluestein in *BAMS* 2005 (doi:10.1175/BAMS-86-10-1453), was not
read: the journal's site refused the fetch, and no copy elsewhere is cited. The
model's description comes instead from the authors' own conference paper,
Bluestein and Osczevski, "The basis for the new wind chill temperature chart"
(AMS, 15th Conference on Biometeorology and Aerobiology, 2002, paper 6B.1,
on the AMS's site): the face is the **upwind side** of a vertical cylinder
18 cm across, the convection taken at 50° from the wind by Kreith's method
("about equal to the average over the front 160 degrees"); 38 °C inside
(their equations and text; their figure's caption says 37); the tissue's
0.091 m²·K/W, the 95th percentile of twelve volunteers; the wind at the face
two thirds of the station's, and a walker's 1.34 m/s added to it; still air
*is* that 1.34 m/s. The plan's "against the still air's natural convection"
is therefore wrong: the index's calm is a walking pace, forced convection
too. Its "h growing with V^0.6 or so" holds for the whole cylinder
(Churchill–Bernstein's Nu grows as Re^0.615 between the walker and 30 km/h),
not for the windward side the index uses. Environment Canada's bands (fetched
from its page, through the Internet Archive's copy of 2025, as canada.ca
refused a plain fetch): low 0 to −9, moderate −10 to −27, high −28 to −39 "any
exposed skin can freeze in 10 to 30 minutes", very high −40 to −47 (5 to 10),
severe −48 to −54 (2 to 5), extreme −55 or colder (under 2), and "In sustained
winds over 50 km/h, frostbite can occur faster than indicated". Its chart has
one place where the formula rounds otherwise: at −30 °C and 30 km/h it says
−45, the formula −45.6. The National Weather Service: 0 °F and 15 mph give
−19 °F, "exposed skin can freeze in 30 minutes"; its own fit in °F and mph
agrees with the metric one to 0.11 °F across the page's range. The Beaufort
forces from Wikipedia's table in km/h.

**The model** (`domain/experiments/wind_chill.py`, the page `chill`). The felt
temperature is the index, reported to whole degrees (a half up), its band by
the reported number. Behind it a face as Bluestein and Osczevski describe it,
but with **Churchill and Bernstein's surface-averaged** Nusselt number for the
whole cylinder (Wikipedia, "Churchill–Bernstein equation"), the only
cylinder correlation fetched; the air's properties at 0 °C and 1 bar whatever
its temperature (Engineering ToolBox: ν 13.49 mm²/s, k 24.35 mW/(m·K), μ
17.22 µPa·s, c_p 1.006 kJ/(kg·K), so Pr 0.711); radiation `εσ(T_s + T)(T_s² +
T²)` to surroundings at the air's temperature, the skin's ε 0.98 (Wikipedia's
0.97–0.999). The skin by repeating their equations (2) and (3), forty times;
then the still air's temperature at which the same skin loses as much,
equation (4), its radiation's coefficient taken anew from each answer, forty
times. The most the tissue lets through, `(38 − T)/0.091`, and the felt
temperature of an endless wind. No time loop.

**What it shows.** At −5 °C and 30 km/h: the index −13.0 °C (Beaufort 5,
moderate risk); the face model's skin 6.0 °C, 352 W/m², h_c 27.6 W/(m²·K)
(walking alone 10.1), h_r 4.6, its felt temperature −18.7 °C, 5.7 °C colder
than the index (1.8 °C at 5 km/h; the gap grows with the wind everywhere).
Without wind the model feels the air's temperature exactly. Both fall with the
air and with the wind, steeply first: at −5 °C from 5 to 10 km/h 2.0 °C, from
30 to 60 km/h 2.7 °C; at most 473 W/m² at −5 °C, −39.8 °C in an endless wind.
At 30 km/h each degree of air is 1.30 felt degrees. The index is colder than
the air wherever it is defined (9.8 °C at 10 °C and 4.8 km/h), so a felt
temperature above naught means air above naught: no frostbite (the National
Weather Service's rule). −20 °C and 30 km/h: −32.6, reported −33, high risk,
10 to 30 minutes.

**The page.** "The face in the wind": a face in profile, the air parting round
the head (the potential flow past a circle; the lines behind the head pass at
its sides), the face's colour from its skin's temperature, five heat arrows as
long as the model's loss, and a thermometer hung in the same wind whose
reading is **held** until the reader turns the wind or asks: the page's
question. Under it "the heat's way": 38 °C inside, the tissue, the skin, the
air's layer (its width as one over the skin's coefficients, a sketch), solid
in the wind, dashed walking through still air at the model's felt
temperature. Sliders: the air −50 to 10 °C, the wind 5 to 100 km/h with the
Beaufort forces marked under the track. The status (the index, reported, and
the force's name), the band and its minutes, the gusts' note over 50 km/h;
figures: the felt temperature, the force, the model's skin and loss, the
thermometer (held). "Felt temperature and wind": the index against the wind
for the air at 10 to −50 °C, the bands' thresholds across, the reader's
weather a point. "The trick": the index and the model at the reader's air,
the model from no wind, its endless-wind limit across. The preview: the wind
from 5 to 80 km/h and back in 8 s at −5 °C, the thermometer's "?" kept.
Topics heat and perception, no lesson. **No route**: the defaults carry the
weather; the port (`simulate/chill.ts`) is held to the engine over the index
on a grid, its edges, the reporting and the bands either side of every edge,
the minutes, the Beaufort forces either side of their edges, Nusselt numbers
either side of the correlation's knee, the face from no wind to 100 km/h at
six temperatures, the limits and five weathers' figures. The page adds five
equations, all in what happens, eleven with the checks'.

**Left out, and said:** the sun (the index assumes a clear night sky; the
National Weather Service: bright sunshine may raise it by 10 to 18 °F); how
fast the skin cools on its way to the balance, which sets the minutes (those
are Environment Canada's bands, not computed; Bluestein and Osczevski: at the
same felt temperature, frostbite comes sooner in strong wind and moderate cold);
wet skin; the air's properties changing with its temperature; shelter. Not
said on the page: the National Weather Service's "clear night sky" and
Bluestein and Osczevski's radiation to surroundings at the air's temperature
are both taken as the model's; a sky colder than the air is not.

**Checked by** `tests/unit/test_experiment_chill.py` (13 tests): the published
points (−13.0, −24 and −33, −24 and −48, 8.6 and −78.0, Environment Canada's
row with its one difference); the two fits in two units (−19.40 °F against
−19.45, at most 0.11 °F); the straight lines and the flattening; the bands and
minutes; the Beaufort forces; the air, the cylinder (Re 17 880 and 92 010,
10.1 and 27.6, the growth as Re^0.615), the radiation linearised exactly; the
face's balances to 10⁻¹²; the model's shape against the index; the tissue's
limit; the sun's 5.6 to 10 K; the figures; the refusals; the six checks and
their words' numbers. `chill-page.test.tsx` (5 tests): the page's weather with
the thermometer held and the eleven legends, the thermometer's reading once the
wind turns, −20 °C high risk, −30 °C and 60 km/h severe with the gusts' note,
the National Weather Service's case set up. `simulate.test.ts` (4 tests).

**Its checks** (six, `domain/checks/chill.py`), every quote fetched on
2026-12-14 (Wikipedia from the articles' wikitext; Bluestein and Osczevski's
PDF from ams.confex.com, its superscripts written with ^; Environment Canada's
page through the Internet Archive; the National Weather Service's page;
Engineering ToolBox's page): `chart`, the index at −5 °C and 30 km/h against
their Table 2's −13.0, 2.5 · 10⁻⁴ apart, half a printed tenth allowed; `edge`,
10 °C and 10 km/h against 8.6, 3.7 · 10⁻³; `canada`, −20 °C and 30 km/h
against Environment Canada's −33, 1.3 · 10⁻², half a degree allowed; `nws`,
the metric formula at 0 °F and 15 mph in °F against the National Weather
Service's own by hand, −19.45 against −19.40, 2.7 · 10⁻³; `cylinder`,
Churchill and Bernstein's Nu at 30 km/h typed again with the table's air,
203.9, to 10⁻¹²; `face` (derived), the model's felt temperature by halving the
skin's and the still air's balances, −18.67 °C, 4 · 10⁻¹⁶ apart. Derived since
no source states this model's number: the index's own model computes the
cheek, not the whole cylinder.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

## The hollow face (`experiments.mask`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #9). A mask
seen from its hollow side looks like an ordinary raised face; walk past it and
it turns its head after you, faster than you walk. Inspired by "Hohlkopf" in
the Technorama's Explorer ("OG 1 | Kopfwelten": "Hat nur Augen für dich. … Es
gibt kein Ausweichen. Dieses Augenpaar folgt dir immer. … Von nahem
betrachtet, zeigt sich, dass dieses Gesicht nach innen, statt nach aussen,
gewölbt ist"): the same thing, so "inspired by" holds; the museum's visitor
also stoops and stretches, which the model leaves out (it walks sideways
only). The page's title, "Das hohle Gesicht", is the plan's; the short name is
"Hohles Gesicht"; its prose echoes nothing of the museum's.

**The model** (`domain/experiments/hollow_face.py`; the page's name `mask`).
A face of the site's own: a relief `z(x, y)` over an ellipse 15 cm wide and
21 cm tall, a dome `c·(1 − r²)^{3/2}` (`c` = 4 cm) with fifteen Gaussian bumps
(the nose's bridge and tip, its wings, the eye sockets and the eyes in them,
the brows, the cheeks, the lips, the chin), 5.7 cm deep at the nose, sampled on
a grid of 40 × 30 cells, 1271 points, each row across the ellipse at its
height. The mask is the relief turned inside out, `(x, y, −z)`. The visitor
stands on an arc round the mask's middle, `θ` right of its axis (±35°), `D`
from it (1–5 m on the page, 1–20 m in the engine). From far off the picture is
the parallel projection square on the line of sight, `u = x·cos θ − z·sin θ`,
`v = y`; the mask's is `x·cos θ + z·sin θ`, the raised face's at `−θ`, point
for point and bit for bit. A raised face turned by `φ` (`R_y(φ)`) and seen
from `θ` is the face seen from `θ − φ`, so the mask's picture is the raised
face turned by `2θ`. The true picture is the central projection onto a pane
`f` = 1 m before the eye, `f·(u, v)/(D − x·sin θ − z·cos θ)`. The eye's
reading is computed from the picture alone: the raised face it knows, turned
and scaled, whose parallel picture comes nearest to the picture's places
across by least squares, `u ≈ x·c − z·s`, two linear equations, `φ = θ −
atan2(s, c)` — exactly `2θ` from the parallel picture, within 0.06° of it from
the true picture at 1 m. The gap: the largest angle at the eye between the
mask's true picture and the raised face's turned by `2θ`, over the grid's
points. Shading: Lambert's `B = max(0, n·L)` per cell (the cross product of
its diagonals); the mask's cells face `(−n_x, −n_y, n_z)`, so a lamp `L` on
the mask shades as `(−L_x, −L_y, L_z)` on the raised face, exactly. The lamp
45° above or below the axis. Closed forms, no time loop. Within the arc no
part hides another: the steepest slope across, 1.06, allows 43.4°, and every
row runs left to right in the picture and every cell faces the eye, raised or
hollow, at the arc's ends from 1 m and 2 m (tested); so the drawing needs no
painter's order.

**What checking found.** The plan's "seen as raised, it turns twice as far as
the visitor walks (Gregory)" holds: Gregory 1997 (*Phil. Trans. R. Soc. B*
352, 1121, §2): "If the mask is rotated, or the observer moves, it appears to
rotate in the opposite to normal direction, at twice the speed"; Wikipedia's
"Hollow-Face illusion": the head "appears to turn twice as fast around its
center than they do themselves". "A hollow mask's eyes follow the visitor"
holds only loosely: Wikipedia says the head "doesn't actually follow them";
in the model the face overtakes, looking `θ` past the visitor. The reversal
identity, written from memory as "Ullman 1979 or Hoffman", is derived here
(no fetched source states it as used; Ullman's book was not fetched); the
quoted sources say one picture has two readings (Bach: "there is nothing that
can tell us if the face is really hollow or normal"; Hill & Johnston 2007:
"a convexity preference when the raw data have ambiguous interpretations").
"Under perspective the pictures differ slightly" holds, and how slightly is
the model's own number (3.1′ at 2 m), which no source gives; Hill & Johnston
found "no difference between perspective and orthographic projection" in the
illusion's strength. The shading reversal holds as Wikipedia has it ("lit
from below … closer to those of a convex face lit from above") and Bach
("Positive and negative versions of the mask only differ in the position of
the assumed light source"); exact in the model, derived. Hill & Johnston's
abstract does not state "turns twice as fast", nor does Papathomas's (2007),
which says such masks "appear to move vividly as viewers move in front of
them" with "a perceived reversal of depth"; both are quoted for what they say.

**What it shows** (the page's mask, the lamp below, the eye 2 m away). The
face is 4.3° wide. At 20° to the right the eye reads the face turned 40° (40.0°
from the true picture), 20° past the visitor; at the arc's end, 35°, 70°, and
69.94° from the true picture at 1 m. The true pictures of the mask and of the
face turned 40° differ by 3.1′ at most from 2 m, 1.2 % of the face's width,
12.5′ from 1 m and 0.78′ from 4 m: a quarter at twice the distance. The raised
face reads 0.0° turned and looks 20° past the visitor the other way. The nose's
tip, 5.65 cm out, appears 9.42 mm aside on the pane at 20° and 2 m.

**The page.** "Walking past the mask": two views, a view group. From above:
the mask cut across through the nose's wings, drawn 700 times a metre (not to
scale with the arc), hollow (the nose away) or raised; the raised face the eye
takes it for, turned by the turn read (dashed), its gaze an arrow; the arc
(±35°) and the visitor on it, dragged along it (`holdTouch`), with the line of
sight. What the visitor sees: the true picture of the mask or of the raised
face, 1200 cells shaded under the lamp in a plaster's colour that is the same
in both appearances, the pupils at the eyes. Beside them the answer (held
until the visitor moves or asks: the status, the face's turn and its gaze
past the visitor), the switch hollow / raised, the visitor's place (−35° to
35°). The chart: the turn read against the visitor's place for the mask and
the raised face, the visitor's own direction dashed, the place marked.
"Change the light and the distance": the eye's distance (1–5 m) and the lamp
(above or below); tiles the gap, its share of the face's width, the face's
width in the picture, the widest angle with nothing hidden. "The trick":
one picture for two faces, the eye's choice, the light; the chart of the gap
against the distance at the visitor's place. Topic perception, no lesson. **No
route**: the defaults carry the mask (2 m, hollow, the lamp below); the port
(`simulate/mask.ts`) is held to the engine over four masks (the page's, the
raised face lit from above, the mask at 1 m lit from above, the raised face at
20 m) at six places along the arc (readings, every 29th point of the picture
and cell's brightness), their figures and turn curves, the grid, the cells'
fronts either side, the profile, the eyes, a turned point, the lamps and the
gap's curve at three places, to 10⁻⁹. Straight on is not among the places:
there the turn read is a symmetric sum's rounding, some 10⁻¹⁶°. The page adds
six equations (five in what happens, one in how it is computed), eleven with
the checks'. The preview has the visitor walk ±30° in 6 s; its picture is
taken 1.5 s in, at 30°, the face turned 60°.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

**Left out, and said:** the second eye, which close up sees the true depths
(Gregory: convex "until viewed from as close as a metre or so"); the visitor's
own movement, of which the model knows only the pictures along the way
(Gregory's "motion parallax becomes effectively reversed"); stooping and
stretching, for which the museum's face follows up and down too; the mask's
colour, edge and outside; cast shadows and light thrown about inside the
hollow; a lamp near the face; angles beyond the arc, where the nose begins to
hide a cheek; how strongly people see the face raised (the model takes the
raised reading as given). A mask turned on a turntable, which the sources
describe as seen turning the opposite way, is not on the page.

**Checked by** `tests/unit/test_experiment_mask.py` (17 tests, 80 with their
parameters): the grid over the ellipse; the relief as dome and bumps,
symmetric; both projections against the rotation matrix and the pinhole by
hand at ten places; the reversal exactly at every point; a turned face as the
face seen from `θ − φ`; the fit reading any turn back and the mask's as `2θ`;
the true picture's reading within 0.1° at 1, 2 and 5 m; the gap falling as
`1/D²` (within 1 %); the mask's cells' fronts and lamps mirrored, Lambert's
law; nothing hidden within the arc and a fold a degree past the widest angle;
the turn curve; the profile and the eyes; every figure above; the refusals;
the checks and their words' figures. `mask-page.test.tsx` (5 tests): the two
views and the eleven legends; the held answer, then 40.0° and 20.0° at 20°,
3.1′, 1.2 %, 43.4°; a walk to −15° letting the answer out and the raised face
at 0.0°; 0.8′ at 4 m and 12.5′ at 1 m; three "Set it up"s.

**Its checks** (five, `domain/checks/mask.py`; fetched on 2026-12-13:
Wikipedia's "Hollow-Face illusion", "Orthographic projection", "Rotation
matrix", "Pinhole camera model" and "Lambertian reflectance" from their
wikitext, Gregory's paper as richardgregory.org publishes it, Bach's page as
published, the Hill & Johnston and Papathomas abstracts from PubMed through
NCBI's E-utilities): `picture`, the mask's nose tip 9.42 mm aside on the pane
from 20° at 2 m, the pinhole's `f·x/x₃` after `R_y(−θ)` by hand, 1e-12;
`reversal` (derived), no difference between the mask's parallel picture from
25° and the raised face's from −25° at any of the 1271 points; `twice`, the
turn read at 15°, 30°, against Gregory's and Wikipedia's "twice"; `perspective`
(derived), the turn read from the true picture at the arc's end from 1 m,
69.94° against 70°, a tenth of a degree allowed; `shading` (derived), the
mask lit from above against the raised face lit from below, no difference at
any of the 1200 cells.

## The blind spot (`experiments.blindspot`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #10). A card
with a cross and a dot beside it: one eye closed, the other fixed on the
cross, the card brought slowly nearer; at one distance the dot is gone, and a
line through its place looks unbroken. Inspired by "Blinder Fleck" in the
Technorama's Explorer ("OG 2 | Licht und Sicht": "Mit einem Auge auf den
Apfel starren und langsam gegen das Gesicht führen. In einer bestimmten
Distanz scheint die Orange neben dem Apfel zu verschwinden", the brain
filling in the missing piece). The same thing, an apple and an orange where
the page has a cross and a dot; the museum gives no numbers. The page's
title, "Der blinde Fleck", is the thing's plain German name; its prose echoes
nothing of the museum's text.

**The model** (`domain/experiments/blind_spot.py`; the page's name
`blindspot`). The spot an ellipse in the field's angles, its middle 15.5° to
the temple side of the point fixed and 1.5° below (Rohrschneider 2004), its
half axes 2.75° and 3.75° (Wikipedia's 5.5° × 7.5°). A dot `s` beside the
cross, the eye `d` straight in front of the cross: `θ = arctan(s/d)`, its
middle on the spot's at `d₀ = s/tan 15.5°`, 3.61·`s`. At the cross's level,
1.5° above the spot's middle, the ellipse reaches `c = a·√(1 − (φ₀/b)²)` =
2.52° either side, 5.04° in all. A dot of radius `r` is wholly gone while both
its edges are inside: from `(s + r)/tan(θ₀ + c)` to `(s − r)/tan(θ₀ − c)`;
the range closes at a diameter of `2s·(T₊ − T₋)/(T₊ + T₋)`, `T± = tan(θ₀ ±
c)`. The view from above's verdict (`covered`): gone, partly (an edge in), or
seen. The screen: a page knows CSS pixels only, and CSS anchors 96 of them to
an inch ("the physical units might not match their physical measurements"),
so the reader matches a rectangle to a bank card (ID-1, 85.60 × 53.98 mm,
ISO/IEC 7810): `85.60/w` mm a pixel; until then the page takes CSS's inch and
says, in the warning colour, that it is a guess. The measure lives in the
page's state only: no key in the browser's storage, so the privacy page is
unchanged, and nothing is sent. Closed forms, no time loop.

**What checking found.** Rohrschneider holds: *IOVS* 45 (9), 3257–3258
(2004), 104 healthy eyes, 15.5 ± 1.1° horizontally (13.0–17.9°) and −1.5 ±
0.9° vertically between the disc's middle and the fovea, from the abstract
(PubMed; the journal's page refused the fetch). Wikipedia ("Blind spot
(vision)", after MIL-STD-1472F) gives "about 12–15° temporally and 1.5° below
the horizontal" and "roughly 7.5° high and 5.5° wide": the size the task wrote
from memory (5–6° × 7–8°) holds; the position there is rougher than
Rohrschneider's 15.5°, which the model takes. ID-1's 85.60 × 53.98 mm holds.
Mariotte's "1660" holds as Wikipedia's "Edme Mariotte" has it ("In 1660 he had
discovered", after Grzybowski & Aydin 2007); "Blind spot (vision)" says "the
1660s" and "around 1668", the year of his "Nouvelle découverte touchant la
veüe"; the page says "about 1660". "The dot vanishes when `s/d = tan 15.5°`" is
the range's middle; "it stays gone over the range set by the spot's width"
holds with the width at the cross's level, 5.04°, not 5.5°, since the spot's
middle lies 1.5° lower, and with the dot's own width taken off at both ends.
Wikipedia's own test puts the eye at "approximately … three times the
distance" between its letters, 18.4° aside, just past the model's outer edge
for a point (18.02°); the page does not repeat that rule.

**What it shows** (the dot 8 cm beside the cross, 6 mm across, the right
eye). The dot's middle on the spot's at 28.8 cm, 3.6 times the 8 cm
(tan 15.5° = 0.28); wholly gone from 25.5 to 33.4 cm; the spot covers 2.7 cm
of the screen there, and a dot wider than 2.7 cm never vanishes whole; the
6 mm dot is 1.1° wide at 28.8 cm. Rohrschneider's ±1.1° moves the 28.8 cm to
26.8–31.2 cm. By CSS's inch the card is 323.5 × 204.0 px, 0.265 mm a pixel.

**The page.** Three cards in "Try it". "First measure the screen": the
rectangle at the card's size, lying or upright, its long side on a slider in
pixels (150–1000), "guessed" until the slider moves and "measured" after;
tiles pixels a millimetre and millimetres a pixel; lying and wider than its
box, a line asks to stand the card upright. "The test": the card at its true
size, the cross 11 mm from its edge and the dot, or a line with a gap in the
dot's place (from halfway to the dot to a quarter of the separation past it,
beyond the spot's edge at the distance the dot vanishes), mirrored for the
left eye; the open eye, dot or gap, the separation (2–15 cm, capped at what
fits the card's box in the screen's measure, and said when capped) and the
dot's diameter (1–30 mm). The rectangle and the test card are boxes of the
page's own, not SVGs: on a phone the first SVG of "Try it" sticks and shrinks
and the next one docks beside it, smaller (`phone-stage.ts`), and a card so
scaled is no longer its size. **Held back** until the eye in the view from
above reaches "gone", or the reader asks: where the dot vanishes and the
range; a dot too wide says so, with the widest that would vanish. "Inside the
eye, from above" (`SIDE.own`, so on a phone its view sticks within its own
card and the two cards before keep their size): the eye enlarged round its
middle, the angles true (one scale both ways), the screen, the cross and its
ray to the fovea, the rays from the dot's two edges through the eye's middle
to the retina, the disc and the nerve, the blind wedge of the field out to the
screen; the dot hollow where gone; the eye's distance (5–100 cm, starting at
twice the vanishing distance, 58 cm); the status (gone, partly, seen, with the
angle) and the angle's tile. "The trick" charts the vanishing distance and the
range against the separation (2–15 cm) for the reader's dot, the card marked.
Topic perception, no lesson. **No route**: the defaults carry the card; the
port (`simulate/blindspot.ts`) is held to the engine over eight cards (the
page's, the left eye, a point, 27 and 28 mm, 10 mm with a point, 300 mm with
60 mm, 30 mm with 29.5 mm) at nine distances (verdicts, edges, angles), the
spot's edges, the guessed card and four measured widths, to 10⁻⁹. The page
adds five equations, all in what happens, eleven with the checks'. The
preview is the view from above at the vanishing distance, the dot gone.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

**Left out, and said:** the spread between people (±1.1° in place alone,
26.8–31.2 cm for 8 cm); the spot's true shape and its blood vessels, small
blind places of their own (Wikipedia: "the blind spot extends over the entire
retina as angioscotoma"); the dot's height (only its width at its own level is
asked; the ellipse narrows a little above and below it); the eye's turning and
its own size (the angles from a point straight before the cross; the view
draws the rays crossing at the eye's middle, not at its nodal point); the
filling-in itself, which the model does not compute; a zoom after measuring,
which the hint asks the reader not to make.

**Checked by** `tests/unit/test_experiment_blindspot.py` (19 tests): the
sources' constants; 28.8 cm and 3.6 times, 15.5° at any separation, tan 15.5°
= 0.28; 5.0° at the cross's level, 13.0° to 18.0°; 25.5 to 33.4 cm and the
verdicts either side of both ends; 2.7 cm of screen and 1.1°; the widest dot,
2.7 cm, a wider one only partly gone; ±1.1° to 26.8–31.2 cm; the range scaling
with the separation; the left eye; CSS's 323.5 × 204.0 px and 0.265 mm; the
refusals; the six checks and their words' figures. `blindspot-page.test.tsx` (7 tests): the three
drawings, the guess and the eleven legends; the card at CSS's inch and the
test card 120 mm wide; the rectangle at 400 px "measured" and the test
redrawn, the card upright; the held answer, 28.8, 25.5 and 33.4 cm, gone at
29 cm and partly at 25 cm; a dot of 28 mm; the left eye and the gap; three
"Set it up"s.

**Its checks** (six, `domain/checks/blindspot.py`; fetched on 2026-12-13:
Rohrschneider's abstract from PubMed through NCBI's E-utilities (the
journal's page answered 403, PubMed's own page only a cookie notice),
Wikipedia's "Blind spot (vision)" and "ISO/IEC 7810" as rendered, the W3C's
CSS Values and Units Module Level 3 as published): `position`, the page's dot
at its vanishing distance seen 15.5° aside (Rohrschneider), 1e-12; `distance`
(derived), 288.5 mm, the tangent written as sine over cosine; `width`
(derived), the page's dot's outer edge at the nearest and inner edge at the
farthest distance 5.04° apart, against the chord of Wikipedia's ellipse 1.5°
above its middle; `near` and `far` (derived), 255.1 and 334.1 mm, the engine's
verdict bisected against the edges worked by hand; `card` (derived), the
card's short side at CSS's inch, 204.0 px, against ISO's sides and CSS's
"1in = 2.54cm = 96px".

## The slanting mortar lines (`experiments.tiles`)

**The exhibit** (2026-12-14, the seventh series, `docs/plan.md` #11). Rows of
black and white tiles, each shifted by half a tile against the one below, thin
grey mortar between: the straight, parallel mortar lines look slanted, one
rising, the next falling, in wedges; with stripes or a chessboard they run
straight, with white or black mortar the effect fades. Inspired by "Schiefe
Kacheln" in the Technorama's Explorer ("OG 1 | Kopfwelten": "Cafe Wall
Illusion: Fliesentäuschung. … Die schwarzen und weissen Quadrate können als
Streifen angeordnet oder zu einem Schachbrettmuster verschoben werden. Die
Fugen dazwischen werden verschieden hell beleuchtet"): the same thing, the
rows shifted from stripes to a chessboard and the mortar lit lighter or darker,
so "inspired by" holds. The page's title is the task's "Die schiefen Fugen",
short "Schiefe Fugen"; `en` "The slanting mortar lines"; the id `tiles`, the
engine's module `cafe_wall`.

**The model** (`domain/experiments/cafe_wall.py`). Morgan and Moulden's
band-pass filter: a difference of two Gaussians, `K = G_c − G_s`, the centre's
spread `σ_c` 2 % of a tile's height (Nematzadeh and Powers' foveal scale, 4 px
for tiles of 200 px) and the surround's 1.6 times that (Marr and Hildreth's
ratio, at which the difference stands for the Laplacian of a Gaussian). The
wall is black (0) and white (1) square tiles, each odd row shifted by the
offset, mortar of luminance `g` between; a Gaussian blurs a rectangle into the
product of two error functions, so the filtered picture `F = Σ L·(B_c(x)B_c(y)
− B_s(x)B_s(y))` is exact wherever it is read, and linear in `g` (the tiles'
part filtered once, the mortar's added per grey). The error function is the
engine's own series of positive terms, `(2/√π)·e^{−x²}·Σ 2ⁿx^{2n+1}/(1·3·…·(2n+1))`,
±1 from 6 on, so the port runs the same sums (the browser has none). **The
tilt**: the mortar under the unshifted row is read on a grid of one period (two
tiles) by its width, 200 × 16 cells, each cut into four triangles about its
middle (the cut is the same mirrored), `F` linear on each and the triangles
cut at `F = 0` (Marr and Hildreth's zero crossings), `|F| ≤ 10⁻⁹` counting as
neither; each bright part adds `+A·e^{iκx}` at its centroid, each dark one
`−A·e^{iκx}`, `κ = π` a tile: `D = Σ s·A·e^{iκx}`, `C = Σ s·A·y·e^{iκx}`, and
`θ = 3π·Im(D̄·C)/(2w)²`. For pieces that lean evenly, shifted by `Δx` from the
mortar's lower edge to its upper one, that is `Δx·w` (exactly
`(6w/π)·sin a·(sin a − a cos a)/a³`, `a = πΔx/2`): the long axis of a piece one
tile long. It is translation-free and mirror-odd, so stripes and the chessboard
(mirror images of themselves) give naught to the last bit; pieces that lean
both ways in turn cancel, and a mortar all one sign gives naught. The next line
leans the other way, `θ(−s) = −θ(s)`; black and white swapped give the same
tilt, `θ(g) = θ(1 − g)` (the filtered picture changes sign). No time loop.

**What checking found.** The task's "Wikipedia «Café wall illusion» quotes
Gregory and Heard's conditions" does not hold for today's article, which names
the paper but quotes no law; the case quotes Gregory and Heard themselves, from
the copy at richardgregory.org that Wikipedia links: law (vii), the mortar's
luminance between the tiles' or "not much darker than the dark or lighter than
the light tiles", law (xiii), mortar "not more than about 10 min of arc", law
(i), wedges reversing when alternate rows are "pushed across half a cycle", and
their wall, strips 7.5 cm wide seen from 2 m, the rows at "a 90° phase angle"
(half a tile). "Vanishes for black or white mortar" holds only in part: Gregory
and Heard call the Münsterberg figure (mortar as black as the dark tiles) "a
limiting and nonoptimal case", weaker but there, and Morgan and Moulden's paper
is about that very figure, whose tilt their filter explains ("both peaks and
troughs along the mortar are oriented along lines that are slightly tilted").
Nematzadeh and Powers' DoG model, read through an edge map, gives "very minor
tilt effects for the Black … and White … mortar patterns", and so does this
one, read through its zero crossings: 0.008°, 0.75 % of mid-grey's. The page
says that people still see a little with thin black lines and the model loses
it. Earle and Maskell (1993) derived from the same filter a reversed tilt for
wide mortar and showed it; the model turns at 5.68 % of a tile, 7.3′ on Gregory
and Heard's wall, where they saw the illusion fade by about 10′. Kitaoka,
Pinna and Brelstaff (2004) found that a round band-pass filter did not reliably
render twisted cords for their figures and needed an elongated one: said on
the page. The plan's "the engine measures the cords' tilt" needed a read-out:
peaks weighted by their brightness do not vanish for white mortar (the bright
line still meanders), and a moment of each piece about its own middle jumped at
the chessboard, where pieces meet only at corners; the coherent lean above is
continuous, vanishes where the symmetry demands, and falls to under a hundredth
for black and white. Its angle is the pieces' lean, not a measured illusion,
which the page says.

**What it shows** (the page's wall: half a tile, mid-grey mortar 4 % of a tile
wide, 5.2′ on Gregory and Heard's wall). The framed line rises 1.09° to the
right, the lines above and below fall as much: wedges of 2.19°. In the middle
of the mortar between two black tiles the filter gives 0.107,
`(g − 0)·(erf(w/(2√2σ_c)) − erf(w/(2√2σ_s)))`. Black or white mortar: 0.008°.
Stripes and chessboard: naught; between them the line always rises, most at
0.55 of a tile (1.11°), and pushed on by a whole tile it falls. Mortar wider
than 5.7 % of a tile: the tilt turns round, −2.69° at 10 %.

**The page.** "The wall": the wall as it hangs, 8 tiles by some 5 rows in its
own black, white and grey (the grey as a screen shows a luminance, so
mid-grey is light grey), the stretch the close view shows framed, a ruler to
lay along any mortar line (a switch, then dragged to the nearest line by
`holdTouch`); beside it (on a phone, docked beside the stuck wall), the
framed line up close, one period, drawn four times
taller than wide, as it is or filtered (the default; a greyscale picture as a
BMP data URL, no canvas), the model's lean drawn through it four times steeper;
the offset (0–1 tile) and the mortar's grey (0–100 %); held until the wall is
changed or the reader asks: the status (rises, falls, straight below 0.05°), the
tilt and the wedge, and the chart of the tilt against the grey. "Change the
mortar": its width (0.5–15 % of a tile), its arc on Gregory and Heard's wall,
the tilt against the width. "The trick": the twisted cord, why grey, why the
offset, the tilt against the offset from stripes to chessboard. Topic
perception, no lesson. **No route**: the defaults carry the wall; the port
(`simulate/tiles.ts`) is held to the engine over eight walls (the page's,
black, white, a grey and offset off the steps, the thinnest mortar, the widest
past the turn, near the chessboard, past a whole tile): figures, the filtered
picture at seven points, `D` and `C`, every 37th value of the band; the error
function at 14 places, two blurs, the arcs; the close view's every 37th value;
the grey curve for two walls, the offset and the width curves; stripes and the
chessboard through the offset curve, whose scale takes their naught. The page
adds six equations (four in what happens, two in how it is computed), eleven
with the checks'. The preview swings the mortar from black to white and back
in 8 s; its picture is taken at 2 s, mid-grey.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

**Left out, and said:** how strongly people see the tilt (the model gives the
direction and where it vanishes; for wide mortar its reversed lean grows,
though people see little there); the step from the pieces to the line seen;
the eye's optics, its many filter sizes at once and the distance (one filter
size against the tiles); the slight tilt with thin black lines; mortar darker
than the black tiles or lighter than the white ones, which a screen cannot show.

**Checked by** `tests/unit/test_experiment_tiles.py` (14 tests, 18 with their
parameters): the series against `math.erf` to 2·10⁻¹⁵ over ±7; a Gaussian's
share of a stretch; the filtered picture against the kernel summed over every
tile and mortar line at two cell sizes (Richardson), at five places to 2·10⁻⁶;
an even patch's naught and the linearity in grey; black and white swapped; the
even lean's closed form and `Δx·w`; every figure above; the grey curve's
symmetry; the offset curve's sign and its most; the reversal by halving and the
width curve; the grid and the close view; the refusals; the checks and their
words' numbers. `tiles-page.test.tsx` (6 tests): the views and the eleven
legends; the held answer, 1.09° and 2.19°, the chart, 5.2′; white mortar
straight; stripes straight and wide mortar falling 2.69°; the switch to the
picture as it is; two "Set it up"s.

**Its checks** (five, `domain/checks/tiles.py`; fetched on 2026-12-14:
Wikipedia's "Difference of Gaussians", "Error function" and "Café wall
illusion" from their wikitext, Gregory and Heard's paper from
richardgregory.org, Nematzadeh and Powers from arXiv, Earle and Maskell's
abstract from PubMed): `uniform`, black mortar between black tiles filtered,
naught to 10⁻¹² (the DoG's null sum); `filter` (derived), the middle of the
page's mortar between black tiles, 0.107, against `math.erf` by hand, 10⁻⁹;
`grey`, the wedge with black or white mortar over mid-grey's, 0.0075, a
hundredth allowed (Gregory and Heard's law (vii), Nematzadeh and Powers'
"very minor"); `stripes` (derived), stripes and the chessboard, naught by the
mirror; `wide`, the width where the tilt turns, 7.32′ on Gregory and Heard's
wall against their "about 10 min of arc", a third allowed.

## How many in the jar? (`experiments.guess`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #12). A jar
full of sweets and the question how many. One person's guess is usually far
off; the median of many guesses comes close, but not exactly: where everyone
errs the same way, so does the middle. The wisdom of the crowd, as Francis
Galton found it at a livestock show in Plymouth in 1906. The museum's
"Weisst Du wieviele Smarties stehn" (Explorer, "OG 1 | Mathemagie") asks the
same question of a picture of sweets, but checks the guess differently: plastic
frames beside it cover a hundredth of the picture, so a visitor counts the
sweets in one and multiplies ("Erst schätzen, dann prüfen"). The same jar
question, not the crowd; whether the page carries "inspired by" is the main
session's call. No brand on the page: the sweets are sweets.

**The model** (`domain/experiments/crowd_guess.py`, the page `guess`).
Guesses of a count spread log-normally: `ln G` normal about `μ` with the
spread `σ`. A. B. Kao and colleagues (*J. R. Soc. Interface* 15, 20180130,
2018) had people in Princeton and Santa Fe guess jars of 54, 139, 659, 5897
and 27 852 objects, each person one jar, and fitted both against the jar's
count `J` (their figure 1c, d): `μ = 0.87·ln J + 0.68`, `σ = 0.16·ln J −
0.30`. So the crowd shares a lean, `b = μ − ln J`; many guesses have the
median and the geometric mean `e^μ`, the mean `e^(μ + σ²/2)` (Kao's §2.3).
The fit is used between 54 and 27 852 only, as Kao et al. use it; the page's
four jars are their first four (the fifth, 27 852, too many sweets to draw one
by one). The median of `n` guesses is `e^(median of ln G)`, and for many
guesses it scatters normally about `μ` by `s = σ·√(π/(2n))` (Laplace's
`1/(4n·f(m)²)` with the normal density at its middle); `band` is
`e^(b ∓ s) − 1`, `within` the chance it lands within a share,
`Φ((ln(1 + share) − b)/s) − Φ((ln(1 − share) − b)/s)`. `Φ` is Marsaglia's
series `½ + φ(x)·(x + x³/3 + x⁵/(3·5) + …)`, summed until a term no longer
changes the sum, so the port needs no `erf` (JavaScript has none). The crowd
is drawn: Mulberry32 (galton's, written again here so a change there unchecks
nothing here), standard normals by Marsaglia's polar method (brownian's, both
of a pair in turn), guess `i` `⌊e^(μ + σ·z_i) + ½⌋`, at least one. More
people are the next guesses of the same stream, so a crowd of ten begins with
the crowd of one; `crowds` takes the medians of consecutive stretches. The
exhibit is the jar of 659 (Kao's figure 1a, 602 guesses), its first seed
1906, the year of Galton's ox. Galton's figures are constants: 787 guesses,
median 1207 lb, the ox 1198 lb as published; 1208 and 1197 as K. F. Wallis
found them in Galton's papers (*Statistical Science* 29, 2014), and the mean
of all the guesses, 1197 lb, from Galton's reply to Hooker. Bounds: jars 54
to 27 852, 1–10 000 people a crowd, at most 100 000 guesses in many crowds,
seeds 0 to 2³² − 1. No time loop: the port is there for a press's thousand
guesses, the chart's medians and the trick's thousand crowds.

**What it shows.** The jar of 659: the crowd's median 559, 15.1 % low, its
mean 735, 11.5 % high, `σ` = 0.739; at 139 the median is 3.9 % high (`b` =
0.039), at 54 and 139 the crowd leans high, at 659 and 5897 low, lower as
jars grow. A single guess at 659 is off by a third or more more often than
not; twice the middle comes as often as half of it. A hundred guesses at 659
scatter by `s` = 0.093 and land between 23 % and 7 % low two times in three;
within 5 % in 10 % of crowds, at 139 in 49 % (49.5 %), with a thousand
guesses at 659 almost never (6·10⁻⁵). Where the lean is over 5 % (54, 659,
5897) the chance falls towards nought with more people; at 139 it rises past
0.95 at ten thousand. For ten guesses the formula's scatter errs on the side
of caution by under a tenth. Galton: 9 lb, 0.75 % (his "0.8 per cent"); by
Wallis 11 lb, 0.92 %; the mean exactly right. Galton's crowd scattered far
more narrowly than any jar's (half its quartiles' spread in the logarithm
under a fifth of a jar's) and its mean lay under its median, the long tail
low, where a log-normal's lies above.

**The page.** "Make your guess": the jar drawn with every sweet in it (flat in
rows, all in sight, so the count drawn is the jar's count: `sweetsOf` finds the
spacing that fills the jar to 86 % of its height, the top layer uneven; six
colours, one path of circles each); the jar Small, Medium, Large, Huge (the
page never names a jar by its count), the reader's guess (a number field,
committed on leaving it or Enter); a status line says how far off the guess is
once the count is out. "Ask the people": +1, +10, +100, +1000 people, up to
10 000; "New people" takes the next seed. Figures: the people asked, the
median, the mean and the geometric mean; **held** (with the count, per jar,
until the reader guesses or asks; a new jar holds its count back again) their
errors, and how many of the crowd are further off than the median and than the
reader. The guesses as a histogram on a log axis, twenty bins a decade, the
decades spanning what is shown; the three middles, the reader's guess and,
once out, the count as upright lines. Once out, the median of the first `n`
against `n` (log), the lean and, from ten people on, the band. "The trick":
chance errors cancel, shared ones do not; the chance within 5 % against the
people asked, 10 to 10 000, for the four jars; the figures of the jar as set
(the lean, `σ`, `s` for 100, the spread of a thousand medians of a hundred,
the chance within 5 % and how often the thousand made it); Galton's ox with
its error as an equation, and Wallis's correction. Topic chance; no lesson.
**No route**: the defaults carry the jar and the seed; the port
(`simulate/guess.ts`) is held to the engine over the constants, six jars (the
four, 1000 and 27 852) at six crowd sizes (the crowd, scatter, band and
chance at three shares), `Φ` at fourteen points either side of its reach,
errors and middles of short lists, five crowds (the exhibit's ten thousand,
and from seeds 0, 2³¹ and 2³² − 1), their guesses, the middles of nine
prefixes and the counts beaten, and four runs of many crowds. The chances are
held absolutely (1e-12): a difference of two `Φ` near one is tiny where the
median rarely lands, and a last bit of `exp` may round otherwise in a
browser. The preview grows a crowd at the jar of 659 to a thousand over six
seconds, held a moment, then the next seed; its first frame some sixty
guesses. The page adds eight equations (five in what happens, two in how it is
computed, one in the trick), thirteen with the checks'.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

**Left out, and said:** why people underestimate large counts and how they
guess; people who talk to each other or see other guesses first (Kao et al.
measured that too; it moves a crowd); jars outside 54 to 27 852; and Galton's
crowd, which is not a jar's (narrower, its long tail low).

**Checked by** `tests/unit/test_experiment_guess.py`: the crowd against Kao's
lines for six jars; the leans' signs; the figures above; the generator against
galton's draws, the normals against brownian's pairs; a guess by hand from
the normals; the prefix property and the crowds as stretches of one stream;
the middles against `statistics`; ten thousand guesses at each jar from five
seeds holding the median, the logarithms' spread and the mean within three
standard errors; the median's scatter over a thousand crowds of a hundred and
a hundred of a thousand at 139 and 659 within three standard errors of a
spread, and at ten within a tenth below; `Φ` against `math.erf` to 2·10⁻¹⁵
from −10 to 10; `within` against `erf`; a thousand crowds of a hundred landing
within 5 % as often as the formula says, within three standard errors of a
share; Galton's and Wallis's figures; `beaten`; the five checks with the
figures their words state; the refusals. `guess-page.test.tsx`: every sweet
drawn (659, and 54, 139, 5897 jar by jar), the count held, the thirteen
equations, a guess's status line, a press as the engine asks it (the medians
of 1 and 1101), the answer asked for, and a check case's "Set it up" (the
medium jar, the trick's thousand crowds at 47.2 %).

**Its checks** (five, `domain/checks/guess.py`; every quote fetched on
2026-12-13: Wikipedia from the articles' wikitext, the markup stripped;
Wallis from arXiv's PDF; Kao et al. from the journal's PDF, read on the
rendered page where the text layer garbles μ and σ): `galton_ox`, the
engine's error of 1207 against 1198, 9/1198, quoting Galton as Wallis quotes
him ("9 lb., or 0.8 per cent.") and Wikipedia's "Wisdom of the crowd"
("within 1%"), with Wallis's archive figures; `kao_median` (derived), the
median of the exhibit's ten thousand guesses, 556, against Kao's `e^μ` =
559.4, allowed three standard errors of the median, 2.8 % (Wikipedia
"Median" §Sampling distribution, "Log-normal distribution"); `kao_mean`, their
mean, 732.7, against Kao's `e^(μ + σ²/2)` = 734.8, allowed three standard
errors of a mean, 2.6 % ("Log-normal distribution" for the SD, "Standard
error"); `median_scatter` (derived), the spread of the logarithms of a
thousand medians of a hundred, 0.0909, against `σ·√(π/(2n))` = 0.0926,
allowed 6.7 %, three times the 1/√(2·999) a spread of a thousand varies by
("Chi-squared distribution": Cochran's theorem and Fisher's √(2χ²)); and
`within_five` (derived), how many of a thousand crowds of a hundred at the
jar of 139 land within 5 %, 472, against the normal distribution's 49.5 %,
allowed three standard errors of a share, 9.6 % ("Normal distribution"
§Cumulative distribution function, "Median", "Binomial distribution",
"Standard error"). **What checking found**: the plan's Galton figures are
Galton's published ones, but Wallis found two slips in them (the 394th of 787
is 1208 lb, the organiser's letter gives 1197 lb), so the median was 11 lb
off, not 9, and the mean of 1197 lb ("later re-readings") is Galton's own, in
his reply to Hooker (Wallis; Pearson's "after some labour: mean 1197" too).
Wikipedia says 800 people; Galton's 787 are what was left after 13 cards
were weeded out. Kao et al.'s fitted lean and spread are their figure's
lines; their text gives only the form `μ = m_μ·ln J + b_μ`. The fit leans the
median high for jars under about 190 (17.5 % at 54): Kao et al. note that the
model predicts overestimates for small numerosities and keep it to the range
they measured, as the module does. Galton's paper itself was read only as
Wallis quotes it and as galton.org's approximate OCR, not quoted from the
scan.

## The three doors (`experiments.doors`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #13). A car
behind one of three doors, a goat behind each of the others. The visitor
picks a door; the host, who knows where the car is, opens another one with a
goat and offers a switch to the door still closed. Stay or switch? The Monty
Hall problem: posed by Steve Selvin in two letters to *The American
Statistician* (vol. 29, 1975; the second names it and carries D. L.
Ferguson's `N`-door generalisation), made famous by Marilyn vos Savant's
"Ask Marilyn" in *Parade* (9 September 1990). A classic with no model at the
museum: the Explorer list (saved 2026-12-03) has no game-show doors, only
"Wolf Ziege und Kohlkopf" (the river-crossing puzzle) and "Tresortüre"
(a toilet's door), neither this. The page stands without a museum.

**The model** (`domain/experiments/monty_hall.py`, the page `doors`). `n`
doors (3 to 10), the car behind each equally often, the first pick any door
equally often. A host who knows opens `k` of the doors not picked, only
goats', uniformly among the sets he may open, and always offers the switch
(Wikipedia's "standard assumptions"); a host who opens at random opens `k` of
the doors not picked whatever is behind them, and a game in which he shows
the car is not counted (Rosenthal's "Monty Fall": the door "just happens not
to contain the car"). Staying keeps the pick; switching goes to one of the
`n − 1 − k` other closed doors at random (with three doors or all but one
opened, the only one). The chances are **counted**, not taken from the
closed forms: every place of the car and every first pick, `n²` pairs, each
split into `L = C(n − 1, k)·C(n − 2, k)·(n − 1 − k)` equally likely cases,
each set the host may open (listed with `itertools.combinations`) taking
`L` over the number of such sets, each door a switch may go to its share of
that; so every chance is a ratio of whole numbers (`count`, `chances`), at
most 4 410 000 cases (ten doors, four opened), exact in a browser's doubles
too. The games come from Mulberry32 (galton's, dice's and snake's, written
again here so a change there unchecks nothing here); its state is the seed
plus one step per draw, so game `i` takes its `k + 3` draws from `(k + 3)·i`
on without the draws before it: the car's door, the first pick, the host's
`k` (each among the doors left to him, `⌊m·u⌋`), and the switch's door among
the closed ones. A reader's own pick takes the place of the second draw.
Each game is scored both ways (`play`). The exhibit's first seed is 1975,
the year of Selvin's letters. Bounds: 3–10 doors, 1 to `n − 2` opened, a
host who knows or opens at random, games 0 to 9 999 of a run, 1–10 000 games
a run, seeds 0 to 2³² − 1. No time loop: the port is there for a click's
game, a thousand games at a press and the trick's chart.

**What it shows.** Three doors: staying wins 1/3, switching 2/3; of the 18
cases the count splits the game into, switching wins 12. With `n` doors and
`k` opened by a host who knows: staying `1/n`, switching
`(n − 1)/(n·(n − 1 − k))` for every setting; ten doors, one opened: 9/80 =
11.25 % against 10 %; all but one opened: 9/10. A host who opens at random:
the car shown in `k/n` of the games (a third with three doors, 80 % with
ten doors and eight opened), and among the rest every closed door alike,
`1/(n − k)`, a half with three doors; counting the games that show the car
as lost would give switching 1/3, as won 2/3. Whatever door a host who knows
opens, switching wins 2/3 given that door (listed one by one), and
Rosenthal's proportions hold: 1/2, 1 and 0 for a host who knows, 1/2, 1/2
and 0 for one at random. The share's standard error is 4.7 points after 100
games, 1.49 after 1000. The exhibit's thousand games (seed 1975): switching
wins 670, staying 330, 0.2 standard errors above 2/3; with a host at random,
669 counted, staying 330, switching 339. With three doors and a host who
knows, every game is won by exactly one of the two ways.

**The page.** "Pick a door": the doors in a row, numbered over them, each a
button (or, once it can no longer be chosen, a picture) read out with its
state; a click (or a key) picks a door, the host opens his at once as the
engine deals it (game `j` of the exhibit's run, the reader's pick in place of
the drawn one), a mark under the pick; then the pick again (stay) or another
closed door (switch), or the buttons "Stay" and "Switch" (to the engine's
drawn door where several are left); every door then opens, the chosen frame
in the colour of staying or switching. A host who opens at random may show
the car: the game ends there, "not counted". The controls beside it: doors
3–10, the host opens one door or all but one, the host knows or opens at
random; the reader's tally (stayed, won staying, switched, won switching,
not counted). "Many games": +100 and +1000 games, each scored both ways, up
to 10 000; "New games" takes the next seed. Figures: the games (counted ones
with a host at random), the shares staying and switching have won, and,
**held** until the first press, ten games by hand or the reader asks, the
chances and the standard error of switching's share. The shares after each
game on a logarithmic axis, the chances dashed once out. "The trick": the
host's knowledge; ten doors, eight opened; the chance to win against the
doors, 3 to 10, for staying, switching with one door or all but one opened,
and either with a host at random; the chances of the game as set; and why
the same goat means less from a host at random. Topic chance; no lesson
(counting). **No route**: the defaults carry the doors, how many are opened,
the host and the seed; the port (`simulate/doors.ts`) is held to the engine
over every count and chance of every setting the engine allows (72), seven
standard errors, 135 single games (five settings, seeds 0, 1975 and
2³² − 1, games 0, 1 and 9 999, the drawn pick and either end's) and six
runs, full or thinned (the exhibit's with either host, ten doors all but one
opened at random for the most games, and short ones). The preview plays game
after game with a switch, its first frame the fourth game's question, the
first the switch wins (`write-previews.mjs`: 1.5 s on, every door open). The
page adds seven equations, five in what happens and two in how it is
computed, twelve with the checks'.

**Left out, and said:** a host who, given a choice, prefers one door
(Rosenthal's "Monty Crawl", where the door he opens tells more), a host who
offers the switch only when it suits him ("Monty from Hell"); and the
television show itself, whose host opened a wrong door but offered a smaller
prize in cash rather than a switch (Monty Hall's letter to Selvin, as
Wikipedia quotes it). Not said on the page: what the reader's switch to a
door of their own choosing among several wins (by the host's uniform choice
the same as a random one; no test asserts it, so the page says nothing of it).

**Checked by** `tests/unit/test_experiment_doors.py`: the count against
every game listed a second time, every order in which the host may open his
doors weighted in exact fractions, for every setting up to seven doors;
`L` and every case accounted for; Ferguson's chance and `1/(n − k)`, `k/n`
for every setting up to ten; switching always ahead with a host who knows;
the three-door, ten-door and random figures above; the conditional 2/3 and
Rosenthal's proportions listed by hand; the generator against Mulberry32's
first draw and galton's, any draw at once; game `i`'s draws by hand for four
settings; the reader's pick in place of the second draw, the host never
opening it or (knowing) the car; exactly one way winning with three doors;
2000 games of five settings from ten seeds within three standard errors;
switching's share over 200 seeds scattering as the binomial distribution
says; a run as its games one by one; every figure above; the refusals; and
the five checks with the figures their words state. `doors-page.test.tsx`:
the doors closed and the chances held, the twelve equations, the host's goat
as the engine deals it and the car to the reader who stays, a switch that
loses, a hundred games' share as the engine's, a host at random showing the
car, a check case's "Set it up" (ten doors, all but one opened).

**Its checks** (five, `domain/checks/doors.py`; every quote fetched on
2026-12-13: Wikipedia from the articles' wikitext, the markup stripped;
Rosenthal's paper from its PDF at probability.ca): `three_doors`, switching
with three doors against `1 − 1/3`, quoting "Monty Hall problem" (the
introduction: "the switching strategy has a 2/3 probability…") and Rosenthal
§2 ("the probabilities of winning are 1/3 if you stick, and 2/3 if you
switch"); `ten_one`, ten doors and one opened, 9/80, against Ferguson's
`(1/N)·(N − 1)/(N − p − 1)` (Wikipedia §N doors, citing Selvin 1975b);
`ten_all_but_one`, ten doors and eight opened, 9/10, the same formula at
`p = N − 2` and its `(N − 1)/N`, with vos Savant's million doors as
Wikipedia quotes them; `monty_fall`, a host at random with three doors, 1/2,
against Rosenthal's proportions (§2 and §4: "respectively 1, 1, and 0 …
respectively 1/2, 1/2, and 0") and Wikipedia's table of host behaviours
("Switching wins the car half of the time"); `seeded_run` (derived), the
exhibit's thousand games with a host who knows, switching's 670 against 2/3
within three standard errors, 6.71 % (it lies 0.5 % off, 0.2 standard
errors), quoting "Binomial distribution" and "Standard error". All but the
run allowed 10⁻¹² (whole numbers divided once). **What checking found**: the
plan's references hold. Selvin's letters themselves (JSTOR) were not read;
their volume, issues and the second's page come from Wikipedia's
references, and Ferguson's formula from Wikipedia's account of the second.
Rosenthal's "Monty Hall, Monty Fall, Monty Crawl" is dated *Math Horizons*,
September 2008, pp. 5–7 by its own PDF ("June, 2005; appeared in Math
Horizons, September 2008"); Wikipedia's reference list gives September 2005,
the date it was written; the module and the case cite 2008. The task's
`(n − 1)/(n·(n − 2))` and `(n − 1)/n` are Ferguson's formula at `p = 1` and
`p = n − 2`, both confirmed; Monty Fall's 1/2 confirmed by Rosenthal and
Wikipedia.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

## The sticker album (`experiments.album`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #14). An
album with places for 680 football stickers, sold in packets of five
different ones. How many packets until it is full, alone, and how many each
when friends swap their doubles? The coupon collector's problem, in the shape
every tournament brings back. A classic with no model at the museum: the
Explorer list (saved 2026-12-03) has no album or collecting exhibit; its
"Daten und Zufall" six are Efron's dice, Mozart's game, the sweets in the jar,
the weather integrator, the million and the dice snake. The page stands
without a museum, and names no brand: Sardy & Velenik's note is cited by its
authors, its university and its year, its title's brand word left out.

**The model** (`domain/experiments/sticker_album.py`, the page `album`). `n`
stickers (50–1000), packets of `k` different ones (1–10), every sticker as
likely as any other in every packet. **Alone**, exactly, by the chain of the
number `c` of different stickers glued in: a packet brings `j` new ones with
`C(n − c, j)·C(c, k − j)/C(n, k)`; worked backwards from the full album, the
mean packets still to come and their variance by the law of total variance
(the geometric wait for a packet with anything new, then what it brings),
`spread`, with a target and a start for the trick's half album and last
sticker; worked forwards, packet by packet, the whole distribution, the short
album's chance added up from the short counts (`beyond`, not one minus the
full, so a small chance keeps its digits; the short end's chances below
10⁻³⁰⁰ are dropped, which moves no digit but keeps a browser off subnormal
doubles: the largest album with single stickers took 0.7 s with them, 0.08 s
without). With `k = 1` the chain is
`n·H_n` and `n²·H_n^(2) − n·H_n` to the last digits. **The share filled** after
`p` packets each: each sticker is in a packet with `k/n` independently of the
other packets, so its copies after the group's `m·p` packets are binomial, and
the mean of `min(B, m)/m` is exact (`share`; alone `1 − (1 − k/n)^p`). **Friends
who swap**: `m` collectors (1–20) buy together, one packet each a round, and
every double goes to whoever lacks it until every album is full (Sardy &
Velenik's "optimal swapping"); the rounds until then (`each`, for every group
size in one pass over the packets) take the chance that every sticker has its
`m` copies as the product of each sticker's own binomial chance, as if the
stickers came independently. That leaves out only that a packet holds exactly
`k`, which makes the counts negatively dependent, so the product is slightly
too often full and the rounds slightly too few: alone 0.06 % below the chain
for 680 stickers, under 0.9 % for every album offered (0.85 % for 50 stickers
in packets of ten). So alone the chain counts, the product only with
friends; against seeded collections it held within their scatter (100
stickers, ten collectors, 400 seeds; and while building, 680 stickers with
two, ten and twenty collectors, 1500 to 3000 simulated each). **One
collection**: Mulberry32 (galton's, written again here so a change there
unchecks nothing here); packet `i` takes the draws `k·i` to `k·i + k − 1`, the
`j`-th the place `⌊(n − j)·u⌋` among the stickers not yet in it; in round `r`
the collectors open packets `m·r` to `m·r + m − 1` (`contents`, `collect`,
which stops in the round that fills every album, at most 50 000 rounds). The
exhibit's first seed is 2010, the year of Sardy & Velenik's note; a packet
costs a franc, their Swiss price. No time loop: the port is there for a
press that opens a packet or every packet to the end, and for the sliders'
curves.

**What it shows.** Alone, single stickers: 4828 for 680, ± 869, more than
seven times the album. Packets of five: 963.16, ± 173 (930.84 for Sardy &
Velenik's 660, 2.4 fewer than their singles' 4666.3 divided by five); at a
franc a packet, 963 francs, and 4136 doubles at the end. The last sticker
alone takes `n/k` = 136 packets on average, more than the album's first half
(94). Groups of the exhibit's album: two need 640 packets each, ten 311 (68 %
fewer), twenty 252; never fewer than `n/k`. More than twice the mean (more
than 1926 packets) befalls about one collector in 2200 (4.56·10⁻⁴; the union
bound `n·(1 − k/n)^t` 2.2·10⁻⁴ above it). Sardy & Velenik's ten friends with a
hundred packets each, 5000 stickers for 660 places, miss some sticker
between them 28 % of the time ("slightly more than 25%"). Their table, by the
same `1 − (1 − k/n)^p`: 547.8, 640.9, 656.8 and 659.4 stickers after 233, 466,
699 and 932 packets, where the note prints 550, 640, 657 and 660. The
exhibit's seeded album (2010) fills in packet 1104; with ten collectors in
round 311.

**The page.** "Open packets": the album's page, a square for each sticker
(a grid sized to the album), filled once glued in or, with friends, filled to
the share of the albums that hold it; the last round's stickers ringed, and
under the page the reader's last packet as cards with the stickers' numbers,
the doubles dashed. Buttons: +1 and +10 packets each, "To the end", "New
album" (the next seed). The controls: stickers 50–1000, a packet 1–10, the
collectors 1–20, the price 0.10–5 francs. Figures: packets each, the share
filled, the places still empty, the doubles left over, the cost each, and,
**held** until an album is full or the reader asks, the mean packets each,
alone their spread, and the expected cost. "Filled against bought": this
album's share against the packets each, and once out the mean share dashed
with a line at the mean. "The trick": the last sticker (`n/k`), swapping and
its floor, Sardy & Velenik's ten friends, the packets each against the group
size for the album as set with the floor `n/k` dashed, the figures of the
setting (alone, with the group, the first half, the last sticker, the chance
past twice the mean), and the bad luck of one in 2200. Topic chance; no
lesson (counting). **No route**: the defaults carry the album, the packet,
the group, the price and the seed; the port (`simulate/album.ts`) is held to
the engine over eight spreads, six tails, five groups' tables, four share
curves, 27 packets (three albums, seeds 0, 2010 and 2³² − 1, packets 0, 1 and
999 999) and five collections (full alone, with ten and twenty, one stopped
short, none opened). The preview fills the exhibit's album at forty packets
a second (`write-previews.mjs`: 1.5 s on, 160 packets, some two thirds
filled). The page adds nine equations, six in what happens, two in how it is
computed and one in the trick, fifteen with the checks'.

**Left out, and said:** rare stickers (Sardy & Velenik counted the stickers
of many boxes and found nothing against all being equally common); boxes of
stickers all different; ordering the last missing ones from the publisher,
which their note counts in and the model does not; swapping that does not
work out; collectors who give up. Not on the page: the note's own prices of
boxes and orders and its cost of a strategy (no test asserts them).

**Checked by** `tests/unit/test_experiment_album.py`: the chain against
`n·H_n` and the variance in fractions for six albums, against Sardy &
Velenik's alternating sum for six albums and packets, and against its own
first-step equations solved in fractions; 1500 seeded collections about its
mean and spread; a target and a start (the last sticker's geometric wait);
the share against `1 − (1 − k/n)^p` and against `E[min(B, m)]/m` summed in
fractions; 400 seeded collections about the share; the groups against a
product summed with `math.comb`, falling with the group and above `n/k`; the
product's 0.06 % and 0.9 %; 400 seeded groups of ten about the product; the
tail against inclusion and exclusion in fractions and summing to the mean;
the generator against galton's, packet `i`'s draws by hand, every packet
different stickers, a collection as its packets opened one by one and its
stop; every figure above; the refusals; and the six checks with the figures
their words state. `album-page.test.tsx`: the empty album and the answer
held, the fifteen equations, a packet and ten as the port deals them, the
album full in the engine's packet 1104 and the answer out, ten collectors full
in the engine's round 311, a check case's "Set it up" (660 stickers, 699
packets).

**Its checks** (six, `domain/checks/album.py`; every quote fetched on
2026-12-13: Wikipedia's "Coupon collector's problem" from its wikitext, the
markup stripped; the removed "Tail estimates" from the revision of
2026-10-08, `oldid=1379115808`; Sardy & Velenik's note from its PDF at
unige.ch, its displayed formulas written out in LaTeX and the brand left out
with […]; Price's lecture notes from their PDF at utexas.edu): `fifty`, 50
single stickers, the chain against `50·H_50` = 224.9603 (Wikipedia's note);
`fifty_spread`, their standard deviation 61.95 against Wikipedia's variance;
`packets`, 660 stickers in packets of five, the chain against Sardy &
Velenik's alternating sum (Stadje 1990), 930.84, worked in fractions;
`table`, their 657 stickers after 699 packets against the engine's 656.76,
allowed half a sticker (0.076 %; 0.037 % off); `exhibit` (derived), the same
sum for 680, 963.16; `twice` (derived), the chance past 1926 packets against
the union bound with packets, `n·(1 − k/n)^t`, allowed a thousandth (2.2·10⁻⁴
off). All but the last two allowed 10⁻¹² or 10⁻¹⁰. **What checking found**:
the plan's references hold, with corrections. The task's "Stadje 1990" is
the reference Sardy & Velenik give for packets (with Adler & Ross 2001);
Stadje's paper itself (Adv. Appl. Probab.) was not read. Sardy & Velenik's
note is undated in its text; its PDF was made on 1 June 2010 and cites a
broadcast of 18 May 2010. Its album has 660 stickers (not 680), its 930.84 is
for packets of five; its table's 550 and 640 are coarser than the formula's
547.8 and 640.9; its cost figures (a box, 40 packets and an order, CHF 125 to
155 with nine friends) are not modelled. The tail bound
`P(T > βn log n) ≤ n^(−β+1)` the task recalled from Wikipedia is no longer in
the article (taken out on 2026-10-11 as original research); the case cites
the earlier revision and Price's notes, and stays derived. Wikipedia names
no packets; the packets' step is the case's own.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

## The forest fire (`experiments.forest`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #15). A
classic of chance and of geometry, not a museum's exhibit: a forest seen from
above, each place of a grid holding a tree or not at random, a fire lit along
the left edge and spreading from tree to neighbouring tree. A thin forest
burns a little; from one density on, the fire runs right through. Site
percolation (Broadbent and Hammersley named it in 1957, the exhibit's seed).
The museum's list of exhibits (saved 2026-12-03) has nothing on fire,
forests, percolation or clusters, so the page stands without the "inspired
by" line.

**The model** (`domain/experiments/forest_fire.py`, the page `forest`). An
`L × L` grid, `L` from 1 to 100; place `i`, counted row by row from the top
left, takes the `i`-th draw `uᵢ` of Mulberry32 (galton's, snake's and doors',
written again here so a change there unchecks nothing here) and holds a tree
where `uᵢ < p`, so a denser forest from the same seed keeps every tree and
gains others. Two grids: the square one, four neighbours, and the triangular
one, six, drawn as a rhombus of rows each shifted half a cell (place `(r, c)`
touches `(r, c ± 1)`, `(r − 1, c)`, `(r − 1, c + 1)`, `(r + 1, c − 1)`,
`(r + 1, c)`), which is the board of the game Hex. The fire is a
breadth-first search from the left column's trees: each tree catches in the
step after its first neighbour, burns one step, then is ash (`burn`: each
place's step, the trees, the burnt ones and their share, whether a tree of the
right column burnt, the steps). Each seeded forest's own crossing density
(`threshold`), the least density at which a chain of its trees joins the
edges, is found by invasion from the left column, always into the
neighbouring place with the lowest draw, the largest draw taken by the time
the right column is reached (Prim's way to the bottleneck path); the forest
crosses at every density above it and at none up to it. So the share of many
forests crossing (`thresholds`, forest `k` from the seed plus `k`;
`crossing_share`) is known at every density at once, and its middle
(`half_point`) and spread (`spread`) are the S-curve's position and width.
Forests up to 4 × 4 are counted exactly (`crossing_counts`, every one of the
`2^(L²)` plantings flooded as a bit set; `crossing_chance`,
`Σ A_k·pᵏ(1 − p)^(L² − k)`). `sweep`: the mean steps and burnt share of fifty
fires of 32 × 32 at each density. The thresholds: Newman and Ziff's
0.59274621 for the square grid, 1/2 for the triangular. The exhibit: 50 × 50,
square, 55 %, seed 1957. Bounds: sizes 1–100, densities 0–1, 1–10 000
forests a run, seeds 0 to 2³² − 1. No time loop the engine has to answer; the
port is there for the forest a slider plants, its fire, the chart's 1600
crossing densities and the trick's 3100 fires.

**What it shows.** The exhibit's forest (1364 trees) burns 315 at 55 % and
dies after 47 steps; it crosses from 61.24 % on. A 2 × 2 forest crosses with
`2p² − p⁴` on four neighbours (7/16 at one half, 57.9 % at the threshold) and
`3p² − 2p³` on six; at the threshold 3 × 3 crosses with 56.7 %, 4 × 4 with
55.6 %. On the Hex board the trees join left and right exactly when the gaps
do not join top and bottom, and the board turned over its long diagonal swaps
the two pairs: so `P_L(p) + P_L(1 − p) = 1` and `P_L(1/2) = 1/2` for every
size counted (1 to 4; the counts themselves obey `A_k + A_(n−k) = C(n, k)`).
The S-curve's width, the spread of the forests' crossing densities, shrinks
to about 0.6 each time the side doubles (`L^(−1/ν)`, ν = 4/3; 400 forests of 8
and of 32 on either grid). The fire burns longest a little above the
threshold: in forests of 32 × 32 at 64 % with four neighbours, 54 % with six.

**The page.** "Light the forest": the forest from above (green trees, red
burning ones, ash; the rhombus for six neighbours, a line along the edge that
is lit), "Light the edge", Run/Pause and "Burn out" while it burns, "New
forest" (the next seed); the grid (four or six neighbours), the density
(0–100 %, half-percent steps) and the side (2–100); figures: the trees, the
burnt share and the steps so far, and, **held** until the reader has seen a
fire die and one cross (or asks), the forest's own crossing density. A fire
runs a side's width of steps in about three seconds, at once under reduced
motion. "The crossing chance" (held likewise): the share of 400 forests of 8,
16, 32 and 64 places a side crossing against the density, the threshold and
the density as set marked, and where half of the 64 × 64 cross. "The trick":
a forest's own tipping density; the Hex board's one half; the small forests
counted exactly at the density as set; the steps and the burnt share against
the density, fifty forests of 32 × 32 at each. Topics chance and geometry; no
lesson. **No route**: the defaults carry the grid, the side, the density and
the seed; the port (`simulate/forest.ts`) is held to the engine over the
draws of six seeds, eight fires place for place (the smallest forest, a bare
one, a full one, the exhibit's below and above its threshold, a rhombus at
one half, the largest forest on either grid) with each one's crossing
density, five runs of crossing densities (the chart's smallest and middle,
short ones, one past 2³² − 1) with their shares, middles and spreads, every
exact count and chance, and the sweep on both grids. The preview burns forest
after forest of 50 × 50 at 60 %, each from the next seed. The page adds
eight equations, four in what happens, three in how it is computed and one in
the trick, thirteen with the checks'.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

**Left out, and said:** wind and slopes; trees that burn longer than a step
or catch from farther than a neighbour; a fire that dies in a tree; trees
that grow again (the Drossel–Schwabl forest-fire model, which this is not);
the fire's time in minutes rather than steps.

**Checked by** `tests/unit/test_experiment_forest.py`: the fire against every
tree's step relaxed until nothing changes; the crossing density against a
union-find that plants in the order of the draws, for 80 forests; a forest at
its own density not crossing and just above it crossing; the crossing share as
the share of fires that run through; the exact counts against every planting
of up to 3 × 3 set alight by that relaxed fire; the 2 × 2 polynomials in
exact fractions; the Hex identities for 1 to 4; the generator against galton's;
the S-curve's narrowing; the half-points of 400 forests within a hundredth of
the threshold on both grids; the sweep's peaks; the exhibit's forest; every
figure above; the refusals; and the five checks with the figures their words
state. `forest-page.test.tsx`: the forest unlit and its density held, the
thirteen equations, the fire that dies at 55 % and the one that crosses at
62 % as the engine burns them letting the answer out, the next seed's forest on
either grid, a check case's "Set it up" (the Hex board).

**Its checks** (five, `domain/checks/forest.py`; every quote fetched on
2026-12-13: Wikipedia from the articles' wikitext, the markup stripped; the
three papers from their arXiv PDFs): `square` (derived), the middle of 1000
forests of 32 × 32 from the seed 1957 against Newman and Ziff's 0.59274621
(Wikipedia's "Percolation threshold" table and the paper's abstract and (3)),
allowed three standard errors of a median, `√(π/2)·σ/√N` with `σ = 0.04`
(Wikipedia "Median", §Sampling distribution): 0.80 %, it lies 0.38 % under;
`cardy` (derived), the share of the same forests crossing at `p_c`, 52.1 %,
against Cardy's crossing probability for a square, computed in the module from
his (8) with the modulus found by halving (`k = 3 − 2√2`, η = 1/2) and the
checks' midpoint elliptic integrals, 1/2, with Langlands, Pouliot and
Saint-Aubin's Table 3.2 (site percolation on the square lattice, a 1000 × 1000
square: 0.5000 by Cardy, 0.5001 measured), allowed three standard errors of a
share, 9.5 %; `triangular` (derived), the middle of 1000 forests on six
neighbours against 1/2 (Wikipedia: every fully triangulated lattice has the
site threshold 1/2), 0.95 %, it lies 0.11 % under; `hex` (derived), the 4 × 4
Hex board at one half counted over its 65 536 plantings, 1/2 exactly, against
the hex theorem (Wikipedia "Hex (board game)"); `two_by_two` (derived), the
2 × 2 forest at `p_c` against `1 − (1 − p²)²` by hand, with Langlands et al.'s
definition of the crossing probability as the sum over the crossing
configurations. **What checking found**: the plan's 0.592746 holds (Newman and
Ziff's 0.59274621(13); later work, 0.59274605079210, agrees to the sixth
digit); Newman and Ziff measured wrapping probabilities on periodic grids,
not crossings of open squares, so the page cites them for the number only.
"At p_c a square crosses with 1/2" is Cardy's for the scaling limit;
Wikipedia's "Cardy formula" is another formula (the entropy of a conformal
field theory), so the case cites Cardy's paper and Langlands et al., whose
model `M0` is exactly this site percolation. The triangular 1/2 holds, and on
the rhombus it holds at every size, not only in the limit. The claim "the
fire's duration peaks near p_c" holds only "a little above it" on these
finite forests (64 % and 54 % at 32 × 32), and the page says so.

## Galileo's bells (`experiments.ramp`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #16). A ball
rolls down a gentle slope past little bells it strikes. Evenly spaced, they
ring faster and faster; for an even beat the gaps must grow as 1 : 3 : 5 : 7;
pushed up from below, the ball rings the same beat backwards. The question:
how many times the first stretch must the second be? Inspired by "Im Rhythmus
ist die Kraft" in the Technorama's Explorer (outdoors, "Technorama Draussen"):
a ball in a track, rolled down or pushed up "mit Schwung", striking movable
bells whose rhythm "spiegelt unmittelbar die Beschleunigung und Verlangsamung
der Kugel wider". The same thing; the museum asks whether the rhythm differs
up and down, the page asks for the spacing of an even beat and plays both
ways. The museum's description gives no numbers. The page's title is the
task's, "Galileis Glockenbahn", short "Glockenbahn"; nothing of the museum's
text is echoed.

**The model** (`domain/experiments/galileo_ramp.py`; the page and its id are
`ramp`). Constant acceleration from rest: `s = ½·a·t²`, `v = a·t`, the run
`T = √(2L/a)`; a bell at `s_k` rings at `t_k = √(2s_k/a)`, so `s_k = L·(k/N)²`
rings an even beat `T/N`. Rolling without slipping, `a = g·sin α/(1 + I/(m·r_c²))`
(Wikipedia, "Rolling", with `r_g² = I/m`), the solid ball's `I = (2/5)·m·r²`;
on a flat track `r_c = r`, `5/7`. In a groove of width `w` the ball rolls on
the two edges, `r_c = √(r² − (w/2)²)` (derived: the edges touch it `w/2` either
side of its middle, in the plane across the track; rolling, those points stand
still). Pushed up from the foot with `v₀ = a·T`, just to the start:
`s = ½·a·(t − T)²`, rings at `T − t_k` up and `T + t_k` down. In momentum
terms the force left after the spin, `F = m·a`, adds `m·a·Δt` each beat. The
sound, assumed: each bell a sine, C6 to D7 pentatonic (`440·2^((n − 69)/12)`),
struck as the ball's middle passes, fading as `e^(−t/τ)`, `τ` = 0.3 s. The
exhibit: 2 m at 2°, a ball 4 cm across of 260 g, flat; six bells evenly spaced
at first. Closed forms, no time loop.

**What checking found.** The task's references hold: the odd numbers are
Galileo's (*Discorsi*, third day, Theorem II, Corollary I, in Crew and de
Salvio's translation on Wikisource, "1, 3, 5, 7") and Wikipedia's "Galileo's
law of odd numbers"; `5/7·g·sin α` is Wikipedia's "Rolling" formula with the
solid sphere's `2/5` ("List of moments of inertia"); HyperPhysics, named in
the task, was not quoted (its pages found were not the rolling one), the
Wikipedia pair carries the case. The groove's factor is derived and the case
says so; "Rolling" only says that `r_g/r` changes "if the object is made to
roll with different radiuses". Settle's re-enactment (*Science* 133, 1961,
19–23) could not be read; Wikipedia's "Two New Sciences" says of it that the
experiments "were replicated using the methods described by Galileo, and the
precision of the results was consistent with Galileo's report", which the page
repeats and no number rests on. Galileo's own figure is checked instead: a
quarter of the channel in "precisely one-half" of the time (Salviati, [212–213]).
The legend of Galileo timing the ball with bells or frets on the plane is in
no source read and the page does not tell it.

**What it shows.** `a` = 0.2445 m/s², `5/7`, the run 4.05 s. Six bells evenly
spaced (33.3 cm) ring after 1.65, 2.34, 2.86, 3.30, 3.69 and 4.05 s, the
intervals shrinking from 1.65 to 0.35 s. Spaced for an even beat, at 5.6,
22.2, 50, 88.9, 138.9 and 200 cm: every 0.674 s, gaps 1 : 3 : 5 : 7 : 9 : 11,
the places the same at any slope or groove; the third bell, a quarter down,
rings at 2.02 s. Pushed at 0.99 m/s it stops at the top after 4.05 s and is
back after 8.09 s, ringing the beat up and down. A groove half the ball wide
(20 mm): `15/23` = 0.652, 4.23 s; the widest (36 mm): 0.32. `F` = 0.064 N,
0.043 kg·m/s each beat, 0.26 kg·m/s at the foot; a heavier ball rolls the
same. The bells: 1046.5 Hz (C6) to 2349.3 Hz (D7).

**The page.** The track from the side to scale (`ramp-views.tsx`), as steep as
it is, the ball and bells drawn larger; the bells to slide along it, each by a
grip (`holdTouch`), kept 1 cm apart and in order; lit as they ring. Let go and
Push up, Run/Pause; five, six or seven bells; evenly spaced or for an even
beat; the slope (0.5–10°); the sound, off at first (`useGlidingTones`, one sine
per bell, seven voices, volume, nothing stored); figures: the run, how far off
an even beat (the longest less the shortest interval over their mean, in
percent) and the ball's momentum now; a table of each bell's place, gap, gap
over the first and interval. Under it the way against time with each ring a
dot in its bell's colour (the kit's `SeriesChart`, drawn once per run, not each
frame). **Held back** until the ball has reached the foot with the bells
ringing an even beat (within 2 %): the verdict, the beat and the last gap over
the first. "Change the track": length (0.5–6 m; the bells keep their shares),
the groove (0–36 mm, half the ball marked), the ball's mass (0.01–5 kg, log);
the share of `g·sin α`, `a`, the run, the speed at the foot, `F` and the
momentum at the foot. "The trick": the speed against time in equal beats, the
area cut into equal triangles, 1, 3, 5, 7 …, and Galileo's quarter. Topics
sound and momentum, no lesson. The preview lets the ball go again and again
past the six bells, silent; its picture 3 s in. **No route**: the defaults
carry the track and the count of bells; the port (`simulate/ramp.ts`) is held
to the engine over five tracks (the page's, the half groove, the shortest and
steepest in the widest groove, the longest and gentlest with the largest ball,
one between) with seven sets of bells each (even for 1, 5, 6 and 7, equal for
6 and 7, one dragged), places and speeds let go and pushed at nine times from
before the run to past it, every figure and ring both ways, the bells' tones
and the fading. The page adds eight equations (seven in what happens, one in
how it is computed), fourteen with the checks'.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

**Left out, and said:** rolling resistance and the air; the speed each bell
takes; slipping (rolling without slipping is assumed); the ball's size against
the bells; the buffer at the foot, where the ball simply stops; a push harder
or softer than the one that just reaches the start. The sound's timing is the
frame's (a ring is heard within a frame of its time, some 17 ms).

**Checked by** `tests/unit/test_experiment_ramp.py` (13 tests): the exhibit;
`5/7`, 0.2445 m/s², 4.05 s; `½·a·t²` and `a·t` against each other; the evenly
spaced rings and intervals; the even beat's places, 0.674 s, the odd numbers
for one to seven bells on two tracks and the places unchanged by slope and
groove; the quarter in half the time and the squares at three slopes; the push,
its 0.99 m/s, the beat reversed, the top at 4.05 s and the foot at 8.09 s;
the groove's `√3/2·r`, `15/23`, 4.23 s and 0.32, energy kept on three tracks;
the momentum's equal steps, 0.064 N, 0.043 and 0.26 kg·m/s, the mass changing
no time; the bells' tones and fading; every refusal; the six checks and their
words' figures. `ramp-page.test.tsx` (10 tests): the views and the fourteen
legends; the evenly spaced bells' places and intervals; the even beat, its
places and ratios, unchanged at 8°; seven bells, 0.58 s; a bell dragged to
50 cm; the held answer only after an even beat has run to the foot; the answer
asked for; two "Set it up"s; the sound off; the preview.

**Its checks** (six, `domain/checks/ramp.py`; every quote fetched on
2026-12-13: the *Discorsi* from English Wikisource's wikitext of the third day,
Wikipedia from the articles' wikitext): `quarter`, the third of six bells
spaced for an even beat, at a quarter of the track, rings at half the run,
against Galileo's quarter in "precisely one-half" and the replication's
sentence in "Two New Sciences"; `odd`, the way in the fourth of six equal
beats over the first, 7, against Corollary I and "Galileo's law of odd
numbers"; `rolling`, 0.24446 m/s² on the flat track against "Rolling" and the
solid sphere's `2/5`; `groove` (derived), 0.22320 m/s² in a 20 mm groove,
`15/23`; `beat`, the interval between the third and fourth bells, `T/6` =
0.6742 s, against "Equations of motion"'s SUVAT; `push`, the top bell passed
on the way up at 3.3709 s, five sixths of the run, against the same and the
*Discorsi*'s "on planes sloping upward there is retardation". All within
10⁻¹².

## The ball launcher (`experiments.launcher`)

**The exhibit** (2026-12-14, the seventh series, `docs/plan.md` #17). Two
wheels a ball's width apart turn against each other; a ball pushed in between
is gripped by both rims and thrown. Equally fast, they throw it straight; with
one faster it leaves spinning and its path bends: side by side to the left or
the right, one above the other it floats or dives. Pitching machines for
baseball work so. The question: the left wheel turns faster; does the ball
bend to the left or to the right? Compared with «Zwei Räder und ein Ball» in
the Technorama's Explorer (EG, "Mechanikum", under "Entgegengesetzte
Kreisbewegungen"): a ball between two wheels, "Wie bewegt sich der Ball, wenn
beide Scheiben gleich schnell drehen? Wie verhält er sich, wenn die Räder mit
unterschiedlicher Geschwindigkeit rotieren?", its topics kinematics and
rotation. It shares the rolling contact between two wheels turning against
each other, and the question of equal and unequal speeds; it says nothing of a
throw or a flight, and its picture was not seen. "Inspired by" in part at
most; the main session decides. The page's title is the task's, "Die
Ballwurfmaschine", short "Ballwurfmaschine".

**The model** (`domain/experiments/ball_launcher.py`; the page and its id are
`launcher`). **The throw:** the ball rolls on both rims without slipping, its
two contacts a diameter apart across the throw `d`, from the first wheel to
the second along `e`; spinning at `ω⃗ = ω·(d × e)` they move at `v ± r·ω`, so
`v = (v₁ + v₂)/2`, `ω = (v₁ − v₂)/(2r)`, and the spin factor
`S = r·ω/v = (v₁ − v₂)/(v₁ + v₂)`, free of the ball's size; the Magnus force
along `ω̂ × v̂` then points along `e`, towards the slower wheel. Side by side
the first wheel is the left, the axis upright; one above the other the first is
the lower, the axis level (backspin when it is the faster). **The flight:**
gravity, the drag `½·ρ·C_D·A·v²` against the velocity and the Magnus force
`½·ρ·C_L·A·v²` along `ω̂ × v̂` (Nathan's Eqs. 1 and 2, Fig. 1), `C_L` from the
spin factor of the spin's part across the motion by Sawicki, Hubbard and
Stronge's two lines, `1.5·S` below 0.1 and `0.09 + 0.6·S` above; the spin
stays as the wheels gave it. Six equations stepped by Runge–Kutta every 5 ms,
the landing and the crossing of the chosen distance each found within its step
by 40 halvings; each throw is flown with its spin and without, and the bend is
the two flights' distance where they pass the chosen distance (across side by
side, in height one above the other). **The ball** is a baseball, Nathan's
(0.145 kg, 36.4 mm), because the lift of a spinning ball thrown by a two-wheel
machine was measured on one; his air, 1.23 kg/m³; `C_D` = 0.35, Kagan and
Nathan's 0.346 to two digits. Rims 0–50 m/s, their mean 1 m/s at least; 0–45°
up from 0–2 m; the bend read 1–60 m away; air 0–1.5 kg/m³. Lesson: numerics.

**What checking found.** The task's formulas hold, with these corrections:
- The contact's `v` and `ω` are derived (the case says so): Wikipedia's
  "Rolling" gives the rule (the points of contact move as the surfaces they
  touch), Nathan only that his machine's speed and spin "can be independently
  adjusted by varying the rotational speed of the two wheels".
- Nathan (2008) gives no formula for `C_L(S)`: his values stand in his Fig. 5;
  he finds the "parametrization of Ref. 5" (Sawicki, Hubbard and Stronge,
  *Am. J. Phys.* 71, 2003) "an excellent description of the data" for
  0.1 < S < 0.3 and 80–110 mph, his data reaching S = 0.09 to 0.595. The two
  lines are quoted from Meyer and Bohn (*Am. J. Phys.* 76, 2008, Eq. 8, read in
  arXiv:0712.0380v2), who credit Sawicki, Hubbard and Stronge; their paper was
  not read. Past 0.6 (one wheel standing gives S = 1) the line is extended,
  and the page says so.
- Nathan presents no drag coefficient ("Results for CD are not presented");
  `C_D` comes from Kagan and Nathan (*Phys. Teach.* 52, 2014): 0.346 for one
  pitch, 0.28 to 0.58 over nearly 8000.
- Briggs (1959) was not used: the paper could not be read, and Nathan writes
  that its data needed a correction raising `C_L` by about 50 %. In its place
  Nathan's Table I, the deflection after 55 ft of pitches computed with Adair's
  drag and the two lines and "in accord with experimental observations": the
  page meets all four rows within half an inch (15.7, 21.3, 14.4 and 19.2 in
  against 16, 21, 14 and 19).

**What it shows** (the page's start: rims at 30 and 20 m/s side by side, 10°
up from 1 m, the bend read at 15 m). 25 m/s (90 km/h), 137.4 rad/s, 21.86
turns a second, S = 0.20, `C_L` = 0.21; at the throw the Magnus force 2.32 m/s²,
24 % of the weight, the drag 3.86 m/s². The ball bends right, towards the
slower wheel: 43.1 cm at 15 m; it lands 24.2 m away after 1.06 s, 1.13 m to
the right (24.26 m without spin); the mirrored rims bend it as far left. One
above the other, backspin floats it 42.7 cm and it lands at 29.1 m; topspin
dives it 42.6 cm, down at 20.9 m. Equal rims, no spin, no bend; without air it
still turns 21.86 times a second and nothing bends. Both rims 1.6 times as
fast: the same S, 2.56 times the force. Nathan's pitch (75 mph, 1800 turns a
minute): 54.0 cm, 21.3 in, after 55 ft. Without air at 30° from 1 m: 56.87 m.

**The page.** "The machine" (`launcher-views.tsx`): one drawing, the throw
from above and from the side, each panel with the machine enlarged at its left
(the wheels face on where the panel looks along their axles, each with an arrow
as long as its rim is fast, the ball with its spin and the speed it leaves at;
edge on the other way), the spinning ball's trail (solid) and the same throw's
without spin (dashed) as the clock runs, the chosen distance dashed across
both; across the flight the scale is stretched, the marks in metres. The
wheels side by side or one above the other, the speed (real time, ¼, ⅒), Throw
and Run/Pause; each rim (0–50 m/s, raised to keep the mean at 1 m/s) and the
distance (1–60 m); figures: the speed at the throw, the turns a second, S, the
Magnus force over the weight, where it lands, and **held back** until the ball
is down or the reader asks: the bend and the verdict (right or left, floats or
dives, straight, no air, down too soon), with a chart of the path, across or
up against the way along the ground, with and without spin. "Change the
throw": the angle (0–45°), the height (0–2 m) and the air (0–1.5 kg/m³), with
the drag and the Magnus force at the throw, the highest point, the time in the
air and the landing without spin. "The trick": the speeds across the ball
between the rims, even from `v₁` to `v₂`, the middle at their mean; the spin
factor as the rims' difference over their sum; the force with the square of
the speed; no air, no bend. Topics momentum and flow, lesson numerics. The
preview throws the page's throw at half speed; its picture 1.5 s in. **No
route**: the defaults carry the throw; the port (`simulate/launcher.ts`) is
held to the engine over eleven throws (the page's; one above the other with
backspin, and with topspin from low; equal rims; a spin below the knee; one
wheel standing at 45° from 2 m in the densest air, read at 60 m; Nathan's
pitch; no air at 30°, and the fastest throw without air; one from the ground
that lands at once; one down before its distance), their start, spin, the
equations of motion, both flights (thinned) and figures, and the lift's fit at
six spin factors. The page adds six equations (five in what happens, one in
how it is computed), eleven with the checks'.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

**Left out, and said:** the spin's slow decay in flight; how the drag changes
with the speed and the spin (a baseball's drag crisis); the seams; the wheels'
grip, which never slips here, and the ball squeezed between them; wind; past
S = 0.6 the lift's line runs on beyond the measurements.

**Checked by** `tests/unit/test_experiment_launcher.py` (15 tests): the start,
the ball and the air; the contacts moving with the rims in both layouts at
three angles; S as the rims' difference over their sum; the two lines and their
knee; the lift and the drag at the throw, 24 %, and 2.56 times at 1.6 times the
speed; 43.1 cm, 24.2 m, 1.13 m, 1.06 s and the mirror; floating 42.7 cm and
29.1 m, diving 42.6 cm and 20.9 m; equal rims and no air; the range without air
at four throws and its top; Nathan's four rows within half an inch, 21.3 in;
5 ms, forty halvings, 137.4 rad/s; a tenth of the step; every corner down
within the longest flight; every refusal; the five checks and their words'
figures. `launcher-page.test.tsx` (6 tests): the views, the throw from the
rims and the eleven legends; the bend held, right, 43 cm at 15 m, and the
chart; one above the other, floating 43 cm; equal rims, straight, and no air;
Nathan's pitch from its "Set it up", 54 cm at 16.8 m; the preview.

**Its checks** (five, `domain/checks/launcher.py`; fetched on 2026-12-14:
Nathan 2008 from the author's PDF, Meyer and Bohn from arXiv, Kagan and Nathan
from Kagan's PDF, each cited by its DOI; Wikipedia's "Rolling" and
"Projectile motion" from their wikitext): `contact` (derived), the flight's
spin from rims of 30 and 20 m/s, 21.862 turns a second, against
`(v₁ − v₂)/(2r)`; `lift`, what the spin adds to the equations of motion at the
throw, 2.317 m/s², against `½·C_L·ρ·A·v²/m` with the two lines' 0.21; `drag`,
3.862 m/s² against 3.818 with Kagan and Nathan's 0.346, 1.2 % (the engine's
0.35), half its last digit allowed; `table`, Nathan's 75 mph pitch with 1800
turns a minute after 55 ft, 54.0 cm against his 21 in (53.34 cm), half an inch
allowed; `vacuum`, 56.87 m without air at 30° from 1 m against Wikipedia's
range from a height, within 10⁻⁹.

## The dancing hose (`experiments.hose`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #18). A hose
hangs from an arm over a pond, water spouting from its lower end. With little
water its end sways slowly; turned full on, the hose whips about. Inspired by
"Tanzender Wasserschlauch" (Technorama Draussen, by Ned Kahn: "Das Ende des
Wasserschlauchs wedelt langsam hin und her, fast pendelnd. Voll aufgedreht
peitscht der Strahl wild in alle Richtungen."): the same thing, the flutter
of a cantilevered pipe conveying fluid; the museum's hose swings in every
direction, the model's in one plane, and the museum gives no numbers. The
page's title is the thing's plain name and echoes nothing of the museum's text.

**The model** (`domain/experiments/water_hose.py`, the page `hose`). A
cantilevered pipe conveying fluid, clamped above and free below (Gregory &
Païdoussis, *Proc. R. Soc. A* 293, 512–527 and 528–542, 1966; the hanging
pipe Païdoussis, *J. Mech. Eng. Sci.* 12, 85–103, 1970), in Païdoussis's
numbers: `η'''' + [u² − γ(1 − ξ)]η'' + 2√β·uη̇' + γη' + η̈ = 0`, `u = √(M/EI)·UL`,
`β = M/(M + m)`, `γ = (M + m)gL³/EI`, `τ = √(EI/(M + m))·t/L²`. Galerkin over the
first eight cantilever modes (`1 + cos λ cosh λ = 0` by halving, `1 − σ`
written so it keeps its digits), the projections `B = ∫φᵢφⱼ'`, `C = ∫φᵢφⱼ''`,
`D = ∫ξφᵢφⱼ''` by Gauss–Legendre (16 nodes on 8 panels; orthonormal to
10⁻¹³, `B` against its closed form `4/((λᵢ/λⱼ)² + (−1)^(i+j))`, `Cᵢᵢ =
λσ(2 − λσ)`, `Dᵢᵢ = Cᵢᵢ/2` in the tests). The 16 roots of
`det(s²I + 2√β·u·sB + K) = 0` by Durand and Kerner's iteration with the
determinant evaluated at each guess (complex elimination over float pairs, so
the port repeats it), followed from the flowless hose (guesses `±i√Kⱼⱼ`) in
steps of at most 0.25 in `u`, so each root keeps its mode; a part below 10⁻¹²
of its root's size is naught (the flowless roots lie on the axis). `ω = −is`
as Païdoussis writes it; `u_cr` where the largest `Re s` first passes 10⁻¹⁰
of the largest root, scanned in steps of 0.25 up to `u = 40` and halved 41
times. The time loop: `(q, q̇)` by the shared RK4 at 0.002 in `τ`; the linear
equations grow without end past `u_cr`, so the drawing's state is scaled down
whenever the slope's root mean square passes 0.5 rad (shape and rhythm kept,
the amplitude the drawing's, not physics'). A nudge gives `q̇ⱼ` the projection
of a sideways speed `V·ξ²`, 0.5 m/s at the end. The hose: 16 mm inside and 20
mm outside, `EI = 19.4 MPa · 3.27 · 10⁻⁹ m⁴ = 0.0634 N·m²` from Guo, Zheng &
Palffy-Muhoray's measured garden hose (arXiv:2009.06698, 2021), its own mass
from its wall at an assumed 1300 kg/m³ (soft PVC), 0.147 kg/m, cold water at
1000 kg/m³, 0.201 kg/m; β = 0.58, and γ = 53.8 at the page's 1 m.

**What checking found.** The task's references were written from memory.
Gregory & Païdoussis hold (*Proc. R. Soc. A* 293, two parts, 1966; their
abstracts read through Crossref, the Royal Society's pages refused the
fetch), as does Païdoussis 1970 for the hanging pipe ("In the case of hanging
cantilevers buckling instability does not occur"). Wikipedia ("Euler–Bernoulli
beam theory") gives the roots as `β₁L = 0.596864π` and `β₂L = 1.49418π`; the
task's 1.8751 and 4.6941 hold to their four decimals. No published `u_cr`
against `β` could be fetched from Gregory & Païdoussis or Païdoussis's book;
in their place two published values: Beck's column, which the pipe is at
`β = 0` (Doaré's CISM lecture notes say so; Kirillov & Overton, arXiv 2021:
"stable against flutter if … 0 ≤ p ≲ 20.05"), where the engine's `u_cr²` is
20.0502; and the hanging pipe of the nonlinear literature, `β = 0.142`,
`γ = 18.9`, whose `u_cr` Dehrouyeh-Semnani (arXiv:2311.06252, 2023) gives as
6.175, 6.1425 and 6.1225 with three, four and five functions of the slope:
the engine finds 6.1088 (6.1085 with ten modes), 0.22 % below, less than the
source's own last step (0.33 %). A course term paper's table (IISc, 2021, not
used) lists 5.5779 at `β = 0.2` without gravity; the engine's algorithm gives
5.6012, 5.5938 and 5.5922 with four, six and eight modes, settling 0.26 %
above it, so its figure likely comes from another method. The
momentum flux `ρAU²` is derived from Wikipedia's "Thrust" (`T = v·dm/dt`). The
name: Díaz-Marín & Jenkins (arXiv:1806.01527) call it the "garden hose
instability"; Szmidt, Konowrocki & Pisarski (*Meccanica* 56, 2021) describe
the loose garden hose and the follower thrust of the momentum flux. A garden
hose's EI was not found as such; Guo et al.'s measured modulus and second
moment are taken, the wall's density assumed.

**What it shows** (the page's hose, 1 m). Without water it swings 0.66 times a
second (1.51 s; a 1 m pendulum 2.01 s). A little water damps it: 40 L/min
takes a swing to 1/e in 0.30 s, fastest at 74 L/min (5.5 per second); just
above 95 L/min (7.89 m/s, `u_cr = 14.04`) the third mode grows, 3.66 times a
second; at 120 L/min it grows at 8.6 per second. The push at the end at
95 L/min is 12.5 N (the weight of 1.27 kg). Without gravity it whips from 67
L/min; 139 L/min at 50 cm, 108 at 70 cm, 87 at 1.20 m, 224 at 30 cm (beyond the
slider). Twelve modes put `u_cr` 0.14 % lower (0.15 % at 1.2 m).

**The page.** "The hose over the pond": the arm, the clamp, the hose drawn
from the time loop's state with its length kept (each piece turned by the
slope), the jet leaving the end along it at the water's speed and falling
into the pond (straight without gravity, the pond gone); nudge (alternating
sides), hold still, run and pause; the water 0–150 L/min with the speed; the
live status; figures: the water's speed, `u`, the push at the end, and, held
until the hose has whipped 1.5 s (or asked), `u_cr`, where it whips (L/min) and
how often it then swings, and the verdict. Under it, held with them,
Païdoussis's Argand diagram: the first four modes' roots, `Re ω ≥ 0`, faint
from no water to a third past the crossing (or the reader's flow) and strong up
to the reader's flow, a dot each at it, the stable half above the axis, the
crossing ringed. "Change the hose": the length below the clamp (0.3–1.2 m),
gravity (off: as in a horizontal plane, Gregory & Païdoussis's case), where it
whips, β, γ, `u` per m/s, the water's and the wall's mass per metre, EI. "The
trick": the slowest motion's rate of dying away, or the fastest's of growing,
per second, against the flow, the crossing and the reader's flow marked; why a
little water calms (Coriolis) and more lets it whip (the follower force). The
preview: the page's hose at 120 L/min, nudged, whipping. Topics momentum and
flow, lesson `eigenvalues`. **No route**: the defaults carry the hose and the
start flow; the port (`simulate/hose.ts`) is held to the engine over the
roots, modes, nodes and projections, four hoses (the page's, 50 cm, without
gravity, 1.2 m) in numbers and figures at two flows, five sets of numbers'
roots (Beck's column, the literature's pipe, the page's at rest and past the
crossing), four crossings, the page's hose followed through seven flows,
four runs (without water, calmed, whipping, flat) and a stretch nudged the
other way, to 10⁻⁹. The page adds seven equations, thirteen with the checks'.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

**Left out, and said:** damping in the wall and the air (so without water it
swings on); large bends and the real amplitude (the drawing's cap);
swinging in every direction; a nozzle, swirl and the velocity profile; the
pressure that stretches a real hose; the modes past the eighth.

**Checked by** `tests/unit/test_experiment_hose.py` (34 tests): the roots
against the frequency equation and Wikipedia; orthonormality and the closed
forms of the projections; Gauss–Legendre exact to degree 31; the hose's
numbers; the flowless and weightless roots `±iλⱼ²`; every root against the
determinant, in conjugate pairs; the pendulum-like swing; 95 L/min, 7.89
m/s, 14.04, the third mode, 3.66 Hz; the damping at 40 and 74 L/min and the
growth at 120; gravity and length; twelve modes; the push; the figures and
the loci; the nudge, the runs (swinging on, settling, held at the cap), the
step halved, the cap; the refusals; the checks with every figure their words
state. `hose-page.test.tsx` (6 tests): the view and the thirteen legends, the
held answer (40 L/min calm, 95, 3.66 Hz, 14.04, the diagram, 120 whips, 0
sways), the speed and the push at 95, 67 L/min without gravity and 139 at
50 cm, hold still and nudge, a check case's "Set it up".

**Its checks** (six, `domain/checks/hose.py`): `root` and `second`, the
beam's first two roots against Wikipedia's 0.596864π and 1.49418π (3 · 10⁻⁷,
3 · 10⁻⁶); `frequency`, the slowest root without flow and gravity against
Wikipedia's ω₁ = 3.5160 (4 · 10⁻⁶); `beck`, `u_cr²` at `β = γ = 0` against
Kirillov & Overton's 20.05 (1 · 10⁻⁵; with Doaré's equivalence and Szmidt et
al.'s "equivalent to the follower force in Beck's problem"); `hanging`,
`u_cr` at `β = 0.142`, `γ = 18.9` against Dehrouyeh-Semnani's 6.1225 within
0.33 % (with Païdoussis 1970's abstract, Szmidt et al. and Díaz-Marín &
Jenkins for the name); `thrust` (derived), `ρAU²` at 95 L/min by hand from
Wikipedia's `T = v·dm/dt`, 12.47 N. Quotes fetched 2026-12-13: Wikipedia as
raw wikitext, the arXiv PDFs, Doaré's notes from his ENSTA page, Szmidt et al.
from IPPT PAN's open repository, Païdoussis 1970 and Gregory & Païdoussis
through Crossref.

## The coloured shadows (`experiments.shadows`)

**The exhibit** (2026-12-14, the seventh series, `docs/plan.md` #19). A red, a
green and a blue lamp light a white wall white; a hand before it throws three
shadows, none black: yellow, magenta and cyan, and where two overlap red, green
or blue, black where all three do. Inspired by "Farbige Schatten" in the
Technorama's Explorer ("OG 2 | Licht und Sicht": three lamps, red, green, blue,
on a white background, "sechs verschiedenfarbige Schatten", and the question
which combination makes a yellow shadow). The same thing; the museum gives no
numbers. The page's title, "Die farbigen Schatten", is the thing's plain
German name; its question asks the colour where only the red lamp is kept off
(cyan), and its prose echoes nothing of the museum's text.

**The sources, read before building** (2026-12-14, Wikipedia's REST interface,
as rendered). sRGB's transfer function holds as the plan wrote it from memory:
`12.92·C` up to `0.0031308`, above it `1.055·C^(1/2.4) − 0.055` ("sRGB", the
"inverse OETF as defined in the IEC standard"), and so do the primaries
(x, y = 0.64, 0.33; 0.30, 0.60; 0.15, 0.06), the white D65 (0.3127, 0.3290),
the luminances 0.2126, 0.7152, 0.0722, and the four-digit matrix to `X, Y, Z`,
"these 4-digit coefficients should be considered exact". "Additive color"
holds, its figure's caption the exhibit itself: "Red, green, and blue lights
combining by reflecting from a white wall: secondary colors yellow, cyan, and
magenta …". "Grassmann's laws (color science)" gives the additivity (the
matching values of two beams combined are "the sums of the components") and
Abney's law (the intensity of a mixture is the sum), but **not** the
centre-of-gravity rule for chromaticities the plan's row implies; that is in
"CIE 1931 color space", § Color mixing in CIE xyY, as
`x_mix = Σ(x_i/y_i·L_i)/Σ(L_i/y_i)`, which the checks quote. "A shadow's
position by similar triangles" is the pinhole camera's `(y₁, y₂) = (f/x₃)(x₁,
x₂)` ("Pinhole camera model"), the lamp the pinhole; the half-shadow's width is
derived from it, "Shadow" and "Umbra, penumbra and antumbra" giving only its
definition and "the wider the light source, the more blurred".

**The model** (`domain/experiments/coloured_shadows.py`, the page `shadows`).
The wall the plane `y = 0`; the lamps and the object's middle 1.2 m up; each
lamp a round glowing disc `D` across facing the wall (0 to 20 cm, 2 cm on the
page), `L` before it; the object flat and parallel to the wall, `d` before it:
a hand's outline (37 corners, 17.3 cm across, the forearm down past the
picture) or a rod 4 cm wide and 1.2 m long. Seen from a point of the wall, a
ray to a point of the lamp crosses the object's plane `d/L` of the way, so the
part of the lamp hidden is exactly a disc of radius `(D/2)·d/L` round where the
ray to the lamp's middle crosses that plane, inside the outline: its area by
the edges' triangles from the disc's middle (each edge cut where its line
crosses the circle, a piece between the cuts its triangle, a piece outside the
circle's sector). Only the edges nearer than the radius are measured one by
one: the far ones' sectors add up to what the near ones leave of a whole turn
round a middle inside the outline, or of none (with the middle on an edge, or
within 10⁻⁹ of the radius of one, every far edge's angle is added instead). A
first version decided "inside" by a piece's midpoint and counted a side that
only touched the circle as a whole triangle: a rod whose side lay one radius
from the lamp's picture showed black in the middle of its half-shadow (test).
From a point lamp the shadow is the outline cast from the lamp's foot,
`L/(L − d)` times as large; a lamp `D` across blurs each edge over
`D·d/(L − d)`. The colours: the lamps are the **screen's own primaries**
(sRGB), each lighting one channel in linear light, its brightness 0 to 1, so
the lit wall is the screen's white and every mixture is a colour the screen
shows as computed; a point's light is each lamp's brightness times the share
of it not hidden (Grassmann), shown through sRGB's curve, its brightness `Y`
and chromaticity `x, y` from the standard's matrix. Closed forms, no time loop.

**What it shows** (the page's scene: lamps 2 m out at −20, 0 and +20 cm, the
hand 35 cm from the wall). Each shadow 1.21 times the hand, the red lamp's and
the blue lamp's 8.5 cm apart (the red one's on the right), a half-shadow
4.2 mm wide; on the wall all six colours and black. The shadows' brightness
against the lit wall: yellow 93 %, cyan 79 %, magenta 28 %; where two overlap,
green 72 %, red 21 %, blue 7 %. Half the light is shown as 188 of 255, not
128; the green lamp at a quarter turns the yellow shadow orange (255, 137, 0),
its chromaticity from x = 0.419 to 0.533, on the line from red to green. The
rod a metre out: shadows twice its width, 20 cm apart, each alone. A rod
narrower than the lamp's picture (20 cm lamps a metre away, the rod halfway)
has no full shadow: about half the lamp hidden at most. Spectral green at
530 nm lies outside the screen's triangle (a test, for the page's "left out").

**The page.** "Three lamps and a hand": the wall from the front, 70 × 42 cm
round the lamps' height, a picture of the port's light at every pixel (280
across, fewer for large lamps: finer than a quarter of the narrowest
half-shadow is detail no one sees, and each such pixel needs the disc against
the outline; the default wall takes some 50 ms in V8, put off while a hand
drags, `useDeferredValue`); tap it (or drag the ring) to read a point. Beside
it the view from above, 90 cm either side of the wall's middle and 2.5 m
deep: the lamps and the object dragged in whole centimetres (the object kept
20 cm before every lamp, the lamps within the view), each lamp's rays past
the object to the wall dashed in its colour, its shadow a wedge, the wall's
colours at the lamps' height along the top and a bracket over the front view's
part. Three sliders dim the lamps. The point read: which lamps reach it, which
only in part (the half-shadow), their colour when the reach is whole and the
lamps full, the screen's three numbers, the tiles red, green and blue light,
brightness, x and y; the CIE chart under it, the spectral colours' edge from
the CIE table (`simulate/colour.ts`), the lamps' triangle, the seven lit
patches at the lamps' brightness and the point read, ringed. "Hand or rod,
lamps and distance": the object, the lamps' diameter, the object's distance,
with the shadow's enlargement, the red-to-blue distance and the half-shadow.
"The trick": the three lamps' light along the wall at the lamps' height and the
wall's colours under it. The preview: the hand to the wall and back in 10 s,
drawn four times a second at 160 pixels. Topic light, no lesson. **No route**:
the defaults carry the scene; the port (`simulate/shadows.ts`) is held to the
engine over six scenes (the page's, point lamps, 20 cm lamps with the hand
20 cm before them, the rod a metre out, lamps far aside at three distances and
dimmed, a rod by the wall with 15 cm lamps) at 63 points of the front view and
41 along the lamps' height (every lamp's hidden share and the light), their
figures, spans and mixtures, sRGB's curve, the matrix, the chromaticities and
eight discs against the outlines, two centred on the rod's side and corner.
The page adds five equations, all in what happens, eleven with the checks'.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

**Left out, and said:** the lamps' real colours (more saturated than the
screen's; balanced only by hand); the light falling off with the distance from
each lamp and with the angle (each lamp lights the wall evenly here); light
thrown back by the room and the hand; the hand's depth; and the eye's
contrast, which makes a shadow look more coloured than it measures (the
museum's "Halbschatten", Goethe's coloured shadows, is that effect, not this).

**Checked by** `tests/unit/test_experiment_shadows.py` (33 tests): the scene;
the primaries and white against the sRGB table; the eight patches' screen
colours and brightnesses; the six colours' chromaticities; 188 of 255 and the
curve's knee; the orange and its line; every mixture against the CIE's formula
and inside the triangle, two lamps on its sides; spectral green outside it;
1.21, 8.5 cm, 4.2 mm and 17.3 cm; the rod's shadows a metre out; the
half-shadow's width and middle by bisection for three lamps; point lamps sharp;
no full shadow behind a narrow rod; the disc against a square, a half-plane, a
corner, a segment, a touching side and either way round, the near-edge sum
against every edge's; the six colours and black on the page's wall; the light
as brightness times share; the refusals; the checks and their words' figures.
`shadows-page.test.tsx` (5 tests): the three drawings and the eleven legends;
the lit wall white, half the green 188 and 64.2 %; the yellow shadow's case,
92.8 %, ×2.00 and 40.0 cm; the orange's 0.533 and the half-shadow's case, blue
in part, 50.0 mm; the hand moved to 10 cm, ×1.05 and 2.1 cm.
`simulate.test.ts` (4 tests).

**Its checks** (six, `domain/checks/shadows.py`), every quote fetched on
2026-12-14 from Wikipedia's REST interface: `curve`, half the green light on
the lit wall through sRGB's curve, 0.7354, to 10⁻¹²; `white`, the lit wall's
x against D65's 0.3127, 5 · 10⁻⁵ apart (the four-digit matrix gives 0.31272);
`luminance`, the yellow shadow alone (the rod a metre out) against
0.2126 + 0.7152 (Abney's law and the table), exact; `orange`, the same patch
with the green lamp at a quarter against the CIE's mixing formula from the
table's x, y and Y, 0.5325 against 0.5325, 1.1 · 10⁻⁴ apart (the table's
rounding); `position` (derived), the half-light point of the blue lamp's
shadow bisected on the wall against the rod's side cast by `f/x₃`, −24 cm, to
10⁻¹⁵; `penumbra` (derived), the half-shadow of 5 cm lamps bisected from its
first trace to full shadow against `D·d/(L − d)`, 5 cm, 3 · 10⁻¹¹.

## Coriolis at the billiard table (`experiments.billiards`)

**The exhibit** (2026-12-13, the seventh series, `docs/plan.md` #20). The cue
ball strikes the object ball off centre. Struck at its centre, so that it
slides without spin, it leaves at a right angle to the object ball; struck
high, so that it rolls, it runs on along that line at first and then bends
forward, leaving its own line at about 30° after a half-ball hit (the players'
"30° rule"). A classic: the museum's Explorer list (2026-12-03) has no billiard
exhibit (searched for Billard, Queue, Stoss, Kugel, Drall, Effet), so the page
stands without the "inspired by" line. The page's title is the plan's,
"Coriolis am Billardtisch", short "Billard".

**The model** (`domain/experiments/billiards.py`). Two equal pool balls
(2.25 in, 57.15 mm) on a level cloth, in two closed-form steps. **The hit:**
smooth and perfectly elastic balls push only along the line of the centres,
so the object ball takes `v·cos φ` along it and the cue ball keeps `v·sin φ`
along the tangent line, `φ` the cut angle; smooth balls pass no spin on, so
the cue ball keeps all of its and the object ball leaves with none. **The
cue:** a level cue striking `h` above the centre gives `R·ω/v = (5/2)·h/R`,
rolling at once at `h = 2R/5`; the page takes that spin as the spin at the
hit (the run to the object ball is left out). **The cloth:** the contact
slips at `u = v − w` (`w = ω × r`, what the spin alone would carry the centre
at, rolling); friction `μ·m·g` against it slows the centre at `μg` and turns
`w` at `(5/2)·μg`, both along `−û`, so `u` shrinks at `(7/2)·μg` without
turning: a constant acceleration, a parabola for `Δt = 2u₀/(7μg)`, then a
straight roll at `v_f = (5/7)·v₀ + (2/7)·w₀`, free of `μ`. The angles follow:
`90° − φ` without spin, `tan θ = sin φ·cos φ/(sin² φ + 2/5)` rolling. The
cloth's sliding friction 0.2, Alciatore's typical value. Nothing stepped, no
lesson.

**What checking found.** The plan's row and the brief held, with these
corrections: Wikipedia's "Elastic collision" does not state the right angle
for equal masses; it says "the velocities that are tangent to the point of
collision do not change" (and gives `θ₂ = (π − θ)/2` with `tan θ₁`, from which
90° is a step). The right angle is stated by Alciatore's TP 3.1 ("v'1 and v'2
are perpendicular θ = 90 deg") and Wikipedia's "Glossary of cue sports terms"
(tangent line), which the case quotes. The 30° rule's formula and its maximum
are TP 3.3's (33.67° at a half-ball hit; the maximum 33.749° at a cut of
28.126°, `sin φ = √2/3`, a ball-hit fraction of 0.529, so "near a half-ball
hit" holds); TP A.4 calls it "the famous result from the 1987 Wallace and
Schroeder paper", which was not fetched (it appeared in *Am. J. Phys.* 56
(1988)); the page names them through Alciatore. The glossary's "30°" for a
half-ball hit is the object ball's cut, not the cue ball's angle. The
distance `12/49·v²/(μg)` is TP 4.1's, and Coriolis's own `24/49·W₀²/(2fg)`
(Wikisource, scan page 26, with `f = 0.25`); the parabola is Coriolis's (scan
page 14: "la courbe décrite par la bille est une parabole") and TP A.4's. The
cloth's μ, "0.15-0.4 (typical value: 0.2)", from Alciatore's "Pool Physics
Property Constants".

**What it shows** (the page's start: a half-ball hit, rolling, 2 m/s, cloth
0.2). The cue ball leaves its line at 33.67°, 63.67° from the object ball,
its path bent 26.33° forward from the tangent line; it slides 0.2523 s, rolls
from 26.0 cm after the hit, at 1.12 m/s. Without spin: 90° between the balls,
60° from its line, at 5/7 of `v·sin φ`. Drawn (the cue 0.4 R below): back at
109.1°, bent 49.1°. A quarter and three quarters of a ball: 27.27° and 27.63°.
A full hit stops the cue ball dead without spin and sends it on or back at
2/7 of its speed rolling or drawn. A ball sliding without spin at 2 m/s rolls
after 49.95 cm; twice the speed, four times as far; twice the friction, half.

**The page.** "The table": the cloth from above (1.6 m × 1 m around the hit),
the cue ball coming in from the left along its line, the ghost ball where it
strikes, the tangent line (90°) and the 30° line from there, the object ball's
line with its handle (`holdTouch`) that sets the cut (0–80°), and both paths,
thick while sliding, thin once rolling, a dot where the roll begins. The cue
ball from behind, its tip's dot dragged up or down, Draw/Stun/Follow, the tip's
height (−0.5 to 0.5 R) and the cut as sliders; a tenth, a quarter (the start)
and real time; Shoot. The answer (verdict, the cue ball's angle, the angle
between the balls, the bend) is held until the shot has run or the reader
asks; with it the chart of the cue ball's angle against the cut for stun,
rolling and the reader's cue. "Change the shot": speed (0.5–4 m/s) and cloth
(0.1–0.4), with the slide's time and distance, the roll's speed, the object
ball's and a centre-struck ball's distance to rolling. "The trick": the 5/7
and 2/7 drawn as arrows for the shot, its numbers, speed and cloth only
stretching the curve, why players aim low for a stun from afar. Topics
momentum and angular momentum, no lesson. **No route**: the defaults carry the
shot; the port (`simulate/billiards.ts`) is held to the engine over ten shots
(the page's; stun, draw and between at other cuts; the full hit stopped,
followed and drawn; the widest cut with the cue's top, the fastest ball and
the smoothest cloth; the slowest ball and roughest cloth drawn; the widest
angle at 3.5 m/s), their hits, figures and places at six times each, to
10⁻⁹. The run in to the object ball is drawn at the hit's speed, not
computed. The page adds eight equations (seven in what happens, one in how it
is computed), fourteen with the checks'. The preview shoots the page's shot at
a quarter speed; its picture is taken 2.4 s in, 0.38 s after the hit.

**Joins the experiment of the week** on `SEVENTH_SERIES`, with the seventh
series.

**Left out, and said:** friction between the balls (throw), the balls'
restitution below one, side spin, the cue's tilt and the speed it keeps,
rolling resistance and the spin's decay once rolling (the balls roll on out
of the picture), the cushions, and the run from the cue to the object ball,
where the cloth turns every spin towards rolling.

**Checked by** `tests/unit/test_experiment_billiards.py` (15 tests): the start
and the ball's size; the cue's height against `(5/2)·h/R`; momentum and energy
at the hit at five cuts; the stun's 90° and straight tangent run at four; the
half-ball 33.67°, 26.33°, ¼ and ¾; the widest 33.75° at 28.13° by a scan;
Wallace and Schroeder's formula at six cuts; the draw's 109.1°; the full hit's
stop, follow and draw at 2/7; `(5/7)·v₀ + (2/7)·w₀` and the angle unchanged by
speed and cloth; the parabola's second differences and the straight roll;
0.25 s, 26 cm, 1.12 m/s and the scaling; `12/49·v²/(μg)`, 50 cm, 37.5 cm; the
refusals; the checks. `billiards-page.test.tsx` (5 tests): the views and the
fourteen legends, the trick's numbers; the held answer and the chart; Stun and
a full hit; 4 m/s; the drawn case's "Set it up".

**Its checks** (six, `domain/checks/billiards.py`; fetched on 2026-12-13:
Alciatore's TP 3.1, 3.3, 4.1 and A.4 as PDFs from billiards.colostate.edu,
quoted with their two-dimensional formulas written on one line; his "Pool
Physics Property Constants" page; Wikipedia's "Elastic collision" and
"Glossary of cue sports terms" from their wikitext; Coriolis 1835 as
transcribed on French Wikisource, scan pages 14 and 26): `stun`, 90° between
the balls after a 40° stun; `half_ball`, 33.67° rolling at 30°; `widest`, the
largest angle over all cuts found by halving, 33.749°; `draw`, 109.11° after a
drawn half-ball hit against TP A.4's Eq. 33; `roll`, the object ball after a
full hit, 49.95 cm against `12/49·v²/(μg)`; `bend`, where the computed path
stops bending, read off its positions' second differences alone, 0.2523 s
against TP A.4's Eq. 36. None derived.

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
