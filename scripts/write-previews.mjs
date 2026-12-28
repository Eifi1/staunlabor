#!/usr/bin/env node
/**
 * The link-preview pictures, `frontend/public/previews/<card>.jpg`: one per
 * exhibit with a page and one for the overview, each the card of
 * `frontend/src/features/experiments/preview-card.tsx` photographed at
 * 1200 × 630 in a headless Chromium (Playwright). The built pages name them
 * in their `og:image` (`frontend/link-pages.ts`).
 *
 *     node scripts/write-previews.mjs                 # every card
 *     node scripts/write-previews.mjs sky wave        # these only
 *
 * Run it after a new exhibit or a changed drawing, and commit the pictures:
 * the build does not take them, so a deploy never depends on a browser.
 * `link-pages.test.ts` fails while an exhibit has none.
 *
 * It starts its own Vite dev server (`preview-server.mjs`), whose `/api` goes
 * to STAUNLABOR_PREVIEW_API (default: the dev API, http://localhost:8002), so
 * the previews that ask the engine are answered; `https://staunlabor.app`
 * serves while the engine there is the branch's.
 *
 * Each preview plays for its SETTLE (ms) and is then held: the picture is that
 * moment, chosen per exhibit where the default shows nothing yet. Playing runs
 * on the clock, so a second run's pictures differ by a frame or two.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { FRONTEND, PORTS, withPreviewServer } from "./preview-server.mjs";

const OUT = path.join(FRONTEND, "public/previews");
const SETTLE_DEFAULT = 3000;
/** The smoke ring needs a push and a second to rise before there is a ring to see;
 *  the Galton board some twelve seconds of balls before its heap shows the bell;
 *  the unstirred drop a pause and two turns before it is a spiral round the gap;
 *  the slinky its 0.8 s on the hand and two thirds of its collapse, the top
 *  half closed and the bottom still hanging; the dice box less, its preview
 *  starting three throws in, so the card is the fourth, half the dice gone;
 *  Newton's cannon its three shots that land, the circle and half the
 *  ellipse, his own picture; the pulsing reaction's beaker, at four minutes
 *  a second, a third of a minute past its third flash, still blue; the
 *  singing glass four seconds into its pour, nine tenths full, its ripples
 *  plain; the jumping ring its rest and half a second of flight, the
 *  aluminium ring near the top of its 1.4 m; the dice snake two seconds, its
 *  six paths met on the twentieth die and on together most of the way down. */
