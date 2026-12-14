"""Hands-on experiments, computed: the engine behind every exhibit's page.

Exhibits a visitor plays with — inspired by exhibits at the Swiss Science
Center Technorama in Winterthur — each modelled so that a page can let the
reader play the visitor and then show the computation behind what they felt.
Pure functions over floats and frozen dataclasses, the standard library only;
every number a page states is asserted in
``tests/unit/test_experiments.py``, and each model was checked independently
with SciPy before it was written (``docs/experiments.md``).

* :mod:`sphere` — a ball in a hanging sphere, pumped round the equator: a
  spherical pendulum under 5/7 of gravity, and a resonance that moves as the
  ball climbs.
* :mod:`coil` — a magnet car through a coil between two ramps: one curve,
  ``dΨ/dx``, is both the voltage it induces and the force it feels.
* :mod:`perspective` — a chair, a skewed chair and scattered rods that are one
  picture through a peephole: lines of sight, and the depth one eye cannot see.
* :mod:`platform` — a spinning platform a visitor stands on: ``L = I·ω`` kept,
  so pulling in spins faster — and the arms pay for the energy that gains.
* :mod:`race` — balls let go together on six tracks: the cycloid is the
  fastest (the brachistochrone) and, as a valley, the tautochrone.
* :mod:`pit` — the bowl the race's balls fly into past the finish, where they
  bounce, roll and knock into each other until all of them lie still.
* :mod:`elephant` — a light ball floating on a jet of air: held up where the
  widening jet's push equals its weight, and held in by the faster air on the
  side nearer the axis (Bernoulli), up to a tilt it can no longer hold.
* :mod:`smoke` — a press on a drum's skin and the ring of smoke it makes:
  the slug model's circulation, and a window between too turbulent and too
  slow for the room.
* :mod:`cannon` — balls stacked and dropped: Hertz contacts hand momentum up
  the stack in a few milliseconds, and the small ball on top leaves several
  times as fast as the stack arrived.
* :mod:`pendulum` — the block the swinging exhibits stand on: a plane
  pendulum exactly (Jacobi's elliptic functions) and stepped (Runge–Kutta),
  each the other's check.
* :mod:`coriolis` — the Coriolis carousel: a thrown puck goes straight and a
  rolled ball in a circle, seen from outside; both curve away for the riders.
* :mod:`cradle` — Newton's cradle with Hertz contacts: one in, one out, clean
  with a hair's gap between the balls and nearly so when they touch.
* :mod:`arch` — a stone arch stands while a thrust line fits in its stones;
  the hanging chain, upside down, is the shape where it fits best.
* :mod:`chladni` — the free square plate's modes by Ritz and Legendre: where
  a plate shaken at its middle stands still, the sand lies.
* :mod:`circuit` — the slow LC circuit: a capacitor discharged through a big
  coil swings like a damped spring, its current with the coil's inertia.
* :mod:`vessel` — the draining vessel: a tube of water empties through holes
  in its side ever more slowly, Torricelli's ``√(2gh)``, and its jets shorten.
* :mod:`plates` — metal plates fall slowly between magnets they are not
  drawn to: eddy currents brake them, and slots cut most of the brake away.
* :mod:`bounce` — a ball bouncing on a plate: infinitely many bounces, ever
  lower and quicker, add up to a finite time.
* :mod:`overhang` — identical blocks stacked over an edge reach beyond it as
  far as one likes: half the harmonic series, slowly.
* :mod:`balance_forks` — the balancing forks (the page ``forks``): two forks
  hooked into each other hang from a toothpick on a glass's rim, their common
  centre of mass ``Σ mᵢrᵢ/Σ mᵢ`` below the toothpick and at rest straight
  below the rim, a compound pendulum ``2π·√(I/(m·g·d))``; the toothpick burnt
  back to the rim moves that centre by some 35 µm.
* :mod:`wheels` — square wheels: a regular polygon rolls level over a road of
  catenary bumps cut as long as its sides, bobs on flat ground by as much as
  the bumps are high, and a triangle's corner sticks in the next bump.
* :mod:`rollers` — rollers of constant width: a board on Reuleaux triangles
  stays at their width while their centres go up and down; every such roller
  is ``π·w`` round (Barbier), and an oval that is not lifts the board.
* :mod:`slot` — the hyperbolic slot: a straight rod slanted on a turning axle
  sweeps a hyperboloid (Wren), and a pane through the axle meets it in a
  hyperbola, the middle of the slot it passes with room to spare at every
  turn; a circular arc through the same three points it would cut into.
* :mod:`oloid` — the oloid: the convex hull of two circles, each through the
  other's centre, rolls over its whole skin, laying segments of ``√3·r`` one
  after another, a ball's ``4π·r²`` in a round, its centre rising and falling
  by ``r(3/4 − √2/2)``; the two-circle roller, the circles ``√2·r`` apart,
  keeps it level. The development stepped by Runge–Kutta.
* :mod:`galton` — the Galton board: balls turned left or right at every pin
  pile up into a bell, the binomial distribution, from a seeded generator.
* :mod:`glass` — the singing glass: a wine glass's rim in its lowest bending
  mode, four nodes round it, sings at French's cylinder's ``f₀`` and lower with
  water, ``(f₀/f)² = 1 + (α/5)(ρ_l/ρ_g)(R/a)(h/H)⁴``, the water near the rim
  counting most.
* :mod:`whisper` — the whispering dishes: a paraboloid sends the sound from
  its focus out parallel and gathers it into the far one's; as waves, each dish
  gains ``e·(πD/λ)²``, Friis's ``G·G`` lifting a whisper far more than a hum,
  and a step aside from the focus aims the beam off; beside that ideal, a
  realistic estimate with a point's efficiency at each focus, the ear 2 cm off
  and the air's absorption by ISO 9613-1.
* :mod:`shepard` — the endless scale: Shepard tones, octaves under one fixed
  raised-cosine envelope, each step a semitone up; twelve steps give the first
  spectrum again, and its centre never leaves the peak by more than a few cents.
* :mod:`siren` — the siren: a disc's ring of ``N`` holes turning ``n`` times a
  second puffs ``f = N·n`` times a second, rings of 24, 30, 36 and 48 holes a
  major chord at any speed; the puffs' lines as hole and nozzle shape them, and
  Seebeck's ring of alternate gaps, whose lower octave's line is weak.
* :mod:`theremin` — the theremin: two tuned circuits near 285 kHz, ``1/(2π√(LC))``,
  the hand's capacitance added to one of them, Maxwell's series for a ball
  before a wall, so the difference of the two, the tone, rises from 103 Hz at
  80 cm to 3.86 kHz at 5 mm, nearly in proportion to the hand's capacitance.
* :mod:`needle` — Buffon's needle: needles dropped on lines cross one with the
  chance ``2l/(πd)``, so their count estimates π, ever closer as ``1/√N``.
* :mod:`brownian` — Brownian motion: droplets in water wander as a random
  walk, ``⟨x²⟩ = 2Dt`` with ``D = k_B·T/(6π·η·r)``, from a seeded generator.
* :mod:`decay` — decay with dice: a box of dice thrown again and again, the
  sixes taken out, falls as ``N₀·(5/6)ᵏ``, by half every ``ln 2/ln(6/5) = 3.80``
  throws, scattering binomially, from a seeded generator.
* :mod:`dice` — Efron's dice: four dice, each beaten by another in 24 of the
  36 pairs of faces, round a circle, so whoever picks second wins two games in
  three; two of each, added up, make no circle.
* :mod:`snake` — the dice snake (the Kruskal count): paths that step by the
  eyes through a row of dice end on the same die almost always, once met for
  good; the exact chance from the chain of their gaps, each step meeting with
  ``1/s``, a path landing on two dice in seven, from a seeded generator.
* :mod:`monty_hall` — the three doors (the page ``doors``, the Monty Hall
  problem): a host who knows opens a goat's door, so staying wins ``1/3`` and
  switching ``2/3``; with ``n`` doors and ``k`` opened, ``(n − 1)/(n·(n − 1 − k))``;
  a host who opens at random leaves a half each. Counted exactly, and games
  from a seeded generator.
* :mod:`film` — the soap film between two rings: drawn apart, its waist
  narrows, and past ``h/R ≈ 1.3255`` no catenoid fits and it snaps into discs.
* :mod:`diver` — a Cartesian diver: squeezed, its bubble shrinks and it sinks;
  it hovers at one depth only, and there unstably.
* :mod:`ship` — the ship that rights itself: tilted, its centre of buoyancy
  moves to the low side, and it comes back while the metacentre is above its
  centre of gravity, ``GM = KB + BM − KG``.
* :mod:`buckling` — the buckling ruler: straight under every load up to
  Euler's ``π²EI/(KL)²``, the smallest eigenvalue of the beam's equation, and
  bowed out at once past it, along Euler's elastica.
* :mod:`colour` — a spectrum as the eye sees it and a screen shows it: the
  light exhibits' one step from wavelengths to red, green and blue.
* :mod:`rainbow` — glass beads make a rainbow round the shadow of one's head,
  half the size of the sky's: the angle one reflection inside turns light by.
* :mod:`sky` — white light through a cloudy tube is blue from the side and
  orange at the end: Rayleigh's ``1/λ⁴``, the blue sky and the red sunset, and
  the ozone that keeps the sky overhead blue at sunset.
* :mod:`slits` — the double slit: two slits make stripes, and where they make
  it dark, one slit alone would light the wall.
* :mod:`cage` — the Faraday cage: nought inside a closed shell, and inside a
  cage of bars a weak field that halves as the bars double, relaxed on a grid.
* :mod:`beam` — the bent electron beam: between Helmholtz coils it curls into
  a circle ``r = √(2U/(e/m))/B``, once round in ``2π/((e/m)·B)`` at any speed,
  a helix with the gun turned; a bar magnet's two poles bend it, stepped by
  Runge–Kutta.
* :mod:`inductor` — current from the Earth's field: a coil turned at a crank
  gives ``N·A·B⊥·ω·sin ωt``, ``B⊥`` the field's part across the axle (the
  World Magnetic Model's at Winterthur), nothing with the axle along the
  field; a damped needle swings widest at its own rate.
* :mod:`polarizer` — the third polarising filter: two crossed filters are dark,
  and a third slanted between them lets an eighth of the lamp's light through.
* :mod:`jet` — the light in the water jet: a laser's light stays inside a jet
  of water round its bend, reflected wholly beyond the critical angle.
* :mod:`mirage` — the floating image: two parabolic mirrors, each vertex at
  the other's focus, bring a coin's light together again in the upper one's
  hole, as wide and turned round, and only while the rims lie on each other.
* :mod:`caustic` — the heart in the coffee cup: light reflected inside a ring
  touches a bright curve, the nephroid for sunlight with its point ``R/2``
  from the middle, the cardioid for a lamp on the rim with its point at ``R/3``.
* :mod:`kaleidoscope` — the mirror angle: two mirrors hinged ``α`` apart show
  the block between them at ``2kα ± θ`` round the hinge, the copies of it
  less than half a turn past a mirror: ``360°/α − 1`` where that is even,
  three at 90° and eleven at 30°, one more off the middle line where it is odd.
* :mod:`window` — the window to the sky: from under water the whole sky lies
  within ``arcsin(1/n)`` of the vertical, 97° across for water, ``d·tan θ_c``
  wide on the surface, squeezed and darkened towards its rim by Snell's law
  and Fresnel's formulas, red reaching a little further out than blue; beyond
  it the surface is a mirror.
* :mod:`euler_disk` — Euler's disk (the page ``disk``): a disc rolling on its
  edge whirrs at ``Ω² = 4g/(a·α)``, faster the flatter it lies; Moffatt's air
  in the wedge under it takes ``(3/2)·M·g·a·α`` away so that ``α³`` falls in a
  straight line, and it lies flat after ``t₀ = α₀³·M/(2π·μ·a)``, its whirr
  rising as ``(t₀ − t)^(−1/6)`` until it leaves the table ``τ`` before.
* :mod:`mozart_dice` — Mozart's dice game: sixteen throws of two dice pick
  sixteen of 176 bars, a 7 six times as often as a 2; counted from the notes,
  the table makes ``2·11¹⁴`` different waltzes, not ``11¹⁶``, and two sets of
  throws give the same one with the chance ``∏ Σ p²``.
* :mod:`swivel` — the chair and the wheel: a spinning wheel tilted on a swivel
  chair keeps ``L_z = I_c·Ω + I_w·ω·cos θ``, so the chair turns as the wheel's
  upright part falls, at ``2·I_w·ω/I_c`` with the wheel turned over; the hands
  give ``I_w·ω·θ̇`` turning the axle, and the bearing's friction makes the
  chair turn back a little when the wheel is brought back.
* :mod:`pi_digits` — your birthday in π (the page ``pi``): the first million
  decimals computed once a process by the Chudnovskys' series; a date as six
  digits stands among them with the chance ``1 − exp(−(N − k + 1)/10^k)``, 63 %,
  as eight 1 %, and a string that overlaps itself waits longer, ``Σ 10^L`` over
  its borders.
* :mod:`beats` — two tuning forks a little apart swell and fade together:
  ``|f₁ − f₂|`` beats a second, and a rider on a prong sets them.
* :mod:`strobe` — the stroboscope: a wheel of ``k`` spokes seen at the flashes
  turns ``(k·f − n·f_s)/k``, the alias of its picture, and stands still where
  ``k·f = n·f_s``, or creeps backwards just short of it.
* :mod:`pulfrich` — the Pulfrich pendulum: the eye behind a dark glass sees
  15 ms late per unit of its density, the bob ``v·Δt`` behind, and the lines
  of sight cross at ``D·b/(b ∓ Δx)``: an oval, clockwise from above with the
  glass on the left eye, deepest where the bob is fastest.
* :mod:`moire` — moiré: two sheets of lines, one turned by ``θ`` or of another
  spacing, show bands ``a₁a₂/√(a₁² + a₂² − 2a₁a₂·cos θ)`` apart, the beat of
  their lines, that move ``D/a₂`` times as far as the top sheet slides.
* :mod:`string` — the standing string: a cord on a vibrator stands still in
  one, two, three loops at ``fₙ = n/(2L)·√(T/μ)``, and only there.
* :mod:`rubens` — Rubens' flame tube: a pipe closed at both ends sounds at
  ``fₙ = n·c/(2L)``, and its flames, fed by ``⟨√(p_g + p)⟩``, stand lower
  where the pressure swings, until the swing is loud enough to turn them over.
* :mod:`slinky` — the falling slinky: let go at the top, its bottom hangs
  where it was until the closing turns reach it at ``√(m·ξ₁³/(3k))``, while
  its centre of mass falls with ``g`` from the start; a chain of 44 joints.
* :mod:`lasso` — the lasso chain: a loop run round a wheel at ``v`` pulls with
  ``λv²``, which bends it round any curve, so its shape stands while the chain
  flows through it, and a kink, its wave at ``√(T/λ) = v``, stands too; thrown,
  it keeps its shape in flight. 80 beads on springs, stepped by Runge–Kutta.
* :mod:`newton_cannon` — Newton's cannon (the page ``orbit``; the name
  ``orbit`` is the hanging sphere's here): a ball fired level from a mountain
  above the air lands ever farther, falls round the Earth at ``√(GM/r)`` and
  never comes back from ``√(2GM/r)``.
* :mod:`stirling` — the Stirling engine: Schmidt's isothermal loop, its area
  the work per turn at Carnot's efficiency, a flywheel that settles where that
  work pays for the friction, and runs backwards on ice.
* :mod:`unstir` — unstirring: ink in glycerine between two cylinders, drawn
  out by four turns of the inner one and back as a drop after four turns back,
  each ring turning by its own share of the turn (Couette's ``A·r + B/r``),
  blurred only by the ink's own wandering.
* :mod:`kelvin` — Kelvin's thunderstorm: two jets dripping through rings into
  cross-connected cans charge them as ``e^{αt}``, ``α = n·c/C``, until a spark
  jumps at air's 3 kV/mm, again every ``ln(V_b/V_r)/α``.
* :mod:`electrostatic_dance` — the electrostatic dance (the page ``dance``):
  beads between a rubbed plate and earthed copper take Maxwell's
  ``q = (2/3)·π³·ε₀·E·r²`` at each touch and shuttle ``2q`` a round trip, so
  the plate's field runs down; a bead leaves the copper from rest only above
  ``√(ρ·g·r/(3·(ζ(3) + 1/6)·ε₀))`` but keeps hopping below it, and the dance
  stops with charge left on the plate.
* :mod:`edge_mill` — the millstone in a circle (the page ``mill``): a wheel
  rolled round a track spins at ``ω = Ω·R/a``; turning its spin with the shaft
  takes ``L·Ω``, which only the track can give, so it presses ``I_s·Ω²/a`` more
  than it weighs, either way round, and the hinge holds the axle down as much.
* :mod:`leonardo_bridge` — Leonardo's bridge (the page ``leonardo``): equal
  sticks woven so each pair rests on two crossbars and carries one bend by
  ``tan(θ/2) = 4·d/ℓ`` at every crossbar, their thickness against their
  length; the forces that balance every stick with the least friction, the
  flat bridge's lever chain ``C = F·(n + 1)/4``, and the friction each contact
  needs against wood's.
* :mod:`plucked_string` — the plucked string (the page ``pluck``): its tone
  ``(1/2L)·√(T/μ)`` set by the fret, its sound by the pluck point, each
  harmonic's swing ``2h/(n²π²·β(1 − β))·sin(nπβ)``, nought where it has a node
  (Young); the string drawn exactly by d'Alembert's two running kinks.
* :mod:`ames_window` — the trapezoid window (the page ``trapezoid``): a window
  cut as a rectangle seen at a slant turns on a thread; one eye's picture is
  that of a rectangle turned ``β``, ``tan β = sin α/(cos α + D/D₀)``, so
  beyond ``D₀ = (w/2)·(h₁ + h₂)/(h₁ − h₂)`` it seems to swing through
  ``2·arcsin(D₀/D)`` and turn back where ``cos α = −D₀/D``.
* :mod:`moon_walk` — the moon walk (the page ``moon``): walking as an inverted
  pendulum, which ends at ``Fr = v²/(g·L) = 1``; people change to running at
  ``Fr* = 0.42·(g/g₀)^(−0.42)`` (Carr & McGee's fit to Kram et al.), so on the
  Moon at 1.14 m/s, under a usual Earth pace; a jump ``g₀/g`` times as high.
* :mod:`ames_room` — the distorted room (the page ``room``): a rectangular
  room with every point slid along its line of sight by ``λ = 1/(1 + a·x)``
  gives the same picture, its far corner ``ρ`` times as far as the near one;
  a person ``h`` tall there seems ``h/λ``, so two in the corners seem their
  true ratio times ``ρ``.
* :mod:`organ_pipes` — the organ pipes (the page ``pipes``): an open pipe's
  resonances ``n·c/(2L′)``, a stopped one's ``(2n − 1)·c/(4L′)``, ``L′`` the
  length with the end corrections at the top (``0.6133·r``) and the mouth
  (``0.6·d²/√(w·h)``); the jet ``√(2p/ρ)`` sounds the lowest resonance that
  puts a quarter to three quarters of its disturbance's wavelength on the
  cut-up, so the tone jumps as the bellows presses harder.
* :mod:`thermal_image` — the heat picture (the page ``thermal``): a heat
  camera counts the light of 8 to 14 µm, Planck's integral over the band, and
  shows the temperature a black body would need to send it; a surface sends
  ``ε·L(T) + (1 − ε)·L_U``, so polished steel at 60 °C shows nearly the room
  and the hand it mirrors, and white paint glows as black does.
* :mod:`bicycle` — the bicycle that steers itself: the benchmark's linearised
  Whipple bicycle, ``M·q'' + v·C₁·q' + (g·K₀ + v²·K₂)·q = 0`` for lean and
  steer; the quartic's roots against the speed, self-stable between the weave
  speed (4.29 m/s) and the capsize speed (6.02 m/s), never without the
  wheels' spin, and the two-mass-skate bicycle from 2.8 m/s on without it.
* :mod:`boiled_egg` — the breakfast egg (the page ``egg``): a ball of egg
  white held at the water's temperature, Williams's series for the heat
  running in, soft when the yolk's edge reaches 63 °C; the water boils cooler
  higher up (the standard atmosphere and Antoine's equation), so the same
  egg takes a quarter longer on the Jungfraujoch than in Zürich.
* :mod:`forest_fire` — the forest fire (the page ``forest``, site
  percolation): trees planted at random with the chance ``p``, a fire lit
  along the left edge; above ``p_c = 0.59274621`` on the square grid (``1/2``
  on the triangular one) a chain of trees crosses an endless forest. Each
  seeded forest's own crossing density by invasion from the edge, the
  S-curve of many, and small forests counted exactly.
* :mod:`blind_spot` — the blind spot (the page ``blindspot``): the optic
  disc's picture in the field of view, an ellipse 5.5° wide and 7.5° high,
  its middle 15.5° to the temple side and 1.5° below; a dot ``s`` beside the
  cross vanishes with the eye at ``s/tan 15.5°``, 3.6 times as far, whole
  from ``(s + r)/tan(θ₀ + c)`` to ``(s − r)/tan(θ₀ − c)``; the screen measured
  against a bank card (85.60 mm, ISO/IEC 7810).
* :mod:`crowd_guess` — how many in the jar (the page ``guess``, the wisdom of
  the crowd): guesses of a count spread log-normally about a lean,
  ``μ = 0.87·ln J + 0.68``, ``σ = 0.16·ln J − 0.30`` (Kao et al. 2018); the
  median of ``n`` scatters by ``σ·√(π/(2n))`` until the lean is left, 15 %
  low for the jar of 659; Galton's ox, 1207 lb against 1198. From a seeded
  generator.
* :mod:`lake_ice` — when the ice holds (the page ``ice``): ice on a lake
  grows by ``ρ_i·L·dh/dt = (T_F − T_A)/(h/k_i + R)``, the air's and the
  snow's resistance ``R`` on top of the ice's own; without it Stefan's
  ``h = √(2k_i·θ/(ρ_i·L))``, the square root of the degree-days, and
  Neumann's exact solution 1 % below at −10 °C; the rule of thumb ``C·√AFDD``
  beside it, and Gold's ``P = A·h²`` for what it carries. Closed forms.
* :mod:`water_hose` — the dancing hose (the page ``hose``): a hanging
  cantilevered pipe conveying water, ``η'''' + [u² − γ(1 − ξ)]η'' + 2√β·uη̇' +
  γη' + η̈ = 0``, eight of the cantilever's modes (Galerkin); the roots
  followed from the flowless hose, the first to cross into growth at ``u_cr``
  (14.04 for the page's garden hose, 95 L/min): it flutters.
* :mod:`ferrofluid` — the spikes in the ferrofluid (the Rosensweig
  instability): a ripple grows where the pull ``μ₀M²·r₀/(1 + r₀)`` outweighs
  gravity and surface tension, first past ``2√(ρgσ)`` at ``λ_c = 2π√(σ/(ρg))``,
  9.98 mm; a Langevin magnetisation puts the onset at 17.22 mT, 16.747 measured;
  the growth rate with viscosity from the deep layer's dispersion relation.
* :mod:`hollow_face` — the hollow face (the page ``mask``): from far off the
  hollow mask seen from ``θ`` gives the picture of the raised face seen from
  ``−θ``, ``u = x·cos θ + z·sin θ``, so read as raised it is turned by ``2θ``;
  from 2 m the true picture differs by 3.1′, a percent of the face's width;
  a lamp below the mask shades it as a lamp above the raised face.
* :mod:`sticker_album` — the sticker album (the page ``album``, the coupon
  collector): ``n·H_n`` single stickers fill an album of ``n``; packets of
  ``k`` different ones by the exact chain of the stickers collected, 963.16
  packets of five for 680 (Sardy & Velenik's alternating sum); friends who
  swap by the stickers' binomial copies, 311 packets each for ten. From a
  seeded generator.
* :mod:`billiards` — Coriolis at the billiard table: two smooth equal balls,
  the object ball taking ``v·cos φ`` along the centres, the cue ball keeping
  ``v·sin φ`` and its spin; the cloth's friction then bends the cue ball on a
  parabola until it rolls at ``(5/7)·v₀ + (2/7)·w₀``: 90° from the object
  ball without spin, 33.67° from its line rolling after a half-ball hit, at
  most 33.75°. Closed forms for each phase.
* :mod:`galileo_ramp` — Galileo's bells (the page ``ramp``): a ball rolling
  down a gentle slope at ``a = g·sin α/(1 + I/(m·r_c²))``, ``(5/7)·g·sin α`` on
  a flat track and less in a groove, covers ``½·a·t²``, so bells ring an even
  beat at ``L·(k/N)²``, their gaps as the odd numbers; pushed up from the foot,
  the same beat backwards. Closed forms.
* :mod:`warm_front` — the warm front (the page ``front``, a lock exchange):
  cold air runs under warm air at Benjamin's ``U = ½·√(g′H)``, ``g′ = g·ΔT/T̄``,
  41.9 km/h for 8 K in a channel 2 km deep; the air from the ground, lifted to
  the cold air's top, cools at ``g/c_p`` and condenses at the cloud base,
  ``(T − T_d)/(Γ_d − Γ_τ)``, 125.4 m per kelvin. Closed forms.
* :mod:`ball_launcher` — the ball launcher (the page ``launcher``): a ball
  rolling on two rims leaves at ``(v₁ + v₂)/2`` spinning at ``(v₁ − v₂)/(2r)``,
  its spin factor the rims' difference over their sum; in flight gravity, the
  drag and the Magnus force with Sawicki, Hubbard and Stronge's ``C_L(S)``,
  stepped by Runge–Kutta: it bends towards the slower wheel, 43 cm at 15 m
  from rims of 30 and 20 m/s, and meets Nathan's table after 55 ft.
* :mod:`compass_needles` — the compass needles (the page ``compass``): 197 or
  241 point dipoles on a square or triangular disc, every pair's field
  ``μ₀/(4π)·(3(m·r̂)r̂ − m)/r³`` with the Earth's and a hand magnet's turning
  them, ``I·θ̈ = m·(n̂ × B)·ẑ − γ·θ̇``, stepped by leapfrog without a sine;
  the endless lattices' lowest, −2.54944 ε (rows) and −2.75854 ε (parallel),
  summed 100 spacings out; on the disc all north takes over from the rows
  above 3.0 cm, from the triangular whirl above 2.7 cm.
* :mod:`cafe_wall` — the slanting mortar lines (the page ``tiles``, the café
  wall): the wall filtered by a difference of Gaussians, ``σ_c`` 2 % of a tile
  and 1.6 times that, exact per rectangle by error functions; the grey mortar
  falls into bright and dark pieces that lean, ``θ = 3π·Im(D̄·C)/(2w)²``: 1.09°
  for the page's wall, under a hundredth of that with black or white mortar,
  none for stripes or a chessboard, turned round beyond 5.7 % of a tile.
* :mod:`wind_chill` — the felt temperature (the page ``chill``): the index of
  2001, ``13.12 + 0.6215·T − 11.37·V^0.16 + 0.3965·T·V^0.16``, −13 °C for
  −5 °C and 30 km/h, and Environment Canada's bands of risk; behind it a face,
  18 cm of cylinder at 38 °C inside behind 0.091 m²·K/W of tissue, losing heat
  by convection (Churchill and Bernstein) and radiation, felt as the still
  air's temperature with the same loss: −18.7 °C, the shape and not the size.
* :mod:`coloured_shadows` — the coloured shadows (the page ``shadows``): the
  screen's red, green and blue primaries as three lamps, a flat hand or rod
  cast from each by ``L/(L − d)``, a lamp ``D`` across blurring each edge over
  ``D·d/(L − d)`` (a disc against the outline, exactly); the light that is
  left adds up (Grassmann): the yellow shadow keeps 93 % of the wall's
  brightness, and sRGB's curve shows half the light as 188 of 255.
* :mod:`leidenfrost` — the dancing drop: above the Leidenfrost point a drop
  floats on a film of its own vapour, ``e⁴ = 9μkΔT·r/(8ρ_v·L·ρ_w·g)``, and
  lives minutes; below it, touching, a second. One first-order equation for
  its radius, stepped by Runge–Kutta in ``r²``; its lifetime peaks at the point.
* :mod:`convection` — the convection cells: oil heated from below lies still
  until Rayleigh's number passes the lowest point of its neutral curve, 1708
  under a lid, an eigenvalue problem solved here, then breaks into rolls two
  depths wide whose amplitude settles at ``√ε``, a Landau equation's.
* :mod:`coffee` — milk now or later: Newton's law of cooling for a mug whose
  ``hA`` stays while the milk adds to its heat capacity, and Richmann's rule
  for the pour; milk now ends warmer, even milk as warm as the room, and only
  milk warming fast on the table can turn it. Closed forms throughout.
* :mod:`rocket` — the water rocket: Bernoulli's jet out of the neck, the air
  expanding as ``p·Vⁿ``, the air pulse after the water and the coast, each
  stepped by Runge–Kutta and cut where its phase ends; Tsiolkovsky's
  ``∫ u·dm/m`` as the push without gravity and drag; the best fill near 28 %
  at 4 bar, 38 % without the air pulse.
* :mod:`bell` — the water bell: a sheet of water off a disc, its momentum
  flux against the tension of its two surfaces, closed on the pipe by the pull
  round its ring (Taylor's balance), stepped by Runge–Kutta along its path;
  without gravity a catenary, and a flat sheet that ends at Taylor's radius.
* :mod:`reaction` — the pulsing reaction: the Oregonator, two equations
  stepped by implicit Euler, oscillates where the Jacobian at its resting
  state has a positive trace (``0.505 < f < 2.397`` at Field's numbers), every
  7.45 τ at ``f = 1``; a thin layer of it carries rings and spirals.
* :mod:`ring` — the jumping ring: a coil and a ring coupled through an iron
  core, two circuits stepped with the ring's flight; its current lags the
  coil's by more than a quarter period, so it is pushed up, and a slit ring
  is not pushed at all.
* :mod:`rijke` — the hot-air organ: a tube open at both ends sounds at
  ``c/(2L′)`` when a hot grid in its lower half feeds the swing faster than
  the losses take it, the drive ``∝ sin(2π(x + Δ)/L′)`` by Rayleigh's
  criterion: greatest near a quarter, none at the middle, damping above.
* :mod:`levitation` — a spinning top hovers over a ring magnet only in a
  window a few millimetres high and three per cent wide in weight.
* :mod:`gyroscope` — a spinning wheel on a string turns round it instead of
  falling; the suitcase that tips when turned.
* :mod:`resonance` — six rods on a trembling table: only the one in step
  swings, and it takes its time.
* :mod:`well` — the gravity well: a ball rolling round a funnel ``z = −k/r``
  keeps Kepler's third law on every circle and spirals into the hole.
* :mod:`foucault` — Foucault's pendulum in Winterthur: its plane turns 11.1°
  an hour against the floor, the Earth's turn about the local vertical.
* :mod:`harmonograph` — a pen on one pendulum and a board on another: the
  picture two damped swings draw, closed at a simple ratio, turning near one.
* :mod:`cone` — a double cone on rails that spread and rise: it rolls up them
  because its centre falls, and the exact contact says by how much.
* :mod:`parabola` — water in a spinning vessel: a paraboloid whose middle
  sinks as far as its rim rises, dry in the middle past a rate, a mirror whose
  focus the rate sets, and water that follows the vessel over Ekman's time.
* :mod:`coupled` — two pendulums and a spring: two modes, and a swing that
  wanders from one to the other at their beat, all of it only when they match.
* :mod:`peg` — Galileo's pendulum caught by a peg: the bob rises to the height
  it fell from, or swings over the peg, or its string goes slack.
* :mod:`maxwell` — Maxwell's wheel: a slow fall because nearly all its energy
  goes into its spin, a jerk at the bottom the strings' stretch sets, a climb
  nearly back.
* :mod:`metronomes` — metronomes on a board on two cans tick in step within a
  minute, pushed together by the board they push; on a held board, never.
* :mod:`chaos` — the double pendulum: two that start a thousandth of a degree
  apart part company, and the Lyapunov exponent measured Benettin's way.
* :mod:`kapitza` — Kapitza's pendulum: shaken fast enough, a rod stands upside
  down; Floquet's multipliers say from which drive on, Kapitza's bound nearly.
* :mod:`waterwheel` — Malkus's leaking waterwheel, which is Lorenz's equations:
  still, steady, or turning back and forth without ever repeating.
* :mod:`wave` — a row of pendulums tuned to swing ``N``, ``N + 1``, … times a
  cycle: waves, groups, and all together again — at the swing it was tuned for.

What it is not: a physics engine for games. Each model is the exhibit's, with
the assumptions its module states.
"""

