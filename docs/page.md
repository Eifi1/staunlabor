# The page

Every exhibit's page has one shape, and the frame (`features/experiments/exhibit-frame.tsx`)
owns it, so a page brings only its own drawing, model and insight. This document is that
shape: the order of the parts, the bars that name them, the stage on a phone. What each
exhibit is and how it is modelled is `docs/experiments.md`.

**The order since 2026-12-14** (Marcel: "Es erschlägt den Betrachter, wenn er nach dem
scrollen auf Formeln stösst"; measured first on all 120 pages, median at 1280 px: "Try it"
1330 px, "What happens" 1328 px with 18 equations, "How it is computed" 528 px with 4,
"The trick" 660 px with none but a chart on 103 pages, the checks 3974 px with 30; the
checks were the wall of formulas, and with them folded the pages are 42 to 52 % shorter):

1. **At the exhibit** (Am Exponat): what stands there and what the visitor does.
2. **Try it** (Ausprobieren): the exhibit's twin, played with a mouse or a finger.
3. **Examples to work out** (Beispiele zum Nachrechnen; until 2026-12-14 "Check it
   yourself", last on the page): the exhibit's check cases (`check-section.tsx`), inside
   "Try it"'s own section, since each is a setting like the sliders (Marcel: "Im Prinzip
   sind das ja auch Einstellelemente"). On a phone they stand under the stuck picture,
   which shows a case at once; from `md` up "Set it up" scrolls back to the play. Each
   case is a tile, folded: its name with the button that sets the exhibit to it, always
   at the right of the name's line (its word only from `sm` up), under the name what it
   checks in one line (the first sentence of its "why") and, at the right, chips: a green
   "✓ exakt" or "✓ auf N Stellen genau" where page and hand agree to two digits and more
   (an absolute deviation under a hundredth of its tolerance counts as exact), a grey
   "weicht 27 % ab · erlaubt 33 %" without the tick for the 30 cases held to a
   measurement or a random run with a wide tolerance (Marcel: a green tick beside 27 %
   read as praising itself), and "hergeleitet" where no source states the formula so. A single rounded value said nothing and seven digits put readers off. Opened (the
   kit's `Collapse`, kept mounted so the browser's find still finds a source's words): the
   setting, the formula, the values by hand and the page's in full, the deviation against
   the tolerance, why, the step, the sources quoted.
4. **The trick** (Der Trick): the one insight that explains it, mostly as a chart.
5. **Mathematical background** (Mathematischer Hintergrund; until 2026-12-14 "What
   happens", third): the model step by step, its formulas; folded at first (the kit's
   `Disclosure`, bare in the part's card, its button in the heading and carrying the
   part's anchor, kept mounted).
6. **How it is computed** (Wie es gerechnet wird): the model as one system and how it is
   solved, with the course's lessons it stands on; last, as it reads after the formulas.
7. **Further**: at the foot, back to every exhibit, on to the next and to a random one.

The parts' bars follow this order: under the header Try it, Examples to work out, The
trick, Mathematical background, How it is computed; on a phone Probieren, Beispiele,
Trick, Hintergrund, Rechnung (en: Try it, Examples, Trick, Background, Method).

**Held answers, one rule since 2026-12-15** (Marcel: "Wenn es einfach umsetzbar ist
sollte es einheitlich sein", then "Ja"). An answer stands behind «Antwort zeigen»
(`held.tsx`) only if it gives away the answer to the page's question and no button of
the page sets it; the page's own moment of "tried" lets it out too. Where a button sets
the answer, the button stands from the start and nothing is held (Coriolis's aim since
2026-12-14; the overhang's furthest stack, the ramp's even spacing, the resonance's
sweep, the elephant's tilt, the caustic's curve since 2026-12-15). A readout that gives
nothing away stands open (the cradle, the metronomes, Kelvin's thunderstorm, the hollow
face, the moon walk, the distorted room, the pulsing reaction). The 66 others hold a
real answer that no button sets, and keep «Antwort zeigen»: on some (the hot-air organ's
howl, the beam's two voltages, the inductor's three axles) it is the only way to the
answer for a reader who cannot hit the try. The metronomes' "now they agree" stands
while they are in step, no longer when asked: it let the words out before they were.

**The page as it is sent, since 2026-12-15.** Every address the router has is a file of
its own (`frontend/link-pages.ts`, written by the build): the shell with the page's
German title, description and canonical address in its head and, for the exhibits and
the lists, its words in its body (an exhibit's sections in the order above, without the
play's numbers), which the app replaces as it starts. Any other address is `404.html`
with a 404 (`deploy/Caddyfile`). Search engines' crawlers read the site in Swiss German
(`main.tsx`): the addresses are German pages, and a crawler's browser says "en-US".

**Nobody sees those words flash by, since 2026-12-28.** Marcel caught them on his phone:
bare German text, in the light theme though he had chosen dark, until the app stood. A
script in `index.html` now sets the reader's theme before the first paint and hides the
words while the app loads; in their place stands a skeleton of the page (header, sidebar,
title, cards), which goes when the first page stands, its chunk included (`page-start.ts`). Without script they stand as before, and they come after eight
seconds should the app not start. `first-paint.test.ts` holds the theme's rule to the kit's.

## Before 2026-12-14, and what still holds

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
in the tab's memory only, nothing in the browser's storage. A bar of its
own was first ruled out (the first screen measured to the pixel, two bars at
the top already); on a phone, the random and the next exhibit are now in the
bar along its foot that took the place of the parts' bar (below).

Under the title a bar names the parts, held under the site's header while
the page scrolls and marking the part being read (Marcel, 2026-11-24): Try
it, What happens, How it is computed (not on the chair, which does not
move), The trick, Check it yourself. It is the kit's `PageContents
variant="bar"` (0.66, built from this site's first one). Its entries are the
parts' own headings; a jump to one adds no entry to the browser's history,
and the mark is worked out in the browser alone, so nothing of it leaves
the page.

**On a phone** (below `md`, 768 px) the parts are a bar along the screen's
foot instead (Marcel, 2026-12-04: "intuitiver wenn es eine bottom bar mit
Icons gibt anstatt der Tabs", and the next and a random exhibit "immer
sichtbar"): an icon over a short word for each part (Probieren, Ablauf,
Rechnung, Trick, Prüfen), the one being read marked by a line on top, then
after a line Zufall and Weiter, up to seven cells (`exhibit-bar.tsx`). It is
drawn as the kit's AppShell draws its bottom bar, which an app without the
AppShell cannot use on its own; from the large text size on the words are
left to screen readers and the icons alone shown, since seven do not fit.
The bar under the header is not shown there, so the top keeps only the
site's header, and the random and the next exhibit at the page's foot give
way to the bar's. The body keeps the bar's height clear under the footer,
and the kit's toasts stand above it.

**The drawing in sight on a phone** (Marcel, 2026-12-04: "Auf mobile sieht
man die Abbildung nicht gleichzeitig mit der Bedienung der Slider"; vertical
sliders, a sheet of controls and only tighter sliders were weighed, and he
chose this): in "Try it" the first view stays under the header while the
controls scroll beneath it, through every card of the part, at most 40 % of
the screen's height (`app.css`, `stage.ts`). A sticky box cannot leave its
parent, and on 57 pages the controls that change the exhibit stand in a card
of their own after the drawing's; so on a phone the cards of "Try it" lay
their frames flat and the part is one column. The rule takes the views' first
drawing, or the first in their first figure; a page whose first view is a
group of views, or that has no `SIDE` views, marks its group `view-group` (its
first stays), and the race and the coil mark their one view `sticky-view` (the
coil's column `flat` as well). Checked on every exhibit at 390
and 360 px and at the largest text size: scrolled to each control after the
drawing, the drawing is in sight above it.

**Smaller as one scrolls on, and cards with a view of their own** (Marcel,
2026-12-05: "bei scrollen sollte das Hauptbild sich verkleinern … 30 oder 40%
kleiner"; and of /contact: "Beide grossen Bilder scrollen und das grössere
schaut unter dem kleineren hervor … die Auswahlen über dem Bild und damit nicht
mehr erreichbar … zwei voneinander getrennte Bereiche"): once stuck, the view
shrinks from its top as the reader scrolls on, by 35 % at most and as fast as
the controls rise under it, so the first of them stays just below it; it grows
back on the way up (`phone-stage.ts`). A transform, not the box's height:
nothing under it moves, and a drag still lands under the finger, since the
kit's `svgPoint` reads the transform with the drawing. 35 % keeps the drawing
readable as a drawing; its smallest labels, mostly 9 to 12 px whole, are 6 to
8 px then (measured on every exhibit; 40 % smaller is hardly different, shrunk
*to* 40 % they were 4 px). A part whose cards each bring a view of their own
(/contact and /sky, `SIDE.own`) keeps every card's frame on a phone: a card's
view sticks only while its card is read.

**The controls under the drawing on a phone** (Marcel, 2026-12-05:
"Bedienelemente immer unter die Abbildungen, Knopfzeile auch stehend", the row
under the drawing): on 77 of 85 exhibits a card's buttons (its header) or its
choices (`SIDE.top`) stood above the view that sticks, out of reach while it
stuck, and on 14 nothing stood under it. On a phone `phone-stage.ts` orders
the column so the view comes first, the card's row of buttons right under it,
then the view's caption, the choices and the rest; the row sticks at the
view's foot, follows it as it shrinks and keeps its own size. The markup's
order, which a screen reader and the keyboard follow, is unchanged, and from
`md` up nothing moves.

**The next picture docks beside it** (Marcel, 2026-12-08: "erst das obere oben
antreffen und beim weiterbringen das weitere Bild daneben", "nicht hälftig",
"nicht unbedingt masshaltig"; then "erst zentriert und falls ein zweites kommt
wird es nach links geschoben, damit das zweite daneben passt"): on a phone, the
first picture after the stuck view in the part's column (an SVG or canvas of
150 × 80 px or more, never a chart) docks beside it as it rises to the button
row. The view keeps the size it shrank to and only moves aside; the picture
takes the room left (the view keeps at most 70 % of the width), its height
capped at about a quarter of the screen's (`DOCK_MAX`), level with the view's
middle if lower. Scrolling drives it both ways, back up too. The docked picture
sticks where it docks (the browser pins it, without a frame's lag), a cover
behind the pair hides what scrolls past, and a figure round it is laid flat so
its text stays in the column. Each picture's caption goes into the stage with
it, under it and as wide as it (Marcel: "Bildunterschrift sollte auch
mitwandern"; side by side the two need their names), two lines at most: a
legend is cut there (/window's ran to eleven lines and made the stage 355 px
tall). Its place in the column stays empty while it is docked, so nothing
under it moves. At the part's foot the stage leaves as one, both pictures,
their captions, the row and the cover: each box sticks only by its own height,
and the docked picture had stayed while the view left (Marcel: "Es sollten
beide verschwinden"). The stage stands 6 px under the header (`--stage-top`),
docked or not: flush under it, the header's line cut the frames' rounded top
corners. 24 of the 85 exhibits have such a
picture (measured at 390 px in Chromium and in Playwright's WebKit, Safari's
engine, 2026-12-08). In WebKit a box cut down to its picture (`clip-path`)
still widened the page by its whole size, so 3 of them scrolled sideways while
docked; the nearest ancestor as wide as the window clips it (`overflow-x:
clip`, which keeps the sticking).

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

## The stage on a phone, 2026-12-14

- **The examples ride under it.** As "Examples to work out" stands inside "Try it"'s
  section, the stuck picture and its row of buttons stay in sight while the reader goes
  through the tiles, and leave at the section's foot. None of the examples' drawings docks
  beside the view (`data-no-dock`).
- **The picture leaves with its row** (Marcel: "Es scheint als würde das Bild zu früh
  überscrollt werden"). The browser lets a stuck box go by its own height, and the view's
  box keeps its unshrunk height under the transform, so at the part's foot the picture left
  while its row of buttons, which follows the shrunk picture, still stood. `footShift`
  (`phone-stage.ts`) moves the shrunk picture down by what the browser pushed its box up
  too early, so picture and row leave together, as docked pictures already did. Measured
  at 390 and 640 px on the carousel, the egg and the hose: the gap between the picture's
  foot and the row stays 16 px to the end.
- **A card's own view leaves with its row too** (2026-12-15). Where a card keeps its view
  (`SIDE.own`, /contact), the view sticks in its card, not in the part, and the correction
  took the part's foot for every view: the picture left its card 16 px before its row (the
  gap grew from 16 to 32 px). Each view is now held to the foot of the box it sticks in
  (`footOf` in `phone-stage.ts`); measured at 390 px, the gap stays 16 px on /contact, as
  on /coriolis and /egg.
- **A band and a line under the row** (Marcel: "Ein paar Pixel Abstand würden besser
  aussehen", "als Abgrenzung nach unten wäre eine Borderlinie hilfreich"): 8 px of the
  page's colour under the buttons, a hairline (`--border`) at its foot, the shadow under
  that (`app.css`).
- **The covers beside the view reach up to the header** as the one above it does: beside
  a shrunk view the text scrolling past showed between it and the header.

## The stage on a phone, 2026-12-17

- **Sizes do not follow the browser's bar.** Chrome on a phone hides its bottom bar as one
  scrolls down and shows it on the way up; the drawings' caps were shares of `dvh`, which
  follows the bar, so every stuck picture grew and shrank with each scroll (Marcel: "Mein
  Browser blendet die untere Zeile immer ein und aus, je nach scroll Richtung. Das führt zu
  unschönem resizing"). The caps are shares of `svh`, the height with the bar shown, which
  stays put (`stage.ts`, `app.css`, the course's charts); where a script needs the height
  (the docked picture's room, the overview's stage), `smallViewportHeight()`
  (`shared/lib/viewport.ts`) measures the same. `stage.test.ts` holds that nothing is sized
  by `dvh`.
- **Nothing between the part and its cards.** On a phone "Try it" lays its cards' pieces out
  as one column with a 16 px gap; the floating top wrapped its two cards in a spacing `div`,
  so its hint touched the stuck view, whose cover (12 px of the page's colour above it) hid
  the hint's last line (Marcel: "Text verdeckt"). A page returns its cards in a fragment.
  Measured on the 135 live pages at 390 px: the floating top's gap was 0, every other
  page's 16.
- **One line of buttons on a phone** (Marcel, on /stirling's three lines: "Das ist zu viel",
  then "Bei allen"): Run and Pause, Restart, and an action whose icon speaks for itself
  show their icon alone in the phone layout (the kit's `usePhoneLayout`, below `md`), in the
  kit's square, their words staying their name and their tooltip; from `md` up the words
  stand beside the icon. Every page takes Run/Pause and Restart from `play-controls.tsx`,
  never from the kit (`play-controls.test.tsx` holds them to it), and an action whose icon
  speaks is an `IconAction` there. An icon speaks when it is the convention for the press
  on any page, not a picture of this exhibit's act: a shuffle for a new random draw, ↻ and ↺
  for a turn this way or that, ↺ for back to the start, a die for a throw, an eraser for
  wiping, a download for saving, ⏻ for on and off, ▶ and ⏸ for a page's own run, a scale
  for even chances, people for a crowd. A hand (push, hold or let go?) and ⏭ (to the end, or
  all at once?) do not: those keep their words. Where a row still wrapped, the words got
  shorter: /decay's "Werfen" (was "Einmal werfen"), /hotspot's "Hand zum heissesten Punkt"
  and "Hand zum Brennpunkt" (were "Hand in den …"), /magdeburg's "Auf ein Zehntel" (was
  "Bis auf ein Zehntel") and its strokes as "+1" and "+10", their words their name, as the
  counting pages write them; /rattleback's two taps lost the hand they both carried; once
  lit or begun, /forest's and /ink's first button is Restart's ↺. Measured in German on
  every page at 390 and 360 px, the "Try it" card's row as it loads and after each of its
  buttons is pressed in turn (a restart comes after a throw, Pause once it walks): before,
  11 pages took two lines at 390 px and 17 at 360 px, /stirling three; with the glyphs
  alone, 6 and 9 (/birthday, /cartpole, /decay, /forest, /hotspot, /ink, /magdeburg,
  /rattleback, /wander); after, every page one line at both widths. The other six languages,
  measured at 360 px on the 103 pages with two buttons or more, then wrapped on five pages
  (/birthday, /decay, /magdeburg, /rattleback, /wander; Hungarian on /rattleback only):
  their words got shorter too (`docs/translations.md`), and all seven are one line at both
  widths. A hint that names an action whose glyph stands alone on a phone ("«Neue Würfel»
  …") still names it by its words, which are its name.
- **A status line whose numbers run keeps its line breaks** (Marcel, 2026-12-27, on /picketfence):
  it is a `StatusLine` (`shared/ui/status-line.tsx`). Each number has the width of the widest
  it has had in that sentence, drawn and not written, so a screen reader has the sentence as
  it is. How wide the numbers will get a page says with `room`
  (by sentence and by the value's name in it, so it holds in every language) or, where it
  reckons that itself, with `widest`; without either a line may still break anew once, the
  first time a number gains a digit. Measured in German on all 1059 pages at 390 px and on the
  309 whose numbers run at 360 px, each played for up to 45 s: 194 pages broke anew on the way
  at one width or the other; 13 still do (aurora, cellsize, cosmicglow, decaychain, electroplating, foehn, girder, haircurl, lookback, lung, mri, pulsar, resistance), where a number grows by
  more digits than a gap should hold, changes its unit, or runs further than it was measured.
  `StatusLine` is on the 265 pages where they did, or where a number changed its length.
