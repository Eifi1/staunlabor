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
* :mod:`random_walk` — the random walk (the page ``wander``, Pólya 1921): a
  walker stepping at random on a line, a street grid or a lattice in space
  comes home for certain in the first two and with the chance 0.3405 in space;
  the chances to be home and to have come home by each step exact (the
  renewal equation), the distance √N, seeded walkers and crowds to watch.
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
* :mod:`drum_membrane` — the vibrating drumhead (the page ``drum``): the
  ideal membrane's modes ``J_m(j_mn·r/a)·cos(mφ)`` at ``f_mn = j_mn·c/(2πa)``,
  ``c = √(T/σ)``, Bessel's function by its series and its zeros by halving,
  the tones ``1 : 1.593 : 2.136 : 2.295 …`` and no whole multiples; a lamp at
  ``f_s`` shows a swing at ``|f − n·f_s|``, still where ``f`` is a multiple of
  it; a strike gives each mode ``J_m(j_mn·ρ₀)/(N_mn·j_mn)``.
* :mod:`cart_pole` — the inverted pendulum (the page ``cartpole``): one, two
  or three links on a driven cart, Lagrange's equations; a discrete LQR at the
  controller's rate that plans for its latency (``cart_pole_control``), a
  swing-up by energy for one link and along a stored path held by a
  time-varying LQR for two and three (``cart_pole_swing``, ``cart_pole_paths``),
  the loop and the verdict against a nudge (``cart_pole_run``).
* :mod:`tea_leaves` — the tea leaves in the cup (the page ``teacup``, Einstein
  1926): the floor's layer in the linear (Ekman) approximation, ``δ = √(ν/Ω)``,
  its spiral 45° inwards at the floor; stirred water slowing as ``ω₀/(1 +
  t/2τ)²`` (Davidson & Pothérat), a spun cup's water catching up as
  ``1 − e^(−t/τ)`` (Greenspan & Howard), ``τ = H/√(ν·Ω)``; flakes sliding with
  the water at their middle, slower by their friction, stepped by Runge–Kutta.
* :mod:`cloud_chamber` — the cloud chamber (the page ``cloud``): the lid's
  and the plate's temperatures and the vapour's pressure straight between
  them, isopropanol's saturation by Antoine's curve through the CRC's three
  points, supersaturated four times a fifth of the way up; muons a Poisson
  stream of one a square centimetre a minute, ``cos²θ`` from the zenith,
  alphas from radon by Geiger's rule; the muon's descent from 15 km, losing
  evenly, ``τ' = L·(arcosh γ₀ − arcosh γ₁)/((γ₀ − γ₁)·c)``.
* :mod:`rattleback` — the rattleback (Walker 1895, Garcia & Hubbard 1988): a
  rigid body with a paraboloid bottom, its curvatures skewed by ``ξ`` against
  its axes of inertia, rolling without slipping or losses, ``(u, ω)`` stepped
  by Runge–Kutta (Kondo & Nakanishi 2017); its pitching and rolling modes, the
  torque coefficients ``K_p``, ``K_r`` with ``K_p/K_r = ω_p²/ω_r²``, and
  Garcia & Hubbard's spin falling as a hyperbolic tangent to the reversal.
* :mod:`taylor_couette` — vortices in the gap (the page ``couette``, Taylor
  1923): Couette's ``v = A·r + B/r`` between two turning cylinders, Rayleigh's
  ``Φ = 4·A·Ω ≥ 0`` (stable for ``μ ≥ η²``); the onset of the rings, the least
  inner Reynolds number over the wavenumber at which the linearised equations
  have a steady ring, by Runge–Kutta shooting across the gap and Brent's search:
  94.73 for ``η = 0.8``, each ring ``π·d/k_c`` tall.
* :mod:`penrose` — kites and darts (the page ``penrose``, Penrose's tiling):
  the sun or the star cut into smaller kites and darts by the Robinson
  triangles' substitution, ``M = [[2, 1], [1, 1]]``, ``Mⁿ`` Fibonacci's
  numbers, the kites per dart tending to ``φ`` (890 : 550 after five cuts of
  the sun); every inner vertex one of seven figures; exact points in
  ``Z[ζ]``, ``ζ = e^(iπ/5)``.
* :mod:`laser_conics` — conic sections of light (the page ``conics``): a beam
  circling on a cone of half-angle ``α`` meets a screen at ``β`` to the axis
  in a circle, an ellipse, a parabola (``β = α``) or a hyperbola's branch,
  ``ε = cos β/cos α``, ``p = D·sin β·tan α``; Dandelin's spheres at
  ``z = D·sin β/(sin β ± sin α)`` give the foci and the directrices. Closed
  forms.
* :mod:`vowel_tubes` — the talking tubes (the page ``vowels``): a tube of
  sections, reed closed, open end loaded by Levine and Schwinger's ``0.6133·r``
  plug of air, each section the lossless two-port ``[[cos kl, j·sin kl/A],
  [j·A·sin kl, cos kl]]``; its formants where the reed's volume velocity over
  the lips' is naught, by a scan and halving: ``(2n − 1)·c/(4L)`` for a straight
  tube, 490, 1471, 2452 Hz at 17.5 cm; Arai's plate tubes and Story's MRI tract
  for a, e, i, o, u; Klatt's source, resonances and radiation for the sound.
* :mod:`tuning_fork` — the tuning fork's pure tone (the page ``tuningfork``):
  each tine a clamped-free beam, ``cosh βL·cos βL + 1 = 0``, its modes at 1,
  6.267 and 17.547 times the fundamental; a blow at ``ξ₀`` with a half sine of
  force ``T`` long gives each the energy ``(φ_n(ξ₀)·S(f_n·T))²``; every mode the
  same ``Q`` = 1000, ``τ = Q/(π·f)``; the sound around it Russell's linear
  quadrupole, quiet at 54.7° close by and across the tines far off.
* :mod:`xylophone` — the sounding bars (the page ``xylophone``): a bar free at
  both ends, ``cosh βL·cos βL − 1 = 0``, its modes at 1, 2.7565 and 5.4039 times
  the fundamental, the pitch with ``t/L²`` (an octave up at ``L/√2``); a
  parabolic undercut across the middle, the bar crossed piece by piece with
  Krylov's functions, the modes where the far end is free, Newton's steps to
  the cuts for 1 : 3 : 6 and 1 : 4 : 9; a blow's energy ``φ_n(ξ₀)²``, the decay
  ``e^(−δ·f·t)``; a ball rolling down the run at ``v = √(10/7·g·h)``.
* :mod:`diamagnetic_levitation` — floating over graphite (the page
  ``graphite``, Simon, Heflinger & Geim 2001): a magnet cube under a ring
  magnet, its energy ``−M·B + m·g·z``, the ring's field on its axis as two
  surface currents; the graphite floor an image dipole ``χ/2`` as strong, its
  push ``3μ₀M²|χ|/(4π(2a)⁴)``; the cube lies, floats or sticks, and the window
  of the ring's heights where it floats, from lifting off to the fold where the
  floor's stiffness no longer beats the ring's ``M·B″`` (Earnshaw).
* :mod:`vortex_street` — the vortex street (the page ``vortex``): a rod in a
  stream at ``Re = U·D/ν``; the stream closed behind it below 6.29, two eddies
  standing there to 47, their length on a line through 2.28 rod widths at 40;
  from 47 on vortices leave by turns at ``f = St·U/D``, Roshko's
  ``St = 0.212·(1 − 21.2/Re)`` and ``0.212·(1 − 12.7/Re)`` (1954); Kármán's
  rows ``0.281·λ`` apart, passing at 0.81 of the stream (Kim & Wu), each vortex
  turning with ``Γ = 2√2·λ·(1 − c)·U``.
* :mod:`caesar_cipher` — Caesar's shift, cracked (the page ``caesar``): a
  text folded to 26 letters and moved ``(x + k) mod 26``; each of the 26
  shifts tried back by Pearson's ``χ²`` against the language's letter shares
  (Beutelspacher's German, Lewand's English, three more), the least wins;
  random texts drawn letter by letter by Mulberry32, each cracked after every
  letter: a German one nine times in ten from about 14 letters.
* :mod:`magdeburg` — the Magdeburg hemispheres (Guericke 1672): the air
  presses the halves together with ``(p₀ − p)·π·r²``, the seal's circle; a
  piston pump with a dead space leaves ``p_n = p* + (p₀ − p*)·q^n``,
  ``q = V/(V + v + d)``, ``p* = p₀·d/(v + d)`` (Boyle's law stroke by stroke);
  the air outside by the standard atmosphere's barometric formula; horses at
  Watt's 180 lbf, one team's pull on the rope: 50 cm emptied to a tenth after
  79 strokes, 17.9 kN, 23 horses.
* :mod:`air_cushion` — floating on air (the page ``hover``): a disc on a
  table blowing through its holes floats where ``m·g/A`` is below the table's
  pressure (Leishman's plenum); the holes' orifice flow in, out under the rim
  through the film's plane Poiseuille flow and Bernoulli's speed at the rim,
  ``m·g/A = ρV²/2 + 3μqR²/(2h³)``, solved for ``h`` by halving; the glide
  braked by the film's Couette shear ``μ·A·v/h`` and the air in front,
  ``m·dv/dt = −k·v − c·v²`` in closed form; on the bare table ``v²/(2μ_k·g)``:
  the 6 cm puck floats 0.22 mm high and glides 47.5 m from 1 m/s, against 17 cm.
* :mod:`pedal_generator` — power from the legs (the page ``pedal``): a rider's
  power at the pedals (75 W a shift, 100 W and 440 W an hour, Wikipedia's
  "Human power") through a drive of 95 % into a permanent-magnet generator
  (:mod:`dc_machine`, ``E = k·ω``, ``τ = k·I + τ_f``) and its loads in
  parallel, a cup's heater and two 12 V lamps; the cup by Newton's cooling
  with a heater, ``T_R + P/hA`` approached with ``τ = mc/hA``: 2.5 dl boil after
  24.7 minutes at 100 W; the food at a quarter, the socket at ElCom's 26.5 Rp.
* :mod:`dc_machine` — a permanent-magnet DC machine, shared: its constant
  ``k`` (volts per rad/s, newton-metres per ampere), its winding's resistance,
  its friction; as a generator on a resistance ``I = k·ω/(R + R_L)``, and the
  speed that takes a given shaft power; as a motor ``I = (V − k·ω)/R``, its
  terminals' ``V = k·ω + I·R`` and its shaft's ``k·I − τ_f``.
* :mod:`solar_cell` — solar cells in a row (the page ``solar``): four silicon
  cells in series on a small motor (:mod:`dc_machine`), each the single-diode
  model with PVEducation's commercial cell per cm², solved both ways with
  Lambert's W; the row's voltages added at one current, a covered cell driven
  backwards, a bypass diode capping it at −0.4 V; the motor's line
  ``V = k·ω + I·R`` with ``k·I − τ_f = b·ω`` crossing the row's curve, halved:
  the lamp at 30 cm turns it at 1301 rpm, one cell half covered 530 rpm, nine
  tenths covered not at all, with bypass diodes 1152 rpm.
* :mod:`tablecloth` — the tablecloth trick: a cloth pulled from under a dish
  at a steady speed ``v``; kinetic friction speeds the dish up at ``μ_D·g``
  until the cloth's far edge passes, ``v·t − ½·μ_D·g·t² = L``, then the bare
  table brakes it at ``μ_T·g``, ``(u²/2g)·(1/μ_D + 1/μ_T)`` in all (the
  physics olympiad's «Zaubertrick», 2024); below ``√(2·μ_D·g·L)`` it rides
  along off the table: the page's plate needs 3.07 m/s to move less than 2 cm.
* :mod:`pupil` — the pupil and the light (the page ``pupil``): Watson &
  Yellott's unified formula, Stanley & Davies' ``D_SD`` of the effective corneal
  flux ``F = L·a·M(e)`` (one eye lit a tenth of the light), aged by
  ``(y − 28.58)·(0.021323 − 0.0095623·D_SD)``; both pupils alike; the retina's
  trolands ``L·π·d²/4``; on eight decades the pupil takes a factor of 12.3, at
  most 17.1 at 20 years. Closed forms.
* :mod:`concave_heat` — the mirror's hot spot (the page ``hotspot``): a heat
  lamp imaged by a concave mirror, ``1/g + 1/b = 1/f``; its face's radiance
  from Philips' 92 % and its reflector's doubling; the radiance kept along the
  rays (the étendue), so a hand sees a glowing disc ``min(a, β·z/|1 − κ·z|)``
  and gets ``R·L·π·sin²θ``; hottest where the whole mirror first glows,
  ``a/(β + a·κ)``: 1269 W/m² at 1.43 m before the image at 1.5 m, 32.8 W/m² in
  the focus; the sun's 48.5 MW/m² limit; a black card by Stefan–Boltzmann.
* :mod:`central_projection` — one shadow for every triangle (the page
  ``triangles``): a point lamp throws ``(x, y)·H/z`` on the wall; a held
  triangle covers the wall's equilateral one where its corners lie on the light
  to its corners, the perspective-three-point problem (Grunert 1841), solved by
  a scan round its third equation and halving: two poses mostly, four for the
  equilateral one; a plane the reader holds, its cut of the light and the held
  triangle laid in by the 2-D Procrustes fit; the map of shapes the light can
  cut, all with at most one angle below the light's spread (11.4° from 2 m).
* :mod:`chain_fountain` — the chain fountain (the page ``chain``, Biggins &
  Warner 2014): a chain siphons from a beaker ``h₁`` up to the floor and rises
  ``h₂ = h₁·α/(1 − α − β)`` over it, ``v² = h₁g/(1 − α − β)``, the pile pushing
  the links it sets moving with ``αλv²``, the floor pulling with ``βλv²``;
  Biggins' start from rest (EPL 2014, eqs. 10–12) by Runge–Kutta, the rising
  leg's stiff start cut finer: 15.6 cm over a beaker 1 m up with his α = 0.12,
  β = 0.11.
* :mod:`regelation` — the wire through the ice (the page ``wire``): the load
  over half the wire's circumference, ``τ = F/(π·r·ℓ)``, lowers the melting
  point at its foot by ``C·τ``, the Clapeyron slope 0.0743 K/MPa; the heat
  freezing sets free on top crosses to the foot, Nye's
  ``v = 2k·ΔT/(ρ_i·L·r)``, ``k = (k_wire + k_ice)/2`` (Meyer et al. 2024): a
  copper wire 24 times as fast as stainless steel; Drake and Shreve's 1 bar.
* :mod:`bathtub` — the bathtub vortex (the page ``drain``): Burgers' vortex as
  Odgaard put it over a drain, ``v = Γ/(2πr)·(1 − e^(−r²/c²))``, the core
  ``c = √(2ν_t/a)`` stretched by the outflow, ``a = 2Q/(πD²H)``, with his eddy
  viscosity ``ν_t = ν + k·Γ``; the surface sinks by ``v²/(g·r)``, a funnel
  ``ln 2·Γ²/(4π²·g·c²)`` deep (Lautrup), so twice the outflow, twice as deep:
  11.0 cm under 50 cm of water at 4 litres a minute.
* :mod:`feel_current` — feeling a current (the page ``feel``): two fingertips
  on two contacts, the inside's 300 Ω and two of Lee's contact resistances in
  series (40 kΩ to 1 MΩ dry, 4 to 15 kΩ wet), so the knob's ``U`` drives
  between ``U/(R_i + 2·R_max)`` and ``U/(R_i + 2·R_min)``; Thompson's
  fingertip thresholds at 60 Hz (women 0.20 to 0.40 mA, men 0.20 to 0.80) and
  Carter and Coulter's for direct current; ``U = I·R`` where they meet: dry,
  the first from 16.06 V, the last at 1.6 kV; wet, all by 24.24 V.
* :mod:`ring_magnets` — the floating ring magnets (the page ``stack``): ring
  magnets on a rod, every other one turned over; the force between two as the
  sheets of current round their walls, ``μ₀M²·Σ ε_aε_b·ab·∫cos φ·Δ²ln(s + √(s²
  + c)) dφ`` (Vokoun et al. 2009 for cylinders), the dipole's ``3μ₀m²/(2πx⁴)``
  beside it; each gap carries the rings above it, solved by Newton's method on
  the stack's energy: five ferrite rings 32 mm across float 13.4 to 27.4 mm
  apart, the top gap 2.04 times the bottom one, as dipoles 1.50.
* :mod:`whirl` — three balls on a string (the page ``whirl``, Norman Tuck's
  exhibit): a crank turns the string's top; the steady whirls, the balls on
  circles in step with it, from the lowest ball's circle up piece by piece,
  ``z_{i−1} = z_i + h_i·w_i``, each a root of ``|z_0| = a`` found on a bounded
  scan; the string keeps its whirl as the speed changes slowly. Critical at
  ``ω_k² = x_k·g/ℓ``, ``L_3(x_k) = 0`` (Müller 2007): 21.6, 50.6 and 83.9 turns
  a minute on pieces of 0.8 m, as a pendulum of one, two and three parts;
  Kolodner's uniform chain ``ω²L/g = σ_k²/4`` beside them.
* :mod:`water_arcs` — the jumping water arcs (the page ``arcs``): each parcel
  of a smooth jet a thrown stone from Torricelli's ``v₀ = √(2gh)``, so a piece
  the valve cuts flies the whole jet's arc, ``R = v₀²·sin 2θ/g``, its centre
  ``g·Δt²/24`` under it; the jet ``1/√cos θ`` as thick at the top; whole for
  ``ln(a/δ₀)·√(ρD³/σ)·(1 + 3Z)`` from the thermal ripple ``δ₀`` (Kooij et al.
  2025), then drops a Rayleigh wavelength ``9.02·a`` apart: an 8 mm jet from
  a head of 1 m lands 2 m away whole, after 0.64 s of its 1.54 s.
* :mod:`fire_piston` — fire from air (the page ``piston``, the fire piston):
  air squeezed at an even speed, ``dT/dt = −(γ−1)·T·V̇/V − (T − T₀)/τ``, the
  wall draining its heat with ``τ = p/((γ−1)·T·k(T)·(j₀₁²/R² + π²/ℓ²))``, the
  slowest pattern of conduction (derived), ``k`` from the TPRC's table; by
  Runge–Kutta; without loss ``T₀·r^(γ−1)``. Cotton's 235 °C at 3.96:1 without
  loss, at 5.7:1 in a push of a tenth of a second, at 15.7:1 in a second.
* :mod:`ballistic` — the ballistic pendulum (Robins 1742): the ball meets the
  pendulum's mass at the point struck, ``M_s = M·a·o/i²``, and by Newton's law
  of restitution sets it off at ``V = (1 + e)·m·v/(m + M_s)``; the swing
  ``θ = 2·am(ωt/2, 2ω₀/ω)`` exactly (DLMF 22.19.3), over the top for
  ``ω > 2ω₀``; the ribbon's chord back to ``v = (c/r)·√(gμJ)/(m·i)``: a tennis
  ball at 15 m/s swings a box of sand on 1 m rods to 15.0° stuck, to 26.4°
  bounced back, ``(1 + e)²`` as high; Robins' musket ball 510 m/s.
* :mod:`dilemma` — the prisoner's dilemma, repeated (Axelrod and Hamilton
  1981): seven memory-one strategies, each move going wrong with ``ε``, a
  game going on with ``w``; a match exactly, ``π₀·(I − wM)⁻¹·u`` over the last
  round's four states; the round robin and the proportional fitness rule
  ``p_i* = p_i·V_i/V``; the reader's game and the duels by a seeded
  Mulberry32. Always defect never scores less than its partner, yet comes
  sixth of seven and dies out by the 20th generation.
* :mod:`visual_shares` — the picture from two patterns (the page ``shares``,
  Naor and Shamir's visual cryptography, 1994): each pixel 2 × 2 subpixels, one
  of six patterns with two black; sheet 1 drawn without the picture, sheet 2 the
  same pattern on white and its complement on black; stacked by "or", white
  half black and black whole, the contrast ``1/2``; one sheet alone each pattern
  a sixth on either colour, Pearson's χ² of its 2 × 6 table with five degrees
  flagging one sheet in twenty as noise does; a subpixel aside ``19/24`` against
  ``17/24``, a pixel aside ``3/4`` on both; the eye merging subpixels under a
  minute of arc, ``D = S/(2·tan(V/2))``.
* :mod:`bucket_radio` — the bucket radio (the page ``bucket``): a face moving at
  ``U`` gives the air ``½·ρ·c·S·U²·r``, a piston in a wall ``r = 1 − J₁(2ka)/(ka)``
  (Aarts 2026), half of it in the open with its back closed, and an open
  vessel's back a second source round the path ``d = h + 8a/(3π)``, times
  ``1 − sin(kd)/(kd)`` (Soares & Debut 2023); at 440 Hz the pin's tip, 3 mm,
  −17.7 dB at 1 m, a bucket 24 cm across on it 60.3 dB, 78.0 dB more.
* :mod:`rupert` — the cube through the cube (Prince Rupert's cube): a copy
  passes a straight tunnel when its shadow along the tunnel lies inside the
  solid's (Steininger & Yurkevich 2023), the largest copy at a turn
  ``μ(α) = min_k (h_k − n_k·t)/max_j n_k·R_α w_j``, the best turn exactly at a
  crossing of two bounds; along the cube's diagonal a regular hexagon and
  Wallis's √6 − √2, along ``(2, 2, 1)/3`` Nieuwland's 3√2/4; the five regular
  solids' published passages, and the cube's map over every direction.
* :mod:`helmholtz` — the bottle organ (the page ``bottles``): Helmholtz's
  ``f = (c/2π)·√(A/(V·L′))``, ``L′ = L + 1.5·r`` (Monteiro et al. 2018; Irvine
  2004), a quarter of the air an octave up; the page's tone the neck as a pipe
  closed by the body's air, ``x·tan x = A·L′/V`` (derived), 5 % under the
  formula once the neck is a twelfth of a wavelength, ``c/(4L′)`` full to the
  neck; the wine bottle's octave 75.9 % full, the formula's 75 %.
* :mod:`slow_bubbles` — bubbles in thick oil (the page ``bubbles``): a clean
  bubble in silicone oil rises at Hadamard and Rybczynski's speed, ``g·R²/(3ν)``
  with the air's own density and viscosity, half as fast again as a rigid
  sphere's Stokes speed (Takemura et al. 2009 for the clean surface); the
  speed grows with ``R²``, so a 6 mm bubble sent 10 s after a 4 mm one in
  KF-96-1,000cs touches it after 17.7 s; equal bubbles keep their distance
  (Stimson and Jeffery); Taylor and Acrivos's flattening and drag with a little
  inertia, and the relaxation time ``d²/(24ν)``, as figures.
* :mod:`faraday_rotation` — the magnet that turns light (the page ``faraday``):
  polarised light through a sample in a coil turns by ``β = V·∫B dz`` (Faraday
  1846; Vojna et al. 2019), the coil's field on its axis summed over the sample;
  Malus's ``cos²(θ − β)`` behind the analyser; water's ``V`` Turvey's 3.98 µrad/A
  at 643.3 nm with ``λ^-2.1``, the glasses Faraday's 2.8 and 6 times it, the
  garnet's Vojna et al.'s fit, negative; water filling the page's coil at 10 A
  turns green light by 8.7°, blue more than red, so crossed filters pass 2.1 % of
  white light, bluish; there and back the turn doubles.
* :mod:`two_views` — one wire, two shapes (the page ``cylinder``): where the
  front eye's lines of sight through a square meet the back eye's through a
  circle, Sugihara's crossing of two lines of sight (2018), ``z = D·(ρ_h −
  ρ_v)/(ρ_v + ρ_h)``, ``r`` their harmonic mean whatever ``D``; the reader's
  picture from anywhere round it by the pinhole formula; 30 cm each, the eye
  points 1 m out, the wire comes 17.2 cm towards the front eye and is 1.79 m
  long, and 1.1° round the square is 5 mm off.
* :mod:`newton_rings` — the rings under the lens (the page ``rings``): the gap
  ``t = r²/(2R)`` under a lens on a plate (Newton's third proportional), two
  reflections and every further one, Fresnel's ``(n₁ − n₂)/(n₁ + n₂)`` at each,
  added as the Airy distribution (derived); dark where ``2n·t = m·λ``, the middle
  dark because the plate's reflection alone turns the wave over (Young), bright
  with Young's oil between crown and flint; the sodium lines' rings wash out
  after 493.5 and are back after 987 (Fizeau's 983); daylight through the CIE
  observer; a flat's fringes half a wavelength of height apart.
* :mod:`prism_goggles` — throwing through prism goggles (the page ``goggles``):
  the view turned by ``d`` with ``P = 100·tan d`` (Wikipedia, "Prism
  correction"), a throw landing ``m = s − c + σ·z`` aside, ``σ = 2.2°`` (Spang,
  Wischhusen and Fahle 2017); after each throw ``c ← A·c + B·m``, van der Kooij
  et al.'s learning and retention fractions (2015), ``A = 0.99``, ``B = 0.11``
  against Spang et al.'s throwers; 30 prism dioptres shift the view 60 cm at
  2 m, the miss halves every 5.4 throws, settles at a twelfth of the shift and
  goes through a 40 cm ring from the 13th throw; with the goggles off the
  correction learned is the miss, to the other side.
* :mod:`paschen` — when does the spark jump? (the page ``spark``): Paschen's
  law, ``V_b = B·p·d/(ln(A·p·d) − ln(ln(1 + 1/γ)))`` (English Wikipedia; Paschen
  1889 found the product ``p·d`` decides), German Wikipedia's ``A`` and ``B`` for
  six gases, ``γ = 10⁻²``; a centimetre of air at normal pressure 35.6 kV, the
  least 313.7 V at 115 Pa (Naidu's measured 327 V at 0.567 torr·cm), no voltage
  below 42 Pa; Paschen's own air as dots; 1 kV lights the gap from 1.23 kPa
  down to 48 Pa; the pump ``p₀·e^(−t·S/V)`` to 0.1 Pa.
* :mod:`pumped_pendulum` — the pendulum pumped by its rope (the page
  ``pumping``): a bob on a rope over a pulley, ``θ'' = −(g/L)·sin θ − c·θ'``
  stepped by Runge–Kutta every 2 ms; a quick pull keeps ``L²·θ'``, so pulled in
  at the bottom and let out at the turning points each pull multiplies
  ``1 − cos A`` by ``(L₁/L₂)³`` (Butikov 2013), the reverse divides it; the
  automatic hand acts at a phase ``δ`` of the swing, found within a step by
  halving; with ``Q = 100`` a swing grows only above Butikov's ``m = π/(6Q)``;
  the rope's pull ``cos θ + L·θ'²/g`` weights, slack below naught; the
  Botafumeiro's 20.6 m raised 2.9 m passes 82° at the 8th pull.
* :mod:`loop_the_loop` — the ball in the loop (the page ``loop``): at the top
  ``v² ≥ g·ρ``, ``ρ`` the circle the centre runs on; a rolling ball's spin
  ``κ = k·(r/r_c)²`` of ``½mv²``, ``r_c = √(r² − (w/2)²)`` on rails ``w`` apart;
  the least start ``ρ·(5 + κ)/2``, 2.5·ρ for a block, 2.7·ρ for a solid ball
  (UCSB 16.33), 2.9·ρ in a right-angled vee (Mamola and Dittrich 2021); the
  push ``2(h − ρ(1 − cos φ))/((1 + κ)ρ) + cos φ`` weights, 6 at the foot for
  the block (Pendrill 2005); below the least start the ball leaves at
  ``cos φ = −2(h − ρ)/((3 + κ)ρ)`` and lands ``4·v·sin φ/g`` later; the run
  stepped by Runge–Kutta every millisecond, split at the track's joints.
* :mod:`racket_flip` — the racket that turns over (the page ``racket``):
  Euler's equations of a free body, ``I₁ < I₂ < I₃``, with its turning as a
  quaternion, stepped by Runge–Kutta every millisecond; the Wilson T-2000's
  moments (Van Damme et al. 2017), Wheatland et al.'s iPhone 8 Plus as a box
  (2021); about the middle axis a wobble grows as ``e^{λt}``, and the body turns
  over after ``T/4`` and every ``T/2``, ``T = 4K/a`` by Jacobi's functions (German
  Wikipedia, "Euler-Kreisel"); the turns between flips grow as the log of one
  over the wobble (Mardešić et al. 2020, Dzhanibekov's nut); the racket's ideal
  flip in one turn ``π(1 − 0.0732)``, Van Damme et al.'s eq. 19.
* :mod:`tippe_top` — the top that stands on its head (the page ``tippe``): a
  ball whose centre of mass lies ``α·R`` off its middle, Newton and Euler with
  the table's push and Coulomb's friction softened as Ueda, Sasaki and
  Watanabe (2005) do, stepped by Runge–Kutta every 0.5 ms; Jellett's integral
  (Bou-Rabee, Marsden and Romero 2004) gives the turned top's spin,
  ``n₀·(cos θ₀ − α)/(1 + α)``, the same way seen from above and backwards
  about its axis; it turns fully over for ``1 − α < A/C < 1 + α`` (Ebenfeld and
  Scheck 1995), upright is unstable above Ueda et al.'s ``n₁``, the turn holds
  above their ``n₄``; Cohen's top at 100 rad/s lies level after 1.14 s.
* :mod:`pi_blocks` — two blocks count π (the page ``blocks``): a light block
  between a wall and a heavy one pushed towards it, every hit stepped, momentum
  kept and the speed of approach back times ``e``; without loss the scaled
  speeds ``(√M·V, √m·u)`` turn by ``2θ`` a lap, ``θ = arctan √(m/M)``, and the
  count is ``⌈π/θ⌉ − 1`` (Galperin 2003; MathWorld): 3, 31, 314 and 3141 at 1,
  100, 10⁴ and 10⁶ times the mass, 314,159 at 10¹⁰; exactly in whole numbers
  for ``100^N``, where doubles go one short at ``N = 15``; with a little loss more
  hits, and from ``ρ·(1 − e)² ≥ 4e`` on they never end.
* :mod:`hydraulic_jump` — the jump in the sink (the page ``jump``): a jet
  thinned by its fall (Bush and Aristoff 2003, eq. 3.1) spreads in Watson's
  film (1964, as De Cock et al. restate it), a boundary layer under the jet's
  speed out to ``r₀ = 0.3156·(Qa²/ν)^(1/3)``, a similarity profile slowed by
  friction beyond; the ring stands where the film's momentum meets the deep
  water's push, ``½gH² + Q²/(4π²R²H) + σH/(ρR)`` (Bush and Aristoff's eqs. 2.10
  and 2.11, Watson's without the curvature force); the depth outside as an
  open edge holds it, ``√(2σ/(ρg))``, or a wall; Bélanger's step and the Froude
  numbers at the ring, the ring without friction, and Bhagat, Wilson and
  Linden's surface-tension formula beside it: 5.49 against 5.51 cm for 3 L/min.
* :mod:`capstan` — the rope round the bollard (the page ``capstan``): friction
  on each bit of rope bent round a post, ``dT = μ·T·dθ``, so the hand holds the
  load at rest between ``T_load·e^(∓μφ)`` (Euler 1769, the capstan equation);
  static and sliding coefficients (Kane 2007), so a running rope takes more to
  stop; three turns of a climbing rope on steel let 200 N hold a boat's 20 kN,
  Euler's ``λ = 1/3`` a twelfth of a livre 1000 livres at four and a half turns.
* :mod:`beam_bridge` — the plank, flat and on edge (the page ``girder``):
  Euler–Bernoulli bending of a plank on two supports under a load anywhere and
  its own weight, ``F·L³/(48EI)`` in the middle; ``I = b·h³/12``, so on its edge
  ``(b/h)²`` = 44 times stiffer and ``b/h`` times stronger (Galileo 1638); the
  same wood as an I or a tube; the edge's stress ``M·c/I`` against the wood's
  bending strength: the spruce plank flat sags 4.3 cm under 30 kg and breaks at
  273 kg.
* :mod:`coin_runs` — thrown or made up? (the page ``runs``): the longest run of
  heads or tails in ``n`` tosses by Schilling's recursion (1990), the switches
  binomial, a person who switches six times in ten (Falk & Konold 1997); a
  hundred thrown tosses hold a run of six or more with 80.7 %, that person's
  with 45.6 %; the seeded rows the page throws.
* :mod:`parrondo` — two losing games that win (the page ``parrondo``, Parrondo's
  paradox): game A's coin ``½ − ε``, game B's bad coin ``1/10 − ε`` at a capital
  that is a multiple of three and its good coin ``3/4 − ε`` otherwise (Harmer
  and Abbott 1999); a Markov chain on the capital's remainder by three, its
  cycle's stationary distribution (5/13 at the bad coin for B alone, 245/709
  switched at random) and the long-run gain per round; two of A and two of B
  gain 1.39 units in 100 games at ``ε = 0.005``, ABABB is the best pattern.
* :mod:`heat_pack` — the heat pad with the click (the page ``heatpack``):
  supercooled sodium acetate trihydrate (58 °C, 264 kJ/kg, 2.8 and 1.9
  kJ/(kg·K), Kong et al. 2016) set off by a click; the share whose heat warms
  the pad to the melting point crystallises at once, ``c_l·(T_m − T₀)/L``, 40 %
  from 20 °C; the rest while the pad holds 58 °C and loses ``UA·(T_m − T_a)``,
  then Newton's cooling; the page's 150 g stay at 58 °C for 34.6 minutes and
  give 230 kJ/kg in all (Kong et al.'s eq. 7).
* :mod:`bimetal` — the strip of two metals (the page ``bimetal``): two layers
  bonded, each expanding by its own ``α·ΔT``, share one strain straight across
  the thickness, so the strip bends with the one that expands more outside; no
  force and no moment in the section give Timoshenko's curvature (1925) and
  Villarceau's ``3Δε/(2ah)`` (1863); the tip on an arc, a thermostat's contact,
  a coil's turn ``κ·L``: steel on brass, 0.5 mm each and 100 mm long, rises
  6.0 mm warmed by 100 K and touches a contact 3 mm above at 70.1 °C.
* :mod:`bell_vacuum` — the bell under the glass (the page ``vacuum``): pumping
  thins the air but leaves its speed of sound, so its impedance ``z = ρ·c``
  falls with the pressure, and that costs twice: the bell sends ``z/z₀`` of its
  power into the air, the glass passes ``4·z·z₀/((z + z₀)² + (ω·M)²)`` of it
  (Tiwari's three media, derived), 20 dB for each tenfold drop (Hauksbee's 30,
  60, 90 yards read the other way); the air's own loss ISO 9613-1's classical
  term, down to Fischer and Marques' ``R = p/(μ·ω) = 10``; the mount's share
  added as power, a stick as much as the full air (Boyle's bell), a soft pad
  ``α₄²``, 52 dB down.
* :mod:`acoustic_levitation` — floating in sound (the page ``acoustic``): two
  arrays send 40 kHz at each other, a plane standing wave ``p₀·cos(kz)``;
  Gor'kov's potential (1962, as Bruus 2012 and Andrade et al. 2018 give it)
  pushes a small bead towards the nodes, ``λ/2`` apart, with at most
  ``4π·Φ·k·a³·E_ac`` an eighth of a wavelength from them; the bead hangs where
  that matches its weight, ``arcsin(W/F_max)/(2k)`` under its node, and falls
  below ``p_min = √(4(ρ_p − ρ₀)·g·ρ₀c²/(3Φk))``, whatever its size: a foam bead
  needs 139 dB, a water drop 156 dB.
* :mod:`corner_reflector` — the corner reflector (the page ``catseye``): three
  mirrors at right angles reverse a ray's three components, ``d − 2(d·n)n``
  each; the part of the opening that returns light is where it overlaps its
  image turned through the vertex (two thirds of a triangle seen head-on);
  a prism bends the light at its face and holds it by total reflection up to
  a tilt; angles ``90° + δ`` split it into six beams ``3.27·n·δ`` off the way
  back (Degnan, Yoder 1958); there and back to the Moon ``2L/c``.
* :mod:`staircase_echo` — the echo that chirps (the page ``stairs``): a clap
  in front of a staircase comes back from every step, a point each, after
  ``t_k = 2·√((x + k·T)² + (k·H − y)²)/c``, and two neighbouring echoes sound
  as the tone ``1/(t_{k+1} − t_k)`` (Bilsen 2006's repetition pitch), falling
  from ``c/(2T)`` for steps seen level towards ``c/(2·√(T² + H²))`` along the
  stairs; Chichén Itzá's 92 steps from 10 m: 795 to 471 Hz in 176.8 ms.
* :mod:`benford` — the one comes first most often (Benford's law, the page
  ``benford``): a first digit ``d`` in ``log₁₀(1 + 1/d)`` of the numbers, 30.1 %
  ones and 4.6 % nines, a second ``b`` in ``Σ_a log₁₀(1 + 1/(10a + b))``
  (Newcomb 1881); counted in real lists (:mod:`benford_lists`: the countries'
  populations, CODATA 2022, Benford's twenty tables of 1938) and made ones (the
  powers of two, a street's house numbers, a stick broken ``k`` times, whose
  exact law comes from the gamma tail of ``−ln L``), any of them in another
  unit, and tested by Pearson's χ² against the law.
* :mod:`secretary` — when to take it (the secretary problem, the page
  ``secretary``): ``n`` applicants in random order, each taken or turned away at
  once; only look at the first ``r − 1``, then take the first best so far, and
  the best comes with ``(r − 1)/n · Σ_{k=r}^{n} 1/(k − 1)`` (Ferguson's eq. 3),
  largest from ``r₁ = min{r : Σ_{k=r+1}^{n} 1/(k − 1) ≤ 1}`` on, 37 of 100 and
  37.1 %, tending to ``1/e`` for both; for one of the best two a second
  threshold, found by backward induction (Ferguson's exercise 3, 57.96 % of 100);
  rounds shuffled by Mulberry32 and Fisher–Yates.
* :mod:`wobbly_table` — the table that stops wobbling (the page ``table``):
  Baritompa, Löwen, Polster and Ross's construction, each step by halving:
  legs 1 and 3 on the ground along the turn, the table tipped about their
  diagonal until 2 and 4 hover equally high, ``h``; pushed down by ``h`` it is
  the construction's own result a quarter turn on, so ``h`` changes sign and
  passes naught on the way; resting on three, the fourth leg hangs ``≈ 2|h|``.
  On a terrace nowhere steeper than 5° the café table's leg hangs 5.39 mm and
  all four stand turned 30.7°; on tiles with a step it never does.
* :mod:`index_matching` — the glass that vanishes in oil (the page ``cloak``):
  Fresnel's ``R₀ = ((n₁ − n₂)/(n₁ + n₂))²`` and his angled ``R_s``, ``R_p``; a
  rod's circle bending each ray by ``2(θ_i − θ_t)``, the stripes behind it seen
  shifted where the shift beats the eye's minute of arc; the rod a ball lens,
  ``f = m·D/(4(m − 1))``; every index two of Cauchy's terms through its line
  and ``n_F − n_C``, so a liquid matched in yellow leaves coloured edges.
  Borosilicate glass in water throws back 0.24 % a face, in its own liquid
  nothing, and only the window-glass rod is left.
* :mod:`birefringence` — the crystal that sees double (Iceland spar, the page
  ``spar``): calcite's ``n_o`` and ``n_e`` by Ghosh's dispersion formula, the
  cleavage rhomb's axis 44.6° off its face's normal, the extraordinary ray
  leaning ``ρ`` off it, ``tan(θ + ρ) = (n_o/n_e)²·tan θ``, 6.24°, so a page is
  seen twice, ``d·tan ρ`` apart; the two images polarised at right angles,
  shared by Malus's law behind a filter or a second crystal (Huygens 1690).
* :mod:`curie_wheel` — the wheel turned by heat (the page ``curie``): a ring of
  gadolinium or nickel beside a magnet, heated on the magnet's far side; Weiss's
  mean field with Brillouin's function for the magnetisation in the field, the
  rim a soft magnet (``M = B/(μ₀N)`` until the mean field caps it), the pull
  ``M·dB/ds`` summed round the rim; turning steadily, the rim's temperature
  heated and cooled by Newton's law in closed form; it turns where the torque
  meets a drag ``b·ω``: Kishore et al.'s ring in water at 40 °C, 0.22 T, at
  29.5 turns a minute, 14.3 μW, far below Carnot's 6.4 %.
* :mod:`escapement` — the clock's escapement: a seconds pendulum,
  ``θ'' = −ω₀²·sin θ − (ω₀/Q)·θ' + τ/I`` (Hoyng 2014), kept swinging by a
  12 lb weight falling 5 ft in eight days (118 µW, a quarter of it to the
  pendulum); the deadbeat's push at a place along the swing (Hoyng's single
  impulse), the anchor's torque turning over at ``±φ₀`` (his model
  escapement); stepped by Runge–Kutta, each push placed by halving, the steady
  swing the beat map's fixed point by the secant method: 3.05° at Q 10,000,
  losing 15.3 s a day to the circular error alone with the push at the middle
  (Airy 1826), ±1.5 s a day for a push a degree before or after it.
* :mod:`water_film_stone` — the stone on a film of water (the page ``stone``):
  a granite column on a hydrostatic thrust bearing, a pocket pressed full by a
  pump; the pocket's pressure carries the weight (Hamrock's eq. 14-6, 1.76 bar
  under 8 tonnes), the flow sets the film (eq. 14-5, 0.13 mm at 20 L/min), the
  film's shear the drag (eq. 14-7); ``I·dω/dt = F·R − c·ω`` with ``I = M·R²/2``
  (Snoeijer and van der Weele 2014): a hand's 100 N for 5 s turn it at 2.4 rpm,
  slowing with 24.3 minutes; stone on stone it would take 37.1 kN at the rim.
* :mod:`bone_conduction` — music through the bone (the page ``bone``): a
  steel rod shaken along its axis, its end a simple source in the air,
  ``p = ω·ρ₀·π·a²·v/(4π·r)`` (Leach), against ISO 389-7's threshold; bitten,
  it pushes the skull with ``F = |Z|·v`` (Håkansson et al. 2020's impedance)
  against ISO 389-3's threshold force; plugged ears add Aazh et al.'s
  occlusion effect. The page's 8 mm rod moving 100 nm at 500 Hz: 9.4 dB below
  the threshold 30 cm off, 46.4 dB above it through the teeth.
* :mod:`tensegrity` — sticks standing in the air (the tensegrity prism): three
  sticks and nine strings; with the sticks' length fixed the side string is
  ``t² = s² − 2√3·r²·sin(θ − π/3)``, shortest at a twist of 150° (Burkhardt,
  after Kenner); tied a millimetre shorter, the nylon strings stretch and the
  prism settles where their energy is least, the force densities √3 : 1 : −√3
  (Tibert and Pellegrino, Aloui et al.); a hand turning the top feels
  ``M = −3√3·T·r²·cos(θ − π/3)/t``; Guest's stiffness matrix's eigenvalues by
  Jacobi's rotations: six naught, the twist mode naught without prestress and
  73.4 N/m with Burkhardt's model tied 1 mm short.
* :mod:`hydraulic_ram` — the pump without a motor (the page ``ram``): the
  hydraulic ram as Verspuy and Tijsseling model it (1993): the drive pipe's
  water rising as a rigid column with friction until the waste valve shuts at
  ``V_c``; Joukowsky's ``c·V_c/g`` opens the delivery valve, and each wave
  takes ``ΔV₂ = g·(H_d − H_s)/c`` off the water while it is lifted. Tacke's rig
  at Delft, 3 m down and 35 m up through 11.9 m of steel pipe: 88.6 beats a
  minute, 30.2 mL a beat, 3850 L a day, a hammer of 165 m.
* :mod:`grease_photometer` — the grease spot between two lamps (Bunsen's
  photometer, the page ``photometer``): ``E = I/r²`` from each lamp, the left
  one dimmed by a spinning disc as Talbot's law says; the paper and the spot as
  Kubelka and Munk's sheets, the grease leaving a fifth of the scattering; the
  spot's Weber contrast ``(R_s·E_front + T_s·E_back)/(R_p·E_front +
  T_p·E_back) − 1`` naught where the light is equal, and unseen while under the
  eye's 1 %: on a 1.2 m bench of two 25 W bulbs, 7.7 mm about the middle, the
  lamps' ratio read to ±2.6 %.
* :mod:`homopolar_motor` — the simplest motor (Faraday's 1821 rotation, the
  page ``homopolar``): an AA cell on a neodymium disc, a copper frame whose
  legs touch the magnet's side; the push ``I·Φ/(2π)`` and the back-voltage
  ``Φ·ω/(2π)``, ``Φ`` the flux through the contact's circle from the finite
  solenoid's vector potential (Bulirsch's ``cel``); the cell's 0.15 Ω and the
  magnet's 0.3 Ω give 3.33 A; against the contacts' friction and the air's
  ``c·ω²``, a Riccati equation solved in closed form: 5620 turns a minute, 90 %
  of it in 2.3 s; a ring of 3.1 mm round the magnet and it no longer starts.
* :mod:`bungee` — the bungee jump: a jumper on a rope of military shock cord
  (kL 800 N a cord, MIT's RELATE example; 14 lb per 100 ft); while the rope is
  slack its free side falls with the jumper and comes to rest in the bend, so
  ``a = g + ½·μ·v²/(μ·(L − y) + 2L)`` (Heck, Uylings and Kędzierska 2010),
  ``g·(1 + μ·(4 + μ)/8)`` at the rope's end; then a spring that only pulls,
  losing ``c·|v|`` on the way back; stepped by Runge–Kutta, the rope's first
  moment straight and the turning points placed by halving. 75 kg on four
  cords of 20 m: 1.117 g at the rope's end, 39.3 m down, 4.19 weights.
* :mod:`chain_scale` — the chain falling on a scale (the page ``scale``): the
  pan carries the pile and stops the arriving links, ``W = μ·g·x + μ·v²``, three
  times the pile in free fall (Hamm and Géminard 2010); a real chain's curl
  pulls the hanging part down, ``ÿ = −g − (1 − γ)·ẏ²/(y + ℓ)``, the pull fading
  over the last link, solved for ``ẏ²`` in closed form and the time by Simpson's
  sums. Their ball chain, ``γ`` 0.83: the last link 37.1 ms before a free fall's.
* :mod:`clutch_pendulum` — the pendulum with a free disc (the page
  ``clutch``): a rod swinging from its end with a disc on an axle across it;
  free, the disc keeps its spin and swings as a point, ``I_f = ⅓·m·ℓ² + M·d²``;
  clamped, it turns with the rod, ``I_k = I_f + κ·M·R²``; ``T₀ = 2π·√(I/(S·g))``.
  The clutch thrown at any moment keeps the angular momentum about the pivot
  (clamping turns the difference into heat, releasing leaves the disc spinning),
  at once or waiting for the bottom or a turning point, placed by halving.
  The page's 3 kg disc of 35 cm on a 1 m rod: 1.463 s free, 1.603 s clamped.
* :mod:`falling_cat` — the cat that turns as it falls (Kane and Scher's model,
  the page ``cat``): two equal cylinders joined at the waist, bent by ``δ`` and
  never twisted, the angular momentum naught; while the bend goes round the
  body by ``dρ`` it goes round in space by ``Γ·dρ``, Montgomery's connection
  ``Γ = α·s/(c² + α·s²)``, and the body turns by ``(1 − Γ)·dρ``; stepped by
  Runge–Kutta. Halves twice as long as thick (Iwai's ``α = 6/19``): 157.8° a
  round at 60°, a half turn at 67.3°; from 20 inches the cat lands after 0.322 s.
* :mod:`du_nouy_ring` — the ring the water holds (du Noüy's ring, the page
  ``tension``): the film round a ring lifted out of a liquid, the axisymmetric
  Young–Laplace equation shot by Runge–Kutta from the far level and from the
  ring's middle to the wire, tabulated over the angle each surface leaves it;
  the pull the weight of the liquid held, ``ρ·g·V``, the tear the fold of a
  family. The NBS ring of 1949 in water: 9.28 mN at most, 6.0 % over the
  thin-ring rule's ``4π·R·γ``, 3.86 mm up; torn at 5.09 mm.
* :mod:`rubber_band` — the rubber band that warms up (the page ``rubber``):
  the chains' pull ``(n·k·T/ℓ)·(λ − 1/λ²)``, the rest length growing with
  Joule's cubical dilatation; a quick stretch warms by Thomson's formula
  ``dT = (T/(m·c))·(∂F/∂T)_L·dL``, stepped by Runge–Kutta; the rubber Joule's of
  1859 (his specific heat, dilatation and thong). Three times stretched at
  20 °C it warms by 0.71 K and, let go once cool, cools by as much; Joule's
  thong at 49 lb 0.173 K, his 0.180 °C; 0.6 kg on the band rise 7.4 mm
  warmed to 60 °C.
* :mod:`predator_prey` — the lynx and the hare (the page ``predator``): the
  Lotka–Volterra equations ``x' = αx − βxy``, ``y' = δxy − γy`` stepped by
  Runge–Kutta, peaks placed by halving; the balance ``(γ/δ, α/β)``, the
  conserved ``V``, ``T₀ = 2π/√(αγ)``; with Howard's fit to the Hudson's Bay
  pelts of 1900–1920 a cycle of 10.30 years, the lynxes 1.49 years behind,
  a quarter only near the balance; food for the hares spirals into it.
* :mod:`epidemic_sir` — the flu in the boarding school (the page ``epidemic``):
  Kermack and McKendrick's SIR model, ``S' = −βSI/N``, ``I' = βSI/N − γI``,
  stepped by Runge–Kutta from one ill boy in 763; the wave turns where
  ``S = N/R₀``, the herd threshold ``1 − 1/R₀``, and stops with some never
  ill, ``s∞ = s₀·e^{−R₀(r∞ − r₀)}``; fitted to the boys in bed of January 1978,
  R₀ 3.77 and 2.26 days, 292 ill at once, 744 ever ill against the 512 counted.
* :mod:`compost_heap` — the compost heap that heats itself (the page
  ``compost``): microbes eat its food by first-order kinetics, ``k·f(T)·B``,
  Rosso's cardinal temperatures 5, 55 and 80 °C, each kilogram giving glucose's
  15.6 MJ; a hemisphere's core loses ``U·A·(T − T_a)`` through its dome, its
  15 cm rim as cool as the air; stepped by Runge–Kutta for twelve weeks, a
  turning mixing core and rim. A cubic metre in air of 15 °C is at 50 °C after
  2.6 days and hottest at 68.4 °C, a quarter of one stays below 30 °C.
* :mod:`windkessel` — the pulse in the artery (the page ``heart``): Frank's
  two-element Windkessel, ``Q = P/R + C·dP/dt``, driven by a half sine of
  0.3 s, solved beat by beat in closed form, the steady beat the beat map's
  fixed point; optionally three elements, ``Z_c`` 6 % of ``R``. At 75 beats a
  minute, 70 mL, 1.08 mmHg·s/mL and 1.1 mL/mmHg: 116/75 mmHg, the mean 94.5
  = CO·R, ``τ = RC`` 1.19 s, 43 mL of each stroke flowing on after the valve
  has closed; a rigid pipe would peak at 396 mmHg.
* :mod:`nerve_impulse` — the spark in the nerve (the page ``nerve``): Hodgkin
  and Huxley's squid membrane of 1952 at 18.5 °C in a chain of compartments,
  their cable eqn. (29) without myelin, nodes of Ranvier joined by a perfectly
  insulated internode 100 fibre diameters long with it; stepped every 5 µs,
  the gates exactly, the voltage by backward Euler. Their fibre runs at
  18.6 m/s (their 18.8, measured 21.2), a spike of 90.3 mV; the speed grows
  with the root of the diameter without myelin, with the diameter with it: a
  1 µm pain fibre 0.85 m/s, a 10 µm touch fibre 66 m/s.
* :mod:`ant_bridge` — the ants on two bridges (the page ``ants``): Goss et
  al.'s double bridge of 1989, ant by ant, every ant at a fork taking a branch
  with Deneubourg's ``(k + A)ⁿ/((k + A)ⁿ + (k + B)ⁿ)``, ``k`` 20, ``n`` 2, of
  the marks right behind it, which never fade; seeded Mulberry32. The short
  branch's end at the food is marked 6.25 s sooner; at one ant a second it
  wins 67 of 100 runs outright (Goss et al.'s ants 13 of 14), equal branches
  each half, and a short branch put in after 30 minutes draws one ant in
  32,300.
* :mod:`body_scaling` — why the elephant has thick legs (the page
  ``scaling``): Kleiber's mouse of 21 g made heavier in four builds, the load
  on a leg bone's section running ``r/(EMA·c²)`` against the mouse's, the
  bones' thickness ``c`` as ``r^(1/3)``, ``r^(1/2)`` or Campione and Evans's
  ``r^(1/2.749)``, the limbs' advantage ``EMA`` Biewener's ``r^0.25`` up to
  300 kg; Kleiber's ``70·M^(3/4)`` kcal a day and his pulse ``186·M^(−1/4)``.
  Built like the mouse its bones break past 0.57 kg, the elephant's carry 55.9
  times the mouse's load; with the measured bones upright 2.45 times.
* :mod:`turing_patterns` — how the zebra gets its stripes (the page ``zebra``):
  Schnakenberg's reaction, ``u̇ = A − u + u²v``, ``v̇ = B − u²v``, in Turing's
  cells (1952), each trading with its four neighbours at ``D_u`` and ``D_v``,
  laid out as a body and a tapering tail of 1,610 cells and stepped by Euler's
  rule from Mulberry32's noise; Turing's growth of a wave, the band, the
  chemical wave-length, the widest strip that only rings grow on. At ``D_v``
  twenty times ``D_u`` the cheetah's B of 1.0 gives spots and rings at the
  tail's tip, the zebra's 1.55 stripes and six rings; equal rates, no pattern.
* :mod:`greenhouse` — why the earth does not freeze (the page ``greenhouse``):
  the idealized greenhouse model, ``Q = S(1 − α)/4`` against ``σT⁴``, one layer
  of air absorbing the share ``ε`` of the ground's infrared and sending half of
  it back, ``T_s = T_e/(1 − ε/2)^(1/4)``; the CO₂ as Myhre's ``5.35·ln(C/C₀)``,
  turned into the layer's ``Δε``, twice with the water vapour; the ocean's
  mixed layer, ``C·dT_s/dt = Q − (1 − ε/2)σT_s⁴``, stepped by Runge–Kutta. At
  1361 W/m² and 0.30: −18.6 °C bare, 14.9 °C with ``ε`` 0.78, twice the CO₂
  1.13 K warmer (2.29 K with the water vapour), ``τ`` 2.0 years.
* :mod:`tides` — ebb and flow (the page ``tides``): the equilibrium tide of
  the moon and the sun over the equator, ``η = Σ (m/M)·(a⁴/r³)·P₂(cos ξ)``
  (Hendershott's potential), at a place on the equator as the earth turns
  against the equinox and the moon and the sun go round; the high waters
  where the rise stops, by bisection; the half day's range
  ``(3/2)·√(h_M² + h_S² + 2h_M·h_S·cos 2α)``. The moon's bulge 35.7 cm, its
  range 54 cm, the sun's 46 % of it; 78 cm at spring tide, 29 at neap tide;
  high waters 12 h 25 min apart for the moon alone.
* :mod:`moon_phases` — the phases of the moon (the page ``phases``): the lit
  share ``(1 − cos θ)/2`` of the moon's disc, ``cos θ = cos β·cos D``; the
  synodic month ``1/S = 1/P − 1/Y``, 29.53 days against the sidereal 27.32; the
  path tilted 5.145°, ``tan β = tan i·sin(F + D)``, the sun past the node ``F``
  turning once an eclipse year ``S·DM/(S − DM)``; an eclipse where the moon's
  latitude at new or full moon is under the shadows' angular radii
  (``π_s + π_m ∓ r_s``). Eclipse seasons 173.31 days apart, the sun's limit
  16.6° from a node, four to seven eclipses a year.
* :mod:`seasons` — why winter is cold (the page ``seasons``): the sun of the
  Astronomical Almanac's approximate coordinates over a place through 2026,
  ``sin δ = sin ε·sin λ``; the noon height ``90° − |φ − δ|``, the day from the
  sunrise equation at −0.833°, the day's mean light at the top of the air
  ``(S/π)·(1/R)²·[h₀ sin φ sin δ + cos φ cos δ sin h₀]``; the equinoxes and
  solstices by bisection on ``λ``. Winterthur: 65.9° and 15 h 58 min on
  21 June, 19.1° and 8 h 26 min on 21 December, a fifth of the light; 3.4 %
  more light than at the mean distance at the earth's nearest, on 3 January.
* :mod:`earthquake` — where did the earth shake? (the page ``quake``): the P
  and the S wave of a quake straight through one layer of crust (the IASPEI
  1991 model's 5.80 and 3.36 km/s) to three stations of the Swiss network;
  the lag ``Δt = r·(1/v_S − 1/v_P)``, 7.99 km for each second; three spheres
  whose common chords cross at the epicentre, ``h² = r² − d²`` the depth; the
  IASPEI local magnitude ``log₁₀ A + 1.11·log₁₀ R + 0.00189·R − 2.09``.
* :mod:`sorting` — who sorts faster? (the page ``sorting``): bubble,
  insertion, merge and quicksort as Wikipedia writes them, each question one
  comparison of two cards, counted on a deck shuffled by Mulberry32 and Fisher–
  Yates; the fewest ``⌈log₂ n!⌉`` (a question tells one bit at most); the
  means over every order, quicksort's ``2(n + 1)·H_n − 4n``, merge sort's merges
  ``a + b − a/(b + 1) − b/(a + 1)``, insertion sort's ``n(n − 1)/4 + n − H_n``,
  bubble sort's from its passes' spread. Twenty cards: 181.0, 111.4, 63.5 and
  71.1 against 61.1 bits; a million at 10⁸ a second, 83 minutes against 0.19 s.
* :mod:`lapse_rate` — why it is colder on the mountain (the page ``mountain``):
  a parcel of air driven over a mountain, dry at ``Γ_d = g/c_pd`` up to where
  its kept vapour saturates it (by halving), then at Wikipedia's saturated
  rate ``Γ_w(T, p)`` by Runge–Kutta, every drop raining out; down the lee dry.
  The pressure the standard atmosphere's, the vapour Magnus's. Zürich's mean
  air, 9.8 °C and 76 %, over the Säntis: the cloud base 502 m up (Espy 504 m),
  −3.8 °C at the summit, back 15.3 °C, 5.5 K warmer, 34 %.
* :mod:`tower_hanoi` — the tower of Hanoi (the page ``hanoi``): a position as
  one peg per disc, ``3ⁿ`` of them; the fewest moves ``T(n) = 2T(n − 1) + 1 =
  2ⁿ − 1``, the one shortest way; its move ``m`` from the binary of ``m`` (the
  disc one more than the times ``m`` halves, the pegs by bit operations), the
  position after ``m`` moves; from any position the fewest moves left, the sum
  of ``2ᵏ⁻¹`` over the discs off their peg (derived). Five discs 31 moves; the
  legend's 64 at one a second 584.5 billion years, 42.4 universes.
* :mod:`game_of_life` — the Game of Life (the page ``conway``): Conway's rule
  B3/S23 on the open plane (the set of live cells) and on a torus of 112 × 56
  (one whole number, a bit a cell); the glider, the pulsar's heptomino, the
  R-pentomino, pi, diehard and Gosper's gun after Gardner 1970 and Wikipedia,
  the soup from Mulberry32; what becomes of a pattern, judged as it runs: dies,
  repeats (still, oscillating, moving), its count settling or growing. The
  R-pentomino settles after 1103 generations at 116 cells, the glider moves at
  c/4, the gun grows by a glider every 30, the page's soup settles at 2.87 %.
* :mod:`lights_out` — all the lights on (the page ``lights``): lamps on or off,
  1 or 0, a key adding its pattern mod 2, so twice is none and the order
  immaterial; a ring of 3 to 30 lamps (each key switching its own and the two
  beside it) or a grid of 2 × 2 to 9 × 9; ``A·x = g + s₀`` solved by
  Gauss–Jordan mod 2 (Anderson and Feil 1998), the ``2^d`` ways from the quiet
  patterns, the fewest kept. Seven lamps: all 128 starts, one way each; six a
  quarter (Sitaraman 2016: ``n ≢ 0 (mod 3)``); 5 × 5 rank 23, all on to all off
  in 15.
* :mod:`hamming_code` — an error that gives itself away (the page ``hamming``):
  Hamming's (7, 4) code of 1950, check bits at 1, 2 and 4 each making the
  positions with its bit even, the checking number the flipped position in
  binary; two flips mended into three wrong bits, the eighth bit finding them
  instead; the chances on a line flipping each bit with ``p``, every pattern
  decoded; a text sent bare and coded through Mulberry32's noise; ISBN and IBAN
  check digits. Symbol 12 with position 5 flipped: 101; at ``p`` = 0.1 a block
  wrong 0.1497 (MacKay's eq. 1.46), 6.69 % of the message's bits.
* :mod:`entropy` — how much is in a message (the page ``entropy``): Shannon's
  ``H = −Σ p·log₂ p`` of a text's characters or of a table of letters, and
  Huffman's code of 1952, the two rarest joined again and again, a word a
  character, ``H ≤ L < H + 1``; a text's bits in UTF-8, in even words and in
  Huffman's; a bent coin's tosses ``n`` to a word, ``Lₙ/n`` towards ``H``.
  German's 26 letters 4.0629 bits, their words 4.10 on average, against 5.
* :mod:`key_exchange` — a secret agreed in public (the page ``keys``): Diffie
  and Hellman's exchange of 1976, ``K = g^(ab) mod p``, a power by squaring and
  multiplying with its steps counted, the base's powers until they come round,
  the listener's tries and Shanks' baby steps and giant steps, somebody in the
  middle who hands both her own number, a contest with safe primes of 5 to 26
  binary digits, the paper's estimate ``2b`` against ``2^(b/2)``. With 23 and
  5, 6 and 15 are called as 8 and 19 and give both 2.
* :mod:`eratosthenes` — how big is the earth (the page ``eratosthenes``): two
  upright metre sticks on a north–south line, their noon shadows ``tan(φ − δ)``,
  the ground between them on the WGS 84 ellipsoid and the girth ``D·360°/Δz``;
  the way from place to place and 5000 stadia instead; the girth's range by the
  reading; a near sun over a flat earth that throws the same two shadows, and the
  third stick that tells it from a ball. Syene and Alexandria 7.11° and 787.7 km
  apart: 39,893 km, of 40,007.863; the disc's sun 6311 km up.
* :mod:`logistic_growth` — growth that levels off (the page ``yeast``): Carlson's
  yeast of 1913 with Pearl's fit, the logistic ``dN/dt = r·N·(1 − N/K)`` solved
  exactly, and a steady harvest ``H`` taken from it, in closed form too: up to
  ``r·K/4`` it settles at ``K/2·(1 + √(1 − 4H/(r·K)))``, beyond it the flask runs
  empty. ``K`` 665, ``r`` 0.5355 an hour, half full after 7.82 h; 89 an hour
  lasts, 90 empties it at hour 122.8.
* :mod:`page_rank` — the surfer who throws dice (the page ``surfer``): Brin and
  Page's PageRank of 1998, a link followed with ``d = 0.85``, else a jump to any
  page: the shares by elimination, the rounds that near them by the factor ``d``,
  a seeded run whose counts near them as ``1/√n``, a link farm. Of Wikipedia's
  eleven pages B gets 38.4 %, C with a single link 34.3 %, E with six 8.1 %; six
  farm pages lift the last from 1.6 % to the first place with 21.4 %.
* :mod:`phyllotaxis` — the sunflower's spirals (the page ``sunflower``): Vogel's
  head of 1979, floret ``n`` at ``√n`` and ``n·α``; the two sets of spirals whose
  neighbours stand closest at the rim, 34 and 55 from 226 to 569 florets on the
  golden angle, and the narrowest place of the head, 84 % of a honeycomb's distance
  there, 58 % at 137.3°, 52 % at 137.6°; Douady and Couder's elements, each put where
  the earlier ones push least, which find 137.45° by themselves.
* :mod:`stellar_parallax` — how far is a star (the page ``parallax``): a near
  star's yearly ellipse ``p`` by ``p·|sin β|`` on its own motion, three photographs
  half a year apart that part the two, ``d = 1 au/tan p`` and its range by the
  parallax's error, for the eye, Bessel's heliometer, Hipparcos and Gaia. Six
  stars from Proxima, 0.768″ and 4.246 light-years, to Polaris, 0.0075″ and 433;
  61 Cygni 0.286″, 11.4 light-years.
* :mod:`travelling_salesman` — the shortest round trip (the page ``salesman``):
  every pin of a board once and back, ``(n − 1)!/2`` ways, tried one by one; the
  shortest for certain by Held and Karp's ``(n − 1)(n − 2)·2^(n−3)`` additions;
  the nearest pin next, two legs swapped (2-opt), a length no trip can go below.
  Ten Swiss towns: 181,440 ways, the shortest 768 km, from Zürich always to the
  nearest town 945 km; the TSPLIB's ``burma14`` 3323 km.
* :mod:`perceptron` — a machine that learns from its mistakes: Rosenblatt's
  perceptron of 1958 on dots of two kinds, three weights and a line that moves by
  the dot it got wrong; Novikoff's limit ``(R/γ)²`` with the margin worked out; a
  thousand dots it was never taught; 14 of the 16 colourings of four corners, the
  exclusive or only with a second layer set by hand. Twenty dots: 21 mistakes of
  107 possible; Raschka's hundred irises: 10, his weights to the last digit.
* :mod:`genetic_drift` — chance in heredity (the page ``drift``): Wright and
  Fisher's draw of ``2N`` gene copies from the last generation's, in Buri's 107
  bottles of fruit flies (1956) from a seed, a variant that helps nobody and harms
  nobody lost or taking over; the exact distribution and the mean times until a
  bottle is decided. The chance to take over is the share at the start, the
  mixedness falls by ``1 − 1/2N`` a generation. After 19 generations 82 of 107
  bottles still hold both with 16 flies, 50 with nine; Buri, with 16, counted 49.
* :mod:`shallow_water_wave` — the wave nobody notices at sea (the page ``tsunami``):
  a tsunami's ``c = √(g·h)``, one wave of it run by the linear shallow water
  equations from the deep sea up a rising floor to the coast, on cells as wide as
  it gets in a step; between Green's ``(h₁/h₂)^¼`` and the edge's
  ``2√h₁/(√h₁ + √h₂)``. Half a metre at 713 km/h over 4000 m is 1.78 m at 50 km/h
  over 20 m, 238 km of length become 17; Chile to Hilo 15.0 hours.
* :mod:`exoplanet_transit` — the shadow of another world (the page ``transit``): a
  planet before its star's disc, brighter in the middle, ring by ring, on Kepler's
  orbit seen ``j`` degrees out of its plane; the dip's depth and hours, the noise of
  ``N`` transits laid on top of one another, the star's wobble ``K``. HD 209458 b
  1.6 % for 3.05 hours every 3.52 days, an earth 104 millionths for 13.1 hours.
* :mod:`prime_sieve` — the sieve of primes (the page ``primes``): a table up to 1000 whose
  second, third, fifth numbers are struck out, which numbers are surely prime by then, and
  Euclid's product plus one, whose factors any list of primes lacks (30,031 = 59·509).
  25 primes up to 100, 78,498 up to a million, where ``li(x)`` says 78,628.
* :mod:`snow_avalanche` — when a slope lets go (the page ``avalanche``): a slab of snow
  on a weak layer, held by glue and friction until a crack takes the glue away; from then
  on it slides where ``tan ψ > µ``, whatever its depth, from 29.7° on for the mean of 34
  field tests. It breaks up after 20 m and flows with Voellmy's resistance, 50 km/h at 38°.
* :mod:`geyser_boiling` — why a geyser takes breaks (the page ``geyser``): a shaft 15 m deep
  fills at 5 l/s and is heated from below, its own weight keeping 116 °C from boiling; once
  the top boils, a splash of 2 m takes the weight off and the rest follows. The power set by
  Old Faithful's 92 minutes gives 66 after a short eruption; under 157 kW it only simmers.
* :mod:`raindrop_fall` — how fast rain falls (the page ``raindrop``): a drop's weight
  against van Boxel's drag, Stokes's law times one factor for the stirred air and one
  for the flattened drop, from rest by Runge–Kutta. 2 mm ends at 6.7 m/s, 95 % of it
  after 5.6 m, however high it came from; without air 198 m/s from 2 km.
* :mod:`geostrophic_wind` — the wind that goes round (the page ``lows``): air let go
  from rest round a low 20 hPa deep, pushed in by ``(1/ρ)·∂p/∂r``, aside by ``f·v``,
  ``f = 2Ω·sin φ``, held back by ``K·v``, by Runge–Kutta over three days. At 47.5° it
  circles and comes no nearer than 388 km without drag; on the equator it is in the middle
  after 6.7 hours. Along straight isobars ``v = (1/ρf)·∂p/∂n``, turned by ``tan α = K/f``.
* :mod:`map_colouring` — four colours are enough (the page ``fourcolours``): Switzerland's 26
  cantons on a sheet of hexagons, two small maps and drawn ones, painted by the rule of the
  first free colour in three orders (five, six and four colours for Switzerland) or by a
  search that takes back, and the number of colourings: 6,314,112 with four, none with three.
* :mod:`thunder_roll` — why thunder rolls (the page ``thunder``): a jagged channel up to
  5 km and on through the cloud, heard piece by piece at ``r/c``: 3 km away 8.6 s of
  thunder, 27 s with 8 km more in the cloud. Its pearls' ``1/r²`` added up tenth by tenth
  of a second make a stretch across the line of sight a clap, one along it a rumble;
  below Few's ``h = l²·Γ/(4·T₀)`` nothing is heard, from 24.5 km on not even the top.
* :mod:`waiting_queue` — why one always waits (the page ``queue``): customers by chance at
  one to four tills, in one line or a line at each. ``ρ/(1 − ρ)`` people at one till, nine
  when it is busy nine tenths of its time, none waiting where all goes by the clock; Erlang's
  C formula for several; a day of ten hours from a seed, and the mean of all such days.
* :mod:`phantom_jam` — the jam out of nothing (the page ``jam``): Nagel and Schreckenberg's
  cars on a ring of 120 cells, each braking only for the one ahead and dawdling by chance.
  Twenty cars at 135 km/h where nobody dawdles, 73 with 30 % dawdling, four of them
  standing on average; a jam runs backwards at ``27·(1 − p)`` km/h, 18.9 at 30 %.
* :mod:`bird_flock` — the flock without a leader (the page ``flock``): Vicsek and others'
  birds, 400 of them, each taking over the mean heading of its seven nearest, or of all within
  sight, give or take an error. By itself the flock agrees on a heading, 91 % of the birds'
  way at ±20°; pulled apart at ±40° the order falls from 89 to 33 % within sight and stays
  75 % with the seven. Its headings are arrows turned by a series, so the port flies bit for bit.
* :mod:`sap_ascent` — how the water gets up the tree (the page ``tree``): the pull at a
  height is the soil's, the thread's weight ``ρ·g·h`` and the friction in tubes that widen
  downwards, ``5.62 µm·(L/1 cm)^0.26``. A pore of 10 nm in a leaf bears 145.5 bar; a redwood
  of 110 m needs 18.4 at noon, 13.8 at night, and its threads begin to tear at 116 m.
* :mod:`bat_echolocation` — seeing with the ears (the page ``bat``): a bat flying at an insect
  in the dark, the echo back after ``2d/(c + v)``, 5.9 ms a metre; heard while the sonar
  equation (the call's level, a hard ball's target strength, the spreading and ISO 9613-1's
  absorption twice) leaves 20 dB: 3.1 m for a ball of 1 cm at 45 kHz and 120 dB; and calls
  that follow each other three echo delays apart, 170 a second at most.
* :mod:`waggle_dance` — the dance that shows the way (the page ``waggle``): a honey bee's
  waggle run, at the angle ``b − A`` from straight up for flowers at the bearing ``b`` and the
  sun at ``A`` (the sundial's), and longer the further they are, Kohl and Rutschmann's two
  straight lines: 1.72 s for 1 km. Dances scatter by 11.6° in direction, 200 m to either side
  at 1 km. At noon in June the dance for one place turns 33° in an hour, at seven 10°.
* :mod:`seismic_shadow` — the shadow of the earth's core (the page ``core``): rays through the
  IASPEI 1991 model by Bullen's shells, ``p = r·sin i/v``. A liquid core leaves a ring from 98°
  to 144° without a P wave and none of the S waves from 99° on; the inner core throws P waves
  back into it from 114° on; with no core at all every place hears both.
* :mod:`eight_queens` — eight queens at peace (the page ``queens``): queens on a board of 2 to
  10 rows, none on a line with another, by hand or by a search that goes row by row and turns
  back at the first clash. Eight queens: 92 solutions, 12 with turned and mirrored ones counted
  once, among 4,426,165,368 ways to put them down; the search passes through 2057 boards.
* :mod:`binary_search` — a million in twenty questions (the page ``halving``): a whole number
  from 1 to ``n`` found by "greater than ``m``?", ``⌈log₂ n⌉`` questions by halving and never
  fewer for certain, 19.95 on average for a million; other places to cut, 24.8 at a quarter;
  an answerer who settles on no number; and 25 questions where one answer may be a lie (Pelc).
* :mod:`image_cosines` — a picture made of waves (the page ``pixels``): blocks of 8 by 8 points
  taken apart into 64 cosine waves, rounded by the JPEG standard's table and a quality, and the
  bits its Huffman code needs. The pictures, drawn as arithmetic, are :mod:`image_pictures`.
* :mod:`letter_babble` — the text nobody wrote (the page ``babble``): letters drawn with the
  odds a text gives them after the none to eight before, Shannon's series of approximations;
  how much each leaves open, which words the text has and which passages are copied from it.
* :mod:`check_digit` — the last digit keeps watch (the page ``barcode``): the sum of an
  EAN-13 number, each digit counted once or three times in turn, the last digit that makes it a
  multiple of ten, and the 95 modules of its bars; every slip gone through under five rules. One
  wrong digit is always noticed, two neighbours changed over unless they differ by five.
* :mod:`euler_bridges` — seven bridges, one walk (the page ``bridges``): a net of up to six
  places and sixteen bridges, and by the number of bridges at each place whether a walk crosses
  every one just once (Euler); the walk (Hierholzer), how many there are, and the fewest bridges
  to cross twice. Königsberg: 5, 3, 3 and 3, no walk among 372; one bridge more or less, and
  there is one.
* :mod:`ground_temperature` — the year's warmth in the ground (the page ``cellar``): the air's
  yearly swing sinks as ``A·e^(−z/d)·cos(ωt − z/d)``, ``d = √(κP/π)``; in the rock of Edinburgh's
  Calton Hill 41 % of it is left at 2.5 m, 52 days late, and at 8.8 m, half a year late, 4.3 %.
  The rock's ``κ`` from Kelvin's swings alone gives the delay he found, 141.4 days for 140.9.
* :mod:`stable_matching` — who goes with whom (the page ``matching``): 2 to 6 apprentices and as
  many firms, a list of wishes each; who would rather have each other, every stable placing,
  and Gale and Shapley's round of asking and putting off, which finds the best for those who
  ask; for a hundred on each side, on which place of the own list a partner is found.
* :mod:`seat_apportionment` — there are no half seats (the page ``seats``): four lists' votes
  shared out as 1 to 60 seats by the largest remainder, D'Hondt or Sainte-Laguë; where one seat
  more costs a list one, where a list lies outside its rounded share; the states after the
  census of 1880, the National Council of 2023, and whom a rule favours.
* :mod:`hydrogen_lines` — light gives the element away (the page ``balmer``): hydrogen's
  jumps from step to step, ``1/λ = R_H·(1/n² − 1/m²)``, in vacuum and in air, 0.009 nm off
  the measured red line; the lines NIST has for five lamps, 18 dark ones of the sun, and how
  many of an element's have one in a light: hydrogen's four and sodium's two in the sun,
  helium's none, and one of neon's 26 by chance, 0.06 nm beside one of iron's.
* :mod:`turing_machine` — the machine of four rules (the page ``turing``): a head on a
  tape of 0 and 1 and up to six cards of two rules each; the longest ways, 6, 21, 107
  and 47,176,870 steps with two to five cards (the last added up from its laps); all
  20,736 machines of two cards decided, 9,784 of which stop; whether one stops, as
  far as 2,000 steps can tell.
* :mod:`enzyme_kinetics` — a helper with only two hands (the page ``enzyme``): Michaelis
  and Menten's invertase, busy the share ``S/(S + K_m·(1 + F/K_F))`` of its time, half of
  it at 16.7 mM of sugar; its places one by one, by chance from a seed; and their jars of
  1913 by their own integral, 29 readings 1.8 percentage points off on average (root mean
  square). Twice the sugar is 1.81 times as fast at 2 mM, 1.03 times at 256.
* :mod:`dna_copies` — from one to billions (the page ``copies``): a piece of DNA copied
  round after round, ``N → N·(1 + e)`` until the starters are used up, 3.6·10¹² copies in
  the tube; the four kinds of double piece, ``2ⁿ − 2n`` of the wanted length alone; and
  the round of light, 34 from one piece, 3.32 rounds later for a tenth of the start,
  beside 24 measured readings 0.18 rounds off their line (root mean square).
* :mod:`mendel_peas` — Mendel's peas (the page ``peas``): two copies of a gene a pea, one
  from each parent by chance, wrinkled only with two ``r``. A pod of eight children, and up
  to 7324 peas of one of them, sown and left to itself (a quarter wrinkled) or dusted by a
  wrinkled one (half); how far chance throws a harvest off, 37 of 1831, and how often a
  hidden ``r`` stays unseen, 5.6 % of the time after ten peas.
* :mod:`peppered_moth` — the moth that turned black (the page ``moth``): one gene, the
  dark version dominant, selection year by year ``q' = w·q/(w + (1 − w)·p²)`` and pale
  newcomers, 1848 to 2048. Haldane's 50 % more young bring 1 % dark moths to half in 12
  years and to 99 % in 45; newcomers of 3 % a year hold 9 % pale ones, ``m·w/(w − 1)``;
  2.4 percentage points off the 40 counts at Caldy Common (root mean square), to which it
  was fitted. Recessive, the same gene would need 2020 years for half, not 16.
* :mod:`binary_adder` — reckoning with switches (the page ``adder``): two numbers of
  four binary places through a row of five gates or nine NAND a place, one gate
  a step; the carry runs from place to place, ``2n + 1`` steps at the most, the
  four lamps count modulo 16 or as two's complement; the longest carry of two
  40-place numbers is 4.62 places on average (Burks, Goldstine, von Neumann).
* :mod:`oxygen_binding` — how blood loads and unloads oxygen (the page ``oxygen``):
  Hill's ``S = p^n/(p50^n + p^n)`` with ``p50`` 26.6 mmHg and ``n`` 2.7, shifted by
  acid, between the lung's pressure (West's air over the height, the alveolar
  gas equation) and the tissue's. 97.5 % loaded at sea level, 75.1 % left at 40
  mmHg, 45.2 ml of oxygen a litre handed over; 156.9 ml in a working muscle.
* :mod:`glacier_flow` — the glacier flows (the page ``glacier``): ice that gives way at
  ``A·τ³`` under its own weight, ``2A/4·(f·ρ·g·sin α)³·(H⁴ − d⁴)`` fast, in a valley of
  half-round section (``f = ½``, Nye's exact solution) or on a wide field; softer the
  nearer it is to melting, frozen to its bed below that, sliding on it at 0 °C. 800 m on
  2.7° with 28 % of sliding move 205 m a year; the Great Aletsch Glacier was measured at
  199. Half as thick is a sixteenth as fast.
* :mod:`caffeine_kinetics` — how long the coffee lasts (the page ``dose``): a day's
  cups in one compartment with a first-order uptake, each cup's two exponentials
  ``(F·D/V)·ka/(ka − ke)·(e^(−ke·t) − e^(−ka·t))`` added up, the day repeated as a
  geometric series. ``V`` 0.671 L/kg, the half-life 4 h: 90 mg peak at 45 min with
  1.67 mg/L, three cups from 07:00 every six hours leave 68 mg in the body at 23:00,
  half of the last cup.
* :mod:`radiocarbon` — how old Ötzi is (the page ``carbon``): the age ``−8033·ln F`` of
  the share of carbon-14 left, from a run of counts drawn from a seed, decays in Zagreb's
  counter or atoms in an accelerator, with its error ``8033·σ_F/F``; and the calendar
  years that fit it on a piece of IntCal20 (:mod:`radiocarbon_curve`). The ETH's
  4550 ± 27 years mean 3361 to 3111 BC; a counter ends at some 52,000 years in 20 hours.
* :mod:`isostasy` — why mountains have roots (the page ``iceberg``): a block afloat on
  something heavier, ``b = h·ρ/(ρu − ρ)`` below for ``h`` above; a slice ``e`` off its top
  leaves it ``e·(1 − ρ/ρu)`` lower, a sixth for the crust on the mantle (Airy); an ice
  sheet's dent ``H·ρi/ρM`` and the land's rise after it, ``τ = 4πη/(ρM·g·λ)`` (Haskell).
  89.5 % of an iceberg is under water; 2.5 km of mountain stand on 12.5 km of root;
  Scandinavia rises by 10.5 mm a year, 11 are measured.
* :mod:`terrella` — the terrella (Birkeland's magnetised globe, Störmer's
  theory): electrons from a stream on one side flown through a dipole's field
  by Boris's rotation, ``dv̂/ds = (q/p)·v̂ × B``, until they strike the globe or
  fly off; Störmer's length ``C_st = √(μ₀M|q|/(4πp))`` and his boundary
  ``r = C_st·cos²λ/(1 + √(1 + cos³λ))``, below whose latitude none strikes.
* :mod:`superconductor` — the floating superconductor (Kordyuk's frozen images,
  1998): a point dipole over a flat, ideally hard superconductor cooled at
  ``z₀``, ``F = 3μ₀μ²/(2π)·[1/(2z)⁴ − 1/(z + z₀)⁴]``, the mirror image's push
  less the frozen image's pull; the disc floating or hanging where it carries
  its weight, halved, the strongest pull at ``z₀/(2^{4/5} − 1)``, the bounce
  ``√(k/m)/2π``; above 93 K it falls.
* :mod:`eddy_sorter` — the coin sorter (the page ``coins``): Reitz's lift and
  drag on a thin plate under a moving dipole (1970), ``F_D = (w/v)·F_L``,
  ``w = 2/(μ₀σd)``; each coin a piece of that plate while the magnet's axis
  is under it, its run solved in closed form, slow sweeps giving speeds in
  proportion to ``σ/ρ``; its flight onto a tray; a steel coin pulled, not thrown.
* :mod:`analemmatic_sundial` — the sundial you stand in (the page ``sundial``): hour
  marks on an ellipse of half-axes ``M`` and ``M·sin φ``, the person standing
  at ``M·tan δ·cos φ`` for the day's declination, so the shadow's line crosses
  the ellipse at the true local time; the Sun by the USNO's approximate
  coordinates, the equation of time ``q − α``, Winterthur's clock 25 minutes
  ahead of its mean sun (an hour more in summer time).
* :mod:`ink_fractal` — the branching ink (the page ``ink``): diffusion-limited
  aggregation (Witten and Sander 1981) on a square lattice, walkers launched on
  a ring five spacings beyond the cluster, removed at three times that, far
  steps taken at once as two binomial counts, all from Mulberry32; the
  dimension from ``ln N`` against ``ln R_g``; the ink's fastest-growing ripple
  ``λc = π·b·√(σ/(µ·V))`` and Saffman and Taylor's finger of width one half.
* :mod:`hermann_grid` — the sparkling grid (the page ``hermann``, Hermann
  1870): a white grid on black filtered by a difference of Gaussians of equal
  weight, the surround four times the centre, the centre's diameter
  Spillmann's 4.5′ at the fovea, 1.7° at 15° out; the straight grid in closed
  form, ``a_s(x)·a_s(y) − a_c(x)·a_c(y)``, discs and wavy lines on a raster
  filtered exactly per cell: darker crossings where the centre is about as
  wide as a line, none where one looks, the same with wavy lines.
* :mod:`echo_tube` — the echo tube (the page ``echo``): a call into a tube
  open at its far end, back after ``2L/c``; the walls damp it by Kirchhoff's
  ``α = (1/(a·c))·√(π·f·ν)·(1 + (γ − 1)/√Pr)``, the open end lets the highs out
  (Silva et al.'s fit to Levine and Schwinger, ``|R| = 1 − (ka)²/2``, ``0.6133·a``);
  above ``f_c = 1.841·c/(π·d)`` the first cross mode comes back at
  ``c·√(1 − (f_c/f)²)``, a clap's falling whistle; the echo in time by an
  inverse transform of its own.
* :mod:`drinking_bird` — the drinking bird (the page ``bird``): a heat engine
  between the air and the wet head; the wet bulb from Stull's psychrometric
  equation, dichloromethane's vapour by Antoine's, ``p(T) − p(T_h) = ρ·g·z``;
  Güémez et al.'s bird, whose head cools towards the wet bulb as a first-order
  system and tips at ``z = L + d/2``, a dip every ``τ·ln((T₀ − T_w)/(T_k −
  T_w))`` plus a second; in saturated air it stands still.
* :mod:`vestibular` — sinking with closed eyes (the page ``sinking``): the
  inner ear feels the specific force ``g + a``; an acceleration under 0.067
  m/s² goes unnoticed (Nesti et al. 2014), and the felt speed leaks as
  ``dv̂/dt = â − v̂/τ``, τ = 2 s (the somatogravic illusion's); a platform's
  start, steady sinking and braking in closed form, so its stop is felt as
  rising.
* :mod:`depth_amplifier` — the depth amplifier (the page ``depth``): mirrors
  set the eyes' viewpoints ``b`` apart instead of ``e`` = 65 mm; the lines of
  sight meet at ``2·atan(b/(2D))``, every disparity ``b/e`` times larger, read
  by a brain that knows only ``e`` as a world shrunk by ``e/b`` (Helmholtz's
  telestereoscope, 1857); stereo vision reaches ``b/(2·tan(η/2))``, 447 m for
  the eyes, 20.6 km for 3 m at 30″. Closed forms.
* :mod:`fire_whirl` — the fire whirl (the page ``tornado``): slats at the
  angle ``α`` give the inflow the circulation ``Γ = 2πR·u·tan α``, carried in
  as a Rankine vortex round a core as wide as the burner, stable by Rayleigh's
  criterion; the flame without swirl by Heskestad's ``0.235·Q^(2/5) −
  1.02·D``, the whirl by Hartl, Blackburn & Smits' ``H = 3.4·D·√Γ*``, the
  taller of the two shown. Closed forms.
* :mod:`birthday` — the birthday paradox (the page ``birthday``): ``n`` people
  share no birthday with ``∏(1 − k/365)``, 23 the fewest for even odds; three
  on a day from 88, someone with yours from 253 others; any days, the births in
  the United States too, built day by day, ``Q_k ← Q_k + Σ C(k, j)·p^j·Q_{k−j}``;
  the first match at ``1 + Q(365)`` = 24.62 on average; rooms filled by
  Mulberry32.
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
* :mod:`eye_accommodation` — when an eye sees sharply (the page ``eye``): Emsley's
  reduced eye of 60 dioptres, 22.22 mm long, or longer or shorter by some
  millimetres; what its lens adds at an age, a glass 12 mm in front, and the disc a
  point becomes where the light does not meet on the retina. 1.5 mm too long: −3.79
  dioptres, sharp to 26 cm, a star 1.7 moons wide, a glass of −4.
* :mod:`hotspot_track` — the island drifts away (the page ``hawaii``): Clague and Dalrymple's
  37 ages along the Hawaiian-Emperor chain, a stiff plate turning over a hot spot that stays,
  and the least-squares line of age over distance: 86 ± 3 mm a year for the Hawaiian chain,
  where the satellites measure 72 today. The best slide still misses by some 200 km.
* :mod:`retrograde_loop` — the planet that turns back (the page ``retrograde``): the earth
  and Venus, Mars or Jupiter on JPL's ellipses, the line of sight between them, and the
  loop it draws among the stars: Mars turned back from 10 January to 1 April 2027, 81
  days and 19.5°; on circles it would be 73 days and 15.9°, every 780 days.
* :mod:`expanding_universe` — everything flies away from us (the page ``hubble``): a field
  of galaxies whose distances all grow by one factor, by the flat universe with Planck's
  matter; from every one of them the others recede by ``v = H₀·d``. Hubble's 24 nebulae of
  1929 and the best line through them, 424 km/s per Mpc; ``1/H₀`` and the age, 13.8.
* :mod:`sleep_two_process` — why one gets tired (the page ``sleep``): Borbély's two
  processes with Daan's numbers, a pressure that climbs awake (18.18 h) and falls
  asleep (4.2 h) between two thresholds the inner clock moves; a week with a vigil, a
  nap, night shifts or a flight in it, in closed form from one meeting to the next.
  Asleep from 22:57 to 7:00; to bed at 7:00 after a night without sleep, for 4.2 h.
* :mod:`water_electrolysis` — water taken apart into two gases (the page ``electrolysis``):
  Faraday's law for two wires in one current, two electrons a molecule of hydrogen and four
  one of oxygen, so twice the gas over one of them; 50 mL from half an ampere in 13.4
  minutes; the least voltage, 1.229 V, and the 50.5 kWh a kilogram takes at 1.9 V.
* :mod:`voltaic_cell` — current from a lemon (the page ``voltaic``): two metals in citric acid
  with the voltages Goodisman read (zinc and copper 0.914 V, not the Daniell cell's 1.10 V),
  lemons in a row, each with an inner resistance, so the current never passes ``E/r``; a red or
  white diode, a torch bulb that would take thousands of lemons; Faraday's law for the zinc
  gone, Nernst's for what dissolved zinc does and dissolved copper does not.
* :mod:`corrosion_cell` — the zinc that gives itself up (the page ``rust``): a scratched sheet
  under a drop, bare or coated with zinc or tin; oxygen's limited current against Tafel's
  equation for iron and zinc, and the potential along the drop, so zinc keeps the iron at some
  30 millionths of its loss and tin makes it ten times as fast (2 mm, sea water); in rain
  the zinc reaches a scratch of 2.4 mm; 85 µm of zinc last 87 years in the open.
* :mod:`electron_interference` — one electron after another (the page ``electrons``): electrons
  sent singly at two slits 272 nm apart, each one dot on a film; the wave ``h/p`` with
  relativity (50 pm at 600 V, 5.4 pm at 50 kV), the chance of a dot with its stripes, the
  contrast ``√(1 − D²)`` left once the way can be known, and the dots drawn one by one.
* :mod:`quantum_tunnel` — through the wall (the page ``tunnel``): an electron of 4 eV at a wall
  of 5 eV and half a nanometre, its wave stepped by Crank and Nicolson's rule, the share through
  a rectangular wall in closed form and averaged over the packet (17 of 1000), the ball that
  always rolls back, and a tenfold of the share for every tenth of a nanometre where 5 eV are
  missing, as under a scanning tunnelling microscope.
* :mod:`photoelectric` — light knocks electrons out (the page ``photoeffect``): Einstein's
  ``K = h·f − W`` for a metal plate in an empty tube; zinc's edge at 288 nm, so a hundred
  milliwatts of red free nothing and a microwatt at 254 nm frees 440 million a second; the
  voltage that stops the fastest beside Millikan's six readings of 1916, 0.05 V off at most;
  the wait an even wave would mean, nearly two hours.
* :mod:`rutherford_scattering` — the shot that came back (the page ``goldfoil``): alphas of
  7.7 MeV at a gold leaf of 0.4 µm, one in 62,000 turned back; Rutherford's
  ``tan(φ/2) = d/(2p)``, ``d`` = 29.5 fm, and the same path through a ball of charge of any
  size: only one smaller than ``3d/2``, 44 fm, sends any back, and the charge spread over the
  whole atom turns none by more than 0.012°. Beside Geiger and Marsden's counts of 1913.
* :mod:`haber_equilibrium` — bread from the air (the page ``ammonia``): how much ammonia
  nitrogen and hydrogen make over hot iron, at most (Gillespie and Beattie's equation, 0.2
  percentage points off twenty measured shares) and in the time there is (Temkin and Pyzhev's);
  at 200 atm and 0.2 s the most at 493 °C, 17 %: colder is too slow, hotter too much falls apart.
* :mod:`acid_titration` — the drop that turns it all (the page ``titration``): one equation
  of charges for hydrochloric or acetic acid under drops of lye; drop 500 of 25 mL at
  0.1 mol/L takes the last acid, the pH goes 4.00, 7.00, 10.00 over two drops (vinegar's
  acid 7.45, 8.73, 10.00), and phenolphthalein, pink only without both its hydrogens, goes
  from nothing to 74 % at drop 501; methyl orange turns at 23 in acetic acid, no use there.
* :mod:`decay_chain` — the gas in the cellar (the page ``radon``): radon-222 and its three
  short-lived children in one well mixed box, fed from the ground, aired and falling apart,
  Bateman's chain with an inflow, solved exactly; UNSCEAR's model house 55.6 Bq/m³ at one air
  change an hour, 437 at a tenth, 6089 sealed; airing takes as much as the decay at one air
  change in five and a half days.
* :mod:`arrhenius_rate` — cold slows the glow (the page ``glowstick``): Arrhenius's
  equation and a first-order fading; a glow stick at 60 °C is 88 times as bright as one at
  0 °C, for minutes instead of hours, and both give the same light in all.
* :mod:`candle_flame` — where the wax goes (the page ``candle``): a gram of paraffin takes
  3.45 g of oxygen from the air and becomes 3.12 g of carbon dioxide and 1.33 g of water;
  the balance falls in the open, rises by the oxygen where the fumes are caught, and stands
  still under a closed glass, where the flame is out at 14 % of oxygen, 48 s in 3 L.
* :mod:`bell_inequality` — two coins that made no agreement (the page ``entangled``): the
  Clauser–Horne–Shimony–Holt inequality as a game two partners play without a word; none of
  the sixteen pairs of plans wins more than three rounds in four, an entangled pair
  ``cos²(π/8)``, 85 in a hundred, and each partner's own coin stays fair, so nothing can be
  sent by it; the best plan does as well as Delft's 196 of 245 rounds in 3.9 % of the tries.
* :mod:`crystal_diffraction` — the pattern behind the crystal (the page ``bragg``): the waves
  of a small round grain's atoms added up over a film, for rock salt seen along its cube's
  edge, a layer of graphite, a Penrose tiling and glass; Bragg's ``2d·sin θ = λ`` (31.7° for
  salt's first dot in copper's rays), the dot's width ``1.029·λ/(D·cos θ)``, and Ewald's circle.
* :mod:`quantum_dots` — the colour comes from the size (the page ``quantumdot``): cadmium
  selenide's measured curve, 483 nm at 2.2 nm across, 640 at 6.95; beside it the electron
  and the hole in a box, ``E = E_g + h²/(8R²)·(1/m_e + 1/m_h) − 1.8·e²/(4πε₀εR)``, 0.04 eV
  too high at 7 nm, 0.97 at 3; 2393 atoms in a grain of 5 nm.
* :mod:`quantum_key` — the eavesdropper who gives herself away (the page ``photonkey``): a key
  sent in single photons after Bennett and Brassard 1984, half of them kept; who reads them all
  spoils a quarter of those however her filter stands, unseen in ``n`` bits compared with
  ``(3/4)ⁿ``; errors up to 11 % leave a key of ``1 − 2h(e)`` (Shor and Preskill 2000).
* :mod:`stern_gerlach` — up or down, never between (the page ``spin``): silver atoms from an
  oven at 1000 °C past 3.5 cm of magnet with 10 T/cm land in two lines, 0.19 mm apart in the
  model (Gerlach and Stern 1922: 0.20 mm), 7 % of them where the beam lands without a field;
  little arrows that may point anywhere would leave 35 % there. Up to three magnets in a row,
  from one to the next ``cos²(θ/2)``: up, sideways, up again, and one half comes out down.
* :mod:`freezing_point` — why salt melts ice (the page ``saltice``): a hundred grams of ice
  in a glass that lets no heat in, brine's measured freezing curve and the balance of heat;
  from 0 °C, 4.4 g of salt take it to −21.1 °C with 14 g of ice melted, and no salt takes it
  further; on the road a gram of salt melts 11.7 g of ice at −5 °C, 6.1 g at −10 °C.
* :mod:`sphere_packing` — balls that order themselves (the page ``packing``): 195 equal
  hard discs in a tipped tray, shaken by Metropolis' rule from a seeded draw; they come to
  rest in rows, each with six neighbours, 90.7 % of the plane covered at best. After a stop
  at once 38 % of the balls inside have their six, after eight seconds of fading 84 %, the
  rest being cracks and gaps between grains; in space the same rows fill 74.05 %.
* :mod:`osmotic_pressure` — the egg that grows in water (the page ``osmosis``): van 't Hoff's
  ``Π = c·R·T`` and a skin that lets only water through, round an egg without its shell, a red
  blood cell and a leaf cell with its wall; in water the egg goes from 75.5 to 110 g in a day,
  the red cell bursts below 4.6 g of salt in a litre, and the leaf cell loses its last bar of
  turgor at 5.8 g: that is when the salad goes limp.
* :mod:`laser_threshold` — light that makes light (the page ``laser``): 120 atoms between two
  mirrors, one of them letting half the light out; Einstein's called flashes and the rate
  equations' steady state beside the same box played with seeded dice. From 0.41 lifts of an atom
  a lifetime on, what a photon calls makes up for the mirror: at 1.0 the beam holds 27 photons, 96
  of a hundred called; a lamp's light has one called in some 3400.
* :mod:`distillation` — two liquids boiled apart (the page ``still``): Raoult's law with van
  Laar's coefficients, the vapour caught and boiled again, a step of McCabe and Thiele's
  staircase each; a wine of 10 per cent by weight makes 51, 78, 85 and creeps up to 96.5 (95.6
  measured), where ethanol and water boil over together at 78.2 °C; benzene and toluene, which
  are alike, come apart as far as one likes, 99.4 per cent after eight boilings.
* :mod:`paper_chromatography` — the black pen drawn apart by water (the page
  ``chromatography``): water climbs a strip as the root of the time, 130 mm in half an hour,
  and at every half millimetre each dye molecule rides or stays by lot; two dyes' distance
  grows as the way, their spots only as its root, so the pen's three are apart after 26
  minutes. The pens are invented.
* :mod:`radiation_shield` — paper, sheet metal or lead (the page ``shielding``): americium's
  alphas, yttrium's betas and caesium's gammas at one plate. The alphas all end after 41 mm of
  air or half a sheet of paper, the betas thin out and end after 4.1 mm of aluminium, the
  gammas are halved by every 5.5 mm of lead and never brought to naught; ray by ray from a seed.
* :mod:`soap_micelles` — how soap carries grease into water (the page ``soap``): sodium alkyl
  sulfates by the law of mass action; up to 8.2 mmol/L (2.4 g/L, a tail of twelve) every
  molecule swims alone, beyond it nearly all go into balls of 56 with room for two molecules of
  oil each; each carbon more in the tail halves the limit (Mukerjee and Mysels's list).
* :mod:`chain_reaction` — the chain reaction on a leash (the page ``reactor``): point kinetics
  with uranium-235's six groups of latecomers, 6.5 of a thousand neutrons; with 1001 following on
  a thousand the power doubles in 38 s, without the latecomers in 0.07 s; from 1006.5 on the
  chain no longer waits for them; and one term for the brake of warmth.
* :mod:`binding_energy` — why the sun shines (the page ``binding``): nuclei joined or split on a
  pair of scales, from AME2020's masses (:mod:`nuclide_masses`). Four hydrogen atoms make a helium
  atom 0.71 % lighter, 26.73 MeV; two iron nuclei joined would cost 30.6 MeV; split in two, every
  nucleus gives energy from 93 nucleons on; and the sun loses 4.26 million tonnes a second.
* :mod:`chain_growth` — a thread out of a beaker (the page ``polymer``): 1200 molecules of two
  kinds, a hand at each end, join at random, counted; every join leaves one molecule fewer, so
  ninety in a hundred hands taken make chains of 10 (Carothers), ninety-nine chains of 100, and
  nylon 6,6 passes the 10,000 of Carothers' patent at 98.9; one hand in a hundred too few and the
  mean stops at 199; with the red molecules three-handed one net appears at 70.7 (Flory and
  Stockmayer).
* :mod:`electron_repulsion` — why water is bent (the page ``molecules``): two to six pairs of
  electrons as points on a ball that push one another away, a lone one 1.25 times as hard as a
  bond, come to rest by steepest descent; water ends at 104.4° (104.48 measured), ammonia at
  106.7 (106.67), without lone pairs water would be straight. Xenon tetrafluoride's flat square
  comes out wrong: a rule, no law.
* :mod:`paul_trap` — an atom afloat (the page ``iontrap``): one ion between four rods. In
  a still field it meets a rod after 36 ns; in one that flips 23.5 million times a second it stays,
  up to ``q = 0.908`` of Mathieu's equation, 2624 V for calcium-40, stepped flip by flip; the slow
  swing, the bowl the flipping amounts to, and two ions 5 µm apart.
* :mod:`caesars_breath` — Caesar's last breath (the page ``breath``): half a litre of air mixed
  evenly into the 1.07·10⁴⁴ molecules of the atmosphere, so that 1.5 of its molecules come back
  in every breath, by Poisson at least one in 77 of 100; a drop in Lake Constance (1700 in every
  drop of it) and Kelvin's glass in the sea, a thousand and not his hundred.
* :mod:`hydrogen_orbitals` — where is the electron? (the page ``orbitals``): hydrogen's states up
  to the fourth step from Laguerre's and Legendre's polynomials, looks drawn from ``|ψ|²``; the
  lowest state's cloud is densest at the nucleus, its likeliest distance one Bohr radius, 52.9 pm,
  the mean 79.4, nine looks in ten within 141; ``n − l − 1`` empty shells; Bohr's circles are the
  likeliest distances where ``l = n − 1``.
* :mod:`henry_soda` — why the bottle fizzes (the page ``soda``): Henry's law with its temperature
  and a neck of 40 millilitres, so 7 g of carbon dioxide in a litre press with 4.0 bar at 20 °C and
  6.8 at 45; opened, a bubble grows only from a hollow above 0.5 µm, scratches of 5 µm stop giving
  any after 36 minutes with 2.2 g still dissolved, and a half-empty bottle shut again loses more
  than half of what is left to its neck.
* :mod:`carbonate_water` — scale in the kettle, stone in the cave (the page ``limescale``): the
  water between limestone and air by Plummer and Busenberg's constants and one balance of charges;
  2 % of carbon dioxide in the soil let a litre at 10 °C carry 273 mg of stone, 0.1 % in the cave
  94 and the kettle at 90 °C 22; the rest falls out, at most 92 g a year from a litre a day.
* :mod:`oil_monolayer` — how thin is thin (the page ``oilfilm``): oil spreads on water until it is
  one molecule high, 1.12 nm for oleic acid and 1.30 for olive oil's triolein (Langmuir 1917), so a
  volume over an area measures a molecule: 10 nL in a dish, Rayleigh's tub, Franklin's teaspoon on
  half an acre; a diameter a tenth too wide makes a mole's molecules 1.77 times as many.
* :mod:`blackbody_glow` — why glowing things turn red and then white (the page ``glow``): Planck's
  law beside the old account, whose light at 300 K outshines the sun's surface; a blue portion
  costs 29 kT at 1100 K, a red one 20, so red leads 1218 times; green leads from some 4860 to
  5830 K only, red and blue then within a fifth of it, so the sum is white; the colour by the
  CIE's observer, the visible share and the lumens a watt.
* :mod:`optical_rotation` — sugar turns the light (the page ``sugarlight``): Biot's law with
  Drude's dispersion; half a gram of cane sugar in a millilitre turns red by 286° and blue by
  579° in a metre, so the light scattered to the side stands in coloured, leaning stripes;
  the mirror molecule turns the other way, half and half not at all.
* :mod:`alkane_isomers` — same formula, another shape (the page ``isomers``): the carbon skeletons
  of the alkanes, told apart by a name in brackets, built one by one up to twelve atoms and counted
  without building up to thirty (4,111,846,763), with Wiener's formula for their boiling points.
* :mod:`ozone_cycle` — the thin shield (the page ``ozone``): the ozone over the ground in sixty
  layers, made and unmade by the sun's ultraviolet; Chapman's four reactions of 1930 alone pile up
  656 Dobson units, nitrogen oxides and the rising air leave 255, two and a half millimetres that
  let 6 % of the light of 300 nm through; built from nothing in some twenty days; chlorine takes
  29 % of the ozone at 40 km and 0.6 % of the whole, the polar clouds' hole left out.
* :mod:`shell_filling` — why the table has such gaps (the page ``periodic``): ``2(2l + 1)`` seats a
  room, filled by ``n + l``, end the rows at 2, 10, 18, 36, 54, 86 and 118; level after level it would
  be 28 instead of 18. NIST's ground states sit otherwise in 20 of 108 elements; its ionisation
  energies fall from neon's 21.6 to sodium's 5.1 eV, whose outermost electron feels 2.2 of the 11
  charges by Slater's rules.
* :mod:`touchscreen` — the finger in the field (the page ``touch``): wires crossing under glass; a
  finger draws part of each crossing's field to earth, 230 of 1000 fF right under it; a glove of 1 mm
  leaves 39 % of that reading, under a threshold of half; the centre of gravity of nine crossings finds
  the finger to a tenth of a millimetre between wires 5 mm apart; rows and columns alone find ghosts.
* :mod:`gear_teeth` — why gear teeth are curved (the page ``gears``): flanks unwound like a string from
  a circle touch along one straight line, so 18 teeth turn 36 at half their speed at every moment;
  round pegs let the second wheel lag to 97.1 % and leap to 103.3 %. The curved ones rub too, except
  where they meet on the axes' line.
* :mod:`planetary_gear` — three gears in one hub (the page ``planetary``): sun, planets and ring,
  ``N_s·ω_s + N_r·ω_r = (N_s + N_r)·ω_c``; with 20 and 60 teeth and the sun held the wheel turns
  0.75 or 1.33 times, with the ring held 0.25, with the carrier held a third backwards; the axle
  holds the difference of the torques, and planets stand evenly where ``(N_s + N_r)/n`` is whole.
* :mod:`tuned_mass_damper` — the ball in the tower (the page ``damper``): two masses, one hung in the other
  and tuned a hundredth slower; a tower that sways 50 cm in the wind of its own beat sways 9.8 cm with
  660 t in 66,000 t, and 11.6 cm in the worst wind; without pistons 53 cm, more than bare. The rules are
  Den Hartog's and Brock's, ``1/(1 + µ)`` and ``√(3µ/(8(1 + µ)))``.
* :mod:`car_differential` — how a car gets round the bend (the page ``differential``): the outer
  rear wheel runs ``2π·w`` further in a full circle, whatever the radius, and the cage turns at
  the two wheels' average, ``ω_L + ω_R = 2·ω_cage``, with the same torque on both; so with one
  wheel on ice (grip 0.1) the car climbs 5 per cent, and 25 with the axle locked.
* :mod:`block_and_tackle` — a hundred kilos with one hand (the page ``pulleys``): one rope to and fro
  between two blocks, slacker behind every sheave by its friction factor ``K``, so the hand pulls
  ``W/(K⁻¹ + … + K⁻ⁿ)`` and ``n`` metres of rope a metre; never more than ``1/(K − 1)`` times lighter,
  and with sheaves of half a kilogram least at 43 strands; while the load sinks ``W/(K + … + Kⁿ)``.
* :mod:`hydraulic_press` — a finger lifts a car (the page ``press``): Pascal's
  ``F₁/A₁ = F₂/A₂`` and the ways the other way round; every stroke of the pump
  lifts ``(A₁·s − lost)·(1 − p/K)/A₂``, the air in it losing ``Vₐ·p/(p₀ + p)``
  (Boyle), the oil 0.45 % per 1000 psi: 2000 kg on 24 cm with 34 N on 1 cm,
  20 cm up after 1153 strokes.
* :mod:`blood_buffer` — blood does not turn sour so easily (the page ``buffer``): acid dripped into a
  litre of water, of blood's bicarbonate under a lid, and of the same open to a lung; one equation of
  charges for each. Water falls from 6.81 to 4.30 with one drop, the lidded buffer to neutral with 59,
  the breathing one with 357: with the carbon dioxide breathed out a step of pH takes 21 times the acid.
* :mod:`washboard_road` — the washboard in the gravel road (the page ``washboard``): a blade pushes over
  a ring of sand, lap after lap, by the forces Percier, Manneville and Taberlet measured in 2013. Held
  down by 300 g, it smooths the road below 0.89 m/s; above, twelve ripples to the lap grow the fastest,
  9.4 % a pass at 1.2 m/s, until the blade takes off.
* :mod:`magnetic_resonance` — the echo out of the water (the page ``mri``): at 1.5 T protons turn
  63.9 million times a second, only 4.9 in a million more of them along the field than against it; a
  field uneven by a millionth fans them out in 16 ms, a second pulse at 50 ms gathers them at 100 ms to
  37 % of the signal instead of 2 %; a gradient of 10 mT/m makes a millimetre 426 Hz, and 101 readings
  of the echo give a row through a head.
* :mod:`sodium_lamp` — one lamp takes all colours (the page ``sodium``): under light of one wavelength
  everything has the lamp's own colour, a red thing throwing back 11 % of it and a green one 16 %; red and
  green light mixed to the same yellow bring the red back, and a candle keeps 95 % of daylight's colour.
* :mod:`atomic_clock` — the clock whose pendulums are all alike (the page ``atomclock``): caesium
  atoms tossed twice through a microwave change by ``cos²(πδT)``, a fringe 0.91 Hz wide at
  36.5 cm of toss and 0.546 s of waiting (Ramsey) against 80 Hz with one flash (Rabi); what chance
  leaves open falls with the root of atoms and tosses; the clock turns its own microwave.
* :mod:`branching_lung` — half a tennis court in the chest (the page ``lung``): a tube divides 23
  times into 8.4 million ends; 2 L of air in 480 million little balls have 60 m² of wall, as many
  pieces to the third root. Tubes ``2^(−1/3)`` as wide as the one before are the cheapest and hold
  as much air each generation; the air slows until oxygen, from the 17th on, is faster by itself.
* :mod:`microwave_oven` — hot and cold on one plate (the page ``microwave``): the waves that fit a box
  of 26.7 × 27 × 18.8 cm, driven by its feed at 2.45 GHz, heat a flat layer so unevenly that 30 % of
  it gets less than half the mean and only 42 % melts when an even heat would have melted all; on
  a turntable every circle gets its mean, 0.72 to 1.48; the nearest spots give the speed of light
  a quarter too large.
* :mod:`crash_crumple` — stopping in a tenth of a second (the page ``airbag``): a car crumples by 45 cm
  against a wall from 50 km/h, 22 g; its dummy has the belt's 15 cm besides, 16 g; 5 cm of slack cost 25 of
  the 60, and without a belt he strikes the steering wheel at 41 km/h, 131 g. A real test's dummy had 46.5 g
  where this even model has 18.
* :mod:`room_reverberation` — how long a hall rings on (the page ``reverb``): sound flies ``4V/S`` between
  two hits and loses a share at each, so it falls by 60 dB in ``0.161·V/A`` (Sabine) or a little less
  (Eyring); an empty church of 5040 m³ rings for 12.2 s, with 200 people in it 5.5; a fifth as large it takes
  the same 395 hits in a fifth of the time; 240 dots flying from face to face find the time by counting.
* :mod:`lockstitch` — the thread that goes round the whole bobbin (the page ``sewing``): the hook leads the
  loop of the needle's thread once round the loose bobbin, so the lower thread lies in it; on a fixed axle
  no stitch comes about. A stitch takes ``2(s + h)`` of both threads wherever they cross; each piece of the
  needle's thread goes 33 times down through its eye before it stays in the seam.
* :mod:`pin_tumbler` — five pins and one key (the page ``lock``): a cylinder turns when every pin has a
  cut at the shear line at once. Seven depths under five pins make 16,807 rows of cuts, 10,483 with
  neighbours at most four steps apart, counted pin by pin; pins cut twice for a master key let all
  ``2^P`` mixtures of the two keys turn it, 32 with five: a stranger's key fits once in 328.
* :mod:`truss_forces` — nothing but triangles (the page ``truss``): a flat bridge of pinned rods has
  ``2j − 3`` rods for ``j`` joints, and the joints' equations give each its pull or push; 100 kN in the
  middle of 30 m push the 5 m high Warren bridge's top with 150 kN and pull its bottom with 125; take
  out a rod that carries something and the rest folds in the one way left; pushed rods buckle by Euler.
* :mod:`noise_cancelling` — silence from two sounds (the page ``silence``): the noise played once
  more upside down, ``r² = (1 − g)² + 2g·(1 − cos 2πfτ)`` left of it when that comes ``τ`` late and
  ``g`` times as strong; 20 µs late, a drone of 100 Hz is 38 dB quieter and a hiss of 3000 Hz 8.5;
  a whole swing late a tone is silent again, a knock louder; in a room the quiet is a tenth of a
  wavelength wide.
* :mod:`drug_resistance` — the one that is left (the page ``resistance``): Luria and Delbrück's 87
  cultures of 1943, each grown from 135 cells to 240 million, 1.10 mutations in each on average; a
  mutation that falls early leaves a huge family, so the survivors' variance is 247,000 times their
  mean, where resistance made by the drug itself would have the two equal.
* :mod:`gomboc` — the body that always gets up (the page ``gomboc``): a homogeneous flat plate
  lies still on at least two sides; Sloan's solid, a ball in level slices whose pushes turn once
  round from bottom to top, on one only, 3.3 mm lower than on its head at 50 mm; its push may be
  0.0368 of the radius at most, not the 0.17 his note names, or the low is hollow.
* :mod:`eclipse_seasons` — not an eclipse every month (the page ``eclipse``): the century's 1237 new
  moons by Meeus's short series and how far the moon's shadow passes from the earth's middle, up to
  5.55 earth radii; 224 of them hit, the same ones, of the same kind, as in NASA's catalogue; the sun
  is at a node every 173.31 days, and after 223 new moons it all comes round again.
* :mod:`sandpile_slope` — the heap gets no steeper (the page ``sandpile``): dry sand stands at
  ``tan φ = µ``, 34° whatever the height; wet sand (600 Pa) as a wall up to 14 cm and flatter the
  higher, 36° at a metre; and Bak, Tang and Wiesenfeld's grid, which fills to 2.08 grains a cell
  and then slides, at 35.9 topplings a grain, in slides of every size.
* :mod:`betz_limit` — how much a wheel can take from the wind (the page ``windturbine``): braked to a
  third of its speed the air gives most, ``½(1 + r)(1 − r²)`` = 16/27; a third of the wind goes round the
  wheel. A 5-MW machine makes 1.78 MW of 8 m/s, and in a year with a mean of 6 m/s 10.8 GWh, a quarter
  of full power; that mean blowing evenly would bring 6.6.
* :mod:`thin_wing` — what carries a wing (the page ``wing``): Joukowsky's profile in a wind
  with Kutta's circulation; dust let go side by side does not meet again at the rear edge, the
  air above is 14.6 ms early; the story of the longer way would carry a tenth of the load.
* :mod:`depth_of_field` — how wide a hole blurs a picture (the page ``camera``): a thin lens draws
  a point off the focus as a disc, beside the face as wide as the hole for the endlessly far; 50 mm at
  f/2 and 2 m leave 19 cm sharp; diffraction blurs a hole too small; without glass 0.26 mm is best.
* :mod:`satellite_position` — four clocks in the sky (the page ``gps``): a phone lies on a ring round
  every satellite it hears, and its own clock, 3 ms fast, makes each ring 900 km too long; two rings
  cross all the same, 1470 km off, and only one satellite more tells: all meet when the clock is put
  right. Readings to 10 ns blur the place to 5.6 m with the satellites far apart, 141 m close together.
* :mod:`pumped_storage` — a lake for a battery (the page ``reservoir``): ``η·ρ·g·V·H``, a cubic metre
  400 m up gives back 0.98 kWh; the pipe's friction (Darcy–Weisbach) sets a most, where a third of
  the head is lost; a town's day as an account in steps of five minutes: the sun needs a lake of
  0.67 million m³ for a hundred thousand households, a plant that never stops 0.10.
* :mod:`honeycomb_cells` — cells of equal size and the wall they take (the page ``honeycomb``):
  triangles, squares, circles and a family of bent bricks that leads to the hexagon; 1.140, 1.000,
  1.772 and 0.931 m for a hundred cells of 25 mm²; the bottom of three rhombi saves 18 % at 109.47°.
* :mod:`braking_distance` — twice as fast, four times as far (the page ``brakes``): two cars brake for one
  ball after the same reaction, ``v·t + v²/(2µg)``; where the one from 50 km/h stands, the one from 60 still
  does 50 with two seconds of reaction, 42 with one and 33 with none, on any road; and Pacejka's grip over the
  slip, best at 18 % on dry asphalt, 29 % more way with the wheels locked in the wet.
* :mod:`heat_pump` — heat uphill (the page ``heatpump``): a kilowatt-hour of electricity brings 2.79 kWh
  into the house at -7 °C and a floor heating's 35 °C, 0.38 of Carnot's ``T_w/(T_w - T_c)``, the share
  fitted to the Swiss test centre's medians; radiators at 55 °C take 39 % more for the same heat; propane
  at 3.2 and 13.7 bar by the NIST's table; and a fridge leaves its electricity in the kitchen.
* :mod:`centrifugal_governor` — the balls that throttle the steam (the page ``governor``): Watt's whirling
  balls stand where ``cos φ = g/(l·ω²)`` and close the steam as they rise; at 80 % load the engine settles at
  46.8 turns a minute instead of 50, with an eager lever at 49.1. But calm asks for friction times flywheel
  times that very offset over one, else the engine hunts.
* :mod:`high_voltage` — why the power goes so high (the page ``powerline``): the wires' heat is
  ``R·(P/U)²``, so ten times the voltage leaves a hundredth of it; at 400 V at most ``U²/4R`` = 6.7 kW
  get over 50 km, at 16 kV 37 % of a small town's power is lost, at 380 kV 0.04 %.
* :mod:`delayed_control` — first too cold, then too hot (the page ``shower``): the tap turned by what one feels,
  the water a delay ``τ`` = volume over flow late, ``x' = −k·x(t − τ)``: it creeps up to ``k·τ = 1/e``, swings
  and calms down to ``π/2``, swings ever wider beyond; ten metres hold back 8.0 s and an eager hand gets it
  10, 50.8 and 32.5 °C; one that remembers what is under way (Smith's predictor) never passes the wish.
* :mod:`strandbeest_leg` — the crank that walks (the page ``strider``): Theo Jansen's thirteen lengths,
  joint by joint where two circles cut; the foot is within a centimetre of the ground for 43 % of the
  turn, six legs keep the hip within a millimetre, and one rod 2 % longer stops the crank.
* :mod:`otto_cycle` — four strokes, one of them pushes (the page ``engine``): the air-standard Otto
  cycle on a crank and rod; squeezed ten times, 311 of 516 J become work and the rest leaves with the
  gas at 471 °C; the torque over two turns from 444 down to -172 N·m; one to six cylinders, and what
  a flywheel must take in and give back: 403 J with one, 175 with six.
* :mod:`straight_line_linkage` — straight out of nothing but circles (the page ``linkage``): the pen between
  Watt's three rods strays from its line by ``y⁵/(4cR³)``, a tenth of a millimetre 5 cm out; Peaucellier's
  seven rods keep ``OC·OP = a² − b²`` and draw it exactly, 46 cm long, or with the pins a millimetre wrong a
  circle of 26 m radius.
* :mod:`grid_frequency` — fifty times a second (the page ``mains``): a continent's generators as one wheel,
  ``M·f' = R₁ + R₂ − k·P·Δf − ΔP``; 3 GW lost of 300 pull it down by 0.05 Hz a second to 49.61 Hz, the
  droop holds it at 49.83, the second reserve brings back 50; in the first moment the wheels alone pay.
* :mod:`rocket_stages` — the rocket that throws itself away (the page ``staging``): Tsiolkovsky's
  equation burn by burn. In one piece 100 t with 2 t of payload reach 7.3 km/s, short of the 9.4 an
  orbit takes; in three stages 10.9. The Saturn V by NASA's weights: 11.8 km/s, and 7.7 had it kept
  its empty tanks.
* :mod:`deflate` — shorter without loss (the page ``zip``): what stood there before as a pointer, the rest in
  short words, RFC 1951's bits and the way back; "Blah blah blah blah blah!" in 10 bytes for 25, packed again
  no shorter, and fewer than one file in 255 can lose a byte.
* :mod:`stroop_effect` — it says red and it is blue (the page ``stroop``): naming the colour of a word that
  names another; the visitor's two heaps of times with a bootstrap of their difference, and a walk between
  two barriers pulled by the word first and by the colour then: in the model a clash costs 183 ms, near
  ``2·w₀·v_W·T/v_F``. Stroop 1935: 63.3 s for 100 colours, 110.3 s as print of other words.
* :mod:`reaction_choice` — more keys, more thinking time (the page ``choice``): the visitor's reaction times
  among 1, 2, 4 and 8 lamps, the least-squares line over ``log₂ n`` with a bootstrap of its slope, and
  ``a + b·H`` for a lamp that lights more often; Sleimen-Malkoun et al. 2013: 77 ms a doubling with the
  button opposite the lamp, 31 in a pilot with the button at it.
* :mod:`gravity_assist` — a boost from Jupiter (the page ``slingshot``): a probe swings round the moving
  planet on a hyperbola, as fast away from it as towards it; seen from the Sun Voyager 2 comes at 9.7 km/s
  and leaves at 19.5, and Jupiter pays with 6·10⁻²¹ m/s a tonne; past the front it leaves at 5.1.
* :mod:`trebuchet` — the falling weight that throws: a beam, a hung weight of 5.16 t and a ball of 50 kg in a
  sling as three coupled pendulums; the weight sinks 1.5 m, never faster than 2.8 m/s, and nearly stands
  still as the ball leaves at 49 m/s with 91 % of the energy, 250 m far; without the sling it is 87 m.
* :mod:`boomerang_flight` — a boomerang that comes back (the page ``boomerang``): the upper blade meets
  faster air and lifts more, the spinning cross turns sideways instead of tipping over and flies a circle
  whose radius holds neither the speed nor the spin; stepped in space with weight and drag.
* :mod:`colour_afterimage` — the colour that is not there (the page ``afterimage``): each kind of cone
  drifts towards what a coloured cross gives it and answers plain grey by the inverse, so the kind that got
  least stands out; a green cross leaves pink, an orange one a blue 12° off its opposite, and of 24 measured
  hues the model misses 3.9° in the mean, the opposite colour 6.8°.
* :mod:`domino_growth` — the small stone that topples the big one (the page ``dominoes``): van Leeuwen's
  frictionless row of leaning stones, each 1.5 times the last: a knock of 0.01 µJ on 8 mm ends 4.3 s on in
  a stone of 1.04 m and 218 J; at the page's gap no factor above 1.67 carries on, 1.89 at the best gap.
* :mod:`hula_hoop` — the hoop that does not fall (the page ``hulahoop``): the hips push it outwards, and where
  they slant a part of that push carries; at two circles a second and 3 cm of swing a hoop of 80 cm hangs
  11.7 cm below the waist and comes back to it, below 1.72 a second it falls; a cone holds it nowhere.
* :mod:`musical_tuning` — twelve fifths do not meet (the page ``temperament``): (3/2)¹² overshoots seven
  octaves by 23.46 cents; where a tuning hides them, in one fifth, in a wolf 35.7 cents too wide, in four of
  Werckmeister's or in all twelve; every key's fifth and third; the beats a tuner counts, 0.9 and 10.4 a second.
* :mod:`lunar_recession` — the Moon brakes the day (the page ``moonbrake``): the earth's turning and the
  Moon's path share one store of angular momentum; 3.83 cm a year make a turn 2.1 ms longer a century; turn
  and month are equal at 14,600 km (4.9 hours) and 554,000 km (47.2 days); and today's friction cannot always
  have been, or the Moon would have been at the earth 1.54 billion years ago.
* :mod:`sound_location` — where does the sound come from? (the page ``locate``): a round head between two ears;
  a click from 40 degrees to the right reaches the left ear 342 µs late, which fits 140 degrees as well, until the
  head turns; a steady tone by the exact sum for a rigid ball, its delay from 3a/c down, its loudness up with the pitch.
* :mod:`motion_aftereffect` — the rock that flows upwards (the page ``waterfall``): two crowds of cells,
  for down and for up, tire as ``τ·a' = m − a`` and rest alike; what stands still seems to climb while
  they differ by more than a quarter: 18.6 s after half a minute of falling water, never over 20.8.
* :mod:`auditory_masking` — what the ear leaves out (the page ``masking``): the threshold in quiet, the
  one a tone raises round itself on the Bark scale (MPEG-1's model 1), far upwards and hardly down; 12 of
  a low chord's 30 partials hidden; and the bits a critical band needs for its noise to stay unheard.
* :mod:`light_bending` — the star that shifts (the page ``lensing``): the sun turns a grazing ray by
  ``4GM/(c²R)`` = 1.75″, twice Newton's figure, against the seven stars of the eclipse of 1919 (a line through
  them: 1.95″); in the sun's radii ``r' = r + E/r'``, and from 548 AU on a star behind the sun is a ring.
* :mod:`hologram` — the picture one can look round (the page ``hologram``): a film's stripes, ``|sin θ_R − sin
  θ_O|/λ`` to the millimetre, 1117 opposite a card 80 mm behind it, send the beam on as if from the things; an
  eye 60 mm aside sees the ball past the card; a piece, the twin, green and white light.
* :mod:`impossible_figure` — the triangle that cannot be (the page ``impossible``): three beams at right
  angles, three edges of a cube, whose loose ends stand ``√3`` beams apart and look like one corner from the
  space diagonal alone; the gap the picture shows from anywhere else; and which face covers which.
* :mod:`transistor_switch` — a tap for the current (the page ``transistor``): a field-effect
  transistor's square law with a 2N7000's typical values and a lamp, how deep the channel is at each
  place, two on one input as a pair that rests without current, and what still seeps through below
  the threshold.
* :mod:`maze_solving` — a hand on the wall (the page ``maze``): seeded mazes of three sorts, every
  wall taken out an island; the hand, whose counter ends a round at −4 about an island and at +4 along
  the outer wall, Pledge's counter that gets out of all of them, Trémaux's marks, a drunkard and water.
* :mod:`rotating_field` — the field that turns (the page ``rotor``): coils that stand still, their fields' sum,
  1.5 of one coil's and round once a cycle; Kloss' torque of the wheel that has to lag, one coil's two halves
  that cancel at rest, and the wheel's run against its load.
* :mod:`apparent_motion` — two lights, one movement (the page ``phi``): a cell keeps what one place
  saw and multiplies it with what the other sees now, less the reverse; two flashes 31 to 178 ms
  apart look like one light that jumps, beside Wertheimer's 30 and 180 of 1912.
* :mod:`map_projection` — the Earth on a flat sheet (the page ``worldmap``): Mercator's map, the Equal Earth
  map and Winkel's, Tissot's ellipses from their slopes, a coastline moved about the ball like a rigid shell
  (Greenland drawn 16.6 times too large), and the great circle from Zurich to Los Angeles.
* :mod:`golf_ball_drag` — a golf ball with dents against a smooth one (the page ``golfball``): dimples
  make the skin's layer of air turbulent at 62 km/h instead of 456, so the drag coefficient is 0.31 and not
  0.5; a mean drive of 269 km/h carries 227 m with them and 100 m without, where the smooth ball gets no lift.
* :mod:`just_noticeable` — a gram more or less (the page ``weber``): impressions that scatter by a share of
  the size, so 5 g more are told rightly in 80 of 100 lifts on 100 g and in 54 on 1000; a constant part makes
  light things harder; and the visitor's own staircase with lines, read by the likeliest spread.
* :mod:`mach_cone` — the bang that flies along (the page ``boom``): the cone a supersonic aeroplane drags
  over the ground, bent by the cold air aloft; at Mach 2 and 18 km everyone under the way hears it 49.7 s
  after the aeroplane, 89 km wide, and below Mach 1.15 no one does.
* :mod:`simultaneous_contrast` — the same grey twice (the page ``samegrey``): a round filter's answer,
  the lightness of a patch less a share of its surround's, asks for a patch 6.4 steps lighter on a light
  ground than on a dark one, as Gilchrist measured; in black and white stripes it points the wrong way.
* :mod:`harmonic_timbre` — one tone made of many (the page ``timbre``): ten partials added to a triangle, a
  square or a sawtooth; the wave repeats at the fundamental's rate with it or without; and the phases change
  how far it swings, 1.71, 2.93 or 1.50, not how strong it is.
* :mod:`kepler_areas` — fast when near, slow when far (the page ``areas``): the ellipse round the sun by
  Kepler's equation, the lap cut into pieces of equal time and equal area; Halley's comet at 54.5 km/s near
  the sun and 0.91 far out, 78 days of 76 years nearer than the earth; Newton's triangles.
* :mod:`sound_level` — ten violins, twice as loud (the page ``decibel``): powers add, so two violins are
  3.01 dB above one, ten 10 dB, and the eleventh adds 0.41; twice the distance takes 6.02 dB off; how many
  times as loud that is by Warren's 6, Stevens' 10 or Poulton's 11.5 dB.
* :mod:`flywheel_store` — power kept in a wheel (the page ``flywheel``): a thin ring holds ``σ/(2ρ)`` a kilogram
  as it tears, 32 kJ of stainless steel and 392 of carbon composite, whatever its radius; a train of 200 t
  brakes into it from 38 km/h and leaves at 35.
* :mod:`upwind_sailing` — against the wind in a zigzag (the page ``sail``): the sail's lift and drag in the wind
  it feels, against a hull and its keel; in 5 m/s a keelboat gains most at 42° off the wind, 2.2 m/s, and none
  nearer than 28°; an ice yacht goes three times as fast as the wind on its best way there.
* :mod:`collapsing_star` — the star that becomes a top (the page ``pulsar``): the core of a massive star falls in
  from 1350 to 12 km and turns 12,656 times as fast; one that takes less than 7.7 s a turn hangs on the way; and
  braked as the Crab pulsar is, a core of 213.2 s gives its 30 turns a second after 937 years.
* :mod:`driving_energy` — what a car's own headwind costs (the page ``cruising``): the tyres' steady force and the
  air's, which grows with the square of its speed against the car; 100 km take 9.5 kWh at 50 km/h and 21.0 at
  120, both cost alike at 76, and what runs besides sets the speed with the least electricity for the way.
* :mod:`muscle_force` — heavy goes slowly (the page ``muscle``): Hill's hyperbola between a muscle's pull and its
  speed; the frog's muscle of his figure 12 holds 70.7 g and does most with 20.6 g, 3.0 mW, at three tenths of its
  pull and of its speed, and a gear brings any weight to that pull.
* :mod:`archery_bow` — work laid by (the page ``bow``): a bow drawn for a second to 48 J, given back by the string
  in 13 ms; an arrow of 20 g gets 78 % of it, 61 m/s and 231 m, and a javelin of 800 g on the same string only 11 m/s.
* :mod:`light_pressure` — light that pushes (the page ``lightsail``): a sail of foil flies round the Sun,
  pushed by 9.08 µN a square metre; tilted one way it is as far out as Mars after 6.6 months, tilted the
  other it falls towards the Sun, and IKAROS, 160 times as heavy a square metre, hardly moves.
* :mod:`gyro_compass` — the compass without a magnet (the page ``gyrocompass``): the part of the earth's turn
  that lies along the ground, the moment it gives a fast wheel with a level axle, the swing to north and to a
  stop, and how far a ship's or an aircraft's own travel turns the axle aside.
* :mod:`axial_precession` — the pole star will not stay (the page ``precession``): the Moon's 34.7″ and the
  Sun's 15.9″ a year on the earth's bulge turn its axis once in 25,600 years; the pole's circle among nine
  stars, one of them within a degree for only some 900 years of a round; Thuban in 2790 BC, Vega in 13,700.
* :mod:`hourglass_weight` — does falling sand weigh? (the page ``hourglass``): 801 g of bronze powder run
  through in 1.16 s; the scale shows up to 143.8 g too little while the first grains fall, 7.9 too much in full
  flow, ``F(w + h')``, and up to 128.7 too much at the end; difference times time comes out even.
* :mod:`percussion_centre` — where the blow does not sting (the page ``sweetspot``): a loose rod of 72 cm
  struck across its length; a grip 2 cm from the end stays put for a blow 48.7 cm along, ``b = I/(p·M)``, and
  does not quiver for one on the node at 55.9; half a kilogram of hand moves the first to 41.1, the node by 1.
* :mod:`lithium_cell` — the battery as a rocking chair (the page ``lithium``): 1.04 g of lithium goes from cobalt
  oxide to graphite and back in a cell of 4 Ah; at 4 A it is at 80 % after 42 min, held at 4.1 V the rest takes
  50; a fifth lost in a thousand rounds is two in ten thousand a round.
* :mod:`slit_uncertainty` — the narrower, the wider (the page ``uncertainty``): the wave behind a slit at any
  distance by Fresnel's integrals; red light's spot at 2 m is narrowest, 0.57 mm, behind 1.57 mm, and 7 mm
  wide behind 0.1; slit times sideways momentum is ``h`` for light, electrons and C70 molecules alike.
* :mod:`mass_spectrometer` — scales for atoms (the page ``massspec``): ions of neon, chlorine, krypton or sodium
  fall through a voltage and run half circles in a magnet's field; the plate shows a line for every isotope, neon's
  20 and 22 a centimetre apart, and a slit wider than their distance runs them together.
* :mod:`solar_fusion` — why the Sun does not go out (the page ``fusion``): pairs of protons with 2 keV run at
  a hill of 1440 keV and turn back; by tunnelling one proton in six thousand million years fuses, 181 W a
  cubic metre at the centre, a sixth of what as much of people give.
* :mod:`positron_tomography` — two flashes, one place (the page ``positron``): pairs of 511 keV photons name
  lines through a hidden source; smeared back they leave a hill as ``1/r``, sharpened with the ramp filter a
  picture, so a ring's empty middle falls from 81 to 6 %; a clock good to 26 ps would give the place itself.
* :mod:`milankovitch_cycles` — the beat of the ice ages (the page ``iceage``): the earth's tilt, the shape of its
  path and the season of its nearest point from Berger's sums of sines; midsummer at 65° north gets 434 to
  557 W/m² over 800,000 years, in beats of 19 to 24 and 41 thousand; the mud's ice beats at some hundred.
* :mod:`roche_limit` — too close to Saturn (``roche``): how near a moon can
  come to its planet, rigid or as a loose heap, the shape the heap takes on the
  way, the strength a firm one needs, and the pieces' flight into a ring.
* :mod:`nim_game` — who takes the last match (the page ``nim``): heaps split into eights, fours, twos and ones, the
  nim-sum of those without a partner, the good moves and the page's own; 35 of 680 starts lost for whoever begins,
  and the one game in 11 340 that guessing wins from 3, 4 and 5.
* :mod:`coupled_coils` — two coils and no wire between (the page ``transformer``): one changing flux through an
  iron ring gives every turn of either coil the same voltage, so 600 turns at 6 V make 11.4 V in 1200; a
  battery's flux is 48 times as strong and stands still, so its lamp gets a flash of 0.2 s and then nothing.
* :mod:`genetic_code` — three letters, one building block (the page ``codon``): the start of beta-globin's strand read
  in threes, a letter changed, lost or doubled; of 549 wrong letters 134 change nothing, 126 of them third ones; and a
  wrong letter costs 5.19 in the real code, 9.41 on average in codes dealt out at random, 34 of 300,000 of them better.
* :mod:`quartz_watch` — the tuning fork in the watch (the page ``quartz``): a fork of quartz tuned to 32,768 swings a
  second, halved fifteen times to one step of the hand; a thousandth of a millimetre too long costs 52.6 s a day,
  twenty degrees off the peak at 25 °C 35.3 s a month.
* :mod:`gradient_descent` — down to the valley in fog (``descent``): step by step
  against the slope on a stretched valley, on hills with two hollows and on the
  error of a line through fifteen heights and masses, with the longest step that
  still arrives and with momentum.
* :mod:`pulse_oximetry` — red light through the finger (the page ``oximeter``): a clip shines 660 and
  940 nm through a fingertip and reads the blood's oxygen from the ratio of the two dips at a beat;
  R = 0.48 at 98 %, and with a two-hundredth of the red light the reading stays the same.
* :mod:`snow_crystal` — six arms from one grain of ice (the page ``snowflake``): Reiter's rule on a grid of
  hexagons, in whole units of 2⁻⁴⁰ so that turned by 60° nothing changes; ferns of 1831 cells after 1011
  steps, a full hexagon from dry air; a plate's corner is given 2.3 times what its side's middle is, and
  one per cent of unevenness in the air leaves 72 % of the ice alike on all six sides.
* :mod:`siphon_flow` — uphill first, then down (the page ``siphon``): a full hose over a tank's rim runs by
  the outlet's depth below the water alone, ``g·h = ½·v²·(1 + f·L/D)``, 8.8 l/min at 40 cm; the air drives
  nothing but keeps the water from boiling at the crest, up to 10.04 m at the sea; Hughes and Gurung's hose
  boils there at 38 600 feet and parts at 40 800.
* :mod:`regression_mean` — after the best comes the middling (the page ``regression``): a seeded crowd tested
  twice, its scores half skill and half luck; the best tenth falls from 68.0 to 59.3 points and the worst rises
  from 36.0 to 43.4 with nobody having done anything, and backwards in time the same; Galton's 928 children
  of 1886 keep 0.65 of their parents' distance from the mean.
* :mod:`vacuum_flask` — nothing keeps warm (the page ``thermos``): tea in a double-walled glass flask, the gap's air
  by Lasance's approximation, radiation between its walls, neck and stopper; after six hours 33 °C with air and
  bare glass, 40 only pumped empty, 43 only silvered, 80 with both; water from the fridge stays cold alike.
* :mod:`kepler_telescope` — two lenses and the moon (the page ``telescope``): a small picture and a magnifying
  glass, 40 times from 1 m and 25 mm, upside down after Kepler, upright after Galilei. A front lens of 60 mm
  draws 4.3 km on the moon at best; from 26 times on, more is only larger.
* :mod:`mars_transfer` — the bus to Mars runs every 26 months (the page ``mars``): both planets on circles, one
  push straight ahead, an ellipse; Hohmann's takes 259 days for 2.95 km/s and meets Mars only if it starts 96 days
  before the earth passes Mars, or 780 days later; more push halves the way and hardly moves the day.
* :mod:`star_lifetime` — big stars live short lives (the page ``starlife``): fuel as the mass, burning as its
  third to fourth power, so ten suns are empty after 23 million years and the Sun after 10 thousand million; in a
  cluster the heaviest star still burning tells the age, 5.05 suns in the Pleiades.
* :mod:`mobius_strip` — a paper strip twisted, glued and cut lengthwise (the page ``mobius``): its sides and edges
  by the rule of the join, the pieces a cut leaves, the surface drawn, and windings counted from its crossings; one
  half-twist cut down the middle gives one band twice as long with four.
* :mod:`olbers_paradox` — why the night is black (the page ``nightdark``): in a deep wood every line of sight ends on
  a trunk, after 67 m on average; among the stars it would take 6.9·10²⁴ light years, and light has come 1.4·10¹⁰.
* :mod:`spin_orbit` — a day longer than the year (the page ``mercury``): a year of ``n`` turns has ``|n − 1|`` days, so
  Mercury's three turns in two laps make one day of two years; near the sun it goes round faster than it turns, and
  the sun in its sky stands still 4.05 days before and after and goes back by 1.11° in between.
* :mod:`crater_size` — a crater far bigger than its stone (the page ``crater``): the scaling rules of the Earth Impact
  Effects Program; 40 m of iron at 10 km/s leave 1.2 km, 29 times their width, 18 km of stone only ten times theirs;
  hitting aslant makes it smaller, and how often such a body comes follows from its size.
* :mod:`kirkwood_gaps` — gaps that Jupiter sweeps (the page ``kirkwood``): 121 test bodies between Mars and Jupiter,
  carried 10,000 years by Wisdom and Holman's splitting; at 3:1 the ellipses grow until they reach Mars's, beside it
  they swing and stay; and 857,193 real asteroids counted by distance, 554 of them within 0.01 au of 2.50.
* :mod:`black_hole_orbits` — so close that light goes round (the page ``blackhole``): a ray aimed past a hole
  that does not turn, by ``u'' = 1.5u² − u``: further out than 2.598 of its radii it gets away, closer it falls in,
  between the two it circles at 1.5; and the dark disc that leaves, 53 µas for Sgr A*, 38 for M87*.
* :mod:`rotation_curve` — the galaxy too fast at its edge (the page ``darkmatter``): NGC 3198's 43 measured speeds
  from SPARC, what its stars and gas alone would hold, a halo of dark matter fitted to the rest, and the relation
  that does without one; 149 km/s far out where stars and gas hold 65.
* :mod:`standard_candle` — the star that tells how far it is (the page ``cepheid``): the time from crest to crest of a
  star that swells and shrinks gives its true brightness by Leavitt's law, and that against the brightness seen the
  distance; the first such star of Andromeda, 31.4 days, 2.79 million light-years if no dust lies between.
* :mod:`comet_tails` — the tail that flies ahead (the page ``comet``): Halley's comet round the sun, its dust on
  Kepler paths of their own round a sun the light has weakened, its gas in the solar wind; two months past the
  nearest point the ion tail points 46° off the way the comet flies.
* :mod:`moon_libration` — the moon that shakes its head (the page ``libration``): it turns evenly and goes round
  unevenly, its axis leans, and so over six years 58.6 % of it are seen and not half.
* :mod:`consonance_beats` — why the octave melts together (the page ``consonance``): two notes with their partials,
  the roughness of every pair added up; calm where partials meet, at 3:2 and 2:1 for whole multiples and
  84 cents above the octave for stretched ones.
* :mod:`car_catalyst` — the helper that stays behind (the page ``catalyst``): carbon monoxide and nitric oxide in a
  coated ceramic honeycomb, half the CO gone at 220 °C instead of 749, and both only where the air is right to half a per cent.
* :mod:`roemer_light` — the moon that comes late (the page ``romer``): Io's eclipses, seen later the further the earth
  is from Jupiter, 11.6 minutes after four months, and the speed of light that a reader's timetable gives.
* :mod:`roll_resonance` — the wave from ahead that tips sideways (the page ``rolling``): a container ship whose
  stability swings with every wave; two waves a roll, and two degrees grow to more than thirty in three minutes.
* :mod:`tuned_circuit` — the radio's knob (the page ``radio``): a coil and a variable capacitor under five equally strong
  stations of the medium wave; a sharper circuit shuts the neighbour 9 kHz off out, and its own station's treble too.
* :mod:`balance_walk` — the rope walker's pole (the page ``ropewalk``): 12 m and 13 kg make a body on a rope tip
  1.56 times slower, so an answer that comes late may be wrong by 46 % instead of 19, or by none at all after √2·T.
* :mod:`time_dilation` — the clock that runs slow in flight (the page ``muon``): a hundred muons falling 1917 m at
  0.9952 of light's speed, by our clock, by theirs and with the way as short as they have it; 75 arrive where 5
  would if all clocks ran alike.
* :mod:`supersaturation` — clear until the first grain falls (the page ``crystalgrow``): brine with 1.4 times the salt
  that stays dissolved, and a grain that vanishes below 1.37 nm in radius and grows above it; without one a litre
  waits 10³⁰ years.
* :mod:`cherenkov_light` — the blue glow in the water (the page ``cherenkov``): an electron of 1 MeV flies at 94 % of
  light's speed where light itself makes 75 %, and drags a cone of light behind it, 37° to its way and blue.
* :mod:`meteor_entry` — a crumb that lights up the sky (the page ``meteor``): one ball braked and worn away by thinner
  and denser air; the page's 5 mm of comet at 59 km/s are brightest 103 km up and gone at 96, bright for 0.7 s, and a
  stone of a metre goes dark at 11 km with a fifth of it left, if it holds together.
* :mod:`lagrange_points` — five places to keep pace (the page ``lagrange``): a probe beside the points where it goes
  round with two heavy bodies; let go 15,000 km beside the earth's L2 it is gone after 122 days, beside L4 it loops
  once in 222 years, as long as the larger body has 24.96 times the smaller one's mass.
* :mod:`radial_velocity` — the star that trembles (the page ``wobble``): 51 Pegasi goes to and fro at 56 m/s because of
  a planet nobody sees, whose year of 4.23 days is found by folding the nights; the sun does 12.5 m/s for Jupiter and
  9 cm/s for the earth, which 1995's instrument never tells from its own errors.
* :mod:`gravitational_chirp` — the tone of two black holes (the page ``chirp``): two bodies lose energy as
  gravitational waves, come closer and circle faster until they touch; GW150914 rises from 35 to 150 Hz within 0.16 s
  and 8.4 waves, and only the chirp mass, 30.6 suns, sets how fast.
* :mod:`oil_drop` — drops that carry whole helpings only (the page ``millikan``): a droplet held between two plates by a
  voltage and let fall; the two give its charge, and ten drops' charges are whole multiples of 1.60·10⁻¹⁹ C, or of
  1.59 with Millikan's viscosity of the air.
* :mod:`free_fall_cabins` — to float is to fall (the page ``weightless``): a person on a scale in a lift, in an
  aeroplane on its arc and on a rail 400 km up; gravity up there is still 88.5 % of the ground's, and the scale shows
  nothing once the cabin goes round at 7.67 km/s.
* :mod:`rope_pull` — two on the ice and a rope (the page ``tugofwar``): the rope pulls both alike, so on smooth ice
  40 kg and 80 kg meet 6 m and 3 m from their places, whoever hauls and however hard; with friction under the feet
  the ground has its say, and on wood the one whose feet hold better wins.
* :mod:`equilibrium_shift` — the reaction that runs back (the page ``lechatelier``): brown NO₂ and pale N₂O₄ in a
  tube under a piston; pressed to half in 0.2 s the gas warms to 48 °C and its NO₂ is 2.7 times as dense, then it
  cools and settles at 1.5 times. The reaction needs microseconds, the heat seconds.
* :mod:`superfluid_film` — the cup that empties itself (the page ``helium``): below 2.1768 K a part of liquid helium flows
  without friction and creeps as a film over the rim; the page's cup, 1 cm across, is empty after 5.3 hours at 1.6 K,
  where the same film with friction would take at least 3000 years.
* :mod:`flame_speed` — the flame behind the net (the page ``fireflame``): a flame eats through methane and air at 12 to
  37 cm/s, and in this model holes of 3.2 mm stop it in the exact mixture; Davy's gauze had 0.65 mm.
* :mod:`stellar_aberration` — the rain that comes from ahead (the page ``aberration``): the earth runs through the
  starlight, so every star draws an ellipse 41″ wide in a year, near or far; it stands furthest south in March, where
  the parallax would have had it in December.
* :mod:`sofar_channel` — the channel that carries the whale's song (the page ``whalesong``): some 940 m down sound is
  slowest, and rays flatter than 10.4° swing about that depth without touching the surface or the bottom; at 1000 km
  the channel's sound is 125 times stronger in this model than over a sphere.
* :mod:`mobile_balance` — a balance of balances (the page ``mobile``): four rods and five leaves solved from the leaves
  up; a thread hands on weight and nothing else, so one gram more tilts the rods above it (16.7°, 10.8° and 14.4° on
  the page's mobile) and no other; three puzzles in whole grams with one answer each.
* :mod:`twisting_somersault` — into a twist in mid-air (the page ``twist``): a diver's arms turned like a steering wheel
  tilt the body by 7.5° in the model, and at 2.5 twists a somersault it twists until they go back, after a whole number
  of twists; half a twist off the same movement tilts it to 12.9°, and the arms' muscles pay for a third more energy.
* :mod:`somersault_tuck` — small means fast (the page ``somersault``): a diver of five pieces, 18.5 kg·m² stretched and 4.2
  tucked, turns 4.4 times as fast with the same angular momentum; two and a half somersaults from ten metres instead of
  not quite one, and a hundredth of a second late in opening is 8° too far.
* :mod:`star_twinkling` — stars twinkle, planets do not (the page ``twinkle``): a layer of restless air 10 km up throws
  patches of light 8 cm across; Jupiter's disc is 29 of them wide up there, and its light varies 55 times less than a
  star's.
* :mod:`uranium_lead` — a clock made of two clocks (the page ``zircon``): two kinds of uranium turn into lead in one
  crystal, each at its pace; a loss of lead sets them apart, and the line through several grains finds the age and the
  loss; a Jack Hills zircon says 4374 million years, Patterson's five meteorites 4580 by a plain line.
* :mod:`fluorescent_light` — the shirt that shines brighter than white (the page ``fluorescence``): four dyes'
  measured spectra; a black light's quantum of 3.40 eV comes back from tonic water as blue light of 2.66 on average,
  green makes no blue, and a brightened shirt gives back up to 115 % of daylight's blue.
* :mod:`flame_colours` — a pinch of salt turns the flame yellow (the page ``flamecolour``): the metals' lines and bands,
  one sodium atom as bright to the eye as 1900 of potassium, and the blue glass that swallows its yellow.
* :mod:`jet_deflection` — the jet that bends (the page ``polarwater``): a comb pulls a thread of water aside by the charge
  it draws into the drops as they form, hundreds of times harder than by the molecules' dipoles; lamp oil conducts too badly.
* :mod:`ultrasound_image` — a picture made of echoes (the page ``ultrasound``): a click of 0.4 µs into a made-up block,
  the depth by the delay, the grey by the step in impedance and the loss on the way; how deep it reaches is always
  some 390 times the finest gap told apart, and a gap of air at the skin costs 117 dB.
* :mod:`walking_bridge` — the bridge that began to sway (the page ``footbridge``): Strogatz's model of London's Millennium
  Bridge, a crowd whose steps the sway shifts; from 149 people on a sway builds up by itself, and twice the damping
  carries twice the people.
* :mod:`sound_drop` — the tone that carries a drop (the page ``soundlift``): the air rushing round a drop hung in a
  standing wave sucks at its waist and flattens it, a spheroid of least energy; under 155.8 dB a water drop falls,
  over an acoustic Bond number of 3.27 no spheroid is at rest and it bursts.
* :mod:`major_axis` — the satellite that lay down (the page ``explorer``): a slender body spinning about its length leaks
  energy, keeps its angular momentum and ends up turning end over end; Explorer I, 75 times as hard to turn across,
  then turns once in 6.8 s and has 1.3 % of its energy left.
* :mod:`pulled_reel` — the reel that follows its thread (the page ``yoyo``): pulled flat it rolls to the hand, steeply it
  rolls away; between lies the angle whose cosine is the hub's radius over the rim's, 60° for half.
* :mod:`quicksand_buoyancy` — quicksand (the page ``quicksand``): water pressed up with 0.99 carries all the grains, the
  mixture of 1990 kg/m³ is twice as heavy as a person, and one sinks in it to 1.03 m of 1.74 m, about the navel.
* :mod:`eye_evolution` — how chance makes an eye (the page ``eyesteps``): a strip of light-sensitive cells changes
  blindly by steps of one per cent; the eye that keeps only the better becomes a cup, narrows and grows a fish's lens
  in some 500 tries, the one that keeps everything goes nowhere; 199 generations a step by Nilsson and Pelger's reckoning.
* :mod:`dam_pressure` — the wall that feels only the depth (the page ``dam``): a lake's push on a gravity dam, the water
  under it, and the foot it needs so that it neither slides nor tips.
* :mod:`dead_blow` — the hammer without a kick (the page ``hammer``): loose shot in the head lands after the face has
  let go, and takes the bounce away when it is ``e/(1 + e)`` of the head; landing too early it only presses the face in.
* :mod:`cricket_thermometer` — the thermometer that chirps (the page ``cricket``): Walker's line of a tree cricket's
  chirps over the temperature, and the recipe it gives, "count for 13 s, add 40", read backwards.
* :mod:`hanging_cable` — chain line or parabola (the page ``suspension``): a rope hangs in the hyperbolic cosine under its
  own weight, in the parabola under a level road's, and between the two with both; the pull grows as the sag shrinks.
* :mod:`dust_surface` — flour that goes up in a flash (the page ``surface``): a kilogram as one ball and as grains, its
  surface growing as the grains shrink, the time each burns falling with the square of its width.
* :mod:`vessel_branching` — where the vessel forks (the page ``vessels``): pushing blood through against keeping it, least
  where the drag on the wall is 1.5 Pa whatever the flow; so the cubes of the branches' widths add up to the trunk's.
* :mod:`spin_dryer` — the washing machine that walks (the page ``spindryer``): half a kilogram on one side pulls with
  2687 N at 1400 turns; bolted the machine sets off, on soft springs 67 N arrive, once past the tub's own 151 turns.
* :mod:`fuel_cell` — power from hydrogen without a fire (the page ``fuelcell``): the skin lets the nuclei through and sends
  the electrons round by the lamp; a measured cell's curve, 83 % at best, 41 % at 6 A, a quarter at its most power.
* :mod:`cement_setting` — concrete hardens under water (the page ``concrete``): cement binds the water it was mixed with,
  a third of it in the solid after 28 days, dried it stops; and it sets heat free, so a metre's wall is 52 °C inside.
* :mod:`hybrid_image` — a fish up close, a cat from afar (the page ``hybrid``): one drawing's broad patches and another's
  fine lines in one picture; stepping back makes every wave finer for the eye, and where the picture fills 2.2 degrees,
  8 cm at 2.1 m, the lines lose to the patches.
* :mod:`natural_indicator` — red cabbage, blue cabbage (the page ``cabbage``): one dye in four forms that shed hydrogen
  ions one after the other (pKa 4, 7.15, 10.7); each swallows another part of daylight, and green is blue and yellow at once.
* :mod:`voice_helium` — the voice in helium (the page ``heliumvoice``): the vocal folds beat as before, and the gas in the
  breath multiplies every resonance above them by its speed of sound over air's; helium up, sulphur hexafluoride down.
* :mod:`redox_browning` — lemon on the apple (the page ``browning``): an enzyme browns grated apple as six kinds were
  measured; vitamin C turns each brown-maker back until it is used up, and the lemon's acid slows the enzyme.
* :mod:`scanning_tunnel` — feeling out atoms (the page ``stm``): the current across a gap falls 9.9 times for each tenth
  of a nanometre, so a control that keeps it steady makes a needle follow copper's atoms, 0.03 nm of swell, untouched.
* :mod:`change_blindness` — the missing window (the page ``changeblind``): two pictures take turns with a blink between,
  one window comes and goes; a search that compares five of 48 at every blink and remembers where it has been finds it
  after 5.3 alternations on average, 9.6 if it forgets. Rensink, O'Regan and Clark 1997: 10.9 s with the blink, 0.9 without.
* :mod:`star_birth_disc` — why a cloud becomes a disc (the page ``disc``): 800 clumps circle a young star every which way
  and bump, as Brahic reckoned in 1974; up and down cancels, the spin stays, and 125 are left in a disc of one sense.
* :mod:`dye_colour` — why carrots are orange (the page ``dyecolour``): a carotene's chain as a box for its electrons,
  Kuhn's ``ΔE = V₀(1 − 1/N) + (N + 1)h²/(8mL²)`` with one fitted 1.90 eV; three double bonds swallow at 284 nm, unseen,
  eleven at 466, and what comes through one centimetre of carrot goes from clear by yellow and orange to red.
* :mod:`beat_keeping` — the beat in the head (the page ``tapping``): Wing and Kristofferson's timekeeper and hand; the
  click takes the errors back, tap by tap, and without it they add up: 40 ms about the click, 191 ms after 30 beats of 700 ms
  alone, and a tempo kept 3.5 % too fast, as measured, 745.
* :mod:`mirror_molecules` — caraway and mint, mirrored (the page ``mirrormolecule``): four neighbours round a carbon
  atom and their mirror image; the triple product as the hand; twelve grips, in which at most two of four fit.
* :mod:`size_illusions` — equal by eye (the page ``misjudge``): two lengths set equal by eye, then the ruler; with
  Müller-Lyer's arrowheads the eye takes the centre of what lies round a line's end for the end (Bulatov and others
  2009), 9.8 % too long at the page's start, and repeating closes the band round that wrong value.
* :mod:`geiger_statistics` — click, pause, click, click (the page ``geiger``): particles that know nothing of each other;
  the shortest gap is the likeliest, 39 % of them are under half the mean, and a minute in the counts scatters by its
  root; Rutherford and Geiger counted 10,097 particles that way in 1910, and a dead time takes the short gaps away.
* :mod:`graham_ring` — the white ring in the tube (the page ``whitering``): ammonia and hydrogen chloride meet in a tube
  of air; the first ring where both have come to 0.04 Torr by ``p·erfc(x/2√(D·t))``, the last where as much arrives from
  either side; the first goes by ``√(D_N/D_H)`` and the sources, not by the speeds' 1.46, and S. Thompson measured it.
* :mod:`touch_two_point` — two points, one touch (the page ``twopoint``): the gap at which two blunt points are felt as
  two, measured at eleven places from 2.5 mm at the fingertip to 37.5 on the calf, beside the textbooks' rule that a
  calm nerve fibre must lie between, ``P = d/s − 1``; it fits the hand and asks too little everywhere else.
* :mod:`colour_metamers` — yellow without yellow (the page ``metamer``): three lamps of one wavelength each beside a
  lemon in daylight; where all three kinds of cones answer alike the two lights are one colour, 58, 47.5 and 6 % of red,
  green and blue here; pure light mostly lies outside the lamps' triangle, and two kinds of cones need two lamps.
* :mod:`peripheral_vision` — you see sharply only a thumb's width (the page ``fovea``): beside the gaze a letter has to
  be higher by 2.5′ a degree (Anstis 1974), ``5′·(1 + E/2°)``, and to have half its angle to the gaze free round it
  (Bouma); of 63 letters of 3 mm at 40 cm resting eyes read 25 by their size, 9 with their neighbours counted.
* :mod:`helicopter_tail` — what the little rotor at the back is for (the page ``helicopter``): the engine turns the rotor
  one way and so the cabin the other; a push at the end of the boom holds it, for a tenth of the lifting power.
* :mod:`spinning_football` — the ball that does not tumble (the page ``spiralpass``): the air turns a pointed ball broadside,
  43 m; with 600 turns a minute the same push makes its nose circle round the path, 50 m; the least spin is 437 at 27.4 m/s.
* :mod:`earth_spin` — the wind makes the day longer (the page ``daylength``): air and ground share one store of spin, so
  the whole mean wind makes the day 2.36 ms longer, November's 0.98 ms more than August's; the day's sum is the clock.
* :mod:`hand_spinner` — the spinner in the hand (the page ``spinner``): three weights round a ball bearing, braked by the
  bearing's steady torque, its grease and the air as measured in Szeged; 99 s and 474 turns, twice the flick 12 s more,
  twice the weights 83; the hand that turns it over in half a second feels 128 g on 2 cm, along the arm.
* :mod:`electron_wave_microscope` — seeing without light (the page ``electronmicroscope``): the finest detail of light and
  of electrons, ``0.61·λ/(n·sin α)``, on seven things from a hair to atoms; the waves are 150 000 times shorter, the
  picture 700 times finer, since the round lens blurs by ``Cs·α³`` and has to stay nearly shut, 6.6 mrad.
* :mod:`mach_zehnder` — a click at the dark exit (the page ``twoways``): single photons over two ways after Elitzur and
  Vaidman (1993); with both free exit 2 stays dark, with one blocked a quarter clicks there, a third found unhit.
* :mod:`laser_cooling` — cooling with light (the page ``lasercooling``): six laser beams on sixty rubidium atoms; tuned a
  little below the atoms' line the light brakes whoever runs into it, down to 184 µK here, 146 at the Doppler limit;
  tuned above, it heats. The push and the random kicks are stepped, and settle where the closed form says.
* :mod:`led_light` — light from a crystal (the page ``led``): five light-emitting diodes on one supply light the reddest
  first, each a third of a volt before ``h·f/e``; Planck's constant by one diode comes out 11 to 20 % small, by a line
  through four real ones 3 %.
* :mod:`lightning_protection` — what a lightning rod protects (the page ``lightningrod``): a ball as large as lightning's
  last jump rolled over a house; two rods 30 m apart let one of 45 m sink 2.57 m, one of 20 m 6.77, so the weak flash
  slips through where the strong one is caught, and a rod in the middle leaves the roof's edges bare.
* :mod:`loudspeaker_coil` — a coil that sings (the page ``loudspeaker``): Visaton's W 170 S by its maker's figures, a mass
  on a spring that the current pushes and the coil's own voltage brakes; 20 L of air lift its resonance from 36 to
  61 Hz, 5 L take 9 dB of the 30 Hz and boom at 100, 44 L leave no hump. The steady tone in closed form.
* :mod:`filament_inrush` — why bulbs die as they are switched on (the page ``inrush``): cold tungsten lets 15.6 times the
  current through, and a place a tenth thinner melts after 21 ms that would last at 3054 K in steady light.
* :mod:`wheatstone_strain` — weighed by a wire (the page ``straingauge``): 75 kg stretch the wires on a scale's four bars
  by 376 millionths, and a bridge of four resistances turns that into 3.76 mV and lets the temperature fall out.
* :mod:`igloo_warmth` — how snow keeps one warm (the page ``igloo``): people and a lamp in a half ball of packed snow; at
  40 °C below, two and 600 W hold 4.5 °C, two alone −25; a wall that reaches 0 °C melts until it lets out as much as
  comes in, so that no thickness of snow makes the room warmer.
* :mod:`induction_cooker` — the hob that stays cold (the page ``inductionhob``): a coil drives currents round in the pan's
  bottom; steel squeezes them into 0.11 mm and takes 1800 W, aluminium into 0.55 mm and 106 W, but a foil of it as much as
  steel. The pan's resistance from the integral over the coil's turns.
* :mod:`rfid_card` — the card without a battery (the page ``rfid``): the field of a reader's loop falls with the cube of the
  distance, 0.4 ampere-turns wake a card tuned near 13.56 MHz from 8.5 cm on, untuned from 4.8; it answers by switching a
  resistance, which moves the reader's voltage by a thousandth and falls with the sixth power.
* :mod:`error_correcting_qr` — the code with a hole in it (the page ``qrcode``): a QR code of 25 x 25 modules under a blot,
  read back while at most 14 of its 44 bytes are wrong, or 25 lost at known places; and two numbers sent as six points.
* :mod:`neutrino_detector` — the particle that goes through the earth (the page ``neutrino``): 65 thousand million of the
  sun's neutrinos a second and cm², and 22,500 t of water that notice 44 a day; most change their kind on the way.
* :mod:`hall_effect` — the current that steps aside (the page ``hall``): a magnet at a strip with a current pushes whatever
  runs to one edge, and that edge's sign tells what it is; −9 µV in copper, +31 mV in germanium short of electrons.
* :mod:`inductrack_levitation` — the train that floats on current (the page ``maglev``): magnets running over shorted coils
  start currents that brake at walking pace and carry above it; 40 tonnes lift off at 3.8 km/h and float at 5.6 cm.
* :mod:`island_biogeography` — why big islands have more kinds (the page ``islands``): kinds arrive from the mainland, others
  vanish, and where MacArthur and Wilson's two curves cross the number stays while the kinds change; 24 on 10 km² in this
  model, twice as many on ten times the area, and the plants of thirty Galápagos islands beside it.
* :mod:`xerography` — pictures made of dust (the page ``copier``): light takes the charge off a drum along a patent's
  curve, and toner goes where more than the bias is left; 700 V are gone after 7.6 mJ/m², 147 V draw a full layer of
  40,000 grains per mm², and greys live only between 38 and 58 % of the white paper's light.
* :mod:`bell_partials` — the note the bell does not have (the page ``churchbell``): three partials nearly as 2 : 3 : 4 make
  the ear hear the missing 1; 362 Hz in Ipswich, where no partial stands, 308 in Freiburg, where the octave rule says 183.
* :mod:`tone_sampling` — how often must one listen? (the page ``sampling``): a tone listened to at even intervals and
  written as numbers; at 8000 a second, 7000 Hz comes back as 1000 Hz, and every bit more puts the rounding 6 dB lower.
* :mod:`bowed_string` — the bow that sticks and slips (the page ``bowedstring``): a cello's open D under a bow, stepped
  as waves between the bridge and the finger with rosin's friction; a corner runs round once a period, the string sticks
  for 90 % of it; Schelleng's least and greatest force of the bow, 0.032 and 0.65 N at the page's start.
* :mod:`reed_clarinet` — why the clarinet sounds so low (the page ``clarinet``): a puff runs four lengths of the tube
  shut by its reed, two in the flute and the cone, so 60 cm give 146 Hz against 292; the reed as a valve keeps the tone
  going from 36 to 100 % of the pressure that shuts it. The mouthpiece's wave stepped, the rest in closed form.
* :mod:`sound_barrier_wall` — where noise comes round the corner (the page ``noisewall``): a wall takes from each octave by
  how many waves the way over its edge is longer; 8 dB from a lorry's deepest octave, 20 from the highest; light would get
  14 mm into the same shadow.
* :mod:`gecko_foot` — the gecko on the pane (the page ``gecko``): a sole divided into n tips holds √n times as much; one
  piece holds 1.5 mN, a tokay's 250 million tips 23 N, 34 times its weight.
* :mod:`firefly_sync` — a thousand fireflies, one flash (the page ``firefly``): each keeps her own time and is moved on a
  little by every flash she sees, further the later in her round; a thousand flash as one after ten rounds.
* :mod:`photosynthesis_light` — how much light a leaf needs (the page ``leaf``): what a leaf of the sun and one of the shade
  make by day against what they burn round the clock; 50 µmol/(m²·s) starve the one and feed the other.
* :mod:`body_warmth` — why the shrew is always eating (the page ``shrew``): Kleiber's fire at rest against the warmth the
  air takes; at 10 °C the shrew loses 4.7 times what it makes at rest and eats its own weight a day, the elephant a
  fiftieth; from 3.6 kg on rest alone keeps warm; a tenth of the weight in fat lasts 19 hours, or 37 days.
* :mod:`fourier_epicycles` — circles riding on circles (the page ``epicycles``): a closed line's Fourier series from its
  corners, its 200 largest circles, the pen on them; five draw a square to 4 % of the way to its corner, 21 to 1 %, and
  twice as many always leave half.
* :mod:`clonal_selection` — billions of keys in the blood (the page ``antibody``): every B cell's key is cut at random, one
  in 100,000 fits a germ, and the first of the page's cells that does, number 70,914, is a million after 6.6 days at a
  division every 8 hours; with a hundred waiting the second time it takes 4.4.
* :mod:`learning_bandit` — which machine pays more (the page ``bandit``): two machines that pay a point for a coin with
  unknown chances; testing each with 13 of 100 coins gives away 4.9 points, never testing and testing to the end 10
  each; and rules that go on testing, of which UCB1 loses by the logarithm of the coins.
* :mod:`voting_paradox` — three counts, three winners (the page ``vote``): 21 ballots that put three choices in order;
  most votes, a run-off and points each find another winner, and a second place worth a seventh of a first decides it;
  with a third each of three orders every choice loses a duel, as 8.77 % of large elections by lot do.
* :mod:`protein_folding` — how a protein finds its shape (the page ``folding``): Dill's thread of beads on a grid,
  every shape of up to 20 beads counted, 41,889,578 of which two are best; Metropolis steps find one after some ten
  thousands; and Levinthal's 3²⁰⁰ shapes, for which the universe is too young from 32 amino acids on.
* :mod:`public_key` — the padlock anyone can close (the page ``padlock``): a number locked with ``m^17 mod n`` and opened
  with a secret power, 65 to 2790 and back; a burglar who divides needs half the root of ``n``, 15.8 million divisions
  at 15 digits, the owner at most two steps for each binary digit of her key.
* :mod:`relaxation_ticker` — what makes something tick (the page ``ticking``): a store that fills and tips at two
  thresholds, 73 times a minute, led by quicker pulses only; and van der Pol's equation from round to jerky.
* :mod:`grover_search` — flip, mirror, find (the page ``grover``): Grover's search of 1996 in two amplitudes, round by
  round, for 4 to a million boxes; 804 rounds instead of half a million boxes, and too many rounds spoil it.
* :mod:`catching_egg` — the egg in the sheet (the page ``eggcatch``): the same throw stopped by a wall, a sheet that gives
  like a spring or hands drawn back; 1119, 14.7 and 7.4 N on a shell that breaks at 45.2; the shortest way that keeps it.
* :mod:`asteroid_deflection` — a nudge, years ahead (the page ``asteroid``): a probe as heavy as DART gives 150 m of
  rock 2.7 mm/s, which grow to 2600 km in ten years, too little, and make a miss of it after 32; ``3Δv·t`` on a circular
  orbit, the same three that made Dimorphos' lap 33 minutes shorter.
* :mod:`sun_rotation` — the sun that laps itself (the page ``sunspots``): spots on ``ω = 14.522 − 2.840·sin²φ`` degrees a
  day; seen from the earth a round takes 26.6 days at the equator and 28.1 at 30°, which is lapped after 507 days.
* :mod:`tidal_bay` — the bay that swings with the tide (the page ``fundy``): a channel open at one end sloshes in
  ``4L/√(gh)``, 13.3 h for the page's 375 km, and the moon's tide every 12.4 h raises 1 m at the mouth to 5.0 at the
  head. The forced standing wave with a linear friction, in closed form.
* :mod:`jet_reaction` — what a jet engine pushes against (the page ``jetengine``): the air through it, thrown back faster than
  it came; with the same fuel, seven times the air gives √7 times the push standing still and 1.7 times in cruise.
* :mod:`heat_pipe` — the pipe that beats copper (the page ``heatpipe``): 40 W go through a sip of water with 1.6 K between the
  ends, where a copper rod as thick needs 334; raised by more than 28 degrees at its hot end, the wick runs dry.
* :mod:`wet_bulb` — why 35 degrees are not 35 degrees (the page ``wetbulb``): a body gets rid of its heat by the sweat that
  evaporates, driven by the vapour pressure on the skin over the air's; at 35 °C that suffices to 74 % humidity.
* :mod:`parachute_jump` — falling twice, braking twice (the page ``parachute``): the air's push grows as the square of the
  speed until it is the weight, at 208 km/h, and again under the canopy at 21; opened in 3 s it pulls 4.3 times as
  hard, at once 73 times; and from 39 km, where the air is thin, he falls faster than sound.
* :mod:`quake_isolation` — the house on cushions (the page ``baseisolation``): one drawn earthquake under a house of
  0.5 s and under the same house on bearings of 2.5 s, 0.71 against 0.11 g for 16 cm of room; on ground that itself
  swings in 2.5 s it is 0.43 against 0.56 g and 64 cm. Linear, stepped exactly by the matrix' exponential.
* :mod:`wave_dispersion` — long waves come first (the page ``swell``): on deep water a set of waves runs at ``g·T/(4π)``, so
  of a storm 5000 km off the swell of 20 s is there after 3.7 days, that of 8 s after 9.3; how fast the waves grow shorter
  gives the storm's distance and day, from two readings to a tenth of a second.
* :mod:`lever_arm_muscle` — ten kilos in the hand, over a hundred in the arm (the page ``forearm``): a muscle hooked on
  4 cm from the elbow holds a load at 38 cm with 1039 N, and shortens by 6.9 cm while the load goes 79.6 cm.
* :mod:`tower_shape` — the tower the wind has drawn (the page ``towershape``): the wind's bending moment down a tall
  tower, the one curve whose legs carry it by their lean alone, and the Eiffel Tower's 29 panels beside it.
* :mod:`food_energy` — a bar of chocolate lifts a car (the page ``foodenergy``): 100 g of milk chocolate hold 2238 kJ, a
  tonne lifted 228 m without losses, 815 m of stairs for a person whose muscles make heat of three quarters.
* :mod:`artesian_well` — the well that flows by itself (the page ``wellwater``): water between two layers of clay stands
  under the pressure of a hill and rises 20 m over the valley's floor; two wells' cones after Thiem, with the hill for
  the far edge, and the take that dries the neighbour's.
* :mod:`river_meander` — why a river winds (the page ``meander``): the centre line of a river 200 m wide moved aside by
  its own bends and those upstream (Howard and Knutson, as ``meanderpy`` computes them). Bends of 2248 m, 11.2 widths,
  grow fastest, shorter than 1399 m they fade; two reaches within two widths cut the loop between them off.
* :mod:`reaction_wheel` — the telescope that turns by turning a wheel (the page ``reactionwheel``): with nothing to push
  on, ``ω = −J/(I + J)·Ω``; with Hubble's figures 25,854 turns of the wheel for a quarter turn, 14.1 minutes; a steady
  torque from outside goes into the wheel until it is at its limit, and magnetic rods empty it again.
* :mod:`ship_gyro` — the gyro against rolling (the page ``shipgyro``): a yacht rolls in waves from the side; its wheel
  spins and changes nothing while its frame is locked, and takes the roll out once it may tip, up to its stops.
* :mod:`curling_stone` — the stone that bends the wrong way (the page ``curling``): a glass leans forwards, grips harder
  in front and drifts against its turn; a stone gripped at the back drifts with it, but by no more than half of what its
  rim turns through, 51 cm for 2½ turns, where real ones go 70 to 130.
* :mod:`record_groove` — music as a groove (the page ``vinyl``): one tone on a record as the wave in its two walls, the
  recording curve, the needle's ball that rounds what is too tight, and the minutes and metres of a side.
* :mod:`missing_fundamental` — the tone nobody plays (the page ``missingtone``): the lowest partials of a note are struck
  out and the wave still repeats as often, so the pitch stays; all partials moved up alike move it by a fraction.
* :mod:`speaker_array` — sound that takes aim (the page ``soundbeam``): eight loudspeakers play one tone, each a little
  later than its neighbour; it is loud where the delay makes up for the shorter way, weak or silent elsewhere, and has a
  second beam where they stand too far apart for the tone.
* :mod:`tree_in_wind` — the tree that gives way (the page ``treewind``): its crown folds in the wind and catches half of
  what a stiff one would at 90 km/h, so a pine that would be down at 85 km/h stands up to 120; thin trunks snap, thick
  trees are uprooted.
* :mod:`falling_chimney` — the chimney that breaks as it falls (the page ``chimneyfall``): a tall column on a hinge turns
  as one piece, which asks more of its upper third than gravity gives; it bends, and mostly breaks between a third and
  half its height; the same shape 2 m tall comes down whole.
* :mod:`stone_skipping` — the stone that skips over water (the page ``stoneskip``): a flat disc thrown low leaves the
  water again ten times at 12 m/s, less high each time, and ends planing, still fast; thrown steeply or slowly it sinks
  at once, and with little spin it topples.
* :mod:`tower_crane` — the crane that leans back when empty (the page ``crane``): the counterweight balances the jib and
  half the load, so the empty crane pulls back as hard as the full one forwards; one moment makes the whole load curve,
  and the crane stands while its weight is over the base.
* :mod:`hot_air_balloon` — the three tonnes that float (the page ``balloon``): a bag of 2832 m³ carries what the air it
  pushes aside weighs more than the warm air in it, 724 kg at 99 °C over 20 °C, five people and the gear; a cold morning
  carries more, and a degree more lifts it by hundreds of metres.
* :mod:`powered_descent` — braking until the tank is empty (the page ``moonlanding``): a lander comes down to the Moon on
  its engine alone; what the engine must do is the speed and the time in the air, so the least is to fall and brake at
  the last moment, 62 kg from 150 m up; a second later it strikes at 15 m/s, lit at once it runs dry.
* :mod:`compton_scattering` — light bounces like a ball (the page ``compton``): a quantum of light hits an electron and goes on
  with a longer wave, by the angle alone, 2.43 pm at a right angle; the electron takes the difference. With visible light
  that is four millionths, and the kick frees no electron.
* :mod:`oblique_collision` — always at a right angle (the page ``rightangle``): a puck strikes another at rest off centre;
  equally heavy and without loss they part at 90°, however they meet; a lighter one narrows the angle, a heavier one
  widens it, so the angle weighs the struck one, as Blackett did with atomic nuclei.
* :mod:`cue_ball` — the shot that brings the ball back (the page ``cueball``): struck low, a billiard ball keeps its
  backspin through a full hit and is drawn back by it, if the cloth has not used it up on the way.
* :mod:`curved_kick` — the free kick round the wall (the page ``freekick``): a football turning eight times a second is
  pushed aside by the air with nearly its own weight; aimed 2.6 m beside the post it comes back 4.0 m, round the wall
  9.15 m away and into the net.
* :mod:`rolling_race` — the race with the soup can (the page ``souprace``): a ball, a cylinder, a ring and a can of soup
  roll down a ramp; the less has to turn along, the faster. Thin broth stays behind in the turning, so the can beats the
  ball; thick soup is dragged round by the wall and loses to it from 79 mm²/s on.
* :mod:`maple_seed` — one wing, no engine (the page ``mapleseed``): a maple seed's one wing is pulled round by the air it
  falls through and sinks at 1.07 m/s, where the same wing flat would at 1.64; the inner 72 % of the wing drives, the
  rest holds back; it settles after 0.86 m, and the wind takes it 44 m from a tree instead of 29.
* :mod:`flash_lag` — the flash that lags (the page ``flashlag``): a bar and a flash side by side, and the bar seems
  ahead; three explanations agree on a bar that goes on and part over one that stops, turns or only starts; a staircase
  of some 15 answers finds the reader's own lag to 15 ms.
* :mod:`autostereogram` — the picture in the pattern (the page ``magiceye``): dots that repeat every 80 places, and every
  64 where the figure is; eyes 65 mm apart that look behind the page see the figure 16.7 cm before the background, and
  a copy slid by 64 dots shows it to one eye alone.
* :mod:`flying_disc` — the disc that does not tip over (the page ``frisbee``): the air seldom pushes at the middle of a
  flying disc; without a spin its nose sinks and it lands after 15 m, with eight turns a second the same push makes it
  roll slowly to the side, the nose stays where it was, and it glides 26 m.
* :mod:`memory_span` — how much fits into the head (the page ``sevendigits``): ten digits one by one are three pieces too
  many for seven places, in groups 3-3-2-2 they are four; what counts is the pieces and not the information, and a test
  whose lists grow and shrink finds the length one repeats half the time.
* :mod:`silver_photography` — four atoms of silver (the page ``darkroom``): photons hit the grains of a film at random, a
  grain with four atoms of silver is turned to silver whole by the developer, 5.2 billion for each of them, and a grain
  twice as wide needs a quarter of the light; the negative printed on a second film is the picture.
* :mod:`dark_adaptation` — half an hour in the dark (the page ``darkadapt``): after a bright light the cones see best for
  7.5 minutes, then the rods, and the dimmest of six cats appears after 24; a minute of white lamplight costs 6.6 minutes,
  an equally bright red one none.
* :mod:`colour_vision_types` — what others do not see (the page ``colourblind``): a plate of dots whose number differs from
  the ground for one kind of cone alone, and vanishes for an eye without that kind; with faults on 2.2 and 5.7 % of the X
  chromosomes 79 of 1000 men are affected and 4 of 1000 women, who need the same fault twice.
* :mod:`bistable_cube` — the cube that flips by itself (the page ``neckercube``): twelve lines fit two cubes, and two
  readings hold each other down, tire and are jolted by chance; fatigue alone never flips the drawing in ten minutes,
  jolts alone five times, both together 127, every 4.8 s, irregularly as measured.
* :mod:`two_ear_unmasking` — one voice in the crowd (the page ``cocktail``): the brain takes the noise of one ear from that of
  the other, and what comes from elsewhere stays; with the voice in front and the noise 60° beside it a tone of 500 Hz may
  be 9.6 dB weaker than for one ear alone; right behind the listener the noise hides it as well as in front.
* :mod:`flicker_fusion` — when a light holds still (the page ``flicker``): the eye as a chain of slow stages that speed
  up with the light; a lamp as bright as a screen looks steady from 59 flashes a second, one ten times dimmer from 43; a
  gaze that jumps lays the flashes side by side again.
* :mod:`masonry_dome` — the dome that cracks at the foot (the page ``dome``): under its own weight each ring of stones is
  pressed down to 51.8 degrees from the crown and pulled apart below; what iron rings would have to hold instead.
* :mod:`sun_analemma` — the figure eight of the noon sun (the page ``analemma``): one photo a week, always at noon by an even
  clock; the axis's tilt alone draws an eight of two equal halves, the orbit's ellipse alone a line, and both together set
  the sundial 14.2 minutes back in February and 16.4 ahead in November; on Mars nothing crosses.
* :mod:`leaning_tower` — the tower that does not fall (the page ``pisa``): Pisa's tower on ground that gives; for each degree
  of lean the ground's hold grows 1.12 times as fast as the weight's turn, and 3.3 m more of tower would end it, though its
  centre would pass the edge only at 23.4 degrees.
* :mod:`lunar_eclipse_colour` — every sunset on the moon (the page ``redmoon``): the air round the earth's edge bends
  sunlight into the shadow; how far a ray is bent says how much air it has crossed, so the light of the shadow's middle
  came through 59 times the air overhead and has kept a little red and no blue.
* :mod:`space_elevator` — the rope into space (the page ``spaceelevator``): held up by its own turning with the Earth past
  the geostationary orbit; how much thicker it must be in the middle than at its foot, for steel and for nanotubes.
* :mod:`jump_force` — a jump on a scale (the page ``forceplate``): less than the weight while the body lets itself fall,
  nearly three times as much in the push, naught in the air, and on average over the whole jump just the weight.
* :mod:`rising_from_chair` — one gets up head first (the page ``standup``): with a straight back the centre of mass lies
  15 cm behind the heels, and 46 degrees of lean bring it over them, or a forward swing; hip and knee share 110 N·m a
  leg, and the lean only moves them from the knee to the hip.
* :mod:`leaning_ladder` — when the ladder slips (the page ``ladder``): the friction its feet need while someone climbs
  it, less than empty below its middle, more above; one out for four up never needs more than a quarter.
* :mod:`mach_bands` — the stripes nobody drew (the page ``machbands``): at the ends of a ramp between two even greys the
  eye sees a dark and a bright line, and the meter none. Taking off a share of the light around draws them, but highest
  at a hard edge, where none are seen; nine filters evened out against one another draw them at the ramp alone.
* :mod:`cochlea_map` — a piano in the ear (the page ``cochlea``): every tone runs along the inner ear's membrane to a place
  of its own; an octave takes up to 5 mm there, and one of the ear's filters some 0.8 to 1 mm whatever the pitch.
* :mod:`crown_density` — is the crown gold? (the page ``crown``): a crown and as much pure gold balance in air; under water
  the crown of 300 g silver in 1000 g is 13.0 g lighter and its end of the beam rises by 63 mm, where the water in a vessel
  would stand 0.41 mm higher; tungsten hides from it.
* :mod:`tone_holes` — the hole that shortens the flute (the page ``fluteholes``): a pipe of 38.3 cm with six holes; an
  open hole of 8.7 mm ends the tube 21 to 28 mm further on, and the drilled places give the scale to 13 cents; fingers
  below an open hole still lower its tone, by 90 cents here.
* :mod:`geostationary_orbit` — the satellite that stands still (the page ``geostation``): a lap takes longer with every
  kilometre of height, so one height alone, 35,786 km, gives a lap of one turn of the Earth; where a dish must point, and
  how soon a satellite too high, too low or on a tilted orbit leaves its beam.
* :mod:`walk_in_boat` — walking in a boat (the page ``boatwalk``): the boat slides back by the walker's share of the mass,
  98 cm for three steps; drag in proportion to the speed brings it back to exactly its start, a towed hull's drag past
  it, to the jetty.
* :mod:`boat_lift` — the boat that weighs nothing (the page ``boatlift``): a boat that sails into a trough pushes its own
  weight of water out, so the wheel's two troughs stay at 300 t each and the motors bring 1.5 kWh, a thirteenth of what
  one trough alone would take; lowered in behind shut gates, the boat counts in full.
* :mod:`sand_dunes` — the dune that walks (the page ``dunes``): the wind takes sand from its back, the steep front keeps
  it, and ``c = Q/(H₀ + H)`` lets the low dune run into the high one behind which it started.
* :mod:`booming_dune` — the dune that hums (the page ``singingsand``): in an avalanche a grain falls over the next
  ``0.4·√(g/d)`` times a second, 99 for 0.16 mm, and the slope sings if the layers fall in step; beside it the other
  account, the tone of the dry layer as a waveguide.
* :mod:`grain_silo` — more grain, but no more pressure below (the page ``silo``): Janssen's law for a silo of wheat, water
  beside it, what of the wheat hangs on the wall, and the steel wall that load buckles.
* :mod:`sound_refraction` — voices across the lake (the page ``nightsound``): sound bends towards the colder air; with one
  kelvin less on ten metres a shadow begins 271 m away, with one more six rays meet an ear at 800 m, 6.3 dB louder.
* :mod:`cavitation_shrimp` — the shrimp with the bang (the page ``pistolshrimp``): a claw's jet of 21 m/s pulls the water
  apart into a bubble of 3.6 mm, and not the claw but the bubble makes the noise, as it falls in within a third of a
  millisecond.
* :mod:`reentry_heating` — coming home from space (the page ``heatshield``): the air brakes a body that falls in at
  7.8 km/s, and a blunt nose, which brakes higher up and keeps its shock wave farther off, lets far less heat into its
  foremost point than a pointed one; too flat a path leaves the air again, too steep a one brakes too hard.
* :mod:`eutectic_alloy` — together they melt sooner (the page ``solder``): lead and tin cool in a crucible; the diagram worked
  out from NIST's Gibbs energies, the lever rule for crystals and melt, and the halt at 182 °C where the last of it freezes.
* :mod:`aperture_synthesis` — a telescope as large as the earth (the page ``radiodish``): each pair of dishes measures one
  wave of the picture, the turning earth brings the next ones, laid over one another they make the ring round M87's
  black hole; and CLEAN, which tidies it.
* :mod:`white_dwarf` — the heavier, the smaller (the page ``whitedwarf``): a burnt-out star held up by its electrons alone,
  built from its middle out; matter poured on makes it shrink, and at Chandrasekhar's limit no star stands.
* :mod:`aurora_colours` — green below, red above (the page ``aurora``): an excited oxygen atom waits 0.75 s for its green
  light and 134 s for its red, and whatever strikes it first takes the energy; so the red shines only where the air is thin.
* :mod:`whip_crack` — the whip that outruns sound (the page ``whipcrack``): a loop runs along a cord that grows ever
  thinner, a 2400th of the mass is left with all the energy, and the tip goes from 10 to 727 m/s; the loop, half as fast,
  is what cracks, and an even cord never does.
* :mod:`stretched_octave` — the piano whose octaves are too wide (the page ``pianostretch``): stiff strings have partials
  above the whole multiples, so an octave of 2 : 1 beats; a tuner widens each a little, and over the keyboard that adds up
  to some 13 cents down and 25 up.
* :mod:`ion_exchange` — lime swapped for salt (the page ``softener``): half a litre of resin beads takes the lime out of
  165 L of water of 30 °fH and gives sodium for it; 100 g of salt in a litre of brine free 91 % of the full beads, in 50 L
  only 35 %.
* :mod:`glue_contact` — glue needs closeness (the page ``superglue``): a cube of glass under a block; bare glass carries
  100 g only over a gap of up to 6.6 nm, water 1 kg at most, and hardened superglue 122 kg whatever the gap up to 0.2 mm.
* :mod:`smoke_detector` — how a smoke alarm notices smoke (the page ``smokealarm``): ions stick to the droplets and the
  current falls, or the droplets throw light into an eye beside a beam; the first is sooner below 0.3 µm, the second above.
* :mod:`hair_bonds` — curls that hate water (the page ``haircurl``): a curl set with water and a perm, cut from the rod;
  after an hour on it the first is half open after 50 minutes at 82 % humidity and a week at 65 %, and gone in water, where
  the perm keeps 63 %.
* :mod:`debris_cascade` — junk that makes junk (the page ``spacejunk``): satellites kept at their number in a band round
  the Earth, the fragments of their collisions and the thin air that brings them down; at 900 km more than 348 of them
  leave the fragments no ceiling, at 600 km more than 6196, and a single crash changes neither.
* :mod:`swelling_gel` — a glass of water in a spoon of powder (the page ``diaper``): sodium polyacrylate draws water in until
  its net pulls back as hard as its ions push; 2 g hold a glass of pure water, and with 9 g of salt a litre half of it runs
  out again.
* :mod:`ocean_acidity` — the sea turns more acidic (the page ``oceanacid``): sea water's carbonate balance under air with
  more carbon dioxide, its pH, and aragonite's saturation, which bare shells need.
* :mod:`hose_recoil` — the hose that takes three people (the page ``firehose``): the water a nozzle lets out, its push on
  the hands, the pull in the hose's wall, and the same water through another opening.
* :mod:`steel_hardening` — hard by quenching (the page ``steel``): a glowing blade cooled in the furnace, in air, oil or
  water, how much of each layer has time to become pearlite, what is left for martensite, and how hard that is.
* :mod:`ion_thruster` — a push like two sheets of paper (the page ``iondrive``): xenon ions off 1100 V race a chemical
  engine with the same tank; behind for 390 days, ten times as fast in the end. More voltage, less xenon and less push.
* :mod:`rubber_crosslinks` — sulphur makes the tyre (the page ``vulcanise``): bridges thrown at random between long
  chains, the one great piece from half a bridge a chain on, its loops, the stiffness and the limit of stretch they give.
* :mod:`chocolate_crystals` — chocolate that snaps (the page ``chocolate``): cocoa butter's quick crystal forms and the fifth,
  stirred cold, warmed or seeded, set in the mould and kept four days; two parts in a hundred of seeds decide the bar.
* :mod:`popping_corn` — the kernel as a boiler (the page ``popcorn``): water bound in a kernel's starch cannot boil while the
  hull holds; the steam's pressure up to the pop at some 180 °C, and why steam alone would make far too small a flake.
* :mod:`pelton_wheel` — half as fast as the jet (the page ``pelton``): what a wheel with buckets takes out of a jet of
  water, most at half the jet's speed, what the water keeps and what friction in the bucket eats.
* :mod:`wall_insulation` — heat finds the gap (the page ``thermalbridge``): a wall of bricks, glass wool and blocks with a
  slab of concrete through it; the steady temperatures on a grid, and why closing the gap saves 23 W of a storey's 45
  where ten centimetres more wool save 13.
* :mod:`evaporative_cooler` — cooling without power (the page ``claycooler``): two clay pots with wet sand between them; where
  the evaporating water and the heat from outside balance, 23 °C in dry air of 38, and two days with one filling of water.
* :mod:`climbing_fall` — not how far, but how much rope (the page ``climbingrope``): two falls into a climbing rope taken as a
  spring, its greatest pull by the fall factor, its stretch and the time to the lowest point, beside a static rope.
* :mod:`penguin_huddle` — warm in the crowd (the page ``penguins``): the coldest bird walks to the least cold place, and in
  the wind every one of 60 has stood outside after 54 turns; in calm air 32 are never outside in 300.
* :mod:`frequency_modulation` — noise one does not hear (the page ``fmradio``): one tune in a radio wave's height and in its
  beat, the same crackle, hiss or second station on both; in a hiss a tenth as strong as the station the tune stands 15 dB
  above it in the height and 34 in the beat, at 30 % the lead has shrunk to 3 dB, and the stronger of two stations wins.
* :mod:`freezing_lake` — four degrees at the bottom (the page ``lakefreeze``): a lake of 5 m in air of −10 °C mixes down to
  3.98 °C, cools a thin layer alone and has ice on day 5.1; without water's peak on day 8.4; if ice sank it were solid on
  day 106, where floating ice is a metre thick.
* :mod:`pressure_cooking` — hotter than boiling (the page ``pressurecooker``): potato cubes in an open pot and under a
  valve; the water at 120.6 °C softens them 11.5 times as fast, and the heat's way in leaves cubes of 2 cm 2.3 times.
* :mod:`chimney_draught` — the taller, the better it draws (the page ``chimneydraft``): a warm column of air is lighter
  than the cold one outside; the pull, the flow past hearth and wall, the best heat, and the speed no height surpasses.
* :mod:`xray_tube` — where X-rays come from (the page ``xraytube``): of 1000 J that electrons bring to tungsten at 100 kV
  7.4 leave as braking rays and 0.16 in the metal's lines, the rest is heat; what aluminium, flesh and bone let through.
* :mod:`bridge_flutter` — the wind that shook a bridge apart (the page ``flutter``): the old Tacoma Narrows deck twists in a
  steady wind; the air brakes the twist at first and feeds it above 30 km/h, where a swing is larger than the last.
* :mod:`dew_point` — when the mirror fogs (the page ``fogmirror``): the room's dew point, glasses at 0 °C that gather 1.1 g
  of water a square metre until they reach it after 114 s and are clear after 253, a mirror, and what airing leaves.
* :mod:`beta_spectrum` — the energy that was missing (the page ``betadecay``): radium E gives off 1161.5 keV at every
  decay, its electrons have 314 on average; Fermi's spectrum, single decays, and the end a neutrino's mass would cut.
* :mod:`bose_einstein_gas` — when all atoms do the same (the page ``condensate``): 40 000 rubidium atoms in a trap, cooled;
  below 289 nK the higher states run out of room, and at 150 nK 84 per cent share the lowest one.
* :mod:`natural_reactor` — a reactor nobody built (the page ``oklo``): uranium ore with water between its grains; two billion
  years ago, with 3.7 % uranium-235, 117 neutrons follow on 100 and it ticks; today no mixture with water gets past 84.
* :mod:`quantum_random` — the dice nobody can know (the page ``quantumdice``): a machine that strikes out seeds foretells a
  computer's bits after 18 of them, and wins half its bets on a photon's; NIST's two tests, π, and von Neumann's pairs.
* :mod:`earth_bulge` — the Earth is not round (the page ``earthbulge``): a spinning ball of fluid, evenly filled 1/232
  flat at the Earth's day, 1/580 if all pulls towards the middle; the 1/298 measured asks for 19 % of the mass there.
* :mod:`aperture_problem` — which way the stripes go (the page ``barberpole``): striped paper behind a window shows only its
  motion across the stripes; their ends run along the edges and on average from corner to corner, up a high window.
* :mod:`tether_winding` — the cord that winds up (the page ``tetherball``): two balls on cords that shorten alike, one pulled
  in through a tube, twice as fast at half the cord, one wound round a pole, as fast as before.
* :mod:`cycloidal_pendulum` — the pendulum that always takes the same time (the page ``cycloidpendulum``): two pendulums,
  one let go far out, one close in; on free strings they drift apart, between Huygens' cheeks they stay in step.
* :mod:`spin_launch` — a sling into space (the page ``spinlaunch``): an arm of 45 m at 2.1 km/s turns 7.4 times a second and
  its load weighs ten thousandfold; how heavy the arm must be depends on the speed and the material, not on its length.
* :mod:`magnetic_domains` — iron's hidden magnets (the page ``domains``): a nail of small regions, each fully magnetic
  one way or the other, turned over in jumps by a coil's field; what stays, what a hammer and heat undo.
* :mod:`gravity_pendulum` — the clock runs slow in the mountains (the page ``gravitypendulum``): a pendulum clock from the
  valley loses 23 s a day on the Zugspitze and 128 from Paris to Cayenne; the rock of a plateau gives back a good third.
* :mod:`seismograph` — the mass that stays put (the page ``seismometer``): a weight on a spring of 5 s in a shaking frame;
  at two swings a second its pen writes the floor's 5 mm true, at one in ten seconds a quarter: the mass goes along.
* :mod:`sloshing_cup` — why coffee spills (the page ``coffeespill``): the coffee in a mug 8.2 cm across swings 3.3 times a
  second by itself, nearly twice with every step; the small second beat of the carrying hand meets it and builds a wave
  21 times as high as its own way, a slower or faster step, a narrower cup or foam does not.
* :mod:`car_suspension` — springs alone will not do (the page ``shockabsorber``): a quarter of a car driven over a bump;
  without a damper the body still bounces 3 cm after ten seconds, with a good one it is calm after 0.7 s; the least
  shaking wants a damping ratio of 0.20, the steadiest grip 0.42.
* :mod:`residual_current` — the switch that counts (the page ``rcd``): both wires of a circuit through one iron ring, a side
  path that takes some of the current past it, the longest time the device may take, and the curve below which fibrillation is unlikely.
* :mod:`trusted_start` — important, seen from where (the page ``pagerank``): the surfer who starts over on pages the
  visitor chose; with a vote for every page a link farm of eight puts its shop in front, 23.4 %, seen from a page that
  leads to no farm it gets nothing, and one link from a page taken in lets it back.
* :mod:`defibrillator` — the jolt that stops the whirl (the page ``defib``): a sheet of tissue in which broken waves chase one
  another; lifted by 80 % all at once it falls silent and its pacemaker takes over, by 50 % it whirls on.
* :mod:`edit_distance` — how far one word is from another (the page ``editdistance``): the fewest letters to change, drop
  or add, found with a table of boxes instead of trying every way; keys that touch may cost less, and the same table picks
  the nearest word of a short list.
* :mod:`positive_test` — positive, and mostly healthy still (the page ``bayestest``): a test right in 99 of 100 cases, and
  of a thousand people of whom three are ill 13 are positive, 10 of them healthy; an alarm multiplies the odds by 99
  from wherever one stands, and a second test with mistakes of its own turns 23 % into 97.
* :mod:`formation_flight` — why geese fly in a wedge (the page ``vformation``): beside the wing tips of the one ahead the
  air rises; seven geese 20 cm apart spare a third of their induced drag, the first of them hardly any, and closer up
  behind one another they spare no more together, only the first a larger part of it.
* :mod:`counter_current` — warm feet would be costly (the page ``countercurrent``): a duck's leg on ice; with artery and
  vein apart the feet take 9.0 W, side by side the same way 5.2, against each other 1.1, for only that way can more than
  half the warmth cross over.
* :mod:`foehn_wind` — why the föhn is warm (the page ``foehn``): air that comes down behind a mountain has warmed by
  9.8 K a kilometre, whether it rained out on the way up or was drawn down from the crest's height with no rain at all;
  for the page's air both arrive nearly as warm, 25.7 and 26.3 °C.
* :mod:`yield_stress` — first nothing, then all of it (the page ``ketchup``): ketchup in a tube of 14 mm turned over stays,
  pulled with 39.5 Pa where 45 are needed; after a jolt it runs on by the same weight, 12 cm in 35 s.
* :mod:`gamblers_ruin` — whoever has less is likelier to lose (the page ``ruin``): two purses and a coin until one is empty;
  with a fair coin the chance is the share of the chips, with a roulette's zero it falls the faster the finer they are.
* :mod:`knot_friction` — why a knot holds (the page ``knots``): the reef knot jams itself from a friction coefficient of 0.21,
  the granny knot, half of it tied the other way round, only from 0.26; and three colours prove a closed trefoil no ring.
* :mod:`illusory_contours` — the triangle nobody drew (the page ``illusorytriangle``): three notched discs and a white
  triangle between them; edges in line are joined, turned by more than 1.9° they are not, and wedges opened to 100° leave
  8.9° of leeway before no curve that bends one way joins them.
* :mod:`tumbling_toast` — the bread that falls on its butter (the page ``toast``): nudged over the edge of a 76 cm table a
  slice makes two thirds of a turn on its way down; three quarters, and the butter would be on top.
* :mod:`dram_refresh` — the memory that keeps forgetting (the page ``dram``): bits kept as leaking charges, read and written
  again every 64 ms; of 40 full cells half are lost 10 s after the power goes, and refreshed every 10 s just as many.
* :mod:`size_weight` — small and heavy (the page ``sizeweight``): of two boxes of 375 g the one of 550 cm³ feels 105 g heavier
  than the one of 950, after a formula fitted to thirty people; 61 g of sand in the large one make both feel alike.
* :mod:`colour_constancy` — white and gold, or blue and black? (the page ``thedress``): two colours measured on the photograph
  of a dress, divided by the lamp one assumes; dim light of 12 000 K leaves white and gold, bright light of 3500 K blue and
  black, and that lamp must be at least three times as bright.
* :mod:`yoyo_despin` — two weights stop the satellite (the page ``despin``): two weights on cords unwind from a spinning
  satellite and unhook when they point straight out, after Fedor (NASA, 1961); cords of ``√(I/m + a²) − a``, here 4 m,
  leave it standing still from any spin, 3 m leave 15.0 of 60 rpm, 5 m turn it backwards at 12.0.
* :mod:`bowling_hook` — the ball that turns late (the page ``bowlinghook``): a bowling ball with side spin slides over
  oil and then over dry boards; how far it turns, 7.0°, is settled as it is let go, and the oil says where: 2.3° over
  the first 12.2 m, the rest within 3.8 m of the end of the oil.
* :mod:`ball_on_finger` — the ball on a fingertip (the page ``fingerball``): a basketball rolling on a round tip stays up
  above 5.8 turns a second, a solid one of its size only above 8.8; rubbing on the finger it loses 0.29 a second every
  second and slips off after 9.0 s.
* :mod:`electric_eel` — a battery made of cells (the page ``electriceel``): 4000 cells of 0.15 V in a row make 600 V, 255 of
  them left as the current runs through fresh water; in the sea next to nothing is, and the same cells do as well again only
  in short rows, many side by side.
* :mod:`motorbike_wheelie` — when the front wheel rises (the page ``wheelie``): the weight moves back as a motorbike speeds
  up, and at ``g·b/h``, 1.00 g with the centre as high as it is ahead of the rear wheel, the front one carries nothing;
  lifted, it needs ever less push, none at all 45° up, so a held throttle turns the bike ever faster.
* :mod:`sound_induced_flash` — one flash, two beeps (the page ``soundflash``): a model of eye and ear counting blurredly
  sees two flashes in 59 % of the trials, 21 without the sound; when the sound comes half a second later it is without effect.
* :mod:`sun_synchronous_orbit` — always at half past ten (the page ``sunsync``): the Earth's bulge turns a tilted orbit; tilted
  8.5° past the poles at 786 km it keeps up with the Sun, straight over them it comes 3.9 minutes earlier every day.
* :mod:`einstein_de_haas` — the magnet that turns (the page ``einsteindehaas``): reverse the magnetism of a hanging iron rod
  and it turns by 0.14°; reversed in time with its swing its light covers 10.9 cm, and would cover 20.8 if electrons on
  orbits carried the magnetism: in iron 96 % of it is spin.
* :mod:`contrast_sensitivity` — the hill everyone sees differently (the page ``contrastchart``): stripes finer to the right
  and fainter upwards; the edge where one loses them has its top at 3.6 waves a degree, measured on 96 adults, and moves a
  sixth of the picture to the left with every doubling of the distance.
* :mod:`horn_loudspeaker` — louder without a battery (the page ``megaphone``): a funnel lets 95 % of a tone of 1000 Hz out of the
  mouth instead of 21 and bundles it, 9.8 dB in all or 3.1 times as far; a flared one stops below 245 Hz.
* :mod:`chilli_heat` — chilli opens the heat sensor (the page ``chilli``): warmth and capsaicin open one and the same channel;
  10 nmol/L in a mouth of 37 °C open as many as 43 °C would without, half of them, and a mouth cooled to 31 °C undoes it.
* :mod:`bicycle_dynamo` — light from the wheel (the page ``bikedynamo``): a hub dynamo's voltage grows with the speed, its
  coil's reactance as well, so the lamp has 6.0 V at 15 km/h, 7.1 at 30 and never more than 7.7; 19.6 without the coil's
  inductance at 30.
* :mod:`visual_search` — the one red thing pops out (the page ``findred``): a red T among 30 things takes 460 ms with all
  others blue, 910 with half of them red and 1330 with all, for a colour is seen everywhere at once and red letters are
  looked at one by one; the visitor's own times over 6, 18 and 30 things. Treisman and Gelade 1980: 28.7 ms a letter.
* :mod:`object_tracking` — how many balls one can follow (the page ``trackballs``): one look going round, 70 ms a ball, that
  keeps places only; of ten balls it still has eight of eight at 1 diameter a second, 2.9 of four at 4 and a single one
  for sure at 8. Set by one of the limits Holcombe and Chen measured in 2013, 7 a second; 3.6 and 2.4 for their 4 and 2.6.
* :mod:`somatogravic_illusion` — speeding up or climbing? (the page ``falseclimb``): the inner ear feels weight and inertia
  as one pull, so level flight speeding up by 2 m/s² in the dark feels like a nose 11.5° up, a steady climb with the same
  surplus thrust, 11.8° up, nearly the same, and so does a dive.
* :mod:`anamorphic_floor` — the hole in the pavement (the page ``streetpainting``): a pit 1 m deep, painted for one eye, fits
  into its own rim, a block 1 m high takes 8.7 m of pavement; a step of 0.8 m aside and the painting fits a pit that leans
  by 26.6°, whatever its depth.
* :mod:`asteroid_spin_limit` — the asteroid that flies apart (the page ``rubblepile``): a heap of rubble turning so fast that
  gravity no longer holds the loose stones at its equator, at 2.20 hours for 2250 kg/m³ whatever its size; how high they
  rise, and the pull a glue would have to bear, which grows as the square of the size.
* :mod:`guitar_pickup` — the guitar that hardly sounds (the page ``guitarpickup``): the pickup hears how fast the steel string
  moves right above it; a quarter of the string's length from the bridge it is deaf to 330 Hz on the low E, whatever the
  fret; a second coil turned round doubles the string and takes the mains' hum away; nylon is silent.
* :mod:`ruler_drop` — catch the ruler (the page ``rulerdrop``): a falling ruler is a clock, 20.0 cm stand for the 202 ms that
  2584 students needed on average; half a 50-franc note is through after 118 ms, on the Moon after 291.
* :mod:`continuity_illusion` — the tone behind the noise (the page ``tonethroughnoise``): a tone is cut out for 200 ms and
  noise fills the gap; one hears it go on if the noise could have hidden it, here up to 58.8 dB at 1000 Hz, and clearly some
  10 dB below that (Warren and others 1972); had it gone on, the ear's filter would have got 0.07 dB more.
* :mod:`equal_loudness` — equally loud is not equally strong (the page ``equalloud``): how strong a tone of any pitch must be
  to seem as loud as one of 1000 Hz, by ISO 226; turned down by 30 dB from 80 phon, a tone of 50 Hz falls to 30.7 phon.
* :mod:`bird_on_wire` — the bird on the wire (the page ``birdwire``): both feet on one conductor have 11.5 kV against the earth
  and 3.8 mV between them, which drive 0.09 µA; charging and discharging the bird takes some 40 µA; touching the mast as well
  would drive 260 mA. A live eagle breathed faster at 6.3 mA (Nelson, by the Avian Power Line Interaction Committee).
* :mod:`mental_rotation` — turning in the head (the page ``mentalrotation``): is the turned thing the same or its mirror
  image? At 60° a second and 1 s for the rest, 120° take 3 s; of a mirrored one 7 or 8 cubes of ten fit at best. The
  visitor's own times over 0 to 180°. Shepard and Metzler 1971.
* :mod:`phase_dimmer` — light in slices (the page ``dimmer``): the dimmer blocks a part of every half wave, a hundred times a
  second; half the time blocked leaves half the power, the first or the last quarter of it takes only 9 %; a filament's light
  swings by 29 % at half, a lamp without a lag goes out every time.
* :mod:`aluminium_smelting` — the metal that current sets free (the page ``aluminium``): alumina in molten cryolite, carbon above,
  liquid aluminium below; at 4.60 V and 95 % of the current a kilogram takes 14.4 kWh, 5.99 of them unavoidable; melting old
  metal takes at least 0.39.
* :mod:`camera_flash` — saving up for a flash (the page ``flashcharge``): 1.2 W fill a camera's capacitor with 8.2 J in 6.8 s, and
  the tube takes them in 0.16 ms, at 51 kW: the same energy, 43 000 times as fast; let off after half the time, half the light.
* :mod:`tesla_coil` — the coil that throws sparks (the page ``teslacoil``): two circuits in tune, one of 47 nF at 20 kV,
  one of 25 pF; within five swings 86 % of the energy is above, at 805 kV of the ideal 867, and at 566 if the first
  swings a tenth too slowly.
* :mod:`open_fridge` — leaving the fridge open (the page ``fridgeopen``): 200 W drawn from the kitchen in front, 300 W given off
  behind; the 100 W of electricity stay, and a day later it is 22.9 °C instead of 20. With its back outdoors it would cool.
* :mod:`regenerative_braking` — braking fills the battery (the page ``recuperation``): a pass 1000 m high costs an electric car
  7.0 kWh and gives 3.3 back, 47 % at 8 % of slope whatever the height; a full battery takes nothing.
* :mod:`cable_echo` — where the cable is broken (the page ``cableecho``): a pulse comes back from a break after 12.0 µs, in a
  cable where it runs at 0.57 of light's speed from 1025 m away; a break returns it upright, a short upside down, and measured
  from both ends the place comes out right though the speed is set wrong.
* :mod:`doppler_ultrasound` — blood one can hear (the page ``bloodflow``): blood at 72 cm/s under a probe of 5 MHz at 60° sends an echo
  2338 Hz higher back, a tone in the range of hearing; at 90° there is none, and at 45°, with 6000 pulses a second, it is read
  as 59 cm/s backwards.
* :mod:`thermocouple` — two wires measure a glow (the page ``thermocouple``): nickel-chromium and nickel between 1000 °C and
  a terminal at 20 °C give 40.48 mV; read without the terminal that is 979.6 °C, for the pair tells a difference.
* :mod:`kettledrum` — the drum with a note (the page ``timpani``): a head that has to move more air than it weighs itself; over
  the kettle its tones stand as 2 : 3.03 : 3.99 : 4.93 : 5.85, without air as 2 : 2.68 : 3.33 : 3.96 : 4.58.
* :mod:`gong_shimmer` — the gong that blooms (the page ``gong``): a flat steel sheet with sixteen modes, coupled by its own
  stretching; a hard stroke begins at 42 Hz and is four times as bright a second later, a soft one stays at 22 Hz.
* :mod:`ionic_wind` — wind without a fan (the page ``ionwind``): thin wires at 20 kV, a grid 3 cm behind them; ions push the
  air with 19 mN on 100 cm², a wind of 1.8 m/s, for 1.9 W, of which 0.9 % is in the wind; one ion hands on 1860 times as much
  as it would carry in a vacuum.
* :mod:`geomagnetic_storm` — the storm that cuts the power (the page ``solarstorm``): a magnetic swing of 100 nT in 5 minutes
  over poor rock makes 1.29 V/km along the ground, which drives 52 A through each conductor of a 300 km line earthed at both
  ends; at some 17 A transformers saturate. In 1989 Québec's grid was down within 90 seconds.
* :mod:`piezo_igniter` — a spark from a crystal (the page ``piezolighter``): a hammer presses a rod of piezoelectric ceramic with
  1000 N, 12.0 kV, and at 751 N already a spark jumps 3 mm of air; a thumb alone gives 120 V; over 1 mm the spark is
  too weak for butane.
* :mod:`aeolian_tone` — wires that sing in the wind (the page ``aeolian``): vortices leave a 2 mm wire in 5 m/s of wind 473
  times a second, twice as often in twice the wind or behind half the wire, whatever its length and tension; those set its
  own notes, and a power line of 350 m has one every 0.24 Hz, so each wind finds one.
* :mod:`touch_tones` — every key two tones (the page ``dtmf``): the exchange asks seven filters which two pitches it hears,
  finds them in noise as strong as they are within 25.6 ms, and needs neither too short nor too long a listen.
* :mod:`singing_ice` — the lake that whistles (the page ``lakeice``): bending waves of a crack 200 m off in 10 cm of ice, the
  high ones first; the whistle falls for 0.13 s to 311 Hz, that tone stands 0.35 s until the bang is there through the air.
  Its pitch times the thickness is 31 Hz·m in any lake; read so, five drilled thicknesses come out within 9 %.
* :mod:`cochlear_implant` — hearing with 20 wires (the page ``implant``): a tune and five vowels cut into a few bands, each
  sent on as one strength; four channels keep 96 % of the vowels and 12 % of the steps of the tune, twenty all of them and 62 %.
* :mod:`singers_formant` — one voice against the orchestra (the page ``singersformant``): a vowel's partials over an
  orchestra's average spectrum (Sundberg 1972); with the third to fifth resonance drawn together near 2.8 kHz a voice of
  87 dB stands 3.7 dB out of an orchestra of 90, at a note of 147 Hz.
* :mod:`stereo_panning` — the voice between the speakers (the page ``stereo``): two equal loudspeakers put it in the middle,
  6 dB move it 45 % of the way to one of them, and 25 cm beside the middle seat it sits wholly in the nearer one.
* :mod:`chalk_squeak` — the squeaking chalk (the page ``chalksqueak``): pushed at 45° it sticks and slips 1890 times a
  second, dragged, quicker or broken in two it is quiet; at 55° the arm's spring lifts it off the board 15 times a second and
  it writes dots 10 mm apart; past 59° it wedges.
* :mod:`habitable_zone` — not too hot, not too cold (the page ``goldilocks``): how warm a planet's ground is by its star's light
  and its air, and between which distances from a star climate models allow liquid water, 0.95 to 1.68 round the Sun.
* :mod:`star_trails` — circles round the pole star (the page ``startrails``): the sky turns 15.04 degrees an hour about a
  pole as high as the latitude, so every star draws a circle, flat at the pole, straight up from the horizon on the equator.
* :mod:`orbital_rendezvous` — brake to catch up (the page ``docking``): a push of 0.3 m/s towards a station 5 km ahead leaves
  the ship 10 km behind after a lap; braked by the same it is there, since its lap is 0.65 s shorter.
* :mod:`io_tides` — the moon that is kneaded (the page ``io``): on an orbit 0.4 % off a circle Jupiter's pull makes Io's bulge
  rise and fall by 16 m every 42 hours, 68 TW of heat; without its neighbours the ellipse would fade in 211 000 years.
* :mod:`element_origin` — where gold comes from (the page ``goldorigin``): iron-56 catches 141 neutrons and always ends as gold,
  in 19,000 years in an old star's 10⁷ neutrons per cm³ and in 4.4 seconds in 10²⁴; one neutron more makes mercury slowly and
  platinum fast, and so mercury-198 tells how little of the gold came slowly.
* :mod:`adaptive_optics` — the mirror that wobbles (the page ``adaptivemirror``): 1129 pushers behind a telescope's mirror, set
  1000 times a second, take the air's bends out of the starlight; in the infrared 95 % of the sharpness is left, in visible
  light, whose calm patches of air are 5.9 times narrower, 34 %.
* :mod:`knuckle_crack` — what cracks in a finger (the page ``knucklecrack``): pulled at 80 N the fluid in the joint tears, and
  the gas in the gap keeps it silent for 13 minutes in the model, about 20 as reported.
* :mod:`leap_year` — the day that comes every four years (the page ``leapyear``): the seasons need 365.2422 days, a calendar
  counts whole ones; without leap days Christmas is in summer after 383 years, with one every fourth year a day off in 128.
* :mod:`neptune_discovery` — the planet found by reckoning (the page ``neptune``): Uranus's 21 errors of 1780 to 1840 as Adams
  had them, and the unseen planet that explains them; at Neptune's distance they lead to 326.5°, 0.9° beside where it stood.
* :mod:`candle_oscillator` — candles that flicker in time (the page ``candlesync``): a hot flame uses up its air, sinks and flares
  up again; three candles pulse 9.8 times a second, two bundles of six pulse together up to 3 cm apart and in turn beyond.
* :mod:`cavendish_balance` — weighing the Earth (the page ``weighearth``): two lead balls of 158 kg draw two small ones on a
  hanging arm 3.8 mm aside; the time of a swing gives the wire's stiffness, and the two the Earth's density.
* :mod:`atmospheric_escape` — where the air has gone (the page ``airless``): one nitrogen molecule in 7.4 billion is fast enough
  to leave the Moon at noon, one in 10⁸⁴ at the top of the Earth's air; what that share does to a gas in time, by heat alone.
* :mod:`lake_seiche` — the lake that rocks (the page ``seiche``): a gale tilts Lake Geneva by 6.4 cm and drops, and a wave as long as
  the lake runs there and back in 62 minutes; through its shallow and its deep basin in 79, where 73 were measured.
* :mod:`circadian_clock` — the clock in the head runs late (the page ``jetlag``): the days an inner clock needs after a flight
  east and after the same flight west, 8.7 and 5.9 for six time zones, and from which flight on it goes the long way round.
* :mod:`quantum_teleportation` — sent, not copied (the page ``teleportation``): an entangled pair, one measurement on two atoms and
  a call of two bits, and the atom there has the state of the one here; without the call it answers like a tossed coin.
* :mod:`glass_transition` — the old pane with the thick foot (the page ``windowglass``): a pane under its own weight, its
  glass a melt above 537.5 °C and frozen below; 800 years in a room make its foot 0.41 pm thicker, less than an atom, and a
  tenth would take 819 thousand million years.
* :mod:`glugging_bottle` — glug, glug, glug (the page ``glugging``): half a litre upside down takes 8.5 s, air and water in turns
  through one opening, some ten times a second; swirled, with an air core half as wide as the opening, 2.6 s in the model.
* :mod:`enso_oscillator` — the warm water that sloshes back (the page ``elnino``): the middle Pacific warms itself, until its
  own wave comes home from Asia after 349 days and cools it; a swing takes 3.5 years, with weather 2.2 to 7.5.
* :mod:`uranium_chain` — fourteen steps to lead (the page ``decaychain``): uranium-238's fourteen decays, solved by doubling
  the time; after 1.5 million years every daughter decays as often as the uranium, and a gram of it keeps three atoms of
  polonium-214.
* :mod:`maxwell_demon` — the molecules' doorman (the page ``maxwelldemon``): sixty molecules in two boxes, a door for the fast one
  way and the slow the other: from 300 K to 599 and 127, worth 81·10⁻²¹ J of work; 412 notes wiped cost at least 1183.
* :mod:`franck_hertz` — atoms take whole portions only (the page ``franckhertz``): electrons through mercury vapour leave 4.9 eV
  or nothing, so ever fewer reach the plate from 4.9 V on, and again from 9.8 V; a queue in closed form, and 200 of them drawn.
* :mod:`melting_crystal` — when the lattice gives way (the page ``melting``): 224 argon atoms in a flat sheet, heated: 53 K, then
  the order goes and the thermometer falls to 48 while the heater goes on; three quarters of the heat end between the atoms.
* :mod:`emulsion` — oil and water, for good (the page ``mayonnaise``): one yolk could coat the drops of 1.1 L of oil, but with
  20 mL of vinegar the water runs out at 194; pressed drops of 5 µm make 80 % oil about 970 Pa stiff.
* :mod:`reverse_osmosis` — drinking water from the sea (the page ``seawater``): sea water pushes back with 28 bar, and harder the
  more of it is through; 60 bar win 53 litres of a hundred, for 2.2 kWh a cubic metre, at least 1.1.
* :mod:`dry_ice` — ice without a puddle (the page ``dryice``): frozen carbon dioxide is gas at −78.5 °C, 22 degrees before it
  could melt; from 5.18 bar on it melts; a kilogram becomes 547 litres, 5.3 % of the air of an unaired room of 10 m³.
* :mod:`co2_vibration` — the gas that swallows heat (the page ``carbondioxide``): a carbon dioxide molecule's three ways to swing,
  which of them move its charge and so take up heat rays, and why nitrogen's and oxygen's one does not.
* :mod:`bubble_raft` — soap bubbles as metal (the page ``bubbleraft``): a row of 24 bubbles with a gap slips by one bubble at
  5.4 % of the push a perfect row withstands, a firmer foreign bubble makes it 23.3; and what that means for copper.
* :mod:`match_ignition` — one stroke and it burns (the page ``matchstick``): rubbing brings a match head's touching spots to
  144 °C, enough on the strip with its phosphorus, not for the head alone, which would need a stroke almost four times as fast.
* :mod:`tears_of_wine` — the wine that climbs its glass (the page ``wineglass``): alcohol leaves the film, the skin pulls
  upwards at 0.68 mm/s, gathers and weeps; under a lid the film only runs down.
* :mod:`banana_dose` — how radioactive a banana is (the page ``banana``): 13 decays a second in it, 3972 in a person of 70 kg;
  the surplus leaves within hours and gives as much dose as the body's own potassium in 87 seconds.
* :mod:`gelatin_gel` — water that stands (the page ``jelly``): a third of a gram of triple helices is the least that nets
  100 g of water; 2 g of gelatine out of the fridge have 1.2 g of them, and warmed to 26.4 °C the net falls apart.
* :mod:`silver_tarnish` — the sulphur leaves, the silver stays (the page ``silver``): 87 % of the black on a spoon is silver;
  aluminium touching it in salt water gives the electrons that free it, 12.6 mg from 200 nm on 100 cm² for 1.05 mg of
  aluminium, but as a film with 40 % pores; a cloth takes it all away.
* :mod:`balloon_in_car` — the balloon that leans forwards (the page ``carballoon``): in a car speeding up by 3 m/s² the
  air presses 9 Pa harder at the rear, so a helium balloon leans 17° to the front and a hanging ball 17° to the rear.
* :mod:`water_hammer` — why pipes bang (the page ``waterhammer``): a valve that shuts in 5 ms adds 20 bar in a copper pipe of
  10 m, a tap shut in 100 ms only 3, since the first wave is back after 15 ms; behind the wave the water tears from the tap and
  slams back.
* :mod:`fan_and_sail` — a sail in one's own wind (the page ``fanboat``): a flat sail takes back the 0.340 N the fan gave and the
  cart stands; a cup that turns the air by 120° rolls it forward with 39 % of the push, no sail at all backward with all of it.
* :mod:`survivorship_bias` — the holes one does not see (the page ``planeholes``): 400 planes are hit evenly, 344 come back,
  with the fewest holes per square metre in the engines, whose hits are the deadliest; Wald's way back from the holes.
* :mod:`activated_carbon` — a football pitch in a spoon (the page ``activecarbon``): 6 g of charcoal with slits of 1 nm have 7044 m²
  of wall; dye sticks to it one molecule thick (six measured carbons within 11 %), by Langmuir's formula, and Thomas's solution
  of 1944 says how the blue moves down the filter: 150 L come out clean, 347 with twice the charcoal.
* :mod:`ensemble_forecast` — fifty weathers for tomorrow (the page ``forecast``): Lorenz's toy atmosphere of 40 places forecast
  fifty times from starts that hardly differ; an error doubles in two days, and after five the runs disagree.
* :mod:`parallel_parking` — how small may the gap be (the page ``parking``): backing in on two arcs with the wheel at its stop, a
  compact car needs its own length and 1.66 m; the front corner has to swing past the car in front.
* :mod:`inspection_paradox` — the bus is always late (the page ``buswait``): buses at uneven gaps, on average one every ten
  minutes; long gaps catch more people, so one waits 5·(1 + s²) minutes, ten at pure chance, with s the gaps' spread.
* :mod:`picture_hanging` — two nails, and one is not enough (the page ``picturenails``): a cord's way round nails as a
  word whose opposite turns undo each other, and which pulls let the picture fall.
* :mod:`house_of_cards` — the house of cards (the page ``cardhouse``): a leaning pair needs a friction of half its slope, under
  storeys nearly all of it; at 25 degrees and 0.35 two storeys stand and the third slips.
* :mod:`secret_sharing` — three of five open the safe (the page ``secretshare``): Shamir's curve through points, reckoned with
  remainders; any three shares give the safe's number, two leave all 101 possible, and in plain numbers only 12.
* :mod:`minimax` — the opponent who never loses (the page ``tictactoe``): noughts and crosses against a machine that plays all
  255,168 games to their end before it moves; pruning meets 20,866 positions instead of 549,946; best play is a draw.
* :mod:`railway_wheelset` — the wheel that steers itself (the page ``railwheel``): two cone-shaped wheels on one axle swing
  about the middle of the track, once in 16.5 m; round a bend of 2000 m they roll in balance 3.45 mm outwards.
* :mod:`golf_swing` — the club takes the swing (the page ``golfswing``): arms and club as two pendulums, the wrists let go,
  the arms grow slower and the head reaches 47.1 m/s; a push of the wrists too early costs speed.
* :mod:`hammer_throw` — the thrower who leans back (the page ``hammerthrow``): ball and thrower circle their common centre of
  mass, his own 11 cm behind it whatever the speed; let go at 28 m/s the wire pulls with 3348 N, 3.1 times his weight.
* :mod:`stepper_motor` — the motor that counts (the page ``steppermotor``): windings switched in turn drag a printer's head
  0.2 mm a step; from a standstill it follows up to 1200 steps a second, at 130 to 160 whole steps shake it off the count.
* :mod:`einstein_hat` — the hat that never repeats (the page ``hattile``): one tile's floor grown in whole numbers up to
  7921 hats, one in eight mirrored, and a copy moved over it that never fits whole.
* :mod:`hurricane_eye` — why a hurricane has an eye (the page ``hurricane``): a ring of air at rest 500 km out turns with the
  earth; drawn into a low of 60 hPa at 15° it comes to 27 km of the middle and no nearer, on the equator straight in.
* :mod:`sea_sounding` — hearing the sea floor (the page ``echosounder``): a call comes back from 3700 m after 4.95 s, and
  the nearest ground in the beam answers first, so that a trough 1110 m deep sounds like one of 327 m.
* :mod:`electroplating` — silver laid on a spoon by a current (the page ``electroplating``): one electron an atom, 67 mg a minute at
  an ampere, 36 µm in 56 minutes on 100 cm²; on a flat disc the middle gets half the average, the rim the more.
* :mod:`gyro_car` — a car on two wheels (the page ``gyrocar``): a heavy wheel holds a standing car up only while a motor pushes
  its frame the way it already gives; held fast the car falls in 1.1 s, drawn back to the middle in 13.
* :mod:`rotating_habitat` — weight made by turning (the page ``spinhabitat``): a ring in space whose floor pushes one round;
  a ball let go lands behind the feet, 65 cm at 10 m radius, however fast the ring turns.
* :mod:`reverse_sprinkler` — the sprinkler in reverse (the page ``sprinkler``): blowing under water it backs away from its
  jets at 40.9 turns a minute; sucking, pull and impact cancel, and what is left turns it back about 50 times slower.
* :mod:`drake_equation` — how many are calling out there (the page ``drake``): Drake's seven factors multiplied; the guesses of 1961
  give 20 or 50 million, the ranges of a preprint of 2018 leave 52 % of all answers below one.
* :mod:`lottery_odds` — six numbers and a lucky one (the page ``lottery``): a tip in the Swiss Lotto played draw after draw; the
  jackpot comes once in 31 474 716 tips, on average after 300 000 years of two draws a week.
* :mod:`superball_bounce` — the ball that turns back (the page ``superball``): off the floor, the underside of a table and the
  floor a rough ball reverses the point that touches; a perfect one comes back with 97 % of its speed, a real one with 67 %.
* :mod:`condenser_microphone` — sound becomes voltage (the page ``microphone``): a stretched skin moves by half an atom's width
  under the sound of a conversation, and a charge that cannot get away turns the travel into 0.9 mV.
* :mod:`wifi_dead_spot` — the dead spot in the room (the page ``wifihole``): the router's wave and its reflections from four
  walls cancel in places; there a hundredth of the power is left, and 1.5 cm further on the connection holds again.
* :mod:`egg_spin` — raw or boiled (the page ``eggspin``): a spinning egg is held for a moment and let go; the liquid in
  the raw one has turned on and takes the shell along again, 43 % of the speed back after a fifth of a second and 5 %
  after two, while the boiled one stays put.
* :mod:`moon_illusion` — the big moon on the horizon (the page ``moonillusion``): low down the moon is farther by an earth's
  radius and so 1.7 % narrower than overhead, and the air presses it flat; why it looks bigger all the same is told, not modelled.
* :mod:`picture_gaze` — the picture that keeps looking (the page ``followinggaze``): from the side a flat portrait shrinks but
  keeps its shares, so its painted eyes look at everybody; a solid head's places shift, and its gaze stays where it is.
* :mod:`semicircular_canals` — why the room keeps turning (the page ``dizzy``): the ring of liquid in the inner ear reports the
  stop as a start the other way; after a minute at 90° a second one feels turned back for another 31 s.
* :mod:`trampoline` — higher with every jump (the page ``trampoline``): a mat that pushes like a spring and legs that stretch when it is
  deepest; there it pushes with nine times the weight, so 7 cm of legs lift by 66 cm.
* :mod:`two_threads` — which thread snaps (the page ``whichthread``): a ball between two equal threads and a pull that grows evenly at the
  lower one; the upper snaps, unless the pull is over within about a third of the ball's swing, 0.114 s with 500 g on sewing thread.
* :mod:`troxler_fading` — stare until it is gone (the page ``troxler``): a place of the eye gets used to its light, and a jump of
  the eye brings back only part of a soft edge; the page's soft ring is gone after 10 s on average, the sharp one after 7 minutes.
* :mod:`mercury_perihelion` — Mercury's orbit turns (the page ``perihelion``): the planets turn its ellipse by 532 arcseconds a
  century, 575 were measured; the 43 left over are Einstein's, not a planet's.
* :mod:`biological_motion` — eleven dots, one person (the page ``pointwalker``): a walker of whom only the joints are seen; of
  the 55 pairs of dots a still picture leaves open, 13 keep their distance for a fifth of a second and 11 for a cycle.
* :mod:`peripheral_drift` — the still picture that seems to turn (the page ``driftillusion``): motion detectors look at rings of
  black, dark grey, white and light grey; as their outputs pass a curve before they are added, the two uneven steps lose
  against the two even ones, and a movement is reported where nothing moves.
* :mod:`attentional_blink` — the blind moment (the page ``attentionblink``): the second of two digits in a fast row finds the
  second stage busy with the first and fades while it waits; 300 ms on, 37 % of them are kept in this model, 75 % alone.
* :mod:`cue_combination` — the puppet that speaks (the page ``ventriloquist``): eye and ear each place the voice, and it is
  heard at their mean, weighed by one over the variances; blur the picture and it goes back to the performer.
* :mod:`auditory_streaming` — one tune becomes two (the page ``twostreams``): high, low, high and a rest are a gallop when slow and
  two voices when quick; a fifth breaks at 147 ms from tone to tone, and in between the listener chooses.
* :mod:`visual_crowding` — legible alone, lost in a crowd (the page ``crowding``): a letter beside the gaze needs free space
  in proportion to its distance from it, whatever its size; one look takes in five letters of a row, or nine.
* :mod:`forgetting_curve` — how fast one forgets (the page ``forgetting``): Ebbinghaus's savings, and the share of 32 facts still
  known after one repeat; the best gap before it grows with the time until the test, 17 days for 70, 24 for 350.
* :mod:`cyclotron` — particles going round (the page ``cyclotron``): a push at every half turn, wider and faster but always in
  time, 44 pushes of 4 kV to 176 keV; near the speed of light the rounds take longer and the pushes turn into braking.
* :mod:`blowing_fuse` — the wire that gives itself up (the page ``fuse``): one current warms a thin copper wire and the cable
  behind it; 29 A melt half a millimetre in 18 s, 566 A in 10 ms, and 0.8 mm let the cable burn first at 33 to 62 A.
* :mod:`peltier_cooler` — cold from nothing but a current (the page ``peltier``): the current lifts heat in proportion to itself and
  heats with its square, so the plate is coldest at 5.1 A, −12 °C under 10 W, and at 10 A it is at 15 °C again.
* :mod:`simmering_kettle` — loud before it boils (the page ``kettlesong``): steam bubbles collapse in water still too cool for
  them, more of them and more gently as it warms, so a kettle of 2000 W is loudest at 57 °C and quiet at the boil.
* :mod:`motion_silencing` — motion hides the change (the page ``motionsilence``): dots that change all the time seem to stop once
  their ring turns, at 24 dots and a round of 4 s from 130° a second on, by a fit of four observers' thresholds.
* :mod:`hearing_range` — the tone only the young hear (the page ``hearingage``): how strong a tone must be for the typical ear
  of an age, and so up to which age a climbing tone is heard.
* :mod:`subitizing` — at a glance (the page ``glancecount``): a glance yields some four bits and a rarer number costs more of
  them; one, two and three dots are named exactly, four in 92 % of the glances, seven in 40 %.
* :mod:`precedence_effect` — the first sound wins (the page ``precedence``): two loudspeakers say the same, and up to 30 ms
  one hears the first alone; later the second is an echo, and from 68 ms on it disturbs half the listeners.
* :mod:`two_way_switching` — two switches, one lamp (the page ``staircaseswitch``): a pair of wires between changeover switches,
  crossed over by those in between; every flip changes the lamp, where of plain switches in a row most do nothing.
* :mod:`fluorescent_tube` — the tube that shines unseen (the page ``tubelight``): mercury turns two thirds of the power into
  ultraviolet, and a coat of powder makes one visible quantum of one unseen; 79 of 100 leave, 52 % of the power warms the coat.
* :mod:`step_voltage` — the lightning in the ground (the page ``stepvoltage``): the current spreads over half-spheres, and
  between two feet stands the difference of ``ρI/(2πr)``: 716 V for a stride 20 m from an average stroke, 119 V with the
  feet together, nothing along the circle round it.
* :mod:`three_phase` — three wires instead of six (the page ``threephase``): three currents a third of a cycle apart add up to
  nothing while the houses draw alike; if they do not, the shared way back carries the rest, and without it 6, 3 and 1 kW
  get 144, 261 and 316 V.
* :mod:`supercapacitor` — full in seconds, empty in minutes (the page ``supercapacitor``): a supercapacitor cell and ten
  lithium-ion cells of nearly its weight at one power; at 1000 W the one is full in 9 s, the other in 20 min, with 34 times as
  much in it.
* :mod:`flash_memory` — trapped electrons (the page ``flashmemory``): 110 electrons tunnel through 8 nm of glass onto an island
  in a quarter of a millisecond at 16 V, and without a voltage the first is out again after billions of years.
* :mod:`electrocardiogram` — three views of one heart (the page ``ecg``): one electric arrow turns with the beat, and each pair of
  electrodes on two arms and a leg shows its shadow; two of the three curves give the arrow back, unless cables are swapped.
* :mod:`hard_disk` — the head that flies over the disc (the page ``harddisk``): an arm swings to the track and waits half a turn, 14 ms
  for every piece; 100 MB in one piece take 0.8 s, in a thousand 14.4 s, and the head reads them from a few nanometres up.
* :mod:`fosbury_flop` — backwards over the bar (the page ``highjump``): a body of eight pieces that bends round the bar clears
  2.31 m with its centre of mass at 2.32 m; straight as a board the same leap clears 2.20 m, upright 1.24 m.
* :mod:`arc_welding` — a seam of liquid steel (the page ``welding``): an arc travels along the joint of two plates; at 200 A
  5 mm of steel melt through and stay in place between 4.8 and 6.1 mm/s, 2 mm between 6.8 and 42, 8 mm hardly anywhere.
* :mod:`electric_bell` — the bell that switches itself off (the page ``doorbell``): a magnet pulls an arm that opens the
  magnet's own contact; it rings on, 21 strokes a second, only because the current lags, and without the lag it falls still.
* :mod:`whistling_kettle` — why the kettle whistles (the page ``kettlewhistle``): the jet of steam from one small hole breaks into
  rings at the next, one every five hole widths; at 300 W through 3 mm that is 2098 Hz, and twice the heat is an octave up.
* :mod:`guitar_frets` — the frets that move closer (the page ``frets``): each takes one part in 17.8 of what is left; pressing
  stretches the string, 15 cents too high at the octave of a low steel string, and a saddle 5.4 mm further away cures it.
* :mod:`stethoscope` — the heart in a tube (the page ``stethoscope``): the skin squeezes the air a tube shuts in, so an ear
  60 cm away gets what is under the skin, 85 dB more than through open air; pressing the bell takes the lows, 7.4 dB of them.
* :mod:`overtone_singing` — two notes from one mouth (the page ``overtonesing``): two resonances of the mouth drawn together lift
  one partial of a held low note so far out that it is heard as a second note.
* :mod:`natural_trumpet` — many notes without a valve (the page ``trumpet``): a natural trumpet's own tones from its bore, a row of
  whole steps from the third on; the lips choose the nearest, so low down there is a fanfare and only from the eighth on a melody.
* :mod:`pitch_detection` — which note was that (the page ``pitchfinder``): a tuner shifts 25 ms of sound against itself until it
* :mod:`string_telephone` — a voice on a thread (the page ``cupphone``): a cotton thread between two paper cups brings a quiet
  voice over 30 m with 65 dB, the air with 15; it runs along the thread nine times as fast, and pulling harder does not help.
  fits; the first fit that is good enough is the period, the best fit is an octave too low half the time.
* :mod:`molecular_speeds` — how fast air is (the page ``gasspeeds``): two hundred balls that collide have Maxwell's spread of speeds
  after a few hits each, however they start; nitrogen at 20 °C is at 471 m/s on average, one molecule in 59 at twice that.
* :mod:`gas_thermometer` — it gets no colder than this (the page ``gasthermometer``): the pressure of three gases read between ice
  and boiling water, straight lines through the readings, and where they have no pressure left: near −273 °C, all three.
* :mod:`shattering_glass` — a voice breaks a glass (the page ``glassbreak``): the rim's swing builds up on the glass's own note until
  its deepest scratch runs; 105 dB reach a tenth of that, 125 dB break it after 5.4 s, 1 % beside the note takes 30 dB more.
* :mod:`ruler_buzz` — the ruler on the table's edge (the page ``rulerbuzz``): half as long, four times as high; and with the
  finger a little behind the edge two rulers take turns, one in the air and one on the table.
* :mod:`wave_power_buoy` — power from the swell (the page ``wavepower``): a wave 1.5 m high carries 18 kW on every metre of its
  crest; a buoy that swings in step with it takes seven times as much as one that is too quick, and never more than λ/2π wide.
* :mod:`stellar_occultation` — a shadow shows the shape (the page ``starcover``): an asteroid passes in front of a star, each
  observer times how long it is gone, and the lengths side by side are its outline; wrong clocks slide them, the area stays.
* :mod:`cosmic_background` — the oldest light (the page ``cosmicglow``): the 3000 K glow of the clearing fog, stretched 1089
  times to microwaves of 2.7 K; its age by the flat universe with radiation, its photons, and FIRAS's 43 points.
* :mod:`balance_wheel` — the heart of the watch (the page ``watchbalance``): a wheel and a hair-thin spring that feel no weight
  as long as the wheel is balanced; what a heavy spot costs in every position, nothing at a swing of 220°, and what warmth does.
* :mod:`computus` — when Easter is (the page ``easter``): the calendar's full moon out of the 19-year cycle and the Sunday after it
  for any year, the 35 dates counted over 5.7 million years, and the 81 years of 918 in which the real moon disagrees.
* :mod:`twelve_coins` — one false among twelve (the page ``twelvecoins``): what a balance's three answers leave of the cases a coin
  too light or too heavy makes, the weighings surely enough by trying all (12 coins 3, 13 coins 4, 3 with a good coin), the best one.
* :mod:`hundred_drawers` — a hundred drawers (the page ``hundredprisoners``): a hundred players each look for their number in half
  of a hundred drawers; blind all find it once in 10³⁰ rounds, from slip to slip in three rounds of ten, for the slips form loops.
* :mod:`shortest_path` — how the satnav reckons (the page ``routefinder``): the quickest way over a town's 357 crossings,
  spreading evenly or aimed at the goal; 263 crossings looked at or 126, and by a hasty guess 17 for a slower way.
* :mod:`periodical_cicadas` — why some cicadas come every 17 years (the page ``cicadas``): a swarm's cycle and a rival's, how often
  they fall on the same year from every start, and why a prime cycle is safe from the worst start but no better on average.
* :mod:`simpson_paradox` — better, and yet worse (the page ``simpson``): one side ahead with easy and with hard cases and behind
  altogether, 78 against 83 %, because it has more of the hard ones; the same mix for both puts it right.
* :mod:`supercooled_water` — water that waits (the page ``supercooling``): ten tubes at −8 °C that stay liquid until one taps them,
  the least seed of ice, 6.7 nm, the chance to freeze within the hour with and without silver iodide, and a tenth of ice after it.
* :mod:`coastline_length` — the coast that keeps growing (the page ``coastline``): dividers walk round Great Britain, 3095 km at a
  stride of 100 km and 5310 at 10; the slope over all strides is Richardson's law, held against Koch's snowflake and a disc.
* :mod:`gas_condensation` — when a gas turns liquid (the page ``condensing``): 216 argon atoms in a box that is squeezed; at 180 K
  the pressure climbs from 12 to 93 bar and no drop lasts, at 120 K they fall into one and it stops at 19 bar.
* :mod:`juggling_theorem` — more balls than hands (the page ``juggling``): Shannon's theorem and free fall give the height of every
  throw, 20 cm for three balls and 78 for five; a row of numbers is played out from an empty start until two balls land at once.
* :mod:`quantum_zeno` — looking keeps it still (the page ``quantumzeno``): a hundred atoms driven slowly from one state into another,
  looked at 1 to 64 times on the way; with every doubling of the looks about half as many arrive, as Itano's ions did in 1990.
* :mod:`iodine_clock` — nothing, then blue (the page ``iodineclock``): a slow reaction makes iodine, a fast one takes it away until
  its thiosulfate is used up; 97 s of waiting, 3 s to the first blue, twice the wait with half the iodide.
* :mod:`oberth_effect` — fire where it is fastest (the page ``oberth``): a probe falls round a planet and fires once; 2.7 km/s
  at the closest point leave 8.1 far away, two hours later 5.6; the gas left behind pays for the difference.
* :mod:`atmospheric_pulse` — the bang that came by seven times (the page ``krakatoa``): a volcano's pressure wave as a ring round
  the globe, at 313 m/s over London after 10.3 h, back from the antipode after 25.2 h and once more every 35.5 h; two speeds
  read off the barometers of 1883 meet them to 18 minutes over five days.
* :mod:`laplace_resonance` — three moons in step (the page ``moonresonance``): Io, Europa and Ganymede pull at one another, and the
  places where they overtake one another stay opposite; how far Io may be put out of step.
* :mod:`gravity_tunnel` — falling through the Earth (the page ``gravitytunnel``): in an evenly dense Earth every straight
  tunnel takes 42.2 minutes; in the layered one the pull grows towards the core, and through the middle it is 38.2.
* :mod:`lunar_laser_ranging` — a mirror on the Moon (the page ``moonmirror``): of a pulse's 3·10¹⁷ photons about one is counted
  after 2.57 s; one photon tells the distance to 33 mm, eleven to a centimetre.
* :mod:`flapping_flag` — why the flag flaps (the page ``flag``): the wind pushes every small bulge further out, the sheet's stiffness
  pulls it back, and from a certain wind on no bulge can run fast enough to escape the push.
* :mod:`zero_knowledge` — proving without telling (the page ``zeroknowledge``): two caps lifted at a border of a map coloured in
  secret; a cheat passes a round with 1 − 1/m, 90 rounds leave 1 % on 20 borders, and the notes of all rounds say nothing.
* :mod:`zeeman_splitting` — the magnet on the sun (the page ``zeeman``): a sunspot's field pulls a dark line of iron apart, 26.9 pm
  at 0.29 T, heat and unrest blur it, and the distance read with a ruler gives the field, as Hale did in 1908.
* :mod:`canal_soliton` — the wave that does not spread (the page ``soliton``): one hump of water runs down a canal and keeps its
  shape; a tall one passes a low one, 28 cm high at the meeting and not 52, and both are only shifted.
* :mod:`slope_stability` — the slope after the rain (the page ``landslide``): water in the soil carries part of its weight, and
  friction goes with it; a slope of 30° holds 1.35 times the pull dry and slides after 4.1 days of rain, not yet half full.
* :mod:`hover_flight` — the bird that stands still (the page ``hummingbird``): the air a hovering bird pushes down, its wingbeats
  and the work of one beat; a swan asks twenty times as much of its muscle a beat as a hummingbird.
* :mod:`diode_bridge` — from to-and-fro to forwards (the page ``rectifier``): one diode or four and the capacitor behind them; at two
  thousand times the frequency a two-thousandth of the capacitor leaves the same ripple.
* :mod:`hibernation` — the winter on a low flame (the page ``hibernate``): a marmot's loss of heat to its burrow, in torpor, waking and
  awake, in grams of fat; the few days it is warm take three quarters of them.
* :mod:`elevator_counterweight` — the lift lifts itself (the page ``liftweight``): a car against its counterweight; empty, it gives
  2.2 kW back going up and takes 5.4 coming down, and the grooves hold the rope up to 2.04 times the lighter side's pull.
* :mod:`retaining_wall` — the wall against the slope (the page ``retainingwall``): soil pushes sideways with a third of its weight,
  water with all of it; full of water the push is 2.2 times as large, and the wall slides with the water half way up.
* :mod:`down_insulation` — the jacket does not warm (the page ``downjacket``): the same 3 cm of down let 16 % of a person's heat
  out and 27 % into ice, which lasts 32.1 h instead of 8.6; wet, a fifth as thick, they hold little.
* :mod:`dna_length` — two metres in a cell (the page ``dnathread``): the length of a nucleus's DNA, the share of the nucleus it
  takes, the narrowest it fits in, and what is written on it in compact discs.
* :mod:`cell_diffusion` — why cells are small (the page ``cellsize``): oxygen's way in grows with the square of the width, the
  stock lasts 4.5 s whatever the size; a ball is fed to its middle up to 466 µm, a football only in a skin of 135 µm.
* :mod:`kelvin_wake` — the V behind the ship (the page ``shipwake``): the waves that keep up with a duck, a tanker's bow or a
  speedboat, summed; the V is 39 degrees wide whatever the speed, the strongest waves of a fast boat run further in.
* :mod:`moseley_law` — the elements counted by their X-rays (the page ``moseley``): from one to the next the line moves on by one step;
  with the elements of 1914 set side by side it jumps by two in four spots, and gold is number 75 instead of 79.
* :mod:`neutron_star_matter` — a teaspoon like a mountain (the page ``neutronstar``): a sun squeezed to the size of a town, about
  as dense as an atomic nucleus, and what five millilitres of it weigh.
* :mod:`carbon_forms` — pencil or diamond (the page ``diamond``): the same atoms in sheets and in a net; between graphite's sheets no
  bond crosses the cut, and diamond takes 28 times as much to part even where it parts most easily.
* :mod:`fermi_pasta_ulam` — the vibration that comes back (the page ``fpu``): 31 masses between slightly uneven springs hand the
  energy of one arc on to the next few vibrations, and after 146 swings the first has 98 % of it back.
* :mod:`heavy_water` — the ice cube that sinks (the page ``heavywater``): heavy ice has 1017.5 kg/m³ and goes down in water's 999.8; a
  mixed cube hovers at 82.5 % heavy water, and on heavy water even the heavy one floats.
* :mod:`beer_foam` — foam that falls by the clock (the page ``beerfoam``): three beers' foam as measured, and through it the law of
  halves, 191 s for one beer, 85 for another; the straight line, the same amount every second, misses all three.
* :mod:`baking_powder` — what makes a cake rise (the page ``bakingpowder``): a teaspoon of powder gives 0.40 L of bubbles in the cold, and
  at 85 °C steam makes them 1.13 L; a crumb that sets by then stands, a batter taken out before falls.
* :mod:`coffee_ring` — why the stain has a rim (the page ``coffeering``): a drop whose edge holds evaporates most there, the water
  flows after it and carries the coffee along; half of it is at the rim after 70 % of the time, a quarter comes in the last tenth.
* :mod:`iron_handwarmer` — rusting to keep warm (the page ``handwarmer``): 21 g of iron give 155 kJ as they rust, and the bag's cloth
  lets only a little air in, so that they last 19.6 h above 40 °C; more air makes it hotter and shorter.
* :mod:`indigo_vat` — trousers that turn blue in the air (the page ``indigo``): a dip leaves yellow dye, the air's oxygen makes
  it blue from outside in, 54 s for 0.1 mm; eight short dips bring 7.8 times one dip's dye, eight long ones hardly 1.4 times.
* :mod:`taut_line` — the line that never gets straight (the page ``clothesline``): a towel of 1 kg in the middle of a line of 5 m
  pulled with 100 N sags by 10.7 cm and is pulled with 119 N; half the sag takes twice the pull, no sag an endless one.
* :mod:`supercritical_decaf` — coffee without caffeine (the page ``decaf``): at 250 bar carbon dioxide is 637 kg/m³ dense and has 97 %
  of the caffeine out in 12.7 h; from 100 to 250 bar it becomes three times as dense and carries some 120 times as much.
* :mod:`moving_sofa` — the sofa round the corner (the page ``sofa``): a half disc turns the bend of a corridor, a hole in the front
  lets it be longer, and Gerver's shape has 2.2195 squares of the corridor's width.
* :mod:`mirror_reversal` — left and right, but not up and down (the page ``mirrorswap``): a mirror turns round the one direction at
  right angles to it; walk round to the image's place and the hand is wrong, go over and the head is.
* :mod:`absorption_fridge` — the fridge without a motor (the page ``flamefridge``): 120 W of a flame draw 24 W out of the cold and
  144 W go to the room; between 175, 25 and −10 °C no machine could draw more than 2.5 J for each joule of the flame.
* :mod:`fence_pulse` — the fence that only ticks (the page ``electricfence``): 8 kV and 3 J through a body of 500 Ω are 8 A at first and
  only 0.75 mC in all, 63 % of the line from which fibrillation sets in; the mains get there in 0.43 s with a 35th of the current.
* :mod:`early_reflections` — the hall that wraps you in (the page ``concerthall``): five walls' reflections from mirror images,
  the ellipse of the first 80 ms, and the clarity after Barron: −0.4 dB in a hall of the Musikverein's size.
* :mod:`electrostatic_precipitator` — the chimney catches the smoke (the page ``smokefilter``): wires at 30 kV charge the smoke and
  8 m of plates let 2.2 % of grains of 3 µm through; of grains of 0.29 µm, the hardest to catch, 26 %.
* :mod:`gas_generator` — a bag full of gas (the page ``gasgenerator``): 80 g of sodium azide in tablets of 4.5 mm fill 60 L with
  nitrogen of 150 °C in 30 ms after lighting; tablets twice the size take twice as long, and then the driver is there first.
* :mod:`board_break` — the hand through the board (the page ``karate``): a pine board gives way at 4.9 mm and has then taken 2.45 J;
  a hand of 580 g brings that at 3.65 m/s, a push of 100 N behind it saves 0.4 m/s, for five millimetres are no way to push along.
* :mod:`bolas_wrap` — three balls, one post (the page ``bolas``): the post stops the knot, each ball keeps only its speed across
  its cord, two go round one way and one the other, and every cord winds up at that speed, ever more turns a second.
* :mod:`flush_toilet` — the flush that stops itself (the page ``flush``): tipped in quickly, the tank's water fills the tube behind the
  bowl, and the siphon empties it until air gets in; let in slowly it only spills over the edge. A float shuts the tap.
* :mod:`tyre_footprint` — a car on four postcards (the page ``tyrepressure``): weight over air pressure is the patch a tyre stands on,
  149 cm² for 1400 kg at 2.3 bar; the ground feels the tyre's pressure, not the weight, and a real tyre keeps only roughly to it.
* :mod:`hypercube` — the shadow of a four-dimensional cube (the page ``tesseract``): 16 corners turned in the planes of w, thrown into
  our space by a lamp; at 70.5° the outer cube's shadow is flat, then it is turned inside out. In sunlight at most twice a cube.
* :mod:`bicycle_gearing` — the right gear for the hill (the page ``bicyclegears``): a turn of the pedals carries 2.2 to 9.6 m; at one
  effort the legs give most near 74 rpm, and on 5 % that is 34/25, 13.4 km/h, where 50/22 grinds along at 9.8.
* :mod:`thermohaline` — two states of one ocean (the page ``oceancurrent``): Stommel's two boxes; fresh water brakes the current
  until it stops at 0.80 Sv, and it returns only below 0.36; in between both states are possible.
* :mod:`solar_cooker` — cooking with sunlight (the page ``sunoven``): a dish pours the same heat into a pot all the time, the pot
  loses more the warmer it is; a litre boils after 31 min under a metre of mirror, under 40 cm never.
* :mod:`serial_numbers` — how many are there, if one saw five? (the page ``taxinumbers``): the largest number seen plus the mean
  gap below it; for 500 taxis and five seen that misses by 84 as a rule, twice the mean by 129, the largest alone by 108.
* :mod:`vernier_beat` — two indicators in step (the page ``blinkers``): flashing every 0.72 and 0.80 s they are together every 7.2 s,
  ten flashes of the one against nine of the other, as the ten marks of a caliper's slide stand on nine millimetres.
* :mod:`particle_bump` — a bump in the data (the page ``databump``): pairs of light flashes counted over their mass, a particle's
  bump over a falling ground, its strength in sigma as the data grow, and how often chance alone makes one somewhere.
* :mod:`green_flash` — why the sun's last bit is green (the page ``greenflash``): the air bends green a little more than red, so
  the green sun sets about a second later; over warm water the mirage draws the thin strip out to four times its height.
* :mod:`melody_gap` — the missing piece one hears anyway (the page ``missingpiece``): a note is cut out of a tune and a noise put in
  its place; in Temperley's model of melody the notes around it leave as good as three to choose from, of notes drawn by lot none.
* :mod:`rolling_shutter` — the stripe across a filmed screen (the page ``rollingshutter``): a camera that reads line by line turns a
  blinking in time into stripes; what is left of whole periods between two pictures moves them, an exposure of a whole one ends them.
* :mod:`sextant_sight` — the Sun brought down to the sea (the page ``sextant``): two mirrors turn the light by twice their angle, the noon
  height gives the latitude after dip, refraction and half a Sun, the clock the longitude; a minute of arc wrong is a nautical mile.
* :mod:`creeping_drop` — the drop on the pane (the page ``rainwindow``): its edge holds in proportion to its width, its weight grows
  as the cube, so on upright glass one of 2.08 mm just stays; a larger one runs, swallows the small ones and gets faster.
* :mod:`friction_belt` — the suitcase on the belt (the page ``conveyor``): the belt runs twice as far as the suitcase it drags along,
  so half of the motor's work is heat, however rough the belt; five belts in steps bring it down to a sixth.
* :mod:`bicycle_computer` — the speedometer on a bicycle (the page ``bikecomputer``): one click a turn and a length typed in; timing
  the clicks shows 20.0 km/h, counting them for a second 15.2 or 22.7, and the display is at naught 0.66 s after the bicycle stands.
* :mod:`tent_guy` — the peg and the shallow line (the page ``tentpeg``): a line against the wind pulls the harder the steeper it is, and
  draws an upright peg out along itself, where it holds least; from 60 degrees down to 30 the peg withstands 2.8 times the wind.
* :mod:`abs_brake` — braking without a skid (the page ``stutterbrake``): past the grip's peak a braked wheel runs away and stands
  within 0.2 s, and a standing wheel gives nothing across; an antilock lets go some ten times a second and the car still steers.
* :mod:`density_sorting` — plastics told apart by floating and sinking (the page ``plasticsort``): each bath of water with alcohol or
  salt is a cut through the line of densities; four baths make five groups of six plastics, PET and PVC stay together.
* :mod:`lean_angle` — leaning out of the bend (the page ``leanoff``): speed and radius set the line from the tyre to the centre of
  mass, a tyre 16 cm wide leans the bike about 6° further, and a rider hanging 15 cm inside takes a good 5° back.
* :mod:`nearest_taste` — who likes what you like (the page ``recommender``): a sixth film guessed from five by asking those who
  judged alike, and those who judged the other way round; after two films no better than the film's mean, after forty a good deal.
* :mod:`small_world` — six handshakes round the world? (the page ``smallworld``): a ring of acquaintances, some links moved far off;
  a few of them halve the way between any two while the circles of acquaintances stay nearly whole.
* :mod:`infrasound_elephant` — the elephants' bass (the page ``elephantcall``): a call of 15 Hz and 117 dB is heard 2.5 km away at noon,
  where sound bends off the ground, and 10 km at night under a lid of air 3 K warmer; the kelvins and the 47 dB needed are assumed.
* :mod:`space_filling` — which solids fill space (the page ``spacefill``): pieces set round one edge; five tetrahedra leave 7.36°,
  four cubes nothing. The solids that close, built in on every face, and what a cell costs in walls.
* :mod:`stick_slip` — the door that creaks only slowly (the page ``creakingdoor``): a box on a belt, held back by a spring, that jerks up to
  one speed and glides from another on, and sixty such boxes in a row as a fault, whose quakes are mostly small and now and then large.
* :mod:`squid_ring` — current without a voltage (the page ``squid``): two thin gaps in a superconducting ring, the field that turns
  their currents against each other, and the voltage a millionth of the Earth's field makes.
* :mod:`star_colour` — blue stars are the hot ones (the page ``starcolour``): a black body's colour by its temperature, the colour index as a
  thermometer, and the light by size and temperature beside ten real stars.
* :mod:`star_spectrum` — a star writes what it is made of (the page ``starspectrum``): Boltzmann and Saha give the share of each element's
  atoms that can swallow a line's light; in the Sun one hydrogen atom in 200 million, and calcium's lines are the darkest.
* :mod:`bread_crust` — the brown crust (the page ``crust``): dough in the oven dries from outside and only there gets hotter than
  100 °C and browns; in boiling water it stays wet and pale.
* :mod:`steam_heat` — the heat hidden in steam (the page ``steamburn``): down to 0 °C a gram gives off 6.4 times what a gram of boiling
  water does, most of it in condensing; 17 g of steam warm the milk that 248 g of boiling water would.
* :mod:`stair_climb` — stairs on chocolate (the page ``stairclimb``): the Eiffel Tower on foot takes 40 g of it at a step a second, four
  parts of work in the muscles for one of height; twice the pace is twice the power and hardly any less food.
* :mod:`bolt_preload` — the long spanner (the page ``boltstretch``): a nut pulls its bolt a tenth of a millimetre longer, and that presses with
  nearly two tonnes; too little and the load opens the joint, a few centimetres more spanner and the bolt stretches for good or snaps.
* :mod:`screw_thread` — the screw is a ramp (the page ``screwthread``): one turn of an M6 climbs a millimetre in 17, less steep than friction
  holds; finger-tight it presses with the weight of 30 kg, and seven eighths of the turning go into friction.
* :mod:`chest_tipping` — one drawer too many (the page ``drawers``): a closed drawer holds the chest over its front edge, an open one
  pulls it; the fifth full one tips it, or two and a climbing child.
* :mod:`band_gap` — why copper conducts and glass does not (the page ``bandgap``): the levels of a row of atoms spread to bands; half full
  they leave room, full they end at a gap, which warmth and light may lift an electron across.
* :mod:`geothermal_gradient` — three degrees warmer every hundred metres (the page ``warmrock``): beneath 2450 m of rock a mountain has 37.3 °C,
  where flat land would have 44.5 and the rule of thumb says 69.
* :mod:`mass_law` — twice as heavy, six decibels quieter (the page ``heavywall``): 10 cm of concrete take 58.9 dB from a tone, twice as much 6
  more; a slit of a millimetre leaves 34, and two leaves swing against each other at one pitch.
* :mod:`stopping_rule` — how many children until a girl? (the page ``firstgirl``): families stop at the first girl or by another
  rule; half of all children stay girls, while the families' own shares average 69.3 % and a boy has three siblings, a girl one.
* :mod:`st_petersburg` — what is this game worth? (the page ``stpetersburg``): a pot that doubles with every tails pays without end
  on average, but only about ``log2`` of the games played in a row; a bank with a million francs makes it 20.9 francs a game.
* :mod:`rail_expansion` — the rail without a gap (the page ``longrail``): held by its ballast, a hot rail pushes instead of growing, and
  below a least warming the track has no bent shape to rest in (Kerr 1978): 50 K when settled, 35 K freshly tamped.
* :mod:`soap_boat` — the boat driven by soap (the page ``soapboat``): the clean water in front pulls by 1.08 mN more than the soapy
  water behind, enough for 25 cm/s at any width, until the soap has covered the dish; camphor pushes weakly and keeps on.
* :mod:`inductive_kick` — twelve volts make a spark (the page ``ignition``): the current through an ignition coil is broken off within
  microseconds; the coil answers with 333 V, its second winding with 80 times that, if nothing slows the break.
* :mod:`rope_reflection` — the wave comes back upside down (the page ``ropewave``): a hump meets a wall, a loose ring or a
  second rope; a rope four times as heavy sends a third of the height back, turned over.
* :mod:`excitable_wave` — the wave in the stadium (the page ``stadiumwave``): 8000 people who rise when enough of those near them
  stand; 30 start a band 20 seats wide that is round 400 seats in 20 s, and a rest after each rise keeps it from running back.
* :mod:`cd_grating` — the rainbow on the disc (the page ``cdrainbow``): a track 1.6 µm apart sorts the light of a lamp by wavelength
  and direction; on a Blu-ray disc, 0.32 µm, colours come only with lamp and eye low on the same side.
* :mod:`can_on_edge` — the can on its edge (the page ``canedge``): tilted 39°, a drinks can rests on the step round its bottom; with
  26 to 219 ml of 330 in it the common centre of mass is over the two feet, empty or full it is beyond them and the can falls.
* :mod:`ebbinghaus_circles` — among giants (the page ``ebbinghaus``): a disc looks smaller among large circles at any distance measured,
  among small ones larger close by and smaller beyond two of its widths; a fit to what twelve people saw.
* :mod:`lemon_ink` — writing that shows when warmed (the page ``invisibleink``): paper browns at a pace Arrhenius gives, inked with
  lemon juice about a hundred times as fast; at 180 °C the writing stands after 46 s, the sheet turns after 76 min.
* :mod:`photochromic_lens` — glasses that darken by themselves (the page ``photochrom``): ultraviolet light opens a dye, warmth closes it
  again; in simulated sunlight 17 % of the light gets through at 21 °C and 9 % at 6 °C, behind a windscreen 85 %.
* :mod:`sun_compass_route` — the bird that keeps its home clock (the page ``migrationbird``): a wheatear on one course by the stars, at one
  angle to the sunset or by the sun with the clock of home, whose way bends nearly as the great circle does.
* :mod:`difference_tone` — the third tone (the page ``thirdtone``): two flutes at 880 and 1100 Hz through a line bent to one side
  give a tone at 220 Hz that neither plays, 2 dB louder for each decibel more; bent on both sides alike it lies at 2f₁ − f₂.
* :mod:`space_throw` — throwing to get about (the page ``spacethrow``): an astronaut adrift throws her tools one by one, each
  throw gives her u·m/M the other way; against all in one bundle, and against the rocket equation's endlessly many parts.
* :mod:`ekman_transport` — the wind pushes the water sideways (the page ``upwelling``): a wind along a coast moves the water at
  right angles to it, and after 10 days of 6.5 m/s cold water lies at the surface in the model.
* :mod:`wall_of_death` — round an upright wall on a motorbike (the page ``wallrider``): with a grip of 0.7 the wall must press with
  1.43 weights, from about 32 km/h on a wall 10 m across; below that the rider slides.
* :mod:`packet_routing` — a picture sent in pieces (the page ``packets``): 144 pieces over a small net, each on its own way; a lost
  one goes again, the sender's window grows with every answer and halves at a loss. 150 pieces and 0.93 s at the start's setting.
* :mod:`gear_train_calendar` — the gears that know eclipses (the page ``antikythera``): the Antikythera Mechanism's wheels make 254
  rounds of the Moon in 19 years, a pin in a slot makes it uneven, and 51 of a Saros's 223 months carry an eclipse sign.
* :mod:`chaos_game` — how chance draws a pattern (the page ``chaosgame``): a point jumps towards corners drawn by lot; the small
  copies its draws name, the share at which they touch, the dimension, and Barnsley's fern by the same game.
* :mod:`golden_ratio` — the golden ratio, measured (the page ``goldenratio``): every length of a pentagram, of the Parthenon's front
  or of sticks drawn by lot into every other; the pentagram's three hits stay at any tolerance, the others' go.
* :mod:`quantum_bomb` — the sensor that noticed nothing (the page ``bombtest``): photons one by one through a chain of beam splitters;
  in a quarter of the tries a click tells of a sensor that did not go off, more often with more splitters, up to a loss's best number.
* :mod:`mars_time` — a day 40 minutes longer (the page ``marsday``): NASA's Mars24 clock at two landing places, and the shift of
  Curiosity's team that slides once round the office's clock in 37.4 days.
* :mod:`vortex_lock_in` — the chimney with the spiral (the page ``chimneyspiral``): in 3.4 m/s of wind the vortices fall in with an
  18 m steel chimney and its top sways 26 mm to either side; a spiral over the upper 30 % leaves 34 % of the push and 8 mm.
* :mod:`carnot_limit` — two thirds for the cooling tower (the page ``coolingtower``): of 3000 MW of heat at 280 °C Carnot allows 47 %
  as electricity, a real plant makes 34; the rest evaporates 628 kg of water a second or warms the Aare by 0.84 °C.
* :mod:`cable_stayed` — the bridge on slanting cables (the page ``cablestay``): each cable carries its piece of road and presses the
  deck against the pylon, 11.1 MN with 100 m to a side and a 45 m pylon; a harp presses twice as hard; the cables' steel by height.
* :mod:`avogadro_count` — how one counts atoms (the page ``countatoms``): a silicon ball's volume over the crystal's box, times eight,
  is 2.15·10²⁵ atoms in a kilogram; how many of the number's digits two readings leave known; Perrin's twelve ways to it.
* :mod:`topspin_drop` — the ball that drops into the court (the page ``topspin``): a tennis ball hit at 108 km/h with topspin lands
  in where the same shot without spin flies out; the angles that land in, about twice as many, and the bounce on clay or grass.
* :mod:`horizon_refraction` — the Sun that has already set (the page ``sunsetlate``): the air lifts it by 34.5′ at the horizon, more
  than its width, so it is seen 3.4 minutes longer in the evening at 47°, and flattened by a sixth.
* :mod:`representational_momentum` — the dot that runs on (the page ``overshootdot``): a moving dot goes out, one points too far ahead,
  by speed; in a laboratory 6 to 62 minutes of arc, which is 50 ms of its way for the slowest dot and 15 ms for the fastest.
* :mod:`odour_threshold` — one in a hundred billion (the page ``faintsmell``): how little of a substance trained noses still notice,
  1.1 µg of a gas's warning smell in a room of 50 m³, 1.6 ng of cork taint in a bottle, and the 10¹⁰ molecules still in every sniff.
* :mod:`flammability_limits` — when a gas will light (the page ``gaslimits``): between 5 and 15 percent of methane in air a flame runs, with
  less or more it does not; the litres in a room, where it has to be smelled, and what fresh air makes of it.
* :mod:`flea_jump` — the flea that draws a spring (the page ``fleajump``): a push of a millisecond asks for more power than
  muscle has, so it loads a spring slowly; against muscles alone, and both flights through the air.
* :mod:`supernova_expansion` — the stars that were too faint (the page ``expandingspace``): 31 measured points of 740 supernovae against
  universes of matter and dark energy; every one that slows down today misses them, the best without a bend has 29 % matter.
* :mod:`ozone_smog` — the smog that needs the Sun (the page ``smog``): fresh exhaust turns ozone into nitrogen dioxide, sunlight turns it
  back; at midday 57 ppb of ozone in a park and 25 at a busy street, by night none at the street.
* :mod:`chandler_wobble` — the pole goes for a walk (the page ``chandler``): the Earth's free wobble of fourteen months and its yearly
  swing beside the path the IERS measured from 1985 to 2005.
* :mod:`vocal_folds` — how the vocal folds flutter (the page ``vocalfolds``): Steinecke and Herzel's two masses a fold; the upper
  edge lags, and a breath of 8 cm of water keeps 136 swings a second going; with the edges locked every swing dies.
* :mod:`miura_fold` — folded, and open in one pull (the page ``origami``): cross creases at a slant tie all creases of a map together, so
  it opens both ways at once; at 84 degrees the packet is a 20th of the sheet, at right angles a 35th, but opens one way after the other.
* :mod:`submarine_ballast` — hovering between up and down (the page ``submarine``): deeper, the water presses the hull together, the
  boat grows 31 kg too heavy a metre and sinks on; a layer of denser water, or a hull that did not give, would hold it.
* :mod:`tidal_barrage` — power from ebb and flood (the page ``tidalpower``): a bay filled at high water and emptied through
  turbines; at 8 m of tide and three hours of waiting 767 MWh a tide, 864 at the best wait of 3.7 h.
* :mod:`mpemba_effect` — does hot water freeze before cold? (the page ``mpemba``): two beakers in a freezer and three stopwatches;
  to 0 °C the hot one is always later, the first ice is chance, and all ice depends on lid and wall.
* :mod:`layer_printing` — the hollow ball from a 3D printer (the page ``layerprint``): a ball laid layer by layer, the slope at which
  half a thread still rests on the one beneath, the supports under the rest, and what they weigh whole or in halves.
* :mod:`monte_carlo_tree` — the computer that plays by dice (the page ``randomplayer``): four in a row played by thousands of games
  drawn by lot, shared out evenly or along a tree, the shares even games tend to, and the trap they fall into.
* :mod:`water_anomaly` — colder, and yet bigger (the page ``fourdegrees``): water in a flask with a riser tube sinks to its lowest near
  four degrees, a little higher in glass, climbs again, and frozen takes 9 % more room; ice is light for its four neighbours.
* :mod:`oil_on_waves` — oil calms the waves (the page ``oilwave``): a film one molecule thin holds the surface, the water below rubs, and
  waves of 10 cm die 23 times as fast as on clean water; a swell of 3 m hardly notices, and the stiffest film is not the best.
* :mod:`dipole_antenna` — how long an aerial has to be (the page ``antenna``): a rod a little under half a wave long swings
  along with the wave; a shorter one needs a coil, and the coil's wire takes most of what it wins.
* :mod:`white_paint_cooling` — a roof cooler than the air in full sun (the page ``coolroof``): it takes up 19 of 1000 W/m² of sun and
  radiates more than that through the air's window; under 91.7 % of reflection it turns warmer than the air.
* :mod:`lab_centrifuge` — heavier than on Earth (the page ``centrifuge``): a tube of blood spun at 1409 times the Earth's pull beside
  one in the rack; half the plasma is clear after a minute and a half and after 35 hours, for only pull times time counts.
* :mod:`touched_string` — plucked in the middle (the page ``pluckpoint``): a finger touching the string where it was plucked spares
  just the partials the pluck left out, and the string falls silent; elsewhere it leaves the octave, the twelfth or a higher one.
* :mod:`hail_impact` — the hailstone and the dent (the page ``hailstone``): a ball of ice falls the faster the wider it is, and twice as
  wide it strikes with 16 times the energy; the dent it leaves in a sheet of aluminium, by a group that shot ice at some.
* :mod:`ice_albedo` — the Earth as a snowball (the page ``snowball``): white ice throws sunlight back, and past 5 percent less Sun its
  edge finds no place to hold; once frozen, the Earth of this model thaws only with 28 percent more Sun, or with far more greenhouse gas.
* :mod:`thaw_depth` — the ground that never thaws (the page ``permafrost``): how deep a summer melts the ice in a meadow, how much of
  the winter gets through the snow, and whether the ground below stays frozen, and down to where the Earth's own heat ends it.
* :mod:`weigh_sun` — the Sun on the scales (the page ``weighsun``): a distance and the time of a lap weigh what is circled, 333 000 Earths
  for the Sun; Io weighs Jupiter, a double star itself, the star S2 the black hole; half the distance, and an eighth is left.
* :mod:`surface_walker` — the runner on the water (the page ``waterstrider``): under four thin legs the surface could carry fourteen
  times a pond skater's weight; the same shape 3.8 times as large breaks through, and soap sinks it by wetting its legs.
* :mod:`drawn_slide` — the slide drawn by hand (the page ``fastestslide``): five corners pulled up and down between start and
  finish; the straight slide takes 40 % longer than the cycloid, on which a way across costs the same time everywhere.
* :mod:`motion_blind` — the dots that vanish when all else turns (the page ``vanishingdots``): still, bright dots in front of a turning
  pattern go out of sight for a second or two; what five persons told in a laboratory, and what it makes for three dots.
* :mod:`hydrogen_storage` — the detour over hydrogen (the page ``hydrogenstore``): of three kilowatt-hours 0.93 come back; the cheapest
  store from 16 hours on if it is seldom used, from 114 if it never rests.
* :mod:`magnetic_track` — the track bends (the page ``curvedtrack``): in a magnetic field a particle's track gives away its charge and
  momentum, but a positron from below leaves an electron's from above, until a plate of lead shows which way it flew.
* :mod:`liquid_rope` — honey that coils itself up (the page ``honeycoil``): a thread of a thick liquid stretched by its weight, how fast
  it lands, and how often a second it is laid round, by what balances its resistance to bending.
* :mod:`glory_brocken` — the shadow with a halo (the page ``glory``): Mie's sum over a cloud droplet gives the coloured rings round an
  aeroplane's shadow on a cloud, and those round the Sun behind one; the smaller the droplets, the larger the rings.
* :mod:`ice_halo` — the ring round the Sun (the page ``halo``): ice crystals as prisms of 60 degrees turn light by 22 degrees at least,
  and close to that their glints crowd together; crystals lying flat give two mock suns instead, up to a Sun 61 degrees high.
* :mod:`combination_lock` — the lock that only says yes or no (the page ``numberlock``): notched discs under a bolt; tries multiply
  wheel by wheel if it answers for all at once, and only add if it gives each wheel away.
* :mod:`ridge_matching` — a finger told by the ends and forks of its lines (the page ``fingerprint``): drawn prints, a finger laid
  on the sensor turned and shifted, the points that agree counted, and the two mistakes a threshold chooses between.
* :mod:`hitch_friction` — the rope that pins itself down (the page ``knothold``): in a clove hitch the strand above presses the two
  below on the post, the harder the load pulls, and from a certain friction on nothing is left to hold at the free end.
* :mod:`static_cling` — the balloon on the wall (the page ``clingballoon``): its charge draws the opposite one forth in the wall; it rolls
  down by weight over pull and is pulled back; at 26° no longer, and then three quarters of the charge are still there.
* :mod:`inertial_scale` — weighing by swinging (the page ``weighinorbit``): the kilograms from the time a chair between two
  springs takes, on a prototype's own calibration of 1966; what is loose in the body, and what a scale shows elsewhere.
* :mod:`gauss_rifle` — one ball in, a much faster one out (the page ``gaussgun``): a magnet draws a ball in close and lets the last of
  the row go from farther off; what each shot takes from the magnetic field, the hand puts back.
* :mod:`head_on_crash` — two cars head on (the page ``headon``): momentum gives the wreck's speed and what each car's changes by, and
  that is the speed of the wall it might as well have hit; the lighter one's changes by more.
* :mod:`flettner_rotor` — the ship that sails with cylinders (the page ``flettner``): two drums turned by a motor push it ahead in a
  side wind; its speed, and what the motor takes beside what a propeller would need for the same speed.
* :mod:`spray_cooling` — a spray can growing cold (the page ``spraycan``): what leaves has to evaporate first, and takes the heat out
  of can and liquid; the emptier the can, the colder, down to the propellant's boiling point.
* :mod:`interleaved_books` — two books that will not part (the page ``phonebooks``): sheets leafed into each other run at a slant and press
  the harder the more one pulls; 100 sheets a book hold 485 N, with every other sheet out half a newton.
* :mod:`eruption_column` — the column that stays up (the page ``ashcloud``): ash and steam four times as heavy as air draw air in, heat it
  and rise to the stratosphere; a jet too slow for its load is spent before that and falls back down the slopes.
* :mod:`interleaved_songs` — two songs in one line (the page ``splittune``): a tone of the one, a tone of the other; the two lines with
  the least leaps are the songs once the second lies higher in every pair, and which steps are too wide for one line.
* :mod:`small_samples` — the best schools are small, and the worst too (the page ``smallvillages``): a hundred schools whose pupils
  all pass with one chance; small ones swing more and fill both ends of the ranking; the funnel of three spreads, year after year.
* :mod:`friendship_paradox` — why friends have more friends (the page ``friendsfriends``): who has many friends stands on many lists of
  friends; three ways to take the mean, who has fewer friends than their friends, and a friend drawn instead of a person.
* :mod:`euler_polyhedron` — corners minus edges plus faces (the page ``eulersolid``): corners cut off, roofs set on, and the balance
  stays 2, for a ring 0; why a football of pentagons and hexagons has twelve pentagons.
* :mod:`metal_detector` — the treasure in the sand (the page ``metaldetector``): a coil switched off, a find's current that dies away and
  how long it takes; the old silver franc answers long, today's no longer than a ring-pull.
* :mod:`flytrap_count` — the trap that counts to two (the page ``flytrap``): a touch leaves charge that fades, a second one in time
  shuts the trap; and a leaf bent in two directions that creeps, then flips over in a tenth of a second.
* :mod:`lookback_time` — the telescope looks into the past (the page ``lookback``): how old the light of fifteen things in the sky is,
  from the Moon's to the oldest, how far they are today, and how that light first moved away from us as space grew.
* :mod:`door_viewer` — the spy hole in the door (the page ``doorviewer``): a telescope the wrong way round shrinks the hallway five times and
  lets nearly half of all directions in; the same lenses from the outside show a hand's breadth of the room.
* :mod:`gluten_dough` — why bread dough rises (the page ``dough``): yeast makes the gas, and the walls between the bubbles hold it as
  long as the dough stiffens where it is stretched; without that, the thinnest spot runs away and the gas gets out.
* :mod:`lactic_ferment` — why sauerkraut does not go bad (the page ``sauerkraut``): lactic bacteria turn sugar into acid, which stops
  the other bacteria first and then themselves; how warmth and salt move that moment, and what salt does without them.
* :mod:`critical_damping` — the door that shuts gently (the page ``doorcloser``): a spring pulls it shut, oil slows it; with too little it
  slams, with too much it creeps, and in between lies one amount; a door that swings through rests soonest with a little less.
* :mod:`kite_equilibrium` — a kite on its line (the page ``kitefly``): lift, drag, weight and the line's pull balance at one angle; more
  wind hardly raises it, and a hand that pulls the line in or lets it out changes the wind the kite feels.
* :mod:`resonant_coupling` — charging without a plug (the page ``wirelesscharge``): what share of the power reaches a phone whose coil lies
  higher or further aside; a place at which nothing arrives, more behind it, and what a capacitor in the phone does.
* :mod:`koch_snowflake` — the island with an endless shore (the page ``kochisland``): every step sets a bump on every straight piece,
  the shore grows by a third each time and the island stays on its stamp; and a plant drawn by a rule of the same kind.
* :mod:`ball_bearing` — rolling, not sliding (the page ``ballbearing``): the balls go round at not quite half the speed of the shaft; which
  of them carry the load, and how long a heavy wheel coasts on them beside a sliding bearing.
* :mod:`direct_imaging` — the planet in its star's glare (the page ``hiddenplanet``): how faint and how close it is, what a disc before
  the star takes away, and how even the light wave has to be for the planet to show.
* :mod:`capillary_rise` — water that climbs by itself (the page ``papertowel``): a thin glass tube against a strip of paper; a narrow
  gap pulls harder and lets less through, and drying ends the climb in the paper before its weight does.
* :mod:`picket_echo` — the fence that sings back (the page ``picketfence``): a clap's echoes from evenly spaced pickets make a tone that
  falls to the one note of their spacing; in the fence's own line it stands on that note from the start.
* :mod:`resistor_ladder` — steps that turn into music (the page ``numbersound``): a ladder of two kinds of resistor makes a voltage of a
  binary number, and what a wrong resistor and too few digits do to a tone.
* :mod:`uranium_pellet` — a pellet against a heap of coal (the page ``uraniumpellet``): a fuel pellet's heat from its burn-up, the coal
  that gives as much, the share of its atoms that split, and a household's year of pellets.
* :mod:`thermochromic` — the mug that changes colour (the page ``magicmug``): its coating's colour goes as it melts and comes back as it
  sets, at a lower temperature; so an erasable pen's ink stays away in a warm room.
* :mod:`herd_immunity` — protected without a jab (the page ``herdimmunity``): the vaccinated break the chains that lead to the unprotected;
  the share it takes, a hundred outbreaks in one town, and what changes when the unprotected live close together.
* :mod:`saturn_rings` — thinner than paper (the page ``saturnrings``): Saturn's rings are countless pieces, the inner ones faster, as no
  disc could turn; a model a kilometre wide would be 0.04 mm thick, for the pieces go up and down at a millimetre a second.
* :mod:`serial_position` — the start and the end stay (the page ``wordlist``): why the middle of a list is forgotten; four words kept going
  at once, the first ones longest, the last ones still at recall, until half a minute of counting backwards takes the end away.
* :mod:`hash_chain` — the crack that moves on (the page ``blockchain``): blocks that name each other's fingerprints, one entry forged
  and the blocks after it made anew, and the forger's race against everybody else.
* :mod:`escalator_flow` — stand on the right, walk on the left? (the page ``escalator``): what each side of an escalator carries, and how soon a
  crowd is gone with a walking side and with everyone standing; walking pays only if about half of the people do it.
* :mod:`urban_heat` — the city that stays warm at night (the page ``warmcity``): a street between stone houses and a meadow under one Sun and one
  sky; at midnight the town's air is 4.9 degrees the warmer, for stone, the missing evaporation and the walls strengthen each other.
* :mod:`long_jump_angle` — why nobody jumps at 45 degrees (the page ``longjump``): the speed three measured jumpers have at each take-off
  angle, their flight, and the same jump with the speed held; the best angle is 21 to 25 degrees, not 42.
* :mod:`discus_flight` — the discus against the wind (the page ``discusthrow``): lift and drag on a disc held at one tilt, the same
  throw with the wind ahead, behind and still, and the farthest throw for each wind.
* :mod:`convolution_filter` — nine numbers draw the outlines (the page ``edgedetect``): a grid of 3 × 3 weights over every pixel of a
  small grey picture blurs it, sharpens it or, if the weights add up to nought, leaves only the edges.
* :mod:`hyperfine_21cm` — hydrogen's whisper (the page ``hydrogenline``): the 21 cm wave of cold hydrogen along one line of sight through
  the Milky Way, how its Doppler shift tells the ring the gas is on, and the one or two places where the sight cuts that ring.
* :mod:`banked_curve` — the banked curve (the page ``bankedcurve``): a road tilted by 15° in a bend of 100 m takes a car at 58 km/h
  without any grip sideways; with a grip of 0.1 it stays from 45.6 to 69.3 km/h.
* :mod:`eardrum_pressure` — the pop in the ear (the page ``earpop``): the air shut in behind the eardrum on a cable car's way up and down;
  going up it opens the Eustachian tube by itself, again and again, going down it takes a swallow.
* :mod:`ball_cone_cylinder` — ball, cone and cylinder (the page ``archimedes``): cut at the same place, the slices of ball and
  double cone make the cylinder's, and Archimedes' lever balances them; the ball is two thirds of its cylinder.
* :mod:`sound_absorption_air` — far thunder only rumbles (the page ``distantthunder``): every kilometre of air takes the same share of a
  tone, a small one of the bass and nearly all of the highest; what is left of eight octaves, and how far each comes.
* :mod:`moon_brightness` — half full is not half as bright (the page ``halfmoon``): the moon's measured light over the days round full
  moon beside its lit share and a smooth ball of chalk, the surge near full moon, and a heap of grains that hides its own shadows.
* :mod:`firework_shell` — the ball of sparks (the page ``fireworks``): the stars of a bursting shell, thrown out equally fast in every
  direction, with gravity and the air upon them, and how round and how wide their ball is as they burn out.
* :mod:`hammer_nail` — why one strikes and does not press (the page ``hammernail``): the work of a hand over half a metre, spent over
  the few millimetres a nail goes into wood; the blows, their force and their time.
* :mod:`terminal_fall` — falling from the tenth floor (the page ``mousefall``): a mouse, the visitor's body and a horse of one shape
  let go together; the end speed grows as the sixth root of the mass, a kilogram's energy at it as the cube root.
* :mod:`group_velocity` — the waves overtake their group (the page ``groupwave``): on deep water a crest runs twice as fast as the group
  it stands in, is born at its back and dies at its front; on ripples of a few millimetres the group is the faster.
* :mod:`pid_control` — three knobs hold the speed (the page ``autopilot``): a car's cruise control on a hill; one part answers what is
  missing now, one what has been missing, one how fast it changes, and too much of the second makes the speed swing.
* :mod:`egg_foam` — egg white turns to snow (the page ``eggwhite``): the whisk brings in air until the bubbles, each with a skin of protein,
  press on each other, and from there on the foam bears a load; the fat of a drop of yolk takes a quarter of the skins.
* :mod:`kidney_filter` — how a kidney cleans the blood (the page ``kidney``): 180 litres filtered a day and 179 taken back, the urea's
  level where as much leaves as is made, one kidney, none, and a dialysis three times a week.
* :mod:`insulin_loop` — sugar after a meal (the page ``sugarcurve``): glucose comes from the gut, insulin answers, and the blood is almost
  back after two hours; the same meal with insulin held at its fasting value, and slower food.
* :mod:`gamma_spectrum` — every nucleus signs its name (the page ``gammaspec``): the energies a sample's gamma quanta leave in a crystal,
  counted one by one; peak, edge and blur, and which nuclei of a table fit a peak.
* :mod:`binary_magic` — six cards know your number (the page ``binarycards``): the first numbers of the cards on which a number stands
  add up to it, since each card holds just the numbers that need its first one in the sum; one card told wrongly shifts it by that.
* :mod:`poll_margin` — a thousand for eight million (the page ``polling``): how far a poll strays by chance alone, why the size of the
  country hardly counts, and why more people do not help where one side answers more readily.
* :mod:`return_period` — the hundred-year flood (the page ``hundredflood``): a chance of one in a hundred every year, what thirty years or
  a century make of it, how a river that rises shortens it, and how uncertain its size is when read off a few measured years.
* :mod:`robot_kinematics` — the arm that reckons backwards (the page ``robotarm``): two links and the way to the cup are a triangle with
  three known sides, so its angles are known too, twice, as mirror images; at the rims of its reach the arm cannot go on outwards.
* :mod:`pair_spin` — one circle for two (the page ``deathspiral``): two skaters hand in hand hold each other on their circles; the ice
  supplies only what the common centre of mass needs, which is nothing when they turn about it.
* :mod:`energy_density` — a kilo of petrol, 23 kilos of battery (the page ``batterycar``): a battery carries itself all the way, fuel is
  gone once it is burnt; for 500 km a car needs 465 kg of the one or 18 of the other, and an aeroplane on battery ends at 669 km.
* :mod:`anchoring` — the first number pulls (the page ``firstnumber``): an answer lies a share of the way from one's own estimate to a
  number just seen; the wheel of fortune of 1974 pulled by 36 per cent, 25 against 45 after a 10 and a 65.
* :mod:`lorenz_attractor` — the butterfly's wing (the page ``butterflyeffect``): two weathers of Lorenz's three equations that start a hair
  apart soon have nothing in common; each digit more puts it off by the same time; what happens how often stays the same.
* :mod:`lotus_leaf` — the leaf that washes itself (the page ``lotus``): a drop on the tips of a rough waxy skin stands on air, runs off
  at a slight tilt and lifts the dirt; on smooth wax it needs more tilt and leaves the dirt behind.
* :mod:`adiabatic_pump` — the bicycle pump gets warm (the page ``bicyclepump``): a quick stroke heats its air by the ratio of two pressures
  alone, a slow one leaves it cool and costs less; the heat the pump's metal could take is the hand's work, little for so much metal.
* :mod:`mandelbrot_set` — a short rule's endless picture (the page ``mandelbrot``): square, add ``c``, again and again; the round in which
  a place flies off, the way of ``z``, the map and ``c``'s Julia set, and the magnification at which the computer's numbers give out.
* :mod:`cable_reel` — a cable wrapped in itself (the page ``cablereel``): every metre of an extension cable makes heat, but on its reel only
  the innermost and the outermost layer touch the air; 3680 W for good unrolled become 1010 W with six layers.
* :mod:`gravitropism` — the stem that finds its way up (the page ``upwardstem``): a stem laid on its side bends by the sine of its angle;
  only because it also feels its own bend does it come to rest, and one number says whether it overshoots; on a turning disc it straightens.
* :mod:`isotope_generator` — milking atoms (the page ``atommilk``): technetium-99m lasts six hours, so the clinic keeps its mother and
  washes it out of her; the column is at its fullest 22.8 hours later, when as many atoms are born as die.
* :mod:`pinhole_camera` — the spot of light that is a Sun (the page ``pinhole``): near a hole the spot has the hole's shape, from some 107
  hole widths on the Sun's, eclipse and all; a hole under 0.14 mm spreads the light wider than the Sun's picture.
* :mod:`word_vectors` — king minus man plus woman (the page ``wordvectors``): words as rows of counts of their neighbours in a small text,
  added and taken away, and the word most alike to the result; three lines of chess about the king, and the queen is no longer the answer.
* :mod:`middle_ear` — three tiny bones in the ear (the page ``earbones``): the big eardrum pushes the small footplate, the lever adds a
  third, so the pressure is 24 times as high and 53 per cent of the sound goes into the inner ear, not two.
* :mod:`dust_cyclone` — the vacuum cleaner without a bag (the page ``dustcyclone``): air whirls down a cone and throws its dust to the
  wall; one cyclone of 10 cm catches 62 % of grains of 3 µm, four of 5 cm 77 % with the same pressure.
* :mod:`luminous_efficacy` — bright on little power (the page ``lumens``): a bulb's wire sends 93 of 100 W out as infrared and gives
  12 lm for a watt, a diode of the same colour 125; no glowing body passes 95, the eye's best green has 683.
* :mod:`plumb_line_mountain` — the mountain pulls the plumb line (the page ``plumbline``): how far a plumb line leans on a cone, a pyramid or a
  half ball, summed as Hutton did it, and the Earth's density that fits the 11.6 arc seconds measured at Schiehallion in 1774.
* :mod:`plateau_rayleigh` — the jet breaks into drops (the page ``tapbeads``): ripples longer than a stream's circumference grow, one of
  nine radii fastest; from half an ångström they close the necks of a falling stream of 2 mm after 17 cm.
* :mod:`penney_game` — three coins against three (the page ``threeflips``): whatever row of three heads or tails one names, another
  comes first more often, at least twice as often; its last two coins are the first row's first two.
* :mod:`floating_block` — which way up a block floats (the page ``turnedice``): the height of its middle over the middle of its part under
  water at every tilt, the hollows of that hill where it rests, and the turn from the one to the other.
* :mod:`task_switching` — the second has to wait (the page ``twotasks``): the visitor's times for two questions about a digit, alone and in
  turn; and of two cards at once the second's decision waits for the first's and for the change, 380 ms at the page's start.
* :mod:`angle_trisection` — what ruler and compass cannot do (the page ``rulercompass``): halving comes ever nearer to a third of an
  angle, a ruler with two marks and a folded sheet reach it; of the whole degrees only the multiples of 9 can be cut without them.
* :mod:`river_sorting` — the river sorts its stones (the page ``riverstones``): what a flood can roll shrinks with the slope, so the big
  stones stay in the gorge and mud floats to the sea; the knocks on the way take a stone's corners first and its width much later.
* :mod:`antireflection` — glasses without a glare (the page ``noglare``): a clear layer a quarter of a wave thick, whose own reflection
  cancels the glass's; magnesium fluoride leaves 1.26 % of 4.26, and the rest shimmers violet.
* :mod:`static_shock` — the shock from the door handle (the page ``doorhandle``): fifteen steps over a carpet make 10 kV and a
  microcoulomb; the spark jumps 2.5 mm, nearly 7 A flow, and a microsecond later a thousandth of that is left.
* :mod:`horse_and_cart` — the cart pulls back (the page ``horsecart``): each force of a pair stands on another body; the ground gives 1000 N,
  the traces 750, the wheels hold back 392, and on ice the horse that pushes less gets going.
* :mod:`stove_radiation` — hot in front, cold behind (the page ``bonfire``): a fire's flame as a cylinder and its view factor from skin
  that faces it or is turned away, against what the skin gives to the air and radiates; how far round and how far off the skin gains.
* :mod:`pitch_time` — faster without the squeak (the page ``speedyvoice``): a recording run twice as fast goes from 120 to 240 Hz; cut
  into short pieces laid over one another it keeps its pitch, if every piece is moved to where the waves fit.
* :mod:`standby` — the light that never goes out (the page ``standbypower``): one watt all year is 8.76 kWh, more than a quarter of what
  boiling a litre a day takes; ten such devices against the kettle and a daily shower, day by day through the year.
* :mod:`copper_patina` — the green copper roof (the page ``patina``): copper loses less every year, rain takes its share, and what stays
  is brown below and green above; in a town 34 years until the green covers, and after 280 the layer no longer grows.
* :mod:`safety_brake` — the wedge that holds the lift (the page ``liftsafety``): all ropes gone, the car falls 10 cm until its governor trips;
  a wedge slimmer than the friction's angle draws itself in, a spring keeps it from biting too hard, and the car slides to a stop.
* :mod:`earth_free_oscillations` — the ringing Earth (the page ``ringingearth``): after a great quake the whole globe swings in tones of its own,
  the slowest once in 54 minutes; each has a shape and dies away at its own rate, and the slowest one's shape moves west as the Earth turns.
* :mod:`orb_web` — the web that swallows an impact (the page ``spidersilk``): an insect flies into an orb web; the one radial thread it
  strikes stretches by a fifth, stops it within 6 cm and turns half its energy to heat, or tears and leaves the rest of the web whole.
* :mod:`thrown_baton` — the thrown baton (the page ``baton``): an uneven stick thrown up spinning; its balance point, 22.4 cm from the
  heavier end, flies like a ball, and every other point circles round it.
* :mod:`poisson_process` — chance comes in clumps (the page ``poissonrain``): a year of accidents that know nothing of one another
  leaves weeks empty and fills others with three; one in every week would take 10²¹ years; and Clarke's map of London's flying bombs.
* :mod:`cam_writer` — the machine that writes (the page ``writingdoll``): a hand's way over the paper cut into the rims of three discs
  and read back by round tips; eight pieces of writing on a disc round the corners, and with forty the pen no longer lifts.
* :mod:`disc_coupling` — half of it stays in the rubbing (the page ``spinup``): a turning disc and one at rest pressed together until
  they turn as one; how much becomes heat is settled by the two inertias and speeds, not by how hard they are pressed.
* :mod:`didgeridoo_tube` — one pipe, one tone, a hundred colours (the page ``didgeridoo``): lips that buzz on a flared tube, the mouth
  behind them that lets some partials through and blocks others, and the cheeks that blow while the player inhales.
* :mod:`fermi_sea` — fast though frozen (the page ``fermisea``): a metal's electrons fill the levels from below, two on each, and those
  at the edge race at absolute zero too; heat only softens the edge, so they take up little of it; and a gas without the rule.
* :mod:`escape_velocity` — one jump and gone (the page ``jumpoff``): a jump that lifts one 45 cm on Earth is over the escape speed of any
  ball of rock (2000 kg/m³) up to 5.6 km across; on Deimos it goes up 2.5 km and is back after 64 minutes.
* :mod:`jump_on_roundabout` — jumping onto a turning roundabout (the page ``roundabout``): with the turn, straight in or against it;
  slower than the rim the child brakes it, faster it pushes; walking to the middle gives the turning back.
* :mod:`tidal_locking` — the Moon's one face (the page ``moonface``): a moon that turns too fast, braked by the pull on its tidal
  bulges until one turn takes as long as one round; the time grows with the sixth power of the distance.
* :mod:`skateboard_ollie` — the board sticks to the feet (the page ``ollie``): kick and ground throw a skateboard up by its tail, the front
  foot turns it level, and friction makes that cost less height; the rider's folded legs have to fit in between.
* :mod:`ski_jump_landing` — a ski jump on a large hill (the page ``skijump``): 123 m far, and the touchdown as hard as a fall from 0.87 m,
  because slope and path fall away almost alike; on level ground in the same place it would be one from 22 m.
* :mod:`throttle_in_air` — throttle in the air (the page ``motojump``): a jumping motorbike can only push against its own rear wheel; run
  up it lifts the nose, braked it drops it, by what the two moments of inertia allow, and the earlier, the further by the landing.
* :mod:`crowd_flow` — the crowd at a door (the page ``exitcrowd``): 120 people, each a disc that wants out at its own pace, pushes and
  rubs; beyond 2 m/s all together take longer, and a pillar before the door helps, does nothing or shuts it by where it stands.
* :mod:`high_bar_giant` — the giant swing on the high bar (the page ``giantswing``): a gymnast as a pendulum that bends at the bottom and
  stretches at the top; 3.5 cm nearer the bar make up for a loss of 120 J a turn, whatever the speed.
* :mod:`postglacial_rebound` — Sweden is still rising (the page ``risingland``): the ice is gone, the dent it left runs out like a charge;
  today's 8 mm a year and a decay time of 4550 years put the oldest shore at 297 m (286 measured) and leave 36 m to go.
* :mod:`rolling_disc_turn` — a leaning coin that rolls (the page ``leaningcoin``): the tilting makes it turn, the turning holds it up,
  and as it slows its bend curls up until it goes down.
* :mod:`naive_bayes` — spam or not (the page ``spamfilter``): every word of a mail tips a balance by what it weighed in old mail, and
  the sum decides; how much good mail is lost at which limit, and with a filter that learnt from someone else's mail.
* :mod:`flat_loop_lasso` — the lasso lies flat in the air (the page ``trickroping``): a loop of rope spun level under the hand; below a
  slowest speed it falls shut, above it one size stays and a smaller one is the edge between growing and shutting.
* :mod:`wheelbarrow_lever` — the wheelbarrow (the page ``wheelbarrow``): what hands and wheel bear wherever the load lies, and the hands'
  force at a kerb, pushing or pulling.
* :mod:`looping_pendulum` — the mug catches itself (the page ``loopingpendulum``): a mug and a nut thirty times lighter on one string over
  a pencil; the nut whirls round it, its pull and the string's friction grow together, and the mug stops before the floor.
* :mod:`plate_spinning` — a plate spinning on a stick's point (the page ``spinningplate``): the turning it needs by the height of its
  centre of mass, its slowing, staggering and sliding off; a plate that hangs needs none.
* :mod:`diabolo_spin` — the diabolo stays level (the page ``diabolo``): a spool on a string that turns when it should tip and tips
  when it should turn, how a stick drawn back sets it straight, and the least spin that holds it.
* :mod:`control_moment_gyros` — four gyros turn a space station (the page ``spacegyros``): their tilting turns it until all point the same
  way; upside down in 73 to 86 minutes, because gravity drives the first half and brakes the second, neither quicker nor slower.
* :mod:`steiner_tree` — the shortest network (the page ``shortestnet``): two crossings where no town is join four towns with 273 km of
  road instead of 300, at 120° all round; a soap film finds such a place by itself, and can stop at the longer of two.
* :mod:`xray_contrast` — why bones show in an X-ray (the page ``xrayvision``): rays of one energy through flesh with 1 cm of bone in it,
  each element swallowing and scattering by itself; at 40 keV 63 % fewer arrive behind the bone than beside it, and 27 % fewer behind
  the same bone with its calcium swapped for oxygen.
* :mod:`unrolling_carpet` — the carpet that gets faster and faster (the page ``carpet``): a nudged roll that unrolls, its speed by the
  radius left, and the least nudge that gets it through against a resistance.
* :mod:`interval_sense` — a minute without a clock (the page ``oneminute``): when one presses at a given pace of the inner clock,
  how the presses scatter guessed and counted, and what the visitor's own say.
* :mod:`clapping_rhythm` — a thousand clap in time (the page ``applause``): everyone at a pace of her own and a little with the others; at
  half the pace the paces lie close enough together and a beat comes about by itself, faster than 2.8 claps a second it is lost.
* :mod:`rowing_surge` — the boat that is fastest while nobody pulls (the page ``rowingboat``): a sculler on a sliding seat, six times as
  heavy as the boat, who draws it forward under himself between two strokes; and what the uneven speed costs.
* :mod:`series_parallel` — the string of lights with a gap (the page ``lightstring``): one lamp of twenty burns out, and all are dark, or the
  other nineteen shine brighter through its bridge, or they notice nothing, as the lamps are wired.
* :mod:`swim_bladder` — the fish and its bubble of gas (the page ``fishbladder``): the one depth at which its gas balances it, what
  Boyle's law does to it on the way up, and the hours until blood has taken the gas away.
* :mod:`graphene_sheet` — a single layer of carbon atoms (the page ``graphene``): it takes 2.3 % of the light, π times the fine-structure
  constant, enough for the eye to see its edge; 37 layers take half, and a thousand throw back as much as graphite.
* :mod:`neutron_moderation` — what slows a fast neutron (the page ``neutronbrake``): bounce after bounce off nuclei at rest; one of its own
  weight can take everything at once, one of lead 2 % at most, so hydrogen needs 19 hits on average and lead 1890.
* :mod:`circumlunar_flight` — round the Moon and home by itself (the page ``freereturn``): a ship that coasts out and back between Earth and
  Moon, the course for a landing that misses the Earth, and the one small push that brings it home, as Apollo 13's did.
* :mod:`casimir_force` — two mirrors that attract each other in empty space (the page ``emptyforce``): the force by the gap for perfect
  mirrors and for aluminium and gold, and the gap at which it carries the lower mirror.
* :mod:`sauna_air` — ninety degrees, and no burn (the page ``sauna``): bare skin in a sauna's air, in hot water, on its wood and its
  steel; after ten seconds water of 60 °C has given it ten times the heat of air at 90 °C, and a ladle on the stones turns cooling into heating.
* :mod:`nuclear_shells` — numbers that nuclei like (the page ``magicnuclei``): what a nucleus's last neutron costs, from measured masses,
  and a model's levels whose big gaps stand at 40, 70 and 92 and move to 28, 50, 82 and 126 once spin and orbit are coupled.
* :mod:`vacancy_diffusion` — atoms that wander through solid metal (the page ``atomhop``): lead atoms that hop into empty places, gold that
  slips between them, and how deep either gets by temperature and time.
* :mod:`bubble_colours` — where the soap bubble turns black (the page ``bubblecolours``): the water drains, the bands of colour slide
  down, and a skin far thinner than a wave of light sends back next to nothing, since one of its two waves is turned over.
* :mod:`molecule_interference` — a football that is a wave (the page ``buckywave``): balls of sixty carbon atoms, one at a time through a
  grating, draw stripes; heavier things have shorter waves, until the stripes are closer than the beam is wide.
* :mod:`prince_rupert` — the drop that defies the hammer (the page ``glasstear``): a ball of hot glass quenched in water, its skin
  squeezed and its core pulled; the skin is a seventh of the thickness, so one crack stays in the head's and gets through the tail's.
* :mod:`railway_shunting` — the wagon on the hump (the page ``shunting``): a goods wagon rolls down two metres, a brake lets it go so that
  it touches the next at 1.5 m/s, and half its energy of motion, 45 kJ of the hump's 1570, goes into the buffers.
* :mod:`input_shaping` — the load hangs still (the page ``craneload``): a crane's trolley sets off in one, two or three pushes; two
  halves half a swing apart leave the load on its rope without any swing, and three forgive a wrong wait more readily.
* :mod:`falling_target` — the falling apple (the page ``fallingapple``): a ball aimed straight at an apple that lets go as the ball leaves the
  hand hits it at any speed that gets there; a late apple, one that stays and the air spoil it.
* :mod:`gravitational_redshift` — light that falls (the page ``fallinglight``): gamma rays from iron nuclei at the top of a tower reach the same
  nuclei at its foot 2.5 parts in 10¹⁵ too blue, a slow retreat undoes it, and two counters on the line's flanks show it.
* :mod:`pair_production` — matter out of light (the page ``pairmaking``): a gamma photon vanishes beside a nucleus, an electron and a positron
  fly on, what is left of its energy is their motion, and heavy atoms make far more pairs than light ones.
* :mod:`rolling_resistance` — steel on steel rolls on (the page ``rollingtyre``): a car and a train let go at the same speed; on their own
  wheels the train rolls thirteen times as far, on the same tyres hardly any farther, and the rest is the air each tonne meets.
* :mod:`derangement` — names out of a hat (the page ``wrongpresent``): whether ten guests or ten thousand, in 36.8 % of the draws
  nobody draws the own name, and on average exactly one does.
* :mod:`collision_energy` — head-on counts for more (the page ``collider``): what two protons that collide leave for new particles; at the
  LHC's energy 111 GeV when one of them rests and 13,600 when both come head-on, since nothing then has to fly on.
* :mod:`superheavy_elements` — elements for the blink of an eye (the page ``superheavy``): how many days of beam one atom takes, when chance
  brings it, and how soon it has decayed.
* :mod:`radioisotope_battery` — nearly fifty years of power without the Sun (the page ``nuclearbattery``): Voyager 1's plutonium decays, its
  thermocouples age, and a solar panel flying along falls behind the generators a little beyond Jupiter.
* :mod:`rydberg_giant` — an atom as thick as a hair (the page ``giantatom``): how wide an atom gets as its electron is lifted level by
  level, the radio wave of a fall, and the electric field that tears it.
* :mod:`propeller_disc` — the propeller as a disc (the page ``propeller``): the least power for a thrust, at rest and under way, whatever
  the disc's size.
* :mod:`galilean_cannon` — a small ball on a big one, dropped together (the page ``stackedballs``): two hits, one after the other, with
  losses; how high the small one climbs, and what the big one pays for it.
* :mod:`catching_fly_ball` — catching a high ball (the page ``outfielder``): who runs so that the ball's image climbs at a steady rate is
  there as it comes down, whatever the air does; who reckons without air, or holds the angle of his gaze, is not.
* :mod:`wedge_split` — the wedge that splits (the page ``wedge``): a push down becomes two pushes sideways; friction leaves the slender
  wedge less than the push itself and holds it in the wood, and the splitting maul's broad one opens more and comes out more easily.
* :mod:`ocean_salt` — where the sea's salt comes from (the page ``seasalt``): rivers bring seven ions, a share of each leaves again, and what
  the sea holds is what comes in a year times how long it stays; the age Joly's rule reads off the sodium.
* :mod:`woodpecker_head` — no cushion in the woodpecker's head (the page ``woodpecker``): a beak driven into wood, the head stopped
  behind it, the pressure in its brain by the brain's length, and what a cushion between beak and skull would change.
* :mod:`backspin_hoop` — the hoop that comes back (the page ``backspinhoop``): thrown forwards with backspin, it slides out, stops and
  rolls home, if its rim turns backwards faster than it travels; a full disc or ball needs two to two and a half times as much.
* :mod:`a4_ratio` — the sheet that keeps its shape (the page ``papersize``): halved, a sheet's long side over its short one goes from ``v`` to
  ``2/v``, and only √2 comes back at once; with one square metre for A0 that makes A4 210 by 297 mm.
* :mod:`glass_network` — glass from sand (the page ``glassmaking``): soda and lime open the bridges of silica's network,
  and the melt is tough or thin by them; how a lump of it sinks under its own weight in a furnace.
* :mod:`happy_sad_ball` — two equal balls, one of which does not bounce (the page ``deadball``): the push each gives a standing block,
  which block tips, and where the ball's energy goes.
* :mod:`basketball_arc` — the high throw into the basket (the page ``freethrow``): which angles and speeds bring the ball into the ring,
  and at which angle a hand that is never quite steady scores most often.
* :mod:`worthington_jet` — the drop that jumps back (the page ``dropjet``): crater, jet and the drop off its tip, the jet's speed as
  measured, for water and ethanol.
* :mod:`phonon_gap` — light and heavy balls in turn on a taut cord (the page ``silentchain``): the two bands of beats that run along it, the
  gap between them, and each ball's steady swing.
* :mod:`swinging_atwood` — the light weight holds up the heavy one (the page ``swingingmasses``): two weights on one string over two
  pulleys; the light one swings, pulls on average as hard as the heavy one weighs, and the heavy one does not fall.
* :mod:`magnet_pendulum` — which magnet wins (the page ``magnetpendulum``): an iron ball on a long string over three equal magnets, let go
  at rest: which one catches it, and how often a start's precision suffices to tell (Motter and others 2013).
* :mod:`time_of_flight` — the room felt out with light (the page ``lidar``): a scanner sends a flash in each of 360 directions and
  times its echo; black swallows it, glass lets it through, a mirror sets dots where nothing is, and three places know every wall.
* :mod:`simultaneous_colour` — one colour, two colours (the page ``greystrip``): the share of its coloured ground that the eye takes
  away from a grey strip, and the match by eye that measures it.
* :mod:`pole_vault` — run-up into height (the page ``polevault``): a jumper on a pole that bends as an elastic rod; the run is worth
  v²/2g and his own height, the take-off costs some of it, and swinging himself up on the pushing pole brings it back.
* :mod:`stovetop_efficiency` — the lid on the pot (the page ``potlid``): two equal pots of water brought to a temperature and kept there,
  one with a lid; at 90 °C the open one takes 6.5 times the heat, four fifths of it for the water that evaporates.
* :mod:`vibratory_feeder` — shaken uphill (the page ``shakerfeed``): a part on a sloping track that swings along a slanted line sticks,
  slides or flies, each a closed form, and climbs because friction pulls it harder than it brakes it.
* :mod:`flying_buttress` — the arm that holds the cathedral (the page ``buttress``): the vault's push, the line of thrust down a pier or
  a wall, the straight crack behind it, and the push at which the stone topples or slides.
* :mod:`tank_sloshing` — the milk drives on (the page ``tanker``): a tank lorry brakes and its milk runs to the front; milk and air change
  places, so a half-full tank shifts the most, and the push on the lorry overshoots to about twice a fixed load's.
* :mod:`ice_friction` — why ice is slippery (the page ``slipperyice``): a loose top layer that brakes the less the warmer it is, a groove
  that brakes the more, the best temperature between them, and ice that gives way before pressure melts it.
* :mod:`abbe_limit` — two glowing points under a faultless lens (the page ``microscopelimit``): the disc each becomes, from which
  distance on they are two, and what oil, the opening and the colour do to it.
* :mod:`ev_winter_range` — the electric car in winter (the page ``winterrange``): what the cold adds by the kilometre (denser air, stiffer
  tyres), by the hour (a cabin kept warm) and by the trip (warming it up), and how much less far the same battery then takes the car.
* :mod:`clothes_drying` — the half litre in the washing (the page ``tumbledryer``): what a litre of water costs, thrown out of the wash by
  the spin or dried away by a vented, a condenser or a heat pump dryer, beside the heat that evaporating it takes.
* :mod:`quark_masses` — a proton outweighs its parts (the page ``protonmass``): a thing on the scales as atoms, as nucleons, a little
  heavier, and as quarks, about a hundredth of its mass; the rest is energy inside the protons and neutrons.
* :mod:`car_parking_problem` — full with a quarter still free (the page ``randomparking``): cars stop at random along a kerb until no gap
  takes another, on average at Rényi's 74.76 % of a long one; close up and in painted bays beside it.
* :mod:`ember_contact` — embers underfoot (the page ``firewalk``): a bare sole on glowing embers and on a block of steel, granite or
  aluminium as hot, for one step; at 500 °C the embers give an eighth of the steel's heat.
* :mod:`gravity_battery` — the crane that stores power (the page ``blocktower``): blocks raised by day light a village at night, one after the
  other; 35 tonnes at 100 m give back 7.6 kWh, and a battery's cell would have to go up 53 km to hold as much by its height.
* :mod:`faraday_wave` — half as fast as it is shaken (the page ``faradaywaves``): a dish of liquid shaken up and down, the standing
  ripples whose own swing is half the beat, and how hard one must shake for them; 0.13 g for 3 mm of water at 60 shakes a second.
* :mod:`skin_effect` — current runs on the outside (the page ``hollowwire``): a thick bar with alternating current, solid and drilled out;
  at 50 Hz a hole of 2 cm in a copper bar of 5 cm lowers its resistance by 4 %.
* :mod:`cooling_fins` — fins cool the processor (the page ``coolingfins``): a comb of aluminium on a chip in a small fan's air; twenty
  fins keep its plate at 58 °C, forty choke the air and let it reach 144.
* :mod:`drafting` — riders in the slipstream (the page ``slipstream``): the air drag left at each place of a line, by the gap and the
  number, the power it takes, and how fast a group rides that takes turns at the front.
* :mod:`lava_lamp` — the lamp in which wax rises and sinks (the page ``lavalamp``): heavy wax that weighs as much as water at one
  temperature, and three balls of it that warm at the foot, rise, cool at the top and sink.
* :mod:`battery_internal_resistance` — empty for the torch, fine for the clock (the page ``tiredbattery``): a voltage behind a resistance
  that grows as the charge goes; at 77 % left the cell no longer gives a watt, and the clock still has a year of it.
* :mod:`elementary_automaton` — eight rules, a pattern without end (the page ``eightrules``): Wolfram's 256 elementary cellular
  automata from one black cell or a row by lot, and number 30's middle column beside a tossed coin.
* :mod:`motor_back_emf` — the blocked motor gets hot (the page ``stallcurrent``): a small motor that turns uses up eleven of its twelve
  volts itself; held, all twelve drive the current, twelve times as much, and in seven seconds its winding is at 100 °C.
* :mod:`swing_ride` — the swing ride (the page ``chairoplane``): the lean of its chains from the turning, the arm and the chain, the
  same for a child and a grown-up.
* :mod:`nylon_drawing` — the thread from two liquids (the page ``nylonrope``): nylon forms as a skin where two solutions touch;
  how many metres of thread the grams give, and how much stronger it gets when it is drawn.
* :mod:`contrail_formation` — the line in the sky (the page ``contrail``): exhaust mixing with cold air along a straight line, and the
  saturation it must reach for a trail; of two jets at one height the more frugal draws one first, and dry air soon eats it.
* :mod:`van_de_graaff` — the hair-raising ball (the page ``hairraiser``): a belt charges a hollow ball until the leak takes all it
  brings or the air gives way; the pull on the surface, shared by the hairs, lifts them.
* :mod:`rocket_equation` — the fuel that carries the fuel (the page ``rocketequation``): a rocket as a candle, each km/s more taking its
  share of all that is still there; why nearly nine tenths of it are fuel, and how large a world it could still leave.
* :mod:`voronoi_cells` — whose field is this (the page ``voronoi``): every spot belongs to its nearest well, the wells move to the middle of
  their cells, and London's pumps of 1854 share out the land around Broad Street.
* :mod:`squid_jet` — the squid as a rocket (the page ``squidjet``): it squeezes out half its own mass of water and is pushed the other way,
  ten body lengths a second in this model, then slows down as it fills up again with a sea that was at rest.
* :mod:`switchable_magnet` — the magnet with a switch (the page ``magnetswitch``): two magnets in one iron body, one turned against the
  other, so the flux runs round inside; the pull goes as cos⁴ of half the angle, and the hand pays for the switching.
* :mod:`bull_roarer` — the board that roars (the page ``bullroarer``): a slat whirled on a cord, turned by the air, its tone twice its
  turning, until the cord flings it back.
* :mod:`audio_feedback` — the microphone that howls (the page ``feedbackhowl``): sound goes round between loudspeaker and microphone; of
  the tones that fit a whole number of swings into one turn the strongest grows out of the noise, if it comes back louder than it left.
* :mod:`tree_rings` — the calendar in the wood (the page ``treerings``): old woods slid along one another until their ring widths go up
  and down together, each fixed one carrying the calendar further back; how often chance fits as well.
* :mod:`thundercloud_charging` — how a cloud charges itself (the page ``cloudcharge``): ice crystals brush past soft hail, each touch parts
  20 fC, and the fall draws the two charges apart until the field between them lets lightning go, after a quarter of an hour.
* :mod:`cork_pop` — the pop of the cork (the page ``corkpop``): the first millisecond after a champagne cork is out; the gas leaves faster
  than sound, a warm bottle's colder than a cool one's, and the cork gets a twentieth of its work.
* :mod:`sinking_bubbles` — the bubbles that sink (the page ``stoutbubbles``): small bubbles leave a leaning wall, the clear beer they leave
  behind runs down it, and faster than they rise; upright or overhanging, the wall lets them go up.
* :mod:`shell_resonance` — the sea in the shell (the page ``seashell``): a cone or a cylinder shut at one end and held to the ear, and
  which tones of the room's noise it lifts out through the gap at its rim; in a silent room, none.
* :mod:`sympathetic_string` — the string nobody plucks (the page ``pianoanswers``): somebody sings into a piano with its dampers up, and
  the strings that share a partial with the voice take it up; the longer a string rings, the nearer the pitch must be met.
* :mod:`universal_joint` — the joint that jerks (the page ``cardanjoint``): a shaft behind a bent universal joint runs fast and slow twice a
  turn, and a second joint set right takes it back.
* :mod:`floating_granite_ball` — a ton of stone on water (the page ``granitefountain``): a granite ball in its socket on a film of
  three tenths of a millimetre, half a bar that carries it, a hand that turns it, and how long the turning lasts.
* :mod:`brilliant_cut` — why a brilliant sparkles (the page ``cutdiamond``): rays through the section of a cut stone; at the right angle its
  back throws the light out at the front again, cut too flat or too deep it lets it out at the bottom.
* :mod:`fibre_loss` — light under the ocean (the page ``glassfibre``): a pulse in a glass fibre loses the same share every kilometre and is
  down to one photon after some 300 km; amplifiers carry it on and add light of their own, many small ones less than a few great ones.
* :mod:`zip_fastener` — the zip (the page ``zipper``): a straight row holds every tooth between its neighbours; on the slider's bend the
  gap at the knobs opens just wide enough for one tooth after another, and a pull across is held by many times what the slider takes.
* :mod:`thatcher_effect` — a face with its eyes and mouth turned over (the page ``upsidedownface``): upside down it looks friendly; the
  angle at which that tips, there and back, and what a hand that marks it late adds to the distance between the two.
* :mod:`roast_core` — the roast that goes on cooking (the page ``roast``): a ball of beef out of the oven, its outer layers hotter than its
  middle; the hottest place wanders inwards, and until it is there the middle climbs, twelve kelvin in this model.
* :mod:`chronostasis` — the hand that stands still (the page ``eyejump``): look over at a clock, and its first second seems too long,
  by the time the eye was under way and some 50 ms, whatever the length of the step.
* :mod:`word_superiority` — the word that helps its letter (the page ``wholewords``): McClelland and Rumelhart's letters and words, which
  excite and inhibit one another until a mask wipes them out, and the order and length of the visitor's own flashes.
* :mod:`poggendorff` — the line behind the bar (the page ``brokenline``): where a slanting line comes out behind a bar, where the eye
  expects it if it turns the hidden piece by a few degrees, and what a visitor's own setting says of that turn.
* :mod:`annihilation_energy` — one gram of antimatter (the page ``antimatter``): what comes out when it meets as much matter and as what, how
  long that would run a lamp or a city through an imagined power station, and the energy and the years that making it takes.
* :mod:`causal_launch` — did it push (the page ``causality``): a blue ball stops at a red one, which sets off after a wait and at an angle, and
  how many people of a study said that the one made the other move; the reader's own limit from his answers.
* :mod:`bouba_kiki` — which one is Bouba? (the page ``boubakiki``): a round shape, a spiky one and a made-up word; how many must choose
  alike before guessing no longer explains it, and the 25 languages of a survey held against that.
* :mod:`logistic_map` — one knob between beat and chaos (the page ``perioddoubling``): insects year after year by the logistic map, the
  beat they settle on for every growth factor, and the forks at which it doubles, each stage some 4.67 times shorter than the last.
* :mod:`hash_avalanche` — the fingerprint of a text (the page ``hashing``): SHA-256 round by round for two texts a letter apart, until half
  of all bits have flipped, and the search for a second text with the same fingerprint, cut to a few bits.
* :mod:`prism_dispersion` — white is not a pure light (the page ``newtonprism``): a prism fans a white beam out, a second one gets no new
  colour out of what a slit lets through, and a lens that brings all the colours together again makes white.
* :mod:`crookes_radiometer` — the mill that turns the wrong way (the page ``lightmill``): in thin air the gas pushes a vane's warm black
  side a hundred times as hard as light pushes the mirror behind it, most at 3 Pa; with next to no air the light would win.
* :mod:`river_wave` — the standing wave in the river (the page ``riverwave``): a step of water runs upstream as fast as the river comes down a
  ramp, and the depth below the ramp decides whether it finds a place there, runs off over the sill or is washed away.
* :mod:`rock_paper_scissors` — rock, paper, scissors against a notebook (the page ``rockpaper``): what the reader throws after a draw, a win
  and a loss is counted, the computer plays the best reply to it, and what luck alone does.
* :mod:`human_power` — a person on a light bulb's power (the page ``candlepower``): an adult's watts at rest by sex, age and mass, times
  what each activity costs, over a day with sleep, desk, housework, walking and running; as bulbs, bread and a hall's heating.
* :mod:`fizeau_wheel` — a cogwheel times the light (the page ``lightcogwheel``): light goes out through a gap to a mirror kilometres away; at
  which turns a second a tooth is in its way when it comes back, how bright it is in between, and what speed of light follows.
* :mod:`fresnel_lens` — the lens in steps (the page ``lighthouse``): a lens before a lighthouse's flame, whole or cut into rings of the
  same slant; the glass that is saved, and how many times as bright as the bare flame its beam is.
* :mod:`water_pythagoras` — two squares fill a third (the page ``pythagoras``): flat boxes on a triangle's sides, a half turn, and the
  water of two of them just fills the third when the angle between is a right one; and the squares sheared into the big one.
* :mod:`cloud_base` — why clouds are flat below (the page ``cloudform``): bubbles from fields and a lake rise and cool, and turn to cloud at
  the height of their dew point, the same for all air that sets out alike; in the cloud they cool more slowly.
* :mod:`offcentre_hit` — the hit that turns (the page ``airhockeyspin``): two equal bodies on air, one struck in its middle and one beside it;
  by the same push both fly equally fast, by the same swing the second falls behind, and where the hammer's energy goes.
* :mod:`percolation` — when the water gets through (the page ``percolate``): grains and pores mixed by chance, the pores that get wet from
  above and the steady flow through them, which starts as a trickle at 59.27 % pores.
* :mod:`bad_random` — chance with stripes (the page ``badrandom``): numbers that a computer only reckons, three in a row a point in a
  cube; RANDU's all lie on fifteen planes, seen once the cube is turned to their edge; beside it a better machine and a tiny one.
* :mod:`kelly_criterion` — good odds, too much staked (the page ``howmuchbet``): a hundred players stake the same share of their money
  on a coin that favours them; the middle one grows fastest at the edge and shrinks beyond about twice it, the average grows on.
* :mod:`pick_theorem` — counting an area (the page ``pegboard``): the nails inside a rubber band and those on it give its area, Pick's theorem
  of 1899; the smallest triangles, every nail's piece of a turn, and a hole.
* :mod:`multiple_testing` — twenty tests, one hit (the page ``twentytests``): sweets of many colours tested for an effect none has; how often chance
  passes the line in one test and in a whole study, what a second test leaves of a hit, and what Bonferroni's line costs.
* :mod:`lifting_magnet` — how strong an electromagnet can be (the page ``electromagnet``): the round magnet of a scrap-yard crane as one
  magnetic loop; twice the current pulls four times as hard, until the iron is full.
* :mod:`spiral_density_wave` — the arm that stays while its stars go (the page ``galaxyspiral``): a disc of stars with two spiral arms, made
  of always the same stars, of ovals left to themselves or of ovals a wave holds in step; which of them wind up, and how fast.
* :mod:`shot_put_angle` — the shot starts above the shoulder (the page ``shotput``): at which angle a shot flies farthest, reckoned first as a
  ball from the ground, then from the hand's height, then with the weight and with the body that pushes less strongly upwards.
* :mod:`spirograph` — the flower drawn by a cogwheel (the page ``spirograph``): a wheel rolls in a ring with a pen in its hole, and the
  teeth of both decide how many petals the line has and after how many rounds it closes.
* :mod:`curry_triangle` — four pieces and a hole (the page ``missingsquare``): Curry's triangle laid two ways, 32 squares of pieces and a figure
  of 33; the missing square is the strip between two bent edges.
* :mod:`bullet_crack` — the crack before the shot (the page ``gunshot``): a bullet faster than sound drags its own crack along; a
  microphone down the line hears it before the gun, and the time between the two tells how far away the gun was.
* :mod:`abo_groups` — who can give blood to whom (the page ``bloodtype``): what two parents carry and which groups their children can have,
  whose red cells and whose plasma suit whom, and how common the groups are by Hardy and Weinberg's rule.
* :mod:`rope_around_earth` — one more metre of rope round the Earth (the page ``ropeearth``): raised evenly all round, it stands 15.9 cm off any
  ball; pulled up at one point, the higher the larger the ball, 121.5 m on the Earth.
* :mod:`great_circle` — to Tokyo by way of Greenland? (the page ``shortestflight``): a string on a globe between two towns, held by a
  finger; tight it is a great circle, bent on Mercator's map, whose straight line is the longer way of one course.
* :mod:`snowshoe_pressure` — why the hare does not sink in (the page ``snowshoe``): feet on snow, how hard they press by Wikipedia and the
  biologists, what snow carries by Gold's measurements, and how far it is pressed together until it does.
* :mod:`soil_liquefaction` — the ground that turns to soup (the page ``liquefaction``): wet sand under an earthquake, cycle by cycle, until its
  water carries what its grains carried; loose sand in Niigata gives way after 6 of 16 cycles, dense sand holds.
* :mod:`earthquake_magnitude` — one step, thirty-two times as much (the page ``magnitude``): two quakes compared by their magnitudes, in energy, in
  a seismograph's swing, in the fault that slips and in how often they come; a step is ten times the area and 3.16 times the slip.
* :mod:`morpho_blue` — blue without a dye (the page ``morpho``): thin chitin layers with gaps between them send back one colour in step, a
  liquid in the gaps makes it green, and against the light one sees the brown pigment behind them.
* :mod:`temperature_inversion` — grey below, sun above (the page ``valleyfog``): cold air and fog in a valley over three nights and days: the
  heat the ground loses, the pool under its lid of warmer air, and the sun that has to give the heat back through the fog.
* :mod:`shape_memory` — the wire that remembers (the page ``memorywire``): nickel and titanium in two crystal forms by Brinson's model: bent, the
  layers of the cold form all lean one way and the bend stays; warmed, they stand upright and the wire is straight again.
* :mod:`ice_cream` — why ice cream is creamy (the page ``icecream``): the share of its water that is ice, the air in a litre, and how the ice
  crystals grow fewer and larger while the days turn warm and cold again.
* :mod:`eggshell_acid` — the egg without a shell (the page ``vinegaregg``): vinegar takes a shell's carbonate apart into gas and a
  dissolved salt; the least vinegar for it, and the hours it takes as the acid runs low.
* :mod:`ponzo_corridor` — two equal figures in a drawn corridor (the page ``corridor``): how tall the far one would be if the
  corridor were real, how much larger it looks when the eye goes along with a part of the depth, and what a visitor's own setting says.
* :mod:`thermal_shock` — hot water cracks a glass (the page ``crackedglass``): heat walks through a flat wall by its exact series, the side
  that lags behind is pulled, the harder the thicker the wall; soda-lime and borosilicate glass, a cold glass or a hot one, a spoon in it.
* :mod:`columnar_jointing` — why lava cracks into six corners (the page ``basaltcolumns``): junctions of cracks that drift from a T to a Y as
  they climb, six neighbours for every piece from the start, and how fast the cracks climb for columns so wide.
* :mod:`quorum_sensing` — bacteria that wait for company (the page ``quorum``): each lets out a signal, exchanged water carries it off, and where
  it piles up they make ten times as much and light up, all at once; so what counts is the number and the water together.
* :mod:`shaken_nuts` — the Brazil nut comes to the top (the page ``brazilnut``): a big disc among a hundred small ones, thrown up and let fall;
  grains get into the gaps under it, and it finds room to sink less often than they do, so it climbs shake by shake.
* :mod:`crystal_colour` — why the ruby is red (the page ``ruby``): one aluminium atom in a hundred swapped for chromium, the two bands of
  light it takes, and why they leave red in corundum and green in beryl.
* :mod:`capture_recapture` — counting fish without catching them all (the page ``capturefish``): the marked ones among a second net tell how
  many swim in the lake, how far that strays by chance, and what lost marks and shy fish do to it.
* :mod:`leaf_colour` — why leaves are green (the page ``greenleaf``): how much of the sun's blue, green and red light a leaf keeps, by its
  chlorophyll and carotenoids; it keeps most of the green too, and turns yellow when the chlorophyll goes.
* :mod:`revolving_door` — a swing door and a revolving door side by side (the page ``revolvingdoor``): the cold air each lets in for a person going
  through, in a tight house and with a stairwell open at the top, and the heat that takes.
* :mod:`lifetime_heartbeats` — a thousand million heartbeats (the page ``billionbeats``): the pulse at rest times the longest life known, for
  36 mammals and a fowl; the pulse falls with the mass about as steeply as the life grows, so most counts lie within a factor of two.
* :mod:`fisher_sex_ratio` — as many males as females (the page ``evensexes``): a herd that inherits how many sons a mother has, the young
  that a son and a daughter bring, the balance by their cost, and the wasps in a fig as the exception.
* :mod:`signal_delay` — steering eight minutes late (the page ``delayedrover``): a rover on Mars driven by hand from the Earth; its picture
  is as old as light's way is long, the stop needs the same time again, and slow driving or a rover that looks for itself is what is left.
* :mod:`barycentre` — Pluto does not circle alone (the page ``dancingpair``): two bodies about their common point, which for Pluto and Charon
  lies between the two, for the Earth and the Moon inside the Earth and for the Sun and Jupiter just outside the Sun.
* :mod:`password_entropy` — how long it takes to guess a password (the page ``password``): drawn words, drawn characters and the usual
  habit in bits, and the mean time of a thief who tries them all.
* :mod:`meteor_radiant` — shooting stars from one point (the page ``meteorradiant``): the Perseids fly side by side, and in a camera's
  picture their paths, drawn on backwards, meet in the radiant; how high it stands through the night, and how many one sees.
* :mod:`pipe_transition` — the thread in the pipe tears (the page ``inkthread``): Reynolds's thread of ink in a glass pipe, straight below 2300,
  torn above 4000, with a calm inflow straight up to 13 000; and what a metre of pipe costs in pressure either way.
* :mod:`dam_break` — the wall that is suddenly gone (the page ``dambreak``): the water behind it runs off forwards at twice the speed at which
  a dip runs back into the lake, the ground holds its thin front back, and where the wall stood the depth stays the same.
* :mod:`rocket_wheel` — the Catherine wheel (the page ``firewheel``): how fast two small rockets spin a bar, until the air's torque is as
  large as theirs.
* :mod:`paper_plane` — the paper plane and its nose weight (the page ``paperplane``): a strip of paper with a clip on its front edge
  tumbles, glides or dives, by where its centre of mass lies against the centre of lift.
* :mod:`venus_phases` — Venus as a crescent (the page ``venusphases``): how large she is in the telescope and how much of her is lit, on a circle
  around the sun and on the two an old picture of the world had, below the sun and beyond it.
* :mod:`mountain_height_limit` — the highest possible mountain (the page ``highestmountain``): the height at which the rock below gives way
  under the weight, on Earth, Mars and the Moon, and the size from which a body of rock is round.
* :mod:`impact_rate` — how often a body from space strikes (the page ``impactodds``): two power laws of energy and waiting time, joined at
  15 m; the chance of at least one in a while, and the largest hit so far over a hundred million years.
* :mod:`liquid_nitrogen` — one litre becomes seven hundred (the page ``liquidnitrogen``): flowers dipped in liquid nitrogen, how fast they
  freeze behind the film of vapour, and the gas that comes of it.
* :mod:`triple_point` — water that boils while it freezes (the page ``triplepoint``): a dish under a bell jar being pumped out,
  by the heat its vapour takes along, down to the one point where ice, water and vapour last side by side.
* :mod:`rikitake_dynamo` — north was once in the south (the page ``polereversal``): the sea floor's stripes of six million years at a ridge
  of any speed, and Rikitake's two discs, whose current reverses by itself, with a twin started a thousandth off.
* :mod:`cuttlefish_skin` — the skin as a screen (the page ``camouflage``): dots of yellow, red and brown pigment pulled open by muscles, the
  colour they make from afar, and how near it comes to sand, gravel, rock and a green weed.
* :mod:`bird_syrinx` — the bird that sings with two voices (the page ``birdduet``): a source of sound in each branch of the windpipe, two
  tones at once whose interval can change, or one long glide shared between the sides.
* :mod:`grid_cascade` — one line drops out and the country goes dark (the page ``blackout``): how a grid's power spreads over its lines,
  which of them switch off in their turn, round by round, and the reserve that prevents it.
* :mod:`chemical_garden` — the stone that sprouts stalks (the page ``chemgarden``): a hollow stalk of copper silicate in water glass, as wide
  as the jet of light liquid it forms round, how fast it grows, and the drops that tear off its tip.
* :mod:`galilean_relativity` — the ball in the moving train (the page ``movingtrain``): let go in a steady train it lands right below the
  gripper at any speed, in a braking one ahead of it.
* :mod:`music_box` — pins that are music (the page ``musicbox``): a tune as pins on a drum, the comb it plucks, and the fewest teeth with
  which no pin meets a tooth that still swings.
* :mod:`lever_classes` — the three kinds of lever (the page ``levers``): what scissors, nutcracker and tweezers make of the hand's force
  and way.
* :mod:`hydrometer` — the float that reads the sugar (the page ``hydrometer``): a must hydrometer in water and in grape juice, its marks,
  how they widen on a thin stem, and what a warm juice does to the reading.
* :mod:`steam_engine_cutoff` — the steam that works on after it is shut off (the page ``steamlocomotive``): a cylinder over its indicator
  diagram, the steam a kilowatt-hour costs by when the valve shuts, and the locomotive that was best near a third.
* :mod:`folded_paper` — a sheet of paper carries a book (the page ``corrugated``): an A4 sheet across a gap, flat or folded into a zigzag;
  the height of its folds makes it stiff, and it sags, is crushed or buckles, whichever comes first.
* :mod:`egg_shell_load` — standing on eggs (the page ``eggstrength``): the pull in an egg's shell pressed from outside or pushed from
  within, why the one takes many times the force of the other, and how many eggs bear a person.
* :mod:`metal_fatigue` — the bent paper clip (the page ``paperclip``): how much of its life every bend to and fro uses up, until the
  last one breaks a wire that no single bend was too much for.
* :mod:`balanced_ternary` — four weights for forty loads (the page ``fourweights``): a balance whose weights may stand beside the load too,
  every load a set of weights can weigh, and why 1, 3, 9 and 27 leave no gap.
* :mod:`quadcopter` — four propellers, four motions (the page ``drone``): how four thrusts tilt, turn and lift a drone, the controller that
  keeps it level through a gust, and why it rocks itself over without the controller's brake.
* :mod:`sudoku_search` — seventeen numbers are enough (the page ``sudoku``): a search that fills in, gets stuck and steps back, in three ways
  that differ only in which cell is next, and how many solutions a puzzle has.
* :mod:`enigma_machine` — the machine that never writes A for A (the page ``enigma``): three rotors, reflector and plugboard, the number of
  settings, and a guessed word laid along a message until no letter meets itself.
"""

from staunlabor.domain.experiments.a4_ratio import figures as papersize_figures
from staunlabor.domain.experiments.abbe_limit import figures as microscopelimit_figures
from staunlabor.domain.experiments.abo_groups import figures as bloodtype_figures
from staunlabor.domain.experiments.abo_groups import suits as bloodtype_suits
from staunlabor.domain.experiments.acid_titration import figures as titration_figures
from staunlabor.domain.experiments.acid_titration import ph_after as titration_ph_after
from staunlabor.domain.experiments.acid_titration import share as titration_share
from staunlabor.domain.experiments.acoustic_levitation import figures as acoustic_figures
from staunlabor.domain.experiments.activated_carbon import figures as activecarbon_figures
from staunlabor.domain.experiments.adaptive_optics import figures as adaptivemirror_figures
from staunlabor.domain.experiments.adiabatic_pump import figures as bicyclepump_figures
from staunlabor.domain.experiments.aeolian_tone import figures as aeolian_figures
from staunlabor.domain.experiments.air_cushion import figures as hover_figures
from staunlabor.domain.experiments.aluminium_smelting import figures as aluminium_figures
from staunlabor.domain.experiments.ames_window import believed_path_deg as trapezoid_believed_path_deg
from staunlabor.domain.experiments.ames_window import mullions as trapezoid_mullions
from staunlabor.domain.experiments.analemmatic_sundial import hour_point as sundial_hour_point
from staunlabor.domain.experiments.analemmatic_sundial import least_hand_m as sundial_least_hand_m
from staunlabor.domain.experiments.analemmatic_sundial import year_curve as sundial_year_curve
from staunlabor.domain.experiments.anamorphic_floor import figures as streetpainting_figures
from staunlabor.domain.experiments.anchoring import TRUTHS as FIRSTNUMBER_TRUTHS
from staunlabor.domain.experiments.anchoring import groups as firstnumber_groups
from staunlabor.domain.experiments.anchoring import measured as firstnumber_measured
from staunlabor.domain.experiments.anchoring import own_pull as firstnumber_own_pull
from staunlabor.domain.experiments.anchoring import wheel as firstnumber_wheel
from staunlabor.domain.experiments.angle_trisection import can_third as rulercompass_can_third
from staunlabor.domain.experiments.angle_trisection import figures as rulercompass_figures
from staunlabor.domain.experiments.angle_trisection import second_point as rulercompass_second_point
from staunlabor.domain.experiments.annihilation_energy import figures as antimatter_figures
from staunlabor.domain.experiments.ant_bridge import figures as ants_figures
from staunlabor.domain.experiments.aperture_problem import figures as barberpole_figures
from staunlabor.domain.experiments.apparent_motion import figures as phi_figures
from staunlabor.domain.experiments.arc_welding import figures as welding_figures
from staunlabor.domain.experiments.arc_welding import paces as welding_paces
from staunlabor.domain.experiments.arc_welding import pool as welding_pool
from staunlabor.domain.experiments.arc_welding import section as welding_section
from staunlabor.domain.experiments.arch import Arch as StoneArch
from staunlabor.domain.experiments.arch import Load as ArchLoad
from staunlabor.domain.experiments.arch import Shape as ArchShape
from staunlabor.domain.experiments.arch import thrust as arch_thrust
from staunlabor.domain.experiments.archery_bow import figures as bow_figures
from staunlabor.domain.experiments.arrhenius_rate import figures as glowstick_figures
from staunlabor.domain.experiments.artesian_well import figures as wellwater_figures
from staunlabor.domain.experiments.asteroid_deflection import ahead_km as asteroid_ahead_km
from staunlabor.domain.experiments.asteroid_deflection import figures as asteroid_figures
from staunlabor.domain.experiments.asteroid_deflection import flyby as asteroid_flyby
from staunlabor.domain.experiments.asteroid_spin_limit import figures as rubblepile_figures
from staunlabor.domain.experiments.atmospheric_escape import figures as airless_figures
from staunlabor.domain.experiments.atmospheric_pulse import figures as pulse_figures
from staunlabor.domain.experiments.atmospheric_pulse import fit as pulse_fit
from staunlabor.domain.experiments.atmospheric_pulse import front as pulse_front
from staunlabor.domain.experiments.atmospheric_pulse import ring_km as pulse_ring_km
from staunlabor.domain.experiments.atomic_clock import figures as atomclock_figures
from staunlabor.domain.experiments.attentional_blink import figures as attentionblink_figures
from staunlabor.domain.experiments.attentional_blink import row as attentionblink_row
from staunlabor.domain.experiments.attentional_blink import session as attentionblink_session
from staunlabor.domain.experiments.attentional_blink import span as attentionblink_span
from staunlabor.domain.experiments.attentional_blink import tally as attentionblink_tally
from staunlabor.domain.experiments.auditory_masking import figures as masking_figures
from staunlabor.domain.experiments.aurora_colours import figures as aurora_figures
from staunlabor.domain.experiments.autostereogram import figures as magiceye_figures
from staunlabor.domain.experiments.avogadro_count import figures as countatoms_figures
from staunlabor.domain.experiments.avogadro_count import modern as countatoms_modern
from staunlabor.domain.experiments.axial_precession import figures as precession_figures
from staunlabor.domain.experiments.baking_powder import figures as bakingpowder_figures
from staunlabor.domain.experiments.balance_forks import swing_rad as forks_swing_rad
from staunlabor.domain.experiments.balance_walk import figures as ropewalk_figures
from staunlabor.domain.experiments.balance_wheel import figures as watchbalance_figures
from staunlabor.domain.experiments.balance_wheel import wheel_deg as watchbalance_wheel_deg
from staunlabor.domain.experiments.ball_bearing import figures as ballbearing_figures
from staunlabor.domain.experiments.ball_cone_cylinder import figures as archimedes_figures
from staunlabor.domain.experiments.ball_cone_cylinder import shares as archimedes_shares
from staunlabor.domain.experiments.ball_on_finger import figures as fingerball_figures
from staunlabor.domain.experiments.ballistic import figures as ballistic_figures
from staunlabor.domain.experiments.balloon_in_car import figures as carballoon_figures
from staunlabor.domain.experiments.banana_dose import figures as banana_figures
from staunlabor.domain.experiments.band_gap import figures as bandgap_figures
from staunlabor.domain.experiments.banked_curve import figures as bankedcurve_figures
from staunlabor.domain.experiments.barycentre import figures as dancingpair_figures
from staunlabor.domain.experiments.basketball_arc import figures as freethrow_figures
from staunlabor.domain.experiments.bat_echolocation import chase as bat_chase
from staunlabor.domain.experiments.bat_echolocation import figures as bat_figures
from staunlabor.domain.experiments.bat_echolocation import pitch_course as bat_pitch_course
from staunlabor.domain.experiments.bat_echolocation import range_m as bat_range_m
from staunlabor.domain.experiments.bathtub import figures as drain_figures
from staunlabor.domain.experiments.battery_internal_resistance import figures as tiredbattery_figures
from staunlabor.domain.experiments.beam import dipole_field_t as beam_dipole_field_t
from staunlabor.domain.experiments.beam_bridge import figures as girder_figures
from staunlabor.domain.experiments.beat_keeping import figures as tapping_figures
from staunlabor.domain.experiments.beat_keeping import read as tapping_read
from staunlabor.domain.experiments.beat_keeping import taps as tapping_taps
from staunlabor.domain.experiments.beats import MODE_ROOT, Fork, Rider
from staunlabor.domain.experiments.beats import figures as beats_figures
from staunlabor.domain.experiments.beats import frequency_hz as fork_frequency_hz
from staunlabor.domain.experiments.beats import loudness as beats_loudness
from staunlabor.domain.experiments.beats import mode_shape as prong_mode_shape
from staunlabor.domain.experiments.beats import sound as beats_sound
from staunlabor.domain.experiments.beer_foam import figures as beerfoam_figures
from staunlabor.domain.experiments.bell import throw_z_m as bell_throw_z_m
from staunlabor.domain.experiments.bell_inequality import figures as entangled_figures
from staunlabor.domain.experiments.bell_inequality import joint as entangled_joint
from staunlabor.domain.experiments.bell_inequality import lab_win as entangled_lab_win
from staunlabor.domain.experiments.bell_inequality import luck as entangled_luck
from staunlabor.domain.experiments.bell_inequality import note_same as entangled_note_same
from staunlabor.domain.experiments.bell_inequality import plan_wins as entangled_plan_wins
from staunlabor.domain.experiments.bell_inequality import round_at as entangled_round_at
from staunlabor.domain.experiments.bell_inequality import same_chance as entangled_same_chance
from staunlabor.domain.experiments.bell_inequality import tally as entangled_tally
from staunlabor.domain.experiments.bell_partials import figures as churchbell_figures
from staunlabor.domain.experiments.bell_vacuum import figures as vacuum_figures
from staunlabor.domain.experiments.benford import significand as benford_significand
from staunlabor.domain.experiments.benford import tally as benford_tally
from staunlabor.domain.experiments.beta_spectrum import figures as betadecay_figures
from staunlabor.domain.experiments.betz_limit import figures as windturbine_figures
from staunlabor.domain.experiments.bicycle import figures as bicycle_figures
from staunlabor.domain.experiments.bicycle import run as run_bicycle
from staunlabor.domain.experiments.bicycle import stable as bicycle_stable
from staunlabor.domain.experiments.bicycle_computer import figures as bikecomputer_figures
from staunlabor.domain.experiments.bicycle_dynamo import figures as bikedynamo_figures
from staunlabor.domain.experiments.bicycle_gearing import figures as bicyclegears_figures
from staunlabor.domain.experiments.bimetal import figures as bimetal_figures
from staunlabor.domain.experiments.binary_adder import figures as adder_figures
from staunlabor.domain.experiments.binary_adder import way as adder_way
from staunlabor.domain.experiments.binary_adder import wide as adder_wide
from staunlabor.domain.experiments.binding_energy import figures as binding_figures
from staunlabor.domain.experiments.biological_motion import figures as pointwalker_figures
from staunlabor.domain.experiments.bird_flock import ceiling as flock_ceiling
from staunlabor.domain.experiments.bird_flock import chance_order as flock_chance_order
from staunlabor.domain.experiments.bird_flock import long_run as flock_long_run
from staunlabor.domain.experiments.bird_flock import order as flock_order
from staunlabor.domain.experiments.bird_flock import seen_within as flock_seen_within
from staunlabor.domain.experiments.bird_flock import start as flock_start
from staunlabor.domain.experiments.bird_flock import startled as flock_startled
from staunlabor.domain.experiments.bird_flock import step as flock_step
from staunlabor.domain.experiments.bird_flock import watched as flock_watched
from staunlabor.domain.experiments.bird_on_wire import figures as birdwire_figures
from staunlabor.domain.experiments.birefringence import figures as spar_figures
from staunlabor.domain.experiments.birthday import birthdays as birthday_birthdays
from staunlabor.domain.experiments.birthday import chances as birthday_chances
from staunlabor.domain.experiments.birthday import date_of as birthday_date_of
from staunlabor.domain.experiments.birthday import first_match as birthday_first_match
from staunlabor.domain.experiments.bistable_cube import figures as neckercube_figures
from staunlabor.domain.experiments.bistable_cube import run as neckercube_run
from staunlabor.domain.experiments.black_hole_orbits import figures as blackhole_figures
from staunlabor.domain.experiments.blackbody_glow import figures as glow_figures
from staunlabor.domain.experiments.blackbody_glow import screen as glow_screen
from staunlabor.domain.experiments.blackbody_glow import shared_out as glow_shared_out
from staunlabor.domain.experiments.blind_spot import mm_per_px as blindspot_mm_per_px
from staunlabor.domain.experiments.blind_spot import side as blindspot_side
from staunlabor.domain.experiments.block_and_tackle import figures as pulleys_figures
from staunlabor.domain.experiments.blood_buffer import capacity as buffer_capacity
from staunlabor.domain.experiments.blood_buffer import figures as buffer_figures
from staunlabor.domain.experiments.blowing_fuse import figures as fuse_figures
from staunlabor.domain.experiments.blowing_fuse import temperatures as fuse_temperatures
from staunlabor.domain.experiments.board_break import figures as karate_figures
from staunlabor.domain.experiments.board_break import motion as karate_motion
from staunlabor.domain.experiments.boat_lift import figures as boatlift_figures
from staunlabor.domain.experiments.body_scaling import figures as scaling_figures
from staunlabor.domain.experiments.body_warmth import figures as shrew_figures
from staunlabor.domain.experiments.bolas_wrap import figures as bolas_figures
from staunlabor.domain.experiments.bolt_preload import figures as boltstretch_figures
from staunlabor.domain.experiments.bone_conduction import figures as bone_figures
from staunlabor.domain.experiments.boomerang_flight import figures as boomerang_figures
from staunlabor.domain.experiments.bose_einstein_gas import figures as condensate_figures
from staunlabor.domain.experiments.bouba_kiki import deal as boubakiki_deal
from staunlabor.domain.experiments.bouba_kiki import figures as boubakiki_figures
from staunlabor.domain.experiments.bouba_kiki import loudness as boubakiki_loudness
from staunlabor.domain.experiments.bouba_kiki import survey as boubakiki_survey
from staunlabor.domain.experiments.bounce import EXHIBIT_HEIGHT_M, STEEL, TABLE_TENNIS, BouncingBall
from staunlabor.domain.experiments.bounce import bounces as ball_bounces
from staunlabor.domain.experiments.bounce import figures as bounce_figures
from staunlabor.domain.experiments.bounce import state as ball_state
from staunlabor.domain.experiments.bowed_string import figures as bowed_string_figures
from staunlabor.domain.experiments.bowling_hook import figures as bowlinghook_figures
from staunlabor.domain.experiments.braking_distance import figures as brakes_figures
from staunlabor.domain.experiments.branching_lung import figures as lung_figures
from staunlabor.domain.experiments.bread_crust import bake as crust_bake
from staunlabor.domain.experiments.bridge_flutter import figures as flutter_figures
from staunlabor.domain.experiments.brownian import normals as brownian_normals
from staunlabor.domain.experiments.brownian import relaxation_s as brownian_relaxation_s
from staunlabor.domain.experiments.brownian import spread_um as brownian_spread_um
from staunlabor.domain.experiments.bubble_colours import figures as bubblecolours_figures
from staunlabor.domain.experiments.bucket_radio import figures as bucket_figures
from staunlabor.domain.experiments.bullet_crack import figures as gunshot_figures
from staunlabor.domain.experiments.bullet_crack import moment as gunshot_moment
from staunlabor.domain.experiments.bungee import figures as bungee_figures
from staunlabor.domain.experiments.cable_echo import figures as cableecho_figures
from staunlabor.domain.experiments.cable_reel import figures as cablereel_figures
from staunlabor.domain.experiments.cable_stayed import figures as cablestay_figures
from staunlabor.domain.experiments.cable_stayed import stays as cablestay_stays
from staunlabor.domain.experiments.caesar_cipher import chances as caesar_chances
from staunlabor.domain.experiments.caesar_cipher import commonest_shifts as caesar_commonest_shifts
from staunlabor.domain.experiments.caesar_cipher import crack as caesar_crack
from staunlabor.domain.experiments.caesar_cipher import fewest as caesar_fewest
from staunlabor.domain.experiments.caesar_cipher import random_letters as caesar_random_letters
from staunlabor.domain.experiments.cafe_wall import offset_path_deg as tiles_offset_path_deg
from staunlabor.domain.experiments.cafe_wall import tilt_path_deg as tiles_tilt_path_deg
from staunlabor.domain.experiments.cafe_wall import width_path_deg as tiles_width_path_deg
from staunlabor.domain.experiments.cafe_wall import zoom as tiles_zoom
from staunlabor.domain.experiments.caffeine_kinetics import figures as dose_figures
from staunlabor.domain.experiments.camera_flash import figures as flashcharge_figures
from staunlabor.domain.experiments.can_on_edge import figures as canedge_figures
from staunlabor.domain.experiments.canal_soliton import figures as soliton_figures
from staunlabor.domain.experiments.candle_flame import figures as candle_figures
from staunlabor.domain.experiments.candle_flame import per_gram as candle_per_gram
from staunlabor.domain.experiments.candle_oscillator import advance as candlesync_advance
from staunlabor.domain.experiments.candle_oscillator import begin as candlesync_begin
from staunlabor.domain.experiments.candle_oscillator import breath as candlesync_breath
from staunlabor.domain.experiments.candle_oscillator import reading as candlesync_reading
from staunlabor.domain.experiments.candle_oscillator import settled as candlesync_settled
from staunlabor.domain.experiments.cannon import Ball, BallStack
from staunlabor.domain.experiments.cannon import drop as cannon_drop
from staunlabor.domain.experiments.cannon import figures as cannon_figures
from staunlabor.domain.experiments.cannon import launch as cannon_launch
from staunlabor.domain.experiments.capillary_rise import figures as papertowel_figures
from staunlabor.domain.experiments.capstan import figures as capstan_figures
from staunlabor.domain.experiments.capture_recapture import chances as capturefish_chances
from staunlabor.domain.experiments.capture_recapture import corrected as capturefish_corrected
from staunlabor.domain.experiments.capture_recapture import estimate as capturefish_estimate
from staunlabor.domain.experiments.capture_recapture import figures as capturefish_figures
from staunlabor.domain.experiments.capture_recapture import haul as capturefish_haul
from staunlabor.domain.experiments.capture_recapture import limits as capturefish_limits
from staunlabor.domain.experiments.car_catalyst import figures as catalyst_figures
from staunlabor.domain.experiments.car_suspension import figures as shockabsorber_figures
from staunlabor.domain.experiments.carbon_forms import figures as diamond_figures
from staunlabor.domain.experiments.carbonate_water import figures as limescale_figures
from staunlabor.domain.experiments.carbonate_water import saturated as limescale_saturated
from staunlabor.domain.experiments.carnot_limit import figures as coolingtower_figures
from staunlabor.domain.experiments.carnot_limit import heat_price as coolingtower_heat_price
from staunlabor.domain.experiments.carnot_limit import plant as coolingtower_plant
from staunlabor.domain.experiments.cart_pole import top_weight as cart_pole_top_weight
from staunlabor.domain.experiments.cart_pole_control import largest_eigenvalue as cart_pole_largest_eigenvalue
from staunlabor.domain.experiments.cart_pole_control import riccati_residual as cart_pole_riccati_residual
from staunlabor.domain.experiments.cart_pole_control import solve_planned as cart_pole_solve_planned
from staunlabor.domain.experiments.cart_pole_run import least_rate_hz as cart_pole_least_rate_hz
from staunlabor.domain.experiments.cart_pole_run import most_latency_s as cart_pole_most_latency_s
from staunlabor.domain.experiments.cart_pole_run import run as run_cart_pole
from staunlabor.domain.experiments.cart_pole_swing import find_path as cart_pole_find_path
from staunlabor.domain.experiments.cart_pole_swing import path_limits as cart_pole_path_limits
from staunlabor.domain.experiments.cart_pole_swing import polish as cart_pole_polish
from staunlabor.domain.experiments.casimir_force import figures as emptyforce_figures
from staunlabor.domain.experiments.catching_egg import figures as eggcatch_figures
from staunlabor.domain.experiments.caustic import crossing as caustic_crossing
from staunlabor.domain.experiments.cavendish_balance import figures as weighearth_figures
from staunlabor.domain.experiments.cavendish_balance import his_points as weighearth_his_points
from staunlabor.domain.experiments.cavendish_balance import rest_mm as weighearth_rest_mm
from staunlabor.domain.experiments.cavendish_balance import run as weighearth_run
from staunlabor.domain.experiments.cavendish_balance import weigh as weighearth_weigh
from staunlabor.domain.experiments.cavitation_shrimp import figures as pistolshrimp_figures
from staunlabor.domain.experiments.cavitation_shrimp import run as pistolshrimp_run
from staunlabor.domain.experiments.cd_grating import figures as cdrainbow_figures
from staunlabor.domain.experiments.cd_grating import glow as cdrainbow_glow
from staunlabor.domain.experiments.cell_diffusion import figures as cellsize_figures
from staunlabor.domain.experiments.cement_setting import course as concrete_course
from staunlabor.domain.experiments.cement_setting import cube as concrete_cube
from staunlabor.domain.experiments.cement_setting import figures as concrete_figures
from staunlabor.domain.experiments.central_projection import figures as triangles_figures
from staunlabor.domain.experiments.central_projection import poses as triangles_poses
from staunlabor.domain.experiments.central_projection import shapes as triangles_shapes
from staunlabor.domain.experiments.chain_fountain import figures as chain_figures
from staunlabor.domain.experiments.chain_growth import figures as polymer_figures
from staunlabor.domain.experiments.chain_reaction import figures as reactor_figures
from staunlabor.domain.experiments.chain_scale import figures as scale_figures
from staunlabor.domain.experiments.chalk_squeak import figures as chalksqueak_figures
from staunlabor.domain.experiments.chandler_wobble import figures as chandler_figures
from staunlabor.domain.experiments.change_blindness import figures as changeblind_figures
from staunlabor.domain.experiments.change_blindness import found_by as changeblind_found_by
from staunlabor.domain.experiments.change_blindness import found_by_chance as changeblind_found_by_chance
from staunlabor.domain.experiments.change_blindness import sitting as changeblind_sitting
from staunlabor.domain.experiments.chaos import DoublePendulum, lyapunov
from staunlabor.domain.experiments.chaos import mode_rates as double_mode_rates
from staunlabor.domain.experiments.chaos import run as run_chaos
from staunlabor.domain.experiments.chaos_game import fern as chaosgame_fern
from staunlabor.domain.experiments.chaos_game import figures as chaosgame_figures
from staunlabor.domain.experiments.chaos_game import jumps as chaosgame_jumps
from staunlabor.domain.experiments.check_digit import bars as barcode_bars
from staunlabor.domain.experiments.check_digit import change as barcode_change
from staunlabor.domain.experiments.check_digit import check_digit as barcode_check_digit
from staunlabor.domain.experiments.check_digit import iban_remainder as barcode_iban_remainder
from staunlabor.domain.experiments.check_digit import mends as barcode_mends
from staunlabor.domain.experiments.check_digit import module_of as barcode_module_of
from staunlabor.domain.experiments.check_digit import passes as barcode_passes
from staunlabor.domain.experiments.check_digit import products as barcode_products
from staunlabor.domain.experiments.check_digit import shares as barcode_shares
from staunlabor.domain.experiments.check_digit import swap_passes as barcode_swap_passes
from staunlabor.domain.experiments.check_digit import swapped as barcode_swapped
from staunlabor.domain.experiments.check_digit import weighed as barcode_weighed
from staunlabor.domain.experiments.chemical_garden import figures as chemgarden_figures
from staunlabor.domain.experiments.cherenkov_light import figures as cherenkov_figures
from staunlabor.domain.experiments.chest_tipping import figures as drawers_figures
from staunlabor.domain.experiments.chest_tipping import ladder as drawers_ladder
from staunlabor.domain.experiments.chladni import Plate as ChladniPlate
from staunlabor.domain.experiments.chladni import driven_modes as chladni_driven_modes
from staunlabor.domain.experiments.chocolate_crystals import rebuilt_by_seeds as chocolate_rebuilt_by_seeds
from staunlabor.domain.experiments.chronostasis import faster_ms as eyejump_faster_ms
from staunlabor.domain.experiments.chronostasis import figures as eyejump_figures
from staunlabor.domain.experiments.chronostasis import ticking as eyejump_ticking
from staunlabor.domain.experiments.circadian_clock import figures as jetlag_figures
from staunlabor.domain.experiments.circuit import Circuit
from staunlabor.domain.experiments.circuit import energies as circuit_energies
from staunlabor.domain.experiments.circuit import figures as circuit_figures
from staunlabor.domain.experiments.circuit import state as circuit_state
from staunlabor.domain.experiments.circumlunar_flight import figures as freereturn_figures
from staunlabor.domain.experiments.circumlunar_flight import misses as freereturn_misses
from staunlabor.domain.experiments.clonal_selection import figures as antibody_figures
from staunlabor.domain.experiments.clonal_selection import moment as antibody_moment
from staunlabor.domain.experiments.cloud_chamber import alphas as cloud_alphas
from staunlabor.domain.experiments.cloud_chamber import figures as cloud_figures
from staunlabor.domain.experiments.cloud_chamber import half_distance_m as cloud_half_distance_m
from staunlabor.domain.experiments.cloud_chamber import track as cloud_track
from staunlabor.domain.experiments.clutch_pendulum import figures as clutch_figures
from staunlabor.domain.experiments.co2_vibration import figures as carbondioxide_figures
from staunlabor.domain.experiments.coastline_length import figures as coastline_figures
from staunlabor.domain.experiments.cochlear_implant import curve as implant_curve
from staunlabor.domain.experiments.cochlear_implant import figures as implant_figures
from staunlabor.domain.experiments.coffee_ring import evaporation as coffeering_evaporation
from staunlabor.domain.experiments.coffee_ring import figures as coffeering_figures
from staunlabor.domain.experiments.coffee_ring import place as coffeering_place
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
from staunlabor.domain.experiments.coin_runs import longest_below as runs_longest_below
from staunlabor.domain.experiments.coin_runs import standing as runs_standing
from staunlabor.domain.experiments.collapsing_star import figures as pulsar_figures
from staunlabor.domain.experiments.collision_energy import figures as collider_figures
from staunlabor.domain.experiments.colour import WAVELENGTHS_NM
from staunlabor.domain.experiments.colour import lamp as colour_lamp
from staunlabor.domain.experiments.colour import matching as colour_matching
from staunlabor.domain.experiments.colour import on_screen as colour_on_screen
from staunlabor.domain.experiments.colour import seen as colour_seen
from staunlabor.domain.experiments.colour import tristimulus as colour_tristimulus
from staunlabor.domain.experiments.colour_afterimage import figures as afterimage_figures
from staunlabor.domain.experiments.colour_metamers import figures as metamer_figures
from staunlabor.domain.experiments.colour_metamers import settle as metamer_settle
from staunlabor.domain.experiments.colour_vision_types import figures as colourblind_figures
from staunlabor.domain.experiments.coloured_shadows import mixtures as shadows_mixtures
from staunlabor.domain.experiments.combination_lock import chances as numberlock_chances
from staunlabor.domain.experiments.combination_lock import dial as numberlock_dial
from staunlabor.domain.experiments.combination_lock import figures as numberlock_figures
from staunlabor.domain.experiments.comet_tails import figures as comet_figures
from staunlabor.domain.experiments.compass_needles import figures as compass_figures
from staunlabor.domain.experiments.compass_needles import run as run_compass
from staunlabor.domain.experiments.compost_heap import figures as compost_figures
from staunlabor.domain.experiments.compton_scattering import figures as compton_figures
from staunlabor.domain.experiments.computus import cycle as easter_cycle
from staunlabor.domain.experiments.computus import figures as easter_figures
from staunlabor.domain.experiments.computus import next_apart as easter_next_apart
from staunlabor.domain.experiments.computus import often as easter_often
from staunlabor.domain.experiments.concave_heat import figures as hotspot_figures
from staunlabor.domain.experiments.concave_heat import hottest_m as hotspot_hottest_m
from staunlabor.domain.experiments.condenser_microphone import figures as microphone_figures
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
from staunlabor.domain.experiments.consonance_beats import figures as consonance_figures
from staunlabor.domain.experiments.contact import flux_w_m2 as contact_flux_w_m2
from staunlabor.domain.experiments.contact import melted_share as contact_melted_share
from staunlabor.domain.experiments.continuity_illusion import figures as tonethroughnoise_figures
from staunlabor.domain.experiments.contrast_sensitivity import both_hills as contrastchart_both_hills
from staunlabor.domain.experiments.contrail_formation import figures as contrail_figures
from staunlabor.domain.experiments.contrast_sensitivity import figures as contrastchart_figures
from staunlabor.domain.experiments.contrast_sensitivity import level_at as contrastchart_level_at
from staunlabor.domain.experiments.contrast_sensitivity import outline as contrastchart_outline
from staunlabor.domain.experiments.convection import neutral_rayleigh as convection_neutral_rayleigh
from staunlabor.domain.experiments.convection import shape as convection_shape
from staunlabor.domain.experiments.convolution_filter import figures as edgedetect_figures
from staunlabor.domain.experiments.convolution_filter import filtered as edgedetect_filtered
from staunlabor.domain.experiments.convolution_filter import picture as edgedetect_picture
from staunlabor.domain.experiments.copper_patina import figures as patina_figures
from staunlabor.domain.experiments.cooling_fins import best_fins as coolingfins_best_fins
from staunlabor.domain.experiments.cooling_fins import curve as coolingfins_curve
from staunlabor.domain.experiments.cooling_fins import figures as coolingfins_figures
from staunlabor.domain.experiments.coriolis import Body as ThrownBody
from staunlabor.domain.experiments.coriolis import Carousel, Throw, lead_deg, miss_deg, outside, turning
from staunlabor.domain.experiments.coriolis import leaves_s as coriolis_leaves_s
from staunlabor.domain.experiments.cork_pop import figures as corkpop_figures
from staunlabor.domain.experiments.cork_pop import moment as corkpop_moment
from staunlabor.domain.experiments.corner_reflector import figures as catseye_figures
from staunlabor.domain.experiments.corner_reflector import ray_path as catseye_ray_path
from staunlabor.domain.experiments.corrosion_cell import figures as rust_figures
from staunlabor.domain.experiments.corrosion_cell import solve as rust_potential
from staunlabor.domain.experiments.cosmic_background import figures as cosmicglow_figures
from staunlabor.domain.experiments.counter_current import MEASURED_W as COUNTERCURRENT_MEASURED_W
from staunlabor.domain.experiments.counter_current import figures as countercurrent_figures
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
from staunlabor.domain.experiments.crash_crumple import figures as airbag_figures
from staunlabor.domain.experiments.crater_size import figures as crater_figures
from staunlabor.domain.experiments.creeping_drop import course as rainwindow_course
from staunlabor.domain.experiments.creeping_drop import figures as rainwindow_figures
from staunlabor.domain.experiments.creeping_drop import moment as rainwindow_moment
from staunlabor.domain.experiments.cricket_thermometer import figures as cricket_figures
from staunlabor.domain.experiments.crookes_radiometer import figures as lightmill_figures
from staunlabor.domain.experiments.crookes_radiometer import spin as lightmill_spin
from staunlabor.domain.experiments.crowd_guess import band as guess_band
from staunlabor.domain.experiments.crowd_guess import beaten as guess_beaten
from staunlabor.domain.experiments.crowd_guess import within as guess_within
from staunlabor.domain.experiments.crown_density import figures as crown_figures
from staunlabor.domain.experiments.crystal_colour import figures as ruby_figures
from staunlabor.domain.experiments.crystal_diffraction import figures as crystal_figures
from staunlabor.domain.experiments.cue_ball import figures as cueball_figures
from staunlabor.domain.experiments.cue_combination import figures as ventriloquist_figures
from staunlabor.domain.experiments.cue_combination import tally as ventriloquist_tally
from staunlabor.domain.experiments.cue_combination import words as ventriloquist_words
from staunlabor.domain.experiments.curie_wheel import figures as curie_figures
from staunlabor.domain.experiments.curling_stone import figures as curling_figures
from staunlabor.domain.experiments.curling_stone import track as curling_track
from staunlabor.domain.experiments.curved_kick import figures as freekick_figures
from staunlabor.domain.experiments.cycloidal_pendulum import figures as cycloidpendulum_figures
from staunlabor.domain.experiments.cyclotron import figures as cyclotron_figures
from staunlabor.domain.experiments.cyclotron import place as cyclotron_place
from staunlabor.domain.experiments.dam_break import depth_at as dambreak_depth_at
from staunlabor.domain.experiments.dam_break import figures as dambreak_figures
from staunlabor.domain.experiments.dam_break import moment as dambreak_moment
from staunlabor.domain.experiments.dam_pressure import figures as dam_figures
from staunlabor.domain.experiments.dark_adaptation import figures as darkadapt_figures
from staunlabor.domain.experiments.dark_adaptation import moment as darkadapt_moment
from staunlabor.domain.experiments.debris_cascade import figures as spacejunk_figures
from staunlabor.domain.experiments.decay import continuous as decay_continuous
from staunlabor.domain.experiments.decay_chain import after as radon_after
from staunlabor.domain.experiments.decay_chain import aired as radon_aired
from staunlabor.domain.experiments.decay_chain import figures as radon_figures
from staunlabor.domain.experiments.decay_chain import reading as radon_reading
from staunlabor.domain.experiments.decay_chain import steady as radon_steady
from staunlabor.domain.experiments.defibrillator import figures as defib_figures
from staunlabor.domain.experiments.deflate import figures as zip_figures
from staunlabor.domain.experiments.delayed_control import figures as shower_figures
from staunlabor.domain.experiments.density_sorting import figures as plasticsort_figures
from staunlabor.domain.experiments.depth_amplifier import base_for_m as depth_base_for_m
from staunlabor.domain.experiments.depth_amplifier import disparity_curve as depth_disparity_curve
from staunlabor.domain.experiments.depth_amplifier import reach_curve as depth_reach_curve
from staunlabor.domain.experiments.depth_of_field import figures as camera_figures
from staunlabor.domain.experiments.dew_point import figures as fogmirror_figures
from staunlabor.domain.experiments.diamagnetic_levitation import figures as graphite_figures
from staunlabor.domain.experiments.diamagnetic_levitation import hump_m as graphite_hump_m
from staunlabor.domain.experiments.diamagnetic_levitation import window as graphite_window
from staunlabor.domain.experiments.dice import average as dice_average
from staunlabor.domain.experiments.dice import standard_error as dice_standard_error
from staunlabor.domain.experiments.difference_tone import figures as thirdtone_figures
from staunlabor.domain.experiments.difference_tone import moment as thirdtone_moment
from staunlabor.domain.experiments.dilemma import figures as dilemma_figures
from staunlabor.domain.experiments.diode_bridge import figures as rectifier_figures
from staunlabor.domain.experiments.diode_bridge import moment as rectifier_moment
from staunlabor.domain.experiments.direct_imaging import figures as hiddenplanet_figures
from staunlabor.domain.experiments.direct_imaging import picture as hiddenplanet_picture
from staunlabor.domain.experiments.distillation import figures as still_figures
from staunlabor.domain.experiments.diver import Bottle, Diver
from staunlabor.domain.experiments.diver import bubble_m3 as diver_bubble_m3
from staunlabor.domain.experiments.diver import figures as diver_figures
from staunlabor.domain.experiments.diver import hover_depth_m as diver_hover_depth_m
from staunlabor.domain.experiments.diver import lift_n as diver_lift_n
from staunlabor.domain.experiments.diver import run as diver_run
from staunlabor.domain.experiments.diver import step as diver_step
from staunlabor.domain.experiments.dna_copies import dilution_round as copies_dilution_round
from staunlabor.domain.experiments.dna_copies import figures as copies_figures
from staunlabor.domain.experiments.dna_copies import light_round as copies_light_round
from staunlabor.domain.experiments.dna_copies import run as copies_run
from staunlabor.domain.experiments.dna_copies import tenfold_rounds as copies_tenfold_rounds
from staunlabor.domain.experiments.dna_length import figures as dnathread_figures
from staunlabor.domain.experiments.domino_growth import figures as domino_growth_figures
from staunlabor.domain.experiments.door_viewer import figures as doorviewer_figures
from staunlabor.domain.experiments.doppler import mach as doppler_mach
from staunlabor.domain.experiments.doppler import pitch_hz as doppler_pitch_hz
from staunlabor.domain.experiments.doppler import window_s as doppler_window_s
from staunlabor.domain.experiments.doppler_ultrasound import figures as bloodflow_figures
from staunlabor.domain.experiments.down_insulation import figures as downjacket_figures
from staunlabor.domain.experiments.drake_equation import civilizations as drake_civilizations
from staunlabor.domain.experiments.drake_equation import draw as drake_draw
from staunlabor.domain.experiments.drake_equation import expected as drake_expected
from staunlabor.domain.experiments.drake_equation import odds as drake_odds
from staunlabor.domain.experiments.drake_equation import tally as drake_tally
from staunlabor.domain.experiments.dram_refresh import figures as dram_figures
from staunlabor.domain.experiments.dram_refresh import weak_cells as dram_weak_cells
from staunlabor.domain.experiments.drawn_slide import figures as fastestslide_figures
from staunlabor.domain.experiments.drinking_bird import measured_interval_s as bird_measured_interval_s
from staunlabor.domain.experiments.driving_energy import figures as cruising_figures
from staunlabor.domain.experiments.drug_resistance import figures as resistance_figures
from staunlabor.domain.experiments.drum_membrane import driven as drum_driven
from staunlabor.domain.experiments.drum_membrane import figures as drum_figures
from staunlabor.domain.experiments.drum_membrane import last_flash_s as drum_last_flash_s
from staunlabor.domain.experiments.drum_membrane import nodal_diameters as drum_nodal_diameters
from staunlabor.domain.experiments.drum_membrane import shares as drum_shares
from staunlabor.domain.experiments.drum_membrane import struck_swing as drum_struck_swing
from staunlabor.domain.experiments.du_nouy_ring import figures as tension_figures
from staunlabor.domain.experiments.dust_cyclone import figures as dustcyclone_figures
from staunlabor.domain.experiments.dust_surface import figures as surface_figures
from staunlabor.domain.experiments.dye_colour import figures as dyecolour_figures
from staunlabor.domain.experiments.eardrum_pressure import figures as earpop_figures
from staunlabor.domain.experiments.eardrum_pressure import moment as earpop_moment
from staunlabor.domain.experiments.early_reflections import figures as concerthall_figures
from staunlabor.domain.experiments.earth_bulge import core_for as earthbulge_core_for
from staunlabor.domain.experiments.earth_bulge import figures as earthbulge_figures
from staunlabor.domain.experiments.earth_spin import figures as daylength_figures
from staunlabor.domain.experiments.earthquake import figures as quake_figures
from staunlabor.domain.experiments.earthquake_magnitude import figures as magnitude_figures
from staunlabor.domain.experiments.ebbinghaus_circles import figures as ebbinghaus_figures
from staunlabor.domain.experiments.echo_tube import cross_echo as echo_cross
from staunlabor.domain.experiments.echo_tube import echo as echo_round_trip
from staunlabor.domain.experiments.echo_tube import plane_echo as echo_plane
from staunlabor.domain.experiments.echo_tube import spectrum as echo_spectrum
from staunlabor.domain.experiments.echo_tube import sweep as echo_sweep
from staunlabor.domain.experiments.echo_tube import trace as echo_trace
from staunlabor.domain.experiments.eclipse_seasons import figures as eclipse_figures
from staunlabor.domain.experiments.edit_distance import figures as editdistance_figures
from staunlabor.domain.experiments.egg_shell_load import figures as eggstrength_figures
from staunlabor.domain.experiments.egg_spin import figures as eggspin_figures
from staunlabor.domain.experiments.eggshell_acid import figures as eggshell_figures
from staunlabor.domain.experiments.eight_queens import clashes as queens_clashes
from staunlabor.domain.experiments.eight_queens import completions as queens_completions
from staunlabor.domain.experiments.eight_queens import forms as queens_forms
from staunlabor.domain.experiments.eight_queens import free as queens_free
from staunlabor.domain.experiments.eight_queens import levels as queens_levels
from staunlabor.domain.experiments.eight_queens import next_solution as queens_next_solution
from staunlabor.domain.experiments.eight_queens import placements as queens_placements
from staunlabor.domain.experiments.eight_queens import solutions as queens_solutions
from staunlabor.domain.experiments.eight_queens import step as queens_step
from staunlabor.domain.experiments.eight_queens import to_the_end as queens_to_the_end
from staunlabor.domain.experiments.einstein_de_haas import figures as einsteindehaas_figures
from staunlabor.domain.experiments.einstein_hat import count as hattile_count
from staunlabor.domain.experiments.einstein_hat import fit as hattile_fit
from staunlabor.domain.experiments.ekman_transport import figures as upwelling_figures
from staunlabor.domain.experiments.electric_bell import figures as doorbell_figures
from staunlabor.domain.experiments.electric_bell import trace as doorbell_trace
from staunlabor.domain.experiments.electric_eel import figures as electriceel_figures
from staunlabor.domain.experiments.electrocardiogram import arrow as ecg_arrow
from staunlabor.domain.experiments.electrocardiogram import figures as ecg_figures
from staunlabor.domain.experiments.electrocardiogram import leads as ecg_leads
from staunlabor.domain.experiments.electrocardiogram import potentials as ecg_potentials
from staunlabor.domain.experiments.electron_interference import figures as electron_figures
from staunlabor.domain.experiments.electron_repulsion import look as molecules_look
from staunlabor.domain.experiments.electron_repulsion import push_for as molecules_push_for
from staunlabor.domain.experiments.electron_wave_microscope import figures as microscope_figures
from staunlabor.domain.experiments.electroplating import figures as electroplating_figures
from staunlabor.domain.experiments.electrostatic_dance import run as dance_run
from staunlabor.domain.experiments.electrostatic_precipitator import figures as smokefilter_figures
from staunlabor.domain.experiments.electrostatic_precipitator import left_after as smokefilter_left_after
from staunlabor.domain.experiments.element_origin import figures as origin_figures
from staunlabor.domain.experiments.elephant import Elephant, ElephantRun, FloatingBall, Jet
from staunlabor.domain.experiments.elephant import Move as ElephantMove
from staunlabor.domain.experiments.elephant import figures as elephant_figures
from staunlabor.domain.experiments.elephant import run as run_elephant
from staunlabor.domain.experiments.elevator_counterweight import figures as liftweight_figures
from staunlabor.domain.experiments.ember_contact import figures as firewalk_figures
from staunlabor.domain.experiments.emulsion import figures as mayonnaise_figures
from staunlabor.domain.experiments.energy_density import figures as batterycar_figures
from staunlabor.domain.experiments.ensemble_forecast import figures as forecast_figures
from staunlabor.domain.experiments.enso_oscillator import figures as elnino_figures
from staunlabor.domain.experiments.entropy import blocks as entropy_blocks
from staunlabor.domain.experiments.entropy import code_of as entropy_code_of
from staunlabor.domain.experiments.entropy import text_figures as entropy_text_figures
from staunlabor.domain.experiments.enzyme_kinetics import advance as enzyme_advance
from staunlabor.domain.experiments.enzyme_kinetics import begin as enzyme_begin
from staunlabor.domain.experiments.enzyme_kinetics import figures as enzyme_figures
from staunlabor.domain.experiments.enzyme_kinetics import full_equations as enzyme_full_equations
from staunlabor.domain.experiments.enzyme_kinetics import jar_minutes as enzyme_jar_minutes
from staunlabor.domain.experiments.epidemic_sir import figures as epidemic_figures
from staunlabor.domain.experiments.equal_loudness import contour as equalloud_contour
from staunlabor.domain.experiments.equal_loudness import figures as equalloud_figures
from staunlabor.domain.experiments.equilibrium_shift import course as shift_course
from staunlabor.domain.experiments.equilibrium_shift import figures as shift_figures
from staunlabor.domain.experiments.eratosthenes import figures as eratosthenes_figures
from staunlabor.domain.experiments.error_correcting_qr import figures as qrcode_figures
from staunlabor.domain.experiments.eruption_column import climb as ashcloud_climb
from staunlabor.domain.experiments.eruption_column import figures as ashcloud_figures
from staunlabor.domain.experiments.escalator_flow import curve as escalator_curve
from staunlabor.domain.experiments.escalator_flow import figures as escalator_figures
from staunlabor.domain.experiments.escalator_flow import lanes as escalator_lanes
from staunlabor.domain.experiments.escalator_flow import moment as escalator_moment
from staunlabor.domain.experiments.escape_velocity import figures as jumpoff_figures
from staunlabor.domain.experiments.escapement import figures as escapement_figures
from staunlabor.domain.experiments.escapement import swing_at as escapement_swing_at
from staunlabor.domain.experiments.euler_bridges import attempts as bridges_attempts
from staunlabor.domain.experiments.euler_bridges import counts as bridges_counts
from staunlabor.domain.experiments.euler_bridges import letters as bridges_letters
from staunlabor.domain.experiments.euler_bridges import net_of as bridges_net_of
from staunlabor.domain.experiments.euler_bridges import odd as bridges_odd
from staunlabor.domain.experiments.euler_bridges import pieces as bridges_pieces
from staunlabor.domain.experiments.euler_bridges import route as bridges_route
from staunlabor.domain.experiments.euler_bridges import shortest as bridges_shortest
from staunlabor.domain.experiments.euler_bridges import starts as bridges_starts
from staunlabor.domain.experiments.euler_bridges import twice as bridges_twice
from staunlabor.domain.experiments.euler_bridges import ways as bridges_ways
from staunlabor.domain.experiments.euler_polyhedron import body as eulersolid_body
from staunlabor.domain.experiments.euler_polyhedron import figures as eulersolid_figures
from staunlabor.domain.experiments.euler_polyhedron import shares as eulersolid_shares
from staunlabor.domain.experiments.eutectic_alloy import figures as solder_figures
from staunlabor.domain.experiments.exoplanet_transit import figures as transit_figures
from staunlabor.domain.experiments.exoplanet_transit import piece_error as transit_piece_error
from staunlabor.domain.experiments.exoplanet_transit import world as transit_world
from staunlabor.domain.experiments.expanding_universe import figures as hubble_figures
from staunlabor.domain.experiments.expanding_universe import redshift as hubble_redshift
from staunlabor.domain.experiments.expanding_universe import seen as hubble_seen
from staunlabor.domain.experiments.eye_accommodation import figures as eye_figures
from staunlabor.domain.experiments.eye_evolution import look as eyesteps_figures
from staunlabor.domain.experiments.falling_cat import figures as cat_figures
from staunlabor.domain.experiments.falling_chimney import fall as chimneyfall_fall
from staunlabor.domain.experiments.fan_and_sail import figures as fanboat_figures
from staunlabor.domain.experiments.fan_and_sail import push_share as fanboat_push_share
from staunlabor.domain.experiments.fan_and_sail import way_m as fanboat_way_m
from staunlabor.domain.experiments.faraday_rotation import figures as faraday_figures
from staunlabor.domain.experiments.faraday_wave import figures as faradaywaves_figures
from staunlabor.domain.experiments.feel_current import figures as feel_figures
from staunlabor.domain.experiments.fence_pulse import figures as electricfence_figures
from staunlabor.domain.experiments.fermi_pasta_ulam import figures as fpu_figures
from staunlabor.domain.experiments.fermi_pasta_ulam import run as fpu_run
from staunlabor.domain.experiments.brilliant_cut import figures as cutdiamond_figures
from staunlabor.domain.experiments.brilliant_cut import marked as cutdiamond_marked
from staunlabor.domain.experiments.brilliant_cut import mean_front as cutdiamond_mean_front
from staunlabor.domain.experiments.fibre_loss import figures as glassfibre_figures
from staunlabor.domain.experiments.fibre_loss import moment as glassfibre_moment
from staunlabor.domain.experiments.filament_inrush import figures as inrush_figures
from staunlabor.domain.experiments.film import Rings as FilmRings
from staunlabor.domain.experiments.film import radius_at as film_radius_at
from staunlabor.domain.experiments.film import tears as film_tears
from staunlabor.domain.experiments.fire_piston import figures as piston_figures
from staunlabor.domain.experiments.fire_whirl import inflow_turn_rad as tornado_inflow_turn_rad
from staunlabor.domain.experiments.firefly_sync import figures as firefly_figures
from staunlabor.domain.experiments.flame_colours import figures as flamecolour_figures
from staunlabor.domain.experiments.flame_speed import figures as fireflame_figures
from staunlabor.domain.experiments.flammability_limits import aired_pct as gaslimits_aired_pct
from staunlabor.domain.experiments.flammability_limits import figures as gaslimits_figures
from staunlabor.domain.experiments.flapping_flag import bulge as flag_bulge
from staunlabor.domain.experiments.flapping_flag import figures as flag_figures
from staunlabor.domain.experiments.flapping_flag import push as flag_push
from staunlabor.domain.experiments.flash_lag import answers as flashlag_answers
from staunlabor.domain.experiments.flash_lag import course as flashlag_course
from staunlabor.domain.experiments.flash_lag import figures as flashlag_figures
from staunlabor.domain.experiments.flash_lag import measured_ms as flashlag_measured_ms
from staunlabor.domain.experiments.flash_lag import off_middle_pct as flashlag_off_middle_pct
from staunlabor.domain.experiments.flash_lag import way_ms as flashlag_way_ms
from staunlabor.domain.experiments.flash_memory import crossings as flashmemory_crossings
from staunlabor.domain.experiments.flash_memory import figures as flashmemory_figures
from staunlabor.domain.experiments.flash_memory import wait_s as flashmemory_wait_s
from staunlabor.domain.experiments.flea_jump import figures as fleajump_figures
from staunlabor.domain.experiments.flettner_rotor import figures as flettner_figures
from staunlabor.domain.experiments.flicker_fusion import figures as flicker_figures
from staunlabor.domain.experiments.floating_block import figures as turnedice_figures
from staunlabor.domain.experiments.floating_granite_ball import figures as granitefountain_figures
from staunlabor.domain.experiments.fluorescent_light import figures as fluorescence_figures
from staunlabor.domain.experiments.fluorescent_tube import fate as tubelight_fate
from staunlabor.domain.experiments.fluorescent_tube import figures as tubelight_figures
from staunlabor.domain.experiments.flying_disc import figures as frisbee_figures
from staunlabor.domain.experiments.flytrap_count import charge as flytrap_charge
from staunlabor.domain.experiments.flytrap_count import closing as flytrap_closing
from staunlabor.domain.experiments.flytrap_count import cross_bend as flytrap_cross_bend
from staunlabor.domain.experiments.flytrap_count import left_s as flytrap_left_s
from staunlabor.domain.experiments.flytrap_count import longest_gap_s as flytrap_longest_gap_s
from staunlabor.domain.experiments.flytrap_count import natural_bend as flytrap_natural_bend
from staunlabor.domain.experiments.flytrap_count import shuts_s as flytrap_shuts_s
from staunlabor.domain.experiments.flytrap_count import touches_needed as flytrap_touches_needed
from staunlabor.domain.experiments.foehn_wind import figures as foehn_figures
from staunlabor.domain.experiments.folded_paper import figures as corrugated_figures
from staunlabor.domain.experiments.food_energy import figures as foodenergy_figures
from staunlabor.domain.experiments.forest_fire import CHART_FORESTS as FOREST_CHART_FORESTS
from staunlabor.domain.experiments.forest_fire import CHART_SIZES as FOREST_CHART_SIZES
from staunlabor.domain.experiments.forest_fire import SWEEP_FORESTS as FOREST_SWEEP_FORESTS
from staunlabor.domain.experiments.forest_fire import SWEEP_SIZE as FOREST_SWEEP_SIZE
from staunlabor.domain.experiments.forest_fire import THRESHOLDS as FOREST_THRESHOLDS
from staunlabor.domain.experiments.forest_fire import spread as forest_spread
from staunlabor.domain.experiments.forest_fire import sweep as forest_sweep
from staunlabor.domain.experiments.forgetting_curve import figures as forgetting_figures
from staunlabor.domain.experiments.formation_flight import figures as vformation_figures
from staunlabor.domain.experiments.fosbury_flop import figures as highjump_figures
from staunlabor.domain.experiments.fosbury_flop import pose as highjump_pose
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
from staunlabor.domain.experiments.fourier_epicycles import figures as epicycle_figures
from staunlabor.domain.experiments.free_fall_cabins import figures as weightless_figures
from staunlabor.domain.experiments.freezing_point import figures as saltice_figures
from staunlabor.domain.experiments.freezing_point import freezing_c as saltice_freezing_c
from staunlabor.domain.experiments.freezing_point import ice_per_salt as saltice_ice_per_salt
from staunlabor.domain.experiments.freezing_point import line_c as saltice_line_c
from staunlabor.domain.experiments.frequency_modulation import figures as fmradio_figures
from staunlabor.domain.experiments.friction_belt import figures as conveyor_figures
from staunlabor.domain.experiments.friction_belt import moment as conveyor_moment
from staunlabor.domain.experiments.friendship_paradox import befriend as friendsfriends_befriend
from staunlabor.domain.experiments.friendship_paradox import circle as friendsfriends_circle
from staunlabor.domain.experiments.friendship_paradox import compare as friendsfriends_compare
from staunlabor.domain.experiments.friendship_paradox import draws as friendsfriends_draws
from staunlabor.domain.experiments.friendship_paradox import lists as friendsfriends_lists
from staunlabor.domain.experiments.friendship_paradox import tally as friendsfriends_tally
from staunlabor.domain.experiments.fuel_cell import figures as fuelcell_figures
from staunlabor.domain.experiments.galilean_cannon import figures as stackedballs_figures
from staunlabor.domain.experiments.galileo_ramp import bell_hz as ramp_bell_hz
from staunlabor.domain.experiments.galileo_ramp import equal_bells as ramp_equal_bells
from staunlabor.domain.experiments.galileo_ramp import ring_level as ramp_ring_level
from staunlabor.domain.experiments.galileo_ramp import speed_m_s as ramp_speed_m_s
from staunlabor.domain.experiments.galton import EXHIBIT_BALLS as GALTON_BALLS
from staunlabor.domain.experiments.galton import EXHIBIT_ROWS as GALTON_ROWS
from staunlabor.domain.experiments.galton import EXHIBIT_SEED as GALTON_SEED
from staunlabor.domain.experiments.galton import LEVEL as GALTON_LEVEL
from staunlabor.domain.experiments.gamblers_ruin import figures as ruin_figures
from staunlabor.domain.experiments.game_of_life import figures as conway_figures
from staunlabor.domain.experiments.gamma_spectrum import figures as gammaspec_figures
from staunlabor.domain.experiments.gas_generator import figures as gasgenerator_figures
from staunlabor.domain.experiments.gas_generator import moment as gasgenerator_moment
from staunlabor.domain.experiments.gas_thermometer import flasks as gasthermometer_flasks
from staunlabor.domain.experiments.gas_thermometer import moment as gasthermometer_moment
from staunlabor.domain.experiments.gauss_rifle import figures as gaussgun_figures
from staunlabor.domain.experiments.gear_teeth import figures as gears_figures
from staunlabor.domain.experiments.gear_train_calendar import figures as antikythera_figures
from staunlabor.domain.experiments.gecko_foot import figures as gecko_figures
from staunlabor.domain.experiments.geiger_statistics import figures as geiger_figures
from staunlabor.domain.experiments.genetic_code import compare as codon_compare
from staunlabor.domain.experiments.genetic_drift import begin as drift_begin
from staunlabor.domain.experiments.genetic_drift import breed as drift_breed
from staunlabor.domain.experiments.genetic_drift import figures as drift_figures
from staunlabor.domain.experiments.genetic_drift import flies as drift_flies
from staunlabor.domain.experiments.genetic_drift import outlook as drift_outlook
from staunlabor.domain.experiments.geomagnetic_storm import figures as solarstorm_figures
from staunlabor.domain.experiments.geostationary_orbit import figures as geostation_figures
from staunlabor.domain.experiments.geostrophic_wind import figures as lows_figures
from staunlabor.domain.experiments.geostrophic_wind import path as lows_path
from staunlabor.domain.experiments.geothermal_gradient import figures as warmrock_figures
from staunlabor.domain.experiments.geyser_boiling import erupting as geyser_erupting
from staunlabor.domain.experiments.geyser_boiling import figures as geyser_figures
from staunlabor.domain.experiments.geyser_boiling import threshold_w as geyser_threshold_w
from staunlabor.domain.experiments.glacier_flow import figures as glacier_figures
from staunlabor.domain.experiments.glacier_flow import film_years as glacier_film_years
from staunlabor.domain.experiments.glacier_flow import shape as glacier_shape
from staunlabor.domain.experiments.glacier_flow import speed_m_a as glacier_speed_m_a
from staunlabor.domain.experiments.glass import figures as glass_figures
from staunlabor.domain.experiments.glass import nodes_rad as glass_nodes_rad
from staunlabor.domain.experiments.glass_network import figures as glassmaking_figures
from staunlabor.domain.experiments.glass_transition import figures as windowglass_figures
from staunlabor.domain.experiments.glory_brocken import figures as glory_figures
from staunlabor.domain.experiments.glory_brocken import light as glory_light
from staunlabor.domain.experiments.glugging_bottle import figures as glugging_figures
from staunlabor.domain.experiments.golden_ratio import figures as goldenratio_figures
from staunlabor.domain.experiments.golf_ball_drag import figures as golfball_figures
from staunlabor.domain.experiments.golf_swing import figures as golfswing_figures
from staunlabor.domain.experiments.golf_swing import run as run_golfswing
from staunlabor.domain.experiments.gomboc import figures as gomboc_figures
from staunlabor.domain.experiments.gong_shimmer import deflection_m as gong_deflection_m
from staunlabor.domain.experiments.gong_shimmer import figures as gong_figures
from staunlabor.domain.experiments.gradient_descent import figures as descent_figures
from staunlabor.domain.experiments.graham_ring import by_ratio as whitering_by_ratio
from staunlabor.domain.experiments.graham_ring import figures as whitering_figures
from staunlabor.domain.experiments.gravitational_chirp import figures as chirp_figures
from staunlabor.domain.experiments.gravitational_redshift import figures as fallinglight_figures
from staunlabor.domain.experiments.gravitropism import figures as upwardstem_figures
from staunlabor.domain.experiments.gravity_assist import figures as slingshot_figures
from staunlabor.domain.experiments.gravity_pendulum import figures as gravitypendulum_figures
from staunlabor.domain.experiments.gravity_tunnel import figures as gravitytunnel_figures
from staunlabor.domain.experiments.grease_photometer import figures as photometer_figures
from staunlabor.domain.experiments.green_flash import figures as greenflash_figures
from staunlabor.domain.experiments.greenhouse import figures as greenhouse_figures
from staunlabor.domain.experiments.ground_temperature import figures as cellar_figures
from staunlabor.domain.experiments.ground_temperature import left_after as cellar_left_after
from staunlabor.domain.experiments.grover_search import figures as grover_figures
from staunlabor.domain.experiments.guitar_frets import figures as frets_figures
from staunlabor.domain.experiments.guitar_frets import misses as frets_misses
from staunlabor.domain.experiments.guitar_frets import places_mm as frets_places_mm
from staunlabor.domain.experiments.guitar_pickup import figures as guitarpickup_figures
from staunlabor.domain.experiments.gyro_car import figures as gyrocar_figures
from staunlabor.domain.experiments.gyroscope import Release as GyroRelease
from staunlabor.domain.experiments.gyroscope import Wheel as GyroWheel
from staunlabor.domain.experiments.gyroscope import nutation_rad_s as gyro_nutation
from staunlabor.domain.experiments.gyroscope import precession_rad_s as gyro_precession
from staunlabor.domain.experiments.gyroscope import run as run_gyroscope
from staunlabor.domain.experiments.gyroscope import suitcase_torque_n_m as gyro_suitcase_torque
from staunlabor.domain.experiments.haber_equilibrium import figures as ammonia_figures
from staunlabor.domain.experiments.habitable_zone import figures as goldilocks_figures
from staunlabor.domain.experiments.hail_impact import figures as hailstone_figures
from staunlabor.domain.experiments.hall_effect import figures as hall_figures
from staunlabor.domain.experiments.hammer_throw import figures as hammerthrow_figures
from staunlabor.domain.experiments.hamming_code import cousins as hamming_cousins
from staunlabor.domain.experiments.hamming_code import figures as hamming_figures
from staunlabor.domain.experiments.hamming_code import send as hamming_send
from staunlabor.domain.experiments.hand_spinner import figures as spinner_figures
from staunlabor.domain.experiments.hanging_cable import figures as suspension_figures
from staunlabor.domain.experiments.happy_sad_ball import figures as deadball_figures
from staunlabor.domain.experiments.hard_disk import fetch as harddisk_fetch
from staunlabor.domain.experiments.hard_disk import figures as harddisk_figures
from staunlabor.domain.experiments.harmonic_timbre import figures as timbre_figures
from staunlabor.domain.experiments.harmonograph import Harmonograph, HarmonographPendulum, nearest_ratio
from staunlabor.domain.experiments.harmonograph import draw as harmonograph_draw
from staunlabor.domain.experiments.harmonograph import figures as harmonograph_figures
from staunlabor.domain.experiments.hash_chain import blocks_to_wait as blockchain_blocks_to_wait
from staunlabor.domain.experiments.hash_chain import catch_up as blockchain_catch_up
from staunlabor.domain.experiments.hash_chain import figures as blockchain_figures
from staunlabor.domain.experiments.hash_chain import stages as blockchain_stages
from staunlabor.domain.experiments.head_on_crash import figures as headon_figures
from staunlabor.domain.experiments.hearing_range import figures as hearingage_figures
from staunlabor.domain.experiments.heat_pack import figures as heatpack_figures
from staunlabor.domain.experiments.heat_pipe import figures as heatpipe_figures
from staunlabor.domain.experiments.heat_pump import figures as heatpump_figures
from staunlabor.domain.experiments.heavy_water import figures as heavywater_figures
from staunlabor.domain.experiments.helicopter_tail import figures as helicopter_figures
from staunlabor.domain.experiments.helicopter_tail import step as helicopter_step
from staunlabor.domain.experiments.helmholtz import figures as bottles_figures
from staunlabor.domain.experiments.henry_soda import figures as soda_figures
from staunlabor.domain.experiments.herd_immunity import hundred as herdimmunity_hundred
from staunlabor.domain.experiments.herd_immunity import outbreak as herdimmunity_outbreak
from staunlabor.domain.experiments.herd_immunity import reproduction as herdimmunity_reproduction
from staunlabor.domain.experiments.herd_immunity import tenths as herdimmunity_tenths
from staunlabor.domain.experiments.herd_immunity import threshold as herdimmunity_threshold
from staunlabor.domain.experiments.herd_immunity import town as herdimmunity_town
from staunlabor.domain.experiments.hermann_grid import eccentricity_path as hermann_eccentricity_path
from staunlabor.domain.experiments.hermann_grid import filtered as hermann_filtered
from staunlabor.domain.experiments.hermann_grid import picture as hermann_picture
from staunlabor.domain.experiments.hermann_grid import profile as hermann_profile
from staunlabor.domain.experiments.hibernation import figures as hibernate_figures
from staunlabor.domain.experiments.hibernation import moment as hibernate_moment
from staunlabor.domain.experiments.high_bar_giant import figures as giantswing_figures
from staunlabor.domain.experiments.hitch_friction import figures as knothold_figures
from staunlabor.domain.experiments.hollow_face import eye_points as mask_eye_points
from staunlabor.domain.experiments.hollow_face import gap_path_arcmin as mask_gap_path_arcmin
from staunlabor.domain.experiments.hollow_face import turn_path_deg as mask_turn_path_deg
from staunlabor.domain.experiments.hologram import figures as hologram_figures
from staunlabor.domain.experiments.homopolar_motor import figures as homopolar_figures
from staunlabor.domain.experiments.honeycomb_cells import figures as honeycomb_figures
from staunlabor.domain.experiments.horizon_refraction import figures as sunsetlate_figures
from staunlabor.domain.experiments.horn_loudspeaker import figures as megaphone_figures
from staunlabor.domain.experiments.horse_and_cart import figures as horsecart_figures
from staunlabor.domain.experiments.horse_and_cart import travel as horsecart_travel
from staunlabor.domain.experiments.hot_air_balloon import figures as balloon_figures
from staunlabor.domain.experiments.hotspot_track import best as hawaii_best
from staunlabor.domain.experiments.hotspot_track import figures as hawaii_figures
from staunlabor.domain.experiments.hotspot_track import line as hawaii_line
from staunlabor.domain.experiments.hotspot_track import oldest_ma as hawaii_oldest_ma
from staunlabor.domain.experiments.hotspot_track import satellite as hawaii_satellite
from staunlabor.domain.experiments.hotspot_track import summit_m as hawaii_summit_m
from staunlabor.domain.experiments.hourglass_weight import figures as hourglass_figures
from staunlabor.domain.experiments.house_of_cards import figures as cardhouse_figures
from staunlabor.domain.experiments.hover_flight import figures as hummingbird_figures
from staunlabor.domain.experiments.hundred_drawers import distribution as hundredprisoners_distribution
from staunlabor.domain.experiments.hundred_drawers import figures as hundredprisoners_figures
from staunlabor.domain.experiments.hundred_drawers import finders as hundredprisoners_finders
from staunlabor.domain.experiments.hundred_drawers import loops as hundredprisoners_loops
from staunlabor.domain.experiments.hundred_drawers import path as hundredprisoners_path
from staunlabor.domain.experiments.hundred_drawers import slips as hundredprisoners_slips
from staunlabor.domain.experiments.hundred_drawers import won as hundredprisoners_won
from staunlabor.domain.experiments.hurricane_eye import figures as hurricane_figures
from staunlabor.domain.experiments.hurricane_eye import way as hurricane_way
from staunlabor.domain.experiments.hybrid_image import figures as hybrid_figures
from staunlabor.domain.experiments.hydraulic_jump import figures as jump_figures
from staunlabor.domain.experiments.hydraulic_jump import push_m3_s2 as jump_push_m3_s2
from staunlabor.domain.experiments.hydraulic_jump import travel_s as jump_travel_s
from staunlabor.domain.experiments.hydraulic_ram import figures as ram_figures
from staunlabor.domain.experiments.hydrogen_lines import figures as balmer_figures
from staunlabor.domain.experiments.hydrogen_orbitals import figures as orbitals_figures
from staunlabor.domain.experiments.hydrogen_storage import compare as hydrogenstore_compare
from staunlabor.domain.experiments.hydrogen_storage import figures as hydrogenstore_figures
from staunlabor.domain.experiments.hypercube import cube as tesseract_cube
from staunlabor.domain.experiments.hypercube import figures as tesseract_figures
from staunlabor.domain.experiments.hypercube import shadow as tesseract_shadow
from staunlabor.domain.experiments.hyperfine_21cm import figures as hydrogenline_figures
from staunlabor.domain.experiments.ice_albedo import advance as snowball_advance
from staunlabor.domain.experiments.ice_albedo import balance_pct as snowball_balance_pct
from staunlabor.domain.experiments.ice_albedo import figures as snowball_figures
from staunlabor.domain.experiments.ice_cream import figures as icecream_figures
from staunlabor.domain.experiments.ice_halo import figures as halo_figures
from staunlabor.domain.experiments.ice_halo import glints as halo_glints
from staunlabor.domain.experiments.igloo_warmth import course as igloo_course
from staunlabor.domain.experiments.igloo_warmth import figures as igloo_figures
from staunlabor.domain.experiments.illusory_contours import bridge as illusorytriangle_bridge
from staunlabor.domain.experiments.illusory_contours import figures as illusorytriangle_figures
from staunlabor.domain.experiments.image_cosines import block_bits as pixels_block_bits
from staunlabor.domain.experiments.image_cosines import first_waves as pixels_first_waves
from staunlabor.domain.experiments.image_cosines import forward as pixels_forward
from staunlabor.domain.experiments.image_cosines import inverse as pixels_inverse
from staunlabor.domain.experiments.image_cosines import result as pixels_result
from staunlabor.domain.experiments.image_cosines import rounded as pixels_rounded
from staunlabor.domain.experiments.image_cosines import saved as pixels_saved
from staunlabor.domain.experiments.image_cosines import steps_at as pixels_steps_at
from staunlabor.domain.experiments.image_cosines import strengths_of as pixels_strengths_of
from staunlabor.domain.experiments.image_pictures import picture as pixels_picture
from staunlabor.domain.experiments.impact_rate import figures as impactodds_figures
from staunlabor.domain.experiments.impact_rate import history as impactodds_history
from staunlabor.domain.experiments.impact_rate import mean_years as impactodds_mean_years
from staunlabor.domain.experiments.impact_rate import size_for as impactodds_size_for
from staunlabor.domain.experiments.impossible_figure import figures as impossible_figures
from staunlabor.domain.experiments.index_matching import figures as cloak_figures
from staunlabor.domain.experiments.indigo_vat import figures as indigo_figures
from staunlabor.domain.experiments.indigo_vat import moment as indigo_moment
from staunlabor.domain.experiments.induction_cooker import figures as inductionhob_figures
from staunlabor.domain.experiments.inductor import flux_wb as inductor_flux_wb
from staunlabor.domain.experiments.inductor import total_t as inductor_total_t
from staunlabor.domain.experiments.inductrack_levitation import current_share as maglev_current_share
from staunlabor.domain.experiments.inductrack_levitation import figures as maglev_figures
from staunlabor.domain.experiments.inertial_scale import figures as weighinorbit_figures
from staunlabor.domain.experiments.ink_fractal import DLA_DIMENSION as INK_DLA_DIMENSION
from staunlabor.domain.experiments.ink_fractal import newest_places as ink_newest_places
from staunlabor.domain.experiments.ink_fractal import radius as ink_radius
from staunlabor.domain.experiments.ink_fractal import words as ink_words
from staunlabor.domain.experiments.interleaved_books import figures as phonebooks_figures
from staunlabor.domain.experiments.interleaved_books import ladder as phonebooks_ladder
from staunlabor.domain.experiments.interleaved_books import sheet_n as phonebooks_sheet_n
from staunlabor.domain.experiments.interleaved_songs import figures as splittune_figures
from staunlabor.domain.experiments.interleaved_songs import hz as splittune_hz
from staunlabor.domain.experiments.interleaved_songs import near_lines as splittune_near_lines
from staunlabor.domain.experiments.interleaved_songs import played as splittune_played
from staunlabor.domain.experiments.io_tides import figures as io_figures
from staunlabor.domain.experiments.io_tides import place as io_place
from staunlabor.domain.experiments.io_tides import tide as io_tide
from staunlabor.domain.experiments.iodine_clock import figures as iodineclock_figures
from staunlabor.domain.experiments.iodine_clock import moment as iodineclock_moment
from staunlabor.domain.experiments.ionic_wind import figures as ionwind_figures
from staunlabor.domain.experiments.iron_handwarmer import course as handwarmer_course
from staunlabor.domain.experiments.iron_handwarmer import figures as handwarmer_figures
from staunlabor.domain.experiments.iron_handwarmer import moment as handwarmer_moment
from staunlabor.domain.experiments.island_biogeography import begin as islands_begin
from staunlabor.domain.experiments.island_biogeography import figures as islands_figures
from staunlabor.domain.experiments.island_biogeography import live as islands_live
from staunlabor.domain.experiments.isotope_generator import figures as atommilk_figures
from staunlabor.domain.experiments.jet import axis_normal as jet_axis_normal
from staunlabor.domain.experiments.jet import axis_y as jet_axis_y
from staunlabor.domain.experiments.jet_deflection import figures as polarwater_figures
from staunlabor.domain.experiments.jet_reaction import figures as jetengine_figures
from staunlabor.domain.experiments.jump_force import figures as forceplate_figures
from staunlabor.domain.experiments.jump_on_roundabout import figures as roundabout_figures
from staunlabor.domain.experiments.just_noticeable import figures as weber_figures
from staunlabor.domain.experiments.kaleidoscope import extremes as kaleidoscope_extremes
from staunlabor.domain.experiments.kaleidoscope import whole_parts as kaleidoscope_whole_parts
from staunlabor.domain.experiments.kapitza import effective_potential as kapitza_effective_potential
from staunlabor.domain.experiments.kapitza import floquet_rate_top as kapitza_floquet_rate_top
from staunlabor.domain.experiments.kapitza import multipliers as kapitza_multipliers
from staunlabor.domain.experiments.kapitza import slow_rate_bottom as kapitza_slow_rate_bottom
from staunlabor.domain.experiments.kapitza import slow_rate_top as kapitza_slow_rate_top
from staunlabor.domain.experiments.kelvin import drops_power_w as kelvin_drops_power_w
from staunlabor.domain.experiments.kelvin import to_spark_s as kelvin_to_spark_s
from staunlabor.domain.experiments.kelvin_wake import figures as shipwake_figures
from staunlabor.domain.experiments.kepler_areas import figures as areas_figures
from staunlabor.domain.experiments.kepler_telescope import figures as telescope_figures
from staunlabor.domain.experiments.kettledrum import figures as timpani_figures
from staunlabor.domain.experiments.key_exchange import cycle as keys_cycle
from staunlabor.domain.experiments.key_exchange import duel as keys_duel
from staunlabor.domain.experiments.key_exchange import figures as keys_figures
from staunlabor.domain.experiments.key_exchange import work as keys_work
from staunlabor.domain.experiments.kite_equilibrium import figures as kitefly_figures
from staunlabor.domain.experiments.knot_friction import figures as knots_figures
from staunlabor.domain.experiments.knuckle_crack import figures as knuckle_figures
from staunlabor.domain.experiments.koch_snowflake import figures as kochisland_figures
from staunlabor.domain.experiments.koch_snowflake import plant as kochisland_plant
from staunlabor.domain.experiments.koch_snowflake import side as kochisland_side
from staunlabor.domain.experiments.lagrange_points import figures as lagrange_figures
from staunlabor.domain.experiments.laplace_resonance import figures as moonresonance_figures
from staunlabor.domain.experiments.laplace_resonance import run as moonresonance_run
from staunlabor.domain.experiments.laplace_resonance import sky as moonresonance_sky
from staunlabor.domain.experiments.lapse_rate import figures as mountain_figures
from staunlabor.domain.experiments.lapse_rate import parcel_at as mountain_parcel_at
from staunlabor.domain.experiments.laser_conics import at_spot as conics_at_spot
from staunlabor.domain.experiments.laser_conics import figures as conics_figures
from staunlabor.domain.experiments.laser_cooling import figures as lasercooling_figures
from staunlabor.domain.experiments.laser_threshold import figures as laser_figures
from staunlabor.domain.experiments.lasso import drift_m_s as lasso_drift_m_s
from staunlabor.domain.experiments.lava_lamp import figures as lavalamp_figures
from staunlabor.domain.experiments.layer_printing import figures as layerprint_figures
from staunlabor.domain.experiments.layer_printing import rims as layerprint_rims
from staunlabor.domain.experiments.lean_angle import figures as leanoff_figures
from staunlabor.domain.experiments.leaning_tower import figures as pisa_figures
from staunlabor.domain.experiments.leap_year import drift_days as leapyear_drift_days
from staunlabor.domain.experiments.leap_year import figures as leapyear_figures
from staunlabor.domain.experiments.learning_bandit import figures as bandit_figures
from staunlabor.domain.experiments.led_light import figures as led_figures
from staunlabor.domain.experiments.leidenfrost import figures as leidenfrost_figures
from staunlabor.domain.experiments.lemon_ink import browning as invisibleink_browning
from staunlabor.domain.experiments.lemon_ink import colour as invisibleink_colour
from staunlabor.domain.experiments.lemon_ink import figures as invisibleink_figures
from staunlabor.domain.experiments.letter_babble import babble as babble_text
from staunlabor.domain.experiments.letter_babble import copied as babble_copied
from staunlabor.domain.experiments.letter_babble import followers as babble_followers
from staunlabor.domain.experiments.letter_babble import known_share as babble_known_share
from staunlabor.domain.experiments.letter_babble import spread as babble_spread
from staunlabor.domain.experiments.lever_arm_muscle import figures as forearm_figures
from staunlabor.domain.experiments.lever_classes import figures as levers_figures
from staunlabor.domain.experiments.levitation import Base as LevitationBase
from staunlabor.domain.experiments.levitation import Top as LevitationTop
from staunlabor.domain.experiments.levitation import hover as levitation_hover
from staunlabor.domain.experiments.lifetime_heartbeats import figures as billionbeats_figures
from staunlabor.domain.experiments.lifetime_heartbeats import herd as billionbeats_herd
from staunlabor.domain.experiments.lifetime_heartbeats import law as billionbeats_law
from staunlabor.domain.experiments.lifting_magnet import figures as electromagnet_figures
from staunlabor.domain.experiments.light_bending import figures as lensing_figures
from staunlabor.domain.experiments.light_pressure import figures as lightsail_figures
from staunlabor.domain.experiments.lightning_protection import figures as lightning_figures
from staunlabor.domain.experiments.lights_out import alone as lights_alone
from staunlabor.domain.experiments.lights_out import figures as lights_figures
from staunlabor.domain.experiments.lights_out import solve as lights_solve
from staunlabor.domain.experiments.liquid_nitrogen import course as liquidnitrogen_course
from staunlabor.domain.experiments.liquid_nitrogen import figures as liquidnitrogen_figures
from staunlabor.domain.experiments.liquid_rope import curve as honeycoil_curve
from staunlabor.domain.experiments.liquid_rope import figures as honeycoil_figures
from staunlabor.domain.experiments.liquid_rope import hanging as honeycoil_hanging
from staunlabor.domain.experiments.lithium_cell import figures as lithium_figures
from staunlabor.domain.experiments.lockstitch import figures as sewing_figures
from staunlabor.domain.experiments.logistic_growth import figures as yeast_figures
from staunlabor.domain.experiments.logistic_growth import per_unit as yeast_per_unit
from staunlabor.domain.experiments.long_jump_angle import figures as longjump_figures
from staunlabor.domain.experiments.loop_the_loop import figures as loop_figures
from staunlabor.domain.experiments.lottery_odds import advance as lottery_advance
from staunlabor.domain.experiments.lottery_odds import figures as lottery_figures
from staunlabor.domain.experiments.loudspeaker_coil import figures as loudspeaker_figures
from staunlabor.domain.experiments.luminous_efficacy import figures as lumens_figures
from staunlabor.domain.experiments.lunar_laser_ranging import figures as moonmirror_figures
from staunlabor.domain.experiments.lunar_laser_ranging import tally as moonmirror_tally
from staunlabor.domain.experiments.lunar_recession import figures as moonbrake_figures
from staunlabor.domain.experiments.mach_bands import figures as machbands_figures
from staunlabor.domain.experiments.mach_cone import figures as boom_figures
from staunlabor.domain.experiments.mach_zehnder import figures as twoways_figures
from staunlabor.domain.experiments.magdeburg import figures as magdeburg_figures
from staunlabor.domain.experiments.magnetic_resonance import figures as mri_figures
from staunlabor.domain.experiments.magnetic_track import figures as curvedtrack_figures
from staunlabor.domain.experiments.major_axis import figures as explorer_figures
from staunlabor.domain.experiments.mandelbrot_set import figures as mandelbrot_figures
from staunlabor.domain.experiments.mandelbrot_set import julia as mandelbrot_julia
from staunlabor.domain.experiments.mandelbrot_set import orbit as mandelbrot_orbit
from staunlabor.domain.experiments.mandelbrot_set import picture as mandelbrot_picture
from staunlabor.domain.experiments.map_colouring import atlas as fourcolours_atlas
from staunlabor.domain.experiments.map_colouring import clashes as fourcolours_clashes
from staunlabor.domain.experiments.map_colouring import fewest as fourcolours_fewest
from staunlabor.domain.experiments.map_colouring import listed_order as fourcolours_listed
from staunlabor.domain.experiments.map_colouring import paint_in_order as fourcolours_paint
from staunlabor.domain.experiments.map_colouring import painted_before as fourcolours_before
from staunlabor.domain.experiments.map_colouring import search as fourcolours_search
from staunlabor.domain.experiments.map_colouring import unlucky_order as fourcolours_unlucky
from staunlabor.domain.experiments.map_colouring import ways as fourcolours_ways
from staunlabor.domain.experiments.map_projection import figures as worldmap_figures
from staunlabor.domain.experiments.maple_seed import along as mapleseed_along
from staunlabor.domain.experiments.maple_seed import figures as mapleseed_figures
from staunlabor.domain.experiments.maple_seed import flat_at as mapleseed_flat_at
from staunlabor.domain.experiments.maple_seed import spinning_at as mapleseed_spinning_at
from staunlabor.domain.experiments.mars_time import figures as marsday_figures
from staunlabor.domain.experiments.mars_transfer import figures as mars_figures
from staunlabor.domain.experiments.masonry_dome import figures as dome_figures
from staunlabor.domain.experiments.masonry_dome import forces as dome_forces
from staunlabor.domain.experiments.mass_law import figures as heavywall_figures
from staunlabor.domain.experiments.mass_spectrometer import figures as massspec_figures
from staunlabor.domain.experiments.match_ignition import figures as matchstick_figures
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
from staunlabor.domain.experiments.melody_gap import choices as missingpiece_choices
from staunlabor.domain.experiments.melody_gap import figures as missingpiece_figures
from staunlabor.domain.experiments.memory_span import figures as sevendigits_figures
from staunlabor.domain.experiments.mendel_peas import chances as peas_chances
from staunlabor.domain.experiments.mendel_peas import children as peas_children
from staunlabor.domain.experiments.mendel_peas import crop as peas_crop
from staunlabor.domain.experiments.mendel_peas import figures as peas_figures
from staunlabor.domain.experiments.mendel_peas import scatter as peas_scatter
from staunlabor.domain.experiments.mendel_peas import unseen as peas_unseen
from staunlabor.domain.experiments.mental_rotation import faces as mentalrotation_faces
from staunlabor.domain.experiments.mental_rotation import figures as mentalrotation_figures
from staunlabor.domain.experiments.mental_rotation import fit as mentalrotation_fit
from staunlabor.domain.experiments.mental_rotation import session as mentalrotation_session
from staunlabor.domain.experiments.mental_rotation import turned_back as mentalrotation_turned_back
from staunlabor.domain.experiments.mercury_perihelion import extra_pulls as perihelion_pulls
from staunlabor.domain.experiments.mercury_perihelion import figures as perihelion_figures
from staunlabor.domain.experiments.mercury_perihelion import place as perihelion_place
from staunlabor.domain.experiments.meteor_entry import figures as meteor_figures
from staunlabor.domain.experiments.metronomes import Metronomes
from staunlabor.domain.experiments.metronomes import Start as MetronomeStart
from staunlabor.domain.experiments.metronomes import in_step_s as metronomes_in_step_s
from staunlabor.domain.experiments.metronomes import run as run_metronomes
from staunlabor.domain.experiments.microwave_oven import figures as microwave_figures
from staunlabor.domain.experiments.middle_ear import figures as earbones_figures
from staunlabor.domain.experiments.milankovitch_cycles import figures as iceage_figures
from staunlabor.domain.experiments.mirror_molecules import figures as mirrormolecule_figures
from staunlabor.domain.experiments.mirror_molecules import tally as mirrormolecule_tally
from staunlabor.domain.experiments.mirror_reversal import figures as mirrorswap_figures
from staunlabor.domain.experiments.miura_fold import figures as origami_figures
from staunlabor.domain.experiments.mobile_balance import figures as mobile_figures
from staunlabor.domain.experiments.moire import dark_bands_m as moire_dark_bands_m
from staunlabor.domain.experiments.molecular_speeds import figures as gasspeeds_figures
from staunlabor.domain.experiments.monte_carlo_tree import endless as randomplayer_endless
from staunlabor.domain.experiments.monte_carlo_tree import playout as randomplayer_playout
from staunlabor.domain.experiments.monte_carlo_tree import search as randomplayer_search
from staunlabor.domain.experiments.monty_hall import game as doors_game
from staunlabor.domain.experiments.monty_hall import standard_error as doors_standard_error
from staunlabor.domain.experiments.moon_brightness import figures as halfmoon_figures
from staunlabor.domain.experiments.moon_illusion import figures as moonillusion_figures
from staunlabor.domain.experiments.moon_illusion import mean_pct as moonillusion_mean_pct
from staunlabor.domain.experiments.moon_libration import figures as libration_figures
from staunlabor.domain.experiments.moon_phases import figures as phases_figures
from staunlabor.domain.experiments.moon_walk import energies_j_kg as moon_energies_j_kg
from staunlabor.domain.experiments.moon_walk import leg_push as moon_leg_push
from staunlabor.domain.experiments.moon_walk import stride as moon_stride
from staunlabor.domain.experiments.moseley_law import drift as moseley_drift
from staunlabor.domain.experiments.moseley_law import figures as moseley_figures
from staunlabor.domain.experiments.moseley_law import strides as moseley_strides
from staunlabor.domain.experiments.mountain_height_limit import figures as highestmountain_figures
from staunlabor.domain.experiments.motion_aftereffect import figures as waterfall_figures
from staunlabor.domain.experiments.motion_blind import figures as vanishingdots_figures
from staunlabor.domain.experiments.motion_blind import minute as vanishingdots_minute
from staunlabor.domain.experiments.motion_blind import read as vanishingdots_read
from staunlabor.domain.experiments.motion_blind import study as vanishingdots_study
from staunlabor.domain.experiments.motion_blind import together as vanishingdots_together
from staunlabor.domain.experiments.motion_silencing import factor as motionsilence_factor
from staunlabor.domain.experiments.motion_silencing import figures as motionsilence_figures
from staunlabor.domain.experiments.motion_silencing import passages as motionsilence_passages
from staunlabor.domain.experiments.motion_silencing import starts as motionsilence_starts
from staunlabor.domain.experiments.motor_back_emf import figures as stallcurrent_figures
from staunlabor.domain.experiments.motor_back_emf import outlook as stallcurrent_outlook
from staunlabor.domain.experiments.motor_back_emf import run as stallcurrent_run
from staunlabor.domain.experiments.motorbike_lean import figures as countersteer_figures
from staunlabor.domain.experiments.motorbike_wheelie import figures as wheelie_figures
from staunlabor.domain.experiments.moving_sofa import figures as sofa_figures
from staunlabor.domain.experiments.moving_sofa import outline as sofa_outline
from staunlabor.domain.experiments.moving_sofa import pose as sofa_pose
from staunlabor.domain.experiments.mozart_dice import hz as mozart_hz
from staunlabor.domain.experiments.mozart_dice import naive as mozart_naive
from staunlabor.domain.experiments.mozart_dice import notes as mozart_notes
from staunlabor.domain.experiments.mozart_dice import performance as mozart_performance
from staunlabor.domain.experiments.mozart_dice import waltz as mozart_waltz
from staunlabor.domain.experiments.mozart_dice import waltz_chance as mozart_waltz_chance
from staunlabor.domain.experiments.mpemba_effect import figures as mpemba_figures
from staunlabor.domain.experiments.mpemba_effect import sweep as mpemba_sweep
from staunlabor.domain.experiments.muscle_force import figures as muscle_figures
from staunlabor.domain.experiments.musical_tuning import figures as temperament_figures
from staunlabor.domain.experiments.musical_tuning import voices_hz as temperament_voices_hz
from staunlabor.domain.experiments.natural_indicator import figures as cabbage_figures
from staunlabor.domain.experiments.natural_trumpet import figures as trumpet_figures
from staunlabor.domain.experiments.natural_trumpet import play as trumpet_play
from staunlabor.domain.experiments.nearest_taste import guess as recommender_guess
from staunlabor.domain.experiments.nearest_taste import town as recommender_town
from staunlabor.domain.experiments.neptune_discovery import figures as neptune_figures
from staunlabor.domain.experiments.neptune_discovery import reading as neptune_reading
from staunlabor.domain.experiments.neptune_discovery import search as neptune_search
from staunlabor.domain.experiments.neptune_discovery import valley as neptune_valley
from staunlabor.domain.experiments.nerve_impulse import figures as nerve_figures
from staunlabor.domain.experiments.nerve_impulse import profile_at as nerve_profile_at
from staunlabor.domain.experiments.neutrino_detector import figures as neutrino_figures
from staunlabor.domain.experiments.neutron_moderation import figures as neutronbrake_figures
from staunlabor.domain.experiments.neutron_star_matter import figures as neutronstar_figures
from staunlabor.domain.experiments.newton_cannon import angular_momentum_per_kg as orbit_angular_momentum_per_kg
from staunlabor.domain.experiments.newton_cannon import grazing_speed_m_s as orbit_grazing_speed_m_s
from staunlabor.domain.experiments.newton_rings import figures as rings_figures
from staunlabor.domain.experiments.noise_cancelling import figures as silence_figures
from staunlabor.domain.experiments.nylon_drawing import figures as nylonrope_figures
from staunlabor.domain.experiments.oberth_effect import at as oberth_at
from staunlabor.domain.experiments.oberth_effect import figures as oberth_figures
from staunlabor.domain.experiments.object_tracking import figures as trackballs_figures
from staunlabor.domain.experiments.oblique_collision import figures as rightangle_figures
from staunlabor.domain.experiments.ocean_salt import figures as seasalt_figures
from staunlabor.domain.experiments.odour_threshold import figures as faintsmell_figures
from staunlabor.domain.experiments.odour_threshold import rungs as faintsmell_rungs
from staunlabor.domain.experiments.oil_drop import figures as millikan_figures
from staunlabor.domain.experiments.oil_monolayer import figures as oilfilm_figures
from staunlabor.domain.experiments.olbers_paradox import figures as nightdark_figures
from staunlabor.domain.experiments.oloid import edges as oloid_edges
from staunlabor.domain.experiments.oloid import placed as oloid_placed
from staunlabor.domain.experiments.oloid import segment as oloid_segment
from staunlabor.domain.experiments.open_fridge import figures as fridgeopen_figures
from staunlabor.domain.experiments.open_fridge import temperature as fridgeopen_temperature
from staunlabor.domain.experiments.optical_rotation import figures as sugarlight_figures
from staunlabor.domain.experiments.optical_rotation import sugar_g_per_100ml as sugarlight_sugar_g_per_100ml
from staunlabor.domain.experiments.orbital_rendezvous import figures as docking_figures
from staunlabor.domain.experiments.orbital_rendezvous import fly as docking_fly
from staunlabor.domain.experiments.orbital_rendezvous import meets_s as docking_meets_s
from staunlabor.domain.experiments.organ_pipes import cents as pipes_cents
from staunlabor.domain.experiments.organ_pipes import motion_share as pipes_motion_share
from staunlabor.domain.experiments.organ_pipes import normal_diameter_m as pipes_normal_diameter_m
from staunlabor.domain.experiments.organ_pipes import pressure_share as pipes_pressure_share
from staunlabor.domain.experiments.osmotic_pressure import figures as osmosis_figures
from staunlabor.domain.experiments.otto_cycle import figures as engine_figures
from staunlabor.domain.experiments.overhang import BLOCK_HEIGHT_M, BLOCK_LENGTH_M, EXHIBIT_BLOCKS
from staunlabor.domain.experiments.overhang import blocks_for as blocks_for_reach
from staunlabor.domain.experiments.overhang import even as even_stack
from staunlabor.domain.experiments.overhang import harmonic as harmonic_stack
from staunlabor.domain.experiments.overhang import holds as stack_holds
from staunlabor.domain.experiments.overhang import layers as stack_layers
from staunlabor.domain.experiments.overhang import overhang as stack_overhang
from staunlabor.domain.experiments.overtone_singing import figures as overtone_figures
from staunlabor.domain.experiments.oxygen_binding import figures as oxygen_figures
from staunlabor.domain.experiments.oxygen_binding import severinghaus as oxygen_standard
from staunlabor.domain.experiments.ozone_cycle import figures as ozone_figures
from staunlabor.domain.experiments.ozone_cycle import step as ozone_step
from staunlabor.domain.experiments.ozone_smog import figures as smog_figures
from staunlabor.domain.experiments.page_rank import begin as surfer_begin
from staunlabor.domain.experiments.page_rank import figures as surfer_figures
from staunlabor.domain.experiments.page_rank import rounds as surfer_rounds
from staunlabor.domain.experiments.page_rank import shares as surfer_shares
from staunlabor.domain.experiments.page_rank import surf as surfer_surf
from staunlabor.domain.experiments.page_rank import toggle as surfer_toggle
from staunlabor.domain.experiments.page_rank import web as surfer_web
from staunlabor.domain.experiments.pair_production import figures as pairmaking_figures
from staunlabor.domain.experiments.paper_chromatography import figures as chromatography_figures
from staunlabor.domain.experiments.parabola import Vessel, dry_rate, height_at, spill_rate, spin_up_time_s, surface
from staunlabor.domain.experiments.parabola import spin as water_spin
from staunlabor.domain.experiments.parachute_jump import fall as parachute_fall
from staunlabor.domain.experiments.parachute_jump import steady_m_s as parachute_steady_m_s
from staunlabor.domain.experiments.parrondo import figures as parrondo_figures
from staunlabor.domain.experiments.particle_bump import figures as databump_figures
from staunlabor.domain.experiments.paschen import figures as spark_figures
from staunlabor.domain.experiments.paschen import paschen_1889 as spark_paschen_1889
from staunlabor.domain.experiments.paschen import pumped_pa as spark_pumped_pa
from staunlabor.domain.experiments.password_entropy import figures as password_figures
from staunlabor.domain.experiments.paul_trap import edge_q as iontrap_edge_q
from staunlabor.domain.experiments.paul_trap import figures as iontrap_figures
from staunlabor.domain.experiments.pedal_generator import figures as pedal_figures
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
from staunlabor.domain.experiments.peltier_cooler import figures as peltier_figures
from staunlabor.domain.experiments.peltier_cooler import plates as peltier_plates
from staunlabor.domain.experiments.peltier_cooler import prices as peltier_prices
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
from staunlabor.domain.experiments.penguin_huddle import figures as penguin_figures
from staunlabor.domain.experiments.penney_game import answer as threeflips_answer
from staunlabor.domain.experiments.penney_game import duel as threeflips_duel
from staunlabor.domain.experiments.penney_game import leading as threeflips_leading
from staunlabor.domain.experiments.penney_game import match as threeflips_match
from staunlabor.domain.experiments.penney_game import tosses as threeflips_tosses
from staunlabor.domain.experiments.penrose import figures as penrose_figures
from staunlabor.domain.experiments.penrose import substitution as penrose_substitution
from staunlabor.domain.experiments.penrose import vertices as penrose_vertices
from staunlabor.domain.experiments.peppered_moth import figures as moth_figures
from staunlabor.domain.experiments.peppered_moth import genes_of as moth_genes_of
from staunlabor.domain.experiments.peppered_moth import hidden as moth_hidden
from staunlabor.domain.experiments.peppered_moth import next_year as moth_next_year
from staunlabor.domain.experiments.peppered_moth import pale_floor as moth_pale_floor
from staunlabor.domain.experiments.peppered_moth import race as moth_race
from staunlabor.domain.experiments.peppered_moth import run as moth_run
from staunlabor.domain.experiments.peppered_moth import seen as moth_seen
from staunlabor.domain.experiments.perceptron import board as perceptron_board
from staunlabor.domain.experiments.perceptron import curve as perceptron_curve
from staunlabor.domain.experiments.perceptron import done as perceptron_done
from staunlabor.domain.experiments.perceptron import fresh as perceptron_fresh
from staunlabor.domain.experiments.perceptron import go_on as perceptron_go_on
from staunlabor.domain.experiments.perceptron import joined as perceptron_joined
from staunlabor.domain.experiments.perceptron import layered as perceptron_layered
from staunlabor.domain.experiments.perceptron import lengths as perceptron_lengths
from staunlabor.domain.experiments.perceptron import margin as perceptron_margin
from staunlabor.domain.experiments.perceptron import most as perceptron_most
from staunlabor.domain.experiments.perceptron import order as perceptron_order
from staunlabor.domain.experiments.perceptron import own as perceptron_own
from staunlabor.domain.experiments.perceptron import reach as perceptron_reach
from staunlabor.domain.experiments.perceptron import right_on as perceptron_right_on
from staunlabor.domain.experiments.perceptron import shown as perceptron_shown
from staunlabor.domain.experiments.percussion_centre import figures as sweetspot_figures
from staunlabor.domain.experiments.periodical_cicadas import figures as cicadas_figures
from staunlabor.domain.experiments.periodical_cicadas import lineup as cicadas_lineup
from staunlabor.domain.experiments.peripheral_drift import figures as driftillusion_figures
from staunlabor.domain.experiments.peripheral_vision import figures as fovea_figures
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
from staunlabor.domain.experiments.phantom_jam import calm_cars as jam_calm_cars
from staunlabor.domain.experiments.phantom_jam import calm_speed_kmh as jam_calm_speed_kmh
from staunlabor.domain.experiments.phantom_jam import exact_per_hour as jam_exact_per_hour
from staunlabor.domain.experiments.phantom_jam import flow_curve as jam_flow_curve
from staunlabor.domain.experiments.phantom_jam import jam_kmh as jam_backwards_kmh
from staunlabor.domain.experiments.phantom_jam import long_run as jam_long_run
from staunlabor.domain.experiments.phantom_jam import start as jam_start
from staunlabor.domain.experiments.phantom_jam import step as jam_step
from staunlabor.domain.experiments.phase_dimmer import figures as dimmer_figures
from staunlabor.domain.experiments.phonon_gap import figures as silentchain_figures
from staunlabor.domain.experiments.photochromic_lens import figures as photochrom_figures
from staunlabor.domain.experiments.photoelectric import figures as photoeffect_figures
from staunlabor.domain.experiments.photoelectric import leaves_with_ev as photoeffect_leaves_with_ev
from staunlabor.domain.experiments.photoelectric import millikan_v as photoeffect_millikan_v
from staunlabor.domain.experiments.photosynthesis_light import figures as leaf_figures
from staunlabor.domain.experiments.phyllotaxis import apart as sunflower_apart
from staunlabor.domain.experiments.phyllotaxis import figures as sunflower_figures
from staunlabor.domain.experiments.phyllotaxis import nearest as sunflower_nearest
from staunlabor.domain.experiments.phyllotaxis import settle as sunflower_settle
from staunlabor.domain.experiments.pi_blocks import digits_hits as blocks_digits_hits
from staunlabor.domain.experiments.pi_blocks import doubles_hits as blocks_doubles_hits
from staunlabor.domain.experiments.pi_blocks import figures as blocks_figures
from staunlabor.domain.experiments.pi_digits import dates_found as pi_dates_found
from staunlabor.domain.experiments.picture_gaze import figures as followinggaze_figures
from staunlabor.domain.experiments.piezo_igniter import across_v as piezolighter_across_v
from staunlabor.domain.experiments.piezo_igniter import figures as piezolighter_figures
from staunlabor.domain.experiments.pin_tumbler import by_pins as lock_by_pins
from staunlabor.domain.experiments.pin_tumbler import figures as lock_figures
from staunlabor.domain.experiments.pitch_detection import figures as pitchfinder_figures
from staunlabor.domain.experiments.pitch_detection import tally as pitchfinder_tally
from staunlabor.domain.experiments.pitch_time import figures as speedyvoice_figures
from staunlabor.domain.experiments.planetary_gear import figures as planetary_figures
from staunlabor.domain.experiments.plate_spinning import figures as spinningplate_figures
from staunlabor.domain.experiments.plateau_rayleigh import figures as tapbeads_figures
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
from staunlabor.domain.experiments.plumb_line_mountain import figures as plumbline_figures
from staunlabor.domain.experiments.poggendorff import figures as brokenline_figures
from staunlabor.domain.experiments.poll_margin import gather as polling_gather
from staunlabor.domain.experiments.poll_margin import margin as polling_margin
from staunlabor.domain.experiments.poll_margin import outlook as polling_outlook
from staunlabor.domain.experiments.poll_margin import poll as polling_poll
from staunlabor.domain.experiments.ponzo_corridor import figures as corridor_figures
from staunlabor.domain.experiments.positive_test import crowd as bayestest_crowd
from staunlabor.domain.experiments.positive_test import figures as bayestest_figures
from staunlabor.domain.experiments.positron_tomography import figures as positron_figures
from staunlabor.domain.experiments.postglacial_rebound import figures as risingland_figures
from staunlabor.domain.experiments.precedence_effect import figures as precedence_figures
from staunlabor.domain.experiments.predator_prey import figures as predator_figures
from staunlabor.domain.experiments.prime_sieve import count_primes as primes_counted
from staunlabor.domain.experiments.prime_sieve import digits_of_mersenne as primes_digits
from staunlabor.domain.experiments.prime_sieve import log_integral as primes_integral
from staunlabor.domain.experiments.prime_sieve import missing as primes_missing
from staunlabor.domain.experiments.prime_sieve import sieve as primes_sieve
from staunlabor.domain.experiments.prime_sieve import simple_estimate as primes_estimate
from staunlabor.domain.experiments.prince_rupert import figures as glasstear_figures
from staunlabor.domain.experiments.prism_dispersion import figures as newtonprism_figures
from staunlabor.domain.experiments.prism_goggles import figures as goggles_figures
from staunlabor.domain.experiments.propeller_disc import figures as propeller_figures
from staunlabor.domain.experiments.protein_folding import figures as folding_figures
from staunlabor.domain.experiments.public_key import contest as padlock_contest
from staunlabor.domain.experiments.public_key import figures as padlock_figures
from staunlabor.domain.experiments.public_key import long_lock as padlock_long_lock
from staunlabor.domain.experiments.public_key import round_trip as padlock_round_trip
from staunlabor.domain.experiments.pulled_reel import figures as yoyo_figures
from staunlabor.domain.experiments.pulse_oximetry import figures as oximeter_figures
from staunlabor.domain.experiments.pumped_pendulum import figures as pumping_figures
from staunlabor.domain.experiments.pumped_storage import figures as reservoir_figures
from staunlabor.domain.experiments.pupil import figures as pupil_figures
from staunlabor.domain.experiments.pupil import fit as pupil_fit
from staunlabor.domain.experiments.quadcopter import craft as drone_craft
from staunlabor.domain.experiments.quadcopter import outcome as drone_outcome
from staunlabor.domain.experiments.quadcopter import run as drone_run
from staunlabor.domain.experiments.quake_isolation import figures as baseisolation_figures
from staunlabor.domain.experiments.quantum_bomb import course as bombtest_course
from staunlabor.domain.experiments.quantum_bomb import fates as bombtest_fates
from staunlabor.domain.experiments.quantum_bomb import figures as bombtest_figures
from staunlabor.domain.experiments.quantum_dots import figures as quantumdot_figures
from staunlabor.domain.experiments.quantum_key import figures as photonkey_figures
from staunlabor.domain.experiments.quantum_random import figures as quantumdice_figures
from staunlabor.domain.experiments.quantum_random import mirror as quantumdice_mirror
from staunlabor.domain.experiments.quantum_random import watch as quantumdice_watch
from staunlabor.domain.experiments.quantum_teleportation import attempt as teleportation_attempt
from staunlabor.domain.experiments.quantum_teleportation import figures as teleportation_figures
from staunlabor.domain.experiments.quantum_teleportation import measured_fidelity as teleportation_measured_fidelity
from staunlabor.domain.experiments.quantum_teleportation import tally as teleportation_tally
from staunlabor.domain.experiments.quantum_tunnel import figures as tunnel_figures
from staunlabor.domain.experiments.quantum_zeno import figures as quantumzeno_figures
from staunlabor.domain.experiments.quantum_zeno import found as quantumzeno_found
from staunlabor.domain.experiments.quantum_zeno import moment as quantumzeno_moment
from staunlabor.domain.experiments.quark_masses import figures as protonmass_figures
from staunlabor.domain.experiments.quartz_watch import figures as quartz_figures
from staunlabor.domain.experiments.quicksand_buoyancy import figures as quicksand_figures
from staunlabor.domain.experiments.race import CurveKind, Race, RaceBall, cycloid_through
from staunlabor.domain.experiments.race import entries as race_entries
from staunlabor.domain.experiments.race import race as run_race
from staunlabor.domain.experiments.race import settle as settle_race
from staunlabor.domain.experiments.race import valley as race_valley
from staunlabor.domain.experiments.racket_flip import energy_drift as racket_energy_drift
from staunlabor.domain.experiments.racket_flip import figures as racket_figures
from staunlabor.domain.experiments.racket_flip import polhode as racket_polhode
from staunlabor.domain.experiments.racket_flip import rotate as racket_rotate
from staunlabor.domain.experiments.radial_velocity import figures as wobble_figures
from staunlabor.domain.experiments.radiation_shield import figures as shielding_figures
from staunlabor.domain.experiments.radioisotope_battery import figures as nuclearbattery_figures
from staunlabor.domain.experiments.rail_expansion import figures as longrail_figures
from staunlabor.domain.experiments.railway_wheelset import figures as railwheel_figures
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
from staunlabor.domain.experiments.raindrop_fall import figures as raindrop_figures
from staunlabor.domain.experiments.random_walk import expected_visits as wander_expected_visits
from staunlabor.domain.experiments.random_walk import home_by as wander_home_by
from staunlabor.domain.experiments.rattleback import contact_m as rattleback_contact_m
from staunlabor.domain.experiments.rattleback import figures as rattleback_figures
from staunlabor.domain.experiments.rattleback import gh_reversal_s as rattleback_gh_reversal_s
from staunlabor.domain.experiments.rattleback import gh_spin_rad_s as rattleback_gh_spin_rad_s
from staunlabor.domain.experiments.rattleback import gh_turns as rattleback_gh_turns
from staunlabor.domain.experiments.rattleback import run as rattleback_run
from staunlabor.domain.experiments.rattleback import tapped as rattleback_tapped
from staunlabor.domain.experiments.reaction import blue_share as reaction_blue_share
from staunlabor.domain.experiments.reaction import layer_poke as reaction_layer_poke
from staunlabor.domain.experiments.reaction import layer_start as reaction_layer_start
from staunlabor.domain.experiments.reaction import layer_step as reaction_layer_step
from staunlabor.domain.experiments.reaction import layer_wipe as reaction_layer_wipe
from staunlabor.domain.experiments.reaction_wheel import figures as reactionwheel_figures
from staunlabor.domain.experiments.redox_browning import figures as browning_figures
from staunlabor.domain.experiments.reed_clarinet import figures as clarinet_figures
from staunlabor.domain.experiments.regelation import figures as wire_figures
from staunlabor.domain.experiments.regenerative_braking import figures as recuperation_figures
from staunlabor.domain.experiments.regenerative_braking import stop_share as recuperation_stop_share
from staunlabor.domain.experiments.relaxation_ticker import figures as ticking_figures
from staunlabor.domain.experiments.representational_momentum import answers as overshootdot_answers
from staunlabor.domain.experiments.representational_momentum import figures as overshootdot_figures
from staunlabor.domain.experiments.representational_momentum import laboratory as overshootdot_laboratory
from staunlabor.domain.experiments.representational_momentum import plan as overshootdot_plan
from staunlabor.domain.experiments.representational_momentum import shift_pct as overshootdot_shift_pct
from staunlabor.domain.experiments.representational_momentum import tally as overshootdot_tally
from staunlabor.domain.experiments.representational_momentum import way_ms as overshootdot_way_ms
from staunlabor.domain.experiments.resistor_ladder import figures as numbersound_figures
from staunlabor.domain.experiments.resonance import Rack as ResonanceRack
from staunlabor.domain.experiments.resonance import natural_hz as rod_hz
from staunlabor.domain.experiments.resonance import run as run_resonance
from staunlabor.domain.experiments.resonance import steady_m as rod_steady_m
from staunlabor.domain.experiments.retaining_wall import figures as retainingwall_figures
from staunlabor.domain.experiments.retrograde_loop import circles as retrograde_circles
from staunlabor.domain.experiments.retrograde_loop import loop_for as retrograde_loop_for
from staunlabor.domain.experiments.retrograde_loop import sight as retrograde_sight
from staunlabor.domain.experiments.return_period import band as hundredflood_band
from staunlabor.domain.experiments.return_period import level as hundredflood_level
from staunlabor.domain.experiments.return_period import outlook as hundredflood_outlook
from staunlabor.domain.experiments.return_period import record as hundredflood_record
from staunlabor.domain.experiments.return_period import street as hundredflood_street
from staunlabor.domain.experiments.reverse_osmosis import figures as seawater_figures
from staunlabor.domain.experiments.reverse_sprinkler import figures as sprinkler_figures
from staunlabor.domain.experiments.rfid_card import figures as rfid_figures
from staunlabor.domain.experiments.ridge_matching import errors as fingerprint_errors
from staunlabor.domain.experiments.ridge_matching import scores as fingerprint_scores
from staunlabor.domain.experiments.rijke import figures as rijke_figures
from staunlabor.domain.experiments.rijke import motion_share as rijke_motion_share
from staunlabor.domain.experiments.rijke import pressure_share as rijke_pressure_share
from staunlabor.domain.experiments.rijke import swell as rijke_swell
from staunlabor.domain.experiments.ring import figures as ring_figures
from staunlabor.domain.experiments.ring_magnets import figures as stack_figures
from staunlabor.domain.experiments.rising_from_chair import figures as standup_figures
from staunlabor.domain.experiments.river_meander import figures as meander_figures
from staunlabor.domain.experiments.river_sorting import at as riverstones_at
from staunlabor.domain.experiments.river_sorting import carried_mm as riverstones_carried
from staunlabor.domain.experiments.river_sorting import fall_ms as riverstones_fall
from staunlabor.domain.experiments.river_sorting import height_m as riverstones_height
from staunlabor.domain.experiments.river_sorting import journey as riverstones_journey
from staunlabor.domain.experiments.river_sorting import settles_km as riverstones_settles
from staunlabor.domain.experiments.river_sorting import weight_kg as riverstones_weight
from staunlabor.domain.experiments.river_wave import drift as riverwave_drift
from staunlabor.domain.experiments.river_wave import figures as riverwave_figures
from staunlabor.domain.experiments.river_wave import moment as riverwave_moment
from staunlabor.domain.experiments.river_wave import water as riverwave_water
from staunlabor.domain.experiments.roast_core import figures as roast_figures
from staunlabor.domain.experiments.roast_core import run as roast_run
from staunlabor.domain.experiments.roche_limit import figures as roche_figures
from staunlabor.domain.experiments.rocket_equation import figures as rocketequation_figures
from staunlabor.domain.experiments.rocket_equation import slices as rocketequation_slices
from staunlabor.domain.experiments.rocket_stages import figures as staging_figures
from staunlabor.domain.experiments.roemer_light import figures as roemer_figures
from staunlabor.domain.experiments.roll_resonance import figures as roll_figures
from staunlabor.domain.experiments.rolling_disc_turn import figures as leaningcoin_figures
from staunlabor.domain.experiments.rolling_race import figures as souprace_figures
from staunlabor.domain.experiments.rolling_resistance import figures as rollingtyre_figures
from staunlabor.domain.experiments.rolling_shutter import figures as rollingshutter_figures
from staunlabor.domain.experiments.rolling_shutter import phase as rollingshutter_phase
from staunlabor.domain.experiments.rolling_shutter import picture as rollingshutter_picture
from staunlabor.domain.experiments.room_reverberation import figures as reverb_figures
from staunlabor.domain.experiments.rope_around_earth import figures as ropeearth_figures
from staunlabor.domain.experiments.rotating_habitat import figures as spinhabitat_figures
from staunlabor.domain.experiments.rotation_curve import figures as darkmatter_figures
from staunlabor.domain.experiments.rubber_band import figures as rubber_figures
from staunlabor.domain.experiments.ruler_buzz import figures as rulerbuzz_figures
from staunlabor.domain.experiments.ruler_buzz import swing as rulerbuzz_swing
from staunlabor.domain.experiments.ruler_drop import fallen_mm as rulerdrop_fallen_mm
from staunlabor.domain.experiments.ruler_drop import figures as rulerdrop_figures
from staunlabor.domain.experiments.ruler_drop import outcome as rulerdrop_outcome
from staunlabor.domain.experiments.ruler_drop import wait_ms as rulerdrop_wait_ms
from staunlabor.domain.experiments.rupert import cube_map as rupert_cube_map
from staunlabor.domain.experiments.rupert import figures as rupert_figures
from staunlabor.domain.experiments.rutherford_scattering import figures as goldfoil_figures
from staunlabor.domain.experiments.rutherford_scattering import measured_scale as goldfoil_measured_scale
from staunlabor.domain.experiments.rutherford_scattering import potential_mev as goldfoil_potential_mev
from staunlabor.domain.experiments.sandpile_slope import figures as sandpile_figures
from staunlabor.domain.experiments.sap_ascent import figures as tree_figures
from staunlabor.domain.experiments.sap_ascent import pull_bar as tree_pull_bar
from staunlabor.domain.experiments.sap_ascent import rise_m as tree_rise_m
from staunlabor.domain.experiments.sap_ascent import suction_m as tree_suction_m
from staunlabor.domain.experiments.satellite_position import figures as gps_figures
from staunlabor.domain.experiments.saturn_rings import figures as saturnrings_figures
from staunlabor.domain.experiments.sauna_air import course as sauna_course
from staunlabor.domain.experiments.sauna_air import figures as sauna_figures
from staunlabor.domain.experiments.scanning_tunnel import figures as stm_figures
from staunlabor.domain.experiments.screw_thread import figures as screwthread_figures
from staunlabor.domain.experiments.sea_sounding import across as echosounder_across
from staunlabor.domain.experiments.sea_sounding import figures as echosounder_figures
from staunlabor.domain.experiments.seasons import figures as seasons_figures
from staunlabor.domain.experiments.seat_apportionment import apportion as seats_apportion
from staunlabor.domain.experiments.seat_apportionment import bias as seats_bias
from staunlabor.domain.experiments.seat_apportionment import cantons as seats_cantons
from staunlabor.domain.experiments.seat_apportionment import election as seats_election
from staunlabor.domain.experiments.seat_apportionment import losers as seats_losers
from staunlabor.domain.experiments.seat_apportionment import outside as seats_outside
from staunlabor.domain.experiments.seat_apportionment import shares as seats_shares
from staunlabor.domain.experiments.seat_apportionment import sizes as seats_sizes
from staunlabor.domain.experiments.seat_apportionment import states as seats_states
from staunlabor.domain.experiments.secret_sharing import cabinet as secretshare_cabinet
from staunlabor.domain.experiments.secret_sharing import coefficients as secretshare_coefficients
from staunlabor.domain.experiments.secret_sharing import fan as secretshare_fan
from staunlabor.domain.experiments.secret_sharing import figures as secretshare_figures
from staunlabor.domain.experiments.secretary import figures as secretary_figures
from staunlabor.domain.experiments.secretary import places_so_far as secretary_places_so_far
from staunlabor.domain.experiments.seismic_shadow import arrivals as core_arrivals
from staunlabor.domain.experiments.seismic_shadow import figures as core_figures
from staunlabor.domain.experiments.seismic_shadow import globe_of as core_globe
from staunlabor.domain.experiments.seismic_shadow import shadow as core_shadow
from staunlabor.domain.experiments.semicircular_canals import figures as dizzy_figures
from staunlabor.domain.experiments.serial_numbers import HISTORY as TAXINUMBERS_HISTORY
from staunlabor.domain.experiments.serial_numbers import exact as taxinumbers_exact
from staunlabor.domain.experiments.serial_numbers import reading as taxinumbers_reading
from staunlabor.domain.experiments.serial_numbers import sightings as taxinumbers_sightings
from staunlabor.domain.experiments.serial_numbers import trial as taxinumbers_trial
from staunlabor.domain.experiments.serial_position import curve as wordlist_curve
from staunlabor.domain.experiments.serial_position import drawn as wordlist_drawn
from staunlabor.domain.experiments.serial_position import figures as wordlist_figures
from staunlabor.domain.experiments.serial_position import tally as wordlist_tally
from staunlabor.domain.experiments.series_parallel import figures as lightstring_figures
from staunlabor.domain.experiments.shallow_water_wave import crossing as tsunami_crossing
from staunlabor.domain.experiments.shallow_water_wave import depth_at as tsunami_depth_at
from staunlabor.domain.experiments.shallow_water_wave import figures as tsunami_figures
from staunlabor.domain.experiments.shallow_water_wave import shoaling as tsunami_shoaling
from staunlabor.domain.experiments.shape_memory import figures as memorywire_figures
from staunlabor.domain.experiments.shape_memory import moment as memorywire_moment
from staunlabor.domain.experiments.shattering_glass import figures as glassbreak_figures
from staunlabor.domain.experiments.shattering_glass import moment as glassbreak_moment
from staunlabor.domain.experiments.shell_filling import figures as periodic_figures
from staunlabor.domain.experiments.shepard import direction as shepard_direction
from staunlabor.domain.experiments.shepard import figures as shepard_figures
from staunlabor.domain.experiments.shepard import nearest_step as shepard_nearest_step
from staunlabor.domain.experiments.ship_gyro import figures as shipgyro_figures
from staunlabor.domain.experiments.shortest_path import average_percent as routefinder_average_percent
from staunlabor.domain.experiments.shortest_path import figures as routefinder_figures
from staunlabor.domain.experiments.shortest_path import search as routefinder_search
from staunlabor.domain.experiments.signal_delay import drive as delayedrover_drive
from staunlabor.domain.experiments.signal_delay import figures as delayedrover_figures
from staunlabor.domain.experiments.signal_delay import outcome as delayedrover_outcome
from staunlabor.domain.experiments.silver_photography import figures as darkroom_figures
from staunlabor.domain.experiments.silver_tarnish import figures as silver_figures
from staunlabor.domain.experiments.simpson_paradox import admissions as simpson_admissions
from staunlabor.domain.experiments.simpson_paradox import outcome as simpson_outcome
from staunlabor.domain.experiments.simultaneous_contrast import figures as samegrey_figures
from staunlabor.domain.experiments.singers_formant import figures as singersformant_figures
from staunlabor.domain.experiments.singing_ice import figures as lakeice_figures
from staunlabor.domain.experiments.sinking_bubbles import figures as stoutbubbles_figures
from staunlabor.domain.experiments.siphon_flow import figures as siphon_figures
from staunlabor.domain.experiments.siren import open_share as siren_open_share
from staunlabor.domain.experiments.size_illusions import figures as misjudge_figures
from staunlabor.domain.experiments.skin_effect import curve as hollowwire_curve
from staunlabor.domain.experiments.skin_effect import figures as hollowwire_figures
from staunlabor.domain.experiments.skin_effect import layers as hollowwire_layers
from staunlabor.domain.experiments.skin_effect import steady_share as hollowwire_steady_share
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
from staunlabor.domain.experiments.sleep_two_process import figures as sleep_figures
from staunlabor.domain.experiments.slinky import hanging_centre_m as slinky_hanging_centre_m
from staunlabor.domain.experiments.slinky import hanging_length_m as slinky_hanging_length_m
from staunlabor.domain.experiments.slits import LASER_NM, Slits, laser_colour, laser_pattern, white_pattern
from staunlabor.domain.experiments.slits import bright_m as slits_bright_m
from staunlabor.domain.experiments.slits import dark_m as slits_dark_m
from staunlabor.domain.experiments.slits import figures as slits_figures
from staunlabor.domain.experiments.slits import intensity as slits_intensity
from staunlabor.domain.experiments.slope_stability import figures as landslide_figures
from staunlabor.domain.experiments.sloshing_cup import figures as coffeespill_figures
from staunlabor.domain.experiments.slow_bubbles import figures as bubbles_figures
from staunlabor.domain.experiments.small_samples import gather as smallvillages_gather
from staunlabor.domain.experiments.small_samples import league as smallvillages_league
from staunlabor.domain.experiments.small_samples import year as smallvillages_year
from staunlabor.domain.experiments.small_world import curve as smallworld_curve
from staunlabor.domain.experiments.small_world import letters as smallworld_letters
from staunlabor.domain.experiments.small_world import measure as smallworld_measure
from staunlabor.domain.experiments.small_world import moves as smallworld_moves
from staunlabor.domain.experiments.small_world import random_rule as smallworld_random_rule
from staunlabor.domain.experiments.small_world import ring_rule as smallworld_ring_rule
from staunlabor.domain.experiments.small_world import town as smallworld_town
from staunlabor.domain.experiments.small_world import way as smallworld_way
from staunlabor.domain.experiments.smoke import Drum, Push, Room, SmokeExhibit, Verdict, ring_from_push
from staunlabor.domain.experiments.smoke import figures as smoke_figures
from staunlabor.domain.experiments.smoke import flight as smoke_flight
from staunlabor.domain.experiments.snake import mean_step as snake_mean_step
from staunlabor.domain.experiments.snow_avalanche import figures as avalanche_figures
from staunlabor.domain.experiments.snow_crystal import Crystal as SnowCrystal
from staunlabor.domain.experiments.snowshoe_pressure import figures as snowshoe_figures
from staunlabor.domain.experiments.soap_micelles import figures as soap_figures
from staunlabor.domain.experiments.sodium_lamp import figures as sodium_figures
from staunlabor.domain.experiments.sofar_channel import figures as whalesong_figures
from staunlabor.domain.experiments.soil_liquefaction import figures as liquefaction_figures
from staunlabor.domain.experiments.soil_liquefaction import profile as liquefaction_profile
from staunlabor.domain.experiments.solar_cell import figures as solar_figures
from staunlabor.domain.experiments.solar_cooker import after as sunoven_after
from staunlabor.domain.experiments.solar_cooker import figures as sunoven_figures
from staunlabor.domain.experiments.solar_fusion import figures as fusion_figures
from staunlabor.domain.experiments.somatogravic_illusion import figures as falseclimb_figures
from staunlabor.domain.experiments.somersault_tuck import figures as somersault_figures
from staunlabor.domain.experiments.sorting import figures as sorting_figures
from staunlabor.domain.experiments.sound_absorption_air import figures as distantthunder_figures
from staunlabor.domain.experiments.sound_barrier_wall import figures as noisewall_figures
from staunlabor.domain.experiments.sound_drop import figures as sound_drop_figures
from staunlabor.domain.experiments.sound_induced_flash import figures as soundflash_figures
from staunlabor.domain.experiments.sound_induced_flash import miscounted as soundflash_miscounted
from staunlabor.domain.experiments.sound_induced_flash import onsets as soundflash_onsets
from staunlabor.domain.experiments.sound_level import figures as decibel_figures
from staunlabor.domain.experiments.sound_location import figures as locate_figures
from staunlabor.domain.experiments.space_elevator import figures as spaceelevator_figures
from staunlabor.domain.experiments.space_filling import figures as spacefill_figures
from staunlabor.domain.experiments.space_filling import pieces as spacefill_pieces
from staunlabor.domain.experiments.space_filling import walls as spacefill_walls
from staunlabor.domain.experiments.space_throw import figures as spacethrow_figures
from staunlabor.domain.experiments.sphere import BallKind, Drive, Sphere, lowest_orbit_hz, orbit, orbit_at, swing_hz
from staunlabor.domain.experiments.sphere import figures as sphere_figures
from staunlabor.domain.experiments.sphere import run as run_sphere
from staunlabor.domain.experiments.sphere_packing import attempt as packing_attempt
from staunlabor.domain.experiments.sphere_packing import look as packing_look
from staunlabor.domain.experiments.spin_dryer import figures as spindryer_figures
from staunlabor.domain.experiments.spin_launch import figures as spinlaunch_figures
from staunlabor.domain.experiments.spin_orbit import figures as mercury_figures
from staunlabor.domain.experiments.spinning_football import figures as spiralpass_figures
from staunlabor.domain.experiments.spray_cooling import figures as spraycan_figures
from staunlabor.domain.experiments.spray_cooling import moment as spraycan_moment
from staunlabor.domain.experiments.spray_cooling import rewarm_min as spraycan_rewarm_min
from staunlabor.domain.experiments.spray_cooling import run as run_spraycan
from staunlabor.domain.experiments.spring import tuned_radius_m as spring_tuned_radius_m
from staunlabor.domain.experiments.squid_ring import figures as squid_figures
from staunlabor.domain.experiments.st_petersburg import bank_value as stpetersburg_bank_value
from staunlabor.domain.experiments.st_petersburg import buffon_mean as stpetersburg_buffon_mean
from staunlabor.domain.experiments.st_petersburg import covers as stpetersburg_covers
from staunlabor.domain.experiments.st_petersburg import price as stpetersburg_price
from staunlabor.domain.experiments.st_petersburg import run as stpetersburg_run
from staunlabor.domain.experiments.st_petersburg import tosses as stpetersburg_tosses
from staunlabor.domain.experiments.stable_matching import answered as matching_answered
from staunlabor.domain.experiments.stable_matching import asks as matching_asks
from staunlabor.domain.experiments.stable_matching import crowd as matching_crowd
from staunlabor.domain.experiments.stable_matching import drawn as matching_drawn
from staunlabor.domain.experiments.stable_matching import most_asks as matching_most_asks
from staunlabor.domain.experiments.stable_matching import most_rounds as matching_most_rounds
from staunlabor.domain.experiments.stable_matching import places as matching_places
from staunlabor.domain.experiments.stable_matching import rather as matching_rather
from staunlabor.domain.experiments.stable_matching import stable as matching_stable
from staunlabor.domain.experiments.stable_matching import to_the_end as matching_to_the_end
from staunlabor.domain.experiments.stair_climb import figures as stairclimb_figures
from staunlabor.domain.experiments.staircase_echo import figures as stairs_figures
from staunlabor.domain.experiments.standard_candle import figures as cepheid_figures
from staunlabor.domain.experiments.standby import figures as standbypower_figures
from staunlabor.domain.experiments.star_birth_disc import figures as disc_figures
from staunlabor.domain.experiments.star_lifetime import figures as starlife_figures
from staunlabor.domain.experiments.star_trails import direction as startrails_direction
from staunlabor.domain.experiments.star_trails import figures as startrails_figures
from staunlabor.domain.experiments.star_trails import picture as startrails_picture
from staunlabor.domain.experiments.star_twinkling import figures as twinkle_figures
from staunlabor.domain.experiments.static_cling import figures as clingballoon_figures
from staunlabor.domain.experiments.static_shock import current_a as doorhandle_current_a
from staunlabor.domain.experiments.static_shock import energy_mj as doorhandle_energy_mj
from staunlabor.domain.experiments.static_shock import figures as doorhandle_figures
from staunlabor.domain.experiments.static_shock import gap_mm as doorhandle_gap_mm
from staunlabor.domain.experiments.static_shock import shock as doorhandle_shock
from staunlabor.domain.experiments.static_shock import voltage_kv as doorhandle_voltage_kv
from staunlabor.domain.experiments.steam_engine_cutoff import figures as steamlocomotive_figures
from staunlabor.domain.experiments.steam_heat import figures as steamburn_figures
from staunlabor.domain.experiments.steiner_tree import figures as shortestnet_figures
from staunlabor.domain.experiments.stellar_aberration import figures as aberration_figures
from staunlabor.domain.experiments.stellar_occultation import figures as starcover_figures
from staunlabor.domain.experiments.stellar_occultation import stations as starcover_stations
from staunlabor.domain.experiments.stellar_parallax import figures as parallax_figures
from staunlabor.domain.experiments.stellar_parallax import star as parallax_star
from staunlabor.domain.experiments.step_voltage import figures as step_voltage_figures
from staunlabor.domain.experiments.step_voltage import potential_v as step_voltage_potential
from staunlabor.domain.experiments.stepper_motor import figures as steppermotor_figures
from staunlabor.domain.experiments.stepper_motor import trace as steppermotor_trace
from staunlabor.domain.experiments.stereo_panning import ears as stereo_ears
from staunlabor.domain.experiments.stereo_panning import figures as stereo_figures
from staunlabor.domain.experiments.stern_gerlach import figures as spin_figures
from staunlabor.domain.experiments.stethoscope import ear_db as stethoscope_ear_db
from staunlabor.domain.experiments.stethoscope import figures as stethoscope_figures
from staunlabor.domain.experiments.stethoscope import open_db as stethoscope_open_db
from staunlabor.domain.experiments.sticker_album import collect as album_collect
from staunlabor.domain.experiments.sticker_album import contents as album_contents
from staunlabor.domain.experiments.sticker_album import each as album_each
from staunlabor.domain.experiments.stirling import ideal_loop as stirling_ideal_loop
from staunlabor.domain.experiments.stirling import loop as stirling_loop
from staunlabor.domain.experiments.stone_skipping import figures as stoneskip_figures
from staunlabor.domain.experiments.stone_skipping import follow as stoneskip_follow
from staunlabor.domain.experiments.stopping_rule import children as firstgirl_children
from staunlabor.domain.experiments.stopping_rule import expected as firstgirl_expected
from staunlabor.domain.experiments.stopping_rule import village as firstgirl_village
from staunlabor.domain.experiments.stove_radiation import figures as bonfire_figures
from staunlabor.domain.experiments.stovetop_efficiency import course as potlid_course
from staunlabor.domain.experiments.stovetop_efficiency import figures as potlid_figures
from staunlabor.domain.experiments.straight_line_linkage import figures as linkage_figures
from staunlabor.domain.experiments.strandbeest_leg import figures as strider_figures
from staunlabor.domain.experiments.string import Cord as StringCord
from staunlabor.domain.experiments.string import figures as string_figures
from staunlabor.domain.experiments.string import half_waves as string_half_waves
from staunlabor.domain.experiments.string import strobe_m as string_strobe_m
from staunlabor.domain.experiments.string_telephone import figures as cupphone_figures
from staunlabor.domain.experiments.stroop_effect import figures as stroop_figures
from staunlabor.domain.experiments.subitizing import answers as glancecount_answers
from staunlabor.domain.experiments.subitizing import dots as glancecount_dots
from staunlabor.domain.experiments.subitizing import figures as glancecount_figures
from staunlabor.domain.experiments.subitizing import session as glancecount_session
from staunlabor.domain.experiments.subitizing import tally as glancecount_tally
from staunlabor.domain.experiments.sun_analemma import year_figures as analemma_figures
from staunlabor.domain.experiments.sun_rotation import figures as sunspots_figures
from staunlabor.domain.experiments.sun_synchronous_orbit import figures as sunsync_figures
from staunlabor.domain.experiments.sun_synchronous_orbit import hour_after as sunsync_hour_after
from staunlabor.domain.experiments.sun_synchronous_orbit import pass_hours as sunsync_pass_hours
from staunlabor.domain.experiments.sun_synchronous_orbit import place as sunsync_place
from staunlabor.domain.experiments.sun_synchronous_orbit import sync_limit_km as sunsync_limit_km
from staunlabor.domain.experiments.sun_synchronous_orbit import sync_tilt_deg as sunsync_tilt_deg
from staunlabor.domain.experiments.superball_bounce import figures as superball_figures
from staunlabor.domain.experiments.superball_bounce import place as superball_place
from staunlabor.domain.experiments.supercapacitor import figures as supercapacitor_figures
from staunlabor.domain.experiments.supercapacitor import moment as supercapacitor_moment
from staunlabor.domain.experiments.superconductor import bounce_m as superconductor_bounce_m
from staunlabor.domain.experiments.superconductor import fallen_gap_m as superconductor_fallen_gap_m
from staunlabor.domain.experiments.supercritical_decaf import figures as decaf_figures
from staunlabor.domain.experiments.supercritical_decaf import left_pct as decaf_left_pct
from staunlabor.domain.experiments.superfluid_film import figures as helium_figures
from staunlabor.domain.experiments.supernova_expansion import figures as expandingspace_figures
from staunlabor.domain.experiments.supernova_expansion import spans as expandingspace_spans
from staunlabor.domain.experiments.supersaturation import figures as crystalgrow_figures
from staunlabor.domain.experiments.survivorship_bias import figures as planeholes_figures
from staunlabor.domain.experiments.swelling_gel import course as diaper_course
from staunlabor.domain.experiments.swelling_gel import figures as diaper_figures
from staunlabor.domain.experiments.swelling_gel import uptake as diaper_uptake
from staunlabor.domain.experiments.swing_ride import figures as chairoplane_figures
from staunlabor.domain.experiments.switchable_magnet import figures as magnetswitch_figures
from staunlabor.domain.experiments.sympathetic_string import answers as pianoanswers_answers
from staunlabor.domain.experiments.sympathetic_string import beside_db as pianoanswers_beside_db
from staunlabor.domain.experiments.sympathetic_string import figures as pianoanswers_figures
from staunlabor.domain.experiments.sympathetic_string import voice_levels as pianoanswers_voice_levels
from staunlabor.domain.experiments.tablecloth import figures as tablecloth_figures
from staunlabor.domain.experiments.task_switching import figures as twotasks_figures
from staunlabor.domain.experiments.taut_line import figures as clothesline_figures
from staunlabor.domain.experiments.taylor_couette import figures as couette_figures
from staunlabor.domain.experiments.taylor_couette import onset as couette_onset
from staunlabor.domain.experiments.tea_leaves import core_flow as teacup_core_flow
from staunlabor.domain.experiments.tea_leaves import press as teacup_press
from staunlabor.domain.experiments.tears_of_wine import course as wine_course
from staunlabor.domain.experiments.tears_of_wine import curve as wine_curve
from staunlabor.domain.experiments.tears_of_wine import figures as wine_figures
from staunlabor.domain.experiments.tears_of_wine import profile as wine_profile
from staunlabor.domain.experiments.tensegrity import figures as tensegrity_figures
from staunlabor.domain.experiments.tent_guy import figures as tentpeg_figures
from staunlabor.domain.experiments.terrella import stormer_integral as terrella_stormer_integral
from staunlabor.domain.experiments.tesla_coil import figures as teslacoil_figures
from staunlabor.domain.experiments.tesla_coil import run as teslacoil_run
from staunlabor.domain.experiments.tether_winding import figures as tetherball_figures
from staunlabor.domain.experiments.thatcher_effect import figures as upsidedownface_figures
from staunlabor.domain.experiments.thatcher_effect import parts_deg as upsidedownface_parts_deg
from staunlabor.domain.experiments.thaw_depth import day as permafrost_day
from staunlabor.domain.experiments.thaw_depth import figures as permafrost_figures
from staunlabor.domain.experiments.thermal_image import spectral_radiance as thermal_spectral_radiance
from staunlabor.domain.experiments.thermal_shock import by_thickness as crackedglass_by_thickness
from staunlabor.domain.experiments.thermal_shock import figures as crackedglass_figures
from staunlabor.domain.experiments.thermal_shock import moment as crackedglass_moment
from staunlabor.domain.experiments.thermochromic import figures as magicmug_figures
from staunlabor.domain.experiments.thermochromic import moment as magicmug_moment
from staunlabor.domain.experiments.thermocouple import figures as thermocouple_figures
from staunlabor.domain.experiments.thermohaline import figures as oceancurrent_figures
from staunlabor.domain.experiments.thin_wing import figures as wing_figures
from staunlabor.domain.experiments.three_phase import figures as threephase_figures
from staunlabor.domain.experiments.three_phase import moment as threephase_moment
from staunlabor.domain.experiments.three_phase import phasors as threephase_phasors
from staunlabor.domain.experiments.thunder_roll import figures as thunder_figures
from staunlabor.domain.experiments.thunder_roll import roll as thunder_rolled
from staunlabor.domain.experiments.thunder_roll import strike as thunder_strike
from staunlabor.domain.experiments.thundercloud_charging import figures as cloudcharge_figures
from staunlabor.domain.experiments.tidal_barrage import compare as tidalpower_compare
from staunlabor.domain.experiments.tidal_barrage import course as tidalpower_course
from staunlabor.domain.experiments.tidal_barrage import figures as tidalpower_figures
from staunlabor.domain.experiments.tidal_bay import figures as fundy_figures
from staunlabor.domain.experiments.tidal_locking import figures as moonface_figures
from staunlabor.domain.experiments.tides import figures as tides_figures
from staunlabor.domain.experiments.time_dilation import figures as muon_figures
from staunlabor.domain.experiments.tippe_top import figures as tippe_figures
from staunlabor.domain.experiments.tone_holes import figures as fluteholes_figures
from staunlabor.domain.experiments.tone_sampling import figures as sampling_figures
from staunlabor.domain.experiments.topspin_drop import figures as topspin_figures
from staunlabor.domain.experiments.touch_tones import figures as dtmf_figures
from staunlabor.domain.experiments.touch_tones import tries as dtmf_tries
from staunlabor.domain.experiments.touch_two_point import body as twopoint_body
from staunlabor.domain.experiments.touch_two_point import figures as twopoint_figures
from staunlabor.domain.experiments.touched_string import figures as pluckpoint_figures
from staunlabor.domain.experiments.touchscreen import figures as touch_figures
from staunlabor.domain.experiments.tower_crane import figures as crane_figures
from staunlabor.domain.experiments.tower_hanoi import figures as hanoi_figures
from staunlabor.domain.experiments.tower_shape import figures as towershape_figures
from staunlabor.domain.experiments.tower_shape import profile as towershape_profile
from staunlabor.domain.experiments.trampoline import figures as trampoline_figures
from staunlabor.domain.experiments.transistor_switch import figures as transistor_figures
from staunlabor.domain.experiments.travelling_salesman import begin as salesman_begin
from staunlabor.domain.experiments.travelling_salesman import board as salesman_board
from staunlabor.domain.experiments.travelling_salesman import crossings as salesman_crossings
from staunlabor.domain.experiments.travelling_salesman import go_on as salesman_go_on
from staunlabor.domain.experiments.travelling_salesman import length as salesman_length
from staunlabor.domain.experiments.travelling_salesman import lower_bound as salesman_lower_bound
from staunlabor.domain.experiments.travelling_salesman import mean_length as salesman_mean_length
from staunlabor.domain.experiments.travelling_salesman import nearest as salesman_nearest
from staunlabor.domain.experiments.travelling_salesman import shortest as salesman_shortest
from staunlabor.domain.experiments.travelling_salesman import steps as salesman_steps
from staunlabor.domain.experiments.travelling_salesman import tours as salesman_tours
from staunlabor.domain.experiments.travelling_salesman import untangle as salesman_untangle
from staunlabor.domain.experiments.travelling_salesman import untangled as salesman_untangled
from staunlabor.domain.experiments.tree_in_wind import figures as treewind_figures
from staunlabor.domain.experiments.tree_rings import figures as treerings_figures
from staunlabor.domain.experiments.triple_point import advance as triplepoint_advance
from staunlabor.domain.experiments.triple_point import begin as triplepoint_begin
from staunlabor.domain.experiments.triple_point import figures as triplepoint_figures
from staunlabor.domain.experiments.triple_point import halt as triplepoint_halt
from staunlabor.domain.experiments.triple_point import melting_pa as triplepoint_melting_pa
from staunlabor.domain.experiments.troxler_fading import figures as troxler_figures
from staunlabor.domain.experiments.troxler_fading import stare as troxler_stare
from staunlabor.domain.experiments.truss_forces import figures as truss_figures
from staunlabor.domain.experiments.trusted_start import figures as pagerank_figures
from staunlabor.domain.experiments.tumbling_toast import fall as toast_fall
from staunlabor.domain.experiments.tumbling_toast import trials as toast_trials
from staunlabor.domain.experiments.tuned_circuit import figures as radio_figures
from staunlabor.domain.experiments.tuning_fork import figures as tuningfork_figures
from staunlabor.domain.experiments.turing_machine import census as turing_census
from staunlabor.domain.experiments.turing_machine import fate as turing_fate
from staunlabor.domain.experiments.turing_machine import hydra as turing_hydra
from staunlabor.domain.experiments.turing_machine import laps as turing_laps
from staunlabor.domain.experiments.turing_machine import machines as turing_machines
from staunlabor.domain.experiments.turing_machine import run as turing_run
from staunlabor.domain.experiments.turing_patterns import figures as zebra_figures
from staunlabor.domain.experiments.twelve_coins import answer as twelvecoins_answer
from staunlabor.domain.experiments.twelve_coins import best as twelvecoins_best
from staunlabor.domain.experiments.twelve_coins import cases_left as twelvecoins_cases_left
from staunlabor.domain.experiments.twelve_coins import fewest as twelvecoins_fewest
from staunlabor.domain.experiments.twelve_coins import first_weighings as twelvecoins_first_weighings
from staunlabor.domain.experiments.twelve_coins import start_marks as twelvecoins_start_marks
from staunlabor.domain.experiments.twelve_coins import weighing as twelvecoins_weighing
from staunlabor.domain.experiments.twisting_somersault import figures as twist_figures
from staunlabor.domain.experiments.two_ear_unmasking import figures as cocktail_figures
from staunlabor.domain.experiments.two_threads import figures as whichthread_figures
from staunlabor.domain.experiments.two_views import figures as cylinder_figures
from staunlabor.domain.experiments.two_way_switching import figures as staircaseswitch_figures
from staunlabor.domain.experiments.tyre_footprint import compared as tyrepressure_compared
from staunlabor.domain.experiments.tyre_footprint import figures as tyrepressure_figures
from staunlabor.domain.experiments.tyre_footprint import per_kg_cm2 as tyrepressure_per_kg_cm2
from staunlabor.domain.experiments.ultrasound_image import figures as ultrasound_figures
from staunlabor.domain.experiments.ultrasound_image import greys as ultrasound_greys
from staunlabor.domain.experiments.unstir import cranked as unstir_cranked
from staunlabor.domain.experiments.upwind_sailing import figures as sail_figures
from staunlabor.domain.experiments.uranium_chain import figures as uranium_chain_figures
from staunlabor.domain.experiments.uranium_lead import figures as zircon_figures
from staunlabor.domain.experiments.uranium_pellet import figures as uraniumpellet_figures
from staunlabor.domain.experiments.urban_heat import causes as warmcity_causes
from staunlabor.domain.experiments.urban_heat import figures as warmcity_figures
from staunlabor.domain.experiments.vacancy_diffusion import figures as atomhop_figures
from staunlabor.domain.experiments.vacuum_flask import figures as thermos_figures
from staunlabor.domain.experiments.venus_phases import moment as venusphases_moment
from staunlabor.domain.experiments.vernier_beat import figures as blinkers_figures
from staunlabor.domain.experiments.vernier_beat import moment as blinkers_moment
from staunlabor.domain.experiments.vessel import DrainingVessel
from staunlabor.domain.experiments.vessel import jet_path as vessel_jet_path
from staunlabor.domain.experiments.vessel import level_exact as vessel_level_exact
from staunlabor.domain.experiments.vessel_branching import figures as vessels_figures
from staunlabor.domain.experiments.vestibular import felt_direction as sinking_felt_direction
from staunlabor.domain.experiments.visual_crowding import figures as crowding_figures
from staunlabor.domain.experiments.visual_crowding import span as crowding_span
from staunlabor.domain.experiments.visual_crowding import trial_ratio as crowding_trial_ratio
from staunlabor.domain.experiments.visual_search import figures as findred_figures
from staunlabor.domain.experiments.visual_shares import figures as shares_figures
from staunlabor.domain.experiments.voice_helium import figures as heliumvoice_figures
from staunlabor.domain.experiments.voltaic_cell import figures as voltaic_figures
from staunlabor.domain.experiments.vortex_street import figures as vortex_figures
from staunlabor.domain.experiments.vortex_street import quoted_strouhal as vortex_quoted_strouhal
from staunlabor.domain.experiments.vortex_street import shed as vortex_shed
from staunlabor.domain.experiments.vortex_street import vortices as vortex_vortices
from staunlabor.domain.experiments.voting_paradox import figures as vote_figures
from staunlabor.domain.experiments.vowel_tubes import figures as vowels_figures
from staunlabor.domain.experiments.vowel_tubes import harmonics as vowels_harmonics
from staunlabor.domain.experiments.vowel_tubes import nomogram as vowels_nomogram
from staunlabor.domain.experiments.waggle_dance import course as waggle_course
from staunlabor.domain.experiments.waggle_dance import distance_of_m as waggle_distance_of_m
from staunlabor.domain.experiments.waggle_dance import figures as waggle_figures
from staunlabor.domain.experiments.waggle_dance import miss as waggle_miss
from staunlabor.domain.experiments.waggle_dance import run_s as waggle_run_s
from staunlabor.domain.experiments.waiting_queue import chance_people as queue_chance_people
from staunlabor.domain.experiments.waiting_queue import course as queue_course
from staunlabor.domain.experiments.waiting_queue import day as queue_day
from staunlabor.domain.experiments.waiting_queue import erlang_c as queue_erlang_c
from staunlabor.domain.experiments.waiting_queue import even_people as queue_even_people
from staunlabor.domain.experiments.waiting_queue import figures as queue_figures
from staunlabor.domain.experiments.waiting_queue import so_far as queue_so_far
from staunlabor.domain.experiments.waiting_queue import steps as queue_steps
from staunlabor.domain.experiments.walk_in_boat import figures as boatwalk_figures
from staunlabor.domain.experiments.walk_in_boat import run as boatwalk_run
from staunlabor.domain.experiments.walking_bridge import figures as footbridge_figures
from staunlabor.domain.experiments.wall_insulation import figures as thermalbridge_figures
from staunlabor.domain.experiments.wall_of_death import figures as wallrider_figures
from staunlabor.domain.experiments.warm_front import parcel_c as front_parcel_c
from staunlabor.domain.experiments.washboard_road import figures as washboard_figures
from staunlabor.domain.experiments.water_arcs import figures as arcs_figures
from staunlabor.domain.experiments.water_electrolysis import advance as electrolysis_advance
from staunlabor.domain.experiments.water_electrolysis import figures as electrolysis_figures
from staunlabor.domain.experiments.water_film_stone import figures as stone_figures
from staunlabor.domain.experiments.water_hammer import figures as waterhammer_figures
from staunlabor.domain.experiments.water_hose import LENGTH_MAX_M as HOSE_LENGTH_MAX_M
from staunlabor.domain.experiments.water_hose import LENGTH_MIN_M as HOSE_LENGTH_MIN_M
from staunlabor.domain.experiments.water_hose import figures as hose_figures
from staunlabor.domain.experiments.water_hose import loci as hose_loci
from staunlabor.domain.experiments.water_hose import run as run_hose
from staunlabor.domain.experiments.water_pythagoras import boxes as pythagoras_boxes
from staunlabor.domain.experiments.water_pythagoras import figures as pythagoras_figures
from staunlabor.domain.experiments.water_pythagoras import pour as pythagoras_pour
from staunlabor.domain.experiments.water_pythagoras import sheared as pythagoras_sheared
from staunlabor.domain.experiments.waterwheel import WaterWheel, WheelTurns, cup_level, hopf_rho, regime, steady_x
from staunlabor.domain.experiments.waterwheel import behaviour as waterwheel_behaviour
from staunlabor.domain.experiments.waterwheel import run as run_waterwheel
from staunlabor.domain.experiments.wave import PendulumWave, groups_at, lag_deg, lengths_m
from staunlabor.domain.experiments.wave import figures as wave_figures
from staunlabor.domain.experiments.wave_dispersion import figures as swell_figures
from staunlabor.domain.experiments.wave_dispersion import level as swell_level
from staunlabor.domain.experiments.wave_dispersion import marked as swell_marked
from staunlabor.domain.experiments.wave_power_buoy import figures as wavepower_figures
from staunlabor.domain.experiments.wave_power_buoy import heights as wavepower_heights
from staunlabor.domain.experiments.wedge_split import figures as wedge_figures
from staunlabor.domain.experiments.weigh_sun import figures as weighsun_figures
from staunlabor.domain.experiments.well import Funnel
from staunlabor.domain.experiments.well import Launch as WellLaunch
from staunlabor.domain.experiments.well import circular_period_s as well_circular_period
from staunlabor.domain.experiments.well import circular_speed_m_s as well_circular_speed
from staunlabor.domain.experiments.well import energy_per_kg as well_energy
from staunlabor.domain.experiments.well import run as run_well
from staunlabor.domain.experiments.wet_bulb import MEASURED as WETBULB_MEASURED
from staunlabor.domain.experiments.wet_bulb import edge as wetbulb_edge
from staunlabor.domain.experiments.wet_bulb import figures as wetbulb_figures
from staunlabor.domain.experiments.wheatstone_strain import balance as straingauge_balance
from staunlabor.domain.experiments.wheatstone_strain import figures as straingauge_figures
from staunlabor.domain.experiments.wheelbarrow_lever import figures as wheelbarrow_figures
from staunlabor.domain.experiments.wheels import cut_m as wheels_cut_m
from staunlabor.domain.experiments.wheels import road_slope as wheels_road_slope
from staunlabor.domain.experiments.whip_crack import figures as whipcrack_figures
from staunlabor.domain.experiments.whirl import branches as whirl_branches
from staunlabor.domain.experiments.whirl import chain_speeds as whirl_chain_speeds
from staunlabor.domain.experiments.whirl import figures as whirl_figures
from staunlabor.domain.experiments.whisper import lift as whisper_lift
from staunlabor.domain.experiments.whisper import real_lift as whisper_real_lift
from staunlabor.domain.experiments.whistling_kettle import figures as kettlewhistle_figures
from staunlabor.domain.experiments.white_dwarf import figures as whitedwarf_figures
from staunlabor.domain.experiments.white_paint_cooling import figures as coolroof_figures
from staunlabor.domain.experiments.white_paint_cooling import surface_c as coolroof_surface_c
from staunlabor.domain.experiments.wifi_dead_spot import figures as wifihole_figures
from staunlabor.domain.experiments.wind_chill import freeze_minutes as chill_freeze_minutes
from staunlabor.domain.experiments.windkessel import figures as heart_figures
from staunlabor.domain.experiments.window import through as window_through
from staunlabor.domain.experiments.wobbly_table import figures as table_figures
from staunlabor.domain.experiments.word_superiority import course as wholewords_course
from staunlabor.domain.experiments.word_superiority import flash as wholewords_flash
from staunlabor.domain.experiments.word_superiority import next_show_ms as wholewords_next_show_ms
from staunlabor.domain.experiments.word_superiority import push as wholewords_push
from staunlabor.domain.experiments.word_superiority import session as wholewords_session
from staunlabor.domain.experiments.word_vectors import reckon as wordvectors_reckon
from staunlabor.domain.experiments.word_vectors import score as wordvectors_score
from staunlabor.domain.experiments.worthington_jet import figures as dropjet_figures
from staunlabor.domain.experiments.xerography import figures as copier_figures
from staunlabor.domain.experiments.xray_tube import figures as xraytube_figures
from staunlabor.domain.experiments.xylophone import figures as xylophone_figures
from staunlabor.domain.experiments.xylophone import melody as xylophone_melody
from staunlabor.domain.experiments.xylophone import thickness_share as xylophone_thickness_share
from staunlabor.domain.experiments.xylophone import tuned as xylophone_tuned
from staunlabor.domain.experiments.yield_stress import doubled as ketchup_doubled
from staunlabor.domain.experiments.yield_stress import figures as ketchup_figures
from staunlabor.domain.experiments.yoyo_despin import figures as despin_figures
from staunlabor.domain.experiments.zeeman_splitting import figures as zeeman_figures
from staunlabor.domain.experiments.zero_knowledge import borders as zeroknowledge_borders
from staunlabor.domain.experiments.zero_knowledge import covered as zeroknowledge_covered
from staunlabor.domain.experiments.zero_knowledge import figures as zeroknowledge_figures
from staunlabor.domain.experiments.zero_knowledge import invented_tape as zeroknowledge_invented_tape
from staunlabor.domain.experiments.zero_knowledge import play_on as zeroknowledge_play_on
from staunlabor.domain.experiments.zero_knowledge import real_tape as zeroknowledge_real_tape
from staunlabor.domain.experiments.zero_knowledge import seen as zeroknowledge_seen
from staunlabor.domain.experiments.zip_fastener import figures as zipper_figures
from staunlabor.domain.experiments.zip_fastener import opening_mm as zipper_opening_mm
from staunlabor.domain.experiments.zip_fastener import place as zipper_place
from staunlabor.domain.experiments.zip_fastener import teeth as zipper_teeth

__all__ = [
    "ACUITY_RAD",
    "BLOCK_HEIGHT_M",
    "BLOCK_LENGTH_M",
    "COUNTERCURRENT_MEASURED_W",
    "EXHIBIT_BLOCKS",
    "EXHIBIT_HEIGHT_M",
    "EXHIBIT_PLATES",
    "EYE",
    "FIRSTNUMBER_TRUTHS",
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
    "INK_DLA_DIMENSION",
    "LASER_NM",
    "METER_RANGE_A",
    "MODE_ROOT",
    "STEEL",
    "TABLE_TENNIS",
    "TAXINUMBERS_HISTORY",
    "WATER_DROP",
    "WAVELENGTHS_NM",
    "WETBULB_MEASURED",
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
    "SnowCrystal",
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
    "aberration_figures",
    "acoustic_figures",
    "activecarbon_figures",
    "adaptivemirror_figures",
    "adder_figures",
    "adder_way",
    "adder_wide",
    "aeolian_figures",
    "afterimage_figures",
    "airbag_figures",
    "airless_figures",
    "album_collect",
    "album_contents",
    "album_each",
    "aluminium_figures",
    "ammonia_figures",
    "analemma_figures",
    "angle_deg",
    "antibody_figures",
    "antibody_moment",
    "antikythera_figures",
    "antimatter_figures",
    "ants_figures",
    "arch_thrust",
    "archimedes_figures",
    "archimedes_shares",
    "arcs_figures",
    "areas_figures",
    "ashcloud_climb",
    "ashcloud_figures",
    "asteroid_ahead_km",
    "asteroid_figures",
    "asteroid_flyby",
    "atomclock_figures",
    "atomhop_figures",
    "atommilk_figures",
    "attentionblink_figures",
    "attentionblink_row",
    "attentionblink_session",
    "attentionblink_span",
    "attentionblink_tally",
    "aurora_figures",
    "avalanche_figures",
    "axis_height_m",
    "axis_slope",
    "babble_copied",
    "babble_followers",
    "babble_known_share",
    "babble_spread",
    "babble_text",
    "bakingpowder_figures",
    "ball_bounces",
    "ball_state",
    "ballbearing_figures",
    "ballistic_figures",
    "balloon_figures",
    "balmer_figures",
    "banana_figures",
    "bandgap_figures",
    "bandit_figures",
    "bankedcurve_figures",
    "barberpole_figures",
    "barcode_bars",
    "barcode_change",
    "barcode_check_digit",
    "barcode_iban_remainder",
    "barcode_mends",
    "barcode_module_of",
    "barcode_passes",
    "barcode_products",
    "barcode_shares",
    "barcode_swap_passes",
    "barcode_swapped",
    "barcode_weighed",
    "baseisolation_figures",
    "bat_chase",
    "bat_figures",
    "bat_pitch_course",
    "bat_range_m",
    "batterycar_figures",
    "bayestest_crowd",
    "bayestest_figures",
    "beam_dipole_field_t",
    "beat_s",
    "beats_figures",
    "beats_loudness",
    "beats_sound",
    "beerfoam_figures",
    "bell_throw_z_m",
    "benford_significand",
    "benford_tally",
    "betadecay_figures",
    "bicycle_figures",
    "bicycle_stable",
    "bicyclegears_figures",
    "bicyclepump_figures",
    "bikecomputer_figures",
    "bikedynamo_figures",
    "billionbeats_figures",
    "billionbeats_herd",
    "billionbeats_law",
    "bimetal_figures",
    "binding_figures",
    "binocular_gap",
    "bird_measured_interval_s",
    "birdwire_figures",
    "birthday_birthdays",
    "birthday_chances",
    "birthday_date_of",
    "birthday_first_match",
    "blackhole_figures",
    "blindspot_mm_per_px",
    "blindspot_side",
    "blinkers_figures",
    "blinkers_moment",
    "blockchain_blocks_to_wait",
    "blockchain_catch_up",
    "blockchain_figures",
    "blockchain_stages",
    "blocks_digits_hits",
    "blocks_doubles_hits",
    "blocks_figures",
    "blocks_for_reach",
    "bloodflow_figures",
    "bloodtype_figures",
    "bloodtype_suits",
    "boatlift_figures",
    "boatwalk_figures",
    "boatwalk_run",
    "bolas_figures",
    "boltstretch_figures",
    "bombtest_course",
    "bombtest_fates",
    "bombtest_figures",
    "bone_figures",
    "bonfire_figures",
    "boom_figures",
    "boomerang_figures",
    "bottles_figures",
    "boubakiki_deal",
    "boubakiki_figures",
    "boubakiki_loudness",
    "boubakiki_survey",
    "bounce_figures",
    "bounces",
    "bow_figures",
    "bowed_string_figures",
    "bowlinghook_figures",
    "brakes_figures",
    "bridges_attempts",
    "bridges_counts",
    "bridges_letters",
    "bridges_net_of",
    "bridges_odd",
    "bridges_pieces",
    "bridges_route",
    "bridges_shortest",
    "bridges_starts",
    "bridges_twice",
    "bridges_ways",
    "brokenline_figures",
    "brownian_normals",
    "brownian_relaxation_s",
    "brownian_spread_um",
    "browning_figures",
    "bubblecolours_figures",
    "bubbles_figures",
    "bucket_figures",
    "buffer_capacity",
    "buffer_figures",
    "bungee_figures",
    "cabbage_figures",
    "cableecho_figures",
    "cablereel_figures",
    "cablestay_figures",
    "cablestay_stays",
    "caesar_chances",
    "caesar_commonest_shifts",
    "caesar_crack",
    "caesar_fewest",
    "caesar_random_letters",
    "camera_figures",
    "candle_figures",
    "candle_per_gram",
    "candlesync_advance",
    "candlesync_begin",
    "candlesync_breath",
    "candlesync_reading",
    "candlesync_settled",
    "canedge_figures",
    "cannon_drop",
    "cannon_figures",
    "cannon_launch",
    "capstan_figures",
    "capturefish_chances",
    "capturefish_corrected",
    "capturefish_estimate",
    "capturefish_figures",
    "capturefish_haul",
    "capturefish_limits",
    "carballoon_figures",
    "carbondioxide_figures",
    "cardhouse_figures",
    "cart_pole_find_path",
    "cart_pole_largest_eigenvalue",
    "cart_pole_least_rate_hz",
    "cart_pole_most_latency_s",
    "cart_pole_path_limits",
    "cart_pole_polish",
    "cart_pole_riccati_residual",
    "cart_pole_solve_planned",
    "cart_pole_top_weight",
    "cat_figures",
    "catalyst_figures",
    "catseye_figures",
    "catseye_ray_path",
    "caustic_crossing",
    "cdrainbow_figures",
    "cdrainbow_glow",
    "cellar_figures",
    "cellar_left_after",
    "cellsize_figures",
    "cepheid_figures",
    "chain_figures",
    "chair_analysis",
    "chairoplane_figures",
    "chalksqueak_figures",
    "chandler_figures",
    "changeblind_figures",
    "changeblind_found_by",
    "changeblind_found_by_chance",
    "changeblind_sitting",
    "chaosgame_fern",
    "chaosgame_figures",
    "chaosgame_jumps",
    "chemgarden_figures",
    "cherenkov_figures",
    "chill_freeze_minutes",
    "chimneyfall_fall",
    "chirp_figures",
    "chladni_driven_modes",
    "chocolate_rebuilt_by_seeds",
    "chromatography_figures",
    "churchbell_figures",
    "cicadas_figures",
    "cicadas_lineup",
    "circuit_energies",
    "circuit_figures",
    "circuit_state",
    "clarinet_figures",
    "clingballoon_figures",
    "cloak_figures",
    "clothesline_figures",
    "cloud_alphas",
    "cloud_figures",
    "cloud_half_distance_m",
    "cloud_track",
    "cloudcharge_figures",
    "clutch_figures",
    "coastline_figures",
    "cocktail_figures",
    "codon_compare",
    "coffeering_evaporation",
    "coffeering_figures",
    "coffeering_place",
    "coffeespill_figures",
    "coil_analysis",
    "collider_figures",
    "colour_lamp",
    "colour_matching",
    "colour_on_screen",
    "colour_seen",
    "colour_tristimulus",
    "colourblind_figures",
    "comet_figures",
    "compass_figures",
    "compost_figures",
    "compton_figures",
    "concerthall_figures",
    "concrete_course",
    "concrete_cube",
    "concrete_figures",
    "condensate_figures",
    "conics_at_spot",
    "conics_figures",
    "consonance_figures",
    "contact_factor",
    "contact_flux_w_m2",
    "contact_melted_share",
    "contact_radius_m",
    "contrail_figures",
    "contrastchart_both_hills",
    "contrastchart_figures",
    "contrastchart_level_at",
    "contrastchart_outline",
    "convection_neutral_rayleigh",
    "convection_shape",
    "conveyor_figures",
    "conveyor_moment",
    "conway_figures",
    "coolingfins_best_fins",
    "coolingfins_curve",
    "coolingfins_figures",
    "coolingtower_figures",
    "coolingtower_heat_price",
    "coolingtower_plant",
    "coolroof_figures",
    "coolroof_surface_c",
    "copier_figures",
    "copies_dilution_round",
    "copies_figures",
    "copies_light_round",
    "copies_run",
    "copies_tenfold_rounds",
    "core_arrivals",
    "core_figures",
    "core_globe",
    "core_shadow",
    "coriolis_leaves_s",
    "corkpop_figures",
    "corkpop_moment",
    "corridor_figures",
    "corrugated_figures",
    "cosmicglow_figures",
    "couette_figures",
    "couette_onset",
    "countatoms_figures",
    "countatoms_modern",
    "countercurrent_figures",
    "countersteer_figures",
    "coupled_swing",
    "coupling",
    "couplings",
    "crackedglass_by_thickness",
    "crackedglass_figures",
    "crackedglass_moment",
    "cradle_impact",
    "crane_figures",
    "crater_figures",
    "cricket_figures",
    "crowding_figures",
    "crowding_span",
    "crowding_trial_ratio",
    "crown_figures",
    "cruising_figures",
    "crust_bake",
    "crystal_figures",
    "crystalgrow_figures",
    "cueball_figures",
    "cup_level",
    "cupphone_figures",
    "curie_figures",
    "curling_figures",
    "curling_track",
    "curvedtrack_figures",
    "cutdiamond_figures",
    "cutdiamond_marked",
    "cutdiamond_mean_front",
    "cycloid_through",
    "cycloidpendulum_figures",
    "cyclotron_figures",
    "cyclotron_place",
    "cylinder_figures",
    "dam_figures",
    "dambreak_depth_at",
    "dambreak_figures",
    "dambreak_moment",
    "dance_run",
    "dancingpair_figures",
    "darkadapt_figures",
    "darkadapt_moment",
    "darkmatter_figures",
    "darkroom_figures",
    "databump_figures",
    "daylength_figures",
    "deadball_figures",
    "decaf_figures",
    "decaf_left_pct",
    "decay_continuous",
    "decibel_figures",
    "defib_figures",
    "degrees_per_hour",
    "delayedrover_drive",
    "delayedrover_figures",
    "delayedrover_outcome",
    "depth_base_for_m",
    "depth_disparity_curve",
    "depth_reach_curve",
    "descent_figures",
    "despin_figures",
    "diamond_figures",
    "diaper_course",
    "diaper_figures",
    "diaper_uptake",
    "dice_average",
    "dice_standard_error",
    "dilemma_figures",
    "dimmer_figures",
    "disc_figures",
    "distantthunder_figures",
    "diver_bubble_m3",
    "diver_figures",
    "diver_hover_depth_m",
    "diver_lift_n",
    "diver_run",
    "diver_step",
    "dizzy_figures",
    "dnathread_figures",
    "docking_figures",
    "docking_fly",
    "docking_meets_s",
    "dome_figures",
    "dome_forces",
    "domino_growth_figures",
    "doorbell_figures",
    "doorbell_trace",
    "doorhandle_current_a",
    "doorhandle_energy_mj",
    "doorhandle_figures",
    "doorhandle_gap_mm",
    "doorhandle_shock",
    "doorhandle_voltage_kv",
    "doors_game",
    "doors_standard_error",
    "doorviewer_figures",
    "doppler_mach",
    "doppler_pitch_hz",
    "doppler_window_s",
    "dose_figures",
    "double_mode_rates",
    "downjacket_figures",
    "drain_figures",
    "drake_civilizations",
    "drake_draw",
    "drake_expected",
    "drake_odds",
    "drake_tally",
    "dram_figures",
    "dram_weak_cells",
    "drawers_figures",
    "drawers_ladder",
    "drift_begin",
    "drift_breed",
    "drift_figures",
    "drift_flies",
    "drift_outlook",
    "driftillusion_figures",
    "drone_craft",
    "drone_outcome",
    "drone_run",
    "dropjet_figures",
    "drum_driven",
    "drum_figures",
    "drum_last_flash_s",
    "drum_nodal_diameters",
    "drum_shares",
    "drum_struck_swing",
    "dry_rate",
    "dtmf_figures",
    "dtmf_tries",
    "dustcyclone_figures",
    "dyecolour_figures",
    "earbones_figures",
    "earpop_figures",
    "earpop_moment",
    "earthbulge_core_for",
    "earthbulge_figures",
    "easter_cycle",
    "easter_figures",
    "easter_next_apart",
    "easter_often",
    "ebbinghaus_figures",
    "ecg_arrow",
    "ecg_figures",
    "ecg_leads",
    "ecg_potentials",
    "echo_cross",
    "echo_plane",
    "echo_round_trip",
    "echo_spectrum",
    "echo_sweep",
    "echo_trace",
    "echosounder_across",
    "echosounder_figures",
    "eclipse_figures",
    "edgedetect_figures",
    "edgedetect_filtered",
    "edgedetect_picture",
    "editdistance_figures",
    "eggcatch_figures",
    "eggshell_figures",
    "eggspin_figures",
    "eggstrength_figures",
    "einsteindehaas_figures",
    "electriceel_figures",
    "electricfence_figures",
    "electrolysis_advance",
    "electrolysis_figures",
    "electromagnet_figures",
    "electron_figures",
    "electroplating_figures",
    "elephant_figures",
    "ellipk",
    "elnino_figures",
    "emptyforce_figures",
    "engine_figures",
    "entangled_figures",
    "entangled_joint",
    "entangled_lab_win",
    "entangled_luck",
    "entangled_note_same",
    "entangled_plan_wins",
    "entangled_round_at",
    "entangled_same_chance",
    "entangled_tally",
    "entropy_blocks",
    "entropy_code_of",
    "entropy_text_figures",
    "enzyme_advance",
    "enzyme_begin",
    "enzyme_figures",
    "enzyme_full_equations",
    "enzyme_jar_minutes",
    "epicycle_figures",
    "epidemic_figures",
    "equalloud_contour",
    "equalloud_figures",
    "eratosthenes_figures",
    "escalator_curve",
    "escalator_figures",
    "escalator_lanes",
    "escalator_moment",
    "escapement_figures",
    "escapement_swing_at",
    "eulersolid_body",
    "eulersolid_figures",
    "eulersolid_shares",
    "even_stack",
    "exchange_share",
    "exhibit",
    "expandingspace_figures",
    "expandingspace_spans",
    "explorer_figures",
    "eye_figures",
    "eyejump_faster_ms",
    "eyejump_figures",
    "eyejump_ticking",
    "eyesteps_figures",
    "faintsmell_figures",
    "faintsmell_rungs",
    "fall_acceleration",
    "fallinglight_figures",
    "falseclimb_figures",
    "fanboat_figures",
    "fanboat_push_share",
    "fanboat_way_m",
    "faraday_figures",
    "faradaywaves_figures",
    "fastestslide_figures",
    "feel_figures",
    "figures",
    "film_radius_at",
    "film_tears",
    "findred_figures",
    "fingerball_figures",
    "fingerprint_errors",
    "fingerprint_scores",
    "fireflame_figures",
    "firefly_figures",
    "firstgirl_children",
    "firstgirl_expected",
    "firstgirl_village",
    "firstnumber_groups",
    "firstnumber_measured",
    "firstnumber_own_pull",
    "firstnumber_wheel",
    "flag_bulge",
    "flag_figures",
    "flag_push",
    "flamecolour_figures",
    "flashcharge_figures",
    "flashlag_answers",
    "flashlag_course",
    "flashlag_figures",
    "flashlag_measured_ms",
    "flashlag_off_middle_pct",
    "flashlag_way_ms",
    "flashmemory_crossings",
    "flashmemory_figures",
    "flashmemory_wait_s",
    "fleajump_figures",
    "flettner_figures",
    "flicker_figures",
    "flock_ceiling",
    "flock_chance_order",
    "flock_long_run",
    "flock_order",
    "flock_seen_within",
    "flock_start",
    "flock_startled",
    "flock_step",
    "flock_watched",
    "fluorescence_figures",
    "fluteholes_figures",
    "flutter_figures",
    "flux_linkage",
    "flytrap_charge",
    "flytrap_closing",
    "flytrap_cross_bend",
    "flytrap_left_s",
    "flytrap_longest_gap_s",
    "flytrap_natural_bend",
    "flytrap_shuts_s",
    "flytrap_touches_needed",
    "fmradio_figures",
    "foehn_figures",
    "fogmirror_figures",
    "folding_figures",
    "followinggaze_figures",
    "foodenergy_figures",
    "footbridge_figures",
    "forceplate_figures",
    "forearm_figures",
    "forecast_figures",
    "forest_spread",
    "forest_sweep",
    "forgetting_figures",
    "fork_frequency_hz",
    "forks_swing_rad",
    "foucault_period_s",
    "foucault_position",
    "fourcolours_atlas",
    "fourcolours_before",
    "fourcolours_clashes",
    "fourcolours_fewest",
    "fourcolours_listed",
    "fourcolours_paint",
    "fourcolours_search",
    "fourcolours_unlucky",
    "fourcolours_ways",
    "fovea_figures",
    "fpu_figures",
    "fpu_run",
    "freekick_figures",
    "freereturn_figures",
    "freereturn_misses",
    "freethrow_figures",
    "frets_figures",
    "frets_misses",
    "frets_places_mm",
    "fridgeopen_figures",
    "fridgeopen_temperature",
    "friendsfriends_befriend",
    "friendsfriends_circle",
    "friendsfriends_compare",
    "friendsfriends_draws",
    "friendsfriends_lists",
    "friendsfriends_tally",
    "frisbee_figures",
    "front_parcel_c",
    "fuelcell_figures",
    "full_turn_h",
    "fundy_figures",
    "fuse_figures",
    "fuse_temperatures",
    "fusion_figures",
    "gammaspec_figures",
    "gasgenerator_figures",
    "gasgenerator_moment",
    "gaslimits_aired_pct",
    "gaslimits_figures",
    "gasspeeds_figures",
    "gasthermometer_flasks",
    "gasthermometer_moment",
    "gaussgun_figures",
    "gears_figures",
    "gecko_figures",
    "geiger_figures",
    "geostation_figures",
    "geyser_erupting",
    "geyser_figures",
    "geyser_threshold_w",
    "giantswing_figures",
    "girder_figures",
    "glacier_figures",
    "glacier_film_years",
    "glacier_shape",
    "glacier_speed_m_a",
    "glancecount_answers",
    "glancecount_dots",
    "glancecount_figures",
    "glancecount_session",
    "glancecount_tally",
    "glass_figures",
    "glass_nodes_rad",
    "glassbreak_figures",
    "glassbreak_moment",
    "glassfibre_figures",
    "glassfibre_moment",
    "glassmaking_figures",
    "glasstear_figures",
    "glory_figures",
    "glory_light",
    "glow_figures",
    "glow_screen",
    "glow_shared_out",
    "glowstick_figures",
    "glugging_figures",
    "goggles_figures",
    "goldenratio_figures",
    "goldfoil_figures",
    "goldfoil_measured_scale",
    "goldfoil_potential_mev",
    "goldilocks_figures",
    "golfball_figures",
    "golfswing_figures",
    "gomboc_figures",
    "gong_deflection_m",
    "gong_figures",
    "gps_figures",
    "granitefountain_figures",
    "graphite_figures",
    "graphite_hump_m",
    "graphite_window",
    "gravitypendulum_figures",
    "gravitytunnel_figures",
    "greenflash_figures",
    "greenhouse_figures",
    "groups_at",
    "grover_figures",
    "guess_band",
    "guess_beaten",
    "guess_within",
    "guitarpickup_figures",
    "gunshot_figures",
    "gunshot_moment",
    "gyro_nutation",
    "gyro_precession",
    "gyro_suitcase_torque",
    "gyrocar_figures",
    "hailstone_figures",
    "halfmoon_figures",
    "hall_figures",
    "halo_figures",
    "halo_glints",
    "hammerthrow_figures",
    "hamming_cousins",
    "hamming_figures",
    "hamming_send",
    "handwarmer_course",
    "handwarmer_figures",
    "handwarmer_moment",
    "hanoi_figures",
    "harddisk_fetch",
    "harddisk_figures",
    "harmonic_stack",
    "harmonograph_draw",
    "harmonograph_figures",
    "hattile_count",
    "hattile_fit",
    "hawaii_best",
    "hawaii_figures",
    "hawaii_line",
    "hawaii_oldest_ma",
    "hawaii_satellite",
    "hawaii_summit_m",
    "headon_figures",
    "hearingage_figures",
    "heart_figures",
    "heatpack_figures",
    "heatpipe_figures",
    "heatpump_figures",
    "heavywall_figures",
    "heavywater_figures",
    "height_at",
    "helicopter_figures",
    "helicopter_step",
    "helium_figures",
    "heliumvoice_figures",
    "herdimmunity_hundred",
    "herdimmunity_outbreak",
    "herdimmunity_reproduction",
    "herdimmunity_tenths",
    "herdimmunity_threshold",
    "herdimmunity_town",
    "hermann_eccentricity_path",
    "hermann_filtered",
    "hermann_picture",
    "hermann_profile",
    "hibernate_figures",
    "hibernate_moment",
    "hiddenplanet_figures",
    "hiddenplanet_picture",
    "highestmountain_figures",
    "highjump_figures",
    "highjump_pose",
    "hollowwire_curve",
    "hollowwire_figures",
    "hollowwire_layers",
    "hollowwire_steady_share",
    "hologram_figures",
    "homopolar_figures",
    "honeycoil_curve",
    "honeycoil_figures",
    "honeycoil_hanging",
    "honeycomb_figures",
    "hopf_rho",
    "horsecart_figures",
    "horsecart_travel",
    "hose_figures",
    "hose_loci",
    "hotspot_figures",
    "hotspot_hottest_m",
    "hourglass_figures",
    "hover_figures",
    "hubble_figures",
    "hubble_redshift",
    "hubble_seen",
    "hummingbird_figures",
    "hundredflood_band",
    "hundredflood_level",
    "hundredflood_outlook",
    "hundredflood_record",
    "hundredflood_street",
    "hundredprisoners_distribution",
    "hundredprisoners_figures",
    "hundredprisoners_finders",
    "hundredprisoners_loops",
    "hundredprisoners_path",
    "hundredprisoners_slips",
    "hundredprisoners_won",
    "hurricane_figures",
    "hurricane_way",
    "hybrid_figures",
    "hydrogenline_figures",
    "hydrogenstore_compare",
    "hydrogenstore_figures",
    "iceage_figures",
    "icecream_figures",
    "igloo_course",
    "igloo_figures",
    "illusorytriangle_bridge",
    "illusorytriangle_figures",
    "image",
    "impactodds_figures",
    "impactodds_history",
    "impactodds_mean_years",
    "impactodds_size_for",
    "implant_curve",
    "implant_figures",
    "impossible_figures",
    "indigo_figures",
    "indigo_moment",
    "inductionhob_figures",
    "inductor_flux_wb",
    "inductor_total_t",
    "inertia",
    "inertia_ratio",
    "ink_newest_places",
    "ink_radius",
    "ink_words",
    "inrush_figures",
    "invisibleink_browning",
    "invisibleink_colour",
    "invisibleink_figures",
    "io_figures",
    "io_place",
    "io_tide",
    "iodineclock_figures",
    "iodineclock_moment",
    "iontrap_edge_q",
    "iontrap_figures",
    "ionwind_figures",
    "islands_begin",
    "islands_figures",
    "islands_live",
    "jacobi",
    "jam_backwards_kmh",
    "jam_calm_cars",
    "jam_calm_speed_kmh",
    "jam_exact_per_hour",
    "jam_flow_curve",
    "jam_long_run",
    "jam_start",
    "jam_step",
    "jet_axis_normal",
    "jet_axis_y",
    "jetengine_figures",
    "jetlag_figures",
    "joints",
    "jump_figures",
    "jump_push_m3_s2",
    "jump_travel_s",
    "jumpoff_figures",
    "kaleidoscope_extremes",
    "kaleidoscope_whole_parts",
    "kapitza_effective_potential",
    "kapitza_floquet_rate_top",
    "kapitza_multipliers",
    "kapitza_slow_rate_bottom",
    "kapitza_slow_rate_top",
    "karate_figures",
    "karate_motion",
    "kelvin_drops_power_w",
    "kelvin_to_spark_s",
    "ketchup_doubled",
    "ketchup_figures",
    "kettlewhistle_figures",
    "keys_cycle",
    "keys_duel",
    "keys_figures",
    "keys_work",
    "kitefly_figures",
    "knothold_figures",
    "knots_figures",
    "knuckle_figures",
    "kochisland_figures",
    "kochisland_plant",
    "kochisland_side",
    "lag_deg",
    "lagrange_figures",
    "lakeice_figures",
    "landslide_figures",
    "laser_colour",
    "laser_figures",
    "laser_pattern",
    "lasercooling_figures",
    "lasso_drift_m_s",
    "latitude_curve",
    "lavalamp_figures",
    "layerprint_figures",
    "layerprint_rims",
    "lead_deg",
    "leaf_figures",
    "leaningcoin_figures",
    "leanoff_figures",
    "leapyear_drift_days",
    "leapyear_figures",
    "led_figures",
    "leidenfrost_figures",
    "length_for",
    "lengths_m",
    "lensing_figures",
    "levitation_hover",
    "levers_figures",
    "libration_figures",
    "liftweight_figures",
    "lightmill_figures",
    "lightmill_spin",
    "lightning_figures",
    "lights_alone",
    "lights_figures",
    "lights_solve",
    "lightsail_figures",
    "lightstring_figures",
    "limescale_figures",
    "limescale_saturated",
    "linkage_figures",
    "liquefaction_figures",
    "liquidnitrogen_course",
    "liquidnitrogen_figures",
    "liquefaction_profile",
    "lithium_figures",
    "locate_figures",
    "lock_by_pins",
    "lock_figures",
    "longjump_figures",
    "longrail_figures",
    "loop_figures",
    "lottery_advance",
    "lottery_figures",
    "loudspeaker_figures",
    "lowest_orbit_hz",
    "lows_figures",
    "lows_path",
    "lumens_figures",
    "lung_figures",
    "lyapunov",
    "machbands_figures",
    "magdeburg_figures",
    "magiceye_figures",
    "magicmug_figures",
    "magicmug_moment",
    "maglev_current_share",
    "maglev_figures",
    "magnetswitch_figures",
    "magnitude_figures",
    "mandelbrot_figures",
    "mandelbrot_julia",
    "mandelbrot_orbit",
    "mandelbrot_picture",
    "mapleseed_along",
    "mapleseed_figures",
    "mapleseed_flat_at",
    "mapleseed_spinning_at",
    "mars_figures",
    "marsday_figures",
    "mask_eye_points",
    "mask_gap_path_arcmin",
    "mask_turn_path_deg",
    "masking_figures",
    "massspec_figures",
    "matching_answered",
    "matching_asks",
    "matching_crowd",
    "matching_drawn",
    "matching_most_asks",
    "matching_most_rounds",
    "matching_places",
    "matching_rather",
    "matching_stable",
    "matching_to_the_end",
    "matchstick_figures",
    "mayonnaise_figures",
    "meander_figures",
    "megaphone_figures",
    "memorywire_figures",
    "memorywire_moment",
    "mentalrotation_faces",
    "mentalrotation_figures",
    "mentalrotation_fit",
    "mentalrotation_session",
    "mentalrotation_turned_back",
    "mercury_figures",
    "metamer_figures",
    "metamer_settle",
    "meteor_figures",
    "metronomes_in_step_s",
    "microphone_figures",
    "microscope_figures",
    "microscopelimit_figures",
    "microwave_figures",
    "millikan_figures",
    "mirrormolecule_figures",
    "mirrormolecule_tally",
    "mirrorswap_figures",
    "misjudge_figures",
    "miss_deg",
    "missingpiece_choices",
    "missingpiece_figures",
    "mobile_figures",
    "mode_rates",
    "moire_dark_bands_m",
    "molecules_look",
    "molecules_push_for",
    "moon_energies_j_kg",
    "moon_leg_push",
    "moon_stride",
    "moonbrake_figures",
    "moonface_figures",
    "moonillusion_figures",
    "moonillusion_mean_pct",
    "moonmirror_figures",
    "moonmirror_tally",
    "moonresonance_figures",
    "moonresonance_run",
    "moonresonance_sky",
    "moseley_drift",
    "moseley_figures",
    "moseley_strides",
    "moth_figures",
    "moth_genes_of",
    "moth_hidden",
    "moth_next_year",
    "moth_pale_floor",
    "moth_race",
    "moth_run",
    "moth_seen",
    "motionsilence_factor",
    "motionsilence_figures",
    "motionsilence_passages",
    "motionsilence_starts",
    "mountain_figures",
    "mountain_parcel_at",
    "mozart_hz",
    "mozart_naive",
    "mozart_notes",
    "mozart_performance",
    "mozart_waltz",
    "mozart_waltz_chance",
    "mpemba_figures",
    "mpemba_sweep",
    "mri_figures",
    "muon_figures",
    "muscle_figures",
    "nearest_ratio",
    "neckercube_figures",
    "neckercube_run",
    "neptune_figures",
    "neptune_reading",
    "neptune_search",
    "neptune_valley",
    "nerve_figures",
    "nerve_profile_at",
    "neutrino_figures",
    "neutronbrake_figures",
    "neutronstar_figures",
    "newtonprism_figures",
    "nightdark_figures",
    "noisewall_figures",
    "nuclearbattery_figures",
    "numberlock_chances",
    "numberlock_dial",
    "numberlock_figures",
    "numbersound_figures",
    "nylonrope_figures",
    "oberth_at",
    "oberth_figures",
    "oceancurrent_figures",
    "oilfilm_figures",
    "oloid_edges",
    "oloid_placed",
    "oloid_segment",
    "orbit",
    "orbit_angular_momentum_per_kg",
    "orbit_at",
    "orbit_grazing_speed_m_s",
    "orbitals_figures",
    "origami_figures",
    "origin_figures",
    "osmosis_figures",
    "outcome",
    "outside",
    "overshootdot_answers",
    "overshootdot_figures",
    "overshootdot_laboratory",
    "overshootdot_plan",
    "overshootdot_shift_pct",
    "overshootdot_tally",
    "overshootdot_way_ms",
    "overtone_figures",
    "oximeter_figures",
    "oxygen_figures",
    "oxygen_standard",
    "ozone_figures",
    "ozone_step",
    "packing_attempt",
    "packing_look",
    "padlock_contest",
    "padlock_figures",
    "padlock_long_lock",
    "padlock_round_trip",
    "pagerank_figures",
    "pairmaking_figures",
    "papersize_figures",
    "papertowel_figures",
    "parachute_fall",
    "parachute_steady_m_s",
    "parallax_figures",
    "parallax_star",
    "parrondo_figures",
    "patina_figures",
    "peas_chances",
    "peas_children",
    "peas_crop",
    "peas_figures",
    "peas_scatter",
    "peas_unseen",
    "pedal_figures",
    "peg_step",
    "peltier_figures",
    "peltier_plates",
    "peltier_prices",
    "penguin_figures",
    "penrose_figures",
    "penrose_substitution",
    "penrose_vertices",
    "perceptron_board",
    "perceptron_curve",
    "perceptron_done",
    "perceptron_fresh",
    "perceptron_go_on",
    "perceptron_joined",
    "perceptron_layered",
    "perceptron_lengths",
    "perceptron_margin",
    "perceptron_most",
    "perceptron_order",
    "perceptron_own",
    "perceptron_reach",
    "perceptron_right_on",
    "perceptron_shown",
    "perihelion_figures",
    "perihelion_place",
    "perihelion_pulls",
    "period_factor",
    "period_s",
    "periodic_figures",
    "permafrost_day",
    "permafrost_figures",
    "phases_figures",
    "phi_figures",
    "phonebooks_figures",
    "phonebooks_ladder",
    "phonebooks_sheet_n",
    "photochrom_figures",
    "photoeffect_figures",
    "photoeffect_leaves_with_ev",
    "photoeffect_millikan_v",
    "photometer_figures",
    "photonkey_figures",
    "pi_dates_found",
    "piezolighter_across_v",
    "pianoanswers_answers",
    "pianoanswers_beside_db",
    "pianoanswers_figures",
    "pianoanswers_voice_levels",
    "piezolighter_figures",
    "pipes_cents",
    "pipes_motion_share",
    "pipes_normal_diameter_m",
    "pipes_pressure_share",
    "pisa_figures",
    "pistolshrimp_figures",
    "pistolshrimp_run",
    "piston_figures",
    "pitchfinder_figures",
    "pitchfinder_tally",
    "pixels_block_bits",
    "pixels_first_waves",
    "pixels_forward",
    "pixels_inverse",
    "pixels_picture",
    "pixels_result",
    "pixels_rounded",
    "pixels_saved",
    "pixels_steps_at",
    "pixels_strengths_of",
    "plane_deg",
    "planeholes_figures",
    "planetary_figures",
    "plasticsort_figures",
    "plate_figures",
    "plate_motion",
    "platform_figures",
    "pluck_corners",
    "pluck_figures",
    "pluck_heard",
    "pluck_ring_down",
    "pluckpoint_figures",
    "plumbline_figures",
    "pointwalker_figures",
    "polarwater_figures",
    "polling_gather",
    "polling_margin",
    "polling_outlook",
    "polling_poll",
    "polymer_figures",
    "position",
    "positron_figures",
    "potlid_course",
    "potlid_figures",
    "precedence_figures",
    "precession_figures",
    "predator_figures",
    "primes_counted",
    "primes_digits",
    "primes_estimate",
    "primes_integral",
    "primes_missing",
    "primes_sieve",
    "prong_mode_shape",
    "propeller_figures",
    "protonmass_figures",
    "pulleys_figures",
    "pulsar_figures",
    "pulse_figures",
    "pulse_fit",
    "pulse_front",
    "pulse_ring_km",
    "pumping_figures",
    "pupil_figures",
    "pupil_fit",
    "pythagoras_boxes",
    "pythagoras_figures",
    "pythagoras_pour",
    "pythagoras_sheared",
    "qrcode_figures",
    "quake_figures",
    "quantumdice_figures",
    "quantumdice_mirror",
    "quantumdice_watch",
    "quantumdot_figures",
    "quantumzeno_figures",
    "quantumzeno_found",
    "quantumzeno_moment",
    "quartz_figures",
    "queens_clashes",
    "queens_completions",
    "queens_forms",
    "queens_free",
    "queens_levels",
    "queens_next_solution",
    "queens_placements",
    "queens_solutions",
    "queens_step",
    "queens_to_the_end",
    "queue_chance_people",
    "queue_course",
    "queue_day",
    "queue_erlang_c",
    "queue_even_people",
    "queue_figures",
    "queue_so_far",
    "queue_steps",
    "quicksand_figures",
    "race_entries",
    "race_valley",
    "racket_energy_drift",
    "racket_figures",
    "racket_polhode",
    "racket_rotate",
    "radio_figures",
    "radon_after",
    "radon_aired",
    "radon_figures",
    "radon_reading",
    "radon_steady",
    "rail_height_m",
    "railwheel_figures",
    "rainbow_angle",
    "rainbow_exit_angle",
    "rainbow_figures",
    "rainbow_impact",
    "rainbow_index_at",
    "rainbow_profile",
    "rainbow_ray_share",
    "rainbow_ring",
    "rainbow_trace",
    "raindrop_figures",
    "rainwindow_course",
    "rainwindow_figures",
    "rainwindow_moment",
    "ram_figures",
    "ramp_bell_hz",
    "ramp_equal_bells",
    "ramp_ring_level",
    "ramp_speed_m_s",
    "randomplayer_endless",
    "randomplayer_playout",
    "randomplayer_search",
    "rattleback_contact_m",
    "rattleback_figures",
    "rattleback_gh_reversal_s",
    "rattleback_gh_spin_rad_s",
    "rattleback_gh_turns",
    "rattleback_run",
    "rattleback_tapped",
    "reaction_blue_share",
    "reaction_layer_poke",
    "reaction_layer_start",
    "reaction_layer_step",
    "reaction_layer_wipe",
    "reactionwheel_figures",
    "reactor_figures",
    "recommender_guess",
    "recommender_town",
    "rectifier_figures",
    "rectifier_moment",
    "recuperation_figures",
    "recuperation_stop_share",
    "regime",
    "reservoir_figures",
    "resistance_figures",
    "retainingwall_figures",
    "retrograde_circles",
    "retrograde_loop_for",
    "retrograde_sight",
    "reverb_figures",
    "rfid_figures",
    "rightangle_figures",
    "rijke_figures",
    "rijke_motion_share",
    "rijke_pressure_share",
    "rijke_swell",
    "ring_figures",
    "ring_from_push",
    "rings_figures",
    "risingland_figures",
    "riverstones_at",
    "riverstones_carried",
    "riverstones_fall",
    "riverstones_height",
    "riverstones_journey",
    "riverstones_settles",
    "riverstones_weight",
    "riverwave_drift",
    "riverwave_figures",
    "riverwave_moment",
    "riverwave_water",
    "roast_figures",
    "roast_run",
    "roche_figures",
    "rod_hz",
    "rod_steady_m",
    "rocketequation_figures",
    "rocketequation_slices",
    "roemer_figures",
    "roll",
    "roll_figures",
    "rollingshutter_figures",
    "rollingshutter_phase",
    "rollingshutter_picture",
    "rollingtyre_figures",
    "ropeearth_figures",
    "ropewalk_figures",
    "rotation_share",
    "roundabout_figures",
    "routefinder_average_percent",
    "routefinder_figures",
    "routefinder_search",
    "rubber_figures",
    "rubblepile_figures",
    "ruby_figures",
    "ruin_figures",
    "rulerbuzz_figures",
    "rulerbuzz_swing",
    "rulercompass_can_third",
    "rulercompass_figures",
    "rulercompass_second_point",
    "rulerdrop_fallen_mm",
    "rulerdrop_figures",
    "rulerdrop_outcome",
    "rulerdrop_wait_ms",
    "run_bicycle",
    "run_cart_pole",
    "run_chaos",
    "run_coil",
    "run_compass",
    "run_cradle",
    "run_elephant",
    "run_golfswing",
    "run_gyroscope",
    "run_hose",
    "run_metronomes",
    "run_peg",
    "run_platform",
    "run_race",
    "run_resonance",
    "run_sphere",
    "run_spraycan",
    "run_waterwheel",
    "run_well",
    "runs_longest_below",
    "runs_standing",
    "rupert_cube_map",
    "rupert_figures",
    "rust_figures",
    "rust_potential",
    "sail_figures",
    "salesman_begin",
    "salesman_board",
    "salesman_crossings",
    "salesman_go_on",
    "salesman_length",
    "salesman_lower_bound",
    "salesman_mean_length",
    "salesman_nearest",
    "salesman_shortest",
    "salesman_steps",
    "salesman_tours",
    "salesman_untangle",
    "salesman_untangled",
    "saltice_figures",
    "saltice_freezing_c",
    "saltice_ice_per_salt",
    "saltice_line_c",
    "samegrey_figures",
    "sampling_figures",
    "sandpile_figures",
    "saturnrings_figures",
    "sauna_course",
    "sauna_figures",
    "scale_figures",
    "scaling_figures",
    "screwthread_figures",
    "seasalt_figures",
    "seasons_figures",
    "seats_apportion",
    "seats_bias",
    "seats_cantons",
    "seats_election",
    "seats_losers",
    "seats_outside",
    "seats_shares",
    "seats_sizes",
    "seats_states",
    "seawater_figures",
    "secretary_figures",
    "secretary_places_so_far",
    "secretshare_cabinet",
    "secretshare_coefficients",
    "secretshare_fan",
    "secretshare_figures",
    "settle_race",
    "sevendigits_figures",
    "sewing_figures",
    "shadows_mixtures",
    "shares_figures",
    "shepard_direction",
    "shepard_figures",
    "shepard_nearest_step",
    "shielding_figures",
    "shift_course",
    "shift_figures",
    "shipgyro_figures",
    "shipwake_figures",
    "shockabsorber_figures",
    "shortestnet_figures",
    "shower_figures",
    "shrew_figures",
    "silence_figures",
    "silentchain_figures",
    "silver_figures",
    "simpson_admissions",
    "simpson_outcome",
    "singersformant_figures",
    "sinking_felt_direction",
    "siphon_figures",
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
    "sleep_figures",
    "slide",
    "slingshot_figures",
    "slinky_hanging_centre_m",
    "slinky_hanging_length_m",
    "slits_bright_m",
    "slits_dark_m",
    "slits_figures",
    "slits_intensity",
    "small_period_s",
    "smallvillages_gather",
    "smallvillages_league",
    "smallvillages_year",
    "smallworld_curve",
    "smallworld_letters",
    "smallworld_measure",
    "smallworld_moves",
    "smallworld_random_rule",
    "smallworld_ring_rule",
    "smallworld_town",
    "smallworld_way",
    "smog_figures",
    "smoke_figures",
    "smoke_flight",
    "smokefilter_figures",
    "smokefilter_left_after",
    "snake_mean_step",
    "snowball_advance",
    "snowball_balance_pct",
    "snowball_figures",
    "snowshoe_figures",
    "soap_figures",
    "soda_figures",
    "sodium_figures",
    "sofa_figures",
    "sofa_outline",
    "sofa_pose",
    "solar_figures",
    "solarstorm_figures",
    "solder_figures",
    "soliton_figures",
    "somersault_figures",
    "sorting_figures",
    "sound_drop_figures",
    "soundflash_figures",
    "soundflash_miscounted",
    "soundflash_onsets",
    "souprace_figures",
    "spaceelevator_figures",
    "spacefill_figures",
    "spacefill_pieces",
    "spacefill_walls",
    "spacejunk_figures",
    "spacethrow_figures",
    "spar_figures",
    "spark_figures",
    "spark_paschen_1889",
    "spark_pumped_pa",
    "speedyvoice_figures",
    "sphere_figures",
    "spill_rate",
    "spin",
    "spin_figures",
    "spin_up_time_s",
    "spindryer_figures",
    "spinhabitat_figures",
    "spinlaunch_figures",
    "spinner_figures",
    "spinningplate_figures",
    "spiralpass_figures",
    "splittune_figures",
    "splittune_hz",
    "splittune_near_lines",
    "splittune_played",
    "spraycan_figures",
    "spraycan_moment",
    "spraycan_rewarm_min",
    "spring_tuned_radius_m",
    "sprinkler_figures",
    "squid_figures",
    "stack_figures",
    "stack_holds",
    "stack_layers",
    "stack_overhang",
    "stackedballs_figures",
    "staging_figures",
    "staircaseswitch_figures",
    "stairclimb_figures",
    "stairs_figures",
    "stallcurrent_figures",
    "stallcurrent_outlook",
    "stallcurrent_run",
    "standbypower_figures",
    "standup_figures",
    "starcover_figures",
    "starcover_stations",
    "starlife_figures",
    "start_for",
    "start_height_m",
    "startrails_direction",
    "startrails_figures",
    "startrails_picture",
    "state_at",
    "steady_x",
    "steamburn_figures",
    "steamlocomotive_figures",
    "step_voltage_figures",
    "step_voltage_potential",
    "steppermotor_figures",
    "steppermotor_trace",
    "stereo_ears",
    "stereo_figures",
    "stethoscope_ear_db",
    "stethoscope_figures",
    "stethoscope_open_db",
    "still_figures",
    "stirling_ideal_loop",
    "stirling_loop",
    "stm_figures",
    "stone_figures",
    "stoneskip_figures",
    "stoneskip_follow",
    "stoutbubbles_figures",
    "stpetersburg_bank_value",
    "stpetersburg_buffon_mean",
    "stpetersburg_covers",
    "stpetersburg_price",
    "stpetersburg_run",
    "stpetersburg_tosses",
    "straingauge_balance",
    "straingauge_figures",
    "streetpainting_figures",
    "strider_figures",
    "string_figures",
    "string_half_waves",
    "string_strobe_m",
    "stroop_figures",
    "sugarlight_figures",
    "sugarlight_sugar_g_per_100ml",
    "sundial_hour_point",
    "sundial_least_hand_m",
    "sundial_year_curve",
    "sunflower_apart",
    "sunflower_figures",
    "sunflower_nearest",
    "sunflower_settle",
    "sunoven_after",
    "sunoven_figures",
    "sunsetlate_figures",
    "sunspots_figures",
    "sunsync_figures",
    "sunsync_hour_after",
    "sunsync_limit_km",
    "sunsync_pass_hours",
    "sunsync_place",
    "sunsync_tilt_deg",
    "superball_figures",
    "superball_place",
    "supercapacitor_figures",
    "supercapacitor_moment",
    "superconductor_bounce_m",
    "superconductor_fallen_gap_m",
    "surface",
    "surface_figures",
    "surfer_begin",
    "surfer_figures",
    "surfer_rounds",
    "surfer_shares",
    "surfer_surf",
    "surfer_toggle",
    "surfer_web",
    "suspension_figures",
    "sweetspot_figures",
    "swell_figures",
    "swell_level",
    "swell_marked",
    "swing",
    "swing_hz",
    "table_figures",
    "tablecloth_figures",
    "tapbeads_figures",
    "tapping_figures",
    "tapping_read",
    "tapping_taps",
    "taxinumbers_exact",
    "taxinumbers_reading",
    "taxinumbers_sightings",
    "taxinumbers_trial",
    "teacup_core_flow",
    "teacup_press",
    "teleportation_attempt",
    "teleportation_figures",
    "teleportation_measured_fidelity",
    "teleportation_tally",
    "telescope_figures",
    "temperament_figures",
    "temperament_voices_hz",
    "tensegrity_figures",
    "tension_figures",
    "tentpeg_figures",
    "terrella_stormer_integral",
    "teslacoil_figures",
    "teslacoil_run",
    "tesseract_cube",
    "tesseract_figures",
    "tesseract_shadow",
    "tetherball_figures",
    "thermal_spectral_radiance",
    "thermalbridge_figures",
    "thermocouple_figures",
    "thermos_figures",
    "thirdtone_figures",
    "thirdtone_moment",
    "threeflips_answer",
    "threeflips_duel",
    "threeflips_leading",
    "threeflips_match",
    "threeflips_tosses",
    "threephase_figures",
    "threephase_moment",
    "threephase_phasors",
    "threshold_deg",
    "thunder_figures",
    "thunder_rolled",
    "thunder_strike",
    "ticking_figures",
    "tidalpower_compare",
    "tidalpower_course",
    "tidalpower_figures",
    "tiredbattery_figures",
    "tides_figures",
    "tiles_offset_path_deg",
    "tiles_tilt_path_deg",
    "tiles_width_path_deg",
    "tiles_zoom",
    "timbre_figures",
    "timing_curve",
    "timpani_figures",
    "tippe_figures",
    "titration_figures",
    "titration_ph_after",
    "titration_share",
    "toast_fall",
    "toast_trials",
    "tolerance",
    "tonethroughnoise_figures",
    "topspin_figures",
    "tornado_inflow_turn_rad",
    "touch_figures",
    "towershape_figures",
    "towershape_profile",
    "trackballs_figures",
    "trampoline_figures",
    "transistor_figures",
    "transit_figures",
    "transit_piece_error",
    "transit_world",
    "trapezoid_believed_path_deg",
    "trapezoid_mullions",
    "tree_figures",
    "tree_pull_bar",
    "tree_rise_m",
    "tree_suction_m",
    "treerings_figures",
    "treewind_figures",
    "triangles_figures",
    "triangles_poses",
    "triangles_shapes",
    "triplepoint_advance",
    "triplepoint_begin",
    "triplepoint_figures",
    "triplepoint_halt",
    "triplepoint_melting_pa",
    "troxler_figures",
    "troxler_stare",
    "trumpet_figures",
    "trumpet_play",
    "truss_figures",
    "tsunami_crossing",
    "tsunami_depth_at",
    "tsunami_figures",
    "tsunami_shoaling",
    "tubelight_fate",
    "tubelight_figures",
    "tuningfork_figures",
    "tunnel_figures",
    "turing_census",
    "turing_fate",
    "turing_hydra",
    "turing_laps",
    "turing_machines",
    "turing_run",
    "turnedice_figures",
    "turning",
    "twelvecoins_answer",
    "twelvecoins_best",
    "twelvecoins_cases_left",
    "twelvecoins_fewest",
    "twelvecoins_first_weighings",
    "twelvecoins_start_marks",
    "twelvecoins_weighing",
    "twinkle_figures",
    "twist_figures",
    "twopoint_body",
    "twopoint_figures",
    "twotasks_figures",
    "twoways_figures",
    "tyrepressure_compared",
    "tyrepressure_figures",
    "tyrepressure_per_kg_cm2",
    "ultrasound_figures",
    "ultrasound_greys",
    "unstir_cranked",
    "upsidedownface_figures",
    "upsidedownface_parts_deg",
    "upwardstem_figures",
    "upwelling_figures",
    "uranium_chain_figures",
    "uraniumpellet_figures",
    "vacuum_figures",
    "vanishingdots_figures",
    "vanishingdots_minute",
    "vanishingdots_read",
    "vanishingdots_study",
    "vanishingdots_together",
    "ventriloquist_figures",
    "ventriloquist_tally",
    "ventriloquist_words",
    "venusphases_moment",
    "vertical_rate",
    "vessel_jet_path",
    "vessel_level_exact",
    "vessels_figures",
    "vformation_figures",
    "voltaic_figures",
    "vortex_figures",
    "vortex_quoted_strouhal",
    "vortex_shed",
    "vortex_vortices",
    "vote_figures",
    "vowels_figures",
    "vowels_harmonics",
    "vowels_nomogram",
    "waggle_course",
    "waggle_distance_of_m",
    "waggle_figures",
    "waggle_miss",
    "waggle_run_s",
    "wallrider_figures",
    "wander_expected_visits",
    "wander_home_by",
    "warmcity_causes",
    "warmcity_figures",
    "warmrock_figures",
    "washboard_figures",
    "watchbalance_figures",
    "watchbalance_wheel_deg",
    "water_spin",
    "waterfall_figures",
    "waterhammer_figures",
    "waterwheel_behaviour",
    "wave_figures",
    "wavepower_figures",
    "wavepower_heights",
    "weber_figures",
    "wedge_figures",
    "weighearth_figures",
    "weighearth_his_points",
    "weighearth_rest_mm",
    "weighearth_run",
    "weighearth_weigh",
    "weighinorbit_figures",
    "weighsun_figures",
    "weightless_figures",
    "welding_figures",
    "welding_paces",
    "welding_pool",
    "welding_section",
    "well_circular_period",
    "well_circular_speed",
    "well_energy",
    "wellwater_figures",
    "wetbulb_edge",
    "wetbulb_figures",
    "whalesong_figures",
    "wheel_bounce",
    "wheelbarrow_figures",
    "wheelie_figures",
    "wheels_cut_m",
    "wheels_road_slope",
    "whichthread_figures",
    "whipcrack_figures",
    "whirl_branches",
    "whirl_chain_speeds",
    "whirl_figures",
    "whisper_lift",
    "whisper_real_lift",
    "white_pattern",
    "whitedwarf_figures",
    "whitering_by_ratio",
    "whitering_figures",
    "wholewords_course",
    "wholewords_flash",
    "wholewords_next_show_ms",
    "wholewords_push",
    "wholewords_session",
    "widest_gap",
    "wifihole_figures",
    "window_through",
    "windowglass_figures",
    "windturbine_figures",
    "wine_course",
    "wine_curve",
    "wine_figures",
    "wine_profile",
    "wing_figures",
    "wire_figures",
    "wobble_figures",
    "wordlist_curve",
    "wordlist_drawn",
    "wordlist_figures",
    "wordlist_tally",
    "wordvectors_reckon",
    "wordvectors_score",
    "worldmap_figures",
    "xraytube_figures",
    "xylophone_figures",
    "xylophone_melody",
    "xylophone_thickness_share",
    "xylophone_tuned",
    "yeast_figures",
    "yeast_per_unit",
    "yoyo_figures",
    "zebra_figures",
    "zeeman_figures",
    "zeroknowledge_borders",
    "zeroknowledge_covered",
    "zeroknowledge_figures",
    "zeroknowledge_invented_tape",
    "zeroknowledge_play_on",
    "zeroknowledge_real_tape",
    "zeroknowledge_seen",
    "zip_figures",
    "zipper_figures",
    "zipper_opening_mm",
    "zipper_place",
    "zipper_teeth",
    "zircon_figures",
    "firewalk_figures",
    "password_figures",
]