from staunlabor.domain.experiments.ames_window import believed_path_deg as trapezoid_believed_path_deg
from staunlabor.domain.experiments.ames_window import mullions as trapezoid_mullions
from staunlabor.domain.experiments.arch import Arch as StoneArch
from staunlabor.domain.experiments.arch import Load as ArchLoad
from staunlabor.domain.experiments.arch import Shape as ArchShape
from staunlabor.domain.experiments.arch import thrust as arch_thrust
from staunlabor.domain.experiments.balance_forks import swing_rad as forks_swing_rad
from staunlabor.domain.experiments.beam import dipole_field_t as beam_dipole_field_t
from staunlabor.domain.experiments.beats import MODE_ROOT, Fork, Rider
from staunlabor.domain.experiments.beats import figures as beats_figures
from staunlabor.domain.experiments.beats import frequency_hz as fork_frequency_hz
from staunlabor.domain.experiments.beats import loudness as beats_loudness
from staunlabor.domain.experiments.beats import mode_shape as prong_mode_shape
from staunlabor.domain.experiments.beats import sound as beats_sound
from staunlabor.domain.experiments.bell import throw_z_m as bell_throw_z_m
from staunlabor.domain.experiments.bicycle import figures as bicycle_figures
from staunlabor.domain.experiments.bicycle import run as run_bicycle
from staunlabor.domain.experiments.bicycle import stable as bicycle_stable
from staunlabor.domain.experiments.blind_spot import mm_per_px as blindspot_mm_per_px
from staunlabor.domain.experiments.blind_spot import side as blindspot_side
from staunlabor.domain.experiments.bounce import EXHIBIT_HEIGHT_M, STEEL, TABLE_TENNIS, BouncingBall
from staunlabor.domain.experiments.bounce import bounces as ball_bounces
from staunlabor.domain.experiments.bounce import figures as bounce_figures
from staunlabor.domain.experiments.bounce import state as ball_state
from staunlabor.domain.experiments.brownian import normals as brownian_normals
from staunlabor.domain.experiments.brownian import relaxation_s as brownian_relaxation_s
from staunlabor.domain.experiments.brownian import spread_um as brownian_spread_um
from staunlabor.domain.experiments.cafe_wall import offset_path_deg as tiles_offset_path_deg
from staunlabor.domain.experiments.cafe_wall import tilt_path_deg as tiles_tilt_path_deg
from staunlabor.domain.experiments.cafe_wall import width_path_deg as tiles_width_path_deg
from staunlabor.domain.experiments.cafe_wall import zoom as tiles_zoom
from staunlabor.domain.experiments.cannon import Ball, BallStack
from staunlabor.domain.experiments.cannon import drop as cannon_drop
from staunlabor.domain.experiments.cannon import figures as cannon_figures
from staunlabor.domain.experiments.cannon import launch as cannon_launch
from staunlabor.domain.experiments.caustic import crossing as caustic_crossing
from staunlabor.domain.experiments.chaos import DoublePendulum, lyapunov
from staunlabor.domain.experiments.chaos import mode_rates as double_mode_rates
from staunlabor.domain.experiments.chaos import run as run_chaos
from staunlabor.domain.experiments.chladni import Plate as ChladniPlate
from staunlabor.domain.experiments.chladni import driven_modes as chladni_driven_modes
from staunlabor.domain.experiments.circuit import Circuit
from staunlabor.domain.experiments.circuit import energies as circuit_energies
from staunlabor.domain.experiments.circuit import figures as circuit_figures
from staunlabor.domain.experiments.circuit import state as circuit_state
from staunlabor.domain.experiments.coil import (
    METER_RANGE_A,
    Coil,
    CoilExhibit,
    Idle,
    Magnet,
    PressRule,
    Scripted,
    Track,
    coupling,
    figures,
    flux_linkage,
    timing_curve,
)
from staunlabor.domain.experiments.coil import analysis as coil_analysis
from staunlabor.domain.experiments.coil import run as run_coil
from staunlabor.domain.experiments.colour import WAVELENGTHS_NM
from staunlabor.domain.experiments.colour import lamp as colour_lamp
from staunlabor.domain.experiments.colour import matching as colour_matching
from staunlabor.domain.experiments.colour import on_screen as colour_on_screen
from staunlabor.domain.experiments.colour import seen as colour_seen
from staunlabor.domain.experiments.colour import tristimulus as colour_tristimulus
from staunlabor.domain.experiments.coloured_shadows import mixtures as shadows_mixtures
from staunlabor.domain.experiments.compass_needles import figures as compass_figures
from staunlabor.domain.experiments.compass_needles import run as run_compass
from staunlabor.domain.experiments.cone import (
    ConeExhibit,
    DoubleCone,
    Rails,
    axis_height_m,
    axis_slope,
    contact_factor,
    contact_radius_m,
    rail_height_m,
    roll,
    start_for,
    threshold_deg,
)
from staunlabor.domain.experiments.contact import flux_w_m2 as contact_flux_w_m2
from staunlabor.domain.experiments.contact import melted_share as contact_melted_share
from staunlabor.domain.experiments.convection import neutral_rayleigh as convection_neutral_rayleigh
from staunlabor.domain.experiments.convection import shape as convection_shape
from staunlabor.domain.experiments.coriolis import Body as ThrownBody
from staunlabor.domain.experiments.coriolis import Carousel, Throw, lead_deg, miss_deg, outside, turning
from staunlabor.domain.experiments.coriolis import leaves_s as coriolis_leaves_s
from staunlabor.domain.experiments.coupled import (
    Bob,
    CoupledPendulums,
    Start,
    beat_s,
    couplings,
    exchange_share,
    mode_rates,
)
from staunlabor.domain.experiments.coupled import swing as coupled_swing
from staunlabor.domain.experiments.cradle import Cradle, Pull
from staunlabor.domain.experiments.cradle import impact as cradle_impact
from staunlabor.domain.experiments.cradle import run as run_cradle
from staunlabor.domain.experiments.crowd_guess import band as guess_band
from staunlabor.domain.experiments.crowd_guess import beaten as guess_beaten
from staunlabor.domain.experiments.crowd_guess import within as guess_within
from staunlabor.domain.experiments.decay import continuous as decay_continuous
from staunlabor.domain.experiments.dice import average as dice_average
from staunlabor.domain.experiments.dice import standard_error as dice_standard_error
from staunlabor.domain.experiments.diver import Bottle, Diver
from staunlabor.domain.experiments.diver import bubble_m3 as diver_bubble_m3
from staunlabor.domain.experiments.diver import figures as diver_figures
from staunlabor.domain.experiments.diver import hover_depth_m as diver_hover_depth_m
from staunlabor.domain.experiments.diver import lift_n as diver_lift_n
from staunlabor.domain.experiments.diver import run as diver_run
from staunlabor.domain.experiments.diver import step as diver_step
from staunlabor.domain.experiments.doppler import mach as doppler_mach
from staunlabor.domain.experiments.doppler import pitch_hz as doppler_pitch_hz
from staunlabor.domain.experiments.doppler import window_s as doppler_window_s
from staunlabor.domain.experiments.electrostatic_dance import run as dance_run
from staunlabor.domain.experiments.elephant import Elephant, ElephantRun, FloatingBall, Jet
from staunlabor.domain.experiments.elephant import Move as ElephantMove
from staunlabor.domain.experiments.elephant import figures as elephant_figures
from staunlabor.domain.experiments.elephant import run as run_elephant
from staunlabor.domain.experiments.film import Rings as FilmRings
from staunlabor.domain.experiments.film import radius_at as film_radius_at
from staunlabor.domain.experiments.film import tears as film_tears
from staunlabor.domain.experiments.forest_fire import CHART_FORESTS as FOREST_CHART_FORESTS
from staunlabor.domain.experiments.forest_fire import CHART_SIZES as FOREST_CHART_SIZES
from staunlabor.domain.experiments.forest_fire import SWEEP_FORESTS as FOREST_SWEEP_FORESTS
from staunlabor.domain.experiments.forest_fire import SWEEP_SIZE as FOREST_SWEEP_SIZE
from staunlabor.domain.experiments.forest_fire import THRESHOLDS as FOREST_THRESHOLDS
from staunlabor.domain.experiments.forest_fire import spread as forest_spread
from staunlabor.domain.experiments.forest_fire import sweep as forest_sweep
from staunlabor.domain.experiments.foucault import (
    FoucaultPendulum,
    degrees_per_hour,
    full_turn_h,
    latitude_curve,
    plane_deg,
    vertical_rate,
)
from staunlabor.domain.experiments.foucault import period_s as foucault_period_s
from staunlabor.domain.experiments.foucault import position as foucault_position
from staunlabor.domain.experiments.galileo_ramp import bell_hz as ramp_bell_hz
from staunlabor.domain.experiments.galileo_ramp import equal_bells as ramp_equal_bells
from staunlabor.domain.experiments.galileo_ramp import ring_level as ramp_ring_level
from staunlabor.domain.experiments.galileo_ramp import speed_m_s as ramp_speed_m_s
from staunlabor.domain.experiments.galton import EXHIBIT_BALLS as GALTON_BALLS
from staunlabor.domain.experiments.galton import EXHIBIT_ROWS as GALTON_ROWS
from staunlabor.domain.experiments.galton import EXHIBIT_SEED as GALTON_SEED
from staunlabor.domain.experiments.galton import LEVEL as GALTON_LEVEL
from staunlabor.domain.experiments.glass import figures as glass_figures
from staunlabor.domain.experiments.glass import nodes_rad as glass_nodes_rad
from staunlabor.domain.experiments.gyroscope import Release as GyroRelease
from staunlabor.domain.experiments.gyroscope import Wheel as GyroWheel
from staunlabor.domain.experiments.gyroscope import nutation_rad_s as gyro_nutation
from staunlabor.domain.experiments.gyroscope import precession_rad_s as gyro_precession
from staunlabor.domain.experiments.gyroscope import run as run_gyroscope
from staunlabor.domain.experiments.gyroscope import suitcase_torque_n_m as gyro_suitcase_torque
from staunlabor.domain.experiments.harmonograph import Harmonograph, HarmonographPendulum, nearest_ratio
from staunlabor.domain.experiments.harmonograph import draw as harmonograph_draw
from staunlabor.domain.experiments.harmonograph import figures as harmonograph_figures
from staunlabor.domain.experiments.hollow_face import eye_points as mask_eye_points
from staunlabor.domain.experiments.hollow_face import gap_path_arcmin as mask_gap_path_arcmin
from staunlabor.domain.experiments.hollow_face import turn_path_deg as mask_turn_path_deg
from staunlabor.domain.experiments.inductor import flux_wb as inductor_flux_wb
from staunlabor.domain.experiments.inductor import total_t as inductor_total_t
from staunlabor.domain.experiments.jet import axis_normal as jet_axis_normal
from staunlabor.domain.experiments.jet import axis_y as jet_axis_y
from staunlabor.domain.experiments.kaleidoscope import extremes as kaleidoscope_extremes
from staunlabor.domain.experiments.kaleidoscope import whole_parts as kaleidoscope_whole_parts
from staunlabor.domain.experiments.kapitza import effective_potential as kapitza_effective_potential
from staunlabor.domain.experiments.kapitza import floquet_rate_top as kapitza_floquet_rate_top
from staunlabor.domain.experiments.kapitza import multipliers as kapitza_multipliers
from staunlabor.domain.experiments.kapitza import slow_rate_bottom as kapitza_slow_rate_bottom
from staunlabor.domain.experiments.kapitza import slow_rate_top as kapitza_slow_rate_top
from staunlabor.domain.experiments.kelvin import drops_power_w as kelvin_drops_power_w
from staunlabor.domain.experiments.kelvin import to_spark_s as kelvin_to_spark_s
from staunlabor.domain.experiments.lasso import drift_m_s as lasso_drift_m_s
from staunlabor.domain.experiments.leidenfrost import figures as leidenfrost_figures
from staunlabor.domain.experiments.levitation import Base as LevitationBase
from staunlabor.domain.experiments.levitation import Top as LevitationTop
from staunlabor.domain.experiments.levitation import hover as levitation_hover
from staunlabor.domain.experiments.maxwell import (
    MaxwellWheel,
    Shape,
    bounces,
    fall_acceleration,
    inertia_ratio,
    rotation_share,
    state_at,
)
from staunlabor.domain.experiments.maxwell import bounce as wheel_bounce
from staunlabor.domain.experiments.metronomes import Metronomes
from staunlabor.domain.experiments.metronomes import Start as MetronomeStart
from staunlabor.domain.experiments.metronomes import in_step_s as metronomes_in_step_s
from staunlabor.domain.experiments.metronomes import run as run_metronomes
from staunlabor.domain.experiments.moire import dark_bands_m as moire_dark_bands_m
from staunlabor.domain.experiments.monty_hall import game as doors_game
from staunlabor.domain.experiments.monty_hall import standard_error as doors_standard_error
from staunlabor.domain.experiments.moon_walk import energies_j_kg as moon_energies_j_kg
from staunlabor.domain.experiments.moon_walk import leg_push as moon_leg_push
from staunlabor.domain.experiments.moon_walk import stride as moon_stride
from staunlabor.domain.experiments.mozart_dice import hz as mozart_hz
from staunlabor.domain.experiments.mozart_dice import naive as mozart_naive
from staunlabor.domain.experiments.mozart_dice import notes as mozart_notes
from staunlabor.domain.experiments.mozart_dice import performance as mozart_performance
from staunlabor.domain.experiments.mozart_dice import waltz as mozart_waltz
from staunlabor.domain.experiments.mozart_dice import waltz_chance as mozart_waltz_chance
from staunlabor.domain.experiments.newton_cannon import angular_momentum_per_kg as orbit_angular_momentum_per_kg
from staunlabor.domain.experiments.newton_cannon import grazing_speed_m_s as orbit_grazing_speed_m_s
from staunlabor.domain.experiments.oloid import edges as oloid_edges
from staunlabor.domain.experiments.oloid import placed as oloid_placed
from staunlabor.domain.experiments.oloid import segment as oloid_segment
from staunlabor.domain.experiments.organ_pipes import cents as pipes_cents
from staunlabor.domain.experiments.organ_pipes import motion_share as pipes_motion_share
from staunlabor.domain.experiments.organ_pipes import normal_diameter_m as pipes_normal_diameter_m
from staunlabor.domain.experiments.organ_pipes import pressure_share as pipes_pressure_share
from staunlabor.domain.experiments.overhang import BLOCK_HEIGHT_M, BLOCK_LENGTH_M, EXHIBIT_BLOCKS
from staunlabor.domain.experiments.overhang import blocks_for as blocks_for_reach
from staunlabor.domain.experiments.overhang import even as even_stack
from staunlabor.domain.experiments.overhang import harmonic as harmonic_stack
from staunlabor.domain.experiments.overhang import holds as stack_holds
from staunlabor.domain.experiments.overhang import layers as stack_layers
from staunlabor.domain.experiments.overhang import overhang as stack_overhang
from staunlabor.domain.experiments.parabola import Vessel, dry_rate, height_at, spill_rate, spin_up_time_s, surface
from staunlabor.domain.experiments.parabola import spin as water_spin
from staunlabor.domain.experiments.peg import (
    Mode,
    PegPendulum,
    PegState,
    outcome,
    position,
    slack_height_m,
    start_height_m,
)
from staunlabor.domain.experiments.peg import run as run_peg
from staunlabor.domain.experiments.peg import step as peg_step
from staunlabor.domain.experiments.pendulum import (
    angle_deg,
    ellipk,
    jacobi,
    length_for,
    period_factor,
    period_s,
    small_period_s,
    swing,
)
from staunlabor.domain.experiments.perspective import (
    ACUITY_RAD,
    EYE,
    FigureKind,
    binocular_gap,
    exhibit,
    image,
    joints,
    slide,
    tolerance,
    widest_gap,
)
from staunlabor.domain.experiments.perspective import analysis as chair_analysis
from staunlabor.domain.experiments.pi_digits import dates_found as pi_dates_found
from staunlabor.domain.experiments.plates import EXHIBIT_PLATES, MagnetColumn, Plate
from staunlabor.domain.experiments.plates import figures as plate_figures
from staunlabor.domain.experiments.plates import motion as plate_motion
from staunlabor.domain.experiments.platform import Body, Move, Platform, Posture, inertia, spin
from staunlabor.domain.experiments.platform import figures as platform_figures
from staunlabor.domain.experiments.platform import run as run_platform
from staunlabor.domain.experiments.plucked_string import corners as pluck_corners
from staunlabor.domain.experiments.plucked_string import figures as pluck_figures
from staunlabor.domain.experiments.plucked_string import heard as pluck_heard
from staunlabor.domain.experiments.plucked_string import ring_down as pluck_ring_down
from staunlabor.domain.experiments.race import CurveKind, Race, RaceBall, cycloid_through
from staunlabor.domain.experiments.race import entries as race_entries
from staunlabor.domain.experiments.race import race as run_race
from staunlabor.domain.experiments.race import settle as settle_race
from staunlabor.domain.experiments.race import valley as race_valley
from staunlabor.domain.experiments.rainbow import GLASS as GLASS_BEAD
from staunlabor.domain.experiments.rainbow import WATER as WATER_DROP
from staunlabor.domain.experiments.rainbow import Bead, rainbow_angle, rainbow_impact
from staunlabor.domain.experiments.rainbow import exit_angle as rainbow_exit_angle
from staunlabor.domain.experiments.rainbow import figures as rainbow_figures
from staunlabor.domain.experiments.rainbow import index_at as rainbow_index_at
from staunlabor.domain.experiments.rainbow import profile as rainbow_profile
from staunlabor.domain.experiments.rainbow import ray_share as rainbow_ray_share
from staunlabor.domain.experiments.rainbow import ring as rainbow_ring
from staunlabor.domain.experiments.rainbow import trace as rainbow_trace
from staunlabor.domain.experiments.reaction import blue_share as reaction_blue_share
from staunlabor.domain.experiments.reaction import layer_poke as reaction_layer_poke
from staunlabor.domain.experiments.reaction import layer_start as reaction_layer_start
from staunlabor.domain.experiments.reaction import layer_step as reaction_layer_step
from staunlabor.domain.experiments.reaction import layer_wipe as reaction_layer_wipe
from staunlabor.domain.experiments.resonance import Rack as ResonanceRack
from staunlabor.domain.experiments.resonance import natural_hz as rod_hz
from staunlabor.domain.experiments.resonance import run as run_resonance
from staunlabor.domain.experiments.resonance import steady_m as rod_steady_m
from staunlabor.domain.experiments.rijke import figures as rijke_figures
from staunlabor.domain.experiments.rijke import motion_share as rijke_motion_share
from staunlabor.domain.experiments.rijke import pressure_share as rijke_pressure_share
from staunlabor.domain.experiments.rijke import swell as rijke_swell
from staunlabor.domain.experiments.ring import figures as ring_figures
from staunlabor.domain.experiments.shepard import direction as shepard_direction
from staunlabor.domain.experiments.shepard import figures as shepard_figures
from staunlabor.domain.experiments.shepard import nearest_step as shepard_nearest_step
from staunlabor.domain.experiments.siren import open_share as siren_open_share
from staunlabor.domain.experiments.sky import Tube as SkyTube
from staunlabor.domain.experiments.sky import air_mass as sky_air_mass
from staunlabor.domain.experiments.sky import brightness as sky_brightness
from staunlabor.domain.experiments.sky import end_light as sky_end_light
from staunlabor.domain.experiments.sky import figures as sky_figures
from staunlabor.domain.experiments.sky import hue as sky_hue
from staunlabor.domain.experiments.sky import ozone_air_mass as sky_ozone_air_mass
from staunlabor.domain.experiments.sky import ozone_depth as sky_ozone_depth
from staunlabor.domain.experiments.sky import ozone_light as sky_ozone_light
from staunlabor.domain.experiments.sky import scattered_down as sky_scattered_down
from staunlabor.domain.experiments.sky import scattering as sky_scattering
from staunlabor.domain.experiments.sky import side_at as sky_side_at
from staunlabor.domain.experiments.sky import side_light as sky_side_light
from staunlabor.domain.experiments.sky import sky_light as sky_overhead_light
from staunlabor.domain.experiments.sky import sun_light as sky_sun_light
from staunlabor.domain.experiments.slinky import hanging_centre_m as slinky_hanging_centre_m
from staunlabor.domain.experiments.slinky import hanging_length_m as slinky_hanging_length_m
from staunlabor.domain.experiments.slits import LASER_NM, Slits, laser_colour, laser_pattern, white_pattern
from staunlabor.domain.experiments.slits import bright_m as slits_bright_m
from staunlabor.domain.experiments.slits import dark_m as slits_dark_m
from staunlabor.domain.experiments.slits import figures as slits_figures
from staunlabor.domain.experiments.slits import intensity as slits_intensity
from staunlabor.domain.experiments.smoke import Drum, Push, Room, SmokeExhibit, Verdict, ring_from_push
from staunlabor.domain.experiments.smoke import figures as smoke_figures
from staunlabor.domain.experiments.smoke import flight as smoke_flight
from staunlabor.domain.experiments.snake import mean_step as snake_mean_step
from staunlabor.domain.experiments.sphere import BallKind, Drive, Sphere, lowest_orbit_hz, orbit, orbit_at, swing_hz
from staunlabor.domain.experiments.sphere import figures as sphere_figures
from staunlabor.domain.experiments.sphere import run as run_sphere
from staunlabor.domain.experiments.spring import tuned_radius_m as spring_tuned_radius_m
from staunlabor.domain.experiments.sticker_album import collect as album_collect
from staunlabor.domain.experiments.sticker_album import contents as album_contents
from staunlabor.domain.experiments.sticker_album import each as album_each
from staunlabor.domain.experiments.stirling import ideal_loop as stirling_ideal_loop
from staunlabor.domain.experiments.stirling import loop as stirling_loop
from staunlabor.domain.experiments.string import Cord as StringCord
from staunlabor.domain.experiments.string import figures as string_figures
from staunlabor.domain.experiments.string import half_waves as string_half_waves
from staunlabor.domain.experiments.string import strobe_m as string_strobe_m
from staunlabor.domain.experiments.thermal_image import spectral_radiance as thermal_spectral_radiance
from staunlabor.domain.experiments.unstir import cranked as unstir_cranked
from staunlabor.domain.experiments.vessel import DrainingVessel
from staunlabor.domain.experiments.vessel import jet_path as vessel_jet_path
from staunlabor.domain.experiments.vessel import level_exact as vessel_level_exact
from staunlabor.domain.experiments.warm_front import parcel_c as front_parcel_c
from staunlabor.domain.experiments.water_hose import LENGTH_MAX_M as HOSE_LENGTH_MAX_M
from staunlabor.domain.experiments.water_hose import LENGTH_MIN_M as HOSE_LENGTH_MIN_M
from staunlabor.domain.experiments.water_hose import figures as hose_figures
from staunlabor.domain.experiments.water_hose import loci as hose_loci
from staunlabor.domain.experiments.water_hose import run as run_hose
from staunlabor.domain.experiments.waterwheel import WaterWheel, WheelTurns, cup_level, hopf_rho, regime, steady_x
from staunlabor.domain.experiments.waterwheel import behaviour as waterwheel_behaviour
from staunlabor.domain.experiments.waterwheel import run as run_waterwheel
from staunlabor.domain.experiments.wave import PendulumWave, groups_at, lag_deg, lengths_m
from staunlabor.domain.experiments.wave import figures as wave_figures
from staunlabor.domain.experiments.well import Funnel
from staunlabor.domain.experiments.well import Launch as WellLaunch
from staunlabor.domain.experiments.well import circular_period_s as well_circular_period
from staunlabor.domain.experiments.well import circular_speed_m_s as well_circular_speed
from staunlabor.domain.experiments.well import energy_per_kg as well_energy
from staunlabor.domain.experiments.well import run as run_well
from staunlabor.domain.experiments.wheels import cut_m as wheels_cut_m
from staunlabor.domain.experiments.wheels import road_slope as wheels_road_slope
from staunlabor.domain.experiments.whisper import lift as whisper_lift
from staunlabor.domain.experiments.whisper import real_lift as whisper_real_lift
from staunlabor.domain.experiments.wind_chill import freeze_minutes as chill_freeze_minutes
from staunlabor.domain.experiments.window import through as window_through