const SETTLE = {
  // The overview's nine stop one by one, each at its own moment (`preview-card.tsx`), the last
  // after 10.5 s.
  overview: 11500,
  // The ring half-way up; at 6 s, as until 2026-12-23, it was gone from the picture.
  smoke: 5200,
  // The two forks sounding together; at 3 s they cancelled and the sound's line lay flat.
  beats: 1000,
  galton: 12000,
  unstir: 10000,
  // The convection cells seven seconds into the preview's heating, 30 % past
  // the threshold at a minute a second: the rolls in, near their full strength.
  convection: 7000,
  slinky: 2600,
  decay: 800,
  orbit: 9000,
  reaction: 3200,
  glass: 4000,
  ring: 1300,
  snake: 2000,
  // The endless scale 4.6 s into its glide, three and a half semitones up,
  // between D♯ and E: the top partial fading, a new one grown at the bottom.
  shepard: 4600,
  // Milk now or later? five minutes in at a minute a second: the left mug
  // milky, the right still black and the hotter, the answer not given away.
  coffee: 5000,
  // Current from the Earth's field 2.8 s into its turn at one a second, east–west:
  // the start died away and the needle near the widest of its swing, 85 %.
  inductor: 2800,
  // The lasso chain 2.4 s in at a quarter of real time: knocked at 0.3 s of the
  // chain's time, 0.3 s before the still, the kink standing on the strand.
  lasso: 2400,
  // The whispering dishes four seconds into the mouth's sway, back at the
  // focus: the whisper's rays gathered at the far ear, the beam straight.
  whisper: 4000,
  // The water rocket 1.5 s after its launch at real time: the bottle empty,
  // the rocket high on the scale and still climbing towards its 37 m.
  rocket: 1500,
  // The Pulfrich pendulum 2.25 s in, a swing and an eighth: the bob on its way
  // right, the glass on the left eye, seen a quarter metre behind its plane.
  pulfrich: 2250,
  // The mirror angle 5.86 s into its sixteen-second close and open, the
  // mirrors near 45°: seven images round the hinge, each with its sight line.
  kaleidoscope: 5860,
  // The oloid 3.8 s into its four-second round: nearly all its skin laid on
  // the floor behind it, the body near the end of the way.
  oloid: 3800,
  // The water bell 3 s into its eight-second swing of the flow, at 6 l/min:
  // the bell a third of a metre wide, closed on the pipe near the basin.
  bell: 3000,
  // The tube 3.8 s into its twelve-second cycle, already cloudy: earlier the light at the end is
  // still yellow, while the card's text says orange (seen in a shared link, 2026-12-23); later the
  // two marks under the tube run into each other.
  sky: 3800,
  // The window to the sky 4.5 s into its twelve-second dive, the eye 3 m deep:
  // the window on the surface some 7 m across, the mirror's rays beyond it.
  window: 4500,
  // Mozart's dice game 2 s on (its preview starts six throws in), a throw
  // every 0.35 s: eleven bars of the table lit, the dice the latest throw.
  mozart: 2000,
  // Euler's disk 6 s into its run at twenty times real time: two of its eight
  // minutes gone, still tilted 9°, its contact a blur round the plate.
  disk: 6000,
  // The siren 2 s in, its four nozzles on the chord's rings, the disc turned
  // a little (drawn forty times slower than it turns).
  siren: 2000,
  // The chair and the wheel 3.5 s into its ten-second round: the wheel turned
  // over a second and a half ago, the chair turning at its fastest, its arrow out.
  swivel: 3500,
  // Your birthday in π 3 s into its searches through the first decimals, 240
  // places a second: both found, the date 230781 lit at place 63, the six 9s
  // at 762, held before the next round.
  pi: 3000,
  // The electrostatic dance 3 s in at a tenth of real time: its first 0.3 s,
  // every bead in the air between the plates, some 60 of the plate's 100 nC left.
  dance: 3000,
  // The millstone in a circle 1.2 s into its turn at 30 a minute: the crank a
  // little past a half turn, the scale reading 1252 kg, the arrows out.
  mill: 1200,
  // The trapezoid window 2.5 s into its turn at five a minute, from square-on:
  // the tall end turned 165°, nearly straight away, while the window the eye
  // believes swings quickly back, its tall end still in front, 35° off the eye.
  trapezoid: 2500,
  // The plucked string 0.4 s in, plucked a fifth from the bridge (drawn 250
  // times slower): a sixth of a period on, its two kinks run apart inside the
  // dashed parallelogram.
  pluck: 400,
  // The distorted room 0.4 s into its walk: the adult barely out of the far
  // corner, seeming some 1.2 m beside the child's 1.60 m in the near one, the
  // picture the exhibit is known for.
  room: 400,
  // Leonardo's bridge 2.5 s into its walk from bank to bank: the walker over
  // the middle of the twelve sticks, every contact's dot amber or green.
  leonardo: 2500,
  // The organ pipes 2 s in, one swing of the strobe's slowed wave: the wooden
  // pipe open at its lowest tone, the pressure's half wave at its fullest.
  pipes: 2000,
  // The balancing forks 3.6 s into their swing, five swings of 0.72 s on: at
  // its widest, 6° outer end down past the rest, the centre of mass a little
  // off the vertical through the rim.
  forks: 3600,
  // The moon walk 0.6 s in, on the Moon at a usual Earth pace, 1.4 m/s: past
  // the walking limit, the walker near the top of a hop, its hip 11 cm above
  // where it took off, the hip's path behind it.
  moon: 600,
  // The heat picture 2.4 s in, the hand moved on from the black mug to the
  // steel one: the steel mug near the room's colour with the warm hand in it,
  // the painted mugs and the glass bright.
  thermal: 2400,
  // The bicycle that steers itself 0.4 s after its push at 5 m/s: leaned 6°
  // to the right, the handlebar turned to the right with it.
  bicycle: 400,
  // The three doors 1.5 s in: the fourth game over, every door open, the car
  // behind door 2, where the switch went, framed in the switch's colour.
  doors: 1500,
  // The sticker album 1.5 s in, its first album at forty packets a second:
  // 160 packets opened, some two thirds of the 680 places filled, the last
  // packet's five ringed on the page and its cards under it.
  album: 1500,
  // The breakfast egg 3 s in, six minutes in the water at two a second: the
  // white set nearly to the yolk, the yolk's edge setting, its middle still
  // runny and cooler on the heat picture.
  egg: 3000,
  // The forest fire 1.5 s in: the first forest of 50 × 50 at 60 %, its fire at
  // step 48 of the 71 it burns, a ragged red front between the ash and the green.
  forest: 1500,
  // The theremin 3 s into its six-second swing of the hand: the hand 1 cm
  // from the antenna, the field between them at its darkest, the A's crowding
  // on the ruler towards the antenna.
  theremin: 3000,
  // The blind spot does not move: the eye from above at the distance the dot
  // vanishes, the dot hollow in the spot's wedge and its picture on the optic
  // disc. Half a second for the drawing to stand.
  blindspot: 500,
  // How many in the jar 1.5 s in: the jar of 659 beside its first crowd,
  // grown to some 350 guesses, the median among them.
  guess: 1500,
  // When the ice holds 2.5 s in, at two days a second: day 5 of the week at
  // −10 °C, the ice 15.4 cm against the ruler and the group of ten on it.
  ice: 2500,
  // The dancing hose 3 s in at 120 L/min: nudged at the start, its third mode
  // grown to the drawing's cap, the jet flung aside.
  hose: 3000,
  // The spikes in the ferrofluid 2 s into the field's swing: a quarter past
  // the onset, 21.5 mT, the spikes risen in their hexagons, 11.5 mm apart.
  ferrofluid: 2000,
  // The hollow face 1.5 s into the visitor's walk: at the swing's end, 30° to
  // the right, the hollow mask taken for a raised face turned 60°, its gaze
  // past the visitor.
  mask: 1500,
  // Coriolis at the billiard table 2.4 s into the shot at a quarter of real
  // time: 0.38 s after the hit, the cue ball's parabola done and its straight
  // run begun, the object ball off on its line.
  billiards: 2400,
  // Galileo's bells 3 s into the ball's run past six bells evenly spaced: 1.1 m
  // down the track, the third bell, passed 0.14 s before, still lit.
  ramp: 3000,
  // The warm front 3 s in, half its way to the walls: the cold air under the
  // warm, each front 2000 m from the gate, the cloud's puffs on the cold air's
  // top above the dashed cloud base at 627 m.
  front: 3000,
  // The ball launcher 1.5 s into the page's throw at half speed: 0.75 s in the
  // air, past the 15 m mark, the spinning ball bent right of the dashed one.
  launcher: 1500,
  // The slanting mortar lines 2 s into the mortar's swing from black to white
  // and back in 8 s: mid-grey, the framed line filtered into leaning bright and
  // dark pieces, the model's line rising through them.
  tiles: 2000,
  // The compass needles 2.5 s after the page's first stir on the square disc:
  // most needles turned out of their random start, rows beginning to form.
  compass: 2500,
  // The felt temperature 2 s into the wind's swing from 5 to 80 km/h and back
  // in 8 s, at −5 °C: a strong breeze of 42.5 km/h past the face, the heat
  // arrows long, the thermometer in the wind still asking its question.
  chill: 2000,
  // The coloured shadows 2.5 s into the hand's way to the wall and back in
  // 10 s, 45 cm out: the three lamps' shadows of the hand overlapping.
  shadows: 2500,
  // The vibrating drumhead 0.5 s in: the (2, 1) mode under 217 flashes,
  // seeming to swing at 0.96 Hz, half a swing from its start, its two nodal
  // diameters dashed between the red and blue quarters.
  drum: 500,
  // The random walk 1.5 s in: the town's walker from the seed 1921, started a
  // third of the way into his 300 steps, at step 190 at sixty a second, his
  // way across the streets round the house.
  wander: 1500,
  // The inverted pendulum 0.3 s after the preview's nudge: two links on the
  // cart at the page's controller, the top link leaning, the cart running
  // under it to catch it.
  cartpole: 300,
  // The tea leaves 4 s after the preview's stir: the flakes on their way from
  // the floor's edge spiralling in, most within a few centimetres of the middle.
  teacup: 4000,
  // The rattleback 3 s after the preview's spin the wrong way, anticlockwise:
  // the stone pitching end over end, its spin nearly gone before it turns back.
  rattleback: 3000,
  // The birthday paradox 5 s in, six people a second: the first room's 25
  // people on the calendar, its first match held, person 25 on 23 October
  // beside person 3, the day red with its 2.
  birthday: 5000,
  // Muons in the mist 4 s in: the first run's muons crossing the black plate,
  // a dozen fading thin lines, an alpha's thick one among them now and then.
  cloud: 4000,
  // Vortices in the gap 2 s in: the cylinders from the front, the inner one at
  // 3 turns a minute, above the onset at 2.27, the 30 rings standing across the
  // water and the inner cylinder's marks turning.
  couette: 2000,
  // The talking tubes 3 s in, a tube every 1.2 s: Arai's third, the i, cut
  // along its axis, wide behind and narrow towards the open end.
  vowels: 3000,
  // Kites and darts 6.2 s in, a cut every 1.2 s: the sun cut five times, 445
  // kites and 275 darts round a star in the middle.
  penrose: 6200,
  // Floating over graphite 3.5 s into the ring's sweep from 127.5 mm down to
  // 108.5 and back in 10 s: the ring at 112.4 mm, the cube floating 0.86 mm
  // over the graphite, its image under the floor, the three forces beside it.
  graphite: 3500,
  // The tuning fork 0.3 s after the preview's hard blow at the tip: the
  // fundamental's bend at full strength, the clang's S fading, the third's
  // ripple nearly gone.
  tuningfork: 300,
  // The sounding bars 1.2 s after the preview lets the ball go: the ball on
  // the run's fifth bar, the bars struck before it still lit.
  xylophone: 1200,
  // Caesar's shift 2 s in, a place a second from Caesar's 3: the cipher ring
  // turned to 5, the e over its J, both in colour.
  caesar: 2000,
  // The pupil and the light 2.5 s into the light's sweep from night to noon and
  // back in 10 s: the start's 1 cd/m², both pupils 5.12 mm, the lamp's light
  // half way up its decades on both eyes.
  pupil: 2500,
  // The mirror's hot spot 1.5 s into the hand's sweep from 0.55 to 2.35 m and
  // back in 6 s: the hand at 1.45 m, inside the stretch where the whole mirror
  // glows with the lamp, the beam meeting in the lamp's image.
  hotspot: 1500,
  // Solar cells in a row 2.6 s into the third cell's card sliding over it and
  // back in 8 s: the card over 64 % of it, the cell red and driven backwards,
  // the motor down to some 300 rpm from the uncovered row's 1301.
  solar: 2600,
  // The Magdeburg hemispheres 4 s into the preview's pumping, 25 strokes a
  // second to the 79th: a tenth of the air left as dots, the push all outside.
  magdeburg: 4000,
  // Feeling a current 4.5 s into the preview's turn of the knob from naught to
  // 25 V in 5 s: 22.5 V across dry fingertips, up to 0.28 mA, the first tingle
  // drawn at both fingers.
  feel: 4500,
  // The floating ring magnets 4.5 s into the preview's rings set on one every
  // 1.2 s: five ferrite rings, the fifth set on 0.9 s before and settled, the
  // gaps 13.4 to 27.4 mm beside them.
  stack: 4500,
  // The split picture 3 s into the preview's loop: sheet 2 slid onto sheet 1
  // after a second beside it, the heart in the dots, half grey and whole black.
  shares: 3000,
  // The tablecloth trick 2.6 s into the preview, the start's 1.5 m/s pull ten
  // times slower after 0.6 s of waiting: 0.2 s into the pull, the cloth 30 cm
  // gone, the plate 3 cm along on it, the cloth's end run down out of the picture.
  tablecloth: 2600,
  // Power from the legs 12 s into the fit adult's cup, a minute a second: 12
  // minutes on, the water at 64 °C and redder, the coil glowing, the rider
  // mid-stroke with the force's arrow on the front pedal.
  pedal: 12000,
  // Conic sections of light 4.5 s into the preview's swing of the screen from
  // straight across to 20° and back in 12 s: the screen at 30.25°, a hair
  // steeper than the beam, an ellipse so long it runs off the screen's edge.
  conics: 4500,
  // One shadow for every triangle 4 s into the preview's 8 s swing: the thin
  // triangle tilted fully into its first pose, 70.9°, its shadow covering the
  // wall's equilateral triangle.
  triangles: 4000,
  // Floating on air 1.5 s into the preview: the puck pushed at 1 m/s nearly
  // 1.5 m along the air lane, the bare table's puck stopped at 17 cm behind it.
  hover: 1500,
  // The chain fountain 3 s after the preview lets the page's chain go: the
  // fountain at 96 % of its 15.6 cm over the beaker, the chain running at 3.5 m/s.
  chain: 3000,
  // The wire through the ice 8 s into the preview's race, a minute a second:
  // the copper wire through after 6.8 minutes, its weight on the floor, the
  // stainless steel one 5 mm into the block above its weight.
  wire: 8000,
  // The whirling string 1.2 s into the preview, turning at 56 turns a minute
  // as a pendulum of two parts: the upper two balls out on one side, the
  // lowest on the other, its plane turned 43° past facing the reader.
  whirl: 1200,
  // The bathtub vortex 2 s into the preview's 8 s swing of the outflow: twice
  // the page's 4 litres a minute, the funnel 22.0 cm into the 50 cm of water.
  drain: 2000,
  // The jumping water arcs 0.95 s into the preview: the valve cuts the page's
  // jet every 0.6 s, so the second piece, 44 cm long, flies over the top of
  // the arc, on the whole jet's dashed path.
  arcs: 950,
  // Fire from air 1.5 s into the preview's 3 s loop: the page's piston pushed
  // in to a 25th in its tenth of a second (shown in one), held halfway through
  // the hold, the cotton at its tip flashing.
  piston: 1500,
  // The ballistic pendulum 4.55 s into the preview, the second throw, off the
  // hard board: 0.25 s after the hit, the box rising past 18° towards its 26.4°,
  // the tennis ball flying back to the left, the drag pointer following the rods.
  ballistic: 4550,
  // The prisoner's dilemma 7.3 s into the preview: tit for tat against random
  // with a mistake in twenty, a round every 0.45 s, the strip full at 16 rounds.
  dilemma: 7300,
  // The bucket radio 4.5 s into the preview's 6 s loop: the bucket set on the
  // pin (from 3 s), the rings of its 60.3 dB spreading strong.
  bucket: 4500,
  // The bottle organ 1.5 s into the preview's scale, a note every 0.4 s: the
  // eight wine bottles tuned, from empty to 75.9 % full, the fourth being blown.
  bottles: 1500,
  // The cube through the cube 2 s into the preview's 4 s loop: Nieuwland's
  // cube half way through its tunnel, inside the cube it passes.
  rupert: 2000,
  // Bubbles in thick oil 3.2 s into the preview, five times real time: 16 s
  // after the 4 mm bubble set off, the 6 mm one 2.8 cm behind it, closing in.
  bubbles: 3200,
  // The bell under the glass 2 s into the preview's pumping, a tenth of the air
  // every 2 s: 10.1 kPa left, nine dots of air, the bell 20 dB quieter, heard 2.7 m off.
  vacuum: 2000,
  // The jump in the sink 4 s into the preview's 8 s turn of the tap: back at the
  // page's 3 L/min, the ring at 5.49 cm, the dots raced out to it and crowding beyond.
  jump: 4000,
  // One wire, two shapes 1.5 s into the preview's 12 s walk round: 45° from the
  // front eye point, the square bent towards the circle, neither of the two.
  cylinder: 1500,
  // The rings under the lens 1.5 s into the preview's 6 s swing through the
  // colours: the page's lens of 1 m in red light of 680 nm, its rings at their widest.
  rings: 1500,
  // The magnet that turns light 2 s into the preview's 8 s loop: the current on
  // at 10 A, the light's plane turned along the water, bluish light behind the
  // crossed analyser.
  faraday: 2000,
  // Throwing through prism goggles 3.15 s into the preview, a throw every 0.3 s:
  // ten throws in through the goggles, the eleventh in flight, the marks closing in on the ring.
  goggles: 3150,
  // When does the spark jump? 5.5 s into the preview's pumping of the page's tube:
  // 414 Pa, the centimetre of air glowing at 1 kV (it lit at 4.4 s and goes out at 7.7 s).
  spark: 5500,
  // The pendulum pumped by its rope 20 s into the preview: the automatic hand
  // pulling at the bottom, the swing grown from 10° to some 24°, the faint trail.
  pumping: 20000,
  // The ball in the loop 3 s into the preview, a quarter of real time: the
  // solid ball let go at 36 cm has lost its hold at 157.6° and is in flight
  // across the loop, its parabola dashed to where it lands at 247.3°.
  loop: 3000,
  // The racket that turns over 2.1 s into the preview, a quarter of real time:
  // 0.53 s into the throw, turned over once (after 0.38 s), the handle up and the
  // dot at the end of the axis across the head on the far side from the angular momentum.
  racket: 2100,
  // The top that stands on its head 1.4 s into the preview, real time: Cohen's
  // top past level, tilted some 133°, its heavy half up, its centre of mass
  // 28.4 mm above the table (20.0 mm at the start).
  tippe: 1400,
  // Two blocks count π 3 s into the preview, real time: the heavy block, a hundred
  // times the light one, turned at 1.99 s and leaving, the counter at 30 of its 31 hits.
  blocks: 3000,
  // The rope round the bollard 7.5 s into the preview, a quarter turn more every
  // 0.6 s: three turns of climbing rope, the boat's 20 kN held by the hand's 200 N.
  capstan: 7500,
  // The plank, flat and on edge 2 s into the preview, the load walking at 0.75 m/s:
  // the 30 kg in the middle of the flat spruce plank, sagging 43.3 mm, drawn ten times.
  girder: 2000,
  // Two losing games that win 5.5 s into the preview, 20 rounds a second: the
  // thousand players after their 100 rounds of A A B B, their capitals spread
  // either side of the expected 1.39 chips, the multiples of three in red.
  parrondo: 5500,
  // Thrown or made up? 5 s into the preview, fifteen tosses a second: 75 of the
  // page's first thrown row written, its run of eight heads (tosses 58 to 65) framed.
  runs: 5000,
  // The strip of two metals 5 s into the preview, warming at 20 K a second from
  // 20 °C: at 120 °C, bent up 6.0 mm with the brass outside, the contact closed, the lamp lit.
  bimetal: 5000,
  // The heat pad with the click 3 s into the preview, ten minutes a second: 30 min
  // after the click, still at 58 °C on its 34.6 min plateau, 92 % solid.
  heatpack: 3000,
  // Floating in sound 1.6 s into the preview, the wave drawn at 0.6 swings a second:
  // nearly at the top of its swing, the page's ten foam beads 55 µm under their nodes.
  acoustic: 1600,
  // The corner reflector 0.75 s into the preview, the lamp walking 40° a second round
  // the axis: 20° off it, turned 30°, the rays that meet all three mirrors going back.
  catseye: 750,
  // The echo that chirps 3 s into the preview, a clap every 6 s at a twentieth of real
  // time: 150 ms after the clap, the steps up to the 50th answered, their echoes on the way back.
  stairs: 3000,
  // The one comes first most often 6 s into the preview, the powers of two counted
  // sixteen a second: all of the first 96 on the ruler, 29 of them ones, held.
  benford: 6000,
  // When to take it 2.5 s into the preview, the best rule playing the first round at 25
  // applicants a second: 37 only looked at, the 54th taken, the best of all, its star shown.
  secretary: 2500,
  // The table that stops wobbling 4 s into the preview, the table turning 15° a second
  // on the page's terrace: at 60°, legs 1, 2 and 4 standing, leg 3 hanging 4.2 mm.
  table: 4000,
  // The crystal that sees double 1.5 s into the preview, the crystal turning 30° a
  // second: the page's 30 mm rhomb turned 45°, every letter seen twice, 3.28 mm apart.
  spar: 1500,
  // The pendulum clock's escapement 1.25 s into the preview, real time: the page's
  // pendulum let go at 5°, back from its first turn, the wheel half a tooth on.
  escapement: 1250,
  // The wheel turned by heat 1 s into the preview, real time: the page's gadolinium
  // ring at its steady 29.5 turns a minute, the stretch out of the water warmest.
  curie: 1000,
  // The simplest motor 1.5 s into the preview, real time: the page's wire 1.5 s after
  // the circuit closed, at 4145 turns a minute on its way to 5620, a blur round the cell.
  homopolar: 1500,
  // The stone on a film of water 3 s into the preview, twenty times real time: a
  // minute after the push, the page's column on its 0.132 mm film still at 2.30 rpm.
  stone: 3000,
  // The pump without a motor 2.3 s into the preview, a quarter of real time: the page's
  // ram in its first beat, the waste valve shut, the second wave lifting at 0.504 m/s.
  ram: 2300,
  // Music through the bone 3 s into the preview, each way to the ear held 2.5 s: the
  // page's rod bitten, 46.4 dB above the threshold of hearing (in the air 9.4 dB below).
  bone: 3000,
  // Sticks standing in the air 1 s into the preview, the hand turning the top 12°
  // either way in 4 s: at 162°, the prism pushing back with 66.5 mN·m.
  tensegrity: 1000,
  // The grease spot between two lamps 3 s into the preview, the paper sliding from 40 to
  // 80 cm and back in 8 s: at 74.1 cm from the left bulb, the spot 42.3 % brighter from the left.
  photometer: 3000,
  // The glass that vanishes in oil 4 s into the preview, the liquid risen from water to the
  // borosilicate glass's own index: five rods gone, the window-glass rod left standing.
  cloak: 4000,
  // The rubber band that warms up 1 s into the preview, twenty times real time: the page's
  // band stretched to three times 20 s before, still 0.54 K warmer than the room.
  rubber: 1000,
  // The bungee jump 3.3 s into the preview, real time: the page's jumper at the lowest
  // point, 39.3 m under the bridge, the rope stretched to 196 % and pulling with 4.19 weights.
  bungee: 3300,
  // The chain falling on a scale 4 s into the preview, a tenth of real time: 0.4 s after the
  // release, 21.5 cm of the page's chain still hanging, 78.5 g on the pan, the scale at 235 g.
  scale: 4000,
  // The pendulum with a free disc 8.5 s into the preview, real time: the two swing against
  // each other, the free one at 7.3°, the clamped one at −6.4° with its disc's mark turned
  // 26.4° along with the rod, the free disc's mark straight up.
  clutch: 8500,
  // The cat that turns as it falls 3 s into the preview, a tenth of real time: the page's
  // cat 0.3 s after the release, its round just done, turned by 157.8°, 6.7 cm above the floor.
  cat: 3000,
  // The ring the water holds 4 s into the preview, the ring rising to the tear in 6 s: the
  // page's NBS ring 3.33 mm above the water, its film pulling with 8.98 mN, near its 9.28.
  tension: 4000,
  // The lynx and the hare 1.05 s into the preview, four years a second: 1904, the page's
  // lynxes at their top of 54.8 thousand, 1.49 years after the hares', the hares falling.
  predator: 1050,
  // How a flu spreads 3 s into the preview, two days a second: day 6, 27 January,
  // the school's 287 ill red on the board, 253 still blue, 223 grey.
  epidemic: 3000,
  // The pulse in the artery 0.95 s into the preview, real time: the second beat 0.15 s in,
  // the valve open, the heart ejecting at its fastest, 97 mmHg and rising, the aorta wide.
  heart: 950,
  // The compost heap 0.6 s into the preview, ten days a second: day 6, the page's
  // cubic metre at 67.9 °C, past its hottest, steaming, 89 % of its food left.
  compost: 600,
  // The spark in the nerve 0.75 s into the preview, a millisecond a second: the touch
  // fibre's pulse 0.75 ms after the stimulus, its front past the middle, near node 46.
  nerve: 750,
  // The ants on two bridges 3 s into the preview, twenty times as fast: a minute in,
  // the nest's fork holding 77 marks on the short branch against 30, the next ant 79 % for it.
  ants: 3000,
  // Why the elephant has thick legs 4 s into the preview, the mouse growing to the elephant
  // in five seconds: 328 kg, built like a mouse, its legs carrying 25.0 times its load, broken.
  scaling: 4000,
  // How the zebra gets its stripes 5 s into the preview, thirty time units a second: 150
  // time units in, the zebra's body striped and its tail ringed from where it is 4 cells wide.
  zebra: 5000,
  // Why the earth does not freeze 1.5 s into the preview, three years a second from the
  // bare ground: year 4.5, the ground at 10.7 °C on its way from −18.6 to 14.9 °C.
  greenhouse: 1500,
  // Ebb and flow 5.2 s into the preview, three hours a second: 15.6 hours after noon, the
  // place at its second high water of the day, near the bulge opposite the moon.
  tides: 5200,
  // The phases of the moon 4.4 s into the preview, a day a second from three days after new
  // moon: 7.4 days old, the first quarter, half its disc lit.
  phases: 4400,
  // Why winter is cold 2.85 s into the preview, two months a second from 3 January:
  // 23 June, the sun's path over Winterthur at its highest and longest.
  seasons: 2850,
  // Where did the earth shake? 5.2 s into the preview, five of the quake's seconds a second:
  // 26 s after the quake, the S wave past Zurich and the Sanetsch, their two circles crossing.
  quake: 5200,
  // Who sorts faster? 3 s into the preview's race of the page's twenty cards at the fast pace,
  // 38 comparisons a second: 114 in, merge sort, quicksort and insertion sort done, bubble sort not.
  sorting: 3000,
  // Why it is colder on the mountain 3 s into the preview, four seconds a side: the
  // parcel three quarters of the way up from Zürich to the Säntis, in its cloud, raining.
  mountain: 3000,
  // The tower of Hanoi 5.4 s into the preview, three moves a second: move 16 of 31,
  // the largest disc just set on the right peg, the four smaller ones in the middle.
  hanoi: 5400,
  // All the lights on 1.8 s into the preview, a key every 0.8 s: keys 2 and 4 pressed,
  // lamps 1 to 4 lit, key 6 still ringed to light the other three.
  lights: 1800,
  // An error that gives itself away 5.5 s into the preview, a position flipped each second:
  // position 5 flipped, circles 1 and 4 odd and dashed, position 5 ringed to be flipped back.
  hamming: 5500,
  // How much is in a message 7 s into the preview, the tree built in six seconds and whole
  // for two: all of the sentence's characters hung up, the e near the top.
  entropy: 7000,
  // A secret agreed in public 7.6 s into the preview: A and B across the room and noted
  // by the listener, both keys out, hers a question mark.
  keys: 7600,
  // How big is the earth 4 s into the preview, the northern stick walking from Alexandria
  // to Lugano and back in twelve seconds: three quarters of the way, a wide angle at the centre.
  eratosthenes: 4000,
  // How far is a star 7.5 s into the preview, a year in twelve seconds: the earth past the
  // far side of the sun, the second photograph taken, the star across its ellipse.
  parallax: 7500,
  // The shadow of another world 5.6 s into the preview, a transit in eight seconds: the
  // planet on its way off the disc, the dip measured, the light coming back.
  transit: 5600,
  // Light gives the element away 3.2 s into the preview, an element of a mixed lamp every
  // 1.5 s: hydrogen and sodium found, mercury's lines still without an owner.
  balmer: 3200,
  // Growth that levels off 2.2 s into the preview, four hours a second: hour 8.8, the
  // flask nearly two thirds full, still growing fast.
  yeast: 2200,
  // The sunflower's spirals 0.6 s into the preview: some 540 florets, 34 and 55 spirals at the rim.
  sunflower: 600,
  // The surfer who throws dice 6 s into the preview, forty clicks a second: some 240 clicks,
  // the eleven rings nearly filled as far as they should be.
  surfer: 6000,
  // The shortest round trip 6 s into the preview: the string wound and untangled.
  salesman: 6000,
  // A machine that learns from its mistakes 11 s into the preview, six dots a second: the
  // line past its first jumps, a dot or two still on the wrong side.
  perceptron: 11000,
  // The glacier 8 s into the preview, two seconds a year: year four, the stakes bent and
  // pushed along by more than an ice thickness.
  glacier: 8000,
  // How old Ötzi is 1.5 s into the preview: fifteen hours of decays counted, the band
  // on the curve still wide enough to see.
  carbon: 1500,
  // Why mountains have roots 2.6 s into the preview: a slice off the iceberg's top a
  // second ago, the rest halfway up, dashed where it stood before.
  iceberg: 2600,
  // The wave nobody notices at sea 12.5 s into the preview, the whole way in sixteen
  // seconds: the crest off the coast, the wave a narrow strip there.
  tsunami: 12500,
  // The machine of four rules 9 s into the preview, four steps a second: the champion of
  // four cards after some 36 steps, a row of ones on the tape, the head among them.
  turing: 9000,
  // A helper with only two hands 5 s into the preview, half its helpers busy on average:
  // some with a piece of sugar in hand, two halves just flying off, the others empty.
  enzyme: 5000,
  // From one to billions 5 s into the preview, a round every 4 s from the end of the first:
  // round three, the starters just settling on eight parted strands.
  copies: 5000,
  // Mendel's peas 4.5 s into the preview, six peas a second after the first pod: four pods full.
  peas: 4500,
  // The moth 1 s into the preview, fourteen years a second from 1848: some half of the moths dark.
  moth: 1000,
  // How fast rain falls 3 s into the preview, half of the drop's way in six seconds: the
  // one without air long down, the larger drop ahead, the drizzle behind.
  raindrop: 3000,
  // Why a geyser takes breaks 5 s into the preview, which starts just before the eruption:
  // the shaft emptying, the jet at its full height.
  geyser: 5000,
  // Summer comes to the cellar in winter 7 s into the preview, which starts on the coldest day
  // and takes 18 s a year: June, the winter's cold still in the ground at three to eight metres.
  cellar: 7000,
  // When a slope lets go 4 s into the preview, two fifths of the run: the slab broken up,
  // half-way down the slope at its full speed.
  avalanche: 4000,
  // The wind that goes round 9 s into the preview, four hours a second: a day and a half,
  // the parcels well on their way round the low, their trails wound against the clock.
  lows: 9000,
  // Four colours 8 s into the preview, a canton every quarter of a second: all 26 painted.
  fourcolours: 8000,
  // Why thunder rolls half a second into the preview, which starts two seconds into the
  // thunder and runs three times as fast: the ring in mid-channel, its lower half coloured.
  thunder: 500,
  // The shadow of the earth's core 7 s into the preview, two minutes a second from the fourth:
  // the clock in minute 18, the rays past the core all up, those through it nearly there.
  core: 7000,
  // The sieve of primes 5 s into the preview, a round every 1.5 s: up to 100 the multiples
  // of 2, 3 and 5 struck out, 7 not yet.
  primes: 5000,
  // Why one always waits 6 s into the preview, which starts eight hours into the day: some twenty people.
  queue: 6000,
  // The jam out of nothing 4 s into the preview, four seconds a second: a jam on the ring.
  jam: 4000,
  // Eight queens 5 s into the preview, a step every 0.16 s: the first solution stands.
  queens: 5000,
  // The council of four lists 5 s into the preview, a seat every 0.8 s: the 21st, which costs one a seat.
  seats: 5000,
  // Through the wall 5.4 s into the preview, 3 fs a second: the wave parted, most of it thrown
  // back, a little of it past the wall and drawn a hundred times as high, the ball far back.
  tunnel: 5400,
  // One electron after another 5 s into the preview, which starts with 600 dots and grows by
  // half in a second: some 9000 dots, the stripes there.
  electrons: 5000,
  // The football that is a wave 3 s into the preview, which starts with 600 dots: some 2000, five stripes.
  buckywave: 3000,
  // The crystal's pattern 13 s in: once round in twelve seconds, the film full, before the next one begins.
  bragg: 13000,
  // Current from a lemon 4 s into the preview: three lemons in a row, the red diode lit, an hour gone.
  voltaic: 4000,
  // The scratched zinc 5 s into the preview: forty days under the drop, the zinc worn at the scratch.
  rust: 5000,
  // The silver atoms 9 s into the preview: a hundred of them on the plate behind one magnet.
  spin: 9000,
  // The drop that turns it all 1.5 s into the preview, which starts with the turning drop: the glass pink.
  titration: 1500,
  // Blood does not turn sour so easily 3.5 s into the preview, which starts at drop 60 with 40 a
  // second: some 200 drops, the water red, the lid's glass yellow, the lung's still blue.
  buffer: 3500,
  // Two liquids boiled apart 5 s into the preview, a boiling every 1.2 s: the fifth on its way, 88 per cent.
  still: 5200,
  // The gas in the cellar 2 s into the preview, eight hours a second from the second day on:
  // the cellar nearly full, the chain's bars long, just before the window opens.
  radon: 2000,
  // The thread out of a beaker 9 s into the preview, the free hands fewer by ten every four
  // seconds: past the mark, the rod draws a thread.
  polymer: 9000,
  // Why the sun shines 4 s into the preview: the helium on the pan, the balance tipped, the energy
  // going out in waves.
  binding: 4000,
  // The oil 2.6 s into the preview: a drop has spread, the ruler stands at its edge.
  oilfilm: 2600,
  // First red, then white 3 s into the preview, which heats up from 1500 K: some 2700 K, a
  // bulb's filament, orange, its light behind the prism still weak in the blue.
  glow: 3000,
  // The soap past the limit, a few balls in the water.
  soap: 6000,
  // The bottle 5 s into the preview: open for a while, bubbles on their way.
  soda: 5000,
  // The drop 4 s into the preview: out of the rock, on its way into the cave and the kettle.
  limescale: 4000,
  // The thin shield 5 s into the preview, five days a second: grown from nothing for 25 days,
  // nine tenths of its two and a half millimetres.
  ozone: 5000,
  // The finger in the field 4 s into the preview: two fingers apart, both found, the crossings under them full.
  touch: 4000,
  // Caesar's last breath 3 s into the preview, a breath every 2.6 s: the second has arrived, with
  // two of Caesar's molecules in it.
  breath: 3000,
  // The egg that grows in water 6 s into the preview, four hours a second: a day in the glass, half as
  // big again.
  osmosis: 6000,
  // Why salt melts ice 7 s into the preview: the salt in, the glass at -21.1 °C, half the ice melted.
  saltice: 7000,
  // Where the wax goes 10 s into the preview, ten minutes a second with the fumes caught: a
  // fifth of the candle gone, the balance 36 g up.
  candle: 10000,
  // The black pen drawn apart 11 s into the preview, two minutes a second: the three dyes stand apart.
  chromatography: 11000,
  // Two coins that made no agreement 4.6 s into the preview, a round every 0.8 s: the seventh,
  // two stars dealt and the coins different, as they have to be.
  entangled: 4600,
  // Water taken apart 8 s into the preview, a minute a second at half an ampere: the hydrogen's
  // tube more than half full, the oxygen's a quarter.
  electrolysis: 8000,
  // Light knocks electrons out 2.5 s into the preview, ultraviolet on zinc: quanta on their
  // way to the plate, electrons across the tube.
  photoeffect: 2500,
  // Bread from the air 5 s into the preview, eight seconds a pass: the gas well along the
  // iron at the best temperature, a sixth of its molecules ammonia.
  ammonia: 5000,
  // The eavesdropper 9.2 s into the preview, a photon every 1.4 s: the seventh has just arrived,
  // read with the wrong cross, and the two have found their first differing bit.
  photonkey: 9200,
  // Balls that order themselves 7.5 s into the preview, shaken for a second and faded over
  // three: at rest in one large grain, or a few, with grey cracks between.
  packing: 7500,
  // Light that makes light 2.5 s into the preview, pumped hard: the beam stands between the
  // mirrors and leaves on the right.
  laser: 2500,
  // Cold slows the glow 5 s into the preview: some minutes after the snap, the warm stick
  // still bright, the cold one faint.
  glowstick: 5000,
  // Sugar turns the light 3 s into the preview, the filter turning by 20° a second: the stripes
  // have moved a third of the way to the next.
  sugarlight: 3000,
  // The chain reaction on a leash 3 s into the preview, the rods out for half a minute of the
  // model: the lamp bright, the core full of neutrons.
  reactor: 3000,
  // An atom afloat 5.1 s into the preview, a flip a second: the ion on the saddle with
  // the track of its first swing behind it.
  iontrap: 5100,
  // Why water is bent 2.4 s into the preview: the pairs have pushed each other into place, the
  // molecule turned a little out of the plane.
  molecules: 2400,
  // The isomers 16 s into the preview: the fourth of the five, all its atoms in place.
  isomers: 16000,
  // Silence from two sounds 4.5 s into the preview: the counter sound at full strength for a
  // second and a half, two waves above and nothing left below.
  silence: 4500,
  // The rock that flows upwards 2.5 s into the preview: the water falling, the rock beside it still.
  waterfall: 2500,
  // Two lights, one movement 1.5 s into the preview: the left light shines, the right one's ring is dark.
  phi: 1500,
  // Ten violins 4.5 s into the preview, the fifth of its eight seconds: ten of them, twice as loud.
  decibel: 4500,
  // Does falling sand weigh 3.5 s into the preview, which starts with the first grains in the air: full flow,
  // the three forces nearly cancelling, 7.9 g too much.
  hourglass: 3500,
  // What can be left out 8 s into the preview, a whole round: the soft tone back just above the loud one,
  // under its curve.
  masking: 8000,
  // The bus to Mars 6 s into the preview: a launch on the right day, the probe three quarters of the way.
  mars: 6000,
  // A crumb that lights up the sky 0.8 s into the preview, which begins with the whole trail and holds it.
  meteor: 800,
  // A hand on the wall 2.5 s into the preview, which starts late in the hand's round: once about its
  // island, back at the ring, before the counter sets off.
  maze: 2500,
  // The sheet with one side 5.6 s into the preview: cut down the middle, the one long band pulled apart.
  mobius: 5600,
  // The day longer than the year 3.8 s into the preview: Mercury nearest to the sun, the sun going back.
  mercury: 3800,
  // Why the night is black 3 s into the preview, which starts 20 m deep: 84 m of forest, seven tenths of it trunks.
  nightdark: 3000,
  // A crater far bigger than its stone 0.8 s into the preview, which begins with the crater there and holds it.
  crater: 800,
  // Too fast at the edge 2 s into the preview, which starts at 300 million years: at 420 million every
  // hollow dot has fallen behind its filled one.
  darkmatter: 2000,
  // Big stars live short lives 5 s into the preview, which starts at ten million years: at 122 million the
  // heaviest third of the cluster burnt out.
  starlife: 5000,
  // So close that light goes round 5.6 s into the preview: once about the hole and on its way out.
  blackhole: 5600,
  // The shaking moon 3.6 s into the preview, which starts after three years: turned far to one side, 58.5 % seen.
  libration: 3600,
  // The slow clock 6 s into the preview: the hundred muons arrived, 5, 75 and 75 left.
  muon: 6000,
  // The blue glow 6 s into the preview: the electron at the end of its way, all ten waves and the whole cone.
  cherenkov: 6000,
  // The flame behind the net 1.8 s into the preview: the flame just before Davy's net, the gas behind it burnt.
  fireflame: 1800,
  // The cup that empties itself 4 s into the preview: two hours on, the cup half empty, a drop on its way.
  helium: 4000,
  // The moon that comes late 4.6 s into the preview, 25 days a second: day 115, the light's extra way long,
  // the eclipse 11 minutes late and still to be seen.
  romer: 4600,
  // The rope walker 1.25 s into the preview's second fall of 3.2 s: the one without a pole well over, the
  // one with it hardly.
  ropewalk: 4450,
  // The catalyst 7 s into the preview: the wall at 400 °C since two seconds, clean exhaust on the right.
  catalyst: 7000,
  // Stars twinkle, planets do not 4.7 s into the preview: the star half as bright again as its mean, Jupiter steady.
  twinkle: 4700,
  // Into a twist in mid-air 0.5 s into the preview, which starts half a second after the take-off: seen from behind at
  // full length, leaning; at 1.5 s she was end-on and hardly a figure.
  twist: 500,
  // A balance of balances 3.6 s into the preview: a gram more hangs on E, three rods have tilted.
  mobile: 3600,
  // The comet's tails 1.5 s into the preview, some 35 days past the nearest point: the dust at its longest.
  comet: 1500,
  // Five places to keep pace 4.5 s into the preview, which starts with half its loops drawn: nearly all of them.
  lagrange: 4500,
  // To float is to fall 6 s into the preview: the cabin at the speed of an orbit, the person off the scale.
  weightless: 6000,
  // Two on the ice and a rope 2.6 s into the preview, 0.9 s before they meet: both well on their way.
  tugofwar: 2600,
  // The oil drops 3 s into the preview, which begins with a drop held at 2000 V: it is half way down its timed fall.
  millikan: 3000,
  // The star that trembles 3 s into the preview: thirty nights folded on the planet's own year, on their wave.
  wobble: 3000,
  // The tone of two black holes 7.3 s into the preview, which starts 8.7 s before the end: past the last stable
  // orbit, the wave nearly drawn, the holes close.
  chirp: 7300,
  // Gaps that Jupiter sweeps 5 s into the preview, 1500 years a second: the three bodies at 3:1 are out.
  kirkwood: 5000,
  // The star that tells how far it is 5 s into the preview, a round in 4 s: at its second crest, brightest.
  cepheid: 5000,
  // The rain that comes from ahead 3 s into the preview, a year in 12 s from the equinox: mid-June, the
  // star at the left end of its ellipse.
  aberration: 3000,
  // The channel that carries the whale 7 s into the preview, ten times as fast as the sound: the pulses two
  // thirds across, the rays all drawn.
  whalesong: 7000,
  // The bridge that began to sway 3 s into the preview, which starts with 250 people on a bridge in full swing.
  footbridge: 3000,
  // The satellite that lay down 4.3 s into the preview, which starts at three tenths of its run: near the 60°
  // Explorer I was seen at.
  explorer: 4300,
  // The picture made of echoes 4.2 s into the preview, which starts at its middle: 111 of 120 lines, blood, wires,
  // bone and the bone's shadow in the picture, both lenses filled.
  ultrasound: 4200,
  // The shirt that shines 2 s into the preview, which holds the black light for its first six.
  fluorescence: 2000,
  // The clock made of two clocks 6 s into the preview: grown old, half its lead lost on the way, the clocks apart.
  zircon: 6000,
  // How chance makes an eye 6 s into the preview, which starts well under way: the lens done, the other eye a mere dent.
  eyesteps: 6000,
  // The pinch of salt 7 s into the preview, five flames of 1.3 s each: the blue one salted, yellow.
  flamecolour: 7000,
  // The octave 4.5 s into the preview, which starts two semitones below and rests there: the partials meet.
  consonance: 4500,
  // Clear until the first grain falls 6 s into the preview: the grain fills the magnifier, the salt lies in the jar.
  crystalgrow: 6000,
  // Lemon on the apple 7 s into the preview, after 28 minutes: the bare bowl half brown, the one with lemon still pale.
  browning: 7000,
  // The cooled atoms 1.5 s into the preview, which starts warm: braked, the short tails still show the way.
  lasercooling: 1500,
  // The five diodes 1 s into the preview, all lit: electrons on the hill, falling, and light on its way out.
  led: 1000,
  // The copper strip 1 s into the preview: the needle out, the edges charged, the charges on their way.
  hall: 1000,
  // The cabbage juice 3 s into the preview, which starts at pH 8.5: at pH 11.5, green.
  cabbage: 3000,
  // The rolling ship 3.2 s into the preview, which starts after 140 s: heeled by 33 degrees.
  rolling: 3200,
  // The radio's knob 4 s into the preview, which turns from 860 kHz up: on the two neighbours at 972 and 981 kHz.
  radio: 4000,
  // The pulled reel 0.4 s into the preview, which starts 0.9 s after the first pull: on its way to the hand.
  yoyo: 400,
  // The concrete 0.8 s into the preview, which starts 18 h after mixing: 37 h, the wall's middle at its warmest.
  concrete: 800,
  // The forking vessel 5 s into the preview, half a swell on: all three widths at their cheapest, the walls green.
  vessels: 5000,
  // The flour 2 s into the preview: the grains half burnt, all ringed with fire, the ball still whole.
  surface: 2000,
  // The two points 0.8 s into the preview: on the palm, 8 mm apart, one calm fibre between.
  twopoint: 800,
  // The missing window 0.8 s into the preview, which starts on its sixth picture: the window gone and ringed.
  changeblind: 800,
  // The beat in the head 7.5 s into the preview, which starts at beat 30: beat 40, the taps far off the line.
  tapping: 7500,
  // The thumb's width of sharp seeing 1 s into the preview: the gaze off the middle, letters blurred on every side.
  fovea: 1000,
  // The bulb at switching on at once: the preview starts just before the thin place melts, which glows white.
  inrush: 100,
  // The fuel cell 0.5 s into the preview, at its most power: its four molecules each at another part of their round.
  fuelcell: 500,
  // The bay 2.2 s into the preview, 4.4 h on: high water at the head while it falls at the mouth.
  fundy: 2200,
  // The river 11 s into the preview, year 110, which starts with a bend of 400 m: loops, and the first ones cut off.
  meander: 11_000,
  // The dune that walks 8 s into the preview, 3.2 years after its start: the low dune's horns close to the high one.
  dunes: 8000,
  // The two pucks 1.5 s into the preview, 0.7 s after the hit: both near the ends of their ways, at a right angle.
  rightangle: 1500,
  // The light 2.4 s into the preview, whose first bounce is a gamma ray's at 90 degrees: over, the wave long, the
  // electron on its way.
  compton: 2400,
  // The shot that brings the ball back 1.9 s into the preview, a fifth of real time while it slides: 0.17 s after
  // the hit, the other ball on its way, the white one still turning backwards and beginning to come back.
  cueball: 1900,
  // The balloon 6.5 s into the preview, which starts at 80 degrees: off the ground and some kilometres up.
  balloon: 6500,
  // The tree half a second into the preview, which starts at 26 m/s: the stiff tree down, the other bent and folded.
  treewind: 500,
  // The crane 3 s into the preview, which starts 2.5 s into the trolley's 6 s way out: near the jib's end, leaning forwards.
  crane: 3000,
  // The telescope 2.8 s into the preview, which starts 250 s into the turn: 64 degrees round, the wheel at its limit.
  reactionwheel: 2800,
  // The cricket 3.5 s into the preview, which starts 3 s into the count: 14 of its 15 dots, and a chirp sounding.
  cricket: 3500,
  // Equal by eye 0.3 s into the preview, whose wings swing over in 9 s: the arrowheads at their fullest.
  misjudge: 300,
  // Which machine pays more 7 s into the preview: the round's fifty coins are in and the chances uncovered.
  bandit: 7000,
  // The jet engine 1 s into the preview, at full power on the ground: the air dense in front, far apart behind.
  jetengine: 1000,
  // The heat pipe 2 s into the preview: water on its way back in the wick, vapour in the middle.
  heatpipe: 2000,
  // The helicopter 0.9 s into the preview, its tail rotor stopped: the nose 68 degrees round, the arrow long.
  helicopter: 900,
  // Countersteering 0.4 s into the preview, which opens 1.4 s after the push: the motorbike at its most lean.
  countersteer: 400,
  // Caraway and mint 3.8 s into the preview: the mirror image in its second grip, two of four neighbours in place.
  mirrormolecule: 3800,
  // A fish up close, a cat from afar 3.2 s into the preview, which walks out to 8 m and back in 10 s: 3.6 m away,
  // the eye's view a cat with a trace of the fish.
  hybrid: 3200,
  // The quicksand 3 s into the preview, which starts 1.5 s after the feet went in: sunk to the waist.
  quicksand: 3000,
  // The reaction that runs back 2.4 s into the preview: the gas pressed to half, at its darkest.
  lechatelier: 2400,
  // The tone that carries a drop 4 s into the preview, which swells and fades in 8 s: at its loudest, the drop
  // three and a half times as wide as high.
  soundlift: 4000,
  // The two hammers 1 s into the preview, which starts 8 ms after the blow: the solid head up, the other down.
  hammer: 1000,
  // The last match 1.2 s into the preview: 5, 7 and 9 in their groups, the seven to be taken from the nine marked.
  nim: 1200,
  // The same grey twice 1.5 s into the preview, before the sheet comes: the two patches on their grounds.
  samegrey: 1500,
  // Why the table has such gaps 6 s into the preview, an electron every half second from the
  // first: the first two rows full, the third begun.
  periodic: 6000,
  // The wheel in the wind 4 s into the preview: braked to a third, the best, the tube of air wide behind.
  windturbine: 4000,
  // Three rows of dust past the wing, each torn in two.
  wing: 6000,
  // A hundred kilos with one hand 8.5 s into the preview: the load 85 cm up on six strands, five
  // loops of rope drawn.
  pulleys: 8500,
  // Heat uphill 6 s into the preview: the air at its mildest, the widest bands.
  heatpump: 6000,
  // The golf ball with dents 4 s into the preview: the smooth ball landed, the other past its highest point.
  golfball: 4000,
  // Against the wind in a zigzag 8 s into the preview: twice about, nearly half way to the buoy.
  sail: 8000,
  // The star that becomes a top 4 s into the preview: fallen in after 2.5, both beams turning.
  pulsar: 4000,
  // Two flashes, one place 11 s into the preview: all 20,000 pairs seen, the three sources found.
  positron: 11500,
  // The snowflake 9 s into the preview: a broad core grown first, then six arms with their side arms.
  snowflake: 9000,
  // The scales for atoms 1.5 s into the preview: neon in the air on all its half circles, both strong lines there.
  massspec: 1500,
  // Where the blow does not sting 3.5 s into the preview: struck near the tip, the handle thrown back.
  sweetspot: 3500,
  // The battery as a rocking chair 2 s into the preview: nine tenths of the lithium across, the last ions on their way.
  lithium: 2000,
  // The car on its way 6 s into the preview: at its fastest, 130 km/h, the air the longest part of the bar.
  cruising: 6000,
  // The bang that flies along 2.2 s into the preview: two places have heard it, the third not yet.
  boom: 2200,
  // The boomerang 4.6 s into the preview's throw: once round and overhead, on its second, smaller round.
  boomerang: 4600,
  // The small stone that topples the big one 3.8 s into the preview: the twelfth stone on its way
  // into the last, the others lying behind it.
  dominoes: 3800,
  // The boost from Jupiter 1 s into the preview, which starts well on the way out: both ways bent.
  slingshot: 1000,
  // Light that pushes 5 s into the preview, which starts well under way: the sail far out past Mars's way.
  lightsail: 5000,
  // Red light through the finger 1 s into the preview, which starts at the height of a beat: at the next one.
  oximeter: 1000,
  // The tuning fork in the watch 2.5 s into the preview, which begins 8 s in: the hand past the two, the last lamps clear.
  quartz: 2500,
  // Why the Sun does not go out 6 s into the preview: the third pair at its turn on the hill's slope.
  fusion: 6000,
  // Work laid by 1 s into the preview: the bow fully drawn, about to let go.
  bow: 1000,
  // Heavy goes slowly 1 s into the preview, which starts with the best weight halfway up: at the top, the bar full.
  muscle: 1000,
  // Fast when near, slow when far 1 s into the preview, which starts at three quarters: the comet coming
  // in, nine pieces swept.
  areas: 1000,
  // It says red and it is blue 5.6 s into the preview, which starts with fourteen answers given: the word
  // red in yellow, both heaps nearly full.
  stroop: 5600,
  // More keys, more thinking time 4.4 s into the preview, which starts with 28 of 32 answers given: all of
  // them in and the line through their middle times drawn, the third of eight lamps lit.
  choice: 4400,
  // Shorter, and nothing missing 6.6 s into the preview: the verse whole again, its longest pointer and
  // the piece it copies marked.
  zip: 6600,
  // The triangle that cannot be 0.6 s into the preview, which stands at the spot for two: closed.
  impossible: 600,
  // Twelve fifths do not meet 1.5 s into the preview, which starts with all twelve laid: the gap
  // marked past the start.
  temperament: 1500,
  // One tone made of many 1 s into the preview, which starts with all of the square's partials in: the wave
  // beside its square.
  timbre: 1000,
  // The Moon 2.5 s into the preview, which starts 1.5 billion years ago: in 2.5 billion years, past
  // today's place and on its way to the outer meeting.
  moonbrake: 2500,
  // The walk with momentum 6.5 s into the preview: through the shallow hollow and at rest in the deep one.
  descent: 6500,
  // The moon torn 7 s into the preview, which begins at 2.7 radii: its pieces some third of the way round.
  roche: 7000,
  // Uphill first, then down 9 s into the preview: a third of the tank gone over its rim, the hose full.
  siphon: 9000,
  // After the best comes the middling 4 s into the preview: all the lines across, both means written.
  regression: 4000,
  // Nothing keeps warm 2 s into the preview, three hours a second: six hours on, the tea at 80 °C.
  thermos: 2000,
  // The pole 4.7 s into the preview (2500 years a second from the year 2000): near Vega, half its circle gone.
  precession: 4700,
  // The beat of the ice ages 9 s into the preview (12,000 years a second from 130,000 years ago): the last ice
  // age at its height, the cap at its largest.
  iceage: 9000,
  // Where the sound comes from 1.4 s into the preview: the wave at the far ear, both places still open.
  locate: 1400,
  // The falling weight that throws 3.8 s into the preview (a quarter of the real speed): the sling swung
  // out behind the beam, the ball about to leave.
  trebuchet: 3800,
  // The rocket that throws itself away 4 s into the preview: the empty first stage falling, the second burning.
  staging: 4000,
  // Twice as fast, four times as far 4.6 s into the preview: both cars at a stand, the faster one's speed
  // at the broken line written out.
  brakes: 4600,
  // Straight out of nothing but circles 1.3 s into the preview: Peaucellier's pen near the top of its line.
  linkage: 1300,
  // Four strokes, one of them pushes 1.4 s into the preview, which starts half way through the squeezing:
  // the gas burnt, the piston on its way down, the crank just past the top.
  engine: 1400,
  // The body that always gets up 1.2 s into the preview: off its head and half over, the path on the map.
  gomboc: 1200,
  // Six corners save wax 6 s into the preview: the squares slid and given way, the hexagons at rest.
  honeycomb: 6000,
  // A lake for a battery 6 s into the preview, which starts at eight in the morning and runs an hour a
  // second: two in the afternoon, the sun high, the water on its way up and the lake nearly full.
  reservoir: 6000,
  // Four clocks in the sky 8 s into the preview, a whole round of the clock: the three rings meet at the phone.
  gps: 8000,
  // The balls that throttle the steam 9.5 s into the preview: the load has just gone up at 5 s and the
  // balls ride low, the flap wide open.
  governor: 9500,
  // Power kept in a wheel 4 s into the preview, which starts 6 s into the stop: the train nearly at rest, almost
  // all of its energy in the ring.
  flywheel: 4000,
  // The narrower, the wider 3.4 s into the preview, which starts with a slit of 1 mm closing: 0.15 mm, and the
  // light behind it fanned out over half the screen.
  uncertainty: 3400,
  // The hoop that does not fall 1.55 s into the preview, which runs at 0.4 of real time: a round and a
  // quarter, the hoop out towards the back, the dummy whole before it.
  hulahoop: 1550,
  // Fifty times a second 2 s into the preview, which starts 4 s after the loss and runs four times as
  // fast: 12 s, the frequency still falling, wheels, loads and reserve each carrying about a third.
  mains: 2000,
  // The field that turns 6 s into the run-up: the wheel well under way, the field ahead of it.
  rotor: 6000,
  // The compass without a magnet 2 s after it is let go in the east: on its way to north.
  gyrocompass: 2000,
  // Greenland is not that big 4 s into the preview: Greenland laid on the equator over Africa.
  worldmap: 4000,
  // Three letters, one building block 3.6 s into the preview, which starts with half the strand read: all
  // twenty words read, the chain whole.
  codon: 3600,
  // Two coils and no wire between 1 s into the preview, a swing every two: the flux at its strongest,
  // the lamp alight as it is all along.
  transformer: 1000,
  // The thread that goes round the bobbin 4.5 s into the preview, which starts with three stitches sewn:
  // the hook at the foot, the loop longest, half the bobbin gone through it.
  sewing: 4500,
  // How long a hall rings on 0.6 s into the preview, which starts 40 ms after the clap and runs at a fiftieth of
  // real time: the dots 18 m out, most of them thrown back once.
  reverb: 600,
  // Stopping in a tenth of a second, 2.2 s into the preview, 73 ms after the touch: the front folded, the airbag
  // full and the dummy in it, still braked.
  airbag: 2200,
  // First too cold, then too hot, 9 s into the preview, which starts 15 s in: the hottest water at the head,
  // the pipe behind it already turning cold.
  shower: 9000,
  // Why the power goes so high 1 s into the preview, which holds 16 kV for two: the wires aglow, over a
  // third of the power gone, before the voltage climbs.
  powerline: 1000,
  // Five pins and one key 6 s into the preview: the right key in, the cylinder turned.
  lock: 6000,
  // Hot and cold on one plate 3.4 s into the preview, which starts with half the heating done: the
  // spots melted and the nearest two measured, the rest of the cheese still pale.
  microwave: 3400,
  // The second toss at its top, the first one's share still counted, the two hands apart.
  atomclock: 4200,
  // The ball in the tower 16 s into the preview, 14 after the ball was hung: over a minute of the
  // tower's time, the tower nearly quiet and the ball swinging wide.
  damper: 16000,
  // Why gear teeth are curved 3 s into the preview: two teeth in touch, a little off the axes' line.
  gears: 3000,
  // A finger lifts a car 3.4 s into the preview, two strokes a second and the car up in four:
  // the car near the top, the piston on its way down.
  press: 3400,
  // How a car gets round the bend 2.6 s into the preview: steered fully to the right, the wheels'
  // paint marks on their two circles.
  differential: 2600,
  // Three gears in one hub 5 s into the preview, the hub's low gear at ten turns a minute: the
  // driver has turned 300 degrees, the wheel 225, the marks well apart.
  planetary: 5000,
  // The crank that walks 4 s into the preview: some three quarters of a turn, six legs in mid-stride.
  strider: 4000,
  // The washboard 5 s into the preview, which starts with 18 passes made and drives two a second:
  // the ripples stand high, the blade halfway along the road.
  washboard: 5200,
  // Where is the electron? 5 s into the preview, which starts with 600 looks and grows by half in
  // a second: some thousands of dots, two lobes and the ring between them.
  orbitals: 5000,
  // The colour comes from the size 2.5 s into the preview, the grain growing from 2 nm: green.
  quantumdot: 2500,
  // A million in twenty questions 4 s into the preview, a question every 0.7 s: five are
  // answered, the last four of them in sight.
  halving: 4000,
  // The shot that came back 4.4 s into the preview, a shot every 2.6 s: the second one, aimed
  // 8 fm beside the gold nucleus, on its way back.
  goldfoil: 4400,
  // Paper, sheet metal or lead 4.5 s into the preview, a plate every 3 s: half a millimetre of
  // aluminium, the alphas stopped at its face, the betas inside, the gammas through.
  shielding: 4500,
  // Seven bridges 5 s into the preview, a bridge every 0.7 s: six crossed, one left over.
  bridges: 5000,
  // The bar code 2.4 s into the preview, a slip every other 1.6 s: one digit wrong, and noticed.
  barcode: 2400,
  // The die with three letters in mind, a dozen lines on.
  babble: 3000,
  // The lake, its right half made of the first three of 64 waves, for the first 1.2 s.
  pixels: 600,
  // The flock without a leader 3 s into the preview, which starts in the middle of the
  // agreement: most birds on one heading, the marked one and its seven neighbours in it.
  flock: 3000,
  // The dance that shows the way 1 s into the preview: the bee in the middle of her waggle
  // run, the flowers to the right of the sun.
  waggle: 1000,
  // How the water gets up the tree 2 s into the preview, a drop's whole way in twelve: the
  // redwood at noon, its drops spread along the trunk.
  tree: 2000,
  // Seeing with the ears 1.2 s into the preview: a call's ring at the insect and its echo on
  // the way back.
  bat: 1200,
  // Why one gets tired 5 s into the preview, six hours a second from midnight: hour 54, six in
  // the morning of the night without sleep, the pressure far above the sleep threshold.
  sleep: 5000,
  // Reckoning with switches 4 s into the preview, a gate every 0.6 s: 1111 + 0001, the
  // carry in the third place, the lamps showing 8.
  adder: 4000,
  // How long the coffee lasts 3.5 s into the preview, four hours a second from 06:00:
  // 20:00, just past the third cup, the day at its highest level.
  dose: 3500,
  // Chance in heredity 9 s into the preview, two generations a second: generation 18,
  // about a quarter of the bottles decided, the others at every height.
  drift: 9000,
  // When an eye sees sharply, 1.5 s into the preview: the eye looks at the book, its lens bulged,
  // the mountain's light meeting before the retina.
  eye: 1500,
  // The island drifts away 6 s into the preview, four million years a second: most of the row made.
  hawaii: 6000,
  // The planet that turns back 13 s into the preview, ten days a second: Mars on its way back,
  // the lines of sight fanned out behind it.
  retrograde: 13000,
  // The galaxies 5 s into the preview, three thousand million years before today, on their
  // way apart from the one with the ring.
  hubble: 5000,
  // Who goes with whom 5.8 s into the preview, half a round every 1.3 s: four of five have a
  // place, the questions of round 3 are on the table.
  matching: 5800,
  // The Game of Life 8 s into the preview, thirty generations a second: the R-pentomino in
  // generation 240, grown from five cells to a seething cloud, its first gliders leaving.
  conway: 8000,
  // The terrella 3 s in: electrons flying in from the left, most of them
  // turned away by the field, the first strikes glowing round both poles.
  terrella: 3000,
  // The sundial you stand in 1.5 s into its day on 21 June, two hours a second from
  // noon by the clock: the shadow near 1:30 p.m. true time, short, to the
  // north-east of the person on the date scale's summer end.
  sundial: 1500,
  // The sparkling grid holds still: the page's grid, black squares and white
  // lines, whose grey spots are the viewer's own.
  hermann: 500,
  // The branching ink 4.5 s in: the first cluster of 2000 nearly grown, its
  // newest tenth in colour at the tips, the dashed launch ring round it.
  ink: 4500,
  // The echo tube 2.4 s in, its clock six times slower: 0.25 s after the clap,
  // the plane wave on its way back 14 m from the opening, the cross mode's
  // parts strung out behind it.
  echo: 2400,
  // The floating superconductor 1.2 s in, a tenth of real time: the disc 9.5 mm
  // over the magnet, pushed every 0.25 s of its own time, half-way through a
  // bounce, the two images faint behind it.
  superconductor: 1200,
  // The coin sorter 1 s in, a quarter of real time: the magnet gone past the
  // track's end, the aluminium coin two thirds of the way to its 88 cm, the
  // copper and silver coins short of theirs, the cupronickel coin down.
  coins: 1000,
  // The drinking bird 6 s into its first rise in the page's room: upright and
  // leaning a little, the red column two thirds of the way up the neck, the
  // glass of water in front; it tips at 8.8 s.
  bird: 6000,
  // Sinking with closed eyes 7 s in: the platform stopped 60 cm down 0.7 s
  // before, the felt figure 13 cm down and rising, its arrow up.
  sinking: 7000,
  // Eyes three metres apart 4 s into the mirrors' opening and closing in 8 s:
  // the mirrors wide open, 3 m, the house a toy 26 cm tall 4.3 m away, the
  // church tower and the mountain named at the edge with their seeming distances.
  depth: 4000,
  // The fire whirl 3 s into the slats' turn from radial to 65° and back in
  // 8 s: the slats at 55°, the flame grown into a slender whirling column
  // twice the dashed plain flame's 24 cm.
  tornado: 3000,
  // The one that is left 4.5 s into the preview, which starts at doubling 12 and gives the drug
  // after 3: the grey film gone, the survivors in colour.
  resistance: 4500,
  // Half a tennis court in the chest 9 s into the preview, which divides every 0.3 s: all 23
  // divisions done, the alveoli's walls over almost a quarter of the court, and it rests.
  lung: 9000,
  // The heap that gets no steeper 11 s into its pouring from 5 cm: almost ten metres high, the
  // sand still trickling, the two smaller heaps dashed inside it at the same slope.
  sandpile: 11000,
  // One yellow lamp and daylight side by side, the border held in the middle of the picture.
  sodium: 100,
  // The star that shifts 2.4 s into the preview, which starts at the left: it stands behind the sun, a ring.
  lensing: 2400,
  // The picture one can look round 2.2 s into the preview: the eye furthest to the right, both lines drawn.
  hologram: 2200,
  // A gram more or less 3 s into the preview, which starts with 29 pairs answered: 32 of 40, both courses
  // down where the lines are only just told apart.
  weber: 3000,
  // The new moon of July 2027 gone by south of the earth (1 s), that of 2 August half-way through
  // its six: the total eclipse's shadow on the earth's middle.
  eclipse: 3900,
  // The echo out of the water 0.3 s into the preview, which starts 84 ms after the first pulse:
  // the arrows still a wide fan on their way back together, the echo rising at 100 ms.
  mri: 300,
  // Why carrots are orange 7.6 s into the preview, a double bond more every 0.9 s from three on: eleven, orange.
  dyecolour: 7600,
  // Yellow without yellow 4 s into the preview, whose lamps glide to the matching mixture and back in 8 s: both halves one.
  metamer: 4000,
  // The cloud 9 s into the preview, which starts after a tenth of a round: flat, nearly all going round one way.
  disc: 9000,
  // Why the shrew is always eating 5.8 s into the preview, which shrinks the elephant to the shrew in 5 s and holds it.
  shrew: 5800,
  // Five circles 2 s into the preview, which starts past half a round: three sides of the square drawn.
  epicycles: 2000,
  // The egg 2.2 s into the preview: the sheet has given its whole way, the egg at rest in it.
  eggcatch: 2200,
  // A nudge, years ahead 0.8 s into the preview, which begins with the asteroid past the earth and holds it.
  asteroid: 800,
  // The spinner 3.4 s into the preview, whose hand turns over from 2 s to 5: half-way over, the push on both fingers.
  spinner: 3400,
  // Click, pause, click, click 19 s into the preview, which starts 40 s into the minute: six lines nearly full, the longest
  // pause among them shaded.
  geiger: 19000,
  // The white ring 9 s into the preview, which starts before the ring shows: on its way for five seconds, its trail
  // on the glass behind it.
  whitering: 11000,
  // Half a second in, both wells flow by themselves, the reader's with some 15 litres a second.
  wellwater: 500,
  // The disc that does not tip over 1.1 s into the preview's throw: both in the air, the one without a spin nose down.
  frisbee: 1100,
  // The cube that flips by itself 2 s into the preview, which starts 90 s into the model's run: half a minute of flips below.
  neckercube: 2000,
  // The flash 2.5 s into the preview: the second flash still shining, the bar just past it.
  flashlag: 2500,
  // The ball that does not tumble 2.3 s into the preview's throw: both balls nearly down, one nose first, one tumbling.
  spiralpass: 2300,
  // The padlock 2.3 s into the preview, which shows it open for 0.8 s: shut, 2790 in it, the secret key on its way.
  padlock: 2300,
  // The parachute 4.2 s into the preview, which starts 8 s before the opening and hurries there in 1.2 s: most of the canopy
  // out, the air's arrow longer than the weight's.
  parachute: 4200,
  // The sun that laps itself: the preview begins on day 80, both spots in sight and 57° apart.
  sunspots: 300,
  // The washing machine 0.8 s into the preview, which starts ten seconds into its walk: well off its place.
  spindryer: 800,
  // Sweating in hot air 2 s into the preview: damp air of 35 °C, most drops on their way down, the bars far apart.
  wetbulb: 2000,
  // The train 9 s into the preview, which runs it up from rest: some 50 km/h, off its wheels, the coils under it bright.
  maglev: 9000,
  // The voice in helium 3.4 s into the preview's eight: 95 % helium below, its crest well ahead of the one in air.
  heliumvoice: 3400,
  // The card 2.4 s into the preview, which starts 15 cm off and glides in: well inside its reach, the chip lit.
  rfid: 2400,
  // The code with a hole in it 2.4 s into the preview: the blot 4.8 modules in radius and growing, the text still read.
  qrcode: 2400,
  // The bowed string 1 s into the preview: 0.7 rounds after the catch, the corner on its way back, high in the lens.
  bowedstring: 1000,
  // The coil that sings 3.4 s into the preview, whose tone glides from 30 Hz to 200 in 6 s: near 94 Hz, the cone moving, loud.
  loudspeaker: 3400,
  // The three tubes 3.4 s into the preview: the flute's and the cone's puffs home once, the clarinet's on its third lap.
  clarinet: 3400,
  // The thread that folds itself 7 s into the preview, which rests 1.5 s, folds for 3.7 and rests on the best fold for 4.
  folding: 7000,
  // The wall 2 s into the preview: the lorry, the waves at 125 Hz bending down behind the edge.
  noisewall: 2000,
  // The snow house 3 s into the preview, three days under the big fire: the wall from 15 cm down to 8.4, still melting.
  igloo: 3000,
  // The ball over the house 3.2 s into the preview, which rolls in from the left: it strikes the roof's edge, not the rod.
  lightningrod: 3200,
  // The needle over the copper 10 s into the preview, which starts with 28 of 72 lines written: 58, atoms, dip and step.
  stm: 10000,
  // The two microscopes 0.8 s into the preview: the flu virus, a grey smear in light, its spikes sharp with electrons.
  electronmicroscope: 800,
  // A click at the dark exit 1.25 s into the preview, whose first photon comes to exit 2 after 1.1 s: the click, way 2 blocked.
  twoways: 1250,
  // The indicator 0.7 s into the preview, which starts with 6 s of chart drawn: the lamp lit, the store running out.
  ticking: 700,
  // Flip, mirror, find 4.4 s into the preview: three rounds done, the full box's bar at its crest, 96 %, where it rests.
  grover: 4400,
  // The tank under the sun's neutrinos 2.7 s into the preview, which starts 13 hours after noon: hour 15 with its eight hits.
  neutrino: 2700,
  // The weighing wire 1.8 s into the preview, which starts loaded: 75 kg on the bar, bent, the display full.
  straingauge: 1800,
  // The day's length 7 s into the preview, which starts on 7 August: late November, the longest day.
  daylength: 7000,
  // Pictures made of dust 7 s into the preview: the copy is finished and rests for 3 s.
  copier: 7000,
  // The bell with twelve notes 1 s into the preview: just struck, every partial at its full height.
  churchbell: 1000,
  // The three counts 1 s into the preview, which starts with all four panels and keeps them for 8 s.
  vote: 1000,
  // The gecko hangs by one foot from the start of its preview, with its load, and only sways a little.
  gecko: 1000,
  // The fireflies 1.95 s into the preview, which starts in round 5: the first big flash after it, 865 of 1000 at once.
  firefly: 1950,
  // The tone in numbers 1 s into the preview, which climbs from 6000 Hz: some 7000 Hz above, 1000 Hz coming back below.
  sampling: 1000,
  // The island 3.4 s into the preview, which starts in year 80 and goes three years a second: year 90, 29 kinds.
  islands: 3400,
  // The antibodies 6 s into the preview, which finds the fitting cell after 2: its clone four days on, a few thousand cells.
  antibody: 6000,
  // The hob that stays cold 5 s into the preview, two and a half minutes at the hob: the water at 85 °C, the bottom aglow.
  inductionhob: 5000,
  // The far swell 4 s into the preview, which starts on day 2: day 3.6, the long waves nearly at the beach, the short ones behind.
  swell: 4000,
  // The tower 4 s into the preview, which starts with straight legs: bent to the wind's own curve, the diagonals free.
  towershape: 4000,
  // The hanging rope a second into the preview, which starts with the road on it: nearly the parabola still.
  suspension: 1000,
  // The house on cushions 1.55 s into the preview, which starts 4 s into the quake: the stiff house at its furthest lean.
  baseisolation: 1550,
  // The bar and the car 7 s into the preview, which lifts for 5 s and rests for 4: the car at its 228 m.
  foodenergy: 7000,
  // The arm with ten kilos 0.6 s into the preview, which starts level: a little above it, on the way up.
  forearm: 600,
  // The chimney 0.7 s into the preview, which starts 4.6 s into the fall: broken, the lower piece well ahead.
  chimneyfall: 700,
  // The six cats 5 s into the preview, which starts at minute 16: all of them seen, the two brightest in colour.
  darkadapt: 5000,
  // Four atoms of silver 4 s into the preview: the negative developed, the magnifier beside it.
  darkroom: 4000,
  // The tone nobody plays 3.2 s into the preview: the three lowest partials gone, the pitch where it was.
  missingtone: 3200,
  // Music as a groove 3 s into the preview: some four waves across the lens.
  vinyl: 3000,
  // Sound that takes aim 4.5 s into the preview: the beam swung out to the seat.
  soundbeam: 4500,
  // The free kick 1.3 s into the preview: the whole way drawn, the ball in the net, the dashed one beside the goal.
  freekick: 1300,
  // The stone 6 s into the preview: most of its skips behind it, the arcs drawn.
  stoneskip: 6000,
  // The pattern 0.6 s into the preview, which starts with the slid copy: the ring lit up.
  magiceye: 600,
  // The landing 2.5 s into the preview, which starts 8 s after the lander: the engine lit, half the speed gone.
  moonlanding: 2500,
  // The race 0.6 s into the preview, which starts 1.2 s after the start: the can is down, the ball about to be.
  souprace: 600,
  // The yacht 15 s into the preview: let go after two, the roll died down, the wheel tipping freely.
  shipgyro: 15000,
  // The car 1.6 s into the preview, at a quarter speed: the wheel just past the bump, the body rising after it.
  shockabsorber: 1600,
  // Important, seen from where, 2 s into the preview: the web with every page a start, the shop in front, the surfer's
  // counts filling the rings.
  pagerank: 2000,
  // The wedge that draws together and apart 0.3 s into the preview, which starts at its closest, each goose sparing the most.
  vformation: 300,
  // The switch that counts, 6 s into the preview, whose story lasts 6: the crest 25 ms after the side path has closed.
  rcd: 6000,
  // The fence that only ticks 2.05 s into the preview: a hand on the wire, the third pulse lit.
  electricfence: 2050,
  // The fridge without a motor 1 s into the preview: ammonia all round the ring, drops, vapour and in the water.
  flamefridge: 1000,
  // Twelve volts make a spark 0.4 s into the preview, which starts with the switch open and the spark across the gap.
  ignition: 400,
  // The ring with two gaps 2.5 s into the preview: half a flux quantum through it, the two currents cancel, the needle is up.
  squid: 2500,
  // The elephants' bass 5 s into the preview: the night's warm lid lies on, the call reaches furthest.
  elephantcall: 5000,
  // The jolt that stops the whirl 2.5 s into the preview, before the jolt: the broken waves all over the sheet.
  defib: 2500,
  // The satellite 8 s into the preview: a third of a turn on, still on the dish's line.
  geostation: 8000,
  // The wheel 3 s into the preview: its arm aslant, the boat on the way up, both troughs at 300 t.
  boatlift: 3000,
  // Walking in a boat a second into the preview, which runs four times as fast: the walk done, the boat farthest out.
  boatwalk: 1000,
  // The curling stone 5.5 s into the preview, which shows five seconds in one: at rest, its whole curve drawn.
  curling: 5500,
  // The list 5.6 s into the preview: ten single digits, seven in their places, three outside.
  sevendigits: 5600,
  // The flickering lamp half a second into the preview: its curve does not change, it only moves on.
  flicker: 500,
  // The jumper 2.35 s into the preview, which runs at two fifths of the speed: at the top of the flight, the scale at naught.
  forceplate: 2350,
  // The ladder 3.4 s into the preview, which starts with the climber at 30 %: just before it slips at 67 %.
  ladder: 3400,
  // The ramp narrowed from two fifths of the picture to under one, the nine filters' peaks at its ends.
  machbands: 3000,
  // The crown 3.5 s into the preview: the tank up after 2.4, the crown risen, down again at 5.5.
  crown: 3500,
  // A piano in the ear 4.5 s into the preview: the tone on its way down, its wave half-way along the membrane.
  cochlea: 4500,
  // The snap 2.4 s into the preview, which starts 2.1 s after the snap's beginning: the bubble at its largest.
  pistolshrimp: 2400,
  // The flute 3.5 s into the preview, which plays the scale: four holes open, the wave half as long as at first.
  fluteholes: 3500,
  // The dome half a second into the preview, which starts as a half sphere: the cracks at their longest.
  dome: 500,
  // The silos 1.5 s into the preview, which shows them full for 3 s before they fill again.
  silo: 1500,
  // The call 3 s into the preview: across the lake after 2.4, every ray drawn to its end.
  nightsound: 3000,
  // The tower half a second into the preview, which starts at its highest: leaning the furthest.
  pisa: 500,
  // The sun 2 s into the preview, which starts in August: the lower half of the eight nearly drawn.
  analemma: 2000,
  // The capsule a second into the preview, which starts at its hottest moment.
  heatshield: 1000,
  // The northern lights 0.3 s into the preview, which starts at the page's sky: green at 114 km, red above it.
  aurora: 300,
  // The whip 4 s into the preview, which starts halfway and rests at its end: the loop open, the crack written.
  whipcrack: 4000,
  // The white dwarf 6 s into the preview: some 1.1 suns, smaller than the Earth by now, matter still falling on it.
  whitedwarf: 6000,
  // The band 6.5 s into the preview, which starts at the year 300: the year 950, the junk risen to 3000 pieces.
  spacejunk: 6500,
  // The dishes 4 s into the preview, which starts with five hours watched: the ring stands clear.
  radiodish: 4000,
  // The octave 3.4 s into the preview: widened as far as the tuner does, the first two pairs nearly quiet.
  pianostretch: 3400,
  // The rope 3 s into the preview: the cabin a fifth of the way up, still under the rope's thickest part.
  spaceelevator: 3000,
  // The red moon 6 s into the preview, which starts 1.8 hours before the middle: all of it in the umbra.
  redmoon: 6000,
  // The alloy 6.6 s into the preview, 258 s after the pouring: half of it crystals, a fifth frozen in the halt, the rest melt.
  solder: 6600,
  // The wall 3 s into the preview: 20 cm of wool, the slab's cold spot at its clearest.
  thermalbridge: 3000,
  // The softener 2.5 s into the preview, which starts after 40 litres: the front past the middle, half of the beads turned.
  softener: 2500,
  // The ion race 9 s into the preview's 20, day 736 of 1635: the ion ship well in front, its tank half full.
  iondrive: 9000,
  // The glued cube 0.9 s into the preview: its 30 kg swung out the furthest.
  superglue: 900,
  // The smoke of flames 7 s into the preview, 22 mg/m³: the ion alarm sounds, the light alarm has half of what it needs.
  smokealarm: 7000,
  // The two hairs 8.5 s into the preview, which opens them for 7 s and then wets them: the left one straight, the perm bent.
  haircurl: 8500,
  // The glass on its head: over after 2.6 s, up again from 5.5.
  diaper: 3500,
  // The cold sea 3 s into the preview, which opens at some 700 ppm: past the point where the shell dissolves.
  oceanacid: 3000,
  // The hose 2.5 s into the preview, whose pressure climbs to 5 bar in 3 s: all but the full push.
  firehose: 2500,
  // The wheel 3 s into the preview, whose buckets speed up from a tenth: half as fast as the jet, the drops falling straight.
  pelton: 3000,
  // The thick bar 1.5 s into the preview, which shows it cold for 3 s, with its hardness, before it glows again.
  steel: 1500,
  // The rubber 1.5 s into the preview, which shows it bridged for 3 s before it starts raw again.
  vulcanise: 1500,
  // The tempered chocolate 7 s into the preview, an hour in the mould: form V in three fifths of the block.

  chocolate: 7000,
  // The kernel 1.5 s into the preview, which shows it popped for 3 s before it starts cold again.
  popcorn: 1500,
  // The lake 10 s into the preview, day 63: three quarters of a metre of ice, 4 °C at the bottom.
  lakefreeze: 10000,
  // Both weights 1.5 s into the preview, which shows them at their lowest for 3 s before they fall again.
  climbingrope: 1500,
  // The machine 7 s into the preview, which starts at bit 10: the seed found, bets won in a row.
  quantumdice: 7000,
  // The clay pot cooler: the preview opens at hour 10 and runs two hours a second; a second on, the food cold, the sand wet.
  claycooler: 1000,
  // The deck at its full tilt, a good half of its last twist.
  flutter: 6500,
  // The glasses 1.8 s into the preview, which starts a minute in: at the dew point, the fog at its densest.
  fogmirror: 1800,
  // The X-ray tube 2 s into the preview: electrons all along the tube, rays in the limb and on the film.
  xraytube: 2000,
  // Radium E 2 s into the preview, which starts with two hundred decays: the bars' shape stands, a track just drawn.
  betadecay: 2000,
  // The seam 1.5 s into the preview, whose clock starts a minute into the pulse and runs ten minutes a second: pores full.
  oklo: 1500,
  // The pots 1.5 s into the preview, which shows for 3 s the moment at which only the locked one is done.
  pressurecooker: 1500,
  // The huddle 4 s into the preview: a round behind it from the start, drawn out by the wind, a bird under way.
  penguins: 4000,
  // The chimney 4 s into the preview, whose fire warms it in 3 s and keeps it warm for 4 more.
  chimneydraft: 4000,
  // The duck's leg 1.5 s into the preview, which shows the vessels against each other throughout.
  countercurrent: 1500,
  // The cloud 5 s into the preview, which starts at 400 nK: some 130 nK, the peak nearly at its full height.
  condensate: 5000,
  // The tube 4 s into the preview: jolted at 1.5 s, the ketchup half out.
  ketchup: 4000,
  // The nail 1.5 s into the preview, whose field starts at 0 and climbs by 0.8 a second: at 1.2, half turned over.
  domains: 1500,
  // The clock on the Zugspitze 1 s into the preview, whose film starts at day 20: its hands ten minutes behind.
  gravitypendulum: 1000,
  // The seismometer 1.5 s into the preview, whose paper is full from the start.
  seismometer: 1500,
  // The coffee 7 s into the preview, which starts 1 s into the walk at a quarter of its pace: at the fifth step, over the rim.
  coffeespill: 7000,
  // The table whole: the preview starts there and stays three seconds.
  editdistance: 1500,
  // Both purses 6 s into the preview, which starts after 43 games: the 44th some 300 rounds long, its way across the picture.
  ruin: 6000,
  // The knots 3.7 s into the preview: the granny knot just beginning to slip, still whole.
  knots: 3700,
  // The two cords 3.8 s into the preview, which starts at 5 s: nearly half the cord, the pulled ball's arrow twice as long.
  tetherball: 3800,
  // The two pendulums between the cheeks 2 s into the preview: one swing on, both back where they were let go.
  cycloidpendulum: 2000,
  // The flash 4.5 s into the preview, which begins with it and comes round every 4: the disc lit, the time line full.
  soundflash: 4500,
  // The satellite 2.8 s into the preview, which starts half a second after letting go: slowed four times, the cords nearly off.
  despin: 2800,
  // The föhn 8.5 s into the preview: the air from the valley half down the lee, its cloud and rain behind it.
  foehn: 8500,
  // The positive test 9.5 s into the preview: all thousand tested after eight, thirteen rings, three round an ill one.
  bayestest: 9500,
  // The Pacific nearly two years in: El Niño at its warmest, the warm layer level and the cooling wave on its way west.
  elnino: 3600,
  // The fifty weathers 2 s into the preview, which starts eight days ahead: most with rain, the others dry.
  forecast: 2000,
  // The bird 2 s into the preview, which shows it on its own wire for the first six: at rest.
  birdwire: 2000,
  // The cracking finger 3.8 s into the preview, which starts at 30 N and cracks after 2.5: open, the gas in the gap.
  knucklecrack: 3800,
  // The solar storm 8 s into the preview, which starts at the current's peak: one swing on, at the peak again.
  solarstorm: 8000,
  // The asteroid 3 s into the preview, 1.3 hours after its stones were let go: all eight well off the ground.
  rubblepile: 3000,
  // The hole in the pavement half a second into the preview, which walks off from the painter's spot: still nearly upright.
  streetpainting: 500,
  // Small means fast 1.2 s into the preview, which starts half a second after the take-off: tucked, well ahead.
  somersault: 1200,
  // The one red thing 3 s into the preview, which starts at the ninth look: the fourteenth of sixteen, the T still ahead.
  findred: 3000,
  // The followed balls 3 s into the preview, slowed four times: one of the four has just been lost to a wrong ball.
  trackballs: 3000,
  // Turning in the head 1.2 s into the preview, which starts as the turning does: more than half of the way back done.
  mentalrotation: 1200,
  // The metal that current sets free 6 s into the preview, which starts at half a day: 18 hours, 1.7 t of metal below.
  aluminium: 6000,
  // The camera flash 2 s into the preview, which starts 1.5 s before the flash: half a second after it, at its brightest.
  flashcharge: 2000,
  // The dimmer 1.2 s into the preview, which starts at 60° blocked: half of the wave cut away, the lamp near its brightest.
  dimmer: 1200,
  // The forgetting memory 1.5 s into the preview, which starts 5 s after the power went: half of the heart gone.
  dram: 1500,
  // The coil 1.4 s into the preview: nearly all the energy above, sparks on the ball.
  teslacoil: 1400,
  // The bowling ball 4 s into the preview, at half speed: 2 s after the throw, off the oil and turning to the pins.
  bowlinghook: 4000,
  // The false climb 8 s into the preview, of a push of 5 m/s² and 10 s: the nose all of 27° up to the feeling.
  falseclimb: 8000,
  // The car setting off at 4 m/s², 2.6 s into the preview: the balloon far to the front, the ball far to the rear.
  carballoon: 2600,
  // The bicycle 3 s into the preview: at its fastest, 45 km/h, the lamp at its brightest.
  bikedynamo: 3000,
  // The wire 3 s into the preview: the wind at its strongest, 10 m/s, the tone at its highest.
  aeolian: 3000,
  // The chain 7 s into the preview, which starts at one year and ages tenfold a second: ten million years, all bars full.
  decaychain: 7000,
  // The nucleus 9 s into the preview: the fast way walked to its end, among the heaviest nuclei.
  goldorigin: 9000,
  // The steep chalk 5 s into the preview, once round its line of five seconds: four fifths of it there, dot by dot.
  chalksqueak: 5000,
  // The wind 4 s into the preview: near its strongest, 28 kV, the flame leaning far over.
  ionwind: 4000,
  // The furnace 3 s into the preview: at its hottest, 1200 °C.
  thermocouple: 3000,
  // The kettledrum 1.2 s into the preview, which runs a fifth as fast after a second: 0.04 s after the blow, the thud nearly
  // gone, the note there.
  timpani: 1200,
  // The gong 1.5 s into the preview, which starts a quarter of a second after the stroke: 0.4 s, the fine waves there.
  gong: 1500,
  // The car 9 s into the preview, which crosses the pass in twelve: halfway down, the battery filling.
  recuperation: 9000,
  // The open fridge 11 s into the preview, whose day takes twelve: 22 hours on, close to 23 °C.
  fridgeopen: 11000,
  // The two tones 3 s into the preview: turned down by 30 dB, the bass far behind.
  equalloud: 3000,
  // The chart 3 s into the preview: seen from a metre and a half, the hill's top a little right of the middle.
  contrastchart: 3000,
  // The notched discs one second into the preview: still in line, the triangle at its clearest.
  illusorytriangle: 1000,
  // The front wheel 1.8 s into the preview, at half speed: well up, close to the balance point.
  wheelie: 1800,
  // The ball 8 s into the preview, which starts 6 s into the run at a quarter of its pace: 8 s after the start, wobbling.
  fingerball: 8000,
  // The tone 1.2 s into the preview: the mark in the middle of the second noise, the tone drawn on behind it.
  tonethroughnoise: 1200,
  // The spectrum 8 s into the preview, which starts sung and swings to speech and back in eight: drawn together again.
  singersformant: 8000,
  // The spinning ball 1.5 s into the preview: nine turns a day, its belly at its largest.
  earthbulge: 1500,
  // The sling 5 s into the preview, which starts a second before the release: the load at the top of its flight.
  spinlaunch: 5000,
  // The stick one second into the preview, which opens as it is caught: at 20 cm, after 202 ms.
  rulerdrop: 1000,
  // The cable 4.4 s into the preview: the echo is back at the device and drawn right under the break.
  cableecho: 4400,
  // The water pipe 4.9 s into the preview: the second blow at the tap, after the gap.
  waterhammer: 4900,
  // The cart with the cupped sail 3 s into the preview: well on its way forward, half a metre from the middle.
  fanboat: 3000,
  // The artery one beat into the preview: the blood at its fastest, the curve's peak on the wrong side.
  bloodflow: 1000,
  // The lake 4 s into the preview: the whistle heard, its last tone standing, the bang nearly there.
  lakeice: 4000,
  // The guitar 5 s into the preview: the string well aside, some 20 ms of its signal drawn.
  guitarpickup: 5000,
  // The electric eel one second into the preview: the current on its way through the water.
  electriceel: 1000,
  // The orbit 2 s into the preview, which starts in its seventh month: eight months gone by, every bar at the same time.
  sunsync: 2000,
  // The reckoned planet 4.5 s into the preview, which starts in 1808: Uranus just past the unseen planet.
  neptune: 4500,
  // Two clocks 1.5 s into the preview: some two days after landing, both well off noon, the western one ahead by less.
  jetlag: 1500,
  // The bottles 1.5 s into the preview: the glugging one still 86  0.000000ull, the swirled one at a third.
  glugging: 1500,
  // The balance 3 s into the preview: half a swing, the ball at its furthest from where it hung.
  weighearth: 3000,
  // The two threads 0.6 s into the preview, which begins with the lower one torn by a jerk.
  whichthread: 600,
  // The jumper 0.99 s into the preview, which begins at the top of the 18th jump: the mat at its deepest.
  trampoline: 990,
  // The hammer 7.4 s into the preview, at a quarter of its pace: in the last turn, the ball fast and clear of the figure.
  hammerthrow: 7400,
  // The pair 3.4 s into the preview, at 12 m/s: 41 m on, swinging in the bend.
  railwheel: 3400,
  // The calendar 1.5 s into the preview: some 400 years without a leap day, Christmas just inside the summer.
  leapyear: 1500,
  // The echo sounder 1 s into the preview, which starts with the ship across: the trough heard far too shallow.
  echosounder: 1000,
  // The storm 7.5 s into the preview: the ring nearly at its nearest, the trails wound round the free middle.
  hurricane: 7500,
  // The breath of silver 3 s into the preview, which starts after half an hour: 36 minutes, 2.4 g on the spoon.
  electroplating: 3000,
  // The car 9 s into the preview: somebody on the running board, the car leaning the other way, the wheel tipped.
  gyrocar: 9000,
  // The sprinkler 2.5 s into the preview: blowing at its full speed, both jets bent behind the arms.
  sprinkler: 2500,
  // The motor that counts 2.5 s into the preview, ten times slowed: the head halfway along its turn.
  steppermotor: 2500,
  // The floor of 169 hats with the copy moved to its best place, 45 of 111 hats on hats.
  hattile: 6500,
  // The ball 3 s into the preview, at a quarter of its pace: down, the floor coloured from the feet to it.
  spinhabitat: 3000,
  // The capsules 4.5 s into the preview: 18 minutes, both short of their tunnels' middles, the satellite level with one.
  gravitytunnel: 4500,
  // The preview begins five seconds before the brake: after 2.5 s at four times the pace the chair stands and is felt to turn.
  dizzy: 2500,
  // The planes 7 s into the preview: some 350 of the 400 have flown, their holes on the plane.
  planeholes: 7000,
  // The banana 1.5 s into the preview: a handful of its atoms and two dozen dots in the person alight.
  banana: 1500,
  // The Moon's helium 8 s into the preview: noon, 390 K, three of the forty atoms leaving for good.
  airless: 8000,
  // The piston 3 s into the preview, which starts five seconds on: 48 of a hundred litres through, the salt crowded.
  seawater: 3000,
  // Carbon dioxide 1.25 s into the preview: the bend one swing on, at its widest again.
  carbondioxide: 1250,
  // The lake 1 s into the preview: the gale still holds the water, tilted from shore to shore.
  seiche: 1000,
  // The bubble raft 2.5 s into the preview: the gap halfway to the left edge, the bubbles right of it one on.
  bubbleraft: 2500,
  // The house of cards 2.2 s into the preview: two storeys stand, the third is about to be built.
  cardhouse: 2200,
  // Noughts and crosses 2 s into the preview, which starts two moves on: the page's values on the empty squares.
  tictactoe: 2000,
  // The golf swing 3.8 s into the preview, slowed ten times: the club at the ball, its whole way behind it.
  golfswing: 3800,
  // The jelly 1.5 s into the preview: cold, standing on its plate, all its knots in the net.
  jelly: 1500,
  // The silver spoon 6 s into the preview, which starts a tenth on: 60 nm left, red-brown, sulphur in the water.
  silver: 6000,
  // Franck and Hertz's tube 5 s into the preview, which starts at 20 V: some 30 V, six bands of light in the vapour.
  franckhertz: 5000,
  // The pane 6 s into the preview: at 695 °C, its foot nearly twice as thick.
  windowglass: 6000,
  // Sent, not copied 3 s into the preview, which starts at the measurement: the call under way, four arrows there.
  teleportation: 1300,
  // The star trails 3 s into the preview: some eight hours of them round the pole star.
  startrails: 3000,
  // The telescope 2 s into the preview: the star without the mirror in pieces, the one with it a point.
  adaptivemirror: 2000,
  // The igniter 3.7 s into the preview: a spark across the gap, the gas burning, the force still growing.
  piezolighter: 3700,
  // The match 1.6 s into the preview: two thirds along the strip, its head alight.
  matchstick: 1600,
  // The two loudspeakers one second into the preview: the seat 18 cm to the right, the voice 71 % of the way.
  stereo: 1000,
  // The touch tones 1 s into the preview: the first key understood, its two filters high above the others.
  dtmf: 1000,
  // Io 5 s into the preview: a quarter of the way round, its bulge swung aside.
  io: 5000,
  // The planet half a second into the preview: near the Earth's place, its water liquid.
  goldilocks: 500,
  // The implant 5.6 s into the preview: the tune nearly through, its notes as steps across the 20 channels.
  implant: 5600,
  // The ship 9 s into the preview, whose lap takes twelve: braked, far below the orbit and three quarters of the way there.
  docking: 9000,
  // The car 4.5 s into the preview, whose drive takes seven: its rear in the gap, its front swinging past the car ahead.
  parking: 4500,
  // The safe 6 s into the preview, which starts four seconds on: five sixths of the numbers tried, all of them possible.
  secretshare: 6000,
  // The candles 2 s into the preview, which starts three seconds on: two bundles 4 cm apart, one flame high, one low.
  candlesync: 2000,
  // The dry ice 4 s into the preview: half of it gas, the thermometer standing at −78.5 °C, no puddle.
  dryice: 4000,
  // The sheet 5.5 s into the preview, which heats twice as fast: 44 % of the atoms still have six neighbours, 47 K.
  melting: 5500,
  // The blue nearly all the way down, the first of it in the glass.
  activecarbon: 5000,
  // The picture on nails 1 s into the preview: hanging on both nails by the trick, before the first is pulled.
  picturenails: 1000,
  // The super ball 3.8 s into the preview: off the floor for the second time and on its way back to the hand.
  superball: 3800,
  // The bang round the world 1.7 s into the preview: the ring a good two thirds of the way to the edge of the near half.
  krakatoa: 1700,
  // Easter's calendar sheet 1.7 s into the preview: the year 2028, full moon and egg in the middle of the sheet.
  easter: 1700,
  // The twelve coins 2.9 s into the preview: four against four, the balance at rest, all 24 cases in three colours.
  twelvecoins: 2900,
  // The iodine clock 1 s into the preview, 120 s on its clock: the left beaker dark blue, the right one still clear.
  iodineclock: 1000,
  // The atoms after the second of four looks, a quarter of them dark, all tilted again.
  quantumzeno: 2500,
  // The cake 4 s into the preview, which starts at 60 °C: 92 °C, set at its fullest, the bubble mostly steam.
  bakingpowder: 4000,
  // Water that waits 2.7 s into the preview: tapped a moment ago, the ice most of the way down the ten tubes.
  supercooling: 2700,
  // The two squares 8 s into the preview, one round on: the stones' own mixes, the one ahead in both parts behind.
  simpson: 8000,
  // Proving without telling 3 s in: the caps of the third round stand open.
  zeroknowledge: 3000,
  // The drop 7 s into the preview: the box squeezed, most atoms fallen together, thin gas around them.
  // Five balls 3 s into the preview, which starts in full flow: four in the air, one in a hand.
  juggling: 3000,
  // The jumper 0.9 s into the preview, which starts at take-off at half pace: at the peak, bent round the bar.
  highjump: 900,
  // The airbag 1.2 s into the preview, which starts at 20 ms: 44 ms after the impact, the bag all but full, the tablets nearly gone.
  gasgenerator: 1200,
  // The chimney 3 s into the preview, which starts 3 s after the switch: the lane cleared, clean gas out of the chimney, the last smoke away.
  smokefilter: 3000,
  // Two cars 1.5 s after both brakes: the one steering past the obstacle, the locked one at it.
  stutterbrake: 1500,
  // The hand through the board 2 s into the preview: the board has just broken, the hand between its halves.
  karate: 2000,
  // The Sun on the scales 7.4 s into the preview: the weight has grown to the right one, the beam level, both Earths together.
  weighsun: 7400,
  // The hailstones 1 s into the preview: both landed, the large one's dent beneath it.
  hailstone: 1000,
  // The track that bends 0.4 s into the preview, which starts with the whole track: the positron, tighter above the lead.
  curvedtrack: 400,
  // When a gas will light 2 s into the preview: aired from too much gas into the band in which it burns, the flame in the tube.
  gaslimits: 2000,
  // The ground that never thaws a fifth of a second into the preview: late September, the meadow thawed as deep as it gets.
  permafrost: 200,
  // The snowball 8.5 s into the preview: the two caps have run down to 21 degrees, a belt of sea left between them.
  snowball: 8500,
  // The vanishing dots half a second into the preview: the three yellow dots before the slanted grid of crosses.
  vanishingdots: 500,
  // The slanted map 1 s into the preview: a little past half open, its zigzags standing.
  origami: 1000,
  // The third tone 2 s into the preview: the second flute close to the pure third, the third tone's swell plain to see.
  thirdtone: 2000,
  // The touched string 2 s into the preview: half a second under the finger, swinging in three bellies.
  pluckpoint: 2000,
  // The two tubes a second into the preview, which starts half separated: the spun one layered, the other as mixed.
  centrifuge: 1000,
  // The soap boat 1 s into the preview, which starts at 1.5 s: at speed on its ring, a fresh trail behind, the dish a quarter covered.
  soapboat: 1000,
  // The water strider 3.5 s into the preview, which starts with five on its back: ten there, the dimples deep, and it still stands.
  waterstrider: 3500,
  // The submarine 6 s into the preview, six minutes in the sea: well below its line and sinking ever faster.
  submarine: 6000,
  // The welded rail 3 s into the preview: the freshly tamped track lies bent.
  longrail: 3000,
  // The tent peg 1 s into the preview: the line still steep, the peg half drawn out of the ground.
  tentpeg: 1000,
  // The balloon on the wall 5 s into the preview: rolled well down, the angle plain to see, its charge still on it.
  clingballoon: 5000,
  // The drop on the pane 2 s into the preview: well down the glass and grown, a clear lane behind it.
  rainwindow: 2000,
  // The disc 1 s into the preview: the lamp a little further aside, a full fan of colours on both sides.
  cdrainbow: 1000,
  // The ring round the Sun 9 s into the preview: some two thousand seven hundred crystals glint, the ring stands whole.
  halo: 9000,
  // Saturn's rings 5 s into the preview: ten hours on, the painted line wound well round the planet.
  saturnrings: 5000,
  // The shadow with a halo 5 s into the preview: the aeroplane has climbed, its shadow lies small within the rings.
  glory: 5000,
  // The suitcase 2 s into the preview, at half its pace: just up to speed, its rubbed stretch before it, both energies full.
  conveyor: 2000,
  // Two indicators 0.2 s into the preview: both lit, in step.
  blinkers: 200,
  condensing: 7000,
  // Pencil or diamond 1.5 s into the preview: graphite half apart, its sheets whole.
  diamond: 1500,
  // The cicadas' sheet of years while it stands full, before the preview fills it again.
  cicadas: 1700,
  // The hundred drawers 1 s into the preview: the player's whole way stands before she sets out again.
  hundredprisoners: 1000,
  // The coast 4.5 s into the preview: the walk at a stride of 80 km has just come round.
  coastline: 4500,
  // The satnav's search 1 s into the preview: the ink over the town and the route found.
  routefinder: 1000,
  // The draws 9 s into the preview: some hundreds in their columns, the hump above one and the long tail below it.
  drake: 9000,
  // The dead spot half a second into the preview: the phone still on its black place, about to be pushed out of it.
  wifihole: 500,
  // Full in seconds 6 s into the preview: the capacitor full, the battery on its way in quick motion.
  supercapacitor: 6000,
  // The microphone 2.1 s into the preview: the skin at its furthest towards the plate, both traces drawn.
  microphone: 2100,
  // The stride 1 s into the preview: still almost straight towards the strike, 0.7 kV between the feet.
  stepvoltage: 1000,
  // The walker 2.75 s into the preview: a heel touches down, legs and arms spread, all eleven dots apart.
  pointwalker: 2750,
  // Mercury's orbit 3 s into the preview, which starts twelve laps on: the rosette stands from the first frame.
  perihelion: 3000,
  // The blind moment 9 s into the preview: the second digit has waited, and half of its trace is left.
  attentionblink: 9000,
  // The forgetting 7 s into the preview: two months after the repeat, 18 cards left above and 11 below.
  forgetting: 7000,
  // The crowding 1 s into the preview: the letters on their way to the cross, the middle one still lost.
  crowding: 1000,
  // The portrait 3 s into the preview: some 42° aside, the picture narrow and still looking, the clay head turned away.
  followinggaze: 3000,
  // The cyclotron 9.3 s into the preview, which starts eight rounds on: nearly at the edge, the spiral filled.
  cyclotron: 9300,
  // Two switches, one lamp half a second into the preview: both on the same wire, the lamp lit.
  staircaseswitch: 500,
  // The tube 9 s into the preview, which gives it its coat in seven: four layers, fully lit.
  tubelight: 9000,
  // Three wires instead of six 7 s into the preview: four wires, the shared way back without a current.
  threephase: 7000,
  // The wire that gives itself up 4.5 s into the preview: glowing, just before it melts at 5 s.
  fuse: 4500,
  // Cold from nothing but a current 3.5 s into the preview: 5 A, the plate at its coldest.
  peltier: 3500,
  // Loud before it boils 1.5 s into the preview: the water at 57 °C, the kettle at its loudest.
  kettlesong: 1500,
  // The hard disk 1.3 s into the preview: the arm has arrived, the piece is on its way round to the head.
  harddisk: 1300,
  // The ring of dots 1.5 s into the preview: turning, every dot in a colour of its own.
  motionsilence: 1500,
  // At a glance 10 s into the preview: seven dots, and the model's answers from four to nine.
  glancecount: 10000,
  // The trapped electrons 4.8 s into the preview: the island full, the voltage just taken off.
  flashmemory: 4800,
  // The bell that switches itself off 1.64 s into the preview: the clapper has just struck, the spark still glows.
  doorbell: 1640,
  // The ruler on the table's edge 0.7 s in: the long one's tip is up in the air, the short one swings below the table.
  rulerbuzz: 700,
  // The balance wheel 2.7 s into the preview, ten times slowed: the heavy spot high up on its way round.
  watchbalance: 2700,
  // The paper flag 2.6 s into the preview, twenty times slowed: its bulges have long grown to the drawing's height.
  flag: 2600,
  // The buoy in the swell 2 s into the preview: in step with the wave, at its highest while the water is halfway.
  wavepower: 2000,
  // The seam of liquid steel 2.7 s into the preview: the arc three quarters along the joint.
  welding: 2700,
  // The heart's arrow, eight times slowed, 0.8 s after it set out just before the spike: at its longest.
  ecg: 820,
  // The frets 7.7 s into the preview: the finger at the twelfth, half the string gone.
  frets: 7700,
  // The trumpet 2.7 s into the preview: the melody's highest note, thirteen steps up.
  trumpet: 2700,
  // The voice on a thread 3 s into the preview: heard over the thread, in the air halfway.
  cupphone: 3000,
  // The balls 2 s into the preview, which begins with their speeds spread.
  gasspeeds: 2000,
  // The gas thermometer 6 s into the preview: the flask at about −100 °C, half its pressure gone.
  gasthermometer: 6000,
  // The preview begins with the copy in place and holds it for three seconds.
  pitchfinder: 1500,
  // The glass sung at 6.2 s into the preview: just broken, before it is whole again.
  glassbreak: 6200,
  // The shadow 5.5 s into the preview: gone by, every observer's line drawn, the stone's outline round them.
  starcover: 5500,
  // The two probes 13.5 s into the preview: both have fired, and the first is far ahead.
  oberth: 13500,
  // The oldest light 1.5 s into the preview: the sky still glows for an eye, and the hill has left its start.
  cosmicglow: 1500,
  // The three moons 5 s into the preview: each on a side of its own.
  moonresonance: 5000,
  // The mirror on the Moon: the clock starts at 4 s, so at 6.4 s the second pulse drawn is near the Moon.
  moonmirror: 2400,
  // The spring chain 1.65 s into the preview, which begins at swing 60: swing 73, two arcs where there was one.
  fpu: 1650,
  // The star like a mountain 1 s into the preview, which opens squeezed: the granite cube beside the Eiffel Tower.
  // The numbers of the elements 3 s into the preview: place 43 left empty, every line on the straight one.
  moseley: 3000,
  neutronstar: 1000,
  // The clap 1 s into the preview, which starts 45 ms after it: the sound between the walls.
  concerthall: 1000,
  // The canal 3 s into the preview, a quarter of the ride: the tall wave behind, the low one ahead of it.
  soliton: 3000,
  // The cell 0.3 s into the preview, which starts at a millimetre: a rim with oxygen, a dark core.
  cellsize: 300,
  // The tub 2.6 s into the preview: two plastics afloat, four on the floor.
  plasticsort: 2600,
  // The thread 0.3 s into the preview, which starts half pulled out: a tangle left, the disc half full.
  dnathread: 300,
  // The ice 0.3 s into the preview, which starts with two thirds of the bare lump gone.
  downjacket: 300,
  // The water nearly half way up the wall 0.2 s into the preview, which starts with it at 0.9 m.
  retainingwall: 200,
  // The empty car halfway up, the bar on the side that gives back.
  liftweight: 1200,
  // The hummingbird 0.4 s into the preview, its wings spread wide over the fans.
  hummingbird: 400,
  // The marmot 1 s into the preview, which starts in midwinter: deep in torpor, some of its fat gone.
  hibernate: 1000,
  // The circuit 0.4 s into the preview, which starts as the source takes over: two diodes open, the capacitor filling.
  rectifier: 400,
  // The soil down the slope 0.5 s into the preview, which starts with it half way.
  landslide: 500,
  // The water behind the duck 1 s into the preview, which starts with every wave in: the finished V.
  shipwake: 1000,
  // The magnet on the sun 4 s into the preview: the field at its strongest, three lines wide apart.
  zeeman: 4000,
  // The two ice cubes 2.5 s into the preview, at half speed: the heavy one just at the bottom, the ordinary one afloat.
  heavywater: 2500,
  // The beer foam 6.4 s into the preview, 192 s on its clock: half of the foam gone, the point on the first mark.
  beerfoam: 6400,
  // The trousers 4 s into the preview, which starts with the third dip: in the air, green on the way to blue.
  indigo: 4000,
  // The hand warmer 3 s into the preview: past its peak, a good part of the grains brown.
  handwarmer: 3000,
  // The lottery slip 1.2 s into the preview: its third draw, three numbers and the lucky one right.
  lottery: 1200,
  // The clothes line 0.3 s into the preview, which starts with the line slack: the heavy towel at its lowest.
  clothesline: 300,
  // Coffee without caffeine 0.8 s into the preview, which starts at 1.5 h: some half of the caffeine in the water, half still in the beans.
  decaf: 800,
  // The sofa 1.2 s into the preview, which starts in the turn: Gerver's sofa at half its turn, the corner deep in its hole.
  sofa: 1200,
  // The drying drop 5 s into the preview: its rim thick, the last grains still on their way.
  coffeering: 5000,
  // The mirror 5.8 s into the preview: walked round, only the right hand is on the other side.
  mirrorswap: 5800,
  // The bola 3.8 s into the preview, slowed four times: one ball just against the post, the other two on their way round it.
  bolas: 3800,
  bombtest: 2600,
  // The can on its edge 1 s into the preview: half full, standing by itself.
  canedge: 1000,
  // The wind along the coast 1.5 s into the preview, which starts on the 20th day: the cold strip some 45 km wide.
  upwelling: 1500,
  // The rider 3 s into the preview, hanging off as far as he goes.
  leanoff: 3000,
  // The rider a lap on, at the back of the wall and on its left.
  wallrider: 3000,
  // The picture in pieces 3.3 s into the preview: a good third there with holes in it, pieces on both ways, one just lost.
  packets: 3300,
  // Six handshakes 4.4 s into the preview: nine links moved, the way across short, the circles still dense.
  smallworld: 4400,
  // Who likes what you like 0.3 s into the preview: the page's own reader, whose guess stands at once.
  recommender: 300,
  // The green flash 5 s into the preview: the red just gone, the strip yellow and green.
  greenflash: 5000,
  // The Sun already set 4.6 s into the preview: seen half sunk, truly wholly below the horizon.
  sunsetlate: 4600,
  // The dot 2.4 s into the preview: gone, a ring where it went out and the cross ahead of it.
  overshootdot: 2400,
  // The cable-stayed bridge 6 s into the preview: all eight pairs of the fan hang, the road pressed step by step.
  cablestay: 6000,
  // Counting atoms 5 s into the preview: zoomed all the way in, the eight atoms of a box numbered.
  countatoms: 5000,
  // One in a hundred billion 1.5 s into the preview: the cube with its molecules, still smelled.
  faintsmell: 1500,
  // The town's roof just gone all green, 3.2 s into a preview that begins brown.
  patina: 3200,
  // The thick glass just cracked.
  crackedglass: 6200,
  // The cold drop, squeezed outside and pulled inside, its tail nicked and the break halfway through it.
  glasstear: 6700,
  // The lump of window glass at 900 °C, 7 s into the preview: a minute gone, half as high as it was, its foot spread.
  glassmaking: 7000,
  // The slender wedge under its push, 2 s into the preview: the arrow from above and the two to the sides.
  wedge: 2000,
  // The high ball on its way down, 2.6 s after the throw: the runner's looks fanned out behind him, he nearly there.
  outfielder: 1400,
  // The ball 1.7 s into the preview, at half its pace: coming down on the ring, a hundred throws' paths about its own.
  freethrow: 1700,
  // Four and a half minutes in, 10 s into the preview: the ladle has been poured, water settles on the skin in the air.
  sauna: 10000,
  // An hour in, 10 s into the preview: both pots at 90 °C, the open one under steam, its hob at 386 W, the other at 59.
  potlid: 10000,
  // Sweden rising 5 s into the preview: about 5000 years ago, the hill well out of the sea, its old shore high up.
  risingland: 5000,
  // A whole year 6 s into the preview: weeks with none, weeks with three and four.
  poissonrain: 6000,
  // The first mail whole on the balance, sorted out: the preview begins there and rests 2.6 s.
  spamfilter: 1000,
  // Ten times as fast as life: 6.5 s in, the inner minute is over, the press has fallen, and the real minute is just over too.
  oneminute: 6500,
  // The data at eight times those of 2012: the particle's bump stands far above the background's noise.
  databump: 5000,
  // The finger 1 s into the preview: the owner's own, most of its points found again.
  fingerprint: 1000,
  // The flush 0.3 s into the preview, which starts a second in: the siphon full, the bowl on its way down.
  flush: 300,
  // The car on glass 0.3 s into the preview, which starts with little air in the tyres: its patches at their largest.
  tyrepressure: 300,
  // The right gear 7 s into the preview: the third slope, 6 %, in 34/28.
  bicyclegears: 7000,
  // The front dial 0.6 s into the preview: the Moon past its first quarter, well apart from the Sun.
  antikythera: 600,
  // Four sols on, from sol 26: the office's shift has moved on from the rover's.
  marsday: 2000,
  // The wandering pole 0.3 s into the preview, which opens at the circle's widest: three years of its way.
  chandler: 300,
  // The bicycle's speedometer 4 s into the preview: braking, the display behind the true speed.
  bikecomputer: 4000,
  // The bird with the clock of home 3 s into the preview, which opens on the way: landed, its way along the shortest one.
  migrationbird: 3000,
  // The two boxes 1 s into the preview, which starts with much fresh water: the current thick still, its end near.
  oceancurrent: 1000,
  // The four-dimensional cube 0.6 s into the preview, which starts a little turned: near 38° A and B stand well apart.
  tesseract: 600,
  // The dish on the pot 0.3 s into the preview, which starts with the water nearly boiling.
  sunoven: 300,
  // The filmed screen 0.4 s into the preview: four dark stripes across the picture, one of them over the sun.
  rollingshutter: 400,
  // The sextant 5.2 s into the preview: the arm has come to rest and the Sun sits on the horizon.
  sextant: 5200,
  // The block of truncated octahedra 1.2 s into the preview: still wide open, its middle in sight.
  spacefill: 1200,
  // The star 2.2 s into the preview, which runs from 3000 to 40 000 K and back in 16 s: a little hotter than the Sun, the most lines.
  starspectrum: 2200,
  // The star 1.6 s into the preview, which runs from 2500 to 30 000 K and back in 16 s: a cool star, its curve rising towards red.
  starcolour: 1600,
  // The rope at the wall 1.7 s into the preview, which starts with the hump on its way: the dip coming back.
  ropewave: 1700,
  // The stadium 1.5 s into the preview, which starts 3 s after the group stood up: the wave in the bend, those behind it resting.
  stadiumwave: 1500,
  // The rod 3.3 s into the preview, grown to a little under half a wave: the current at its strongest.
  antenna: 3300,
  // The astronaut 2.3 s into the preview, ten times as fast: just after the second throw, which turns her towards the ship.
  spacethrow: 2300,
  // The chair timed over three swings: 5.9 s after it is let go both readings stand, for three seconds.
  weighinorbit: 7000,
  // The pellet's last tenth takes 0.8 s, then the heap stands whole for four seconds.
  uraniumpellet: 2300,
  // The fleas 4 s into the preview: half-way through the flights, the one with the spring near the top, the other just landed.
  fleajump: 4000,
  // The curve 5 s into the preview: 70 percent dark energy, and it runs through the points.
  expandingspace: 5000,
  // The vocal folds 2.5 s into the preview, slowed 200 times: the gap opens, narrower at the top, and the air pushes.
  vocalfolds: 2500,
  // The disc among giants 0.3 s into the preview, which starts with the small circles close by and the large ones further off.
  ebbinghaus: 300,
  // The warmed sheet 1.5 s into the preview, which starts with the writing half brown: dark writing, white paper.
  invisibleink: 1500,
  // The lens 2 s into the preview, which starts half-way through the sunny part: dark glasses, most molecules open.
  photochrom: 2000,
  // The park and the street 2 s into the preview, which starts at eight in the morning: midday, the Sun at its highest.
  smog: 2000,
  // The triangle after 9 s of jumping, some five thousand points: its lace is all there.
  chaosgame: 9000,
  // The chimney 3.2 s into the preview, which starts in the full swing: near its turning point, the wind's vortices behind it.
  chimneyspiral: 3200,
  // The cooling tower 2.5 s into the preview, the steam near 615 °C: the heat parts into two broad flows.
  coolingtower: 2500,
  // The shot 2.6 s into the preview, at half speed: over the net, down inside, a little after the bounce; the dashed one out.
  topspin: 2600,
  // The tidal power station 2 s into the preview, which starts over three hours after high water: all turbines at full power.
  tidalpower: 2000,
  // Hot and cold water 4.5 s into the preview, which starts an hour in: the hot one has its first ice, the cold one is still liquid.
  mpemba: 4500,
  // The ball 3 s into the preview, which starts half-way: seven eighths printed, its roof closing over the support.
  layerprint: 3000,
  // Ten moves on: a board with stones enough, and the shares over its columns.
  randomplayer: 17000,
  // The oil on the waves 5 s into the preview, which starts at 3 s: the oiled water nearly calm, the clean one as rough as before.
  oilwave: 5000,
  // The flask 11 s into the preview: cooled past its lowest level, 3 % frozen, the tube running over.
  fourdegrees: 11000,
  // The white roof at noon, 0.3 s into the preview, which starts there.
  coolroof: 300,
  // The straight and the fastest slide 2.4 s into the preview, at a quarter of the pace: one block down and off, one hardly gone.
  fastestslide: 2400,
  // The three kilowatt-hours all the way through, 1.5 s into the preview, which starts near the end.
  hydrogenstore: 1500,
  // The combination lock 8 s into the preview: the last of its four wheels right, the bolt sunk in.
  numberlock: 8000,
  // The magnet that shoots 2.8 s into the preview, ten times slowed: the first ball stuck, the last one away with 1.6 m/s.
  gaussgun: 2800,
  // The two cars 3.6 s into the preview, 25 times slowed: all three fronts folded, the one at the wall most.
  headon: 3600,
  // The hitch 3.5 s into the preview: the post grown so thick that it slips.
  knothold: 3500,
  // Some thousand families, both shares near their long run.
  firstgirl: 5000,
  // The crests before the wall and the arcs from its slit 1 s into the preview, which starts with a slit of a millimetre.
  heavywall: 1000,
  // The thermometer a little past the summit, where the preview starts, and still among the warmest rock.
  warmrock: 600,
  // The eight atoms 0.8 s into the preview, which starts with them close together: two bands and the gap between them.
  bandgap: 800,
  // The hundred-sheet books a second into the preview, still close together: the sheets fanned out, the pull at its highest.
  phonebooks: 1000,
  // The column at its full height from the preview's first moment to 2.5 s.
  ashcloud: 800,
  // The fifth drawer out and the chest over its edge, from the preview's first moment to 3 s.
  drawers: 1000,
  // Three threads on a head that rolls: the screw turned back, from the preview's first moment to 1 s; the drawing takes 0.7 s.
  screwthread: 850,
  // The pipe on the spanner and the bolt snapped, from the preview's first moment to 2 s; the drawing takes 0.7 s.
  boltstretch: 1000,
  // Three quarters up the tower, a second and a half into a preview that begins half way.
  stairclimb: 1500,
  // The steam's gram all given off and at rest, 2.4 s into a preview that begins near the end of the condensing.
  steamburn: 2400,
  // The word whole, the pen still at its end: 4.7 s into a preview that starts past the first letter.
  writingdoll: 4700,
  // The loaf near the end of its time, crusted and brown; the preview begins there.
  crust: 1500,
  // The honey 3 s into the preview, which starts with the coil already piled up.
  honeycoil: 3000,
  // The ship in its side wind: drums turned, wind and water on their way.
  flettner: 2600,
  // The discus 2.4 s into its flight against the wind, past the top, lift and drag drawn.
  discusthrow: 2400,
  // The best jump 1.5 s into the preview, four times slowed: hanging near the top, the 45 degrees with the speed held above him.
  longjump: 1500,
  // The telescope 3 s into its turn, pointing along 77 degrees across three arms.
  hydrogenline: 3000,
  // The can cut open 7 s into the preview, 28 s of spraying: below 0 °C, the frost on its walls, the jet already weaker.
  spraycan: 7000,
  // Two songs, the second an octave up, the two nearest lines drawn through them, 2.6 s into the preview.
  splittune: 2600,
  // The coil 1.6 s into the preview, over the silver franc: its waves drawn, the answer's curve high.
  metaldetector: 1600,
  // The door 2.4 s into the preview, run half as fast again: slammed shut, the one with the fitting oil still on its way.
  doorcloser: 2400,
  // The foam 5 s into the preview: whisked for the whole time, at rest, its highest lump standing on it.
  eggwhite: 5000,
  // The blood 2.5 s into the preview, 37 minutes after the drink: the sugar at its highest, the insulin close behind.
  sugarcurve: 2500,
  // The crock 3 s into the preview, on day 4.5: sour, the others crossed out, the late lactic bacteria still growing.
  sauerkraut: 3000,
  // The dough 3.4 s into the preview, 1.7 hours after kneading: more than three times its size, its wall just before the tear.
  dough: 3400,
  // The spy hole 2 s into the preview: the visitor 0.75 m beside the door, 51 degrees off, whole in the picture.
  doorviewer: 2000,
  // The trap 1.2 s into the preview: open, the first hair touched, the charge in the leaf.
  flytrap: 1200,
  // The telescope 6 s into the preview: the Andromeda galaxy, its light 2.5 million years old.
  lookback: 6000,
  // The island a second into the preview, which opens with five steps done: nine steps, the lens on its tip.
  kochisland: 1000,
  // The mug 6 s into the preview, some 20 s after pouring: every capsule molten, the whole picture to be seen.
  magicmug: 6000,
  // The cable car 3.6 s into the preview, just past the first pop: the tube open, the air on its way out.
  earpop: 3600,
  // The football, whole for the preview's first four seconds.
  eulersolid: 1200,
  // Measles in the town 4.6 s into the preview: round 6, 64 newly ill, 175 of 320 so far.
  herdimmunity: 4600,
  // The town and the meadow at midnight, 0.3 s into the preview, which starts there.
  warmcity: 300,
  // Both escalators full 2 s into the preview, 80 s after the crowds came.
  escalator: 2000,
  // The car on the slope 4.5 s into the preview: faster than the speed that fits, the load leaning outwards.
  bankedcurve: 4500,
  // The league 4 s into the preview: some years gone by, the ten best and the ten worst mostly on the left.
  smallvillages: 4000,
  // Friends of friends 3 s into the preview: the town, a person drawn and one of that person's friends.
  friendsfriends: 3000,
  // The chain 7.5 s into the preview: entry 2 forged, two blocks made anew, the crack before the fourth.
  blockchain: 7500,
  // The list asked for at once: both ends high, the measured points on it.
  wordlist: 1500,
  // The page's own question, before the preview turns to the next one.
  wordvectors: 1500,
  // The kite 3.5 s into the preview, which opens with the line being pulled in: 65° steep, its flight behind it.
  kitefly: 3500,
  // The shaft on its way round, the balls behind it.
  ballbearing: 4500,
  // The tube and the paper 5 s into the preview, 20 min in the water: the tube long full, the paper two thirds up and slowing.
  papertowel: 5000,
  // The clap 60 ms after its start: two thirds of the pickets have answered, the far ones' echoes on their way.
  picketfence: 3000,
  // Ball, cones and cylinder filled to two thirds and more.
  // The phone 2 s into the preview, 27 mm aside: just past the place where nothing arrives, the field drawn on both sides.
  wirelesscharge: 2000,
  archimedes: 1200,
  // The ball 1.5 s after the burst, almost at its widest.
  fireworks: 1500,
  // The group in the middle of its way 1.5 s into the preview, the marked crest at its highest.
  // Three blows done, the fourth on its way down.
  hammernail: 5500,
  // A hundred metres, 3.8 s in: the mouse left behind, the horse near the ground.
  mousefall: 3800,
  groupwave: 1500,
  // The moon a moment into the preview, which opens at the half moon.
  halfmoon: 300,
  // The tones on their way, at any moment: from 5 km the deep ones arrive, the high ones die on the way.
  distantthunder: 1500,
  // The cards a second into the preview, which opens with 37 found.
  binarycards: 1000,
  // The car on the hill 1.3 s into the preview, at its first dip well below the mark.
  autopilot: 1300,
  // The arm 1 s into the preview, the cup to the upper right, the other answer dashed beside it.
  robotarm: 1000,
  // The pump 0.3 s into the preview, which opens late in a stroke: the valve open, the air at its hottest.
  bicyclepump: 300,
  // The drop 1.6 s into the preview, half-way down the leaf: a clean track behind it, the grains on it.
  lotus: 1600,
  // Some hundred games, the answer's share near its long run.
  threeflips: 6500,
  // The block a good second into the preview: about half way over.
  turnedice: 1100,
  // The two cards still almost together, the second one's wait at its longest.
  twotasks: 600,
  // Some five units of time after the parting, each weather on its own wing (t = 14).
  butterflyeffect: 2000,
  // The granite's spectrum 5.5 s into the preview, its peaks standing.
  gammaspec: 5500,
  // The poll 1.5 s into the preview, which opens with sixteen of them: one more has come, two miss the true share.
  polling: 1500,
  // The houses 3 s into the preview, which opens in their twentieth year: about the twenty-eighth of thirty.
  hundredflood: 3000,
  // The stone 1.8 s into the preview, some 34 km down: round, about 177 mm wide, the river's gravel below it.
  riverstones: 1800,
  // The pair 0.7 s into the preview, she up to the right of the axis, clear of the two lines at the top.
  deathspiral: 700,
  // Both cars a third of their way along, the petrol's box a little smaller, 2 s into the preview.
  batterycar: 2000,
  // The whole set, 1.5 s into the preview: its first picture, worked out in full.
  mandelbrot: 1500,
  // The wound reel 4 s into the preview, which opens at minute 40: about minute 88, the middle layers glowing.
  cablereel: 4000,
  // The stem 2.6 s into the preview, four hours after it was laid down: upright, the one without a sense of its bend far past it.
  upwardstem: 2600,
  // The cow 0.6 s into the preview, which opens at hour 30: about hour 32, technetium in the column and in the flask.
  atommilk: 600,
  // The stream 1.5 s into the preview, its lower half in drops: it looks alike at every moment.
  tapbeads: 1500,
  // The spot of light 6 s into the preview: the screen is 10 m away and the triangle has become the eclipsed Sun.
  pinhole: 6000,
  // The ear a whole swing into the preview, which opens as it ends: the bones furthest from their rest.
  earbones: 1600,
  // The bulb as it starts, before the wire heats up.
  lumens: 300,
  // 14 kg, weighed with all four weights.
  fourweights: 500,
  // The nutcracker, still half open, the two forces to be compared.
  levers: 700,
  // The valve shut a moment ago, the piston at 43 per cent of its stroke: the dot on its way down the curve.
  steamlocomotive: 310,
  // Some letters typed, the last key and its lamp marked.
  enigma: 3200,
  // The juice at its sweetest, half-way through the loop of 8 s: the stem furthest out.
  hydrometer: 4000,
  // The load on its way to the wheel, 2 s into the preview: 28 cm behind the axle, the three arrows all to be seen.
  wheelbarrow: 2000,
  // The slat flung back a moment ago, at its loudest: five waves round it.
  bullroarer: 1200,
  // The preview begins with the whole corridor behind the two figures.
  corridor: 300,
  // The cracks are at the top, most pieces have six corners, and the preview holds the picture.
  basaltcolumns: 14000,
  // The preview begins with the bar lifted: the straight line and the one the eye expects, with the gap between them.
  brokenline: 300,
  // The preview's first meeting done: both photons drawn to their ends, their energy beside them.
  antimatter: 4700,
  // The first couple, A and B with an O hidden in each: children of all four groups; the next comes after three seconds.
  bloodtype: 1000,
  // The glider 3 s into the preview, two thirds of its way, between the paths of the plane without a clip and the one with too much.
  paperplane: 3000,
  // The twelfth of the twenty-one bends, each 0.6 s: the wire on its way, half of its life used up.
  paperclip: 7000,
  // The preview begins with the torn thread, its cloud drawn from the first moment.
  inkthread: 1500,
  // The five words of the start over the eight characters; the next word comes after a second.
  password: 600,
  dancingpair: 1700,
  // The first net: ten of a hundred fish wear a mark; the next net comes after 1.8 seconds.
  capturefish: 600,
  // The fourth wood at its best place, a second after its search ended: both curves go up and down together.
  treerings: 5000,
  // After 20 turns: the howl at the loudspeaker's limit, its neighbours fallen behind, the sound two thirds of the way.
  feedbackhowl: 6900,
  // The large disc, 6 s into the preview: the wide, slow stream for half the power.
  propeller: 6000,
  // The child riding near the middle, 6.8 s into the preview: the walk inwards done, the roundabout at its fastest.
  roundabout: 6800,
  // The hall 8.5 s into the preview, which opens as all go over to half the pace: the beat is there, the dots stand together.
  applause: 8500,
  // The jumper off Bennu 2.6 s into the preview, at 200 times the pace: six radii up, the whole small world under him.
  jumpoff: 2600,
  // The bubble 5 s into the preview, 78 s old: a black cap, white under it, the last bands of colour near the plate.
  bubblecolours: 5000,
  // The Moon 6.4 s into its run of 18: still turning, its bulges ahead, the marked place left of the middle.
  moonface: 6400,
  // The first hit done, 1.55 s in: the neutron and the hydrogen nucleus on their two ways.
  neutronbrake: 1550,
  // The board 0.13 s after the strike, at a twentieth of its pace: high up, nose still raised, the front foot pressing.
  ollie: 5600,
  // The first collision done, 2.7 s in: head-on, the fragments out on all sides.
  collider: 2700,
  // The gymnast 2.6 s into the preview, at half his pace: just past the bottom, bending, his trail behind him.
  giantswing: 2600,
  // The plate 3.7 s into the preview: too slow by now, staggering widely, just before it slides off.
  spinningplate: 3700,
  // The motorbike 0.9 s after the lip, at a quarter of its pace: the throttle opened, the nose held up over the slope.
  motojump: 3600,
  // The ball 0.55 s after the hand, at a quarter of its pace: close to the falling apple, both strokes long.
  fallingapple: 2200,
  // The chain 1.2 s into the preview, which opens in the gap: only the first balls swing, all the equal ones below do.
  silentchain: 1200,
  // The two points right at the start, 300 nm apart: two spots that still touch.
  microscopelimit: 300,
  // The jumper 2.6 s into the preview: halfway down, stretched over his skis, the whole path and P, K and L in sight.
  skijump: 2600,
  // The fire 0.8 s into the preview, which opens 2 m from it: the front at its hottest, the back cold.
  bonfire: 800,
  // The cyclone 3 s into the preview, which opens with its grains already whirling.
  dustcyclone: 3000,
  // The stands a moment into the preview, which opens where the pull is strongest: both lines at their most askew.
  plumbline: 300,
  // The marked ruler where it fits, the thirds drawn.
  rulercompass: 4000,
  // The glasses 4.2 s into the preview: the layer almost a quarter of a wave thick, the mirrored window faint.
  noglare: 4200,
  // The shock from the door handle 2.6 s into the preview, which starts three steps before the door: the spark jumps.
  doorhandle: 2600,
  // Horse and cart 3 s into the preview: gathering speed, 1000, 750 and 392 N on the three bodies.
  horsecart: 3000,
  // The crowd in a hurry a moment into the preview, which opens 8 s after it set off: wedged in a half-circle round the door.
  exitcrowd: 300,
  // The box 1.9 s into the preview: it sticks to the belt, which has carried it along until the spring is well stretched.
  creakingdoor: 1900,
  // The kidney 4.4 s into the preview, a day over: 180 litres filtered, the pipe back hardly narrower than the pipe in.
  kidney: 4400,
  // The voice a third of a second into the preview: the mark halfway through the phrase, every piece where it fits.
  speedyvoice: 300,
  // The light that never goes out 8.5 s into the preview: the year is over and its bars are full.
  standbypower: 8500,
  // The stick 0.8 s after the throw, on its way down: most of the mark's path drawn beside the ball's.
  baton: 3200,
  // The insect 1.15 s into the preview, at a twentieth of its pace: farthest out, the thread stretched by a fifth.
  spidersilk: 1150,
  // The slowest tone at half an hour a second, half a swing on: the globe squeezed at the quake, wide between.
  ringingearth: 900,
  // The car 3 s into the preview, at a tenth of its pace: the wedges in, the brake full on, 30 cm down.
  liftsafety: 3000,
  // Half a turn into the ride: the child and the grown-up out at the picture's sides, their chains leaning alike.
  // Both jets in the picture 0.7 s into the preview, which starts eight seconds in: the lower one with its line behind it, the upper with none.
  contrail: 700,
  // The candle 9 s into the preview: three quarters of its fuel gone, a third of the rocket left, half of its 9.7 km/s reached.
  rocketequation: 9000,
  // The leaf stands open and the drum has turned most of its half.
  revolvingdoor: 5000,
  // Every colour tested and green, the one hit, tested again: 2 s after the start, for 2.5 s.
  twentytests: 2800,
  // The triangles, three seconds after the nails.
  pegboard: 4500,
  // Half pace: after 7 s the wave has run up from below the ramp to 0.3 m from its place, the surfer on its face.
  riverwave: 7000,
  // The thirteenth round and the notebook of twelve steps: the preview begins there.
  rockpaper: 600,
  // The pieces arrive after 2.5 s and rest for two: the hole is there, in its thick outline.
  missingsquare: 3600,
  // All 300 tosses done after 6.8 s: the middle under a franc, the average off at the top; the preview holds them for four seconds.
  howmuchbet: 7800,
  // Pulled tight after 2.4 s and held until 5: bent on the map, straight on the globe.
  shortestflight: 3400,
  // The shell nearly gone and the balloon nearly full, 6 s into the preview: some fifty-four hours in vinegar.
  // The preview opens on the ruby and holds it for a moment before it turns towards the emerald.
  ruby: 700,
  vinegaregg: 6000,
  // READ fifteen cycles on, just before the mask, at eight cycles a second: the letters and the word at their height.
  wholewords: 1800,
  // The preview's start: the person 25 cm down in the snow, the hare on top of it, the soles just beginning to grow.
  snowshoe: 500,
  // Folded up after 2.5 s, the book on it from 3.2 s; held for 3 s more.
  corrugated: 4500,
  // The force from outside near its height: the crack inside, the ring around the load pulled apart, just before the egg breaks.
  eggstrength: 3000,
  // Both lives over after 7 s, the shrew's dashed line above the whale's end; the preview holds them for three.
  billionbeats: 7800,
  // The hundred million years over after 8 s, the stairs at their top; the preview holds them for three.
  impactodds: 8800,
  // A second into the way from sand to gravel: the dots half open, the animal still lighter than its ground.
  camouflage: 5000,
  // The jet at its end after 3.8 s: the gas out as a cloud, the cork 1.2 cm away; the preview holds it for 2.5 s.
  corkpop: 4600,
  // The preview runs from the start: after 3 s the bubbles have gone once down the slope, the near view is full of them.
  stoutbubbles: 3000,
  // Shaken twice as fast as on the page, the ground is soup to the water table after 8.1 s, the house leaning, the shaft out; held for 3 s.
  liquefaction: 8900,
  // The preview opens with the water on its way down; 1.2 s on, two thirds of it stand in the box below.
  pythagoras: 1200,
  // The preview opens on the Earth with its metre and the cat, and stays there for 2.2 s.
  ropeearth: 1000,
  // The preview opens half-way through the hour; after 4 s five sixths of the Perseids are in the sky, all drawn on backwards to the radiant.
  meteorradiant: 4000,
  // The mountain 5.5 s into its growth: past the limit, the rock under it red, its flanks moving apart.
  highestmountain: 5500,
  // The preview opens on the 8 beside the 7, thirty-two small squares in the large one, for 2.5 s.
  // Venus half a minute's third into her round: a wide crescent, the largest lit area just reached.
  venusphases: 8200,
  magnitude: 1000,
  // The wheel at its end speed from the start, one turn in four seconds; the gas's long arrow beside the light's short one.
  lightmill: 2500,
  // The pulse two thirds of its way, at some 4700 km: the amplifiers behind it in colour.
  glassfibre: 4300,
  // The slider half-way back: some knobs held on the left, both rows spread on the right.
  zipper: 3400,
  // The lamp some 8 degrees to the right after a second: most of the light leaves at the front, its colours apart.
  cutdiamond: 1000,
  // Some seven rounds in, the pace is 1 + rounds/4 a second: the cells are even already, and the land is still shown as a map.
  voronoi: 4000,
  // The flower closed, with all eight petals.
  spirograph: 4800,
  // The knob at 3.5, 35 clicks of an eighth of a second from its start: the beat of four as four dots, the cloud of chaos beside it.
  // The layer at 65 %, its water through and flowing after 6 s.
  percolate: 7000,
  perioddoubling: 4500,
  // The first notes played, the next pins on their way.
  musicbox: 2200,
  // Ten seconds of growing floor, then three at rest: today, the whole pattern and the ship.
  polereversal: 11500,
  // The water boiling under its ice, half of it frozen: the preview runs 30 seconds of the model a second.
  triplepoint: 7500,
  // The petals white and stiff, the stem half frozen, the bubbles still rising: the preview runs six seconds of the dip a second.
  liquidnitrogen: 2500,
  // A week of warm days, 11 s into the preview: a few large crystals where there were many small ones.
  icecream: 11000,
  // The bent wire just lowered into the warm water, its layers still leaning: they stand up a moment later.
  memorywire: 3000,
  // The slit goes from the bluish green towards red in the preview; after 1.5 s it stands on green, and green is all that lands on the wall.
  newtonprism: 1500,
  // The fifteenth of three rounds a second: a letter's change has reached half of all bits.
  hashing: 5000,
  // The first word, bouba, under it the spiky shape and the round one.
  boubakiki: 1500,
  // The model's look 3.8 s into the preview, five times slower than life: the eye has landed, the first step runs.
  eyejump: 3800,
  // Some 23 minutes out of the oven, of the 97 the preview shows in 9 s: the ring of the hottest place half-way to the middle.
  roast: 2200,
  // The face upright, a second after its turn of four: the eyes and the mouth turned over in it.
  upsidedownface: 6000,
  // Some half a turn on: the middle pointer is well ahead of the even one, the last shaft’s is on it.
  cardanjoint: 3000,
  // Both discs over the middle of their way, side by side, the lower one turned by nearly two turns.
  airhockeyspin: 4200,
  chairoplane: 2700,
  // The shot 0.9 s after it was fired, at a quarter of its pace: the crack is at the microphone, the gun's circle still on its way.
  gunshot: 3600,
  // Ten and a half minutes into the drive, of which the preview shows 50 s a second from the fifth on: the rover stands at the rock, which
  // has just come on the screen, and the stop has set off.
  delayedrover: 6800,
  // The tilt just turned about, 1.3 s into the flight, which the preview shows at a quarter of its pace: front propellers strong, back weak.
  drone: 5200,
  // The first dead end of the hard puzzle, 3.9 s into the preview, which rests there for 1.6 s: a cell framed in red.
  sudoku: 4700,
  // Some four seconds into the burning: the wheel at its top speed, the rockets' trails closed to a ring.
  firewheel: 2500,
  // Seven seconds after the break: the front some 130 m out, the dip 98 m back in the lake.
  dambreak: 7000,
  // The ball down, right below the gripper, with its half parabola behind it: the fall takes 4.4 s of the preview, the rest 1.5.
  movingtrain: 5000,
  // The coin 3.5 s into its run, which the preview shows at half its pace: the wide bend behind it, curled up already.
  leaningcoin: 7000,
  // The two discs half-way through their rubbing, the bar with some of each.
  spinup: 4500,
  // The first sniff begun, which the preview shows at a quarter of its pace: the cheeks blow, air comes in through the nose.
  didgeridoo: 6500,
  // The loop open, after it has grown to its size.
  trickroping: 12000,
  // The mug caught, the nut in its spiral round the pencil: 0.45 s into the run, which the preview shows at a tenth of its pace.
  loopingpendulum: 4500,
  // The spool swung round to the left, its near cup open to the viewer.
  diabolo: 3000,
  // The station 25 minutes into its turn, nose down by 30°, gravity at its strongest and the gyros half folded.
  spacegyros: 2500,
  // An A0 after its fourth cut, A1 to A4 named: a cut takes 1.2 s, and the scissors wait for the first half of it.
  papersize: 5100,
  // The square's network at its rest, 120° at both crossings: the film gets there within 6 s and the preview holds it for 1.5 s.
  shortestnet: 5000,
  // The carpet three quarters laid, at half its pace: the roll small and fast.
  carpet: 7600,
  // The mirrors 4.6 s into the preview, back at some 135 nm: the lower one hangs without its props, the waves wide.
  emptyforce: 4600,
  // Some 1200 hops, 12 s into a preview that begins with the 600th: marked lead stands on both sides of the border.
  atomhop: 12000,
  // The preview begins nine seconds into its search: by now the fifth atom of oganesson has just arrived.
  superheavy: 4700,
  // The drop just off the jet's tip, the crater all but shut.
  dropjet: 5600,
  // Some 220 million years in, 8 s into a preview that begins with 60: the jar nearly as full as today's.
  seasalt: 8000,
  // Just after the touch at walking pace: both wagons in the picture, the buffers' bar filled.
  shunting: 2600,
  // The tone's numbers 2 s into the preview, five steps in: the switches at 249 of 255, the cone well out.
  numbersound: 2100,
  // The thread runs onto its reel, 6 s into the preview: three quarters pulled, a quarter of the acid chloride left.
  nylonrope: 6000,
  // The ship round the Moon and on its way back, both close-ups filled.
  freereturn: 5200,
  // The small ball near its highest point, above the roof.
  stackedballs: 4300,
  // The lively ball caught on its way back, its block falling; the dead ball hangs, its block stands.
  deadball: 2500,
  // The coupling risen, the seven gaps where the magic numbers are.
  magicnuclei: 4500,
  // Both tracks drawn to their ends: the preview begins with the photon at the metal and rests on the whole picture.
  pairmaking: 3000,
  // The fish just pulled up, its bladder twice the right size.
  fishbladder: 900,
  // One whole stroke after the start, which the preview shows at a quarter of its pace: the oars in the air, the boat at its fastest.
  rowingboat: 7500,
  // The first of the two pushes made, the load farthest behind its trolley.
  craneload: 1200,
  // The car has long stood, the train is two thirds of its way.
  rollingtyre: 4000,
  // Twelve names drawn, two of them by their own guests: the preview draws for 5 s and rests.
  wrongpresent: 6500,
  // The head stopped, the beak at its deepest: there the preview rests from 5.7 to 7.2 s.
  woodpecker: 6400,
  hairraiser: 7000,
  // The squid 0.13 s into its first squeeze, at a quarter of its pace: the jet out, the ruler sliding past.
  squidjet: 520,
  // The string nobody plucks 5.6 s into the preview, whose loop of 6 s starts as the voice stops: 1.6 s into the next song.
  pianoanswers: 5600,
  shakerfeed: 3000,
  // The wash 13 s into the preview: dry, the jugs and the bars at their fullest.
  tumbledryer: 13000,
  // The step at its end, the skin's warmth at its deepest: the preview's second round.
  firewalk: 7500,
  // The hoop on its way home, 1.7 s into the throw, which the preview shows at half its pace.
  backspinhoop: 3400,
  // The light weight on its fourth swing, the heavy one low: 3.35 s into the run, at half its pace.
  swingingmasses: 6700,
  // The balls 1.5 s on their way at a quarter of their pace, the map painted: six seconds into the preview.
  magnetpendulum: 6000,
  // The first turn done, the scanner two thirds through its second, in the other half of the room.
  lidar: 6700,
  // The ripples at their fullest, two shakes after the preview's start.
  faradaywaves: 2000,
  // The shaft held for 5 s, 8 s into the preview: all twelve volts drive the current, the winding near 87 °C.
  stallcurrent: 8000,
  // The push on its way up, 363 kN after 1.2 s: the pier cracked and still standing.
  buttress: 1200,
  // The person as quarks and electrons, 785 g on the scales: the last of the four stages.
  protonmass: 8500,
  // At half pace, 1.45 s after the take-off: head down on the pole as it straightens, the bar over him.
  polevault: 3500,
  // The wave at the front wall, its push at the greatest.
  tanker: 1300,
  // Just after the current's peak at 50 Hz, 4.4 s into the preview: the middle nearly empty, the drilled bar at 96 %.
  hollowwire: 4400,
  // Twenty fins 5.6 s into the preview: the plate at 58 °C, the air running through forty plates' worth of surface.
  coolingfins: 5600,
  // The first rider on his way back beside the three others.
  slipstream: 4100,
  // The middle ball half-way up, the large one at the top, the small one at the foot.
  lavalamp: 1700,
  // Number 30's picture whole, as it rests after 8 s of drawing.
  eightrules: 8800,
  // The torch has gone out at 77 %, the clock goes on: 60 % left after 4.4 s.
  tiredbattery: 4400,
  // The steel ball on ice at −7 °C 3.4 s into the preview: nearly at rest, 18 mm on, the one on glass long still.
  slipperyice: 3400,
  // Both batteries empty after 7 s: the winter's car stands at 276 km, the summer's at 450.
  winterrange: 7600,
  // The street full, 28 cars and their gaps, as it rests after 8 s of filling.
  randomparking: 8800,
  // The night 6 s into the preview, at three o'clock of ten: the windows lit, nine blocks down and the tenth on its way.
  blocktower: 6000,
  // The bird's syllable half sung, 2.5 s of slow motion: both lines on their way, the labia open.
  birdduet: 2500,
  // The third round: half the country is dark and four lines are above their limit.
  blackout: 5500,
  // The stalk with drops six tenths up, a drop at its tip nearly full.
  chemgarden: 1500,
  // The cloud 6.6 s into the preview: the first flash has just gone, and its bolt still stands.
  cloudcharge: 6600,
  // The ball 5 s into the preview: pushed for three, it turns on by itself.
  granitefountain: 5000,
  // The third film: the red ball leaves at an angle.
  causality: 3800,
  // The nut 3.5 s into the preview, which starts at the twelfth shake: some 14 shakes on, well past the middle, 60 grains below it.
  brazilnut: 3500,
  // Six hours into the preview's run, eleven after its start: 34 bacteria, all alight.
  quorum: 6000,
  // The twentieth generation or so, after 3.5 s: some thirty of a hundred are males, three of them fathers.
  evensexes: 3500,
  // Eight in the morning after 3.5 s: the sun up over the valley, the village still under 280 m of fog.
  // The drop of methanol still fresh and green on the blue wing.
  morpho: 2000,
  valleyfog: 3500,
  // The leaf 1.5 s into its autumn: still green, 76 of 100 green photons kept.
  greenleaf: 1500,
  // The climb is over after 5.5 seconds: five grown clouds on one flat base.
  cloudform: 6000,
  // The best put, high in its flight.
  shotput: 1000,
  // The wheel 3 s into the preview, at 8.5 turns a second: a third of the light is left, some of it on its way both out and back.
  lightcogwheel: 3000,
  // Ten in the evening, eight hours into the preview: sitting still, one bulb lit, most of the day filled.
  candlepower: 8000,
  // The middle of the swing, where RANDU's planes are seen from their edge.
  badrandom: 6000,
};
/** JPEG at this quality: a card is 60–150 kB, under WhatsApp's limit for a
 *  large picture, which a PNG of the same card is not. */
const QUALITY = 85;

await withPreviewServer(
  PORTS.previews,
  process.argv.slice(2),
  async ({ cards, origin }) => {
    await mkdir(OUT, { recursive: true });
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({
        viewport: { width: 1200, height: 630 },
        colorScheme: "light",
        reducedMotion: "no-preference",
        locale: "de-CH",
      });
      page.on("pageerror", (error) =>
        console.error(`  page error: ${error.message}`),
      );
      for (const card of cards) {
        await page.goto(`${origin}/preview-card.html?card=${card}`);
        await page.waitForFunction(
          () => document.documentElement.dataset.loaded === "true",
          null,
          {
            timeout: 60_000,
          },
        );
        await page.waitForTimeout(SETTLE[card] ?? SETTLE_DEFAULT);
        await page.evaluate(() => window.holdStill());
        await page.waitForFunction(
          () => document.documentElement.dataset.held === "true",
        );
        const file = path.join(OUT, `${card}.jpg`);
        await page.screenshot({ path: file, type: "jpeg", quality: QUALITY });
        console.log(`${card} → ${path.relative(process.cwd(), file)}`);
      }
    } finally {
      await browser.close();
    }
  },
);