__all__ = [
    "ACUITY_RAD",
    "BLOCK_HEIGHT_M",
    "BLOCK_LENGTH_M",
    "EXHIBIT_BLOCKS",
    "EXHIBIT_HEIGHT_M",
    "EXHIBIT_PLATES",
    "EYE",
    "FOREST_CHART_FORESTS",
    "FOREST_CHART_SIZES",
    "FOREST_SWEEP_FORESTS",
    "FOREST_SWEEP_SIZE",
    "FOREST_THRESHOLDS",
    "GALTON_BALLS",
    "GALTON_LEVEL",
    "GALTON_ROWS",
    "GALTON_SEED",
    "GLASS_BEAD",
    "HOSE_LENGTH_MAX_M",
    "HOSE_LENGTH_MIN_M",
    "LASER_NM",
    "METER_RANGE_A",
    "MODE_ROOT",
    "STEEL",
    "TABLE_TENNIS",
    "WATER_DROP",
    "WAVELENGTHS_NM",
    "ArchLoad",
    "ArchShape",
    "Ball",
    "BallKind",
    "BallStack",
    "Bead",
    "Bob",
    "Body",
    "Bottle",
    "BouncingBall",
    "Carousel",
    "ChladniPlate",
    "Circuit",
    "Coil",
    "CoilExhibit",
    "ConeExhibit",
    "CoupledPendulums",
    "Cradle",
    "CurveKind",
    "Diver",
    "DoubleCone",
    "DoublePendulum",
    "DrainingVessel",
    "Drive",
    "Drum",
    "Elephant",
    "ElephantMove",
    "ElephantRun",
    "FigureKind",
    "FilmRings",
    "FloatingBall",
    "Fork",
    "FoucaultPendulum",
    "Funnel",
    "GyroRelease",
    "GyroWheel",
    "Harmonograph",
    "HarmonographPendulum",
    "Idle",
    "Jet",
    "LevitationBase",
    "LevitationTop",
    "Magnet",
    "MagnetColumn",
    "MaxwellWheel",
    "MetronomeStart",
    "Metronomes",
    "Mode",
    "Move",
    "PegPendulum",
    "PegState",
    "PendulumWave",
    "Plate",
    "Platform",
    "Posture",
    "PressRule",
    "Pull",
    "Push",
    "Race",
    "RaceBall",
    "Rails",
    "ResonanceRack",
    "Rider",
    "Room",
    "Scripted",
    "Shape",
    "SkyTube",
    "Slits",
    "SmokeExhibit",
    "Sphere",
    "Start",
    "StoneArch",
    "StringCord",
    "Throw",
    "ThrownBody",
    "Track",
    "Verdict",
    "Vessel",
    "WaterWheel",
    "WellLaunch",
    "WheelTurns",
    "album_collect",
    "album_contents",
    "album_each",
    "angle_deg",
    "arch_thrust",
    "axis_height_m",
    "axis_slope",
    "ball_bounces",
    "ball_state",
    "beam_dipole_field_t",
    "beat_s",
    "beats_figures",
    "beats_loudness",
    "beats_sound",
    "bell_throw_z_m",
    "bicycle_figures",
    "bicycle_stable",
    "binocular_gap",
    "blindspot_mm_per_px",
    "blindspot_side",
    "blocks_for_reach",
    "bounce_figures",
    "bounces",
    "brownian_normals",
    "brownian_relaxation_s",
    "brownian_spread_um",
    "cannon_drop",
    "cannon_figures",
    "cannon_launch",
    "caustic_crossing",
    "chair_analysis",
    "chill_freeze_minutes",
    "chladni_driven_modes",
    "circuit_energies",
    "circuit_figures",
    "circuit_state",
    "coil_analysis",
    "colour_lamp",
    "colour_matching",
    "colour_on_screen",
    "colour_seen",
    "colour_tristimulus",
    "compass_figures",
    "contact_factor",
    "contact_flux_w_m2",
    "contact_melted_share",
    "contact_radius_m",
    "convection_neutral_rayleigh",
    "convection_shape",
    "coriolis_leaves_s",
    "coupled_swing",
    "coupling",
    "couplings",
    "cradle_impact",
    "cup_level",
    "cycloid_through",
    "dance_run",
    "decay_continuous",
    "degrees_per_hour",
    "dice_average",
    "dice_standard_error",
    "diver_bubble_m3",
    "diver_figures",
    "diver_hover_depth_m",
    "diver_lift_n",
    "diver_run",
    "diver_step",
    "doors_game",
    "doors_standard_error",
    "doppler_mach",
    "doppler_pitch_hz",
    "doppler_window_s",
    "double_mode_rates",
    "dry_rate",
    "elephant_figures",
    "ellipk",
    "even_stack",
    "exchange_share",
    "exhibit",
    "fall_acceleration",
    "figures",
    "film_radius_at",
    "film_tears",
    "flux_linkage",
    "forest_spread",
    "forest_sweep",
    "fork_frequency_hz",
    "forks_swing_rad",
    "foucault_period_s",
    "foucault_position",
    "front_parcel_c",
    "full_turn_h",
    "glass_figures",
    "glass_nodes_rad",
    "groups_at",
    "guess_band",
    "guess_beaten",
    "guess_within",
    "gyro_nutation",
    "gyro_precession",
    "gyro_suitcase_torque",
    "harmonic_stack",
    "harmonograph_draw",
    "harmonograph_figures",
    "height_at",
    "hopf_rho",
    "hose_figures",
    "hose_loci",
    "image",
    "inductor_flux_wb",
    "inductor_total_t",
    "inertia",
    "inertia_ratio",
    "jacobi",
    "jet_axis_normal",
    "jet_axis_y",
    "joints",
    "kaleidoscope_extremes",
    "kaleidoscope_whole_parts",
    "kapitza_effective_potential",
    "kapitza_floquet_rate_top",
    "kapitza_multipliers",
    "kapitza_slow_rate_bottom",
    "kapitza_slow_rate_top",
    "kelvin_drops_power_w",
    "kelvin_to_spark_s",
    "lag_deg",
    "laser_colour",
    "laser_pattern",
    "lasso_drift_m_s",
    "latitude_curve",
    "lead_deg",
    "leidenfrost_figures",
    "length_for",
    "lengths_m",
    "levitation_hover",
    "lowest_orbit_hz",
    "lyapunov",
    "mask_eye_points",
    "mask_gap_path_arcmin",
    "mask_turn_path_deg",
    "metronomes_in_step_s",
    "miss_deg",
    "mode_rates",
    "moire_dark_bands_m",
    "moon_energies_j_kg",
    "moon_leg_push",
    "moon_stride",
    "mozart_hz",
    "mozart_naive",
    "mozart_notes",
    "mozart_performance",
    "mozart_waltz",
    "mozart_waltz_chance",
    "nearest_ratio",
    "oloid_edges",
    "oloid_placed",
    "oloid_segment",
    "orbit",
    "orbit_angular_momentum_per_kg",
    "orbit_at",
    "orbit_grazing_speed_m_s",
    "outcome",
    "outside",
    "peg_step",
    "period_factor",
    "period_s",
    "pi_dates_found",
    "pipes_cents",
    "pipes_motion_share",
    "pipes_normal_diameter_m",
    "pipes_pressure_share",
    "plane_deg",
    "plate_figures",
    "plate_motion",
    "platform_figures",
    "pluck_corners",
    "pluck_figures",
    "pluck_heard",
    "pluck_ring_down",
    "position",
    "prong_mode_shape",
    "race_entries",
    "race_valley",
    "rail_height_m",
    "rainbow_angle",
    "rainbow_exit_angle",
    "rainbow_figures",
    "rainbow_impact",
    "rainbow_index_at",
    "rainbow_profile",
    "rainbow_ray_share",
    "rainbow_ring",
    "rainbow_trace",
    "ramp_bell_hz",
    "ramp_equal_bells",
    "ramp_ring_level",
    "ramp_speed_m_s",
    "reaction_blue_share",
    "reaction_layer_poke",
    "reaction_layer_start",
    "reaction_layer_step",
    "reaction_layer_wipe",
    "regime",
    "rijke_figures",
    "rijke_motion_share",
    "rijke_pressure_share",
    "rijke_swell",
    "ring_figures",
    "ring_from_push",
    "rod_hz",
    "rod_steady_m",
    "roll",
    "rotation_share",
    "run_bicycle",
    "run_chaos",
    "run_coil",
    "run_compass",
    "run_cradle",
    "run_elephant",
    "run_gyroscope",
    "run_hose",
    "run_metronomes",
    "run_peg",
    "run_platform",
    "run_race",
    "run_resonance",
    "run_sphere",
    "run_waterwheel",
    "run_well",
    "settle_race",
    "shadows_mixtures",
    "shepard_direction",
    "shepard_figures",
    "shepard_nearest_step",
    "siren_open_share",
    "sky_air_mass",
    "sky_brightness",
    "sky_end_light",
    "sky_figures",
    "sky_hue",
    "sky_overhead_light",
    "sky_ozone_air_mass",
    "sky_ozone_depth",
    "sky_ozone_light",
    "sky_scattered_down",
    "sky_scattering",
    "sky_side_at",
    "sky_side_light",
    "sky_sun_light",
    "slack_height_m",
    "slide",
    "slinky_hanging_centre_m",
    "slinky_hanging_length_m",
    "slits_bright_m",
    "slits_dark_m",
    "slits_figures",
    "slits_intensity",
    "small_period_s",
    "smoke_figures",
    "smoke_flight",
    "snake_mean_step",
    "sphere_figures",
    "spill_rate",
    "spin",
    "spin_up_time_s",
    "spring_tuned_radius_m",
    "stack_holds",
    "stack_layers",
    "stack_overhang",
    "start_for",
    "start_height_m",
    "state_at",
    "steady_x",
    "stirling_ideal_loop",
    "stirling_loop",
    "string_figures",
    "string_half_waves",
    "string_strobe_m",
    "surface",
    "swing",
    "swing_hz",
    "thermal_spectral_radiance",
    "threshold_deg",
    "tiles_offset_path_deg",
    "tiles_tilt_path_deg",
    "tiles_width_path_deg",
    "tiles_zoom",
    "timing_curve",
    "tolerance",
    "trapezoid_believed_path_deg",
    "trapezoid_mullions",
    "turning",
    "unstir_cranked",
    "vertical_rate",
    "vessel_jet_path",
    "vessel_level_exact",
    "water_spin",
    "waterwheel_behaviour",
    "wave_figures",
    "well_circular_period",
    "well_circular_speed",
    "well_energy",
    "wheel_bounce",
    "wheels_cut_m",
    "wheels_road_slope",
    "whisper_lift",
    "whisper_real_lift",
    "white_pattern",
    "widest_gap",
    "window_through",
]
