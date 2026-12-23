"""Write what the engine answers for the experiments' two simulations, so the
browser can be held to it: `frontend/src/features/experiments/simulate/engine-cases.json`.

The pendulum (`pendulum.py`, the block the swinging exhibits stand on) and the
pendulum wave's tuning (`wave.py`) are written here too: Jacobi's functions,
the exact angle, a stepped swing, the row's lengths and lags.

The ball in the hanging sphere and the magnet car on its ramps answer a hand
sixty times a second, and the race's balls in their pit are a time loop the
API's budget has no room for, so they run in the browser
(`frontend/src/features/experiments/simulate/sphere.ts`, `coil.ts`), ported
from `domain/experiments/sphere.py`, `coil.py` and `platform.py`. A port is only as good as
the check that it still says what the original says; this script is the
original's half of that check, the course's way (`write-dynamics-cases.py`):
it runs the engine on a handful of cases — a sweep, a jump, a hollow ball, a
swing along a line, a ball started on its orbit; the press rule, the buttons
the wrong way round, a late and an early hand, an open coil, nobody pressing,
a recorded visitor, another build — and writes every figure and a thinned copy
of every curve. `simulate.test.ts` runs the port on the same inputs and
compares; `tests/unit/test_experiments_browser.py` fails the backend suite when
the engine no longer writes this file as it stands.

The runs are shorter than a visitor's: long enough to cross every branch (a
capture into the orbit, a top reached, a car trapped), short enough that both
halves of the check take seconds.

Run from `backend/`:

    uv run python ../scripts/write-experiments-cases.py

Pure arithmetic and a file write: no database, no settings, nothing random.
"""

from __future__ import annotations

import hashlib
import importlib
import itertools
import json
import math
import sys
from dataclasses import asdict, replace
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
# `backend/` is not an installed package; the tests find it as their rootdir.
sys.path.insert(0, str(ROOT / "backend"))

# By module path: the barrel exports `run` under two names and the modules'
# constants are the modules' own.
sphere = importlib.import_module("staunlabor.domain.experiments.sphere")
coil = importlib.import_module("staunlabor.domain.experiments.coil")
platform = importlib.import_module("staunlabor.domain.experiments.platform")
race = importlib.import_module("staunlabor.domain.experiments.race")
pit = importlib.import_module("staunlabor.domain.experiments.pit")
elephant = importlib.import_module("staunlabor.domain.experiments.elephant")
smoke = importlib.import_module("staunlabor.domain.experiments.smoke")
cannon = importlib.import_module("staunlabor.domain.experiments.cannon")
pendulum = importlib.import_module("staunlabor.domain.experiments.pendulum")
numerics = importlib.import_module("staunlabor.domain.experiments.numerics")
wave = importlib.import_module("staunlabor.domain.experiments.wave")
harmonograph = importlib.import_module("staunlabor.domain.experiments.harmonograph")
cone = importlib.import_module("staunlabor.domain.experiments.cone")
parabola = importlib.import_module("staunlabor.domain.experiments.parabola")
coupled = importlib.import_module("staunlabor.domain.experiments.coupled")
peg = importlib.import_module("staunlabor.domain.experiments.peg")
maxwell = importlib.import_module("staunlabor.domain.experiments.maxwell")
chaos = importlib.import_module("staunlabor.domain.experiments.chaos")
waterwheel = importlib.import_module("staunlabor.domain.experiments.waterwheel")
foucault = importlib.import_module("staunlabor.domain.experiments.foucault")
coriolis = importlib.import_module("staunlabor.domain.experiments.coriolis")
cradle = importlib.import_module("staunlabor.domain.experiments.cradle")
well = importlib.import_module("staunlabor.domain.experiments.well")
resonance = importlib.import_module("staunlabor.domain.experiments.resonance")
gyroscope = importlib.import_module("staunlabor.domain.experiments.gyroscope")
arch = importlib.import_module("staunlabor.domain.experiments.arch")
levitation = importlib.import_module("staunlabor.domain.experiments.levitation")
circuit = importlib.import_module("staunlabor.domain.experiments.circuit")
plates = importlib.import_module("staunlabor.domain.experiments.plates")
vessel = importlib.import_module("staunlabor.domain.experiments.vessel")
leidenfrost = importlib.import_module("staunlabor.domain.experiments.leidenfrost")
bounce = importlib.import_module("staunlabor.domain.experiments.bounce")
overhang = importlib.import_module("staunlabor.domain.experiments.overhang")
galton = importlib.import_module("staunlabor.domain.experiments.galton")
needle = importlib.import_module("staunlabor.domain.experiments.needle")
brownian = importlib.import_module("staunlabor.domain.experiments.brownian")
decay = importlib.import_module("staunlabor.domain.experiments.decay")
# Efron's dice: `dice` is the decay writer's name for a count of dice.
efron = importlib.import_module("staunlabor.domain.experiments.dice")
snake = importlib.import_module("staunlabor.domain.experiments.snake")
film = importlib.import_module("staunlabor.domain.experiments.film")
diver = importlib.import_module("staunlabor.domain.experiments.diver")
ship = importlib.import_module("staunlabor.domain.experiments.ship")
chladni = importlib.import_module("staunlabor.domain.experiments.chladni")
colour = importlib.import_module("staunlabor.domain.experiments.colour")
rainbow = importlib.import_module("staunlabor.domain.experiments.rainbow")
sky = importlib.import_module("staunlabor.domain.experiments.sky")
slits = importlib.import_module("staunlabor.domain.experiments.slits")
polarizer = importlib.import_module("staunlabor.domain.experiments.polarizer")
contact = importlib.import_module("staunlabor.domain.experiments.contact")
coffee = importlib.import_module("staunlabor.domain.experiments.coffee")
jet = importlib.import_module("staunlabor.domain.experiments.jet")
beats = importlib.import_module("staunlabor.domain.experiments.beats")
spring = importlib.import_module("staunlabor.domain.experiments.spring")
string = importlib.import_module("staunlabor.domain.experiments.string")
kapitza = importlib.import_module("staunlabor.domain.experiments.kapitza")
metronomes = importlib.import_module("staunlabor.domain.experiments.metronomes")
doppler = importlib.import_module("staunlabor.domain.experiments.doppler")
buckling = importlib.import_module("staunlabor.domain.experiments.buckling")
cage = importlib.import_module("staunlabor.domain.experiments.cage")
stirling = importlib.import_module("staunlabor.domain.experiments.stirling")
strobe = importlib.import_module("staunlabor.domain.experiments.strobe")
pulfrich = importlib.import_module("staunlabor.domain.experiments.pulfrich")
moire = importlib.import_module("staunlabor.domain.experiments.moire")
unstir = importlib.import_module("staunlabor.domain.experiments.unstir")
convection = importlib.import_module("staunlabor.domain.experiments.convection")
wheels = importlib.import_module("staunlabor.domain.experiments.wheels")
rollers = importlib.import_module("staunlabor.domain.experiments.rollers")
slot = importlib.import_module("staunlabor.domain.experiments.slot")
mirage = importlib.import_module("staunlabor.domain.experiments.mirage")
caustic = importlib.import_module("staunlabor.domain.experiments.caustic")
kaleidoscope = importlib.import_module("staunlabor.domain.experiments.kaleidoscope")
kelvin = importlib.import_module("staunlabor.domain.experiments.kelvin")
rubens = importlib.import_module("staunlabor.domain.experiments.rubens")
glass = importlib.import_module("staunlabor.domain.experiments.glass")
rijke = importlib.import_module("staunlabor.domain.experiments.rijke")
slinky = importlib.import_module("staunlabor.domain.experiments.slinky")
# Newton's cannon: `orbit` is the barrel's name for the hanging sphere's orbit.
newton_cannon = importlib.import_module("staunlabor.domain.experiments.newton_cannon")
reaction = importlib.import_module("staunlabor.domain.experiments.reaction")
# The jumping ring: `ring` alone is the glass-bead rainbow's in the barrel.
jumping_ring = importlib.import_module("staunlabor.domain.experiments.ring")
beam = importlib.import_module("staunlabor.domain.experiments.beam")
inductor = importlib.import_module("staunlabor.domain.experiments.inductor")
lasso = importlib.import_module("staunlabor.domain.experiments.lasso")
shepard = importlib.import_module("staunlabor.domain.experiments.shepard")
whisper = importlib.import_module("staunlabor.domain.experiments.whisper")
water_rocket = importlib.import_module("staunlabor.domain.experiments.rocket")
oloid = importlib.import_module("staunlabor.domain.experiments.oloid")
water_bell = importlib.import_module("staunlabor.domain.experiments.bell")
sky_window = importlib.import_module("staunlabor.domain.experiments.window")
siren = importlib.import_module("staunlabor.domain.experiments.siren")
theremin = importlib.import_module("staunlabor.domain.experiments.theremin")
mozart_dice = importlib.import_module("staunlabor.domain.experiments.mozart_dice")
euler_disk = importlib.import_module("staunlabor.domain.experiments.euler_disk")
swivel = importlib.import_module("staunlabor.domain.experiments.swivel")
electrostatic_dance = importlib.import_module("staunlabor.domain.experiments.electrostatic_dance")
pi_digits = importlib.import_module("staunlabor.domain.experiments.pi_digits")
edge_mill = importlib.import_module("staunlabor.domain.experiments.edge_mill")
# Leonardo's bridge: the page's name is ``leonardo``, the engine's module ``leonardo_bridge``.
leonardo_bridge = importlib.import_module("staunlabor.domain.experiments.leonardo_bridge")
# The plucked string: the page's name is ``pluck``; the barrel has no ``pluck`` module.
plucked_string = importlib.import_module("staunlabor.domain.experiments.plucked_string")
# The trapezoid window: the page's name is ``trapezoid``, the engine's module Ames's.
ames_window = importlib.import_module("staunlabor.domain.experiments.ames_window")
# The distorted room: the page's name is ``room``; ``Room`` in the barrel is the smoke ring's.
ames_room = importlib.import_module("staunlabor.domain.experiments.ames_room")
# The organ pipes: the page's name is ``pipes``, the engine's module ``organ_pipes``.
organ_pipes = importlib.import_module("staunlabor.domain.experiments.organ_pipes")
# The balancing forks: the page's name is ``forks``, the engine's module ``balance_forks``.
balance_forks = importlib.import_module("staunlabor.domain.experiments.balance_forks")
# The moon walk: the page's name is ``moon``, the engine's module ``moon_walk``.
moon_walk = importlib.import_module("staunlabor.domain.experiments.moon_walk")
# The heat picture: the page's name is ``thermal``, the engine's module ``thermal_image``.
thermal_image = importlib.import_module("staunlabor.domain.experiments.thermal_image")
# The bicycle that steers itself.
bicycle = importlib.import_module("staunlabor.domain.experiments.bicycle")
# The three doors: the page's name is ``doors``, the engine's module ``monty_hall``.
monty_hall = importlib.import_module("staunlabor.domain.experiments.monty_hall")
# The sticker album: the page's name is ``album``, the engine's module ``sticker_album``.
sticker_album = importlib.import_module("staunlabor.domain.experiments.sticker_album")
# The breakfast egg: the page's name is ``egg``, the engine's module ``boiled_egg``.
boiled_egg = importlib.import_module("staunlabor.domain.experiments.boiled_egg")
# The forest fire: the page's name is ``forest``, the engine's module ``forest_fire``.
forest_fire = importlib.import_module("staunlabor.domain.experiments.forest_fire")
# The random walk: the page's name is ``wander``, the engine's module ``random_walk``.
random_walk = importlib.import_module("staunlabor.domain.experiments.random_walk")
# The inverted pendulum: the page's name is ``cartpole``, the engine's modules ``cart_pole*``.
cart_pole = importlib.import_module("staunlabor.domain.experiments.cart_pole")
cart_pole_control = importlib.import_module("staunlabor.domain.experiments.cart_pole_control")
cart_pole_swing = importlib.import_module("staunlabor.domain.experiments.cart_pole_swing")
cart_pole_run = importlib.import_module("staunlabor.domain.experiments.cart_pole_run")
cart_pole_paths = importlib.import_module("staunlabor.domain.experiments.cart_pole_paths")
# The blind spot: the page's name is ``blindspot``, the engine's module ``blind_spot``.
blind_spot = importlib.import_module("staunlabor.domain.experiments.blind_spot")
# How many in the jar: the page's name is ``guess``, the engine's module ``crowd_guess``.
crowd_guess = importlib.import_module("staunlabor.domain.experiments.crowd_guess")
# When the ice holds: the page's name is ``ice``, the engine's module ``lake_ice``.
lake_ice = importlib.import_module("staunlabor.domain.experiments.lake_ice")
# The dancing hose: the page's name is ``hose``, the engine's module ``water_hose``.
water_hose = importlib.import_module("staunlabor.domain.experiments.water_hose")
# The hollow face: the page's name is ``mask``, the engine's module ``hollow_face``.
hollow_face = importlib.import_module("staunlabor.domain.experiments.hollow_face")
ferrofluid = importlib.import_module("staunlabor.domain.experiments.ferrofluid")
billiards = importlib.import_module("staunlabor.domain.experiments.billiards")
# Galileo's bells: the page's name is ``ramp``, the engine's module ``galileo_ramp``.
galileo_ramp = importlib.import_module("staunlabor.domain.experiments.galileo_ramp")
# The warm front: the page's name is ``front``, the engine's module ``warm_front``.
warm_front = importlib.import_module("staunlabor.domain.experiments.warm_front")
# The ball launcher: the page's name is ``launcher``, the engine's module ``ball_launcher``.
ball_launcher = importlib.import_module("staunlabor.domain.experiments.ball_launcher")
# The compass needles: the page's name is ``compass``, the engine's module ``compass_needles``.
compass_needles = importlib.import_module("staunlabor.domain.experiments.compass_needles")
# The slanting mortar lines: the page's name is ``tiles``, the engine's module ``cafe_wall``.
cafe_wall = importlib.import_module("staunlabor.domain.experiments.cafe_wall")
# The felt temperature: the page's name is ``chill``, the engine's module ``wind_chill``.
wind_chill = importlib.import_module("staunlabor.domain.experiments.wind_chill")
# The coloured shadows: the page's name is ``shadows``, the engine's module ``coloured_shadows``.
coloured_shadows = importlib.import_module("staunlabor.domain.experiments.coloured_shadows")
# The vibrating drumhead: the page's name is ``drum``, the engine's module ``drum_membrane``.
drum_membrane = importlib.import_module("staunlabor.domain.experiments.drum_membrane")
# The tea leaves in the cup: the page's name is ``teacup``, the engine's module ``tea_leaves``.
tea_leaves = importlib.import_module("staunlabor.domain.experiments.tea_leaves")
# The rattleback: the page's name and the engine's module are both ``rattleback``.
rattleback = importlib.import_module("staunlabor.domain.experiments.rattleback")
# The terrella: the page's name and the engine's module are both ``terrella``.
terrella = importlib.import_module("staunlabor.domain.experiments.terrella")
# The sundial you stand in: the page's name is ``sundial``, the engine's module ``analemmatic_sundial``.
analemmatic_sundial = importlib.import_module("staunlabor.domain.experiments.analemmatic_sundial")
# The sparkling grid: the page's name is ``hermann``, the engine's module ``hermann_grid``.
hermann_grid = importlib.import_module("staunlabor.domain.experiments.hermann_grid")
# The echo tube: the page's name is ``echo``, the engine's module ``echo_tube``.
echo_tube = importlib.import_module("staunlabor.domain.experiments.echo_tube")
# The branching ink: the page's name is ``ink``, the engine's module ``ink_fractal``.
ink_fractal = importlib.import_module("staunlabor.domain.experiments.ink_fractal")
superconductor = importlib.import_module("staunlabor.domain.experiments.superconductor")
# The drinking bird: the page's name is ``bird``, the engine's module ``drinking_bird``.
drinking_bird = importlib.import_module("staunlabor.domain.experiments.drinking_bird")
# The coin sorter: the page's name is ``coins``, the engine's module ``eddy_sorter``.
eddy_sorter = importlib.import_module("staunlabor.domain.experiments.eddy_sorter")
# Sinking with closed eyes: the page's name is ``sinking``, the engine's module ``vestibular``.
vestibular = importlib.import_module("staunlabor.domain.experiments.vestibular")
# The depth amplifier: the page's name is ``depth``, the engine's module ``depth_amplifier``.
depth_amplifier = importlib.import_module("staunlabor.domain.experiments.depth_amplifier")
# The fire whirl: the page's name is ``tornado``, the engine's module ``fire_whirl``.
fire_whirl = importlib.import_module("staunlabor.domain.experiments.fire_whirl")
# The birthday paradox: the page's name and the engine's module are both ``birthday``.
birthday = importlib.import_module("staunlabor.domain.experiments.birthday")
# The cloud chamber: the page's name is ``cloud``, the engine's module ``cloud_chamber``.
cloud_chamber = importlib.import_module("staunlabor.domain.experiments.cloud_chamber")
# Vortices in the gap: the page's name is ``couette``, the engine's module ``taylor_couette``.
taylor_couette = importlib.import_module("staunlabor.domain.experiments.taylor_couette")
# Kites and darts: the page's name and the engine's module are both ``penrose``.
penrose = importlib.import_module("staunlabor.domain.experiments.penrose")
# Floating over graphite: the page's name is ``graphite``, the engine's module ``diamagnetic_levitation``.
diamagnetic_levitation = importlib.import_module("staunlabor.domain.experiments.diamagnetic_levitation")
# The talking tubes: the page's name is ``vowels``, the engine's module ``vowel_tubes``.
vowel_tubes = importlib.import_module("staunlabor.domain.experiments.vowel_tubes")
# The tuning fork's pure tone: the page's name is ``tuningfork``, the engine's module ``tuning_fork``.
tuning_fork = importlib.import_module("staunlabor.domain.experiments.tuning_fork")
# The sounding bars: the page's name and the engine's module are both ``xylophone``.
xylophone = importlib.import_module("staunlabor.domain.experiments.xylophone")
# Caesar's shift: the page's name is ``caesar``, the engine's module ``caesar_cipher``.
caesar_cipher = importlib.import_module("staunlabor.domain.experiments.caesar_cipher")
# The vortex street: the page's name is ``vortex``, the engine's module ``vortex_street``.
vortex_street = importlib.import_module("staunlabor.domain.experiments.vortex_street")
# The Magdeburg hemispheres: the page's name and the engine's module are both ``magdeburg``.
magdeburg = importlib.import_module("staunlabor.domain.experiments.magdeburg")
# Feeling a current: the page's name is ``feel``, the engine's module ``feel_current``.
feel_current = importlib.import_module("staunlabor.domain.experiments.feel_current")
# The floating ring magnets: the page's name is ``stack``, the engine's module ``ring_magnets``.
ring_magnets = importlib.import_module("staunlabor.domain.experiments.ring_magnets")
# The tablecloth trick: the page's name and the engine's module are both ``tablecloth``.
tablecloth = importlib.import_module("staunlabor.domain.experiments.tablecloth")
# Power from the legs: the page's name is ``pedal``, the engine's module
# ``pedal_generator``, its generator the shared ``dc_machine``.
pedal_generator = importlib.import_module("staunlabor.domain.experiments.pedal_generator")
dc_machine = importlib.import_module("staunlabor.domain.experiments.dc_machine")
# The pupil and the light: the page's name and the engine's module are both ``pupil``.
pupil = importlib.import_module("staunlabor.domain.experiments.pupil")
# Solar cells in a row: the page's name is ``solar``, the engine's module
# ``solar_cell``, its motor the shared ``dc_machine``.
solar_cell = importlib.import_module("staunlabor.domain.experiments.solar_cell")
# The mirror's hot spot: the page's name is ``hotspot``, the engine's module ``concave_heat``.
concave_heat = importlib.import_module("staunlabor.domain.experiments.concave_heat")
# Conic sections of light: the page's name is ``conics``, the engine's module ``laser_conics``.
laser_conics = importlib.import_module("staunlabor.domain.experiments.laser_conics")
# One shadow for every triangle: the page's name is ``triangles``, the engine's module ``central_projection``.
central_projection = importlib.import_module("staunlabor.domain.experiments.central_projection")
# Floating on air: the page's name is ``hover``, the engine's module ``air_cushion``.
air_cushion = importlib.import_module("staunlabor.domain.experiments.air_cushion")
# The chain fountain: the page's name is ``chain``, the engine's module ``chain_fountain``.
chain_fountain = importlib.import_module("staunlabor.domain.experiments.chain_fountain")
# The wire through the ice: the page's name is ``wire``, the engine's module ``regelation``.
regelation = importlib.import_module("staunlabor.domain.experiments.regelation")
# Three balls on a string: the page's name and the engine's module are both ``whirl``.
whirl = importlib.import_module("staunlabor.domain.experiments.whirl")
# The bathtub vortex: the page's name is ``drain``, the engine's module ``bathtub``.
bathtub = importlib.import_module("staunlabor.domain.experiments.bathtub")
# The jumping water arcs: the page's name is ``arcs``, the engine's module ``water_arcs``.
water_arcs = importlib.import_module("staunlabor.domain.experiments.water_arcs")
# Fire from air: the page's name is ``piston``, the engine's module ``fire_piston``.
fire_piston = importlib.import_module("staunlabor.domain.experiments.fire_piston")
# The ballistic pendulum: the page's name and the engine's module are both ``ballistic``.
ballistic = importlib.import_module("staunlabor.domain.experiments.ballistic")
# The split picture: the page's name is ``shares``, the engine's module ``visual_shares``.
visual_shares = importlib.import_module("staunlabor.domain.experiments.visual_shares")
# The prisoner's dilemma: the page's name and the engine's module are both ``dilemma``.
dilemma = importlib.import_module("staunlabor.domain.experiments.dilemma")
# The bucket radio: the page's name is ``bucket``, the engine's module ``bucket_radio``.
bucket_radio = importlib.import_module("staunlabor.domain.experiments.bucket_radio")
# The bottle organ: the page's name is ``bottles``, the engine's module ``helmholtz``.
helmholtz = importlib.import_module("staunlabor.domain.experiments.helmholtz")
# The cube through the cube: the page's name and the engine's module are both ``rupert``.
rupert = importlib.import_module("staunlabor.domain.experiments.rupert")
# Bubbles in thick oil: the page's name is ``bubbles``, the engine's module ``slow_bubbles``.
slow_bubbles = importlib.import_module("staunlabor.domain.experiments.slow_bubbles")
# The jump in the sink: the page's name is ``jump``, the engine's module ``hydraulic_jump``.
hydraulic_jump = importlib.import_module("staunlabor.domain.experiments.hydraulic_jump")
# The magnet that turns light: the page's name is ``faraday``, the engine's module ``faraday_rotation``.
faraday_rotation = importlib.import_module("staunlabor.domain.experiments.faraday_rotation")
# One wire, two shapes: the page's name is ``cylinder``, the engine's module ``two_views``.
two_views = importlib.import_module("staunlabor.domain.experiments.two_views")
# The rings under the lens: the page's name is ``rings``, the engine's module ``newton_rings``.
newton_rings = importlib.import_module("staunlabor.domain.experiments.newton_rings")
# Throwing through prism goggles: the page's name is ``goggles``, the engine's module ``prism_goggles``.
prism_goggles = importlib.import_module("staunlabor.domain.experiments.prism_goggles")
# When does the spark jump?: the page's name is ``spark``, the engine's module ``paschen``.
paschen = importlib.import_module("staunlabor.domain.experiments.paschen")
# The pendulum pumped by its rope: the page's name is ``pumping``, the engine's module ``pumped_pendulum``.
pumped_pendulum = importlib.import_module("staunlabor.domain.experiments.pumped_pendulum")
# The ball in the loop: the page's name is ``loop``, the engine's module ``loop_the_loop``.
loop_the_loop = importlib.import_module("staunlabor.domain.experiments.loop_the_loop")
# The racket that turns over: the page's name is ``racket``, the engine's module ``racket_flip``.
racket_flip = importlib.import_module("staunlabor.domain.experiments.racket_flip")
# The top that stands on its head: the page's name is ``tippe``, the engine's module ``tippe_top``.
tippe_top = importlib.import_module("staunlabor.domain.experiments.tippe_top")
# Two blocks count π: the page's name is ``blocks``, the engine's module ``pi_blocks``.
pi_blocks = importlib.import_module("staunlabor.domain.experiments.pi_blocks")
# The rope round the bollard: the page's name and the engine's module are both ``capstan``.
capstan = importlib.import_module("staunlabor.domain.experiments.capstan")
# The plank, flat and on edge: the page's name is ``girder``, the engine's module ``beam_bridge``.
beam_bridge = importlib.import_module("staunlabor.domain.experiments.beam_bridge")
# Two losing games that win: the page's name and the engine's module are both ``parrondo``.
parrondo = importlib.import_module("staunlabor.domain.experiments.parrondo")
# Thrown or made up?: the page's name is ``runs``, the engine's module ``coin_runs``.
coin_runs = importlib.import_module("staunlabor.domain.experiments.coin_runs")
# The strip of two metals: the page's name and the engine's module are both ``bimetal``.
bimetal = importlib.import_module("staunlabor.domain.experiments.bimetal")
# The heat pad with the click: the page's name is ``heatpack``, the engine's module ``heat_pack``.
heat_pack = importlib.import_module("staunlabor.domain.experiments.heat_pack")
# The bell under the glass: the page's name is ``vacuum``, the engine's module ``bell_vacuum``.
bell_vacuum = importlib.import_module("staunlabor.domain.experiments.bell_vacuum")
# Floating in sound: the page's name is ``acoustic``, the engine's module ``acoustic_levitation``.
acoustic_levitation = importlib.import_module("staunlabor.domain.experiments.acoustic_levitation")
# The corner reflector: the page's name is ``catseye``, the engine's module ``corner_reflector``.
corner_reflector = importlib.import_module("staunlabor.domain.experiments.corner_reflector")
# The echo that chirps: the page's name is ``stairs``, the engine's module ``staircase_echo``.
staircase_echo = importlib.import_module("staunlabor.domain.experiments.staircase_echo")
# The one comes first most often: the page's name and the engine's module are both ``benford``.
benford = importlib.import_module("staunlabor.domain.experiments.benford")
benford_lists = importlib.import_module("staunlabor.domain.experiments.benford_lists")
# The crystal that sees double: the page's name is ``spar``, the engine's module ``birefringence``.
birefringence = importlib.import_module("staunlabor.domain.experiments.birefringence")
# The wheel turned by heat: the page's name is ``curie``, the engine's module ``curie_wheel``.
curie_wheel = importlib.import_module("staunlabor.domain.experiments.curie_wheel")
# The clock's escapement: the page's name and the engine's module are both ``escapement``.
escapement = importlib.import_module("staunlabor.domain.experiments.escapement")
# The stone on a film of water: the page's name is ``stone``, the engine's module ``water_film_stone``.
water_film_stone = importlib.import_module("staunlabor.domain.experiments.water_film_stone")
# The pump without a motor: the page's name is ``ram``, the engine's module ``hydraulic_ram``.
hydraulic_ram = importlib.import_module("staunlabor.domain.experiments.hydraulic_ram")
# Music through the bone: the page's name is ``bone``, the engine's module ``bone_conduction``.
bone_conduction = importlib.import_module("staunlabor.domain.experiments.bone_conduction")
# Sticks standing in the air: the page's name and the engine's module are both ``tensegrity``.
tensegrity = importlib.import_module("staunlabor.domain.experiments.tensegrity")
# The grease spot between two lamps: the page's name is ``photometer``, the engine's module ``grease_photometer``.
grease_photometer = importlib.import_module("staunlabor.domain.experiments.grease_photometer")
# The simplest motor: the page's name is ``homopolar``, the engine's module ``homopolar_motor``.
homopolar_motor = importlib.import_module("staunlabor.domain.experiments.homopolar_motor")
# The bungee jump: the page's name and the engine's module are both ``bungee``.
bungee = importlib.import_module("staunlabor.domain.experiments.bungee")
# The pendulum with a free disc: the page's name is ``clutch``, the engine's module ``clutch_pendulum``.
clutch_pendulum = importlib.import_module("staunlabor.domain.experiments.clutch_pendulum")
# The cat that turns as it falls: the page's name is ``cat``, the engine's module ``falling_cat``.
falling_cat = importlib.import_module("staunlabor.domain.experiments.falling_cat")
# The chain falling on a scale: the page's name is ``scale``, the engine's module ``chain_scale``.
chain_scale = importlib.import_module("staunlabor.domain.experiments.chain_scale")
# The ring the water holds: the page's name is ``tension``, the engine's module ``du_nouy_ring``.
du_nouy_ring = importlib.import_module("staunlabor.domain.experiments.du_nouy_ring")
# The glass that vanishes in oil: the page's name is ``cloak``, the engine's module ``index_matching``.
index_matching = importlib.import_module("staunlabor.domain.experiments.index_matching")
# The rubber band that warms up: the page's name is ``rubber``, the engine's module ``rubber_band``.
rubber_band = importlib.import_module("staunlabor.domain.experiments.rubber_band")
# When to take it: the page's name and the engine's module are both ``secretary``.
secretary = importlib.import_module("staunlabor.domain.experiments.secretary")
# The table that stops wobbling: the page's name is ``table``, the engine's module ``wobbly_table``.
wobbly_table = importlib.import_module("staunlabor.domain.experiments.wobbly_table")
# The lynx and the hare: the page's name is ``predator``, the engine's module ``predator_prey``.
predator_prey = importlib.import_module("staunlabor.domain.experiments.predator_prey")
# The flu in the boarding school: the page's name is ``epidemic``, the engine's module ``epidemic_sir``.
epidemic_sir = importlib.import_module("staunlabor.domain.experiments.epidemic_sir")
# The compost heap: the page's name is ``compost``, the engine's module ``compost_heap``.
compost_heap = importlib.import_module("staunlabor.domain.experiments.compost_heap")
# The pulse in the artery: the page's name is ``heart``, the engine's module ``windkessel``.
windkessel = importlib.import_module("staunlabor.domain.experiments.windkessel")
# The spark in the nerve: the page's name is ``nerve``, the engine's module ``nerve_impulse``.
nerve_impulse = importlib.import_module("staunlabor.domain.experiments.nerve_impulse")
# The ants on two bridges: the page's name is ``ants``, the engine's module ``ant_bridge``.
ant_bridge = importlib.import_module("staunlabor.domain.experiments.ant_bridge")
# Why the elephant has thick legs: the page's name is ``scaling``, the engine's module ``body_scaling``.
body_scaling = importlib.import_module("staunlabor.domain.experiments.body_scaling")
# How the zebra gets its stripes: the page's name is ``zebra``, the engine's module ``turing_patterns``.
turing_patterns = importlib.import_module("staunlabor.domain.experiments.turing_patterns")
# Why the earth does not freeze: the page's name and the engine's module are both ``greenhouse``.
greenhouse = importlib.import_module("staunlabor.domain.experiments.greenhouse")
# Ebb and flow: the page's name and the engine's module are both ``tides``.
tides = importlib.import_module("staunlabor.domain.experiments.tides")
# Where did the earth shake?: the page's name is ``quake``, the engine's module ``earthquake``.
earthquake = importlib.import_module("staunlabor.domain.experiments.earthquake")
# The phases of the moon: the page's name is ``phases``, the engine's module ``moon_phases``.
moon_phases = importlib.import_module("staunlabor.domain.experiments.moon_phases")
# Why winter is cold: the page's name and the engine's module are both ``seasons``.
seasons = importlib.import_module("staunlabor.domain.experiments.seasons")
# Why it is colder on the mountain: the page's name is ``mountain``, the engine's module ``lapse_rate``.
lapse_rate = importlib.import_module("staunlabor.domain.experiments.lapse_rate")
# The tower of Hanoi: the page's name is ``hanoi``, the engine's module ``tower_hanoi``.
tower_hanoi = importlib.import_module("staunlabor.domain.experiments.tower_hanoi")
# Who sorts faster?: the page's name and the engine's module are both ``sorting``.
sorting = importlib.import_module("staunlabor.domain.experiments.sorting")
# The Game of Life: the page's name is ``conway``, the engine's module ``game_of_life``.
game_of_life = importlib.import_module("staunlabor.domain.experiments.game_of_life")
# All the lights on: the page's name is ``lights``, the engine's module ``lights_out``.
lights_out = importlib.import_module("staunlabor.domain.experiments.lights_out")
# An error that gives itself away: the page's name is ``hamming``, the engine's module ``hamming_code``.
hamming_code = importlib.import_module("staunlabor.domain.experiments.hamming_code")
# How much is in a message: the page's name and the engine's module are both ``entropy``.
entropy = importlib.import_module("staunlabor.domain.experiments.entropy")
# A secret agreed in public: the page's name is ``keys``, the engine's module ``key_exchange``.
key_exchange = importlib.import_module("staunlabor.domain.experiments.key_exchange")
# How big is the earth: the page's name and the engine's module are both ``eratosthenes``.
eratosthenes = importlib.import_module("staunlabor.domain.experiments.eratosthenes")
# The glacier flows: the page's name is ``glacier``, the engine's module ``glacier_flow``.
glacier_flow = importlib.import_module("staunlabor.domain.experiments.glacier_flow")
# How old Ötzi is: the page's name is ``carbon``, the engine's modules ``radiocarbon`` and its curve.
radiocarbon = importlib.import_module("staunlabor.domain.experiments.radiocarbon")
radiocarbon_curve = importlib.import_module("staunlabor.domain.experiments.radiocarbon_curve")
# Why mountains have roots: the page's name is ``iceberg``, the engine's module ``isostasy``.
isostasy = importlib.import_module("staunlabor.domain.experiments.isostasy")
# The wave nobody notices at sea: the page's name is ``tsunami``, the engine's module ``shallow_water_wave``.
shallow_water_wave = importlib.import_module("staunlabor.domain.experiments.shallow_water_wave")
# The shortest round trip: the page's name is ``salesman``, the engine's module ``travelling_salesman``.
travelling_salesman = importlib.import_module("staunlabor.domain.experiments.travelling_salesman")
# The sunflower's spirals: the page's name is ``sunflower``, the engine's module ``phyllotaxis``.
phyllotaxis = importlib.import_module("staunlabor.domain.experiments.phyllotaxis")
# The surfer who throws dice: the page's name is ``surfer``, the engine's module ``page_rank``.
page_rank = importlib.import_module("staunlabor.domain.experiments.page_rank")
# How far is a star: the page's name is ``parallax``, the engine's module ``stellar_parallax``.
stellar_parallax = importlib.import_module("staunlabor.domain.experiments.stellar_parallax")
# The shadow of another world: the page's name is ``transit``, the engine's module ``exoplanet_transit``.
exoplanet_transit = importlib.import_module("staunlabor.domain.experiments.exoplanet_transit")
# Light gives the element away: the page's name is ``balmer``, the engine's module ``hydrogen_lines``.
hydrogen_lines = importlib.import_module("staunlabor.domain.experiments.hydrogen_lines")
# Growth that levels off: the page's name is ``yeast``, the engine's module ``logistic_growth``.
logistic_growth = importlib.import_module("staunlabor.domain.experiments.logistic_growth")
# Chance in heredity: the page's name is ``drift``, the engine's module ``genetic_drift``.
genetic_drift = importlib.import_module("staunlabor.domain.experiments.genetic_drift")
# A machine that learns from its mistakes: the page's name and the engine's module are both ``perceptron``.
perceptron = importlib.import_module("staunlabor.domain.experiments.perceptron")
# The machine of four rules: the page's name is ``turing``, the engine's module ``turing_machine``.
turing_machine = importlib.import_module("staunlabor.domain.experiments.turing_machine")
# A helper with only two hands: the page's name is ``enzyme``, the engine's module ``enzyme_kinetics``.
enzyme_kinetics = importlib.import_module("staunlabor.domain.experiments.enzyme_kinetics")
# From one to billions: the page's name is ``copies``, the engine's module ``dna_copies``.
dna_copies = importlib.import_module("staunlabor.domain.experiments.dna_copies")
# Mendel's peas: the page's name is ``peas``, the engine's module ``mendel_peas``.
mendel_peas = importlib.import_module("staunlabor.domain.experiments.mendel_peas")
# The moth that turned black: the page's name is ``moth``, the engine's module ``peppered_moth``.
peppered_moth = importlib.import_module("staunlabor.domain.experiments.peppered_moth")
# When a slope lets go: the page's name is ``avalanche``, the engine's module ``snow_avalanche``.
snow_avalanche = importlib.import_module("staunlabor.domain.experiments.snow_avalanche")
# Why a geyser takes breaks: the page's name is ``geyser``, the engine's module ``geyser_boiling``.
geyser_boiling = importlib.import_module("staunlabor.domain.experiments.geyser_boiling")
# Summer comes to the cellar in winter: the page's name is ``cellar``, the engine's module ``ground_temperature``.
ground_temperature = importlib.import_module("staunlabor.domain.experiments.ground_temperature")
# How fast rain falls: the page's name is ``raindrop``, the engine's module ``raindrop_fall``.
raindrop_fall = importlib.import_module("staunlabor.domain.experiments.raindrop_fall")
# The wind that goes round: the page's name is ``lows``, the engine's module ``geostrophic_wind``.
geostrophic_wind = importlib.import_module("staunlabor.domain.experiments.geostrophic_wind")
# Four colours are enough: the page's name is ``fourcolours``, the engine's module ``map_colouring``.
map_colouring = importlib.import_module("staunlabor.domain.experiments.map_colouring")
# Why thunder rolls: the page's name is ``thunder``, the engine's module ``thunder_roll``.
thunder_roll = importlib.import_module("staunlabor.domain.experiments.thunder_roll")
# The shadow of the earth's core: the page's name is ``core``, the engine's module ``seismic_shadow``.
seismic_shadow = importlib.import_module("staunlabor.domain.experiments.seismic_shadow")
# The sieve of primes: the page's name is ``primes``, the engine's module ``prime_sieve``.
prime_sieve = importlib.import_module("staunlabor.domain.experiments.prime_sieve")
# Why one always waits: the page's name is ``queue``, the engine's module ``waiting_queue``.
waiting_queue = importlib.import_module("staunlabor.domain.experiments.waiting_queue")
# The jam out of nothing: the page's name is ``jam``, the engine's module ``phantom_jam``.
phantom_jam = importlib.import_module("staunlabor.domain.experiments.phantom_jam")
# Eight queens at peace: the page's name is ``queens``, the engine's module ``eight_queens``.
eight_queens = importlib.import_module("staunlabor.domain.experiments.eight_queens")
# Seven bridges, one walk: the page's name is ``bridges``, the engine's module ``euler_bridges``.
euler_bridges = importlib.import_module("staunlabor.domain.experiments.euler_bridges")
# The text nobody wrote: the page's name is ``babble``, the engine's module ``letter_babble``.
letter_babble = importlib.import_module("staunlabor.domain.experiments.letter_babble")
# The last digit keeps watch: the page's name is ``barcode``, the engine's module ``check_digit``.
check_digit = importlib.import_module("staunlabor.domain.experiments.check_digit")
# A picture made of waves: the page's name is ``pixels``, the engine's module ``image_cosines``.
image_cosines = importlib.import_module("staunlabor.domain.experiments.image_cosines")
image_pictures = importlib.import_module("staunlabor.domain.experiments.image_pictures")
# A million in twenty questions: the page's name is ``halving``, the engine's module ``binary_search``.
binary_search = importlib.import_module("staunlabor.domain.experiments.binary_search")
# How the water gets up the tree: the page's name is ``tree``, the engine's module ``sap_ascent``.
sap_ascent = importlib.import_module("staunlabor.domain.experiments.sap_ascent")
# Seeing with the ears: the page's name is ``bat``, the engine's module ``bat_echolocation``.
bat_echolocation = importlib.import_module("staunlabor.domain.experiments.bat_echolocation")
# The dance that shows the way: the page's name is ``waggle``, the engine's module ``waggle_dance``.
waggle_dance = importlib.import_module("staunlabor.domain.experiments.waggle_dance")
# The flock without a leader: the page's name is ``flock``, the engine's module ``bird_flock``.
bird_flock = importlib.import_module("staunlabor.domain.experiments.bird_flock")
# Reckoning with switches: the page's name is ``adder``, the engine's module ``binary_adder``.
binary_adder = importlib.import_module("staunlabor.domain.experiments.binary_adder")
# How blood loads oxygen: the page's name is ``oxygen``, the engine's module ``oxygen_binding``.
oxygen_binding = importlib.import_module("staunlabor.domain.experiments.oxygen_binding")
# How long the coffee lasts: the page's name is ``dose``, the engine's module ``caffeine_kinetics``.
caffeine_kinetics = importlib.import_module("staunlabor.domain.experiments.caffeine_kinetics")
# Why one gets tired: the page's name is ``sleep``, the engine's module ``sleep_two_process``.
sleep_two_process = importlib.import_module("staunlabor.domain.experiments.sleep_two_process")
# When an eye sees sharply: the page's name is ``eye``, the engine's module ``eye_accommodation``.
eye_accommodation = importlib.import_module("staunlabor.domain.experiments.eye_accommodation")
# The planet that turns back: the page's name is ``retrograde``, the engine's module ``retrograde_loop``.
retrograde_loop = importlib.import_module("staunlabor.domain.experiments.retrograde_loop")
# Everything flies away from us: the page's name is ``hubble``, the engine's module ``expanding_universe``.
expanding_universe = importlib.import_module("staunlabor.domain.experiments.expanding_universe")
# Who goes with whom: the page's name is ``matching``, the engine's module ``stable_matching``.
stable_matching = importlib.import_module("staunlabor.domain.experiments.stable_matching")
# There are no half seats: the page's name is ``seats``, the engine's module ``seat_apportionment``.
seat_apportionment = importlib.import_module("staunlabor.domain.experiments.seat_apportionment")
# The island drifts away: the page's name is ``hawaii``, the engine's module ``hotspot_track``.
hotspot_track = importlib.import_module("staunlabor.domain.experiments.hotspot_track")
# Through the wall: the page's name is ``tunnel``, the engine's module ``quantum_tunnel``.
quantum_tunnel = importlib.import_module("staunlabor.domain.experiments.quantum_tunnel")
# The pattern behind the crystal: the page's name is ``bragg``, the engine's module ``crystal_diffraction``.
crystal_diffraction = importlib.import_module("staunlabor.domain.experiments.crystal_diffraction")
# One electron after another: the page's name is ``electrons``, the engine's module ``electron_interference``.
electron_interference = importlib.import_module("staunlabor.domain.experiments.electron_interference")
# Current from a lemon: the page's name is ``voltaic``, the engine's module ``voltaic_cell``.
voltaic_cell = importlib.import_module("staunlabor.domain.experiments.voltaic_cell")
# The zinc that gives itself up: the page's name is ``rust``, the engine's module ``corrosion_cell``.
corrosion_cell = importlib.import_module("staunlabor.domain.experiments.corrosion_cell")
# Water taken apart into two gases: the page's name is ``electrolysis``, the engine's module ``water_electrolysis``.
water_electrolysis = importlib.import_module("staunlabor.domain.experiments.water_electrolysis")
# Up or down, never between: the page's name is ``spin``, the engine's module ``stern_gerlach``.
stern_gerlach = importlib.import_module("staunlabor.domain.experiments.stern_gerlach")
# The shot that came back: the page's name is ``goldfoil``, the engine's module ``rutherford_scattering``.
rutherford_scattering = importlib.import_module("staunlabor.domain.experiments.rutherford_scattering")
# Light knocks electrons out: the page's name is ``photoeffect``, the engine's module ``photoelectric``.
photoelectric = importlib.import_module("staunlabor.domain.experiments.photoelectric")
# Bread from the air: the page's name is ``ammonia``, the engine's module ``haber_equilibrium``.
haber_equilibrium = importlib.import_module("staunlabor.domain.experiments.haber_equilibrium")
# How thin is thin: the page's name is ``oilfilm``, the engine's module ``oil_monolayer``.
oil_monolayer = importlib.import_module("staunlabor.domain.experiments.oil_monolayer")
# First red, then white, never green: the page's name is ``glow``, the engine's module ``blackbody_glow``.
blackbody_glow = importlib.import_module("staunlabor.domain.experiments.blackbody_glow")
# Why the bottle fizzes: the page's name is ``soda``, the engine's module ``henry_soda``.
henry_soda = importlib.import_module("staunlabor.domain.experiments.henry_soda")
# Scale in the kettle, stone in the cave: the page's name is ``limescale``, the engine's module ``carbonate_water``.
carbonate_water = importlib.import_module("staunlabor.domain.experiments.carbonate_water")
# The egg that grows in water: the page's name is ``osmosis``, the engine's module ``osmotic_pressure``.
osmotic_pressure = importlib.import_module("staunlabor.domain.experiments.osmotic_pressure")
# The gas in the cellar: the page's name is ``radon``, the engine's module ``decay_chain``.
decay_chain = importlib.import_module("staunlabor.domain.experiments.decay_chain")
# Two liquids boiled apart: the page's name is ``still``, the engine's module ``distillation``.
distillation = importlib.import_module("staunlabor.domain.experiments.distillation")
# Caesar's last breath: the page's name is ``breath``, the engine's module ``caesars_breath``.
caesars_breath = importlib.import_module("staunlabor.domain.experiments.caesars_breath")
# The finger in the field: the page's name is ``touch``, the engine's module ``touchscreen``.
touchscreen = importlib.import_module("staunlabor.domain.experiments.touchscreen")
# The thin shield: the page's name is ``ozone``, the engine's module ``ozone_cycle``.
ozone_cycle = importlib.import_module("staunlabor.domain.experiments.ozone_cycle")
# Paper, sheet metal or lead: the page's name is ``shielding``, the engine's module ``radiation_shield``.
radiation_shield = importlib.import_module("staunlabor.domain.experiments.radiation_shield")
# The drop that turns it all: the page's name is ``titration``, the engine's module ``acid_titration``.
acid_titration = importlib.import_module("staunlabor.domain.experiments.acid_titration")
# How soap carries grease into water: the page's name is ``soap``, the engine's module ``soap_micelles``.
soap_micelles = importlib.import_module("staunlabor.domain.experiments.soap_micelles")
# Why salt melts ice: the page's name is ``saltice``, the engine's module ``freezing_point``.
freezing_point = importlib.import_module("staunlabor.domain.experiments.freezing_point")
# Cold slows the glow: the page's name is ``glowstick``, the engine's module ``arrhenius_rate``.
arrhenius_rate = importlib.import_module("staunlabor.domain.experiments.arrhenius_rate")
# Where the wax goes: the page's name is ``candle``, the engine's module ``candle_flame``.
candle_flame = importlib.import_module("staunlabor.domain.experiments.candle_flame")

# Two coins that made no agreement: the page's name is ``entangled``, the engine's module ``bell_inequality``.
bell_inequality = importlib.import_module("staunlabor.domain.experiments.bell_inequality")
# The colour comes from the size: the page's name is ``quantumdot``, the engine's module ``quantum_dots``.
quantum_dots = importlib.import_module("staunlabor.domain.experiments.quantum_dots")
# The eavesdropper who gives herself away: the page's name is ``photonkey``, the engine's module
# ``quantum_key``.
quantum_key = importlib.import_module("staunlabor.domain.experiments.quantum_key")
# Balls that order themselves: the page's name is ``packing``, the engine's module ``sphere_packing``.
sphere_packing = importlib.import_module("staunlabor.domain.experiments.sphere_packing")
# Light that makes light: the page's name is ``laser``, the engine's module ``laser_threshold``.
laser_threshold = importlib.import_module("staunlabor.domain.experiments.laser_threshold")
# The black pen drawn apart: the page's name is ``chromatography``, the engine's module
# ``paper_chromatography``.
paper_chromatography = importlib.import_module("staunlabor.domain.experiments.paper_chromatography")
# The chain reaction on a leash: the page's name is ``reactor``, the engine's module ``chain_reaction``.
chain_reaction = importlib.import_module("staunlabor.domain.experiments.chain_reaction")
# Why the sun shines: the page's name is ``binding``, the engine's module ``binding_energy``.
binding_energy = importlib.import_module("staunlabor.domain.experiments.binding_energy")
# The thread out of a beaker: the page's name is ``polymer``, the engine's module ``chain_growth``.
chain_growth = importlib.import_module("staunlabor.domain.experiments.chain_growth")
# Why water is bent: the page's name is ``molecules``, the engine's module ``electron_repulsion``.
electron_repulsion = importlib.import_module("staunlabor.domain.experiments.electron_repulsion")
# Blood does not turn sour so easily: the page's name is ``buffer``, the engine's module ``blood_buffer``.
blood_buffer = importlib.import_module("staunlabor.domain.experiments.blood_buffer")
# The clock whose pendulums are all alike: the page's name is ``atomclock``, the engine's module ``atomic_clock``.
atomic_clock = importlib.import_module("staunlabor.domain.experiments.atomic_clock")
# Half a tennis court in the chest: the page's name is ``lung``, the engine's module ``branching_lung``.
branching_lung = importlib.import_module("staunlabor.domain.experiments.branching_lung")
# What carries a wing: the page's name is ``wing``, the engine's module ``thin_wing``.
thin_wing = importlib.import_module("staunlabor.domain.experiments.thin_wing")
# Why the table has such gaps: the page's name is ``periodic``, the engine's module ``shell_filling``.
shell_filling = importlib.import_module("staunlabor.domain.experiments.shell_filling")
# Sharp and blurred: the page's name is ``camera``, the engine's module ``depth_of_field``.
depth_of_field = importlib.import_module("staunlabor.domain.experiments.depth_of_field")
# Nothing but triangles: the page's name is ``truss``, the engine's module ``truss_forces``.
truss_forces = importlib.import_module("staunlabor.domain.experiments.truss_forces")
# Five pins and one key: the page's name is ``lock``, the engine's module ``pin_tumbler``.
pin_tumbler = importlib.import_module("staunlabor.domain.experiments.pin_tumbler")
# Hot and cold on one plate: the page's name is ``microwave``, the engine's module ``microwave_oven``.
microwave_oven = importlib.import_module("staunlabor.domain.experiments.microwave_oven")
# The echo out of the water: the page's name is ``mri``, the engine's module ``magnetic_resonance``.
magnetic_resonance = importlib.import_module("staunlabor.domain.experiments.magnetic_resonance")
# The ball in the tower: the page's name is ``damper``, the engine's module ``tuned_mass_damper``.
tuned_mass_damper = importlib.import_module("staunlabor.domain.experiments.tuned_mass_damper")
# Why gear teeth are curved: the page's name is ``gears``, the engine's module ``gear_teeth``.
gear_teeth = importlib.import_module("staunlabor.domain.experiments.gear_teeth")
# Under one yellow lamp: the page's name is ``sodium``, the engine's module ``sodium_lamp``.
sodium_lamp = importlib.import_module("staunlabor.domain.experiments.sodium_lamp")
# Three gears in one hub: the page's name is ``planetary``, the engine's module ``planetary_gear``.
planetary_gear = importlib.import_module("staunlabor.domain.experiments.planetary_gear")
# How a car gets round the bend: the page's name is ``differential``, the engine's module ``car_differential``.
car_differential = importlib.import_module("staunlabor.domain.experiments.car_differential")
# Silence from two sounds: the page's name is ``silence``, the engine's module ``noise_cancelling``.
noise_cancelling = importlib.import_module("staunlabor.domain.experiments.noise_cancelling")
# A hundred kilos with one hand: the page's name is ``pulleys``, the engine's module ``block_and_tackle``.
block_and_tackle = importlib.import_module("staunlabor.domain.experiments.block_and_tackle")
# The one that is left: the page's name is ``resistance``, the engine's module ``drug_resistance``.
drug_resistance = importlib.import_module("staunlabor.domain.experiments.drug_resistance")
# The washboard in the gravel road: the page's name is ``washboard``, the engine's module ``washboard_road``.
washboard_road = importlib.import_module("staunlabor.domain.experiments.washboard_road")
# Where is the electron?: the page's name is ``orbitals``, the engine's module ``hydrogen_orbitals``.
hydrogen_orbitals = importlib.import_module("staunlabor.domain.experiments.hydrogen_orbitals")
# An atom afloat: the page's name is ``iontrap``, the engine's module ``paul_trap``.
paul_trap = importlib.import_module("staunlabor.domain.experiments.paul_trap")
# A finger lifts a car: the page's name is ``press``, the engine's module ``hydraulic_press``.
hydraulic_press = importlib.import_module("staunlabor.domain.experiments.hydraulic_press")
# Sugar turns the light: the page's name is ``sugarlight``, the engine's module ``optical_rotation``.
optical_rotation = importlib.import_module("staunlabor.domain.experiments.optical_rotation")
# Same formula, another shape: the page's name is ``isomers``, the engine's module ``alkane_isomers``.
alkane_isomers = importlib.import_module("staunlabor.domain.experiments.alkane_isomers")
# The body that always gets up: the page's name and the engine's module are both ``gomboc``.
gomboc = importlib.import_module("staunlabor.domain.experiments.gomboc")
# Not an eclipse every month: the page's name is ``eclipse``, the engine's module ``eclipse_seasons``.
eclipse_seasons = importlib.import_module("staunlabor.domain.experiments.eclipse_seasons")
# The heap that gets no steeper: the page's name is ``sandpile``, the engine's module ``sandpile_slope``.
sandpile_slope = importlib.import_module("staunlabor.domain.experiments.sandpile_slope")

TARGET = ROOT / "frontend/src/features/experiments/simulate/engine-cases.json"
#: Points kept per curve: enough to see a curve that went wrong, few enough that
#: the file stays a test fixture rather than a data set.
KEPT = 24


def _on_orbit() -> dict[str, Any]:
    still = sphere.Sphere(rolling_resistance=0.0)
    o = sphere.orbit(still, 2.0)
    assert o is not None
    return {
        "sphere": still,
        "drive": sphere.Drive(radius_m=0.0, sweep_s=0.0, hold_s=4.0),
        "start_angle_deg": o.angle_deg,
        "start_speed_m_s": o.speed_m_s,
    }


SPHERE_CASES: dict[str, dict[str, Any]] = {
    "a sweep carries the ball up": {
        "sphere": sphere.Sphere(),
        "drive": sphere.Drive(radius_m=0.02, start_hz=0.7, end_hz=2.0, sweep_s=12.0, hold_s=3.0),
    },
    "a jump leaves it near the bottom": {
        "sphere": sphere.Sphere(),
        "drive": sphere.Drive(radius_m=0.02, end_hz=2.5, sweep_s=0.0, hold_s=6.0),
    },
    "a hollow ball": {
        "sphere": sphere.Sphere(ball=sphere.BallKind.HOLLOW),
        "drive": sphere.Drive(radius_m=0.02, start_hz=0.6, end_hz=1.6, sweep_s=6.0, hold_s=2.0),
    },
    "back and forth along a line": {
        "sphere": sphere.Sphere(),
        "drive": sphere.Drive(radius_m=0.015, end_hz=0.95, sweep_s=0.0, hold_s=6.0, path=sphere.DrivePath.LINE),
    },
    "started on its orbit": _on_orbit(),
    "shaken hard along a line from high up: it leaves the wall": {
        "sphere": sphere.Sphere(),
        "drive": sphere.Drive(radius_m=0.05, end_hz=3.0, sweep_s=0.0, hold_s=1.0, path=sphere.DrivePath.LINE),
        "start_angle_deg": 85.0,
    },
    "a small sphere, a big ball, much resistance, a coarse step": {
        "sphere": sphere.Sphere(shell_radius_m=0.10, ball_radius_m=0.04, rolling_resistance=0.05),
        "drive": sphere.Drive(radius_m=0.03, start_hz=1.0, end_hz=2.2, sweep_s=4.0, hold_s=2.0),
        "start_angle_deg": 30.0,
        "step_s": 2e-3,
    },
}

_FAST_FROM_THE_MIDDLE = {"start_x_m": 0.0, "start_speed_m_s": 1.4}

COIL_CASES: dict[str, dict[str, Any]] = {
    "the rule": {"visitor": coil.PressRule(), "duration_s": 9.0},
    "the buttons the wrong way round": {"visitor": coil.PressRule(reversed=True), "duration_s": 4.0},
    "a hand 30 ms late": {"visitor": coil.PressRule(late_s=0.03), "duration_s": 6.0},
    "a hand 20 ms early": {"visitor": coil.PressRule(late_s=-0.02), "duration_s": 4.0},
    "an open coil": {"exhibit": coil.CoilExhibit(idle=coil.Idle.OPEN), "visitor": coil.PressRule(), "duration_s": 4.0},
    "nobody pressing": {"visitor": None, "duration_s": 4.0},
    "a recorded visitor": {
        "exhibit": coil.CoilExhibit(idle=coil.Idle.OPEN),
        "visitor": coil.Scripted(
            presses=(
                (0.30, 0.36, coil.Press.PLUS),
                (0.40, 0.47, coil.Press.MINUS),
                (1.00, 1.20, coil.Press.MINUS),
                (2.00, 2.05, coil.Press.PLUS),
            )
        ),
        "duration_s": 3.0,
    },
    "400 turns at 3 V": {
        "exhibit": coil.CoilExhibit(coil=coil.Coil(turns=400, resistance_ohm=6.6), supply_v=3.0),
        "visitor": coil.PressRule(),
        "duration_s": 6.0,
    },
    "a heavy car on short steep ramps, fast from the middle": {
        "exhibit": coil.CoilExhibit(
            track=coil.Track(car_mass_kg=0.5, ramp_length_m=0.15, ramp_radius_m=0.3, rolling_resistance=0.02)
        ),
        "visitor": coil.PressRule(window_m=0.04),
        "duration_s": 3.0,
        **_FAST_FROM_THE_MIDDLE,
    },
}

#: The timing curve the page draws: one pass at a metre a second.
TIMING_SPEED_M_S = 1.0
TIMING_LATES_S = (-0.04, -0.02, 0.0, 0.01, 0.02, 0.04, 0.06)


#: The platform: pulling in and out under the bearing's friction; hand weights
#: and a push without friction; a spin the bearing stops; and the inertia's
#: parts at postures across the range, which is what the page computes live.
PLATFORM_CASES: dict[str, dict[str, Any]] = {
    "stand_up_and_lean_out": {
        "body": platform.Body(),
        "platform": platform.Platform(),
        "start": platform.Posture(lean_m=0.3),
        "momentum": 20.0,
        "moves": (
            platform.Move(at_s=1.0, lean_m=0.0, over_s=2.0),
            platform.Move(at_s=5.0, lean_m=0.3, over_s=1.0),
        ),
        "duration_s": 8.0,
    },
    "a_push_without_friction": {
        "body": platform.Body(mass_kg=85.0, shoulder_m=0.25),
        "platform": platform.Platform(friction_n_m=0.0, mass_kg=30.0, radius_m=0.45),
        "start": platform.Posture(),
        "momentum": 0.0,
        "moves": (
            platform.Move(at_s=0.5, lean_m=0.35, over_s=0.5, push=12.0),
            platform.Move(at_s=2.0, lean_m=0.1, over_s=1.5),
        ),
        "duration_s": 5.0,
    },
    "the_bearing_stops_it": {
        "body": platform.Body(),
        "platform": platform.Platform(friction_n_m=2.0),
        "start": platform.Posture(lean_m=0.15),
        "momentum": 5.0,
        "moves": (),
        "duration_s": 4.0,
    },
}

#: Leans the inertia is written out at, part by part.
POSTURES = [0.0, 0.05, 0.13, 0.3, 0.4, 0.217]

#: The pit the race's balls jump into: the default race, hollow balls on the
#: shortest run, blocks that slide (and so do not turn) on the longest — each
#: run until the balls lie still, which crosses every contact: a side, the
#: bottom, a wall, ball on ball.
PIT_CASES: dict[str, Any] = {
    "the default race": race.Race(),
    "hollow balls, the shortest run": race.Race(drop_m=0.4, run_m=0.45, ball=race.RaceBall.HOLLOW),
    "blocks that slide, the longest run": race.Race(drop_m=0.3, run_m=1.8, ball=race.RaceBall.SLIDING),
}


#: The elephant: the ball rising from the rim to its height, a push it comes
#: back from, a tilt it cannot hold, too little air to lift it, and another build
#: whose jet is tilted once the ball has risen (tilted from the start, the rise
#: carries it out sideways: 20° below a static limit of 36° is too much there).
ELEPHANT_CASES: dict[str, dict[str, Any]] = {
    "from the rim to its height": {"elephant": elephant.Elephant(), "moves": (), "duration_s": 3.0},
    "a push it comes back from": {
        "elephant": elephant.Elephant(),
        "moves": (elephant.Move(at_s=1.5, tilt_deg=0.0, over_s=0.0, nudge_m_s=0.8),),
        "duration_s": 3.0,
    },
    "a tilt it cannot hold": {
        "elephant": elephant.Elephant(),
        "moves": (elephant.Move(at_s=1.0, tilt_deg=70.0, over_s=1.5),),
        "duration_s": 4.0,
    },
    "too little air": {
        "elephant": elephant.Elephant(jet=elephant.Jet(speed_m_s=11.0)),
        "moves": (),
        "duration_s": 1.0,
    },
    "another build, held tilted": {
        "elephant": elephant.Elephant(
            jet=elephant.Jet(opening_m=0.06, speed_m_s=18.0),
            ball=elephant.FloatingBall(diameter_m=0.12, mass_kg=0.02),
            coanda=0.6,
        ),
        "moves": (elephant.Move(at_s=1.0, tilt_deg=20.0, over_s=1.0),),
        "duration_s": 3.0,
    },
}

#: Single evaluations of the forces, where a run passes quickly or never.
ELEPHANT_POINTS = ((0.05, 0.0, 0.0), (0.3, 0.04, 0.0), (0.5, -0.1, 30.0), (1.2, 0.2, 60.0), (-0.1, 0.0, 0.0))


#: The smoke ring: presses as a hand makes them — smooth, too fast, too slow,
#: uneven with a pause and a pull back up — and a narrow hole that leaves a
#: trailing jet; and the three kinds of flight.
SMOKE_PRESSES: dict[str, dict[str, Any]] = {
    "half a second": {"exhibit": smoke.SmokeExhibit(), "push": smoke.Push(0.08, 0.5)},
    "a jab": {"exhibit": smoke.SmokeExhibit(), "push": smoke.Push(0.08, 0.1)},
    "a slow press": {"exhibit": smoke.SmokeExhibit(), "push": smoke.Push(0.06, 2.0)},
    "a narrow hole": {
        "exhibit": smoke.SmokeExhibit(drum=smoke.Drum(hole_m=0.15, ring_m=0.3)),
        "push": smoke.Push(0.08, 0.5),
    },
}
#: A hand's press as sampled, uneven: down, a pause, a little back up, down again.
SMOKE_HAND = (
    (0.0, 0.05, 0.1, 0.2, 0.3, 0.35, 0.4, 0.5, 0.6, 0.7),
    (0.0, 0.004, 0.015, 0.035, 0.035, 0.03, 0.033, 0.05, 0.07, 0.08),
)
SMOKE_FLIGHTS = {"half a second": 3.0, "a jab": 2.0, "a slow press": 4.0}

#: The ball cannon: the exhibit's stack through its impact and the start of
#: the climb, two balls with a gap, the big ball on top, one lossless ball, and
#: a stiff, soft-bouncing stack — Hertz's contacts closing, overlapping and
#: opening, a contact staying closed at the end — and the big ball on top from
#: high up, its contacts resting through the fall in large steps and then
#: struck by the floor. Short: every step of a
#: contact is fifty small ones, and the page's drops are run in the browser.
CANNON_CASES: dict[str, dict[str, Any]] = {
    "the exhibit": {"stack": cannon.BallStack(), "duration_s": 0.6},
    "cut off mid-impact": {"stack": cannon.BallStack(), "duration_s": 0.455},
    "two balls, a gap": {
        "stack": cannon.BallStack(balls=(cannon.Ball(0.10), cannon.Ball(0.05)), gap_m=0.03, drop_m=0.6),
        "duration_s": 0.5,
    },
    "upside down": {
        "stack": cannon.BallStack(balls=(cannon.Ball(0.05), cannon.Ball(0.07), cannon.Ball(0.10)), drop_m=0.3),
        "duration_s": 0.4,
    },
    "upside down from high up": {
        "stack": cannon.BallStack(balls=(cannon.Ball(0.05), cannon.Ball(0.07), cannon.Ball(0.10)), drop_m=1.5),
        "duration_s": 0.65,
    },
    "one ball, lossless": {
        "stack": cannon.BallStack(balls=(cannon.Ball(0.07),), floor_restitution=1.0, drop_m=0.5),
        "duration_s": 0.6,
    },
    "stiff and soft-bouncing": {
        "stack": cannon.BallStack(floor_restitution=0.5, ball_restitution=0.4, drop_m=0.4, youngs_mpa=40.0),
        "duration_s": 0.5,
    },
    # Five since 2026-12-17: the page's five, through the launch; the heavy
    # ball on top and stiff, its contacts resting in the fall in steps cut in
    # two or three; a soft ball ringing down on the floor, settling in large
    # steps though it moves at millimetres a second; and a 2 cm ball pinched
    # between two of 20 cm, soft and dull, whose launch is read once the work
    # after the floor is spent.
    "five balls": {
        "stack": cannon.BallStack(balls=tuple(cannon.Ball(d) for d in (0.10, 0.07, 0.05, 0.035, 0.025))),
        "duration_s": 0.6,
    },
    "five, the heavy one on top, stiff": {
        "stack": cannon.BallStack(
            balls=tuple(cannon.Ball(d) for d in (0.025, 0.035, 0.05, 0.07, 0.10)), drop_m=0.6, youngs_mpa=200.0
        ),
        "duration_s": 0.45,
    },
    "a soft ball ringing down": {
        "stack": cannon.BallStack(
            balls=(cannon.Ball(0.20),), drop_m=0.05, floor_restitution=0.3, ball_restitution=0.3, youngs_mpa=0.5
        ),
        "duration_s": 0.6,
    },
    "a small ball pinched, soft and dull": {
        "stack": cannon.BallStack(
            balls=(cannon.Ball(0.20), cannon.Ball(0.02), cannon.Ball(0.20)),
            drop_m=0.05,
            floor_restitution=0.3,
            ball_restitution=0.3,
            youngs_mpa=0.5,
        ),
        "duration_s": 0.3,
    },
}


#: Jacobi's functions where the AGM is short and where it is long, on both sides
#: of zero and past a period, and at the ends of the parameter.
JACOBI_POINTS: tuple[tuple[float, float], ...] = (
    (0.3, 0.0),
    (0.3, 1e-20),
    (-2.2, 0.1),
    (1.7, 0.5),
    (5.0, 0.9),
    (11.0, 0.999),
    (0.7, 1.0),
)

#: The exact pendulum: small, wide, nearly over the top, and a minute in.
PENDULUM_ANGLES: tuple[tuple[float, float, float], ...] = (
    (0.34, 15.0, 0.37),
    (0.34, 15.0, 60.0),
    (0.21, 2.0, 59.3),
    (1.0, 90.0, 1.1),
    (2.0, 170.0, 7.7),
    (0.5, 0.0, 1.0),
)

#: The stepped pendulum: free, damped, and at a coarse step.
SWING_CASES: dict[str, dict[str, Any]] = {
    "a wide free swing": {"length_m": 0.5, "amplitude_deg": 60.0, "duration_s": 3.0},
    "a damped swing": {"length_m": 1.0, "amplitude_deg": 20.0, "duration_s": 4.0, "damping_per_s": 0.3},
    "a coarse step": {"length_m": 0.2, "amplitude_deg": 120.0, "duration_s": 2.0, "step_s": 5e-3},
}

#: The pendulum wave: the default row, a textbook one let go wide, and a short
#: row of few swings.
WAVE_CASES: dict[str, Any] = {
    "the default row": wave.PendulumWave(),
    "tuned for small swings, let go at 30°": wave.PendulumWave(tuned_deg=0.0, amplitude_deg=30.0),
    "five pendulums, a slow cycle": wave.PendulumWave(count=5, cycle_s=90.0, longest_swings=40, amplitude_deg=8.0),
}


#: The harmonograph: the default drawing, an undamped pair let go at different
#: widths, phases past half a swing, and a near 1:1 at a coarse step.
HG = harmonograph.HarmonographPendulum
HARMONOGRAPH_CASES: dict[str, dict[str, Any]] = {
    "the default drawing": {"h": harmonograph.Harmonograph(), "duration_s": 6.0},
    "undamped, let go at 30° and 5°": {
        "h": harmonograph.Harmonograph(
            pen=HG(amplitude_deg=30.0, damping_per_s=0.0), board=HG(length_m=0.36, amplitude_deg=5.0, damping_per_s=0.0)
        ),
        "duration_s": 4.0,
    },
    "phases past half a swing, heavily damped": {
        "h": harmonograph.Harmonograph(
            pen=HG(phase_deg=250.0, damping_per_s=0.5), board=HG(length_m=0.2, phase_deg=135.0, damping_per_s=0.3)
        ),
        "duration_s": 3.0,
    },
    "near one to one, a coarse step": {
        "h": harmonograph.Harmonograph(board=HG(length_m=0.79, phase_deg=90.0)),
        "duration_s": 5.0,
        "step_s": 4e-3,
    },
}


#: The double cone: the default, up the rails; steep rails, down them from the
#: top; rails at the boundary, where it stays; a fat cone on wide short rails at
#: a coarse step.
CONE_CASES: dict[str, dict[str, Any]] = {
    "the default, up the rails": {"ex": cone.ConeExhibit(), "duration_s": 3.0},
    "steep rails, down them": {"ex": cone.ConeExhibit(rails=cone.Rails(slope_deg=10.0)), "duration_s": 4.0},
    "at the boundary": {
        "ex": cone.ConeExhibit(rails=cone.Rails(slope_deg=7.546280442894854)),
        "duration_s": 0.5,
        "start_x_m": 0.1,
    },
    "a fat cone, wide short rails, a coarse step": {
        "ex": cone.ConeExhibit(cone.DoubleCone(0.12, 35.0), cone.Rails(30.0, 6.0, 0.05, 0.15)),
        "duration_s": 2.0,
        "step_s": 4e-3,
    },
}

#: The water parabola: a surface wet, at the dry rate, dry, spilling, at rest;
#: and the water spinning up, spinning down, and from one rate to a faster one.
PARABOLA_RATES = (0.0, 6.0, 13.20380416563516, 15.0, 25.0)
PARABOLA_SPINS: dict[str, dict[str, Any]] = {
    "spinning up": {"v": parabola.Vessel(), "vessel_rate": 10.0, "duration_s": 20.0},
    "spinning down": {"v": parabola.Vessel(), "vessel_rate": 0.0, "duration_s": 20.0, "start_rate": 12.0},
    "a shallow wide dish, faster, a coarse step": {
        "v": parabola.Vessel(radius_m=0.5, height_m=0.2, fill_m=0.02),
        "vessel_rate": 6.0,
        "duration_s": 10.0,
        "start_rate": 3.0,
        "step_s": 0.05,
    },
}

#: The coupled pendulums: one pushed, both together, against each other wide,
#: unequal and damped, and no spring at all at a coarse step.
CB = coupled.Bob
COUPLED_CASES: dict[str, dict[str, Any]] = {
    "one pushed": {"cp": coupled.CoupledPendulums(), "start": coupled.Start.ONE, "amplitude_deg": 5.0},
    "both together": {"cp": coupled.CoupledPendulums(), "start": coupled.Start.TOGETHER, "amplitude_deg": 10.0},
    "against each other, wide": {
        "cp": coupled.CoupledPendulums(spring_n_m=3.0),
        "start": coupled.Start.AGAINST,
        "amplitude_deg": 40.0,
    },
    "unequal and damped": {
        "cp": coupled.CoupledPendulums(right=CB(0.6, 0.3), spring_at_m=0.4, damping_per_s=0.2),
        "start": coupled.Start.ONE,
        "amplitude_deg": 15.0,
    },
    "no spring, a coarse step": {
        "cp": coupled.CoupledPendulums(spring_n_m=0.0),
        "start": coupled.Start.ONE,
        "amplitude_deg": 20.0,
        "step_s": 5e-3,
    },
}

#: Galileo's pendulum: the same height, over the top, slack and taut again, and
#: a long string at a coarse step.
PEG_CASES: dict[str, dict[str, Any]] = {
    "the same height": {"p": peg.PegPendulum(), "duration_s": 5.0},
    "over the top": {"p": peg.PegPendulum(start_deg=90.0, peg_depth_m=0.62), "duration_s": 3.0},
    # The loop check's build, on the edge itself: h comes out a last bit short of 2.5·r.
    "on the loop's edge": {"p": peg.PegPendulum(start_deg=90.0, peg_depth_m=0.60), "duration_s": 3.0},
    "slack, then taut": {"p": peg.PegPendulum(start_deg=90.0, peg_depth_m=0.58), "duration_s": 4.0},
    "the page's slack string, wound over the peg in flight": {
        "p": peg.PegPendulum(start_deg=90.0, peg_depth_m=0.55),
        "duration_s": 4.0,
    },
    "slack, then off the peg in flight": {"p": peg.PegPendulum(start_deg=90.0, peg_depth_m=0.45), "duration_s": 4.0},
    "a long string, a coarse step": {
        "p": peg.PegPendulum(length_m=3.0, peg_depth_m=2.0, start_deg=70.0),
        "duration_s": 6.0,
        "step_s": 4e-3,
    },
}

#: Maxwell's wheel: the default disc over two bounces, a lossless ring, and a
#: heavy wheel on a fat axle with soft strings, sampled finely.
MAXWELL_CASES: dict[str, dict[str, Any]] = {
    "the default disc": {"w": maxwell.MaxwellWheel(), "duration_s": 14.0, "samples": 50},
    "a ring without losses": {
        "w": maxwell.MaxwellWheel(shape=maxwell.Shape.RING, loss=0.0, drop_m=0.3),
        "duration_s": 8.0,
        "samples": 50,
    },
    "a heavy wheel, a fat axle, soft strings": {
        "w": maxwell.MaxwellWheel(mass_kg=3.0, axle_radius_m=0.02, stiffness_n_m=500.0, loss=0.1),
        "duration_s": 3.0,
        "samples": 400,
    },
}

#: The double pendulum: wild, gentle, unequal and damped at a coarse step; and
#: the Lyapunov measurement, short, so both halves of the check stay quick.
CHAOS_CASES: dict[str, dict[str, Any]] = {
    "wild": {"dp": chaos.DoublePendulum(), "start": (120.0, 120.0), "duration_s": 4.0},
    "gentle": {"dp": chaos.DoublePendulum(), "start": (5.0, 7.0), "duration_s": 3.0},
    "a light upper arm, the step cut to a seventh": {
        "dp": chaos.DoublePendulum(length1_m=0.1, length2_m=0.1, mass1_kg=0.05, mass2_kg=2.0),
        "start": (120.0, 120.0),
        "duration_s": 1.0,
        # Its arms whip round so fast that the last digit's rounding grows by
        # 10⁷ in 3 s: the two sides agree to the cases' digits for half a second.
        "lyapunov_s": 0.5,
    },
    "unequal and damped, a coarse step": {
        "dp": chaos.DoublePendulum(length2_m=0.5, mass2_kg=0.2, damping_per_s=0.1),
        "start": (-90.0, 170.0),
        "duration_s": 3.0,
        "step_s": 4e-3,
        "nudge_deg": 0.5,
    },
}

#: The waterwheel: still, steady after one reversal, chaotic, and a strong brake
#: at a coarse step; and the page's 200 s run in each of the behaviours it names.
WATERWHEEL_CASES: dict[str, dict[str, Any]] = {
    "still": {"w": waterwheel.WaterWheel(rho=0.5), "duration_s": 20.0},
    "steady": {"w": waterwheel.WaterWheel(rho=10.0), "duration_s": 30.0},
    "chaotic": {"w": waterwheel.WaterWheel(), "duration_s": 30.0},
    "the page's run, steady": {"w": waterwheel.WaterWheel(rho=10.0), "duration_s": 200.0},
    "the page's run, chaotic": {"w": waterwheel.WaterWheel(), "duration_s": 200.0},
    "below ρ_H, wandering on": {"w": waterwheel.WaterWheel(rho=16.0), "duration_s": 200.0},
    "a repeating pattern": {"w": waterwheel.WaterWheel(sigma=15.0, rho=32.0), "duration_s": 200.0},
    "not yet settled": {"w": waterwheel.WaterWheel(leak_per_s=0.01), "duration_s": 200.0},
    "a strong brake, a coarse step": {
        "w": waterwheel.WaterWheel(sigma=30.0, rho=60.0, leak_per_s=1.0),
        "duration_s": 5.0,
        "step_tau": 0.04,
    },
}

#: Foucault's pendulum: Winterthur, the pole, the equator, the south; the bob's
#: place a second, an hour and a day in.
FOUCAULT_CASES = (
    foucault.FoucaultPendulum(),
    foucault.FoucaultPendulum(length_m=67.0, amplitude_m=3.0, latitude_deg=90.0),
    foucault.FoucaultPendulum(latitude_deg=0.0),
    foucault.FoucaultPendulum(length_m=5.0, amplitude_m=0.2, latitude_deg=-33.9),
)
FOUCAULT_TIMES = (0.0, 1.3, 3600.0, 86400.0)

#: The carousel: a puck and a ball thrown straight and aimed ahead, clockwise
#: and still platforms, a ball that never leaves.
CC = coriolis.Carousel
CT = coriolis.Throw
CORIOLIS_CASES = (
    (CC(), CT()),
    (CC(), CT(aim_deg=40.0, body=coriolis.Body.BALL)),
    (CC(radius_m=4.0, rpm=-12.0), CT(speed_m_s=6.0, aim_deg=-30.0)),
    (CC(rpm=0.0), CT(speed_m_s=1.0, aim_deg=20.0, body=coriolis.Body.BALL)),
    (CC(rpm=30.0), CT(speed_m_s=0.5, aim_deg=80.0, body=coriolis.Body.BALL)),
)

#: Newton's cradle: touching and gapped, elastic and damped, two lifted, a
#: short row of big balls; each impact, and a short run through one.
CRADLE_CASES = (
    (cradle.Cradle(), cradle.Pull()),
    (cradle.Cradle(gap_m=1e-4, restitution=1.0), cradle.Pull()),
    (cradle.Cradle(), cradle.Pull(balls=2, angle_deg=20.0)),
    (cradle.Cradle(count=3, diameter_m=0.05, string_m=0.3, restitution=0.8), cradle.Pull(angle_deg=45.0)),
)

#: Where the heights and the contact are written out along the rails.
CONE_POINTS = (0.0, 0.07, 0.15, 0.3)


#: The gravity well: the exhibit's start, a rosette without resistance, a wide
#: shallow funnel thrown outward, and a ball sent almost straight at the hole.
WELL_CASES = (
    (well.Funnel(), well.Launch()),
    (well.Funnel(rolling_resistance=0.0), well.Launch(0.3, 10.0)),
    (well.Funnel(k_m2=0.005, rim_m=0.6, hole_m=0.02, rolling_resistance=0.004), well.Launch(0.6, -15.0)),
    (well.Funnel(), well.Launch(0.1, 80.0)),
)


#: Resonance: the exhibit's rack in step with its third rod and between two,
#: swept, and a stiff, well-damped rack of three.
RESONANCE_CASES = (
    (resonance.Rack(), 2.0933, 0.0),
    (resonance.Rack(), 2.0, 0.0),
    (resonance.Rack(), 1.5, 0.05),
    (resonance.Rack(lengths_m=(0.3, 0.25, 0.2), diameter_m=0.004, damping_ratio=0.05, table_m=0.002), 20.0, -0.5),
)


#: The gyroscope wheel: let go from rest and turning steadily, tilted up, slow
#: enough to nod widely, and still (it drops).
GYROSCOPE_CASES = (
    (gyroscope.Wheel(), gyroscope.Release()),
    (gyroscope.Wheel(), gyroscope.Release(tilt_deg=70.0, steady=True)),
    (gyroscope.Wheel(mass_kg=1.0, radius_m=0.2, axle_m=0.25, rpm=60.0), gyroscope.Release(tilt_deg=110.0)),
    (gyroscope.Wheel(rpm=0.0), gyroscope.Release()),
)


#: The arch: the exhibit's semicircle, a pointed arch loaded off the middle, a
#: catenary loaded on the other side, one too thin to stand, and a fine one.
ARCH_CASES = (
    (arch.Arch(), arch.Load()),
    (arch.Arch(shape="pointed", thickness_m=0.1), arch.Load(0.5, 500.0)),
    (arch.Arch(shape="catenary", blocks=12), arch.Load(-0.3, 2000.0)),
    (arch.Arch(thickness_m=0.08), arch.Load()),
    (arch.Arch(span_m=5.0, thickness_m=0.4, blocks=40), arch.Load(0.0, 3000.0)),
)


#: The floating top: the exhibit's, one too heavy and one too light, the exhibit's
#: warmed until it lands and cooled until it slides, a solid disc and a ring
#: half again as strong with a stronger top.
LEVITATION_CASES = (
    (levitation.Base(), levitation.Top(), 0.0),
    (levitation.Base(), levitation.Top(mass_kg=0.0239), 0.0),
    (levitation.Base(), levitation.Top(mass_kg=0.0230), 0.0),
    (levitation.Base(), levitation.Top(), 3.5),
    (levitation.Base(), levitation.Top(), -4.5),
    (levitation.Base(inner_radius_m=0.0), levitation.Top(mass_kg=0.01), 1.0),
    (levitation.Base(magnetisation_a_m=4.8e5), levitation.Top(moment_a_m2=0.9, mass_kg=0.05), -2.0),
)

#: Heights the field and the lift are compared at, in metres.
LEVITATION_HEIGHTS = (0.0, 0.004, 0.02, 0.0436, 0.046, 0.0481, 0.07, 0.15)


#: The slow LC circuit: the exhibit's; more resistance, and nearly too much; the
#: critical case exactly (ω₀ = γ = 5/s) and a hair either side of it, where the
#: three solutions meet; creeping back; a quick one on a higher battery.
CIRCUIT_CASES = (
    circuit.Circuit(),
    circuit.Circuit(resistance_ohm=300.0),
    circuit.Circuit(resistance_ohm=2000.0),
    circuit.Circuit(inductance_h=4.0, capacitance_f=0.01, resistance_ohm=40.0),
    circuit.Circuit(inductance_h=4.0, capacitance_f=0.01, resistance_ohm=40.0 * (1 - 1e-6)),
    circuit.Circuit(inductance_h=4.0, capacitance_f=0.01, resistance_ohm=40.0 * (1 + 1e-6)),
    circuit.Circuit(resistance_ohm=4000.0),
    circuit.Circuit(inductance_h=20.0, capacitance_f=20e-6, resistance_ohm=10.0, voltage_v=20.0),
)

#: When after the switch the cases are compared, in seconds.
CIRCUIT_TIMES = (0.0, 0.05, 0.2429, 0.5, 1.0, 2.5, 7.0, 15.0)

#: The draining vessel: the exhibit's tube with a hand that pulls the lowest
#: plug, then the top one, puts the top one back, pulls the middle one and lets
#: it run to the lowest hole and stop there; all three at once; a wide hole in a
#: narrow tube on no stand, the level starting under the top hole, so one plug
#: pulled lets nothing out; a long run from a fat tube, the level falling past
#: a hole and the hand acting on the same step as another.
VESSEL_CASES: tuple[dict[str, Any], ...] = (
    {
        "vessel": vessel.DrainingVessel(),
        "plugs": (
            vessel.Plug(0.0, 0, True),
            vessel.Plug(3.0, 2, True),
            vessel.Plug(7.5, 2, False),
            vessel.Plug(9.0, 1, True),
        ),
        "duration_s": 80.0,
    },
    {
        "vessel": vessel.DrainingVessel(),
        "plugs": (vessel.Plug(0.0, 0, True), vessel.Plug(0.0, 1, True), vessel.Plug(0.0, 2, True)),
        "duration_s": 60.0,
    },
    {
        "vessel": vessel.DrainingVessel(
            diameter_m=0.04, fill_m=0.5, hole_diameter_m=0.01, discharge=0.95, stand_m=0.0, holes_m=(0.0, 0.3, 0.6)
        ),
        "plugs": (vessel.Plug(0.5, 2, True), vessel.Plug(1.0, 0, True), vessel.Plug(1.0, 1, True)),
        "duration_s": 8.0,
    },
    {
        "vessel": vessel.DrainingVessel(diameter_m=0.2, hole_diameter_m=0.004, holes_m=(0.1, 0.5)),
        "plugs": (vessel.Plug(2.0, 1, True), vessel.Plug(2.0, 0, True), vessel.Plug(400.0, 0, False)),
        "duration_s": 600.0,
    },
)

#: Levels and moments the closed form and the jets are compared at.
VESSEL_LEVELS = (0.0, 0.05, 0.2, 0.35, 0.5, 0.9, 1.0)
VESSEL_TIMES = (0.0, 5.0, 19.99, 40.0, 68.0, 70.0)


#: The falling plates: the exhibit's column; a strong one of short magnets; a
#: weak one of long magnets, tall. Each with the exhibit's four plates, and the
#: exhibit's column also with brass, a narrow tall strip, teeth that fit the
#: plate exactly (so the count's floor is a whole number), the finest teeth and
#: a thick slotted copper plate.
PLATE_COLUMNS = (
    plates.MagnetColumn(),
    plates.MagnetColumn(field_t=0.4, pitch_m=0.01, drop_m=0.3),
    plates.MagnetColumn(field_t=0.05, pitch_m=0.2, drop_m=2.0),
)
PLATE_EXTRAS = (
    plates.Plate("brass"),
    plates.Plate("copper", width_m=0.01, height_m=0.5),
    plates.Plate("aluminium", height_m=0.118, tooth_m=0.008),
    plates.Plate("aluminium", tooth_m=0.001),
    plates.Plate("copper", thickness_m=0.05, tooth_m=0.03),
)
#: After the plate is let go, in seconds; and how far its top edge has fallen,
#: in metres, where the brake and the currents are compared.
PLATE_TIMES = (0.0, 0.003, 0.02, 0.1, 0.5, 2.0, 9.0)
PLATE_DEPTHS = (0.0, 0.0137, 0.2)
#: Points on the plate the stream function is compared at: ``(x, y)`` from the
#: middle and up from the lower edge, in metres; and the loops summed.
PLATE_POINTS = ((0.0, 0.004), (0.02, 0.031), (-0.045, 0.0602), (0.0, 0.0085), (0.049, 0.119))
PLATE_TERMS = 16

#: The bouncing ball: the exhibit's two from 30 cm, the table-tennis ball by
#: the rules' 305 mm; a heavy small ball the air cannot touch; a light big one
#: the air holds back hard, bouncing nearly forever; a dull ball from a
#: centimetre; a basketball-like one from a metre and a half.
BOUNCE_CASES = (
    (bounce.STEEL, 0.30),
    (bounce.TABLE_TENNIS, 0.30),
    (bounce.TABLE_TENNIS, 0.305),
    (bounce.BouncingBall(mass_kg=10, diameter_m=0.005, restitution=0.9), 0.5),
    (bounce.BouncingBall(mass_kg=0.05, diameter_m=0.3, restitution=0.99), 2.0),
    (bounce.BouncingBall(mass_kg=0.0027, diameter_m=0.04, restitution=0.5), 0.01),
    (bounce.BouncingBall(mass_kg=0.6, diameter_m=0.24, restitution=0.8), 1.5),
)
#: After the ball is let go, in seconds.
BOUNCE_TIMES = (0.0, 0.05, 0.2, 0.26, 0.5, 0.9, 1.7, 3.3, 6.0, 30.0)

#: The overhang: stacks that hold, at the edge exactly and short of it, and
#: stacks that tip at the bottom, in the middle and at the top; one block, and
#: blocks sitting off their footing altogether.
OVERHANG_STACKS = (
    (-1.0,),
    (-0.4,),
    (-0.6, -0.3, 0.1),
    (-0.9, -0.7, -0.5, -0.3),
    (-0.5, -0.2, 0.3, 0.2, 0.25),
    (-1.0, -1.0, -1.0, -1.0, 0.1),
    (-0.2, 0.9, -0.5),
    (-1.9, 1.5),
)
#: Reaches the fewest blocks are found for, in lengths.
OVERHANG_REACHES = (0.25, 0.5, 0.75, 1.0, 1.5, 2.0, 2.5, 3.0, 4.0)

#: The Cartesian diver: the exhibit's let go just off its hover depth both
#: ways, from the surface unsqueezed and squeezed hard; a diver with more air
#: in a deep bottle; a heavy wide one in a short bottle.
DIVER_RUNS = (
    (diver.Diver(), diver.Bottle(), "hover-", 10000.0),
    (diver.Diver(), diver.Bottle(), "hover+", 10000.0),
    (diver.Diver(), diver.Bottle(), 0.0, 0.0),
    (diver.Diver(), diver.Bottle(), 0.0, 20000.0),
    (diver.Diver(air_m3=2.5e-6), diver.Bottle(depth_m=1.5), 0.4, 30000.0),
    (
        diver.Diver(glass_kg=0.02, glass_m3=5e-6, air_m3=1.6e-5, diameter_m=0.03),
        diver.Bottle(depth_m=0.1),
        0.05,
        4000.0,
    ),
)
DIVER_STEPS = 1500
#: Squeezes the hover depth and depths the bubble and lift are compared at.
DIVER_SQUEEZES = (0.0, 5000.0, 9000.0, 10883.5, 15000.0)
DIVER_DEPTHS = (0.0, 0.07, 0.3, 1.2)

#: The ship that rights itself: the weight on the deck let go at 20° and,
#: undamped, at half a degree; in the keel from lying on its side; up the mast
#: from 2°, going over; at the height where it just lolls; on the deck past
#: where it can come back; a wider hull with a heavier weight heeled the other
#: way. Every build's stability curve over a whole turn, and its figures.
SHIP_RUNS = (
    (ship.Hull(), ship.Weight(), ship.DAMPING_PER_S, 20.0),
    (ship.Hull(), ship.Weight(), 0.0, 0.5),
    (ship.Hull(), ship.Weight(height_m=-0.15), ship.DAMPING_PER_S, 90.0),
    (ship.Hull(), ship.Weight(height_m=0.35), ship.DAMPING_PER_S, 2.0),
    (ship.Hull(), ship.Weight(height_m=0.278), ship.DAMPING_PER_S, 1.0),
    (ship.Hull(), ship.Weight(), 1.0, 80.0),
    (ship.Hull(beam_m=0.3), ship.Weight(mass_kg=2.5, height_m=0.3), 2.0, -30.0),
)
SHIP_STEPS = 1000
SHIP_ANGLES = tuple(7.5 * k for k in range(-24, 25))


#: Light: the observer at the fit's bell centres and the ends of the range;
#: lamps from a candle's glow to a blue sky's; colours inside the screen's
#: range, below it, above it and dark.
COLOUR_WAVELENGTHS = (380.0, 437.0, 442.0, 501.1, 555.0, 568.8, 599.8, 700.0, 780.0)
COLOUR_LAMPS = (1500.0, 3000.0, 5800.0, 6500.0, 15000.0)
COLOUR_SCREEN = ((0.18, 0.18, 0.18), (-0.1, 0.5, 0.2), (2.0, -1.0, 0.5), (0.002, 0.5, 1.0), (-0.2, 0.0, -0.1))

#: The glass-bead rainbow: the exhibit's glass, a raindrop, a dense bead
#: that rings close to the head's shadow, and a weak one without dispersion;
#: rays from the centre to the rim, through the rainbow ray.
RAINBOW_BEADS = (
    rainbow.GLASS,
    rainbow.WATER,
    rainbow.Bead(index=1.9, dispersion_nm2=8000.0),
    rainbow.Bead(index=1.3, dispersion_nm2=0.0),
)
RAINBOW_IMPACTS = (0.0, 0.2, 0.5, 0.75, 0.9, 0.99)
RAINBOW_WAVELENGTHS = (400.0, 589.3, 700.0)

#: Why the sky is blue: the exhibit's tube, a long cloudy one, a short clear
#: wide one; the sun from the horizon to overhead; the light scattered down at
#: and near one air.
SKY_TUBES = (
    sky.Tube(),
    sky.Tube(length_m=2.5, cloudiness_per_m=3.0),
    sky.Tube(length_m=0.3, radius_m=0.1, cloudiness_per_m=0.2),
)
SKY_HEIGHTS = (0.0, 2.0, 5.0, 10.0, 30.0, 60.0, 88.61, 90.0)
SKY_DOWN = ((0.05, 1.0), (0.2, 1.0 + 1e-9), (0.2, 1.5), (1.0, 38.0))

#: The double slit: the exhibit's, a wide pair close to the wall, a far one, a
#: pair barely wider apart than a slit; violet, green and red lasers; the wall
#: across the middle band and a half again (the page's span), 81 points.
SLITS = (
    slits.Slits(),
    slits.Slits(spacing_m=0.3e-3, width_m=0.08e-3, distance_m=1.5),
    slits.Slits(spacing_m=1e-3, width_m=0.2e-3, distance_m=5.0),
    slits.Slits(spacing_m=0.12e-3, width_m=0.1e-3, distance_m=0.5),
)
SLITS_NM = (405.0, 532.0, 650.0)
SLITS_POINTS = 81

#: The third polarising filter: an ideal sheet, Polaroid's, and a poor one that
#: passes a tenth across; stacks of one to five filters at angles past 90° and
#: below 0°; the middle of three over half a turn, behind a crossed and a
#: slanted last; up to the most filters between a crossed pair.
POLARIZER_SHEETS = (polarizer.IDEAL, polarizer.POLAROID, polarizer.Sheet(transmission=0.5, extinction=0.1))
POLARIZER_STACKS = ((0.0,), (0.0, 90.0), (0.0, 30.0), (0.0, 45.0, 90.0), (10.0, -35.0, 120.0, 181.5, 90.0))
POLARIZER_MIDDLES = tuple(15.0 * k for k in range(13))
POLARIZER_LASTS = (90.0, 60.0)
POLARIZER_BETWEEN = (0, 1, 2, 5, 10, polarizer.MOST_BETWEEN)

#: Cold or warm?: the exhibit's table, a warm room and a warm hand with a small
#: cube, a cold room and a cold hand with the largest cube; every block on each,
#: at times from naught past the aluminium's melting of the cube to an hour.
CONTACT_TABLES = (
    contact.Table(),
    contact.Table(room_c=30.0, hand_c=36.0, cube_m=0.02),
    contact.Table(room_c=5.0, hand_c=20.0, cube_m=0.06),
)
CONTACT_TIMES = (0.0, 0.25, 1.0, 10.0, 60.0, 267.0, contact.ICE_SPAN_S, 3600.0)

#: The light in the water jet: the exhibit's jet with the laser straight, at
#: 30°, just past its limit, past it and steeply down; the sharpest bend the
#: bounds allow, straight (some light out), up and steeply down (some back off
#: the inner edge); a level just below the leak; a fast thin jet of glass's index.
JET_BEAMS = (
    (jet.Jet(), (0.0, 30.0, 41.0, 45.0, -50.0)),
    (jet.Jet(level_m=0.005, hole_m=0.01), (0.0, 20.0, -60.0)),
    (jet.Jet(level_m=0.006), (0.0,)),
    (jet.Jet(level_m=0.3, hole_m=0.002, drop_m=0.8, index=1.5), (10.0, 45.0)),
)
#: Where the axis and its normal are written, as shares of the way to the basin;
#: the cosines the reflectance is written at.
JET_ALONG = (0.0, 0.25, 0.5, 1.0)
JET_COSINES = (1.0, 0.9, 0.7, 0.66, 0.5, 0.2, 0.0)

#: Beats: the exhibit's fork, a low heavy one ringing long, a high light one
#: ringing short; riders from none to the heaviest at the tip; the sound over
#: five seconds, finely enough to follow a 1000 Hz fork.
BEATS_FORKS = (
    beats.Fork(),
    beats.Fork(frequency_hz=256.0, prong_kg=0.05, decay_s=10.0),
    beats.Fork(frequency_hz=1000.0, prong_kg=0.005, decay_s=2.0),
)
BEATS_RIDERS = (
    beats.Rider(mass_kg=0.0, position=0.0),
    beats.Rider(),
    beats.Rider(mass_kg=0.002, position=0.5),
    beats.Rider(mass_kg=0.005, position=1.0),
    beats.Rider(mass_kg=0.0003, position=0.15),
)
BEATS_TIMES = tuple(5.0 * k / 20000 for k in range(20001))

#: Doppler: the exhibit's car; seven tenths of sound beside the road and on it;
#: at sound; half again as fast beside the road and on it; a standing car; one
#: just below sound close to the road; times before the car passes, at it, at
#: the fronts' pile-up and after, and the instants the fronts are drawn at.
DOPPLER_PASSES = (
    doppler.Pass(),
    doppler.Pass(speed_m_s=0.7 * doppler.SOUND_M_S),
    doppler.Pass(speed_m_s=0.7 * doppler.SOUND_M_S, distance_m=0.0),
    doppler.Pass(speed_m_s=doppler.SOUND_M_S),
    doppler.Pass(speed_m_s=1.5 * doppler.SOUND_M_S),
    doppler.Pass(speed_m_s=1.5 * doppler.SOUND_M_S, distance_m=0.0),
    doppler.Pass(speed_m_s=0.0, tone_hz=250.0, distance_m=60.0),
    doppler.Pass(speed_m_s=0.99 * doppler.SOUND_M_S, tone_hz=1000.0, distance_m=5.0),
)
DOPPLER_TIMES = (-12.0, -1.0, -0.3, -0.05, 0.0, 0.02, 0.0435, 0.06, 0.25, 1.0, 9.0)
DOPPLER_SENT = (-2.0, -0.1, 0.0, 0.3)
DOPPLER_COSINES = (-1.0, -0.5, 0.0, 0.3, 0.9)
DOPPLER_FRONTS_AT = (-0.2, 0.0, 0.25, 1.0)


def thin(values: Any) -> Any:
    """A curve as its length and every so many of its points, the last always
    among them; anything else as it is, recursively."""
    if isinstance(values, (list, tuple)) and values and all(isinstance(v, (int, float)) for v in values):
        if len(values) > KEPT and any(isinstance(v, float) for v in values):
            step = max(1, len(values) // KEPT)
            at = sorted({*range(0, len(values), step), len(values) - 1})
            return {"length": len(values), "at": at, "values": [float(values[i]) for i in at]}
        if len(values) > KEPT:
            # The presses: integers, thinned the same way.
            step = max(1, len(values) // KEPT)
            at = sorted({*range(0, len(values), step), len(values) - 1})
            return {"length": len(values), "at": at, "values": [values[i] for i in at]}
        return list(values)
    if isinstance(values, dict):
        return {k: thin(v) for k, v in values.items()}
    if isinstance(values, (list, tuple)):
        return [thin(v) for v in values]
    return values


def _visitor(visitor: Any) -> Any:
    if visitor is None:
        return None
    if isinstance(visitor, coil.Scripted):
        return {"kind": "scripted", **asdict(visitor)}
    return {"kind": "rule", **asdict(visitor)}


def _pendulum_cases(out: dict[str, Any]) -> None:
    """The pendulum block and the exhibits on it: Jacobi's functions, the exact
    angle, the stepped swing, the wave's lengths and lags."""
    # The pendulum's constants as `pendulum.ts` spells them; the sampling and
    # the longest run have moved to `numerics.py`, which every stepped run shares.
    out["constants"]["pendulum"] = {
        "G": pendulum.G,
        "STEP_S": pendulum.STEP_S,
        "SAMPLES_PER_S": numerics.SAMPLES_PER_S,
        "MAX_DURATION_S": numerics.MAX_DURATION_S,
    }
    for u, m in JACOBI_POINTS:
        out["jacobi"].append({"u": u, "m": m, "sncndn": list(pendulum.jacobi(u, m))})
    for length, amplitude, t in PENDULUM_ANGLES:
        out["pendulum_angles"].append(
            {
                "length_m": length,
                "amplitude_deg": amplitude,
                "t": t,
                "angle_deg": pendulum.angle_deg(length, amplitude, t),
                "period_s": pendulum.period_s(length, amplitude),
            }
        )
    for name, case in SWING_CASES.items():
        out["swing"].append({"name": name, **case, "run": thin(asdict(pendulum.swing(**case)))})
    for name, row in WAVE_CASES.items():
        out["wave"].append(
            {
                "name": name,
                "wave": asdict(row),
                "lengths_m": list(wave.lengths_m(row)),
                "lag_deg": list(wave.lag_deg(row)),
                "spread_deg": wave.spread_deg(row),
            }
        )


def _cradle_cases(out: dict[str, Any]) -> None:
    for cr, pull in CRADLE_CASES:
        out["cradle"].append(
            {
                "cr": asdict(cr),
                "pull": asdict(pull),
                "impact": asdict(cradle.impact(cr, pull)),
                "duration_s": CRADLE_S,
                "every": _every(cradle),
                "run": thin(asdict(cradle.run(cr, pull, CRADLE_S))),
            }
        )


def _well_cases(out: dict[str, Any]) -> None:
    for f, launch in WELL_CASES:
        out["well"].append(
            {
                "f": asdict(f),
                "launch": asdict(launch),
                "circular": [
                    [r, well.circular_speed_m_s(f, r), well.circular_period_s(f, r)]
                    for r in (f.hole_m, f.start_m, f.rim_m)
                ],
                "duration_s": WELL_S,
                "every": _every(well),
                "run": thin(asdict(well.run(f, launch, WELL_S))),
            }
        )


def _resonance_cases(out: dict[str, Any]) -> None:
    out["resonance_constants"] = {
        "BETA1": resonance.BETA1,
        "GAMMA": resonance.GAMMA,
        "LAMBDA": resonance.LAMBDA,
        "G": resonance.G,
        "shape": [resonance.shape(i / 10) for i in range(11)],
    }
    for rack, drive, sweep in RESONANCE_CASES:
        out["resonance"].append(
            {
                "rack": asdict(rack),
                "drive_hz": drive,
                "sweep_hz_per_s": sweep,
                "natural_hz": [resonance.natural_hz(rack, length) for length in rack.lengths_m],
                "steady_m": [resonance.steady_m(rack, length, drive) for length in rack.lengths_m],
                "duration_s": RESONANCE_S,
                "every": _every(resonance),
                "run": thin(asdict(resonance.run(rack, drive, RESONANCE_S, sweep))),
            }
        )


def _gyroscope_cases(out: dict[str, Any]) -> None:
    for w, release in GYROSCOPE_CASES:
        y, m = gyroscope.start(w, release)
        out["gyroscope"].append(
            {
                "wheel": asdict(w),
                "release": asdict(release),
                "start": list(y),
                "motion": asdict(m),
                "rates": (
                    [gyroscope.precession_rad_s(w), gyroscope.nutation_rad_s(w), gyroscope.suitcase_torque_n_m(w, 90.0)]
                    if w.rpm > 0
                    else []
                ),
                "duration_s": GYROSCOPE_S,
                "every": _every(gyroscope),
                "run": thin(asdict(gyroscope.run(w, release, GYROSCOPE_S))),
            }
        )


def _arch_cases(out: dict[str, Any]) -> None:
    for stone, load in ARCH_CASES:
        out["arch"].append(
            {
                "arch": asdict(stone),
                "load": asdict(load),
                "joints": [asdict(j) for j in arch.joints(stone)],
                "blocks": [asdict(b) for b in arch.blocks(stone)],
                "thrust": asdict(arch.thrust(stone, load)),
            }
        )


def _levitation_cases(out: dict[str, Any]) -> None:
    for base, top, warming in LEVITATION_CASES:
        out["levitation"].append(
            {
                "base": asdict(base),
                "top": asdict(top),
                "warming_k": warming,
                "field": [list(levitation.axis_field(base, z)) for z in LEVITATION_HEIGHTS],
                "lift_kg": [levitation.lift_kg(base, top, z, warming) for z in LEVITATION_HEIGHTS],
                "holds": [levitation.holds(base, z) for z in LEVITATION_HEIGHTS],
                "hover": asdict(levitation.hover(base, top, warming)),
            }
        )


def _circuit_cases(out: dict[str, Any]) -> None:
    for c in CIRCUIT_CASES:
        out["circuit"].append(
            {
                "circuit": asdict(c),
                "regime": circuit.regime(c),
                "rates": list(circuit.rates(c)),
                "states": [list(circuit.state(c, t)) for t in CIRCUIT_TIMES],
                "energies": [list(circuit.energies(c, t)) for t in CIRCUIT_TIMES],
                "figures": asdict(circuit.figures(c)),
            }
        )


def _vessel_cases(out: dict[str, Any]) -> None:
    out["vessel"] = []
    for case in VESSEL_CASES:
        v = case["vessel"]
        out["vessel"].append(
            {
                "vessel": asdict(v),
                "plugs": [asdict(p) for p in case["plugs"]],
                "duration_s": case["duration_s"],
                "figures": asdict(vessel.figures(v)),
                "ranges": [[vessel.jet_range_m(v, h, y) for y in v.holes_m] for h in VESSEL_LEVELS],
                "exact": [[vessel.level_exact(v, y, t) for t in VESSEL_TIMES] for y in v.holes_m],
                "drain_s": [vessel.drain_time_s(v, y) for y in v.holes_m],
                "run": thin(asdict(vessel.run(v, case["plugs"], case["duration_s"]))),
            }
        )


#: The dancing drop: the page's plate and drop; a small drop on a plate whose
#: point is high; the largest drop on a plate whose point is low. Plates just
#: above boiling, touching, a hair below and at each point, floating, the
#: hottest; radii from none to the largest; steps that end the drop within
#: them, touching and floating. The runs: a drop floating to its end; the plate
#: turned below the point mid-life, the drop touching and boiling off; a
#: touching drop lifted by a plate turned up, then hotter; the largest drop
#: outliving a short run; a small drop at its point, the plate turned a hair
#: below it.
LEIDENFROST_PLATES = (
    leidenfrost.Hotplate(),
    leidenfrost.Hotplate(leidenfrost_c=280.0, radius_m=0.0005),
    leidenfrost.Hotplate(leidenfrost_c=150.0, radius_m=0.003),
)
LEIDENFROST_TEMPS = (101.0, 120.0, 149.9, 150.0, 192.9, 193.0, 250.0, 279.9, 280.0, 370.0, 400.0, 500.0)
LEIDENFROST_RADII = (0.0, 1e-6, 0.0002, 0.001, 0.002, 0.003)
LEIDENFROST_STEPS = (
    (250.0, 0.002, 0.01),
    (250.0, 2e-6, 0.01),
    (400.0, 1e-5, 0.05),
    (150.0, 0.002, 0.01),
    (150.0, 1e-5, 0.01),
    (120.0, 0.0005, 0.05),
)
LEIDENFROST_RUNS: tuple[dict[str, Any], ...] = (
    {"hotplate": leidenfrost.Hotplate(), "plate_c": 250.0, "turns": (), "duration_s": 160.0},
    {
        "hotplate": leidenfrost.Hotplate(),
        "plate_c": 250.0,
        "turns": (leidenfrost.Turn(20.0, 150.0),),
        "duration_s": 25.0,
    },
    {
        "hotplate": leidenfrost.Hotplate(),
        "plate_c": 150.0,
        "turns": (leidenfrost.Turn(0.3, 250.0), leidenfrost.Turn(30.0, 400.0)),
        "duration_s": 100.0,
    },
    {"hotplate": leidenfrost.Hotplate(radius_m=0.003), "plate_c": 193.0, "turns": (), "duration_s": 20.0},
    {
        "hotplate": leidenfrost.Hotplate(leidenfrost_c=280.0, radius_m=0.0005),
        "plate_c": 280.0,
        "turns": (leidenfrost.Turn(5.0, 279.9),),
        "duration_s": 6.0,
    },
)


def _leidenfrost_cases(out: dict[str, Any]) -> None:
    lf = leidenfrost
    out["leidenfrost"] = {
        "constants": {
            name: getattr(lf, name)
            for name in (
                "G",
                "SATURATION_C",
                "WATER_DENSITY",
                "LATENT_J_KG",
                "SURFACE_TENSION",
                "VAPOUR",
                "KELVIN",
                "SPREAD",
                "CONTACT_HTC",
                "STEP_S",
                "QUADRATURE_PIECES",
                "PLATE_LOWEST_C",
                "PLATE_HIGHEST_C",
            )
        },
        "samples_per_s": lf.SAMPLES_PER_S,
        "temps": list(LEIDENFROST_TEMPS),
        "radii": list(LEIDENFROST_RADII),
        "capillary_m": lf.capillary_length_m(),
        "plates": [
            {
                "temp_c": c,
                "film_c": lf.film_c(c),
                "vapour": asdict(lf.vapour(c)),
                "evaporation_number": lf.evaporation_number(c),
                "contact_speed_m_s": lf.contact_speed_m_s(c),
                "film_m": [lf.film_m(c, r) for r in LEIDENFROST_RADII],
                "film_share": [lf.film_share(c, r) for r in LEIDENFROST_RADII if r > 0],
            }
            for c in LEIDENFROST_TEMPS
        ],
        "hotplates": [
            {
                "hotplate": asdict(h),
                "floats": [lf.floats(h, c) for c in LEIDENFROST_TEMPS],
                "lifetime_s": [lf.lifetime_s(h, c) for c in LEIDENFROST_TEMPS],
                "lifetime_small_s": [lf.lifetime_s(h, c, 0.0005) for c in LEIDENFROST_TEMPS],
                "shrink_m_s": [[lf.shrink_m_s(h, c, r) for r in LEIDENFROST_RADII if r > 0] for c in LEIDENFROST_TEMPS],
                "flux_w_m2": [
                    [lf.underside_flux_w_m2(h, c, r) for r in LEIDENFROST_RADII if r > 0] for c in LEIDENFROST_TEMPS
                ],
                "figures": [asdict(lf.figures(h, c)) for c in LEIDENFROST_TEMPS],
                "steps": [
                    {"plate_c": c, "radius_m": r, "dt_s": dt, "step": list(lf.step(h, c, r, dt))}
                    for c, r, dt in LEIDENFROST_STEPS
                ],
            }
            for h in LEIDENFROST_PLATES
        ],
        "runs": [
            {
                "hotplate": asdict(case["hotplate"]),
                "plate_c": case["plate_c"],
                "turns": [asdict(t) for t in case["turns"]],
                "duration_s": case["duration_s"],
                "run": thin(asdict(lf.run(case["hotplate"], case["plate_c"], case["turns"], case["duration_s"]))),
            }
            for case in LEIDENFROST_RUNS
        ],
    }


def _plates_cases(out: dict[str, Any]) -> None:
    pairs = [(c, p) for c in PLATE_COLUMNS for p in plates.EXHIBIT_PLATES]
    pairs += [(PLATE_COLUMNS[0], p) for p in PLATE_EXTRAS]
    for c, p in pairs:
        out["plates"].append(
            {
                "column": asdict(c),
                "plate": asdict(p),
                "teeth": list(plates.teeth(p)),
                "mass_kg": plates.mass_kg(p),
                "brake": plates.brake(c, p),
                "brake_at": [plates.brake_at(c, p, s) for s in PLATE_DEPTHS],
                "motion": [list(plates.motion(c, p, t)) for t in PLATE_TIMES],
                "figures": asdict(plates.figures(c, p)),
                "stream": [
                    plates.stream(c, p, s, 0.3, px, py, PLATE_TERMS) for s in PLATE_DEPTHS for px, py in PLATE_POINTS
                ],
            }
        )


def _bounce_cases(out: dict[str, Any]) -> None:
    for ball, height in BOUNCE_CASES:
        run = bounce.bounces(ball, height)
        out["bounce"].append(
            {
                "ball": asdict(ball),
                "height_m": height,
                "terminal_m_s": bounce.terminal_speed(ball),
                "run": {
                    "impacts_s": thin(list(run.impacts_s)),
                    "speeds_m_s": thin(list(run.speeds_m_s)),
                    "apexes_m": thin(list(run.apexes_m)),
                    "still_s": run.still_s,
                },
                "states": [list(bounce.state(ball, height, run, t)) for t in BOUNCE_TIMES],
                "figures": asdict(bounce.figures(ball, height)),
            }
        )


def _overhang_cases(out: dict[str, Any]) -> None:
    out["overhang"] = {
        "harmonic": [list(overhang.harmonic(n)) for n in range(1, overhang.MOST_BLOCKS + 1)],
        "even": [list(overhang.even(n)) for n in range(1, overhang.MOST_BLOCKS + 1)],
        "stacks": [
            {
                "lefts": list(s),
                "layers": [asdict(layer) for layer in overhang.layers(s)],
                "holds": overhang.holds(s),
                "overhang": overhang.overhang(s),
            }
            for s in OVERHANG_STACKS
        ],
        "blocks_for": [[r, overhang.blocks_for(r)] for r in OVERHANG_REACHES],
    }


#: The Galton board: level and tilted boards, one row and the widest, the
#: shares all to one side (p = 0 and 1) and nearly so; runs from seeds at both
#: ends of the 32 bits, the exhibit's, a long one and one-sided ones.
GALTON_BOARDS = (
    (1, 0.5),
    (2, 0.5),
    (8, 0.5),
    (12, 0.5),
    (12, 0.7),
    (12, 0.0),
    (12, 1.0),
    (24, 0.5),
    (24, 0.13),
    (5, 0.999),
)
GALTON_SEEDS = (0, 1, galton.EXHIBIT_SEED, 2**31 - 1, 2**31, 2**32 - 1)
GALTON_RUNS = (
    (galton.EXHIBIT_ROWS, galton.LEVEL, galton.EXHIBIT_BALLS, galton.EXHIBIT_SEED),
    (12, 0.7, 200, 7),
    (1, 0.5, 40, 0),
    (24, 0.5, 300, 2**32 - 1),
    (6, 0.0, 20, 3),
    (6, 1.0, 20, 3),
    (12, 0.5, galton.MOST_BALLS, galton.EXHIBIT_SEED + 1),
)
#: The balls whose every turn is written, from the start of each run.
GALTON_TURNS = 5


def _galton_cases(out: dict[str, Any]) -> None:
    out["galton"] = {
        "boards": [
            {
                "rows": n,
                "p": p,
                "shares": list(galton.shares(n, p)),
                "figures": asdict(galton.figures(n, p)),
                "normal": [galton.normal(n, p, k) for k in range(n + 1)] if 0 < p < 1 else None,
            }
            for n, p in GALTON_BOARDS
        ],
        "paths": [list(galton.paths(n)) for n in range(1, galton.MOST_ROWS + 1)],
        "uniforms": [{"seed": seed, "draws": list(galton.uniforms(seed, 64))} for seed in GALTON_SEEDS],
        "runs": [
            {
                "rows": n,
                "p": p,
                "balls": balls,
                "seed": seed,
                "counts": list(run.counts),
                "mean": run.mean,
                "variance": run.variance,
                "first_bins": list(run.bins[:100]),
                "turns": [list(t) for t in galton.turns(n, p, GALTON_TURNS, seed)],
            }
            for n, p, balls, seed in GALTON_RUNS
            for run in (galton.drop(n, p, balls, seed),)
        ],
    }


#: Buffon's needle: seeds at both ends of the 32 bits and the exhibit's; the
#: shortest needle, a half, Lazzarini's 5/6, the exhibit's, past one spacing
#: in halves to the longest, two and three a band edge each; drops of the
#: exhibit's needles, a long and a short one, the longest from the last seed,
#: Lazzarini's 3408 and a long drop from the next seed.
NEEDLE_SEEDS = (0, 1, needle.EXHIBIT_SEED, 2**31 - 1, 2**31, 2**32 - 1)
NEEDLE_RATIOS = (needle.SHORTEST, 0.5, 5 / 6, 1.0, 1.5, 2.0, 2.5, needle.LONGEST)
NEEDLE_COUNTS = (1, 10, 100, 1000, needle.MOST_NEEDLES)
NEEDLE_DROPS = (
    (needle.EXHIBIT_RATIO, 1000, needle.EXHIBIT_SEED),
    (2.0, 1000, 7),
    (needle.SHORTEST, 500, 0),
    (needle.LONGEST, 500, 2**32 - 1),
    (5 / 6, 3408, needle.EXHIBIT_SEED),
    (needle.EXHIBIT_RATIO, 20000, needle.EXHIBIT_SEED + 1),
)
#: The needles whose every number is written, and the crossings, from the start of each.
NEEDLE_LAID = 20
NEEDLE_FIRST = 200


def _needle_cases(out: dict[str, Any]) -> None:
    out["needle"] = {
        "constants": {
            name: getattr(needle, name)
            for name in ("SHORTEST", "LONGEST", "MOST_NEEDLES", "FLOOR_WIDTH", "FLOOR_STRIPS")
        },
        "uniforms": [{"seed": seed, "draws": list(needle.uniforms(seed, 64))} for seed in NEEDLE_SEEDS],
        "needles": [
            {"seed": seed, "needles": [asdict(n) for n in needle.needles(NEEDLE_LAID, seed)]} for seed in NEEDLE_SEEDS
        ],
        "figures": [
            {
                "ratio": ratio,
                "figures": asdict(needle.figures(ratio)),
                "spread": [needle.spread(ratio, count) for count in NEEDLE_COUNTS],
            }
            for ratio in NEEDLE_RATIOS
        ],
        "drops": [
            {
                "ratio": ratio,
                "count": count,
                "seed": seed,
                "hits": d.hits,
                "total": d.total,
                "first_crossings": list(d.crossings[:NEEDLE_FIRST]),
                "estimate": needle.estimate(ratio, count, d.total),
            }
            for ratio, count, seed in NEEDLE_DROPS
            for d in (needle.drop(ratio, count, seed),)
        ],
    }


#: The soap film: the exhibit's rings from touching to past the tear, the
#: distances where the film stops being the least and where it tears, a hair
#: either side of each; small and large rings; the rings a tenth of a millimetre
#: apart, where the thin catenoid's bracket doubles the most.
FILM_RINGS = (
    (film.EXHIBIT_RADIUS_M, film.START_DISTANCE_M),
    (0.05, 0.0001),
    (0.05, 0.02),
    (0.05, 0.05),
    (0.05, film.EQUAL_RATIO * 0.05 * (1 - 1e-9)),
    (0.05, film.EQUAL_RATIO * 0.05 * (1 + 1e-9)),
    (0.05, 0.06),
    (0.05, film.TEAR_RATIO * 0.05 * (1 - 1e-9)),
    (0.05, film.TEAR_RATIO * 0.05 * (1 + 1e-9)),
    (0.05, 0.12),
    (0.03, 0.01),
    (0.08, 0.1),
    (1.0, 0.0001),
    (1.0, 2.0),
)
#: Where along the axis the film's radius is compared, as shares of half the distance.
FILM_ZS = (-1.0, -0.5, 0.0, 0.3, 1.0)


def _film_cases(out: dict[str, Any]) -> None:
    def case(radius: float, distance: float) -> dict[str, Any]:
        rings = film.Rings(radius, distance)
        both = film.catenoids(rings)
        return {
            "rings": asdict(rings),
            "catenoids": None if both is None else [asdict(c) for c in both],
            "tears": film.tears(rings),
            "figures": asdict(film.figures(rings)),
            "profile": None
            if both is None
            else [[film.radius_at(c.neck_m, z * distance / 2) for z in FILM_ZS] for c in both],
        }

    out["film"] = {
        "constants": {
            "tangent_t": film.TANGENT_T,
            "tear_ratio": film.TEAR_RATIO,
            "equal_t": film.EQUAL_T,
            "equal_ratio": film.EQUAL_RATIO,
        },
        "spans": [[t / 4, film.span(t / 4)] for t in range(0, 33)],
        "zs": list(FILM_ZS),
        "cases": [case(r, d) for r, d in FILM_RINGS],
    }


def _diver_cases(out: dict[str, Any]) -> None:
    for d, b, start, squeeze in DIVER_RUNS:
        if isinstance(start, str):
            start = diver.hover_depth_m(d, squeeze) + (0.005 if start.endswith("+") else -0.005)
        out["diver"].append(
            {
                "diver": asdict(d),
                "bottle": asdict(b),
                "start_m": start,
                "squeeze_pa": squeeze,
                "run": {
                    "depth_m": thin([z for z, _ in diver.run(d, b, start, squeeze, DIVER_STEPS)]),
                    "speed_m_s": thin([v for _, v in diver.run(d, b, start, squeeze, DIVER_STEPS)]),
                },
                "hover_m": [diver.hover_depth_m(d, s) for s in DIVER_SQUEEZES],
                "bubble_m3": [[diver.bubble_m3(d, z, s) for z in DIVER_DEPTHS] for s in DIVER_SQUEEZES],
                "lift_n": [[diver.lift_n(d, z, s) for z in DIVER_DEPTHS] for s in DIVER_SQUEEZES],
                "figures": asdict(diver.figures(d, b)),
            }
        )


def _ship_cases(out: dict[str, Any]) -> None:
    out["ship"] = []
    for hull, weight, damping, start in SHIP_RUNS:
        states = ship.run(hull, weight, damping, start, SHIP_STEPS)
        radians = [math.radians(a) for a in SHIP_ANGLES]
        out["ship"].append(
            {
                "hull": asdict(hull),
                "weight": asdict(weight),
                "damping_per_s": damping,
                "start_deg": start,
                "run": {"phi": thin([p for p, _ in states]), "rate": thin([r for _, r in states])},
                "arm_m": ship.curve_m(hull, weight, list(SHIP_ANGLES)),
                "centre": [list(ship.buoyancy_centre(hull, weight, a)) for a in radians],
                "waterline": [ship.waterline(ship.section(hull), ship.displaced_m2(hull, weight), a) for a in radians],
                "gravity_m": ship.gravity_m(hull, weight),
                "inertia_kg_m2": ship.inertia_kg_m2(hull, weight),
                "figures": asdict(ship.figures(hull, weight)),
            }
        )


def _colour_cases(out: dict[str, Any]) -> None:
    """The observer, lamps, what a lamp looks like through a filter, and the
    screen's mapping: what the light exhibits colour their drawings with."""
    filters = {
        "red": [1 / (1 + math.exp(-(nm - 600) / 15)) for nm in colour.WAVELENGTHS_NM],
        "rayleigh": [(450 / nm) ** 4 for nm in colour.WAVELENGTHS_NM],
        "line": [1.0 if nm == 520 else 0.0 for nm in colour.WAVELENGTHS_NM],
    }
    out["colour"] = {
        "matching": [list(colour.matching(nm)) for nm in COLOUR_WAVELENGTHS],
        "lamps": [
            {
                "kelvin": k,
                "spectrum": thin(colour.lamp(k)),
                "xyz": list(colour.tristimulus(colour.lamp(k))),
                "rgb": list(colour.linear_rgb(colour.tristimulus(colour.lamp(k)))),
                "seen": {name: list(colour.seen(colour.lamp(k), f)) for name, f in filters.items()},
            }
            for k in COLOUR_LAMPS
        ],
        "screen": [{"rgb": list(c), "shown": list(colour.on_screen(c))} for c in COLOUR_SCREEN],
    }


def _rainbow_cases(out: dict[str, Any]) -> None:
    for bead in RAINBOW_BEADS:
        n = rainbow.index_at(bead, rainbow.SODIUM_NM)
        ring = rainbow.ring(bead)
        out["rainbow"].append(
            {
                "bead": asdict(bead),
                "index": [rainbow.index_at(bead, nm) for nm in RAINBOW_WAVELENGTHS],
                "exit": [rainbow.exit_angle(n, b) for b in RAINBOW_IMPACTS],
                "share": [rainbow.ray_share(n, b) for b in RAINBOW_IMPACTS],
                "paths": [asdict(rainbow.trace(n, b)) for b in RAINBOW_IMPACTS],
                "rainbow": [rainbow.rainbow_impact(n), rainbow.rainbow_angle(n)],
                "profiles": [thin(rainbow.profile(bead, nm)) for nm in RAINBOW_WAVELENGTHS],
                "ring": {key: thin([c[k] for c in ring]) for k, key in enumerate(("r", "g", "b"))},
                "figures": asdict(rainbow.figures(bead)),
            }
        )


def _sky_cases(out: dict[str, Any]) -> None:
    lamp, sun = colour.lamp(sky.LAMP_K), colour.lamp(sky.SUN_K)
    for tube in SKY_TUBES:
        places = [0.0, tube.length_m / 4, tube.length_m / 2, tube.length_m]
        out["sky"]["tubes"].append(
            {
                "tube": asdict(tube),
                "side": [thin(sky.side_light(tube, at)) for at in places],
                "side_hue": [list(sky.hue(lamp, sky.side_light(tube, at))) for at in places],
                "side_brightness": [sky.brightness(lamp, sky.side_light(tube, at)) for at in places],
                "end": thin(sky.end_light(tube)),
                "end_hue": list(sky.hue(lamp, sky.end_light(tube))),
                "figures": asdict(sky.figures(tube)),
            }
        )
    for h in SKY_HEIGHTS:
        for ozone in (True, False):
            out["sky"]["sun"].append(
                {
                    "height_deg": h,
                    "ozone": ozone,
                    "air_mass": sky.air_mass(h),
                    "ozone_light": thin(sky.ozone_light(h)),
                    "sun": thin(sky.sun_light(h, ozone=ozone)),
                    "sun_hue": list(sky.hue(sun, sky.sun_light(h, ozone=ozone))),
                    "sun_brightness": sky.brightness(sun, sky.sun_light(h, ozone=ozone)),
                    "sky": thin(sky.sky_light(h, ozone=ozone)),
                    "sky_hue": list(sky.hue(sun, sky.sky_light(h, ozone=ozone))),
                }
            )
    out["sky"]["down"] = [{"tau": tau, "m": m, "light": sky.scattered_down(tau, m)} for tau, m in SKY_DOWN]


#: The Faraday cage: four bars, the exhibit's twelve, sixty a grid step apart,
#: and the closed shell; the field at the middle, inside the innermost row,
#: away from the bars inside, on a bar, beside and just outside one, round the
#: cage, on the middle line across the field and far off, in every quarter.
CAGE_BARS = (4, 12, 60, cage.SHELL)
CAGE_POINTS = (
    (0.0, 0.0),
    (0.02, 0.01),
    (0.3, 0.2),
    (-0.5, 0.4),
    (0.9, 0.1),
    (0.97, -0.25),
    (1.0, 0.0),
    (1.05, 0.02),
    (1.2, 0.0),
    (-1.3, -0.6),
    (0.0, 1.5),
    (2.5, 3.0),
)


#: The Stirling engine: the exhibit on hot water, on a hand, on ice and on a
#: plate at the room's own temperature; the hottest plate the engine takes
#: under a cold room and the coldest under a warm one; a piston all but in
#: step with the displacer (a loop too thin to start anywhere); one lagging a
#: third of a turn with no air beside the displacer; much air, a long stroke
#: and stiff bearings; a light flywheel without dry friction a few degrees
#: over the room. Each engine's turn, loop and ideal loop (thinned), its volumes,
#: pressure and torque at every twelfth of a turn and two angles outside one
#: turn, its figures; and the flywheel from the rest angle, pushed forwards
#: and pushed backwards, five seconds of it sampled twenty times a second
#: (from rest it starts by itself on hot water and stays on ice; pushed
#: against the work, it stops and turns round).
STIRLING_ENGINES = (
    stirling.StirlingEngine(),
    stirling.StirlingEngine(plate_c=stirling.HAND_C),
    stirling.StirlingEngine(plate_c=stirling.ICE_C),
    stirling.StirlingEngine(plate_c=stirling.ROOM_C),
    stirling.StirlingEngine(plate_c=stirling.PLATE_MAX_C, room_c=0.0),
    stirling.StirlingEngine(plate_c=stirling.PLATE_MIN_C, room_c=40.0),
    stirling.StirlingEngine(phase_deg=2.0),
    stirling.StirlingEngine(phase_deg=120.0, clearance_m=0.0),
    stirling.StirlingEngine(clearance_m=0.005, stroke_m=0.03, friction_n_m=0.002),
    stirling.StirlingEngine(plate_c=24.0, friction_n_m=0.0, inertia_kg_m2=1e-4, damping_n_m_s=1e-5),
)
STIRLING_ANGLES = (*(k * math.pi / 6 for k in range(12)), -1.0, 40.0)
STIRLING_STARTS = (
    stirling.Flywheel(),
    stirling.Flywheel(speed_rad_s=stirling.PUSH_RAD_S),
    stirling.Flywheel(speed_rad_s=-stirling.PUSH_RAD_S),
)
STIRLING_RUN_S = 5.0
STIRLING_SAMPLES = 20


def _stirling_cases(out: dict[str, Any]) -> None:
    def engine(e: Any) -> dict[str, Any]:
        points = stirling.loop(e)
        ideal = stirling.ideal_loop(e)
        return {
            "engine": asdict(e),
            "cycle": asdict(stirling.cycle(e)),
            "figures": asdict(stirling.figures(e)),
            "volumes": [list(stirling.volumes_m3(e, a)) for a in STIRLING_ANGLES],
            "pressure": [stirling.pressure_pa(e, a) for a in STIRLING_ANGLES],
            "torque": [stirling.torque_n_m(e, a) for a in STIRLING_ANGLES],
            "loop": thin(
                {
                    "angle": [p.angle_rad for p in points],
                    "volume": [p.volume_m3 for p in points],
                    "pressure": [p.pressure_pa for p in points],
                }
            ),
            "ideal": thin({"volume": [v for v, _ in ideal], "pressure": [p for _, p in ideal]}),
            "runs": [
                {
                    "start": asdict(s),
                    "run": thin(asdict(stirling.run(e, s, STIRLING_RUN_S, STIRLING_SAMPLES))),
                }
                for s in STIRLING_STARTS
            ],
        }

    out["stirling"] = {
        "constants": {
            name: getattr(stirling, name)
            for name in (
                "ZERO_C",
                "ROOM_C",
                "ICE_C",
                "HAND_C",
                "HOT_WATER_C",
                "ROOM_PA",
                "CYCLE_STEPS",
                "STEP_S",
                "REST_RAD",
                "PUSH_RAD_S",
                "PLATE_MIN_C",
                "PLATE_MAX_C",
                "BISECTIONS",
                "NO_LOOP",
            )
        },
        "angles": list(STIRLING_ANGLES),
        "run_s": STIRLING_RUN_S,
        "samples": STIRLING_SAMPLES,
        "engines": [engine(e) for e in STIRLING_ENGINES],
    }


def _cage_cases(out: dict[str, Any]) -> None:
    """Each cage's first three sweeps from the start, its relaxed potential
    and field at every point (thinned), when it settled, and the field read
    between the points where a page reads it. Not the last sweep's change:
    that is rounding, and a last bit of a cosine apart would move it."""
    out["cage"] = {"points": [list(p) for p in CAGE_POINTS], "cages": []}
    for bars in CAGE_BARS:
        relaxed = cage.relax(bars)
        early = cage.start(bars)
        changes = [cage.sweep(bars, early) for _ in range(3)]
        shown = asdict(cage.figures(cage.Cage(bars=bars)))
        del shown["last_change_v"]
        out["cage"]["cages"].append(
            {
                "bars": bars,
                "held": list(cage.held(bars)),
                "first_changes": changes,
                "after_three": thin(early[: cage.ROWS * cage.COLUMNS]),
                "phi": thin(list(relaxed.phi)),
                "radial": thin(list(relaxed.radial)),
                "turning": thin(list(relaxed.turning)),
                "settled_after": relaxed.settled_after,
                "centre": cage.centre_share(relaxed),
                "surface": cage.surface_share(relaxed),
                "fields": [list(cage.field(relaxed, x, y)) for x, y in CAGE_POINTS],
                "figures": shown,
            }
        )


#: The stroboscope: the exhibit's wheel; the check cases' (an object at 60
#: turns a second under 60 and 61 flashes, the film's twelve spokes, the
#: four-spoke wheel); a wheel at rest; half a spoke a flash, exactly and a
#: float's hair from it; a whole spoke a hair off (100 a minute is 1.666…);
#: a fast wheel whose standing rates lie high on the dial; one turn a flash;
#: a lamp slower than the slowest the dial lists; a two-spoke wheel standing
#: while its mark is half a turn a flash, undecided. Each wheel's spokes
#: and mark at every flash rate of a sweep across the dial, as the trick's
#: chart reads them, and where it stands at the first flashes and an hour on.
STROBE_WHEELS = (
    strobe.Strobe(),
    strobe.Strobe(rpm=3600.0, flash_hz=60.0, spokes=1),
    strobe.Strobe(rpm=3600.0, flash_hz=61.0, spokes=1),
    strobe.Strobe(rpm=120.0, flash_hz=24.0, spokes=12),
    strobe.Strobe(rpm=300.0, flash_hz=24.0, spokes=4),
    strobe.Strobe(rpm=0.0),
    strobe.Strobe(rpm=300.0, flash_hz=60.0),
    strobe.Strobe(rpm=100.0, flash_hz=20.0),
    strobe.Strobe(rpm=100.0, flash_hz=10.0),
    strobe.Strobe(rpm=3600.0, flash_hz=97.3, spokes=12),
    strobe.Strobe(rpm=300.0, flash_hz=5.0, spokes=7),
    strobe.Strobe(rpm=37.0, flash_hz=0.5, spokes=1),
    strobe.Strobe(rpm=3000.0, flash_hz=100.0, spokes=2),
)
STROBE_SWEEP_HZ = tuple(1 + k * 0.37 for k in range(268))
STROBE_FLASHES = (0, 1, 2, 3, 5, 61, 109_801)


def _strobe_cases(out: dict[str, Any]) -> None:
    out["strobe"] = {
        "sweep_hz": list(STROBE_SWEEP_HZ),
        "wheels": [
            {
                "wheel": asdict(w),
                "figures": asdict(strobe.figures(w)),
                "seen_hz": [strobe.seen_hz(w.rpm / 60, f, w.spokes) for f in STROBE_SWEEP_HZ],
                "mark_hz": [strobe.seen_hz(w.rpm / 60, f, 1) for f in STROBE_SWEEP_HZ],
                "steps": [strobe.seen_step(w.rpm / 60, f, w.spokes) for f in STROBE_SWEEP_HZ],
                "angles_deg": [strobe.angle_deg(w.rpm / 60, w.flash_hz, j) for j in STROBE_FLASHES],
                "still_wide_hz": list(strobe.still_flash_hz(w.rpm / 60, w.spokes, 0.5, 1000.0, 12)),
            }
            for w in STROBE_WHEELS
        ],
        "flashes": list(STROBE_FLASHES),
        "constants": {
            "STILL": strobe.STILL,
            "LAMP_LOWEST_HZ": strobe.LAMP_LOWEST_HZ,
            "LAMP_HIGHEST_HZ": strobe.LAMP_HIGHEST_HZ,
            "STILL_LISTED": strobe.STILL_LISTED,
        },
    }


#: The Pulfrich pendulum: the page's (the glass on the left eye); on the right
#: eye; put down; the light glass of the check cases; a clear glass on an eye;
#: the page's far corner (the shortest, widest, darkest, farthest), where the
#: oval reaches farthest; a long, narrow swing close by, on the right eye; the
#: engine's own far corner, the shortest pendulum under the darkest glass.
#: Each one's figures, where each eye sees the bob and where it is seen at
#: times before, within and long after a swing, the path seen over a swing and
#: the area it encloses; and lines of sight crossed directly, eyes apart and
#: together, pictures crossed and uncrossed.
PULFRICH_PENDULUMS = (
    pulfrich.Pulfrich(),
    pulfrich.Pulfrich(eye="right"),
    pulfrich.Pulfrich(eye="none"),
    pulfrich.Pulfrich(density=0.1),
    pulfrich.Pulfrich(density=0.0, eye="right"),
    pulfrich.Pulfrich(length_m=0.6, amplitude_m=0.3, distance_m=4.0, density=2.0),
    pulfrich.Pulfrich(length_m=2.0, amplitude_m=0.05, distance_m=1.0, density=1.5, eye="right"),
    pulfrich.Pulfrich(length_m=0.2, amplitude_m=0.1, distance_m=0.5, density=4.0),
)
PULFRICH_TIMES = (-1.3, 0.0, 0.0075, 0.25, 0.5, 0.5016, 0.75, 1.0, 1.7, 3.9, 100.0)
PULFRICH_CROSSINGS = (
    (0.0, 0.0, 2.0, 0.063),
    (-0.0094, 0.0, 2.0, 0.063),
    (0.0, -0.0094, 2.0, 0.063),
    (0.31, 0.29, 3.5, 0.063),
    (0.12, 0.15, 1.0, 0.05),
    (-0.2, -0.2, 0.5, 0.075),
)


def _pulfrich_cases(out: dict[str, Any]) -> None:
    out["pulfrich"] = {
        "times": list(PULFRICH_TIMES),
        "pendulums": [
            {
                "pendulum": asdict(p),
                "figures": asdict(pulfrich.figures(p)),
                "eyes": [list(pulfrich.eyes_see_m(p, t)) for t in PULFRICH_TIMES],
                "seen": [list(pulfrich.seen_m(p, t)) for t in PULFRICH_TIMES],
                "depth": [pulfrich.depth_m(p, t) for t in PULFRICH_TIMES],
                "path": thin([list(c) for c in pulfrich.path_m(p)]),
                "turn_m2": pulfrich.turn_m2(p),
                "light_share": pulfrich.light_share(p.density),
            }
            for p in PULFRICH_PENDULUMS
        ],
        "crossings": [{"at": list(c), "crossing": list(pulfrich.crossing_m(*c))} for c in PULFRICH_CROSSINGS],
        "constants": {
            name: getattr(pulfrich, name)
            for name in ("DELAY_S_PER_DENSITY", "EYES_M", "GLASS_EYES", "PATH_POINTS", "FLAT_M2")
        },
    }


#: Moiré: the exhibit's sheets; the check cases' (parallel, 1 and 1.05 mm; 1 and
#: 1.1 mm at 10°; 1 and 1.25 mm, beating); sheets alike and parallel, no
#: bands; turned the other way with the top sheet slid off the middle; turned
#: too far for broad bands; a coarse sheet on a fine one at a slant; a quarter
#: turn, a grid. Each with its figures, its bands near the middle, and the
#: lines and the light at places across the page's drawing; the band spacing
#: over the angles the trick's chart draws.
MOIRE_SHEETS = (
    moire.Moire(),
    moire.Moire(top_period_m=1.05e-3, angle_deg=0.0),
    moire.Moire(top_period_m=1.10e-3, angle_deg=10.0),
    moire.Moire(top_period_m=1.25e-3, angle_deg=0.0),
    moire.Moire(angle_deg=0.0),
    moire.Moire(angle_deg=-7.5, x_m=0.3e-3, y_m=-0.2e-3),
    moire.Moire(angle_deg=20.0),
    moire.Moire(period_m=0.8e-3, top_period_m=1.2e-3, angle_deg=3.0, x_m=-2e-3, y_m=1.5e-3),
    moire.Moire(angle_deg=90.0),
)
MOIRE_PLACES = tuple(
    (x * 1e-3, y * 1e-3)
    for x in (-20.0, -11.3, -5.0, -0.7, 0.0, 2.9, 7.25, 13.0, 20.0)
    for y in (-20.0, -3.1, 0.0, 8.6, 19.5)
)
MOIRE_REACH_M = 0.022
MOIRE_ANGLES_DEG = tuple(k * 0.25 for k in range(81))


def _moire_cases(out: dict[str, Any]) -> None:
    def sweep(s: Any) -> list[float | None]:
        return [moire.spacing_m(moire.Moire(**{**asdict(s), "angle_deg": a})) for a in MOIRE_ANGLES_DEG]

    out["moire"] = {
        "places": [list(p) for p in MOIRE_PLACES],
        "angles_deg": list(MOIRE_ANGLES_DEG),
        "reach_m": MOIRE_REACH_M,
        "sheets": [
            {
                "sheets": asdict(s),
                "figures": asdict(moire.figures(s)),
                "gradient": list(moire.gradient(s)),
                "dark_m": moire.dark_bands_m(s, MOIRE_REACH_M),
                "bottom": [moire.bottom_lines(s, x, y) for x, y in MOIRE_PLACES],
                "top": [moire.top_lines(s, x, y) for x, y in MOIRE_PLACES],
                "shift": [moire.shift(s, x, y) for x, y in MOIRE_PLACES],
                "seen": [moire.seen(s, x, y) for x, y in MOIRE_PLACES],
                "sweep_m": sweep(s),
            }
            for s in MOIRE_SHEETS
        ],
        "nearest": [[v, moire.nearest(v)] for v in (-1.5, -0.5, -0.49, 0.0, 0.5, 1.5, 2.4999)],
        "constants": {
            "LINE_SHARE": moire.LINE_SHARE,
            "BROAD": moire.BROAD,
            "NO_BANDS": moire.NO_BANDS,
        },
    }


#: Unstirring:the exhibit's glycerine with a smaller drop; water's viscosity in
#: a gap of 2 mm with a drop nearly as wide, so its points are kicked off both
#: walls; honey in a wide gap.
UNSTIR_COUETTES = (
    unstir.Couette(particles=48),
    unstir.Couette(inner_m=0.03, outer_m=0.032, viscosity_pa_s=unstir.WATER_PA_S, drop_m=0.00099, particles=40, seed=7),
    unstir.Couette(inner_m=0.05, outer_m=0.09, viscosity_pa_s=unstir.HONEY_PA_S, drop_m=0.01, particles=30, seed=0),
)
UNSTIR_RATES = (0.0, 0.5, unstir.PACE_RAD_S, -3.0)
#: Places across the gap, as shares of it from the inner wall.
UNSTIR_ACROSS = (0.0, 0.1, 0.5, 0.9, 1.0)
UNSTIR_TIMES = (0.0, 1.0, 60.0)
UNSTIR_SEEDS = (0, 1960, 2**32 - 1)
UNSTIR_REFLECTS = (
    (0.0299, 0.03, 0.045),
    (0.0452, 0.03, 0.045),
    (0.04, 0.03, 0.045),
    (0.0, 0.03, 0.045),
    (0.03, 0.03, 0.045),
)
UNSTIR_CRANKS = ((4.0, unstir.PACE_RAD_S, unstir.FRAME_S), (-0.3, 2.0, 0.05), (0.0, 1.0, 0.02), (1.25, 0.7, 0.03))


def _unstir_moves() -> list[tuple[float, float]]:
    """A visitor's turn: half a turn forward at the pace frame by frame, back
    at twice the pace in longer frames, a rest, a turn with no time passing,
    and an uneven hand."""
    hand = [((k % 7) * 0.02 - 0.05, 0.008 + 0.004 * (k % 5)) for k in range(30)]
    return [
        *unstir.cranked(0.5),
        *unstir.cranked(-0.5, 2 * unstir.PACE_RAD_S, unstir.MOST_STEP_S),
        *[(0.0, unstir.MOST_STEP_S)] * 10,
        (3.0, 0.0),
        *hand,
    ]


def _unstir_crank(turns: float, pace: float, frame: float) -> dict[str, Any]:
    moves = unstir.cranked(turns, pace, frame)
    return {
        "turns": turns,
        "pace": pace,
        "frame": frame,
        "turn": thin([m[0] for m in moves]),
        "dt": thin([m[1] for m in moves]),
    }


def _unstir_cases(out: dict[str, Any]) -> None:
    moves = _unstir_moves()
    couettes = []
    for c in UNSTIR_COUETTES:
        places = [c.inner_m + share * (c.outer_m - c.inner_m) for share in UNSTIR_ACROSS]
        first = unstir.start(c)
        snapshots = []
        ink = first
        for begin, end in ((0, 40), (40, 120), (120, len(moves))):
            ink = unstir.run(c, moves[begin:end], ink)
            snapshots.append(
                {
                    "until": end,
                    "ink": thin(asdict(ink)),
                    "apart_m": unstir.apart_m(first, ink),
                    "wandered_m": unstir.wandered_m(first, ink),
                }
            )
        couettes.append(
            {
                "couette": asdict(c),
                "figures": asdict(unstir.figures(c)),
                "places_m": places,
                "shares": [unstir.share(c, r) for r in places],
                "speeds_m_s": [[unstir.speed_m_s(c, rate, r) for r in places] for rate in UNSTIR_RATES],
                "coefficients": [list(unstir.coefficients(c, rate)) for rate in UNSTIR_RATES],
                "reynolds": [unstir.reynolds(c, rate) for rate in UNSTIR_RATES],
                "taylor": [unstir.taylor(c, rate) for rate in UNSTIR_RATES],
                "wander_m": [unstir.wander_m(c, t) for t in UNSTIR_TIMES],
                "start": thin(asdict(first)),
                "snapshots": snapshots,
            }
        )
    draws = []
    for seed in UNSTIR_SEEDS:
        state, values = seed, []
        for _ in range(6):
            state, x = unstir.uniform(state)
            values.append(x)
        draws.append({"seed": seed, "values": values, "state": state})
    out["unstir"] = {
        "constants": {
            name: getattr(unstir, name)
            for name in (
                "K_B",
                "ROOM_K",
                "INK_RADIUS_M",
                "GLYCERINE_PA_S",
                "GLYCERINE_KG_M3",
                "WATER_PA_S",
                "HONEY_PA_S",
                "THINNEST_PA_S",
                "THICKEST_PA_S",
                "PACE_RAD_S",
                "TURNS",
                "FRAME_S",
                "MOST_STEP_S",
                "MOST_PARTICLES",
                "TAYLOR_CRITICAL",
                "GOLDEN_RAD",
            )
        },
        "rates": list(UNSTIR_RATES),
        "times": list(UNSTIR_TIMES),
        "moves": [list(m) for m in moves],
        "couettes": couettes,
        "draws": draws,
        "reflects": [[*case, unstir.reflect(*case)] for case in UNSTIR_REFLECTS],
        "cranks": [_unstir_crank(turns, pace, frame) for turns, pace, frame in UNSTIR_CRANKS],
    }


#: The convection cells: the page's layer under a lid and open; at ε = 0.25,
#: where the rolls come in five and a half minutes; the thin oil deep, far
#: past its threshold; the thick oil shallow and open, out of the plate's
#: reach; the thin oil barely heated. Each with its figures, and its amplitude
#: stepped from the disturbance at a second a step for ten minutes.
CONVECTION_LAYERS = (
    convection.Layer(),
    convection.Layer(top="open"),
    convection.Layer(heating_k=19.92),
    convection.Layer(depth_m=0.02, heating_k=5.0, oil="thin"),
    convection.Layer(depth_m=0.002, heating_k=40.0, oil="thick", top="open"),
    convection.Layer(depth_m=0.0123, heating_k=0.01, oil="thin"),
)
#: The neutral curve across the wavenumbers the engine takes, ends included.
CONVECTION_WAVENUMBERS = (0.5, 1.0, 1.7, 2.5, 3.0, 3.5, 5.0, 8.0, 15.0)
#: Steps from an amplitude at an ε over a time in τ₀: dying, at the threshold
#: exactly and a hair past it, growing from the disturbance, long dead, and
#: far past the threshold in a short frame.
CONVECTION_STEPS = (
    (0.2, -0.3, 3.0),
    (0.2, 0.0, 3.0),
    (0.5, 1e-9, 2.0),
    (1e-3, 0.1, 0.5),
    (0.5, -0.5, 1e4),
    (0.7, 2.0, 0.01),
)
CONVECTION_RUN_S = 600.0
CONVECTION_STEP_S = 1.0


def _convection_cases(out: dict[str, Any]) -> None:
    constants: dict[str, Any] = {
        name: getattr(convection, name)
        for name in (
            "CALORIE_J",
            "HEAT_CAPACITY_J_KG_K",
            "TOPS",
            "SEED",
            "RISEN",
            "FADED",
            "LEAST_DEPTH_M",
            "MOST_DEPTH_M",
            "MOST_HEATING_K",
            "LEAST_WAVENUMBER",
            "MOST_WAVENUMBER",
            "BISECTIONS",
            "SEARCH",
            "GOLDEN_WIDTH",
            "PARABOLAS",
            "SIMPSON_STEPS",
            "SHAPE_STEPS",
        )
    }
    constants["OILS"] = {name: asdict(oil) for name, oil in convection.OILS.items()}
    out["convection"] = {
        "constants": constants,
        "wavenumbers": list(CONVECTION_WAVENUMBERS),
        "run_s": CONVECTION_RUN_S,
        "step_s": CONVECTION_STEP_S,
        "tops": [
            {
                "top": top,
                "onset": asdict(convection.onset(top)),
                # As curves, compared at their scale: the walls' zeros are rounding.
                "shape": thin(asdict(convection.shape(top))),
                "neutral": [convection.neutral_rayleigh(top, a) for a in CONVECTION_WAVENUMBERS],
            }
            for top in convection.TOPS
        ],
        "layers": [
            {
                "layer": asdict(layer),
                "figures": asdict(convection.figures(layer)),
                "run": thin(list(convection.run(layer, CONVECTION_RUN_S, CONVECTION_STEP_S))),
            }
            for layer in CONVECTION_LAYERS
        ],
        "steps": [
            {"amplitude": a, "eps": eps, "time_tau": s, "after": convection.step(a, eps, s)}
            for a, eps, s in CONVECTION_STEPS
        ],
    }


def _slits_ys(s: Any) -> list[float]:
    span = 1.5 * 700e-9 * s.distance_m / s.width_m
    return [span * (2 * k / (SLITS_POINTS - 1) - 1) for k in range(SLITS_POINTS)]


def _slits_cases(out: dict[str, Any]) -> None:
    for s in SLITS:
        ys = _slits_ys(s)

        def channels(pattern: list[tuple[float, float, float]]) -> dict[str, Any]:
            return {key: thin([c[k] for c in pattern]) for k, key in enumerate(("r", "g", "b"))}

        out["slits"].append(
            {
                "slits": asdict(s),
                "both": [thin([slits.intensity(s, nm, y) for y in ys]) for nm in SLITS_NM],
                "one": [thin([slits.intensity(s, nm, y, both=False) for y in ys]) for nm in SLITS_NM],
                "dark": [[slits.dark_m(s, nm, k) for k in range(4)] for nm in SLITS_NM],
                "laser": [list(slits.laser_colour(nm)) for nm in SLITS_NM],
                "laser_both": channels(slits.laser_pattern(s, 532.0, ys)),
                "laser_one": channels(slits.laser_pattern(s, 650.0, ys, both=False)),
                "white_both": channels(slits.white_pattern(s, ys)),
                "white_one": channels(slits.white_pattern(s, ys, both=False)),
                "figures": [asdict(slits.figures(s, nm)) for nm in SLITS_NM],
            }
        )


def _jet_cases(out: dict[str, Any]) -> None:
    out["jet"] = []
    for j, tilts in JET_BEAMS:
        land = jet.landing_m(j)
        beams = []
        for tilt in tilts:
            b = jet.beam(j, tilt)
            beams.append({"tilt_deg": tilt, "beam": thin(asdict(b)), "figures": asdict(jet.figures_of(j, b))})
        out["jet"].append(
            {
                "jet": asdict(j),
                "speed_m_s": jet.speed_m_s(j),
                "bend_radius_m": jet.bend_radius_m(j),
                "landing_m": land,
                "critical": jet.critical_angle(j.index),
                "axis": [jet.axis_y(j, s * land) for s in JET_ALONG],
                "normal": [list(jet.axis_normal(j, s * land)) for s in JET_ALONG],
                "reflectance": [jet.reflectance(j.index, c) for c in JET_COSINES],
                "beams": beams,
            }
        )


def _polarizer_cases(out: dict[str, Any]) -> None:
    out["polarizer"] = [
        {
            "sheet": asdict(sheet),
            "stacks": [{"angles": list(a), "through": polarizer.through(a, sheet)} for a in POLARIZER_STACKS],
            "three": [
                {
                    "last_deg": last,
                    "middles": list(POLARIZER_MIDDLES),
                    "light": [polarizer.three(m, sheet, last) for m in POLARIZER_MIDDLES],
                }
                for last in POLARIZER_LASTS
            ],
            "between": [
                {
                    "between": n,
                    "angles": thin(polarizer.evenly(n)),
                    "light": polarizer.stacked(n, sheet),
                }
                for n in POLARIZER_BETWEEN
            ],
            "figures": asdict(polarizer.figures(sheet)),
        }
        for sheet in POLARIZER_SHEETS
    ]


#: The floating image: the toy with its coin in the middle, beside it, near
#: the hole's edge, under the upper mirror and raised on a stand; lifted a
#: centimetre (the image sinks) and 3.25 cm (a second image); a large one
#: lifted a whole focal length with the widest hole, its rays out between the
#: rims; a small one with the narrowest hole, its rays trapped.
MIRAGE_CASES = (
    (
        mirage.Mirage(),
        (
            mirage.Coin(),
            mirage.Coin(x_m=0.01),
            mirage.Coin(x_m=0.03),
            mirage.Coin(x_m=0.05),
            mirage.Coin(x_m=-0.02, raised_m=0.01),
        ),
    ),
    (mirage.Mirage(lift_m=0.01), (mirage.Coin(),)),
    (mirage.Mirage(lift_m=0.0325), (mirage.Coin(),)),
    (mirage.Mirage(focal_m=0.2, hole_m=0.3, lift_m=0.2), (mirage.Coin(x_m=0.03, width_m=0.05),)),
    (mirage.Mirage(focal_m=0.03, hole_m=0.003), (mirage.Coin(width_m=0.005),)),
)
#: Where the mirrors are written out, in the rim's radius; the heights the
#: mirror equation is asked at, in the focal length.
MIRAGE_ACROSS = (-1.0, -0.3, 0.0, 0.5, 0.99)
MIRAGE_HEIGHTS = (0.0, 0.01, 0.2, 0.5)
#: The rays drawn from each coin's middle.
MIRAGE_FAN = 9


def _mirage_cases(out: dict[str, Any]) -> None:
    out["mirage"] = {
        "constants": {
            name: getattr(mirage, name)
            for name in ("RIM", "IMAGE_RAYS", "MAX_REFLECTIONS", "FAN_LEAST", "FAN_MOST", "FIRST", "SECOND", "REACH")
        },
        "across": list(MIRAGE_ACROSS),
        "heights": list(MIRAGE_HEIGHTS),
        "fan": MIRAGE_FAN,
        "mirages": [],
    }
    for m, coins in MIRAGE_CASES:
        rim = mirage.rim_m(m)
        out["mirage"]["mirages"].append(
            {
                "mirage": asdict(m),
                "rim_m": rim,
                "height_m": mirage.height_m(m),
                "hole_rim_y": mirage.hole_rim_y(m),
                "bottom_y": [mirage.bottom_y(m, s * rim) for s in MIRAGE_ACROSS],
                "top_y": [mirage.top_y(m, s * rim) for s in MIRAGE_ACROSS],
                "mirror_image_y": [mirage.mirror_image_y(m, h * m.focal_m) for h in MIRAGE_HEIGHTS],
                "coins": [
                    {
                        "coin": asdict(coin),
                        "points": [list(p) for p in points],
                        "figures": asdict(mirage.figures(m, coin)),
                        "fan": [asdict(r) for r in mirage.fan(m, *points[1], MIRAGE_FAN)],
                        "images": [
                            [
                                None if image is None else asdict(image)
                                for image in (mirage.image_of(m, *p), mirage.image_of(m, *p, mirage.SECOND))
                            ]
                            for p in points
                        ],
                    }
                    for coin in coins
                    for points in (mirage.coin_points(m, coin),)
                ],
            }
        )


#: The heart in the coffee cup: the sun from the left (the nephroid) and a
#: lamp on the rim (the cardioid); a lamp two and a half radii away and the
#: sun from below right, each through two reflections; a lamp so far that it
#: is nearly the sun. Rays from grazing the wall on one side to the other,
#: through the middle one; where they cross the middle line, all but the two
#: grazing ones, which cross none.
CAUSTIC_SETUPS = (
    caustic.Caustic(),
    caustic.Caustic(light="lamp"),
    caustic.Caustic(light="lamp", from_deg=40.0, distance=2.5, reflections=2),
    caustic.Caustic(from_deg=-75.0, reflections=2),
    caustic.Caustic(light="lamp", from_deg=200.0, distance=1000.0),
)
CAUSTIC_INCIDENCES = (-math.pi / 2, -1.2, -0.5, 0.0, 0.1, 0.8, 1.45, math.pi / 2)
#: The fan's rays, a curve's points, and the small picture: its rays and cells.
CAUSTIC_FAN = 7
CAUSTIC_CURVE = 41
CAUSTIC_RAYS = 60
CAUSTIC_CELLS = 12


def _caustic_cases(out: dict[str, Any]) -> None:
    out["caustic"] = {
        "constants": {
            name: getattr(caustic, name)
            for name in ("MAX_REFLECTIONS", "LAMP_NEAREST", "LAMP_FARTHEST", "CURVE_POINTS", "MOST_RAYS", "MOST_CELLS")
        },
        "incidences": list(CAUSTIC_INCIDENCES),
        "fan": CAUSTIC_FAN,
        "curve": CAUSTIC_CURVE,
        "rays": CAUSTIC_RAYS,
        "cells": CAUSTIC_CELLS,
        "setups": [
            {
                "setup": asdict(s),
                "toward": list(caustic.toward(s)),
                "widest": caustic.widest(s),
                "paths": [asdict(caustic.trace(s, i)) for i in CAUSTIC_INCIDENCES],
                "fan": caustic.fan(s, CAUSTIC_FAN),
                "curves": [caustic.curve(s, k, CAUSTIC_CURVE) for k in range(1, s.reflections + 1)],
                "crossing": [caustic.crossing(s, i) for i in CAUSTIC_INCIDENCES[1:-1]],
                "meets": list(caustic.meets(s)),
                "figures": asdict(caustic.figures(s)),
                "light": caustic.light(s, CAUSTIC_RAYS, CAUSTIC_CELLS),
            }
            for s in CAUSTIC_SETUPS
        ],
    }


#: The mirror angle: the page's hinge; the block and the eye both on the middle
#: line at 90° (the image behind the hinge, seen in the seam); 72° with an
#: image the middle eye misses, and with the block on the middle line; 100°
#: with the block in the middle and near a mirror; 30°, eleven images; one
#: flat mirror; an angle that goes into no whole turn, the block at the
#: mirrors' reach; the narrowest the engine allows, the block near the hinge.
KALEIDOSCOPE_HINGES = (
    kaleidoscope.Hinge(),
    kaleidoscope.Hinge(angle_deg=90.0, block_deg=45.0, eye_deg=45.0),
    kaleidoscope.Hinge(angle_deg=72.0, block_deg=20.0, eye_deg=36.0),
    kaleidoscope.Hinge(angle_deg=72.0, block_deg=36.0, eye_deg=10.0),
    kaleidoscope.Hinge(angle_deg=100.0, block_deg=50.0, eye_deg=5.0),
    kaleidoscope.Hinge(angle_deg=100.0, block_deg=10.0, eye_deg=95.0),
    kaleidoscope.Hinge(angle_deg=30.0, block_deg=10.0, eye_deg=15.0),
    kaleidoscope.Hinge(angle_deg=180.0, block_deg=40.0, eye_deg=90.0),
    kaleidoscope.Hinge(angle_deg=37.3, block_deg=12.5, block_m=0.40, eye_deg=30.0),
    kaleidoscope.Hinge(angle_deg=10.0, block_deg=3.0, block_m=0.05, eye_deg=5.0),
)
#: Angles for the counts and the trick's fewest and most: whole even and odd
#: parts of a turn, and between them.
KALEIDOSCOPE_ANGLES = (10.0, 20.0, 30.0, 36.0, 40.0, 45.0, 50.0, 51.5, 60.0, 72.0, 90.0, 100.0, 120.0, 135.0, 180.0)
#: The block's places for the counts, as shares of the angle.
KALEIDOSCOPE_SHARES = (0.01, 0.2, 1 / 3, 0.5, 0.71, 0.99)


def _kaleidoscope_cases(out: dict[str, Any]) -> None:
    out["kaleidoscope"] = {
        "constants": {
            name: getattr(kaleidoscope, name) for name in ("ANGLE_LEAST_DEG", "ANGLE_MOST_DEG", "MIRROR_M", "SAME_DEG")
        },
        "hinges": [
            {
                "hinge": asdict(h),
                "images": [asdict(i) for i in kaleidoscope.images(h)],
                "sights": [asdict(s) for s in kaleidoscope.sights(h)],
                "eye": list(kaleidoscope.eye_xy(h)),
                "figures": asdict(kaleidoscope.figures(h)),
            }
            for h in KALEIDOSCOPE_HINGES
        ],
        "shares": list(KALEIDOSCOPE_SHARES),
        "angles": [
            {
                "angle_deg": a,
                "parts": kaleidoscope.parts(a),
                "whole": kaleidoscope.whole_parts(a),
                "counts": [kaleidoscope.count(a, a * s) for s in KALEIDOSCOPE_SHARES],
                "copies": [kaleidoscope.copy_deg(a, a / 3, j) for j in (-3, -2, -1, 0, 1, 2, 3)],
                "changes": kaleidoscope.changes(a),
                "extremes": list(kaleidoscope.extremes(a)),
            }
            for a in KALEIDOSCOPE_ANGLES
        ],
    }


#: Kelvin's thunderstorm: the exhibit; fast drops through a narrow gap (the
#: interval's check case); slow drops through the widest gap of the slider;
#: the most drops through the narrowest gap, a spark every few frames and
#: several in a long step.
KELVIN_DROPPERS = (
    kelvin.Dropper(),
    kelvin.Dropper(drops_per_s=80.0, gap_m=0.002),
    kelvin.Dropper(drops_per_s=10.0, gap_m=0.01),
    kelvin.Dropper(drops_per_s=1000.0, gap_m=1e-4),
)
#: The cans stepped from: the start, its stray volt the other way, even cans,
#: alike ones, past a narrow gap's breakdown, a hair under the exhibit's.
KELVIN_CANS = (
    kelvin.start(),
    kelvin.Cans(-1.0, 0.0),
    kelvin.Cans(0.0, 0.0),
    kelvin.Cans(5.0, 5.0),
    kelvin.Cans(6000.0, -6000.0),
    kelvin.Cans(7499.0, -7499.0),
)
#: The steps asked: none, a frame, the longest frame, a second.
KELVIN_STEPS = (0.0, kelvin.FRAME_S, 0.05, 1.0)
#: A run from the start: several sparks at the exhibit's rate.
KELVIN_RUN_S = 30.0


def _kelvin_cases(out: dict[str, Any]) -> None:
    out["kelvin"] = {
        "constants": {
            name: getattr(kelvin, name)
            for name in ("BREAKDOWN_V_M", "START_V", "REMAINDER_V", "FRAME_S", "NARROWEST_GAP_M", "MAX_DURATION_S")
        },
        "cans": [asdict(c) for c in KELVIN_CANS],
        "steps_s": list(KELVIN_STEPS),
        "run_s": KELVIN_RUN_S,
        "droppers": [
            {
                "dropper": asdict(d),
                "growth_per_s": kelvin.growth_per_s(d),
                "breakdown_v": kelvin.breakdown_v(d),
                "figures": asdict(kelvin.figures(d)),
                "charges": [list(kelvin.drop_charges_c(d, c)) for c in KELVIN_CANS],
                "energy_j": [kelvin.energy_j(d, c) for c in KELVIN_CANS],
                "power_w": [kelvin.drops_power_w(d, c) for c in KELVIN_CANS],
                "to_spark_s": [kelvin.to_spark_s(d, c) for c in KELVIN_CANS],
                "steps": [[asdict(kelvin.advance(d, c, dt)) for dt in KELVIN_STEPS] for c in KELVIN_CANS],
                "run": thin(asdict(kelvin.run(d, KELVIN_RUN_S))),
            }
            for d in KELVIN_DROPPERS
        ],
    }


def _contact_cases(out: dict[str, Any]) -> None:
    """Every block on every table: its effusivity and diffusivity, the
    fingertip on it, the heat, flux, depth and ice at each time, the time to
    melt the cube and a millimetre of it, and the table's figures."""
    times = list(CONTACT_TIMES)
    out["contact"] = {
        "materials": {name: asdict(m) for name, m in contact.MATERIALS},
        "skin": asdict(contact.SKIN),
        "constants": {
            name: getattr(contact, name)
            for name in ("ROOM_C", "HAND_C", "ICE_C", "ICE_DENSITY", "ICE_FUSION_J_KG", "CUBE_M", "ICE_SPAN_S")
        },
        "times": times,
        "tables": [
            {
                "table": asdict(t),
                "figures": asdict(contact.figures(t)),
                "blocks": [
                    {
                        "name": name,
                        "effusivity": contact.effusivity(m),
                        "diffusivity": contact.diffusivity(m),
                        "finger_c": contact.finger_c(m, t),
                        "finger_heat_j_m2": [contact.finger_heat_j_m2(m, t, s) for s in times],
                        "heat_j_m2": [contact.heat_j_m2(m, t.room_c, contact.ICE_C, s) for s in times],
                        "flux_w_m2": [contact.flux_w_m2(m, t.room_c, contact.ICE_C, s) for s in times if s > 0],
                        "depth_m": [contact.depth_m(m, s) for s in times],
                        "melted_m": [contact.melted_m(m, t, s) for s in times],
                        "melted_share": [contact.melted_share(m, t, s) for s in times],
                        "melt_s": contact.melt_time_s(m, t),
                        "melt_mm_s": contact.melt_time_s(m, t, 1e-3),
                    }
                    for name, m in contact.MATERIALS
                ],
            }
            for t in CONTACT_TABLES
        ],
    }


#: Milk now or later?: the exhibit's mugs with the milk in the fridge, on the
#: table and as warm as the room; a short wait where milk on the table turns
#: the answer; a warm room, much milk and a long wait; little coffee in a cold
#: room with a fast mug. Each poured now, at a third of the wait, and at its
#: end, the mugs read at eight times from the coffee poured to the drinking.
COFFEE_CUPS = (
    coffee.Cups(),
    coffee.Cups(milk="table"),
    coffee.Cups(milk="room"),
    coffee.Cups(milk="table", wait_s=300.0, milk_half_s=90.0),
    coffee.Cups(milk="table", coffee_kg=0.35, milk_kg=0.15, room_c=32.0, wait_s=2400.0, milk_half_s=600.0),
    coffee.Cups(coffee_kg=0.08, milk_kg=0.01, coffee_c=70.0, fridge_c=2.0, room_c=12.0, mug_w_k=2.0),
)
COFFEE_SHARES = (0.0, 0.1, 0.25, 1 / 3, 0.5, 0.75, 0.9, 1.0)


def _coffee_cases(out: dict[str, Any]) -> None:
    """Every case's figures, and the black coffee, the milk waiting, each
    mug and the heat it gave off at every time, for every pour."""
    out["coffee"] = [
        {
            "cups": asdict(cups),
            "figures": asdict(coffee.figures(cups)),
            "times": [share * cups.wait_s for share in COFFEE_SHARES],
            "black_c": [coffee.black_c(cups, share * cups.wait_s) for share in COFFEE_SHARES],
            "milk_c": [coffee.milk_c(cups, share * cups.wait_s) for share in COFFEE_SHARES],
            "pours": [
                {
                    "pour_s": pour,
                    "mug_c": [coffee.mug_c(cups, pour, share * cups.wait_s) for share in COFFEE_SHARES],
                    "lost_j": [coffee.lost_j(cups, pour, share * cups.wait_s) for share in COFFEE_SHARES],
                }
                for pour in (0.0, cups.wait_s / 3, cups.wait_s)
            ],
        }
        for cups in COFFEE_CUPS
    ]


#: The buckling ruler: the exhibit's, a long thin one, and a short thick wide
#: one of a softer metal, each held the three ways; the grid at its fewest
#: pieces, an odd count, and its finest; the elastica unloaded, below, at and
#: a breath past the critical load, then up to the most the page puts on,
#: bowed to either side; the elliptic integrals from a straight ruler to past
#: the page's most bent one.
BUCKLING_RULERS = (
    buckling.Ruler(),
    buckling.Ruler(length_m=0.5, width_m=0.02, thickness_m=0.0005),
    buckling.Ruler(length_m=0.15, width_m=0.04, thickness_m=0.002, youngs_gpa=70.0),
)
BUCKLING_PIECES = (4, 5, 37, buckling.MOST_PIECES)
BUCKLING_RATIOS = (0.0, 0.5, 1.0, 1.0001, 1.02, 1.3, 1.6, buckling.MOST_RATIO)
BUCKLING_MODULI = (0.0, 0.1, 0.5, 0.7071, 0.9, 0.95)
BUCKLING_PHIS = (0.0, 0.3, 1.0, 1.4, math.pi / 2)


def _buckling_cases(out: dict[str, Any]) -> None:
    def shape(p: Any) -> dict[str, Any]:
        figures = asdict(p)
        points = figures.pop("points")
        return {
            **figures,
            "top_m": list(p.top_m),
            "x": thin([x for x, _ in points]),
            "y": thin([y for _, y in points]),
        }

    out["buckling"] = {
        "constants": {
            name: getattr(buckling, name)
            for name in ("FEWEST_PIECES", "MOST_PIECES", "PIECES", "MOST_RATIO", "SHAPE_STEPS")
        },
        "complete": [[k, *buckling.complete(k)] for k in BUCKLING_MODULI],
        "incomplete": [[phi, k, *buckling.incomplete(phi, k)] for k in BUCKLING_MODULI for phi in BUCKLING_PHIS],
        "moduli": [[q, buckling.modulus_for(q)] for q in BUCKLING_RATIOS],
        "rulers": [
            {
                "ruler": asdict(r),
                "figures": asdict(buckling.figures(r)),
                "ends": [
                    {
                        "ends": e,
                        "grid": [
                            {
                                "pieces": n,
                                "eigenvalues": buckling.grid_eigenvalues(e, n, 2),
                                "loads_n": buckling.grid_loads_n(r, e, n, 2),
                            }
                            for n in BUCKLING_PIECES
                        ],
                        "postures": [
                            {
                                "ratio": q,
                                "side": 1 if i % 2 == 0 else -1,
                                "posture": shape(
                                    buckling.posture(r, e, q * buckling.critical_n(r, e), 1 if i % 2 == 0 else -1)
                                ),
                            }
                            for i, q in enumerate(BUCKLING_RATIOS)
                        ],
                    }
                    for e in buckling.ENDS
                ],
            }
            for r in BUCKLING_RULERS
        ],
    }


def _doppler_cases(out: dict[str, Any]) -> None:
    out["doppler"] = {
        "constants": {
            name: getattr(doppler, name)
            for name in ("SOUND_M_S", "ROAD_M", "LONGEST_HALF_S", "FRONT_EVERY_S", "NEAR_M", "EXHIBIT_SPEED_M_S")
        },
        "times": list(DOPPLER_TIMES),
        "sent": list(DOPPLER_SENT),
        "cosines": list(DOPPLER_COSINES),
        "fronts_at": list(DOPPLER_FRONTS_AT),
        "passes": [
            {
                "pass": asdict(p),
                "mach": doppler.mach(p),
                "figures": asdict(doppler.figures(p)),
                "window": list(doppler.window_s(p)),
                "emitted": [list(doppler.emitted_s(p, t)) for t in DOPPLER_TIMES],
                "heard": [[asdict(bit) for bit in doppler.heard(p, t)] for t in DOPPLER_TIMES],
                "arrival": [doppler.arrival_s(p, s) for s in DOPPLER_SENT],
                "position": [doppler.position_m(p, t) for t in DOPPLER_TIMES],
                "pitch": [doppler.pitch_hz(p, c) for c in DOPPLER_COSINES],
                "fronts": [[list(f) for f in doppler.fronts(p, t, doppler.ROAD_M * 2)] for t in DOPPLER_FRONTS_AT],
            }
            for p in DOPPLER_PASSES
        ],
    }


def _beats_cases(out: dict[str, Any]) -> None:
    out["beats"] = {
        "shape": [beats.mode_shape(k / 10) for k in range(11)],
        "forks": [
            {
                "fork": asdict(f),
                "riders": [
                    {"rider": asdict(r), "hz": beats.frequency_hz(f, r), "figures": asdict(beats.figures(f, r))}
                    for r in BEATS_RIDERS
                ],
                "loudness": thin(
                    [
                        beats.loudness(f.frequency_hz, beats.frequency_hz(f, BEATS_RIDERS[2]), f.decay_s, t)
                        for t in BEATS_TIMES
                    ]
                ),
                "sound": thin(
                    [
                        beats.sound(f.frequency_hz, beats.frequency_hz(f, BEATS_RIDERS[2]), f.decay_s, t)
                        for t in BEATS_TIMES
                    ]
                ),
            }
            for f in BEATS_FORKS
        ],
    }


#: Where the Chladni plate's polynomials and modes are evaluated, across its
#: width, and the tones its answer is asked at.
CHLADNI_POINTS = (-1.0, -0.6, 0.0, 0.35, 1.0)
CHLADNI_TONES_HZ = (101.0, 102.4, 180.0, 517.0)

#: How long the cradle, the well, the resonance rack and the gyroscope run.
CRADLE_S = 1.0
WELL_S = 20.0
RESONANCE_S = 10.0
GYROSCOPE_S = 5.0


#: The Wilberforce spring: pulled down tuned, twisted, the faster mode, the
#: slower detuned and damped, a hand's pull and twist at once with no coupling
#: at a coarse step, and the nuts far out with a mode so detuned its pull is
#: scaled back.
WS = spring.WilberforceSpring
SPRING_CASES: dict[str, dict[str, Any]] = {
    "pulled down, tuned": {"s": WS(), "start": spring.Start.DOWN},
    "twisted": {"s": WS(), "start": spring.Start.TWISTED},
    "the faster mode": {"s": WS(), "start": spring.Start.FAST},
    "the slower mode, detuned and damped": {
        "s": WS(nut_radius_m=0.035, damping_per_s=0.1),
        "start": spring.Start.SLOW,
    },
    "a hand, no coupling, a coarse step": {
        "s": WS(coupling_n=0.0, nut_radius_m=0.01),
        "pull_m": -0.04,
        "twist_rad": 2.5,
        "step_s": 5e-3,
    },
    "far detuned, the faster mode": {"s": WS(nut_radius_m=0.1, nut_kg=0.1), "start": spring.Start.FAST},
}


#: Kapitza's pendulum: standing on the page's drive, falling with the motor off,
#: too slow to hold, swinging itself up from hanging, and wide and slow at a
#: coarse step; the multipliers' answers (each a bisection of 40 periods and
#: more) only where the case is about them, so the writer stays quick.
KAPITZA_CASES: dict[str, dict[str, Any]] = {
    "the page's rod, standing": {"k": kapitza.KapitzaPendulum(), "start_deg": 177.0, "duration_s": 3.0},
    "the motor off, falling": {
        "k": kapitza.KapitzaPendulum(frequency_hz=0.0),
        "start_deg": 179.0,
        "duration_s": 1.5,
        "floquet": False,
    },
    "too slow to hold": {"k": kapitza.KapitzaPendulum(frequency_hz=25.0), "start_deg": 177.0, "duration_s": 2.0},
    "swinging itself up from hanging": {
        "k": kapitza.KapitzaPendulum(frequency_hz=2.23, damping_per_s=0.0),
        "start_deg": 5.0,
        "duration_s": 4.0,
    },
    "wide and slow, a coarse step": {
        "k": kapitza.KapitzaPendulum(amplitude_m=0.04, frequency_hz=9.0, damping_per_s=1.0),
        "start_deg": -160.0,
        "duration_s": 3.0,
        "step_s": 2e-3,
    },
}

#: Angles at which the cases write Kapitza's potential, degrees.
KAPITZA_ANGLES = (0.0, 45.0, 90.0, 135.0, 180.0)


def _kapitza_cases(out: dict[str, Any]) -> None:
    out["kapitza"] = []
    for name, case in KAPITZA_CASES.items():
        k = case["k"]
        step = case.get("step_s", kapitza.step_for(k))
        entry: dict[str, Any] = {
            "name": name,
            "k": asdict(k),
            "start_deg": case["start_deg"],
            "duration_s": case["duration_s"],
            "step_s": step,
            "step_for": kapitza.step_for(k),
            "kapitza_hz": kapitza.kapitza_frequency_hz(k),
            "own_hz": kapitza.own_frequency_hz(k),
            "slow_top": kapitza.slow_rate_top(k),
            "stable_top": kapitza.stable(k, "top"),
            "stable_bottom": kapitza.stable(k, "bottom"),
            "potential": [kapitza.effective_potential(k, math.radians(a)) for a in KAPITZA_ANGLES],
            "floquet": None,
            "run": thin(asdict(kapitza.run(k, case["start_deg"], case["duration_s"], step))),
        }
        if case.get("floquet", True):
            band = kapitza.swing_up_band_hz(k)
            entry["floquet"] = {
                "monodromy_top": [list(row) for row in kapitza.monodromy(k, "top")],
                "multipliers_top": list(kapitza.multipliers(k, "top")),
                "multipliers_bottom": list(kapitza.multipliers(k, "bottom")),
                "least_hz": kapitza.least_frequency_hz(k),
                "band_hz": None if band is None else list(band),
            }
        out["kapitza"].append(entry)


def _spring_cases(out: dict[str, Any]) -> None:
    out["spring"] = []
    for name, case in SPRING_CASES.items():
        s = case["s"]
        step = case.get("step_s", spring.STEP_S)
        start = case.get("start")
        if start is None:
            pull, twist = case["pull_m"], case["twist_rad"]
        else:
            pull, twist, _, _ = spring.start_state(s, start)
        out["spring"].append(
            {
                "name": name,
                "s": asdict(s),
                "start": None if start is None else str(start),
                "pull_m": pull,
                "twist_rad": twist,
                "step_s": step,
                "inertia_kg_m2": spring.inertia_kg_m2(s),
                "alone_rates": list(spring.alone_rates(s)),
                "mode_rates": list(spring.mode_rates(s)),
                "beat_s": spring.beat_s(s),
                "exchange_share": spring.exchange_share(s),
                "tuned_radius_m": spring.tuned_radius_m(s),
                "run": thin(asdict(spring.run(s, pull, twist, 4.0, step))),
            }
        )


#: The metronomes: the exhibit at its scattered start, two on Pantaleone's board
#: let go together, four on a held board nearly opposite, seven on a heavy board
#: from a small swing at a coarse step, one alone; each run for four seconds.
MT = metronomes.Metronomes
METRONOME_CASES: dict[str, dict[str, Any]] = {
    "the exhibit, scattered": {"mt": MT(), "start": metronomes.Start.SCATTERED},
    "two on his board, together": {"mt": MT(count=2, spread=0.005), "start": metronomes.Start.TOGETHER},
    "four on a held board, opposite": {"mt": MT(count=4, free=False), "start": metronomes.Start.OPPOSITE},
    "seven on a heavy board, small, a coarse step": {
        "mt": MT(count=7, board_kg=2.0, spread=0.02),
        "start": metronomes.Start.SMALL,
        "step_s": 0.01,
    },
    "one alone": {"mt": MT(count=1), "start": metronomes.Start.SMALL},
}


def _metronomes_cases(out: dict[str, Any]) -> None:
    out["metronomes"] = []
    for name, case in METRONOME_CASES.items():
        mt = case["mt"]
        step = case.get("step_s", metronomes.STEP_S)
        out["metronomes"].append(
            {
                "name": name,
                "mt": asdict(mt),
                "start": str(case["start"]),
                "step_s": step,
                "detunings": list(metronomes.detunings(mt)),
                "moving_kg": metronomes.moving_kg(mt),
                "board_scale_m": metronomes.board_scale_m(mt),
                "coupling": metronomes.coupling(mt),
                "start_state": list(metronomes.start_state(case["start"], mt.count)),
                "run": thin(asdict(metronomes.run(mt, case["start"], 4.0, step))),
            }
        )
    # The hand: three of the exhibit's five started, two held, stepped by the
    # equations as the page steps them, two seconds.
    mt, running = MT(), (True, False, True, False, True)
    f = metronomes.rhs(mt, running)
    y = tuple(
        v if running[i % mt.count] else 0.0 for i, v in enumerate(metronomes.start_state(metronomes.Start.SCATTERED, 5))
    )
    h = metronomes.STEP_S * metronomes.RATE_PER_S
    first = f(0.0, y)
    for k in range(round(2.0 / metronomes.STEP_S)):
        y = numerics.rk4(f, k * h, y, h)
    # The exhibit until it is in step, for the trick's chart.
    long = metronomes.run(mt, metronomes.Start.SCATTERED, 70.0)
    out["metronomes_hand"] = {
        "running": list(running),
        "first_rates": list(first),
        "last": list(y),
        "order": list(metronomes.order(y, running)),
        "board_m": metronomes.board_m(mt, y),
        "phase": [metronomes.phase(y[i], y[5 + i]) for i in range(5)],
        "in_step_s": metronomes.in_step_s(long),
        "in_step_95_s": metronomes.in_step_s(long, 0.95),
        "long_order": thin(list(long.order)),
    }


def _every(module: Any) -> int:
    """The steps between two samples of a module's `run`, as it takes them."""
    return max(1, round(1 / (module.SAMPLES_PER_S * module.STEP_S)))


def _inputs() -> dict[str, Any]:
    """What the cases were asked at, where a case holds only the answers: the
    port asks the same, from here, rather than from a copy of these lists in
    `simulate.test.ts` that could drift from them unnoticed."""
    return {
        "foucault_times": list(FOUCAULT_TIMES),
        "levitation_heights": list(LEVITATION_HEIGHTS),
        "circuit_times": list(CIRCUIT_TIMES),
        "vessel": {"levels": list(VESSEL_LEVELS), "times": list(VESSEL_TIMES), "samples_per_s": vessel.SAMPLES_PER_S},
        "plates": {
            "times": list(PLATE_TIMES),
            "depths": list(PLATE_DEPTHS),
            "points": [list(p) for p in PLATE_POINTS],
            "terms": PLATE_TERMS,
        },
        "bounce_times": list(BOUNCE_TIMES),
        "diver": {"squeezes": list(DIVER_SQUEEZES), "depths": list(DIVER_DEPTHS)},
        "ship": {"steps": SHIP_STEPS, "angles_deg": list(SHIP_ANGLES)},
        "colour_wavelengths": list(COLOUR_WAVELENGTHS),
        "rainbow": {"impacts": list(RAINBOW_IMPACTS), "wavelengths": list(RAINBOW_WAVELENGTHS)},
        "slits_nm": list(SLITS_NM),
        "jet": {"along": list(JET_ALONG), "cosines": list(JET_COSINES)},
        # 20 001 times, as their rule rather than written out.
        "beats_times": {"span_s": 5.0, "steps": 20000},
        "chladni": {"points": list(CHLADNI_POINTS), "tones_hz": list(CHLADNI_TONES_HZ)},
        "kapitza_angles": list(KAPITZA_ANGLES),
    }


def _chladni_cases(out: dict[str, Any]) -> None:
    """The polynomials, three driven modes on a 5 × 5 grid, and the plate's
    answer at its first tones and between them: the port evaluates what the
    route sends, and must agree on it."""
    points = CHLADNI_POINTS
    plate = chladni.Plate()
    driven = chladni.driven_modes()
    out["chladni"] = {
        "plate": asdict(plate),
        "degree": chladni.DEGREE,
        "legendre": [chladni.legendre(chladni.DEGREE, x)[0] for x in points],
        "modes": [{"lam": m.lam, "terms": [list(t) for t in m.terms]} for m in driven],
        "values": [[[chladni.value(m, x, y) for y in points] for x in points] for m in driven[:3]],
        "frequencies_hz": [chladni.frequency_hz(plate, m.lam) for m in driven],
        "responses": [[chladni.response(plate, driven, f, x, 0.2) for x in points] for f in CHLADNI_TONES_HZ],
    }


def _coriolis_cases(out: dict[str, Any]) -> None:
    for c, throw in CORIOLIS_CASES:
        out["coriolis"].append(
            {
                "c": asdict(c),
                "throw": asdict(throw),
                "lead_deg": coriolis.lead_deg(c, throw.speed_m_s, throw.body),
                "path": thin(asdict(coriolis.path(c, throw))),
            }
        )


def _foucault_cases(out: dict[str, Any]) -> None:
    for p in FOUCAULT_CASES:
        out["foucault"].append(
            {
                "p": asdict(p),
                "degrees_per_hour": foucault.degrees_per_hour(p),
                "full_turn_h": foucault.full_turn_h(p),
                "period_s": foucault.period_s(p),
                "positions": [list(foucault.position(p, t)) for t in FOUCAULT_TIMES],
                "planes": [foucault.plane_deg(p, t) for t in FOUCAULT_TIMES],
                "curve": [asdict(c) for c in foucault.latitude_curve(p)],
            }
        )


def _waterwheel_cases(out: dict[str, Any]) -> None:
    for name, case in WATERWHEEL_CASES.items():
        w = case["w"]
        step = case.get("step_tau", waterwheel.STEP_TAU)
        result = waterwheel.run(w, case["duration_s"], step)
        out["waterwheel"].append(
            {
                "name": name,
                "w": asdict(w),
                "duration_s": case["duration_s"],
                "step_tau": step,
                "regime": waterwheel.regime(w),
                "behaviour": waterwheel.behaviour(w, result),
                "hopf_rho": waterwheel.hopf_rho(w),
                "levels": [waterwheel.cup_level(w, 3.0, 20.0, k * 0.785) for k in range(8)],
                "run": {**thin(asdict(result)), "reversals_s": list(result.reversals_s)},
            }
        )


def _chaos_cases(out: dict[str, Any]) -> None:
    for name, case in CHAOS_CASES.items():
        dp, (a, b) = case["dp"], case["start"]
        step = case.get("step_s", chaos.step_for(dp, a, b))
        nudge = case.get("nudge_deg", 0.001)
        out["chaos"].append(
            {
                "name": name,
                "dp": asdict(dp),
                "start": [a, b],
                "duration_s": case["duration_s"],
                "step_s": step,
                "step_for": chaos.step_for(dp, a, b),
                "nudge_deg": nudge,
                "mode_rates": list(chaos.mode_rates(dp)),
                # A twin 10⁻⁴ away: at the measurement's 10⁻⁸ the gap's subtraction
                # loses eight digits, and the port could not be held to the last ones.
                "lyapunov_s": case.get("lyapunov_s", 3.0),
                "lyapunov": chaos.lyapunov(dp, a, b, case.get("lyapunov_s", 3.0), gap=1e-4, step_s=step),
                "run": thin(asdict(chaos.run(dp, a, b, case["duration_s"], nudge, step))),
            }
        )


def _maxwell_cases(out: dict[str, Any]) -> None:
    for name, case in MAXWELL_CASES.items():
        w = case["w"]
        out["maxwell"].append(
            {
                "name": name,
                "w": asdict(w),
                "duration_s": case["duration_s"],
                "samples": case["samples"],
                "bounces": [asdict(b) for b in maxwell.bounces(w, 4)],
                "run": thin(asdict(maxwell.run(w, case["duration_s"], case["samples"]))),
            }
        )


def _peg_cases(out: dict[str, Any]) -> None:
    for name, case in PEG_CASES.items():
        step = case.get("step_s", peg.STEP_S)
        result = peg.run(case["p"], case["duration_s"], step)
        out["peg"].append(
            {
                "name": name,
                "p": asdict(case["p"]),
                "duration_s": case["duration_s"],
                "step_s": step,
                "outcome": peg.outcome(case["p"]),
                "slack_height_m": peg.slack_height_m(case["p"]),
                "run": {**thin(asdict(result)), "events": [list(e) for e in result.events]},
            }
        )


def _coupled_cases(out: dict[str, Any]) -> None:
    for name, case in COUPLED_CASES.items():
        cp = case["cp"]
        step = case.get("step_s", coupled.STEP_S)
        out["coupled"].append(
            {
                "name": name,
                "cp": asdict(cp),
                "start": str(case["start"]),
                "amplitude_deg": case["amplitude_deg"],
                "step_s": step,
                "mode_rates": list(coupled.mode_rates(cp)),
                "beat_s": coupled.beat_s(cp),
                "exchange_share": coupled.exchange_share(cp),
                "run": thin(asdict(coupled.swing(cp, case["start"], case["amplitude_deg"], 4.0, step))),
            }
        )


def _parabola_cases(out: dict[str, Any]) -> None:
    for v in (parabola.Vessel(), parabola.Vessel(radius_m=0.08, height_m=0.12, fill_m=0.09)):
        out["parabola_surfaces"].append(
            {
                "v": asdict(v),
                "dry_rate": parabola.dry_rate(v),
                "spill_rate": parabola.spill_rate(v),
                "surfaces": [asdict(parabola.surface(v, r)) for r in PARABOLA_RATES],
                "profiles": [list(parabola.profile(v, r)) for r in PARABOLA_RATES],
                "spin_up_s": [parabola.spin_up_time_s(v, r) for r in PARABOLA_RATES],
            }
        )
    for name, case in PARABOLA_SPINS.items():
        run = parabola.spin(
            case["v"],
            case["vessel_rate"],
            case["duration_s"],
            case.get("start_rate", 0.0),
            case.get("step_s", parabola.SPIN_STEP_S),
        )
        out["parabola_spins"].append(
            {
                "name": name,
                "v": asdict(case["v"]),
                "vessel_rate": case["vessel_rate"],
                "duration_s": case["duration_s"],
                "start_rate": case.get("start_rate", 0.0),
                "step_s": case.get("step_s", parabola.SPIN_STEP_S),
                "run": thin(asdict(run)),
            }
        )


def _cone_cases(out: dict[str, Any]) -> None:
    for name, case in CONE_CASES.items():
        ex = case["ex"]
        start = case.get("start_x_m", cone.start_for(ex))
        step = case.get("step_s", cone.STEP_S)
        points = [p for p in CONE_POINTS if p <= ex.rails.length_m]
        out["cone"].append(
            {
                "name": name,
                "ex": asdict(ex),
                "duration_s": case["duration_s"],
                "start_x_m": start,
                "step_s": step,
                "slope": cone.axis_slope(ex),
                "contact_factor": cone.contact_factor(ex),
                "threshold_deg": cone.threshold_deg(ex),
                "points": [
                    {
                        "x_m": p,
                        "axis_m": cone.axis_height_m(ex, p),
                        "rail_m": cone.rail_height_m(ex, p),
                        "contact_radius_m": cone.contact_radius_m(ex, p),
                        "acceleration": cone.acceleration(ex, p, 0.4),
                    }
                    for p in points
                ],
                "run": thin(asdict(cone.roll(ex, start, case["duration_s"], step))),
            }
        )


#: The standing string, what the port has (not the peaks' and nodes' searches,
#: whose places a last bit can move further than a part in 10⁹; the checks
#: read those from the engine): the page's cord, a short taut light one barely damped,
#: and a long slack heavy one heavily damped; drives below the first tone, on
#: it, half-way to the second, on the third and between the fourth and fifth
#: (where two nodes stand clear of the pulley); a run from rest in frames of
#: uneven length, the drive turned up half-way, and the longest frame.
STRING_CORDS = (
    string.Cord(),
    string.Cord(length_m=0.8, tension_n=6.0, density_kg_m=0.002, damping_per_s=0.5, drive_m=0.001),
    string.Cord(length_m=2.5, tension_n=0.5, density_kg_m=0.02, damping_per_s=4.0, drive_m=0.005),
)
STRING_DRIVES = (0.3, 1.0, 1.5, 3.0, 4.6)
#: Shares of the cord's length, none on a node of the drives above, nor the
#: pulley, where the cord is still: a place near nought is compared against
#: the curve it is a point of, as every curve is (`_string_curve`).
STRING_POINTS = (0.0, 0.13, 0.29, 0.41, 0.58, 0.77, 0.9)
STRING_PHASE = 0.7
STRING_FRAMES = ((1.0, 1 / 60, 90), (1.0, 1 / 50, 40), (2.0, 1 / 60, 60), (2.0, string.MAX_STEP_S, 10))


def _string_curve(values: list[float]) -> dict[str, Any]:
    """A short curve in the thinned shape, every point kept, so the port's
    test compares each point against the curve's largest (a cord's place
    passes through nought twice a swing)."""
    return {"length": len(values), "at": list(range(len(values))), "values": [float(v) for v in values]}


def _string_run(cord: Any) -> dict[str, Any]:
    f1 = string.mode_hz(cord, 1)
    s = string.start()
    frames: list[dict[str, Any]] = []
    for share, dt, count in STRING_FRAMES:
        drive = share * f1
        for _ in range(count):
            s = string.step(cord, s, drive, dt)
        xs = [cord.length_m * p for p in STRING_POINTS]
        frames.append(
            {
                "drive_hz": drive,
                "dt": dt,
                "count": count,
                "t": s.t,
                "theta": s.theta,
                "q": _string_curve(list(s.q)),
                "v": _string_curve(list(s.v)),
                "place_m": _string_curve([string.place_m(cord, s, x) for x in xs]),
                "rate_m_s": _string_curve([string.rate_m_s(cord, s, drive, x) for x in xs]),
                "swing_m": _string_curve([string.swing_m(cord, s, drive, x) for x in xs]),
                "strobe_m": _string_curve([string.strobe_m(cord, s, drive, x, STRING_PHASE) for x in xs]),
            }
        )
    return {"frames": frames}


def _string_cases(out: dict[str, Any]) -> None:
    out["string"] = {
        "constants": {
            "MODES": string.MODES,
            "VIBRATOR_HZ": string.VIBRATOR_HZ,
            "MAX_DRIVE_HZ": string.MAX_DRIVE_HZ,
            "MAX_STEP_S": string.MAX_STEP_S,
        },
        "points": list(STRING_POINTS),
        "phase": STRING_PHASE,
        "cords": [],
    }
    for cord in STRING_CORDS:
        f1 = string.mode_hz(cord, 1)
        drives = [share * f1 for share in STRING_DRIVES]
        out["string"]["cords"].append(
            {
                "cord": asdict(cord),
                "wave_speed_m_s": string.wave_speed_m_s(cord),
                "modes_hz": [string.mode_hz(cord, n) for n in range(1, 7)],
                "drives_hz": drives,
                "half_waves": [string.half_waves(cord, f) for f in drives],
                "pulls_n": [string.pull_n(cord, string.VIBRATOR_HZ, n) for n in (0.5, 1, 2.5, 3)],
                "wavenumber": [[string.wavenumber(cord, f).real, string.wavenumber(cord, f).imag] for f in drives],
                "widest_m": [string.widest_m(cord, f) for f in drives],
                "run": _string_run(cord),
            }
        )


#: Rubens' flame tube: the page's pipe, turned loud enough that its flames turn
#: over, filled with methane and with air (no flames), short and lossy, long and
#: nearly lossless; each at the page's start, its first, third and sixth tones,
#: between two tones, and at the slider's ends.
RUBENS_TUBES = (
    rubens.Tube(),
    rubens.Tube(drive_pa=300.0),
    rubens.Tube(gas="methane", drive_pa=12.0),
    rubens.Tube(gas="air"),
    rubens.Tube(length_m=0.6, damping_per_s=250.0, gas_pa=40.0),
    rubens.Tube(length_m=4.0, damping_per_s=2.0, drive_pa=1.0, gas_pa=1000.0),
)
#: Where along the pipe, as shares of its length; the strobe's phase.
RUBENS_PLACES = (0.0, 0.13, 0.5, 0.77, 1.0)
RUBENS_PHASE = 1.0
#: Swings as shares of the gas pressure: none, small, a float's hair either
#: side of the gas pressure itself, the lowest flame, the turn, very loud.
RUBENS_RATIOS = (0.0, 0.1, 0.5, 1.0 - 1e-9, 1.0, 1.0 + 1e-9, 1.2, 1.53, 2.0, 4.33, 7.0, 16.4, 50.0)
RUBENS_PARAMETERS = (0.0, 0.3, 0.5, 0.9, 0.999999)


def _rubens_tones(tube: Any) -> list[float]:
    f1 = rubens.mode_hz(tube, 1)
    tones = [rubens.START_HZ, f1, 3 * f1, 6 * f1, 6.5 * f1, rubens.LOWEST_HZ, rubens.HIGHEST_HZ]
    return [hz for hz in tones if rubens.LOWEST_HZ <= hz <= rubens.HIGHEST_HZ]


def _rubens_cases(out: dict[str, Any]) -> None:
    out["rubens"] = {
        "constants": {
            "SOUND_M_S": dict(rubens.SOUND_M_S),
            "GASES": list(rubens.GASES),
            "BURNING": list(rubens.BURNING),
            **{
                name: getattr(rubens, name)
                for name in (
                    "HOLE_SPACING_M",
                    "LOWEST_HZ",
                    "HIGHEST_HZ",
                    "START_HZ",
                    "REFERENCE_PA",
                    "LOWEST_RATIO",
                    "LOWEST_FLOW",
                    "TURN_RATIO",
                )
            },
        },
        "places": list(RUBENS_PLACES),
        "phase": RUBENS_PHASE,
        "ratios": list(RUBENS_RATIOS),
        "flows": [rubens.flow(r) for r in RUBENS_RATIOS],
        "parameters": list(RUBENS_PARAMETERS),
        "elliptic": [list(rubens._elliptic(m)) for m in RUBENS_PARAMETERS],
        "tubes": [],
    }
    for tube in RUBENS_TUBES:
        tones = _rubens_tones(tube)
        xs = [share * tube.length_m for share in RUBENS_PLACES]
        burning = rubens.burns(tube)
        out["rubens"]["tubes"].append(
            {
                "tube": asdict(tube),
                "holes": thin(list(rubens.holes_m(tube))),
                "modes_hz": [rubens.mode_hz(tube, n) for n in range(1, 7)],
                "tones": [
                    {
                        "hz": hz,
                        "half_waves": rubens.half_waves(tube, hz),
                        "half_wave_m": rubens.half_wave_m(tube, hz),
                        "wavenumber": [rubens.wavenumber(tube, hz).real, rubens.wavenumber(tube, hz).imag],
                        "amplitude_pa": [rubens.amplitude_pa(tube, hz, x) for x in xs],
                        "pressure": [
                            [rubens.pressure(tube, hz, x).real, rubens.pressure(tube, hz, x).imag] for x in xs
                        ],
                        "strobe_pa": [rubens.pressure_pa(tube, hz, x, RUBENS_PHASE) for x in xs],
                        "flames": thin(list(rubens.flames(tube, hz))) if burning else None,
                        "tall": rubens.tall_flames(tube, hz) if burning else None,
                        "figures": asdict(rubens.figures(tube, hz)),
                    }
                    for hz in tones
                ],
            }
        )


#: The singing glass: the page's glass; Jundt et al.'s isopropanol and the
#: heaviest liquid; the smallest, thickest glass the bounds allow (the wall an
#: eighth of the radius) and the widest, thinnest, tallest; a squat one whose
#: base counts most (as tall as its radius). Each from empty to the rim, a hair
#: off either end and the half; the rim read round at three fingers, every
#: mode up to the highest.
GLASS_GLASSES = (
    glass.Glass(),
    glass.Glass(liquid_kg_m3=790.0),
    glass.Glass(liquid_kg_m3=1600.0),
    glass.Glass(radius_m=0.02, wall_m=0.0025, height_m=0.04),
    glass.Glass(radius_m=0.06, wall_m=0.0005, height_m=0.16, liquid_kg_m3=600.0),
    glass.Glass(radius_m=0.05, wall_m=0.002, height_m=0.05),
)
GLASS_FILLS = (0.0, 1e-9, 0.1, 0.25, 0.5, 0.72, 0.9, 1 - 1e-9, 1.0)
GLASS_FINGERS = (0.0, 1.0, -2.5)
GLASS_ANGLES = tuple(2 * math.pi * k / 16 for k in range(-3, 20))
GLASS_CENTS = ((655.0, 332.0), (440.0, 440.0), (300.0, 600.0))


def _glass_cases(out: dict[str, Any]) -> None:
    modes = range(glass.MODE, glass.HIGHEST_MODE + 1)
    out["glass"] = {
        "constants": {
            name: getattr(glass, name)
            for name in (
                "GLASS_YOUNG_PA",
                "GLASS_DENSITY_KG_M3",
                "ALPHA",
                "BASE",
                "MODE",
                "HIGHEST_MODE",
                "THINNEST",
            )
        },
        "fills": list(GLASS_FILLS),
        "fingers": list(GLASS_FINGERS),
        "angles": list(GLASS_ANGLES),
        "glasses": [
            {
                "glass": asdict(g),
                "rings_hz": [glass.ring_hz(g, n) for n in modes],
                "empty_hz": glass.empty_hz(g),
                "load": glass.load(g),
                "tones_hz": [glass.tone_hz(g, x) for x in GLASS_FILLS],
                "figures": [asdict(glass.figures(g, x)) for x in GLASS_FILLS],
            }
            for g in GLASS_GLASSES
        ],
        "swings": [
            {
                "finger": finger,
                "n": n,
                "swing": [glass.swing(a, finger, n) for a in GLASS_ANGLES],
                "nodes": list(glass.nodes_rad(finger, n)),
            }
            for finger in GLASS_FINGERS
            for n in (glass.MODE, 3, glass.HIGHEST_MODE)
        ],
        "cents": [{"upper": u, "lower": lo, "cents": glass.cents_below(u, lo)} for u, lo in GLASS_CENTS],
    }


#: The whispering dishes: the page's, 40 m apart and 10 m (the whisper's beam
#: capped); the smallest, flattest dish, weak and far, where the hum's gain
#: falls below one; the largest, deepest, close; a flat one far off. The mouth
#: at the focus, a hair and a step aside, ahead and behind, and in the corners
#: of its reach, as shares of the reach; the rays' fan, its image and beam.
WHISPER_BUILDS = (
    whisper.Dishes(),
    whisper.Dishes(distance_m=10.0),
    whisper.Dishes(diameter_m=0.3, depth_m=0.01875, efficiency=0.1, distance_m=200.0),
    whisper.Dishes(diameter_m=4.0, depth_m=1.0, efficiency=1.0, distance_m=5.0),
    whisper.Dishes(diameter_m=2.0, depth_m=0.125, distance_m=100.0),
)
WHISPER_MOUTHS = ((0.0, 0.0), (0.0, 0.02), (0.0, -0.2), (0.3, 0.1), (-1.0, 0.0), (1.0, 1.0), (-1.0, -1.0), (0.0, 1.0))
WHISPER_HZ = (20.0, 100.0, 343.0, 500.0, 1000.0, 4000.0, 20000.0)
WHISPER_ACROSS = (-1.0, -0.5, 0.0, 0.3, 1.0)
#: The rays drawn from the mouth, and the fan the beam is read from.
WHISPER_FAN = 9
WHISPER_BEAM_FAN = 41
#: Rays by hand: from the focus back at the near dish, straight ahead to the
#: far one, straight up past both; parallel to the axis into the far dish.
WHISPER_RAYS = ((0.0, 0.0, 2.443460952792061), (0.0, 0.0, 0.0), (0.0, 0.0, 1.5707963267948966), (0.0, 0.48, 0.0))


def _whisper_cases(out: dict[str, Any]) -> None:
    out["whisper"] = {
        "constants": {
            name: getattr(whisper, name)
            for name in (
                "SOUND_M_S",
                "REFERENCE_M",
                "SOUNDS",
                "REACH",
                "IMAGE_RAYS",
                "MAX_REFLECTIONS",
                "TOUCH",
                "AIM_RINGS",
                "AIM_SPOKES",
                "PARALLEL",
                "AIM_FLOOR",
                "EAR_OFF_M",
                "AIR_C",
                "AIR_HUMIDITY",
                "AIR_KPA",
            )
        },
        # ISO 9613-1 on other days: cold and dry, cold and damp, hot, high up.
        "airs": [
            [hz, c, h, kpa, whisper.air_db_per_m(hz, c, h, kpa)]
            for hz in (50.0, 1000.0, 4000.0, 10000.0)
            for c, h, kpa in ((-20.0, 10.0, 101.325), (10.0, 100.0, 101.325), (50.0, 30.0, 101.325), (20.0, 50.0, 80.0))
        ],
        "hz": list(WHISPER_HZ),
        "across": list(WHISPER_ACROSS),
        "mouths": [list(m) for m in WHISPER_MOUTHS],
        "fan": WHISPER_FAN,
        "beam_fan": WHISPER_BEAM_FAN,
        "rays": [list(r) for r in WHISPER_RAYS],
        "opens": [[level, r, whisper.open_db(level, r)] for level in (30.0, 55.0) for r in (0.5, 1.0, 40.0)],
        "builds": [],
    }
    for d in WHISPER_BUILDS:
        reach = whisper.reach_m(d)
        r = whisper.radius_m(d)
        mouths = [whisper.Mouth(forward_m=a * reach, aside_m=b * reach) for a, b in WHISPER_MOUTHS]
        out["whisper"]["builds"].append(
            {
                "dishes": asdict(d),
                "focal_m": whisper.focal_m(d),
                "radius_m": r,
                "rim_x": whisper.rim_x(d),
                "reach_m": reach,
                "point_efficiency": whisper.point_efficiency(d),
                "near_x": [whisper.near_x(d, s * r) for s in WHISPER_ACROSS],
                "far_x": [whisper.far_x(d, s * r) for s in WHISPER_ACROSS],
                "by_hz": [
                    {
                        "wavelength_m": whisper.wavelength_m(hz),
                        "gain": whisper.gain(d, hz),
                        "rayleigh_m": whisper.rayleigh_m(d, hz),
                        "far_field_m": whisper.far_field_m(d, hz),
                        "beam_cap": whisper.beam_cap(d, hz),
                        "lift": whisper.lift(d, hz, whisper.Mouth()),
                        "air_db_per_m": whisper.air_db_per_m(hz),
                        "heard_gain": whisper.heard_gain(d, hz),
                        "real_lift": whisper.real_lift(d, hz, whisper.Mouth()),
                    }
                    for hz in WHISPER_HZ
                ],
                "traced": [asdict(whisper.trace(d, *ray)) for ray in WHISPER_RAYS if r > abs(ray[1])],
                "mouths": [
                    {
                        "mouth": asdict(m),
                        "aims": [whisper.aim(d, hz, m) for hz in WHISPER_HZ],
                        "lifts": [whisper.lift(d, hz, m) for hz in WHISPER_HZ],
                        "real_lifts": [whisper.real_lift(d, hz, m) for hz in WHISPER_HZ],
                        "figures": {name: asdict(whisper.figures(d, name, m)) for name in whisper.SOUNDS},
                        "fan_angles": whisper.fan_angles(d, m, WHISPER_FAN),
                        "fan": [asdict(ray) for ray in rays],
                        "image": None if image is None else asdict(image),
                        "beam": None if beam is None else asdict(beam),
                    }
                    for m in mouths
                    for rays in (whisper.fan(d, m, WHISPER_FAN),)
                    for image in (whisper.image(whisper.fan(d, m, whisper.IMAGE_RAYS)),)
                    for beam in (whisper.beam(whisper.fan(d, m, WHISPER_BEAM_FAN), d),)
                ],
            }
        )


#: The endless scale: the page's envelope; Wikipedia's two octaves and
#: Shepard's ten round C5; the lowest peak, narrow, and the highest, widest;
#: one whose peak is no note (its bottom off the octaves of C). Each at steps
#: down and up past a round, on a key, a hair either side of one, half-way and
#: at half a round; the envelope read below, on and above its ends.
SHEPARD_ENVELOPES = (
    shepard.Envelope(),
    shepard.Envelope(octaves=2),
    shepard.Envelope(octaves=10),
    shepard.Envelope(peak_hz=250.0, octaves=3),
    shepard.Envelope(peak_hz=1000.0, octaves=10),
    shepard.Envelope(peak_hz=700.0, octaves=7),
)
SHEPARD_STEPS = (-25.3, -12.0, -1.0, 0.0, 1e-9, 0.5, 1.0, 5.99, 6.0, 9.0, 11.0, 12 - 1e-9, 12.0, 13.7, 24.0, 37.25)
SHEPARD_HZ = (5.0, 16.35, 65.40639132514966, 100.0, 261.6, 523.25, 1000.0, 4186.0, 9000.0, 40000.0)
SHEPARD_KEYS_FROM = (-13, -1, 0, 5, 6, 11, 12, 25)
SHEPARD_NEAREST_FROM = (-14.5, -3.0, 0.0, 2.5, 7.4, 30.0)


def _shepard_cases(out: dict[str, Any]) -> None:
    out["shepard"] = {
        "constants": {
            name: getattr(shepard, name)
            for name in (
                "A4_HZ",
                "SEMITONES",
                "HALF_ROUND",
                "C0_HZ",
                "PEAK_HZ",
                "OCTAVES",
                "FEWEST_OCTAVES",
                "MOST_OCTAVES",
                "LOWEST_PEAK_HZ",
                "HIGHEST_PEAK_HZ",
            )
        },
        "steps": list(SHEPARD_STEPS),
        "hz": list(SHEPARD_HZ),
        "envelopes": [
            {
                "envelope": asdict(e),
                "bottom_hz": shepard.bottom_hz(e),
                "top_hz": shepard.top_hz(e),
                "wobble_cents": shepard.wobble_cents(e),
                "weights": [shepard.weight(e, hz) for hz in SHEPARD_HZ],
                "phases": [shepard.phase(e, s) for s in SHEPARD_STEPS],
                "partials": [[asdict(p) for p in shepard.partials(e, s)] for s in SHEPARD_STEPS],
                "loudness": [shepard.loudness(e, s) for s in SHEPARD_STEPS],
                "centres_hz": [shepard.centre_hz(e, s) for s in SHEPARD_STEPS],
                "figures": [asdict(shepard.figures(e, s)) for s in SHEPARD_STEPS],
            }
            for e in SHEPARD_ENVELOPES
        ],
        "notes": [shepard.note(s) for s in SHEPARD_STEPS],
        "keys_from": list(SHEPARD_KEYS_FROM),
        "directions": [[shepard.direction(a, b) for b in SHEPARD_KEYS_FROM] for a in SHEPARD_KEYS_FROM],
        "nearest_from": list(SHEPARD_NEAREST_FROM),
        "nearest": [[shepard.nearest_step(s, k) for k in range(shepard.SEMITONES)] for s in SHEPARD_NEAREST_FROM],
    }


#: The hot-air organ: Rijke's tube, the page's; in the coldest room and in the
#: warmest; the longest, widest tube and the shortest, narrowest; one with
#: hardly any losses, which sounds from its lower end, and one that loses so
#: much that it never sounds. Each at places from the lower end to the highest,
#: the quarter and the middle among them (as shares of its length), with the
#: grid cold, barely warm, near the page's onset, at its start and hottest; the
#: drawn swing grown from rest, from half and from full, died, and held.
RIJKE_TUBES = (
    rijke.Tube(),
    rijke.Tube(air_c=-30.0),
    rijke.Tube(air_c=50.0, losses_per_s=4.0),
    rijke.Tube(length_m=3.0, diameter_m=0.15, losses_per_s=2.0),
    rijke.Tube(length_m=0.5, diameter_m=0.01, losses_per_s=30.0),
    rijke.Tube(losses_per_s=1.0),
    rijke.Tube(losses_per_s=100.0),
)
RIJKE_PLACES = (0.0, 0.05, 0.2, 0.25, 0.5, 0.6, 0.75)
RIJKE_WARMINGS = (0.0, 20.0, 353.0, 500.0, 800.0)
RIJKE_SWELLS = (
    (0.0, 3.2, 0.016),
    (0.5, 10.0, 0.1),
    (1.0, 5.0, 1.0),
    (0.8, -32.8, 0.05),
    (0.002, -10.0, 5.0),
    (0.3, 0.0, 0.5),
)


def _rijke_cases(out: dict[str, Any]) -> None:
    out["rijke"] = {
        "constants": {
            name: getattr(rijke, name)
            for name in (
                "SOUND_0C_M_S",
                "KELVIN",
                "GAMMA",
                "GAS_J_KG_K",
                "HEAT_J_KG_K",
                "ATMOSPHERE_PA",
                "G",
                "DISCHARGE",
                "END",
                "LIGHTHILL",
                "WIRE_M",
                "KING",
                "LEAST_K",
                "MOST_K",
                "HIGHEST",
                "HUSH",
            )
        },
        "places": list(RIJKE_PLACES),
        "warmings": list(RIJKE_WARMINGS),
        "tubes": [
            {
                "tube": asdict(t),
                "tone_hz": rijke.tone_hz(t),
                "sound_m_s": rijke.sound_m_s(t.air_c),
                "end_m": rijke.end_m(t),
                "acoustic_m": rijke.acoustic_m(t),
                "at": [
                    {
                        "pressure": rijke.pressure_share(t, share * t.length_m),
                        "motion": rijke.motion_share(t, share * t.length_m),
                        "rayleigh": rijke.rayleigh(t, share * t.length_m),
                        "onset_k": rijke.onset_k(t, share * t.length_m),
                        "lag_rad": [rijke.lag_rad(t, share * t.length_m, w) if w > 0 else None for w in RIJKE_WARMINGS],
                        "figures": [asdict(rijke.figures(t, share * t.length_m, w)) for w in RIJKE_WARMINGS],
                    }
                    for share in RIJKE_PLACES
                ],
                "best_m": [rijke.best_m(t, w) if w > 0 else None for w in RIJKE_WARMINGS],
                "zone_m": [rijke.zone_m(t, w) for w in RIJKE_WARMINGS],
            }
            for t in RIJKE_TUBES
        ],
        "swells": [{"share": a, "growth": g, "dt": dt, "swell": rijke.swell(a, g, dt)} for a, g, dt in RIJKE_SWELLS],
    }


#: Square wheels: the page's square, the triangle that cuts into its bumps, the
#: pentagon and hexagon it offers, and wheels of other sizes and sides; each
#: on both roads at places either side of the start, a bump's top and its
#: valley exactly, a float's hair before a valley, and a corner on flat ground.
WHEELS_WHEELS = (
    wheels.Wheel(),
    wheels.Wheel(sides=3),
    wheels.Wheel(sides=5),
    wheels.Wheel(sides=6),
    wheels.Wheel(sides=7, inradius_m=0.37),
    wheels.Wheel(sides=12, inradius_m=0.05),
    wheels.Wheel(sides=4, inradius_m=1.3),
)
WHEELS_SHARES = (-2.5, -1.3, -0.5, -0.25, 0.0, 0.1, 0.25, 0.3312, 0.5, 0.75, 1.0, 1.5, 2.37, 3.5)


def _wheels_curve(values: Any) -> dict[str, Any]:
    """Every point of a short curve, compared at the curve's own scale: a
    corner's height on the ground or a turn at the start is naught give or
    take 10⁻¹⁷, which no two libms round alike."""
    kept = [float(v) for v in values]
    return {"length": len(kept), "at": list(range(len(kept))), "values": kept}


def _wheels_road(w: Any, road: str) -> dict[str, Any]:
    bump = wheels.bump_m(w, road)
    places = [share * bump for share in WHEELS_SHARES] + [math.nextafter(1.5 * bump, 0.0)]
    poses = [wheels.pose(w, road, x) for x in places]
    corners = [c for p in poses for c in wheels.corners(w, p)]
    return {
        "bump_m": bump,
        "places": places,
        "road": _wheels_curve(wheels.road_m(w, road, x) for x in places),
        "slope": _wheels_curve(wheels.road_slope(w, road, x) for x in places),
        "axle_m": _wheels_curve(p.axle_m for p in poses),
        "turn_rad": _wheels_curve(p.turn_rad for p in poses),
        "contact_x_m": _wheels_curve(p.contact_x_m for p in poses),
        "contact_m": _wheels_curve(p.contact_m for p in poses),
        "corner_x": _wheels_curve(c[0] for c in corners),
        "corner_y": _wheels_curve(c[1] for c in corners),
        "reach": _wheels_curve(wheels.reach_m(w, p.turn_rad) for p in poses),
        # The cut, not the clearance: where a side lies on the road the
        # clearance is naught give or take 10⁻¹⁷.
        "cut": _wheels_curve(wheels.cut_m(w, road, x) for x in places),
    }


def _wheels_cases(out: dict[str, Any]) -> None:
    out["wheels"] = {
        "wheels": [
            {
                "wheel": asdict(w),
                "side_m": wheels.side_m(w),
                "corner_m": wheels.corner_m(w),
                "half_bump_m": wheels.half_bump_m(w),
                "figures": asdict(wheels.figures(w)),
                "cut": asdict(wheels.deepest_cut(w)),
                "roads": {road: _wheels_road(w, road) for road in wheels.ROADS},
            }
            for w in WHEELS_WHEELS
        ],
        "constants": {
            name: getattr(wheels, name)
            for name in ("ROADS", "FEWEST_SIDES", "MOST_SIDES", "TOUCH", "CUT_SCAN", "CUT_STEPS")
        },
    }


#: Rollers of constant width: the page's four rollers, and three of other
#: widths; each laid in step, half a corner on and anyhow, pushed back and on
#: by shares of a turn's 2π·w, through a corner straight down and an arc's
#: middle on the ground; and their support, outline and figures.
ROLLERS_ROLLERS = (
    rollers.Roller(),
    rollers.Roller(shape="pentagon"),
    rollers.Roller(shape="circle"),
    rollers.Roller(shape="oval"),
    rollers.Roller(shape="triangle", width_m=0.1),
    rollers.Roller(shape="pentagon", width_m=0.05),
    rollers.Roller(shape="oval", width_m=1.3),
)
ROLLERS_STARTS = (0.0, math.pi / 5, math.pi / 3, 1.234, -2.0)
ROLLERS_SHARES = (-1.3, -0.5, -0.1, 0.0, 0.05, 1 / 12, 1 / 6, 0.25, 1 / 3, 0.5, 0.77, 1.0, 2.6)
ROLLERS_DIRECTIONS = (-7.0, -math.pi / 2, -0.3, 0.0, 0.3, math.pi / 6, math.pi / 2, 2.0, math.pi, 4.5, 12.5)


def _rollers_curve(values: Any) -> dict[str, Any]:
    """Every point of a short curve, compared at the curve's own scale: a
    contact straight under the centre, or the oval's slope at a half turn, is
    naught give or take 10⁻¹⁷, which no two libms round alike."""
    kept = [float(v) for v in values]
    return {"length": len(kept), "at": list(range(len(kept))), "values": kept}


def _rollers_start(r: Any, start: float) -> dict[str, Any]:
    full = 2 * math.pi * r.width_m
    pushes = [share * full for share in ROLLERS_SHARES]
    poses = [rollers.pose(r, push, start, 0.4) for push in pushes]
    drawn = [point for p in poses[::4] for point in rollers.placed(p, rollers.outline(r, 30))]
    return {
        "start": start,
        "pushes": pushes,
        "turn": _rollers_curve(rollers.turn_rad(r, start, push) for push in pushes),
        "turn_rad": _rollers_curve(p.turn_rad for p in poses),
        "centre_x_m": _rollers_curve(p.centre_x_m for p in poses),
        "centre_m": _rollers_curve(p.centre_m for p in poses),
        "contact_x_m": _rollers_curve(p.contact_x_m for p in poses),
        "top_x_m": _rollers_curve(p.top_x_m for p in poses),
        "board_m": _rollers_curve(p.board_m for p in poses),
        "drawn_x": _rollers_curve(x for x, _ in drawn),
        "drawn_y": _rollers_curve(y for _, y in drawn),
    }


def _rollers_cases(out: dict[str, Any]) -> None:
    out["rollers"] = {
        "rollers": [
            {
                "roller": asdict(r),
                "directions": list(ROLLERS_DIRECTIONS),
                "h": _rollers_curve(rollers.support(r, t)[0] for t in ROLLERS_DIRECTIONS),
                "slope": _rollers_curve(rollers.support(r, t)[1] for t in ROLLERS_DIRECTIONS),
                "width": _rollers_curve(rollers.width_m(r, t) for t in ROLLERS_DIRECTIONS),
                "rolled": _rollers_curve(rollers.rolled_m(r, t) for t in ROLLERS_DIRECTIONS),
                "outline_x": _rollers_curve(x for x, _ in rollers.outline(r, 40)),
                "outline_y": _rollers_curve(y for _, y in rollers.outline(r, 40)),
                "area_m2": rollers.area_m2(r),
                "figures": asdict(rollers.figures(r)),
                "starts": [_rollers_start(r, start) for start in ROLLERS_STARTS],
            }
            for r in ROLLERS_ROLLERS
        ],
        "constants": {name: getattr(rollers, name) for name in ("SHAPES", "CORNERS", "OVAL_SPREAD", "NEWTON_STEPS")},
    }


#: The hyperbolic slot: the page's rod, and four at the ends of what the page
#: offers and beyond (steep and thin, where the arc fits; flat and thick, where
#: it cuts deep; far out and slanted most); each turned behind the axle,
#: parallel to the pane, at its top edge, through it and past its bottom edge,
#: its axis read along it, its section, its room in both slots, the slot's
#: middle and edges, and points about the slot measured against both.
SLOT_RODS = (
    slot.Rod(),
    slot.Rod(distance_m=0.15, slant_deg=15.0, thickness_m=0.005),
    slot.Rod(distance_m=0.05, slant_deg=55.0, thickness_m=0.03),
    slot.Rod(distance_m=0.03, slant_deg=30.0, thickness_m=0.004),
    slot.Rod(distance_m=0.12, slant_deg=60.0, thickness_m=0.04),
)
SLOT_TURNS_DEG = (-200.0, -90.0, -70.0, -30.0, 0.0, 12.3, 45.0, 64.0, 89.99, 135.0, 400.0)
SLOT_ALONG_M = (-0.5, -0.1, 0.0, 0.07, 0.4)
SLOT_HEIGHTS_M = (-0.3, -0.25, -0.1, 0.0, 0.02, 0.25)
#: Points about the slot's middle, as shares of the slot's half-width across
#: the hyperbola's point at each height: on both sides and on it.
SLOT_ACROSS = (-1.0, -0.4, 0.0, 0.5, 1.0)


def _slot_curve(values: Any) -> dict[str, Any]:
    """Every point of a short curve, compared at the curve's own scale: a
    point on the axle's level, or across the pane at a quarter turn, is
    naught give or take 10⁻¹⁷, which no two libms round alike."""
    kept = [float(v) for v in values]
    return {"length": len(kept), "at": list(range(len(kept))), "values": kept}


def _slot_turn(r: Any, deg: float) -> dict[str, Any]:
    turn = math.radians(deg)
    s = slot.section(r, turn)
    points = [slot.axis_point(r, turn, along) for along in SLOT_ALONG_M]
    drawn = [] if s is None else slot.outline(s, 12)
    return {
        "turn_deg": deg,
        "axis_x": _slot_curve(p[0] for p in points),
        "axis_y": _slot_curve(p[1] for p in points),
        "axis_z": _slot_curve(p[2] for p in points),
        "crossing": slot.crossing(r, turn),
        "in_pane": slot.in_pane(r, turn),
        "section": None if s is None else asdict(s),
        "outline_x": _slot_curve(x for x, _ in drawn),
        "outline_z": _slot_curve(z for _, z in drawn),
        "room": {name: slot.room_m(r, name, turn) for name in slot.SLOTS},
    }


def _slot_about(r: Any) -> dict[str, Any]:
    """Points across the slot's middle at the pane's heights, each one's
    nearest point of the hyperbola and its distance from both middles, the
    distances a curve: a point on the arc is naught from it, give or take
    10⁻¹⁶."""
    width = slot.half_width_m(r)
    points = [(slot.radius_m(r, z) + share * width, z) for z in SLOT_HEIGHTS_M for share in SLOT_ACROSS]
    return {
        "x": [x for x, _ in points],
        "z": [z for _, z in points],
        "nearest": _slot_curve(slot.nearest(r, x, z) for x, z in points),
        "off": {name: _slot_curve(slot.off_middle_m(r, name, x, z) for x, z in points) for name in slot.SLOTS},
        "on_pane": [slot.on_pane(x, z) for x, z in points],
    }


def _slot_cases(out: dict[str, Any]) -> None:
    out["slot"] = {
        "rods": [
            {
                "rod": asdict(r),
                "half_width_m": slot.half_width_m(r),
                "semi_axis_m": slot.semi_axis_m(r),
                "bend_m": slot.bend_m(r),
                "through_rad": slot.through_rad(r),
                "arc": slot.arc(r),
                "radius": _slot_curve(slot.radius_m(r, z) for z in SLOT_HEIGHTS_M),
                "turns": [_slot_turn(r, deg) for deg in SLOT_TURNS_DEG],
                "about": _slot_about(r),
                "edges": {
                    name: {
                        side: {
                            "x": _slot_curve(x for x, _ in points),
                            "z": _slot_curve(z for _, z in points),
                        }
                        for side, points in zip(("inner", "outer"), slot.edges(r, name, 11), strict=True)
                    }
                    for name in slot.SLOTS
                },
                "figures": asdict(slot.figures(r)),
            }
            for r in SLOT_RODS
        ],
        "constants": {
            name: getattr(slot, name)
            for name in (
                "SLOTS",
                "PANE_HALF_HEIGHT_M",
                "PANE_INNER_M",
                "PANE_OUTER_M",
                "PLAY_M",
                "SECTION_POINTS",
                "NEWTON_STEPS",
                "TURN_SCAN",
                "TIGHT_STEPS",
                "EDGE_BEYOND_M",
            )
        },
    }


#: Brownian motion: seeds at both ends of the 32 bits and the exhibit's; droplets
#: the smallest and the largest in the coldest and the warmest water, the
#: exhibit's, and one between; runs from the exhibit's to one droplet of one step.
BROWNIAN_SEEDS = (0, 1, brownian.EXHIBIT_SEED, 2**31 - 1, 2**32 - 1)
BROWNIAN_BUILDS = (
    (brownian.EXHIBIT_RADIUS_UM, brownian.EXHIBIT_CELSIUS),
    (brownian.SMALLEST_UM, brownian.COLDEST_C),
    (brownian.SMALLEST_UM, brownian.WARMEST_C),
    (brownian.LARGEST_UM, brownian.COLDEST_C),
    (brownian.LARGEST_UM, brownian.WARMEST_C),
    (1.234, 55.5),
)
BROWNIAN_RUNS = (
    (brownian.DROPLETS, brownian.STEPS, brownian.EXHIBIT_SEED),
    (brownian.DRAWN, 60, 2**32 - 1),
    (3, 25, 0),
    (1, 1, 7),
)
#: The droplets whose ways are written, and the starts.
BROWNIAN_FIRST = 3
BROWNIAN_STARTS = 8


def _brownian_cases(out: dict[str, Any]) -> None:
    out["brownian"] = {
        "constants": {
            name: getattr(brownian, name)
            for name in (
                "BOLTZMANN_J_K",
                "CELSIUS_ZERO_K",
                "WATER_A_MPA_S",
                "WATER_B_K",
                "WATER_C_K",
                "EXHIBIT_RADIUS_UM",
                "EXHIBIT_CELSIUS",
                "SMALLEST_UM",
                "LARGEST_UM",
                "COLDEST_C",
                "WARMEST_C",
                "STEP_S",
                "STEPS",
                "DROPLETS",
                "DRAWN",
                "FIELD_UM",
                "EXHIBIT_SEED",
                "MOST_DROPLETS",
                "MOST_STEPS",
            )
        },
        "uniforms": [{"seed": seed, "draws": list(brownian.uniforms(seed, 64))} for seed in BROWNIAN_SEEDS],
        "normals": [{"seed": seed, "pairs": [list(p) for p in brownian.normals(seed, 32)]} for seed in BROWNIAN_SEEDS],
        "builds": [
            {
                "radius_um": radius,
                "celsius": celsius,
                "figures": asdict(brownian.figures(radius, celsius)),
                "spread_um": [brownian.spread_um(radius, celsius, t) for t in (0.0, 1.0, 4.0, 16.0)],
            }
            for radius, celsius in BROWNIAN_BUILDS
        ],
        "runs": [
            {
                "droplets": droplets,
                "steps": steps,
                "seed": seed,
                "starts": [list(s) for s in w.starts[:BROWNIAN_STARTS]],
                "xs": [thin(list(x)) for x in w.xs[:BROWNIAN_FIRST]],
                "ys": [thin(list(y)) for y in w.ys[:BROWNIAN_FIRST]],
                "squares": thin(list(brownian.squares(w))),
                "measured_um2": thin(list(brownian.measured_um2(brownian.EXHIBIT_RADIUS_UM, 20.0, w))),
            }
            for droplets, steps, seed in BROWNIAN_RUNS
            for w in (brownian.walk(droplets, steps, seed),)
        ],
    }


#: Decay with dice: seeds at both ends of the 32 bits and the exhibit's; every
#: die the page offers, the exhibit's with one, two and five faces out, the
#: smallest and the largest box; runs of the exhibit's box, the largest from
#: the last seed, one die, a slow d20 and a quick d4.
DECAY_SEEDS = (0, 1, decay.EXHIBIT_SEED, 2**31 - 1, 2**31, 2**32 - 1)
DECAY_BOXES = (
    (decay.EXHIBIT_DICE, decay.EXHIBIT_SIDES, decay.EXHIBIT_MARKED),
    (100, 6, 2),
    (100, 6, 5),
    (10, 4, 1),
    (decay.MOST_DICE, 4, 3),
    (100, 8, 1),
    (100, 10, 1),
    (100, 12, 1),
    (decay.MOST_DICE, 20, 1),
    (1, 20, 19),
)
DECAY_RUNS = (
    (decay.EXHIBIT_DICE, decay.EXHIBIT_SIDES, decay.EXHIBIT_MARKED, decay.EXHIBIT_SEED),
    (decay.MOST_DICE, 6, 1, 2**32 - 1),
    (1, 6, 1, 0),
    (300, 20, 1, 7),
    (50, 4, 3, 1),
)
#: The throws each box's curve is written for, the times its decay law is
#: read at, the dice whose every face is written and those whose stay is.
DECAY_THROWS = 40
DECAY_TIMES = (0.0, 0.5, 1.0, 3.8, 10.0, 25.25)
DECAY_FACES = 5
DECAY_LIFETIMES = 100


def _decay_cases(out: dict[str, Any]) -> None:
    out["decay"] = {
        "constants": {
            name: getattr(decay, name)
            for name in (
                "EXHIBIT_DICE",
                "EXHIBIT_SIDES",
                "EXHIBIT_MARKED",
                "EXHIBIT_SEED",
                "DICE",
                "MOST_DICE",
                "MOST_THROWS",
            )
        },
        "uniforms": [{"seed": seed, "draws": list(decay.uniforms(seed, 64))} for seed in DECAY_SEEDS],
        "boxes": [
            {
                "dice": dice,
                "sides": sides,
                "marked": marked,
                "figures": asdict(decay.figures(dice, sides, marked)),
                "curve": asdict(decay.curve(dice, p, DECAY_THROWS)),
                "expected": [decay.expected(dice, p, t) for t in DECAY_TIMES],
                "continuous": [decay.continuous(dice, p, t) for t in DECAY_TIMES],
            }
            for dice, sides, marked in DECAY_BOXES
            for p in (decay.chance(sides, marked),)
        ],
        "runs": [
            {
                "dice": dice,
                "sides": sides,
                "marked": marked,
                "seed": seed,
                "counts": list(run.counts),
                "lifetimes": list(run.lifetimes[:DECAY_LIFETIMES]),
                "faces": [list(f) for f in run.faces[:DECAY_FACES]],
            }
            for dice, sides, marked, seed in DECAY_RUNS
            for run in (decay.throw(dice, sides, marked, seed),)
        ],
    }


#: Efron's dice: every ordered pair of dice, one and two each; runs of games
#: from seeds at both ends of the 32 bits and the exhibit's, the exhibit's die
#: against its counter for the most games, every counter, a die across the
#: circle, one game; standard errors at the circle's, across's and the edges'
#: chances.
DICE_RUNS = (
    ("A", "D", efron.MOST_GAMES, efron.EXHIBIT_SEED),
    ("B", "A", efron.MOST_GAMES, 2**32 - 1),
    ("C", "B", 1, 0),
    ("D", "C", 100, 1),
    ("A", "C", 250, 2**31),
    ("D", "B", 37, 2**31 - 1),
)
DICE_ERRORS = ((2 / 3, 1), (2 / 3, 100), (2 / 3, 1000), (5 / 9, 37), (0.5, 7), (0.0, 3), (1.0, 3))


def _dice_cases(out: dict[str, Any]) -> None:
    out["dice"] = {
        "constants": {
            name: getattr(efron, name)
            for name in ("FACES", "NAMES", "SIDES", "MOST_DICE", "EXHIBIT_DIE", "EXHIBIT_SEED", "MOST_GAMES")
        },
        "odds": [
            {
                "first": a,
                "second": b,
                "dice": each,
                "odds": asdict(efron.odds(a, b, each)),
                "chance": efron.chance(a, b, each),
            }
            for each in range(1, efron.MOST_DICE + 1)
            for a in efron.NAMES
            for b in efron.NAMES
            if a != b
        ],
        "counters": {name: efron.counter(name) for name in efron.NAMES},
        "averages": {name: efron.average(name) for name in efron.NAMES},
        "errors": [{"p": p, "games": games, "error": efron.standard_error(p, games)} for p, games in DICE_ERRORS],
        "runs": [
            {"first": a, "second": b, "games": games, "seed": seed, "duel": asdict(efron.duel(a, b, games, seed))}
            for a, b, games, seed in DICE_RUNS
        ],
    }


#: The dice snake: two paths side by side for every die to the longest row, all
#: the starts to the page's longest, the exhibit's starts, three starts and one;
#: the card trick for every die; rows from seeds at both ends of the 32 bits
#: and the exhibit's, every die once, and a short row of twelve-sided dice
#: whose paths stay apart, with every start's path and where the paths meet;
#: runs of rows counted, the exhibit's ten thousand among them and one that
#: runs past 2³² − 1.
SNAKE_PAGE_MOST = 120
SNAKE_CURVES = (
    *(((1, 2), sides, snake.MOST_DICE) for sides in snake.DICE),
    *((tuple(range(1, sides + 1)), sides, SNAKE_PAGE_MOST) for sides in snake.DICE),
    (snake.EXHIBIT_STARTS, snake.EXHIBIT_SIDES, snake.EXHIBIT_DICE),
    ((2, 3, 4), 4, 12),
    ((3,), 8, 10),
)
SNAKE_ROWS = (
    (snake.EXHIBIT_DICE, snake.EXHIBIT_SIDES, snake.EXHIBIT_SEED),
    (12, 4, 0),
    (snake.MOST_DICE, 12, 2**32 - 1),
    (52, 10, 1),
    (100, 8, 2**31),
    (120, 6, 2**31 - 1),
    (12, 12, 5),
)
SNAKE_TALLIES = (
    (snake.EXHIBIT_DICE, snake.EXHIBIT_SIDES, (1, 2), snake.MOST_ROWS, snake.EXHIBIT_SEED),
    (snake.EXHIBIT_DICE, snake.EXHIBIT_SIDES, (1, 2, 3, 4, 5, 6), 1000, snake.EXHIBIT_SEED),
    (12, 12, tuple(range(1, 13)), 100, 2**32 - 50),
    (52, 10, (1, 10), 500, 7),
    (snake.MOST_DICE, 4, (1, 2, 3), 20, 0),
)


def _snake_cases(out: dict[str, Any]) -> None:
    def meetings(faces: tuple[int, ...], sides: int) -> list[dict[str, Any]]:
        sets = ((1, 2), (1, sides), tuple(range(1, sides + 1)))
        return [{"starts": list(s), "die": snake.meeting(faces, s)} for s in sets]

    out["snake"] = {
        "constants": {
            name: getattr(snake, name)
            for name in (
                "DICE",
                "MOST_DICE",
                "MOST_ROWS",
                "FADE_AT",
                "EXHIBIT_DICE",
                "EXHIBIT_SIDES",
                "EXHIBIT_STARTS",
                "EXHIBIT_SEED",
            )
        },
        "dice": [
            {
                "sides": sides,
                "mean_step": snake.mean_step(sides),
                "landing": [{"die": die, "chance": snake.landing(die, sides)} for die in (1, 2, 7, 60, 200)],
                "fade": snake.fade(sides),
                "magician": list(snake.magician_misses(sides, SNAKE_PAGE_MOST)),
            }
            for sides in snake.DICE
        ],
        "curves": [
            {
                "starts": list(starts),
                "sides": sides,
                "most": most,
                "apart": list(snake.apart_curve(starts, sides, most)),
            }
            for starts, sides, most in SNAKE_CURVES
        ],
        "rows": [
            {
                "dice": dice,
                "sides": sides,
                "seed": seed,
                "faces": list(faces),
                "paths": [list(snake.path(faces, start)) for start in range(1, sides + 1)],
                "meetings": meetings(faces, sides),
            }
            for dice, sides, seed in SNAKE_ROWS
            for faces in (snake.throw(dice, sides, seed),)
        ],
        "tallies": [
            {
                "dice": dice,
                "sides": sides,
                "starts": list(starts),
                "rows": rows,
                "seed": seed,
                "met": snake.tally(dice, sides, starts, rows, seed),
            }
            for dice, sides, starts, rows, seed in SNAKE_TALLIES
        ],
    }


#: The falling slinky: the page's slinky A; Cross and Wheatland's plastic
#: slinky B, which takes no pull to open (every turn apart, ξ₁ = 1); and the
#: sliders' heavy, soft corner, the longest slinky the page hangs.
SLINKY_BUILDS = (
    slinky.Slinky(),
    slinky.Slinky(mass_kg=0.0487, stiffness_n_m=0.22, closed_m=0.066, pretension_n=0.0),
    slinky.Slinky(mass_kg=0.3, stiffness_n_m=0.5),
)
#: Each run lasts this many collapse times: past the collapse, all falling.
SLINKY_RUN_COLLAPSES = 1.25


def _slinky_cases(out: dict[str, Any]) -> None:
    out["slinky"] = {
        "constants": {
            name: getattr(slinky, name)
            for name in (
                "TURNS",
                "PIECES",
                "CONTACT_RATIO",
                "CONTACT_DAMPING",
                "STEPS_PER_CONTACT",
                "MOVED_M",
                "SAMPLE_STEPS",
                "MAX_COLLAPSES",
                "LEAST_OPEN",
            )
        },
        "run_collapses": SLINKY_RUN_COLLAPSES,
        "builds": [
            {
                "s": asdict(s),
                "open_share": slinky.open_share(s),
                "hanging_length_m": slinky.hanging_length_m(s),
                "hanging_centre_m": slinky.hanging_centre_m(s),
                "collapse_s": slinky.collapse_s(s),
                "masses_kg": thin(slinky.masses_kg(s)),
                "contact": list(slinky.contact(s)),
                "step_s": slinky.step_s(s),
                "hanging": thin(slinky.hanging(s)),
                "centre_m": slinky.centre_m(s, slinky.hanging(s)),
                "bottom_leaves_s": slinky.bottom_leaves_s(s),
                "run": thin(asdict(slinky.run(s, SLINKY_RUN_COLLAPSES * slinky.collapse_s(s)))),
            }
            for s in SLINKY_BUILDS
        ],
    }


#: Newton's cannon: the page's shot, a ball let fall, the circle from the
#: page's mountain and the one from the ground (which skims it, the ground's
#: millimetre of slack), a shot just fast enough not to land, the energy
#: check's ellipse, one past the picture that would come back, one that
#: escapes, and the highest mountain.
ORBIT_SHOTS = (
    newton_cannon.Cannon(),
    newton_cannon.Cannon(speed_m_s=0.0),
    newton_cannon.Cannon(speed_m_s=newton_cannon.circular_speed_m_s(200e3)),
    newton_cannon.Cannon(height_m=0.0, speed_m_s=newton_cannon.circular_speed_m_s(0.0)),
    newton_cannon.Cannon(speed_m_s=7740.0),
    newton_cannon.Cannon(speed_m_s=10_000.0),
    newton_cannon.Cannon(speed_m_s=10_800.0),
    newton_cannon.Cannon(speed_m_s=11_100.0),
    newton_cannon.Cannon(height_m=2_000e3, speed_m_s=3_000.0),
)
#: Each shot's run: past the ellipse's first lap, 25 439 s.
ORBIT_RUN_S = 27_000.0
#: Where the closed forms are written: the ground, the page's mountain, the highest.
ORBIT_HEIGHTS_M = (0.0, 200e3, 2_000e3)


def _orbit_cases(out: dict[str, Any]) -> None:
    out["orbit"] = {
        "constants": {
            name: getattr(newton_cannon, name)
            for name in (
                "GM_M3_S2",
                "EARTH_RADIUS_M",
                "STEP_S",
                "SAMPLE_EVERY",
                "MAX_S",
                "FAR_M",
                "MAX_HEIGHT_M",
                "MAX_SPEED_M_S",
                "GROUND_SLACK_M",
                "LANDING_HALVINGS",
            )
        },
        "run_s": ORBIT_RUN_S,
        "heights": [
            {
                "height_m": h,
                "circular_m_s": newton_cannon.circular_speed_m_s(h),
                "escape_m_s": newton_cannon.escape_speed_m_s(h),
                "period_s": newton_cannon.circular_period_s(h),
                "grazing_m_s": newton_cannon.grazing_speed_m_s(h),
            }
            for h in ORBIT_HEIGHTS_M
        ],
        "shots": [
            {
                "c": asdict(c),
                "far_side_m": newton_cannon.far_side_m(c),
                "period_s": newton_cannon.period_s(c),
                "energy": newton_cannon.energy_per_kg(newton_cannon.start(c)),
                "angular": newton_cannon.angular_momentum_per_kg(newton_cannon.start(c)),
                "run": thin(asdict(newton_cannon.run(c, ORBIT_RUN_S))),
            }
            for c in ORBIT_SHOTS
        ],
    }


#: The pulsing reaction: the page's beaker; just inside the upper edge, turning
#: away; nearer still, not yet flashing in the page's run; past either edge,
#: resting red and blue; a faster organic step (a larger ε); and the organic
#: step a millionth as fast, the check's limit, which is never run.
REACTION_BUILDS = (
    reaction.Reaction(),
    reaction.Reaction(f=2.3),
    reaction.Reaction(f=2.39),
    reaction.Reaction(f=3.0),
    reaction.Reaction(f=0.3),
    reaction.Reaction(f=1.5, kc=3.0),
    reaction.Reaction(kc=1e-6),
)
#: The page's run, in τ (``SHOWN_TAU`` on the page).
REACTION_RUN_TAU = 30.0
#: Steps from states across the cycle, at the page's step and two others.
REACTION_STEPS = ((0.9, 0.3), (1e-4, 0.25), (0.012, 0.012), (1.0, 1.0), (2e-4, 5e-4))
#: A small layer: tapped in the middle, run, wiped beside it, run on.
REACTION_LAYER = {"cells": 16, "poke": (8.0, 8.0), "wipe": (8.0, 4.5), "steps": 25}


def _reaction_cases(out: dict[str, Any]) -> None:
    layer = reaction.Layer(cells=REACTION_LAYER["cells"])
    state = reaction.layer_start(layer)
    reaction.layer_poke(layer, state, *REACTION_LAYER["poke"])
    for _ in range(REACTION_LAYER["steps"]):
        reaction.layer_step(layer, state)
    poked = {"x": thin(list(state.x)), "z": thin(list(state.z))}
    reaction.layer_wipe(layer, state, *REACTION_LAYER["wipe"])
    for _ in range(REACTION_LAYER["steps"]):
        reaction.layer_step(layer, state)
    eps = reaction.epsilon(reaction.Reaction())
    out["reaction"] = {
        "constants": {
            name: getattr(reaction, name)
            for name in (
                "K1",
                "K2",
                "K3",
                "K4",
                "BROMATE_M",
                "MALONIC_M",
                "Q",
                "STEP_TAU",
                "SAMPLE_TAU",
                "NUDGE",
                "FLASH_X",
                "MAX_TAU",
                "F_LEAST",
                "F_MOST",
                "LAYER_EPSILON",
                "LAYER_Q",
                "LAYER_F",
                "LAYER_CELLS",
                "LAYER_CELL",
                "LAYER_STEP",
                "POKE_RADIUS",
                "POKE_X",
                "WIPE_RADIUS",
            )
        },
        "run_tau": REACTION_RUN_TAU,
        "builds": [
            {
                "r": asdict(r),
                "epsilon": reaction.epsilon(r),
                "tau_s": reaction.tau_s(r),
                "steady": reaction.steady_x(r.f, reaction.Q),
                "jacobian": list(reaction.jacobian(r.f, reaction.epsilon(r), reaction.Q)),
                "eigenvalues": [list(e) for e in reaction.eigenvalues(r.f, reaction.epsilon(r), reaction.Q)],
                "growth": reaction.growth(r),
                "onset": list(reaction.onset(r) or []),
                "run": None if r.kc < 0.01 else thin(asdict(reaction.run(r, REACTION_RUN_TAU))),
                "period_tau": None if r.kc < 0.01 else reaction.period_tau(reaction.run(r, REACTION_RUN_TAU)),
                "behaviour": None if r.kc < 0.01 else reaction.behaviour(r, reaction.run(r, REACTION_RUN_TAU)),
            }
            for r in REACTION_BUILDS
        ],
        "steps": [
            {"x0": x0, "z0": z0, "h": h, "step": list(reaction.implicit_step(1.0, eps, reaction.Q, x0, z0, h))}
            for x0, z0 in REACTION_STEPS
            for h in (1e-5, reaction.STEP_TAU, 1e-3)
        ],
        "shares": [[f, z, reaction.blue_share(f, z)] for f, z in ((1.0, 0.125), (1.0, 0.3), (3.0, 1e-4), (0.3, 0.7))],
        "layer": {
            **REACTION_LAYER,
            "inside": thin([int(c) for c in state.inside]),
            "poked": poked,
            "wiped": {"x": thin(list(state.x)), "z": thin(list(state.z))},
            "t": state.t,
        },
    }


#: The jumping ring: the exhibit's coil; the mains turned down to 120 V, where
#: the copper ring floats 4 cm up; a looser, shorter field at 60 Hz; and 20 V,
#: where only the cooled ring lifts itself, by 3 mm.
RING_COILS = (
    jumping_ring.Coil(),
    jumping_ring.Coil(voltage_v=120.0),
    jumping_ring.Coil(frequency_hz=60.0, coupling=0.3, reach_m=0.02),
    jumping_ring.Coil(voltage_v=20.0),
)
#: Where the held ring's phasors are written: on the coil, at the float
#: heights' scale, and far up.
RING_HEIGHTS_M = (0.0, 0.03, 0.08, 0.2)
#: A press's run: past the copper ring's landing, short of the aluminium's.
RING_PRESS_S = 0.8
#: A held switch's run: the voltage turned up and the ring floating a while.
RING_HOLD_S = 3.0


def _ring_run(run: Any) -> dict[str, Any]:
    """A run without its unaccounted energy: the mains' 65 J less everything
    else, a few µJ, where a last bit of a `sin` in the browser is a part in
    10⁸ (`simulate.test.ts` closes the port's own account instead)."""
    written = asdict(run)
    del written["energy"]["unaccounted_j"]
    return thin(written)


def _ring_cases(out: dict[str, Any]) -> None:
    jr = jumping_ring
    out["ring"] = {
        "constants": {
            name: getattr(jr, name)
            for name in (
                "G",
                "MU0",
                "MATERIALS",
                "ON_CORE",
                "RUB",
                "RESISTANCE_FADE_M_S",
                "STEP_S",
                "SAMPLE_EVERY",
                "PRESS_S",
                "RAMP_S",
                "SWITCH_PHASE_DEG",
                "MAX_DURATION_S",
                "FLOAT_TOLERANCE_M",
            )
        },
        "heights_m": list(RING_HEIGHTS_M),
        "press_s": RING_PRESS_S,
        "hold_s": RING_HOLD_S,
        "builds": [
            {
                "coil": asdict(c),
                "rings": [
                    {
                        "ring": asdict(r),
                        "resistance_ohm": jr.resistance_ohm(r),
                        "mass_kg": jr.mass_kg(r),
                        "self_inductance_h": jr.self_inductance_h(r),
                        "lag_deg": jr.lag_deg(c, r),
                        "mutual_h": [jr.mutual_h(c, r, z) for z in RING_HEIGHTS_M],
                        "steady": [asdict(jr.steady(c, r, z)) for z in RING_HEIGHTS_M],
                        "figures": asdict(jr.figures(c, r)),
                        "press": _ring_run(jr.run(c, r, RING_PRESS_S)),
                    }
                    for r in jr.EXHIBIT_RINGS
                ],
            }
            for c in RING_COILS
        ],
        # The page's held switch, and a press closed as the voltage passes zero.
        "hold": _ring_run(jr.run(jr.Coil(), jr.Ring(), RING_HOLD_S, press_s=None, ramp_s=jr.RAMP_S)),
        "surge": {
            "phase_deg": 0.0,
            "launch_height_m": jr.launch_height_m(jr.Coil(), jr.Ring(), 0.0),
            "run": _ring_run(jr.run(jr.Coil(), jr.Ring(cold=True), RING_PRESS_S, phase_deg=0.0)),
        },
    }


#: The bent electron beam: the page's tube, its circle back into the gun; the
#: coils off, a straight beam; 300 V at 1 A, whose circle meets the glass; the
#: gun turned 1° (a helix too tight to pass the gun), 10° (a helix to the
#: glass) and 90° (along the field); 10 V at the coils' 3 A, a circle under a
#: centimetre; a smaller tube between other coils. Voltages across the
#: engine's range; points on the coils' axis either side of the middle, in it,
#: at a coil's plane and beyond the coils.
BEAM_TUBES = (
    beam.Tube(),
    beam.Tube(current_a=0.0),
    beam.Tube(voltage_v=300.0, current_a=1.0),
    beam.Tube(tilt_deg=1.0),
    beam.Tube(tilt_deg=10.0),
    beam.Tube(tilt_deg=90.0),
    beam.Tube(voltage_v=10.0, current_a=3.0),
    beam.Tube(voltage_v=150.0, current_a=0.8, turns=320, coil_radius_m=0.1, bulb_radius_m=0.05, gun_drop_m=0.02),
)
BEAM_VOLTS = (10.0, 100.0, 150.0, 200.0, 250.0, 300.0, 1000.0)
BEAM_AXIS_M = (-0.2, -0.075, -0.03, 0.0, 0.0015, 0.06, 0.2)
#: The magnet as the page holds it, north and south to the glass, with the
#: coils off and on; 30 cm off the glass; 2 mm off it on the bulb's other side,
#: the gun turned; and one far stronger than the page's, which catches the beam
#: until the most steps.
BEAM_MAGNETS = (
    (beam.Tube(current_a=0.0), beam.Magnet()),
    (beam.Tube(current_a=0.0), beam.Magnet(north_in=False)),
    (beam.Tube(), beam.Magnet()),
    (beam.Tube(), beam.Magnet(north_in=False)),
    (beam.Tube(current_a=0.0), beam.Magnet(gap_m=0.3)),
    (beam.Tube(tilt_deg=3.0), beam.Magnet(x_m=-0.03, y_m=0.02, gap_m=0.002)),
    (beam.Tube(voltage_v=100.0), beam.Magnet(x_m=0.05, y_m=-0.05, gap_m=0.002, moment_a_m2=50.0)),
)
#: Where the magnets' fields are read: the gun's hole, under the page's magnet,
#: the bulb's middle, a point off the beam's plane.
BEAM_POINTS = ((0.0, -0.05, 0.0), (0.02, -0.05, 0.0), (0.0, 0.0, 0.0), (-0.03, 0.04, 0.05))
#: Circles at a voltage and a field: the page's, the slider's ends, a weak field.
BEAM_CIRCLES = ((200.0, 0.0011689291710908403), (100.0, 0.0019482), (300.0, 0.0003896), (1000.0, 1e-5))


def _beam_cases(out: dict[str, Any]) -> None:
    out["beam"] = {
        "constants": {
            name: getattr(beam, name)
            for name in (
                "ELEMENTARY_CHARGE_C",
                "ELECTRON_MASS_KG",
                "MU0",
                "LIGHT_M_S",
                "CHARGE_TO_MASS",
                "STEPS_PER_TURN",
                "STEP_M",
                "MOST_STEPS",
                "GUN_RADIUS_M",
                "GUN_LENGTH_M",
                "LEAVE_M",
                "ENDS",
            )
        },
        "volts": list(BEAM_VOLTS),
        "speeds_m_s": [beam.speed_m_s(u) for u in BEAM_VOLTS],
        "light_shares": [beam.light_share(u) for u in BEAM_VOLTS],
        "relativistic": [beam.relativistic_excess(u) for u in BEAM_VOLTS],
        "circles": [
            {"voltage_v": u, "field_t": b, "radius_m": beam.radius_m(u, b), "period_s": beam.period_s(b)}
            for u, b in BEAM_CIRCLES
        ],
        "axis_m": list(BEAM_AXIS_M),
        "tubes": [
            {
                "tube": asdict(t),
                "axis_t": [beam.axis_field_t(t, x) for x in BEAM_AXIS_M],
                "figures": asdict(beam.figures(t)),
                "gun": [list(p) for p in beam.gun(t)],
                "trace": thin(asdict(beam.trace(t))),
            }
            for t in BEAM_TUBES
        ],
        "points": [list(p) for p in BEAM_POINTS],
        "magnets": [
            {
                "tube": asdict(t),
                "magnet": asdict(m),
                "poles": asdict(beam.poles(t, m)),
                "fields_t": [list(beam.magnet_field_t(beam.poles(t, m), *p)) for p in BEAM_POINTS],
                "trace": thin(asdict(beam.trace(t, m))),
            }
            for t, m in BEAM_MAGNETS
        ],
    }


#: Current from the Earth's field: the page's coil and meter; a small coil on a
#: quick, lightly damped needle with no resistance of its own; a large coil on
#: a slow, overdamped one.
INDUCTOR_BUILDS = (
    (inductor.Coil(), inductor.Meter()),
    (
        inductor.Coil(turns=50, diameter_m=0.3, wire_diameter_m=0.0005),
        inductor.Meter(resistance_ohm=0.0, full_scale_a=0.01, period_s=0.2, damping=0.3),
    ),
    (inductor.Coil(turns=1000, diameter_m=2.0), inductor.Meter(period_s=3.0, damping=1.5)),
)
#: Three presets, an axle pointing up and back, one past south. Not the axle
#: along the field: the part it cuts is the rounding's, 10⁻²¹ T, which the
#: browser rounds otherwise; it is held below 10⁻¹⁹ T on both sides instead.
INDUCTOR_AXLES = (
    *(inductor.preset(name) for name in inductor.AXLES[:3]),
    inductor.Axle(azimuth_deg=-133.0, dip_deg=-21.0),
    inductor.Axle(azimuth_deg=200.0, dip_deg=45.0),
)
#: The crank still, slow, at the needle's rate, the slider's end, the most.
INDUCTOR_SPEEDS = (0.0, 0.5, 1.0, 2.0, 4.0, 20.0)
INDUCTOR_ANGLES = (0.0, 0.7, 2.0, -1.3, 10.0)
#: Single frames as a hand gives them: a page's frame, a turn back, an uneven
#: one, the crank held, no time, a frame of exactly two steps.
INDUCTOR_STEPS = (
    ((0.0, 0.0), 0.0, 0.1, 1 / 60),
    ((0.3, -1.0), 1.0, 2.0, 0.05),
    ((0.1, 0.2), 5.0, 4.0, 0.0123),
    ((0.5, 0.0), 1.0, 1.0, 0.1),
    ((0.2, 0.4), 0.0, 3.0, 0.0),
    ((-0.4, 2.0), -2.0, -1.5, 0.002),
)
#: Steady turns: the page's start on its east–west axle, backwards upright, a
#: quick needle at four turns a second, the slow one at its own rate.
INDUCTOR_RUNS = (
    (0, inductor.preset("east_west"), 1.0, 3.0, False),
    (0, inductor.preset("vertical"), 2.5, 2.0, True),
    (1, inductor.Axle(azimuth_deg=-133.0, dip_deg=-21.0), 4.0, 1.0, False),
    (2, inductor.preset("north_south"), 1 / 3, 6.0, False),
)


def _inductor_cases(out: dict[str, Any]) -> None:
    out["inductor"] = {
        "constants": {
            name: getattr(inductor, name)
            for name in (
                "FIELD_NORTH_T",
                "FIELD_EAST_T",
                "FIELD_DOWN_T",
                "MU0",
                "COPPER_OHM_M",
                "STEP_S",
                "FRAME_S",
                "MOST_TURNS_PER_S",
                "MAX_DURATION_S",
                "START_TURNS_PER_S",
                "AXLES",
            )
        },
        "field": {
            "total_t": inductor.total_t(),
            "horizontal_t": inductor.horizontal_t(),
            "inclination_deg": inductor.inclination_deg(),
            "declination_deg": inductor.declination_deg(),
        },
        "presets": {name: asdict(inductor.preset(name)) for name in inductor.AXLES},
        "along_field": {
            "along_t": inductor.parts_t(inductor.preset("field"))[0],
            "across_t": inductor.across_t(inductor.preset("field")),
        },
        "speeds": list(INDUCTOR_SPEEDS),
        "angles": list(INDUCTOR_ANGLES),
        "axles": [
            {
                "axle": asdict(a),
                "frame": [list(v) for v in inductor.frame(a)],
                "parts_t": list(inductor.parts_t(a)),
                "across_t": inductor.across_t(a),
            }
            for a in INDUCTOR_AXLES
        ],
        "builds": [
            {
                "coil": asdict(c),
                "meter": asdict(m),
                "area_m2": inductor.area_m2(c),
                "coil_resistance_ohm": inductor.coil_resistance_ohm(c),
                "resistance_ohm": inductor.resistance_ohm(c, m),
                "inductance_h": inductor.inductance_h(c),
                "responses": [list(inductor.response(m, f)) for f in INDUCTOR_SPEEDS],
                "voltages_v": [
                    [inductor.voltage_v(c, a, theta, 2 * math.pi * 1.5) for theta in INDUCTOR_ANGLES]
                    for a in INDUCTOR_AXLES
                ],
                "currents_a": [
                    [inductor.current_a(c, m, a, theta, -3.0) for theta in INDUCTOR_ANGLES] for a in INDUCTOR_AXLES
                ],
                "figures": [[asdict(inductor.figures(c, m, a, f)) for f in INDUCTOR_SPEEDS] for a in INDUCTOR_AXLES],
                "steps": [
                    {
                        "axle": asdict(a),
                        "needle": list(needle),
                        "theta_from": start,
                        "theta_to": end,
                        "dt_s": dt,
                        "after": list(inductor.step(c, m, a, needle, start, end, dt)),
                    }
                    for a in INDUCTOR_AXLES[1:3]
                    for needle, start, end, dt in INDUCTOR_STEPS
                ],
            }
            for c, m in INDUCTOR_BUILDS
        ],
        "runs": [
            {
                "build": b,
                "axle": asdict(a),
                "turns_per_s": f,
                "duration_s": d,
                "backwards": back,
                "run": thin(asdict(inductor.run(*INDUCTOR_BUILDS[b], a, f, d, backwards=back))),
            }
            for b, a, f, d, back in INDUCTOR_RUNS
        ],
    }


#: The lasso chain: the page's loop; the same without gravity or drag, whose
#: shape stands as it starts; and the sliders' slow, heavy, most dragged
#: corner. Each run 0.25 s, tapped at the button's point after 0.05 s and
#: thrown after 0.15 s; and the page's loop thrown at once and flown till it
#: lands.
LASSO_BUILDS = (
    lasso.Lasso(),
    lasso.Lasso(gravity_m_s2=0.0, drag_per_s=0.0),
    lasso.Lasso(speed_m_s=2.0, density_kg_m=0.5, drag_per_s=0.5),
)
LASSO_RUN = {"duration_s": 0.25, "tap_s": 0.05, "throw_s": 0.15}
LASSO_FLIGHT = {"duration_s": 1.2, "tap_s": None, "throw_s": 0.0}
#: Heights above the hanging loop's bottom where a kink's drift is asked, m.
LASSO_HEIGHTS = (0.0, 0.3, 0.6)


def _lasso_cases(out: dict[str, Any]) -> None:
    def build(b: Any) -> dict[str, Any]:
        x, u = lasso.start(b)
        tapped = lasso.tap(x, u, lasso.TAP_X_M, lasso.TAP_Y_M)
        return {
            "lasso": asdict(b),
            "pull_n": lasso.pull_n(b),
            "wave_speed_m_s": lasso.wave_speed_m_s(lasso.pull_n(b), b.density_kg_m),
            "spacing_m": lasso.spacing_m(b),
            "link_n_m": lasso.link_n_m(b),
            "hanging": asdict(lasso.hanging(lasso.spacing_m(b) * lasso.BEADS)),
            "drift_m_s": [lasso.drift_m_s(b, h) for h in LASSO_HEIGHTS],
            "start": {"x": thin(x), "u": thin(u)},
            "on_wheel": thin(lasso.accelerations(b, True)(x, u)),
            "flying": thin(lasso.accelerations(b, False)(x, u)),
            "bottom_n": lasso.bottom_n(b, x),
            "nearest": list(lasso.nearest(x, lasso.TAP_X_M, lasso.TAP_Y_M)),
            "tapped": thin(tapped),
            "thrown": thin(lasso.throw(u)),
            "centre_m": list(lasso.centre_m(x)),
            "run": thin(asdict(lasso.run(b, **LASSO_RUN))),
        }

    out["lasso"] = {
        "constants": {
            name: getattr(lasso, name)
            for name in (
                "BEADS",
                "LENGTH_M",
                "WHEEL_M",
                "AXLE_M",
                "MAX_SPEED_M_S",
                "STRETCH",
                "LINK_DAMPING",
                "RIM_DAMPING",
                "TEETH_M",
                "GRIP_PER_S",
                "STEP_S",
                "TAP_M_S",
                "TAP_REACH",
                "TAP_NEAR_M",
                "TAP_X_M",
                "TAP_Y_M",
                "THROW_X_M_S",
                "THROW_Y_M_S",
            )
        },
        "heights_m": list(LASSO_HEIGHTS),
        "run": LASSO_RUN,
        "builds": [build(b) for b in LASSO_BUILDS],
        "flight": {**LASSO_FLIGHT, "run": thin(asdict(lasso.run(LASSO_BUILDS[0], **LASSO_FLIGHT)))},
    }


#: The water rocket: the page's bottle, half full; empty, the air pulse alone;
#: four fifths full, the air spent before the water is out; a heavy bottle on
#: a narrow neck that never lifts; a light one that lifts once enough water is
#: out; Fischer et al.'s rocket (moist air's n = 1.35, C_d = 1); an isothermal
#: one at 8 bar without drag. Each launched with the air pulse and without;
#: the page's bottle's best fill, and its height at every tenth of the bottle.
ROCKETS = (
    water_rocket.Rocket(),
    water_rocket.Rocket(fill=0.0),
    water_rocket.Rocket(fill=0.8),
    water_rocket.Rocket(fill=0.9, nozzle_m=0.005, gauge_pa=5e4),
    water_rocket.Rocket(fill=0.1, nozzle_m=0.004, dry_kg=0.02, gauge_pa=5e4),
    water_rocket.Rocket(
        volume_m3=0.001, fill=0.35, gauge_pa=2e5, nozzle_m=0.009, dry_kg=0.125, diameter_m=0.08, drag=1.0, exponent=1.35
    ),
    water_rocket.Rocket(fill=0.3, gauge_pa=8e5, dry_kg=0.05, drag=0.0, exponent=1.0),
)
ROCKET_FILLS = tuple(k / 10 for k in range(10))


def _rocket_cases(out: dict[str, Any]) -> None:
    wr = water_rocket
    page = wr.Rocket()
    out["rocket"] = {
        "constants": {
            name: getattr(wr, name)
            for name in (
                "G",
                "AIR_PA",
                "WATER_KG_M3",
                "AIR_KG_M3",
                "GAMMA",
                "AIR_J_KG_K",
                "ROOM_K",
                "STEP_S",
                "COAST_STEP_S",
                "CUT_HALVINGS",
                "SAMPLES_PER_S",
                "MAX_DURATION_S",
                "MOST_FILL",
                "BEST_GRID",
                "BEST_WIDTH",
                "CHOKED_RATIO",
            )
        },
        "rockets": [
            {
                "rocket": asdict(b),
                "figures": asdict(wr.figures(b)),
                "most_fill": wr.most_fill(b),
                "apogee_m": [wr.apogee_m(b), wr.apogee_m(b, pulse=False)],
                "run": thin(asdict(wr.run(b))),
                "bare": thin(asdict(wr.run(b, pulse=False))),
            }
            for b in ROCKETS
        ],
        "fills": list(ROCKET_FILLS),
        # The page's bottle at each fill.
        "heights": [
            [wr.apogee_m(wr.Rocket(fill=f)), wr.apogee_m(wr.Rocket(fill=f), pulse=False)] for f in ROCKET_FILLS
        ],
        "best": list(wr.best_fill(page)),
    }


#: The oloid: the page's oloid and two-circle roller, and one of each at
#: another radius; each set down at the start, at quarters' ends and middles
#: (and a float's hair either side of one), in every quarter and at the end of
#: the round, with its segments there, its arcs and its figures; and a round
#: of a coarse track, every node.
OLOID_BODIES = (
    oloid.Body(),
    oloid.Body(shape="two_circle"),
    oloid.Body(radius_m=0.05),
    oloid.Body(shape="two_circle", radius_m=0.15),
)
OLOID_PROGRESS = (
    0.0,
    0.3,
    math.pi / 2,
    math.nextafter(math.pi, 0.0),
    math.pi,
    4.2,
    1.5 * math.pi,
    7.0,
    2 * math.pi,
    8.3,
    3 * math.pi,
    11.0,
    3.75 * math.pi,
    4 * math.pi,
)
#: The coarse track's steps per half quarter.
OLOID_COARSE = 3


def _oloid_curve(values: Any) -> dict[str, Any]:
    """Every point of a short curve, compared at the curve's own scale: a
    segment's end at the floor or a normal's part along an axis is naught
    give or take 10⁻¹⁷, which no two libms round alike."""
    kept = [float(v) for v in values]
    return {"length": len(kept), "at": list(range(len(kept))), "values": kept}


def _oloid_body(b: Any) -> dict[str, Any]:
    page = oloid.track(b)
    coarse = oloid.track(b, OLOID_COARSE)
    poses = [oloid.pose(page, s) for s in OLOID_PROGRESS]
    segments = [oloid.segment(b, s) for s in OLOID_PROGRESS]
    arc_a, arc_b = oloid.edges(b, 7)
    drawn = [x for p in poses for point in oloid.placed(p, tuple(e.point for e in arc_a + arc_b)) for x in point]
    pose_keys = ("turn_rad", "a_x_m", "a_y_m", "b_x_m", "b_y_m", "line_m", "centre_x_m", "centre_y_m", "centre_m")
    return {
        "body": asdict(b),
        "poses": {key: _oloid_curve(getattr(p, key) for p in poses) for key in pose_keys}
        | {
            "area_m2": _oloid_curve(p.area_m2 for p in poses),
            "volume_m3": _oloid_curve(p.volume_m3 for p in poses),
            "rotation": _oloid_curve(x for p in poses for x in p.rotation),
            "shift_m": _oloid_curve(x for p in poses for x in p.shift_m),
        },
        "segments": _oloid_curve(x for s in segments for v in s for x in v),
        "edges": _oloid_curve(x for e in arc_a + arc_b for x in (*e.point, *e.normals[0], *e.normals[1])),
        "drawn": _oloid_curve(drawn),
        "coarse": _oloid_curve(x for state in coarse.states for x in state),
        "figures": asdict(oloid.figures(b)),
    }


def _oloid_cases(out: dict[str, Any]) -> None:
    out["oloid"] = {
        "constants": {name: getattr(oloid, name) for name in ("SHAPES", "QUARTER", "ROUND")},
        "progress": list(OLOID_PROGRESS),
        "coarse_steps": OLOID_COARSE,
        "bodies": [_oloid_body(b) for b in OLOID_BODIES],
    }


#: The water bell: the page's bell; tilted down without gravity (the catenary)
#: and level without it (a flat sheet to its rim); tilted up without gravity
#: (closed on the axis over the disc) and a trickle tilted up (back onto the
#: disc's top); up 20° (over its top, down past the disc's edge to the pipe);
#: open into the basin; too little to leave the disc; a fast thin jet off a wide
#: disc in soapy water, a few long steps; a soapy bell on the Moon.
BELL_CASES = (
    water_bell.Bell(),
    water_bell.Bell(angle_deg=-30.0, gravity_m_s2=0.0),
    water_bell.Bell(gravity_m_s2=0.0),
    water_bell.Bell(angle_deg=30.0, gravity_m_s2=0.0),
    water_bell.Bell(flow_l_min=1.7, angle_deg=30.0),
    water_bell.Bell(angle_deg=20.0),
    water_bell.Bell(flow_l_min=7.0),
    water_bell.Bell(flow_l_min=1.5),
    water_bell.Bell(flow_l_min=12.0, nozzle_m=0.003, disc_m=0.08, angle_deg=-60.0, tension_n_m=0.02),
    water_bell.Bell(gravity_m_s2=1.62, tension_n_m=0.05, disc_m=0.05),
)
#: Where the water thrown without surface tension is asked about, in the disc's radius.
BELL_THROWN = (1.0, 2.0, 5.0, 10.0)


def _bell_cases(out: dict[str, Any]) -> None:
    bells = []
    for b in BELL_CASES:
        made = water_bell.sheet(b)
        bells.append(
            {
                "bell": asdict(b),
                "sheet": thin(asdict(made)),
                "figures": asdict(water_bell.figures(b, made)),
                "thrown": [water_bell.throw_z_m(b, k * b.disc_m / 2) for k in BELL_THROWN],
                "pipe_m": water_bell.pipe_radius_m(b),
            }
        )
    out["bell"] = {
        "constants": {
            name: getattr(water_bell, name)
            for name in (
                "WATER_DENSITY",
                "WALL_M",
                "BASIN_M",
                "STEPS_PER_RADIUS",
                "GAP_SHARE",
                "RIM_SHARE",
                "HALVINGS",
                "MAX_STEPS",
            )
        },
        "thrown": list(BELL_THROWN),
        "bells": bells,
    }


#: The window to the sky: the page's pool; water seen from just under the
#: surface; glass and diamond, the page's other materials; a thin liquid with
#: no dispersion (a window 131° across); the densest and most dispersive the
#: engine takes; the eye at the deepest pool's bottom.
WINDOW_POOLS = (
    sky_window.Pool(),
    sky_window.Pool(eye_m=0.3, bottom_m=1.0),
    sky_window.Pool(**sky_window.MATERIALS["glass"]),
    sky_window.Pool(eye_m=1.0, **sky_window.MATERIALS["diamond"]),
    sky_window.Pool(index=1.1, dispersion_nm2=0.0),
    sky_window.Pool(index=2.5, dispersion_nm2=20000.0),
    sky_window.Pool(eye_m=9.9, bottom_m=10.0),
)
#: Where the sky is asked about, degrees above the horizon, and the colours, nm:
#: the observer's ends, Fraunhofer's F, the sodium line and C.
WINDOW_ELEVATIONS = (0.0, 0.5, 5.0, 10.0, 20.0, 45.0, 89.0, 90.0)
WINDOW_NM = (380.0, 486.1, 589.3, 656.3, 780.0)


def _window_angles(pool: Any) -> list[float]:
    """The lines of sight asked about: up, inside, near both rims and between them, beyond. Never on a
    rim itself, where the sine of an arcsine may round to either side of one, here or in the browser."""
    f = sky_window.figures(pool)
    rim, red, blue = f.critical_deg, f.red_rim_deg, f.blue_rim_deg
    between = (red + blue) / 2 + 0.003
    return [0.0, 10.0, rim / 2, rim - 1.0, blue - 0.05, between, rim + 0.01, red + 0.05, rim + 10.0, 89.9]


def _window_cases(out: dict[str, Any]) -> None:
    pools = []
    for pool in WINDOW_POOLS:
        angles = _window_angles(pool)
        n = pool.index
        pools.append(
            {
                "pool": asdict(pool),
                "figures": asdict(sky_window.figures(pool)),
                "angles": angles,
                "looking": [asdict(sky_window.looking(pool, a)) for a in angles],
                "elevations": [sky_window.elevation_deg(n, a) for a in angles],
                "seen": [sky_window.seen_deg(n, e) for e in WINDOW_ELEVATIONS],
                "transmitted": [sky_window.transmitted(n, e) for e in WINDOW_ELEVATIONS],
                "index_at": [sky_window.index_at(pool, nm) for nm in WINDOW_NM],
                "through": [[sky_window.through(pool, nm, a) for a in angles] for nm in WINDOW_NM],
                "radius_m": sky_window.radius_m(pool),
                "critical_deg": sky_window.critical_deg(n),
            }
        )
    out["window"] = {
        "constants": {
            name: getattr(sky_window, name)
            for name in ("SODIUM_NM", "RED_NM", "BLUE_NM", "LOW_SKY_DEG", "MATERIALS", "EYE_GAP_M")
        },
        "elevations": list(WINDOW_ELEVATIONS),
        "nm": list(WINDOW_NM),
        "pools": pools,
    }


#: The siren: the page's disc; a nozzle narrower than anything (rectangular
#: puffs); hole and nozzle each half the spacing (triangles); the narrowest
#: hole under the widest nozzle, Seebeck's widest gaps on a ring of 36; his
#: 5° and 7° on a ring of 60 with a hole wider than the nozzle; a ring of two
#: holes alone. Each ring at the slowest and fastest speeds, the page's, a
#: fraction and twice it; the open share read before, on and past the pattern,
#: on an edge and between the holes; notes from below C0 to above C8.
SIREN_DISCS = (
    siren.Disc(),
    siren.Disc(nozzle=0.0),
    siren.Disc(hole=0.5, nozzle=0.5),
    siren.Disc(rings=(siren.Ring(36, siren.MOST_SHIFT), siren.Ring(24)), hole=0.05, nozzle=0.5),
    siren.Disc(rings=(siren.Ring(60, 1 / 6), siren.Ring(30), siren.Ring(120)), hole=1 / 3, nozzle=0.1),
    siren.Disc(rings=(siren.Ring(2),), hole=0.25, nozzle=0.0),
)
SIREN_TURNS = (0.25, 1.0, 7.25, 11.0, 22.0, 40.0)
SIREN_X = (-3.3, -0.1, 0.0, 0.05, 0.1, 0.15, 0.5, 0.875, 0.9, 1.0, 1.05, 1.7, 1.95, 2.0, 7.4)
SIREN_HZ = (5.0, 16.35, 27.5, 99.0, 261.63, 264.0, 330.0, 440.0, 466.16, 1000.0, 4186.0, 9000.0)
SIREN_PAIRS = ((264.0, 330.0), (264.0, 396.0), (264.0, 528.0), (440.0, 220.0), (99.0, 198.0))


def _siren_cases(out: dict[str, Any]) -> None:
    out["siren"] = {
        "constants": {
            name: getattr(siren, name)
            for name in (
                "A4_HZ",
                "SEMITONES",
                "A4_NUMBER",
                "SEEBECK_HOLES",
                "SEEBECK_SHIFT",
                "HOLE",
                "NOZZLE",
                "TURNS_PER_S",
                "FEWEST_HOLES",
                "MOST_HOLES",
                "NARROWEST_HOLE",
                "WIDEST_HOLE",
                "WIDEST_NOZZLE",
                "MOST_SHIFT",
                "FASTEST_TURNS_PER_S",
                "HARMONICS",
            )
        },
        "chord_holes": list(siren.CHORD),
        "turns": list(SIREN_TURNS),
        "x": list(SIREN_X),
        "discs": [
            {
                "disc": asdict(d),
                "puff": [siren.puff(d, nu) for nu in (0.0, 0.5, 1.0, 1.5, 2.0, 3.0, 5.0, 7.5)],
                "rings": [
                    {
                        "holes": r.holes,
                        "repeat_hz": [siren.repeat_hz(r, n) for n in SIREN_TURNS],
                        "lines": [asdict(line) for line in siren.lines(d, r.holes, siren.TURNS_PER_S)],
                        "lines_fast": [asdict(line) for line in siren.lines(d, r.holes, 40.0, 3)],
                        "open": [siren.open_share(d, r.holes, x) for x in SIREN_X],
                        "figures": [asdict(siren.figures(d, r.holes, n)) for n in SIREN_TURNS],
                    }
                    for r in d.rings
                ],
                "chord": (
                    [asdict(siren.chord(d, n)) for n in SIREN_TURNS] if any(r.shift == 0 for r in d.rings) else None
                ),
            }
            for d in SIREN_DISCS
        ],
        "tones": [[siren.tone_hz(n, t) for t in SIREN_TURNS] for n in (1, 9, 24, 48, 120)],
        "e57_hz": siren.tone_hz(9, 2800 / 60),
        "hz": list(SIREN_HZ),
        "notes": [asdict(siren.note(hz)) for hz in SIREN_HZ],
        "pairs": [list(p) for p in SIREN_PAIRS],
        "cents": [siren.cents(lo, hi) for lo, hi in SIREN_PAIRS],
    }


#: The theremin: the page's instrument; a capacitor half as large (twice as
#: sensitive and more); the Etherwave's 285 kHz; the smallest of everything and
#: the largest. Each at gaps from the nearest to the farthest, an Etherwave
#: case's 9.35 mm among them; the hand's capacitance for the smallest, the
#: page's and the largest ball; the tone for capacitances from naught to 50 pF;
#: where each instrument plays tones from below its reach to above it; notes
#: from below C0 to above C8.
THEREMIN_INSTRUMENTS = (
    theremin.Theremin(),
    theremin.Theremin(tank_f=110e-12),
    theremin.Theremin(coil_h=1 / ((2 * math.pi * 285e3) ** 2 * 232e-12)),
    theremin.Theremin(coil_h=1e-4, tank_f=10e-12, antenna_f=1e-12, hand_m=0.01),
    theremin.Theremin(coil_h=1e-2, tank_f=2e-9, antenna_f=50e-12, hand_m=0.1),
)
THEREMIN_GAPS_M = (0.005, 0.006, 0.00935, 0.01, 0.05, 0.1, 0.3, 0.5, 0.8)
THEREMIN_HANDS_M = (0.01, 0.05, 0.1)
THEREMIN_ADDED_F = (0.0, 1e-13, 1e-12, 4.96e-12, 1e-11, 5e-11)
THEREMIN_TONES_HZ = (50.0, 103.3, 110.0, 220.0, 440.0, 880.0, 1760.0, 3520.0, 3858.0, 4000.0, 30000.0)
THEREMIN_HZ = (5.0, 16.35, 27.5, 103.27, 261.63, 262.03, 440.0, 466.16, 3858.56, 4186.0, 9000.0)


def _theremin_cases(out: dict[str, Any]) -> None:
    out["theremin"] = {
        "constants": {
            name: getattr(theremin, name)
            for name in (
                "EPSILON_0",
                "A4_HZ",
                "SEMITONES",
                "A4_NUMBER",
                "COIL_H",
                "TANK_F",
                "ANTENNA_F",
                "HAND_M",
                "START_GAP_M",
                "NEAREST_GAP_M",
                "FARTHEST_GAP_M",
                "LEAST_COIL_H",
                "MOST_COIL_H",
                "LEAST_TANK_F",
                "MOST_TANK_F",
                "LEAST_ANTENNA_F",
                "MOST_ANTENNA_F",
                "SMALLEST_HAND_M",
                "LARGEST_HAND_M",
                "MOST_TERMS",
                "HALVINGS",
            )
        },
        "gaps_m": list(THEREMIN_GAPS_M),
        "hands_m": list(THEREMIN_HANDS_M),
        "added_f": list(THEREMIN_ADDED_F),
        "tones_hz": list(THEREMIN_TONES_HZ),
        "hand_f": [[theremin.hand_f(b, s) for s in THEREMIN_GAPS_M] for b in THEREMIN_HANDS_M],
        "instruments": [
            {
                "theremin": asdict(t),
                "fixed_hz": theremin.fixed_hz(t),
                "variable_hz": [theremin.variable_hz(t, c) for c in THEREMIN_ADDED_F],
                "tone_hz": [theremin.tone_hz(t, c) for c in THEREMIN_ADDED_F],
                "figures": [asdict(theremin.figures(t, s)) for s in THEREMIN_GAPS_M],
                "gap_for_tone": [theremin.gap_for_tone(t, hz) for hz in THEREMIN_TONES_HZ],
            }
            for t in THEREMIN_INSTRUMENTS
        ],
        "frequency_hz": [theremin.frequency_hz(1e-3, c) for c in (1e-12, 232e-12, 1e-9)],
        "hz": list(THEREMIN_HZ),
        "notes": [asdict(theremin.note(hz)) for hz in THEREMIN_HZ],
    }


#: Mozart's dice game: the table and the score as the engine has them, every
#: bar parsed; every sum's pairs; every column's different bars; the count,
#: the likeliest waltz and the chance of the same one; waltzes from seeds at
#: both ends of the 32 bits and the exhibit's, one cut short after a throw and
#: one after eight; tallies of one waltz, of the most, of a few across
#: 2³² − 1; the notes as played of the likeliest waltz, the exhibit's first,
#: all 2s and all 12s.
MOZART_RUNS = (
    (mozart_dice.EXHIBIT_SEED, 16),
    (0, 16),
    (1, 1),
    (2**31, 8),
    (2**32 - 1, 16),
)
MOZART_TALLIES = (
    (mozart_dice.EXHIBIT_SEED, 1),
    (mozart_dice.EXHIBIT_SEED, mozart_dice.MOST_WALTZES),
    (2**32 - 3, 7),
    (0, 10),
)
MOZART_KEYS = (36, 48, 60, 69, 72, 81, 86)


def _mozart_notes(notes: Any) -> str:
    """Notes as ``onset:length:key`` (or ``start:length:key`` and ``t``/``b``
    for the voice), one line: some 2000 of them, which one number to a line
    would spread over ten thousand."""
    return " ".join(
        f"{n.start}:{n.length}:{n.key}{'b' if n.bass else 't'}"
        if hasattr(n, "bass")
        else f"{n.onset}:{n.length}:{n.key}"
        for n in notes
    )


def _mozart_cases(out: dict[str, Any]) -> None:
    def played(bars: tuple[int, ...]) -> dict[str, Any]:
        return {
            "bars": list(bars),
            "performance": list(mozart_dice.performance(bars)),
            "notes": _mozart_notes(mozart_dice.notes(bars)),
        }

    first = [t.first + t.second for t in mozart_dice.throws(mozart_dice.EXHIBIT_SEED)]
    out["mozart"] = {
        "constants": {
            name: getattr(mozart_dice, name)
            for name in (
                "TABLE",
                "SCORE",
                "SECOND_ENDING",
                "SIDES",
                "COLUMNS",
                "PART",
                "LOWEST",
                "HIGHEST",
                "SIXTEENTHS",
                "A4_HZ",
                "A4_KEY",
                "MOST_WALTZES",
                "EXHIBIT_SEED",
                "BAR_S",
            )
        },
        "bars": {
            str(n): f"{_mozart_notes(b.treble)} | {_mozart_notes(b.bass)}" for n, b in sorted(mozart_dice.BARS.items())
        },
        "ways": [mozart_dice.ways(s) for s in range(mozart_dice.LOWEST, mozart_dice.HIGHEST + 1)],
        "chances": [mozart_dice.chance(s) for s in range(mozart_dice.LOWEST, mozart_dice.HIGHEST + 1)],
        "columns": [
            {"groups": [asdict(g) for g in mozart_dice.groups(c)], "different": mozart_dice.different(c)}
            for c in range(mozart_dice.COLUMNS)
        ],
        "waltzes": mozart_dice.waltzes(),
        "naive": mozart_dice.naive(),
        "likeliest": asdict(mozart_dice.likeliest()),
        "same_chance": mozart_dice.same_chance(),
        "runs": [
            {
                "seed": seed,
                "count": count,
                "throws": [asdict(t) for t in mozart_dice.throws(seed, count)],
                "waltz": list(mozart_dice.waltz([t.first + t.second for t in mozart_dice.throws(seed, count)])),
                "chance": (
                    mozart_dice.waltz_chance([t.first + t.second for t in mozart_dice.throws(seed, count)])
                    if count == mozart_dice.COLUMNS
                    else None
                ),
            }
            for seed, count in MOZART_RUNS
        ],
        "tallies": [
            {"seed": seed, "waltzes": n, "tally": list(mozart_dice.tally(seed, n))} for seed, n in MOZART_TALLIES
        ],
        "played": [
            played(mozart_dice.likeliest().bars),
            played(mozart_dice.waltz(first)),
            played(mozart_dice.waltz([2] * mozart_dice.COLUMNS)),
            played(mozart_dice.waltz([12] * mozart_dice.COLUMNS)),
        ],
        "hz": [{"key": k, "hz": mozart_dice.hz(k)} for k in MOZART_KEYS],
    }


#: Euler's disk: the toy from 10° (the page's start), from 3° and from the
#: largest tilt the sliders give, the page's smallest and largest discs, and
#: the engine's own ends, a tiny heavy disc barely tilted and a wide light one
#: tilted 20°.
DISK_DISCS = (
    euler_disk.Disc(),
    euler_disk.scaled(0.0375, 3.0),
    euler_disk.scaled(0.02, 15.0),
    euler_disk.scaled(0.05, 3.0),
    euler_disk.Disc(radius_m=0.005, mass_kg=50.0, tilt_deg=1.0),
    euler_disk.Disc(radius_m=0.2, mass_kg=0.001, tilt_deg=20.0),
)
#: Where each disc is asked about, as shares of its run to the lift-off: the
#: start, on the way, a hair before the lift-off, the lift-off, past it.
DISK_SHARES = (0.0, 0.1, 0.5, 0.9, 0.999, 0.999999, 1.0, 1.5)
#: The sizes the page scales the toy to.
DISK_RADII = (0.02, 0.025, 0.0375, 0.05)


def _disk_cases(out: dict[str, Any]) -> None:
    discs = []
    for d in DISK_DISCS:
        end, t0 = euler_disk.end_s(d), euler_disk.stop_s(d)
        times = [end * share for share in DISK_SHARES] + [t0, t0 + 1.0]
        start = math.radians(d.tilt_deg)
        discs.append(
            {
                "disc": asdict(d),
                "times": times,
                "states": [asdict(euler_disk.state(d, t)) for t in times],
                "tilts": [euler_disk.tilt_rad(d, t0 * share) for share in (0.0, 0.5, 0.999, 1.0)],
                "energy": [euler_disk.potential_j(d, start), euler_disk.kinetic_j(d, start)],
                "drain": euler_disk.drain_rad3_s(d),
                "stop": t0,
                "lift_off": euler_disk.lift_off_s(d),
                "end": end,
                "figures": asdict(euler_disk.figures(d)),
            }
        )
    out["disk"] = {
        "constants": {
            name: getattr(euler_disk, name)
            for name in ("G", "AIR_VISCOSITY_PA_S", "TOY_RADIUS_M", "TOY_MASS_KG", "DIAMETER_INERTIA")
        },
        "radii": list(DISK_RADII),
        "scaled": [asdict(euler_disk.scaled(r, 10.0)) for r in DISK_RADII],
        "discs": discs,
    }


#: The chair and the wheel: the page's build; arms in, no friction and a fast
#: wheel; arms out, a heavy wheel, a heavy person and a stiff bearing; a wheel
#: at rest on the lightest chair the engine takes, its bearing the stiffest.
SWIVEL_BUILDS = (
    (swivel.Chair(), swivel.Wheel()),
    (swivel.Chair(reach_m=0.45, friction_n_m=0.0), swivel.Wheel(turns_per_s=5.0)),
    (swivel.Chair(seated_kg_m2=4.0, reach_m=0.70, friction_n_m=1.0), swivel.Wheel(rim_kg=4.0, radius_m=0.3)),
    (
        swivel.Chair(seated_kg_m2=0.5, arm_kg=0.0, shoulder_m=0.0, reach_m=0.45, friction_n_m=2.0),
        swivel.Wheel(turns_per_s=0.0),
    ),
)
#: The hands' wishes: the page's replay; level and halfway back; wishes that
#: change before the axle gets there, one a hair short of over.
SWIVEL_MOVES = (
    (swivel.REPLAY, swivel.REPLAY_S),
    (((0.5, 90.0), (2.0, 45.0)), 4.0),
    (((0.0, 120.0), (0.2, 10.0), (0.3, 180.0), (0.35, 179.0), (3.0, 0.0)), 4.0),
)
#: Frames as a page has them, uneven, one as long as the engine allows, the
#: hands' reach changing between them: (dt, reach, the wished tilt in degrees).
SWIVEL_FRAMES = (
    (1 / 60, 0.5, 180.0),
    (1 / 30, 0.5, 180.0),
    (0.1, 0.6, 180.0),
    (0.005, 0.45, 90.0),
    (0.25, 0.7, 0.0),
    (1.0, 0.5, 0.0),
    (1 / 144, 0.5, 30.0),
)
SWIVEL_TILTS = (0.0, 15.0, 45.0, 90.0, 135.0, 179.0, 180.0)


def _swivel_cases(out: dict[str, Any]) -> None:
    builds = []
    for c, w in SWIVEL_BUILDS:
        s = swivel.rest(w)
        frames = []
        for dt, reach, wish in SWIVEL_FRAMES:
            s = swivel.step(swivel.Chair(**{**asdict(c), "reach_m": reach}), w, s, math.radians(wish), dt)
            frames.append(asdict(s))
        tilts = [math.radians(a) for a in SWIVEL_TILTS]
        builds.append(
            {
                "chair": asdict(c),
                "wheel": asdict(w),
                "spin": [swivel.spin_inertia_kg_m2(w), swivel.across_inertia_kg_m2(w), swivel.spin_momentum(w)],
                "arms": swivel.arms_kg_m2(c),
                "inertia": [swivel.chair_inertia_kg_m2(c, w, a) for a in tilts],
                "from_rest": [swivel.from_rest_rad_s(c, w, a) for a in tilts],
                "rate": [swivel.chair_rate_rad_s(c, w, 3.0, a) for a in tilts],
                "torque": [swivel.hands_torque_n_m(w, r) for r in (-2.0, 0.0, 1.0, math.pi)],
                "push": [swivel.push_n_m(w, a, a + 0.05, 1 / 60) for a in tilts[:-1]],
                "frames": frames,
                "figures": asdict(swivel.figures(c, w)),
                "runs": [thin(asdict(swivel.run(c, w, moves, seconds))) for moves, seconds in SWIVEL_MOVES],
            }
        )
    out["swivel"] = {
        "constants": {
            name: getattr(swivel, name)
            for name in ("STEP_S", "TILT_RATE_RAD_S", "MAX_DURATION_S", "REACH_M", "REPLAY", "REPLAY_S")
        },
        "tilt_deg": list(SWIVEL_TILTS),
        "frames": [list(f) for f in SWIVEL_FRAMES],
        "moves": [[[list(m) for m in moves], seconds] for moves, seconds in SWIVEL_MOVES],
        "tilt_steps": [
            swivel.tilt_step(a, b, dt)
            for a, b, dt in ((0.0, math.pi, 0.5), (math.pi, 0.0, 0.25), (1.0, 1.01, 1 / 60), (2.0, 2.0, 0.1))
        ],
        "friction_steps": [
            swivel.friction_step(share, 0.1, dt) for share, dt in ((0.001, 1.0), (-0.001, 1.0), (-1.0, 1.0), (2.0, 0.5))
        ],
        "builds": builds,
    }


#: Your birthday in π: the chance for strings of one, five, six, eight and
#: twelve digits from no decimals, fewer than the string, just enough, and on
#: to a billion; borders and waits of strings with none, some and all; dates
#: the calendar has and lacks (29 February in a leap year and in 1900, a year
#: of one digit, the last day there is); the first decimals the browser
#: computes for its preview, the most it computes.
PI_COUNTS = (0, 5, 6, 7, 100, 762, 767, 10**5, 10**6, 10**7, 10**8, 10**9)
PI_LENGTHS = (1, 5, 6, 8, 12)
PI_STRINGS = (*pi_digits.EXAMPLES, "7", "11", "1231", "12121", "0000", "999999999999", "123412341234")
PI_DATES = (
    (15, 7, 1970),
    (1, 1, 2000),
    (29, 2, 2000),
    (29, 2, 1900),
    (31, 4, 2001),
    (3, 9, 5),
    (31, 12, 9999),
    (0, 1, 2000),
    (1, 13, 2000),
)
PI_BROWSER_DECIMALS = 2000


def _pi_cases(out: dict[str, Any]) -> None:
    def strings(day: int, month: int, year: int) -> list[str] | None:
        try:
            return list(pi_digits.date_strings(day, month, year))
        except ValueError:
            return None

    out["pi"] = {
        "constants": {
            name: getattr(pi_digits, name)
            for name in (
                "DECIMALS",
                "STATION_DECIMALS",
                "SHORT_DATE",
                "LONG_DATE",
                "EXAMPLES",
                "FIRST_YEAR",
                "LAST_YEAR",
            )
        },
        "counts": list(PI_COUNTS),
        "lengths": list(PI_LENGTHS),
        "chances": [[pi_digits.found_chance(n, k) for n in PI_COUNTS] for k in PI_LENGTHS],
        "strings": [
            {"string": s, "borders": list(pi_digits.borders(s)), "wait": pi_digits.expected_wait(s)} for s in PI_STRINGS
        ],
        "dates": [{"date": list(d), "strings": strings(*d)} for d in PI_DATES],
        "decimals": pi_digits.decimals(PI_BROWSER_DECIMALS),
    }


#: The electrostatic dance: the page's box; held; without air and held; a
#: plate just strong enough to lift the smallest beads; dull beads (none of
#: their speed kept) in a narrow gap; a few large beads charged hard in a wide
#: gap; one steel bead that cannot leave the copper.
DANCE_BOXES = (
    electrostatic_dance.Box(),
    electrostatic_dance.Box(held=True),
    electrostatic_dance.Box(held=True, air=False),
    electrostatic_dance.Box(plate_charge_c=30e-9),
    electrostatic_dance.Box(restitution=0.0, gap_m=0.008, radius_m=0.001, beads=12),
    electrostatic_dance.Box(plate_charge_c=600e-9, radius_m=0.003, gap_m=0.08, beads=5, air=False),
    electrostatic_dance.Box(beads=1, foam_kg_m3=7800.0, radius_m=0.001, gap_m=0.01),
)
#: Steps from the plate laid on, s: none, a frame, a quarter of a second, a second.
DANCE_STEPS_S = (0.0, 1 / 60, 0.25, 1.0)
#: How long each box's run is, frames of 1/60 s.
DANCE_RUN_S = 6.0
#: The fields one bead's steady round trip is asked at, as shares of its lift-off field.
DANCE_FIELD_SHARES = (0.5, 0.8, 0.9, 1.0, 1.5, 3.0, 10.0)


def _dance_cases(out: dict[str, Any]) -> None:
    boxes = []
    for b in DANCE_BOXES:
        start = electrostatic_dance.start(b)
        ran = electrostatic_dance.run(b, DANCE_RUN_S)
        lift = electrostatic_dance.lift_field_v_m(b, b.radius_m)
        fields = [lift * share for share in DANCE_FIELD_SHARES]
        boxes.append(
            {
                "box": asdict(b),
                "radii": list(electrostatic_dance.radii_m(b)),
                "figures": asdict(electrostatic_dance.figures(b)),
                "start": asdict(start),
                "steps": [asdict(electrostatic_dance.advance(b, start, dt)) for dt in DANCE_STEPS_S],
                "run": thin(
                    {
                        "plate_c": list(ran.plate_c),
                        "hops": list(ran.hops),
                        "carried_c": list(ran.carried_c),
                        "dancing": list(ran.dancing),
                    }
                ),
                "last": asdict(ran.last),
                "fields": fields,
                "steady": [
                    None if (s := electrostatic_dance.steady(b, b.radius_m, f)) is None else asdict(s) for f in fields
                ],
            }
        )
    out["dance"] = {
        "constants": {name: getattr(electrostatic_dance, name) for name in ("EPSILON_0", "SPREAD")},
        "steps_s": list(DANCE_STEPS_S),
        "run_s": DANCE_RUN_S,
        "frame_s": electrostatic_dance.FRAME_S,
        "boxes": boxes,
    }


#: The millstone in a circle: the page's disc and the same as a ring; Magnus's
#: wheel of 20 cm at 100 turns a minute on a light build; the engine's far
#: corner, a 100 t ring at 5 m turned the other way at its fastest; and its
#: near one, a toy at rest.
MILL_BUILDS = (
    edge_mill.Mill(),
    edge_mill.Mill(shape="ring"),
    edge_mill.Mill(radius_m=0.2, track_m=0.5, mass_kg=50.0, rpm=100.0),
    edge_mill.Mill(radius_m=2.0, track_m=5.0, mass_kg=100_000.0, shape="ring", rpm=-600.0),
    edge_mill.Mill(radius_m=0.05, track_m=0.1, mass_kg=0.1, rpm=0.0),
)
#: Each build also turned at these rates: both ways, still, slow, about the
#: page's disc's double weight, and fast.
MILL_RPMS = (-120.0, -30.0, 0.0, 7.5, 59.81, 120.0)


def _mill_cases(out: dict[str, Any]) -> None:
    out["mill"] = {
        "constants": {
            name: getattr(edge_mill, name)
            for name in (
                "SHAPES",
                "SPIN_SHARE",
                "SMALLEST_RADIUS_M",
                "LARGEST_RADIUS_M",
                "NEAREST_TRACK_M",
                "FARTHEST_TRACK_M",
                "LIGHTEST_KG",
                "HEAVIEST_KG",
                "FASTEST_RPM",
            )
        },
        "rpms": list(MILL_RPMS),
        "builds": [
            {
                "mill": asdict(m),
                "figures": asdict(edge_mill.figures(m)),
                "turned": [asdict(edge_mill.figures(edge_mill.Mill(**{**asdict(m), "rpm": r}))) for r in MILL_RPMS],
            }
            for m in MILL_BUILDS
        ],
    }


#: Leonardo's bridge: the page's, its walker over the left bank and a heavy one
#: a third of the way to the right; the flat bridge of the checks, odd and even;
#: the school kit with nobody on it; the page's sticks to the half circle, the
#: walker off centre; short thick oak-heavy sticks, three crossbars, the walker
#: near a bank; sixteen crossbars of long thin sticks; and weightless sticks
#: with the walker over a bank, carrying nothing.
LEONARDO_BRIDGES = (
    leonardo_bridge.Bridge(),
    leonardo_bridge.Bridge(walker_at=-1.0),
    leonardo_bridge.Bridge(walker_kg=150.0, walker_at=0.37),
    leonardo_bridge.Bridge(crossbars=3, length_m=4.0, thickness_m=0.005, wood_kg_m3=0.0, walker_kg=100.0),
    leonardo_bridge.Bridge(crossbars=4, length_m=4.0, thickness_m=0.005, wood_kg_m3=0.0, walker_kg=100.0),
    leonardo_bridge.Bridge(crossbars=5, length_m=0.24, thickness_m=0.0075, walker_kg=0.0),
    leonardo_bridge.Bridge(crossbars=8, walker_at=-0.55),
    leonardo_bridge.Bridge(crossbars=3, length_m=1.0, thickness_m=0.08, wood_kg_m3=1200.0, walker_at=0.9),
    leonardo_bridge.Bridge(crossbars=16, length_m=4.0, thickness_m=0.02, walker_at=0.2),
    leonardo_bridge.Bridge(wood_kg_m3=0.0, walker_at=1.0),
)
#: Sticks, length and thickness, asked for their reach, bend and most crossbars:
#: the shortest and thinnest, the kit's, the page's, the thickest the page offers
#: at 1 m and at 4 m, long and thin, and short and as thick as the page allows.
LEONARDO_STICKS = ((0.2, 0.005), (0.24, 0.0075), (2.0, 0.08), (1.0, 0.08), (4.0, 0.15), (4.0, 0.005), (0.2, 0.016))


def _every_point(values: Any) -> dict[str, Any]:
    """A row of numbers kept whole, in the thinned curves' form: compared
    against the row's largest, so a force or a place that is nought by symmetry
    and comes out a rounding away from it on either side still agrees."""
    return {"length": len(values), "at": list(range(len(values))), "values": [float(v) for v in values]}


def _rows_whole(record: dict[str, Any]) -> dict[str, Any]:
    return {k: _every_point(v) if isinstance(v, tuple) else v for k, v in record.items()}


def _leonardo_cases(out: dict[str, Any]) -> None:
    out["leonardo"] = {
        "constants": {
            name: getattr(leonardo_bridge, name)
            for name in (
                "WOOD_KG_M3",
                "OVERHANG",
                "FEWEST_CROSSBARS",
                "MOST_CROSSBARS",
                "SHORTEST_M",
                "LONGEST_M",
                "THINNEST_M",
                "THICKEST_M",
                "SLENDER",
                "DENSEST_KG_M3",
                "HEAVIEST_WALKER_KG",
                "GRIP_DRY",
                "GRIP_WET",
                "VERDICTS",
            )
        },
        "sticks": [
            {
                "length_m": length,
                "thickness_m": thickness,
                "reach_m": leonardo_bridge.reach_m(length, thickness),
                "kink_rad": leonardo_bridge.kink_rad(length, thickness),
                "most": leonardo_bridge.most_crossbars(length, thickness),
            }
            for length, thickness in LEONARDO_STICKS
        ],
        "bridges": [
            {
                "bridge": asdict(b),
                "contacts": [asdict(c) for c in leonardo_bridge.contacts(b.crossbars)],
                "geometry": _rows_whole(asdict(leonardo_bridge.geometry(b))),
                "forces": _rows_whole(asdict(leonardo_bridge.forces(b))),
            }
            for b in LEONARDO_BRIDGES
        ],
    }


#: The plucked string: the page's string, a tighter and shorter one, a heavy
#: slack one; plucked as the page starts, in the middle, at a third (on the
#: page's grid of 1/120), near the bridge at a tenth, at the nearest end pulled
#: down, at the far end, off the grid, under the fret at two thirds and at a
#: quarter. Each pair's figures and the shares the speaker plays; each pluck's
#: corners and places along the string from before the pluck to past a period,
#: half a period and its kinks meeting the ends among them; the ring-down of
#: every harmonic played, from the pluck to seconds after.
PLUCK_STRINGS = (
    plucked_string.PluckedString(),
    plucked_string.PluckedString(length_m=0.65, tension_n=400.0),
    plucked_string.PluckedString(length_m=2.0, tension_n=10.0, density_kg_m=0.05),
)
PLUCK_PLUCKS = (
    plucked_string.Pluck(),
    plucked_string.Pluck(at=0.5),
    plucked_string.Pluck(at=40 / 120),
    plucked_string.Pluck(at=0.1, height_m=0.002),
    plucked_string.Pluck(at=0.05, height_m=-0.0012),
    plucked_string.Pluck(at=0.95, height_m=0.001),
    plucked_string.Pluck(at=0.37, height_m=-0.0073),
    plucked_string.Pluck(stop=2 / 3),
    plucked_string.Pluck(at=0.75, height_m=0.0006, stop=0.25),
)
PLUCK_CYCLES = (-0.2, 0.0, 0.025, 0.05, 0.1, 0.25, 0.3, 0.4, 0.5, 0.62, 0.75, 0.99, 1.0, 3.7)
PLUCK_XI = (0.0, 0.02, 0.05, 0.2, 0.35, 0.5, 0.63, 0.8, 0.95, 1.0)
PLUCK_SINCE_S = (0.0, 0.2, 1.0, 2.0, 7.5)


def _pluck_cases(out: dict[str, Any]) -> None:
    out["pluck"] = {
        "constants": {
            name: getattr(plucked_string, name)
            for name in (
                "LENGTH_M",
                "TENSION_N",
                "DENSITY_KG_M",
                "AT",
                "HEIGHT_M",
                "HARMONICS",
                "PLAYED",
                "DECAY_S",
                "SHORTEST_STOP",
                "NEAREST_END",
                "HIGHEST_M",
                "STEEPEST",
            )
        },
        "cycles": list(PLUCK_CYCLES),
        "xi": list(PLUCK_XI),
        "since_s": list(PLUCK_SINCE_S),
        "builds": [
            {
                "string": asdict(s),
                "pluck": asdict(p),
                "figures": asdict(plucked_string.figures(s, p)),
                "heard": list(plucked_string.heard(s, p)),
                "heard_five": list(plucked_string.heard(s, p, 5)),
            }
            for s in PLUCK_STRINGS
            for p in PLUCK_PLUCKS
        ],
        "shapes": [
            {
                "pluck": asdict(p),
                "missing": list(plucked_string.missing(p)),
                "missing_played": list(plucked_string.missing(p, plucked_string.PLAYED)),
                "corners": [[list(c) for c in plucked_string.corners(p, k)] for k in PLUCK_CYCLES],
                "places": [[plucked_string.place_m(p, x, k) for x in PLUCK_XI] for k in PLUCK_CYCLES],
            }
            for p in PLUCK_PLUCKS
        ],
        "ring_down": [
            [plucked_string.ring_down(n, t) for t in PLUCK_SINCE_S] for n in range(1, plucked_string.PLAYED + 1)
        ],
    }


#: The trapezoid window: the page's; a rectangle; the page's window nearer than
#: D₀, turning; a strong taper far off, swinging narrowly; a wide window,
#: weakly tapered, turning from far; the page's just beyond D₀, swinging wide;
#: the engine's small corner, the eye just outside the circle the ends turn on.
#: Each one's figures, its painted bars and its believed path over a turn; and
#: at turns before, within and past a turn, the ends, the picture, points
#: along the window's picture and the believed turn.
TRAPEZOID_WINDOWS = (
    ames_window.Trapezoid(),
    ames_window.Trapezoid(taper=1.0),
    ames_window.Trapezoid(distance_m=0.8),
    ames_window.Trapezoid(taper=0.3, distance_m=4.0, rpm=20.0),
    ames_window.Trapezoid(width_m=2.0, tall_m=1.0, taper=0.8, distance_m=3.5, rpm=1.0),
    ames_window.Trapezoid(distance_m=0.95),
    ames_window.Trapezoid(width_m=0.1, tall_m=0.05, taper=0.1, distance_m=0.051, rpm=60.0),
)
TRAPEZOID_TURNS_DEG = (-30.0, 0.0, 45.0, 90.0, 138.59, 180.0, 200.0, 270.0, 359.9, 725.0)
TRAPEZOID_SHARES = (0.0, 0.25, 0.5, 0.75, 1.0)


def _trapezoid_cases(out: dict[str, Any]) -> None:
    out["trapezoid"] = {
        "turns_deg": list(TRAPEZOID_TURNS_DEG),
        "shares": list(TRAPEZOID_SHARES),
        "windows": [
            {
                "window": asdict(w),
                "figures": asdict(ames_window.figures(w)),
                "mullions": list(ames_window.mullions(w)),
                "path": thin([list(c) for c in ames_window.believed_path_deg(w)]),
                "turns": [
                    {
                        "ends": [list(e) for e in ames_window.ends_m(w, math.radians(turn))],
                        "picture": asdict(ames_window.picture(w, math.radians(turn))),
                        "along": [list(ames_window.picture_at(w, math.radians(turn), s)) for s in TRAPEZOID_SHARES],
                        "believed_rad": ames_window.believed_at_rad(w, math.radians(turn)),
                    }
                    for turn in TRAPEZOID_TURNS_DEG
                ],
            }
            for w in TRAPEZOID_WINDOWS
        ],
        "constants": {name: getattr(ames_window, name) for name in ("PANE_M", "PANES", "PATH_POINTS")},
    }


#: The distorted room: the page's; a rectangular one; the slider's end; the
#: engine's steepest; a wide, shallow, low one with the eye low; a narrow, deep,
#: tall one with the eye high. Each one's figures, corners and windows; its
#: real points and their pictures over a grid through the rectangular room (the
#: front wall's points without a picture); and people of three heights at five
#: places along the back wall, the corners included.
ROOM_ROOMS = (
    ames_room.AmesRoom(),
    ames_room.AmesRoom(ratio=1.0),
    ames_room.AmesRoom(ratio=3.0),
    ames_room.AmesRoom(ratio=4.0),
    ames_room.AmesRoom(width_m=6.0, depth_m=2.0, height_m=2.5, eye_m=0.8, ratio=1.4),
    ames_room.AmesRoom(width_m=2.0, depth_m=8.0, height_m=5.0, eye_m=4.5, ratio=2.7),
)
#: Shares of the width, of the height above the floor and of the depth.
ROOM_ACROSS = (0.0, 0.2, 0.5, 0.85, 1.0)
ROOM_UP = (0.0, 0.4, 1.0)
ROOM_DEEP = (0.0, 0.5, 1.0)
ROOM_HEIGHTS_M = (0.03, 1.2, 1.8)


def _room_points(room: Any) -> list[tuple[float, float, float]]:
    half = room.width_m / 2
    return [
        (-half + s * room.width_m, -room.eye_m + u * room.height_m, d * room.depth_m)
        for s in ROOM_ACROSS
        for u in ROOM_UP
        for d in ROOM_DEEP
    ]


def _room_cases(out: dict[str, Any]) -> None:
    out["room"] = {
        "across": list(ROOM_ACROSS),
        "up": list(ROOM_UP),
        "deep": list(ROOM_DEEP),
        "heights_m": list(ROOM_HEIGHTS_M),
        "rooms": [
            {
                "room": asdict(r),
                "figures": asdict(ames_room.figures(r)),
                "corners": [asdict(c) for c in ames_room.corners(r)],
                "windows": [list(w) for w in ames_room.windows(r)],
                "points": [
                    {
                        "real": list(ames_room.real_point(r, p)),
                        "picture": list(ames_room.picture(ames_room.real_point(r, p))) if p[2] > 0 else None,
                    }
                    for p in _room_points(r)
                ],
                "people": [
                    [
                        asdict(ames_room.seen(r, ames_room.Person(along_m=-r.width_m / 2 + s * r.width_m, height_m=h)))
                        for h in ROOM_HEIGHTS_M
                    ]
                    for s in ROOM_ACROSS
                ],
            }
            for r in ROOM_ROOMS
        ],
        "constants": {name: getattr(ames_room, name) for name in ("PANE_M", "TILE_M", "WINDOW_SHARE", "WINDOW_AT")},
    }


#: The organ pipes: the page's wooden pipe open and capped; the highest tin
#: pipe open and capped; the longest and narrowest with the lowest cut-up in
#: the coldest air (which runs out of resonances); the shortest the widest
#: allows with the highest cut-up in the warmest. Each blown from nearly
#: nothing to the most, at every window's edge the page states and between;
#: its standing waves at eleven places along the sound's column.
PIPES_PIPES = (
    organ_pipes.Pipe(),
    organ_pipes.Pipe(stopped=True),
    organ_pipes.TIN[3],
    organ_pipes.Pipe(length_m=organ_pipes.TIN_LENGTHS_M[3], diameter_m=organ_pipes.TIN_DIAMETERS_M[3], stopped=True),
    organ_pipes.Pipe(length_m=1.2, diameter_m=0.01, cut_up=0.15, air_c=-10.0),
    organ_pipes.Pipe(length_m=0.32, diameter_m=0.08, cut_up=0.45, air_c=40.0, stopped=True),
)
PIPES_PRESSURES = (1.0, 5.0, 12.5, 47.0, 80.0, 112.0, 200.0, 423.0, 430.0, 980.665, 1700.0, 3000.0)
PIPES_ALONG = (0.0, 0.05, 0.1, 0.2, 0.3, 0.45, 0.5, 0.7, 0.85, 0.95, 1.0)
PIPES_HZ = (16.35, 27.5, 145.0, 281.29, 440.0, 523.25, 1046.5, 4186.0)
PIPES_PAIRS = ((145.0, 281.29), (281.29, 562.58), (145.0, 435.06), (440.0, 220.0))


def _pipes_along(p: Any) -> list[float]:
    """Places along the sound's column, from its end beyond the mouth to its
    end beyond the top (the last one the engine's own sum, so it is in range)."""
    return [
        -organ_pipes.mouth_end_m(p) + s * organ_pipes.acoustic_m(p) if s < 1 else p.length_m + organ_pipes.open_end_m(p)
        for s in PIPES_ALONG
    ]


def _pipes_cases(out: dict[str, Any]) -> None:
    out["pipes"] = {
        "constants": {
            name: getattr(organ_pipes, name)
            for name in (
                "SOUND_0C_M_S",
                "KELVIN",
                "GAS_J_KG_K",
                "ATMOSPHERE_PA",
                "OPEN_END",
                "MOUTH",
                "MOUTH_WIDTH",
                "CUT_UP",
                "JET_WAVE",
                "FEWEST_WAVES",
                "MOST_WAVES",
                "MODES",
                "WATER_CM_PA",
                "SHORTEST_M",
                "LONGEST_M",
                "NARROWEST_M",
                "WIDEST_M",
                "SLENDER",
                "LOWEST_CUT_UP",
                "HIGHEST_CUT_UP",
                "COLDEST_C",
                "WARMEST_C",
                "MOST_PA",
                "START_PA",
                "A4_HZ",
                "SEMITONES",
                "A4_NUMBER",
            )
        },
        "pressures": list(PIPES_PRESSURES),
        "pipes": [
            {
                "pipe": asdict(p),
                "figures": [asdict(organ_pipes.figures(p, pa)) for pa in PIPES_PRESSURES],
                "modes": [
                    {
                        "hz": organ_pipes.mode_hz(p, n),
                        "partial": organ_pipes.partial(p, n),
                        "window_pa": list(organ_pipes.window_pa(p, n)),
                        "waves": [organ_pipes.waves(p, n, pa) for pa in PIPES_PRESSURES],
                    }
                    for n in range(1, organ_pipes.MODES + 1)
                ],
                "x": _pipes_along(p),
                "pressure": [[organ_pipes.pressure_share(p, n, x) for x in _pipes_along(p)] for n in (1, 2, 3)],
                "motion": [[organ_pipes.motion_share(p, n, x) for x in _pipes_along(p)] for n in (1, 2, 3)],
            }
            for p in PIPES_PIPES
        ],
        "air_c": [-10.0, 0.0, 20.0, 40.0],
        "sound_m_s": [organ_pipes.sound_m_s(t) for t in (-10.0, 0.0, 20.0, 40.0)],
        "density_kg_m3": [organ_pipes.density_kg_m3(t) for t in (-10.0, 0.0, 20.0, 40.0)],
        "jet_m_s": [organ_pipes.jet_m_s(pa, 20.0) for pa in PIPES_PRESSURES],
        "hz": list(PIPES_HZ),
        "notes": [asdict(organ_pipes.note(hz)) for hz in PIPES_HZ],
        "pairs": [list(pair) for pair in PIPES_PAIRS],
        "cents": [organ_pipes.cents(lo, hi) for lo, hi in PIPES_PAIRS],
    }


#: The balancing forks: the page's build, and burnt back to the rim; the forks
#: straight down, and out from the glass at the widest angle with nothing of
#: the toothpick over it; along the toothpick and above it, where they cannot
#: hang (burnt too); the joint nearest the rim; a steep rest; another fork and
#: toothpick. The tilts at which the centre's height and the handles' ends are
#: written, and the swings: amplitude (degrees) and time (s).
FORKS_BUILDS = (
    balance_forks.ForkBalance(),
    balance_forks.ForkBalance(burnt=True),
    balance_forks.ForkBalance(angle_deg=90.0),
    balance_forks.ForkBalance(crossing_m=0.065, angle_deg=100.0),
    balance_forks.ForkBalance(angle_deg=0.0),
    balance_forks.ForkBalance(angle_deg=-30.0),
    balance_forks.ForkBalance(crossing_m=0.03, angle_deg=-20.0, burnt=True),
    balance_forks.ForkBalance(crossing_m=balance_forks.NEAREST_M),
    balance_forks.ForkBalance(crossing_m=0.065, angle_deg=5.0),
    balance_forks.ForkBalance(
        fork=balance_forks.TableFork(length_m=0.18, mass_kg=0.05, head_m=0.05, head_height_m=0.0),
        toothpick=balance_forks.Toothpick(length_m=0.1, mass_kg=0.001),
        crossing_m=0.08,
        angle_deg=45.0,
        burnt=True,
    ),
)
FORKS_TILTS_DEG = (-90.0, -45.0, -10.0, 0.0, 3.0, 30.0, 90.0, 180.0)
FORKS_SWINGS = ((0.0, 0.0), (5.0, 0.0), (5.0, 0.1), (5.0, 0.37), (15.0, 1.0), (2.0, 2.5))


def _forks_build(b: Any) -> dict[str, Any]:
    tilts = [math.radians(a) for a in FORKS_TILTS_DEG]
    hangs = balance_forks.rest_tilt_rad(b) is not None
    return {
        "build": asdict(b),
        "mass_kg": balance_forks.mass_kg(b),
        "centre_m": list(balance_forks.centre_m(b)),
        "rest_rad": balance_forks.rest_tilt_rad(b),
        "joint": list(balance_forks.joint(b)),
        "handle_end": list(balance_forks.handle_end(b)),
        "toothpick": [list(p) for p in balance_forks.toothpick_ends(b)],
        "heights_m": [balance_forks.centre_height_m(b, a) for a in tilts],
        "placed": [list(balance_forks.placed(balance_forks.handle_end(b), a)) for a in tilts],
        "swing_rad": [balance_forks.swing_rad(b, math.radians(a), t) for a, t in FORKS_SWINGS] if hangs else None,
        "figures": asdict(balance_forks.figures(b)),
    }


def _forks_cases(out: dict[str, Any]) -> None:
    out["forks"] = {
        "constants": {name: getattr(balance_forks, name) for name in ("ANGLE_DEG", "NEAREST_M")},
        "tilts_deg": list(FORKS_TILTS_DEG),
        "swings": [list(s) for s in FORKS_SWINGS],
        "builds": [_forks_build(b) for b in FORKS_BUILDS],
    }


#: The moon walk: the page's walker on Earth (walking); on the Moon at the same
#: pace (past the limit), walking, and past the change but short of the limit;
#: on Mars walking and running; a long-legged runner on Earth; the engine's two
#: corners, the lowest gravity (where the fit is capped at the limit) and the
#: highest. At each, the hip on its arc at the angles below, through the step's
#: ends; the change and the limit over gravities from the lowest through the
#: fit's cap, the worlds and a sixth of Earth's, for three legs; and flights.
MOON_WALKERS = (
    moon_walk.Walker(),
    moon_walk.Walker(gravity_m_s2=moon_walk.MOON_G),
    moon_walk.Walker(gravity_m_s2=moon_walk.MOON_G, speed_m_s=1.0),
    moon_walk.Walker(gravity_m_s2=moon_walk.MOON_G, speed_m_s=1.18),
    moon_walk.Walker(gravity_m_s2=moon_walk.MARS_G),
    moon_walk.Walker(gravity_m_s2=moon_walk.MARS_G, speed_m_s=1.6),
    moon_walk.Walker(leg_m=1.1, speed_m_s=2.5, jump_m_s=2.5),
    moon_walk.Walker(gravity_m_s2=1.0, leg_m=0.3, speed_m_s=0.05, jump_m_s=0.1),
    moon_walk.Walker(gravity_m_s2=25.0, leg_m=1.3, speed_m_s=5.0, jump_m_s=3.0),
)
MOON_ANGLES_DEG = (-20.0, -10.0, 0.0, 7.5, 15.0, 20.0, 35.0)
MOON_GRAVITIES = (1.0, 1.2, 1.25, moon_walk.MOON_G, moon_walk.G / 6, 2.5, moon_walk.MARS_G, 6.0, moon_walk.G, 25.0)
MOON_LEGS = (0.3, 0.9, 1.1)
MOON_PUSHES = (0.1, 0.6, 1.5, 3.0)


def _moon_cases(out: dict[str, Any]) -> None:
    out["moon"] = {
        "constants": {
            name: getattr(moon_walk, name)
            for name in (
                "G",
                "MOON_G",
                "MARS_G",
                "WORLDS",
                "CHANGE_C",
                "CHANGE_K",
                "LIMIT_FROUDE",
                "SUITED_FROUDE",
                "USUAL_PACE_M_S",
                "WALK_SWEEP_RAD",
                "RUN_SWEEP_RAD",
                "RUN_PUSH_M_S",
                "STEP_PANELS",
            )
        },
        "angles_deg": list(MOON_ANGLES_DEG),
        "gravities": list(MOON_GRAVITIES),
        "legs": list(MOON_LEGS),
        "pushes": list(MOON_PUSHES),
        "walkers": [
            {
                "walker": asdict(w),
                "figures": asdict(moon_walk.figures(w)),
                "stride": asdict(moon_walk.stride(w)),
                "arc": [
                    {
                        "hip": moon_walk.hip_speed_m_s(w, math.radians(a)),
                        "push": moon_walk.leg_push(w, math.radians(a)),
                        "energies": list(moon_walk.energies_j_kg(w, math.radians(a))),
                    }
                    for a in MOON_ANGLES_DEG
                ],
            }
            for w in MOON_WALKERS
        ],
        "change": [
            [
                [
                    moon_walk.change_froude(g),
                    moon_walk.change_speed_m_s(g, leg),
                    moon_walk.limit_speed_m_s(g, leg),
                ]
                for leg in MOON_LEGS
            ]
            for g in MOON_GRAVITIES
        ],
        "flights": [[list(moon_walk.flight(p, g)) for g in MOON_GRAVITIES] for p in MOON_PUSHES],
    }


#: The heat picture: the page's table; hot water in a cold room with a warm
#: hand; ice water in a warm room with a cold hand and other skin and water;
#: boiling water in a freezing room seen in the mid-wave band; and everything
#: at the room's temperature in the engine's widest band, where nothing stands
#: out. Every surface from a perfect mirror to a black body, mirroring the room
#: and the hand; Planck's curve from 1 to 30 µm at the room's to a filament's
#: temperature; the share below each wavelength where the series is summed.
THERMAL_SCENES = (
    thermal_image.Scene(),
    thermal_image.Scene(water_c=95.0, room_c=10.0, hand_c=37.0),
    thermal_image.Scene(water_c=0.0, room_c=40.0, hand_c=20.0, skin=0.97, water=0.99),
    thermal_image.Scene(water_c=100.0, room_c=0.0, hand_c=42.0, band=thermal_image.Band(3e-6, 5e-6)),
    thermal_image.Scene(water_c=21.0, room_c=21.0, band=thermal_image.Band(1e-6, 30e-6)),
)
THERMAL_EMISSIVITIES = (0.0, 0.075, 0.5, 0.9, 0.95, 1.0)
THERMAL_WAVELENGTHS_M = (1e-6, 2e-6, 3e-6, 5e-6, 8e-6, 9.434e-6, 10e-6, 14e-6, 20e-6, 30e-6)
THERMAL_TEMPERATURES_K = (100.0, 273.15, 294.15, 307.15, 333.15, 373.15, 1000.0, 2500.0)


def _thermal_cases(out: dict[str, Any]) -> None:
    def scene_case(s: Any) -> dict[str, Any]:
        temps = (s.water_c, s.room_c, s.hand_c)
        return {
            "scene": asdict(s),
            "figures": asdict(thermal_image.figures(s)),
            "room_radiance": thermal_image.room_radiance(s),
            "hand_radiance": thermal_image.hand_radiance(s),
            "band_share": [thermal_image.band_share(thermal_image.kelvin(c), s.band) for c in temps],
            "band_radiance": [thermal_image.band_radiance(thermal_image.kelvin(c), s.band) for c in temps],
            "surfaces": [
                {
                    mirrored: {
                        "seen": thermal_image.seen_radiance(s, e, s.water_c, mirrored),
                        "apparent_c": thermal_image.apparent_c(s, e, s.water_c, mirrored),
                    }
                    for mirrored in ("room", "hand")
                }
                for e in THERMAL_EMISSIVITIES
            ],
        }

    default_band = thermal_image.Band()
    out["thermal"] = {
        "constants": {
            name: getattr(thermal_image, name)
            for name in (
                "PLANCK_H",
                "LIGHT_C",
                "BOLTZMANN_K",
                "C1",
                "C2",
                "SIGMA",
                "ZERO_C",
                "WIEN_X",
                "WIEN_B",
                "PAINT",
                "STEEL_POLISHED",
                "GLASS",
                "WATER",
                "SKIN",
            )
        },
        "cups": {name: asdict(cup) for name, cup in thermal_image.CUPS},
        "emissivities": list(THERMAL_EMISSIVITIES),
        "wavelengths_m": list(THERMAL_WAVELENGTHS_M),
        "temperatures_k": list(THERMAL_TEMPERATURES_K),
        "spectral": [
            [thermal_image.spectral_radiance(w, t_k) for w in THERMAL_WAVELENGTHS_M] for t_k in THERMAL_TEMPERATURES_K
        ],
        # Only where the series is summed: λ·T up to 0.06 m·K.
        "below": [
            [thermal_image.below_share(w, t_k) if w * t_k <= 0.06 else None for w in THERMAL_WAVELENGTHS_M]
            for t_k in THERMAL_TEMPERATURES_K
        ],
        "peak_m": [thermal_image.peak_m(t_k) for t_k in THERMAL_TEMPERATURES_K],
        "exitance": [[thermal_image.exitance_w_m2(t_k, e) for e in (1.0, 0.98)] for t_k in THERMAL_TEMPERATURES_K],
        "apparent_k": [
            thermal_image.apparent_k(thermal_image.band_radiance(t_k, default_band), default_band)
            for t_k in (100.0, 150.0, 307.15, 999.0, 1000.0)
        ],
        "scenes": [scene_case(s) for s in THERMAL_SCENES],
    }


#: The breakfast egg: the page's M egg from the fridge in Zürich; a small one
#: from the room at sea level; an XL one on the Jungfraujoch; the lightest egg,
#: ice-cold, at 5000 m; the heaviest, warm, in St. Moritz; Williams's medium
#: egg at sea level. Each read at six places from the centre to the shell at
#: seven times from naught on; the series' share on a grid of Fourier numbers
#: from its floor up; the air and the water at heights from sea level to the
#: layer's top; Williams's egg in water at 100 °C.
EGG_EGGS = (
    boiled_egg.Egg(),
    boiled_egg.Egg(mass_g=48.0, start_c=20.0, altitude_m=0.0),
    boiled_egg.Egg(mass_g=78.0, start_c=4.0, altitude_m=3454.0),
    # Half a degree, not naught: at 1 s its middle is still the start, and a
    # temperature of 10⁻¹⁴ °C, rounding's, is no figure to compare by its share.
    boiled_egg.Egg(mass_g=30.0, start_c=0.5, altitude_m=5000.0),
    boiled_egg.Egg(mass_g=100.0, start_c=30.0, altitude_m=1822.0),
    boiled_egg.Egg(mass_g=57.0, start_c=4.0, altitude_m=0.0),
)
EGG_SHARES = (0.0, 1e-9, 0.25, boiled_egg.YOLK_EDGE, 0.9, 1.0)
EGG_TIMES_S = (0.0, 1.0, 30.0, 120.0, 300.0, 600.0, 1800.0)
EGG_FOURIERS = (0.0, 1e-6, 1e-4, 0.01, 0.0769, 0.19, 1.0, 5.0)
EGG_HEIGHTS_M = (0.0, 408.0, 1822.0, 3048.0, 3454.0, 5000.0, 11000.0)


#: The forest fire: draws from seeds at both ends of the 32 bits and the
#: exhibit's; fires in the smallest forest, a bare one, a full one, the
#: exhibit's at its density and above its own threshold, a rhombus at one half
#: and the largest forest on either grid; the crossing densities of the chart's
#: smallest and middle forests as the page plants them, short runs and one past
#: 2³² − 1; every forest counted exactly; the sweep of the page's trick on both
#: grids. A forest's places and steps are written as one string each, so a
#: forest of 10 000 places is one line of the file.
FOREST_SEEDS = (0, 1, 1957, 2**31 - 1, 2**31, 2**32 - 1)
FOREST_FIRES = (
    (1, "square", 0.5, 0),
    (6, "square", 0.0, 3),
    (6, "triangular", 1.0, 3),
    (forest_fire.EXHIBIT_SIZE, "square", forest_fire.EXHIBIT_DENSITY, forest_fire.EXHIBIT_SEED),
    (forest_fire.EXHIBIT_SIZE, "square", 0.62, forest_fire.EXHIBIT_SEED),
    (30, "triangular", 0.5, 2**32 - 1),
    (forest_fire.MOST_SIZE, "square", 0.6, 2**31),
    (forest_fire.MOST_SIZE, "triangular", 0.5, 1),
)
FOREST_RUNS = (
    (8, "square", forest_fire.CHART_FORESTS, forest_fire.EXHIBIT_SEED),
    (32, "triangular", forest_fire.CHART_FORESTS, forest_fire.EXHIBIT_SEED),
    (1, "square", 5, 0),
    (64, "square", 12, 2**32 - 6),
    (forest_fire.MOST_SIZE, "triangular", 2, 7),
)
FOREST_DENSITIES = (0.0, 0.3, 0.5, forest_fire.THRESHOLDS["square"], 0.6, 0.75, 1.0)
FOREST_SWEEP = tuple(round(0.30 + 0.02 * k, 2) for k in range(31))


def _forest_cases(out: dict[str, Any]) -> None:
    """The draws, every fire's places and steps, the runs' crossing densities
    with their shares and middles, the exact counts and chances, and
    the sweep."""

    def fire(size: int, lattice: str, density: float, seed: int) -> dict[str, Any]:
        f = forest_fire.burn(size, lattice, density, seed)
        trees = forest_fire.plant(size, density, seed)
        return {
            "size": size,
            "lattice": lattice,
            "density": density,
            "seed": seed,
            "trees": "".join("1" if t else "0" for t in trees),
            "times": ",".join(str(t) for t in f.times),
            "fire": {k: v for k, v in asdict(f).items() if k != "times"},
            "threshold": forest_fire.threshold(size, lattice, seed),
        }

    def run(size: int, lattice: str, forests: int, seed: int) -> dict[str, Any]:
        values = forest_fire.thresholds(size, lattice, forests, seed)
        return {
            "size": size,
            "lattice": lattice,
            "forests": forests,
            "seed": seed,
            "thresholds": list(values),
            "shares": [forest_fire.crossing_share(values, p) for p in FOREST_DENSITIES],
            "half_point": forest_fire.half_point(values),
        }

    def swept(lattice: str) -> dict[str, Any]:
        s = forest_fire.sweep(
            forest_fire.SWEEP_SIZE, lattice, FOREST_SWEEP, forest_fire.SWEEP_FORESTS, forest_fire.EXHIBIT_SEED
        )
        return {"lattice": lattice, "steps": list(s.steps), "shares": list(s.shares)}

    out["forest"] = {
        "constants": {
            name: getattr(forest_fire, name)
            for name in (
                "LATTICES",
                "THRESHOLDS",
                "EXHIBIT_LATTICE",
                "EXHIBIT_SIZE",
                "EXHIBIT_DENSITY",
                "EXHIBIT_SEED",
                "MOST_SIZE",
                "MOST_FORESTS",
                "MOST_EXACT",
                "CHART_SIZES",
                "CHART_FORESTS",
                "SWEEP_SIZE",
                "SWEEP_FORESTS",
            )
        },
        "draws": [{"seed": seed, "draws": list(forest_fire.uniforms(seed, 64))} for seed in FOREST_SEEDS],
        "densities": list(FOREST_DENSITIES),
        "fires": [fire(*f) for f in FOREST_FIRES],
        "runs": [run(*r) for r in FOREST_RUNS],
        "exact": [
            {
                "size": size,
                "lattice": lattice,
                "counts": list(forest_fire.crossing_counts(size, lattice)),
                "chances": [forest_fire.crossing_chance(size, lattice, p) for p in FOREST_DENSITIES],
            }
            for size in range(1, forest_fire.MOST_EXACT + 1)
            for lattice in forest_fire.LATTICES
        ],
        "sweep": {"densities": list(FOREST_SWEEP), "lattices": [swept(lat) for lat in forest_fire.LATTICES]},
    }


#: The random walk: draws from seeds at both ends of the 32 bits and the
#: exhibit's; the exhibit's walks in every dimension, the shortest, the longest
#: from the last seed, short ones that come home; the check's crowds and short
#: ones, one past 2³² − 1; the exact chances at the steps the page reads most
#: (the first few, the checks', both ends) and every fiftieth; the limits. A
#: walk's points are written as one string, so a walk of 4000 steps is one line.
WANDER_SEEDS = (0, 1, random_walk.EXHIBIT_SEED, 2**31 - 1, 2**31, 2**32 - 1)
WANDER_WALKS = (
    *((d, random_walk.EXHIBIT_STEPS, random_walk.EXHIBIT_SEED) for d in random_walk.DIMENSIONS),
    (1, 1, 0),
    (2, 10, 5),
    (3, 40, 2**31),
    (2, random_walk.MOST_STEPS, 2**32 - 1),
    (3, random_walk.MOST_STEPS, 7),
)
WANDER_CROWDS = (
    *((d, random_walk.EXHIBIT_STEPS, random_walk.EXHIBIT_WALKERS, random_walk.EXHIBIT_SEED) for d in (2, 3)),
    (1, 200, 300, 3),
    (2, 50, 20, 2**32 - 6),
    (3, random_walk.MOST_STEPS, 3, 11),
)
WANDER_STEPS = tuple(sorted({0, 1, 2, 3, 4, 5, 6, 10, 11, 20, 999, 1001, *range(0, random_walk.MOST_STEPS + 1, 50)}))


def _wander_cases(out: dict[str, Any]) -> None:
    """The draws, every walk's points with its first return, returns and
    distance, the crowds' first returns, squares, shares and distances, the
    exact chances at the steps sampled, and the limits."""

    def points(path: Any) -> str:
        return ";".join(",".join(str(c) for c in p) for p in path)

    def walked(d: int, steps: int, seed: int) -> dict[str, Any]:
        w = random_walk.walk(d, steps, seed)
        figures = {"first_return": w.first_return, "returns": w.returns, "distance": w.distance}
        return {"dimension": d, "steps": steps, "seed": seed, "path": points(w.path), "walk": figures}

    def crowded(d: int, steps: int, walkers: int, seed: int) -> dict[str, Any]:
        c = random_walk.crowd(d, steps, walkers, seed)
        return {
            "dimension": d,
            "steps": steps,
            "walkers": walkers,
            "seed": seed,
            "first_returns": ",".join(str(f) for f in c.first_returns),
            "squares": ",".join(str(s) for s in c.squares),
            "home": c.home,
            "rms": c.rms,
            "home_by": [random_walk.home_by(c.first_returns, n) for n in (1, 2, steps // 2, steps)],
        }

    def exact(d: int) -> dict[str, Any]:
        most = random_walk.MOST_STEPS
        tables = {
            "home": random_walk.home_chances(d, most),
            "first": random_walk.first_returns(d, most),
            "by": random_walk.returned_by(d, most),
            "visits": random_walk.expected_visits(d, most),
        }
        return {"dimension": d, **{k: [v[n] for n in WANDER_STEPS] for k, v in tables.items()}}

    out["wander"] = {
        "constants": {
            name: getattr(random_walk, name)
            for name in (
                "DIMENSIONS",
                "EXHIBIT_STEPS",
                "EXHIBIT_SEED",
                "EXHIBIT_WALKERS",
                "MOST_STEPS",
                "MOST_WALKERS",
                "LIMIT_HALF_STEPS",
            )
        },
        "draws": [{"seed": seed, "draws": list(random_walk.uniforms(seed, 64))} for seed in WANDER_SEEDS],
        "walks": [walked(*w) for w in WANDER_WALKS],
        "crowds": [crowded(*c) for c in WANDER_CROWDS],
        "steps": list(WANDER_STEPS),
        "exact": [exact(d) for d in random_walk.DIMENSIONS],
        "limits": [random_walk.return_limit(d) for d in random_walk.DIMENSIONS],
        "space_visits": random_walk.space_visits(),
    }


def _egg_cases(out: dict[str, Any]) -> None:
    """Every egg's figures, the cooking, its temperatures and the times to
    each wish, and each wish's first term; the series, the air and the water
    on their own."""

    def times(cook: Any) -> dict[str, Any]:
        return {
            "reach_s": [boiled_egg.reach_s(cook, x, target) for _, x, target in boiled_egg.WISHES],
            "formula_s": [boiled_egg.formula_s(cook, x, target) for _, x, target in boiled_egg.WISHES],
        }

    def egg_case(egg: Any) -> dict[str, Any]:
        cook = boiled_egg.cooking(egg)
        return {
            "egg": asdict(egg),
            "cooking": asdict(cook),
            "figures": asdict(boiled_egg.figures(egg)),
            "temperature_c": [[boiled_egg.temperature_c(cook, x, t) for x in EGG_SHARES] for t in EGG_TIMES_S],
            **times(cook),
        }

    williams = boiled_egg.Cooking(mass_g=57.0, start_c=4.0, water_c=100.0)
    out["egg"] = {
        "constants": {
            name: getattr(boiled_egg, name)
            for name in (
                "DENSITY_G_CM3",
                "DIFFUSIVITY_M2_S",
                "YOLK_SHARE",
                "YOLK_EDGE",
                "SOFT_C",
                "YOLK_THICK_C",
                "YOLK_SET_C",
                "WHITE_BEGINS_C",
                "WHITE_FIRM_C",
                "WISHES",
                "SIZES",
                "PLACES",
                "FRIDGE_C",
                "ROOM_C",
            )
        },
        "shares": list(EGG_SHARES),
        "times_s": list(EGG_TIMES_S),
        "fouriers": list(EGG_FOURIERS),
        "excess": [[boiled_egg.excess_share(x, fo) for x in EGG_SHARES] for fo in EGG_FOURIERS],
        "heights_m": list(EGG_HEIGHTS_M),
        "pressure_pa": [boiled_egg.pressure_pa(h) for h in EGG_HEIGHTS_M],
        "boiling_c": [boiled_egg.boiling_c(h) for h in EGG_HEIGHTS_M],
        "masses_g": [30.0, 48.0, 58.0, 78.0, 100.0],
        "radius_m": [boiled_egg.radius_m(m) for m in (30.0, 48.0, 58.0, 78.0, 100.0)],
        "time_constant_s": [boiled_egg.time_constant_s(m) for m in (30.0, 48.0, 58.0, 78.0, 100.0)],
        "williams": {"cooking": asdict(williams), **times(williams)},
        "eggs": [egg_case(egg) for egg in EGG_EGGS],
    }


#: The three doors: every door count the page offers, every number the host
#: may open, both hosts; single games from seeds at both ends of the 32 bits
#: and the exhibit's, the first, the second and the last game a run may have,
#: drawn and with a pick of the reader's at either end; runs of the exhibit's
#: doors with either host, ten doors all but one opened for the most games, and
#: a few short ones; standard errors at the chances the page shows.
DOORS_SETTINGS = ((3, 1, "knows"), (3, 1, "random"), (10, 8, "knows"), (10, 1, "random"), (6, 4, "random"))
DOORS_SEEDS = (0, monty_hall.EXHIBIT_SEED, 2**32 - 1)
DOORS_INDICES = (0, 1, monty_hall.MOST_GAMES - 1)
DOORS_RUNS = (
    (3, 1, "knows", 1000, monty_hall.EXHIBIT_SEED),
    (3, 1, "random", 1000, monty_hall.EXHIBIT_SEED),
    (10, 8, "random", monty_hall.MOST_GAMES, 2**32 - 1),
    (10, 1, "knows", 250, 0),
    (7, 3, "random", 37, 2**31),
    (4, 2, "knows", 1, 1),
)
DOORS_ERRORS = ((2 / 3, 1), (2 / 3, 100), (2 / 3, 1000), (1 / 3, 669), (0.5, 7), (0.0, 3), (1.0, 3))


def _doors_cases(out: dict[str, Any]) -> None:
    out["doors"] = {
        "constants": {
            name: getattr(monty_hall, name)
            for name in (
                "HOSTS",
                "FEWEST_DOORS",
                "MOST_DOORS",
                "EXHIBIT_DOORS",
                "EXHIBIT_OPENED",
                "EXHIBIT_HOST",
                "EXHIBIT_SEED",
                "MOST_GAMES",
            )
        },
        "counts": [
            {
                "doors": n,
                "opened": k,
                "host": host,
                "count": asdict(monty_hall.count(n, k, host)),
                "chances": asdict(monty_hall.chances(n, k, host)),
            }
            for n in range(monty_hall.FEWEST_DOORS, monty_hall.MOST_DOORS + 1)
            for k in range(1, n - 1)
            for host in monty_hall.HOSTS
        ],
        "errors": [{"p": p, "games": games, "error": monty_hall.standard_error(p, games)} for p, games in DOORS_ERRORS],
        "games": [
            {
                "doors": n,
                "opened": k,
                "host": host,
                "seed": seed,
                "index": index,
                "pick": pick,
                "game": asdict(monty_hall.game(n, k, host, seed, index, pick)),
            }
            for n, k, host in DOORS_SETTINGS
            for seed in DOORS_SEEDS
            for index in DOORS_INDICES
            for pick in (None, 0, n - 1)
        ],
        "runs": [
            {
                "doors": n,
                "opened": k,
                "host": host,
                "games": games,
                "seed": seed,
                "run": _doors_run(n, k, host, games, seed),
            }
            for n, k, host, games, seed in DOORS_RUNS
        ],
    }


def _doors_run(doors: int, opened: int, host: str, games: int, seed: int) -> Any:
    """A run's tallies game by game; the most games thinned as a curve, their
    every tally thirty thousand numbers."""
    run = asdict(monty_hall.play(doors, opened, host, games, seed))
    return thin(run) if games > 1000 else run


#: The sticker album: the chain alone for the exhibit's album, the smallest and
#: the largest with single stickers and with full packets, cut at a target and
#: from a start; the chance to be short before any packet, at the mean, past
#: twice the mean and at Sardy & Velenik's thousand; the groups' packets for the
#: exhibit's album and the ends of the range; the share filled alone, with ten
#: and twenty; packets from seeds at both ends of the 32 bits and the exhibit's,
#: the first, the second and the last packet a collection may open; collections
#: full alone, with ten and with twenty, one stopped short, and none opened.
ALBUM_SPREADS = (
    (680, 5, None, 0),
    (50, 1, None, 0),
    (50, 10, None, 0),
    (1000, 1, None, 0),
    (1000, 10, None, 0),
    (680, 5, 340, 0),
    (680, 5, None, 679),
    (100, 3, 80, 20),
)
ALBUM_TAILS = ((680, 5, 0), (680, 5, 963), (680, 5, 1926), (50, 1, 300), (100, 10, 40), (660, 5, 1000))
ALBUM_EACH = ((680, 5), (50, 1), (50, 10), (100, 3), (1000, 10))
ALBUM_SHARES = ((680, 5, 1, 2000), (680, 5, 10, 400), (50, 10, 20, 30), (1000, 1, 3, 3000))
ALBUM_PACKETS = ((680, 5), (50, 10), (1000, 1))
ALBUM_SEEDS = (0, sticker_album.EXHIBIT_SEED, 2**32 - 1)
ALBUM_INDICES = (0, 1, sticker_album.MOST_ROUNDS * sticker_album.MOST_COLLECTORS - 1)
ALBUM_COLLECTIONS = (
    (680, 5, 1, sticker_album.EXHIBIT_SEED, sticker_album.MOST_ROUNDS),
    (680, 5, 10, sticker_album.EXHIBIT_SEED, sticker_album.MOST_ROUNDS),
    (50, 10, 20, 0, sticker_album.MOST_ROUNDS),
    (1000, 1, 1, 2**32 - 1, 100),
    (50, 1, 3, 7, 0),
)


def _album_cases(out: dict[str, Any]) -> None:
    a = sticker_album
    out["album"] = {
        "constants": {
            name: getattr(a, name)
            for name in (
                "EXHIBIT_STICKERS",
                "EXHIBIT_PACKET",
                "EXHIBIT_COLLECTORS",
                "EXHIBIT_PRICE_CHF",
                "EXHIBIT_SEED",
                "FEWEST_STICKERS",
                "MOST_STICKERS",
                "MOST_PACKET",
                "MOST_COLLECTORS",
                "MOST_ROUNDS",
            )
        },
        "spreads": [
            {"stickers": n, "packet": k, "target": t, "start": s, "spread": asdict(a.spread(n, k, t, s))}
            for n, k, t, s in ALBUM_SPREADS
        ],
        "tails": [{"stickers": n, "packet": k, "packets": p, "beyond": a.beyond(n, k, p)} for n, k, p in ALBUM_TAILS],
        "each": [{"stickers": n, "packet": k, "rounds": list(a.each(n, k))} for n, k in ALBUM_EACH],
        "shares": [
            {"stickers": n, "packet": k, "collectors": m, "rounds": r, "share": thin(list(a.share(n, k, m, r)))}
            for n, k, m, r in ALBUM_SHARES
        ],
        "packets": [
            {"stickers": n, "packet": k, "seed": seed, "index": i, "contents": list(a.contents(n, k, seed, i))}
            for n, k in ALBUM_PACKETS
            for seed in ALBUM_SEEDS
            for i in ALBUM_INDICES
        ],
        "collections": [
            {
                "stickers": n,
                "packet": k,
                "collectors": m,
                "seed": seed,
                "rounds": r,
                "collection": thin(asdict(a.collect(n, k, m, seed, r))),
            }
            for n, k, m, seed, r in ALBUM_COLLECTIONS
        ],
    }


#: The bicycle: the benchmark, without its wheels' spin, without trail and
#: with the trail ahead of the axis, the two-mass skate and the skate with a
#: trail; the roots from standstill (four real ones) past where the weave
#: starts to oscillate, the page's start, either side of both edges and the
#: top; runs that steer back, fall, topple and stand on the skate; polynomials
#: with a double root and of other degrees for the root finder alone.
BICYCLE_SPEEDS = (0.0, 0.3, 1.0, 2.5, 4.29, 4.3, 5.0, 6.02, 6.03, 7.5, 10.0)
BICYCLE_BIKES = {
    "benchmark": bicycle.BENCHMARK,
    "no spin": bicycle.without_spin(bicycle.BENCHMARK),
    "no trail": bicycle.replace(bicycle.BENCHMARK, trail_m=0.0),
    "trail -5 cm": bicycle.replace(bicycle.BENCHMARK, trail_m=-0.05),
    "skate": bicycle.SKATE,
    "skate, trail 4 cm": bicycle.replace(bicycle.SKATE, trail_m=0.04),
}
BICYCLE_RUNS = (
    ("benchmark", 5.0, 20.0, 0.5),
    ("benchmark", 2.0, 5.0, 0.5),
    ("benchmark", 7.5, 60.0, -0.5),
    ("benchmark", 0.0, 2.0, 0.5),
    ("no spin", 5.0, 10.0, 0.5),
    ("skate", 3.5, 10.0, 0.5),
)
BICYCLE_POLYNOMIALS = ((1.0, 0.0, -3.0, 2.0), (2.0, 0.0, -8.0), (1.0, 1.0, -5.0, 3.0, 2.0), (-1.0, 0.5, 0.0, 2.0, 1.0))


def _bicycle_cases(out: dict[str, Any]) -> None:
    def bike_case(name: str, b: Any) -> dict[str, Any]:
        return {
            "name": name,
            "bicycle": asdict(b),
            "matrices": asdict(bicycle.matrices(b)),
            "spin": list(bicycle.spin_coefficients(b)),
            "characteristic": [list(bicycle.characteristic(b, v)) for v in BICYCLE_SPEEDS],
            "eigenvalues": [[list(r) for r in bicycle.eigenvalues(b, v)] for v in BICYCLE_SPEEDS],
            "modes": [asdict(bicycle.modes(b, v)) for v in BICYCLE_SPEEDS],
            "stable": [bicycle.stable(b, v) for v in BICYCLE_SPEEDS],
            "band": [list(p) for p in bicycle.stable_band(b)],
            "figures": [asdict(bicycle.figures(b, v)) for v in (1.0, 5.0, 7.5)],
        }

    out["bicycle"] = {
        "constants": {
            name: getattr(bicycle, name)
            for name in (
                "SPEED_MAX_M_S",
                "SCAN_STEPS",
                "HALVINGS",
                "PUSH_RAD_S",
                "START_SPEED_M_S",
                "FALL_LEAN_RAD",
                "FALL_STEER_RAD",
                "ROOT_ROUNDS",
                "ROOT_SETTLED",
                "REAL_SHARE",
                "BENCHMARK_G",
            )
        },
        "speeds": list(BICYCLE_SPEEDS),
        "bicycles": [bike_case(name, b) for name, b in BICYCLE_BIKES.items()],
        "runs": [
            {
                "bike": name,
                "speed_m_s": v,
                "duration_s": duration,
                "push_rad_s": push,
                "run": thin(asdict(bicycle.run(BICYCLE_BIKES[name], v, duration, push))),
            }
            for name, v, duration, push in BICYCLE_RUNS
        ],
        "polynomials": [
            {"coeffs": list(p), "roots": [list(r) for r in bicycle.polynomial_roots(p)]} for p in BICYCLE_POLYNOMIALS
        ],
    }


#: The blind spot: the page's card; the left eye; a point for a dot; the
#: widest dot that fits and one too wide; the smallest separation with a
#: point and the largest with the widest dot; a dot nearly at the cross. Each
#: seen from distances inside its range, just inside and outside the page's
#: ends (not on them, where a last bit decides the verdict) and far either
#: side; the rectangle measured at widths from a small screen's to a large one's.
BLINDSPOT_CARDS = (
    blind_spot.BlindSpot(),
    blind_spot.BlindSpot(eye="left"),
    blind_spot.BlindSpot(dot_mm=0.0),
    blind_spot.BlindSpot(dot_mm=27.0),
    blind_spot.BlindSpot(dot_mm=28.0, eye="left"),
    blind_spot.BlindSpot(separation_mm=10.0, dot_mm=0.0),
    blind_spot.BlindSpot(separation_mm=300.0, dot_mm=60.0),
    blind_spot.BlindSpot(separation_mm=30.0, dot_mm=29.5),
)
BLINDSPOT_DISTANCES_MM = (20.0, 150.0, 255.0, 256.0, 288.0, 333.0, 335.0, 500.0, 1100.0)
BLINDSPOT_CARD_PX = (100.0, blind_spot.guessed_card_px(), 535.0, 900.0)


def _blindspot_cases(out: dict[str, Any]) -> None:
    def card_case(b: Any) -> dict[str, Any]:
        return {
            "card": asdict(b),
            "figures": asdict(blind_spot.figures(b)),
            "range_mm": blind_spot.range_mm(b),
            "largest_dot_mm": blind_spot.largest_dot_mm(b.separation_mm),
            "vanish_mm": blind_spot.vanish_distance_mm(b.separation_mm),
            "side": blind_spot.side(b.eye),
            "covered": [blind_spot.covered(b, d) for d in BLINDSPOT_DISTANCES_MM],
            "span_deg": [list(blind_spot.dot_span_deg(b, d)) for d in BLINDSPOT_DISTANCES_MM],
            "angle_deg": [blind_spot.angle_deg(b.separation_mm, d) for d in BLINDSPOT_DISTANCES_MM],
        }

    out["blindspot"] = {
        "constants": {
            name: getattr(blind_spot, name)
            for name in (
                "DISC_DEG",
                "DISC_BELOW_DEG",
                "SPOT_WIDTH_DEG",
                "SPOT_HEIGHT_DEG",
                "CARD_WIDTH_MM",
                "CARD_HEIGHT_MM",
                "CSS_MM_PER_PX",
                "EYES",
            )
        },
        "chord_half_deg": blind_spot.chord_half_deg(),
        "spot_edges_deg": list(blind_spot.spot_edges_deg()),
        "guessed_card_px": blind_spot.guessed_card_px(),
        "distances_mm": list(BLINDSPOT_DISTANCES_MM),
        "spot_on_screen_mm": [blind_spot.spot_on_screen_mm(d) for d in BLINDSPOT_DISTANCES_MM],
        "card_px": list(BLINDSPOT_CARD_PX),
        "mm_per_px": [blind_spot.mm_per_px(px) for px in BLINDSPOT_CARD_PX],
        "card_short_px": [blind_spot.card_short_px(px) for px in BLINDSPOT_CARD_PX],
        "cards": [card_case(b) for b in BLINDSPOT_CARDS],
    }


#: How many in the jar: every jar the page offers and both ends of the fit,
#: the scatter, band and chance at crowds of one to the most; Φ either side of
#: its reach and across it; crowds from seeds at both ends of the 32 bits and
#: the exhibit's, the most people and one; middles of short lists, odd and
#: even; the trick's thousand crowds of a hundred and small ones.
GUESS_COUNTS = (*crowd_guess.JARS, 1000, crowd_guess.MOST)
GUESS_SIZES = (1, 2, 10, 100, 1000, crowd_guess.MOST_GUESSES)
GUESS_SHARES = (0.01, 0.05, 0.5)
GUESS_PHI = (-9.0, -8.0, -4.0, -3.0, -1.0, -0.1, 0.0, 0.3, 1.0, 2.5, 5.0, 7.999, 8.0, 9.0)
GUESS_RUNS = (
    (crowd_guess.EXHIBIT_JAR, crowd_guess.MOST_GUESSES, crowd_guess.EXHIBIT_SEED),
    (54, 1000, 0),
    (5897, 1000, 2**32 - 1),
    (139, 1, 2**31),
    (crowd_guess.MOST, 300, 1),
)
GUESS_PREFIXES = (1, 2, 3, 10, 100, 101, 1000, 1101, crowd_guess.MOST_GUESSES)
GUESS_CROWDS = (
    (crowd_guess.EXHIBIT_JAR, 100, 1000, crowd_guess.EXHIBIT_SEED),
    (139, 100, 1000, crowd_guess.EXHIBIT_SEED),
    (54, 1, 5, 7),
    (5897, 7, 3, 2**32 - 1),
)
GUESS_LISTS = ((1.0,), (2.0, 1.0), (3.0, 1.0, 2.0), (5.0, 5.0, 5.0, 5.0), (1.0, 1_000_000.0), (659.0, 83.0, 2000.5))


def _guess_run(count: int, n: int, seed: int) -> dict[str, Any]:
    """A crowd's guesses (thinned when long) and the middles of its first few,
    which read every guess."""
    gs = crowd_guess.guesses(count, n, seed)
    return {
        "count": count,
        "n": n,
        "seed": seed,
        "guesses": thin(list(gs)),
        "prefixes": [k for k in GUESS_PREFIXES if k <= n],
        "middles": [asdict(crowd_guess.middles(gs[:k])) for k in GUESS_PREFIXES if k <= n],
        "beaten": [crowd_guess.beaten(gs, e, count) for e in (count, gs[0], 2 * count)],
    }


def _guess_cases(out: dict[str, Any]) -> None:
    out["guess"] = {
        "constants": {
            name: getattr(crowd_guess, name)
            for name in (
                "JARS",
                "FEWEST",
                "MOST",
                "EXHIBIT_JAR",
                "EXHIBIT_SEED",
                "MOST_GUESSES",
                "MOST_DRAWN",
                "MU_SLOPE",
                "MU_OFFSET",
                "SIGMA_SLOPE",
                "SIGMA_OFFSET",
                "GALTON_GUESSES",
                "GALTON_MEDIAN_LB",
                "GALTON_OX_LB",
                "GALTON_MEAN_LB",
                "ARCHIVE_MEDIAN_LB",
                "ARCHIVE_OX_LB",
            )
        },
        "jars": [
            {
                "count": j,
                "crowd": asdict(crowd_guess.crowd(j)),
                "scatter": [crowd_guess.scatter(j, n) for n in GUESS_SIZES],
                "band": [list(crowd_guess.band(j, n)) for n in GUESS_SIZES],
                "within": [[crowd_guess.within(j, n, share) for share in GUESS_SHARES] for n in GUESS_SIZES],
            }
            for j in GUESS_COUNTS
        ],
        "sizes": list(GUESS_SIZES),
        "shares": list(GUESS_SHARES),
        "phi": [{"x": x, "phi": crowd_guess.normal_cdf(x)} for x in GUESS_PHI],
        "errors": [
            {"estimate": e, "truth": t, "error": crowd_guess.error(e, t)}
            for e, t in ((1207, 1198), (1208, 1197), (1197, 1197), (83, 659), (0.5, 3))
        ],
        "middles": [{"values": list(v), "middles": asdict(crowd_guess.middles(v))} for v in GUESS_LISTS],
        "runs": [_guess_run(*run) for run in GUESS_RUNS],
        "crowds": [
            {"count": c, "size": s, "number": k, "seed": seed, "medians": thin(list(crowd_guess.crowds(c, s, k, seed)))}
            for c, s, k, seed in GUESS_CROWDS
        ],
    }


#: When the ice holds: the page's lake; under the page's snow; still air at
#: the mildest frost for a day; a strong wind at the coldest for the longest;
#: the deepest snow the engine takes; a wind between the page's steps. Each
#: read at times from naught to sixty days, and its ice's top at thicknesses
#: from naught to a metre and a half; Neumann's series and λ across their
#: range, from a Stefan number past the first bracket; the review's ice.
ICE_LAKES = (
    lake_ice.Lake(),
    lake_ice.Lake(snow_m=lake_ice.SNOW_M),
    lake_ice.Lake(air_c=-1.0, days=1.0, wind_w_m2_k=10.0),
    lake_ice.Lake(air_c=-30.0, days=60.0, wind_w_m2_k=25.0),
    lake_ice.Lake(air_c=-20.0, days=3.5, snow_m=0.2, wind_w_m2_k=25.0),
    lake_ice.Lake(air_c=-5.0, days=30.0, snow_m=0.05, wind_w_m2_k=12.3),
)
ICE_TIMES_D = (0.0, 0.01, 0.5, 1.0, 7.0, 30.0, 60.0)
ICE_THICKNESSES_M = (0.0, 0.001, 0.0478, 0.15, 0.5, 1.5)
ICE_LAMBDAS = (0.0, 1e-3, 0.05, 0.17, 0.3, 0.5, 1.0, 2.0, 3.0)
ICE_STEFANS = (1e-4, 0.006, 0.0615, 0.184, 1.0, 10.0, 50.0)


def _ice_cases(out: dict[str, Any]) -> None:
    """Every lake's figures and its ice by each law at each time; the series,
    λ, the snow's conductivity and the rule's coefficients."""

    def lake_case(lake: Any) -> dict[str, Any]:
        times = [d * lake_ice.DAY_S for d in ICE_TIMES_D]
        return {
            "lake": asdict(lake),
            "figures": asdict(lake_ice.figures(lake)),
            "resistance": lake_ice.resistance(lake),
            "thickness_m": [lake_ice.thickness_m(lake, t) for t in times],
            "stefan_m": [lake_ice.stefan_m(lake.air_c, t) for t in times],
            "neumann_m": [lake_ice.neumann_m(lake.air_c, t) for t in times],
            "rule_m": [lake_ice.rule_m(lake, t) for t in times],
            "top_c": [lake_ice.top_c(lake, h) for h in ICE_THICKNESSES_M],
        }

    review = lake_ice.Ice(
        conductivity_w_m_k=9.828 * math.exp(-0.0057 * 273.15), density_kg_m3=917.0, fusion_j_kg=3.88 * 86400
    )
    out["ice"] = {
        "constants": {
            "ICE": asdict(lake_ice.ICE),
            **{
                name: getattr(lake_ice, name)
                for name in (
                    "ICE_DENSITY_KG_M3",
                    "ICE_CONDUCTIVITY_W_M_K",
                    "ICE_HEAT_J_KG_K",
                    "FUSION_J_KG",
                    "FREEZING_C",
                    "DAY_S",
                    "SNOW_DENSITY_KG_M3",
                    "SNOW_K_FACTOR",
                    "SNOW_K_EXPONENT",
                    "SNOW_M",
                    "WIND_MIN_W_M2_K",
                    "WIND_MAX_W_M2_K",
                    "WIND_W_M2_K",
                    "WINDY_LAKE_IN",
                    "SNOWY_LAKE_IN",
                    "INCH_M",
                    "FAHRENHEIT_PER_K",
                    "OPEN_LOW_M",
                    "OPEN_HIGH_M",
                    "AIR_MIN_C",
                    "AIR_MAX_C",
                    "DAYS_MIN",
                    "DAYS_MAX",
                    "SNOW_MAX_M",
                )
            },
        },
        "times_d": list(ICE_TIMES_D),
        "thicknesses_m": list(ICE_THICKNESSES_M),
        "lambdas": list(ICE_LAMBDAS),
        "series": [lake_ice.neumann_series(lam) for lam in ICE_LAMBDAS],
        "stefans": list(ICE_STEFANS),
        "lambda": [lake_ice.neumann_lambda(st) for st in ICE_STEFANS],
        "review": {"ice": asdict(review), "coefficient": lake_ice.stefan_coefficient(review)},
        "snow": [{"density": d, "k": lake_ice.snow_conductivity(d)} for d in (50.0, 100.0, 300.0, 500.0, 916.2)],
        "rule": [lake_ice.rule_coefficient(s) for s in (0.0, lake_ice.SNOW_M)],
        "lakes": [lake_case(lake) for lake in ICE_LAKES],
    }


#: The dancing hose: the page's hose, a short one, one without gravity and the
#: longest; Beck's column, the literature's hanging pipe and two more pipes in
#: numbers alone, at rest, below, at and past their crossing; the page's hose
#: followed through its flows; runs without water, calmed, whipping and lying
#: flat; one stretch of steps nudged the other way.
HOSE_HOSES = {
    "page": water_hose.Hose(),
    "short": water_hose.Hose(length_m=0.5),
    "flat": water_hose.Hose(gravity_m_s2=0.0),
    "longest": water_hose.Hose(length_m=water_hose.LENGTH_MAX_M),
}
HOSE_NUMBERS = ((0.0, 0.0, 4.0), (0.142, 18.9, 6.2), (0.2, 0.0, 12.0), (0.5776, 53.8, 0.0), (0.5776, 53.8, 14.5))
HOSE_CRITICAL = ((0.0, 0.0), (0.142, 18.9), (0.2, 0.0), (0.9, 100.0))
HOSE_FLOWS = (0.0, 10.0, 40.0, 74.0, 95.0, 96.0, 150.0)
HOSE_RUNS = (("page", 0.0, 4.0), ("page", 40.0, 2.0), ("page", 120.0, 4.0), ("flat", 80.0, 3.0))


def _hose_numbers(h: Any) -> dict[str, Any]:
    return {
        "water_kg_m": water_hose.water_kg_m(h),
        "beta": water_hose.mass_ratio(h),
        "gamma": water_hose.gravity_parameter(h),
        "u_per_m_s": water_hose.u_per_m_s(h),
        "time_scale_per_s": water_hose.time_scale_per_s(h),
        "speed_m_s": [water_hose.speed_m_s(h, q) for q in HOSE_FLOWS],
        "u": [water_hose.flow_u(h, q) for q in HOSE_FLOWS],
        "thrust_n": [water_hose.thrust_n(h, q) for q in HOSE_FLOWS],
        "flow_l_min": [water_hose.flow_l_min(h, u) for u in (1.0, 14.0)],
    }


def _hose_cases(out: dict[str, Any]) -> None:
    page = HOSE_HOSES["page"]
    beta, gamma = water_hose.mass_ratio(page), water_hose.gravity_parameter(page)
    f = water_hose.rhs(beta, gamma, 17.0)
    stretch = water_hose.advance(f, water_hose.nudged(page, water_hose.at_rest(), -1.0), 777)
    out["hose"] = {
        "constants": {
            name: getattr(water_hose, name)
            for name in (
                "MODES",
                "WATER_KG_M3",
                "M3_S_PER_L_MIN",
                "START_FLOW_L_MIN",
                "FLOW_MAX_L_MIN",
                "LENGTH_MIN_M",
                "LENGTH_MAX_M",
                "BEAM_HALVINGS",
                "GAUSS_NODES",
                "GAUSS_PANELS",
                "ROOT_ROUNDS",
                "ROOT_SETTLED",
                "AXIS_SHARE",
                "U_WALK",
                "GROWING",
                "U_MAX",
                "CRITICAL_HALVINGS",
                "STEP_TAU",
                "CAP_SLOPE",
                "NUDGE_M_S",
            )
        },
        "roots": [water_hose.beam_root(r) for r in range(1, water_hose.MODES + 1)],
        "modes": [asdict(water_hose.mode(r)) for r in range(1, water_hose.MODES + 1)],
        "values": [list(water_hose.mode_values(water_hose.mode(r), xi)) for r in (1, 4, 8) for xi in (0.0, 0.37, 1.0)],
        "gauss": [list(v) for v in water_hose.gauss_legendre(water_hose.GAUSS_NODES)],
        # Without ∫φᵢφⱼ, whose naughts off the diagonal are rounding alone.
        "integrals": {k: v for k, v in asdict(water_hose.modal_integrals()).items() if k != "e"},
        "flows": list(HOSE_FLOWS),
        "hoses": [
            {
                "name": name,
                "hose": asdict(h),
                "numbers": _hose_numbers(h),
                "figures": [asdict(water_hose.figures(h, q)) for q in (0.0, 120.0)],
            }
            for name, h in HOSE_HOSES.items()
        ],
        "page_figures": [asdict(water_hose.figures(page, q)) for q in (40.0, 95.0)],
        "eigenvalues": [
            {"numbers": list(n), "roots": [list(r) for r in water_hose.eigenvalues(*n)]} for n in HOSE_NUMBERS
        ],
        "determinant": [
            list(water_hose.determinant(*water_hose.matrices(0.3, 10.0, 5.0), s)) for s in ((1.0, 2.0), (-3.0, 40.0))
        ],
        "critical": [{"numbers": list(n), "u_cr": water_hose.critical_speed(*n)} for n in HOSE_CRITICAL],
        "loci": [
            [list(r) for r in row]
            for row in water_hose.loci(beta, gamma, tuple(water_hose.flow_u(page, q) for q in HOSE_FLOWS))
        ],
        "runs": [
            {"hose": name, "flow": q, "duration_s": d, "run": thin(asdict(water_hose.run(HOSE_HOSES[name], q, d)))}
            for name, q, d in HOSE_RUNS
        ],
        "stretch": {"u": 17.0, "steps": 777, "side": -1.0, "state": list(stretch)},
        "deflection": [list(water_hose.deflection(stretch, xi)) for xi in (0.0, 0.5, 1.0)],
    }


#: The spikes in the ferrofluid: every fluid from no field past its onset to
#: the page's most (17.2 and 17.3 mT either side of the thick one's 17.22, 25
#: just past the thin one's 24.8); the Langevin functions either side of their
#: series' edge; growth across and outside the band, with viscosity and
#: without; the rise up from the seed, down to it, saturating and standing.
FERRO_FIELDS_MT = (0.0, 0.5, 10.0, 17.2, 17.3, 20.0, 25.0, 30.0, 40.0)
FERRO_XS = (0.0, 0.01, 0.0999, 0.1, 0.5, 1.6, 5.0, 40.0)
FERRO_H_A_M = (0.0, 100.0, 5000.0, 1e5)
FERRO_WAVELENGTHS_MM = (2.0, 4.0, 8.0, 9.98, 12.0, 20.0, 40.0)
FERRO_RISES = ((1e-3, 30.0, 0.016), (0.5, 30.0, 0.1), (0.9, -4.0, 0.5), (1e-3, -4.0, 1.0), (0.2, 300.0, 10.0))


def _ferrofluid_field(name: str, field_mt: float) -> dict[str, Any]:
    fluid = ferrofluid.FLUIDS[name]
    b = field_mt / 1000
    pull = ferrofluid.pull_pa(fluid, b)
    ks = [2 * math.pi / (mm / 1000) for mm in FERRO_WAVELENGTHS_MM]
    edges = ferrofluid.band(fluid, pull)
    return {
        "field_mt": field_mt,
        "figures": asdict(ferrofluid.figures(ferrofluid.Dish(name, field_mt))),
        "inside": [ferrofluid.inside_a_m(fluid, b, law) for law in ferrofluid.LAWS],
        "pull": [ferrofluid.pull_pa(fluid, b, law) for law in ferrofluid.LAWS],
        "band": None if edges is None else list(edges),
        "viscous": [ferrofluid.growth_per_s(fluid, pull, k) for k in ks],
        "ideal": [ferrofluid.growth_per_s(fluid, pull, k, viscous=False) for k in ks],
    }


def _ferrofluid_cases(out: dict[str, Any]) -> None:
    """Every fluid's onsets and, at each field, its figures, its ``H`` and pull
    by either law, its band and the growth at seven wavelengths; the Langevin
    functions, the laws, water's ripple, the spikes' distance and the rise."""
    thick = ferrofluid.FLUIDS["thick"]
    water = (ferrofluid.WATER_DENSITY_KG_M3, ferrofluid.WATER_TENSION_N_M)
    out["ferrofluid"] = {
        "constants": {
            "FLUIDS": {name: asdict(f) for name, f in ferrofluid.FLUIDS.items()},
            **{
                name: getattr(ferrofluid, name)
                for name in (
                    "MU0",
                    "LAWS",
                    "FLUID_NAMES",
                    "WATER_DENSITY_KG_M3",
                    "WATER_TENSION_N_M",
                    "FIELD_MAX_MT",
                    "SEED",
                    "SINK_PER_S",
                )
            },
        },
        "xs": list(FERRO_XS),
        "chord": [ferrofluid.chord(x) for x in FERRO_XS],
        "tangent": [ferrofluid.tangent(x) for x in FERRO_XS],
        "h_a_m": list(FERRO_H_A_M),
        "magnetisation": [
            [ferrofluid.magnetisation_a_m(thick, h, law) for law in ferrofluid.LAWS] for h in FERRO_H_A_M
        ],
        "ratio": [[ferrofluid.permeability_ratio(thick, h, law) for law in ferrofluid.LAWS] for h in FERRO_H_A_M],
        "water": [ferrofluid.slowest_ripple_m(*water), ferrofluid.capillary_length_m(*water)],
        "spike": ferrofluid.spike_distance_m(0.01),
        "wavelengths_mm": list(FERRO_WAVELENGTHS_MM),
        "rises": [{"a": a, "rate": r, "dt": dt, "next": ferrofluid.rise(a, r, dt)} for a, r, dt in FERRO_RISES],
        "fluids": [
            {
                "name": name,
                "onset": [ferrofluid.onset_t(ferrofluid.FLUIDS[name], law) for law in ferrofluid.LAWS],
                "critical_pull": ferrofluid.critical_pull_pa(ferrofluid.FLUIDS[name]),
                "fields": [_ferrofluid_field(name, mt) for mt in FERRO_FIELDS_MT],
            }
            for name in ferrofluid.FLUID_NAMES
        ],
    }


#: The hollow face: the page's mask and the raised face lit from above; the
#: nearest eye and the farthest, lit both ways. Each one's figures and the
#: turn's curve over the arc; at views from one end of the arc to the other,
#: what the eye reads, the picture and the cells' brightness (every
#: ``MASK_STRIDE``-th point and cell); the grid itself, the cells' fronts
#: either side, the profile, the eyes, a turned point, the lamps and the gap's
#: curve at three views.
MASK_MASKS = (
    hollow_face.Mask(),
    hollow_face.Mask(hollow=False, light="above"),
    hollow_face.Mask(distance_m=1.0, light="above"),
    hollow_face.Mask(distance_m=20.0, hollow=False),
)
#: Not straight on itself: there the turns are a symmetric sum's rounding,
#: some 10⁻¹⁶°, which no relative tolerance can hold.
MASK_VIEWS_DEG = (-35.0, -12.5, 0.5, 7.0, 20.0, 35.0)
MASK_STRIDE = 29
MASK_TURNS_DEG = (-70.0, 0.0, 33.0)


def _mask_view(m: Any, view_deg: float) -> dict[str, Any]:
    view = math.radians(view_deg)
    fronts = hollow_face.normals(hollow_face.shown(m.hollow))
    towards = hollow_face.light_direction(m.light)
    return {
        "seen": asdict(hollow_face.seen(m, view_deg)),
        "picture": [list(p) for p in hollow_face.picture(m, view)[::MASK_STRIDE]],
        "brightness": [hollow_face.brightness(n, towards) for n in fronts[::MASK_STRIDE]],
    }


def _mask_cases(out: dict[str, Any]) -> None:
    points = hollow_face.mesh()
    out["mask"] = {
        "constants": {
            name: getattr(hollow_face, name)
            for name in (
                "HALF_WIDTH_M",
                "HALF_HEIGHT_M",
                "DOME_M",
                "FEATURES",
                "EYES",
                "NOSE_TIP",
                "ROWS",
                "COLUMNS",
                "PROFILE_ROW",
                "PANE_M",
                "ARC_DEG",
                "PATH_STEP_DEG",
                "LIGHT_DEG",
                "LIGHTS",
                "DISTANCE_MIN_M",
                "DISTANCE_MAX_M",
                "GAP_STEPS",
            )
        },
        "stride": MASK_STRIDE,
        "views_deg": list(MASK_VIEWS_DEG),
        "turns_deg": list(MASK_TURNS_DEG),
        "count": len(points),
        "mesh": [list(p) for p in points[::MASK_STRIDE]],
        "fronts": [
            [list(n) for n in hollow_face.normals(hollow_face.shown(side))[::MASK_STRIDE]] for side in (True, False)
        ],
        "profile": [list(p) for p in hollow_face.profile()],
        "eyes": [list(p) for p in hollow_face.eye_points()],
        "steepest": hollow_face.steepest_slope(),
        "turned": [list(hollow_face.turned(points[700], math.radians(t))) for t in MASK_TURNS_DEG],
        "lamps": [list(hollow_face.light_direction(light)) for light in hollow_face.LIGHTS],
        "gaps": [thin([list(c) for c in hollow_face.gap_path_arcmin(v)]) for v in (0.0, 20.0, 35.0)],
        "masks": [
            {
                "mask": asdict(m),
                "figures": asdict(hollow_face.figures(m)),
                "path": thin([list(c) for c in hollow_face.turn_path_deg(m.distance_m)]),
                "views": [_mask_view(m, v) for v in MASK_VIEWS_DEG],
            }
            for m in MASK_MASKS
        ],
    }


#: Coriolis at the billiard table: the page's rolling half-ball shot; stun,
#: draw and between at other cuts; the full hit stopped (no slip, no run),
#: followed and drawn; the widest cut, the cue's ends, the slowest and fastest
#: balls and the softest and roughest cloths.
BILLIARDS_SHOTS = (
    billiards.Shot(),
    billiards.Shot(cut_deg=40.0, tip=0.0),
    billiards.Shot(cut_deg=30.0, tip=-0.4),
    billiards.Shot(cut_deg=12.5, tip=0.15),
    billiards.Shot(cut_deg=0.0, tip=0.0),
    billiards.Shot(cut_deg=0.0, tip=0.4),
    billiards.Shot(cut_deg=0.0, tip=-0.5),
    billiards.Shot(cut_deg=85.0, tip=0.5, speed_m_s=6.0, friction=0.05),
    billiards.Shot(cut_deg=60.0, tip=-0.5, speed_m_s=0.1, friction=0.6),
    billiards.Shot(cut_deg=28.13, tip=0.4, speed_m_s=3.5, friction=0.3),
)
#: When each ball is asked where it is, as shares of its slide and past it, s.
BILLIARDS_SHARES = (0.0, 0.25, 0.5, 1.0)
BILLIARDS_AFTER_S = (0.5, 3.0)


def _billiards_places(r: Any) -> list[list[float]]:
    times = [r.slide_s * share for share in BILLIARDS_SHARES] + [r.slide_s + t for t in BILLIARDS_AFTER_S]
    return [list(billiards.position(r, t)) for t in times]


def _billiards_cases(out: dict[str, Any]) -> None:
    shots = []
    for s in BILLIARDS_SHOTS:
        h = billiards.hit(s)
        shots.append(
            {
                "shot": asdict(s),
                "hit": asdict(h),
                "cue_places": _billiards_places(h.cue),
                "target_places": _billiards_places(h.target),
                "figures": asdict(billiards.figures(s)),
            }
        )
    out["billiards"] = {
        "constants": {
            name: getattr(billiards, name)
            for name in (
                "G",
                "BALL_DIAMETER_M",
                "CLOTH_FRICTION",
                "ROLLING_TIP",
                "TIP_LIMIT",
                "SPIN_PER_TIP",
                "CUT_MAX_DEG",
            )
        },
        "spins": [billiards.spin_ratio(tip) for tip in (-0.5, -0.4, 0.0, 0.1, 0.4, 0.5)],
        "headings": [billiards.heading_deg(x, y) for x, y in ((0.0, 0.0), (1.0, 0.0), (0.3, -2.0), (-1.0, 1.0))],
        "shots": shots,
    }


#: Galileo's bells: the page's track; a groove half the ball wide; the shortest
#: and steepest track with the smallest ball in its widest groove, the lightest;
#: the longest and gentlest with the largest ball, the heaviest; one between.
RAMP_RAMPS = (
    galileo_ramp.Ramp(),
    galileo_ramp.Ramp(groove_m=0.02),
    galileo_ramp.Ramp(angle_deg=10.0, length_m=0.5, ball_m=0.01, groove_m=0.009, mass_kg=0.01),
    galileo_ramp.Ramp(angle_deg=0.5, length_m=6.0, ball_m=0.1, mass_kg=5.0),
    galileo_ramp.Ramp(angle_deg=7.3, length_m=3.7, ball_m=0.025, groove_m=0.011, mass_kg=1.3),
)
#: Bells dragged out of any order a rule gives, as shares of the track.
RAMP_DRAGGED = (0.03, 0.1, 0.13, 0.6, 1.0)
#: When the ball is asked where it is, as shares of the run: before it, on the
#: way, either side of the foot (and the top, pushed), and long after.
RAMP_TIMES = (0.0, 0.1, 0.5, 0.999, 1.0, 1.001, 1.5, 2.0, 2.5)


def _ramp_bells(r: Any) -> list[tuple[float, ...]]:
    return [
        *(galileo_ramp.even_bells(r, n) for n in (1, 5, 6, 7)),
        *(galileo_ramp.equal_bells(r, n) for n in (6, 7)),
        tuple(r.length_m * share for share in RAMP_DRAGGED),
    ]


def _ramp_cases(out: dict[str, Any]) -> None:
    tracks = []
    for r in RAMP_RAMPS:
        times = [galileo_ramp.run_s(r) * share for share in RAMP_TIMES]
        tracks.append(
            {
                "ramp": asdict(r),
                "times": times,
                "places": [[galileo_ramp.place_m(r, t, p) for t in times] for p in (False, True)],
                "speeds": [[galileo_ramp.speed_m_s(r, t, p) for t in times] for p in (False, True)],
                "bells": [
                    {
                        "bells": list(b),
                        "figures": asdict(galileo_ramp.figures(r, b)),
                        "rings": [[asdict(g) for g in galileo_ramp.rings(r, b, p)] for p in (False, True)],
                    }
                    for b in _ramp_bells(r)
                ],
            }
        )
    out["ramp"] = {
        "constants": {
            name: getattr(galileo_ramp, name)
            for name in (
                "LEAST_ANGLE_DEG",
                "MOST_ANGLE_DEG",
                "SHORTEST_M",
                "LONGEST_M",
                "WIDEST_GROOVE",
                "LIGHTEST_KG",
                "HEAVIEST_KG",
                "CLOSEST_M",
                "RING_S",
            )
        },
        "bell_hz": [galileo_ramp.bell_hz(k) for k in range(len(galileo_ramp.BELL_NOTES))],
        "since_s": [0.0, 0.1, 0.3, 1.0, 5.0],
        "ring_level": [galileo_ramp.ring_level(t) for t in (0.0, 0.1, 0.3, 1.0, 5.0)],
        "tracks": tracks,
    }


#: The warm front: the page's two depths with its air; the shallowest and the
#: deepest channel, the coldest and the warmest air, the least and the most
#: contrast, a dew point at the air's temperature and one 20 K below; a channel
#: whose cloud base lies just above its cold air's top. Each asked where its
#: fronts are at shares of the way to the wall, and its lifted air at heights.
FRONT_FRONTS = (
    warm_front.Front(),
    warm_front.Front(depth_m=warm_front.TANK_M),
    warm_front.Front(depth_m=0.1, warm_c=0.0, contrast_k=20.0, dew_c=-20.0),
    warm_front.Front(depth_m=5000.0, warm_c=35.0, contrast_k=0.5, dew_c=35.0),
    warm_front.Front(depth_m=750.0, warm_c=28.0, contrast_k=3.5, dew_c=21.0),
    warm_front.Front(dew_c=12.0),
)
FRONT_SHARES = (0.0, 0.001, 0.25, 0.5, 0.999, 1.0, 1.5, 3.0)
FRONT_HEIGHTS_M = (0.0, 0.25, 1.0, 627.0, 1000.0, 2500.0)
#: Warm air and dew point, °C: saturated, a kelvin apart, Lawrence's parcel,
#: the widest spread at either end of the warm air's range.
FRONT_SPREADS = ((20.0, 20.0), (20.0, 19.0), (15.0, 11.5774278), (35.0, 15.0), (0.0, -20.0))


def _front_cases(out: dict[str, Any]) -> None:
    def front_case(f: Any) -> dict[str, Any]:
        times = [warm_front.wall_s(f) * share for share in FRONT_SHARES]
        return {
            "front": asdict(f),
            "figures": asdict(warm_front.figures(f)),
            "mean_k": warm_front.mean_k(f),
            "times_s": times,
            "front_m": [warm_front.front_m(f, t) for t in times],
            "parcel_c": [list(warm_front.parcel_c(f, h)) for h in FRONT_HEIGHTS_M],
        }

    out["front"] = {
        "constants": {
            name: getattr(warm_front, name)
            for name in (
                "KELVIN",
                "C_P_DRY_J_KG_K",
                "DEW_LAPSE_K_M",
                "FROUDE",
                "LENGTH_DEPTHS",
                "TANK_M",
                "WEATHER_M",
                "SCALES",
                "DEPTH_MIN_M",
                "DEPTH_MAX_M",
                "WARM_MIN_C",
                "WARM_MAX_C",
                "CONTRAST_MIN_K",
                "CONTRAST_MAX_K",
                "SPREAD_MAX_K",
            )
        },
        "dry_lapse_k_m": warm_front.dry_lapse_k_m(),
        "spreads": [list(s) for s in FRONT_SPREADS],
        "cloud_base_m": [warm_front.cloud_base_m(warm, dew) for warm, dew in FRONT_SPREADS],
        "shares": list(FRONT_SHARES),
        "heights_m": list(FRONT_HEIGHTS_M),
        "fronts": [front_case(f) for f in FRONT_FRONTS],
    }


#: The ball launcher: the page's throw; one above the other with backspin, and
#: with topspin from low down; equal rims (no spin); a spin below the lift's
#: knee; one wheel standing (S = 1) at the steepest, from the highest, in the
#: densest air, read at the farthest; Nathan's pitch, level from 2 m to 55 ft;
#: no air at 30°, and the fastest, steepest throw without air; the slowest from
#: the ground, which lands at once; one that lands before its distance.
LAUNCHER_THROWS = (
    ball_launcher.Launcher(),
    ball_launcher.Launcher(layout="stacked"),
    ball_launcher.Launcher(wheel1_m_s=12.0, wheel2_m_s=38.0, layout="stacked", elevation_deg=25.0, height_m=0.5),
    ball_launcher.Launcher(wheel1_m_s=25.0, wheel2_m_s=25.0),
    ball_launcher.Launcher(wheel1_m_s=31.0, wheel2_m_s=29.0, elevation_deg=5.0, distance_m=20.0),
    ball_launcher.Launcher(
        wheel1_m_s=0.0, wheel2_m_s=50.0, elevation_deg=45.0, height_m=2.0, distance_m=60.0, air_kg_m3=1.5
    ),
    ball_launcher.Launcher(
        wheel1_m_s=75 * 0.44704 + 0.0364 * 60 * math.pi,
        wheel2_m_s=75 * 0.44704 - 0.0364 * 60 * math.pi,
        elevation_deg=0.0,
        height_m=2.0,
        distance_m=55 * 0.3048,
    ),
    ball_launcher.Launcher(wheel1_m_s=25.0, wheel2_m_s=25.0, elevation_deg=30.0, air_kg_m3=0.0),
    ball_launcher.Launcher(wheel1_m_s=50.0, wheel2_m_s=50.0, elevation_deg=45.0, height_m=2.0, air_kg_m3=0.0),
    ball_launcher.Launcher(wheel1_m_s=2.0, wheel2_m_s=0.0, elevation_deg=0.0, height_m=0.0, distance_m=1.0),
    ball_launcher.Launcher(wheel1_m_s=8.0, wheel2_m_s=6.0, elevation_deg=0.0, distance_m=30.0),
)
#: Spin factors for the lift's fit: naught, below and at the knee, the page's,
#: the end of Nathan's data and one wheel standing.
LAUNCHER_SPIN_FACTORS = (0.0, 0.05, 0.1, 0.2, 0.6, 1.0)


def _launcher_cases(out: dict[str, Any]) -> None:
    def throw(launcher: Any) -> dict[str, Any]:
        return {
            "launcher": asdict(launcher),
            "start": list(ball_launcher.start(launcher)),
            "spin": list(ball_launcher.spin_vector(launcher)),
            "rates": list(ball_launcher.rates(ball_launcher.start(launcher), ball_launcher.spin_vector(launcher), 1.0)),
            "spun": thin(asdict(ball_launcher.fly(launcher))),
            "plain": thin(asdict(ball_launcher.fly(launcher, spinning=False))),
            "figures": asdict(ball_launcher.figures(launcher)),
        }

    out["launcher"] = {
        "constants": {
            name: getattr(ball_launcher, name)
            for name in (
                "G",
                "BALL_KG",
                "BALL_RADIUS_M",
                "AIR_KG_M3",
                "DRAG",
                "LIFT_LOW",
                "LIFT_KNEE",
                "LIFT_OFFSET",
                "LIFT_SLOPE",
                "RIM_MAX_M_S",
                "LAUNCH_MIN_M_S",
                "ELEVATION_MAX_DEG",
                "HEIGHT_MAX_M",
                "AIR_MAX_KG_M3",
                "DISTANCE_MIN_M",
                "DISTANCE_MAX_M",
                "STEP_S",
                "CUT_HALVINGS",
                "MAX_DURATION_S",
            )
        },
        "spin_factors": list(LAUNCHER_SPIN_FACTORS),
        "lift_coefficients": [ball_launcher.lift_coefficient(s) for s in LAUNCHER_SPIN_FACTORS],
        "throws": [throw(launcher) for launcher in LAUNCHER_THROWS],
    }


#: The compass needles: both discs at the page's spacing stirred and let go,
#: the triangular one with the magnet held off-centre for its first half, the
#: square one at the widest spacing under a magnet held over its centre the
#: whole run; frames of odd lengths (none, a millisecond, one step and a hair,
#: three frames); the fields of two needles and of a stirred disc; the magnet
#: under itself and beside; the endless sums near and far.
COMPASS_RUNS = (
    ("square", compass_needles.SPACING_M, 1, 0.2, None),
    ("triangular", compass_needles.SPACING_M, 7, 0.2, (0.05, -0.03, 0.1)),
    ("square", compass_needles.MAX_SPACING_M, 3, 0.1, (0.0, 0.0, 1.0)),
)
COMPASS_FRAMES_S = (0.0, 0.001, 0.0041, 0.05)
COMPASS_MAGNET_POINTS = ((0.0, 0.0), (0.015, 0.0), (0.03, -0.04), (-0.2, 0.1))
COMPASS_SPACINGS_M = (compass_needles.SPACING_M, 0.05, compass_needles.MAX_SPACING_M)


def _compass_cases(out: dict[str, Any]) -> None:
    """The discs, the stir, the hand's arrangements, the fields, the step, the
    energies, the endless lattices, a lone needle's swing, the takeovers and
    the figures; three runs frame by frame, which the port must land on
    exactly (a swarm of needles is chaotic)."""
    c = compass_needles

    def needles(n: Any) -> dict[str, Any]:
        sums = [0.0, 0.0, 0.0]
        for e, q, w in zip(n.east, n.north, n.spin, strict=True):
            sums = [sums[0] + e, sums[1] + q, sums[2] + w]
        return {"east": thin(list(n.east)), "north": thin(list(n.north)), "spin": thin(list(n.spin)), "sums": sums}

    def disc_run(lattice: str, spacing: float, seed: int, seconds: float, hand: Any) -> dict[str, Any]:
        held = None if hand is None else (c.Magnet(hand[0], hand[1]), hand[2])
        r = c.run(c.Disc(lattice, spacing), seed, seconds, held)
        return {
            "lattice": lattice,
            "spacing_m": spacing,
            "seed": seed,
            "duration_s": seconds,
            "hand": None if hand is None else list(hand),
            "t": list(r.t),
            "mutual_eps": list(r.mutual_eps),
            "earth_eps": list(r.earth_eps),
            "north_share": list(r.north_share),
            "fastest": list(r.fastest),
            "end": needles(r.end),
        }

    square = c.pairs(c.Disc())
    stirred = c.stir(square.count, 5)
    two = c.place(((0.0, 0.0), (0.5, math.sqrt(3) / 2)), c.SPACING_M)
    bx, by = c.fields_t(square, stirred.east, stirred.north, c.Magnet(0.02, 0.01))
    out["compass"] = {
        "constants": {
            name: getattr(c, name)
            for name in (
                "MU0_OVER_4PI",
                "FIELD_NORTH_T",
                "FIELD_EAST_T",
                "NEEDLE_MOMENT_A_M2",
                "NEEDLE_LENGTH_M",
                "NEEDLE_MASS_KG",
                "NEEDLE_INERTIA_KG_M2",
                "DECAY_S",
                "DAMPING_N_M_S",
                "MAGNET_MOMENT_A_M2",
                "MAGNET_HEIGHT_M",
                "DISC_RADIUS",
                "SPACING_M",
                "MIN_SPACING_M",
                "MAX_SPACING_M",
                "STEP_S",
                "MAX_FRAME_S",
                "MAX_DURATION_S",
                "NORTH_COS",
                "LATTICE_SUM_RADIUS",
                "FRAME_S",
                "LATTICES",
                "ARRANGEMENTS",
                "GROUND",
            )
        },
        "sites": {
            lattice: {
                "count": len(c.sites(lattice)),
                "x": thin([p[0] for p in c.sites(lattice)]),
                "y": thin([p[1] for p in c.sites(lattice)]),
                "small": [list(p) for p in c.sites(lattice, 1.5)],
            }
            for lattice in c.LATTICES
        },
        "pairs": {"count": len(square.k), "k": thin(list(square.k)), "ux": thin(list(square.ux))},
        "stir": {str(seed): needles(c.stir(6, seed)) for seed in (0, 1, 2**32 - 1)},
        "arranged": {
            lattice: {a: needles(c.arranged(lattice, c.sites(lattice), a)) for a in c.ARRANGEMENTS}
            for lattice in c.LATTICES
        },
        "magnet_points": [list(p) for p in COMPASS_MAGNET_POINTS],
        "magnet_fields": [list(c.magnet_field_t(x, y, c.Magnet(0.0, 0.0))) for x, y in COMPASS_MAGNET_POINTS],
        "two_fields": [list(f) for f in c.fields_t(two, (1.0, -0.6), (0.0, 0.8), None)],
        "disc_fields": {"bx": thin(bx), "by": thin(by)},
        "frames": [
            {"dt_s": dt, "after": needles(c.advance(square, stirred, dt, c.Magnet(-0.03, 0.02)))}
            for dt in COMPASS_FRAMES_S
        ],
        "energies": {
            "mutual": c.mutual_eps(square, stirred, c.SPACING_M),
            "earth": c.earth_eps(square, stirred, c.SPACING_M),
            "share": c.north_share(stirred),
        },
        "endless": {
            lattice: {a: [c.lattice_energy_eps(lattice, a, r) for r in (2.0, 7.5)] for a in ("rows", "parallel")}
            for lattice in c.LATTICES
        },
        "ground": {lattice: c.ground_eps(lattice) for lattice in c.LATTICES},
        "swing_s": c.swing_s(),
        "north_unit": list(c.north_unit()),
        "units": [[c.unit_j(a), c.neighbour_field_t(a)] for a in COMPASS_SPACINGS_M],
        "takeovers": {lattice: {a: c.takeover_m(lattice, a) for a in ("rows", "whirl")} for lattice in c.LATTICES},
        "figures": [asdict(c.figures(c.Disc("square"))), asdict(c.figures(c.Disc("triangular", c.MAX_SPACING_M)))],
        "runs": [disc_run(*case) for case in COMPASS_RUNS],
    }


#: The slanting mortar lines: the page's wall; black and white mortar; a grey
#: and an offset off the sliders' steps; the thinnest mortar and the widest,
#: past the turn; an offset near the chessboard; one past a tile, a whole
#: half-cycle on. Stripes and the chessboard, mirror images of themselves,
#: are held by the offset curve, whose scale takes their naught.
TILES_WALLS = (
    cafe_wall.Wall(),
    cafe_wall.Wall(grey=0.0),
    cafe_wall.Wall(grey=1.0),
    cafe_wall.Wall(offset=0.3, grey=0.2),
    cafe_wall.Wall(mortar=0.005),
    cafe_wall.Wall(grey=0.7, mortar=0.15),
    cafe_wall.Wall(offset=0.85, mortar=0.06),
    cafe_wall.Wall(offset=1.25, grey=0.37, mortar=0.023),
)
#: Points the filtered picture is read at: the mortar's middle, its edge, a
#: tile beside it, a corner, and two far off in other rows.
TILES_POINTS = ((0.75, 0.0), (0.2, 0.02), (1.3, -0.05), (1.0, 0.025), (0.5, -0.021), (-0.4, 0.6), (2.7, -1.3))
#: The error function's arguments: past the reach either side, at it, within.
TILES_ERF = (-7.0, -6.0, -3.3, -1.0, -0.2, 0.0, 1e-9, 0.37, 1.0, 2.5, 4.4, 5.99, 6.0, 9.0)
#: Every so many values of the band's and the close view's pictures.
TILES_STRIDE = 37


def _tiles_curve(values: list[float]) -> dict[str, Any]:
    """A list held as a curve, every point kept: its points within 10⁻⁹ of its
    largest, so a naught a symmetry makes is no relative test of rounding."""
    return {"length": len(values), "at": list(range(len(values))), "values": [float(v) for v in values]}


def _tiles_wall(w: Any) -> dict[str, Any]:
    xs, ys = cafe_wall.band(w)
    shown = cafe_wall.picture(w, xs, ys)
    sums = cafe_wall.lean_sums(xs, ys, shown, cafe_wall.middle(w))
    flat = [v for line in shown for v in line]
    return {
        "wall": asdict(w),
        "figures": asdict(cafe_wall.figures(w)),
        # A curve: with white mortar the picture at the mortar's edge is a
        # difference of tenths that leaves 10⁻¹⁰, its last bits rounding.
        "filtered": _tiles_curve([cafe_wall.filtered(w, x, y) for x, y in TILES_POINTS]),
        "sums": _tiles_curve([sums.d_re, sums.d_im, sums.c_re, sums.c_im]),
        "band": _tiles_curve(flat[::TILES_STRIDE]),
    }


def _tiles_cases(out: dict[str, Any]) -> None:
    zoomed = cafe_wall.zoom(cafe_wall.Wall())[2]
    out["tiles"] = {
        "constants": {
            name: getattr(cafe_wall, name)
            for name in (
                "DARK",
                "LIGHT",
                "PERIOD",
                "CENTRE_SIGMA",
                "SURROUND_RATIO",
                "SURROUND_SIGMA",
                "REACH",
                "OFFSET_MAX",
                "MORTAR_MIN",
                "MORTAR_MAX",
                "ALONG",
                "ACROSS",
                "EVEN",
                "GREY_STEPS",
                "OFFSET_STEPS",
                "WIDTH_STEPS",
                "ZOOM_HALF",
                "ZOOM_ALONG",
                "ZOOM_UP",
                "GH_TILE_M",
                "GH_DISTANCE_M",
            )
        },
        "erf": [[x, cafe_wall.erf(x)] for x in TILES_ERF],
        "blur": [[a, b, x, s, cafe_wall.blur(a, b, x, s)] for a, b, x, s in ((0, 1, 0.3, 0.02), (1, 2, 0.95, 0.032))],
        "points": [list(p) for p in TILES_POINTS],
        "stride": TILES_STRIDE,
        "walls": [_tiles_wall(w) for w in TILES_WALLS],
        "zoom": _tiles_curve([v for line in zoomed for v in line][::TILES_STRIDE]),
        "greys": [
            {"offset": o, "mortar": m, "tilts": _tiles_curve(cafe_wall.tilt_path_deg(o, m)[1])}
            for o, m in ((0.5, 0.04), (0.25, 0.1))
        ],
        "offsets": {"grey": 0.3, "mortar": 0.03, "tilts": _tiles_curve(cafe_wall.offset_path_deg(0.3, 0.03)[1])},
        "widths": {"offset": 0.7, "grey": 0.4, "tilts": _tiles_curve(cafe_wall.width_path_deg(0.7, 0.4)[1])},
        "arcmin": [[w, cafe_wall.arcmin(w)] for w in (cafe_wall.MORTAR_MIN, 0.04, cafe_wall.MORTAR_MAX)],
    }


#: The felt temperature: the air from the page's coldest to the index's warmest,
#: the wind from the index's calmest to the page's strongest; the face from no
#: wind at all; reported values either side of every band's edge; Beaufort
#: speeds either side of the forces' edges; Reynolds numbers from a slow breeze
#: past the correlation's knee; the page's weather and four others.
CHILL_AIRS = (-50.0, -30.0, -20.0, -5.0, 0.0, 10.0)
CHILL_WINDS = (4.8, 5.0, 10.0, 30.0, 60.0, 100.0)
CHILL_FACE_WINDS = (0.0, 4.8, 30.0, 100.0)
CHILL_FELTS = (5.0, 0.5, 0.49, -9.5, -9.51, -27.5, -27.51, -39.5, -39.51, -47.5, -47.51, -54.5, -54.51, -80.0)
CHILL_SPEEDS = (0.0, 0.99, 1.0, 5.99, 6.0, 29.0, 117.99, 118.0, 150.0)
CHILL_RES = (1e2, 1e4, 17879.91104521868, 1e5, 282_000.0, 1e6)
CHILL_EDGES = ((10.0, 4.8), (10.01, 30.0), (-5.0, 4.79), (-50.0, 100.0))
CHILL_CHILLS = (
    wind_chill.Chill(),
    wind_chill.Chill(air_c=10.0, wind_kmh=4.8),
    wind_chill.Chill(air_c=-50.0, wind_kmh=100.0),
    wind_chill.Chill(air_c=-20.0, wind_kmh=30.0),
    wind_chill.Chill(air_c=0.0, wind_kmh=50.0),
)


def _chill_cases(out: dict[str, Any]) -> None:
    w = wind_chill
    bands = ("none", "low", "moderate", "high", "very_high", "severe", "extreme")
    out["chill"] = {
        "constants": {
            name: getattr(w, name)
            for name in (
                "WCT_BASE",
                "WCT_AIR",
                "WCT_WIND",
                "WCT_BOTH",
                "WCT_POWER",
                "WARMEST_AIR_C",
                "CALMEST_WIND_KMH",
                "COLDEST_AIR_C",
                "STRONGEST_WIND_KMH",
                "RISKS",
                "FREEZE_MINUTES",
                "BEAUFORT_KMH",
                "FACE_DIAMETER_M",
                "CORE_C",
                "TISSUE_M2K_W",
                "WALK_M_S",
                "FACE_SHARE",
                "KMH_PER_M_S",
                "AIR_NU_M2_S",
                "AIR_K_W_MK",
                "AIR_MU_PA_S",
                "AIR_CP_J_KGK",
                "AIR_PR",
                "SKIN_EMISSIVITY",
                "SIGMA",
                "ZERO_C",
                "LEAST_RE_PR",
                "STEPS",
            )
        },
        "airs": list(CHILL_AIRS),
        "winds": list(CHILL_WINDS),
        "index": [[w.wind_chill_c(t, v) for v in CHILL_WINDS] for t in CHILL_AIRS],
        "edges": [[t, v, w.in_range(t, v)] for t, v in CHILL_EDGES],
        "felts": list(CHILL_FELTS),
        "reported": [w.reported(f) for f in CHILL_FELTS],
        "risks": [w.risk(f) for f in CHILL_FELTS],
        "bands": list(bands),
        "freeze": [w.freeze_minutes(b) for b in bands],
        "speeds": list(CHILL_SPEEDS),
        "beaufort": [w.beaufort(v) for v in CHILL_SPEEDS],
        "res": list(CHILL_RES),
        "nusselt": [w.nusselt(re) for re in CHILL_RES],
        "face_winds": list(CHILL_FACE_WINDS),
        "faces": [[asdict(w.face(t, v)) for v in CHILL_FACE_WINDS] for t in CHILL_AIRS],
        "limits": [w.limit_felt_c(t) for t in CHILL_AIRS],
        "chills": [{"chill": asdict(c), "figures": asdict(w.figures(c))} for c in CHILL_CHILLS],
    }


#: The coloured shadows: the page's scene; point lamps; the largest lamps
#: with the hand near them (a picture of each lamp wider than the fingers);
#: the rod a metre out, its three shadows apart; lamps far to the sides and
#: at different distances, dimmed; the rod near the wall with lamps 15 cm
#: across. Each at a grid over the front view's wall and along a row through
#: the half-shadows at the lamps' height.
_SHADOWS_LAMP = coloured_shadows.Lamp
SHADOWS_SCENES = (
    coloured_shadows.Scene(),
    coloured_shadows.Scene(lamp_m=0.0),
    coloured_shadows.Scene(lamp_m=0.2, object_distance_m=1.8),
    coloured_shadows.Scene(shape="rod", object_distance_m=1.0),
    coloured_shadows.Scene(
        red=_SHADOWS_LAMP(-1.5, 0.9, 0.6),
        green=_SHADOWS_LAMP(0.3, 3.0, 0.25),
        blue=_SHADOWS_LAMP(1.5, 2.2, 0.0),
        object_x_m=-0.5,
        object_distance_m=0.7,
    ),
    coloured_shadows.Scene(shape="rod", lamp_m=0.15, object_x_m=0.5, object_distance_m=0.1),
)
SHADOWS_GRID = [(-0.35 + 0.0875 * i, 0.99 + 0.07 * j) for i in range(9) for j in range(7)]
SHADOWS_ROW = [(-0.3 + 0.015 * i, coloured_shadows.LAMP_HEIGHT_M) for i in range(41)]
SHADOWS_CHANNELS = (0.0, 0.001, 0.0031308, 0.004, 0.25, 0.5, 0.75, 1.0)
SHADOWS_RGBS = ((0.0, 0.0, 0.0), (1.0, 1.0, 1.0), (1.0, 0.25, 0.0), (0.0, 0.0, 0.3), (0.2, 0.7, 0.4))
#: Discs against the outlines: well inside, well outside, across an edge,
#: covering fingers, and centred exactly on the rod's side and its corner.
SHADOWS_DISCS = (
    ("hand", 0.0, 0.0, 0.01),
    ("hand", 0.3, 0.3, 0.01),
    ("hand", 0.038, -0.09, 0.005),
    ("hand", 0.0, 0.08, 0.04),
    ("hand", -0.07, 0.02, 0.1),
    ("rod", 0.02, 0.0, 0.01),
    ("rod", 0.02, 0.6, 0.015),
    ("rod", 0.03, 0.0, 0.05),
)


def _shadows_scene(s: Any) -> dict[str, Any]:
    cs = coloured_shadows
    points = SHADOWS_GRID + SHADOWS_ROW
    return {
        "scene": asdict(s),
        "figures": asdict(cs.figures(s)),
        "spans": [list(cs.span(s, k)) for k in range(3)],
        "blocked": [[cs.blocked(s, k, x, z) for k in range(3)] for x, z in points],
        "light": [list(cs.light(s, x, z)) for x, z in points],
        "mixtures": [asdict(m) for m in cs.mixtures(s)],
    }


def _shadows_cases(out: dict[str, Any]) -> None:
    cs = coloured_shadows
    names = (
        "LAMP_HEIGHT_M",
        "LAMPS",
        "SHAPES",
        "LAMP_X_MAX_M",
        "LAMP_DISTANCE_MIN_M",
        "LAMP_DISTANCE_MAX_M",
        "LAMP_MAX_M",
        "OBJECT_X_MAX_M",
        "OBJECT_DISTANCE_MIN_M",
        "OBJECT_GAP_M",
        "SRGB_SLOPE",
        "SRGB_KNEE",
        "SRGB_SCALE",
        "SRGB_OFFSET",
        "SRGB_GAMMA",
        "TO_XYZ",
        "ROD",
        "HAND",
        "BOXES",
        "REACHES",
    )
    out["shadows"] = {
        "constants": {name: getattr(cs, name) for name in names},
        "points": [list(p) for p in SHADOWS_GRID + SHADOWS_ROW],
        "scenes": [_shadows_scene(s) for s in SHADOWS_SCENES],
        "channels": list(SHADOWS_CHANNELS),
        "encoded": [cs.encode(c) for c in SHADOWS_CHANNELS],
        "rgbs": [list(c) for c in SHADOWS_RGBS],
        "screens": [list(cs.on_screen(c)) for c in SHADOWS_RGBS],
        "tristimuli": [list(cs.tristimulus(c)) for c in SHADOWS_RGBS],
        "chromaticities": [cs.chromaticity(c) for c in SHADOWS_RGBS],
        "discs": [
            {"shape": shape, "u": u, "v": v, "r": r, "area": cs.disc_inside(cs.OUTLINES[shape], u, v, r)}
            for shape, u, v, r in SHADOWS_DISCS
        ],
    }


#: The vibrating drumhead: Bessel's function of every order the page asks for,
#: from naught past the ladder's top; zeros on the ladder and beyond it; the
#: page's membrane, the tightest and the slackest the page's slider gives (one
#: wider and heavier), and an odd small one, each under lamps slow, at the tone
#: exactly, a hertz under it, fast, and at the dial's ends; each mode's shape,
#: nodal lines and norm; a strike in the middle, near it, on the (0, 2) mode's
#: ring, halfway and at the farthest; the lamp's alias and its last flash; and
#: the weights the page draws the modes' shapes with, driven and struck,
#: seconds and an hour on.
DRUM_ORDERS = tuple(range(9))
DRUM_XS = (0.0, 1e-6, 0.25, 1.0, 2.404825557695773, 3.3, 5.0, 7.75, 9.9, 11.8, 12.4, 15.0, 20.0)
DRUM_EXTRA_ZEROS = ((8, 1), (5, 2), (1, 4), (3, 3), (0, 5))
DRUM_MEMBRANES = (
    drum_membrane.Membrane(),
    drum_membrane.Membrane(tension_n_m=1600.0),
    drum_membrane.Membrane(radius_m=0.3, tension_n_m=100.0, density_kg_m2=0.5),
    drum_membrane.Membrane(radius_m=0.07, tension_n_m=37.5, density_kg_m2=0.013),
)
DRUM_LOOKS = ((0, 1, 100.0), (2, 1, 217.0), (2, 1, None), (2, 1, -1.0), (0, 4, 3.0), (1, 1, 1200.0), (7, 1, 0.5))
DRUM_PLACES = ((0.0, 0.0), (0.2, 0.3), (0.5, 1.0), (0.9, -2.0), (1.0, 0.7))
DRUM_STRIKES = (0.0, 0.05, 0.43565063929340686, 0.5, 0.95)
DRUM_SEEN = ((0.0, 2.0), (3.0, 7.5), (217.9625800509127, 217.0), (108.5, 217.0), (999.0, 1200.0), (4.0, 0.5))
DRUM_TIMES = (0.0, 0.001, 0.37, 0.5, 12.5, 3600.1)


def _drum_look(membrane: Any, m: int, n: int, lamp: float | None) -> dict[str, Any]:
    """The page's figures for ``(m, n)``: under ``lamp`` flashes, at its tone
    exactly (``None``) or a hertz under it (a negative ``lamp``)."""
    tone = drum_membrane.frequency_hz(membrane, m, n)
    flash = tone if lamp is None else tone - 1 if lamp < 0 else lamp
    return {"m": m, "n": n, "lamp_hz": flash, "figures": asdict(drum_membrane.figures(membrane, m, n, flash))}


def _drum_cases(out: dict[str, Any]) -> None:
    d = drum_membrane
    steps = d.ladder()
    out["drum"] = {
        "constants": {
            name: getattr(d, name)
            for name in (
                "RADIUS_M",
                "TENSION_N_M",
                "DENSITY_KG_M2",
                "START_M",
                "START_N",
                "LAMP_HZ",
                "LADDER_TOP",
                "MOST_ORDER",
                "MOST_X",
                "STILL",
                "STRIKE_MOST",
            )
        },
        "xs": list(DRUM_XS),
        "bessel": [[d.bessel_j(m, x) for x in DRUM_XS] for m in DRUM_ORDERS],
        "ladder": [list(mode) for mode in steps],
        "zeros": [[m, n, d.bessel_zero(m, n)] for m, n in steps + DRUM_EXTRA_ZEROS],
        "modes": [
            {
                "mode": [m, n],
                "ratio": d.ratio(m, n),
                "circles": list(d.nodal_circles(m, n)),
                "diameters": list(d.nodal_diameters(m)),
                "norm_sq": d.norm_sq(m, n),
                "shapes": [d.shape(m, n, rho, angle) for rho, angle in DRUM_PLACES],
            }
            for m, n in steps
        ],
        "places": [list(p) for p in DRUM_PLACES],
        "membranes": [
            {"membrane": asdict(mb), "looks": [_drum_look(mb, m, n, lamp) for m, n, lamp in DRUM_LOOKS]}
            for mb in DRUM_MEMBRANES
        ],
        "strikes": [{"rho0": r, "struck": list(d.struck(r)), "shares": list(d.shares(r))} for r in DRUM_STRIKES],
        "seen": [[f, lamp, d.seen_hz(f, lamp), d.last_flash_s(f / 100, lamp)] for f, lamp in DRUM_SEEN],
        "times": list(DRUM_TIMES),
        "driven": [
            [d.driven_weight(mb, m, n, t) for t in DRUM_TIMES]
            for mb in DRUM_MEMBRANES[:2]
            for m, n in ((2, 1), (0, 2), (7, 1))
        ],
        "struck": [
            [list(d.struck_weights(mb, r, t)) for t in DRUM_TIMES] for mb in DRUM_MEMBRANES[:2] for r in (0.3, 0.0)
        ],
    }


#: The inverted pendulum: two states for each chain (near the top, and wild
#: with a link past the horizontal), the plant at no acceleration and at one
#: with a pull on the top weight; controllers from the slider's slowest to a
#: late fast one; runs through every mode, the falls and the swing-ups.
CARTPOLE_STATES = {
    1: ((0.0, 0.3, 0.2, -1.0), (0.1, 2.9, -0.5, 3.0)),
    2: ((0.0, 0.2, -0.3, 0.4, 1.0, -2.0), (-0.2, 3.0, 2.5, 0.1, -4.0, 6.0)),
    3: ((0.0, 0.1, -0.2, 0.3, 0.5, 1.0, -1.0, 2.0), (0.3, 2.8, 3.3, -2.9, 0.0, 3.0, -5.0, 1.0)),
}
CARTPOLE_CONTROLLERS = ((100.0, 0.01), (10.0, 0.0), (37.0, 0.05), (200.0, 0.05), (2.0, 0.0))
CARTPOLE_RUNS = (
    (1, 100.0, 0.01, "upright", 2.0),
    (2, 100.0, 0.01, "upright", 2.0),
    (3, 100.0, 0.01, "upright", 2.0),
    (3, 100.0, 0.05, "upright", 2.0),
    (3, 10.0, 0.0, "upright", 3.0),
    (2, 100.0, 0.01, "hanging", 2.0),
    (1, 100.0, 0.01, "swing", 3.0),
    (2, 100.0, 0.01, "swing", 3.0),
    (2, 10.0, 0.05, "swing", 2.0),
    (3, 50.0, 0.02, "swing", 3.5),
)


def _cartpole_design(chain: Any, rate: float, latency: float) -> dict[str, Any]:
    ctrl = cart_pole_control.Controller(rate, latency)
    dz = cart_pole_control.design(chain, ctrl)
    q, r = cart_pole_control.weights(chain)
    return {
        "rate_hz": rate,
        "latency_s": latency,
        "delay": dz.delay,
        "phi": dz.phi,
        "gamma": dz.gamma,
        "p": cart_pole_control.dare(dz.phi, dz.gamma, q, r),
        "gain": dz.gain,
        "planned": dz.planned,
        "largest": cart_pole_control.largest_eigenvalue(dz),
        "holds": cart_pole_run.holds(chain, ctrl),
    }


def _cartpole_chain(links: int) -> dict[str, Any]:
    chain = cart_pole.Chain(links)
    states = CARTPOLE_STATES[links]
    m0, g0, b0 = cart_pole.upright_matrices(chain)
    return {
        "links": links,
        "states": [list(y) for y in states],
        "accelerations": [
            cart_pole.accelerations(chain, list(y[1 : links + 1]), list(y[links + 2 :]), a, force)
            for y in states
            for a, force in ((0.0, (0.0, 0.0)), (7.5, (0.3, -0.2)))
        ],
        "energy": [cart_pole.energy(chain, y) for y in states],
        "top": [list(cart_pole.top_weight(chain, y)) for y in states],
        "pushed": [list(cart_pole.pushed(chain, y, cart_pole_run.NUDGE_N_S)) for y in states],
        "stopped": [list(cart_pole.stopped(chain, y)) for y in states],
        "upright": {"m0": m0, "g0": g0, "b0": b0},
        "continuous": [list(m) for m in cart_pole_control.continuous(chain)],
        "designs": [_cartpole_design(chain, rate, latency) for rate, latency in CARTPOLE_CONTROLLERS],
    }


def _cartpole_path(links: int) -> dict[str, Any]:
    chain = cart_pole.Chain(links)
    path = cart_pole_paths.PATHS[links]
    # Off the path's ends, where a last bit of a sine of a whole turn is all there is.
    times = [(i + 0.5) * path.duration_s / 20 for i in range(-1, 20)]
    track = cart_pole_swing.tracking(chain, path, cart_pole_control.Controller(50.0, 0.02))
    states = cart_pole_swing.path_states(chain, path, 0.05)

    def curves(rows: Any) -> list[Any]:
        """Each component a curve of its own, compared at its own scale."""
        return [thin([row[i] for row in rows]) for i in range(len(rows[0]))]

    return {
        "links": links,
        "path": asdict(path),
        "times": times,
        "accel": [cart_pole_swing.path_accel(path, t) for t in times],
        "cart": [list(cart_pole_swing.path_cart(path, t)) for t in times],
        "states": curves(states),
        "tracking": {"inputs": thin(track.inputs), "gains": curves(track.gains), "gammas": curves(track.gammas)},
    }


def _cartpole_run(run: Any) -> dict[str, Any]:
    """A run with each link's angles as a curve of its own and the modes as
    the samples where they change."""
    links = len(run.angles_deg[0])
    return {
        "t": thin(run.t),
        "x_m": thin(run.x_m),
        "accel": thin(run.accel),
        "angles_deg": [thin([a[k] for a in run.angles_deg]) for k in range(links)],
        "modes": [[i, m] for i, m in enumerate(run.modes) if i == 0 or m != run.modes[i - 1]],
        "failed": run.failed,
    }


#: The tea leaves: the page's cup; the slowest and deepest; the fastest and
#: shallowest; one between.
TEACUP_CUPS = (
    tea_leaves.Cup(),
    tea_leaves.Cup(speed_rpm=10.0, depth_m=0.2),
    tea_leaves.Cup(speed_rpm=90.0, depth_m=0.02),
    tea_leaves.Cup(speed_rpm=47.5, depth_m=0.065),
)
#: When the water is asked how it turns, s after a press: at it, soon, a
#: minute on, long after.
TEACUP_TIMES = (0.0, 0.5, 10.0, 60.0, 400.0)
#: The layer's heights, over its thickness: the floor, just above it, the
#: fastest inflow, parallel again, past it, high up.
TEACUP_ZETAS = (0.0, 1e-6, 0.3, math.pi / 4, 1.0, math.pi, 5.0, 40.0)
#: The flakes' runs, as the page presses: the cup, then a button, how long,
#: in steps of how long. Stirred a frame at a time; spun from rest and braked;
#: turned while stirred water still turns; long steps the engine splits;
#: nothing turning; the fastest, shallowest cup, flakes at the wall.
TEACUP_RUNS: dict[str, tuple[Any, tuple[tuple[str, float, float], ...]]] = {
    "stirred": (TEACUP_CUPS[0], (("stir", 2.0, 1 / 60),)),
    "spun, then braked": (TEACUP_CUPS[0], (("turn", 3.0, 1 / 60), ("brake", 3.0, 1 / 60))),
    "stirred, then the cup turned": (TEACUP_CUPS[0], (("stir", 1.0, 1 / 60), ("turn", 2.0, 1 / 60))),
    "long steps": (TEACUP_CUPS[3], (("stir", 4.0, 0.25),)),
    "still water": (TEACUP_CUPS[0], (("brake", 1.0, 0.1),)),
    "fast and shallow": (TEACUP_CUPS[2], (("turn", 2.0, 1 / 60), ("brake", 2.0, 1 / 30))),
}


def _teacup_spins(cup: Any) -> dict[str, Any]:
    omega = tea_leaves.rate_rad_s(cup.speed_rpm)
    fastest = tea_leaves.rate_rad_s(tea_leaves.FASTEST_RPM)
    return {
        "stirred": tea_leaves.stir(cup),
        "spun from rest": tea_leaves.turn(cup, 0.0),
        "spun, the water faster": tea_leaves.turn(cup, min(1.5 * omega, fastest)),
        "braked halfway": tea_leaves.brake(0.5 * omega),
        "at rest": tea_leaves.brake(0.0),
    }


def _teacup_cup(cup: Any) -> dict[str, Any]:
    spins = []
    for name, spin in _teacup_spins(cup).items():
        spins.append(
            {
                "name": name,
                "spin": asdict(spin),
                "rates": [tea_leaves.water_rate(cup, spin, t) for t in TEACUP_TIMES],
                "turned": [tea_leaves.water_turned_rad(cup, spin, t) for t in TEACUP_TIMES],
                "figures": [asdict(tea_leaves.figures(cup, spin, t)) for t in TEACUP_TIMES],
            }
        )
    return {"cup": asdict(cup), "spins": spins}


def _teacup_run(cup: Any, steps: tuple[tuple[str, float, float], ...]) -> list[dict[str, Any]]:
    spin, tea = tea_leaves.brake(0.0), tea_leaves.scatter()
    kept = []
    for button, seconds, dt in steps:
        spin, tea = tea_leaves.press(cup, button, spin, tea)
        for _ in range(round(seconds / dt)):
            tea = tea_leaves.advance(cup, spin, tea, dt)
        kept.append({"spin": asdict(spin), "tea": asdict(tea)})
    return kept


def _teacup_flows() -> dict[str, Any]:
    omega = tea_leaves.rate_rad_s(30.0)
    pairs = ((omega, omega), (-omega, omega), (0.4, 2.0), (1.0, 0.0))
    return {
        "spirals": [list(tea_leaves.spiral(z)) for z in TEACUP_ZETAS],
        "layers": [list(tea_leaves.layer_flow(lag, rate, 0.07, z)) for lag, rate in pairs for z in (1e-4, 6e-4, 3e-3)],
        "upflows": [tea_leaves.upflow_m_s(lag, rate) for lag, rate in pairs],
        "cores": [list(tea_leaves.core_flow(0.1, lag, rate, 0.07, z)) for lag, rate in pairs for z in (0.0, 0.03, 0.1)],
        "flakes": [list(tea_leaves.flake_velocity(lag, rate, r)) for lag, rate in pairs for r in (0.0, 0.002, 0.05)],
    }


def _teacup_cases(out: dict[str, Any]) -> None:
    out["teacup"] = {
        "constants": {
            name: getattr(tea_leaves, name)
            for name in (
                "WATER_PA_S",
                "WATER_KG_M3",
                "WATER_M2_S",
                "CUP_RADIUS_M",
                "SLOWEST_RPM",
                "FASTEST_RPM",
                "SHALLOWEST_M",
                "DEEPEST_M",
                "FLAKE_LIFT_M",
                "SLIP_M_S",
                "FLAKE_HALF_M",
                "FLAKES",
                "MOST_FLAKES",
                "SCATTER",
                "SEED",
                "FRAME_S",
                "PEAK_INFLOW",
            )
        },
        "times": list(TEACUP_TIMES),
        "zetas": list(TEACUP_ZETAS),
        "cups": [_teacup_cup(cup) for cup in TEACUP_CUPS],
        **_teacup_flows(),
        "draws": {str(seed): list(tea_leaves.uniforms(seed, 6)) for seed in (0, tea_leaves.SEED, 2**32 - 1)},
        "scatters": [asdict(tea_leaves.scatter(seed, count)) for seed, count in ((tea_leaves.SEED, 48), (7, 3))],
        "runs": [
            {"name": name, "cup": asdict(cup), "steps": [list(s) for s in steps], "kept": _teacup_run(cup, steps)}
            for name, (cup, steps) in TEACUP_RUNS.items()
        ],
    }


#: The rattleback's stones: the page's; mirrored and skewed further; without
#: skew, which never turns back; a large stone; another shape and inertia.
RATTLEBACK_STONES = (
    {},
    {"skew_deg": 3.0},
    {"skew_deg": 0.0},
    {"height_m": 0.2, "skew_deg": -5.0},
    {"across": 0.9, "along": 0.1, "alpha": 6.0, "beta": 1.5, "gamma": 5.3},
)
#: Upward verticals in the stone's axes: level, tilted along, across, both.
RATTLEBACK_UPS = (
    (0.0, 0.0, -1.0),
    (0.0, 0.2, -0.9797958971132712),
    (0.3, 0.0, -0.9539392014169457),
    (0.1, -0.15, -0.98),
)
#: Frames the page's twin advances by: a sixtieth, none, a slow one, a long one.
RATTLEBACK_FRAMES = (1 / 60, 0.0, 0.05, 1 / 60, 0.4)


def _rattleback_stone(fields: dict[str, float]) -> dict[str, Any]:
    stone = rattleback.Stone(**fields)
    w = rattleback.MOST_SPIN * math.sqrt(rattleback.G / stone.height_m)
    spins = (rattleback.START_SPIN / rattleback.MOST_SPIN * w, -0.5 * w, w)
    starts = [rattleback.spun(stone, n) for n in spins] + [rattleback.tapped(stone, k) for k in ("end", "side")]
    spun = starts[: len(spins)]
    return {
        "stone": asdict(stone),
        "time_unit_s": rattleback.time_unit_s(stone),
        "modes": asdict(rattleback.modes(stone)),
        "coefficients": list(rattleback.coefficients(stone)),
        "contacts": [list(rattleback.contact_m(stone, u)) for u in RATTLEBACK_UPS],
        "spins": list(spins),
        "starts": [asdict(s) for s in starts],
        "energies": [rattleback.energy(stone, s) for s in starts],
        "figures": [asdict(rattleback.figures(stone, s)) for s in starts],
        "gh": [
            {
                "spin": [rattleback.gh_spin_rad_s(stone, s, t) for t in (0.0, 0.3, 2.0, 30.0)],
                "reversal_s": rattleback.gh_reversal_s(stone, s),
                "turns": rattleback.gh_turns(stone, s),
            }
            for s in spun
        ],
    }


def _rattleback_runs() -> list[dict[str, Any]]:
    """The page's stone each way at the page's start spin, to past its first
    reversal; a tap on an end and on a side; the mirrored stone."""
    page = rattleback.Stone()
    w = math.sqrt(rattleback.G / page.height_m)
    unit = rattleback.time_unit_s(page)
    asked = (
        ("wrong way", {}, ("spin", 0.1 * w), 130.0, 2.0),
        ("right way", {}, ("spin", -0.1 * w), 850.0, 10.0),
        ("an end tapped", {}, ("tap", "end"), 60.0, 0.5),
        ("a side tapped", {}, ("tap", "side"), 300.0, 5.0),
        ("mirrored", {"skew_deg": 1.72}, ("spin", -0.1 * w), 130.0, 2.0),
    )
    out = []
    for name, fields, (kind, how), units, every in asked:
        stone = rattleback.Stone(**fields)
        start = rattleback.spun(stone, how) if kind == "spin" else rattleback.tapped(stone, how)
        ran = rattleback.run(stone, start, units * unit, every * unit)
        out.append(
            {
                "name": name,
                "stone": asdict(stone),
                "start": asdict(start),
                "duration_s": units * unit,
                "every_s": every * unit,
                "run": thin({**{k: v for k, v in asdict(ran).items() if k != "last"}}) | {"last": asdict(ran.last)},
            }
        )
    return out


def _rattleback_frames() -> dict[str, Any]:
    """The page's twin: the stone spun the wrong way and advanced frame by
    frame, the frames' lengths over and over, until it has turned back."""
    page = rattleback.Stone()
    state = rattleback.spun(page, 0.1 * math.sqrt(rattleback.G / page.height_m))
    kept = []
    k = 0
    while state.back_s is None:
        state = rattleback.advance(page, state, RATTLEBACK_FRAMES[k % len(RATTLEBACK_FRAMES)])
        k += 1
        if k % 5 == 0:
            kept.append(asdict(state))
    return {"frames": list(RATTLEBACK_FRAMES), "count": k, "kept": kept, "last": asdict(state)}


def _rattleback_cases(out: dict[str, Any]) -> None:
    out["rattleback"] = {
        "constants": {
            name: getattr(rattleback, name)
            for name in (
                "ALPHA",
                "BETA",
                "GAMMA",
                "ACROSS",
                "ALONG",
                "SKEW_DEG",
                "HEIGHT_M",
                "STEP",
                "WOBBLE",
                "TAP",
                "START_SPIN",
                "MOST_SPIN",
                "MOST_TIME",
            )
        },
        "ups": [list(u) for u in RATTLEBACK_UPS],
        "stones": [_rattleback_stone(fields) for fields in RATTLEBACK_STONES],
        "runs": _rattleback_runs(),
        "frames": _rattleback_frames(),
    }


def _cartpole_cases(out: dict[str, Any]) -> None:
    one = cart_pole.Chain(1)
    out["cartpole"] = {
        "constants": {
            **{name: getattr(cart_pole, name) for name in ("ACCEL_MAX", "SPEED_MAX", "RAIL_M")},
            **{name: getattr(cart_pole_control, name) for name in ("RATE_MIN_HZ", "RATE_MAX_HZ", "LATENCY_MAX_S")},
            **{name: getattr(cart_pole_run, name) for name in ("NUDGE_N_S", "VERDICT_S")},
            "CATCH_RAD": cart_pole_swing.CATCH_RAD,
        },
        "chains": [_cartpole_chain(links) for links in (1, 2, 3)],
        "energy_law": [cart_pole_swing.energy_law(one, y) for y in (*CARTPOLE_STATES[1], (0.0, math.pi, 0.0, 0.0))],
        "paths": [_cartpole_path(links) for links in (2, 3)],
        "runs": [
            {
                "links": links,
                "rate_hz": rate,
                "latency_s": latency,
                "start": start,
                "duration_s": duration,
                "run": _cartpole_run(
                    cart_pole_run.run(
                        cart_pole.Chain(links),
                        cart_pole_control.Controller(rate, latency),
                        start,
                        duration,
                        cart_pole_paths.PATHS.get(links),
                    )
                ),
            }
            for links, rate, latency, start, duration in CARTPOLE_RUNS
        ],
        "least_rate_two": cart_pole_run.least_rate_hz(cart_pole.Chain(2)),
        "most_latency_three": cart_pole_run.most_latency_s(cart_pole.Chain(3), 100.0),
    }


#: The cloud chamber: the page's; the plate just cold enough (a thin layer);
#: too warm (no layer); the coldest plate under a warm lid in a tall wide box;
#: a small box with no radon and a damp threshold.
CLOUD_CHAMBERS = (
    cloud_chamber.Chamber(),
    cloud_chamber.Chamber(plate_c=-25.0),
    cloud_chamber.Chamber(plate_c=-24.0),
    cloud_chamber.Chamber(side_m=0.5, height_m=0.3, top_c=35.0, plate_c=-60.0, radon_bq_m3=300.0),
    cloud_chamber.Chamber(side_m=0.08, height_m=0.04, top_c=10.0, plate_c=-45.0, threshold=1.5, radon_bq_m3=0.0),
)
#: The muon's way down: the page's; Frisch and Smith's from Mount Washington;
#: one energy throughout; the slowest from the highest; the fastest from low.
CLOUD_DESCENTS = (
    cloud_chamber.Descent(),
    cloud_chamber.Descent(production_m=1917.0, ground_mev=711.1, loss_mev_m=0.1923),
    cloud_chamber.Descent(ground_mev=2400.0, loss_mev_m=0.0),
    cloud_chamber.Descent(production_m=30_000.0, ground_mev=200.0),
    cloud_chamber.Descent(production_m=500.0, ground_mev=1e5, loss_mev_m=1.0),
)
CLOUD_TEMPERATURES = (-60.0, -45.0, -30.0, -26.1, 0.0, 2.4, 20.0, 23.8, 40.0)
#: Shares of a chamber's height the vapour is asked at.
CLOUD_SHARES = (0.0, 0.05, 0.2, 0.5, 0.83, 1.0)
CLOUD_FLIGHTS = (
    (6000.0, 4000.0, 15000.0),
    (4000.0, 4000.0, 15000.0),
    (4000.0 + 1e-6, 4000.0, 15000.0),
    (1e6, 150.0, 1e5),
)
CLOUD_EVENTS = 10
#: Paths drawn by hand: straight down the middle, level above the layer, out
#: through a wall, slanting from outside the walls, and lying in the plane.
CLOUD_HANDMADE = (
    cloud_chamber.Event("muon", 1.0, 0.1, 0.1, 0.0, 0.0, 0.0, -1.0, 0.1),
    cloud_chamber.Event("alpha", 1.0, 0.1, 0.1, 0.08, 1.0, 0.0, 0.0, 0.04),
    cloud_chamber.Event("alpha", 1.0, 0.19, 0.1, 0.02, 1.0, 0.0, 0.0, 0.04),
    cloud_chamber.Event("muon", 2.0, 0.21, 0.05, 0.0, 0.6, 0.0, -0.8, 0.125),
    cloud_chamber.Event("alpha", 3.0, 0.05, 0.05, 0.03, 0.0, 1.0, 0.0, 0.05),
)


def _cloud_chamber(chamber: Any) -> dict[str, Any]:
    c = cloud_chamber
    heights = [share * chamber.height_m for share in CLOUD_SHARES]
    muon_runs = [c.muons(chamber, d, seed, CLOUD_EVENTS, dilated) for d, seed, dilated in _CLOUD_RUNS]
    alpha_runs = [c.alphas(chamber, seed, CLOUD_EVENTS) for seed in (c.SEED, 0xFFFFFFFF)]
    return {
        "chamber": asdict(chamber),
        "heights": heights,
        "temperatures": [c.temperature_c(chamber, z) for z in heights],
        "pressures": [c.pressure_pa(chamber, z) for z in heights],
        "saturations": [c.saturation(chamber, z) for z in heights],
        "peak": list(c.peak(chamber)),
        "layer": None if c.layer(chamber) is None else list(c.layer(chamber)),
        "figures": [asdict(c.figures(chamber, d)) for d in CLOUD_DESCENTS],
        "muons": [[asdict(e) for e in run] for run in muon_runs],
        "alphas": [[asdict(e) for e in run] for run in alpha_runs],
        "tracks": [
            [None if (k := c.track(chamber, e)) is None else asdict(k) for e in run]
            for run in (*muon_runs, *alpha_runs, CLOUD_HANDMADE)
        ],
    }


#: Muon runs: the page's start, Frisch and Smith's without dilation, another seed.
_CLOUD_RUNS = ((CLOUD_DESCENTS[0], 1963, True), (CLOUD_DESCENTS[1], 1963, False), (CLOUD_DESCENTS[3], 7, True))


def _cloud_cases(out: dict[str, Any]) -> None:
    c = cloud_chamber
    out["cloud"] = {
        "constants": {
            name: list(v) if isinstance(v := getattr(c, name), tuple) else v
            for name in (
                "MUON_MEV",
                "MUON_LIFE_S",
                "LIGHT_M_S",
                "FLUX_CM2_MIN",
                "MMHG_PA",
                "GAS_J_MOL_K",
                "KELVIN",
                "COLDEST_C",
                "WARMEST_C",
                "GEIGER_CM",
                "GEIGER_K",
                "RADON_Q_MEV",
                "RADON_A",
                "MOST_EVENTS",
                "SIDE_M",
                "HEIGHT_M",
                "TOP_C",
                "PLATE_C",
                "THRESHOLD",
                "RADON_BQ_M3",
                "PRODUCTION_M",
                "GROUND_MEV",
                "LOSS_MEV",
                "SEED",
            )
        }
        | {"VAPOUR_POINTS": [list(p) for p in c.VAPOUR_POINTS], "ANTOINE": list(c.ANTOINE)},
        "vapour": [[t, c.vapour_pa(t), c.latent_heat_j_mol(t)] for t in CLOUD_TEMPERATURES],
        "chambers": [_cloud_chamber(ch) for ch in CLOUD_CHAMBERS],
        "descents": [{"descent": asdict(d), "flight": asdict(c.descend(d))} for d in CLOUD_DESCENTS],
        "flights": [[top, ground, path, asdict(c.flight(top, ground, path))] for top, ground, path in CLOUD_FLIGHTS],
        "energies": [[e, c.beta_gamma(e), c.decay_length_m(e)] for e in (105.66, 200.0, 2400.0, 4000.0, 1e6)],
        "alpha": [c.alpha_energy_mev(), c.alpha_energy_mev(4.871, 226)]
        + [c.alpha_range_m(e, t) for e, t in ((5.5, 15.0), (3.0, -60.0), (9.0, 40.0))],
        "handmade": [asdict(e) for e in CLOUD_HANDMADE],
    }


#: Vortices in the gap: the page's cylinders, the widest gap, the narrowest, and
#: an odd one (a short, thick column), each looked at standing, below the onset,
#: at it exactly, above it, turned along, turned against, the outer as fast as
#: the inner and the inner still; Couette's flow, Rayleigh's Φ and the nodal
#: radius at places across the gap; the determinant, the neutral number with and
#: without a hint, the onset over outer speeds from strongly against to strongly
#: along in three gaps, the rings' shape, and a line in the plane.
COUETTE_CYLINDERS = (
    taylor_couette.Cylinders(),
    taylor_couette.Cylinders(inner_radius_m=0.025),
    taylor_couette.Cylinders(inner_radius_m=0.0495),
    taylor_couette.Cylinders(inner_radius_m=0.0123, outer_radius_m=0.02, height_m=0.05, viscosity_m2_s=2e-5),
)
#: Turns a minute: inner and outer; ``None`` for the inner sets it at the onset.
COUETTE_LOOKS = ((0.0, 0.0), (1.5, 0.0), (None, 0.0), (8.0, 0.0), (3.0, 2.0), (3.0, -2.0), (5.0, 5.0), (0.0, -3.0))
COUETTE_PLACES = (0.0, 0.25, 0.5, 0.9, 1.0)
COUETTE_DETS = ((0.8, 0.0, 50.0, 3.0), (0.8, -200.0, 0.0, 4.5), (0.5, 100.0, 300.0, 1.0), (0.99, 500.0, 600.0, 12.0))
COUETTE_NEUTRAL = ((0.8, 0.0, 3.13, None), (0.8, 0.0, 7.0, 30.0), (0.6, -150.0, 5.0, None), (0.95, 400.0, 2.0, 1.0))
COUETTE_ONSETS = (
    (0.5, -400.0),
    (0.5, 0.0),
    (0.65, 37.5),
    (0.8, -350.0),
    (0.8, -60.0),
    (0.8, 0.0),
    (0.8, 300.0),
    (0.99, -1250.0),
    (0.99, 0.0),
    (0.99, 1250.0),
)
COUETTE_LINE = (-300.0, -150.0, -50.0, 0.0, 50.0, 150.0, 300.0)


def _couette_look(cylinders: Any, inner: float | None, outer: float) -> dict[str, Any]:
    t = taylor_couette
    rpm = t.figures(cylinders, 0.0, outer).onset_rpm if inner is None else inner
    return {"inner_rpm": rpm, "outer_rpm": outer, "figures": asdict(t.figures(cylinders, rpm, outer))}


def _couette_flow(cylinders: Any) -> dict[str, Any]:
    t = taylor_couette
    r1, r2 = cylinders.inner_radius_m, cylinders.outer_radius_m
    places = [r1 + (r2 - r1) * s for s in COUETTE_PLACES]
    pairs = ((3.0, 1.5), (3.0, -3.0), (0.0, 2.0))
    return {
        "places": places,
        "profiles": [list(t.profile(cylinders, i, o)) for i, o in pairs],
        "speeds": [[t.speed_m_s(cylinders, i, o, r) for r in places] for i, o in pairs],
        "rayleigh": [[t.rayleigh(cylinders, i, o, r) for r in places] for i, o in pairs],
        "nodal": [t.nodal_radius_m(cylinders, i, o) for i, o in pairs],
        "reynolds": [list(t.reynolds(cylinders, i, o)) for i, o in pairs],
        "rpm_at": [t.inner_rpm_at(cylinders, re) for re in (0.0, 94.7, 412.0)],
    }


def _couette_cases(out: dict[str, Any]) -> None:
    t = taylor_couette
    onsets = [(eta, re, t.onset(eta, re)) for eta, re in COUETTE_ONSETS]
    out["couette"] = {
        "constants": {
            name: getattr(t, name)
            for name in (
                "WATER_PA_S",
                "WATER_KG_M3",
                "WATER_M2_S",
                "OUTER_RADIUS_M",
                "INNER_RADIUS_M",
                "HEIGHT_M",
                "START_INNER_RPM",
                "START_OUTER_RPM",
                "LEAST_RATIO",
                "MOST_RATIO",
                "MOST_RPM",
                "MOST_RE",
                "STEPS",
                "K_LEAST",
                "K_MOST",
                "K_TOLERANCE",
                "RPM",
                "AT_ONSET",
            )
        },
        "cylinders": [
            {
                "cylinders": asdict(c),
                "ratio": t.radius_ratio(c),
                "gap_m": t.gap_m(c),
                "looks": [_couette_look(c, i, o) for i, o in COUETTE_LOOKS],
                "flow": _couette_flow(c),
            }
            for c in COUETTE_CYLINDERS
        ],
        "stable": [
            [eta, o, i, t.rayleigh_stable(eta, o, i), t.rayleigh_bound(eta, o)]
            for eta, o, i in ((0.8, 0.0, 50.0), (0.8, 100.0, 100.0), (0.8, 70.0, 100.0), (0.5, -300.0, 0.0))
        ],
        "dets": [[*k, t.neutral_det(*k)] for k in COUETTE_DETS],
        "neutral": [[eta, o, k, hint, t.neutral_re(eta, o, k, hint)] for eta, o, k, hint in COUETTE_NEUTRAL],
        "onsets": [{"eta": eta, "re_outer": re, "onset": asdict(found)} for eta, re, found in onsets],
        "modes": [
            {"eta": eta, "re_outer": re, "shape": list(t.mode(eta, re, found))}
            for eta, re, found in (onsets[1], onsets[3], onsets[9])
        ],
        "line": {
            "eta": 0.8,
            "re_outers": list(COUETTE_LINE),
            "onsets": [asdict(o) for o in t.boundary(0.8, COUETTE_LINE)],
        },
    }


#: Kites and darts: the half tiles and the inner vertices kept of each patch,
#: about this many, every one where there are fewer.
PENROSE_KEPT = 40


def _penrose_patch(name: str, steps: int) -> dict[str, Any]:
    p = penrose
    halves, corners = p.patch(name, steps), p.vertices(name, steps)
    every, every_vertex = max(1, len(halves) // PENROSE_KEPT), max(1, len(corners) // PENROSE_KEPT)
    return {
        "start": name,
        "steps": steps,
        "figures": asdict(p.figures(name, steps)),
        "tally": asdict(p.tally(name, steps)),
        "corner_patterns": p.corner_patterns(name, steps),
        "notches": list(p.notches_filled(name, steps)),
        "count": len(halves),
        "every": every,
        "halves": [asdict(h) for h in halves[::every]],
        "xy": [[*p.xy(h.a), *p.xy(h.b), *p.xy(h.c)] for h in halves[::every]],
        "areas": [p.half_area(h) for h in halves[::every]],
        "vertex_count": len(corners),
        "every_vertex": every_vertex,
        "vertices": [asdict(v) for v in corners[::every_vertex]],
    }


def _penrose_cases(out: dict[str, Any]) -> None:
    p = penrose
    names = ("PHI", "STARTS", "START", "START_STEPS", "MOST_STEPS", "KITE", "DART", "FIGURES", "FIGURE_KITES")
    names += ("FIGURE_DARTS", "CORNERS", "CORNER_ANGLES", "CORNER_HALVES", "ROUND", "COS_36", "COS_72", "SIN_36")
    out["penrose"] = {
        "constants": {name: getattr(p, name) for name in (*names, "SIN_72")},
        "patches": [_penrose_patch(name, n) for name in p.STARTS for n in range(p.MOST_STEPS + 1)],
        "substitution": [p.substitution(n) for n in range(13)],
        "areas": {kind: p.tile_area(kind) for kind in (p.KITE, p.DART)},
    }


#: Floating over graphite: distances under the ring's face, from near its face
#: (the field reversed) past its top, its inflection and the page's range to
#: the far end of the search; the cubes, every floor at the smallest, the
#: page's and the largest edge; the ring's heights, the slider's ends, either
#: side of the page's window and the stuck cube's letting go; the cube's
#: middle over the floor and the pulls sought.
GRAPHITE_BELOW = (0.001, 0.005, 0.02, 0.0314, 0.048, 0.06, 0.0641, 0.1, 0.15, 0.3, 2.0)
GRAPHITE_EDGES = (0.003, 0.005, 0.010)
GRAPHITE_RINGS = (0.09, 0.1, 0.105, 0.1065, 0.11, 0.1101, 0.115, 0.12, 0.1215, 0.122, 0.125, 0.13, 0.15, 0.2)
GRAPHITE_HEIGHTS = (0.0015, 0.0025, 0.004, 0.01, 0.0185)
GRAPHITE_PULLS = (1e-4, 0.005, 0.0092, 0.05, 1.0)


def _graphite_cube(lev: Any) -> dict[str, Any]:
    d = diamagnetic_levitation
    w = d.window(lev)
    return {
        "levitator": asdict(lev),
        "window": {**asdict(w), "width_m": w.width_m},
        "rings": [
            {
                "ring_m": ring,
                "figures": asdict(d.figures(lev, ring)),
                "stuck": asdict(d.figures(lev, ring, stuck=True)),
                "turning_m": d.turning_m(lev, ring),
                "hump_m": d.hump_m(lev, ring),
            }
            for ring in GRAPHITE_RINGS
        ],
    }


def _graphite_cases(out: dict[str, Any]) -> None:
    d = diamagnetic_levitation
    names = ("G", "MU0", "RING_REMANENCE_T", "RING_OUTER_M", "RING_INNER_M", "RING_THICK_M", "CUBE_REMANENCE_T")
    names += ("CUBE_DENSITY_KG_M3", "BOX_M", "FLOORS", "WATER_CHI", "WATER_DENSITY_KG_M3", "EDGE_MIN_M", "EDGE_MAX_M")
    names += ("RING_LOW_M", "RING_HIGH_M", "START_RING_M", "HALVINGS", "FAR_M", "INFLECTION_M")
    moments = [d.moment_a_m2(edge) for edge in GRAPHITE_EDGES]
    out["graphite"] = {
        "constants": {name: getattr(d, name) for name in names},
        "field": [[h, d.field_t(h), d.gradient_t_m(h), d.curvature_t_m2(h)] for h in GRAPHITE_BELOW],
        "cubes": [[edge, d.moment_a_m2(edge), d.mass_kg(edge)] for edge in GRAPHITE_EDGES],
        "floor": [
            [m, a, chi, d.floor_push_n(m, a, chi), d.floor_stiffness_n_m(m, a, chi)]
            for m in moments
            for a in GRAPHITE_HEIGHTS
            for chi in d.FLOORS.values()
        ],
        "pulls": [[m, h, d.pull_n(m, h)] for m in moments for h in GRAPHITE_BELOW],
        "below": [[m, p, d.below_for_pull_m(m, p)] for m in moments for p in GRAPHITE_PULLS],
        "sideways": [[m, h, d.sideways_n_m(m, h)] for m in moments for h in GRAPHITE_BELOW[3:]],
        "bounces": [[k, m, d.bounce_hz(k, m)] for k in (-1.0, 0.0, 0.05, 5.0) for m in (1e-4, 9.375e-4)],
        "products": [[rho, chi, d.levitation_product_t2_m(rho, chi)] for rho, chi in ((1000, 8.8e-6), (2200, 450e-6))],
        "levitators": [_graphite_cube(d.Levitator(edge, floor)) for floor in d.FLOORS for edge in GRAPHITE_EDGES],
    }


#: The terrella: the page's start; the weakest magnet with the fastest
#: electrons (every latitude open); the strongest with the slowest; the magnet
#: leant towards the stream, away from it at a weaker field, and the farthest.
TERRELLA_SETTINGS = (
    (0.034, 1000.0, 0.0),
    (0.005, 5000.0, 0.0),
    (0.06, 250.0, 0.0),
    (0.034, 1000.0, 30.0),
    (0.017, 1000.0, -45.0),
    (0.06, 5000.0, 60.0),
)
#: Points the field is asked at, globe radii: the equator, a pole, on the
#: globe off its axes, out where the stream starts.
TERRELLA_POINTS = ((1.0, 0.0, 0.0), (0.0, 0.0, 1.0), (0.3, -0.5, 0.812403840463596), (-16.0, 4.0, -2.5))
#: Electrons of each setting's stream flown in full: its first 40.
TERRELLA_FLOWN = 40
#: The page's stream as far as the checks fly it, and its strikes kept.
TERRELLA_FIRST = 3000


def _terrella_draws(seed: int) -> list[float]:
    draw = terrella.uniforms(seed)
    return [next(draw) for _ in range(8)]


def _terrella_flight(f: Any) -> dict[str, Any]:
    return {
        "kind": f.kind,
        "steps": f.steps,
        "length": f.length,
        "strike": None if f.strike is None else list(f.strike),
        "direction": list(f.direction),
        "path": [list(p) for p in f.path],
    }


def _terrella_setting(setting: tuple[float, float, float]) -> dict[str, Any]:
    t = terrella.Terrella(*setting)
    f = terrella.frame(t)
    launches = [terrella.launch(f, seed, n) for seed, n in ((1, 0), (1, 1), (1, 39), (0, 7), (2**32 - 1, 2))]
    return {
        "terrella": asdict(t),
        "figures": asdict(terrella.figures(t)),
        "frame": asdict(f),
        "window": list(terrella.window(f)),
        "fields": [list(terrella.field(f, *p)) for p in TERRELLA_POINTS],
        "launches": [[list(p), list(u)] for p, u in launches],
        "integrals": [terrella.stormer_integral(f, p, u) for p, u in launches],
        "flights": [_terrella_flight(fl) for fl in terrella.stream(t, terrella.SEED, 0, TERRELLA_FLOWN)],
    }


def _terrella_cases(out: dict[str, Any]) -> None:
    start = terrella.Terrella()
    stream = terrella.stream(start, terrella.SEED, 0, TERRELLA_FIRST)
    struck = [n for n, f in enumerate(stream) if f.strike is not None]
    kept = [terrella.electron(start, terrella.SEED, n, keep=5) for n in (struck[0], 0)]
    out["terrella"] = {
        "constants": {
            name: getattr(terrella, name)
            for name in (
                "ELEMENTARY_CHARGE_C",
                "ELECTRON_MASS_KG",
                "LIGHT_M_S",
                "MU0_OVER_4PI",
                "REST_EV",
                "GLOBE_RADIUS_M",
                "FIELD_T",
                "ENERGY_EV",
                "TILT_DEG",
                "MIN_FIELD_T",
                "MAX_FIELD_T",
                "MIN_ENERGY_EV",
                "MAX_ENERGY_EV",
                "MOST_TILT_DEG",
                "LAUNCH_X",
                "WINDOW_EDGE",
                "WINDOW_NEAR",
                "WINDOW_FAR",
                "WINDOW_HIGH",
                "SPREAD",
                "TURN",
                "REACH",
                "ESCAPE",
                "MOST_STEPS",
                "SEED",
                "MOST_ELECTRONS",
            )
        },
        "series": [[deg, *terrella.cos_sin(deg * math.pi / 180)] for deg in (-90, -60, -45, -1, 0, 7, 30, 41, 48, 90)],
        "cosines": [[r, terrella.stormer_cosine(r)] for r in (0.05, 0.1, 0.25, 0.4, 0.42, 1.0)],
        "uniforms": {str(seed): _terrella_draws(seed) for seed in (0, 1, 2**32 - 1)},
        "settings": [_terrella_setting(s) for s in TERRELLA_SETTINGS],
        "struck": [[n, _terrella_flight(stream[n])] for n in struck],
        "lowest": terrella.lowest_latitude_deg(start, stream),
        "latitudes": [terrella.latitude_deg(start, stream[n].strike) for n in struck],
        "kept": [_terrella_flight(f) for f in kept],
    }


#: The sundial you stand in: the page's dial; a small one with a child's hand; the
#: southernmost and the northernmost latitude; a dial on the zone's meridian
#: and one far west of it. Each read at the moments below: the page's start,
#: winter and summer, the days of both changes, midnight, the clock's 24 h, a
#: leap day, the years at both ends, the Sun down.
SUNDIAL_DIALS = (
    analemmatic_sundial.Dial(),
    analemmatic_sundial.Dial(half_width_m=0.5, hand_m=0.3),
    analemmatic_sundial.Dial(latitude_deg=25.0, longitude_deg=-5.0),
    analemmatic_sundial.Dial(half_width_m=10.0, hand_m=5.0, latitude_deg=80.0, longitude_deg=15.0),
)
SUNDIAL_MOMENTS = tuple(
    analemmatic_sundial.Moment(year=y, day=d, clock_h=h)
    for y, d, h in (
        (2026, 172, 12.0),
        (2026, 172, 4.5),
        (2026, 172, 21.25),
        (2026, 42, 12.0),
        (2026, 87, 9.0),
        (2026, 88, 9.0),
        (2026, 297, 16.5),
        (2026, 298, 16.5),
        (2026, 307, 0.0),
        (2026, 349, 24.0),
        (2028, 366, 13.7),
        (1996, 1, 10.0),
        (2100, 200, 15.3),
        (2026, 121, 16.369749016949587),
    )
)
SUNDIAL_DAYS = (1, 42, 79, 121, 172, 266, 307, 355, 365)


def _sundial_dial(dial: Any) -> dict[str, Any]:
    s = analemmatic_sundial
    angles = [float(h) for h in range(-180, 181, 30)]
    points = [s.hour_point(dial, h) for h in angles]
    return {
        "dial": asdict(dial),
        "readings": [asdict(s.reading(dial, m)) for m in SUNDIAL_MOMENTS],
        "points": [list(p) for p in points],
        "read": [s.time_read_h(dial, *p) for p in points],
        "offsets": [s.date_offset_m(dial, dec) for dec in (-23.44, 0.0, 10.0, 23.44)],
        "clocks": [[s.clock_for_h(dial, 2026, day, t) for t in (6.0, 12.0, 15.0)] for day in SUNDIAL_DAYS],
        "sky": [list(s.sky_position(dial, h, dec)) for h in (-120.0, -45.0, 0.0, 60.0) for dec in (-23.0, 0.0, 23.0)],
    }


def _sundial_cases(out: dict[str, Any]) -> None:
    s = analemmatic_sundial
    years = (1996, 2000, 2025, 2026, 2027, 2028, 2100)
    curve = s.year_curve(s.Dial(), 2026)
    leap = s.year_curve(s.Dial(), 2028)
    out["sundial"] = {
        "constants": {
            name: getattr(s, name)
            for name in (
                "WINTERTHUR_LATITUDE_DEG",
                "WINTERTHUR_LONGITUDE_DEG",
                "ZONE_MERIDIAN_DEG",
                "DEG_PER_HOUR",
                "FIRST_YEAR",
                "LAST_YEAR",
                "MARCH",
                "OCTOBER",
                "CLOCK_ROUNDS",
            )
        },
        "calendar": [
            {
                "year": y,
                "leap": s.is_leap(y),
                "days": s.days_in_year(y),
                "to_year": s.days_to_year(y),
                "months": [s.month_start(y, m) for m in range(1, 13)],
                "sundays": [s.last_sunday(y, m) for m in range(1, 13)],
                "weekdays": [s.weekday(y, d) for d in (1, 59, 60, 200, 365)],
                "zones": [s.zone_h(y, d) for d in SUNDIAL_DAYS],
                "j2000": [s.days_since_j2000(y, d, h) for d in (1, 200) for h in (-2.0, 0.0, 11.5, 23.0)],
            }
            for y in years
        ],
        "suns": [asdict(s.sun(d)) for d in (-1461.5, -0.5, 0.0, 100.25, 9497.5, 9576.0, 9668.35, 36524.5)],
        "moments": [asdict(m) for m in SUNDIAL_MOMENTS],
        "dials": [_sundial_dial(dial) for dial in SUNDIAL_DIALS],
        "curve": [asdict(p) for p in curve[::7]],
        "curve_length": len(curve),
        "leap_curve": [asdict(p) for p in leap[::61]],
        "leap_length": len(leap),
    }


#: The sparkling grid: the page's grid; where one looks; the widest field on
#: the largest squares; lines as wide as the smallest squares; the thinnest
#: lines; wavy; discs; both on another grid; wavy where one looks, on a raster
#: coarser than the centre (lines a degree wide there would give naught all
#: along, rounding only). Off the sliders' steps where it costs nothing.
HERMANN_GRIDS = (
    hermann_grid.Grid(),
    hermann_grid.Grid(eccentricity_deg=0.0),
    hermann_grid.Grid(square_deg=4.0, line_deg=0.3, eccentricity_deg=20.0),
    hermann_grid.Grid(square_deg=0.5, line_deg=0.5, eccentricity_deg=7.3),
    hermann_grid.Grid(square_deg=2.37, line_deg=0.05, eccentricity_deg=11.0),
    hermann_grid.Grid(wavy=True),
    hermann_grid.Grid(discs=True),
    hermann_grid.Grid(square_deg=1.1, line_deg=0.42, eccentricity_deg=5.5, discs=True, wavy=True),
    hermann_grid.Grid(square_deg=3.0, line_deg=0.2, eccentricity_deg=0.0, wavy=True),
)
#: Which of them run the darkening against the eccentricity: every straight
#: one, and of the rastered ones the wavy page grid (each raster's run is some
#: seconds here).
HERMANN_PATHS = (0, 1, 2, 3, 4, 5)
#: The error function's arguments: past the reach either side, at it, within.
HERMANN_ERF = (-7.0, -6.0, -2.2, -0.5, 0.0, 1e-9, 0.31, 1.0, 1.7688521931823291, 3.9, 5.99, 6.0, 8.0)
#: Eccentricities for the field's size: Spillmann's points, between, the end.
HERMANN_ECCENTRICITIES = (0.0, 0.7, 2.0, 7.5, 15.0, 17.3, 20.0)
#: Every so many values of a picture and a raster.
HERMANN_STRIDE = 37
HERMANN_CELL_STRIDE = 97
#: Points the luminance is read at, ``(x, y, h)``: inside a line, on an edge,
#: at a corner, in a square, on a disc's rim, past half a period.
HERMANN_POINTS = ((0.0, 0.4, 0.014), (0.15, 0.6, 0.014), (0.16, 0.14, 0.02), (0.7, 0.5, 0.014), (0.21, 0.13, 0.01))


def _hermann_grid(k: int, g: Any) -> dict[str, Any]:
    h = hermann_grid
    xs, values = h.profile(g)
    shown = [v for row in h.picture(g) for v in row]
    case: dict[str, Any] = {
        "grid": asdict(g),
        "figures": asdict(h.figures(g)),
        "xs": _tiles_curve(xs),
        "profile": _tiles_curve(values),
        "picture": _tiles_curve(shown[::HERMANN_STRIDE]),
        "lines": [h.on_lines(g, x, s) for x in (0.0, 0.33, -1.1) for s in h.spreads(g.eccentricity_deg)],
        "luminance": [h.luminance(g, x, y, step) for x, y, step in HERMANN_POINTS],
    }
    if not h.exact(g):
        case["cells"] = _tiles_curve([v for row in h.raster(g) for v in row][::HERMANN_CELL_STRIDE])
    if k in HERMANN_PATHS:
        case["path"] = _tiles_curve(h.eccentricity_path(g)[1])
    return case


def _hermann_cases(out: dict[str, Any]) -> None:
    h = hermann_grid
    out["hermann"] = {
        "constants": {
            name: getattr(h, name)
            for name in (
                "FIELD_CENTRES",
                "SURROUND_RATIO",
                "CENTRE_PER_SIGMA",
                "REACH",
                "SQUARE_MIN",
                "SQUARE_MAX",
                "LINE_MIN",
                "LINE_MAX",
                "ECCENTRICITY_MAX",
                "DISC_RATIO",
                "DISC_LINES",
                "WAVE",
                "RASTER",
                "PICTURE",
                "PROFILE",
                "ECCENTRICITY_STEPS",
            )
        },
        "erf": [[x, h.erf(x)] for x in HERMANN_ERF],
        "fields": [[e, h.centre_deg(e), *h.spreads(e)] for e in HERMANN_ECCENTRICITIES],
        "weights": [
            [p, x, s, _tiles_curve(h.weights(p, x, s))]
            for p, x, s in ((1.8, 0.3, 0.06), (0.75, -0.2, 1.55), (5.0, 2.4, 0.004))
        ],
        "points": [list(p) for p in HERMANN_POINTS],
        "stride": HERMANN_STRIDE,
        "cell_stride": HERMANN_CELL_STRIDE,
        "paths": list(HERMANN_PATHS),
        "grids": [_hermann_grid(k, g) for k, g in enumerate(HERMANN_GRIDS)],
    }


#: The echo tube: the page's tube; a hot day in the longest; the narrowest in
#: the cold, short; the widest in the heat, long; a 10 cm tube 10 m long. Each
#: at frequencies from the lowest to the highest, below and above its cut-off;
#: the calls' spectra at both ends of the band and on a line; the open end over
#: ka from naught past the fit's range; the fade at both ends and between; the
#: transform on a short list; the traces of every call at the rim, a clap in the
#: middle, and a clap in the hot long tube and in the narrow one.
ECHO_TUBES = (
    echo_tube.Tube(),
    echo_tube.Tube(length_m=100.0, air_c=30.0),
    echo_tube.Tube(length_m=10.0, diameter_m=0.05, air_c=-10.0),
    echo_tube.Tube(length_m=100.0, diameter_m=0.6, air_c=40.0),
    echo_tube.Tube(length_m=10.0, diameter_m=0.1, air_c=17.3),
)
ECHO_HZ = (20.0, 50.0, 250.0, 336.0, 502.0, 503.5, 600.0, 1000.0, 2011.5, 4000.0)
ECHO_SPECTRUM_HZ = (0.0, 0.25, 199.0, 200.0, 999.5, 1876.0, 4096.0)
ECHO_KA = (0.0, 1e-3, 0.0229, 0.5, 1.0, 3.83, 9.2)
ECHO_ARRIVALS = (0.0, 1.0, 1.35, 1.4, 1.5, 1.649, 1.65, 3.0)
ECHO_XS = (0.0, 0.5, 1.0, 1.8411837813406593, 2.2, 3.0)
ECHO_TRACES = (
    (0, "clap", "rim"),
    (0, "clap", "middle"),
    (0, "shout", "rim"),
    (0, "whistle", "rim"),
    (1, "clap", "rim"),
    (2, "clap", "rim"),
)
ECHO_CONSTANTS = (
    "SOUND_0C_M_S",
    "KELVIN",
    "VISCOSITY_M2_S",
    "GAMMA",
    "PRANDTL",
    "END_ALPHA",
    "END_NU",
    "CROSS_FROM",
    "CROSS_TO",
    "SERIES_TINY",
    "SHORTEST_M",
    "LONGEST_M",
    "NARROWEST_M",
    "WIDEST_M",
    "COLDEST_C",
    "WARMEST_C",
    "LENGTH_M",
    "DIAMETER_M",
    "AIR_C",
    "CHOSEN_HZ",
    "START_CALL",
    "START_PLACE",
    "LOWEST_HZ",
    "HIGHEST_HZ",
    "SAMPLE_HZ",
    "SAMPLES",
    "CALL_AT_S",
    "BLOCK",
    "FADE_FROM_S",
    "LATEST_S",
    "CLAP_S",
    "SHOUT_HZ",
    "FORMANTS_HZ",
    "FORMANT_SHARES",
    "FORMANT_WIDTH_HZ",
    "SHOUT_FLOOR",
    "SHOUT_S",
    "WHISTLE_HZ",
    "WHISTLE_OCTAVE",
    "WHISTLE_S",
    "SHARES",
    "SPECTRUM_POINTS",
    "DB_PER_NP",
    "CALLS",
    "SWEEP_LATER",
)


def _pair(z: complex) -> list[float]:
    return [z.real, z.imag]


def _echo_curve(values: tuple[float, ...]) -> dict[str, Any]:
    """A trace in the thinned shape, every 16th block, its largest and its last
    kept, so each point is held against the curve's largest."""
    peak = max(range(len(values)), key=values.__getitem__)
    at = sorted({*range(0, len(values), 16), peak, len(values) - 1})
    return {"length": len(values), "at": at, "values": [values[i] for i in at]}


def _echo_tube_case(tube: Any) -> dict[str, Any]:
    e = echo_tube
    hzs = [f for f in ECHO_HZ if e.LOWEST_HZ <= f <= e.HIGHEST_HZ]
    return {
        "tube": asdict(tube),
        "delay_s": e.delay_s(tube),
        "cutoff_hz": e.cutoff_hz(tube),
        "at": [
            {
                "hz": f,
                "figures": asdict(e.figures(tube, f)),
                "wall_np_m": e.wall_np_m(tube, f),
                "reflection": _pair(e.end_reflection(tube, f)),
                "end_correction_m": e.end_correction_m(tube, f),
                "group_speed_m_s": e.group_speed_m_s(tube, f),
                "plane": _pair(e.plane_echo(tube, f)),
                "cross": _pair(e.cross_echo(tube, f)),
            }
            for f in hzs
        ],
        "sweeps": {call: [asdict(p) for p in e.sweep(tube, call, "rim")] for call in e.CALLS},
        "spectrum": [asdict(level) for level in e.spectrum(tube, "shout", "rim")],
    }


def _echo_cases(out: dict[str, Any]) -> None:
    e = echo_tube
    page = ECHO_TUBES[0]
    out["echo"] = {
        "constants": {name: getattr(e, name) for name in ECHO_CONSTANTS},
        "xs": list(ECHO_XS),
        "bessel": [[e.bessel_j(m, x) for x in ECHO_XS] for m in (0, 1, 2)],
        "cross_zero": e.cross_zero(),
        "reflections": [[ka, _pair(e.reflection(ka))] for ka in ECHO_KA],
        "fades": [[t, e.fade(t)] for t in ECHO_ARRIVALS],
        "lines": {call: [list(line) for line in e.lines(call)] for call in e.CALLS},
        "calls": {call: [[f, _pair(e.call_spectrum(call, f))] for f in ECHO_SPECTRUM_HZ] for call in e.CALLS},
        "transform": {
            "values": [[math.sin(3 * k + 1), math.cos(k * k)] for k in range(16)],
            "result": [
                _pair(z) for z in e.inverse_fft([complex(math.sin(3 * k + 1), math.cos(k * k)) for k in range(16)])
            ],
        },
        "tubes": [_echo_tube_case(tube) for tube in ECHO_TUBES],
        "spectra": [
            {"call": call, "place": place, "levels": [asdict(level) for level in e.spectrum(page, call, place)]}
            for call, place in (("clap", "rim"), ("clap", "middle"), ("whistle", "rim"))
        ],
        "middle_sweep": [asdict(p) for p in e.sweep(page, "clap", "middle")],
        "traces": [
            {
                "tube": k,
                "call": call,
                "place": place,
                "trace": {
                    name: _echo_curve(values) for name, values in asdict(e.trace(ECHO_TUBES[k], call, place)).items()
                },
            }
            for k, call, place in ECHO_TRACES
        ],
    }


#: The branching ink: the draws of seeds at both ends of the 32 bits and the
#: exhibit's; runs as the page grows them — the exhibit's first 800 particles
#: (its run begins so), one at the sticking probability one half, one at the
#: least, a lone seed, and one too small for a fit from past 2³¹ — each run's
#: places as two strings, its counts, its radii of gyration, its dimension and
#: where its newest tenth stuck; the fastest wavelength over the page's gaps
#: and speeds; Saffman and Taylor's finger.
INK_SEEDS = (0, 1981, 2**32 - 1)
INK_RUNS = ((800, 1.0, 1981), (400, 0.5, 7), (150, 0.05, 2**32 - 1), (1, 1.0, 0), (60, 1.0, 2**31))
INK_CELLS = ((0.000508, 0.0025), (0.00005, 0.1), (0.002, 0.0001), (0.001, 0.01))
INK_FINGER_XS = (0.0, -0.05, -0.2, -0.5, -1.0, -3.0)


def _ink_run(particles: int, sticking: float, seed: int) -> dict[str, Any]:
    f = ink_fractal
    c = f.grow(particles, sticking, seed)
    radii = f.gyration_radii(c)
    return {
        "particles": particles,
        "sticking": sticking,
        "seed": seed,
        "xs": ",".join(str(x) for x in c.xs),
        "ys": ",".join(str(y) for y in c.ys),
        "counts": {"walkers": c.walkers, "killed": c.killed, "contacts": c.contacts, "steps": c.steps},
        "radius": f.radius(c),
        "gyration": [radii[n - 1] for n in sorted({1, *f.ladder(particles), particles})],
        "dimension": f.dimension(c) if len(f.ladder(particles)) >= 3 else None,
        "newest": list(f.newest_places(c)),
    }


def _ink_cases(out: dict[str, Any]) -> None:
    f = ink_fractal
    out["ink"] = {
        "constants": {
            name: getattr(f, name)
            for name in (
                "EXHIBIT_PARTICLES",
                "EXHIBIT_SEED",
                "MOST_PARTICLES",
                "LEAST_STICKING",
                "LAUNCH_GAP",
                "KILL_FACTOR",
                "FIT_BASE",
                "DLA_DIMENSION",
                "OIL_VISCOSITY_PA_S",
                "OIL_TENSION_N_M",
                "CELL_GAP_M",
                "CELL_SPEED_M_S",
                "GAP_RANGE_M",
                "SPEED_RANGE_M_S",
                "FINGER_SHARE",
            )
        },
        "words": [{"seed": seed, "words": list(f.words(seed, 64))} for seed in INK_SEEDS],
        "runs": [_ink_run(*r) for r in INK_RUNS],
        "ladder": list(f.ladder(f.MOST_PARTICLES)),
        "cells": [
            {"gap_m": gap, "speed_m_s": speed, "fastest_m": f.fastest_wavelength_m(gap, speed)}
            for gap, speed in INK_CELLS
        ],
        "finger": [[x, f.finger_half_width(x)] for x in INK_FINGER_XS],
    }


#: The floating superconductor: two magnets (the page's and a weaker, flatter
#: one); distances from the magnet's middle near, at and past each cooling
#: distance; balances that hold, a disc too heavy to hang and one pressed onto
#: the magnet; the page's setups at every side, both ends of each slider and
#: either side of 93 K; bounces from naught to past their fading; falls onto the
#: magnet and away from it, before and after they end.
SUPER_MAGNETS = ((1.3, 0.015, 0.01), (1.0, 0.02, 0.005))
SUPER_DISTANCES_M = (0.005, 0.0075, 0.01, 0.015, 0.02, 0.03)
SUPER_COOLED_M = (0.007, 0.015, 0.025)
SUPER_BALANCES = (
    (1.828, 0.015, 0.196, "above"),
    (1.828, 0.015, 0.196, "below"),
    (1.828, 0.015, 0.6, "below"),
    (1.828, 0.007, 500.0, "above"),
    (0.5, 0.025, 0.05, "below"),
    (0.5, 0.025, 0.004, "below"),
)
SUPER_GAPS_M = (0.002, 0.005, 0.01, 0.015, 0.02)
SUPER_MASSES_KG = (0.005, 0.02, 0.06, 0.1)
SUPER_WARM_K = (77.0, 92.9, 93.0, 100.0)
SUPER_HZ = (0.5, 3.0, 17.09, 23.27, 36.5)
SUPER_TIMES_S = (0.0, 0.001, 0.0123, 0.05, 0.5, 2.0)
SUPER_FALLS = ((0.0095, "above"), (0.0107, "below"), (0.0, "above"), (0.02, "below"))
SUPER_FALL_TIMES_S = (0.0, 0.01, 0.03, 0.05, 0.2)


def _superconductor_cases(out: dict[str, Any]) -> None:
    s = superconductor
    moment = s.MOMENT_A_M2
    grid = [s.Setup(gap, mass, side) for side in s.SIDES for gap in SUPER_GAPS_M for mass in SUPER_MASSES_KG]
    warm = [s.Setup(temperature_k=k, side=side) for side in s.SIDES for k in SUPER_WARM_K]
    out["superconductor"] = {
        "constants": {
            name: getattr(s, name)
            for name in (
                "MU0",
                "CRITICAL_K",
                "NITROGEN_K",
                "REMANENCE_T",
                "MAGNET_DIAMETER_M",
                "MAGNET_HEIGHT_M",
                "SIDES",
                "COOLING_MIN_M",
                "COOLING_MAX_M",
                "MASS_MIN_KG",
                "MASS_MAX_KG",
                "WARMEST_K",
                "STRONGEST",
                "HALVINGS",
                "PUSH_M",
                "DAMPING",
                "DROP_M",
                "MOMENT_A_M2",
                "HALF_HEIGHT_M",
            )
        },
        "moments": [[*m, s.moment_a_m2(*m)] for m in SUPER_MAGNETS],
        "forces": [
            {
                "distance_m": z,
                "cooled_m": z0,
                "push": s.mirror_push_n(moment, z),
                "pull": s.frozen_pull_n(moment, z, z0),
                "force": s.force_n(moment, z, z0),
                "stiffness": s.stiffness_n_m(moment, z, z0),
            }
            for z in SUPER_DISTANCES_M
            for z0 in SUPER_COOLED_M
        ],
        "strongest": [[z0, s.strongest_pull_m(z0), s.strongest_pull_n(moment, z0)] for z0 in SUPER_COOLED_M],
        "balances": [[*b, s.balance_m(*b)] for b in SUPER_BALANCES],
        "setups": [{"setup": asdict(setup), "figures": asdict(s.figures(setup))} for setup in grid + warm],
        "bounces": [[hz, t, s.bounce_m(hz, t)] for hz in SUPER_HZ for t in SUPER_TIMES_S],
        "falls": [
            [gap, side, t, s.fallen_gap_m(gap, side, t)] for gap, side in SUPER_FALLS for t in SUPER_FALL_TIMES_S
        ],
        "heaviest": [[gap, s.heaviest_kg(gap)] for gap in SUPER_GAPS_M],
    }


#: The drinking bird's rooms: the page's; humid to the last that dips and the
#: first that stands; saturated; the dry and the humid ends of the
#: temperatures; Stull's example; one in between. Its times: the rise, the
#: tip, the dip and the next rises, round the interval.
BIRD_AIRS = (
    (22.5, 50.0),
    (22.5, 65.0),
    (22.5, 85.0),
    (22.5, 96.0),
    (22.5, 97.0),
    (22.5, 100.0),
    (10.0, 0.0),
    (35.0, 0.0),
    (35.0, 100.0),
    (10.0, 95.0),
    (20.0, 50.0),
    (30.0, 75.0),
)
BIRD_TIMES_S = (0.0, 0.25, 1.0, 4.0, 8.5, 9.0, 9.5, 12.0, 30.0, 100.0, 600.0)
BIRD_TEMPERATURES_C = (-40.0, 0.0, 10.0, 15.758, 22.5, 25.0, 35.0, 40.0)
BIRD_COLUMNS_M = (0.0, 0.0334, 0.07385, 0.5)
BIRD_HUMIDITIES_PCT = (0.0, 50.0, 52.0, 65.0, 75.0, 75.4, 75.6, 85.0, 96.0, 97.0, 100.0)


def _bird_cases(out: dict[str, Any]) -> None:
    b = drinking_bird
    airs = [b.Air(t, h) for t, h in BIRD_AIRS]
    out["bird"] = {
        "constants": {
            name: getattr(b, name)
            for name in (
                "KELVIN",
                "PRESSURE_KPA",
                "EPSILON_G_KG",
                "B_PER_KPA",
                "C_MAGNUS",
                "ALPHA_C",
                "BETA_G_KG_K",
                "BRACKET_K",
                "HALVINGS",
                "ANTOINE_A",
                "ANTOINE_B",
                "ANTOINE_C",
                "LIQUID_KG_M3",
                "NECK_M",
                "HEAD_M",
                "HEAT_J_K",
                "LATENT_J_KG",
                "START_M",
                "TIP_M",
                "RATE_KG_S",
                "RATE_C",
                "RATE_PCT",
                "DIP_S",
                "AIR_C",
                "HUMIDITY_PCT",
                "COOLEST_C",
                "WARMEST_C",
                "DRY_FIT",
                "HUMID_FIT",
                "FIT_TURN",
                "MEASURED_FROM_PCT",
                "MEASURED_TO_PCT",
            )
        },
        "airs": [
            {
                "air": asdict(air),
                "wet_c": b.wet_bulb_c(air),
                "evaporation_kg_s": b.evaporation_kg_s(air),
                "cooling_s": b.cooling_s(air),
                "figures": asdict(b.figures(air)),
                "moments": [asdict(b.moment(air, t)) for t in BIRD_TIMES_S],
            }
            for air in airs
        ],
        "times": list(BIRD_TIMES_S),
        "vapours": [
            [t, b.saturation_kpa(t), b.mixing_ratio_g_kg(b.saturation_kpa(t)), b.vapour_pa(t)]
            for t in BIRD_TEMPERATURES_C
        ],
        "heads": [[t, z, b.head_c(t, z), b.column_m(1000 * z)] for t in (10.0, 22.5, 35.0) for z in BIRD_COLUMNS_M],
        "measured": [[h, b.measured_interval_s(h)] for h in BIRD_HUMIDITIES_PCT],
    }


#: The coin sorter: the page's sweeps from the slowest to the fastest; each
#: coin thrown from just above where it would keep up with the magnet to far
#: past the page's range; the forces from a crawl to far past every coin's
#: ``w``; ``G`` from naught to large; the copper coin lifted and the
#: cupronickel coin not, followed to the tray and past its landing; a coin too
#: slow to throw for aluminium and for cupronickel.
COINS_SWEEPS_M_S = (5.0, 7.5, 10.0, 16.0, 33.3, 40.0)
COINS_THROWS_M_S = (3.5, 5.0, 7.5, 10.0, 16.0, 25.0, 40.0, 120.0)
COINS_FORCES_M_S = (1e-3, 1.0, 10.0, 16.185575426876444, 1e3, 1e5)
COINS_XS = (0.0, 1e-8, 1e-3, 0.1, 0.62, 1.0, 4.0, 30.0)
COINS_AFTER_S = (0.0, 0.02, 0.1, 0.25, 0.3, 2.0)
COINS_LANDINGS = ((0.0, 0.0), (1.0, 0.0), (2.5, 1.5), (0.05, 0.0))
COINS_CAUGHT = (("aluminium", 2.5), ("cupronickel", 0.05))


def _coins_cases(out: dict[str, Any]) -> None:
    e = eddy_sorter
    thrown = [m for m in e.METALS if not m.magnetic]
    placed = [(name, e.throw(e.metal(name), 10.0)) for name in ("copper", "cupronickel")]
    out["coins"] = {
        "constants": {
            **{
                name: getattr(e, name)
                for name in (
                    "MU0",
                    "REMANENCE_T",
                    "MAGNET_DIAMETER_M",
                    "MAGNET_HEIGHT_M",
                    "TRACK_M",
                    "COIN_DIAMETER_M",
                    "COIN_THICKNESS_M",
                    "DROP_M",
                    "SWEEP_M_S",
                    "SWEEP_MIN_M_S",
                    "SWEEP_MAX_M_S",
                    "HALVINGS",
                )
            },
            "METALS": [asdict(m) for m in e.METALS],
        },
        "sorters": [
            {"sorter": asdict(e.Sorter(v)), "figures": asdict(e.figures(e.Sorter(v)))} for v in COINS_SWEEPS_M_S
        ],
        "throws": [
            {"coin": m.name, "v": v, "throw": asdict(e.throw(m, v))}
            for m in thrown
            for v in COINS_THROWS_M_S
            if not (m.name == "aluminium" and v < 4)
        ],
        "forces": [[m.name, v, e.lift_n(m, v), e.drag_n(m, v)] for m in thrown for v in COINS_FORCES_M_S],
        "slow": [[m.name, e.slow_m_s(m), e.per_density(m), e.own_speed_m_s(m)] for m in thrown],
        "areas": [[x, e.sweep_area(x)] for x in COINS_XS],
        "places": [
            {"coin": name, "throw": asdict(t), "at": [[s, *e.place_m(t, s)] for s in COINS_AFTER_S]}
            for name, t in placed
        ],
        "landings": [[u, up, e.landing_m(u, up)] for u, up in COINS_LANDINGS],
        "caught": [list(c) for c in COINS_CAUGHT],
    }


#: Sinking with closed eyes: the page's platform; one just under the threshold
#: and one at it; open eyes; a drop too short for its top speed, braking at the
#: peak; the engine's two corners; a long, slow one. At each, the state at
#: shares of the time it takes to stop, through every phase's ends, and long
#: after; the speeds either side of the line where the felt reads as nothing.
SINKING_PLATFORMS = (
    vestibular.Platform(),
    vestibular.Platform(accel_m_s2=0.066),
    vestibular.Platform(accel_m_s2=0.067),
    vestibular.Platform(eyes_open=True),
    vestibular.Platform(drop_m=0.1, accel_m_s2=0.05, top_m_s=0.5),
    vestibular.Platform(drop_m=0.1, accel_m_s2=0.01, top_m_s=0.02),
    vestibular.Platform(drop_m=3.0, accel_m_s2=2.0, top_m_s=1.0),
    vestibular.Platform(drop_m=2.0, accel_m_s2=0.1, top_m_s=0.3),
)
SINKING_SHARES = (0.0, 0.01, 0.03, 0.05, 0.2, 0.5, 0.9, 0.95, 0.97, 0.999, 1.0, 1.2, 1.6, 2.5, 8.0)
SINKING_SPEEDS_M_S = (-0.1, -vestibular.NOTICED_M_S, -0.02, -1e-9, 0.0, 1e-9, 0.02, vestibular.NOTICED_M_S, 0.1)


def _sinking_platform(p: Any) -> dict[str, Any]:
    stop = vestibular.figures(p).stop_s
    states = [vestibular.state(p, share * stop) for share in SINKING_SHARES]
    return {
        "platform": asdict(p),
        "phases": [asdict(ph) for ph in vestibular.phases(p)[:3]],
        "figures": asdict(vestibular.figures(p)),
        "states": [asdict(s) for s in states],
        "felt": [vestibular.felt_direction(p, s) for s in states],
    }


def _sinking_cases(out: dict[str, Any]) -> None:
    out["sinking"] = {
        "constants": {
            name: getattr(vestibular, name)
            for name in (
                "G",
                "THRESHOLD_M_S2",
                "TIME_CONSTANT_S",
                "THRESHOLD_CYCLE_S",
                "NOTICED_M_S",
                "DROP_M",
                "ACCEL_M_S2",
                "TOP_M_S",
            )
        },
        "shares": list(SINKING_SHARES),
        "platforms": [_sinking_platform(p) for p in SINKING_PLATFORMS],
        "directions": [[v, vestibular.direction(v), vestibular.direction(v, 0.0)] for v in SINKING_SPEEDS_M_S],
    }


#: The depth amplifier: the page's mirrors (3 m, 30″) and the eyes alone; a
#: trained eye and a poor one on narrow and middling bases; the widest base at
#: the poorest acuity. Each with the page's scene and a scene of the nearest
#: and the farthest things allowed, a thing at its own reach, and one past it;
#: the angles, the seen places and the steps directly at distances from 2 m to
#: 50 km; the disparity curve for each base, the reach curve for each acuity.
DEPTH_DEVICES = (
    depth_amplifier.Device(),
    depth_amplifier.Device(base_m=depth_amplifier.EYES_M),
    depth_amplifier.Device(base_m=0.2, acuity_arcsec=5.0),
    depth_amplifier.Device(base_m=1.234, acuity_arcsec=137.0),
    depth_amplifier.Device(base_m=3.0, acuity_arcsec=300.0),
)
DEPTH_SCENE_EDGES = (
    depth_amplifier.Thing("post", 2.0, 0.3),
    depth_amplifier.Thing("tree", 446.0, 20.0),
    depth_amplifier.Thing("house", 448.0, 9.5),
    depth_amplifier.Thing("tower", 20_000.0, 80.0),
    depth_amplifier.Thing("mountain", 50_000.0, 2_000.0),
)
DEPTH_DISTANCES_M = (2.0, 6.0, 15.0, 77.7, 200.0, 800.0, 3_333.0, 10_000.0, 50_000.0)


def _depth_device(device: Any) -> dict[str, Any]:
    d = depth_amplifier
    curve = d.disparity_curve(device.base_m)
    return {
        "device": asdict(device),
        "figures": asdict(d.figures(device)),
        "edges": asdict(d.figures(device, DEPTH_SCENE_EDGES)),
        "steps": [d.step_m(device.base_m, device.acuity_arcsec, x) for x in DEPTH_DISTANCES_M],
        "curve": [list(curve[0]), list(curve[1]), list(curve[2])],
        "reach": [list(c) for c in d.reach_curve(device.acuity_arcsec)],
    }


def _depth_cases(out: dict[str, Any]) -> None:
    d = depth_amplifier
    bases = (d.EYES_M, 0.5, 3.0)
    out["depth"] = {
        "constants": {
            name: getattr(d, name)
            for name in (
                "EYES_M",
                "ACUITY_ARCSEC",
                "ARCSEC_RAD",
                "BASE_MIN_M",
                "BASE_MAX_M",
                "ACUITY_MIN_ARCSEC",
                "ACUITY_MAX_ARCSEC",
                "NEAREST_M",
                "FARTHEST_M",
                "TALLEST_M",
                "KINDS",
                "START_KIND",
                "CURVE_LOW",
                "CURVE_HIGH",
                "CURVE_PER_DECADE",
                "REACH_POINTS",
            )
        },
        "scene": [asdict(t) for t in d.SCENE],
        "edges": [asdict(t) for t in DEPTH_SCENE_EDGES],
        "distances": list(DEPTH_DISTANCES_M),
        "angles": [
            [b, x, d.vergence_rad(b, x), d.seen_distance_m(b, x), d.farthest_m(b, 30.0), d.base_for_m(x, 30.0)]
            for b in bases
            for x in DEPTH_DISTANCES_M
        ],
        "disparities": [[b, d.disparity_rad(b, 200.0, 800.0), d.disparity_rad(b, 800.0, 15.0)] for b in bases],
        "devices": [_depth_device(device) for device in DEPTH_DEVICES],
    }


#: The fire whirl: the page's start; no swirl at the weakest fire; the
#: strongest swirl at both ends of the fire; the swirl just past where the
#: whirl outgrows the plain flame, and just short of it; the measurements'
#: ends; a weak fire between.
TORNADO_WHIRLS = (
    (55.0, 1.5),
    (0.0, 0.4),
    (70.0, 1.9),
    (70.0, 0.4),
    (18.0, 1.5),
    (17.0, 1.5),
    (35.0, 1.9),
    (65.0, 0.4),
    (30.0, 0.75),
)
#: The slats' angles every 5°, the dimensionless circulations asked of the
#: inverse, the fires for Heskestad's flame (and the NRC's 250 kW on 0.28 m²),
#: the radii out from the axis to the ring.
TORNADO_ANGLES = tuple(5.0 * k for k in range(15))
TORNADO_STARS = (0.0, 3.0, 6.6, 13.4, 20.3, 25.0)
TORNADO_FIRES = ((0.4, 0.04), (0.75, 0.04), (1.0, 0.04), (1.5, 0.04), (1.9, 0.04), (250.0, 0.5970821))
TORNADO_RADII = (0.0, 0.005, 0.01, 0.02, 0.03, 0.04, 0.08, 0.15)


def _tornado_cases(out: dict[str, Any]) -> None:
    f = fire_whirl
    out["tornado"] = {
        "constants": {
            name: getattr(f, name)
            for name in (
                "HESKESTAD_Q",
                "HESKESTAD_D",
                "WHIRL_K",
                "FIT_LOW",
                "FIT_HIGH",
                "FIT_MOST_KW",
                "POOL_GROWTH",
                "BURNER_M",
                "RING_M",
                "TOWER_M",
                "CORE_M",
                "INFLOW_M_S",
                "SLATS",
                "ANGLE_DEG",
                "POWER_KW",
                "ANGLE_MAX_DEG",
                "POWER_MIN_KW",
                "POWER_MAX_KW",
            )
        },
        "scale": f.circulation_scale_m2_s(),
        "angles": [
            [a, f.circulation_m2_s(a), f.whirl_law_m(f.circulation_m2_s(a)), f.in_fit(f.circulation_m2_s(a))]
            for a in TORNADO_ANGLES
        ],
        "stars": [[s, f.angle_deg(s)] for s in TORNADO_STARS],
        "fires": [[q, d, f.plain_height_m(q, d)] for q, d in TORNADO_FIRES],
        "radii": list(TORNADO_RADII),
        "swirls": [f.swirl_m_s(f.circulation_m2_s(f.ANGLE_DEG), r) for r in TORNADO_RADII],
        "rayleigh": [f.rayleigh_s2(f.circulation_m2_s(f.ANGLE_DEG), r) for r in TORNADO_RADII[1:]],
        "turns": [[a, r, f.inflow_turn_rad(a, r)] for a in (0.0, 55.0, 70.0) for r in TORNADO_RADII[1:]],
        "pulls": [f.core_pull_g(f.circulation_m2_s(a)) for a in TORNADO_ANGLES],
        "whirls": [
            {"whirl": asdict(w), "flame_m": f.flame_height_m(w), "figures": asdict(f.figures(w))}
            for w in (f.Whirl(angle_deg=a, power_kw=q) for a, q in TORNADO_WHIRLS)
        ],
    }


#: The birthday paradox: the chances at the counts a page shows (none, one, the
#: even odds and either side of them, the calendar full and one more, where
#: real births turn for yours, three's last, the room's most), for every match
#: and both ways the births fall; the first match of five rooms, one where
#: nobody of the most shares yours; the days of three rooms; every month's
#: first and last day round the 29th of February.
BIRTHDAY_AT = (0, 1, 2, 3, 10, 22, 23, 24, 50, 57, 86, 87, 88, 89, 120, 252, 253, 254, 300)
BIRTHDAY_AT += (365, 366, 367, 419, 420, 500, 731, 732, 733, 1000, 2000)
BIRTHDAY_SEEDS = (0, 1939, 1940, 2430, 2**32 - 1)
BIRTHDAY_ROOMS = 200
BIRTHDAY_DAYS = (0, 30, 31, 58, 59, 60, 181, 364, 365)


def _birthday_kind(variant: str, births: str) -> dict[str, Any]:
    b = birthday
    chances = b.chances(variant, births, b.MOST_PEOPLE)
    return {
        "variant": variant,
        "births": births,
        "chances": [chances[n] for n in BIRTHDAY_AT],
        "even_odds": b.even_odds(variant, births),
        "mean_first": b.mean_first(variant, births),
        "matches": [
            {"seed": s, "match": None if m is None else asdict(m)}
            for s, m in ((s, b.first_match(variant, births, s)) for s in BIRTHDAY_SEEDS)
        ],
        "rooms": list(b.rooms(variant, births, b.EXHIBIT_SEED, BIRTHDAY_ROOMS)),
    }


def _birthday_cases(out: dict[str, Any]) -> None:
    b = birthday
    names = ("VARIANTS", "BIRTHS", "MONTH_DAYS", "CALENDAR_DAYS", "LEAP_DAY", "US_BIRTHS", "MOST_PEOPLE")
    out["birthday"] = {
        "constants": {name: getattr(b, name) for name in (*names, "ROOMS_A_PRESS", "MOST_ROOMS", "EVEN")},
        "at": list(BIRTHDAY_AT),
        "weights": {w: list(b.weights(w)) for w in b.BIRTHS},
        "kinds": [_birthday_kind(v, w) for v in b.VARIANTS for w in b.BIRTHS],
        "birthdays": [
            {"births": w, "seed": s, "days": list(b.birthdays(w, s, 40))}
            for w in b.BIRTHS
            for s in (0, 1939, 2**32 - 1)
        ],
        "dates": [[d, *b.date_of(d)] for d in BIRTHDAY_DAYS],
    }


#: Caesar's shift: the fold of every letter it knows, capitals and the sharp
#: s's two among them; the wheel at naught, Caesar's 3, Wikipedia's 23 and 25;
#: each language's book cracked from its first letter to all of it, shifted by
#: 3 and by 17, with the commonest letter's rule; the whole alphabet, which ties
#: every shift, two letters that tie two, the worked example's cipher; the
#: page's first press in every language, the trick's longer one, runs from the
#: seeds' ends (the last wrapping round); random letters; the fewest letters on
#: curves that dip back, never rise, start high; the unicity distances.
CAESAR_TEXTS = (
    "Ärger über Größe, ẞ! Œuvre née à Cañón; ŐŰ őű ÆØÅ æøå ÿ Ÿ 42 € —",
    "THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG",
    "",
)
CAESAR_SHIFTS = (0, 3, 23, 25)
CAESAR_PREFIXES = (1, 2, 3, 5, 8, 13, 40)
CAESAR_WORKED = (
    "aoljhlzhyjpwolypzvulvmaollhysplzaruvduhukzptwslzajpwolyzpapzhafwlvmzbizapabapvujpwolypudopjolhjoslaalypuaolwsh"
    "pualeapzzopmalkhjlyahpuubtilyvmwshjlzkvduaolhswohila"
)
CAESAR_CURVES = ((0.2, 0.95, 0.85, 0.92, 0.97), (0.2, 0.5), (0.95, 0.96), (0.5, 0.9, 1.0))


def _caesar_cracks(language: str) -> list[dict[str, Any]]:
    c = caesar_cipher
    found = c.letters(c.SAMPLES[language])
    out = []
    for shift in (3, 17):
        moved = [(i + shift) % c.LETTERS for i in found]
        for n in (*CAESAR_PREFIXES, len(moved)):
            counts = c.counts(moved[:n])
            crack = asdict(c.crack(counts, language))
            out.append(
                {"shift": shift, "n": n, "crack": crack, "commonest": list(c.commonest_shifts(counts, language))}
            )
    return out


def _caesar_cases(out: dict[str, Any]) -> None:
    c = caesar_cipher
    names = ("ALPHABET", "LETTERS", "LANGUAGES", "SHARES", "FOLDS", "TEXTS_A_PRESS", "MOST_TEXTS", "MOST_LETTERS")
    names += ("TRICK_LETTERS", "TIE", "EVEN", "NINE_IN_TEN", "CAESAR_KEYS", "REDUNDANCY_BITS", "SAMPLES")
    first = {lang: asdict(c.chances(lang, c.EXHIBIT_SEED, c.TEXTS_A_PRESS, c.MOST_LETTERS)) for lang in c.LANGUAGES}
    out["caesar"] = {
        "constants": {name: getattr(c, name) for name in (*names, "SAMPLE_SOURCES")},
        "seed": c.EXHIBIT_SEED,
        "weights": {lang: list(c.weights(lang)) for lang in c.LANGUAGES},
        "commonest": {lang: c.commonest(lang) for lang in c.LANGUAGES},
        "texts": [
            {
                "text": text,
                "fold": c.fold(text),
                "letters": list(c.letters(text)),
                "encrypted": [c.encrypt(text, s) for s in CAESAR_SHIFTS],
                "decrypted": [c.decrypt(c.encrypt(text, s), s) for s in CAESAR_SHIFTS],
            }
            for text in CAESAR_TEXTS
        ],
        "cracks": {lang: _caesar_cracks(lang) for lang in c.LANGUAGES},
        "ties": [asdict(c.crack(c.counts(list(range(c.LETTERS))), "de")), asdict(c.crack(c.counts([0, 13]), "de"))],
        "worked": asdict(c.crack(c.counts(c.letters(CAESAR_WORKED)), "en")),
        "first": first,
        "trick": asdict(c.chances("de", c.EXHIBIT_SEED, c.TEXTS_A_PRESS, c.TRICK_LETTERS)),
        "runs": [
            {
                "language": lang,
                "seed": seed,
                "texts": texts,
                "length": length,
                **asdict(c.chances(lang, seed, texts, length)),
            }
            for lang, seed, texts, length in (("it", 0, 7, 100), ("es", 2**32 - 2, 5, 30), ("en", 99, 1, 1))
        ],
        "random": [
            {"language": lang, "seed": seed, "letters": list(c.random_letters(lang, seed, 50))}
            for lang, seed in (("de", 0), ("fr", c.EXHIBIT_SEED), ("it", 2**32 - 1))
        ],
        "fewest": [
            [list(curve), share, c.fewest(curve, share)] for curve in CAESAR_CURVES for share in (0.5, 0.9, 1.0)
        ],
        "unicity": [[float(k), c.unicity_letters(k)] for k in (c.CAESAR_KEYS, c.SUBSTITUTION_KEYS, 1)],
    }


#: The talking tubes: every tube the page offers, at room and body temperature,
#: at the dial's ends, the end corrected and ideal; tubes a reader can drag to
#: (two tubes either way, one section, the most sections at the bounds'
#: extremes, an uneven one); the chain's denominator at naught, between, on a
#: resonance and at the top; the source, the resonances and the radiation with
#: and without formants up to twice the top; the harmonics at the pitch's ends;
#: the trick's narrowed tubes and its whole chart.
VOWELS_AIR = ((20.0, True), (20.0, False), (37.0, True), (-30.0, True), (60.0, False))
VOWELS_OWN = (
    ((1.0,) * 8 + (7.0,) * 8, 0.17),
    ((8.0,) * 9 + (1.0,) * 7, 0.17),
    ((3.0,), 0.1),
    ((0.05, 20.0) * 32, 0.3),
    ((20.0, 0.05) * 32, 0.05),
    ((2.5, 0.4, 6.0, 1.2, 9.5, 3.3, 0.8, 4.4, 12.0, 0.6, 5.0, 2.2), 0.123),
)
VOWELS_AT = (0.0, 1.0, 250.0, 490.30660383223983, 1000.0, 2499.99, 5000.0)
VOWELS_LEVELS = (0.0, 50.0, 100.0, 500.0, 1234.5, 5000.0, 10_000.0)
VOWELS_PITCHES = (50.0, 120.0, 300.0, 500.0)


def _vowels_tube(tube: Any) -> dict[str, Any]:
    v = vowel_tubes
    return {
        "tube": asdict(tube),
        "end_m": v.end_correction_m(tube),
        "figures": [asdict(v.figures(tube, t, corrected)) for t, corrected in VOWELS_AIR],
        "d": [
            [v.denominator(tube, f, v.speed_of_sound_m_s(t), corrected) for f in VOWELS_AT]
            for t, corrected in VOWELS_AIR
        ],
    }


def _vowels_cases(out: dict[str, Any]) -> None:
    v = vowel_tubes
    names = ("SOUND_0C_M_S", "KELVIN_0C", "END_SHARE", "TOP_HZ", "SCAN_HZ", "BANDWIDTHS_HZ", "SOURCE_WIDTH_HZ")
    names += ("VOWELS", "KINDS", "GROUPS", "STRAIGHT_LENGTH_M", "STRAIGHT_DIAMETER_MM", "STRAIGHT_SECTIONS")
    names += ("PLATES_MM", "PLATE_M", "MRI_CM2", "MRI_LENGTH_CM", "CHART", "NARROW_SECTIONS", "NARROW_CM2")
    names += ("NARROW_SPAN", "NARROW_CENTRES_CM", "MOST_SECTIONS", "AREA_CM2", "LENGTH_M", "CELSIUS", "PITCH")
    kinds = [("straight", "a")] + [(k, vowel) for k in ("plates", "mri") for vowel in v.VOWELS]
    sets = [v.formants_hz(v.preset(k, vowel), 343.0, True) for k, vowel in (("plates", "a"), ("straight", "a"))]
    out["vowels"] = {
        "constants": {name: getattr(v, name) for name in (*names, "TEMPERATURE_C")},
        "air": [list(a) for a in VOWELS_AIR],
        "at": list(VOWELS_AT),
        "speeds": [v.speed_of_sound_m_s(t) for t in (-30.0, 0.0, 20.0, 37.0, 60.0)],
        "presets": [{"kind": k, "vowel": vowel, **_vowels_tube(v.preset(k, vowel))} for k, vowel in kinds],
        "own": [_vowels_tube(v.Tube(areas, length)) for areas, length in VOWELS_OWN],
        "quarters": [[length, n, v.quarter_wave_hz(length, 343.0, n)] for length in (0.05, 0.175) for n in (1, 2, 5)],
        "bandwidths": [v.bandwidth_hz(n) for n in range(1, 9)],
        "levels": [
            {
                "formants": list(formants),
                "source": [v.source_level(f) for f in VOWELS_LEVELS],
                "transfer": [v.transfer(f, formants) for f in VOWELS_LEVELS],
                "level": [v.level(f, formants) for f in VOWELS_LEVELS],
                "harmonics": [list(v.harmonics(p, formants)) for p in VOWELS_PITCHES],
            }
            for formants in (*sets, ())
        ],
        "narrowed": [asdict(v.narrowed(c)) for c in (1.5, 8.75, 16.0)],
        "nomogram": [list(row) for row in v.nomogram()],
    }


#: The tuning fork: the page's fork, the slider's shortest and longest tines,
#: Russell's 426 Hz, an aluminium fork and the stiffest, heaviest, thinnest;
#: the roots and shapes past the page's three modes; the half sine's pulse at
#: its hole, its first naught and far out; blows hard, soft, low, at the
#: lowest, instantly and with the longest contact, at four times to half a
#: minute; the quadrupole from the page's nearest ear (51 Hz at 2 cm) to far
#: beyond it, at angles past a half and a whole turn; and the figures for every
#: fork, blow and ear, the clang's node among the blows.
TUNINGFORK_FORKS = (
    tuning_fork.Fork(),
    tuning_fork.Fork(length_m=0.2),
    tuning_fork.Fork(length_m=0.8),
    tuning_fork.Fork(length_m=0.2763),
    tuning_fork.Fork(length_m=0.1304, thickness_m=0.0089, youngs_pa=69e9, density_kg_m3=2700.0),
    tuning_fork.Fork(length_m=2.0, thickness_m=0.001, youngs_pa=1e12, density_kg_m3=25_000.0),
)
TUNINGFORK_PLACES = (0.0, 0.01, 0.25, 0.5, 0.7834, 0.9, 1.0)
TUNINGFORK_PULSES = ((0.0, 1e-3), (130.0, 2e-3), (250.0, 2e-3), (750.0, 2e-3), (815.0, 5e-5), (1e4, 1e-3), (5e5, 0.05))
TUNINGFORK_STRIKES = (
    tuning_fork.Strike(),
    tuning_fork.Strike(contact_s=tuning_fork.SOFT_S),
    tuning_fork.Strike(at=0.5),
    tuning_fork.Strike(at=0.2, contact_s=1e-3),
    tuning_fork.Strike(at=tuning_fork.STRIKE_LEAST, contact_s=1e-6),
    tuning_fork.Strike(at=0.9, contact_s=0.05),
)
TUNINGFORK_TIMES = (0.0, 0.1, 1.0, 30.0)
TUNINGFORK_KR = (0.0186, 0.119, 0.39, 1.0, 1.67, 4.76, 28.0, 300.0)
TUNINGFORK_TURNS = (0.0, 30.0, 54.64, 90.0, 135.0, -20.0, 400.0)
TUNINGFORK_EARS = (
    tuning_fork.Ear(),
    tuning_fork.Ear(turn_deg=54.64),
    tuning_fork.Ear(distance_m=0.7),
    tuning_fork.Ear(distance_m=2.0, turn_deg=90.0),
    tuning_fork.Ear(distance_m=0.02, turn_deg=30.0),
    tuning_fork.Ear(distance_m=10.0, turn_deg=-170.0),
)
TUNINGFORK_SHARES = (0.0, 1e-7, 1e-6, 0.5, 1.0, 3.2)


def _tuningfork_cases(out: dict[str, Any]) -> None:
    t = tuning_fork
    names = ("YOUNGS_PA", "DENSITY_KG_M3", "LENGTH_M", "THICKNESS_M", "QUALITY", "SOUND_M_S", "MODES", "SOFT_S")
    names += ("HARD_S", "START_AT", "START_DISTANCE_M", "START_TURN_DEG", "PURE_DB", "FLOOR_DB", "STRIKE_LEAST")
    node = t.Strike(at=t.nodes(2)[0])
    out["tuningfork"] = {
        "constants": {name: getattr(t, name) for name in (*names, "SLENDER")},
        "roots": [[n, t.root(n), t.ratio(n)] for n in range(1, 7)],
        "places": list(TUNINGFORK_PLACES),
        "shapes": [[t.shape(n, xi) for xi in TUNINGFORK_PLACES] for n in range(1, 5)],
        "nodes": [list(t.nodes(n)) for n in range(1, 5)],
        "pulses": [[f, c, t.pulse(f, c)] for f, c in TUNINGFORK_PULSES],
        "forks": [
            {
                "fork": asdict(fork),
                "stiffness": t.stiffness_m2_s(fork),
                "tones": [t.frequency_hz(fork, n) for n in range(1, 5)],
                "decays": [t.decay_s(fork, n) for n in range(1, 4)],
                "swings": [[list(t.swings(fork, s, tt)) for tt in TUNINGFORK_TIMES] for s in TUNINGFORK_STRIKES],
                "figures": [
                    [asdict(t.figures(fork, s, ear)) for ear in TUNINGFORK_EARS] for s in (*TUNINGFORK_STRIKES, node)
                ],
            }
            for fork in TUNINGFORK_FORKS
        ],
        "strikes": [asdict(s) for s in TUNINGFORK_STRIKES] + [asdict(node)],
        "ears": [asdict(e) for e in TUNINGFORK_EARS],
        "times": list(TUNINGFORK_TIMES),
        "kr": list(TUNINGFORK_KR),
        "turns": list(TUNINGFORK_TURNS),
        "patterns": [[t.pattern(kr, deg) for deg in TUNINGFORK_TURNS] for kr in TUNINGFORK_KR],
        "quietest": [t.quietest_deg(kr) for kr in TUNINGFORK_KR],
        "shares": [[x, t.decibels(x)] for x in TUNINGFORK_SHARES],
        "heard": [
            [[list(t.heard(TUNINGFORK_FORKS[0], s, ear, tt)) for tt in (0.0, 0.5, 3.0)] for ear in TUNINGFORK_EARS]
            for s in TUNINGFORK_STRIKES[:2]
        ],
    }


#: The sounding bars: cuts from none to the deepest, narrowest and widest,
#: Murata's arch, one between, and the two tunings; bars from the page's to the
#: shortest, thinnest and softest and the longest, stiffest and heaviest, cut
#: and not; blows at the ends, the middle, a node and between, at four times to
#: ten seconds; runs from the gentlest to the steepest slope; the scale's notes.
XYLOPHONE_CUTS = (
    (0.0, 0.6),
    (0.5, 0.6633),
    (0.3, 0.45),
    (0.9, 1.0),
    (0.9, 0.1),
    (1e-4, 0.1),
    (0.6, 1.0),
)
XYLOPHONE_PLACES = (0.0, 0.01, 0.1, 0.224, 0.3, 0.5, 0.77, 0.99, 1.0)
XYLOPHONE_LAMBDAS = (0.5, 3.0, 7.7)
XYLOPHONE_BARS = (
    xylophone.Bar(),
    xylophone.Bar(length_m=0.3, depth=0.5, width=0.6633),
    xylophone.Bar(length_m=0.05, thickness_m=0.001, youngs_pa=1e8, density_kg_m3=25_000.0, depth=0.9, width=0.1),
    xylophone.Bar(length_m=2.0, thickness_m=0.1, youngs_pa=1e12, density_kg_m3=100.0, depth=0.9, width=1.0),
    xylophone.Bar(thickness_m=0.04, depth=0.3, width=0.45),
)
XYLOPHONE_TIMES = (0.0, 0.1, 1.0, 10.0)
XYLOPHONE_RUNS = (
    xylophone.Run(),
    xylophone.Run(angle_deg=1.0, spacing_m=0.2, lead_m=0.5),
    xylophone.Run(angle_deg=30.0, spacing_m=0.03, lead_m=0.01),
    xylophone.Run(angle_deg=10.0),
)


def _xylophone_cut(depth: float, width: float) -> dict[str, Any]:
    x = xylophone
    return {
        "depth": depth,
        "width": width,
        "roots": list(x.roots(depth, width)),
        "ratios": [x.ratio(depth, width, n) for n in range(1, 5)],
        "determinants": [x.determinant(depth, width, lam) for lam in XYLOPHONE_LAMBDAS],
        "profile": [x.thickness_share(depth, width, xi) for xi in XYLOPHONE_PLACES],
        "shapes": [[x.shape(depth, width, n, xi) for xi in XYLOPHONE_PLACES] for n in range(1, 4)],
        "nodes": [list(x.nodes(depth, width, n)) for n in range(1, 4)],
    }


def _xylophone_cases(out: dict[str, Any]) -> None:
    x = xylophone
    names = ("YOUNGS_PA", "DENSITY_KG_M3", "LENGTH_M", "THICKNESS_M", "START_DEPTH", "START_WIDTH", "START_AT")
    names += ("MODES", "DECREMENT", "SLICES", "DEEPEST", "NARROWEST", "SLENDER", "ANGLE_DEG", "SPACING_M")
    names += ("LEAD_M", "BARS", "SCALE", "MELODIES", "START_MELODY", "TARGETS")
    tunings = {kind: list(x.tuned(kind)) for kind in x.TARGETS}
    out["xylophone"] = {
        "constants": {name: getattr(x, name) for name in names},
        "places": list(XYLOPHONE_PLACES),
        "lambdas": list(XYLOPHONE_LAMBDAS),
        "cuts": [_xylophone_cut(d, w) for d, w in (*XYLOPHONE_CUTS, *(tuple(t) for t in tunings.values()))],
        "tuned": tunings,
        "bars": [
            {
                "bar": asdict(bar),
                "stiffness": x.stiffness_m2_s(bar),
                "tones": [x.frequency_hz(bar, n) for n in range(1, 5)],
                "decays": [x.decay_s(bar, n) for n in range(1, 4)],
                "swings": [[list(x.swings(bar, at, t)) for t in XYLOPHONE_TIMES] for at in XYLOPHONE_PLACES],
                "notes": [[x.note_hz(bar, k), x.note_length_m(bar, k)] for k in range(len(x.SCALE))],
                "figures": [asdict(x.figures(bar, at, run)) for at in (0.5, 0.0) for run in XYLOPHONE_RUNS[:2]],
            }
            for bar in XYLOPHONE_BARS
        ],
        "times": list(XYLOPHONE_TIMES),
        "runs": [
            {
                "run": asdict(run),
                "acceleration": x.acceleration_m_s2(run),
                "distances": [x.distance_m(run, k) for k in range(x.BARS)],
                "arrivals": [x.arrival_s(run, k) for k in range(x.BARS)],
                "speeds": [x.speed_m_s(run, k) for k in range(x.BARS)],
                "rolled": [x.rolled_m(run, t) for t in XYLOPHONE_TIMES],
            }
            for run in XYLOPHONE_RUNS
        ],
    }


#: The vortex street: the page's rod, in water and in oil; a thin rod in a slow
#: stream, closed behind it; the oil at its onset, in Roshko's stable range and
#: in the join; the page's widest rod in its fastest water; the least of all.
#: Strouhal's number, the eddies and the regime at Reynolds numbers on and
#: beside every edge (the onset a rounding short too); the street at phases
#: from the start to far on, drawn to the formation point only, near and far;
#: the count between phases.
VORTEX_RODS = (
    vortex_street.Rod(),
    vortex_street.Rod(liquid="oil"),
    vortex_street.Rod(diameter_m=0.002, speed_m_s=0.002),
    vortex_street.Rod(speed_m_s=vortex_street.onset_speed_m_s(0.02, "oil"), liquid="oil"),
    vortex_street.Rod(speed_m_s=0.2, liquid="oil"),
    vortex_street.Rod(diameter_m=0.05, speed_m_s=0.2, liquid="oil"),
    vortex_street.Rod(diameter_m=0.05, speed_m_s=0.2),
    vortex_street.Rod(diameter_m=0.001, speed_m_s=0.001, liquid="oil"),
)
VORTEX_RES = (
    0.02,
    1.0,
    6.0,
    6.29,
    6.3,
    20.0,
    40.0,
    46.9999,
    46.999999999,
    47.0,
    50.0,
    100.0,
    149.99,
    150.0,
    225.0,
    249.99,
    250.0,
    299.99,
    300.0,
    996.6,
    2000.0,
    10_000.0,
)
VORTEX_STREET_RES = (30.0, 47.0, 74.79, 225.0, 996.6, 10_000.0)
VORTEX_PHASES = (0.0, 0.25, 0.5, 1.0, 3.7, 123.456)
VORTEX_LENGTHS = (1.5, 14.0, 40.0)
VORTEX_SHED = ((0.0, 0.0), (0.0, 2.6), (0.4, 0.6), (1.0, 1.0), (0.0, 10.0), (3.3, 17.9), (0.6, 1.4))


def _vortex_cases(out: dict[str, Any]) -> None:
    v = vortex_street
    names = ("WATER_PA_S", "WATER_KG_M3", "OIL_PA_S", "OIL_KG_M3", "LIQUIDS", "DIAMETER_M", "SPEED_M_S")
    names += ("SEPARATION_RE", "EDDY_AT", "EDDY_LENGTH_D", "ONSET_RE", "ROSHKO_ST", "ROSHKO_STABLE")
    names += ("ROSHKO_IRREGULAR", "STABLE_TOP_RE", "IRREGULAR_RE", "MOST_RE", "STREET_SPEED", "KARMAN_RATIO")
    names += ("QUOTED_ST", "QUOTED_A", "QUOTED_FROM_RE")
    names += ("FORMATION_D", "AT_ONSET", "LEAST_DIAMETER_M", "MOST_DIAMETER_M", "LEAST_SPEED_M_S", "MOST_SPEED_M_S")
    out["vortex"] = {
        "constants": {name: getattr(v, name) for name in names},
        "liquids": {liquid: v.viscosity_m2_s(liquid) for liquid in v.LIQUIDS},
        "rods": [{"rod": asdict(r), "reynolds": v.reynolds(r), "figures": asdict(v.figures(r))} for r in VORTEX_RODS],
        "res": [
            [re, v.regime(re), v.sheds(re), v.strouhal(re), v.eddy_length_d(re), v.quoted_strouhal(re)]
            for re in VORTEX_RES
        ],
        "onsets": [[d, liquid, v.onset_speed_m_s(d, liquid)] for d in (0.001, 0.02, 0.1) for liquid in v.LIQUIDS],
        "streets": [
            {"re": re, "phase": p, "length_d": n, "vortices": [list(x) for x in v.vortices(re, p, n)]}
            for re in VORTEX_STREET_RES
            for p in VORTEX_PHASES
            for n in VORTEX_LENGTHS
        ],
        "shed": [[a, b, list(v.shed(a, b))] for a, b in VORTEX_SHED],
    }


#: The tablecloth trick: the page's start; a slow pull it rides along with; one
#: just fast enough to leave the cloth but not to stay on the table; the fastest
#: with the bottle; one so near the edge that it falls while the cloth still
#: slips; the olympiad's table at its least speed (it stops at the edge, by a
#: hair) and the page's at the speed it just leaves the cloth (by a hair); a
#: glass on a rough cloth and table, far from both edges; the bounds' corners.
#: For each its course, its figures, its moments through every phase, the least
#: speeds for five slides; whether each dish's edge lifts at six frictions.
TABLECLOTH_TABLES = (
    tablecloth.Tablecloth(),
    tablecloth.Tablecloth(speed_m_s=1.0),
    tablecloth.Tablecloth(speed_m_s=1.13),
    tablecloth.Tablecloth(speed_m_s=20.0, dish="bottle"),
    tablecloth.Tablecloth(speed_m_s=1.5, edge_m=0.05),
    tablecloth.Tablecloth(
        speed_m_s=tablecloth.speed_for_m_s(
            tablecloth.Tablecloth(cloth_mu=0.2, table_mu=0.4, behind_m=0.3, edge_m=0.3), 0.3
        ),
        cloth_mu=0.2,
        table_mu=0.4,
        behind_m=0.3,
        edge_m=0.3,
    ),
    tablecloth.Tablecloth(speed_m_s=tablecloth.leave_speed_m_s(tablecloth.Tablecloth()), edge_m=0.6),
    tablecloth.Tablecloth(speed_m_s=5.0, cloth_mu=0.7, table_mu=1.0, behind_m=1.5, edge_m=1.5, dish="glass"),
    tablecloth.Tablecloth(speed_m_s=0.1, cloth_mu=0.02, table_mu=0.02, behind_m=0.02, edge_m=0.02),
    tablecloth.Tablecloth(speed_m_s=0.1, cloth_mu=1.0, table_mu=1.0, behind_m=1.5, edge_m=1.5, dish="bottle"),
)
TABLECLOTH_TIMES = (0.0, 0.01, 0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 1.0, 1.5, 2.0, 5.0, 40.0)
TABLECLOTH_SLIDES = (0.001, 0.02, 0.1, 0.4, 10.0)
TABLECLOTH_MUS = (0.02, 0.1, 0.34, 0.64, 0.65, 1.0)


def _tablecloth_moments(tc: Any) -> list[list[Any]]:
    """The moments at the fixed times and at each of the course's events, just
    before and just after."""
    c = tablecloth.course(tc)
    events = [t for t in (c.slip_s, c.edge_s, c.stop_s, c.floor_s, c.gone_s) if t is not None]
    times = sorted({*TABLECLOTH_TIMES, *events, *(t + 1e-6 for t in events), *(max(0.0, t - 1e-6) for t in events)})
    return [[t, asdict(tablecloth.at(tc, t))] for t in times]


def _tablecloth_cases(out: dict[str, Any]) -> None:
    t = tablecloth
    names = ("G", "TARGET_M", "DROP_M", "HAIR", "SPEED_M_S", "MU", "LENGTH_M")
    out["tablecloth"] = {
        "constants": {name: list(v) if isinstance(v := getattr(t, name), tuple) else v for name in names},
        "dishes": {name: asdict(d) for name, d in t.DISHES.items()},
        "tables": [
            {
                "table": asdict(tc),
                "leave_s": t.leave_s(tc),
                "leave_speed": t.leave_speed_m_s(tc),
                "slide_m": t.slide_m(tc),
                "speed_for": [[s, t.speed_for_m_s(tc, s)] for s in TABLECLOTH_SLIDES],
                "course": asdict(t.course(tc)),
                "figures": asdict(t.figures(tc)),
                "moments": _tablecloth_moments(tc),
            }
            for tc in TABLECLOTH_TABLES
        ],
        "lifts": [[name, mu, t.lifts(d, mu)] for name, d in t.DISHES.items() for mu in TABLECLOTH_MUS],
    }


#: The Magdeburg hemispheres: the page's, without a dead space, Guericke's 42 cm
#: at the Säntis, the widest with a big pump, the narrowest high up with no dead
#: space, the smallest with a dead space as big as its stroke (the pump stops at
#: half), the widest with the least stroke at the formula's top; the air at six
#: heights to the top; strokes from none to the most, the shares down to the
#: end pressure and past it; figures held, parted, loose and with no horse;
#: the horses for forces on and beside a horse's pull.
MAGDEBURG_BALLS = (
    magdeburg.Hemispheres(),
    magdeburg.Hemispheres(dead_l=0.0),
    magdeburg.Hemispheres(diameter_m=0.42, altitude_m=2502.0),
    magdeburg.Hemispheres(diameter_m=1.0, stroke_l=5.0, dead_l=0.2),
    magdeburg.Hemispheres(diameter_m=0.1, stroke_l=0.5, dead_l=0.0, altitude_m=4500.0),
    magdeburg.Hemispheres(diameter_m=0.05, stroke_l=100.0, dead_l=100.0),
    magdeburg.Hemispheres(diameter_m=2.0, stroke_l=0.01, dead_l=0.001, altitude_m=11_000.0),
)
MAGDEBURG_HEIGHTS = (0.0, 110.88450626993925, 440.0, 2502.0, 4500.0, 11_000.0)
MAGDEBURG_STROKES = (0, 1, 10, 76, 77, 79, 500, 100_000)
MAGDEBURG_SHARES = (0.0, 0.0099, 0.01, 0.1, 0.5, 0.999, 1.0, 2.0)
MAGDEBURG_PLAYS = ((0, 8), (79, 23), (79, 22), (1000, 0), (10, 1000), (100_000, 1))
MAGDEBURG_FORCES = (0.0, 1.0, magdeburg.HORSE_N, magdeburg.HORSE_N * 1.0000001, 17_913.5, 1e6)


def _magdeburg_cases(out: dict[str, Any]) -> None:
    m = magdeburg
    names = ("SEA_PA", "SEA_K", "LAPSE_K_M", "G0", "MOLAR_KG_KMOL", "GAS_J_KMOL_K", "TOP_M", "LBF_N")
    names += ("HORSE_LBF", "HORSE_N", "GAMMA", "ROOM_K", "TENTH", "MOST_STROKES", "MOST_HORSES", "START_HORSES")
    out["magdeburg"] = {
        "constants": {name: getattr(m, name) for name in names},
        "exponent": m.exponent(),
        "heights": [[h, m.outside_pa(h)] for h in MAGDEBURG_HEIGHTS],
        "balls": [
            {
                "ball": asdict(b),
                "volume_l": m.volume_l(b),
                "area_m2": m.area_m2(b),
                "shell_m2": m.shell_m2(b),
                "ratio": m.ratio(b),
                "end_pa": m.end_pa(b),
                "chill_k": m.chill_k(b),
                "pressures": [[n, m.pressure_pa(b, n)] for n in MAGDEBURG_STROKES],
                "strokes_to": [[s, m.strokes_to(b, s)] for s in MAGDEBURG_SHARES],
                "halved": m.force_n(b, m.outside_pa(b.altitude_m) / 2),
                "figures": [[n, k, asdict(m.figures(b, n, k))] for n, k in MAGDEBURG_PLAYS],
            }
            for b in MAGDEBURG_BALLS
        ],
        "pulls": [[k, m.team_pull_n(k)] for k in (0, 1, 8, 23, 1000)],
        "needed": [[f, m.horses_needed(f)] for f in MAGDEBURG_FORCES],
    }


#: Feeling a current: the knob at naught, at its end and at the voltages where a
#: group's first may feel it or every one does (and a tenth past them), for both
#: skins and both currents; the voltage for the sources' thresholds and
#: resistances, the least and the largest the page can ask.
FEEL_VOLTS = (0.0, 1.3, 1.66, 1.7, 10.0, 12.12, 12.2, 16.06, 16.1, 20.0, 24.24, 24.3, 25.0)
FEEL_PAIRS = ((0.20, 80_300.0), (0.291, 101_000.0), (0.80, 30_300.0), (1e-6, 1.0), (12.6, 2_000_300.0))


def _feel_cases(out: dict[str, Any]) -> None:
    f = feel_current
    touches = [f.Touch(volts=u, skin=s, kind=k) for u in FEEL_VOLTS for s in f.SKINS for k in f.KINDS]
    out["feel"] = {
        "constants": {name: getattr(f, name) for name in ("KNOB_V", "INSIDE_OHM", "IEC_LINES_MA")},
        "tip_ohm": {skin: list(span) for skin, span in f.TIP_OHM.items()},
        "thresholds": {kind: [asdict(g) for g in groups] for kind, groups in f.THRESHOLDS.items()},
        "resistances": [[s, list(f.resistance_ohm(s))] for s in f.SKINS],
        "currents": [[u, s, list(f.current_ma(u, s))] for u in FEEL_VOLTS for s in f.SKINS],
        "touches": [[asdict(t), asdict(f.figures(t))] for t in touches],
        "volts": [[i, r, f.volts_to_feel(i, r)] for i, r in FEEL_PAIRS],
    }


#: The floating ring magnets: the page's ferrite ring and its neodymium twin,
#: Vokoun's cylinder and the page's ring without its hole (the checks'), the
#: smallest and thinnest, the widest and thinnest, a thin hoop at the strongest,
#: a weak heavy disc that closes, and a small ring; forces from contact to far
#: off; stacks of two, five and eight, with no push, a push, the second gap's
#: closing and the hardest push.
STACK_RINGS = (
    ring_magnets.Ring(),
    ring_magnets.Ring(remanence_t=1.305, material="neodymium"),
    ring_magnets.Ring(
        outer_m=0.003, inner_m=0.0, thickness_m=0.003, remanence_t=4e-7 * math.pi * 0.859e6, material="neodymium"
    ),
    ring_magnets.Ring(inner_m=0.0),
    ring_magnets.Ring(outer_m=0.003, inner_m=0.0, thickness_m=0.001, remanence_t=1.5, material="neodymium"),
    ring_magnets.Ring(outer_m=0.06, inner_m=0.0, thickness_m=0.001),
    ring_magnets.Ring(outer_m=0.06, inner_m=0.048, thickness_m=0.001, remanence_t=1.5, material="neodymium"),
    ring_magnets.Ring(outer_m=0.06, inner_m=0.0, thickness_m=0.02, remanence_t=0.1),
    ring_magnets.Ring(outer_m=0.01, inner_m=0.004, thickness_m=0.002),
)
STACK_GAPS = (0.0, 1e-5, 0.001, 0.0134, 0.0274, 0.1, 1.0)
STACK_PLAYS = ((2, 0.0), (5, 0.0), (5, 1.0), (5, 12.98), (8, 0.0), (8, 20.0))


def _stack_cases(out: dict[str, Any]) -> None:
    m = ring_magnets
    # The densities only through the masses: the port keeps them to itself.
    names = ("MATERIALS", "REMANENCE_T", "LEAST_RINGS", "MOST_RINGS", "MOST_PUSH_N")
    out["stack"] = {
        "constants": {name: getattr(m, name) for name in names},
        "holes": [[o, m.widest_hole_m(o)] for o in (0.003, 0.006, 0.01, 0.032, 0.06)],
        "rings": [
            {
                "ring": asdict(ring),
                "forces": [[g, m.repulsion_n(ring, g), m.repulsion_n(ring, g, "dipole")] for g in STACK_GAPS],
                "figures": [[n, p, asdict(m.figures(ring, m.Stack(rings=n, push_n=p)))] for n, p in STACK_PLAYS],
            }
            for ring in STACK_RINGS
        ],
    }


#: The chain fountain: the page's chain, its 200 m chain that settles, no push
#: with and without the floor's pull, the three-bead link, the least push the
#: loop takes, the highest drop (the beaker empty before the fountain stands),
#: the lowest drop with the longest chain, the energy's edge α + β = ½, and
#: Pantaleone's chain; the links' pushes, and runs cut short.
CHAIN_FOUNTAINS = (
    chain_fountain.Fountain(),
    chain_fountain.Fountain(chain_m=200.0),
    chain_fountain.Fountain(alpha=0.0, beta=0.0),
    chain_fountain.Fountain(alpha=0.0, beta=0.11),
    chain_fountain.Fountain(alpha=1 / 6, beta=0.0, chain_m=200.0),
    chain_fountain.Fountain(alpha=0.01, beta=0.0),
    chain_fountain.Fountain(drop_m=10.0),
    chain_fountain.Fountain(drop_m=0.25, chain_m=200.0),
    chain_fountain.Fountain(drop_m=3.0, alpha=0.3, beta=0.2, chain_m=120.0),
    chain_fountain.Fountain(drop_m=2.35, alpha=0.12 / 1.12, beta=0.0, chain_m=30.0),
)
CHAIN_SHARES = (0.0, 1 / 12, 1 / 6, 0.25)
CHAIN_SHORT_S = (0.001, 0.0015, 0.02, 0.5, 2.0)


def _chain_cases(out: dict[str, Any]) -> None:
    c = chain_fountain
    names = ("STEP_S", "SAMPLES_PER_S", "MOST_S", "CUT", "LAMBDA_KG_M", "FIT_ALPHA", "FIT_BETA", "LEAST_ALPHA")
    out["chain"] = {
        "constants": {name: getattr(c, name) for name in (*names, "THREE_BEADS")},
        "fountains": [
            {"fountain": asdict(f), "figures": asdict(c.figures(f)), "run": thin(asdict(c.run(f)))}
            for f in CHAIN_FOUNTAINS
        ],
        "short": [[s, thin(asdict(c.run(c.Fountain(), s)))] for s in CHAIN_SHORT_S],
        "links": [[s, c.link_alpha(s)] for s in CHAIN_SHARES],
    }


#: Power from the legs: the generator's machine and two more (one without
#: friction, whose free speed is unbounded and so never asked for); every set
#: of loads, none and all; cadences from rest through the fit adult's to the
#: fastest; powers from none past what a light load can take; the lamps' 12 V,
#: none and past the fastest cadence; powers on both sides of each rider's
#: bound; four cups, the page's, the least and coldest, the most nearly
#: boiling, one boiling already; heats below, at and above the 40 W that never
#: boil the page's cup, and a kettle's; times from none to far past the boil.
PEDAL_MACHINES = (
    pedal_generator.GENERATOR,
    dc_machine.DcMachine(k_v_s=0.1, resistance_ohm=0.5, friction_nm=0.03),
    dc_machine.DcMachine(k_v_s=0.1, resistance_ohm=0.5),
)
PEDAL_SPEEDS = (0.0, 1.0, 100.0, 412.5)
PEDAL_OHMS = (None, 0.5, 4.5, 1e3)
PEDAL_LOADS = tuple(
    pedal_generator.Loads(heater=h, bulb=b, led=e) for h in (True, False) for b in (False, True) for e in (False, True)
)
PEDAL_CADENCES = (0.0, 1.0, 37.5, 58.8978680820935, 60.0, 130.0)
PEDAL_POWERS = (0.0, 1e-9, 1.0, 75.0, 100.0, 440.0, 1000.0)
PEDAL_VOLTS = (0.0, 12.0, 30.0)
PEDAL_KEEPS = (0.0, 75.0, 75.1, 100.0, 150.0, 150.1, 440.0, 440.1)
PEDAL_CUPS = (
    pedal_generator.Cup(),
    pedal_generator.Cup(water_kg=0.05, start_c=0.0),
    pedal_generator.Cup(water_kg=2.0, start_c=99.0),
    pedal_generator.Cup(water_kg=1.0, start_c=100.0),
)
PEDAL_HEATS = (0.0, 40.0, 40.001, 84.2, 2000.0)
PEDAL_FROM = (0.0, 15.0, 99.99, 100.0)
PEDAL_TIMES = (0.0, 1.0, 600.0, 1e5)
PEDAL_PLAYS = (
    (PEDAL_LOADS[0], 58.8978680820935),
    (PEDAL_LOADS[0], 0.0),
    (PEDAL_LOADS[2], 67.6),
    (PEDAL_LOADS[3], 130.0),
    (PEDAL_LOADS[7], 60.0),
    (PEDAL_LOADS[4], 20.0),
)


def _dc_machine_cases(m: Any) -> dict[str, Any]:
    d = dc_machine
    return {
        "machine": asdict(m),
        "speeds": [
            [w, r, d.emf_v(m, w), i, d.terminal_v(m, w, i), d.shaft_nm(m, w, i)]
            for w in PEDAL_SPEEDS
            for r in PEDAL_OHMS
            for i in (d.current_a(m, w, r),)
        ],
        "speed_for": [
            [r, p, d.speed_for(m, r, p)] for r in PEDAL_OHMS for p in PEDAL_POWERS if r is not None or m.friction_nm > 0
        ],
    }


def _pedal_cases(out: dict[str, Any]) -> None:
    p = pedal_generator
    names = ("WATER_J_KG_K", "KCAL_J", "KWH_J", "PRICE_RP_KWH", "HOUSEHOLD_KWH", "YEAR_H", "MUSCLE", "FIT_MOST_W")
    names += ("DRIVE", "GEAR", "CRANK_M", "MOST_RPM", "LAMP_V", "BULB_W", "LED_W", "HEATER_OHM", "ROOM_C", "BOIL_C")
    names += ("LOSS_W_K", "KETTLE_W", "START_RIDER")
    constants: dict[str, Any] = {name: getattr(p, name) for name in names}
    constants["RIDERS"] = {k: list(v) for k, v in p.RIDERS.items()}
    constants["GENERATOR"] = asdict(p.GENERATOR)
    out["pedal"] = {
        "constants": constants,
        "machines": [_dc_machine_cases(m) for m in PEDAL_MACHINES],
        "loads": [
            {
                "loads": asdict(ls),
                "ohms": p.load_ohms(ls),
                "ohm": p.load_ohm(ls),
                "points": [[n, asdict(p.point(ls, n))] for n in PEDAL_CADENCES],
                "cadence_for": [[w, p.cadence_for(ls, w)] for w in PEDAL_POWERS],
                "at_volts": [[v, p.cadence_at_volts(ls, v)] for v in PEDAL_VOLTS],
            }
            for ls in PEDAL_LOADS
        ],
        "keeps_up": [[w, p.keeps_up(w)] for w in PEDAL_KEEPS],
        "forces": [[w, n, p.pedal_force_n(w, n)] for w in (0.0, 100.0) for n in (0.0, 60.0, 130.0)],
        "hottest": [[h, p.hottest_c(h)] for h in PEDAL_HEATS],
        "food": [[w, t, p.food_kcal(w, t)] for w in (0.0, 100.0) for t in PEDAL_TIMES],
        "socket": [[e, p.socket_rp(e)] for e in (0.0, 88_910.0, 3.6e6)],
        "cups": [
            {
                "cup": asdict(c),
                "capacity": p.heat_capacity_j_k(c),
                "heat_j": p.heat_j(c),
                "tau_s": p.tau_s(c),
                "kettle_s": p.kettle_s(c),
                "riders": [[r, p.rider_boil_s(c, r)] for r in p.RIDERS],
                "temperatures": [
                    [f, h, t, p.temperature_c(c, f, h, t)] for f in PEDAL_FROM for h in PEDAL_HEATS for t in PEDAL_TIMES
                ],
                "boils": [[f, h, p.boil_s(c, f, h)] for f in PEDAL_FROM for h in PEDAL_HEATS],
                "figures": [[asdict(ls), n, asdict(p.figures(c, ls, n))] for ls, n in PEDAL_PLAYS],
            }
            for c in PEDAL_CUPS
        ],
    }


#: Solar cells in a row. The motor's relations on the page's motor, a stronger
#: one and one without friction: voltages below naught, at rest and past its
#: EMF, speeds from rest to fast, currents backwards, at rest, at the start's
#: 50 mA and past it. W at logarithms from underflow past the page's 1354. The
#: cells' light currents dark, a microampere, the farthest lamp's, the start's,
#: half of the page's, the page's, the sun's and the nearest lamp's beyond
#: (0.546 A); currents from none past the brightest light, voltages from deep
#: reverse past the open voltage. Rows lit evenly, one cell half covered, one
#: and two covered whole, all dark, each with and without diodes. Lamps at
#: both ends, the page's, the doubling's 35.4 cm and the start's 58 cm. The
#: page's plays: the start, the sun, covers, diodes, the farthest lamp
#: standing, all dark. (The trick's sweep is the page's loop over
#: ``operating_point``, held by the rows.)
SOLAR_MOTORS = (
    solar_cell.MOTOR,
    dc_machine.DcMachine(k_v_s=0.1, resistance_ohm=0.5, friction_nm=0.03),
    dc_machine.DcMachine(k_v_s=0.1, resistance_ohm=0.5),
)
SOLAR_LOGS = (-800.0, -50.0, -1.0, 0.0, 0.5, 1.0, 1.5, 10.0, 100.0, 1354.2, 5000.0)
SOLAR_LIGHTS = (0.0, 1e-6, 0.01705, 0.0506, 0.0948, 0.18969, 0.35, 0.546)
SOLAR_CURRENTS = (0.0, 1e-9, 0.01, 0.07, 0.15, 0.2, 0.3, 0.6)
SOLAR_VOLTS = (-2.0, -0.4, 0.0, 0.3, 0.55, 0.6, 0.7)
SOLAR_DISTANCES = (0.25, 0.3, 0.25 * 2**0.5, 0.58, 1.0)
SOLAR_PLAYS = (
    ("lamp", 0.3, (0.0, 0.0, 0.0, 0.0), False),
    ("sun", 0.3, (0.0, 0.0, 0.0, 0.0), False),
    ("lamp", 0.3, (0.0, 0.0, 0.0, 0.5), False),
    ("lamp", 0.3, (0.0, 0.0, 0.0, 0.5), True),
    ("lamp", 0.3, (0.0, 1.0, 0.0, 0.0), False),
    ("lamp", 0.3, (0.0, 1.0, 0.0, 1.0), True),
    ("lamp", 1.0, (0.0, 0.0, 0.0, 0.0), False),
    ("lamp", 0.25, (0.25, 0.0, 0.0, 0.0), True),
    ("lamp", 0.58, (0.0, 0.0, 0.0, 0.0), False),
    ("sun", 0.3, (1.0, 1.0, 1.0, 1.0), True),
)


def _dc_motor_cases(m: Any) -> dict[str, Any]:
    d = dc_machine
    return {
        "machine": asdict(m),
        "currents": [[v, w, d.motor_current_a(m, v, w)] for v in (-1.0, 0.0, 1.29, 12.0) for w in (0.0, 1.0, 340.6)],
        "volts": [[w, i, d.motor_v(m, w, i)] for w in (0.0, 1.0, 340.6) for i in (-0.1, 0.0, 0.05, 0.3)],
        "shafts": [[i, d.motor_shaft_nm(m, i)] for i in (-0.1, 0.0, 0.05, 0.3, 10.0)],
    }


def _solar_rows(s: Any) -> list[dict[str, Any]]:
    """The rows held: lit evenly at the page's lamp, one cell half covered, one
    and two covered whole, all dark; with and without bypass diodes."""
    lit = s.light_a(s.lamp_w_m2(0.3), 0.0)
    rows = (
        (lit,) * 4,
        (lit, lit, lit, lit / 2),
        (lit, 0.0, lit, lit),
        (lit, 0.0, lit, 0.0),
        (0.0,) * 4,
        (s.FULL_A,) * 4,
    )
    return [
        {
            "lights": list(lights),
            "bypass": bypass,
            "volts": [[i, s.row_v(lights, i, bypass)] for i in (0.0, 0.005, 0.05, 0.1, 0.25)],
            "short": s.row_short_a(lights, bypass),
            "best": asdict(s.best_point(lights, bypass)),
            "point": asdict(s.operating_point(lights, bypass)),
        }
        for lights in rows
        for bypass in (False, True)
    ]


def _solar_cases(out: dict[str, Any]) -> None:
    s = solar_cell
    names = ("THERMAL_V", "IDEALITY", "SUN_W_M2", "JSC_A_CM2", "J0_A_CM2", "RS_OHM_CM2", "RSH_OHM_CM2", "CELL_CM2")
    names += ("CELLS", "BYPASS_V", "LAMP_W", "BEAM_DEG", "USABLE", "NEAREST_M", "FARTHEST_M", "DRAG_NM_S")
    names += ("SILICON_LIMIT", "BEST_SAMPLES", "FULL_A", "DARK_A", "SERIES_OHM", "SHUNT_OHM")
    names += ("START_SOURCE", "START_DISTANCE_M")
    constants: dict[str, Any] = {name: getattr(s, name) for name in names}
    constants["MOTOR"] = asdict(s.MOTOR)
    out["solar"] = {
        "constants": constants,
        "motors": [_dc_motor_cases(m) for m in SOLAR_MOTORS],
        "w": [[x, s.lambert_w_exp(x)] for x in SOLAR_LOGS],
        "cells": [
            {
                "light": light,
                "volts": [[i, s.cell_v(light, i), s.row_v([light], i, True)] for i in SOLAR_CURRENTS],
                "currents": [[v, s.cell_i(light, v)] for v in SOLAR_VOLTS],
            }
            for light in SOLAR_LIGHTS
        ],
        "rows": _solar_rows(s),
        "lamps": [[d, s.lamp_w_m2(d), s.irradiance_w_m2("lamp", d)] for d in SOLAR_DISTANCES],
        "beam_sr": s.beam_sr(),
        "sun": s.irradiance_w_m2("sun", 0.3),
        "lights": [[e, c, s.light_a(e, c)] for e in (0.0, 48.78, 541.97, 1000.0) for c in (0.0, 0.5, 1.0)],
        "motor": [[i, s.motor_speed_rad_s(i), s.motor_line_v(i)] for i in (0.0, 0.03, 0.05, 0.0500001, 0.1, 0.3)],
        "need_a": s.need_a(),
        "start": [s.start_w_m2(), s.start_distance_m()],
        "figures": [[src, d, list(c), b, asdict(s.figures(src, d, c, b))] for src, d, c, b in SOLAR_PLAYS],
    }


#: The pupil and the light: the page's observer, one eye, the youngest and the
#: oldest, the smallest field and Winn's 10°, the largest at both ends of age;
#: luminances from the engine's least past both ends of the page's range to its
#: most, the start, Winn's 9 cd/m² and the dazzle; Stanley & Davies' diameter
#: from no flux to far past the brightest; the formula's limit at five ages.
PUPIL_OBSERVERS = (
    pupil.Observer(),
    pupil.Observer(eyes=1),
    pupil.Observer(age_years=20.0),
    pupil.Observer(age_years=83.0, field_deg=0.4, eyes=1),
    pupil.Observer(age_years=50.0, field_deg=10.0, eyes=1),
    pupil.Observer(age_years=40.0),
    pupil.Observer(age_years=28.58, field_deg=25.4),
)
PUPIL_LUMINANCES = (1e-6, 1e-4, 0.0123, 1.0, 9.0, 100.0, 4400.0, 1e4, 1e8)
PUPIL_FLUXES = (0.0, 1e-9, 1.0, 846.0, 2827.4333882308138, 1e6, 1e12)
PUPIL_AGES = (20.0, 28.58, 30.0, 61.3, 83.0)


def _pupil_cases(out: dict[str, Any]) -> None:
    p = pupil
    names = ("SD_LARGEST_MM", "SD_SPAN_MM", "SD_FLUX", "SD_POWER", "ONE_EYE", "BOTH_EYES", "AGE_INTERCEPT")
    names += ("AGE_SLOPE", "REFERENCE_AGE", "YOUNGEST", "OLDEST", "LEAST_FIELD_DEG", "MOST_FIELD_DEG")
    names += ("LEAST_CD_M2", "MOST_CD_M2", "DARKEST", "BRIGHTEST", "FIT_POINTS")
    names += ("START_CD_M2", "START_AGE", "START_FIELD_DEG", "START_EYES")
    out["pupil"] = {
        "constants": {name: getattr(p, name) for name in names},
        "fluxes": [[f, p.stanley_davies_mm(f), p.age_slope(p.stanley_davies_mm(f))] for f in PUPIL_FLUXES],
        "aged": [[d, y, p.aged_mm(d, y)] for d in (2.0, 5.0, 7.75) for y in PUPIL_AGES],
        "limits": [[y, p.limit_span(y)] for y in PUPIL_AGES],
        "observers": [
            {
                "observer": asdict(o),
                "span": p.span(o),
                "fit": asdict(p.fit(o)),
                "looks": [[lum, asdict(p.figures(o, lum))] for lum in PUPIL_LUMINANCES],
            }
            for o in PUPIL_OBSERVERS
        ],
        "areas": [[d, p.area_mm2(d), p.trolands(1e-4, d), p.trolands(1e4, d)] for d in (0.0, 2.0, 5.1, 8.2)],
    }


#: The mirror's hot spot: the page's mirror, the narrowest and the widest the
#: page allows, a short and a long one at their widest, the smallest; lamps
#: from the page's nearest through the focus (no image) to far away, the
#: dimmest with the widest face and the brightest with the narrowest; hands
#: from the page's nearest to the engine's farthest, through the page's hot
#: zone, its image and the focus; irradiances through the skin's lines.
HOTSPOT_MIRRORS = (
    concave_heat.Mirror(),
    concave_heat.Mirror(diameter_m=0.3),
    concave_heat.Mirror(diameter_m=2.0),
    concave_heat.Mirror(diameter_m=0.5, focal_m=0.25, reflectance=0.96),
    concave_heat.Mirror(diameter_m=10.0, focal_m=5.0, reflectance=1.0),
    concave_heat.Mirror(diameter_m=0.1, focal_m=0.2, reflectance=0.5),
)
HOTSPOT_LAMPS = (
    concave_heat.Lamp(),
    concave_heat.Lamp(distance_m=0.3),
    concave_heat.Lamp(distance_m=1.0),
    concave_heat.Lamp(distance_m=1.2),
    concave_heat.Lamp(distance_m=2.0),
    concave_heat.Lamp(distance_m=6.0),
    concave_heat.Lamp(power_w=10.0, face_m=0.5, distance_m=0.5),
    concave_heat.Lamp(power_w=2000.0, face_m=0.01, distance_m=1000.0),
)
HOTSPOT_HANDS = (0.1, 0.5, 1.0, 1.2, 1.4257425742574257, 1.5, 1.6, 2.0, 3.0, 6.0, 100.0)
HOTSPOT_POWERS = (0.0, 1.0, 32.8, 1050.0, 2499.9, 2500.0, 4500.0, 6400.0, 10400.0, 16000.0, 1.2e7)


def _hotspot_cases(out: dict[str, Any]) -> None:
    h = concave_heat
    names = ("SIGMA", "ROOM_K", "CELSIUS_K", "RADIANT_SHARE", "VISIBLE_SHARE", "REFLECTOR_GAIN", "SUN_W_M2")
    names += ("SUN_RADIUS_M", "AU_M", "SKIN_W_M2", "NEAREST_HAND_M", "FARTHEST_HAND_M", "NEAREST_LAMP_M")
    names += ("FARTHEST_LAMP_M", "START_SOURCE", "START_HAND_M")

    def lit(mirror: Any, light: Any) -> dict[str, Any]:
        return {
            "light": asdict(light),
            "image": h.image_m(mirror.focal_m, light.distance_m),
            "spot": h.spot_m(mirror, light),
            "zone": h.hot_zone_m(mirror, light),
            "ceiling": h.ceiling_w_m2(mirror, light),
            "hands": [
                [z, h.lit_radius_m(mirror, light, z), h.irradiance_w_m2(mirror, light, z)] for z in HOTSPOT_HANDS
            ],
        }

    out["hotspot"] = {
        "constants": {name: getattr(h, name) for name in names},
        "sun": {"solid_angle": h.sun_solid_angle_sr(), "light": asdict(h.sun_light())},
        "lamps": [
            {"lamp": asdict(lamp), "intensity": h.lamp_intensity_w_sr(lamp), "radiance": h.lamp_radiance(lamp)}
            for lamp in HOTSPOT_LAMPS
        ],
        "mirrors": [
            {
                "mirror": asdict(m),
                "lamps": [lit(m, h.lamp_light(lamp)) for lamp in HOTSPOT_LAMPS],
                "sun": lit(m, h.sun_light()),
                "figures": [
                    [asdict(lamp), source, z, asdict(h.figures(m, lamp, source, z))]
                    for lamp, source in [(HOTSPOT_LAMPS[k], "lamp") for k in (0, 1, 2, 4)] + [(HOTSPOT_LAMPS[0], "sun")]
                    for z in (0.1, 1.0, 1.5, 6.0)
                ],
            }
            for m in HOTSPOT_MIRRORS
        ],
        "powers": [[e, h.equivalent_m(HOTSPOT_LAMPS[0], e), h.card_k(e), h.skin_level(e)] for e in HOTSPOT_POWERS],
        "vergences": [[f, g, h.vergence(f, g), h.image_m(f, g)] for f in (0.25, 1.0, 5.0) for g in (0.3, 1.0, 3.0)],
    }


#: Conic sections of light: every kind, the bounds' corners, α = β = 45° (where
#: the source's parabola vertex divides by naught), screens a hair either side
#: of a parabola and the widest circle, past the screen's edge; the beam's
#: turns from its far end, a quarter, past a whole turn and backwards.
CONICS_SETUPS = (
    (30.0, 60.0, 1.0),
    (30.0, 90.0, 1.0),
    (30.0, 30.0, 1.0),
    (30.0, 20.0, 1.0),
    (45.0, 45.0, 0.5),
    (10.0, 80.0, 1.5),
    (60.0, 10.0, 0.3),
    (60.0, 90.0, 1.5),
    (10.0, 10.0, 0.3),
    (59.5, 60.0, 1.2),
    (25.0, 24.5, 0.8),
    (60.0, 60.0, 1.5),
    (10.0, 90.0, 0.3),
)
CONICS_TURNS = (0.0, 0.3, math.pi / 4, 1.0, math.pi / 2, 2.0, 2 * math.pi / 3, 2.5, math.pi, 3.5, 4.0, 5.5)
CONICS_TURNS += (2 * math.pi, 7.0, -1.0, -2.5)


def _conics_cases(out: dict[str, Any]) -> None:
    c = laser_conics
    names = ("HALF_ANGLE_DEG", "TILT_DEG", "DISTANCE_M", "LEAST_HALF_ANGLE_DEG", "MOST_HALF_ANGLE_DEG")
    names += ("LEAST_TILT_DEG", "MOST_TILT_DEG", "LEAST_DISTANCE_M", "MOST_DISTANCE_M", "SCREEN_HALF_M")
    names += ("CIRCLE", "ELLIPSE", "PARABOLA", "HYPERBOLA")
    setups = [c.Setup(half_angle_deg=a, tilt_deg=b, distance_m=d) for a, b, d in CONICS_SETUPS]
    out["conics"] = {
        "constants": {name: getattr(c, name) for name in names},
        "setups": [
            {
                "setup": asdict(s),
                "figures": asdict(c.figures(s)),
                "spheres": [asdict(sphere) for sphere in c.spheres(s)],
                "at": [[phi, None if (a := c.at_spot(s, phi)) is None else asdict(a)] for phi in CONICS_TURNS],
            }
            for s in setups
        ],
    }


#: One shadow for every triangle: the start; a plane tipped past the light to a
#: corner; one reaching behind the lamp and one through the wall; the slider's
#: corners; the equilateral one flat on the wall and halfway (a cut that fits six
#: ways); every triangle at odd planes; then every pose of every triangle from
#: three lamps. The lamps whose poses and maps are written span the slider and
#: the blunt triangle's 0.74 m.
TRIANGLES_SETUPS = (
    (2.0, "thin", 0.0, 0.0, 1.0),
    (2.0, "thin", 88.0, 0.0, 1.0),
    (2.0, "thin", -80.0, 0.0, 0.05),
    (2.0, "thin", 60.0, 0.0, 1.95),
    (2.0, "right", 30.0, -50.0, 1.2),
    (1.0, "obtuse", -40.0, 70.0, 0.4),
    (4.0, "equilateral", 0.0, 0.0, 4.0),
    (2.0, "equilateral", 0.0, 0.0, 1.0),
    (0.5, "equilateral", 10.0, 10.0, 0.3),
    (3.0, "thin", 72.0, 5.0, 1.3),
    (2.0, "right", -89.0, 89.0, 0.02),
    (2.5, "obtuse", 20.0, -60.0, 0.8),
    (0.5, "right", 89.0, -89.0, 0.5),
)
TRIANGLES_LAMPS = (0.5, 0.75, 1.0, 2.0, 4.0)
TRIANGLES_MAPS = (0.5, 2.0)


def _triangles_figures(c: Any, s: Any) -> dict[str, Any]:
    return {"setup": asdict(s), "cut": list(c.cut(s)), "figures": asdict(c.figures(s))}


def _triangles_cases(out: dict[str, Any]) -> None:
    c = central_projection
    names = ("SIDE_M", "LAMP_M", "LEAST_LAMP_M", "MOST_LAMP_M", "MOST_TILT_DEG", "MOST_TURN_DEG")
    names += ("LEAST_DISTANCE_M", "START_TRIANGLE", "START_DISTANCE_M", "TRIANGLES", "STEPS", "MAP_STEP_DEG")
    names += ("COVERS_M", "WALL_SHARE")
    setups = [c.Setup(lamp_m=h, triangle=n, tilt_deg=t, turn_deg=p, distance_m=d) for h, n, t, p, d in TRIANGLES_SETUPS]
    posed = [
        c.Setup(lamp_m=h, triangle=n, tilt_deg=p.tilt_deg, turn_deg=p.turn_deg, distance_m=p.distance_m)
        for h in (1.0, 2.0, 4.0)
        for n in c.TRIANGLES
        for p in c.poses(h, n)
    ]
    own = c.held("right")
    k, s = math.cos(1.1), math.sin(1.1)
    moved = [(0.3 + k * (-x) - s * y, -0.2 + s * (-x) + k * y) for x, y in own]
    eq = c.held("equilateral")
    out["triangles"] = {
        "constants": {name: getattr(c, name) for name in names},
        "lamps": [
            {
                "lamp_m": h,
                "targets": c.targets(h),
                "rays": c.rays(h),
                "spread_deg": c.spread_deg(h),
                "solve": {n: c.solve(h, sides) for n, sides in c.TRIANGLES.items()},
                "poses": {n: [[asdict(p), c.steepness_deg(p)] for p in c.poses(h, n)] for n in c.TRIANGLES},
            }
            for h in TRIANGLES_LAMPS
        ],
        "held": {n: c.held(n) for n in c.TRIANGLES},
        "setups": [_triangles_figures(c, s) for s in [*setups, *posed]],
        "fits": [
            [own, [moved[2], moved[0], moved[1]], asdict(c.fit(own, (moved[2], moved[0], moved[1])))],
            [eq, [eq[1], eq[2], eq[0]], asdict(c.fit(eq, (eq[1], eq[2], eq[0])))],
        ],
        "shadows": [[p, h, c.shadow(p, h)] for p, h in (((0.1, -0.2, 1.0), 2.0), ((0.3, 0.1, 0.0), 2.0))],
        "cross_ratios": [[q, c.cross_ratio(*q)] for q in ((0.0, 1.0, 0.5, 0.25), (0.0, 1.0, 0.8261, 0.6129))],
        "maps": [[h, [[*sh.angles, sh.count] for sh in c.shapes(h)]] for h in TRIANGLES_MAPS],
    }


#: Floating on air: the page's three discs, the smallest, lightest and thinnest,
#: the largest and heaviest, one between; the tables from the weakest through
#: the page's to the strongest (the coin lies on the first three, the puck on
#: the first); places under the disc from the middle to the rim; pushes from
#: none to the hardest; times from the push to long after; speeds for the drags;
#: cushions below, at and above a table's pressure for the feed.
HOVER_DISCS = (
    air_cushion.PUCK,
    air_cushion.PAPER,
    air_cushion.COIN,
    air_cushion.Disc(diameter_m=0.01, mass_kg=1e-4, thickness_m=5e-5),
    air_cushion.Disc(diameter_m=0.5, mass_kg=2.0, thickness_m=0.05),
    air_cushion.Disc(diameter_m=0.2, mass_kg=0.5, thickness_m=0.02),
)
HOVER_TABLES = (1.0, 60.0, 150.0, 300.0, 2000.0)
HOVER_SHARES = (0.0, 0.25, 0.5, 0.9, 1.0)
HOVER_PUSHES = (0.0, 0.05, 1.0, 5.0)
HOVER_TIMES = (0.0, 0.1, 1.0, 10.0, 64.0, 600.0, 1e5)
HOVER_SPEEDS = (0.0, 0.01, 1.0, 5.0)
HOVER_FEEDS = ((150.0, 0.0), (150.0, 52.0), (150.0, 150.0), (150.0, 200.0), (1.0, 0.5), (2000.0, 1999.0))


def _hover_table(d: Any, supply: float) -> dict[str, Any]:
    h = air_cushion
    return {
        "supply_pa": supply,
        "lifts": h.lifts(d, supply),
        "flow_m3_s": h.flow_m3_s(d, supply),
        "gap_m": h.gap_m(d, supply),
        "rim_speed_m_s": h.rim_speed_m_s(d, supply),
        "exit_pa": h.exit_pa(d, supply),
        "film_pa": h.film_pa(d, supply),
        "film_n_s_m": h.film_n_s_m(d, supply),
        "momentum_kg_s": h.momentum_kg_s(d, supply),
        "pressures": [[s, h.pressure_pa(d, supply, s)] for s in HOVER_SHARES],
        "drags": [[v, asdict(h.drags(d, supply, v))] for v in HOVER_SPEEDS],
        "figures": [[p, asdict(h.figures(d, supply, p))] for p in HOVER_PUSHES],
        "motions": [[p, t, asdict(h.motion(d, supply, p, t))] for p in (1.0, 5.0) for t in HOVER_TIMES],
    }


def _hover_cases(out: dict[str, Any]) -> None:
    h = air_cushion
    names = ("G", "ROOM_K", "AIR_KG_M3", "AIR_PA_S", "HOLE_M", "PITCH_M", "HOLE_CD", "FRICTION", "FRONT_CD")
    names += ("PAPER_KG_M2", "LEAST_DIAMETER_M", "MOST_DIAMETER_M", "LEAST_MASS_KG", "MOST_MASS_KG")
    names += ("LEAST_THICKNESS_M", "MOST_THICKNESS_M", "LEAST_SUPPLY_PA", "MOST_SUPPLY_PA", "MOST_PUSH_M_S")
    names += ("START_SUPPLY_PA", "START_PUSH_M_S")
    out["hover"] = {
        "constants": {name: getattr(h, name) for name in names},
        "presets": {"paper": asdict(h.PAPER), "puck": asdict(h.PUCK), "coin": asdict(h.COIN)},
        "open_share": h.open_share(),
        "feeds": [[s, p, h.feed_m_s(s, p)] for s, p in HOVER_FEEDS],
        "discs": [
            {
                "disc": asdict(d),
                "area_m2": h.area_m2(d),
                "rim_m": h.rim_m(d),
                "front_m2": h.front_m2(d),
                "cushion_pa": h.cushion_pa(d),
                "front_kg_m": h.front_kg_m(d),
                "tables": [_hover_table(d, s) for s in HOVER_TABLES],
            }
            for d in HOVER_DISCS
        ],
        "slides": [[p, h.slide_m(p), h.slide_s(p)] for p in HOVER_PUSHES],
        "slid": [[p, t, asdict(h.slide_at(p, t))] for p in (0.0, 1.0, 5.0) for t in (0.0, 0.1, 0.34, 1.0)],
    }


#: The wire through the ice: every material at the page's size; the thinnest,
#: lightest, narrowest the engine takes and the thickest, heaviest, widest;
#: Telford and Turner's steel wire; an aluminium wire under 1 bar; the page's
#: copper loaded to exactly 1 bar, which is not above it; depths from the start
#: past the block's foot, through blocks of three heights; ratios both ways and
#: of a wire with itself.
WIRE_WIRES = (
    *(regelation.Wire(material=name) for name, _ in regelation.MATERIALS),
    regelation.Wire(diameter_m=5e-5, load_kg=0.01, width_m=0.005),
    regelation.Wire(material="nylon", diameter_m=5e-3, load_kg=100.0, width_m=1.0),
    regelation.Wire(material="steel", diameter_m=0.00045, load_kg=2.1, width_m=0.01),
    regelation.Wire(material="aluminium", diameter_m=0.002, load_kg=0.3, width_m=0.25),
    regelation.Wire(load_kg=regelation.transition_kg(regelation.Wire())),
)
WIRE_TIMES = (0.0, 1.0, 60.0, 408.78295600257064, 1e5)
WIRE_HEIGHTS = (0.01, 0.1, 1.0)


def _wire_cases(out: dict[str, Any]) -> None:
    r = regelation
    names = ("MELTING_K", "WATER_KG_M3", "ICE_KG_M3", "FUSION_J_KG", "ICE_W_M_K", "G", "TRANSITION_PA", "BLOCK_M")
    names += ("LEAST_DIAMETER_M", "MOST_DIAMETER_M", "LEAST_LOAD_KG", "MOST_LOAD_KG", "LEAST_WIDTH_M", "MOST_WIDTH_M")
    names += ("START_LEFT", "START_RIGHT")
    pairs = ((WIRE_WIRES[0], WIRE_WIRES[3]), (WIRE_WIRES[3], WIRE_WIRES[0]), (WIRE_WIRES[4], WIRE_WIRES[4]))
    out["wire"] = {
        "constants": {name: getattr(r, name) for name in names},
        "materials": [[name, k] for name, k in r.MATERIALS],
        "clapeyron": r.clapeyron_k_pa(),
        "wires": [
            {
                "wire": asdict(w),
                "figures": asdict(r.figures(w)),
                "depths": [[t, r.depth_m(w, t)] for t in WIRE_TIMES],
                "through": [[h, r.through_s(w, h)] for h in WIRE_HEIGHTS],
            }
            for w in WIRE_WIRES
        ],
        "ratios": [[asdict(a), asdict(b), r.ratio(a, b)] for a, b in pairs],
    }


#: Three balls on a string: the page's string with three, two and one ball, on
#: the shortest and the longest pieces it offers; one ball and three without
#: crank or air (the conical pendulum's and Kolodner's shapes); three without a
#: crank, only the straight string; a hundred balls' critical speeds. Whirls
#: below, at and past the critical speeds and in a fold of three; the whirl
#: followed up across a fold and back down, and from rest to five speeds; a
#: chart of 30 steps.
WHIRL_BUILDS = (
    whirl.Balls(),
    whirl.Balls(count=2),
    whirl.Balls(count=1),
    whirl.Balls(link_m=0.5),
    whirl.Balls(link_m=1.2, count=2),
    whirl.Balls(count=1, diameter_m=0.0, crank_m=0.0),
    whirl.Balls(diameter_m=0.0, crank_m=0.0),
    whirl.Balls(crank_m=0.0),
)
WHIRL_SPEEDS = (0.0, 2.25, 5.8, 7.0, 9.2, 15.7)
WHIRL_SWEEPS = (2.3, 5.9, 6.2, 9.0, 15.7)
WHIRL_FOLLOWS = ((5.0, 6.5), (6.5, 5.0), (8.5, 9.4), (9.4, 1.0))


def _whirl_cases(out: dict[str, Any]) -> None:
    w = whirl
    names = ("AIR_KG_M3", "DRAG_COEFFICIENT", "J0_ZEROS", "CELLS", "HALVINGS", "MOST_WHIRLS", "WINDOW")
    names += ("FOLLOW_STEP", "SPEED_HALVINGS", "MODES", "OUT_SHARE", "LINK_M", "BALL_KG", "BALL_M", "CRANK_M")
    names += ("COUNT", "LEAST_LINK_M", "MOST_LINK_M", "LEAST_MASS_KG", "MOST_MASS_KG", "MOST_DIAMETER_M")
    names += ("MOST_CRANK_M", "MOST_COUNT", "MOST_SPEED_RAD_S", "G")

    def seen(b: Any, omega: float, x: Any) -> dict[str, Any]:
        return {"whirl": asdict(x), "figures": asdict(w.figures(b, omega, x))}

    def follows(b: Any) -> list[Any]:
        return [[a, e, asdict(w.follow(b, w.sweep(b, a), a, e))] for a, e in WHIRL_FOLLOWS]

    many = w.Balls(link_m=0.024, count=100)
    out["whirl"] = {
        "constants": {name: getattr(w, name) for name in names},
        "builds": [
            {
                "balls": asdict(b),
                "critical": w.critical_speeds(b),
                "modes": w.modes(b),
                "chain": w.chain_speeds(b),
                "whirls": [[o, [seen(b, o, x) for x in w.whirls(b, o)]] for o in WHIRL_SPEEDS],
                "sweeps": [[o, seen(b, o, w.sweep(b, o))] for o in WHIRL_SWEEPS] if b.crank_m > 0 else [],
                "follows": follows(b) if b.crank_m > 0 else [],
                "branches": w.branches(b, 15.7, 30),
            }
            for b in WHIRL_BUILDS
        ],
        "many": {"balls": asdict(many), "critical": w.critical_speeds(many), "chain": w.chain_speeds(many)},
    }


#: The bathtub vortex: the page's vessel; without a swirl; twice its outflow;
#: Lautrup's 1 cm core; Clemens and Duinmeijer's tank at 2.5 m³/h and, past its
#: floor, at 4.3 m³/h; the least and the most the engine takes; and a drain at
#: nearly its free fall. Each at radii from the axis past the wall; E₁ on both
#: sides of 1, where its series hands over to its continued fraction, and the
#: tail from the axis far out.
DRAIN_DRAINS = (
    bathtub.Drain(),
    bathtub.Drain(swirl_m_s=0.0),
    bathtub.Drain(outflow_l_min=8.0),
    bathtub.Drain(outflow_l_min=1.273645710846334, swirl_m_s=0.042),
    bathtub.Drain(
        outflow_l_min=2500 / 60, swirl_m_s=0.111 / (2 * 3.141592653589793 * 0.15), drain_m=0.044, depth_m=0.9
    ),
    bathtub.Drain(
        outflow_l_min=4300 / 60, swirl_m_s=0.194 / (2 * 3.141592653589793 * 0.15), drain_m=0.044, depth_m=0.9
    ),
    bathtub.Drain(outflow_l_min=0.1, swirl_m_s=0.001, drain_m=0.005, depth_m=0.05),
    bathtub.Drain(outflow_l_min=200.0, swirl_m_s=1.0, drain_m=0.1, depth_m=2.0),
    bathtub.Drain(outflow_l_min=6.5, swirl_m_s=0.15, drain_m=0.01, depth_m=0.1),
)
DRAIN_RADII = (0.0, 1e-5, 0.001, 0.004, 0.0067, 0.01, 0.03, 0.15, 1.0)
DRAIN_E1 = (1e-9, 1e-3, 0.1, 0.5, 0.999999, 1.0, 1.000001, 2.0, 7.5, 50.0, 700.0)
DRAIN_TAIL = (0.0, 1e-9, 1e-4, 0.25, 0.5, 1.0, 3.0, 20.0, 400.0)


def _drain_cases(out: dict[str, Any]) -> None:
    b = bathtub
    names = ("G", "WATER_PA_S", "WATER_KG_M3", "NU", "EDDY_K", "VESSEL_M", "L_MIN", "FASTEST")
    names += ("OUTFLOW_L_MIN", "SWIRL_M_S", "DRAIN_M", "DEPTH_M")
    out["drain"] = {
        "constants": {name: getattr(b, name) for name in names},
        "e1": [[x, b.e1(x)] for x in DRAIN_E1],
        "tail": [[x, b.tail(x)] for x in DRAIN_TAIL],
        "drains": [
            {
                "drain": asdict(d),
                "figures": asdict(b.figures(d)),
                "speeds": [[r, b.speed_m_s(d, r)] for r in DRAIN_RADII],
                "dips": [[r, b.dip_m(d, r)] for r in DRAIN_RADII],
            }
            for d in DRAIN_DRAINS
        ],
    }


#: The split picture: the page's sheets exactly on, a subpixel aside, aside and
#: down at the eye's 6 m, a whole pixel aside from afar, beside; the star from
#: seed 0 shifted up and right; two horizontal patterns at the last seed below
#: 2³², shifted down and aside; no chance at all, on and diagonally; the eye
#: with one column covered; the farthest shift, nothing covered. Runs: the
#: page's thousand, a run whose seeds wrap past 2³², a run without chance.
SHARES_SETTINGS = (
    ("heart", 1994, "six", 0, 0, 2.0, 1.0),
    ("heart", 1994, "six", 1, 0, 2.0, 1.0),
    ("heart", 1994, "six", -1, 1, 1.75, 6.0),
    ("heart", 1994, "six", 2, 0, 0.5, 10.0),
    ("heart", 1994, "six", 44, 0, 2.0, 1.0),
    ("star", 0, "six", 3, -4, 5.0, 0.3),
    ("key", 4294967295, "two", 0, 1, 1.0, 3.5),
    ("eye", 7, "two", 1, 0, 2.0, 7.0),
    ("heart", 1994, "one", 0, 0, 2.0, 1.0),
    ("star", 12345, "one", 1, -1, 2.0, 1.0),
    ("eye", 1994, "six", 38, 4, 2.0, 1.0),
    ("key", 99, "six", 80, -80, 10.0, 100.0),
)
SHARES_RUNS = (("heart", 1994, "six", 1000), ("star", 4294967000, "two", 400), ("eye", 5, "one", 50))


def _shares_cases(out: dict[str, Any]) -> None:
    v = visual_shares
    names = ("SIZE", "SUB", "PATTERNS", "SCHEMES", "PICTURES", "MOST_SHIFT", "RUN_SHEETS", "MOST_SHEETS", "LEVEL")
    names += ("ACUITY_RAD",)
    page = v.shares(v.START_PICTURE, v.START_SEED, v.START_SCHEME)
    out["shares"] = {
        "constants": {name: getattr(v, name) for name in names},
        "pictures": [[name, v.picture(name)] for name in v.PICTURES],
        "sheets": [[s[0], s[1], s[2], asdict(v.shares(s[0], s[1], s[2]))] for s in SHARES_SETTINGS],
        "subpixels": [v.subpixels(page.first), v.subpixels(page.second)],
        "figures": [[list(s), asdict(v.figures(*s))] for s in SHARES_SETTINGS],
        "runs": [[list(r), asdict(v.run(*r))] for r in SHARES_RUNS],
    }


#: The jumping water arcs: the page's jet; at 30° and at 60° with a longer
#: piece; a 2 mm nozzle that breaks before it lands, and the narrowest the
#: engine takes from 3 m; the widest from the highest head nearly straight up,
#: its piece the longest; the lowest head nearly level, whole from the
#: narrowest nozzle; a 4.5 mm jet steep and high. Each at ages from the nozzle
#: past its landing, and its piece's centre once the whole piece is out; the
#: breakup over the nozzles from the narrowest to the widest.
ARCS_JETS = (
    water_arcs.Jet(),
    water_arcs.Jet(angle_deg=30.0),
    water_arcs.Jet(angle_deg=60.0, open_s=0.3),
    water_arcs.Jet(nozzle_m=0.002),
    water_arcs.Jet(head_m=3.0, nozzle_m=0.001, open_s=0.01),
    water_arcs.Jet(head_m=5.0, angle_deg=85.0, nozzle_m=0.02, open_s=2.0),
    water_arcs.Jet(head_m=0.1, angle_deg=5.0),
    water_arcs.Jet(head_m=2.5, angle_deg=70.0, nozzle_m=0.0045, open_s=0.5),
)
ARCS_AGES = (0.0, 0.01, 0.1, 0.25, 0.5, 1.0, 2.5)
ARCS_NOZZLES = (0.001, 0.002, 0.0045, 0.008, 0.012, 0.02)


def _arcs_cases(out: dict[str, Any]) -> None:
    w = water_arcs
    names = ("G", "WATER_KG_M3", "WATER_PA_S", "WATER_N_M", "WATER_NU", "BOLTZMANN_J_K", "ROOM_K", "FASTEST")
    names += ("TANK_M", "STRAW_M", "LAMINAR_RE", "TURBULENT_RE", "NOZZLE_LOWEST_M", "NOZZLE_HIGHEST_M", "HALVINGS")
    names += ("START_VALVE",)
    out["arcs"] = {
        "constants": {name: getattr(w, name) for name in names},
        "ripple_m": w.ripple_m(),
        "nozzles": [[d, w.ohnesorge(d), w.growth_s(d), w.breakup_s(d)] for d in ARCS_NOZZLES],
        "jets": [
            {
                "jet": asdict(j),
                "figures": asdict(w.figures(j)),
                "positions": [[t, list(w.position(j, t))] for t in ARCS_AGES],
                "speeds": [[t, w.speed_at(j, t)] for t in ARCS_AGES],
                "radii": [[t, w.radius_at(j, t)] for t in ARCS_AGES],
                "centres": [[t, list(w.centre(j, t))] for t in ARCS_AGES if t >= j.open_s],
            }
            for j in ARCS_JETS
        ],
    }


#: Fire from air: the page's start, its 25:1 in a tenth of a second and (with
#: paper) in a second, without loss (char cloth), no squeeze at all, the
#: narrowest and shortest squeezed most over the slowest push in the coldest
#: room (none found, and a slowest), the widest and longest in the fastest push
#: in the hottest room (near the table's top), a 14 mm bore with char cloth.
#: The conductivity at the table's ends, on a row and between rows; the time
#: constant from the start to a 40th.
PISTON_PUSHES = (
    (fire_piston.Piston(), "cotton"),
    (fire_piston.Piston(ratio=25.0), "cotton"),
    (fire_piston.Piston(ratio=25.0, stroke_s=1.0), "paper"),
    (fire_piston.Piston(ratio=25.0, wall="insulates"), "charcloth"),
    (fire_piston.Piston(ratio=1.0), "cotton"),
    (fire_piston.Piston(bore_m=0.003, length_m=0.05, ratio=40.0, stroke_s=20.0, room_k=223.15), "charcloth"),
    (fire_piston.Piston(bore_m=0.03, length_m=0.5, ratio=40.0, stroke_s=0.001, room_k=333.15), "cotton"),
    (fire_piston.Piston(bore_m=0.014, ratio=8.0, stroke_s=0.3), "charcloth"),
)
PISTON_TEMPS = (100.0, 293.15, 300.0, 550.0, 1062.3, 1500.0)
PISTON_SHARES = (1.0, 0.5, 0.04, 0.025)
#: Every tenth sample of a run: 25 of its 241.
PISTON_EVERY = 10


def _piston_cases(out: dict[str, Any]) -> None:
    f = fire_piston
    names = ("GAMMA", "OUTSIDE_PA", "ZERO_C_K", "J01", "LEAST_BORE_M", "MOST_BORE_M", "LEAST_LENGTH_M")
    names += ("MOST_LENGTH_M", "MOST_RATIO", "FASTEST_S", "SLOWEST_S", "COLDEST_K", "WARMEST_K", "SAMPLES")
    names += ("LEAST_STEPS", "HALVINGS", "START_TINDER")

    def thinned(r: Any) -> dict[str, Any]:
        e = PISTON_EVERY
        return {
            "t_s": r.t_s[::e],
            "temp_k": r.temp_k[::e],
            "work_j": r.work_j[::e],
            "peak_k": r.peak_k,
            "end_k": r.end_k,
            "end_work_j": r.end_work_j,
            "steps": r.steps,
        }

    out["piston"] = {
        "constants": {name: getattr(f, name) for name in names},
        "every": PISTON_EVERY,
        "air": [list(row) for row in f.AIR_W_M_K],
        "tinders": [[name, k] for name, k in f.TINDERS],
        "conductivity": [[t, f.conductivity(t)] for t in PISTON_TEMPS],
        "pushes": [
            {
                "piston": asdict(p),
                "tinder": tinder,
                "steps": f.steps(p),
                "taus": [[v, f.time_constant_s(p, v, p.room_k)] for v in PISTON_SHARES],
                "shares": [[t, f.share(p, t)] for t in (0.0, p.stroke_s / 2, p.stroke_s, 2 * p.stroke_s)],
                "run": thinned(f.run(p)),
                "figures": asdict(f.figures(p, tinder)),
            }
            for p, tinder in PISTON_PUSHES
        ],
    }


#: The ballistic pendulum: the page's box, a heavy box on short rods, a light
#: one on long rods, Robins' pendulum and a rod struck at its foot; the page's
#: ball stuck and bounced at the hard face's e, a perfect bounce, none at all, one
#: fast enough to go over the top both ways, a heavy ball that follows on after a
#: soft bounce, Robins' musket ball, and a ball exactly at the top's energy on the
#: page's box (κ = 1: no period); each swing at times from the hit to a minute.
BALLISTIC_PENDULUMS = (
    ballistic.box(),
    ballistic.box(20.0, 0.25),
    ballistic.box(0.2, 3.0),
    ballistic.ROBINS,
    ballistic.Pendulum(2.0, 1.0, 0.5, 2 / 3, 0.8),
)
BALLISTIC_SHOTS = (
    ballistic.Shot(),
    ballistic.Shot(restitution=ballistic.HARD_RESTITUTION),
    ballistic.Shot(restitution=1.0),
    ballistic.Shot(speed_m_s=0.0),
    ballistic.Shot(speed_m_s=300.0),
    ballistic.Shot(speed_m_s=300.0, restitution=0.75),
    ballistic.Shot(ball_kg=5.0, speed_m_s=3.0, restitution=0.3),
    ballistic.Shot(ball_kg=ballistic.ROBINS_BALL_KG, speed_m_s=ballistic.ROBINS_SPEED_M_S),
    ballistic.Shot(ball_kg=1.0, speed_m_s=4 * math.sqrt(9.80665)),
)
BALLISTIC_TIMES = (0.0, 0.1, 0.5, 1.0, 2.0, 10.0, 60.0)


def _ballistic_cases(out: dict[str, Any]) -> None:
    b = ballistic
    names = ("INCH_M", "POUND_KG", "LEAST_PENDULUM_KG", "MOST_PENDULUM_KG", "LEAST_LENGTH_M", "MOST_LENGTH_M")
    names += ("LEAST_BALL_KG", "MOST_BALL_KG", "MOST_SPEED_M_S", "ROBINS_BALL_KG", "ROBINS_CHORD_M")
    names += ("START_MASS_KG", "START_LENGTH_M", "START_BALL_KG", "START_SPEED_M_S", "HARD_RESTITUTION")
    names += ("START_PENDULUM", "START_FACE", "ROBINS_SPEED_M_S")
    out["ballistic"] = {
        "constants": {name: getattr(b, name) for name in names},
        "robins": asdict(b.ROBINS),
        "pendulums": [
            {
                "pendulum": asdict(p),
                "struck_kg": b.struck_kg(p),
                "chords": [[c, b.speed_from_chord(p, 0.0577, c)] for c in (0.0, 0.1, p.ribbon_m, 2 * p.ribbon_m)],
                "shots": [
                    {
                        "shot": asdict(s),
                        "hit": asdict(b.hit(p, s)),
                        "moment_kg_m": b.moment_kg_m(p, s),
                        "inertia_kg_m2": b.inertia_kg_m2(p, s),
                        "modulus": b.modulus(p, s),
                        "figures": asdict(b.figures(p, s)),
                        "angles": [[t, b.angle_deg(p, s, t)] for t in BALLISTIC_TIMES],
                    }
                    for s in BALLISTIC_SHOTS
                ],
            }
            for p in BALLISTIC_PENDULUMS
        ],
    }


#: The prisoner's dilemma: Axelrod's payoffs, a temptation small enough that
#: generous tit for tat's other bound takes over, and payoffs of another scale.
DILEMMA_PAYOFFS = (
    dilemma.Payoffs(),
    dilemma.Payoffs(temptation=3.5),
    dilemma.Payoffs(temptation=50.0, reward=30.0, punishment=10.0, sucker=5.0),
)
#: Round robins and populations: the page's start; a mistake in a hundred over
#: 1000 generations, at Axelrod's temptation and at 4.5; the single round; three
#: strategies at a mistake in twenty; one strategy alone at a coin's mistakes in
#: the longest game; the small temptation; the longest game at the echo's 5 %.
DILEMMA_TOURNAMENTS = (
    (dilemma.STRATEGIES, dilemma.Payoffs(), 0.0, dilemma.AXELROD_W, 200),
    (dilemma.STRATEGIES, dilemma.Payoffs(), 0.01, dilemma.AXELROD_W, 1000),
    (dilemma.STRATEGIES, dilemma.Payoffs(temptation=4.5), 0.01, dilemma.AXELROD_W, 1000),
    (dilemma.STRATEGIES, dilemma.Payoffs(), 0.0, 0.0, 15),
    (("allc", "alld", "tft"), dilemma.Payoffs(), 0.05, 0.9, 50),
    (("grim",), dilemma.Payoffs(), 0.5, dilemma.MOST_W, 3),
    (("random", "wsls", "gtft", "alld"), dilemma.Payoffs(temptation=3.5), 0.2, 0.5, 10),
    (dilemma.STRATEGIES, dilemma.Payoffs(), 0.05, dilemma.MOST_W, 0),
)
#: The reader's games: the page's first against tit for tat; thirty moves against
#: each strategy with mistakes in a game of ten rounds on average (some end
#: early); every move a coin in the longest game; a game of one round.
DILEMMA_MOVES = ("C", "C", "D", "C", "C")
DILEMMA_PATTERN = tuple("CCDCDDCCCDCCCCDDDCCCDCDCCCCDCC")
DILEMMA_GAMES = (
    ("tft", DILEMMA_MOVES, dilemma.Payoffs(), 0.0, dilemma.AXELROD_W, dilemma.EXHIBIT_SEED),
    *((name, DILEMMA_PATTERN, dilemma.Payoffs(), 0.1, 0.9, 1980 + i) for i, name in enumerate(dilemma.STRATEGIES)),
    ("random", ("C",) * 60, dilemma.Payoffs(), 0.5, dilemma.MOST_W, 42),
    ("alld", DILEMMA_MOVES, dilemma.Payoffs(), 0.0, 0.0, 7),
)
#: The duels: the trick's two, a generous and a random one with mistakes, and
#: grim against win-stay, lose-shift with two slips and mistakes on top.
DILEMMA_DUELS = (
    ("tft", "tft", dilemma.DUEL_ROUNDS, 0.0, dilemma.EXHIBIT_SEED, (dilemma.DUEL_SLIP,)),
    ("wsls", "wsls", dilemma.DUEL_ROUNDS, 0.0, dilemma.EXHIBIT_SEED, (dilemma.DUEL_SLIP,)),
    ("gtft", "random", 40, 0.05, 7, ()),
    ("grim", "wsls", 20, 0.1, 9, (0, 5)),
)
DILEMMA_DRAWS = tuple((seed, i) for seed in (0, 1980, 2**32 - 1) for i in (0, 1, 7, 4000, 2**20))


def _dilemma_tournament(names: tuple[str, ...], p: Any, eps: float, w: float, generations: int) -> dict[str, Any]:
    d = dilemma
    series = d.ecology(names, p, eps, w, generations)
    every = max(1, generations // 20)
    kept = sorted({*range(0, generations + 1, every), generations})
    return {
        "names": list(names),
        "payoffs": asdict(p),
        "eps": eps,
        "w": w,
        "generations": generations,
        "figures": asdict(d.figures(names, p, eps, w, generations)),
        "series": [[g, list(series[g])] for g in kept],
    }


#: The bucket radio: the page's three vessels open, the bucket with its lid, a
#: plate with no depth, the widest and deepest at the fastest pin on the
#: narrowest tip, the narrowest bottom (as wide as the widest tip) closed at the
#: slowest; at tones from the lowest to the highest, through the bucket's corner
#: and its ka = 1. J₁ on both sides of the series' edge, far out and at a
#: negative argument; the resistance and the short circuit on both sides of
#: their series; the levels of three powers.
BUCKET_RADIOS = (
    bucket_radio.vessel("cup"),
    bucket_radio.vessel("jar"),
    bucket_radio.vessel("bucket"),
    bucket_radio.Radio(lid=True),
    bucket_radio.Radio(bottom_d_m=0.04, depth_m=0.0),
    bucket_radio.Radio(bottom_d_m=0.6, depth_m=0.6, speed_m_s=0.1, pin_d_m=0.001),
    bucket_radio.Radio(bottom_d_m=0.01, depth_m=0.0, lid=True, speed_m_s=1e-5, pin_d_m=0.01),
)
BUCKET_HZ = (20.0, 50.0, 100.0, 294.0816, 440.0, 454.9178790043342, 1000.0, 5000.0, 20_000.0)
BUCKET_X = (0.0, 0.5, 1.999999, 2.0, 7.3, 44.0, 500.0, 9999.0, -3.0)
BUCKET_KA = (1e-4, 0.05, 0.999999, 1.0, 2.568, 30.0, 4000.0)
BUCKET_KD = (0.0, 0.01, 0.0999999, 0.1, 1.8955, 10.0)
BUCKET_POWERS = (1e-15, 1e-12, 0.5)


def _bucket_cases(out: dict[str, Any]) -> None:
    b = bucket_radio
    names = ("C_M_S", "RHO_KG_M3", "P0_W", "SPHERE_M2", "PIN_D_M", "EDGE", "SERIES_KA", "SERIES_TERMS")
    names += ("EXTRA_POINTS", "SERIES_KD", "START_HZ", "LOWEST_HZ", "HIGHEST_HZ")
    out["bucket"] = {
        "constants": {name: getattr(b, name) for name in names},
        "vessels": [list(v) for v in b.VESSELS],
        "half_x": b.half_x(),
        "j1": [[x, b.bessel_j1(x)] for x in BUCKET_X],
        "wall": [[ka, b.wall_resistance(ka)] for ka in BUCKET_KA],
        "short": [[kd, b.short_circuit(kd)] for kd in BUCKET_KD],
        "levels": [[p, b.level_db(p)] for p in BUCKET_POWERS],
        "radios": [
            {
                "radio": asdict(r),
                "path_m": b.path_m(r),
                "corner_hz": b.corner_hz(r),
                "figures": [[hz, asdict(b.figures(r, hz))] for hz in BUCKET_HZ],
            }
            for r in BUCKET_RADIOS
        ],
    }


#: The bottle organ: the page's three bottles at 20 °C, the tea in Monteiro's
#: 22.3 °C, Ra Inta's resonator, a stubby one whose octave lies past its neck's
#: pipe and whose formula fails at once, the largest with no neck in the
#: coldest air and the smallest with the longest neck in the warmest; each
#: filled from empty to full, at its octave and where its formula fails, and
#: asked for the water for tones below, within and above its reach. The neck's
#: root at nine q, the notes of nine tones, the formula's levels at every step.
BOTTLES_CASES = (
    helmholtz.bottle("wine"),
    helmholtz.bottle("tea"),
    helmholtz.bottle("soda"),
    helmholtz.bottle("tea", air_c=22.3),
    helmholtz.Bottle(body_d_m=0.177, volume_m3=0.00292, neck_d_m=0.0325078, neck_l_m=0.08),
    helmholtz.Bottle(body_d_m=0.03, volume_m3=20e-6, neck_d_m=0.029, neck_l_m=0.3),
    helmholtz.Bottle(body_d_m=0.3, volume_m3=10e-3, neck_d_m=0.06, neck_l_m=0.0, air_c=-30.0),
    helmholtz.Bottle(body_d_m=0.02, volume_m3=20e-6, neck_d_m=0.005, neck_l_m=0.3, air_c=60.0),
)
BOTTLES_SHARES = (0.0, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99, 0.999999, 1.0)
BOTTLES_HZ = (20.0, 100.0, 150.0, 300.0, 1000.0, 5000.0)
BOTTLES_Q = (0.0, 1e-9, 0.01, 0.149, 1.0, 3.0, 10.0, 1e4, 1e12)
BOTTLES_NOTES = (16.35, 98.0, 100.84, 261.6255653005986, 440.0, 466.16, 1000.0, 4186.0, 30.0)


def _bottles_cases(out: dict[str, Any]) -> None:
    h = helmholtz
    names = ("SOUND_0C_M_S", "KELVIN", "END_RADII", "A4_HZ", "A4_NUMBER", "SEMITONES", "FAILS", "BEAT_S")
    names += ("START_AIR_C",)
    out["bottles"] = {
        "constants": {name: getattr(h, name) for name in names},
        "scale": list(h.SCALE),
        "bottles": [list(b) for b in h.BOTTLES],
        "melodies": {name: [list(n) for n in tune] for name, tune in h.MELODIES.items()},
        "fails_x": h.fails_x(),
        "neck_x": [[q, h.neck_x(q)] for q in BOTTLES_Q],
        "notes": [[hz, asdict(h.note(hz))] for hz in BOTTLES_NOTES],
        "formula_shares": [[s, h.formula_share(s)] for s in range(25)],
        "speeds": [[c, h.sound_m_s(c)] for c in (-30.0, 0.0, 20.0, 22.3, 60.0)],
        "cases": [
            {
                "bottle": asdict(b),
                "figures": [
                    [s, asdict(h.figures(b, s))]
                    for s in (*BOTTLES_SHARES, h.fails_share(b), h.figures(b, 0.0).octave_share or 0.0)
                ],
                "shares_for": [[hz, h.share_for_hz(b, hz)] for hz in (*BOTTLES_HZ, h.tone_hz(b, 0.0), h.neck_hz(b))],
            }
            for b in BOTTLES_CASES
        ],
    }


def _dilemma_cases(out: dict[str, Any]) -> None:
    d = dilemma
    names = ("AXELROD_W", "MOST_W", "MOST_MISTAKE", "MOST_PAYOFF", "MOST_ROUNDS", "MOST_GENERATIONS", "GONE", "TIE")
    names += ("DUEL_ROUNDS", "DUEL_SLIP", "STRATEGIES", "START_MISTAKE", "START_W", "START_OPPONENT")
    names += ("START_GENERATIONS", "EXHIBIT_SEED")
    out["dilemma"] = {
        "constants": {name: getattr(d, name) for name in names},
        "draws": [[seed, i, d.draw(seed, i)] for seed, i in DILEMMA_DRAWS],
        "payoffs": [
            {
                "payoffs": asdict(p),
                "generosity": d.generosity(p),
                "rules": {n: asdict(d.rule(n, p)) for n in d.STRATEGIES},
                "trembling": {n: asdict(d.trembling(d.rule(n, p), 0.25)) for n in d.STRATEGIES},
                "matches": [
                    [one, other, eps, w, d.tournament((one, other), p, eps, w).table]
                    for one, other in (("alld", "tft"), ("wsls", "gtft"), ("random", "grim"))
                    for eps, w in ((0.0, 0.0), (0.0, 0.5), (0.03, d.AXELROD_W), (0.5, d.MOST_W))
                ],
            }
            for p in DILEMMA_PAYOFFS
        ],
        "tournaments": [_dilemma_tournament(*t) for t in DILEMMA_TOURNAMENTS],
        "games": [
            {
                "opponent": name,
                "moves": list(moves),
                "payoffs": asdict(p),
                "eps": eps,
                "w": w,
                "seed": seed,
                "game": asdict(d.game(name, moves, p, eps, w, seed)),
            }
            for name, moves, p, eps, w, seed in DILEMMA_GAMES
        ],
        "duels": [
            {
                "first": one,
                "second": other,
                "rounds": rounds,
                "eps": eps,
                "seed": seed,
                "slips": list(slips),
                "duel": [asdict(r) for r in d.duel(one, other, rounds, d.Payoffs(), eps, seed, slips)],
            }
            for one, other, rounds, eps, seed, slips in DILEMMA_DUELS
        ],
    }


#: The cube through the cube: the page's start and its tilts along θ = 45° (half
#: way to the diagonal, past it at 45°, Wallis's and Nieuwland's tunnels, edge on),
#: a tilt parallel to a face, the copy seen aslant and turned back; every solid's
#: published passage (the tetrahedron's shifted, the cube's copy seen past π); a
#: shift that leaves the octahedron's shadow and one on its side; the octahedron
#: on its three-fold axis; the dodecahedron and the icosahedron aslant, the
#: icosahedron shifted; the bounds' corners.
RUPERT_PASSAGES = (
    rupert.Passage(),
    rupert.Passage(phi_deg=30.0),
    rupert.Passage(phi_deg=45.0),
    rupert.wallis(),
    rupert.nieuwland(),
    rupert.Passage(phi_deg=90.0),
    rupert.Passage(theta_deg=0.0, phi_deg=40.0),
    rupert.Passage(theta_deg=17.0, phi_deg=63.0, copy_theta_deg=200.0, copy_phi_deg=33.0, turn_deg=-75.0),
    *(rupert.published(s) for s in rupert.SOLIDS),
    rupert.Passage("octahedron", 0.0, 30.0, 0.0, 0.0, 0.0, 0.5, 0.5),
    rupert.Passage("octahedron", 0.0, 0.0, 0.0, 0.0, 0.0, 0.5, 0.5),
    rupert.Passage("octahedron", 45.0, math.acos(1 / math.sqrt(3)) / rupert.RAD, 45.0, 54.0, 0.0),
    rupert.Passage("dodecahedron", 123.0, 77.0, 10.0, 140.0, 33.0),
    rupert.Passage("icosahedron", 300.0, 20.0, 45.0, 90.0, 200.0, 0.1, 0.2),
    rupert.Passage("tetrahedron", -360.0, 360.0, 360.0, -360.0, 360.0, -0.5, 0.5),
)
#: The views asked for their frames: straight down, the diagonal, aslant, past a turn.
RUPERT_FRAMES = ((0.0, 0.0), (45.0, 54.7356103172453), (17.0, 63.0), (-200.0, 300.0))


def _rupert_cases(out: dict[str, Any]) -> None:
    r = rupert
    names = ("RAD", "DEG", "PHI", "SOLIDS", "PASSES", "MOST_SHIFT", "GRID", "TIE", "PUBLISHED")
    out["rupert"] = {
        "constants": {name: getattr(r, name) for name in names},
        "solids": [
            {
                "solid": s,
                "vertices": r.vertices(s),
                "faces": r.faces(s),
                "edges": r.edges(s),
                "edge_length": r.edge_length(s),
            }
            for s in r.SOLIDS
        ],
        "frames": [[th, ph, r.frame(th, ph)] for th, ph in RUPERT_FRAMES],
        "passages": [
            {
                "passage": asdict(p),
                "figures": asdict(r.figures(p)),
                "scene": asdict(r.scene(p)),
                "rotation": r.rotation(p),
            }
            for p in RUPERT_PASSAGES
        ],
        "presets": {
            "wallis": asdict(r.wallis()),
            "nieuwland": asdict(r.nieuwland()),
            "published": [asdict(r.published(s)) for s in r.SOLIDS],
        },
        "map": r.cube_map(7),
    }


#: Bubbles in thick oil: the page's two; rigid; equal; a smaller second; a
#: second too late to catch before the surface; two released together; the
#: thickest oil on the page with its smallest and largest bubbles; the page's
#: thinnest oil with them close behind each other; the engine's extremes, a
#: thin oil with large bubbles (Re past one) and the thickest with the smallest,
#: the second leaving last of all. Each at moments before, at and after its
#: second's start, its catch and its end; the sheet's density on both sides of
#: its steps.
BUBBLES_SETS = (
    slow_bubbles.Bubbles(),
    slow_bubbles.Bubbles(surface="rigid"),
    slow_bubbles.Bubbles(second_m=0.004),
    slow_bubbles.Bubbles(second_m=0.002),
    slow_bubbles.Bubbles(delay_s=60.0),
    slow_bubbles.Bubbles(delay_s=0.0),
    slow_bubbles.Bubbles(viscosity_mm2_s=100_000.0, first_m=0.001, second_m=0.006, delay_s=600.0),
    slow_bubbles.Bubbles(first_m=0.006, second_m=0.001, delay_s=0.5, surface="rigid"),
    slow_bubbles.Bubbles(viscosity_mm2_s=100.0, first_m=0.002, second_m=0.01, delay_s=1.0),
    slow_bubbles.Bubbles(viscosity_mm2_s=1_000_000.0, first_m=0.0002, second_m=0.01, delay_s=600.0, surface="rigid"),
    slow_bubbles.Bubbles(viscosity_mm2_s=4321.0, first_m=0.0031, second_m=0.0047, delay_s=23.4),
)
BUBBLES_VISCOSITIES = (100.0, 199.9, 200.0, 1000.0, 4999.0, 5000.0, 29_999.0, 30_000.0, 100_000.0, 1e6)
BUBBLES_SIZES = ((100.0, 0.0002), (100.0, 0.01), (1000.0, 0.004), (1000.0, 0.006), (54_321.0, 0.0033), (1e6, 0.01))


def _bubbles_moments(b: Any) -> list[Any]:
    """The bubbles' heights at moments that cross every branch of ``moment``."""
    s = slow_bubbles
    f = s.figures(b)
    times = [0.0, b.delay_s / 2, b.delay_s, b.delay_s + 0.25, f.first_top_s / 2, f.end_s * 0.999, f.end_s + 1]
    if f.catch_s is not None:
        times += [max(0.0, f.catch_s - 0.5), f.catch_s, f.catch_s + 0.5]
    return [[t, asdict(s.moment(b, t))] for t in sorted(times)]


def _bubbles_cases(out: dict[str, Any]) -> None:
    s = slow_bubbles
    names = ("G", "AIR_K", "AIR_PA", "GAS_J_MOL_K", "AIR_KG_MOL", "AIR_KG_M3", "AIR_PA_S", "GRADES", "WATER_KG_M3")
    names += ("SURFACE_N_M", "ADDED", "COLUMN_M", "VISCOSITY_MM2_S", "DIAMETER_M", "DELAY_S", "SURFACES")
    out["bubbles"] = {
        "constants": {name: getattr(s, name) for name in names},
        "densities": [[v, s.density_kg_m3(v)] for v in BUBBLES_VISCOSITIES],
        "sizes": [
            {
                "viscosity_mm2_s": v,
                "d_m": d,
                "surface": surface,
                "speed_m_s": s.speed_m_s(v, d, surface),
                "drag_n_s_m": s.drag_n_s_m(v, d, surface),
                "relaxation_s": s.relaxation_s(v, d, surface),
            }
            for v, d in BUBBLES_SIZES
            for surface in s.SURFACES
        ],
        "inertia": [[v, d, s.inertia_speed_m_s(v, d)] for v, d in BUBBLES_SIZES],
        "sets": [
            {"bubbles": asdict(b), "figures": asdict(s.figures(b)), "moments": _bubbles_moments(b)}
            for b in BUBBLES_SETS
        ],
    }


#: The heat pad with the click: the page's; wrapped in wool; out of boiling
#: water (no crystals); clicked at 40 °C; the coldest start and air; the
#: engine's other ends (a small pad just under the melting point in the warmest
#: air, thickly wrapped; a large one exactly at it); a start colder than the
#: air; an odd one. Each at moments before, at and after its plateau's end,
#: warm's end and the settling; the heat in a kilogram across both phases.
HEATPACK_SETS = (
    heat_pack.Pad(),
    heat_pack.Pad(wrap_mm=5.0),
    heat_pack.Pad(start_c=100.0),
    heat_pack.Pad(start_c=40.0),
    heat_pack.Pad(start_c=-15.0, air_c=-15.0),
    heat_pack.Pad(mass_kg=0.02, start_c=57.9, air_c=35.0, wrap_mm=20.0),
    heat_pack.Pad(mass_kg=1.0, start_c=58.0),
    heat_pack.Pad(start_c=10.0, air_c=30.0),
    heat_pack.Pad(mass_kg=0.37, start_c=73.2, air_c=-3.5, wrap_mm=2.7),
)
HEATPACK_HEATS = ((-15.0, 0.0), (20.0, 0.0), (58.0, 0.0), (58.0, 0.4), (58.0, 1.0), (100.0, 0.0), (20.0, 1.0))
HEATPACK_HEATS += ((-15.0, 1.0), (37.5, 0.25))


def _heatpack_moments(pad: Any) -> list[Any]:
    """The pad at moments that cross every branch of ``moment``."""
    h = heat_pack
    f = h.figures(pad)
    times = [0.0, f.plateau_s / 2, f.plateau_s * 0.999, f.plateau_s, f.plateau_s + f.tau_s, f.warm_s]
    times += [f.settled_s, 2 * f.settled_s]
    return [[t, asdict(h.moment(pad, t))] for t in sorted(times)]


def _heatpack_cases(out: dict[str, Any]) -> None:
    h = heat_pack
    names = ("MELT_C", "LATENT_J_KG", "LIQUID_J_KG_K", "SOLID_J_KG_K", "AREA_M2", "AIR_W_M2_K", "WOOL_W_M_K")
    names += ("BOIL_C", "WARM_C", "SETTLED_K", "MASS_KG", "START_C", "AIR_C", "WRAP_MM")
    out["heatpack"] = {
        "constants": {name: getattr(h, name) for name in names},
        "heats": [[t, s, h.enthalpy_j_kg(t, s)] for t, s in HEATPACK_HEATS],
        "sets": [
            {"pad": asdict(p), "figures": asdict(h.figures(p)), "moments": _heatpack_moments(p)} for p in HEATPACK_SETS
        ],
    }


#: The jump in the sink: the page's; with its wall; each other liquid; the
#: least jet falling nowhere; a wall deep enough to drown the jet; one too
#: shallow to stop the film, with a ring and without; a ring beyond the sink's
#: edge; an odd one; the most of everything at an open edge; the thickest
#: liquid at the least flow behind the deepest wall (no ring, no Fr = 1).
JUMP_SETS = (
    hydraulic_jump.Sink(),
    hydraulic_jump.Sink(edge="wall"),
    hydraulic_jump.Sink(liquid="soapy"),
    hydraulic_jump.Sink(liquid="glycol", flow_l_min=1.5, nozzle_m=0.003),
    hydraulic_jump.Sink(liquid="glycerine", flow_l_min=6.0, fall_m=0.4, edge="wall", depth_m=0.003),
    hydraulic_jump.Sink(flow_l_min=0.5, nozzle_m=0.001, fall_m=0.0),
    hydraulic_jump.Sink(flow_l_min=0.5, nozzle_m=0.002, fall_m=0.05, edge="wall", depth_m=0.02),
    hydraulic_jump.Sink(flow_l_min=6.0, nozzle_m=0.002, fall_m=0.05, edge="wall", depth_m=0.001),
    hydraulic_jump.Sink(flow_l_min=10.0, nozzle_m=0.008, fall_m=0.5, liquid="glycerine", edge="wall", depth_m=0.0005),
    hydraulic_jump.Sink(flow_l_min=8.0, nozzle_m=0.001, fall_m=0.0, edge="wall", depth_m=0.002),
    hydraulic_jump.Sink(
        flow_l_min=4.321, nozzle_m=0.00345, fall_m=0.123, liquid="glycol", edge="wall", depth_m=0.00789
    ),
    hydraulic_jump.Sink(flow_l_min=10.0, nozzle_m=0.008, fall_m=0.5),
    hydraulic_jump.Sink(flow_l_min=0.5, nozzle_m=0.008, fall_m=0.0, liquid="glycerine", edge="wall", depth_m=0.05),
)


def _jump_set(s: Any) -> dict[str, Any]:
    """A sink's figures (its jet among them), and its film, push and travel
    time at radii either side of ``r₀`` (never on it: a hair decides the
    branch there) and of the ring."""
    m = hydraulic_jump
    f = m.figures(s)
    a, r0 = f.jet_m, f.boundary_m
    ring = f.radius_m
    film_at = [a, (a + r0) / 2, r0 * 0.9999, r0 * 1.0001, 2 * r0, m.SINK_M] + ([ring] if ring else [])
    pushed = [a, ring or 0.05, m.SINK_M]
    travel_at = [a, 0.01, m.SINK_M] + ([(a + ring) / 2, ring * 0.999, ring * 1.001] if ring else [])
    return {
        "sink": asdict(s),
        "figures": asdict(f),
        "film": [[r, asdict(m.film(s, r))] for r in sorted(film_at)],
        "push": [[r, m.push_m3_s2(s, r, True), m.push_m3_s2(s, r, False)] for r in pushed],
        "travel": [[r, m.travel_s(s, r)] for r in sorted(travel_at)],
    }


def _jump_cases(out: dict[str, Any]) -> None:
    m = hydraulic_jump
    names = ("G", "C", "FLUX_SHARE", "MOMENTUM_SHARE", "BOUNDARY_K", "LENGTH_K", "BHAGAT_K", "BHAGAT_FLOW_K")
    names += ("LIQUIDS", "EDGES", "OUTCOMES", "SINK_M", "FLOW_L_MIN", "NOZZLE_M", "FALL_M", "DEPTH_M")
    names += ("SEARCH_M", "SEARCH_STEPS", "HALVINGS")
    out["jump"] = {
        "constants": {name: getattr(m, name) for name in names},
        "sets": [_jump_set(s) for s in JUMP_SETS],
    }


#: One wire, two shapes: the page's; every pair of the four outlines at 30 cm;
#: the narrowest against the widest, the eye points nearest and farthest; and an
#: odd one. Each seen from the front and the back eye, a hair beside the front
#: one, from the side, from behind and above, from below, and round once.
CYLINDER_WIRES = (
    two_views.Wire(),
    *(
        two_views.Wire(front=f, back=b)
        for f in two_views.SHAPES
        for b in two_views.SHAPES
        if (f, b) != ("square", "circle")
    ),
    two_views.Wire(front="star", back="square", front_m=0.05, back_m=0.40, eye_m=0.4),
    two_views.Wire(front="triangle", back="circle", front_m=0.40, back_m=0.05, eye_m=4.0),
    two_views.Wire(front="circle", back="star", front_m=0.123, back_m=0.271, eye_m=1.7),
)
CYLINDER_VIEWS = ((0.0, 0.0), (0.5, 0.0), (90.0, 0.0), (180.0, 0.0), (-135.0, 30.0), (45.0, -60.0), (360.0, 60.0))
#: The wire's points kept: the start, a side's middle, 30°, a corner, odd ones, the top, the back's middle, the last.
CYLINDER_POINTS = (0, 45, 60, 90, 137, 180, 359, 540, 719)
CYLINDER_ANGLES = (0.0, 0.3, math.pi / 4, math.pi / 2, 2.0, math.pi, 4.5, 2 * math.pi, -0.7, 7.0)


def _cylinder_wire(w: Any) -> dict[str, Any]:
    t = two_views
    points = t.wire(w)
    views = []
    for around, up in CYLINDER_VIEWS:
        picture = t.picture(w, around, up)
        views.append(
            {
                "around_deg": around,
                "up_deg": up,
                "eye": t.eye(w, around, up),
                "view": asdict(t.view(w, around, up)),
                "picture": [[k, picture[k]] for k in CYLINDER_POINTS],
            }
        )
    return {
        "wire": asdict(w),
        "figures": asdict(t.figures(w)),
        "points": [[k, points[k]] for k in CYLINDER_POINTS],
        "views": views,
    }


def _cylinder_cases(out: dict[str, Any]) -> None:
    t = two_views
    names = ("SHAPES", "STAR_INNER", "STEPS", "LOOKS_M", "WINDOW_STEP_DEG", "WINDOW_HALVINGS", "WIDTH_M", "EYE_M")
    names += ("MOST_UP_DEG", "START_AROUND_DEG", "START_UP_DEG")
    out["cylinder"] = {
        "constants": {name: getattr(t, name) for name in names},
        "outlines": [
            {
                "shape": shape,
                "width_m": width,
                "corners": t.corners(shape, width),
                "perimeter_m": t.perimeter_m(shape, width),
                "radii": [[phi, t.outline_m(shape, width, phi)] for phi in CYLINDER_ANGLES],
            }
            for shape in t.SHAPES
            for width in (0.05, 0.3, 0.4)
        ],
        "wires": [_cylinder_wire(w) for w in CYLINDER_WIRES],
    }


#: The rings under the lens: the page's; one colour; daylight; water; Young's
#: oil on flint and on crown; from below, with and without the oil; the flat,
#: and red light on a hollow under a level flat; a hollow under the lens;
#: daylight from below through water onto flint; the engine's extremes both
#: ways; and Newton's glass in Young's yellow. Each with its figures, the gap at
#: points on and off the hollow and the flat's edge, the light at gaps from the
#: contact to far out, the share at two wavelengths, the fringes' contrast at
#: path differences past the sodium lamp's second wash-out, and its dark rings.
RINGS_SETS = (
    newton_rings.Rings(),
    newton_rings.Rings(light="mono"),
    newton_rings.Rings(light="white"),
    newton_rings.Rings(gap="water"),
    newton_rings.Rings(gap="oil", plate="flint"),
    newton_rings.Rings(gap="oil"),
    newton_rings.Rings(seen="below"),
    newton_rings.Rings(gap="oil", plate="flint", seen="below"),
    newton_rings.Rings(glass="flat"),
    newton_rings.Rings(light="mono", mono_nm=700.0, glass="flat", wedge_um_cm=0.0, hollow_um=1.05),
    newton_rings.Rings(hollow_um=0.6, field_mm=4.0),
    newton_rings.Rings(light="white", seen="below", gap="water", plate="flint", radius_m=0.5),
    newton_rings.Rings(light="mono", mono_nm=380.0, radius_m=0.1, field_mm=50.0, gap="water"),
    newton_rings.Rings(light="mono", mono_nm=780.0, glass="flat", wedge_um_cm=100.0, hollow_um=10.0, field_mm=0.1),
    newton_rings.Rings(light="mono", mono_nm=0.0000227 * 0.0254e9, radius_m=91 * 0.0254, field_mm=4.0),
    newton_rings.Rings(light="white", glass="flat", wedge_um_cm=0.37, hollow_um=0.33, field_mm=25.0),
)
RINGS_POINTS = ((0.0, 0.0), (1e-3, 0.0), (0.002, 0.0), (0.0025, -7e-4), (-0.003, 0.002), (0.0, 0.004))
RINGS_POINTS += ((-0.019, 0.0), (-0.025, 0.01), (0.04, -0.03))
RINGS_GAPS = (0.0, 5e-8, 1.47e-7, 2.9e-7, 1e-6, 4.5e-6, 2.5e-5, 1.454e-4, 4e-4)
RINGS_PATHS = (0.0, 2.8e-7, 1e-6, 2.78e-6, 9e-6, 1e-4, 2.9084e-4, 5.8e-4, 1e-3)
RINGS_SPANS = ((0.0, 4.5e-6), (1e-6, 3e-5))


def _rings_set(r: Any) -> dict[str, Any]:
    s = newton_rings
    dark = r.light != "white"
    return {
        "rings": asdict(r),
        "figures": asdict(s.figures(r)),
        "amplitudes": s.amplitudes(r),
        "extremes": s.extremes(r),
        "centre_dark": s.centre_dark(r),
        "span_m": s.span_m(r),
        "mean_nm": s.mean_nm(r),
        "lines": s.lines(r),
        "gaps": [[x, y, s.gap_m(r, x, y)] for x, y in RINGS_POINTS],
        "colours": [[t, s.colour(r, t)] for t in RINGS_GAPS],
        "shares": [[t, nm, s.share(r, t, nm)] for t in RINGS_GAPS for nm in (450.0, 589.0)],
        "visibility": [[p, s.visibility(r, p)] for p in RINGS_PATHS],
        "dark_gaps": [[m, s.dark_gap_m(r, m)] for m in (1, 2, 10)] if dark else [],
        "between": [[lo, hi, s.dark_rings_between(r, lo, hi)] for lo, hi in RINGS_SPANS] if dark else [],
    }


def _rings_cases(out: dict[str, Any]) -> None:
    s = newton_rings
    names = ("D2_NM", "D1_NM", "D2_WEIGHT", "D1_WEIGHT", "HENE_NM", "DAYLIGHT_K", "INDEX", "LENS_GLASS")
    names += ("FLAT_EDGE_M", "HOLLOW_AT_M", "HOLLOW_WIDTH_M", "TENTH", "LIGHTS", "GLASSES", "GAPS", "PLATES", "SIDES")
    out["rings"] = {
        "constants": {name: getattr(s, name) for name in names},
        "beat_rings": s.beat_rings(),
        "washout_path_m": s.washout_path_m(),
        "line_colours": [[nm, s.line_colour(nm)] for nm in (400.0, 476.3, 532.0, 589.2935, 632.8, 700.0)],
        "reflectance": [[r1, r2, p, s.reflectance(r1, r2, p)] for r1, r2, p in ((0.2, -0.2, 0.0), (0.05, 0.3, 2.0))],
        "sets": [_rings_set(r) for r in RINGS_SETS],
    }


#: The magnet that turns light: the page's start, switched off; water at 10 A in
#: white light, reversed 5° short of dark, in sodium yellow, there and back; the
#: heavy glass and the flint glass at odd currents, lengths and angles, the flint
#: in violet with the analyser below naught; the garnet's 2 cm rod, a long rod at
#: the engine's most current there and back (many turns), a millimetre of it in
#: the deepest red; a millimetre of water at 100 A in the deepest violet.
FARADAY_SETUPS = (
    faraday_rotation.Setup(),
    faraday_rotation.Setup(current_a=10.0),
    faraday_rotation.Setup(current_a=-10.0, analyser_deg=85.0),
    faraday_rotation.Setup(current_a=10.0, light="line", nm=589.0),
    faraday_rotation.Setup(current_a=10.0, passes=2),
    faraday_rotation.Setup(sample="heavy", current_a=7.3, analyser_deg=133.0),
    faraday_rotation.Setup(sample="flint", length_m=0.11, current_a=-4.2, analyser_deg=-30.0, light="line", nm=412.0),
    faraday_rotation.Setup(sample="garnet", length_m=0.02, current_a=10.0),
    faraday_rotation.Setup(sample="garnet", length_m=0.30, current_a=100.0, analyser_deg=360.0, passes=2),
    faraday_rotation.Setup(
        sample="garnet", length_m=0.001, current_a=-0.5, analyser_deg=-360.0, light="line", nm=780.0
    ),
    faraday_rotation.Setup(length_m=0.001, current_a=100.0, analyser_deg=0.0, light="line", nm=380.0),
)
#: The analyser angles the page's chart sweeps, both ends and odd ones between.
FARADAY_ANGLES = (0.0, 30.0, 45.0, 85.0, 90.0, 98.2, 137.5, 180.0)
#: Wavelengths across the colour table's range, nm, and places on the coil's axis, m.
FARADAY_NM = (380.0, 412.0, 450.0, 550.0, 589.0, 633.0, 643.3, 700.0, 780.0)
FARADAY_Z = (-1.0, -0.15, -0.1, 0.0, 0.0371, 0.15, 0.3, 5.0)


def _faraday_set(s: Any, setup: Any) -> dict[str, Any]:
    """One setup: its figures, its spectrum, its turn at each colour and its
    brightness at each of the chart's angles."""
    return {
        "setup": asdict(setup),
        "figures": asdict(s.figures(setup)),
        "spectrum": s.spectrum(setup),
        "rotations": [[nm, s.rotation_rad(setup, nm)] for nm in FARADAY_NM],
        "brightness": [[a, s.brightness(s.Setup(**{**asdict(setup), "analyser_deg": a}))] for a in FARADAY_ANGLES],
    }


def _faraday_cases(out: dict[str, Any]) -> None:
    s = faraday_rotation
    names = ("MU0", "COIL_TURNS", "COIL_LENGTH_M", "COIL_RADIUS_M", "MOST_CURRENT_A", "WATER_RAD_A", "WATER_NM")
    names += ("WATER_POWER", "GLASS_RATIOS", "GARNET_F", "GARNET_G", "GARNET_NM", "SAMPLES", "LIGHTS", "LOWEST_NM")
    names += ("HIGHEST_NM", "LAMP_K", "BLUE_NM", "GREEN_NM", "RED_NM", "START_CURRENT_A", "START_ON")
    out["faraday"] = {
        "constants": {name: getattr(s, name) for name in names},
        "verdets": [[sample, nm, s.verdet_rad_t_m(sample, nm)] for sample in s.SAMPLES for nm in FARADAY_NM],
        "fields": [[i, z, s.axis_field_t(i, z)] for i in (10.0, -3.3) for z in FARADAY_Z],
        "paths": [[i, a, b, s.field_path_t_m(i, a, b)] for i in (10.0, -3.3) for a, b in ((-0.15, 0.0), (-1.0, 5.0))],
        "round_trips": [[f, n, s.round_trip_rad(f, n)] for f, n in ((0.1, 0.0), (0.0, 0.3), (-0.2, 0.5))],
        "lines": [[nm, s.line_rgb(nm)] for nm in FARADAY_NM],
        "lengths": [
            [sample, nm, b, t, s.length_for_m(sample, nm, b, t)]
            for sample, nm, b, t in (("garnet", 633.0, 1.0, 0.7853981633974483), ("water", 412.0, 0.05, 1.0))
        ],
        "sets": [_faraday_set(s, setup) for setup in FARADAY_SETUPS],
    }


#: Throwing through prism goggles: the page's; plain glasses; Fernández-Ruiz and
#: Díaz's weakest at 1 m; Spang et al.'s ~16° at 2 m; the strongest page goggles
#: at the farthest page ring; the engine's extremes both ways; an odd pair.
GOGGLES_SETS = (
    prism_goggles.Goggles(),
    prism_goggles.Goggles(dioptres=0.0),
    prism_goggles.Goggles(dioptres=10.0, distance_m=1.0),
    prism_goggles.Goggles(dioptres=100 * math.tan(math.radians(16.0))),
    prism_goggles.Goggles(dioptres=40.0, distance_m=5.0),
    prism_goggles.Goggles(dioptres=100.0, distance_m=10.0),
    prism_goggles.Goggles(dioptres=1.0, distance_m=0.5),
    prism_goggles.Goggles(dioptres=23.7, distance_m=3.3),
)
#: The throws: the page's start, thirty with the goggles and twenty without,
#: with the page's seed, the first and the last seed, and without the scatter;
#: off first, then on and off by turns; and none at all.
GOGGLES_START = (True,) * 30 + (False,) * 20
GOGGLES_RUNS = (
    (GOGGLES_START, prism_goggles.START_SEED),
    (GOGGLES_START, 0),
    (GOGGLES_START, None),
    ((False,) * 3 + (True,) * 8 + (False,) * 4 + (True,) * 2 + (False,) * 6, 4_294_967_295),
    ((), 7),
)
#: The throws kept of each run: the first ones, the turns of the goggles, the last.
GOGGLES_KEPT = (0, 1, 2, 3, 9, 10, 12, 14, 16, 22, 29, 30, 31, 49)
GOGGLES_ANGLES = (-89.0, -45.0, -2.2, 0.0, 0.8, 16.0, 16.69924423399362, 60.0)


def _goggles_run(s: Any, g: Any, worn: tuple[bool, ...], seed: int | None) -> dict[str, Any]:
    run = s.throws(g, worn, seed)
    kept = [k for k in GOGGLES_KEPT if k < len(run.throws)]
    return {
        "worn": list(worn),
        "seed": seed,
        "throws": [[k, asdict(run.throws[k])] for k in kept],
        "correction_deg": run.correction_deg,
    }


def _goggles_cases(out: dict[str, Any]) -> None:
    s = prism_goggles
    names = ("LEARN", "KEEP", "SCATTER_DEG", "RING_M", "BALL_M", "INDEX", "MOST_DIOPTRES", "NEAREST_M")
    names += ("FARTHEST_M", "MOST_THROWS", "START_WORN", "START_SEED")
    out["goggles"] = {
        "constants": {name: getattr(s, name) for name in names},
        "clear_m": s.clear_m(),
        "ratio": s.ratio(),
        "halving": s.halving(),
        "deviations": [[p, s.deviation_deg(p), s.apex_deg(p)] for p in (0.0, 1.0, 10.0, 28.67, 30.0, 100.0)],
        "asides": [[a, d, s.aside_m(a, d)] for a in GOGGLES_ANGLES for d in (0.5, 2.0, 10.0)],
        "settled": [[a, s.settled_deg(a)] for a in GOGGLES_ANGLES],
        "expected": [
            [a, c, n, s.expected_deg(a, c, n)]
            for a, c in ((16.0, 0.0), (0.0, 14.5), (21.8, -3.0), (-5.0, 7.7))
            for n in (0, 1, 5, 13, 1000)
        ],
        "sets": [
            {
                "goggles": asdict(g),
                "figures": asdict(s.figures(g)),
                "runs": [_goggles_run(s, g, w, seed) for w, seed in (GOGGLES_RUNS if i == 0 else GOGGLES_RUNS[:3:2])],
            }
            for i, g in enumerate(GOGGLES_SETS)
        ],
    }


#: When does the spark jump?: the page's start; air at its least voltage, just
#: left of the wall and inside the 1 kV glow; a supply under the least voltage;
#: helium in a long gap with a willing cathode; argon in a millimetre with a
#: reluctant one; the engine's extremes in carbon dioxide, hydrogen and nitrogen;
#: and an odd one. The laws for every gas at five γ, the voltage either side of
#: the wall, at the least and across nine decades, the windows of six supplies,
#: the fitted ranges' edges and the pump from five starts.
SPARK_TUBES = (
    paschen.Tube(),
    paschen.Tube(pressure_pa=paschen.least_pd("air", 0.01) / 0.01),
    paschen.Tube(pressure_pa=40.0),
    paschen.Tube(pressure_pa=1200.0),
    paschen.Tube(pressure_pa=500.0, supply_v=250.0),
    paschen.Tube(gas="helium", gap_m=0.05, pressure_pa=30.0, gamma=0.1, supply_v=200.0),
    paschen.Tube(gas="argon", gap_m=0.001, pressure_pa=2000.0, gamma=0.001, supply_v=5000.0),
    paschen.Tube(gas="co2", gap_m=0.1, pressure_pa=1e6, supply_v=1e7),
    paschen.Tube(gas="hydrogen", gap_m=1e-5, pressure_pa=0.01, gamma=1e-6, supply_v=1.0),
    paschen.Tube(gas="nitrogen", gap_m=1.0, pressure_pa=0.1, gamma=1.0, supply_v=1e7),
    paschen.Tube(gap_m=0.0234, pressure_pa=321.0, gamma=0.0042, supply_v=777.0),
)
SPARK_GAMMAS = (1e-6, 0.001, 0.01, 0.1, 1.0)
SPARK_PDS = (0.3, 1.0, 3.0, 10.0, 100.0, 1e3, 1e4, 1e5, 1e6)
SPARK_SUPPLIES = (1.0, 100.0, 300.0, 1000.0, 3e4, 1e7)


def _spark_laws(s: Any, gas: str, gamma: float) -> dict[str, Any]:
    """One gas at one γ: the law's landmarks and its voltage around and across them."""
    wall, least = s.wall_pd(gas, gamma), s.least_pd(gas, gamma)
    pds = (wall * 0.999, wall * 1.001, least, *SPARK_PDS)
    return {
        "gas": gas,
        "gamma": gamma,
        "needed": s.needed(gamma),
        "least_pd": least,
        "least_v": s.least_v(gas, gamma),
        "wall_pd": wall,
        "breakdowns": [[pd, s.breakdown_v(gas, gamma, pd)] for pd in pds],
        "windows": [[v, s.window_pd(gas, gamma, v)] for v in SPARK_SUPPLIES],
    }


def _spark_cases(out: dict[str, Any]) -> None:
    s = paschen
    names = ("ATM_PA", "TORR_PA", "STATVOLT_V", "AIR_FIELD_V_M", "PASCHEN_1889", "PUMP_S", "ULTIMATE_PA")
    names += ("GAP_M", "PRESSURE_PA", "GAMMA", "SUPPLY_V", "HALVINGS")
    out["spark"] = {
        "constants": {"GASES": {k: asdict(g) for k, g in s.GASES.items()}} | {n: getattr(s, n) for n in names},
        "measured": [[gas, s.measured_least_pd(gas)] for gas in s.GASES],
        "laws": [_spark_laws(s, gas, gamma) for gas in s.GASES for gamma in SPARK_GAMMAS],
        "ionizations": [
            [gas, pd, v, s.ionizations(gas, pd, v)] for gas in s.GASES for pd in SPARK_PDS for v in (1e3, 1e5)
        ],
        "fitted": [
            [gas, ep, s.fitted(gas, ep)]
            for gas, g in s.GASES.items()
            for low, high in [(g.fit_low_v_per_pa_m, g.fit_high_v_per_pa_m)]
            for ep in (0.999 * low, low, high, 1 + high)
        ],
        "pumped": [
            [p, t, s.pumped_pa(p, t)] for p in (0.01, 0.1, 1.0, 101_325.0, 1e6) for t in (0.0, 0.5, 2.0, 13.8, 60.0)
        ],
        "paschen_1889": s.paschen_1889(),
        "sets": [{"tube": asdict(t), "figures": asdict(s.figures(t))} for t in SPARK_TUBES],
    }


#: The pendulum pumped by its rope: the page's rope with friction and without;
#: the reverse rhythm from 60°; halfway between at −45° with a tenth pulled; the
#: shortest rope pulled a quarter, late, until it goes slack; the Botafumeiro's;
#: at rest; let go at 90° and never pulled; the longest rope pulled a quarter
#: before the bottom; an odd one. Each run 12 s with the automatic hand, the
#: page's rope with the hand idle too; the reader's own jumps at the bottom, at a
#: turning point and at rest; steps shorter than one, with and without the hand;
#: the timing's gain and its first-order rule on two ropes at seven timings.
PUMPING_ROPES = (
    pumped_pendulum.Rope(),
    pumped_pendulum.Rope(friction=False),
    pumped_pendulum.Rope(start_deg=60.0, timing_deg=90.0),
    pumped_pendulum.Rope(pull=0.1, friction=False, timing_deg=-45.0),
    pumped_pendulum.Rope(length_m=0.5, pull=0.25, start_deg=30.0, timing_deg=30.0),
    pumped_pendulum.Rope(length_m=20.6, pull=2.9 / 20.6, start_deg=13.0, friction=False),
    pumped_pendulum.Rope(start_deg=0.0),
    pumped_pendulum.Rope(pull=0.0, start_deg=90.0, friction=False),
    pumped_pendulum.Rope(length_m=25.0, pull=0.25, start_deg=45.0, timing_deg=-90.0),
    pumped_pendulum.Rope(length_m=3.7, pull=0.13, start_deg=21.0, timing_deg=-10.0),
)
PUMPING_RUN_S = 12.0
PUMPING_TIMINGS = (-90.0, -45.0, -10.0, 0.0, 30.0, 45.0, 90.0)


def _pumping_cases(out: dict[str, Any]) -> None:
    p = pumped_pendulum
    names = ("STEP_S", "QUALITY", "HALVINGS", "SAMPLES_PER_S", "MOST_S", "LEAST_LENGTH_M", "MOST_LENGTH_M")
    names += ("MOST_PULL", "MOST_START_DEG", "SMALL_DEG", "START_HAND")
    page = p.Rope()
    states = (
        p.State(t_s=1.0, theta_rad=0.0, omega_rad_s=0.4, short=False, work_j_kg=0.5),
        p.State(t_s=2.0, theta_rad=0.3, omega_rad_s=0.0, short=True, work_j_kg=1.0),
        p.start(p.Rope(start_deg=0.0)),
    )
    near = p.State(t_s=0.7, theta_rad=0.0004, omega_rad_s=-0.38, short=False)
    out["pumping"] = {
        "constants": {name: getattr(p, name) for name in names},
        "threshold": p.threshold_pull(),
        "sets": [
            {"rope": asdict(r), "figures": asdict(p.figures(r)), "run": thin(asdict(p.run(r, PUMPING_RUN_S)))}
            for r in PUMPING_ROPES
        ],
        "idle": thin(asdict(p.run(page, PUMPING_RUN_S, auto=False))),
        "jumps": [
            {
                "state": asdict(s),
                "pulled": asdict(p.pull_in(page, s)),
                "let_out": asdict(p.let_out(page, s)),
                "tension": p.tension(page, s),
                "energy_j_kg": p.energy_j_kg(page, s),
            }
            for s in states
        ],
        "steps": [
            [h, auto, [asdict(x) if isinstance(x, p.State) else x for x in p.advance(page, near, h, auto)]]
            for h in (0.0007, p.STEP_S)
            for auto in (True, False)
        ],
        "gains": [
            [asdict(r), d, p.gain_at(r, d), p.gain_rule(r, d)]
            for r in (page, p.Rope(length_m=5.0, pull=0.2))
            for d in PUMPING_TIMINGS
        ],
    }


#: The ball in the loop: the page's (it falls); the block through; a hollow ball
#: falling lower; one rolling back; the least start exactly; a right-angled vee;
#: the UCSB demonstration's ball at its mark; the engine's extremes, the largest
#: hollow ball on the widest rails landing past the foot and the smallest loop
#: with the smallest ball; the loop's middle exactly; just above the ramp's bend;
#: and an odd one. Each with its figures, its run and moments before, at and
#: after its leave and end, its pushes round the circle and its track.
LOOP_SETS = (
    loop_the_loop.Loop(),
    loop_the_loop.Loop(body="block"),
    loop_the_loop.Loop(body="hollow", start_m=0.30),
    loop_the_loop.Loop(start_m=0.10),
    loop_the_loop.Loop(start_m=0.378),
    loop_the_loop.Loop(gap_m=0.02 / math.sqrt(2), start_m=0.5),
    loop_the_loop.Loop(loop_m=0.187, ball_m=0.05, gap_m=2 * math.sqrt(0.025**2 - 0.022**2), start_m=0.505),
    loop_the_loop.Loop(loop_m=1.0, ball_m=0.4, gap_m=0.36, body="hollow", start_m=2.0),
    loop_the_loop.Loop(loop_m=0.05, ball_m=0.005, body="block", start_m=0.12),
    loop_the_loop.Loop(start_m=0.14),
    loop_the_loop.Loop(body="block", start_m=0.0138),
    loop_the_loop.Loop(loop_m=0.2345, ball_m=0.0321, gap_m=0.0123, body="hollow", start_m=0.4321),
)
LOOP_SHARES = (0.0, 0.3, 1 / math.sqrt(2), 0.8, 0.9)
LOOP_ANGLES = (0.0, 45.0, 90.0, 135.0, 180.0, 225.0, 270.0, 359.0)


def _loop_set(k: Any) -> dict[str, Any]:
    m = loop_the_loop
    course = m.run(k)
    track = m.pieces(k)
    leave = course.leave_s if course.leave_s is not None else course.end_s
    times = [0.0, leave / 3, leave * 0.999, leave, (leave + course.end_s) / 2, course.end_s, course.end_s + 1]
    ends = [p.from_m + p.length_m for p in track]
    places = [-0.01, *(p.from_m + p.length_m / 2 for p in track), *ends, ends[-1] + 0.05]
    return {
        "loop": asdict(k),
        "figures": asdict(m.figures(k)),
        "run": thin(asdict(course)),
        "moments": [[t, asdict(m.moment(k, course, t))] for t in times],
        "pushes": [[phi, m.normal_g(k, phi)] for phi in LOOP_ANGLES],
        "pieces": [asdict(p) for p in track],
        "points": [[s, list(m.point(track, s))] for s in places],
        "bend_top_m": m.bend_top_m(k),
    }


def _loop_cases(out: dict[str, Any]) -> None:
    m = loop_the_loop
    names = ("BODIES", "INERTIA", "RAMP_DEG", "BEND", "ENTRY", "EXIT", "STEP_S", "HALVINGS", "MOST_S")
    names += ("MOST_BALL", "MOST_GAP", "MOST_START_M")
    out["loop"] = {
        "constants": {name: getattr(m, name) for name in names},
        "ratios": [[body, share, m.least_ratio(body, share)] for body in m.BODIES for share in LOOP_SHARES],
        "sets": [_loop_set(k) for k in LOOP_SETS],
    }


#: The racket that turns over: the page's throw; the racket about its handle and
#: through its face; the phone end over end, and flat with the least wobble; the
#: book thrown nearly perfectly; a long thin box spun flat that turns over; the
#: slowest throw of a nearly square board, whose figures' runs take longer steps;
#: the fastest box with the largest wobble, its face turned past a half turn; an
#: odd one. Each with its moments, start, figures, linear rate and elliptic
#: solution, its states at moments before and after its flips with the energy
#: then, and the angular momentum's own path; the cuboid, the rotation, paths
#: through other directions and the ideal flip of every body.
RACKET_THROWS = (
    racket_flip.Throw(),
    racket_flip.Throw(axis=1),
    racket_flip.Throw(axis=3),
    racket_flip.Throw(shape="phone"),
    racket_flip.Throw(shape="phone", axis=3, wobble_deg=1e-4),
    racket_flip.Throw(shape="book", wobble_deg=1e-4),
    racket_flip.Throw(shape="box", length_m=0.5, width_m=0.011, thickness_m=0.01, axis=3, wobble_deg=25.0),
    racket_flip.Throw(shape="box", length_m=0.5, width_m=0.49, thickness_m=0.01, spin_hz=0.1, wobble_deg=1e-4),
    racket_flip.Throw(shape="box", spin_hz=10.0, wobble_deg=30.0),
    racket_flip.Throw(shape="box", length_m=0.137, width_m=0.083, thickness_m=0.029, spin_hz=3.3, wobble_deg=0.77),
)
RACKET_MOMENTS_S = (0.0, 0.0167, 0.3, 0.385, 1.0, 2.5)
RACKET_PATHS = ((0.3, 1.0, 0.0), (0.0, 1.0, 0.3), (1.0, 0.0, 0.2), (-1.0, 0.2, 0.0), (0.1, 0.2, -1.0))
RACKET_TURNS = (
    ((1.0, 0.0, 0.0, 0.0), (0.3, -0.2, 0.9)),
    ((0.5, 0.5, 0.5, 0.5), (1.0, 0.0, 0.0)),
    ((0.9, -0.1, 0.3, 0.2), (0.2, 0.7, -0.4)),
)


def _racket_set(throw: Any) -> dict[str, Any]:
    k = racket_flip
    m, first = k.moments(throw), k.start(throw)
    state, states = first, []
    for t in RACKET_MOMENTS_S:
        state = k.advance_to(throw, state, t)
        states.append([t, asdict(state), k.energy_drift(throw, state)])
    found = k.elliptic(m, first.w)
    return {
        "throw": asdict(throw),
        "moments": list(m),
        "start": asdict(first),
        "figures": asdict(k.figures(throw)),
        "linear": k.linear_rate(throw),
        "elliptic": None if found is None else list(found),
        "states": states,
        "path": [list(p) for p in k.polhode(m, tuple(m[i] * first.w[i] for i in range(3)), 24)],
    }


def _racket_cases(out: dict[str, Any]) -> None:
    k = racket_flip
    names = ("SHAPES", "RACKET_KG_M2", "PHONE_KG", "PHONE_M", "BOOK_M", "BOX_KG", "STEP_S", "MOST_STEPS", "MOST_S")
    names += ("LEAST_SIDE_M", "MOST_SIDE_M", "LEAST_SPIN_HZ", "MOST_SPIN_HZ", "LEAST_WOBBLE_DEG", "MOST_WOBBLE_DEG")
    names += ("HALVINGS",)
    page = k.moments(k.Throw())
    out["racket"] = {
        "constants": {name: getattr(k, name) for name in names},
        "cuboids": [
            [mass, list(sides), list(k.cuboid(mass, sides))]
            for mass, sides in ((0.202, k.PHONE_M), (2.5, (0.3, 0.2, 0.1)))
        ],
        "turns": [[list(q), list(v), list(k.rotate(q, v))] for q, v in RACKET_TURNS],
        "paths": [[list(towards), [list(p) for p in k.polhode(page, towards, 12)]] for towards in RACKET_PATHS],
        "ideal": [[s, k.ideal_deg(k.moments(k.Throw(shape=s)))] for s in k.SHAPES],
        "sets": [_racket_set(t) for t in RACKET_THROWS],
    }


#: The top that stands on its head, each with the seconds it runs: the page's
#: (Cohen's), over; Ueda et al.'s of their Fig. 3, over, and spun at 30 rad/s,
#: up; their Group III top, part way; a top of Ueda's Group I; Rauch-Wojciechowski
#: and Rutstam's toy with Coulomb's friction, lifted; a stiff one on a half step,
#: part way; the engine's least, unspun, and its most, on a step a twelfth as
#: long; an odd one. Then tops on the kinds' very edges, their figures only.
TIPPE_TOPS = (
    (tippe_top.Top(), 12.0),
    (tippe_top.Top(radius_m=0.015, offset=0.1, friction=0.1), 6.0),
    (tippe_top.Top(radius_m=0.015, offset=0.1, friction=0.1, spin_rad_s=30.0), 6.0),
    (tippe_top.Top(radius_m=0.015, offset=0.15, axial=0.32, ratio=1.25, friction=0.1), 6.0),
    (tippe_top.Top(radius_m=0.015, offset=0.1, ratio=0.85, friction=0.1), 3.0),
    (tippe_top.Top(radius_m=0.02, mass_kg=0.02, offset=0.3, ratio=131 / 140, spin_rad_s=155.0), 3.0),
    (tippe_top.Top(offset=0.4, ratio=0.7, friction=0.6, spin_rad_s=80.0), 4.0),
    (
        tippe_top.Top(
            radius_m=0.005,
            mass_kg=0.001,
            offset=0.01,
            axial=1.0,
            ratio=2.0,
            friction=0.01,
            spin_rad_s=0.0,
            tilt_rad=1.0,
        ),
        2.0,
    ),
    (
        tippe_top.Top(
            radius_m=0.1, mass_kg=1.0, offset=0.5, axial=0.1, ratio=0.5, friction=1.0, spin_rad_s=500.0, tilt_rad=0.001
        ),
        0.5,
    ),
    (
        tippe_top.Top(
            radius_m=0.031,
            mass_kg=0.042,
            offset=0.23,
            axial=0.37,
            ratio=1.13,
            friction=0.17,
            spin_rad_s=97.3,
            tilt_rad=0.23,
        ),
        4.0,
    ),
)
TIPPE_EDGES = (
    tippe_top.Top(offset=0.2, ratio=0.8),
    tippe_top.Top(offset=0.2, ratio=1.2),
    tippe_top.Top(offset=0.5, ratio=0.5),
)
#: The cases' samples, s: few enough for a fixture, the step's states between them all compared.
TIPPE_EVERY_S = 0.25


def _tippe_set(top: Any, duration_s: float) -> dict[str, Any]:
    k = tippe_top
    r = k.run(top, duration_s, TIPPE_EVERY_S)
    return {
        "top": asdict(top),
        "step_s": k.step_s(top),
        "figures": asdict(k.figures(top)),
        "run": thin(asdict(r)),
        "outcome": k.outcome(r),
        "duration_s": duration_s,
    }


def _tippe_cases(out: dict[str, Any]) -> None:
    k = tippe_top
    names = ("SOFT_M_S", "STEP_S", "STIFF", "RUN_S", "SAMPLE_S", "MOST_S", "OVER_DEG", "UP_DEG")
    out["tippe"] = {
        "constants": {name: getattr(k, name) for name in names},
        "every_s": TIPPE_EVERY_S,
        "sets": [_tippe_set(top, d) for top, d in TIPPE_TOPS],
        "edges": [{"top": asdict(top), "figures": asdict(k.figures(top))} for top in TIPPE_EDGES],
    }


#: Two blocks count π: the page's; equal blocks and three times the mass (a
#: whole π/θ, the tie); 10⁴; 10⁶ pushed fast; an odd ratio pushed slowly; the
#: page with a little loss and with 37 hits; just above the threshold, and at
#: and below it (the hits never end); 10⁴ pinched at the fastest push; the
#: largest ratio's 314,159 hits; equal blocks with the most loss at the least
#: push; and the largest ratio just above its threshold, past the most hits.
#: Each with its figures and its run.
BLOCKS_SETS = (
    pi_blocks.Blocks(),
    pi_blocks.Blocks(ratio=1.0),
    pi_blocks.Blocks(ratio=3.0),
    pi_blocks.Blocks(ratio=1e4),
    pi_blocks.Blocks(ratio=1e6, speed_m_s=2.0),
    pi_blocks.Blocks(ratio=12_345.678, speed_m_s=0.123),
    pi_blocks.Blocks(restitution=0.95),
    pi_blocks.Blocks(restitution=0.9),
    pi_blocks.Blocks(restitution=0.8191),
    pi_blocks.Blocks(restitution=0.8),
    pi_blocks.Blocks(ratio=1e4, speed_m_s=10.0, restitution=0.97),
    pi_blocks.Blocks(ratio=1e10),
    pi_blocks.Blocks(ratio=1.0, speed_m_s=0.01, restitution=0.5),
    pi_blocks.Blocks(ratio=1e10, restitution=pi_blocks.collapse_restitution(1e10) * (1 + 1e-7)),
)
#: The ratios whose angle, formula count and threshold are compared; the laps' (ratio, e).
BLOCKS_RATIOS = (1.0, 2.0, 3.0, 9.0, 100.0, 1234.5, 1e4, 1e6, 1e8, 1e10)
BLOCKS_LAPS = ((100.0, 1.0), (100.0, 0.9), (100.0, 0.8), (1e4, 0.99), (1e10, 0.99999), (9.0, 0.5))
#: The exact counts compared: every N to 25, then every fifth to the most.
BLOCKS_DIGITS = (*range(26), *range(30, pi_blocks.MOST_DIGITS + 1, 5))


def _blocks_cases(out: dict[str, Any]) -> None:
    k = pi_blocks
    names = ("LIGHT_AT_M", "GAP_M", "LEAST_RATIO", "MOST_RATIO", "LEAST_SPEED_M_S", "MOST_SPEED_M_S")
    names += ("LEAST_RESTITUTION", "MOST_HITS", "TIE_RAD", "PINCH_M", "MOST_DIGITS")

    def one(b: Any) -> dict[str, Any]:
        course = k.run(b)
        return {"blocks": asdict(b), "figures": asdict(k.figures(b, course)), "run": thin(asdict(course))}

    out["blocks"] = {
        "constants": {name: getattr(k, name) for name in names},
        "ratios": [
            [r, k.angle_rad(r), k.formula_hits(r), k.collapse_restitution(r), k.collapses(r, 0.9)]
            for r in BLOCKS_RATIOS
        ],
        "laps": [[r, e, k.lap_rad(r, e)] for r, e in BLOCKS_LAPS],
        # As strings: a count of a hundred digits is no double.
        "digits": [[n, str(k.digits_hits(n)), str(k.doubles_hits(n))] for n in BLOCKS_DIGITS],
        "sets": [one(b) for b in BLOCKS_SETS],
    }


#: The rope round the bollard: the page's start, its three turns, a quarter more
#: and less, a hand between holding and catching; Euler's four and a half turns
#: and his half turn hauled and between keeping and hauling; no turn with the
#: hand below, equal and above; the wire, the mooring line, the supercarriers;
#: a turn that needs more than the most turns, a sliver of a turn, the engine's
#: extremes. Each from rest, running out and hauled in, with the tension along it.
CAPSTAN_SETS = (
    capstan.Bollard(),
    capstan.Bollard(turns=3.0),
    capstan.Bollard(turns=3.25),
    capstan.Bollard(turns=2.75),
    capstan.Bollard(turns=3.0, hand_n=240.0),
    capstan.Bollard(turns=4.5, mu_static=1 / 3, mu_kinetic=0.31, load_n=1e6, hand_n=1e6 / 12),
    capstan.Bollard(turns=0.5, mu_static=1 / 3, mu_kinetic=0.31, load_n=1000.0, hand_n=2850.0),
    capstan.Bollard(turns=0.5, mu_static=1 / 3, mu_kinetic=0.31, load_n=1000.0, hand_n=2700.0),
    capstan.Bollard(turns=0.0),
    capstan.Bollard(turns=0.0, hand_n=20_000.0),
    capstan.Bollard(turns=0.0, hand_n=25_000.0),
    capstan.Bollard(turns=3.0, mu_static=0.15, mu_kinetic=0.135, hand_n=1200.0),
    capstan.Bollard(turns=8.0, mu_static=0.1, mu_kinetic=0.093, load_n=980_665.0, hand_n=6500.0),
    capstan.Bollard(turns=5.0, mu_static=0.6, mu_kinetic=0.558, load_n=2 * 97e6 * 9.80665, hand_n=1.3 * 9.80665),
    capstan.Bollard(turns=1.0, mu_static=0.01, mu_kinetic=0.01, load_n=1e10, hand_n=1e-3),
    capstan.Bollard(turns=0.1, load_n=1000.0, hand_n=999.0, radius_m=0.02),
    capstan.Bollard(turns=10.0, mu_static=1.0, mu_kinetic=1.0, load_n=1e10, hand_n=1e-3, radius_m=0.005),
    capstan.Bollard(turns=10.0, mu_static=0.01, mu_kinetic=0.005, load_n=1e-3, hand_n=1e10, radius_m=1.0),
)
#: Pulls and coefficients for the turns it takes: the page's, equal, the hand above, Euler's.
CAPSTAN_TURNS_TO = ((20_000.0, 200.0, 0.25), (20_000.0, 200.0, 0.23), (500.0, 500.0, 0.3), (10.0, 20.0, 0.3))
CAPSTAN_TURNS_TO += ((1e6, 1e6 / 12, 1 / 3), (1e10, 1e-3, 0.01))


def _capstan_cases(out: dict[str, Any]) -> None:
    k = capstan
    names = ("TURN_RAD", "G0", "FIBRE_KINETIC", "WIRE_KINETIC", "MOST_TURNS", "STEP_TURNS", "START_PAIR")

    def along(b: Any, moving: str) -> list[list[float]]:
        phi = k.angle_rad(b)
        return [[phi * i / 8, k.tension_n(b, moving, phi * i / 8)] for i in range(9)]

    def one(b: Any) -> dict[str, Any]:
        shown = {before: k.figures(b, before) for before in k.MOTIONS}
        return {
            "bollard": asdict(b),
            "limits": [k.hold_n(b), k.catch_n(b), k.haul_n(b), k.keep_n(b)],
            "figures": [[before, asdict(f)] for before, f in shown.items()],
            "along": [[before, along(b, f.moving)] for before, f in shown.items()],
        }

    out["capstan"] = {
        "constants": {name: getattr(k, name) for name in names},
        "pairs": {name: list(mu) for name, mu in k.PAIRS.items()},
        "per_turn": [[mu, k.per_turn(mu)] for mu in (0.01, 0.1, 0.15, 0.25, 1 / 3, 0.6, 1.0)],
        "turns_to": [[load, hand, mu, k.turns_to(load, hand, mu)] for load, hand, mu in CAPSTAN_TURNS_TO],
        "sets": [one(b) for b in CAPSTAN_SETS],
    }


#: The plank, flat and on edge: the page's plank in each section and material,
#: without its own weight, the load at a quarter, at either support and near
#: the end of a heavy steel plank (the largest moment beside the load), the
#: page's plank one kilogram past breaking, nothing on it, a span where its own
#: weight breaks it, a deep plank across a short span, the engine's extremes.
GIRDER_PLANKS = (
    *(
        beam_bridge.Plank(section=section, material=material)
        for section in beam_bridge.SECTIONS
        for material in beam_bridge.MATERIALS
    ),
    beam_bridge.Plank(own_weight=False),
    beam_bridge.Plank(at=0.25),
    beam_bridge.Plank(at=0.25, own_weight=False),
    beam_bridge.Plank(at=0.0),
    beam_bridge.Plank(at=1.0, section="edge"),
    beam_bridge.Plank(material="steel", at=0.1, load_kg=5.0),
    beam_bridge.Plank(material="steel", at=0.93, load_kg=2.0, section="tube"),
    beam_bridge.Plank(load_kg=274.0),
    beam_bridge.Plank(load_kg=0.0),
    beam_bridge.Plank(load_kg=0.0, own_weight=False),
    beam_bridge.Plank(span_m=18.0, at=0.9, load_kg=50.0),
    beam_bridge.Plank(span_m=20.0, width_m=0.01, thickness_m=0.001, load_kg=0.0),
    beam_bridge.Plank(span_m=1.0, section="edge", load_kg=200.0),
    beam_bridge.Plank(span_m=5.0, load_kg=200.0, at=0.61),
    beam_bridge.Plank(span_m=0.2, width_m=1.0, thickness_m=0.5, section="ibeam", material="oak", load_kg=10_000.0),
    beam_bridge.Plank(span_m=7.3, width_m=0.137, thickness_m=0.0185, section="tube", load_kg=123.4, at=0.377),
)


def _girder_cases(out: dict[str, Any]) -> None:
    k = beam_bridge
    names = ("G0", "SECTIONS", "SLENDER", "SMALL", "HALVINGS", "MOST_KG")

    def one(p: Any) -> dict[str, Any]:
        xs = [p.span_m * i / 8 for i in range(9)] + [k.place_m(p)]
        return {
            "plank": asdict(p),
            "shape": asdict(k.shape(p)),
            "along": [[x, k.sag_m(p, x), k.slope(p, x), k.moment_nm(p, x)] for x in xs],
            "deepest": list(k.deepest(p)),
            "most_moment": list(k.most_moment(p)),
            "break_n": k.break_n(p),
            "figures": asdict(k.figures(p)),
        }

    out["girder"] = {
        "constants": {name: getattr(k, name) for name in names},
        "materials": {name: list(values) for name, values in k.MATERIALS.items()},
        "planks": [one(p) for p in GIRDER_PLANKS],
    }


#: Thrown or made up?: the longest run's and the switches' chances at no toss,
#: one, two, the page's shortest, Schilling's nine, the page's hundred and two
#: hundred either side, and the engine's longest; a thrown coin, a person, and
#: the shares' ends. The rows measured: none, one toss, runs at the start and
#: further on, Schilling's two, a row all heads, a thousand thrown. Where rows
#: stand, among them one no thrown row outruns. The rows thrown from three
#: seeds, the last wrapping round, and the tallies of several.
RUNS_LENGTHS = (0, 1, 2, 4, 9, 37, 99, 100, 101, 199, 200, 1000)
RUNS_SHARES = (0.25, 0.5, 0.6, 0.75)
RUNS_ROWS = ("", "H", "T", "HT", "HHHTTH", "THHHHHHHHHTT", "TTHHHHTTTTTTH", "H" * 200)
RUNS_STANDINGS = ((0, 0, 0), (1, 1, 0), (9, 4, 3), (100, 4, 48), (100, 8, 51), (100, 100, 0), (100, 1, 99))
RUNS_STANDINGS += ((200, 8, 81), (200, 5, 103))
RUNS_SEEDS = (0, 1990, 2**32 - 1)
RUNS_TALLIES = ((1990, 1000, 100), (1990, 200, 200), (2**32 - 3, 7, 10), (0, 0, 4), (12345, 50, 1000))


def _runs_cases(out: dict[str, Any]) -> None:
    k = coin_runs
    names = ("HEADS", "TAILS", "PAGE_TOSSES", "PEOPLE_SWITCH", "RULE_RUN", "ROWS_A_PRESS", "MOST_ROWS")
    rows = (*RUNS_ROWS, k.SCHILLING_THROWN, k.SCHILLING_MADE_UP, k.throw(7, 1000))
    out["runs"] = {
        "constants": {name: getattr(k, name) for name in names},
        "longest": [
            {
                "n": n,
                "share": a,
                "chances": list(k.longest_chances(n, a)),
                "mean": k.mean_longest(n, a),
                "below": [[x, k.longest_below(n, x, a)] for x in sorted({0, 1, 2, 5, 6, n})],
            }
            for n in RUNS_LENGTHS
            for a in RUNS_SHARES
        ],
        "switches": [
            {"n": n, "share": a, "chances": list(k.switch_chances(n, a))} for n in RUNS_LENGTHS for a in RUNS_SHARES
        ],
        "measures": [{"row": r, "measures": asdict(k.measure(r))} for r in rows],
        "standings": [{"at": list(s), "standing": asdict(k.standing(*s))} for s in RUNS_STANDINGS],
        "throws": [{"seed": s, "n": n, "row": k.throw(s, n)} for s in RUNS_SEEDS for n in (0, 1, 100, 200)],
        "tallies": [{"seed": s, "count": c, "n": n, "tally": asdict(k.tally(s, c, n))} for s, c, n in RUNS_TALLIES],
    }


#: The one comes first most often: the page's start, every list at each place,
#: in other units (a mile's 1.609344, 3.28084 feet a metre, a decade's end),
#: Benford's mean row and three of his groups, the powers and houses at their
#: ends and at the cases' 96 and 1999, sticks of one to ten breaks from three
#: seeds (one at 2³² − 1); numbers whose digits a logarithm would misplace; the
#: stick's exact law at five factors; χ² chances on both sides of the series'
#: switch and far out; the limits at both places and three levels.
BENFORD_SETUPS = (
    benford.Setup(),
    benford.Setup(position=2),
    benford.Setup(factor=1.609344),
    benford.Setup(data="constants"),
    benford.Setup(data="constants", position=2, factor=3.28084),
    benford.Setup(data="benford"),
    benford.Setup(data="benford", group="A"),
    benford.Setup(data="benford", group="J"),
    benford.Setup(data="benford", group="K"),
    benford.Setup(data="powers", powers=1),
    benford.Setup(data="powers"),
    benford.Setup(data="powers", powers=1000, position=2, factor=9.99),
    benford.Setup(data="houses", houses=1),
    benford.Setup(data="houses"),
    benford.Setup(data="houses", houses=1999),
    benford.Setup(data="houses", houses=2000, position=2, factor=7.5),
    benford.Setup(data="stick"),
    benford.Setup(data="stick", breaks=2, seed=0),
    benford.Setup(data="stick", breaks=4, factor=2.0),
    benford.Setup(data="stick", breaks=10, seed=2**32 - 1, position=2),
)
BENFORD_NUMBERS = (1.0, 1000.0, 0.1 + 0.2, 2.0000000000000004, 9.999999999999998, 1e-300, -0.0456, 2.0**1023)
BENFORD_BROKEN = ((1, 1.0, 1), (1, 2.0, 1), (2, 1.0, 1), (2, 1.0, 2), (3, 3.28084, 1), (10, 9.99, 2), (50, 1.0, 1))
BENFORD_CHI2 = ((0.0, 8), (0.5, 8), (4.99, 8), (5.01, 8), (10.33, 8), (16.92, 9), (450.9, 8), (3.0, 1), (40.0, 30))


def _benford_cases(out: dict[str, Any]) -> None:
    k = benford
    names = ("DATA", "GROUPS", "PIECES", "LEVEL")
    out["benford"] = {
        "constants": {name: getattr(k, name) for name in names},
        "laws": {"first": list(k.law(1)), "second": list(k.law(2))},
        "lists": {
            "countries": list(benford_lists.COUNTRIES),
            "constants": list(benford_lists.CONSTANTS),
            "table": {g: [list(p), c] for g, (p, c) in benford_lists.BENFORD_TABLE.items()},
            "average": [list(benford_lists.BENFORD_AVERAGE[0]), benford_lists.BENFORD_AVERAGE[1]],
        },
        "numbers": [[x, k.significand(x), k.digit(x, 1), k.digit(x, 2)] for x in BENFORD_NUMBERS],
        "tallies": [{"setup": asdict(s), "tally": asdict(k.tally(s))} for s in BENFORD_SETUPS],
        "pieces": [
            {"seed": s, "breaks": b, "pieces": list(k.pieces(s, b, 12))} for s in (0, 1881, 2**32 - 1) for b in (1, 3)
        ],
        "broken": [[b, c, p, list(k.broken_law(b, c, p))] for b, c, p in BENFORD_BROKEN],
        "p_values": [[x, f, k.p_value(x, f)] for x, f in BENFORD_CHI2],
        "limits": [[f, level, k.limit(f, level)] for f in (8, 9) for level in (0.01, 0.05, 0.1)],
    }


def _second_series(out: dict[str, Any]) -> None:
    """The exhibits built from 2026-11-14 on, each its own writer."""
    _pendulum_cases(out)
    _cone_cases(out)
    _parabola_cases(out)
    _coupled_cases(out)
    _peg_cases(out)
    _maxwell_cases(out)
    _chaos_cases(out)
    _waterwheel_cases(out)
    _foucault_cases(out)
    _coriolis_cases(out)
    _cradle_cases(out)
    _well_cases(out)
    _resonance_cases(out)
    _gyroscope_cases(out)
    _arch_cases(out)
    _levitation_cases(out)
    _circuit_cases(out)
    _plates_cases(out)
    _vessel_cases(out)
    _leidenfrost_cases(out)
    _bounce_cases(out)
    _overhang_cases(out)
    _galton_cases(out)
    _needle_cases(out)
    _brownian_cases(out)
    _decay_cases(out)
    _dice_cases(out)
    _snake_cases(out)
    _film_cases(out)
    _diver_cases(out)
    _ship_cases(out)
    _colour_cases(out)
    _rainbow_cases(out)
    _sky_cases(out)
    _slits_cases(out)
    _polarizer_cases(out)
    _contact_cases(out)
    _coffee_cases(out)
    _jet_cases(out)
    _beats_cases(out)
    _doppler_cases(out)
    _buckling_cases(out)
    _cage_cases(out)
    _stirling_cases(out)
    _strobe_cases(out)
    _pulfrich_cases(out)
    _moire_cases(out)
    _unstir_cases(out)
    _convection_cases(out)
    _wheels_cases(out)
    _rollers_cases(out)
    _slot_cases(out)
    _mirage_cases(out)
    _caustic_cases(out)
    _kaleidoscope_cases(out)
    _kelvin_cases(out)
    _chladni_cases(out)
    _string_cases(out)
    _rubens_cases(out)
    _glass_cases(out)
    _whisper_cases(out)
    _shepard_cases(out)
    _rijke_cases(out)
    _slinky_cases(out)
    _orbit_cases(out)
    _reaction_cases(out)
    _ring_cases(out)
    _beam_cases(out)
    _inductor_cases(out)
    _lasso_cases(out)
    _rocket_cases(out)
    _oloid_cases(out)
    _bell_cases(out)
    _window_cases(out)
    _spring_cases(out)
    _kapitza_cases(out)
    _metronomes_cases(out)
    _disk_cases(out)
    _siren_cases(out)
    _theremin_cases(out)
    _mozart_cases(out)
    _swivel_cases(out)
    _pi_cases(out)
    _dance_cases(out)
    _mill_cases(out)
    _leonardo_cases(out)
    _pluck_cases(out)
    _trapezoid_cases(out)
    _room_cases(out)
    _pipes_cases(out)
    _forks_cases(out)
    _moon_cases(out)
    _thermal_cases(out)
    _bicycle_cases(out)
    _doors_cases(out)
    _album_cases(out)
    _egg_cases(out)
    _forest_cases(out)
    _wander_cases(out)
    _blindspot_cases(out)
    _guess_cases(out)
    _ice_cases(out)
    _hose_cases(out)
    _ferrofluid_cases(out)
    _mask_cases(out)
    _billiards_cases(out)
    _ramp_cases(out)
    _front_cases(out)
    _launcher_cases(out)
    _compass_cases(out)
    _tiles_cases(out)
    _chill_cases(out)
    _shadows_cases(out)
    _drum_cases(out)
    _cartpole_cases(out)
    _teacup_cases(out)
    _rattleback_cases(out)
    _cloud_cases(out)
    _couette_cases(out)
    _penrose_cases(out)
    _graphite_cases(out)
    _terrella_cases(out)
    _sundial_cases(out)
    _hermann_cases(out)
    _echo_cases(out)
    _ink_cases(out)
    _superconductor_cases(out)
    _bird_cases(out)
    _coins_cases(out)
    _sinking_cases(out)
    _depth_cases(out)
    _tornado_cases(out)
    _birthday_cases(out)
    _vowels_cases(out)
    _tuningfork_cases(out)
    _xylophone_cases(out)
    _caesar_cases(out)
    _vortex_cases(out)
    _magdeburg_cases(out)
    _tablecloth_cases(out)
    _pedal_cases(out)
    _pupil_cases(out)
    _hotspot_cases(out)
    _solar_cases(out)
    _conics_cases(out)
    _triangles_cases(out)
    _hover_cases(out)
    _chain_cases(out)
    _wire_cases(out)
    _whirl_cases(out)
    _feel_cases(out)
    _stack_cases(out)
    _shares_cases(out)
    _drain_cases(out)
    _arcs_cases(out)
    _piston_cases(out)
    _ballistic_cases(out)
    _dilemma_cases(out)
    _bucket_cases(out)
    _bottles_cases(out)
    _rupert_cases(out)
    _bubbles_cases(out)
    _jump_cases(out)
    _faraday_cases(out)
    _cylinder_cases(out)
    _rings_cases(out)
    _goggles_cases(out)
    _spark_cases(out)
    _pumping_cases(out)
    _loop_cases(out)
    _racket_cases(out)
    _tippe_cases(out)
    _blocks_cases(out)
    _capstan_cases(out)
    _girder_cases(out)
    _parrondo_cases(out)
    _runs_cases(out)
    _bimetal_cases(out)
    _heatpack_cases(out)
    _vacuum_cases(out)
    _acoustic_cases(out)
    _catseye_cases(out)
    _stairs_cases(out)
    _secretary_cases(out)
    _table_cases(out)
    _benford_cases(out)
    _spar_cases(out)
    _curie_cases(out)
    _escapement_cases(out)
    _stone_cases(out)
    _ram_cases(out)
    _bone_cases(out)
    _tensegrity_cases(out)
    _photometer_cases(out)
    _homopolar_cases(out)
    _bungee_cases(out)
    _clutch_cases(out)
    _scale_cases(out)
    _cat_cases(out)
    _tension_cases(out)
    _cloak_cases(out)
    _rubber_cases(out)
    _predator_cases(out)
    _epidemic_cases(out)
    _compost_cases(out)
    _heart_cases(out)
    _nerve_cases(out)
    _ants_cases(out)
    _scaling_cases(out)
    _zebra_cases(out)
    _greenhouse_cases(out)
    _tides_cases(out)
    _phases_cases(out)
    _seasons_cases(out)
    _quake_cases(out)
    _mountain_cases(out)
    _sorting_cases(out)
    _hanoi_cases(out)
    _conway_cases(out)
    _lights_cases(out)
    _hamming_cases(out)
    _entropy_cases(out)
    _keys_cases(out)
    _parallax_cases(out)
    _tsunami_cases(out)
    _glacier_cases(out)
    _iceberg_cases(out)
    _carbon_cases(out)
    _surfer_cases(out)
    _sunflower_cases(out)
    _salesman_cases(out)
    _perceptron_cases(out)
    _eratosthenes_cases(out)
    _yeast_cases(out)
    _drift_cases(out)
    _oxygen_cases(out)
    _dose_cases(out)
    _adder_cases(out)
    _turing_cases(out)
    _enzyme_cases(out)
    _copies_cases(out)
    _peas_cases(out)
    _moth_cases(out)
    _raindrop_cases(out)
    _geyser_cases(out)
    _cellar_cases(out)
    _avalanche_cases(out)
    _lows_cases(out)
    _thunder_cases(out)
    _core_cases(out)
    _fourcolours_cases(out)
    _primes_cases(out)
    _queue_cases(out)
    _jam_cases(out)
    _queens_cases(out)
    _halving_cases(out)
    _bridges_cases(out)
    _barcode_cases(out)
    _babble_cases(out)
    _pixels_cases(out)
    _flock_cases(out)
    _waggle_cases(out)
    _tree_cases(out)
    _bat_cases(out)
    _sleep_cases(out)
    _transit_cases(out)
    _eye_cases(out)
    _hawaii_cases(out)
    _retrograde_cases(out)
    _hubble_cases(out)
    _matching_cases(out)
    _seats_cases(out)
    _titration_cases(out)
    _soap_cases(out)
    _reactor_cases(out)
    _molecules_cases(out)
    _isomers_cases(out)
    _orbitals_cases(out)
    _periodic_cases(out)
    _camera_cases(out)
    _truss_cases(out)
    _lock_cases(out)
    _microwave_cases(out)
    _sodium_cases(out)
    _lung_cases(out)
    _mri_cases(out)
    _gears_cases(out)
    _damper_cases(out)
    _differential_cases(out)
    _planetary_cases(out)
    _buffer_cases(out)
    _press_cases(out)
    _silence_cases(out)
    _pulleys_cases(out)
    _gomboc_cases(out)
    _eclipse_cases(out)
    _touch_cases(out)
    _resistance_cases(out)
    _washboard_cases(out)
    _breath_cases(out)
    _ozone_cases(out)
    _binding_cases(out)
    _iontrap_cases(out)
    _polymer_cases(out)
    _shielding_cases(out)
    _still_cases(out)
    _radon_cases(out)
    _osmosis_cases(out)
    _soda_cases(out)
    _limescale_cases(out)
    _oilfilm_cases(out)
    _glow_cases(out)
    _saltice_cases(out)
    _candle_cases(out)
    _chromatography_cases(out)
    _spin_cases(out)
    _tunnel_cases(out)
    _electrons_cases(out)
    _bragg_cases(out)
    _entangled_cases(out)
    _voltaic_cases(out)
    _rust_cases(out)
    _electrolysis_cases(out)
    _balmer_cases(out)
    _photoeffect_cases(out)
    _quantumdot_cases(out)
    _ammonia_cases(out)
    _packing_cases(out)
    _laser_cases(out)
    _photonkey_cases(out)
    _glowstick_cases(out)
    _sugarlight_cases(out)
    _goldfoil_cases(out)
    _atomclock_cases(out)
    _sandpile_cases(out)
    _wing_cases(out)


#: Who sorts faster?: the page's twenty cards from 1945, sorted and reversed;
#: one card, two the wrong way round, sixteen (the merge table's), seven from
#: the seed naught, 37 from 7, a hundred from the last seed and the dearest deck,
#: two hundred reversed. Each with its cards and figures, and up to twenty cards
#: every method's steps, written as one line each ("c0-1 s0-1 m5-2 …").
#: "Many cards" at fourteen numbers, from one to a billion across the sums'
#: hand-over, at the page's speed, and five more at the speeds' ends and by hand.
SORTING_DECKS = (
    sorting.Deck(),
    sorting.Deck(order="sorted"),
    sorting.Deck(order="reversed"),
    sorting.Deck(cards=1),
    sorting.Deck(cards=2, order="reversed"),
    sorting.Deck(cards=16),
    sorting.Deck(cards=7, seed=0),
    sorting.Deck(cards=37, seed=7),
    sorting.Deck(cards=100, seed=2**32 - 1),
    sorting.Deck(cards=200, order="reversed"),
)
SORTING_NUMBERS = (1, 2, 3, 7, 16, 20, 100, 999, 1000, 1001, 5000, 10**6, 123_456_789, 10**9)
SORTING_SPEEDS = ((20, 1.0), (1000, 0.1), (10**6, 1.0), (10**9, 1e10), (7, 0.1))


def _sorting_cases(out: dict[str, Any]) -> None:
    s = sorting
    names = ("METHODS", "ORDERS", "MOST_CARDS", "MOST_MANY", "SUMMED", "EULER_GAMMA", "TINY", "EXHIBIT_CARDS")
    names += ("EXHIBIT_ORDER", "EXHIBIT_SEED", "START_MANY", "START_SPEED", "HAND_SPEED", "SLOWEST", "FASTEST")

    def line(steps: Any) -> str:
        return " ".join(f"{kind[0]}{i}-{j}" for kind, i, j in steps)

    def one(deck: Any) -> dict[str, Any]:
        cards = s.deal(deck)
        steps = {m: line(s.events(m, cards)) for m in s.METHODS} if deck.cards <= 20 else None
        return {"deck": asdict(deck), "cards": list(cards), "figures": asdict(s.figures(deck)), "steps": steps}

    many = [(n, s.START_SPEED) for n in SORTING_NUMBERS] + list(SORTING_SPEEDS)
    out["sorting"] = {
        "constants": {name: getattr(s, name) for name in names},
        "decks": [one(d) for d in SORTING_DECKS],
        "many": [asdict(s.many(n, v)) for n, v in many],
    }


#: All the lights on: rings of 3, 4, 6, 7, 9 and 30 lamps and grids of 2 × 2,
#: 4 × 4, 5 × 5 and 9 × 9, each with every key's reach, its elimination (the rows
#: of E and R written out up to 25 lamps) and what every key pressed once does;
#: starts from four seeds, all on and all off and, on 5 × 5, Anderson and Feil's
#: f and g, each with its figures and fewest keys to both goals and the lamps
#: after each of those keys in turn; one lamp alone on every board, every lamp
#: of the ring of seven.
LIGHTS_BOARDS = (
    lights_out.Board(size=3),
    lights_out.Board(size=4),
    lights_out.Board(size=6),
    lights_out.Board(),
    lights_out.Board(size=9),
    lights_out.Board(size=30),
    lights_out.Board(shape="grid", size=2),
    lights_out.Board(shape="grid", size=4),
    lights_out.Board(shape="grid", size=5),
    lights_out.Board(shape="grid", size=9),
)
LIGHTS_SEEDS = (0, 5, 1945, 2**32 - 1)
LIGHTS_AF = ("0100000100010100110110000", "1001000100011010100010000")


def _lights_board(board: Any) -> dict[str, Any]:
    lo = lights_out
    n = lo.lamps(board)
    red = lo.reduce(board)
    starts = [lo.deal(board, s) for s in LIGHTS_SEEDS] + [(1,) * n, (0,) * n]
    if board == lo.Board(shape="grid", size=5):
        starts += [tuple(int(ch) for ch in p) for p in LIGHTS_AF]

    def walked(start: tuple[int, ...], keys: tuple[int, ...] | None) -> list[list[int]]:
        out, lamps = [], start
        for key in [k for k, v in enumerate(keys or ()) if v]:
            lamps = lo.press(board, lamps, key)
            out.append(list(lamps))
        return out

    def one(start: tuple[int, ...]) -> dict[str, Any]:
        solved = {g: lo.solve(board, start, g) for g in lo.GOALS}
        return {
            "lamps": list(start),
            "figures": {g: asdict(lo.figures(board, start, g)) for g in lo.GOALS},
            "solve": {g: None if k is None else list(k) for g, k in solved.items()},
            "walk": {g: walked(start, k) for g, k in solved.items()},
        }

    reduction = asdict(red) if n <= 25 else {"rank": red.rank, "pivots": red.pivots, "quiet": red.quiet}
    return {
        "board": asdict(board),
        "lamps": n,
        "reach": [list(lo.reach(board, k)) for k in range(n)],
        "reduction": reduction,
        "everything": list(lo.switched(board, (1,) * n)),
        "seeds": [[s, list(lo.deal(board, s))] for s in LIGHTS_SEEDS],
        "starts": [one(s) for s in starts],
        "alone": [0, lo.alone(board, 0)],
    }


def _lights_cases(out: dict[str, Any]) -> None:
    lo = lights_out
    names = ("SHAPES", "GOALS", "RING_FEWEST", "RING_MOST", "GRID_FEWEST", "GRID_MOST")
    names += ("EXHIBIT_SHAPE", "EXHIBIT_SIZE", "EXHIBIT_GOAL", "EXHIBIT_SEED")
    seven = lo.Board()
    out["lights"] = {
        "constants": {name: getattr(lo, name) for name in names},
        "boards": [_lights_board(b) for b in LIGHTS_BOARDS],
        "seven_alone": [[lamp, list(lo.alone(seven, lamp) or ())] for lamp in range(lo.lamps(seven))],
        "seven_switched": [list(lo.switched(seven, lo.alone(seven, lamp) or ())) for lamp in range(7)],
    }


#: The tower of Hanoi: every count from one disc to sixty-four (its moves, the
#: smallest disc's and its positions written out, exact); every move and every
#: position of the shortest way for one to five discs, and twelve steps of eight
#: and ten; the Gray code and the moving disc up to 63; every position of three
#: discs and eight of five and ten with the moves left to each peg, the best
#: moves and the figures; every move between three pegs from four positions;
#: the spans at their edges and the marks.
HANOI_STEPS = (0, 1, 2, 3, 100, 216, 255, 511, 512, 700, 1022, 1023)
HANOI_POSITIONS = (
    (2, 1, 0, 0, 1),
    (0, 0, 0, 0, 1),
    (1, 1, 1, 1, 1),
    (1, 0, 0, 0, 0),
    (0,) * 10,
    (2, 0, 1, 2, 1, 0, 2, 1, 0, 1),
    (1,) * 10,
    (2,) + (0,) * 9,
)
HANOI_YEAR_S = tower_hanoi.YEAR_S
HANOI_TIMES = (0.0, 0.5, 1.0, 59.0, 60.0, 3599.0, 3600.0, 86_399.0, 86_400.0, HANOI_YEAR_S, 1e9 * HANOI_YEAR_S, 2.0**64)


def _hanoi_cases(out: dict[str, Any]) -> None:
    t = tower_hanoi
    names = ("PEGS", "START_PEG", "LUCAS_DISCS", "LEGEND_DISCS", "MOST_DISCS", "MOST_PLAYED", "YEAR_S", "UNIVERSE_A")
    names += ("SPANS", "MARKS")

    def counted(n: int) -> dict[str, Any]:
        c = t.count(n)
        return {**asdict(c), "moves": str(c.moves), "smallest": str(c.smallest), "positions": str(c.positions)}

    def way(n: int) -> dict[str, Any]:
        return {
            "discs": n,
            "moves": [asdict(t.move_of(n, m)) for m in range(1, 2**n)],
            "pegs": [list(t.pegs_after(n, m)) for m in range(2**n)],
            "smallest": [str(t.moves_of_disc(n, k)) for k in range(1, n + 1)],
        }

    def place(pegs: tuple[int, ...]) -> list[Any]:
        best = [t.best_move(pegs, g) for g in range(3)]
        return [
            list(pegs),
            [t.moves_left(pegs, g) for g in range(3)],
            [None if b is None else asdict(b) for b in best],
            [t.top_of(pegs, p) for p in range(3)],
            asdict(t.figures(pegs)),
        ]

    def moving(pegs: tuple[int, ...], s: int, g: int) -> list[Any]:
        why = t.refusal(pegs, s, g)
        return [list(pegs), s, g, why, None if why else list(t.moved(pegs, s, g))]

    steps = [[n, m, list(t.pegs_after(n, m))] for n in (8, 10) for m in HANOI_STEPS if m <= 2**n - 1]
    three = [(a, b, c) for a in range(3) for b in range(3) for c in range(3)]
    moves = ((0, 0, 0), (2, 1, 0), (1, 0, 2), (2, 2, 2))
    out["hanoi"] = {
        "constants": {name: getattr(t, name) for name in names},
        "start": asdict(t.Tower()),
        "counts": [counted(n) for n in range(1, t.MOST_DISCS + 1)],
        "ways": [way(n) for n in range(1, 6)],
        "steps": [[n, m, pegs, None if m == 0 else asdict(t.move_of(n, m))] for n, m, pegs in steps],
        "gray": [[m, t.gray(m), None if m == 0 else t.disc_of_move(m)] for m in range(64)],
        "places": [place(p) for p in three + list(HANOI_POSITIONS)],
        "moving": [moving(p, s, g) for p in moves for s in range(3) for g in range(3)],
        "spans": [[s, asdict(t.span(s))] for s in HANOI_TIMES],
        "marks": [asdict(m) for m in t.marks()],
    }


#: The Game of Life: every pattern on the open plane and the page's start; the
#: glider, the gun and the R-pentomino on the torus; the page's soup, three more
#: on the torus (half full, a twentieth, nine tenths, the last seed) and one on
#: the plane, still changing after 200; the empty field. Each with its first
#: generation, its verdict, every count up to ten past it and the cells then,
#: and the figures at naught, one and the verdict. Four rows as Gardner's
#: patterns (a row of seven: still; of ten: period 15; the T: traffic lights;
#: a block), the shapes, and the trick's two curves, 1200 generations each.
#: Cells are written "x,y x,y …", by x, then y.
CONWAY_SETUPS = (
    game_of_life.Setup(),
    *(game_of_life.Setup(pattern=p) for p in ("glider", "pulsar", "pi", "diehard", "gun")),
    *(game_of_life.Setup(pattern=p, torus=True) for p in ("glider", "gun", "rpentomino")),
    game_of_life.Setup(pattern="soup", torus=True),
    game_of_life.Setup(pattern="soup", torus=True, seed=7, density=0.5),
    game_of_life.Setup(pattern="soup", torus=True, seed=0, density=0.05),
    game_of_life.Setup(pattern="soup", torus=True, seed=2**32 - 1, density=0.9),
    game_of_life.Setup(pattern="soup", seed=3),
    game_of_life.Setup(pattern="empty"),
)
CONWAY_ROWS = (
    tuple((x, 0) for x in range(7)),
    tuple((x, 0) for x in range(10)),
    ((0, 0), (1, 0), (2, 0), (1, 1)),
    ((0, 0), (1, 0), (0, 1), (1, 1)),
)
#: The figures later on, where a verdict comes and goes: the gun on the torus
#: growing, wrecked and changing, then settled; the R-pentomino a generation
#: before it is judged.
CONWAY_LATE = (
    (game_of_life.Setup(pattern="gun", torus=True), (440, 725)),
    (game_of_life.Setup(), (1102, 1222)),
)
#: How far a soup on the open plane is run; how far past its verdict a case is.
CONWAY_OPEN = 200
CONWAY_PAST = 10
CONWAY_TRICK = 1200


def _conway_cases(out: dict[str, Any]) -> None:
    g = game_of_life
    names = ("BIRTH", "SURVIVE", "FIELD_W", "FIELD_H", "SIDE", "PATTERNS", "SHAPES", "PLACES", "START_PATTERN")
    names += ("SOUP_SEED", "SOUP_DENSITY", "LONGEST_PERIOD", "HOLD", "MOST_GENERATIONS", "MOST_CELLS", "REACH")
    names += ("SETTLED_DENSITY",)

    def line(cells: Any) -> str:
        return " ".join(f"{x},{y}" for x, y in sorted(cells))

    def history(cells: Any, torus: bool) -> dict[str, Any]:
        world = g.World(torus=torus)
        # A soup on the open plane is only followed to CONWAY_OPEN: its thousands of cells are dear in Python.
        reach = CONWAY_OPEN if len(cells) > 1000 and not torus else g.MOST_GENERATIONS
        seen = g.fate(cells, world, reach)
        horizon = CONWAY_OPEN if seen is None else seen.seen + CONWAY_PAST
        run = g.run(cells, world, horizon)
        verdict = None if seen is None else asdict(seen)
        return {"verdict": verdict, "horizon": horizon, "counts": list(run.counts), "last": line(run.cells)}

    def one(setup: Any) -> dict[str, Any]:
        first = g.start(setup)
        told = history(first, setup.torus)
        at = sorted({0, 1, told["horizon"] - (0 if told["verdict"] is None else CONWAY_PAST)})
        figures = [asdict(g.figures(setup, n)) for n in at]
        return {"setup": asdict(setup), "start": line(first), **told, "figures": figures}

    def trick(pattern: str) -> list[int]:
        return list(g.run(g.start(g.Setup(pattern=pattern)), g.World(), CONWAY_TRICK).counts)

    out["conway"] = {
        "constants": {name: getattr(g, name) for name in names},
        "shapes": {name: line(g.shape(name)) for name in g.SHAPES},
        "setups": [one(s) for s in CONWAY_SETUPS],
        "rows": [{"start": line(cells), **history(frozenset(cells), False)} for cells in CONWAY_ROWS],
        "late": [[asdict(s), [asdict(g.figures(s, n)) for n in at]] for s, at in CONWAY_LATE],
        "trick": [trick("rpentomino"), trick("gun")],
    }


#: An error that gives itself away: every word of the sixteen messages with and
#: without the eighth bit; every seven- and eight-bit word received; the page's
#: word for four messages with the flips the page reaches (none, one, two,
#: three unseen, all); both tallies; the chances from no noise to a half; the
#: seven languages' sample texts and odd ones (empty, an emoji, control
#: characters, too long, umlauts) over five lines; Mulberry32's draws; the
#: cousins' check digits and the fewest checks.
HAMMING_TEXTS = (
    "Grüezi! Ein Fehler, der sich selbst verrät.",
    "Hello! An error that gives itself away.",
    "¡Hola! Un error que se delata solo.",
    "Bonjour ! Une erreur qui se trahit.",
    "Ciao! Un errore che si tradisce da sé.",
    "Szia! Egy hiba, amely elárulja magát.",
    "你好！会自己暴露的错误。",
    "",
    "😀 ok",
    "a\tb\u0085c\u007f",
    "x" * 60,
    "ÄÖÜ äöü ß € 汉",
)
HAMMING_LINES = ((0.02, 1948), (0.1, 1950), (0.0, 1), (0.5, 2**32 - 1), (0.25, 7))
#: The first texts are the seven languages' samples, sent over the first two lines only
#: (the page's own, and MacKay's noise).
HAMMING_SAMPLES = 7
HAMMING_FLIPS = ((), (1,), (3,), (5,), (7,), (4, 5), (1, 2), (1, 2, 3), (3, 5, 6), (1, 2, 3, 4, 5, 6, 7))
HAMMING_EXTRA_FLIPS = ((8,), (2, 8), (1, 2, 3, 4), (4, 5, 8), (1, 2, 3, 4, 5, 6, 7, 8))
HAMMING_NOISES = (0.0, 0.001, 0.01, 0.02, 0.05, 0.1, 0.25, 0.4, 0.5)
HAMMING_FIGURES = (
    (hamming_code.Line(), ()),
    (hamming_code.Line(message=12, noise=0.1), (5,)),
    (hamming_code.Line(extra=True, noise=0.5, seed=0), (4, 5)),
)


def _hamming_cases(out: dict[str, Any]) -> None:
    h = hamming_code
    names = ("POSITIONS", "MESSAGE_BITS", "CHECKS", "DATA", "EXTRA", "SYMBOLS", "MOST_BYTES", "MOST_NOISE")
    names += ("MACKAY_NOISE", "BROKEN", "CONTROL", "ISBN_EXAMPLE", "ISBN_SWAPPED", "IBAN_EXAMPLE", "IBAN_SWAPPED")

    def bits(word: tuple[int, ...]) -> str:
        return "".join(map(str, word))

    def heard(word: tuple[int, ...]) -> list[Any]:
        r = h.receive(word)
        return [bits(word), bits(r.circles), r.syndrome, r.overall, r.verdict, r.mend, bits(r.corrected), r.message]

    def played(message: int, extra: bool, flips: tuple[int, ...]) -> list[Any]:
        p = h.play(h.Line(message=message, extra=extra), flips)
        return [message, extra, list(flips), bits(p.sent), bits(p.received), p.heard.syndrome, p.wrong_bits, p.outcome]

    every = [tuple((m >> i) & 1 for i in range(n)) for n in (7, 8) for m in range(2**n)]
    plays = [
        played(m, e, f)
        for m in (0, 11, 12, 15)
        for e in (False, True)
        for f in HAMMING_FLIPS + (HAMMING_EXTRA_FLIPS if e else ())
    ]
    out["hamming"] = {
        "constants": {name: getattr(h, name) for name in names},
        "start": asdict(h.Line()),
        "words": [[m, bits(h.encode(m)), bits(h.encode(m, extra=True))] for m in range(h.SYMBOLS)],
        "received": [heard(w) for w in every],
        "plays": plays,
        "tallies": [[asdict(t) for t in h.tally(e)] for e in (False, True)],
        "chances": [[p, e, asdict(h.chances(p, e))] for p in HAMMING_NOISES for e in (False, True)],
        "texts": [
            [t, p, s, asdict(h.send(t, p, s))]
            for i, t in enumerate(HAMMING_TEXTS)
            for p, s in HAMMING_LINES[: 2 if i < HAMMING_SAMPLES else None]
        ],
        "cleaned": [[t, h.clean_text(t)] for t in HAMMING_TEXTS],
        "draws": [[s, i, h.draw(s, i)] for s in (0, 1950, 2**32 - 1) for i in (0, 1, 2, 671, 10**6)],
        "cousins": asdict(h.cousins()),
        "isbns": [[d, list(h.isbn_check(d))] for d in ("978030640615", "978316148410", "000000000000", "999999999999")],
        "ibans": [
            [i, h.iban_remainder(i)] for i in ("GB82WEST12345698765432", "CH9300762011623852957", "gb82west1234")
        ],
        "least_checks": [[m, h.least_checks(m)] for m in range(1, 21)] + [[1000, h.least_checks(1000)]],
        "figures": [[asdict(line), list(f), asdict(h.figures(line, f))] for line, f in HAMMING_FIGURES],
    }


#: How much is in a message: every table's code; the seven languages' sample
#: sentences, Wikipedia's, and odd texts (empty, one character, one again and
#: again, all alike common, an emoji and controls, too long; half a surrogate
#: pair cannot stand in a file) with their figures and their bits; Huffman's
#: steps for weights that tie; the bent coin at the slider's ends, the page's
#: and MacKay's 60 %, every block.
ENTROPY_TEXTS = (
    "Der See lebt: Enten, Nebel, ein Segel, und jede Welle redet leise weiter.",
    "The three geese see the green trees, and the deer sleeps near the lake.",
    "La rana salta a la cama y la araña canta a la mañana.",
    "Le merle se perche et les fées se lèvent en été, près de l’eau.",
    "La nonna canta alla luna e la gatta salta sulla panca.",
    "A macska alszik a padlón, a kutya ugat, a madár dalol.",
    "四是四，十是十，十四是十四，四十是四十。",
    "this is an example of a huffman tree",
    "",
    "e",
    "aaaa",
    "abcdefghijklmnopqrstuvwxyz",
    "😀 ok\ta\u0085😀",
    "Zürich " * 30,
)
#: The first texts are the seven languages' samples.
ENTROPY_SAMPLES = 7
ENTROPY_WEIGHTS = ((1,), (1, 1), (2, 1, 1), (1, 1, 1, 1, 1), (4, 3, 2, 1, 1), (8, 5, 3, 2, 1, 1, 1), (3.5, 2.25, 0.5))
ENTROPY_SHARES = (0.5, 0.6, 0.7, 0.9, 0.99)


def _entropy_cases(out: dict[str, Any]) -> None:
    e = entropy
    names = ("MOST_CHARACTERS", "SOURCES", "LEAST_SHARE", "MOST_SHARE", "MOST_BLOCK", "BROKEN", "CONTEXTS", "GUESSED")

    def text(typed: str) -> dict[str, Any]:
        table = e.tally(typed)
        if not table:
            return {"text": typed, "clean": e.clean_text(typed), "tally": [], "code": None, "figures": None, "bits": ""}
        code = e.code_of(table)
        return {
            "text": typed,
            "clean": e.clean_text(typed),
            "tally": table,
            "code": asdict(code),
            "figures": asdict(e.text_figures(typed, code)),
            "bits": e.encode(typed, code),
        }

    out["entropy"] = {
        "constants": {**{name: getattr(e, name) for name in names}, "TABLES": e.TABLES},
        "start": asdict(e.Choice()),
        "codes": {name: asdict(e.code_of(table)) for name, table in e.TABLES.items()},
        "texts": [text(typed) for typed in ENTROPY_TEXTS],
        "merges": [[list(w), [asdict(m) for m in e.merges_of(w)]] for w in ENTROPY_WEIGHTS],
        "blocks": [[p, n, asdict(e.blocks(p, n))] for p in ENTROPY_SHARES for n in range(1, e.MOST_BLOCK + 1)],
    }


#: A secret agreed in public: the page's exchange, Wikipedia's, the smallest
#: prime at its ends, a base that comes round after three steps and one after two,
#: a secret that calls 1, the largest prime; the powers round the clock for good
#: and weak bases; powers up to a product just below 2⁵³; the shorter way with a
#: leap and without; the contest at five lengths and the seeds' ends.
KEYS_EXCHANGES = (
    key_exchange.Exchange(),
    key_exchange.Exchange(a=4, b=3),
    key_exchange.Exchange(p=5, g=2, a=1, b=4, m=3),
    key_exchange.Exchange(p=7, g=4, a=2, b=5, m=3),
    key_exchange.Exchange(p=31, g=5, a=20, b=13, m=30),
    key_exchange.Exchange(p=23, g=22, a=7, b=8, m=1),
    key_exchange.Exchange(p=29, g=11, a=17, b=28, m=2),
    key_exchange.Exchange(p=101, g=2, a=99, b=64, m=50),
)
#: One contest of every length, so every safe prime is met, and the seeds' ends.
KEYS_DUELS = (*((bits, 1976) for bits in range(5, 27)), (16, 0), (26, 2**32 - 1))


def _keys_cases(out: dict[str, Any]) -> None:
    k = key_exchange
    names = ("LEAST_BITS", "MOST_DUEL_BITS", "MOST_BITS", "TRIES_PER_S", "YEAR_S")
    out["keys"] = {
        "constants": {name: getattr(k, name) for name in names},
        "primes": [n for n in range(k.LEAST_PRIME, k.MOST_PRIME + 1) if k.is_prime(n)],
        "exchanges": [{"exchange": asdict(e), "figures": asdict(k.figures(e))} for e in KEYS_EXCHANGES],
        "cycles": [[p, g, list(k.cycle(p, g))] for p, g in ((23, 5), (23, 2), (31, 5), (101, 2), (5, 4))],
        "duels": [[bits, seed, asdict(k.duel(bits, seed))] for bits, seed in KEYS_DUELS],
        "works": [[bits, asdict(k.work(bits))] for bits in (5, 16, 27, 128, 200, 256)],
    }


#: How big is the earth: Syene and Alexandria in 240 BC; Cleomedes' round numbers
#: in stadia, the sun straight over the southern stick; Lugano and Hamburg at an
#: equinox, and in June from place to place; both sides of the equator; a degree
#: apart and read so badly that no girth is the most; the corners, a low sun and
#: the furthest longitude; the third stick between the two and south of both. The
#: ground between latitudes, and the ball's and the disc's shadows along a meridian.
ERATOSTHENES_TRIALS = (
    eratosthenes.Trial(),
    eratosthenes.Trial(24.0, 31.2, 0.0, 53.55, 24.0, 5.0, "stadia", 185.0),
    eratosthenes.Trial(46.005, 53.55, 1.0475, 24.0889, 0.0, 5.0, "north", 157.0),
    eratosthenes.Trial(46.005, 53.55, 1.0475, 50.0, 23.44, 0.0, "direct", 157.0),
    eratosthenes.Trial(-33.9, 12.3, 20.0, -50.0, -10.0, 12.5, "direct", 150.0),
    eratosthenes.Trial(40.0, 41.0, 0.0, 64.0, 5.0, 20.0, "north", 210.0),
    eratosthenes.Trial(-65.0, 65.0, 60.0, 65.0, -24.0, 50.0, "direct", 210.0),
)
ERATOSTHENES_ARCS = ((0.0, 90.0), (0.0, 1.0), (64.0, 65.0), (53.55, 46.005), (-30.0, 30.0))


def _eratosthenes_cases(out: dict[str, Any]) -> None:
    m = eratosthenes
    lats = (-65.0, 0.0, 23.73, 40.0, 65.0)
    out["eratosthenes"] = {
        "constants": {name: getattr(m, name) for name in ("MOST_LAT_DEG", "LEAST_APART_DEG")},
        "trials": [
            {"trial": asdict(t), "figures": asdict(m.figures(t)), "disc": [[x, m.disc_shadow_m(t, x)] for x in lats]}
            for t in ERATOSTHENES_TRIALS
        ],
        "arcs": [[a, b, m.meridian_m(a, b)] for a, b in ERATOSTHENES_ARCS],
        "shadows": [[z, m.shadow_m(z)] for z in (-60.0, 0.0, 7.2, 45.0, 89.0)],
    }


#: How far is a star: the page's six with each instrument; 61 Cygni begun a quarter
#: of a year late and on a day between; a star over the earth's path, one in its plane
#: on its best day, a third of the way and on the blind one; the bounds' corners. Each
#: with its figures and where it is seen over the year, with its own motion and without.
PARALLAX_TRIALS = (
    *(stellar_parallax.star(name) for name in stellar_parallax.STARS),
    *(stellar_parallax.star("cygni", e) for e in stellar_parallax.INSTRUMENTS.values()),
    stellar_parallax.star("polaris", 0.97),
    replace(stellar_parallax.star("cygni"), first_day=238.0),
    replace(stellar_parallax.star("cygni"), first_day=30.5, parallax_mas=313.6),
    stellar_parallax.Trial(100.0, 200.0, 90.0, 30.0, -40.0, 10.0, 5.0),
    stellar_parallax.Trial(100.0, 0.0, 0.0, 30.0, -40.0, 79.0 + 365.25 / 4, 5.0),
    stellar_parallax.Trial(100.0, 0.0, 0.0, 30.0, -40.0, 100.0, 5.0),
    stellar_parallax.Trial(100.0, 0.0, 0.0, 30.0, -40.0, 79.0, 5.0),
    stellar_parallax.Trial(0.01, 360.0, -90.0, 20_000.0, -20_000.0, 0.0, 60_000.0),
    stellar_parallax.Trial(5_000.0, 123.4, -12.3, -20_000.0, 20_000.0, 366.0, 0.005),
)
PARALLAX_YEARS = (0.0, 0.2, 0.5, 0.75, 1.0, 2.0)


def _parallax_cases(out: dict[str, Any]) -> None:
    m = stellar_parallax
    out["parallax"] = {
        "constants": {name: getattr(m, name) for name in ("INSTRUMENTS", "LEAST_ERROR_MAS", "MOST_ERROR_MAS")},
        "stars": {name: asdict(m.star(name, 1.0)) for name in m.STARS},
        "trials": [
            {
                "trial": asdict(t),
                "figures": asdict(m.figures(t)),
                "places": [[y, list(m.wobble_mas(t, y)), list(m.seen_mas(t, y))] for y in PARALLAX_YEARS],
            }
            for t in PARALLAX_TRIALS
        ],
        "distances": [[ly, asdict(m.star("barnard", ly=ly))] for ly in (4.0, 11.4, 1_000.0, 300_000.0)],
        "reaches": [[e, m.reach_ly(e)] for e in m.INSTRUMENTS.values()],
        "suns": [[day, m.sun_deg(day)] for day in (0.0, 79.0, 366.0)],
    }


#: The glacier flows: the page's glacier, half as thick, on a wide field, frozen to its
#: bed above and below -10 °C, the checks' glaciers and both ends of every slider.
GLACIERS = (
    glacier_flow.Glacier(),
    glacier_flow.Glacier(thickness_m=400.0),
    glacier_flow.Glacier(valley=False),
    glacier_flow.Glacier(temperature_c=-1.0),
    glacier_flow.Glacier(100.0, 10.0, -10.0, 0.0, False),
    glacier_flow.Glacier(137.0, 4.0, 0.0, 0.0, False),
    glacier_flow.Glacier(300.0, 5.0, -18.0, 0.5, True),
    glacier_flow.Glacier(1000.0, 15.0, 0.0, 0.9, False),
    glacier_flow.Glacier(20.0, 0.5, -30.0, 0.0, True),
)


def _glacier_cases(out: dict[str, Any]) -> None:
    m = glacier_flow

    def one(g: Any) -> dict[str, Any]:
        shares = (0.0, 0.25, 0.5, 0.9, 1.0)
        return {
            "glacier": asdict(g),
            "figures": asdict(m.figures(g)),
            "speeds": [[x, m.speed_m_a(g, x * g.thickness_m)] for x in shares],
            "film": m.film_years(g, 50.0),
        }

    out["glacier"] = {
        "constants": {name: getattr(m, name) for name in ("GLEN", "HONEY", "OUT_OF_SIGHT", "MOST_KPA")},
        "sets": [one(g) for g in GLACIERS],
        "soft": [[t, m.rate_factor(t)] for t in (0.0, -2.0, -5.0, -9.9, -10.0, -20.0, -30.0)],
        "shapes": [[n, x, m.shape(n, x)] for n in (m.HONEY, m.GLEN) for x in (0.0, 0.3, 0.5, 1.0)],
    }


#: How old Ötzi is: his carbon, coal, a fresh sample, an old one with fresh carbon in it
#: and next to nothing in the counter.
CARBON_SAMPLES = (
    radiocarbon.Sample(),
    radiocarbon.Sample(dead=True),
    radiocarbon.Sample(age=0.0),
    radiocarbon.Sample(age=34_000.0, fresh_percent=1.0),
    radiocarbon.Sample(age=20_000.0, grams=0.1, fresh_percent=5.0),
)


def _carbon_cases(out: dict[str, Any]) -> None:
    m = radiocarbon

    def counted(s: Any, name: str, seed: int) -> dict[str, Any]:
        method = m.METHODS[name]
        r = m.run(s, method, seed)
        steps = (1, 2, 7, 40, 240)
        return {
            "sample": asdict(s),
            "method": name,
            "seed": seed,
            "share": m.share_in(s),
            "oldest": [m.oldest(s, method, k) for k in steps],
            "counts": r.counts[::20],
            "blanks": r.blanks[::20],
            "dated": [[k, asdict(m.measure(s, method, r.counts[k], r.blanks[k], k))] for k in steps],
        }

    def calendar(age: float, error: float) -> dict[str, Any]:
        found = m.calibrate(age, error)
        return {"age": age, "error": error, "found": None if found is None else asdict(found)}

    names = ("LIBBY_MEAN_LIFE", "HALF_LIFE", "MODERN_PER_MIN", "YEAR_MIN", "PRESENT", "STEPS", "SIGMAS")
    more = ("MODERN_AGE", "CURVE_ERROR", "CERTAIN")
    curve = ("CURVE_FROM", "CURVE_STEP", "CURVE_AGES")
    out["carbon"] = {
        "constants": {name: getattr(m, name) for name in names + more}
        | {name: getattr(radiocarbon_curve, name) for name in curve},
        "methods": {name: asdict(method) for name, method in m.METHODS.items()},
        "runs": [counted(s, name, 1991 + k) for k, s in enumerate(CARBON_SAMPLES) for name in m.METHODS],
        "last_seed": counted(m.Sample(), "atoms", 0xFFFFFFFF),
        "atoms": m.atoms_in(0.002, m.share_at(4550.0)),
        "calendars": [calendar(a, e) for a, e in ((4550.0, 27.0), (4550.0, 200.0), (4000.0, 10.0), (20_000.0, 50.0))],
        "year_bc": m.year_bc(5310),
    }


#: Why mountains have roots: the page's iceberg and mountain, the checks' blocks, a block
#: worn down to nothing and one hardly lighter than what it floats on.
FLOATING_BLOCKS = (
    isostasy.ICEBERG,
    isostasy.Block(),
    isostasy.Block(50.0, 920.0, 1025.0),
    isostasy.Block(5000.0, 2800.0, 3100.0),
    isostasy.Block(0.0),
    isostasy.Block(8000.0, 2900.0, 3100.0),
)
#: The page's ice sheet, King's, no ice at all and both ends of the sliders.
ICE_SHEETS = (
    isostasy.Sheet(),
    isostasy.Sheet(3000.0, 3300.0, 1000.0, 1e21),
    isostasy.Sheet(ice_m=0.0),
    isostasy.Sheet(4000.0, 3300.0, 500.0, 2e21),
    isostasy.Sheet(4000.0, 3300.0, 4000.0, 1e20),
)


def _iceberg_cases(out: dict[str, Any]) -> None:
    m = isostasy

    def block(b: Any) -> dict[str, Any]:
        slices = (0.0, 10.0, 1000.0, -1000.0)
        return {
            "block": asdict(b),
            "figures": asdict(m.block_figures(b)),
            "slices": [[e, m.lift_m(b, e), m.top_lower_m(b, e)] for e in slices],
        }

    def sheet(s: Any) -> dict[str, Any]:
        years = (0.0, 1000.0, m.TODAY_YEARS, 30_000.0)
        return {"sheet": asdict(s), "years": [[y, asdict(m.sheet_figures(s, y))] for y in years]}

    names = ("ICE", "NORMAL_CRUST_M", "G", "YEAR_S", "ALPS_WIDTH_KM", "ALPS_VISCOSITY", "TODAY_YEARS", "RESTED")
    out["iceberg"] = {
        "constants": {name: getattr(m, name) for name in names},
        "blocks": [block(b) for b in FLOATING_BLOCKS],
        "sheets": [sheet(s) for s in ICE_SHEETS],
        "alps_years": m.relax_years(m.ALPS_VISCOSITY, m.ALPS_WIDTH_KM, m.MANTLE),
        "ways": [[a, b, x, m.on_the_way(a, b, x)] for a, b in ((833.0, 0.0), (-8.9, 3.0)) for x in (0.0, 0.7, 6.0)],
    }


#: The wave nobody notices at sea: the page's wave, its trough first, an edge and a
#: steep rise in the floor, the checks' seas, a short and a long period, a level floor.
TSUNAMI_WAVES = (
    shallow_water_wave.Tsunami(),
    shallow_water_wave.Tsunami(trough_first=True),
    shallow_water_wave.Tsunami(rise_km=0.0),
    shallow_water_wave.Tsunami(rise_km=50.0, coast_m=10.0),
    shallow_water_wave.Tsunami(4600.0),
    shallow_water_wave.Tsunami(3200.0, 200.0, 400.0, 1.0, 10.0),
    shallow_water_wave.Tsunami(3200.0, 200.0, 0.0, 1.0, 10.0),
    shallow_water_wave.Tsunami(4000.0, 20.0, 400.0, 0.5, 10.0),
    shallow_water_wave.Tsunami(8000.0, 5.0, 100.0, 5.0, 60.0, True),
    shallow_water_wave.Tsunami(1000.0, 1000.0, 600.0, 0.01, 5.0),
)


def _tsunami_cases(out: dict[str, Any]) -> None:
    m = shallow_water_wave

    def run(t: Any) -> dict[str, Any]:
        r = m.crossing(t)
        last = len(r.levels) - 1
        return {
            "wave": asdict(t),
            "cells": len(r.x_km),
            "steps": len(r.levels),
            "step_s": r.step_s,
            "ship": r.ship,
            "brink": r.brink,
            "x_km": list(r.x_km[::25]),
            "levels": [[n, list(r.levels[n][::25])] for n in (0, 1, last // 3, 2 * last // 3, last)],
            "figures": asdict(m.figures(t, r)),
            "depths": [[x, m.depth_at(t, x)] for x in (0.0, 400.0, 425.0, 630.0)],
        }

    out["tsunami"] = {
        "constants": {name: getattr(m, name) for name in ("OCEAN_KM", "SHIP_KM", "STRIP_KM", "SMALL", "WIND_S")},
        "runs": [run(t) for t in TSUNAMI_WAVES],
        "speeds": [[h, m.speed(h), m.green(4000.0, h)] for h in (0.5, 20.0, 4000.0)],
        "shoalings": [
            [period, h, m.shoaling(period, 4000.0, h)]
            for period in (m.WIND_S, 1200.0)
            for h in (4000.0, 50.0, 20.0, 5.0)
        ],
    }


#: The shortest round trip: the towns all, the ten of the start, eight and four;
#: thrown pins at three seeds, the largest among them; the circle, whose legs are
#: alike; ``burma14``; the hundred. The searches: to the end, on into nothing, and
#: begun among a hundred.
SALESMAN_BOARDS = (
    *(("swiss", n, 1954) for n in (4, 8, 10, 12)),
    ("random", 12, 1954),
    ("random", 10, 1958),
    ("random", 12, 2**32 - 1),
    ("ring", 5, 0),
    ("ring", 12, 0),
    ("burma", 10, 0),
    ("hundred", 10, 1954),
    ("hundred", 10, 1955),
)
SALESMAN_SEARCHES = (
    ("swiss", 8, 0, (1, 100, 2519, 2520, 9_999)),
    ("swiss", 10, 0, (181_440,)),
    ("ring", 5, 0, (12,)),
    ("burma", 10, 0, (3_000, 5_000)),
    ("hundred", 10, 1954, (500,)),
)


def _salesman_cases(out: dict[str, Any]) -> None:
    m = travelling_salesman

    def rule(name: str, n: int, seed: int, start: int) -> dict[str, Any]:
        board = m.board(name, n, seed)
        tour = m.nearest(board.km, start)
        after, _ = m.untangled(board.km, tour)
        lengths = [m.length(board.km, t) for t in (tour, after)]
        return {
            "board": name,
            "n": n,
            "seed": seed,
            "start": start,
            "nearest": tour,
            "once": m.untangle(board.km, tour),
            "untangled": after,
            "lengths": lengths,
            "crossings": m.crossings(board.points, tour),
            "mean": m.mean_length(board.km),
            "bound": m.lower_bound(board.km, lengths[1]),
        }

    def stops(name: str, n: int, seed: int, at: tuple[int, ...]) -> list[list[Any]]:
        km = m.board(name, n, seed).km
        search, seen = m.begin(km), []
        for tried in at:
            search = m.go_on(km, search, tried - search.tried)
            seen.append([tried, asdict(search)])
        return seen

    names = ("SWISS", "BOARDS", "LEAST_PINS", "MOST_PINS", "SIDE_KM", "RADIUS_KM", "BINS")
    out["salesman"] = {
        "constants": {name: getattr(m, name) for name in names},
        "boards": [
            {"board": name, "n": n, "seed": seed, "is": asdict(m.board(name, n, seed))}
            for name, n, seed in SALESMAN_BOARDS
            if name != "hundred"
        ],
        "rules": [rule(name, n, seed, start) for name, n, seed in SALESMAN_BOARDS for start in (0, 3)],
        "shortest": [
            {"board": name, "n": n, "seed": seed, "is": asdict(m.shortest(m.board(name, n, seed).km))}
            for name, n, seed in SALESMAN_BOARDS
            if name != "hundred"
        ],
        "searches": [
            {"board": name, "n": n, "seed": seed, "stops": stops(name, n, seed, at)}
            for name, n, seed, at in SALESMAN_SEARCHES
        ],
        "counts": [[n, m.tours(n), m.steps(n)] for n in (*range(3, 31), 100)],
    }


#: A machine that learns from its mistakes: the page's twenty dots, the fewest and the
#: most, the narrowest gap and the widest, the largest seed; the reader's own first
#: dots; the corners; both pairs of irises. The lessons: mistake by mistake, to the
#: end, and on where there is none; in the order they come and shuffled.
PERCEPTRON_BOARDS = (
    ("rule", 20, 0.1, 5),
    ("rule", 2, 0.05, 1),
    ("rule", 100, 0.05, 36),
    ("rule", 50, 0.4, 2**32 - 1),
    ("own", 20, 0.1, 5),
    ("corners", 20, 0.1, 5),
    ("iris", 20, 0.1, 5),
    ("mixed", 20, 0.1, 5),
)


def _perceptron_cases(out: dict[str, Any]) -> None:
    m = perceptron

    def lesson(name: str, n: int, gap: float, seed: int, shuffled: int) -> dict[str, Any]:
        at = m.board(name, n, gap, seed)
        row = m.order(len(at.dots), shuffled)
        now, stops = m.Lesson(), []
        for looks, to_mistake in ((1, False), (len(row), True), (7, False), (2 * len(row), True), (3_000, False)):
            now = m.go_on(at, row, now, looks, to_mistake)
            stop = {"looks": looks, "to_mistake": to_mistake, "is": asdict(now), "done": m.done(at, now)}
            stops.append({**stop, "right": m.right_on(at, now.weights, at.dots)})
        return {
            "board": name,
            "n": n,
            "gap": gap,
            "seed": seed,
            "order": shuffled,
            "row": row,
            "stops": stops,
            "shown": m.shown(at, now.weights, 0.2),
            "lengths": m.lengths(at, row, 30),
        }

    def board(name: str, n: int, gap: float, seed: int) -> dict[str, Any]:
        at = m.board(name, n, gap, seed)
        numbers = {"margin": m.margin(at), "reach": m.reach(at), "most": m.most(at)}
        return {"board": name, "n": n, "gap": gap, "seed": seed, "is": asdict(at), **numbers}

    def colouring(kinds: tuple[int, ...]) -> list[Any]:
        at = m.own([(x, y, kind) for (x, y, _), kind in zip(m.OWN, kinds, strict=True)])
        taught = m.go_on(at, m.order(6, 0), m.Lesson(), 10_000)
        return [kinds, m.margin(at), taught.mistakes]

    names = (
        *("BOARDS", "LEAST_DOTS", "MOST_DOTS", "LEAST_GAP", "MOST_GAP", "SIDE", "MOST_OWN", "OWN_PER", "FRESH"),
        *("ROUNDS", "OWN", "CORNERS", "FIRST", "SECOND", "LAST"),
    )
    first = m.go_on(m.board("rule"), m.order(20, 0), m.Lesson(), 1)
    out["perceptron"] = {
        "constants": {name: getattr(m, name) for name in names},
        "boards": [board(*k) for k in PERCEPTRON_BOARDS],
        "lessons": [lesson(*k, shuffled) for k in PERCEPTRON_BOARDS for shuffled in (0, 3)],
        "colourings": [colouring(kinds) for kinds in itertools.product((1, -1), repeat=6)],
        "fresh": m.fresh(0.1, 5)[:5],
        "curve": m.curve(0.1),
        "joined": asdict(m.joined(first)),
        "layered": [[x, y, m.layered(x, y)] for x in (0, 0.5, 1) for y in (0, 0.5, 1)],
    }


#: The sunflower's spirals: the page's angles, small, usual and largest heads on
#: each; the last head that shows 34 and 55 and the first with 55 and 89; Douady and
#: Couder's 151.135° and an angle like any other; the bounds' corners, where the
#: florets stand on straight spokes.
SUNFLOWER_HEADS = (
    *(
        phyllotaxis.Head(angle, florets)
        for angle in (phyllotaxis.GOLDEN_DEG, phyllotaxis.LUCAS_DEG, 137.3, 137.5, 137.6, 120.0)
        for florets in (10, 100, 500, 1500)
    ),
    phyllotaxis.Head(florets=569),
    phyllotaxis.Head(florets=570),
    phyllotaxis.Head(151.135, 800),
    phyllotaxis.Head(160.71, 700),
    phyllotaxis.Head(130.0, 100),
    phyllotaxis.Head(90.0, 10),
    phyllotaxis.Head(180.0, 1500),
)


def _sunflower_cases(out: dict[str, Any]) -> None:
    p = phyllotaxis
    names = ("GOLDEN_DEG", "LUCAS_DEG", "HONEYCOMB", "LEAST_FLORETS", "MOST_FLORETS", "SEEN", "COUNTED")
    out["sunflower"] = {
        "constants": {name: getattr(p, name) for name in names},
        "heads": [
            {
                "head": asdict(head),
                "figures": asdict(p.figures(head)),
                "apart": [[n, m, p.apart(n, m, head.angle_deg)] for n, m in ((4, 3), (10, 1), (400, 34), (1500, 89))],
            }
            for head in SUNFLOWER_HEADS
        ],
        "settled": p.settle(100),
    }


#: The surfer who throws dice: the three webs at the usual d, never bored and
#: always; the farm at its least, at the six pages that take the first place and
#: at its largest; two loops nothing leads out of; a web without a link. The
#: runs: the page's, one that is never bored, one on the farm, one on the web
#: without a link, one to the end of the counting.
_ELEVEN = page_rank.NETWORKS["eleven"]
SURFER_WEBS = (
    *((links, 0, d) for links in page_rank.NETWORKS.values() for d in (0.85, 0.0, 0.5, 0.99, 1.0)),
    *((_ELEVEN, farm, 0.85) for farm in (1, 5, 6, 12)),
    (page_rank.NETWORKS["ring"], 6, 0.85),
    (_ELEVEN, 12, 1.0),
    (((1,), (0,), (3,), (2,), (0,)), 0, 0.85),
    (((1,), (0,), (3,), (2,), (0,)), 0, 1.0),
    (((), (), ()), 0, 0.85),
)
SURFER_RUNS = (
    (_ELEVEN, 0, 0.85, 1998, (0, 1, 2, 3, 21, 1_000, 100_000)),
    (_ELEVEN, 0, 1.0, 7, (1, 40, 700)),
    (_ELEVEN, 6, 0.3, 2**32 - 1, (5, 2_000)),
    (((), (), ()), 0, 0.5, 0, (9, 300)),
)


def _surfer_cases(out: dict[str, Any]) -> None:
    p = page_rank

    def stops(links: Any, d: float, seed: int, at: tuple[int, ...]) -> list[list[Any]]:
        walk, seen = p.begin(links, seed), []
        for clicks in at:
            walk = p.surf(links, d, walk, clicks - walk.clicks)
            seen.append([clicks, asdict(walk)])
        return seen

    out["surfer"] = {
        "constants": {name: getattr(p, name) for name in ("NETWORKS", "MOST_FARM", "MOST_CLICKS", "MOST_ROUNDS")},
        "webs": [
            {
                "links": links,
                "farm": farm,
                "d": d,
                "whole": p.web(links, farm),
                "figures": asdict(p.figures(p.web(links, farm), d)),
                "rounds": p.rounds(p.web(links, farm), d, 40),
            }
            for links, farm, d in SURFER_WEBS
        ],
        "runs": [
            {"links": links, "farm": farm, "d": d, "seed": seed, "stops": stops(p.web(links, farm), d, seed, at)}
            for links, farm, d, seed, at in SURFER_RUNS
        ],
        "toggled": [[a, b, p.toggle(_ELEVEN, a, b)] for a, b in ((0, 5), (1, 2), (4, 0), (4, 3), (10, 9))],
    }


#: Growth that levels off: Carlson's flask; harvests that last and that empty it, the
#: largest exactly, one begun below the watershed and one above it, one of a stock at
#: just half; more sown than the flask holds, harvested or not; as much sown; half of
#: it; the engine's corners. Each with its figures and the amount and growth over the
#: hours, before the harvest, in it and after the last.
YEAST_FLASKS = (
    logistic_growth.Flask(),
    logistic_growth.Flask(harvest_per_h=50.0),
    logistic_growth.Flask(harvest_per_h=89.0),
    logistic_growth.Flask(harvest_per_h=90.0),
    logistic_growth.Flask(harvest_per_h=100.0),
    logistic_growth.Flask(harvest_per_h=50.0, harvest_from_h=4.0),
    logistic_growth.Flask(harvest_per_h=50.0, harvest_from_h=5.0),
    logistic_growth.Flask(0.5, 800.0, 10.0, 100.0, 18.0),
    logistic_growth.Flask(0.5, 800.0, 10.0, 100.0, 2.0),
    logistic_growth.Flask(0.5, 800.0, 400.0, 100.0, 0.0),
    logistic_growth.Flask(0.3, 400.0, 1000.0),
    logistic_growth.Flask(0.3, 400.0, 1000.0, 150.0, 0.0),
    logistic_growth.Flask(1.5, 100.0, 100.0, 20.0, 6.5),
    logistic_growth.Flask(0.1, 1000.0, 500.0),
    logistic_growth.Flask(0.01, 10_000.0, 0.01, 10_000.0, 1_000.0),
    logistic_growth.Flask(3.0, 10.0, 10_000.0, 0.0, 0.0),
)
YEAST_HOURS = (0.0, 2.5, 7.8, 18.0, 18.25, 24.0, 40.0, 44.0, 45.0, 122.5, 1_000.0)


def _yeast_cases(out: dict[str, Any]) -> None:
    g = logistic_growth

    def one(f: Any) -> dict[str, Any]:
        amounts = [g.amount(f, h) for h in YEAST_HOURS]
        return {
            "flask": asdict(f),
            "figures": asdict(g.figures(f)),
            "hours": [[h, n, g.growth(f, n)] for h, n in zip(YEAST_HOURS, amounts, strict=True)],
        }

    out["yeast"] = {
        "constants": {name: getattr(g, name) for name in ("CARLSON", "MOST_H", "PEARL_START")},
        "sets": [one(f) for f in YEAST_FLASKS],
        "free": [[h, g.free(g.Flask(), h)] for h in YEAST_HOURS],
        "per_unit": [list(p) for p in g.per_unit()],
    }


#: Chance in heredity: Buri's sixteen flies and the nine they drift like, the checks'
#: bottles, a single copy, all but one, the fewest flies and the most, each with its
#: figures and what the model expects; and runs from a seed, some to the end, with a
#: generation's copies, its count and two bottles' flies at every stop.
DRIFT_BOTTLES = ((16, 0.5), (9, 0.5), (10, 0.2), (50, 0.01), (2, 0.5), (16, 0.99), (100, 0.37), (3, 0.001))
DRIFT_RUNS = (
    (16, 0.5, 1956, (0, 1, 19, 2_000)),
    (9, 0.5, 1956, (19, 40)),
    (16, 0.03, 7, (0, 3, 2_000)),
    (5, 0.8, 0, (0, 2, 2_000)),
    (100, 0.6, 2**32 - 1, (1, 12)),
)


def _drift_cases(out: dict[str, Any]) -> None:
    g = genetic_drift

    def stops(p: Any, seed: int, at: tuple[int, ...]) -> list[dict[str, Any]]:
        run, seen = g.begin(p, seed), []
        for generation in at:
            run = g.breed(p, run, generation - (len(run.history) - 1))
            counts = run.history[-1]
            seen.append(
                {
                    "asked": generation,
                    "generation": len(run.history) - 1,
                    "counts": counts,
                    "tally": asdict(g.tally(p, counts)),
                    "flies": [g.flies(p, run, bottle) for bottle in (0, 106)],
                }
            )
        return seen

    names = ("BOTTLES", "BURI_ANIMALS", "BURI_LOST", "BURI_TAKEN", "BURI_SHARE", "BURI_MIXED", "BURI_GENERATIONS")
    names += ("MOST_ANIMALS", "MOST_GENERATIONS", "EXHIBIT_SEED")
    out["drift"] = {
        "constants": {name: getattr(g, name) for name in names},
        "sets": [
            {
                "population": asdict(p),
                "start": p.start,
                "figures": asdict(g.figures(p)),
                "outlook": asdict(g.outlook(p, 40)),
            }
            for p in (g.Population(*bottles) for bottles in DRIFT_BOTTLES)
        ],
        "runs": [
            {"population": {"animals": n, "share": x}, "seed": seed, "stops": stops(g.Population(n, x), seed, at)}
            for n, x, seed, at in DRIFT_RUNS
        ],
    }


#: The machine of four rules: the page's machines after so many steps, one that comes to the
#: tape's end; more to ask whether they stop: round and round, off to the left, no H, an H
#: never called, the trail with a one ahead, and every 97th machine of two cards.
TURING_STEPS = (0, 1, 7, 107, 3000)
TURING_MORE = (
    ("1RB1RH_1LA1LB", ()),
    ("1LA1RH", (-4, 2)),
    ("1RB1LB_1LA1LA", ()),
    ("1RB1LB_1LA1LA_1RH1RH", ()),
    ("1RA0RH", (3,)),
    ("0RB1RH_0LA1RH", (-6, 6)),
    ("1RB0RC_0LA1LB_1LC1RH", (0,)),
)


def _turing_cases(out: dict[str, Any]) -> None:
    e = turing_machine
    named = [(code, e.TAPES.get(name, ())) for name, code in e.MACHINES.items()]
    pairs = [(e.write_cards(e.pair(index)), ()) for index in range(0, e.SIDE**2, 97)]
    runs = [(code, ones, most) for code, ones in (*named, *TURING_MORE) for most in TURING_STEPS]
    out["turing"] = {
        "constants": {
            name: getattr(e, name)
            for name in ("MOST_CARDS", "REACH", "HALF_TAPE", "LOOK", "STOP", "CENSUS_LOOK", "SIDE")
        },
        "machines": e.MACHINES,
        "tapes": e.TAPES,
        "counts": [e.machines(n) for n in range(1, 5)],
        "runs": [
            [code, ones, most, asdict(e.run(e.Machine(code, ones), most))]
            for code, ones, most in (*runs, (e.MACHINES["trail"], (), 20_000))
        ],
        "fates": [[code, ones, asdict(e.fate(e.Machine(code, ones)))] for code, ones in (*named, *TURING_MORE, *pairs)],
        "census": "".join(map(str, e.census())),
        "laps": [asdict(lap) for lap in e.laps()],
    }


#: Why one always waits: the page's shop and the checks', a second till, a line at each,
#: a shop as good as empty, one that cannot keep up, and the same by the clock.
QUEUE_SHOPS = (
    (54.0, 1, "one", True),
    (40.0, 1, "one", True),
    (6.0, 1, "one", True),
    (54.0, 2, "one", True),
    (108.0, 2, "one", True),
    (108.0, 2, "each", True),
    (114.0, 2, "one", True),
    (200.0, 4, "one", True),
    (216.0, 4, "each", True),
    (60.0, 1, "one", True),
    (198.0, 3, "one", True),
    (54.0, 1, "one", False),
    (180.0, 3, "each", False),
    (66.0, 1, "one", False),
)


def _queue_cases(out: dict[str, Any]) -> None:
    e = waiting_queue
    names = ("SERVICE_MIN", "DAY_MIN", "COURSE_STEP_MIN", "MOST_TILLS", "LEAST_ARRIVALS_H", "MOST_ARRIVALS_TILL_H")
    shops = []
    for number, given in enumerate(QUEUE_SHOPS):
        shop = e.Shop(*given)
        customers = e.day(shop, e.EXHIBIT_SEED + number)
        shops.append(
            {
                "shop": asdict(shop),
                "seed": e.EXHIBIT_SEED + number,
                "figures": asdict(e.figures(shop)),
                # The day's first and last customers; its sums hold the ones between.
                "customers": [asdict(c) for c in (*customers[:6], *customers[-3:])],
                "steps": [len(e.steps(customers)), *e.steps(customers)[-2:]],
                "so_far": [[minute, asdict(e.so_far(customers, minute))] for minute in (0.0, 7.5, 200.0, 600.0)],
                "course": e.course(shop)[::12] if shop.chance else None,
            }
        )
    out["queue"] = {
        "constants": {name: getattr(e, name) for name in names},
        "shops": shops,
        "means": [[busy, e.chance_people(busy), e.even_people(busy)] for busy in (0.0, 0.5, 2 / 3, 0.9, 0.95)],
    }


#: How the water gets up the tree: the page's tree, by night, the checks', the sliders' and the
#: engine's ends, a pore that slips and a tree whose threads tear, and one that gives at 1 m.
TREE_TREES = (
    sap_ascent.Tree(),
    sap_ascent.Tree(evaporation=0.0),
    sap_ascent.Tree(10.0, 0.0, 0.0),
    sap_ascent.Tree(45.0),
    sap_ascent.Tree(102.45),
    sap_ascent.Tree(116.0),
    sap_ascent.Tree(117.0),
    sap_ascent.Tree(pore_nm=100.0),
    sap_ascent.Tree(tip_um=4.0),
    sap_ascent.Tree(200.0, 2.0, 15.0, 3.0, 200.0),
    sap_ascent.Tree(5.0, 2.0, 0.0, 12.0, 2.0),
    sap_ascent.Tree(1.0, 3.0, 20.0, 3.0, 500.0),
    sap_ascent.Tree(200.0, 0.0, 0.0, 30.0, 1.0),
)


def _tree_cases(out: dict[str, Any]) -> None:
    e = sap_ascent
    names = (
        "WATER_KG_M3",
        "G",
        "SURFACE_N_M",
        "WATER_PA_S",
        "CONTACT_DEG",
        "BAR_PA",
        "AIR_PA",
        "BOILS_PA",
        "TIP_UM",
        "TIP_M",
        "WIDENS",
        "END_WALLS",
        "NOON_HEIGHT_M",
        "NOON_BAR",
        "TEARS_BAR",
        "LOWEST_M",
        "HIGHEST_M",
        "MOST_EVAPORATION",
        "DRIEST_BAR",
        "TIP_LEAST_UM",
        "TIP_MOST_UM",
        "PORE_LEAST_NM",
        "PORE_MOST_NM",
        "DAY_S",
        "NOON_M3_S",
    )
    out["tree"] = {
        "constants": {name: getattr(e, name) for name in names},
        "measured": [list(row) for row in e.MEASURED],
        "suction_m": e.suction_m(),
        "trees": [
            {
                "tree": asdict(tree),
                "figures": asdict(e.figures(tree)),
                "pulls": [[share, e.pull_bar(tree, share * tree.height_m)] for share in (0.0, 0.25, 0.9, 0.999, 1.0)],
            }
            for tree in TREE_TREES
        ],
        "climbed": [[share, e.climbed(share)] for share in (0.0, 0.1, 0.5, 0.9, 1.0)],
    }


#: Seeing with the ears: the page's hunt, the checks', the ends of the sliders, one heard from the
#: start and one that never hears its insect.
BAT_HUNTS = (
    bat_echolocation.Hunt(),
    bat_echolocation.Hunt(2.5),
    bat_echolocation.Hunt(0.85, 1.0),
    bat_echolocation.Hunt(6.0, 5.0, 32.0, 40.0, 123.4),
    bat_echolocation.Hunt(2.0, 3.8, 28.5),
    bat_echolocation.Hunt(2.5, 5.0, 100.0, 40.0, 130.0),
    bat_echolocation.Hunt(0.1, 1.0, 10.0, 2.0, 100.0),
    bat_echolocation.Hunt(6.0, 10.0, 120.0, 40.0, 140.0),
    bat_echolocation.Hunt(2.0, 10.0, 120.0, 2.0, 100.0),
)


def _bat_cases(out: dict[str, Any]) -> None:
    e = bat_echolocation
    names = ("SOUND_MS", "THRESHOLD_DB", "MOST_HZ", "CATCH_M", "MOST_M", "LEAST_SPEED", "MOST_SPEED")
    bounds = ("LEAST_KHZ", "MOST_KHZ", "LEAST_MM", "MOST_MM", "LEAST_DB", "MOST_DB")
    out["bat"] = {
        "constants": {name: getattr(e, name) for name in (*names, *bounds)},
        "hunts": [
            {"hunt": asdict(hunt), "figures": asdict(e.figures(hunt)), "chase": asdict(e.chase(hunt))}
            for hunt in BAT_HUNTS
        ],
        "pauses": [
            {"distance_m": d, "speed_ms": v, "heard": heard, "pause_s": e.pause_s(d, v, heard)}
            for d, v, heard in ((0.2, 5.0, True), (2.0, 5.0, True), (6.0, 1.0, True), (1.0, 5.0, False))
        ],
        "courses": [
            {"prey_mm": mm, "level_db": db, "course": [list(point) for point in e.pitch_course(mm, db)]}
            for mm, db in ((3.0, 120.0), (10.0, 120.0), (20.0, 120.0), (2.0, 100.0))
        ],
    }


#: The dance that shows the way: the page's flowers, the checks', the ends of the sliders, either
#: side of the bend at 1032.8 m, and by night; and what a reader might guess for each.
WAGGLE_FLOWERS = (
    waggle_dance.Flowers(),
    waggle_dance.Flowers(1000.0, 50.0, 172, 9.0),
    waggle_dance.Flowers(1700.0, 270.0, 172, 13.45),
    waggle_dance.Flowers(100.0, 0.0, 60, 5.0),
    waggle_dance.Flowers(4500.0, 360.0, 304, 22.0),
    waggle_dance.Flowers(1032.0, 200.0, 79, 7.25),
    waggle_dance.Flowers(1034.0, 20.0, 266, 18.5),
)
WAGGLE_GUESSES = ((1000.0, 170.0), (100.0, 355.0), (4400.0, 5.0), (1100.0, 215.0))


def _waggle_cases(out: dict[str, Any]) -> None:
    e = waggle_dance
    names = ("YEAR", "FIRST_DAY", "LAST_DAY", "FIRST_CLOCK_H", "LAST_CLOCK_H", "LEAST_M", "MOST_M", "SPREAD_DEG")
    out["waggle"] = {
        "constants": {name: getattr(e, name) for name in names},
        "dances": [
            {
                "flowers": asdict(flowers),
                "figures": asdict(e.figures(flowers)),
                "misses": [
                    {"distance_m": metres, "bearing_deg": bearing, "miss": asdict(e.miss(flowers, metres, bearing))}
                    for metres, bearing in WAGGLE_GUESSES
                ],
            }
            for flowers in WAGGLE_FLOWERS
        ],
        "courses": [{"day": day, "course": [list(point) for point in e.course(day)]} for day in (60, 172, 266)],
    }


#: The flock without a leader: the page's flock and the closest, the widest and the checks',
#: which seed, whether all fly the same way at first, and how many steps.
FLOCK_FLIGHTS = (
    ((20.0, 1.0, "seven"), 2008, False, 120),
    ((60.0, 1.0, "seven"), 2008, True, 1),
    ((40.0, 0.5, "distance"), 7, False, 60),
    ((40.0, 1.5, "distance"), 2**32 - 1, False, 60),
    ((0.0, 2.0, "distance"), 0, False, 60),
    ((180.0, 2.0, "seven"), 3, False, 20),
)


def _flock_cases(out: dict[str, Any]) -> None:
    e = bird_flock
    names = (
        "BIRDS",
        "NEAREST",
        "SIDE",
        "SPEED",
        "LEAST_SPACING",
        "MOST_SPACING",
        "MOST_ERROR_DEG",
        "LONG_ERRORS_DEG",
        "LONG_SPACINGS",
        "LONG_SEVEN",
        "LONG_DISTANCE",
    )
    flights = []
    for (error_deg, spacing, sight), seed, aligned, steps in FLOCK_FLIGHTS:
        flock, birds = e.Flock(error_deg, spacing, sight), e.start(seed, aligned)
        orders = [[0, e.order(birds)]]
        for _ in range(steps):
            birds = e.step(flock, birds, seed)
            if birds.steps in (1, 10, steps):
                orders.append([birds.steps, e.order(birds)])
        flights.append(
            {
                "flock": asdict(flock),
                "seed": seed,
                "aligned": aligned,
                "orders": orders,
                # Every twentieth bird after the last step, which holds every step and bird before.
                "birds": [[birds.x[k], birds.y[k], birds.east[k], birds.north[k]] for k in range(0, e.BIRDS, 20)],
                "watched": [e.watched(flock, birds, bird) for bird in (0, 199, 399)],
            }
        )
    scared = e.startled(e.start(2008), 2009)
    out["flock"] = {
        "constants": {name: getattr(e, name) for name in names},
        "flights": flights,
        "startled": [*e.mean_heading(scared), scared.x[7]],
        "ceilings": [[a, e.ceiling(a)] for a in (0.0, 20.0, 60.0, 180.0)],
        "seen": [[spacing, e.seen_within(spacing)] for spacing in e.LONG_SPACINGS],
        "chance_order": e.chance_order(),
    }


#: Eight queens at peace: the empty board, one queen, two at peace, two and three in each
#: other's way, three from which no solution comes though squares are free, a solution, and
#: a board of ten rows with queens below empty rows; two in one row, two in one column.
QUEENS_BOARDS = (
    (8, ()),
    (8, (0,)),
    (8, (0, 12)),
    (8, (0, 9)),
    (8, (0, 7, 56)),
    (8, (0, 10, 20)),
    (4, (1, 7, 8, 14)),
    (10, (99, 37)),
    (5, (3, 4, 8)),
)


def _queens_cases(out: dict[str, Any]) -> None:
    e = eight_queens
    names = ("LEAST_SIDE", "MOST_SIDE")
    sides = []
    for n in (2, 3, 4, 5, 6, 8, 10):
        first = e.next_solution(e.Search(n))
        solutions = e.solutions(n)
        sides.append(
            {
                "n": n,
                "placements": asdict(e.placements(n)),
                "levels": e.levels(n),
                # The first and the last solutions; the count holds those between.
                "solutions": [len(solutions), solutions[:3], solutions[-2:]],
                "forms": [len(e.forms(n)), e.forms(n)[:12]],
                "first": asdict(first),
                "second": asdict(e.next_solution(first)),
                "end": asdict(e.to_the_end(e.Search(n))),
            }
        )
    walk = [e.Search(8)]
    for _ in range(30):
        walk.append(e.step(walk[-1]))
    out["queens"] = {
        "constants": {name: getattr(e, name) for name in names},
        "sides": sides,
        "walk": [asdict(search) for search in walk],
        "boards": [
            {
                "n": n,
                "squares": squares,
                "clashes": e.clashes(n, squares),
                "free": e.free(n, squares),
                "completions": e.completions(n, squares),
            }
            for n, squares in QUEENS_BOARDS
        ],
    }


#: A million in twenty questions: the page's lengths and shares, both ends of either, an odd
#: length; and the number each search is for, or none where the answerer dodges.
HALVING_SEARCHES = (
    (1_000_000, 50, 617_284),
    (1_000_000, 50, None),
    (1_000_000, 25, 1),
    (1_000_000_000, 50, None),
    (10_000_000_000, 50, 10_000_000_000),
    (10_000_000_000, 5, None),
    (10_000_000_000, 33, 1_234_567_890),
    (1000, 10, None),
    (777, 41, 500),
    (16, 50, 11),
    (16, 5, 16),
    (3, 33, None),
    (2, 50, 1),
)


#: A picture made of waves: every picture by the sums of its lines, and settings from both ends of
#: the two sliders, the bits of each and the grey steps again by their lines' sums.
PIXELS_SAVED = (
    *(("lake", 50), ("lake", 1), ("lake", 100), ("face", 50), ("face", 25), ("letters", 50), ("letters", 90)),
    *(("wikipedia", 50), ("wikipedia", 100), ("wallace", 50), ("edge", 10), ("ramp", 75)),
)
PIXELS_WAVES = (("lake", 6), ("lake", 64), ("face", 1), ("letters", 28), ("wikipedia", 15), ("edge", 2), ("ramp", 63))


def _pixels_cases(out: dict[str, Any]) -> None:
    e, drawn = image_cosines, image_pictures

    def lines(samples: tuple[int, ...], width: int) -> list[int]:
        """Each line as one whole number that no two points changed over would leave the same."""
        rows = [samples[at : at + width] for at in range(0, len(samples), width)]
        return [sum((k + 1) * grey for k, grey in enumerate(row)) for row in rows]

    def told(result: Any, name: str) -> dict[str, Any]:
        whole = drawn.picture(name)
        return {
            "lines": lines(result.samples, whole.width),
            "last": result.kept[-1],
            "share": result.share,
            "bits": result.bits,
            "error": result.error,
        }

    out["pixels"] = {
        "constants": {"STEPS": e.STEPS, "ZIGZAG": e.ZIGZAG},
        "pictures": {
            name: {
                "width": drawn.picture(name).width,
                "height": drawn.picture(name).height,
                "previous": drawn.picture(name).previous,
                "lines": lines(drawn.picture(name).samples, drawn.picture(name).width),
                "first": e.strengths_of(name)[0],
            }
            for name in drawn.NAMES
        },
        "steps": {quality: e.steps_at(quality) for quality in (1, 10, 33, 49, 50, 75, 99, 100)},
        "saved": [{"picture": name, "quality": q, **told(e.saved(name, q), name)} for name, q in PIXELS_SAVED],
        "waves": [{"picture": name, "waves": n, **told(e.first_waves(name, n), name)} for name, n in PIXELS_WAVES],
    }


#: The text nobody wrote: every order of the two languages' texts, four of the one word's; a second
#: seed, the largest there is; and the page's whole length once.
BABBLE_RUNS = (
    *((text, order, 1, 300) for text in ("german", "english") for order in range(10)),
    *(("abra", order, 1, 100) for order in (0, 1, 3, 6)),
    *(("german", 4, 2**32 - 1, 300), ("english", 6, 1, 2000)),
)


def _babble_cases(out: dict[str, Any]) -> None:
    e = letter_babble
    runs = []
    for text, order, seed, letters in BABBLE_RUNS:
        written = e.babble(text, order, seed, letters)
        before = written[len(written) - order :][:-1] if order else ""
        runs.append(
            {
                "text": text,
                "order": order,
                "seed": seed,
                "letters": letters,
                "written": written,
                "before": before,
                "next": list(e.followers(text, order)[before].items()),
                "spread": asdict(e.spread(text, order)),
                "known_share": e.known_share(text, written),
                "copied": e.copied(text, written),
            }
        )
    out["babble"] = {
        "constants": {name: getattr(e, name) for name in ("MOST_ORDER", "LENGTH", "COPIED", "CURVES")},
        # The texts are in both languages' files: their fingerprints here, not another copy.
        "texts": {name: hashlib.sha256(text.encode()).hexdigest() for name, text in e.TEXTS.items()},
        "runs": runs,
    }


#: The last digit keeps watch: the page's numbers; every first digit, whose sets the six on the left
#: take; a slip of each kind; the least and the largest sum.
BARCODE_NUMBERS = (
    *("4006381333931", "9780306406157", "7561234567897"),
    *(f"{first}123456789012" for first in range(10)),
    *("4006831333931", "4006381433931", "0000000000000", "9999999999999"),
)
#: Whole numbers under the rules that add up: the examples, one with an X, one of a single digit.
BARCODE_WEIGHED = (
    *(("ean", "4006381333931"), ("luhn", "17893729974"), ("isbn", "0306406152"), ("isbn", "080442957X")),
    *(("plain", "4006381333931"), ("luhn", "9")),
)


def _barcode_cases(out: dict[str, Any]) -> None:
    e = check_digit
    numbers = []
    for number in BARCODE_NUMBERS:
        digits = [int(digit) for digit in number]
        numbers.append(
            {
                "number": number,
                "products": e.products(digits),
                "passes": e.passes(digits),
                "check_digit": e.check_digit(digits[:-1]),
                "mends": e.mends(digits),
                "swapped": [e.swapped(digits, place) for place in range(12)],
                "bars": e.bars(digits),
            }
        )
    out["barcode"] = {
        "constants": {
            "EXAMPLES": e.EXAMPLES,
            "FIRST": e.FIRST,
            "LEFT": e.LEFT,
            "NUMBERS": e.NUMBERS,
            "RULES": {name: asdict(rule) for name, rule in e.RULES.items()},
        },
        "numbers": numbers,
        "modules": [e.module_of(place) for place in range(1, 13)],
        "rules": {
            rule: {
                "missed": [f"{a}{b}" for a in range(10) for b in range(10) if e.swap_passes(rule, a, b)],
                "shares": asdict(e.shares(rule)),
            }
            for rule in e.RULES
        },
        "weighed": [[rule, number, e.weighed(rule, number)] for rule, number in BARCODE_WEIGHED],
        "ibans": [
            [iban, e.iban_remainder(iban)]
            for iban in (e.EXAMPLES["iban"], "CH93 0076 2011 6238 5295 7", "CH93 0076 2011 6283 5295 7")
        ],
    }


#: Seven bridges, one walk: each net as the page opens it; the Kaiserbrücke with the seven and
#: without the Krämerbrücke (a round trip); two parts; a line of dots with a way of two bridges
#: between odd ones; a star of five ends; six odd dots; as many bridges as one may build.
BRIDGES_NETS = (
    *(("old", None), ("today", None), ("house", None), ("star", None), ("euler", None), ("own", ())),
    ("old", (0, 1, 2, 3, 4, 5, 6, 7)),
    ("old", (1, 2, 3, 4, 5, 6, 7)),
    ("old", (0, 1, 6)),
    ("old", (0, 1, 2, 3, 8)),
    ("own", (0, 2, 10, 28)),
    ("own", (0, 2, 4, 6, 8)),
    ("own", (0, 2, 4, 6, 8, 10, 18, 24, 28)),
    ("house", (0, 1, 5, 9, 11, 17, 19)),
    ("own", (*range(0, 30, 2), 29)),
)


def _bridges_cases(out: dict[str, Any]) -> None:
    e = euler_bridges
    nets = []
    for name, built in BRIDGES_NETS:
        net = e.net_of(name, built)
        joined = e.pieces(net) == 1
        starts = e.starts(net)
        nets.append(
            {
                "name": name,
                "built": built,
                "bridges": net.bridges,
                "counts": e.counts(net),
                "odd": e.odd(net),
                "pieces": e.pieces(net),
                "starts": starts,
                "ways": e.ways(net),
                "attempts": e.attempts(net) if len(net.bridges) < 10 else None,
                "routes": [asdict(e.route(net, start)) for start in starts],
                "twice": [e.twice(net), e.twice(net, round_trip=True)] if joined else None,
                "shortest": asdict(e.shortest(net)) if joined else None,
            }
        )
    out["bridges"] = {
        "constants": {name: getattr(e, name) for name in ("MOST_BRIDGES", "NETS", "PLACES", "SITES", "START")},
        "nets": nets,
    }


def _halving_cases(out: dict[str, Any]) -> None:
    e = binary_search
    searches = []
    for numbers, share, number in HALVING_SEARCHES:
        span, way = e.Span(1, numbers), []
        while span.size > 1:
            cut = e.middle(span, share)
            greater = e.dodged(span, cut) if number is None else number > cut
            span = e.answered(span, cut, greater)
            way.append([cut, greater, span.low, span.high])
        searches.append(
            {
                "numbers": numbers,
                "share": share,
                "number": number,
                "way": way,
                "least": e.least(numbers),
                "effort": asdict(e.effort(numbers, share)),
                "one_by_one": e.one_by_one(numbers),
                "with_a_lie": e.with_a_lie(numbers),
            }
        )
    out["halving"] = {
        "constants": {"LEAST_SHARE": e.LEAST_SHARE, "MOST_SHARE": e.MOST_SHARE},
        "searches": searches,
        "lies": [e.with_a_lie(n) for n in range(2, 40)],
    }


#: The jam out of nothing: the page's road and the checks', the fewest and the most cars, the
#: slowest road; and whether the first car stops once at the start.
JAM_ROADS = (
    (20, 0.3, 5, None),
    (20, 0.0, 5, 0),
    (24, 0.0, 5, 0),
    (40, 0.0, 5, None),
    (5, 0.5, 5, None),
    (60, 0.5, 1, 3),
    (24, 0.3, 3, None),
    (37, 0.15, 4, None),
)


def _jam_cases(out: dict[str, Any]) -> None:
    e = phantom_jam
    names = ("KMH_PER_CELL", "CELLS", "LEAST_CARS", "MOST_CARS", "MOST_DAWDLE", "MOST_TOP")
    roads = []
    for number, (cars, dawdle, top, brakes) in enumerate(JAM_ROADS):
        road, seed = e.Road(cars, dawdle, top), e.EXHIBIT_SEED + number
        run = [e.start(road)]
        for second in range(150):
            run.append(e.step(road, run[-1], seed, brakes if second == 0 else None))
        roads.append(
            {
                "road": asdict(road),
                "seed": seed,
                "brakes": brakes,
                # The start, the first seconds and the last one, which holds all between.
                "run": [asdict(run[k]) for k in (0, 1, 2, 40, 150)],
                "long_run": asdict(e.long_run(road, 300)),
            }
        )
    out["jam"] = {
        "constants": {name: getattr(e, name) for name in names},
        "roads": roads,
        "page_run": asdict(e.long_run(e.Road())),
        "curve": e.flow_curve(0.3, 5)[::6],
        "calm": [
            [cars, top, e.calm_cars(top), e.calm_speed_kmh(cars, top)] for cars, top in ((20, 5), (24, 5), (60, 1))
        ],
        "backwards": [[dawdle, e.jam_kmh(dawdle)] for dawdle in (0.0, 0.3, 0.5)],
    }


#: The sieve of primes: nothing taken, the four and the eleven rounds in order, a number
#: too many, a reader's own order with composites, one past the middle; the smallest and
#: the largest table; the lists Euclid's product is taken of, none and the longest too.
PRIMES_TABLES = (
    (100, ()),
    (100, (2,)),
    (100, (2, 3, 5, 7)),
    (100, (2, 3, 5, 7, 11)),
    (100, (6, 4, 3, 2)),
    (100, (5, 60, 2)),
    (30, (3, 2, 5)),
    (120, (2, 3, 5, 7)),
    (130, (2, 3, 5, 7)),
    (1000, (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31)),
)
PRIMES_LISTS = (
    (),
    (2, 3, 5),
    (3, 5, 7),
    (5, 2),
    (2, 3, 5, 7, 11, 13),
    (2, 3, 5, 7, 11, 13, 17, 19),
    (2, 3, 7, 43, 13, 53, 5),
    (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31),
)


def _primes_cases(out: dict[str, Any]) -> None:
    e = prime_sieve
    names = ("LEAST_HIGHEST", "MOST_HIGHEST", "LEAST_COLUMNS", "MOST_COLUMNS")
    out["primes"] = {
        "constants": {name: getattr(e, name) for name in names},
        "sieves": [[highest, taken, asdict(e.sieve(highest, taken))] for highest, taken in PRIMES_TABLES],
        "lists": [[primes, asdict(e.missing(primes))] for primes in PRIMES_LISTS],
        "counts": [[x, e.count_primes(x)] for x in (2, 4, 100, 121, 1_000, 10_000, 100_000, 1_000_000, 10**9)],
        "estimates": [
            [x, e.simple_estimate(x), e.log_integral(x)] for x in (2, 30, 100, 1_000, 1_000_000, 1_000_000_000)
        ],
    }


#: Why a geyser takes breaks: the page's shaft after a long and a short eruption; one that
#: waits for its middle; two that only simmer; the engine's shallowest, deepest, weakest,
#: strongest, slowest and fastest; and moments at the start, in between and past the end.
GEYSER_SHAFTS = (
    (15.0, 470_000.0, 0.005, "long"),
    (15.0, 470_000.0, 0.005, "short"),
    (15.0, 250_000.0, 0.005, "long"),
    (15.0, 150_000.0, 0.005, "long"),
    (20.0, 100_000.0, 0.002, "short"),
    (6.0, 900_000.0, 0.015, "short"),
    (20.0, 900_000.0, 0.002, "long"),
    (18.5, 310_000.0, 0.0123, "long"),
)
GEYSER_TIMES = (0.0, 7.0, 1501.0, 3333.3, 5317.0, 90_000.0)


def _geyser_cases(out: dict[str, Any]) -> None:
    e = geyser_boiling
    names = ("G", "GAS", "MOLAR_KG", "LATENT_J_KG", "HEAT_J_KG_K", "WATER_KG_M3", "ZERO_C", "BOIL_C", "ATMOSPHERE_PA")
    names += ("ALTITUDE_M", "SEA_K", "LAPSE_K_M", "LAPSE_POWER", "AREA_M2", "INFLOW_C", "EXCHANGE_W_M2_K", "PARCELS")
    names += ("SPLASH_M", "EMPTY_M3_S", "USED", "SHALLOWEST_M", "DEEPEST_M", "LEAST_W", "MOST_W", "SLOWEST_M3_S")
    names += ("FASTEST_M3_S", "STEP_S", "KEEP", "LONGEST_S")
    shafts = [e.Shaft(*values) for values in GEYSER_SHAFTS]
    ways = [e.cycle(shaft) for shaft in shafts]
    out["geyser"] = {
        "constants": {name: getattr(e, name) for name in names},
        "boiling": [[z, e.boiling_c(z)] for z in (0.0, 0.5, 4.0, 15.0, 30.0)],
        "threshold": [[z, e.threshold_w(z)] for z in (6.0, 15.0, 20.0)],
        "shafts": [
            {
                "shaft": asdict(shaft),
                "figures": asdict(e.figures(shaft)),
                "full_s": way.full_s,
                "boils_s": way.boils_s,
                "erupts_s": way.erupts_s,
                "kept": len(way.states),
                "states": [[t, asdict(e.state_at(way, t))] for t in GEYSER_TIMES],
                "erupting": [[x, asdict(e.erupting(shaft, way, x))] for x in (0.0, 0.2, 0.55, 1.0)],
            }
            for shaft, way in zip(shafts, ways, strict=True)
        ],
    }


#: Summer comes to the cellar in winter: the page's ground; Davos over rock; a soil in Japan
#: half a year late; the engine's slowest and fastest ground, its mildest and hardest year;
#: depths and days at the surface, in between, at the bottom and past the year's end.
CELLAR_GROUNDS = (
    ground_temperature.Ground(),
    ground_temperature.Ground(ground_temperature.ROCK, *ground_temperature.DAVOS, 14.1),
    ground_temperature.Ground(ground_temperature.JAPAN_SOIL, *ground_temperature.BERN, 5.2),
    ground_temperature.Ground(5e-8, 1.0, 15.0, 15.0),
    ground_temperature.Ground(3e-6, 15.0, 2.0, 0.0),
)


def _cellar_cases(out: dict[str, Any]) -> None:
    e = ground_temperature
    names = ("DAY_S", "YEAR_DAYS", "YEAR_S", "FRENCH_FOOT_M")
    names += ("DRY_SAND", "JAPAN_SOIL", "CALTON_ROCK", "WET_SAND", "ROCK")
    names += ("BERN", "DAVOS", "WARMEST_DAY", "DEEPEST_M", "LEAST_DIFFUSIVITY", "MOST_DIFFUSIVITY", "LEAST_MEAN_C")
    names += ("MOST_MEAN_C", "LEAST_SWING_K", "MOST_SWING_K", "STILL_SHARE")
    out["cellar"] = {
        "constants": {name: getattr(e, name) for name in names},
        "grounds": [
            {
                "ground": asdict(ground),
                "figures": asdict(e.figures(ground)),
                "temperatures": [
                    [depth, day, e.temperature_c(ground, depth, day)]
                    for depth in (0.0, 0.7, 5.0, 15.0)
                    for day in (0.0, 15.4, 198.0, 365.0)
                ],
            }
            for ground in CELLAR_GROUNDS
        ],
        "left": [[days, e.left_after(days)] for days in (0.0, 58.0, 182.625, 400.0)],
        "readings": [asdict(reading) for reading in e.readings()],
    }


#: How fast rain falls: the page's drop, a cloud droplet over a metre, drizzle, the
#: checks' largest, the engine's smallest and largest from its lowest and highest;
#: moments and depths at the start, on a step, on the run-up and far beyond it.
RAINDROP_DROPS = (
    raindrop_fall.Drop(),
    raindrop_fall.Drop(diameter_m=2e-5, height_m=1.0),
    raindrop_fall.Drop(diameter_m=5e-4, height_m=0.5),
    raindrop_fall.Drop(diameter_m=5.8e-3, height_m=5.0),
    raindrop_fall.Drop(diameter_m=1e-5, height_m=5000.0),
    raindrop_fall.Drop(diameter_m=6e-3, height_m=5000.0),
)
RAINDROP_TIMES = (0.0, 0.001, 0.3, 1.0, 2.5, 17.0, 400.0)
RAINDROP_DEPTHS = (0.0, 0.004, 0.5, 5.6, 80.0, 3000.0)


def _raindrop_cases(out: dict[str, Any]) -> None:
    e = raindrop_fall
    names = ("G", "WATER_KG_M3", "AIR_KG_M3", "AIR_PA_S", "SURFACE_N_M", "STIR", "FLAT_A", "FLAT_B", "FLAT_C")
    names += ("LEAST_M", "MOST_M", "LOWEST_M", "HIGHEST_M", "CLOUD_DROPLET_M", "NEARLY", "STEPS_PER_TAU", "TAUS")
    ways = [(d.diameter_m, e.fall(d.diameter_m)) for d in RAINDROP_DROPS]
    out["raindrop"] = {
        "constants": {name: getattr(e, name) for name in names},
        "measured": [list(m) for m in e.MEASURED],
        "drops": [[asdict(d), asdict(e.figures(d))] for d in RAINDROP_DROPS],
        "round": [[d, e.end_ms(d, flat=False)] for d in (2e-5, 1e-3, 2e-3, 6e-3)],
        "braking": [[d, v, e.braking(d, v)] for d in (2e-5, 1e-3, 6e-3) for v in (0.0, 0.01, 3.0, 9.0)],
        "states": [[d, t, list(e.state_at(way, t))] for d, way in ways for t in RAINDROP_TIMES],
        "arrivals": [[d, z, e.time_to(way, z)] for d, way in ways for z in RAINDROP_DEPTHS],
    }


#: When a slope lets go: the page's slab; one that stays and one that hardly goes; the large
#: avalanche; a layer that cracks by itself; the engine's flattest, steepest, thinnest and
#: thickest; the roughest layer; and moments at the start, on the block's way and past the end.
AVALANCHE_SNOW = (
    (38.0, 0.5, 0.57, "small"),
    (29.0, 0.5, 0.57, "small"),
    (31.0, 0.5, 0.57, "small"),
    (38.0, 2.0, 0.57, "large"),
    (45.0, 2.0, 0.57, "large"),
    (15.0, 0.1, 0.52, "large"),
    (60.0, 3.0, 0.52, "large"),
    (60.0, 0.1, 0.52, "small"),
    (35.0, 0.45, 0.68, "small"),
)
AVALANCHE_TIMES = (0.0, 0.01, 3.0, 7.77, 15.0, 24.0, 500.0)


def _avalanche_cases(out: dict[str, Any]) -> None:
    e = snow_avalanche
    names = ("G", "SNOW_KG_M3", "GLUE_PA", "CRACK", "CRACK_LEAST", "CRACK_MOST", "TURBULENT", "SLOPE_M", "BEND_M")
    names += ("BLOCK_M", "STEP_S", "BLOCK_STEPS", "FLATTEST_DEG", "STEEPEST_DEG", "THINNEST_M", "THICKEST_M")
    names += ("LOOSE_DEG",)
    snows = [e.Snowpack(*values) for values in AVALANCHE_SNOW]
    runs = [(k, e.run(snow)) for k, snow in enumerate(snows)]
    out["avalanche"] = {
        "constants": {name: getattr(e, name) for name in names},
        "flow": e.FLOW,
        "observed": list(e.OBSERVED_DEG),
        "snows": [[asdict(snow), asdict(e.figures(snow))] for snow in snows],
        "starts": [[d, mu, e.start_ms2(d, mu)] for d in (15.0, 29.0, 38.0, 60.0) for mu in (0.52, 0.57, 0.68)],
        "angles": [[d, s, e.angle_at(d, s)] for d in (30.0, 60.0) for s in (0.0, 200.0, 225.0, 250.0, 400.0)],
        "states": [[k, t, list(e.state_at(way, t))] for k, way in runs for t in AVALANCHE_TIMES],
    }


#: The wind that goes round: the page's low, without drag, over land, on the equator with
#: and without, south, near the equator, a pole, the deepest low and a flat one, the ends
#: of where a parcel starts; and moments at the start, between steps, late and past the end.
LOWS_WEATHERS = (
    (20.0, 47.5, 0.1, 600.0),
    (20.0, 47.5, 0.0, 600.0),
    (20.0, 47.5, 0.22, 600.0),
    (20.0, 0.0, 0.1, 600.0),
    (20.0, 0.0, 0.0, 600.0),
    (12.5, -35.0, 0.05, 850.0),
    (20.0, 5.0, 0.1, 600.0),
    (40.0, 90.0, 0.5, 1200.0),
    (5.0, -90.0, 0.0, 100.0),
    (40.0, -10.0, 0.0, 500.0),
)
LOWS_HOURS = (0.0, 0.05, 3.0, 6.7, 19.99, 48.0, 72.0, 90.0)


def _lows_cases(out: dict[str, Any]) -> None:
    e = geostrophic_wind
    names = ("EARTH_RAD_S", "AIR_KG_M3", "WIDTH_M", "ARRIVED_M", "LEAST_HPA", "MOST_HPA", "MOST_DRAG_H")
    names += ("NEAREST_START_KM", "FARTHEST_START_KM", "BALANCE_FROM_DEG", "STEP_S", "SPAN_S")
    weathers = [e.Weather(*w) for w in LOWS_WEATHERS]
    out["lows"] = {
        "constants": {name: getattr(e, name) for name in names},
        "figures": [[asdict(w), asdict(e.figures(w))] for w in weathers],
        "states": [
            [asdict(w), [[h, list(e.state_at(way, h * 3600))] for h in LOWS_HOURS]]
            for w, way in ((w, e.path(w)) for w in weathers)
        ],
        "pushes": [[hpa, r, e.pull(hpa, r)] for hpa in (5.0, 20.0, 40.0) for r in (0.0, 50e3, 500e3, 1.2e6)],
    }


#: From one to billions: the page's tube, the checks', the sliders' ends, each with these rounds.
COPIES_TUBES = ((1.0, 1.0), (10.0, 0.951), (1000.0, 1.0), (1.0, 0.5), (1e6, 0.5), (1e6, 1.0), (37.0, 0.83))
COPIES_ROUNDS = (0, 1, 2, 5, 17, 30, 45, 60)


def _copies_cases(out: dict[str, Any]) -> None:
    e = dna_copies
    names = ("AVOGADRO", "PRIMER_MOL_L", "VOLUME_L", "PRIMER_PAIRS", "LIGHT_COPIES", "HEAT_S", "COOL_S", "COPY_S")
    names += ("LEAST_START", "MOST_START", "LEAST_EFFICIENCY", "MOST_EFFICIENCY", "MOST_ROUNDS", "MEASURED_EFFICIENCY")
    out["copies"] = {
        "constants": {name: getattr(e, name) for name in names},
        "dilutions": [list(four) for four in e.DILUTIONS],
        "line": [e.dilution_round(e.MEASURED_EFFICIENCY, step) for step in range(len(e.DILUTIONS))],
        "tubes": [
            {
                "tube": asdict(t),
                "rounds": [asdict(e.run(t, n)[-1]) for n in COPIES_ROUNDS],
                "figures": [[n, asdict(e.figures(t, n))] for n in COPIES_ROUNDS],
            }
            for t in (e.Tube(*tube) for tube in COPIES_TUBES)
        ],
    }


#: Four colours are enough: the three fixed maps, and drawn ones of 5 to 40 countries from the
#: least and the largest seed too.
FOURCOLOURS_MAPS = (
    ("swiss", 20, 1),
    ("ring", 20, 1),
    ("twelve", 20, 1),
    ("drawn", 5, 0),
    ("drawn", 12, 7),
    ("drawn", 20, 1),
    ("drawn", 40, 2**32 - 1),
)


def _fourcolours_cases(out: dict[str, Any]) -> None:
    e = map_colouring
    names = ("COLS", "ROWS", "SEA", "MAPS", "LEAST_COUNTRIES", "MOST_COUNTRIES", "LEAST_COLOURS", "MOST_COLOURS")
    names += ("CANTONS",)
    maps = []
    for name, countries, seed in FOURCOLOURS_MAPS:
        sheet = e.atlas(name, countries, seed)
        net = sheet.net
        orders = {"listed": e.listed_order(net), "unlucky": e.unlucky_order(net), "peeled": e.peeled_order(net)}
        maps.append(
            {
                "name": name,
                "countries": countries,
                "seed": seed,
                "cells": sheet.cells,
                "net": net,
                "borders": e.borders(net),
                "clashes": e.clashes(net, [c % 3 for c in range(len(net))]),
                "orders": orders,
                "before": {key: e.painted_before(net, order) for key, order in orders.items()},
                "painted": {
                    key: {pot: asdict(e.paint_in_order(net, order, pot)) for pot in (3, 4, 7)}
                    for key, order in orders.items()
                },
                "searched": {pot: asdict(e.search(net, pot)) for pot in (3, 4, 5)},
                # As doubles, since the page counts with them: exact up to 2⁵³.
                "ways": [[k, float(e.ways(sheet, k))] for k in range(1, 8)],
            }
        )
    out["fourcolours"] = {"constants": {name: getattr(e, name) for name in names}, "maps": maps}


#: Why thunder rolls: the page's flash and its buttons', beside the listener, over them,
#: a run of one short piece, the farthest from under the cloud's end, the seed's two ends.
THUNDER_FLASHES = (
    thunder_roll.Flash(),
    thunder_roll.Flash(cloud_m=8000.0),
    thunder_roll.Flash(distance_m=10_000.0, cloud_m=-12_000.0),
    thunder_roll.Flash(distance_m=25_000.0),
    thunder_roll.Flash(distance_m=200.0, cloud_m=130.0, seed=0),
    thunder_roll.Flash(distance_m=24_000.0, seed=2**32 - 1),
    thunder_roll.Flash(distance_m=30_000.0, cloud_m=-12_000.0, seed=7),
)


def _thunder_cases(out: dict[str, Any]) -> None:
    e = thunder_roll
    names = ("SOUND_0", "ZERO_K", "AIR_C", "LAPSE_K_M", "TOP_M", "STROKE_M_S", "CLAP_DEG", "PIECE_M", "SWAY_M")
    names += ("PEARL_M", "ROUGH_M", "BIN_S", "LEAST_M", "MOST_M", "CLOUD_M")
    struck = [(flash, e.strike(flash)) for flash in THUNDER_FLASHES]
    out["thunder"] = {
        "constants": {name: getattr(e, name) for name in names},
        "sound_ms": e.sound_ms(),
        "flashes": [
            {
                "flash": asdict(flash),
                "figures": asdict(e.figures(flash)),
                "pieces": [asdict(p) for p in channel.pieces[::5]],
                "pearls": [asdict(p) for p in channel.pearls[::97]],
                "roll": asdict(e.roll(channel)),
            }
            for flash, channel in struck
        ],
        "lowest": [[d, e.lowest_m(d)] for d in (-2000.0, 0.0, 3000.0, 25_000.0)],
        "reach": [[h, e.reach_m(h)] for h in (0.0, 836.0, 5000.0)],
        "straight": [
            [d, run, e.straight_s(d, run)]
            for d in (200.0, 10_000.0, 24_000.0, 30_000.0)
            for run in (0.0, 8000.0, -12_000.0)
        ],
    }


def _core_cases(out: dict[str, Any]) -> None:
    """The shadow of the earth's core: each earth's rays for each wave, thinned, the ones
    drawn among them; the check cases' stations and the shadow's edges, near and far."""
    e = seismic_shadow
    names = ("EARTH_KM", "CORE_KM", "INNER_KM", "LAYERS", "SHELL_KM", "SKETCH_MANTLE", "SKETCH_CORE", "SKETCH_SHARE")
    names += ("SAMPLES", "HALVINGS", "CORE_RAYS", "MANTLE_RAYS", "LEAST_DEG", "MOST_DEG", "EARTHS", "WAVES")
    earths = []
    for earth, wave in ((a, w) for a in e.EARTHS for w in e.WAVES if (a, w) != ("sketch", "s")):
        globe = e.globe_of(earth, wave)
        asked = [e.Listening(earth, wave, d) for d in (1.0, 20.0, 90.0, 112.0, 120.0, 145.0, 154.0, 179.0, 180.0)]
        earths.append(
            {
                "earth": earth,
                "wave": wave,
                "cores": [globe.core_km, globe.inner_km, len(globe.shells)],
                "shadow": e.shadow(globe),
                "fan": e.fan(globe),
                "rays": [[asdict(k) for k in e.ray(globe, p)[::7]] for p in e.fan(globe)[::6]],
                "branches": [[asdict(up) for up in run[::5]] for run in e.branches(globe)],
                "stations": [
                    {
                        "asked": asdict(one),
                        "figures": asdict(e.figures(one)),
                        "arrivals": [asdict(up) for up in e.arrivals(globe, one.station_deg)],
                    }
                    for one in asked
                ],
            }
        )
    out["core"] = {"constants": {name: getattr(e, name) for name in names}, "earths": earths}


#: Mendel's peas: the page's bed after a pod and after Mendel's whole harvest, the check cases'
#: harvests, a child of two that hide a copy and one of the backcross, a wrinkled child, the last
#: child from the largest seed, and a single pea.
PEAS_BEDS = (
    mendel_peas.Bed(),
    mendel_peas.Bed(seeds=mendel_peas.MOST_SEEDS),
    mendel_peas.Bed(partner="wrinkled", seeds=208),
    mendel_peas.Bed(mother=1, father=1, child=7, seeds=565),
    mendel_peas.Bed(mother=1, father=1, child=3, seeds=100),
    mendel_peas.Bed(mother=0, father=1, child=5, seeds=29, seed=7),
    mendel_peas.Bed(mother=2, father=1, child=8, partner="wrinkled", seeds=1000, seed=2**32 - 1),
    mendel_peas.Bed(mother=2, father=2, child=2, seeds=1, seed=0),
)


def _peas_cases(out: dict[str, Any]) -> None:
    e = mendel_peas
    names = ("POD", "MENDEL_WRINKLED", "MENDEL_PLANTS", "MENDEL_EXTREMES", "MOST_SEEDS")
    out["peas"] = {
        "constants": {name: getattr(e, name) for name in names},
        "beds": [
            {
                "bed": asdict(bed),
                "children": e.children(bed),
                "last": e.crop(bed)[-40:],
                "figures": asdict(e.figures(bed)),
            }
            for bed in PEAS_BEDS
        ],
    }


#: The moth that turned black: the page's place, Haldane's without newcomers, one where the air
#: is clean from the start, one that never clears, the rarest start, the ends of the sliders and
#: a place where nothing changes; and the years looked at.
MOTH_PLACES = (
    peppered_moth.Place(),
    peppered_moth.Place(newcomers=0.0),
    peppered_moth.Place(start=0.5, clean=0.5, clears=1848),
    peppered_moth.Place(newcomers=0.058 / 3, clears=2048),
    peppered_moth.Place(start=0.0001, sooty=3.0, clean=0.5, newcomers=0.1, clears=1900),
    peppered_moth.Place(start=0.3, sooty=1.0, clean=1.0, newcomers=0.0),
)
MOTH_YEARS = (1848, 1849, 1862, 1898, 1973, 1974, 1985, 1991, 2048)


def _moth_cases(out: dict[str, Any]) -> None:
    e = peppered_moth
    names = ("FIRST_YEAR", "LAST_YEAR", "LEAST_START", "MOST_START", "MOST_SOOTY", "LEAST_CLEAN")
    more = ("MOST_NEWCOMERS", "CALDY_FIRST_YEAR", "CALDY", "RACE_YEARS")
    out["moth"] = {
        "constants": {name: getattr(e, name) for name in (*names, *more)},
        "places": [
            {
                "place": asdict(place),
                "run": e.run(place)[::25],
                "years": [{"year": year, "figures": asdict(e.figures(place, year))} for year in MOTH_YEARS],
            }
            for place in MOTH_PLACES
        ],
        "race": [
            {"recessive": recessive, "shares": [e.race(recessive)[year] for year in (0, 1, 16, 100, 2020, 3000)]}
            for recessive in (False, True)
        ],
    }


#: A helper with only two hands: the page's bench, half busy, with fructose, the sliders'
#: ends, one helper and the most there are; each followed to these seconds in turn.
ENZYME_BENCHES = (
    (2.0, 12, 0.0),
    (16.7, 24, 0.0),
    (16.7, 12, 58.8),
    (512.0, 24, 0.0),
    (1.0, 24, 300.0),
    (333.0, 1, 91.0),
    (1024.0, 48, 1000.0),
)
ENZYME_STOPS = (0.0, 0.5, 5.0, 60.0)


def _enzyme_cases(out: dict[str, Any]) -> None:
    g = enzyme_kinetics

    def shifts(bench: Any) -> list[dict[str, Any]]:
        shift, seen = g.begin(bench, g.EXHIBIT_SEED), []
        for stop in ENZYME_STOPS:
            shift = g.advance(bench, shift, stop)
            seen.append(asdict(shift))
        return seen

    names = ("KM_MM", "KF_MM", "KG_MM", "CONST_PER_MIN", "SPLIT_PER_S", "LET_GO_PER_S", "RIVAL_OFF_PER_S")
    names += ("LEAST_SUGAR", "MOST_SUGAR", "MOST_FRUCTOSE", "MOST_HELPERS", "MOST_S", "EMPTY", "BUSY", "BLOCKED")
    out["enzyme"] = {
        "constants": {name: getattr(g, name) for name in names},
        "seed": g.EXHIBIT_SEED,
        "benches": [
            {"bench": asdict(b), "figures": asdict(g.figures(b)), "shifts": shifts(b)}
            for b in (g.Bench(*bench) for bench in ENZYME_BENCHES)
        ],
        "jars": [
            {
                "start_mm": start,
                "readings": readings,
                "minutes": [[share, g.jar_minutes(start, share)] for share in (0.0, 0.1, 0.5, 0.9, 0.99)],
            }
            for start, readings in g.JARS.values()
        ],
    }


#: Why one gets tired: the page's week and the checks'; a nap that is not taken, for the
#: pressure is still under the lower threshold, one cut short by it, one that ends past
#: the upper; shifts one to five; flights both ways; no clock and a strong one; sleepers
#: at the bounds. Each with its stretches, its figures and what the hours show.
SLEEPERS: tuple[dict[str, Any], ...] = (
    {},
    {"what": "usual"},
    {"what": "usual", "swing": 0.0},
    {"what": "awake", "awake_h": 24.0},
    {"what": "awake", "awake_h": 90.0},
    {"what": "awake", "awake_h": 0.0},
    {"what": "nap"},
    {"what": "nap", "nap_at": 8.0, "nap_h": 2.0},
    {"what": "nap", "nap_at": 12.0, "nap_h": 3.0},
    {"what": "nap", "nap_at": 21.0, "nap_h": 0.1, "rise_h": 10.0},
    {"what": "shift"},
    {"what": "shift", "nights": 5.0, "rise_h": 24.0, "swing": 0.2},
    {"what": "shift", "nights": 1.0},
    {"what": "flight"},
    {"what": "flight", "zones": -6.0},
    {"what": "flight", "zones": -12.0, "fall_h": 6.0},
    {"what": "flight", "zones": 2.5, "swing": 0.25},
    {"what": "awake", "rise_h": 40.0, "fall_h": 10.0, "swing": 0.25},
    {"what": "usual", "rise_h": 10.0, "fall_h": 2.0, "swing": 0.05},
)
SLEEP_HOURS = (0.0, 7.0, 31.5, 36.0, 40.0, 53.0, 60.0, 71.25, 100.0, 144.0, 168.0)


def _sleep_cases(out: dict[str, Any]) -> None:
    e = sleep_two_process

    def one(sleeper: Any) -> dict[str, Any]:
        stretches = e.week(sleeper)
        return {
            "sleeper": asdict(sleeper),
            "stretches": [asdict(x) for x in stretches],
            "figures": asdict(e.figures(sleeper)),
            "hours": [
                [
                    t,
                    e.pressure(sleeper, stretches, t),
                    e.upper(sleeper, t),
                    e.lower(sleeper, t),
                    e.lag(sleeper, t),
                    e.sleepiness(sleeper, stretches, t),
                ]
                for t in SLEEP_HOURS
            ],
        }

    names = ("UPPER", "LOWER", "SHARES", "PHASE_H", "DAYS", "SETTLING_DAYS", "LANDING_H", "SHIFT_FROM_H")
    names += ("SHIFT_TO_H", "DISTURBANCES", "MEASURED")
    sleepers = [e.Sleeper(**change) for change in SLEEPERS]
    out["sleep"] = {
        "constants": {name: getattr(e, name) for name in names},
        "weeks": [one(sleeper) for sleeper in sleepers],
        "displaced": [
            [asdict(sleeper), [[h, e.displaced(sleeper, h)] for h in (0.0, 16.0, 24.0, 31.5, 32.0, 40.0, 90.0)]]
            for sleeper in (sleepers[0], sleepers[2], sleepers[11], sleepers[17])
        ],
        "misses": e.misses(sleepers[0]),
    }


#: Reckoning with switches: from one setting (A, B, the ninth switch) to the next,
#: the longest way with and without the ninth, Leibniz's sums thrown at once, a
#: carry taken back, a change that carries nothing; widths and seeds of the wider row.
ADDER_CHANGES = (
    ((15, 0, 0), (15, 1, 0)),
    ((14, 0, 1), (15, 0, 1)),
    ((0, 0, 0), (6, 7, 0)),
    ((0, 0, 0), (5, 11, 0)),
    ((15, 1, 0), (15, 0, 0)),
    ((8, 0, 0), (8, 1, 0)),
    ((7, 3, 0), (7, 12, 1)),
)
ADDER_WIDE = ((1, 0), (4, 7), (24, 1), (32, 3), (40, 1946), (40, 1947), (64, 0), (64, 2**32 - 1))


def _adder_cases(out: dict[str, Any]) -> None:
    e = binary_adder

    def bits(setting: tuple[int, int, int]) -> tuple[Any, Any, int]:
        a, b, one = setting
        return e.digits(a, e.PLACES), e.digits(b, e.PLACES), one

    out["adder"] = {
        "constants": {name: getattr(e, name) for name in ("PLACES", "MOST_WIDTH")},
        "builds": {name: asdict(made) for name, made in e.BUILDS.items()},
        "figures": [
            [a, b, one, asdict(e.figures(e.Switches(a, b, one)))]
            for a in range(16)
            for b in range(16)
            for one in (0, 1)
        ],
        "runs": [
            [build, list(before), list(after), e.run(build, e.settled(build, *bits(before)), *bits(after))]
            for build in e.BUILDS
            for before, after in ADDER_CHANGES
        ],
        "wide": [[width, seed, asdict(e.wide(width, seed))] for width, seed in ADDER_WIDE],
        "mean": [[width, e.mean_longest(width)] for width in range(1, e.MOST_WIDTH + 1)],
    }


#: How blood loads oxygen: at rest, in a working muscle, breathing hard, on the
#: Jungfraujoch and on Everest, there also with too little breath for any oxygen;
#: the foetus's blood, myoglobin and single seats; the tissue's pressure above the
#: lung's; the engine's corners. Each with its figures and its curve in the tissue.
OXYGEN_BLOODS = (
    oxygen_binding.Blood(),
    oxygen_binding.Blood(tissue_mmhg=20.0, tissue_ph=7.2),
    oxygen_binding.Blood(breathing=2.0),
    oxygen_binding.Blood(height_m=3454.0),
    oxygen_binding.Blood(3454.0, 1.5, 20.0, 7.2),
    oxygen_binding.Blood(height_m=8848.0),
    oxygen_binding.Blood(8848.0, 40.0 / 7.5, 20.0),
    oxygen_binding.Blood(height_m=5500.0, tissue_mmhg=60.0),
    oxygen_binding.Blood(p50_mmhg=19.0),
    oxygen_binding.Blood(p50_mmhg=2.39, hill=1.0, bohr=0.0),
    oxygen_binding.Blood(hill=1.0, bohr=0.0),
    oxygen_binding.Blood(9000.0, 8.0, 0.5, 6.8, 100.0, 4.0, 3.0),
    oxygen_binding.Blood(0.0, 1.0, 150.0, 7.4, 1.0, 1.0, 0.0),
)
OXYGEN_PRESSURES = (0.0, 0.5, 9.0, 20.0, 26.6, 40.0, 104.0, 1000.0)


def _oxygen_cases(out: dict[str, Any]) -> None:
    g = oxygen_binding
    out["oxygen"] = {
        "constants": {name: getattr(g, name) for name in ("BOHR", "FULL_ML")},
        "bloods": [
            {
                "blood": asdict(b),
                "figures": asdict(g.figures(b)),
                "p50": g.shifted_p50(b),
                "curve": [[p, g.saturation(p, g.shifted_p50(b), b.hill)] for p in OXYGEN_PRESSURES],
            }
            for b in OXYGEN_BLOODS
        ],
        "standard": [[p, g.severinghaus(p)] for p in OXYGEN_PRESSURES],
    }


#: How long the coffee lasts: the page's three cups; a single cup; a cup in the
#: afternoon, as the checks read it; the uptake reported as 0.33 a minute; a long
#: half-life, where the same day piles up; small cups, which never reach the dose
#: that costs sleep; an early bedtime, before the last cup; no cups at all and
#: cups without caffeine; a light drinker with little water; eight cups of 400 mg.
#: Each with its figures, and the blood, the body and the day repeated at thirteen hours.
DOSE_DAYS = (
    caffeine_kinetics.Day(),
    caffeine_kinetics.Day(cups=1),
    caffeine_kinetics.Day(cups=1, first_h=16.0),
    caffeine_kinetics.Day(absorb_per_h=19.8),
    caffeine_kinetics.Day(half_life_h=11.5),
    caffeine_kinetics.Day(mg=20.0, cups=2),
    caffeine_kinetics.Day(bed_h=12.0),
    caffeine_kinetics.Day(cups=0),
    caffeine_kinetics.Day(mg=0.0),
    caffeine_kinetics.Day(mass_kg=30.0, volume_l_per_kg=0.3, half_life_h=1.5, absorb_per_h=0.5),
    caffeine_kinetics.Day(cups=8, mg=400.0, first_h=24.0, every_h=12.0, bed_h=30.0),
)
DOSE_HOURS = (0.0, 7.0, 7.75, 11.0, 13.0, 16.0, 19.0, 19.75, 23.0, 26.0, 30.0, 48.0, 72.0)


def _dose_cases(out: dict[str, Any]) -> None:
    g = caffeine_kinetics
    names = ("VOLUME_L_PER_KG", "REACHES", "HALF_LIFE_H", "ABSORB_PER_H", "WAKEFUL_MG", "DAY_H", "MOST_H")
    out["dose"] = {
        "constants": {name: getattr(g, name) for name in names},
        "days": [
            {
                "day": asdict(d),
                "figures": asdict(g.figures(d)),
                "cups": list(g.cup_hours(d)),
                "water_l": g.water_l(d),
                "break_down_per_h": g.break_down_per_h(d),
                "hours": [[h, g.blood_mg_per_l(d, h), g.body_mg(d, h), g.settled_mg_per_l(d, h)] for h in DOSE_HOURS],
            }
            for d in DOSE_DAYS
        ],
    }


#: Seeing sharply: the page's short-sighted eye at the book and at the mountain, in
#: its glass, through a pinhole; eyes that fit at ten, thirty and sixty, the last with
#: and without its reading glass; a long-sighted one young and old, whom nothing is
#: sharp; the engine's corners. Each with its figures and what it sees half accommodated.
EYE_EYES = (
    eye_accommodation.Eye(),
    eye_accommodation.Eye(looks_at="mountain"),
    eye_accommodation.Eye(glass_d=-4.0, looks_at="mountain"),
    eye_accommodation.Eye(glass_d=-4.0),
    eye_accommodation.Eye(pupil_mm=1.0, looks_at="mountain"),
    eye_accommodation.Eye(extra_mm=0.0, age=10.0, book_m=0.07),
    eye_accommodation.Eye(extra_mm=0.0),
    eye_accommodation.Eye(extra_mm=0.0, age=60.0),
    eye_accommodation.Eye(extra_mm=0.0, age=60.0, glass_d=3.75),
    eye_accommodation.Eye(age=60.0),
    eye_accommodation.Eye(extra_mm=-1.0, looks_at="mountain"),
    eye_accommodation.Eye(extra_mm=-1.0, age=60.0),
    eye_accommodation.Eye(extra_mm=0.0, glass_d=0.25, looks_at="mountain"),
    eye_accommodation.Eye(4.0, 80.0, -12.0, 2.0, 8.0, "mountain"),
    eye_accommodation.Eye(-2.0, 80.0, 12.0, 0.07, 5.0, "book"),
)


def _eye_cases(out: dict[str, Any]) -> None:
    g = eye_accommodation
    names = ("POWER_D", "INDEX", "SURFACE_MM", "LENGTH_MM", "VERTEX_M", "SHARP_D", "MOON_ARCMIN", "MOST_GLASS_D")
    constants = {name: getattr(g, name) for name in names}
    out["eye"] = {
        "constants": {**constants, "COMPANY": {name: asdict(e) for name, e in g.COMPANY.items()}},
        "eyes": [
            {
                "eye": asdict(e),
                "figures": asdict(g.figures(e)),
                "half": [asdict(seen) for seen in g.look(e, g.used_d(e) / 2)],
                "lens": list(g.lens_shape(g.used_d(e))),
                "window": list(g.window_d(e)),
            }
            for e in EYE_EYES
        ],
    }


#: The island drifts away: the page's start, the check cases' settings, one of every verdict
#: and the bounds' corners.
HAWAII_SLIDES = (
    hotspot_track.Slide(),
    hotspot_track.Slide(122.0, 304.0, 0.0, "islands"),
    hotspot_track.Slide(160.0, 304.0, 0.0, "islands"),
    hotspot_track.Slide(120.0, 360.0, 0.0, "islands"),
    hotspot_track.Slide(88.0, 270.0, 0.0, "hawaiian"),
    hotspot_track.Slide(86.0, 299.0, 0.0, "hawaiian"),
    hotspot_track.Slide(72.0, 299.0, 90.0, "hawaiian"),
    hotspot_track.Slide(82.0, 299.0, 0.0, "whole"),
    hotspot_track.Slide(82.0, 299.0, 60.0, "whole"),
    hotspot_track.Slide(20.0, 360.0, 90.0, "whole"),
)


def _hawaii_cases(out: dict[str, Any]) -> None:
    h = hotspot_track
    names = ("EARTH_KM", "TURN_MA", "VOLCANOES", "REACHES", "VIEWS", "SLOWEST", "FASTEST", "LEAST_AZIMUTH")
    names += ("MOST_AZIMUTH", "MOST_TURN", "LIFE_YR", "NAIL_MM_YR", "STATIONS", "SUMMITS", "SPEED_OFF")
    names += ("AZIMUTH_OFF", "TURN_OFF")
    out["hawaii"] = {
        "constants": {name: getattr(h, name) for name in names},
        "slides": [
            {
                "slide": asdict(one),
                "figures": h.figures(one)._asdict(),
                "verdict": h.verdict(one),
                "places": [
                    [age, now, h.place(one, age, now)]
                    for age, now in ((0.0, 0.0), (5.1, 0.0), (38.7, 10.0), (64.7, 0.0), (64.7, 20.0), (64.7, 50.0))
                ],
            }
            for one in HAWAII_SLIDES
        ],
        "best": [asdict(h.best(reach)) for reach in h.VIEWS],
        "oldest": [h.oldest_ma(reach) for reach in h.VIEWS],
        "lines": {reach: h.line(reach)._asdict() for reach in h.REACHES},
        "stations": {name: h.satellite(name) for name in h.STATIONS},
        "map": [[v.lat, v.lon, h.on_map(v.lat, v.lon)] for v in h.VOLCANOES if v.lat is not None],
        "summits": [[a, h.summit_m(a)] for a in (0.0, 0.2, 0.375, 2.0, 5.1, 30.0, 64.7, 70.0)],
    }


#: The planet that turns back: the page's loop, Mars near and far, Jupiter's and Venus's
#: next, and the first and last days of each; the sky on five days, away from the
#: standstills, whose speed is naught but for the last bits.
RETROGRADE_LOOKS = (
    retrograde_loop.Look(),
    retrograde_loop.Look("mars", 1335.0),
    retrograde_loop.Look("mars", 13_042.0),
    retrograde_loop.Look("jupiter", 9903.0),
    retrograde_loop.Look("venus", 9793.0),
    *(retrograde_loop.Look(p, d) for p in retrograde_loop.PLANETS for d in (-36_525.0, 17_000.0)),
)


def _retrograde_cases(out: dict[str, Any]) -> None:
    r = retrograde_loop
    names = ("ELEMENTS", "PLANETS", "CENTURY_D", "STEP_D", "SEARCH_STEPS", "HALVINGS", "KEPLER_STEPS")
    names += ("LEAST_DAY", "MOST_DAY", "STARS", "OBLIQUITY")
    out["retrograde"] = {
        "constants": {name: getattr(r, name) for name in names},
        "loops": [{"look": asdict(look), "loop": asdict(r.loop_for(look))} for look in RETROGRADE_LOOKS],
        "sights": [
            [p, d, asdict(r.sight(p, d))] for p in r.PLANETS for d in (-36_525.0, 0.0, 9781.0, 9911.0, 17_000.0)
        ],
        "places": [[name, d, r.place(name, d)] for name in r.ELEMENTS for d in (-20_000.0, 9871.5)],
        "circles": {p: asdict(r.circles(p)) for p in r.PLANETS},
        "stars": {name: r.star(name) for name in r.STARS},
    }


#: Everything flies away from us: the page's look, another home with its galaxies' own
#: motions, the corner home furthest back at the largest constant, and the engine's ends.
HUBBLE_LOOKS = (
    expanding_universe.Look(),
    expanding_universe.Look(home=218, own_km_s=300.0),
    expanding_universe.Look(home=312, h0=80.0, own_km_s=150.0, ago_gyr=8.0, line=700.0),
    expanding_universe.Look(home=285, h0=50.0, ago_gyr=3.7, line=50.0),
)


def _hubble_cases(out: dict[str, Any]) -> None:
    u = expanding_universe
    names = ("PLANCK", "CEPHEIDS", "EARTH_GYR", "HALF_MPC", "REACH_MPC", "LEAST_H0", "MOST_H0", "MOST_OWN")
    names += ("MOST_AGO", "LEAST_LINE", "MOST_LINE")
    field, points = u.field(), u.hubbles()
    out["hubble"] = {
        "constants": {name: getattr(u, name) for name in names},
        "nebulae": u.NEBULAE,
        "count": len(field),
        "field": [[i, asdict(field[i])] for i in range(0, len(field), 37)],
        "homes": u.homes(),
        "looks": [
            {"look": asdict(k), "seen": [asdict(s) for s in u.seen(k)[::9]], "figures": asdict(u.figures(k))}
            for k in HUBBLE_LOOKS
        ],
        "scales": [[h, t, u.scale(h, t)] for h in (50.0, 67.4, 73.04, 80.0) for t in (0.0, 0.05, 3.0, 8.0)],
        "rates": [[h, a, u.rate(h, a)] for h in (50.0, 80.0) for a in (0.4, 0.75, 1.0)],
        "ages": [[h, u.age_gyr(h), u.hubble_gyr(h)] for h in (50.0, 67.4, 80.0, 500.0)],
        "fit": u.fit(points),
        "misfits": [[k, u.misfit(points, k)] for k in (50.0, 200.0, 424.0, 700.0)],
    }


def _matching_cases(out: dict[str, Any]) -> None:
    """Who goes with whom: the checks' lists and drawn ones of every size, both sides asking
    round by round; every placing of three who would rather, some with places empty."""
    m = stable_matching
    drawings = [(n, seed) for n in range(m.LEAST, m.MOST + 1) for seed in (0, 349, 2**32 - 1)]
    everyone = [*m.EXAMPLES.values(), *(m.drawn(n, seed) for n, seed in drawings)]
    tables = []
    for wishes in everyone:
        walks = {}
        for side in m.SIDES:
            walk = [m.begin(len(wishes.firms))]
            while (after := m.answered(wishes, side, walk[-1])) != walk[-1]:
                walk.append(after)
            walks[side] = {
                "asks": [m.asks(wishes, side, asking) for asking in walk],
                "walk": [asdict(asking) for asking in walk],
                "placings": [m.placing_of(side, asking) for asking in walk],
            }
        tables.append({"wishes": asdict(wishes), "stable": m.stable(wishes), "walks": walks})
    five = m.drawn(5, 349)
    by_hand = [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0), (2, 0, -1, 4, 3), (-1, 3, -1, 0, -1), (-1,) * 5]
    out["matching"] = {
        "constants": {name: getattr(m, name) for name in ("LEAST", "MOST", "NOBODY", "SIDES", "CROWDS")},
        "drawings": drawings,
        "examples": list(m.EXAMPLES),
        "tables": tables,
        "by_hand": [{"placing": p, "rather": m.rather(five, p), "places": m.places(five, p)} for p in by_hand],
        "crowds": [[n, *m.crowd(n)] for n in m.CROWDS],
    }


#: The pattern behind the crystal: the page's start; every arrangement once small and once at the
#: widest; the shortest wave, one longer than any dot of salt needs, green light.
CRYSTAL_SETUPS = (
    crystal_diffraction.Setup(),
    crystal_diffraction.Setup("graphite", 70.0, 1.0),
    crystal_diffraction.Setup("graphite", width_nm=5.0),
    crystal_diffraction.Setup("quasi", 200.0, 5.0),
    crystal_diffraction.Setup("quasi", width_nm=1.3),
    crystal_diffraction.Setup("glass", width_nm=5.0),
    crystal_diffraction.Setup("glass", 300.0, 1.0),
    crystal_diffraction.Setup("salt", 600.0, 2.0),
    crystal_diffraction.Setup("salt", crystal_diffraction.GREEN_PM, 3.0),
)


def _bragg_cases(out: dict[str, Any]) -> None:
    """The glass atom by atom; every setup's figures, its film along four directions and the way up to a
    dot; the angles, the crystal's turn and the ray there and back; the rows one behind another."""
    e = crystal_diffraction
    names = ("CELL_PM", "BOND_PM", "EDGE_PM", "GLASS_PM", "COPPER_PM", "GREEN_PM", "SPOKES", "RINGS")
    names += ("LEAST_PM", "MOST_PM", "LEAST_NM", "MOST_NM")
    grains = []
    for setup in CRYSTAL_SETUPS:
        grain = e.atoms(setup)
        step = 2 / setup.wavelength_pm / e.RINGS
        start = (0.31 / setup.wavelength_pm, 0.4 / setup.wavelength_pm)
        film = []
        for k in (0, 77, 250, 599):
            way = math.pi * k / e.SPOKES
            x, y = step * math.cos(way), step * math.sin(way)
            film.append(_string_curve([e.intensity(grain, r * x, r * y) for r in range(0, e.RINGS + 1, 12)]))
        grains.append(
            {
                "setup": asdict(setup),
                "figures": asdict(e.figures(setup)),
                "film": film,
                "start": start,
                "top": asdict(e.climb(grain, setup.wavelength_pm, *start)),
            }
        )
    out["bragg"] = {
        "constants": {name: getattr(e, name) for name in names},
        "rows": {a: e.rows(a) for a in ("salt", "graphite", "quasi", "glass")},
        "glass": _string_curve([c for atom in e.atoms(e.Setup("glass", width_nm=3.0)) for c in atom]),
        "ways": {a: e.ways(a) for a in ("salt", "graphite", "quasi", "glass")},
        "detector": [
            [turned, side, _string_curve(e.detector(e.pattern(e.Setup("quasi", 200.0, 1.3)), turned, side))]
            for turned, side in ((33.33, 1), (271.7, -1))
        ],
        "grains": grains,
        "angles": [[d, w, e.deflection_deg(d, w)] for d, w in ((282.01, 154.0), (100.0, 200.0), (100.0, 201.0))],
        "turns": [[x, y, w, e.turn_deg(x, y, w)] for x, y, w in ((0.003, 0.001, 154.0), (-0.002, -0.004, 90.0))],
        "rays": [[t, a, w, e.ray(t, a, w)] for t, a, w in ((30.0, 45.0, 154.0), (200.0, -120.0, 90.0))],
        "stack": [[n, p, e.stack(n, p)] for n, p in ((2, 0.8), (5, 1.0), (20, 1.02), (1, 0.3))],
    }


#: One electron after another: the page's start, the slowest with the slits closest, the
#: fastest, the way known in part and wholly, one slit alone.
ELECTRON_SETUPS = (
    electron_interference.Setup(),
    electron_interference.Setup(volts=100.0, spacing_nm=150.0),
    electron_interference.Setup(volts=50_000.0, spacing_nm=400.0),
    electron_interference.Setup(known=0.6),
    electron_interference.Setup(volts=2000.0, known=1.0),
    electron_interference.Setup(slits="one"),
)


def _electrons_cases(out: dict[str, Any]) -> None:
    """Every setup's figures, the chances over the film and where 40 electrons land,
    from the fourth on; the wave and the speed at voltages no slider sets."""
    i = electron_interference
    names = ("H_J_S", "CHARGE_C", "ELECTRON_KG", "LIGHT_M_S", "SLIT_NM", "FILM_M", "HALF_MM", "CELLS")
    names += ("EXPOSURES", "LEAST_V", "MOST_V", "LEAST_NM", "MOST_NM", "EXHIBIT_SEED")
    films = []
    for setup in ELECTRON_SETUPS:
        found = i.chances(setup)
        dots = i.land(found, 1989, 3, 40)
        films.append(
            {
                "setup": asdict(setup),
                "figures": asdict(i.figures(setup)),
                "chances": _string_curve(found[::23]),
                "dots": dots,
                "bright": [i.is_bright(setup, x) for x, _ in dots],
            }
        )
    out["electrons"] = {
        "constants": {name: getattr(i, name) for name in names},
        "films": films,
        "waves": [[v, i.wavelength_pm(v), i.speed_km_s(v)] for v in (1.0, 511_000.0, 1e6)],
    }


#: Through the wall: the page's start, the microscope's 5 eV short, an energy exactly
#: at the top, one over it where nothing turns back, the slowest with little missing,
#: the thinnest wall under the highest, the thickest.
TUNNEL_WALLS = (
    quantum_tunnel.Wall(),
    quantum_tunnel.Wall(5.0, 10.0, 0.5),
    quantum_tunnel.Wall(5.0, 5.0, 0.5),
    quantum_tunnel.Wall(6.5, 5.0, 0.5),
    quantum_tunnel.Wall(1.0, 1.1, 0.3),
    quantum_tunnel.Wall(2.0, 10.0, 0.05),
    quantum_tunnel.Wall(9.0, 10.0, 1.0),
)
#: The walls whose wave is stepped, and after how many steps it is compared.
TUNNEL_RUNS = ((0, (0, 1, 380, 759)), (3, (595,)))


def _tunnel_cases(out: dict[str, Any]) -> None:
    """Every wall's figures and ball, the closed formula at walls no slider sets, two runs
    of the wave with where 200 electrons are found, and what a layer lets through."""
    q = quantum_tunnel
    names = ("HBAR_J_S", "HBAR_EV_FS", "ELECTRON_KG", "HBAR2_M", "SIGMA_NM", "START_NM", "END_NM", "LEFT_NM")
    names += ("RIGHT_NM", "CELL_NM", "CELLS", "FIRST", "STEP_FS", "SPREADS", "STRIPS", "TENTH_NM", "LEAST_EV")
    names += ("MOST_EV", "MOST_NM", "EXHIBIT_SEED", "BALL_KG", "BALL_SHORT_M", "BALL_WALL_M", "G0")
    runs = []
    for index, stops in TUNNEL_RUNS:
        wall = TUNNEL_WALLS[index]
        lines, psi, done = q.grid(wall), q.begin(wall), 0
        for stop in stops:
            for _ in range(stop - done):
                psi = q.step(lines, psi)
            done = stop
            found = q.chances(psi)
            row = {
                "wall": asdict(wall),
                "steps": stop,
                "chances": _string_curve(found[::16]),
                "behind": q.behind(wall, found),
            }
            runs.append({**row, "cells": q.look(found, 1981, 3, 200)})
    out["tunnel"] = {
        "constants": {name: getattr(q, name) for name in names},
        "walls": [
            {
                "wall": asdict(w),
                "figures": asdict(q.figures(w)),
                "steps": q.run_steps(w),
                "balls": [[t, q.ball_nm(w, t)] for t in (0.0, 5.0, 7.7, 8.0, 15.0)],
            }
            for w in TUNNEL_WALLS
        ],
        "through": [
            [*at, q.through(*at)] for at in ((3.0, 4.2, 0.0), (0.5, 4.0, 0.33), (8.0, 0.0, 1.0), (4.0, 5.0, 1.1))
        ],
        "layers": [[missing, q.layer_share(missing)] for missing in (0.5, 1.0, 5.0)],
        "runs": runs,
    }


def _seats_cases(out: dict[str, Any]) -> None:
    """There are no half seats: every council of the page's start and the checks', lists that
    stand equal, one alone with votes, and a big one beside three small ones; three sizes of
    each real table; whom each rule favours."""
    a = seat_apportionment
    votes = [
        *((780, 410, 190, 120), (600, 600, 200, 0), (1000, 800, 300, 200)),
        *((250, 250, 250, 250), (10, 0, 0, 0), (1000, 70, 60, 50), (10, 990, 10, 500)),
    ]
    names = ("METHODS", "MOST_VOTES", "MOST_SEATS")
    out["seats"] = {
        "constants": {name: getattr(a, name) for name in names},
        "lists": [
            {
                "votes": v,
                "shares": a.shares(v, 37),
                "sizes": {method: [asdict(size) for size in a.sizes(method, v)] for method in a.METHODS},
            }
            for v in votes
        ],
        "states": [[seats, [asdict(place) for place in a.states(seats)]] for seats in (275, 299, 300, 350)],
        "cantons": [[seats, [asdict(place) for place in a.cantons(seats)]] for seats in (100, 200, 202, 203, 300)],
        "bias": {method: asdict(a.bias(method)) for method in a.METHODS},
    }


#: Why it is colder on the mountain: the page's climb from Zürich over the
#: Säntis; clear all the way, the cloud base above the crest; saturated in the
#: valley; a summer's day; the engine's corners, saturated at 40 °C over 100 m
#: and dry at −20 °C from 2000 to 5000 m; a cloud a few metres under the crest;
#: an odd one. Each with its figures, its profile and the parcel at nine points
#: of its way; the saturated rate at five temperatures and three pressures, the
#: pressure at six heights, the vapour and its dew point.
MOUNTAIN_CLIMBS = (
    lapse_rate.Climb(),
    lapse_rate.Climb(valley_m=0.0, crest_m=1000.0, temp_c=20.0, humidity_pct=30.0),
    lapse_rate.Climb(humidity_pct=100.0),
    lapse_rate.Climb(valley_m=273.0, crest_m=3000.0, temp_c=25.0, humidity_pct=70.0),
    lapse_rate.Climb(valley_m=0.0, crest_m=100.0, temp_c=40.0, humidity_pct=100.0),
    lapse_rate.Climb(valley_m=2000.0, crest_m=5000.0, temp_c=-20.0, humidity_pct=5.0),
    lapse_rate.Climb(valley_m=500.0, crest_m=1100.0, temp_c=10.0, humidity_pct=72.1),
    lapse_rate.Climb(valley_m=123.4, crest_m=4321.0, temp_c=-7.7, humidity_pct=55.5),
)
MOUNTAIN_WAYS = (0.0, 0.1, 0.25, 0.5, 0.999, 1.0, 1.3, 1.75, 2.0)
MOUNTAIN_TEMPS = (-40.0, -20.0, 0.0, 20.0, 40.0)
MOUNTAIN_PRESSURES = (101_325.0, 70_000.0, 50_000.0)
MOUNTAIN_HEIGHTS = (0.0, 556.0, 1000.0, 2502.0, 5000.0, 11_000.0)


def _mountain_cases(out: dict[str, Any]) -> None:
    m = lapse_rate
    names = ("KELVIN", "G0", "C_PD", "L_V", "R_SD", "R_SW", "EPSILON", "MAGNUS_PA", "MAGNUS_B", "MAGNUS_C")
    names += ("SEA_PA", "SEA_K", "STANDARD_LAPSE_K_M", "MOLAR_KG_KMOL", "GAS_J_KMOL_K", "TOP_M", "ESPY_M_K")
    names += ("STEP_M", "HALVINGS", "VALLEY_M", "CREST_M", "TEMP_C", "HUMIDITY_PCT", "VALLEY_RANGE", "CREST_RANGE")
    names += ("LEAST_RISE_M", "TEMP_RANGE", "HUMIDITY_RANGE")

    def one(c: Any) -> dict[str, Any]:
        return {
            "climb": asdict(c),
            "figures": asdict(m.figures(c)),
            "profile": thin(asdict(m.profile(c))),
            "ways": [[w, asdict(m.parcel_at(c, w))] for w in MOUNTAIN_WAYS],
            "start_ratio": m.start_ratio(c),
            "lee_ratio": m.lee_ratio(c),
        }

    out["mountain"] = {
        "constants": {name: getattr(m, name) for name in names},
        "climbs": [one(c) for c in MOUNTAIN_CLIMBS],
        "moist": [[t, p, m.moist_lapse_k_m(t, p)] for t in MOUNTAIN_TEMPS for p in MOUNTAIN_PRESSURES],
        "pressures": [[z, m.pressure_pa(z)] for z in MOUNTAIN_HEIGHTS],
        "vapour": [[t, m.saturation_pa(t), m.dew_point_c(m.saturation_pa(t))] for t in MOUNTAIN_TEMPS],
    }


#: Where did the earth shake?: the page's quake, read exactly and to the second;
#: shallow in the west and deep in the south-east; under Lac de Senin 33 km deep
#: and half a km from it at the surface; the map's corners at the speeds' ends, the deepest
#: and the strongest, the weakest read to two seconds; an odd one read to half a
#: second. Each with its figures, its wave fronts at eight moments and where each
#: pair of circles crosses; the reading, the swings and magnitudes, the fronts,
#: the crossings, the factor and a line of stations at their edges.
QUAKE_SENIN = earthquake.station_km(earthquake.STATIONS[2])
QUAKE_SETS = (
    earthquake.Quake(),
    earthquake.Quake(reading_s=1.0),
    earthquake.Quake(east_km=-40.0, north_km=30.0, depth_km=0.0),
    earthquake.Quake(east_km=60.0, north_km=-30.0, depth_km=30.0),
    earthquake.Quake(east_km=QUAKE_SENIN[0], north_km=QUAKE_SENIN[1], depth_km=33.0),
    earthquake.Quake(east_km=QUAKE_SENIN[0] + 0.3, north_km=QUAKE_SENIN[1] - 0.4, depth_km=0.0, magnitude=0.0),
    earthquake.Quake(east_km=175.0, north_km=115.0, depth_km=50.0, magnitude=7.0, vp_km_s=8.0, vs_km_s=4.0),
    earthquake.Quake(
        east_km=-175.0, north_km=-115.0, depth_km=12.3, magnitude=-1.0, vp_km_s=4.0, vs_km_s=3.2, reading_s=2.0
    ),
    earthquake.Quake(
        east_km=33.3, north_km=-77.7, depth_km=5.5, magnitude=2.5, vp_km_s=6.5, vs_km_s=3.75, reading_s=0.5
    ),
)
QUAKE_MOMENTS = (0.0, 1.0, 1.379, 5.0, 12.0, 20.86, 38.0, 100.0)
QUAKE_CIRCLES = (
    ((0.0, 0.0), 10.0, (0.0, 0.0), 10.0),
    ((0.0, 0.0), 10.0, (30.0, 0.0), 10.0),
    ((0.0, 0.0), 30.0, (5.0, 0.0), 10.0),
    ((0.0, 0.0), 10.0, (20.0, 0.0), 10.0),
    ((-3.5, 7.25), 12.5, (8.0, -1.0), 9.75),
    ((28.99, 63.29), 70.08, (-68.55, -48.55), 84.39),
)


def _quake_cases(out: dict[str, Any]) -> None:
    e = earthquake
    names = ("VP_KM_S", "VS_KM_S", "ML_LOG", "ML_PER_KM", "ML_CONSTANT", "WOOD_ANDERSON", "NEAREST_KM", "EARTH_KM")
    names += ("MIDDLE_LAT_DEG", "MIDDLE_LON_DEG", "MAP_EAST_KM", "MAP_NORTH_KM", "DEEPEST_KM", "LEAST_MAGNITUDE")
    names += ("MOST_MAGNITUDE", "VP_RANGE", "VS_RANGE", "MOST_SHARE", "MOST_READING_S", "SQUARE_ROUNDING")

    def pairs(f: Any) -> list[Any]:
        at = [((r.east_km, r.north_km), r.distance_km) for r in f.readings]
        return [[i, j, e.crossings(*at[i], *at[j])] for i, j in ((0, 1), (0, 2), (1, 2))]

    def one(q: Any) -> dict[str, Any]:
        f = e.figures(q)
        fronts = [
            [t, e.front_km(t, q.vp_km_s, q.depth_km), e.front_km(t, q.vs_km_s, q.depth_km)] for t in QUAKE_MOMENTS
        ]
        return {"quake": asdict(q), "figures": asdict(f), "fronts": fronts, "crossings": pairs(f)}

    swings = [[m, r, e.amplitude_nm(m, r)] for m in (-1.0, 0.0, 3.3, 7.0) for r in (0.0, 0.5, 1.0, 17.0, 100.0, 600.0)]
    out["quake"] = {
        "constants": {name: getattr(e, name) for name in names},
        "stations": [[asdict(s), e.station_km(s)] for s in e.STATIONS],
        "sets": [one(q) for q in QUAKE_SETS],
        "readings": [
            [lag, step, e.read_lag_s(lag, step)]
            for lag in (0.0, 0.25, 0.49, 0.5, 0.51, 1.5, 2.5, 8.774, 100.25)
            for step in (0.0, 0.5, 1.0, 2.0)
        ],
        "swings": [[m, r, a, e.magnitude_of(a, r)] for m, r, a in swings],
        "fronts": [[t, v, h, e.front_km(t, v, h)] for t, v, h in ((0.0, 5.8, 0.0), (1.0, 5.8, 5.8), (1.0, 5.8, 6.0))],
        "crossings": [[a, ra, b, rb, e.crossings(a, ra, b, rb)] for a, ra, b, rb in QUAKE_CIRCLES],
        "factors": [
            [vp, vs, e.lag_factor_km_s(vp, vs)] for vp, vs in ((5.8, 3.36), (8.0, 4.0), (4.0, 3.2), (6.5, 3.75))
        ],
        "line": e.locate(((0.0, 0.0), (10.0, 0.0), (25.0, 0.0)), (5.0, 7.0, 9.0)),
    }


#: Why winter is cold: the page's Winterthur on 3 January, at both solstices and
#: an equinox; Tromsø in its polar night and day; Sydney, Quito, both poles and
#: the pole at the equinox; an upright axis, the steepest, an odd one, the
#: polar circle, a pole under an upright axis, lit by nothing all year. Each with
#: its figures, the year's among them; the sun at seven
#: moments; the sky at seven hour angles for seven suns; the rise at the edges;
#: the light; the calendar, crossings and apsides; four years as curves.
SEASONS_PLACES = (
    seasons.Place(),
    seasons.Place(day=172.0),
    seasons.Place(day=355.0),
    seasons.Place(day=79.0),
    seasons.Place(latitude_deg=69 + 40 / 60 + 33 / 3600, day=355.0),
    seasons.Place(latitude_deg=69 + 40 / 60 + 33 / 3600, day=172.0),
    seasons.Place(latitude_deg=-(33 + 52 / 60 + 4 / 3600), day=3.0),
    seasons.Place(latitude_deg=-(13 / 60 + 12 / 3600), day=200.0),
    seasons.Place(latitude_deg=90.0, day=172.0),
    seasons.Place(latitude_deg=-90.0, day=172.0),
    seasons.Place(latitude_deg=90.0, day=80.0),
    seasons.Place(day=100.0, tilt_deg=0.0),
    seasons.Place(latitude_deg=60.0, day=1.0, tilt_deg=45.0),
    seasons.Place(latitude_deg=12.34, day=365.0, tilt_deg=31.7),
    seasons.Place(latitude_deg=66.56, day=355.0),
    seasons.Place(latitude_deg=-90.0, day=250.0, tilt_deg=0.0),
)
SEASONS_SKIES = (
    (47.4989, 23.44),
    (47.4989, -23.44),
    (69.68, -3.0),
    (90.0, 10.0),
    (-33.87, -23.0),
    (0.0, 0.0),
    (89.9, -45.0),
)
SEASONS_HOURS = (-180.0, -123.4, -60.0, 0.0, 45.0, 90.0, 179.0)
SEASONS_HORIZONS = (-0.833, 0.0, 5.0)
SEASONS_YEARS = ((47 + 29 / 60 + 56 / 3600, 23.44), (47 + 29 / 60 + 56 / 3600, 0.0), (90.0, 23.44), (-33.87, 45.0))


def _seasons_cases(out: dict[str, Any]) -> None:
    s = seasons
    names = ("YEAR", "YEAR_START_N", "YEAR_DAYS", "MEAN_LONGITUDE_DEG", "LONGITUDE_RATE_DEG", "MEAN_ANOMALY_DEG")
    names += ("ANOMALY_RATE_DEG", "CENTRE_1_DEG", "CENTRE_2_DEG", "DISTANCE_0_AU", "DISTANCE_1_AU", "DISTANCE_2_AU")
    names += ("AU_KM", "TILT_DEG", "MOST_TILT_DEG", "RISE_DEG", "SOLAR_W_M2", "WINTERTHUR_DEG", "START_DAY", "HALVINGS")

    def columns(lat: float, tilt: float) -> dict[str, Any]:
        days = s.year(lat, tilt)
        keys = ("declination_deg", "noon_altitude_deg", "day_h", "insolation_w_m2")
        return {key: thin([getattr(d, key) for d in days]) for key in keys}

    out["seasons"] = {
        "constants": {name: getattr(s, name) for name in names},
        "places": [{"place": asdict(p), "figures": asdict(s.figures(p))} for p in SEASONS_PLACES],
        "suns": [[n, asdict(s.sun(n))] for n in (0.0, 2408.75, 9497.0, 9499.26, 9680.5, -1234.5, 18262.0)],
        "sky": [[lat, dec, h, asdict(s.sky_point(lat, dec, h))] for lat, dec in SEASONS_SKIES for h in SEASONS_HOURS],
        "rises": [
            [lat, dec, h0, s.rise_hour_angle_deg(lat, dec, h0), s.day_hours(lat, dec, h0)]
            for lat, dec in SEASONS_SKIES
            for h0 in SEASONS_HORIZONS
        ],
        "light": [
            [lat, dec, r, s.daily_insolation_w_m2(lat, dec, r), s.noon_w_m2(lat, dec, r)]
            for lat, dec in SEASONS_SKIES
            for r in (0.98329, 1.0, 1.01671)
        ],
        "spreads": [[a, s.spread_m2(a)] for a in (-3.0, 0.0, 0.5, 19.06, 30.0, 65.94, 90.0)],
        "calendar": asdict(s.calendar()),
        "crossings": [
            [t, a, s.crossing_n(t, a)] for t, a in ((0.0, 9496.5), (90.0, 9500.0), (270.0, 0.0), (123.4, -500.0))
        ],
        "apsides": [[g, a, s.apsis_n(g, a)] for g, a in ((0.0, 9496.5), (180.0, 9496.5), (0.0, 9499.5), (45.6, -77.0))],
        "years": [[lat, tilt, columns(lat, tilt), asdict(s.year_figures(lat, tilt))] for lat, tilt in SEASONS_YEARS],
    }


#: Ebb and flow: the page's sky; new, full and half moon both ways; the moon
#: alone and the sun alone (a high water at the clock's start); both at their
#: nearest and at their farthest; an odd one. Each with its figures at six
#: moments up to the clock's last, its high waters over three windows, the water
#: round the equator, the shares, rate and angles at the place, and the range at
#: eight angles; the pulls of both bodies at their extremes at eight angles; the
#: tide's name across its borders.
TIDES_SKIES = (
    tides.Sky(),
    tides.Sky(phase_deg=0.0),
    tides.Sky(phase_deg=180.0),
    tides.Sky(phase_deg=90.0),
    tides.Sky(phase_deg=270.0, bodies="moon"),
    tides.Sky(phase_deg=360.0, bodies="sun"),
    tides.Sky(phase_deg=0.0, moon_km=tides.MOON_NEAREST_KM, sun_km=tides.SUN_NEAREST_KM),
    tides.Sky(phase_deg=45.0, moon_km=tides.MOON_FARTHEST_KM, sun_km=tides.SUN_FARTHEST_KM),
    tides.Sky(phase_deg=123.4, moon_km=370_123.0, sun_km=150_000_000.0, bodies="moon"),
)
TIDES_MOMENTS = (0.0, 3.7, 12.42, 354.37, 708.73, 999_974.0)
TIDES_ANGLES = (0.0, 0.5, math.pi / 4, math.pi / 2, 2.0, math.pi, 4.0, 2 * math.pi)
TIDES_WINDOWS = ((0.0, 50.0), (100.3, 150.3), (999_000.0, 999_050.0))
TIDES_NAMES = tuple(math.radians(d) for d in (0.0, 10.0, 10.001, 79.99, 80.0, 90.0, 100.0, 170.0, 180.0, 271.0, 359.0))


def _tides_cases(out: dict[str, Any]) -> None:
    t = tides
    names = ("GM_EARTH", "GM_MOON", "GM_SUN", "RADIUS_M", "G_STANDARD", "MOON_KM", "SUN_KM", "MOON_NEAREST_KM")
    names += ("MOON_FARTHEST_KM", "SUN_NEAREST_KM", "SUN_FARTHEST_KM", "SIDEREAL_DAY_H", "TROPICAL_MONTH_D")
    names += ("TROPICAL_YEAR_D", "FUNDY_RANGE_M", "BODIES", "SAMPLE_H", "HALVINGS", "MOST_H", "WIDEST_H", "AHEAD_H")
    names += ("NAMED_DEG",)

    def one(sky: Any) -> dict[str, Any]:
        return {
            "sky": asdict(sky),
            "bulges": list(t.bulges(sky)),
            "figures": [[h, asdict(t.figures(sky, h))] for h in TIDES_MOMENTS],
            "highs": [[a, b, [list(p) for p in t.highs(sky, a, b)]] for a, b in TIDES_WINDOWS],
            "water": [[h, x, t.water_m(sky, h, x)] for h in (0.0, 7.5, 500.0) for x in TIDES_ANGLES],
            "place": [
                [h, t.phase_at(sky, h), list(t.hour_angles(sky, h)), list(t.parts_m(sky, h)), t.rate_m_h(sky, h)]
                for h in TIDES_MOMENTS
            ],
            "ranges": [[x, t.range_m(sky, x)] for x in TIDES_ANGLES],
        }

    bodies = ((t.GM_MOON, t.MOON_NEAREST_KM), (t.GM_MOON, t.MOON_FARTHEST_KM), (t.GM_SUN, t.SUN_NEAREST_KM))
    out["tides"] = {
        "constants": {name: getattr(t, name) for name in names},
        "days": [t.synodic_month_d(), t.lunar_day_h(), t.solar_day_h()],
        "sets": [one(s) for s in TIDES_SKIES],
        "pulls": [
            [gm, km, x, list(t.tidal_pull(gm, km, x)), t.axial_m_s2(gm, km), t.bulge_m(gm, km)]
            for gm, km in bodies
            for x in TIDES_ANGLES
        ],
        "names": [[x, t.tide_name(x)] for x in TIDES_NAMES],
    }


#: The phases of the moon: the page's orbit; a flat path (an eclipse at every new
#: and full moon); the steepest at the month's and the node's end; seven eclipses
#: in a year; a new moon at the path's top; a full moon at a node; an odd one.
#: Each with its figures at five moments up to the clock's last, its angles and
#: eclipse at those moments and at the very end, its new and full moons over
#: three windows and the next eclipse after each moment (none at the end); the
#: lit share, the angle to the sun and the phase's name across their borders; the
#: limits at five tilts.
PHASES_ORBITS = (
    moon_phases.Orbit(),
    moon_phases.Orbit(tilt_deg=0.0),
    moon_phases.Orbit(tilt_deg=15.0, age_d=29.530588861, node_deg=360.0),
    moon_phases.Orbit(age_d=14.0, node_deg=175.0),
    moon_phases.Orbit(age_d=0.0, node_deg=90.0),
    moon_phases.Orbit(age_d=moon_phases.synodic_month_d() / 2, node_deg=0.0),
    moon_phases.Orbit(tilt_deg=7.3, age_d=21.4, node_deg=271.9),
)
PHASES_MOMENTS = (0.0, 3.7, 14.765294430582154, 400.3, moon_phases.MOST_D - moon_phases.YEAR_D)
PHASES_WINDOWS = ((0.0, 400.0), (1000.0, 1400.0), (36_000.0, moon_phases.MOST_D))
PHASES_TILTS = (0.0, 1.0, 1.4736, 5.145, 15.0)
PHASES_ANGLES = (0.0, 5.99, 6.0, 6.01, 36.57, 89.9, 90.0, 120.0, 180.0, 183.5, 240.0, 270.0, 300.0, 354.0, 359.99)
PHASES_LATITUDES = (-15.0, -5.145, 0.0, 0.3, 5.145)


def _phases_cases(out: dict[str, Any]) -> None:
    p = moon_phases
    names = ("SIDEREAL_MONTH_D", "DRACONIC_MONTH_D", "SIDEREAL_YEAR_D", "TILT_DEG", "SOLAR_DAY_H", "MOON_KM")
    names += ("EARTH_RADIUS_KM", "AU_KM", "SUN_RADIUS_KM", "MOON_RADIUS_KM", "MOST_TILT_DEG", "MOST_D", "AHEAD")
    names += ("YEAR_D", "NAMED_DEG", "START_AGE_D", "START_NODE_DEG", "KINDS", "PHASES")

    def found(z: Any) -> Any:
        return asdict(z) if z is not None else None

    def state(orbit: Any, t: float) -> list[Any]:
        return [t, p.elongation_lon_deg(orbit, t), p.sun_node_deg(orbit, t), p.latitude_deg(orbit, t)]

    def one(orbit: Any) -> dict[str, Any]:
        ends = (*PHASES_MOMENTS, p.MOST_D)
        return {
            "orbit": asdict(orbit),
            "figures": [[t, asdict(p.figures(orbit, t))] for t in PHASES_MOMENTS],
            "states": [[*state(orbit, t), p.eclipse_now(orbit, t)] for t in ends],
            "syzygies": [[a, b, [asdict(z) for z in p.syzygies(orbit, a, b)]] for a, b in PHASES_WINDOWS],
            "next": [[t, found(p.next_eclipse(orbit, t))] for t in ends],
        }

    limits = p.latitude_limits()
    out["phases"] = {
        "constants": {name: getattr(p, name) for name in names},
        "periods": [p.synodic_month_d(), p.eclipse_year_d(), p.node_period_d(), p.lunar_day_h()],
        "angles": [list(p.angles_deg()), list(p.shadow_deg()), limits],
        "node_limits": [[i, k, p.node_limit_deg(v, i)] for i in PHASES_TILTS for k, v in limits.items()],
        "shares": [[x, p.lit_share(x)] for x in PHASES_ANGLES],
        "elongations": [[x, b, p.elongation_deg(x, b)] for x in PHASES_ANGLES for b in PHASES_LATITUDES],
        "names": [[x, p.phase_name(x)] for x in PHASES_ANGLES],
        "sets": [one(o) for o in PHASES_ORBITS],
    }


#: Why the earth does not freeze: the page's earth; no absorbing air and a full
#: layer; twice the CO₂, with the water vapour too; half; a full layer under four
#: times as much (held at one) and no air at the least CO₂ (held at naught); the
#: young sun; the engine's hottest and coldest corners; an odd one. Each with its
#: figures, span, the arrows at four temperatures and its courses from the page's
#: balance and from 200 K; steps and slopes for the page's earth.
GREENHOUSE_PLANETS = (
    greenhouse.Planet(),
    greenhouse.Planet(absorbed=0.0),
    greenhouse.Planet(absorbed=1.0),
    greenhouse.Planet(co2_ppm=556.0),
    greenhouse.Planet(co2_ppm=556.0, vapour=True),
    greenhouse.Planet(co2_ppm=139.0),
    greenhouse.Planet(absorbed=1.0, co2_ppm=1112.0),
    greenhouse.Planet(absorbed=0.0, co2_ppm=100.0),
    greenhouse.Planet(solar_w_m2=953.0),
    greenhouse.Planet(solar_w_m2=3000.0, albedo=0.0, absorbed=1.0, co2_ppm=2000.0, vapour=True),
    greenhouse.Planet(solar_w_m2=500.0, albedo=0.9, absorbed=0.0),
    greenhouse.Planet(solar_w_m2=1234.5, albedo=0.37, absorbed=0.61, co2_ppm=413.2, vapour=True),
)
GREENHOUSE_TEMPS = (100.0, 254.6, 288.0, 450.0)
GREENHOUSE_FROM = 200.0


def _greenhouse_cases(out: dict[str, Any]) -> None:
    g = greenhouse
    names = ("SIGMA_W_M2_K4", "KELVIN", "SOLAR_W_M2", "ALBEDO", "ABSORBED", "CO2_REF_PPM", "MYHRE_W_M2")
    names += ("VAPOUR_FACTOR", "OCEAN_SHARE", "SEAWATER_KG_M3", "SEAWATER_J_KG_K", "MIXED_M", "CAPACITY_J_M2_K")
    names += ("YEAR_S", "STEP_Y", "SAMPLE_EVERY", "SPAN_TAUS", "SPAN_ROUND_Y", "SPAN_Y", "SETTLED_K")
    names += ("SOLAR_RANGE", "ALBEDO_RANGE", "ABSORBED_RANGE", "CO2_RANGE", "START_RANGE")
    page = g.Planet()
    balance = g.surface_k(page)

    def one(p: Any) -> dict[str, Any]:
        return {
            "planet": asdict(p),
            "figures": asdict(g.figures(p)),
            "span_y": g.span_y(p),
            "flows": [[t, asdict(g.flows(p, t))] for t in GREENHOUSE_TEMPS],
            "courses": [[s, thin(asdict(g.course(p, s)))] for s in (balance, GREENHOUSE_FROM)],
            "settled": [[s, g.settled(p, s)] for s in (balance, g.surface_k(p) + 0.049, g.surface_k(p) - 0.051)],
        }

    out["greenhouse"] = {
        "constants": {name: getattr(g, name) for name in names},
        "sets": [one(p) for p in GREENHOUSE_PLANETS],
        "steps": [[t, h, g.advance(page, t, h)] for t in GREENHOUSE_TEMPS for h in (0.001, g.STEP_Y)],
        "slopes": [[t, g.slope_k_y(page, t), g.planck_w_m2_k(page, t), g.air_k(t)] for t in GREENHOUSE_TEMPS],
    }


#: The table that stops wobbling: the page's terrace and square table; the long
#: table on it; the terrace at its steepest from another seed, flat, and from
#: the last seed under the smallest table; the hump beside the middle, under
#: it, and at its steepest and furthest under a long table on long legs; the
#: slope; the tiles under both tables; an odd one. Each with its waves, its
#: heights at nine points, its hover, stance and leg 2's direction at eight
#: turns (one past a half turn, one less than naught), the turn to the next
#: standing place from two more starts, and the figures at the start.
TABLE_SETS = (
    (wobbly_table.Ground(), wobbly_table.Table()),
    (wobbly_table.Ground(), wobbly_table.Table(ratio=0.5)),
    (wobbly_table.Ground(steepness_deg=wobbly_table.STEEPEST_DEG, seed=17), wobbly_table.Table()),
    (wobbly_table.Ground(steepness_deg=0.0), wobbly_table.Table()),
    (wobbly_table.Ground(steepness_deg=12.0, seed=2**32 - 1), wobbly_table.Table(side_m=0.3, leg_m=0.3)),
    (wobbly_table.Ground(kind="hump", steepness_deg=10.0), wobbly_table.Table()),
    (wobbly_table.Ground(kind="hump", steepness_deg=10.0, offset_m=0.0), wobbly_table.Table()),
    (
        wobbly_table.Ground(kind="hump", steepness_deg=wobbly_table.STEEPEST_DEG, offset_m=0.6),
        wobbly_table.Table(side_m=0.6, ratio=0.5, leg_m=1.2),
    ),
    (wobbly_table.Ground(kind="slope", steepness_deg=20.0), wobbly_table.Table()),
    (wobbly_table.Ground(kind="tiles"), wobbly_table.Table()),
    (wobbly_table.Ground(kind="tiles"), wobbly_table.Table(ratio=0.5)),
    (wobbly_table.Ground(steepness_deg=7.3, seed=123456), wobbly_table.Table(side_m=0.85, ratio=0.77, leg_m=0.65)),
)
TABLE_TURNS = (0.0, 12.5, 30.0, 47.0, 89.0, 133.3, 200.0, -35.0)
TABLE_FROM = (100.0, 275.0)
TABLE_POINTS = ((0.0, 0.0), (0.3, 0.1), (-0.5, 0.2), (0.45, 0.0), (0.2, -0.6), (-0.7, -0.7), (1.0, 0.3), (0.0, 0.3))
TABLE_POINTS += ((-0.3, 0.0),)


def _table_cases(out: dict[str, Any]) -> None:
    w = wobbly_table
    # Not the café table's size and the terrace's seed: the page takes them from the defaults.
    names = ("LONG_RATIO", "STEEPEST_DEG", "KINDS", "WAVES", "SHORTEST_WAVE_M", "LONGEST_WAVE_M")
    names += ("HUMP_RADIUS_M", "HUMP_OFFSET_M", "MOST_OFFSET_M", "SLOPE_TOWARDS_DEG", "TILE_STEP_M", "TILE_JOINT_DEG")
    names += ("START_STEEPNESS_DEG", "HALVINGS", "TURN_HALVINGS", "STEP_DEG", "STANDS_M", "UPRIGHT_DEG")

    def one(ground: Any, table: Any) -> dict[str, Any]:
        g = w.surface(ground)
        return {
            "ground": asdict(ground),
            "table": asdict(table),
            "waves": list(w.waves(ground)) if ground.kind == "terrace" else [],
            "heights": [[x, y, g(x, y)] for x, y in TABLE_POINTS],
            "hovers": [asdict(w.hover(ground, table, d)) for d in TABLE_TURNS],
            "stances": [asdict(w.stance(ground, table, d)) for d in TABLE_TURNS],
            "partners": [[d, w.partner_deg(ground, table, d)] for d in TABLE_TURNS],
            "next": [[d, w.next_standing_deg(ground, table, d)] for d in TABLE_FROM],
            "figures": asdict(w.figures(ground, table, 0.0)),
        }

    out["table"] = {
        "constants": {name: getattr(w, name) for name in names},
        "sets": [one(ground, table) for ground, table in TABLE_SETS],
    }


#: The wheel turned by heat: the page's gadolinium ring in water and its nickel
#: one in a flame; nickel creeping at 500 °C and slowed by 900 °C, its whole rim
#: past its Curie point; Kishore et al.'s 22 °C; no heat (standing); the engine's
#: extremes; an odd one. Each with its figures, its metal's cycle for the rim,
#: its torque and loop at five speeds and its profile along the field.
CURIE_WHEELS = (
    curie_wheel.Wheel(),
    curie_wheel.Wheel(material="nickel", heat_c=700.0),
    curie_wheel.Wheel(material="nickel", heat_c=500.0),
    curie_wheel.Wheel(material="nickel", heat_c=900.0),
    curie_wheel.Wheel(room_c=22.0),
    curie_wheel.Wheel(heat_c=20.0),
    curie_wheel.Wheel(heat_c=90.0, field_t=1.0, room_c=-20.0),
    curie_wheel.Wheel(material="nickel", heat_c=300.0, field_t=0.01, room_c=40.0),
    curie_wheel.Wheel(heat_c=57.3, field_t=0.37, room_c=13.5),
)
CURIE_SPEEDS = (0.0, 0.01, 0.3, 3.0, 40.0)
#: The mean field across its regimes: each metal far below, near, at and above
#: its Curie point, with no field, a small one and a strong one, with and
#: without the rim's demagnetizing factor.
CURIE_SHARES = tuple(
    (name, ratio * curie_wheel.MATERIALS[name].curie_k, field, demag)
    for name in curie_wheel.MATERIALS
    for ratio in (0.2, 0.9, 0.999, 1.0, 1.001, 1.5)
    for field in (0.0, 0.005, 0.22, 1.0)
    for demag in (0.0, 0.5)
)


def _curie_cases(out: dict[str, Any]) -> None:
    c = curie_wheel
    names = ("MU0", "KB", "MU_B", "NA", "KELVIN", "OUTER_M", "INNER_M", "THICK_M", "RADIUS_M", "SECTION_M2")
    names += ("DEPTH_M", "RIM_M", "AIR_W_M2_K", "DEMAG", "FIELD_WIDTH_M", "FIELD_REACH", "HEATER_M", "DRAG_N_M_S")
    names += ("NEWTON_STEPS", "ROOT_TOLERANCE", "HALVINGS", "SIMPSON", "SLOWEST_RAD_S", "FASTEST_RAD_S")
    names += ("HEAT_C", "ROOM_C", "FIELD_T")
    constants: dict[str, Any] = {name: getattr(c, name) for name in names}
    constants["MATERIALS"] = {name: asdict(m) for name, m in c.MATERIALS.items()}
    reach = c.FIELD_REACH * c.FIELD_WIDTH_M
    places = [reach * (i / 6 - 1) for i in range(13)]

    def one(wheel: Any) -> dict[str, Any]:
        loops = [asdict(c.loop(wheel, omega)) for omega in CURIE_SPEEDS]
        return {
            "wheel": asdict(wheel),
            "figures": asdict(c.figures(wheel)),
            "rim_cycle_j_kg": c.cycle_j_kg(wheel, c.DEMAG),
            # A curve, each torque held against the wheel's largest: at speed a
            # torque can be a small rest of large pulls that cancel.
            "torques": _string_curve([c.torque_n_m(wheel, omega) for omega in CURIE_SPEEDS]),
            "loops": loops,
            "profile": [[s, c.profile_c(wheel, c.loop(wheel, 3.0), s)] for s in places],
            "fields": [[s, c.field_t(wheel, s)] for s in places],
        }

    out["curie"] = {
        "constants": constants,
        "speeds": list(CURIE_SPEEDS),
        "shares": [
            [name, temp, field, demag, c.share(c.MATERIALS[name], temp, field, demag)]
            for name, temp, field, demag in CURIE_SHARES
        ],
        "sets": [one(w) for w in CURIE_WHEELS],
    }


#: The strip of two metals: the page's strip flat, warmed and cooled; every pair
#: of the five at equal layers; unequal layers either way; near the best
#: thicknesses; swapped, which reaches the contact as it cools; a contact out of
#: the tip's reach and one past the engine's temperatures; a thin coil curled
#: through several turns; a dial thermometer's coil; the engine's extremes; an
#: odd one.
BIMETAL_STRIPS = (
    bimetal.Strip(),
    bimetal.Strip(temp_c=120.0),
    bimetal.Strip(temp_c=-40.0),
    *(bimetal.Strip(top=t, bottom=b, temp_c=200.0) for t in bimetal.METALS for b in bimetal.METALS),
    bimetal.Strip(top_m=0.0002, bottom_m=0.0012, temp_c=150.0),
    bimetal.Strip(top_m=0.002, bottom_m=0.0001, temp_c=-100.0),
    bimetal.Strip(top_m=0.0004213, bottom_m=0.0005787, temp_c=120.0),
    bimetal.Strip(top="brass", bottom="steel", temp_c=-40.0),
    bimetal.Strip(gap_m=0.08),
    bimetal.Strip(gap_m=0.03),
    bimetal.Strip(top="invar", bottom="aluminium", top_m=1e-5, bottom_m=1e-5, length_m=0.3, temp_c=60.0, gap_m=0.2),
    bimetal.Strip(top="invar", bottom="brass", top_m=0.0001, bottom_m=0.0001, length_m=0.3, temp_c=60.0),
    bimetal.Strip(top_m=0.01, bottom_m=0.01, length_m=0.001, temp_c=400.0, gap_m=0.001),
    bimetal.Strip(top_m=1e-5, bottom_m=1e-5, length_m=2.0, temp_c=-100.0, gap_m=2.0),
    bimetal.Strip(
        top="copper", bottom="invar", top_m=0.000731, bottom_m=0.00137, length_m=0.173, temp_c=87.3, gap_m=0.0047
    ),
)


def _bimetal_cases(out: dict[str, Any]) -> None:
    k = bimetal
    names = ("REF_C", "THINNEST_M", "THICKEST_M", "SHORTEST_M", "LONGEST_M", "COLDEST_C", "HOTTEST_C", "TOP_TURN")
    names += ("HALVINGS",)

    def one(s: Any) -> dict[str, Any]:
        alongs = [s.length_m * i / 8 for i in range(9)]
        return {
            "strip": asdict(s),
            "bend": list(k.bend(s)),
            "per_kelvin": k.per_kelvin(s),
            "share_of_best": k.share_of_best(s),
            "best_ratio": k.best_ratio(s),
            "points": [[a, *k.point(s, a)] for a in alongs],
            "tip": list(k.tip(s)),
            "switch_c": k.switch_c(s),
            "figures": asdict(k.figures(s)),
        }

    out["bimetal"] = {
        "constants": {name: getattr(k, name) for name in names},
        "materials": {name: list(values) for name, values in k.MATERIALS.items()},
        "strips": [one(s) for s in BIMETAL_STRIPS],
    }


#: Two losing games that win: every pattern at the page's ε and at naught over
#: the page's 100 rounds; AABB where it no longer wins, at Harmer and Abbott's
#: critical value, and at the largest ε; B alone at an odd ε; no round, one
#: round, the most rounds. Each with the course at some rounds, the cycle's
#: matrix and the figures. Then the coins' chances, and crowds: the page's,
#: random switching, game A alone, three players whose seeds wrap round past
#: 2³² − 1, no round, a long odd one.
#: The ε at which every pattern is set: naught and the page's.
PARRONDO_EVERY = (0.0, 0.005)
PARRONDO_SETS = (
    *((parrondo.Games(epsilon=e, pattern=p), 100) for e in PARRONDO_EVERY for p in parrondo.CYCLES),
    (parrondo.Games(epsilon=0.02, pattern="AABB"), 100),
    (parrondo.Games(epsilon=0.012, pattern="AABB"), 100),
    (parrondo.Games(epsilon=0.1, pattern="AABB"), 37),
    (parrondo.Games(epsilon=0.0123, pattern="B"), 100),
    (parrondo.Games(epsilon=0.005, pattern="random"), 0),
    (parrondo.Games(epsilon=0.005, pattern="ABABB"), 1),
    (parrondo.Games(epsilon=0.003, pattern="AAABB"), 1000),
)
PARRONDO_ROUNDS_SHOWN = (0, 1, 2, 3, 4, 5, 10, 37, 99, 100, 1000)
PARRONDO_CROWDS = (
    (parrondo.Games(), 200, 100, 1999),
    (parrondo.Games(pattern="random"), 150, 60, 7),
    (parrondo.Games(epsilon=0.0, pattern="A"), 50, 25, 0),
    (parrondo.Games(epsilon=0.1, pattern="B"), 3, 40, 4_294_967_295),
    (parrondo.Games(pattern="ABABB"), 30, 0, 123),
    (parrondo.Games(epsilon=0.0123, pattern="AB"), 64, 250, 2_147_483_648),
)


def _parrondo_cases(out: dict[str, Any]) -> None:
    k = parrondo
    names = ("MODULUS", "COIN_A", "COIN_BAD", "COIN_GOOD", "CYCLES", "MIX", "MOST_EPSILON", "MOST_ROUNDS")
    names += ("MOST_PLAYERS", "HALVINGS", "NONE_GAINED", "START_EPSILON", "START_PATTERN", "START_ROUNDS")
    names += ("START_PLAYERS", "START_SEED", "FORGOTTEN")

    def one(games: Any, rounds: int) -> dict[str, Any]:
        course = k.course(games, rounds)
        shown = [n for n in PARRONDO_ROUNDS_SHOWN if n <= rounds]
        return {
            "games": asdict(games),
            "rounds": rounds,
            "course": [[n, course.means[n], list(course.shares[n])] for n in shown],
            "matrix": [list(row) for row in k.cycle_matrix(games)],
            "figures": asdict(k.figures(games, rounds)),
        }

    def crowd(games: Any, players: int, rounds: int, seed: int) -> dict[str, Any]:
        c = k.crowd(games, players, rounds, seed)
        return {"games": asdict(games), "players": players, "rounds": rounds, "seed": seed, "crowd": asdict(c)}

    out["parrondo"] = {
        "constants": {name: getattr(k, name) for name in names},
        "chances": [
            [game, r, epsilon, k.chance(game, r, epsilon)] for game in "ABR" for r in range(3) for epsilon in (0, 0.07)
        ],
        "break_even": [[epsilon, k.break_even(epsilon)] for epsilon in (0.0, 0.005, 0.1)],
        "sets": [one(games, rounds) for games, rounds in PARRONDO_SETS],
        "crowds": [crowd(*c) for c in PARRONDO_CROWDS],
    }


#: The bell under the glass: full air, a third (Hauksbee's), a tenth, a hundredth,
#: the pad's crossing and the continuum's edge, each decade to the engine's lowest
#: pressure and odd ones between, at each the air's shares and both mounts'
#: figures; levels to distances.
VACUUM_PRESSURES = (
    101_325.0,
    100_000.0,
    101_325.0 / 3,
    10_132.5,
    3_000.0,
    1_013.25,
    254.6,
    100.0,
    31.6,
    10.0,
    bell_vacuum.continuum_pa(),
    1.0,
    0.3,
    0.1,
    0.0123,
    0.001,
)


def _vacuum_cases(out: dict[str, Any]) -> None:
    k = bell_vacuum
    names = ("FULL_PA", "AIR_K", "GAS_J_KG_K", "GAMMA", "VISCOSITY_A", "VISCOSITY_B", "CLASSICAL", "REFERENCE_K")
    names += ("NEPER_DB", "BELL_HZ", "GAP_M", "GLASS_M", "GLASS_KG_M3", "PAD_HZ", "PAD_DAMPING", "STICK_SHARE")
    names += ("HEARD_FULL_M", "CONTINUUM_R", "LOWEST_PA", "MOUNTS")

    def one(p: float) -> dict[str, Any]:
        return {
            "pressure_pa": p,
            "density_kg_m3": k.density_kg_m3(p),
            "impedance": k.impedance(p),
            "glass_share": k.glass_share(p),
            "absorption_np_m": k.absorption_np_m(p),
            "air_db": k.air_db(p),
            "free_path_m": k.free_path_m(p),
            "figures": {m: asdict(k.figures(k.BellJar(pressure_pa=p, mount=m))) for m in k.MOUNTS},
        }

    out["vacuum"] = {
        "constants": {name: getattr(k, name) for name in names},
        "scalars": {
            "omega": k.omega(),
            "viscosity_pa_s": k.viscosity_pa_s(),
            "speed_m_s": k.speed_m_s(),
            "surface_kg_m2": k.surface_kg_m2(),
            "pad_transmission": k.pad_transmission(),
            "continuum_pa": k.continuum_pa(),
        },
        "mounts": {
            m: {"share": k.mount_share(m), "floor_db": k.mount_db(m), "crossing_pa": k.crossing_pa(m)} for m in k.MOUNTS
        },
        "pressures": [one(p) for p in VACUUM_PRESSURES],
        "heard": [[level, k.heard_m(level)] for level in (0.0, -3.0, -20.0, -52.0, -137.5)],
    }


def _acoustic_edge(material: str, more_db: float) -> Any:
    """The page's levitator with ``material`` at its least level and ``more_db`` over it."""
    k = acoustic_levitation
    least = k.level_db(k.threshold_pa(k.Levitator(material=material)))
    return k.Levitator(material=material, level_db=least + more_db)


#: Floating in sound: the page's start; every bead at the page's level and at
#: 175 dB; the foam and a water drop a millionth of a decibel over and under
#: their least level; the page's tones' ends (20 and 100 kHz) and the engine's
#: (15 and 200 kHz); TinyLev's 25 °C and the air's ends; a bead past Gor'kov's
#: tenth, one past half a wavelength, the smallest and the largest; the
#: quietest and the loudest; an odd one. At each the figures, the nodes, and
#: the wave, the push and the potential at eleven heights.
ACOUSTIC_SETS = (
    acoustic_levitation.Levitator(),
    *(acoustic_levitation.Levitator(material=m) for m in acoustic_levitation.MATERIALS),
    *(acoustic_levitation.Levitator(material=m, level_db=175.0) for m in acoustic_levitation.MATERIALS),
    _acoustic_edge("eps", 1e-6),
    _acoustic_edge("eps", -1e-6),
    _acoustic_edge("water", 1e-6),
    _acoustic_edge("water", -1e-6),
    acoustic_levitation.Levitator(frequency_hz=20_000.0, material="water", level_db=160.0),
    acoustic_levitation.Levitator(frequency_hz=100_000.0),
    acoustic_levitation.Levitator(frequency_hz=15_000.0, diameter_m=0.02, level_db=170.0),
    acoustic_levitation.Levitator(frequency_hz=200_000.0, diameter_m=1e-4, level_db=140.0),
    acoustic_levitation.Levitator(temp_c=25.0),
    acoustic_levitation.Levitator(temp_c=-40.0, material="sugar", level_db=165.0),
    acoustic_levitation.Levitator(temp_c=60.0, material="silica", level_db=170.0),
    acoustic_levitation.Levitator(diameter_m=0.003),
    acoustic_levitation.Levitator(diameter_m=0.005),
    acoustic_levitation.Levitator(frequency_hz=100_000.0, diameter_m=0.002),
    acoustic_levitation.Levitator(level_db=60.0),
    acoustic_levitation.Levitator(level_db=190.0, material="iridium", diameter_m=0.0003),
    acoustic_levitation.Levitator(frequency_hz=37_310.0, level_db=161.37, diameter_m=0.00137, material="sugar"),
)
#: The heights, m from the middle, at which the wave, the push and the potential are kept.
ACOUSTIC_HEIGHTS = (-0.0197, -0.0131, -0.0073, -0.0029, 0.0, 0.0004, 0.0033, 0.0088, 0.0142, 0.0199, 0.031)


def _acoustic_cases(out: dict[str, Any]) -> None:
    k = acoustic_levitation
    names = ("GAS_J_MOL_K", "MOLAR_KG_MOL", "GAMMA", "AIR_PA", "KELVIN", "G0", "REF_PA", "GAP_M", "GORKOV_SHARE")
    names += ("LOWEST_HZ", "HIGHEST_HZ", "QUIETEST_DB", "LOUDEST_DB", "SMALLEST_M", "LARGEST_M", "COLDEST_C")
    names += ("HOTTEST_C",)

    def one(lev: Any) -> dict[str, Any]:
        return {
            "levitator": asdict(lev),
            "nodes": k.nodes_m(lev),
            "heights": [[z, k.pressure_pa(lev, z), k.push_n(lev, z), k.potential_j(lev, z)] for z in ACOUSTIC_HEIGHTS],
            "figures": asdict(k.figures(lev)),
        }

    out["acoustic"] = {
        "constants": {name: getattr(k, name) for name in names},
        "materials": dict(k.MATERIALS),
        "airs": [[t, k.speed_m_s(t), k.air_kg_m3(t)] for t in (-40.0, 0.0, 20.0, 25.0, 60.0)],
        "levels": [[level, k.amplitude_pa(level)] for level in (0.0, 60.0, 120.0, 139.09, 150.0, 190.0)],
        "amplitudes": [[p, k.level_db(p)] for p in (1e-3, 2.8284271247461903e-05, 1.0, 894.427191, 1e4)],
        "sets": [one(lev) for lev in ACOUSTIC_SETS],
    }


#: The corner reflector: the page's start; the mirrors head-on, steep, past the
#: edge of their light and at the engine's most error with an eye out of reach;
#: the prism head-on with the eye's error, at 20°, turned back the other way, just
#: under and over its total reflection's limit and grazing; the Moon's head-on,
#: at 13° and turned with a small error; an odd one.
CATSEYE_SETS = (
    corner_reflector.Corner(),
    corner_reflector.Corner(tilt_deg=0.0),
    corner_reflector.Corner(tilt_deg=45.0, turn_deg=30.0, error_arcmin=3.0),
    corner_reflector.Corner(tilt_deg=60.0),
    corner_reflector.Corner(tilt_deg=10.0, error_arcmin=60.0, distance_m=1.0, eye_m=5.0),
    corner_reflector.Corner(kind="prism", tilt_deg=0.0, error_arcmin=12.0),
    corner_reflector.Corner(kind="prism"),
    corner_reflector.Corner(kind="prism", tilt_deg=25.0, turn_deg=200.0, error_arcmin=5.0, distance_m=300.0, eye_m=2.0),
    corner_reflector.Corner(kind="prism", tilt_deg=18.9),
    corner_reflector.Corner(kind="prism", tilt_deg=19.1),
    corner_reflector.Corner(kind="prism", tilt_deg=89.0, turn_deg=60.0),
    corner_reflector.Corner(kind="moon", tilt_deg=0.0),
    corner_reflector.Corner(kind="moon", tilt_deg=13.0),
    corner_reflector.Corner(kind="moon", tilt_deg=30.0, turn_deg=-45.0, error_arcmin=0.5),
    corner_reflector.Corner(tilt_deg=33.3, turn_deg=-123.4, error_arcmin=37.7, distance_m=777.0, eye_m=3.3),
)
#: Where the drawing's rays cross the plane across the axis: the middle, inside and outside the overlap, an edge.
CATSEYE_RAYS = ((0.0, 0.0), (0.1, 0.0), (0.13, -0.21), (-0.3, 0.17), (0.55, 0.05), (-0.02, 0.61))


def _catseye_cases(out: dict[str, Any]) -> None:
    k = corner_reflector
    names = ("PMMA_N", "SILICA_N", "LIGHT_M_S", "MOON_M", "J1_ZERO", "OBSERVATION_DEG", "OBSERVATION_FT", "FOOT_M")
    names += ("CIRCLE_POINTS", "MOST_TILT_DEG", "MOST_ERROR_ARCMIN", "DISTANCE_M", "MOST_EYE_M", "AXIS", "ACROSS_U")
    names += ("ACROSS_V", "FRONT_H", "CIRCLE_R", "RAY_START", "EYE_M", "ORDERS", "ON_EDGE")

    def one(c: Any) -> dict[str, Any]:
        d = k.inside_dir(c)
        return {
            "corner": asdict(c),
            "inside": d,
            "outline": k.outline(c.kind, d) if d is not None else None,
            "returned": k.returned(c.kind, d),
            "tir": k.tir_holds(c),
            "beams": [asdict(b) for b in k.beams(c)],
            "deviation_rad": k.mean_deviation_rad(c),
            "rays": [[x, y, asdict(k.ray_path(c, x, y))] for x, y in CATSEYE_RAYS],
            "figures": asdict(k.figures(c)),
        }

    tilts, turns = (0.0, 5.0, 12.5, 20.0, 35.0, 54.7, 70.0), (0.0, 30.0, 60.0, 137.0, -200.0)
    out["catseye"] = {
        "constants": {name: getattr(k, name) for name in names},
        "kinds": {name: asdict(kind) for name, kind in k.KINDS.items()},
        "lamps": [[t, p, k.lamp_dir(t, p)] for t in (0.0, 20.0, 89.0) for p in (0.0, 45.0, -170.0)],
        "normals": [[e, k.mirror_normals(e)] for e in (0.0, 1.0, 12.0, 60.0)],
        "refractions": [
            [d, n, n1, n2, k.refract(d, n, n1, n2)]
            for d, n, n1, n2 in (
                ((0.0, 0.6, -0.8), (0.0, 0.0, 1.0), 1.0, 1.5),
                ((0.0, 0.8, -0.6), (0.0, 0.0, 1.0), 1.5, 1.0),
                ((0.0, 0.6, -0.8), (0.0, 0.0, 1.0), 1.5, 1.0),
            )
        ],
        "head_on": {name: k.head_on_area(name) for name in k.KINDS},
        "efficiency": [[kind, t, p, k.efficiency_of(kind, t, p)] for kind in k.KINDS for t in tilts for p in turns],
        "tir_limits": [[kind, p, k.tir_limit_deg(kind, p)] for kind in k.KINDS for p in turns],
        "airy": {name: k.airy_rad(name) for name in k.KINDS},
        "trips": [[m, k.round_trip_s(m)] for m in (1.0, 50.0, k.MOON_M)],
        "sets": [one(c) for c in CATSEYE_SETS],
    }


#: The echo that chirps: the page's pyramid; Bilsen's, his step 0 at the ear;
#: Huygens' ten 17-inch steps; the clapper as close as the foot stays nearest;
#: the ear on the ground; two steps; the most steps from the farthest; deep
#: flat steps; an odd one.
STAIRS_SETS = (
    staircase_echo.Stairs(),
    staircase_echo.Stairs(tread_m=0.263, riser_m=0.263, distance_m=11.8 - 7 * 0.263, ear_m=7 * 0.263),
    staircase_echo.Stairs(tread_m=17 * 0.027, steps=10),
    staircase_echo.Stairs(tread_m=0.2, riser_m=0.3, steps=60, distance_m=3.0, ear_m=2.0),
    staircase_echo.Stairs(ear_m=0.0, distance_m=0.5),
    staircase_echo.Stairs(steps=2, distance_m=50.0),
    staircase_echo.Stairs(steps=200, distance_m=100.0, ear_m=3.0),
    staircase_echo.Stairs(tread_m=1.0, riser_m=0.05, steps=30, distance_m=2.5, ear_m=1.2),
    staircase_echo.Stairs(tread_m=0.333, riser_m=0.177, steps=47, distance_m=7.77, ear_m=1.55),
)


def _stairs_cases(out: dict[str, Any]) -> None:
    k = staircase_echo

    def one(s: Any) -> dict[str, Any]:
        pairs = range(s.steps - 1)
        halves = [0.5, (s.steps - 1) / 2, s.steps - 1.5]
        return {
            "stairs": asdict(s),
            "paths": [k.path_m(s, i) for i in range(s.steps)],
            "arrivals": list(k.arrivals_s(s)),
            "glide": [list(pair) for pair in k.glide(s)],
            "seconds": [k.pitch_hz(s, i, 2) for i in pairs],
            "elevations": [[x, k.elevation_deg(s, x)] for x in [*map(float, range(s.steps)), *halves]],
            "far": [
                [e, m, k.far_pitch_hz(s, e, m)]
                for e in (k.elevation_deg(s, 0.5), 0.0, k.slope_deg(s) / 2, k.slope_deg(s))
                for m in (1, 2, 3)
            ],
            "limits": [[m, k.level_hz(s, m), k.slope_hz(s, m)] for m in (1, 2, 8)],
            "figures": asdict(k.figures(s)),
        }

    out["stairs"] = {
        "constants": {"SOUND_M_S": k.SOUND_M_S, "MOST_STEPS": k.MOST_STEPS},
        "sets": [one(s) for s in STAIRS_SETS],
    }


#: The crystal that sees double: the page's rhomb; turned either way; the
#: thinnest and the thickest; plates cut at 45°, along and across the axis and
#: where the split is largest; violet and red at the ends; the filter along,
#: across, at 45° and at 60°, and turned the other way; the second crystal
#: aligned, at 45°, crossed, half round, at 30° on a turned crystal and turned
#: back; an odd one.
SPAR_SETS = (
    birefringence.Crystal(),
    birefringence.Crystal(turn_deg=37.0),
    birefringence.Crystal(turn_deg=-200.0),
    birefringence.Crystal(thickness_mm=0.5),
    birefringence.Crystal(thickness_mm=100.0, turn_deg=360.0),
    birefringence.Crystal(cut="plate"),
    birefringence.Crystal(cut="plate", plate_axis_deg=0.0),
    birefringence.Crystal(cut="plate", plate_axis_deg=90.0),
    birefringence.Crystal(cut="plate", plate_axis_deg=41.865214365062954),
    birefringence.Crystal(wavelength_nm=380.0),
    birefringence.Crystal(wavelength_nm=780.0),
    birefringence.Crystal(above="filter"),
    birefringence.Crystal(above="filter", filter_deg=90.0),
    birefringence.Crystal(above="filter", filter_deg=45.0),
    birefringence.Crystal(above="filter", filter_deg=60.0, turn_deg=20.0),
    birefringence.Crystal(above="filter", filter_deg=-135.0, turn_deg=-300.0),
    birefringence.Crystal(above="crystal"),
    birefringence.Crystal(above="crystal", second_turn_deg=45.0),
    birefringence.Crystal(above="crystal", second_turn_deg=90.0),
    birefringence.Crystal(above="crystal", second_turn_deg=180.0),
    birefringence.Crystal(above="crystal", second_turn_deg=45.0, turn_deg=15.0),
    birefringence.Crystal(above="crystal", second_turn_deg=-270.0, turn_deg=-90.0),
    birefringence.Crystal(
        thickness_mm=12.3,
        turn_deg=333.0,
        cut="plate",
        plate_axis_deg=12.3,
        wavelength_nm=432.1,
        above="crystal",
        second_turn_deg=-77.7,
    ),
)
#: The wavelengths the indices are compared at, and the axis' angles the waves are.
SPAR_WAVELENGTHS = (380.0, 400.0, 450.0, 500.0, 550.0, 589.3, 590.0, 650.0, 700.0, 780.0)
SPAR_ANGLES = (0.0, 10.0, 41.865214365062954, 44.609473125280616, 45.0, 60.0, 89.9, 90.0)


def _spar_cases(out: dict[str, Any]) -> None:
    b = birefringence
    names = ("ORDINARY", "EXTRAORDINARY", "SODIUM_NM", "SHORTEST_NM", "LONGEST_NM", "CLEAVAGE_DEG")
    names += ("START_THICKNESS_MM", "PLATE_AXIS_DEG", "FAINTEST", "NEAREST_MM", "THINNEST_MM", "THICKEST_MM")
    names += ("WHOLE_TURN_DEG", "CUTS", "ABOVE")
    # Calcite in sodium yellow and in violet, a crystal the other way round (positive), and glass.
    pairs = (b.indices(589.3), b.indices(400.0), (1.5442, 1.5533), (1.5, 1.5))

    def one(c: Any) -> dict[str, Any]:
        return {"crystal": asdict(c), "separation_mm": b.separation_mm(c), "figures": asdict(b.figures(c))}

    out["spar"] = {
        "constants": {name: getattr(b, name) for name in names},
        "geometry": [b.axis_tilt_deg(), b.face_angle_deg(), b.edge_tilt_deg()],
        "indices": [[nm, *b.indices(nm)] for nm in SPAR_WAVELENGTHS],
        "waves": [[o, e, t, b.wave_index(o, e, t), b.walk_off_deg(o, e, t)] for o, e in pairs for t in SPAR_ANGLES],
        "steepest": [[o, e, *b.steepest(o, e)] for o, e in pairs],
        "sets": [one(c) for c in SPAR_SETS],
    }


#: The clock's escapement: the page's clock; a push a degree before the middle
#: at Q 2000 and one 1.5° after it; the anchor, and at Q 2000, where it stops;
#: Hoyng's working point A; the weight unhooked; a deadbeat too weak to reach
#: its pallets; the heaviest weight at the highest Q pushing earliest; the
#: lightest at the lowest Q; an odd one. Each with its figures, 6 s from the
#: hand's start (every act and turn, every 50th state), the beat map at the
#: averaged swing and a fifth faster, and the averaged swing at six moments from
#: the hand's start and from 1°.
ESCAPEMENT_SETS = (
    escapement.Clock(),
    escapement.Clock(place_deg=-1.0, q=2000.0),
    escapement.Clock(place_deg=1.5),
    escapement.Clock(kind="anchor"),
    escapement.Clock(kind="anchor", q=2000.0),
    escapement.Clock(weight_kg=14.717631662197588, kind="anchor", q=2000.0),
    escapement.Clock(hooked=False),
    escapement.Clock(weight_kg=0.5, place_deg=2.0),
    escapement.Clock(weight_kg=20.0, place_deg=-2.0, q=110_000.0),
    escapement.Clock(weight_kg=0.5, q=300.0),
    escapement.Clock(weight_kg=7.77, place_deg=0.37, q=4321.0),
)
ESCAPEMENT_TIMES = (0.0, 1.0, 600.0, 3600.0, 20_000.0, 1e6)


def _escapement_cases(out: dict[str, Any]) -> None:
    e = escapement
    names = ("LB_KG", "FOOT_M", "DAY_S", "SMALL_PERIOD_S", "OMEGA0", "LENGTH_M", "BOB_KG", "INERTIA")
    names += ("START_WEIGHT_KG", "FALL_M", "RUN_S", "BEATS", "REACH", "ANCHOR_DROP_RAD", "STEP_S", "HALVINGS")
    names += ("START_DEG", "HEAVIER", "KINDS", "WEIGHT_KG", "MOST_PLACE_DEG", "QUALITY")

    def run(c: Any) -> dict[str, Any]:
        s, events, states = e.start(), [], []
        for i in range(1200):
            s, happened = e.advance(c, s)
            events += happened
            if i % 50 == 0:
                states.append(asdict(s))
        return {"events": events, "states": states, "end": asdict(s)}

    starts = (math.radians(e.START_DEG), math.radians(1.0))

    def shown(c: Any) -> dict[str, Any]:
        """The figures, with the two differences of nearly equal rates (the
        escapement's part, a tenth more weight's change) given as the rates
        they come from: the browser's sine differs from Python's in a last bit
        now and then, a rate of 15 s a day keeps that bit to 3·10⁻¹¹, and a
        difference of two such rates of 10⁻⁴ s a day keeps it whole."""
        f = asdict(e.figures(c))
        escape, heavier = f.pop("escapement_s_day"), f.pop("heavier_s_day")
        assert escape is None or escape == f["gain_s_day"] - f["circular_s_day"]
        f["heavier_gain_s_day"] = None if heavier is None else f["gain_s_day"] + heavier
        return f

    def one(c: Any) -> dict[str, Any]:
        beat = e.beat_j(c)
        guess = e.averaged_rad(c.q, beat)
        speed = e.OMEGA0 * math.sqrt(2 * max(0.0, math.cos(e.place_rad(c)) - math.cos(guess)))
        maps = [e.beat_map(c, beat, w) for w in (speed, speed * 1.2)] if beat > 0 and speed > 0 else []
        return {
            "clock": asdict(c),
            "figures": shown(c),
            "run": run(c),
            "maps": [None if m is None else asdict(m) for m in maps],
            "swings": [[r, t, e.swing_at(c, r, t)] for r in starts for t in ESCAPEMENT_TIMES],
            "settles": [[r, e.settle_s(c, r)] for r in (*starts, 1e-3)],
        }

    near = e.State(t_s=0.7, theta_rad=-0.0004, omega_rad_s=0.16, side=1, beats=3)
    out["escapement"] = {
        "constants": {name: getattr(e, name) for name in names},
        "circular": [[a, e.circular_s_day(math.radians(a))] for a in (0.5, 3.0, 10.0, 23.0, 60.0)],
        "averaged": [[q, b, e.averaged_rad(q, b)] for q in (300.0, 10_000.0) for b in (0.0, 3e-5)],
        "steps": [
            [
                h,
                hooked,
                [asdict(x) if isinstance(x, e.State) else x for x in e.advance(e.Clock(hooked=hooked), near, h)],
            ]
            for h in (0.0007, e.STEP_S)
            for hooked in (True, False)
        ],
        "sets": [one(c) for c in ESCAPEMENT_SETS],
    }


#: The stone on a film of water: the page's stone; the pump off (stone on
#: stone); twice as heavy on the same pump; the engine's ends, the least stone
#: on the widest pump and pushed hardest, the most on the least pump and not
#: pushed; an odd one.
STONE_SETS = (
    water_film_stone.Stone(),
    water_film_stone.Stone(flow_l_min=0.0),
    water_film_stone.Stone(mass_kg=16_000.0),
    water_film_stone.Stone(mass_kg=500.0, radius_m=0.2, pocket=0.1, flow_l_min=120.0, force_n=1000.0),
    water_film_stone.Stone(mass_kg=30_000.0, radius_m=1.5, pocket=0.9, flow_l_min=1.0, force_n=0.0),
    water_film_stone.Stone(mass_kg=12_345.0, radius_m=0.77, pocket=0.31, flow_l_min=47.5, force_n=333.0),
)
#: Where under the foot the pressure is asked, as shares of its radius (the
#: pocket's edge is added per stone); how fast it turns at the start, rad/s;
#: how long after, s.
STONE_PLACES = (0.0, 0.05, 0.5, 0.95, 1.0)
STONE_OMEGAS = (0.0, 0.25, 2.0)
STONE_TIMES = (0.0, 0.001, 0.5, 5.0, 100.0, 3000.0)
STONE_COURSE = (0.0, 2.5, 5.0, 60.0, 600.0, 5000.0)


def _stone_cases(out: dict[str, Any]) -> None:
    w = water_film_stone
    names = ("G", "GRANITE_KG_M3", "WATER_PA_S", "WATER_KG_M3", "FRICTION", "PUSH_S", "MASS_KG", "RADIUS_M")
    names += ("POCKET", "FLOW_L_MIN", "FORCE_N")

    def one(s: Any) -> dict[str, Any]:
        places = sorted({*(x * s.radius_m for x in STONE_PLACES), s.pocket * s.radius_m})
        spins = [
            [o, p, t, asdict(w.spin(s, o, p, t))] for o in STONE_OMEGAS for p in (True, False) for t in STONE_TIMES
        ]
        return {
            "stone": asdict(s),
            "figures": asdict(w.figures(s)),
            "pressures": [[r, w.pressure_pa(s, r)] for r in places],
            "holds": [[v, w.hold_n(s, v)] for v in (0.0, 0.125, 1.0)],
            "spins": spins,
            "courses": [[o, t, asdict(w.course(s, o, w.PUSH_S, t))] for o in (0.0, 0.25) for t in STONE_COURSE],
        }

    out["stone"] = {
        "constants": {name: getattr(w, name) for name in names},
        "sets": [one(s) for s in STONE_SETS],
    }


#: The pump without a motor: the page's ram (Tacke's rig); the valve lighter,
#: both valves then shut a round trip; the tank above the hammer's reach;
#: the valve above the water's top speed (it never shuts); Wikipedia's 2 m to
#: 10 m; Montgolfier's ram of 1802; the engine's least ram; its largest, whose
#: valve never shuts either; an odd one.
RAM_PIED = 4500 / 13_853
RAM_SETS = (
    hydraulic_ram.Ram(),
    hydraulic_ram.Ram(closing_m_s=0.6),
    hydraulic_ram.Ram(delivery_m=170.0),
    hydraulic_ram.Ram(closing_m_s=2.2),
    hydraulic_ram.Ram(supply_m=2.0, delivery_m=10.0),
    hydraulic_ram.Ram(
        supply_m=5 * RAM_PIED,
        delivery_m=100 * RAM_PIED,
        length_m=20 * RAM_PIED,
        diameter_m=4 * RAM_PIED / 12,
        closing_m_s=3.75 * RAM_PIED,
    ),
    hydraulic_ram.Ram(supply_m=0.2, delivery_m=1.0, length_m=1.0, diameter_m=0.01, closing_m_s=0.1),
    hydraulic_ram.Ram(supply_m=10.0, delivery_m=500.0, length_m=100.0, diameter_m=0.2, closing_m_s=4.0),
    hydraulic_ram.Ram(supply_m=1.7, delivery_m=47.3, length_m=23.4, diameter_m=0.071, closing_m_s=0.87),
)
#: The rise from rest, from half and from the whole valve's speed back, at
#: these moments, s; the ram's moments as shares of its first beat (of a
#: second where the valve never shuts), across some fifty beats.
RAM_STARTS = (0.0, -0.5, -1.0)
RAM_RISE_TIMES = (0.0, 0.01, 0.2, 1.0, 5.0)
RAM_MOMENTS = (0.0, 0.1, 0.5, 0.95, 0.999, 1.0, 1.01, 1.5, 2.3, 7.77, 50.2)


def _ram_cases(out: dict[str, Any]) -> None:
    r = hydraulic_ram
    names = ("G", "WATER_KG_M3", "BULK_PA", "STEEL_PA", "WALL_M", "FRICTION", "SUPPLY_M", "DELIVERY_M")
    names += ("LENGTH_M", "DIAMETER_M", "CLOSING_M_S", "RISE_ABOVE_M", "OPEN", "LIFT", "SHUT", "RUN")

    def one(ram: Any) -> dict[str, Any]:
        rises = [[s, t, asdict(r.rise(ram, s * ram.closing_m_s, t))] for s in RAM_STARTS for t in RAM_RISE_TIMES]
        if r.beats(ram):
            first = r.beat(ram, 0.0)
            unit = first.rise_s + first.lift_s + first.shut_s
            trip = r.round_trip_s(ram)
            # Inside the first lift and the first shut, where there are any.
            inside = [first.rise_s + 0.5 * trip, first.rise_s + 1.5 * trip, first.rise_s + first.lift_s + 0.5 * trip]
            beats = [asdict(first), asdict(r.beat(ram, first.next_m_s))]
        else:
            unit, inside, beats = 1.0, [], []
        times = [x * unit for x in RAM_MOMENTS] + [t for t in inside if t < unit]
        return {
            "ram": asdict(ram),
            "figures": asdict(r.figures(ram)),
            "rises": rises,
            "beats": beats,
            "moments": [[t, asdict(r.moment(ram, t))] for t in times],
        }

    out["ram"] = {
        "constants": {name: getattr(r, name) for name in names},
        "sets": [one(ram) for ram in RAM_SETS],
    }


#: Music through the bone: the page's rod; the lowest and the highest tone; a
#: tone between two of the tables' entries; where the occlusion has just run
#: out; the thinnest rod moving least, far off; the thickest moving most, near;
#: an odd one. Each heard by all three paths.
BONE_RODS = (
    bone_conduction.Rod(),
    bone_conduction.Rod(frequency_hz=250.0),
    bone_conduction.Rod(frequency_hz=4000.0),
    bone_conduction.Rod(frequency_hz=707.1),
    bone_conduction.Rod(frequency_hz=3500.0),
    bone_conduction.Rod(frequency_hz=250.0, amplitude_nm=0.001, diameter_mm=2.0, distance_m=1.0),
    bone_conduction.Rod(frequency_hz=4000.0, amplitude_nm=10_000.0, diameter_mm=12.0, distance_m=0.05),
    bone_conduction.Rod(frequency_hz=1234.5, amplitude_nm=3.3, diameter_mm=5.5, distance_m=0.47),
)
#: Every table entry and the points between them, and the occlusion's ends.
BONE_TONES = sorted(
    {
        *(float(f) for f in bone_conduction.TONES),
        *(math.sqrt(a * b) for a, b in zip(bone_conduction.TONES, bone_conduction.TONES[1:], strict=False)),
        2000.0,
        3093.98,
        3094.0,
        3999.9,
    }
)
#: Impedances in pairs: the trick's three, both ways, equal, and far apart.
BONE_PAIRS = ((413.3, 1.48e6), (1.48e6, 413.3), (4.62e7, 413.3), (4.62e7, 1.48e6), (1.0, 1.0), (1e-3, 1e9))


def _bone_cases(out: dict[str, Any]) -> None:
    b = bone_conduction
    names = ("AIR_RHO", "AIR_C", "Z_AIR", "Z_WATER", "Z_STEEL", "P_REF", "F_REF", "TONES", "RETFL_DB")
    names += ("AIR_THRESHOLD_DB", "SKULL_HZ", "SKULL_NS_M", "OCCLUSION_LOW", "OCCLUSION_HIGH", "PATHS", "START_PATH")
    names += ("LOWEST_HZ", "HIGHEST_HZ", "LEAST_NM", "MOST_NM", "THINNEST_MM", "THICKEST_MM", "NEAREST_M", "FARTHEST_M")

    def one(rod: Any) -> dict[str, Any]:
        return {
            "rod": asdict(rod),
            "velocity_m_s": b.velocity_m_s(rod),
            "pressure_pa": b.pressure_pa(rod),
            "power_w": b.power_w(rod),
            "force_n": b.force_n(rod),
            "figures": {path: asdict(b.figures(rod, path)) for path in b.PATHS},
        }

    out["bone"] = {
        "constants": {name: getattr(b, name) for name in names},
        "tables": [[f, b.retfl_db(f), b.air_threshold_db(f), b.skull_ns_m(f), b.occlusion_db(f)] for f in BONE_TONES],
        "transmissions": [[z1, z2, b.transmission(z1, z2)] for z1, z2 in BONE_PAIRS],
        "sets": [one(rod) for rod in BONE_RODS],
    }


#: The grease spot between two lamps: the page's bench; the paper at the middle,
#: unseen; a disc half open; a candle against a bulb; a candle against a 60 W
#: bulb near the balance; no grease (no spot); the engine's least of everything;
#: its most; an eye too coarse for a faint spot (no stretch's end); a faint spot
#: and a coarse eye, the stretch most of the bench; an odd one. Each with its figures and the
#: spot's contrast at eleven places along the bench.
PHOTOMETER_BENCHES = (
    grease_photometer.Bench(),
    grease_photometer.Bench(position_m=0.6),
    grease_photometer.Bench(open_share=0.5),
    grease_photometer.Bench(left="candle"),
    grease_photometer.Bench(left="candle", right="bulb60", position_m=0.1336),
    grease_photometer.Bench(grease=1.0),
    grease_photometer.Bench(position_m=0.01, open_share=0.01, grease=0.01, threshold=0.001, length_m=0.5),
    grease_photometer.Bench(left="hefner", right="bulb40", length_m=5.0, position_m=4.99, threshold=0.2),
    grease_photometer.Bench(grease=0.9, threshold=0.2),
    grease_photometer.Bench(grease=0.7, threshold=0.2, position_m=0.9),
    grease_photometer.Bench(
        left="bulb60", right="hefner", length_m=2.345, position_m=1.7, open_share=0.37, grease=0.63, threshold=0.033
    ),
)
#: Sheets of every scattering and absorption the page reaches, and none.
PHOTOMETER_SHEETS = ((2.4, 0.024), (0.48, 0.024), (0.024, 0.024), (2.4, 0.0), (0.1, 0.0), (5.0, 1.0), (1e-3, 1e-9))
#: The spot's contrast for lights from the front and behind, and the eye's band, at several greasings.
PHOTOMETER_LIGHTS = ((1.0, 1.0), (4.0, 1.0), (1.0, 4.0), (1.0, 0.0), (0.0, 1.0), (123.4, 0.01))
PHOTOMETER_GREASES = (0.01, 0.2, 0.5, 0.9, 1.0)
PHOTOMETER_THRESHOLDS = (0.001, 0.00272, 0.01, 0.02, 0.2, 2.0)


def _finite_or_none(x: float) -> float | None:
    """JSON has no infinity: a stretch running to a lamp is written as ``None``."""
    return x if math.isfinite(x) else None


def _photometer_cases(out: dict[str, Any]) -> None:
    g = grease_photometer
    names = ("LAMPS", "GRAMMAGE_KG_M2", "SCATTER_M2_KG", "ABSORB_M2_KG", "WEBER_LOW")
    names += ("SHORTEST_M", "LONGEST_M", "NEAREST_M", "LEAST_OPEN", "LEAST_GREASE", "LEAST_THRESHOLD")
    names += ("MOST_THRESHOLD",)

    def one(bench: Any) -> dict[str, Any]:
        span = bench.length_m - 2 * g.NEAREST_M
        places = [g.NEAREST_M + span * k / 10 for k in range(11)]
        sweep = []
        for x in places:
            f = g.figures(g.Bench(**{**asdict(bench), "position_m": x}))
            sweep.append([x, f.contrast_left, f.contrast_right])
        return {
            "bench": asdict(bench),
            "ratio": g.ratio(bench),
            "balance_m": g.position_for(bench, 1.0),
            "figures": asdict(g.figures(bench)),
            "sweep": sweep,
        }

    plain = g.paper()
    out["photometer"] = {
        "constants": {name: getattr(g, name) for name in names},
        "paper": asdict(plain),
        "sheets": [[s, k, *asdict(g.sheet(s, k)).values()] for s, k in PHOTOMETER_SHEETS],
        "contrasts": [
            [front, back, grease, g.contrast(front, back, plain, g.spot(grease))]
            for front, back in PHOTOMETER_LIGHTS
            for grease in PHOTOMETER_GREASES
        ],
        "nulls": [[grease, g.null_ratio(plain, g.spot(grease))] for grease in PHOTOMETER_GREASES],
        "bands": [
            [grease, c, *(_finite_or_none(x) for x in g.band(plain, g.spot(grease), c))]
            for grease in PHOTOMETER_GREASES
            for c in PHOTOMETER_THRESHOLDS
        ],
        "sets": [one(bench) for bench in PHOTOMETER_BENCHES],
    }


#: Sticks standing in the air: Burkhardt's model as the page ties it; tied to
#: just fit; a millimetre and 5 mm too long; the tightest; Pellegrino's nine
#: equal strings; the longest sticks on the shortest strings, never taut; the
#: shortest sticks the engine takes; an odd one. Each let go and held at ten
#: twists across the hand's range, let go from five.
TENSEGRITY_PRISMS = (
    tensegrity.Prism(),
    tensegrity.Prism(tighten_m=0.0),
    tensegrity.Prism(tighten_m=-0.001),
    tensegrity.Prism(tighten_m=-0.005),
    tensegrity.Prism(tighten_m=0.005),
    tensegrity.Prism(strut_m=1.468 * tensegrity.END_M, tighten_m=0.0),
    tensegrity.Prism(strut_m=0.4, end_m=0.04, tighten_m=-0.01),
    tensegrity.Prism(strut_m=0.1, end_m=0.07, tighten_m=0.002),
    tensegrity.Prism(strut_m=0.2345, end_m=0.0987, tighten_m=0.0017),
)
TENSEGRITY_TWISTS = (90.0, 100.0, 120.0, 140.0, 149.0, 150.0, 151.0, 160.0, 165.0, 170.0)
TENSEGRITY_FROM = (100.0, 120.0, 140.0, 160.0, 170.0)


def _tensegrity_cases(out: dict[str, Any]) -> None:
    t = tensegrity
    names = ("INCH_M", "STRUT_M", "END_M", "DOWEL_M", "LINE_M", "NYLON_PA", "LINE_EA_N", "WOOD_PA", "DOWEL_EA_N")
    names += ("START_TIGHTEN_M", "REST_DEG", "LEAST_DEG", "MOST_DEG", "HALVINGS", "TAUT", "ZERO", "SWEEPS", "MEMBERS")

    def one(p: Any) -> dict[str, Any]:
        r0 = t.radius_m(p)
        held = [t.shape(p, d) for d in TENSEGRITY_TWISTS]
        turns = [(d, math.radians(d)) for d in TENSEGRITY_TWISTS]
        return {
            "prism": asdict(p),
            "sides": [[d, t.side_m(p, r0, a), t.height_m(p, r0, a)] for d, a in turns],
            "shapes": [asdict(s) for s in held],
            "corners": [t.corners(s) for s in held[::3]],
            "gaps": [t.strut_gap_m(s) for s in held],
            "let_go": [[d, t.let_go(p, d)] for d in TENSEGRITY_FROM],
            "free": t.free_range_deg(p),
            "figures": asdict(t.figures(p)),
            "held_figures": asdict(t.figures(p, 130.0)),
        }

    out["tensegrity"] = {
        "constants": {name: getattr(t, name) for name in names},
        "sets": [one(p) for p in TENSEGRITY_PRISMS],
    }


#: The simplest motor: the page's; a ring of 1 mm, and Härtel's 5 mm (it
#: stands); a worn cell (it stands, and no ring stops it); no press, which no
#: ring stops; a thin and a thick magnet; the checks' long thin column; the
#: engine's least and most; the widest magnet with nothing to hold it back; an
#: odd one. Each with its figures, frame and closed form, its speed and angle
#: at seven times, its push, back-voltage and air at three speeds, and the flux
#: through circles in, at and beyond the magnet, above, at and below its middle.
HOMOPOLAR_MOTORS = (
    homopolar_motor.Motor(),
    homopolar_motor.Motor(ring_m=0.001),
    homopolar_motor.Motor(ring_m=0.005),
    homopolar_motor.Motor(cell_ohm=1.0),
    homopolar_motor.Motor(press_n=0.0),
    homopolar_motor.Motor(thickness_m=0.003),
    homopolar_motor.Motor(thickness_m=0.012),
    homopolar_motor.Motor(diameter_m=0.005, thickness_m=0.04),
    homopolar_motor.Motor(diameter_m=0.005, thickness_m=0.001, ring_m=0.0, press_n=0.0, cell_ohm=0.05),
    homopolar_motor.Motor(diameter_m=0.03, thickness_m=0.04, ring_m=0.01, press_n=0.05, cell_ohm=5.0),
    homopolar_motor.Motor(diameter_m=0.03, thickness_m=0.04, ring_m=0.0, press_n=0.0, cell_ohm=0.05),
    homopolar_motor.Motor(diameter_m=0.0123, thickness_m=0.0077, ring_m=0.0021, press_n=0.0033, cell_ohm=0.27),
)
HOMOPOLAR_TIMES = (0.0, 0.05, 0.3, 1.0, 2.5, 6.0, 30.0)
HOMOPOLAR_SPEEDS = (0.0, 10.0, 300.0)
#: Circles as shares of the magnet's radius and of its half thickness.
HOMOPOLAR_PLACES = ((0.001, 0.0), (0.5, 0.0), (1.0, 0.0), (1.0, 0.5), (1.0, 1.0), (1.0, -1.5), (1.3, 0.0), (3.0, 0.7))
#: Bulirsch's integral: K, E and Π of a mid modulus, E near the logarithm's edge.
HOMOPOLAR_CELS = ((0.7, 1.0, 1.0, 1.0), (0.1, 1.0, 1.0, 0.01), (0.3, 0.2, 1.0, 1.0))


def _homopolar_cases(out: dict[str, Any]) -> None:
    m = homopolar_motor
    names = ("G", "CELL_V", "CELL_OHM", "CELL_LENGTH_M", "CELL_RADIUS_M", "MAGNET_OHM", "REMANENCE_T")
    names += ("COPPER_OHM_M", "COPPER_KG_M3", "WIRE_M", "GAP_M", "PIVOT_M", "FRICTION", "AIR_KG_M3", "DRAG", "RISE")
    names += ("CEL_TOLERANCE", "RING_SEARCH_M", "HALVINGS", "DIAMETER_M", "THICKNESS_M", "RING_M", "PRESS_N")
    names += ("CELL_OHM_RANGE",)

    def one(motor: Any) -> dict[str, Any]:
        r, half = motor.diameter_m / 2, motor.thickness_m / 2
        return {
            "motor": asdict(motor),
            "figures": asdict(m.figures(motor)),
            "frame": asdict(m.frame(motor)),
            "rise": asdict(m.rise(motor)),
            "times": [[t, m.speed_rad_s(motor, t), m.turned_rad(motor, t)] for t in HOMOPOLAR_TIMES],
            "speeds": [
                [w, m.push_n_m(motor, w), m.back_emf_v(motor, w), m.air_n_m(motor, w)] for w in HOMOPOLAR_SPEEDS
            ],
            "fluxes": [[a * r, b * half, m.flux_wb(motor, a * r, b * half)] for a, b in HOMOPOLAR_PLACES],
        }

    out["homopolar"] = {
        "constants": {name: getattr(m, name) for name in names},
        "cels": [[kc, p, a, b, m.cel(kc, p, a, b)] for kc, p, a, b in HOMOPOLAR_CELS],
        "sets": [one(x) for x in HOMOPOLAR_MOTORS],
    }


#: The bungee jump: the page's; without the rope's mass; MIT's 200 lb on four
#: cords and 150 lb on three; a rope as heavy as its jumper from 220 m; one cord
#: from 100 m; 150 kg into the water; the engine's extremes, the heaviest rope
#: on the lightest jumper and the shortest single cord under the heaviest; an
#: odd one. Each with its figures, its page's run and moments before, at and
#: after the rope's end, the lowest point and the run's end.
BUNGEE_JUMPS = (
    bungee.Jump(),
    bungee.Jump(rope_mass=False),
    bungee.Jump(jumper_kg=200 * bungee.LB_KG, rope_mass=False),
    bungee.Jump(jumper_kg=150 * bungee.LB_KG, cords=3, rope_mass=False),
    bungee.Jump(jumper_kg=50.0, rope_m=60.0, height_m=220.0),
    bungee.Jump(cords=1, height_m=100.0),
    bungee.Jump(jumper_kg=150.0),
    bungee.Jump(jumper_kg=20.0, rope_m=100.0, cords=12, height_m=500.0),
    bungee.Jump(jumper_kg=200.0, rope_m=2.0, cords=1, height_m=5.0),
    bungee.Jump(jumper_kg=63.7, rope_m=17.3, cords=5, height_m=88.8),
)
BUNGEE_TIMES = (-1.0, 0.0, 0.01, 1.0, 2.0, 2.0021, 3.3, 7.77, 30.0, 59.99, 60.0, 75.0)
#: The page's rope: depths while slack, states at the rope and past it, steps.
BUNGEE_DEPTHS = (0.0, 0.3, 5.0, 12.5, 19.99, 20.0)
BUNGEE_STATES = (
    (1.0, 10.0, 14.0, False),
    (2.0, 20.05, 20.3, False),
    (2.1, 22.0, 18.0, True),
    (3.0, 30.0, -25.0, True),
    (4.0, 20.5, -30.0, True),
    (5.0, 15.0, -8.0, True),
    (6.0, 39.2, 0.0, True),
)
BUNGEE_STRETCHES = ((2.0, 0.0), (3.0, 0.0), (610 / 249.9, 0.0), (1.9634, 0.2222), (1.05, 1.0), (7.0, 12.5))


def _bungee_cases(out: dict[str, Any]) -> None:
    b = bungee
    names = ("G", "LB_KG", "FOOT_M", "CORD_KL_N", "CORD_KG_M", "DAMPING", "STEP_S", "HALVINGS", "SAMPLES_PER_S")
    names += ("MOST_S", "RUN_S", "SIMPSON_N", "LEAST_JUMPER_KG", "MOST_JUMPER_KG", "LEAST_ROPE_M", "MOST_ROPE_M")
    names += ("MOST_CORDS", "LEAST_HEIGHT_M", "MOST_HEIGHT_M")
    page = b.Jump()

    def one(jump: Any) -> dict[str, Any]:
        course = b.run(jump)
        return {
            "jump": asdict(jump),
            "figures": asdict(b.figures(jump)),
            "run": thin(asdict(course)),
            "moments": [[t, asdict(b.moment(course, t))] for t in BUNGEE_TIMES],
        }

    def state(values: tuple[float, float, float, bool]) -> Any:
        return b.State(t_s=values[0], depth_m=values[1], speed_m_s=values[2], taut=values[3])

    near = b.State(t_s=1.98, depth_m=19.99, speed_m_s=20.3, taut=False)
    turning = b.State(t_s=3.29, depth_m=39.26, speed_m_s=0.004, taut=True)
    out["bungee"] = {
        "constants": {name: getattr(b, name) for name in names},
        "sets": [one(x) for x in BUNGEE_JUMPS],
        "slack": [[y, b.slack_speed_sq(page, y), b.slack_acceleration(page, y, 20.0)] for y in BUNGEE_DEPTHS],
        "states": [
            [asdict(state(s)), b.tension_n(page, state(s)), b.acceleration(page, state(s))] for s in BUNGEE_STATES
        ],
        "steps": [
            [asdict(s), h, [asdict(x) if isinstance(x, b.State) else x for x in b.advance(page, s, h)]]
            for s in (near, turning)
            for h in (0.0004, b.STEP_S)
        ],
        "stretches": [[s, mu, b.pull_weights_at(s, mu)] for s, mu in BUNGEE_STRETCHES],
    }


#: The pendulum with a free disc: the page's; on a rod without mass; a wheel;
#: the disc at the rod's end; Estupiñán et al.'s bar; the disc on the pivot's
#: axis; let go at 90°; a small swing; the engine's extremes; an odd one. Each
#: with its figures and its runs, free and clamped, and the turning points'
#: periods.
CLUTCH_RIGS = (
    clutch_pendulum.Rig(),
    clutch_pendulum.Rig(rod_kg=0.0),
    clutch_pendulum.Rig(rod_kg=0.0, shape="ring"),
    clutch_pendulum.Rig(at_m=1.0),
    clutch_pendulum.Rig(rod_kg=1.333, disc_kg=1.611, radius_m=0.05, at_m=0.95, start_deg=5.0),
    clutch_pendulum.Rig(at_m=0.0),
    clutch_pendulum.Rig(start_deg=90.0),
    clutch_pendulum.Rig(start_deg=0.5, radius_m=0.5, at_m=0.2),
    clutch_pendulum.Rig(rod_m=5.0, rod_kg=100.0, disc_kg=100.0, radius_m=1.0, at_m=5.0, shape="ring", start_deg=60.0),
    clutch_pendulum.Rig(rod_m=0.1, rod_kg=0.0, disc_kg=0.01, radius_m=0.01, at_m=0.1, start_deg=45.0),
    clutch_pendulum.Rig(rod_m=1.37, rod_kg=0.71, disc_kg=2.3, radius_m=0.27, at_m=0.83, start_deg=33.0),
)
CLUTCH_RUN_S = 6.0
#: The page's pendulum with the lever moved: let go and waiting for the bottom,
#: free and clamped; for a turning point; at once, five times; a wait taken back.
CLUTCH_THROWS = (
    (False, (0.0,), "bottom"),
    (True, (0.0,), "bottom"),
    (False, (0.1,), "turn"),
    (True, (0.5, 1.2), "turn"),
    (False, (0.3, 1.1, 2.0, 2.05, 3.3), "now"),
    (True, (0.2003, 0.9, 2.5), "now"),
    (False, (0.1, 0.2), "bottom"),
)


def _clutch_cases(out: dict[str, Any]) -> None:
    c = clutch_pendulum
    names = ("STEP_S", "HALVINGS", "SAMPLES_PER_S", "MOST_S", "LEAST_ROD_M", "MOST_ROD_M", "MOST_KG")
    names += ("LEAST_DISC_KG", "LEAST_RADIUS_M", "MOST_RADIUS_M", "MOST_START_DEG", "SHAPES", "WAITS")
    names += ("START_SIDES", "START_WAIT")
    page = c.Rig()

    def one(rig: Any) -> dict[str, Any]:
        runs = {side: c.run(rig, side == "clamped", CLUTCH_RUN_S) for side in ("free", "clamped")}
        return {
            "rig": asdict(rig),
            "figures": asdict(c.figures(rig)),
            "runs": {side: thin(asdict(r)) for side, r in runs.items()},
            "periods": {side: c.periods(r.events) for side, r in runs.items()},
        }

    def thrown(clamped: bool, requests: tuple[float, ...], wait: str) -> dict[str, Any]:
        r = c.run(page, clamped, CLUTCH_RUN_S, requests, wait)
        return {"clamped": clamped, "requests": list(requests), "wait": wait, "run": thin(asdict(r))}

    states = (
        c.State(t_s=1.0, theta_rad=0.0, omega_rad_s=1.4, phi_rad=0.0, spin_rad_s=0.0, clamped=False),
        c.State(t_s=1.0, theta_rad=0.2, omega_rad_s=-0.9, phi_rad=1.0, spin_rad_s=2.5, clamped=False),
        c.State(t_s=2.0, theta_rad=-0.1, omega_rad_s=0.7, phi_rad=-0.1, spin_rad_s=0.7, clamped=True),
        c.State(t_s=3.0, theta_rad=0.34, omega_rad_s=0.0, phi_rad=0.0, spin_rad_s=0.0, clamped=True, waiting=True),
    )
    near = (
        c.State(
            t_s=0.36, theta_rad=0.0004, omega_rad_s=-1.38, phi_rad=0.0, spin_rad_s=0.0, clamped=False, waiting=True
        ),
        c.State(
            t_s=0.73, theta_rad=-0.349, omega_rad_s=-0.0005, phi_rad=0.0, spin_rad_s=0.0, clamped=True, waiting=True
        ),
        c.State(t_s=0.36, theta_rad=0.0004, omega_rad_s=-1.38, phi_rad=0.0, spin_rad_s=0.0, clamped=False),
    )
    out["clutch"] = {
        "constants": {name: getattr(c, name) for name in names},
        "sets": [one(rig) for rig in CLUTCH_RIGS],
        "throws": [thrown(*t) for t in CLUTCH_THROWS],
        "states": [
            {
                "state": asdict(s),
                "clamped": asdict(c.clamp(page, s)),
                "released": asdict(c.release(page, s)),
                "requested": {w: asdict(c.request(page, s, w)) for w in c.WAITS},
                "swing_j": c.swing_j(page, s),
                "amplitude_deg": c.amplitude_deg(page, s),
            }
            for s in states
        ],
        "steps": [
            [asdict(s), h, w, [asdict(x) if isinstance(x, c.State) else x for x in c.advance(page, s, h, w)]]
            for s in near
            for h in (0.0004, c.STEP_S)
            for w in c.WAITS
        ],
    }


#: The chain falling on a scale: the page's ideal chain and as a ball chain;
#: Hamm and Géminard's, ideal and as their ball chain; the engine's extremes, the
#: shortest and lightest ideal chain, the longest and heaviest ball chain, the
#: bound γ = ½ with the longest links; a γ just under 1 with fine links; an odd
#: one. Each with its figures, its samples, moments before, during and after the
#: fall, and the pan's forces and the time at heights from the top to the pan.
SCALE_CHAINS = (
    chain_scale.Chain(),
    chain_scale.chain_of("ball"),
    chain_scale.chain_of("ideal", chain_scale.HG_LENGTH_M, chain_scale.HG_MASS_KG),
    chain_scale.chain_of("ball", chain_scale.HG_LENGTH_M, chain_scale.HG_MASS_KG),
    chain_scale.Chain(length_m=0.1, mass_kg=1e-3),
    chain_scale.Chain(length_m=5.0, mass_kg=10.0, gamma=chain_scale.BALL_GAMMA, link_m=chain_scale.BALL_LINK_M),
    chain_scale.Chain(length_m=0.3, mass_kg=0.05, gamma=0.5, link_m=0.05),
    chain_scale.Chain(length_m=2.2, mass_kg=0.4, gamma=0.999, link_m=1e-4),
    chain_scale.Chain(length_m=0.73, mass_kg=0.0437, gamma=0.91, link_m=0.0072),
)
#: Moments as shares of the free fall's time, and heights as shares of the chain.
SCALE_TIMES = (-0.5, 0.0, 0.01, 0.25, 0.5, 0.75, 0.9, 0.93, 0.95, 0.99, 1.0, 1.5)
SCALE_HEIGHTS = (0.0, 1e-4, 0.002, 0.01, 0.1, 0.4999, 0.5, 0.5001, 0.9, 0.999999, 1.0)


def _scale_cases(out: dict[str, Any]) -> None:
    s = chain_scale
    names = ("G", "BALL_LINK_M", "BALL_GAMMA", "HG_LENGTH_M", "HG_MASS_KG", "BOUND_GAMMA", "CHAINS", "START_CHAIN")
    names += ("LEAST_LENGTH_M", "MOST_LENGTH_M", "LEAST_MASS_KG", "MOST_MASS_KG", "MOST_LINK_M", "SIMPSON_N")
    names += ("HALVINGS", "W_MID", "SAMPLES", "TAIL")

    def at(chain: Any, share: float) -> list[Any]:
        y = share * chain.length_m
        return [y, s.speed_sq(chain, y), s.tension_n(chain, y), s.push_n(chain, y), s.reading_n(chain, y)]

    def one(chain: Any) -> dict[str, Any]:
        free = s.free_s(chain)
        return {
            "chain": asdict(chain),
            "figures": asdict(s.figures(chain)),
            "samples": thin(asdict(s.samples(chain))),
            "moments": [[k * free, asdict(s.moment(chain, k * free))] for k in SCALE_TIMES],
            "heights": [at(chain, k) for k in SCALE_HEIGHTS],
            "times": [[k * chain.length_m, s.time_at(chain, k * chain.length_m)] for k in SCALE_HEIGHTS],
        }

    out["scale"] = {
        "constants": {name: getattr(s, name) for name in names},
        "sets": [one(chain) for chain in SCALE_CHAINS],
    }


#: The cat that turns as it falls: the page's cat; at the bend for a half turn;
#: a round too slow for 20 inches; the astronaut's thinner halves over 2 s;
#: halves with α = 1; straight; the engine's extremes, the fattest halves folded
#: almost double in the quickest round from the lowest drop and the thinnest
#: barely bent in the slowest from the highest; an odd one. Each with its
#: figures, its run, and its pose, angular momentum and height at moments
#: before, in and after the round.
CAT_FALLS = (
    falling_cat.Fall(),
    falling_cat.Fall(bend_deg=falling_cat.flip_bend_deg(2.0)),
    falling_cat.Fall(round_s=0.5),
    falling_cat.Fall(body="astronaut", slender=3.0, round_s=2.0),
    falling_cat.Fall(slender=math.sqrt(3) / 2),
    falling_cat.Fall(bend_deg=0.0),
    falling_cat.Fall(slender=0.25, bend_deg=170.0, round_s=0.05, drop_m=0.05),
    falling_cat.Fall(body="astronaut", slender=10.0, bend_deg=1.0, round_s=10.0, drop_m=10.0),
    falling_cat.Fall(slender=2.7, bend_deg=33.3, round_s=0.77, drop_m=1.23),
)
#: Moments as shares of the round.
CAT_SHARES = (0.0, 0.1, 0.25, 0.5, 0.9, 1.0, 1.2)
CAT_SLENDERS = (0.25, 0.5, math.sqrt(3) / 2, 1.0, 2.0, 3.0, 5.0, 10.0)
CAT_BENDS = (0.0, 1.0, 30.0, 60.0, 90.0, 120.0, 170.0, 180.0)
CAT_PHASES = (0.0, 0.01, 0.25, 0.5, 0.75, 0.999, 1.0)


def _cat_cases(out: dict[str, Any]) -> None:
    c = falling_cat
    names = ("G", "BODIES", "CAT_KG", "CAT_M", "CAT_SLENDER", "ASTRONAUT_KG", "ASTRONAUT_M", "ASTRONAUT_SLENDER")
    names += ("INCH_M", "DROP_M", "START_BEND_DEG", "START_ROUND_S", "FEET_DEG", "STEP_S", "HALVINGS", "END_SLACK")
    names += ("LEAST_SLENDER", "MOST_SLENDER", "MOST_BEND_DEG", "LEAST_ROUND_S", "MOST_ROUND_S", "LEAST_DROP_M")
    names += ("MOST_DROP_M", "MOST_S")

    def at(fall: Any, t: float) -> list[Any]:
        s = c.advance(fall, c.State(), t)
        return [t, asdict(s), asdict(c.pose(fall, s)), list(c.momentum(fall, s)), c.height_m(fall, t)]

    def one(fall: Any) -> dict[str, Any]:
        return {
            "fall": asdict(fall),
            "figures": asdict(c.figures(fall)),
            "run": thin(asdict(c.run(fall))),
            "moments": [at(fall, k * fall.round_s) for k in CAT_SHARES],
        }

    page = c.Fall()
    half = c.advance(page, c.State(), 0.15)
    late = c.advance(page, c.State(), 0.29)
    bent = c.Fall(bend_deg=90.0)
    steps = ((page, c.State(), 0.3), (page, half, 0.016), (page, late, 0.02), (bent, half, 0.15), (page, late, 0.5))
    out["cat"] = {
        "constants": {name: getattr(c, name) for name in names},
        "sets": [one(fall) for fall in CAT_FALLS],
        "alphas": [[s, c.alpha(s), c.flip_bend_deg(s)] for s in CAT_SLENDERS],
        "shares": [[c.alpha(s), b, c.share(c.alpha(s), b)] for s in CAT_SLENDERS for b in CAT_BENDS],
        "rounds": [[u, c.round_angle(u), c.round_rate(u, 0.3)] for u in CAT_PHASES],
        "steps": [[asdict(f), asdict(s), dt, asdict(c.advance(f, s, dt))] for f, s, dt in steps],
        "feet": [[d, c.on_feet(d)] for d in (0.0, 149.9, 150.0, 180.0, 210.0, 210.1, 540.0, -180.0)],
    }


#: The ring the water holds: the NBS ring in each liquid; wide and small rings of
#: thin and thick wire (the wide thin one the flat edge's limit, the small thick
#: one past Zuidema and Waters' fit); an odd one. Each with its two tables, the
#: tear, the greatest pull, its figures, a curve, the pull at five heights and
#: the surfaces at two, the heights the engine's own.
TENSION_RINGS = (
    du_nouy_ring.Ring(),
    du_nouy_ring.Ring(liquid="soap"),
    du_nouy_ring.Ring(liquid="ethanol"),
    du_nouy_ring.Ring(liquid="glycerol"),
    du_nouy_ring.Ring(radius_m=0.05, wire_m=0.00005),
    du_nouy_ring.Ring(radius_m=0.004, wire_m=0.0005, liquid="glycerol"),
    du_nouy_ring.Ring(radius_m=0.05, wire_m=0.0005, liquid="ethanol"),
    du_nouy_ring.Ring(radius_m=0.004, wire_m=0.00005),
    du_nouy_ring.Ring(radius_m=0.0213, wire_m=0.000317, liquid="soap"),
)
TENSION_TEMPS_K = (248.15, 273.16, 293.15, 323.15, 373.15, 600.0)
TENSION_EDGES = (0.0, 0.5, 1.0, 2**0.5, 1.9, 2.0)


def _tension_cases(out: dict[str, Any]) -> None:
    t = du_nouy_ring
    names = ("G", "IAPWS_B_N_M", "IAPWS_SMALL_B", "IAPWS_MU", "CRITICAL_K", "ROOM_K", "COLDEST_K", "WATER_KG_M3")
    names += ("ETHANOL_KG_M3", "GLYCEROL_KG_M3", "PLATINUM_KG_M3", "SOAP_N_M", "ETHANOL_N_M", "GLYCEROL_N_M")
    names += ("NBS_CIRCUMFERENCE_M", "NBS_RATIO", "NBS_RADIUS_M", "NBS_WIRE_M", "ZW_A", "ZW_B", "ZW_C0", "ZW_C1")
    names += ("RADIUS_M", "WIRE_M", "STEP", "FAR", "AXIS", "NODES", "REACH", "SAMPLES", "HALVINGS", "GOLDEN")
    names += ("ROOT_TOLERANCE", "ROOT_STEPS")

    def table(s: Any) -> dict[str, Any]:
        # The flat node's shooting parameter is −∞, which JSON cannot hold. Not
        # its top's place: a golden search on a flat top, which a last bit moves
        # by some 1e-7; its height there, the reach, is held.
        return thin(
            {
                "psi": list(s.psi),
                "height": list(s.height),
                "volume": list(s.volume),
                "shot": list(s.shot[1:]),
                "reach": s.reach,
            }
        )

    def surfaces(p: Any) -> dict[str, Any]:
        return thin(
            {
                "outer_x": [x for x, _ in p.outer],
                "outer_z": [z for _, z in p.outer],
                "inner_x": [x for x, _ in p.inner],
                "inner_z": [z for _, z in p.inner],
                "outer_theta": p.outer_theta,
                "inner_theta": p.inner_theta,
            }
        )

    def one(ring: Any) -> dict[str, Any]:
        sol = t.solve(ring)
        f = t.figures(sol)
        heights = (-ring.wire_m, 0.0, f.tear_m / 4, f.greatest_m, f.tear_m)
        shown = (f.tear_m / 3, f.greatest_m)
        return {
            "ring": asdict(ring),
            "solution": {
                "capillary_m": sol.capillary_m,
                "big_r": sol.big_r,
                "small_r": sol.small_r,
                "outer": table(sol.outer),
                "inner": table(sol.inner),
                "tear": sol.tear,
                "top": sol.top,
                "top_volume": sol.top_volume,
            },
            "figures": asdict(f),
            "curve": [list(p) for p in t.curve(sol, 12)],
            "pulls": [[h, t.pull_n(sol, h)] for h in heights],
            "profiles": [[h, surfaces(t.profile(sol, h))] for h in shown],
        }

    out["tension"] = {
        "constants": {name: getattr(t, name) for name in names},
        "liquids": {name: asdict(liquid) for name, liquid in t.LIQUIDS.items()},
        "rings": [one(ring) for ring in TENSION_RINGS],
        "waters": [[k, t.water_tension_n_m(k)] for k in TENSION_TEMPS_K],
        "edges": [[h, t.edge_share(h)] for h in TENSION_EDGES],
        "zw": [[asdict(r), p, t.zuidema_waters(r, p)] for r in TENSION_RINGS[:6] for p in (0.02, 0.0771, 0.2)],
    }


#: The glass that vanishes in oil: the page's tank in each liquid; matched to the
#: borosilicate glass in yellow and seen in blue, green, red and deep blue; matched
#: to the window glass; vegetable oil with a vernier eye; the engine's least and
#: most; an odd one. Each with its figures.
_CLOAK_MATCHED = index_matching.matched_index(index_matching.GLASSES["boro"], index_matching.SODIUM_D_NM)
CLOAK_TANKS = (
    *(index_matching.Tank(liquid_n=n) for n in index_matching.LIQUIDS.values()),
    index_matching.Tank(liquid_n=_CLOAK_MATCHED),
    *(index_matching.Tank(liquid_n=_CLOAK_MATCHED, wavelength_nm=nm) for nm in (486.13, 546.07, 656.27, 435.8)),
    index_matching.Tank(liquid_n=index_matching.matched_index(index_matching.GLASSES["soda"], 589.3)),
    index_matching.Tank(liquid_n=1.47, acuity_arcmin=0.13),
    index_matching.Tank(liquid_n=1.0, wavelength_nm=380.0, radius_mm=0.5, wall_mm=1.0, eye_m=0.1, acuity_arcmin=0.05),
    index_matching.Tank(
        liquid_n=1.8, wavelength_nm=780.0, radius_mm=50.0, wall_mm=1000.0, eye_m=10.0, acuity_arcmin=10.0
    ),
    index_matching.Tank(
        liquid_n=1.4321, wavelength_nm=512.3, radius_mm=3.7, wall_mm=83.0, eye_m=1.3, acuity_arcmin=0.7
    ),
)
#: Index ratios from a liquid far above the glass to far below it, and none; heights across the rod.
CLOAK_RATIOS = (0.7, 0.96798, 0.9994, 1.0, 1.00025, 1.0338, 1.10378, 1.47091, 2.2)
CLOAK_HEIGHTS = (0.0, 0.1, 0.5, 0.9, 0.99, 0.999999, -0.5)
CLOAK_ANGLES = (0.0, 0.3, 0.9, 1.2, 1.5, 1.5707963267948966)


def _cloak_cases(out: dict[str, Any]) -> None:
    c = index_matching
    names = ("F_NM", "HELIUM_D_NM", "SODIUM_D_NM", "C_NM", "LIQUIDS", "LIQUID_ABBE", "LIGHTS")
    names += ("LEAST_INDEX", "MOST_INDEX", "SHORTEST_NM", "LONGEST_NM", "THINNEST_MM", "THICKEST_MM")
    names += ("FARTHEST_WALL_MM", "NEAREST_EYE_M", "FARTHEST_EYE_M", "SHARPEST_ARCMIN", "DULLEST_ARCMIN", "BISECTIONS")
    media = [*c.GLASSES.values(), *(c.liquid(n) for n in (1.0, 1.333, 1.47, 1.8))]
    pairs = ((1.000293, 1.47), (1.333, 1.52), (1.52, 1.333), (1.4714, 1.4714), (1.47, 1.4721))

    def one(tank: Any) -> dict[str, Any]:
        return {"tank": asdict(tank), "least_mm": c.least_shift_mm(tank), "figures": asdict(c.figures(tank))}

    out["cloak"] = {
        "constants": {name: getattr(c, name) for name in names},
        "glasses": {name: asdict(glass) for name, glass in c.GLASSES.items()},
        "media": [
            [asdict(m), *c.cauchy(m), [c.index_at(m, nm) for nm in (380.0, 486.13, 589.3, 780.0)]] for m in media
        ],
        "matched": [
            [name, nm, c.matched_index(g, nm)] for name, g in c.GLASSES.items() for nm in (435.8, 589.3, 700.0)
        ],
        "crossings": [
            [name, n, c.crossing_nm(g, c.liquid(n))] for name, g in c.GLASSES.items() for n in (1.0, 1.47, 1.5)
        ],
        "normal": [[n1, n2, c.normal_reflectance(n1, n2)] for n1, n2 in pairs],
        "angled": [[n1, n2, a, *c.reflectance(n1, n2, a)] for n1, n2 in pairs for a in CLOAK_ANGLES],
        "rays": [[m, h, asdict(c.trace(m, 5.0 * h, 5.0, 50.0))] for m in CLOAK_RATIOS for h in CLOAK_HEIGHTS],
        "shares": [
            [m, r, d, least, c.visible_share(m, r, d, least)]
            for m in CLOAK_RATIOS
            for r, d, least in ((5.0, 50.0, 0.16), (2.0, 200.0, 0.02), (40.0, 80.0, 3.0))
        ],
        "lenses": [[m, c.focal_mm(m, 5.0), c.magnification(m, 5.0, 50.0)] for m in CLOAK_RATIOS],
        "sets": [one(tank) for tank in CLOAK_TANKS],
    }


#: The rubber band that warms up: the page's band; Joule's thong at 49 lb and
#: 7.8 °C; four times at the freezing point; a small stretch that cools; none;
#: a light weight that sinks under the lamp; the engine's ends (seven times in
#: boiling water, the least weight, a lamp at naught); an odd one. Each with
#: its figures; the pieces at temperatures, stretches, lengths and weights that
#: cross every branch (a slack band, a release, a stretch past the inversion).
RUBBER_BANDS = (
    rubber_band.Band(),
    rubber_band.Band(stretch=7.75 / 4, room_c=rubber_band.JOULE_C),
    rubber_band.Band(stretch=4.0, room_c=0.0, weight_kg=1.5, lamp_c=80.0),
    rubber_band.Band(stretch=1.05, room_c=30.0, weight_kg=0.05),
    rubber_band.Band(stretch=1.0, lamp_c=20.0),
    rubber_band.Band(stretch=1.5, weight_kg=0.02, lamp_c=40.0),
    rubber_band.Band(stretch=7.0, room_c=100.0, weight_kg=2.0, lamp_c=100.0),
    rubber_band.Band(stretch=2.2, room_c=40.0, weight_kg=0.01, lamp_c=0.0),
    rubber_band.Band(stretch=2.37, room_c=13.7, weight_kg=0.83, lamp_c=51.3),
)
RUBBER_TEMPS_K = (253.15, 273.15, 280.95, 293.15, 333.15, 373.15, 393.15)
RUBBER_QUICK = ((1.0, 1.03), (1.0, 1.2), (1.0, 2.0), (1.0, 4.0), (1.0, 7.0), (3.0, 1.0), (4.0, 1.5), (1.5, 3.0))
RUBBER_WEIGHTS = (0.01, 0.0894, 0.6, 2.0)


def _rubber_cases(out: dict[str, Any]) -> None:
    r = rubber_band
    names = ("G0", "LBF_N", "FOOT_M", "GRAIN_KG", "KELVIN", "JOULE_C", "JOULE_REST_IN")
    names += ("JOULE_GRAINS_FOOT", "JOULE_TABLE", "SPECIFIC_HEAT", "CALORIE_J_G", "CUBIC_PER_K", "SPECIFIC_GRAVITY")
    names += ("LENGTH_M", "WIDTH_M", "THICK_M", "AIR_W_M2_K", "STEEL_PER_K", "STEPS", "HALVINGS")
    names += ("STRETCH", "TEMP_C", "WEIGHT_KG", "REFERENCE_K", "HEAT_J_KG_K", "DENSITY_KG_M3", "THONG_KG_M")
    names += ("STIFFNESS_J_KG",)
    room = r.KELVIN + 20.0
    rest = r.rest_m(room)
    out["rubber"] = {
        "constants": {name: getattr(r, name) for name in names},
        "fit_n": r.fit_pull_n(),
        "temps": [[k, r.rest_m(k), r.growth_per_k(k), r.modulus_pa(k), r.inversion_stretch(k)] for k in RUBBER_TEMPS_K],
        "quick": [[k, a, b, r.quick_k(k, a, b)] for k in RUBBER_TEMPS_K[1:6] for a, b in RUBBER_QUICK],
        "chains": [[k, x, r.chains_k(k, x)] for k in RUBBER_TEMPS_K[1:6] for x in (1.0, 1.2, 3.0, 7.0)],
        "pulls": [[f * rest, k, r.pull_n(f * rest, k)] for f in (0.5, 1.0, 1.0001, 2.0, 7.0) for k in (room, 333.15)],
        "taus": [[x, r.tau_s(x)] for x in (1.0, 2.0, 7.0)],
        "cooled": [
            [room + 1.4, room, x, t, r.cooled_k(room + 1.4, room, x, t)] for x in (1.0, 4.0) for t in (0, 60, 1e4)
        ],
        "hangs": [[w, k, r.hang_stretch(w, k), r.hang_m(w, k)] for w in RUBBER_WEIGHTS for k in (273.15, room, 373.15)],
        "steel": [[a, b, r.steel_m(a, b)] for a, b in ((room, 333.15), (333.15, room), (room, room))],
        "sets": [{"band": asdict(b), "figures": asdict(r.figures(b))} for b in RUBBER_BANDS],
    }


#: The lynx and the hare: the page's woods (Howard's fit from 1900); near the
#: balance; on it; food for 100 thousand hares (a spiral), for 30 (the lynxes
#: die out), for 22 with fast hares (a slide); the slowest corner (a cycle of
#: 307 years, the run at its longest) and the fastest (numbers from 10⁻¹⁴ to
#: 1721); an odd one with and one without food limited. Each with its figures,
#: its run and moments before, between and past its samples; the growths,
#: rates and V at states from the balance to the axes; steps of two lengths.
PREDATOR_WOODS = (
    predator_prey.Woods(),
    predator_prey.Woods(hares=32.0, lynxes=19.4),
    predator_prey.Woods(alpha=0.5, beta=0.025, gamma=0.75, delta=0.025, hares=30.0, lynxes=20.0),
    predator_prey.Woods(limited=True, capacity=100.0),
    predator_prey.Woods(limited=True, capacity=30.0),
    predator_prey.Woods(alpha=1.5, gamma=0.2, delta=0.01, limited=True, capacity=22.0),
    predator_prey.Woods(alpha=0.2, beta=0.06, gamma=0.2, delta=0.06, hares=100.0, lynxes=100.0),
    predator_prey.Woods(alpha=1.5, beta=0.01, gamma=1.5, delta=0.01, hares=1.0, lynxes=1.0),
    predator_prey.Woods(alpha=0.83, beta=0.037, gamma=0.41, delta=0.019, hares=57.3, lynxes=12.9),
    predator_prey.Woods(
        alpha=1.21, beta=0.044, gamma=0.66, delta=0.031, hares=8.8, lynxes=71.0, limited=True, capacity=333.0
    ),
)
PREDATOR_TIMES = (0.0, 0.025, 0.0371, 1.0, 2.7193, 10.0, 39.99, 40.0, 299.97, 1000.0)
PREDATOR_STATES = ((30.0, 4.0), (31.72, 19.39), (75.0, 20.0), (1e-6, 50.0), (500.0, 1e-6), (99.0, 99.0))


def _predator_cases(out: dict[str, Any]) -> None:
    p = predator_prey
    names = ("PELTS", "START_YEAR", "GROWTH", "RATE", "START", "CAPACITY", "STEPS_PER_YEAR", "HALVINGS")
    names += ("SAMPLES_PER_YEAR", "MOST_YEARS", "SPAN_YEARS", "STILL", "KINDS")
    page, fed = p.Woods(), p.Woods(limited=True, capacity=100.0)

    def one(w: Any) -> dict[str, Any]:
        r = p.run(w)
        return {
            "woods": asdict(w),
            "figures": asdict(p.figures(w)),
            "still": p.still(w),
            "balance": list(p.balance(w)),
            "run": thin(asdict(r)),
            "moments": [[t, asdict(p.moment(r, t))] for t in PREDATOR_TIMES],
        }

    out["predator"] = {
        "constants": {name: getattr(p, name) for name in names},
        "sets": [one(w) for w in PREDATOR_WOODS],
        "states": [
            [asdict(w), x, y, list(p.growth(w, x, y)), list(p.rates(w, x, y)), p.conserved(w, x, y)]
            for w in (page, fed)
            for x, y in PREDATOR_STATES
        ],
        "steps": [[x, y, h, list(p.step(page, x, y, h))] for x, y in PREDATOR_STATES for h in (0.001, 0.005)],
        "runs": [[years, thin(asdict(p.run(page, years)))] for years in (0.05, 1.0, 100.0)],
    }


#: The flu in the boarding school: the school's fit; half the boys vaccinated;
#: 73 %, a wave of barely one boy, and 74 %, none; a flu of R₀ 2 over three
#: days; the case study's means; R₀ below one; the engine's corners, R₀ 20 over
#: half a day and R₀ 1.05 over 30 days (still growing after a year), and
#: everyone but the first vaccinated; an odd one. Each with its start, figures,
#: run, the miss against the beds and moments before, between and past its
#: samples; slopes and steps at states from the start to none ill; the final
#: share at corners of its bracket.
EPIDEMIC_OUTBREAKS = (
    epidemic_sir.Outbreak(),
    epidemic_sir.Outbreak(vaccinated=0.5),
    epidemic_sir.Outbreak(vaccinated=0.73),
    epidemic_sir.Outbreak(vaccinated=0.74),
    epidemic_sir.Outbreak(r0=2.0, days_ill=3.0),
    epidemic_sir.Outbreak(r0=1.73 / 0.54, days_ill=1 / 0.54),
    epidemic_sir.Outbreak(r0=0.5),
    epidemic_sir.Outbreak(r0=20.0, days_ill=0.5),
    epidemic_sir.Outbreak(r0=1.05, days_ill=30.0),
    epidemic_sir.Outbreak(vaccinated=1.0),
    epidemic_sir.Outbreak(r0=6.37, days_ill=4.41, vaccinated=0.23),
)
EPIDEMIC_DAYS = (-1.0, 0.0, 0.05, 1.0, 6.0, 6.35, 6.37, 13.99, 14.0, 23.83, 100.0, 1e6)
EPIDEMIC_STATES = ((762.0, 1.0), (202.4, 292.3), (20.0, 0.5), (0.0, 5.0), (500.0, 0.0))
EPIDEMIC_SHARES = (
    (2.0, 1.0, 0.0),
    (3.77, 762 / 763, 0.0),
    (3.77, 0.5, 0.49),
    (0.5, 1.0, 0.0),
    (10.0, 0.2, 0.7),
    (1.0, 0.999, 0.0),
    (5.0, 0.0, 0.5),
    (20.0, 0.99, 0.0),
)


def _epidemic_cases(out: dict[str, Any]) -> None:
    e = epidemic_sir
    names = ("BOYS", "FIRST_ILL", "COUNTED_ILL", "IN_BED", "SCHOOL_R0", "SCHOOL_DAYS", "STEP_D", "SAMPLE_EVERY")
    names += ("END_ILL", "SCHOOL_D", "MOST_D", "OVER_ILL", "LEAST_R0", "MOST_R0", "LEAST_DAYS", "MOST_DAYS", "HALVINGS")
    page = e.Outbreak()

    def one(o: Any) -> dict[str, Any]:
        r = e.run(o)
        return {
            "outbreak": asdict(o),
            "start": list(e.start(o)),
            "figures": asdict(e.figures(o)),
            "run": thin(asdict(r)),
            "rmse": e.bed_rmse(r),
            "moments": [[d, asdict(e.moment(r, d))] for d in EPIDEMIC_DAYS],
        }

    out["epidemic"] = {
        "constants": {name: getattr(e, name) for name in names},
        "sets": [one(o) for o in EPIDEMIC_OUTBREAKS],
        "slopes": [[s, i, list(e.slopes(page, s, i))] for s, i in EPIDEMIC_STATES],
        "steps": [
            [s, i, h, list(e.advance(page, s, i, h))] for s, i in EPIDEMIC_STATES for h in (0.001, e.STEP_D, 0.1)
        ],
        "shares": [[r0, s, i, e.final_share(r0, s, i)] for r0, s, i in EPIDEMIC_SHARES],
    }


#: The compost heap: the page's cubic metre, turned on day 21 and thrice; the
#: smallest heap, a quarter, a half, four and eight cubic metres; air at 5 °C
#: (nothing eats) and −10 °C, 10 and 35 °C; the least food and the most; two
#: turnings on half hours (rounded to the even hour, as Python rounds), one at
#: the start and one at the end; an odd one. Each with its run, its figures,
#: food and heat capacity; the factor at temperatures across and past the
#: cardinal ones; steps and turnings at states from built to hot and empty.
COMPOST_SETS = (
    (compost_heap.Heap(), ()),
    (compost_heap.Heap(), (21.0,)),
    (compost_heap.Heap(), (10.0, 21.5, 40.25)),
    (compost_heap.Heap(volume_m3=0.1), ()),
    (compost_heap.Heap(volume_m3=0.25), ()),
    (compost_heap.Heap(volume_m3=0.5), (30.0,)),
    (compost_heap.Heap(volume_m3=4.0), ()),
    (compost_heap.Heap(volume_m3=8.0, air_c=35.0, food=0.8), (7.0, 14.0, 21.0, 28.0, 35.0, 42.0)),
    (compost_heap.Heap(air_c=5.0), ()),
    (compost_heap.Heap(air_c=-10.0, food=0.1), (84.0,)),
    (compost_heap.Heap(air_c=10.0), ()),
    (compost_heap.Heap(food=0.1), ()),
    (compost_heap.Heap(), (0.4375, 0.5625)),
    (compost_heap.Heap(), (0.0,)),
    (compost_heap.Heap(volume_m3=2.73, air_c=17.3, food=0.37), (19.6,)),
)
COMPOST_TEMPS = (-20.0, 0.0, 5.0, 5.000001, 15.0, 40.0, 55.0, 68.4, 79.999, 80.0, 95.0)
COMPOST_STATES = ((15.0, 52.77, 47.23), (52.04, 20.0, 40.0), (70.0, 30.0, 30.0), (40.0, 0.0, 0.0))


def _compost_cases(out: dict[str, Any]) -> None:
    c = compost_heap
    names = ("T_MIN_C", "T_OPT_C", "T_MAX_C", "RATE_PER_DAY", "GLUCOSE_J_MOL", "GLUCOSE_KG_MOL", "OXYGEN_KG_MOL")
    names += ("OXYGEN_PER_GLUCOSE", "HEAT_J_KG", "OXYGEN_KG_KG", "DENSITY_KG_M3", "WATER_SHARE", "WATER_J_KG_K")
    names += ("DRY_J_KG_K", "LOSS_W_M2_K", "RIM_M", "STEP_S", "SAMPLE_EVERY", "DAYS", "MOST_TURNS", "HOT_C")
    names += ("WARM_C", "VOLUME_M3", "AIR_C", "FOOD_SHARE", "DAY_S", "SCAN_K", "HALVINGS")
    page = c.Heap()

    def one(heap: Any, turns: tuple[float, ...]) -> dict[str, Any]:
        return {
            "heap": asdict(heap),
            "turns": list(turns),
            "food_kg_m3": c.food_kg_m3(heap),
            "heat_capacity_j_k": c.heat_capacity_j_k(heap),
            "built": asdict(c.built(heap)),
            "run": thin(asdict(c.run(heap, turns))),
        }

    out["compost"] = {
        "constants": {name: getattr(c, name) for name in names},
        "sets": [one(heap, turns) for heap, turns in COMPOST_SETS],
        "factors": [[t, c.rate_factor(t), c.production_w(t, 50.0), c.loss_w(page, t)] for t in COMPOST_TEMPS],
        "steps": [
            [list(s), h, asdict(c.advance(page, c.State(*s), h))] for s in COMPOST_STATES for h in (60.0, c.STEP_S)
        ],
        "turned": [[list(s), asdict(c.turned(page, c.State(*s)))] for s in COMPOST_STATES],
    }


#: The pulse in the artery: the page's heart, with two elements and three; stiff
#: arteries of age, with both; 150 beats a minute; the engine's corners, the
#: slowest, smallest stroke through the softest arteries and the most, the
#: fastest and largest through the stiffest and narrowest with three; the
#: Asklepios cohort's means; an odd one. Each with its figures, extremes and
#: mean, twelve beats from an empty aorta, a skipped beat from the steady
#: start, and seven moments of the steady beat (as shares of it), skipped too.
HEART_SETS = (
    windkessel.Heart(),
    windkessel.Heart(three=True),
    windkessel.Heart(compliance=0.55, resistance=1.08 * 1.15),
    windkessel.Heart(compliance=0.55, resistance=1.08 * 1.15, three=True),
    windkessel.Heart(rate=150.0),
    windkessel.Heart(rate=40.0, stroke=10.0, compliance=5.0, resistance=3.0),
    windkessel.Heart(rate=150.0, stroke=150.0, compliance=0.1, resistance=0.3, three=True),
    windkessel.Heart(rate=60.0, stroke=4900 / 60, compliance=1.4, resistance=1.3),
    windkessel.Heart(rate=97.0, stroke=53.0, compliance=0.83, resistance=1.71, three=True),
)
HEART_SHARES = (0.0, 0.0625, 0.1875, 0.375, 0.5, 0.75, 1.0)


def _heart_cases(out: dict[str, Any]) -> None:
    w = windkessel
    names = ("EJECTION_S", "CHARACTERISTIC_SHARE", "RATE_BPM", "STROKE_ML", "RESISTANCE", "COMPLIANCE")
    names += ("AGE_RESISTANCE", "AGE_COMPLIANCE", "DECAY_K", "TEXTBOOK_SYSTOLIC", "TEXTBOOK_DIASTOLIC")
    names += ("LEAST_RATE", "MOST_RATE", "LEAST_STROKE", "MOST_STROKE", "LEAST_COMPLIANCE", "MOST_COMPLIANCE")
    names += ("LEAST_RESISTANCE", "MOST_RESISTANCE", "MOST_PRESSURE", "SCAN", "HALVINGS", "SLICES", "SETTLED")

    def one(h: Any) -> dict[str, Any]:
        p0 = w.steady_start(h)
        moments = []
        for share in HEART_SHARES:
            t = share * w.period_s(h)
            moments.append(
                [
                    t,
                    w.pressure(h, p0, t),
                    w.windkessel(h, p0, t),
                    w.inflow(h, t),
                    w.outflow(h, p0, t),
                    w.drained_ml(h, p0, t),
                    w.pressure(h, p0, t, skipped=True),
                    w.drained_ml(h, p0, t, skipped=True),
                ]
            )
        return {
            "heart": asdict(h),
            "figures": asdict(w.figures(h)),
            "extremes": asdict(w.extremes(h)),
            "mean": w.mean_pressure(h, 0.0),
            "filling": list(w.starts(h, 0.0, 12)),
            "skipped": list(w.starts(h, p0, 3, skipped=(1,))),
            "moments": moments,
        }

    out["heart"] = {
        "constants": {name: getattr(w, name) for name in names},
        "sets": [one(h) for h in HEART_SETS],
    }


#: The spark in the nerve: the page's start (the touch fibre's chain, 40 mV),
#: the bare chain; just over and under the thresholds; no stimulus; a second
#: stimulus in the refractory time, just after it, late and at the corners;
#: the strongest. Each with its run (a few of its profiles), its moments
#: before, between and after its profiles. The rates across the depolarization
#: and at their limits, the resting gates, the coupling, the space unit;
#: steps of small chains from rest, lifted and excited; trials at the
#: threshold; the figures of the page's fibres and of the corners.
NERVE_RUNS = (
    (True, 40.0, None),
    (False, 40.0, None),
    (False, 18.0, None),
    (False, 17.9, None),
    (True, 18.4, None),
    (True, 18.3, None),
    (False, 0.0, None),
    (False, 40.0, 2.0),
    (True, 40.0, 3.0),
    (False, 100.0, 10.0),
    (True, 25.0, 0.2),
    (True, 100.0, 20.0),
)
NERVE_PICKED = (0, 1, 40, 100, 200, -1)
NERVE_MOMENTS = (-1.0, 0.0, 0.0125, 0.6, 1.0, 2.3337, 6.0, 99.0)
NERVE_DEPOLARIZATIONS = (-30.0, -1.0, 0.0, 9.9999995, 10.0, 10.0000005, 24.9999999, 25.0, 50.0, 115.0, 130.0)
NERVE_DIAMETERS = (0.1, 1.0, 10.0, 119.0, 476.0, 1000.0)
NERVE_FIBRES = ((476.0, False), (1.0, False), (10.0, True), (20.0, True), (0.1, False), (1000.0, False), (30.0, True))
NERVE_TRIALS = ((False, 17.9), (False, 18.0), (True, 18.3), (True, 18.4), (False, 0.5), (True, 100.0))


def _nerve_chains() -> list[tuple[list[float], list[float], list[float], list[float], float]]:
    """Small chains to step: at rest, lifted at one end and in the middle, excited."""
    n = nerve_impulse
    m0, h0, n0 = n.resting()
    rest = [[0.0] * 5, [m0] * 5, [h0] * 5, [n0] * 5]
    lifted = [[40.0, 40.0, 0.0, 0.0, 0.0], [m0] * 5, [h0] * 5, [n0] * 5]
    middle = [[0.0, 0.0, 25.0, 0.0, 0.0], [m0] * 5, [h0] * 5, [n0] * 5]
    excited = [[90.0, 60.0, 10.0, -5.0, 0.0], [0.9, 0.6, 0.2, 0.05, 0.05], [0.2, 0.3, 0.5, 0.6, 0.6], [0.6] * 5]
    return [(*chain, kappa) for chain in (rest, lifted, middle, excited) for kappa in (n.coupling_per_ms(False), 423.0)]


def _nerve_cases(out: dict[str, Any]) -> None:
    n = nerve_impulse
    names = ("CAPACITY_UF", "G_NA", "G_K", "G_LEAK", "E_NA", "E_K", "E_LEAK", "RATES_C", "Q10", "TEMPERATURE_C")
    names += ("PHI", "SQUID_UM", "AXOPLASM_OHM_CM", "HH_K_PER_MS", "HH_COMPUTED_M_S", "SQUID_MEASURED_M_S")
    names += ("HH_SPIKE_MV", "HH_RISE_V_S", "INTERNODE_PER_D", "AXON_PER_D", "NODE_UM", "BOYD_KALU_M_S_PER_UM")
    names += ("TOUCH_UM", "PAIN_UM", "PATH_M", "STEP_MS", "GRID", "COMPARTMENTS", "STIMULATED", "STIMULATED_NODES")
    names += ("NEAR", "FAR", "ELECTRODE", "LEVEL_MV", "PROFILE_EVERY", "AFTER_MS", "TRIAL_MS", "DIED_MV")
    names += ("REFERENCE_MV", "HALVINGS", "MOST_MV", "LEAST_UM", "MOST_UM", "MOST_MYELIN_UM")
    names += ("LEAST_SECOND_MS", "MOST_SECOND_MS")

    def one(myelin: bool, strength: float, second: float | None) -> dict[str, Any]:
        r = n.run(myelin, n.Stimulus(strength_mv=strength, second_ms=second))
        shown = {k: v for k, v in asdict(r).items() if k != "profiles"}
        return {
            "myelin": myelin,
            "stimulus": asdict(r.stimulus),
            "run": thin(shown),
            "profiles": [thin(list(r.profiles[i])) for i in NERVE_PICKED],
            "count": len(r.profiles),
            "moments": [[t, thin(list(n.profile_at(r, t)))] for t in NERVE_MOMENTS],
        }

    out["nerve"] = {
        "constants": {name: getattr(n, name) for name in names},
        "picked": list(NERVE_PICKED),
        "rates": [[u, list(n.rates(u))] for u in NERVE_DEPOLARIZATIONS],
        "resting": list(n.resting()),
        "coupling": [n.coupling_per_ms(False), n.coupling_per_ms(True)],
        "space": [[d, n.space_unit_mm(d)] for d in NERVE_DIAMETERS],
        "steps": [[*chain, list(n.advance(*chain))] for chain in _nerve_chains()],
        "trials": [[myelin, s, n.fires(myelin, s)] for myelin, s in NERVE_TRIALS],
        "thresholds": [n.threshold_mv(False), n.threshold_mv(True)],
        "paces": [n.pace_per_ms(False), n.pace_per_ms(True)],
        "figures": [[d, my, asdict(n.figures(n.Fibre(diameter_um=d, myelin=my)))] for d, my in NERVE_FIBRES],
        "sets": [one(*k) for k in NERVE_RUNS],
    }


#: The ants on two bridges: the page's bridge and its second run (settling on
#: the long branch); equal branches; n 1 and 4; ten ants a minute and 240, the
#: page's ends; the page's longest branch and the engine's; the short branch put
#: in late, with n 1; the least ants and the most; an odd one. Each with its
#: figures, minutes, the log's length, a digest of it and its first and last
#: choices, the marks at the end and at seven moments; the choice at marks across
#: its corners; the departures; the hundred runs of five bridges; the bins.
ANTS_BRIDGES = (
    ant_bridge.Bridge(),
    ant_bridge.Bridge(seed=1990),
    ant_bridge.Bridge(long_cm=12.5),
    ant_bridge.Bridge(exponent=1),
    ant_bridge.Bridge(exponent=4),
    ant_bridge.Bridge(ants_per_min=10.0),
    ant_bridge.Bridge(ants_per_min=240.0),
    ant_bridge.Bridge(long_cm=37.5),
    ant_bridge.Bridge(long_cm=50.0, exponent=3),
    ant_bridge.Bridge(late=True),
    ant_bridge.Bridge(late=True, exponent=1),
    ant_bridge.Bridge(ants_per_min=1.0, long_cm=13.0),
    ant_bridge.Bridge(ants_per_min=600.0, long_cm=19.5, seed=4294967295),
    ant_bridge.Bridge(long_cm=31.5, ants_per_min=37.0, exponent=2, seed=271828),
)
ANTS_TICKS = (0, 24, 25, 65, 240, 7199, 14399)
ANTS_MARKS = ((0.0, 0.0), (77.0, 30.0), (10.0, 2.0), (0.0, 3576.0), (1e6, 0.0), (0.5, 0.25), (3.0, 3.0))
ANTS_MANY = (
    ant_bridge.Bridge(),
    ant_bridge.Bridge(long_cm=12.5),
    ant_bridge.Bridge(long_cm=12.5, exponent=1),
    ant_bridge.Bridge(late=True),
    ant_bridge.Bridge(ants_per_min=120.0, long_cm=18.0, seed=7),
)


def _ants_cases(out: dict[str, Any]) -> None:
    a = ant_bridge
    names = ("SHORT_CM", "GOSS_RATIO", "SPEED_CM_S", "TICK_S", "TICKS_PER_MIN", "THRESHOLD", "EXPONENTS")
    names += ("MOST_EXPONENT", "EXHIBIT_LONG_CM", "EXHIBIT_RATE", "EXHIBIT_EXPONENT", "EXHIBIT_SEED", "RUN_MIN")
    names += ("LATE_MIN", "WINDOW_MIN", "RUNS", "BINS", "DECIDED", "GOSS_BINS", "GOSS_LATE_BINS", "LONGEST_CM")
    names += ("LEAST_RATE", "MOST_RATE", "NEST", "FOOD", "SHORT", "LONG")

    def one(b: Any) -> dict[str, Any]:
        r = a.run(b)
        return {
            "bridge": asdict(b),
            "figures": asdict(a.figures(b, r)),
            "minutes": r.minutes,
            "short": list(r.short),
            "total": list(r.total),
            "log_length": len(r.log),
            "log_digest": sum((t * 4 + fork * 2 + branch) * (i % 7 + 1) for i, (t, fork, branch) in enumerate(r.log)),
            "log_head": [list(e) for e in r.log[:12]],
            "log_tail": [list(e) for e in r.log[-6:]],
            "marks": [list(m) for m in r.marks],
            "late_chance": r.late_chance,
            "moments": [[t, [list(m) for m in a.marks_at(r, t)]] for t in ANTS_TICKS],
            "share": a.share(r),
            "decided": a.decided_min(r),
        }

    out["ants"] = {
        "constants": {name: getattr(a, name) for name in names},
        "sets": [one(b) for b in ANTS_BRIDGES],
        "choices": [[s, lg, n, a.choice(s, lg, n)] for s, lg in ANTS_MARKS for n in (1, 2, 3, 4)],
        "departures": [[i, f, a.departure_tick(i, f)] for i in (0, 1, 2, 7, 59, 1000) for f in (1.0, 7.0, 60.0, 600.0)],
        "crossings": [[cm, a.crossing_ticks(cm)] for cm in (12.5, 13.0, 25.0, 37.5, 50.0)],
        "many": [[asdict(b), asdict(a.many(b))] for b in ANTS_MANY],
        "bins": [[s, a.bin_of(s)] for s in (0.0, 0.19, 0.2, 0.6, 0.79999, 0.8, 0.99, 1.0)],
    }


#: Why the elephant has thick legs: the mouse itself and just over it, the
#: mouse's breaking mass, a kilogram, Haldane's ten times as long, just under,
#: at and over the top of Biewener's range, Benedict's elephant, the heaviest
#: and an odd one, each in every build at the page's safety and at the
#: extremes; the breaking masses of every build at safeties from none to spare
#: to the most, across the top of the upright range; the fire, its lines and the
#: pulse from a gram to a whale.
SCALING_MASSES = (0.021, 0.0211, 0.567, 1.0, 21.0, 299.9, 300.0, 300.1, 3672.0, 10_000.0, 47.3)
SCALING_SAFETIES = (1.0, 1.2, 1.2397, 1.24, 2.0, 3.0, 4.0, 7.3, 10.0)
SCALING_FIRES = (0.001, 0.021, 1.0, 70.0, 3672.0, 70_000.0)


def _scaling_cases(out: dict[str, Any]) -> None:
    s = body_scaling
    names = ("MOUSE_KG", "MOST_KG", "ELEPHANT_KG", "BUILDS", "LENGTH_POWER", "NEEDED_POWER", "BONE_SLOPE")
    names += ("POSTURE_POWER", "UPRIGHT_KG", "SAFETY", "LEAST_SAFETY", "MOST_SAFETY", "KLEIBER_KCAL_DAY")
    names += ("KLEIBER_POWER", "SURFACE_POWER", "KCAL_J", "DAY_S", "PULSE_PER_MIN", "PULSE_POWER", "TABLE")

    def one(m: float, build: str, safety: float) -> dict[str, Any]:
        animal = s.Animal(mass_kg=m, build=build, safety=safety)
        return {"animal": asdict(animal), "figures": asdict(s.figures(animal))}

    out["scaling"] = {
        "constants": {name: getattr(s, name) for name in names},
        "fit": list(s.fit()),
        "sets": [one(m, b, safety) for m in SCALING_MASSES for b in s.BUILDS for safety in (1.0, 3.0, 10.0)],
        "factors": [
            [m, b, s.ratio(m), s.length_factor(m), s.bone_factor(m, b), s.posture_factor(m, b), s.stress_factor(m, b)]
            for m in SCALING_MASSES
            for b in s.BUILDS
        ],
        "breaking": [[b, safety, s.breaking_kg(b, safety)] for b in s.BUILDS for safety in SCALING_SAFETIES],
        "fires": [
            [m, s.power_w(m), s.food_kcal_day(m), s.pulse_per_min(m), [s.line_w(m, p) for p in (2 / 3, 0.75, 1.0)]]
            for m in SCALING_FIRES
        ],
    }


#: When to take it: rules on one applicant, two, three (the worked example),
#: eight, eleven, a hundred (the page's start, the best rule, one of the best
#: two's best pair, a second best taken at once, nothing but the last) and a
#: thousand; the best rules for both goals from one applicant to a thousand;
#: the worth of every place at a few stages; rounds from naught, the exhibit's
#: seed and the generator's last, one wrapping round; the places so far.
SECRETARY_RULES = (
    (1, 0, 1),
    (2, 0, 2),
    (2, 1, 2),
    (3, 1, 3),
    (3, 0, 1),
    (8, 3, 8),
    (11, 4, 11),
    (100, 10, 100),
    (100, 37, 100),
    (100, 34, 66),
    (100, 0, 0),
    (100, 99, 100),
    (1000, 368, 1000),
)
SECRETARY_BEST = (1, 2, 3, 4, 8, 11, 20, 100, 1000)
SECRETARY_WORTHS = ((1, 1), (10, 1), (10, 4), (10, 10), (100, 37), (100, 99))
SECRETARY_ROUNDS = ((0, 50), (1960, 200), (2**32 - 3, 5))


def _secretary_cases(out: dict[str, Any]) -> None:
    s = secretary
    names = ("GOALS", "MOST_APPLICANTS", "ROUNDS_A_PRESS", "MOST_ROUNDS", "TIE", "BISECTIONS")

    def one(n: int, look: int, look_two: int) -> dict[str, Any]:
        rule = s.Rule(applicants=n, look=look, look_two=look_two)
        return {
            "rule": asdict(rule),
            "accepted": [s.accepted(rule, k) for k in range(1, min(n, 40) + 1)],
            "reach_last": s.reach_last(rule),
            "figures": {goal: asdict(s.figures(rule, goal)) for goal in s.GOALS},
            "rounds": [[seed, list(map(list, s.rounds(rule, seed, count)))] for seed, count in SECRETARY_ROUNDS],
        }

    def best(n: int, goal: str) -> list[Any]:
        rule, value = s.best_rule(n, goal)
        return [n, goal, asdict(rule), value]

    rounds_of = ((1, 0), (2, 7), (10, 1960), (100, 1960), (100, 2**32 - 1))
    out["secretary"] = {
        "constants": {name: getattr(s, name) for name in names},
        "worths": [
            [n, k, x, goal, s.worth(n, k, x, goal)]
            for n, k in SECRETARY_WORTHS
            for x in range(1, min(k, 3) + 1)
            for goal in s.GOALS
        ],
        "best": [best(n, goal) for n in SECRETARY_BEST for goal in s.GOALS],
        "limits": {"shares": list(s.two_limit_shares()), "best": s.limit("best"), "two": s.limit("two")},
        "orders": [[n, seed, list(s.order(n, seed))] for n, seed in rounds_of],
        "so_far": [[n, seed, list(s.places_so_far(s.order(n, seed)))] for n, seed in rounds_of],
        "sets": [one(*r) for r in SECRETARY_RULES],
    }


#: How the zebra gets its stripes: the page's zebra and cheetah; equal speeds;
#: a fast inhibitor, a fast activator (no pattern), the slowest pair, the
#: least and the most supply, just within and past the Turing space. Each
#: with its figures, its band, its fastest wave and the growth at waves across
#: the lattice's range; the least ratio across B; wave-lengths across q. The
#: skin's cells; thirty steps of five coats, the cheetah's 1,000 and the
#: zebra's 3,750 with what they show; patterns drawn by rule; Turing's ring
#: from five coats, a hundred steps and its peaks at the end.
ZEBRA_COATS = (
    turing_patterns.Coat(),
    turing_patterns.Coat(supply_b=1.0),
    turing_patterns.Coat(d_v=0.25),
    turing_patterns.Coat(d_u=0.05, d_v=10.0, supply_b=1.2, seed=7, ring_cells=60),
    turing_patterns.Coat(d_u=1.0, d_v=0.05, supply_b=2.0, seed=2**32 - 1, ring_cells=8),
    turing_patterns.Coat(d_u=0.05, d_v=0.05, supply_b=0.9, seed=0, ring_cells=120),
    turing_patterns.Coat(supply_b=1.71, ring_cells=40),
    turing_patterns.Coat(supply_b=1.72, ring_cells=33),
)
ZEBRA_QS = (0.0, 0.1, 0.5, 0.8619, 1.0, 1.382, 2.0, 2.376, 3.0, 4.0, 8.0)
ZEBRA_SUPPLIES = (0.9, 1.0, 1.2, 1.55, 1.71, 1.72, 2.0)
ZEBRA_WAVES = (0.01, 0.5, 1.0, 2.0, 3.99, 4.0, 6.0)
ZEBRA_CELLS = (0, 1, 500, 700, 1403, 1404, 1500, 1609)
ZEBRA_RULES = ("stripes", "spots", "holes", "mixed")


def _zebra_digest(values: list[float]) -> list[float]:
    """A field's plain sum and a weighted one, added cell by cell in order."""
    plain, weighted = 0.0, 0.0
    for k, x in enumerate(values):
        plain += x
        weighted += x * (k % 7 + 1)
    return [plain, weighted]


def _zebra_ruled(rule: str, level: float) -> list[float]:
    """A field drawn by rule on the skin's cells: dark a fifth above ``level``,
    light a fifth below."""
    sk = turing_patterns.skin()

    def dark(x: int, y: int) -> bool:
        if rule == "stripes" or (rule == "mixed" and x < 12):
            return (x // 3) % 2 == 0
        spot = x % 6 < 2 and y % 6 < 2
        return not spot if rule == "holes" else spot

    return [level * (1.2 if dark(x, y) else 0.8) for x, y in zip(sk.xs, sk.ys, strict=True)]


def _zebra_cases(out: dict[str, Any]) -> None:
    z = turing_patterns
    names = ("SUPPLY_A", "ZEBRA_B", "CHEETAH_B", "START_DU", "START_DV", "START_SEED", "TURING_CELLS", "NOISE")
    names += ("STEP_SHARE", "STEP_MOST", "GOLDEN_STEPS", "LEAST_D", "MOST_DU", "MOST_DV", "LEAST_B", "MOST_B")
    names += ("LEAST_RING", "MOST_RING", "MOST_SEED", "MOST_CELL_STEPS", "SKIN_W", "SKIN_H", "BODY", "TAIL_FROM")
    names += ("TAIL_TO", "TAIL_MID", "TAIL_BASE", "TAIL_TIP", "FLAT", "SPOT_SHARE", "STRIPE_SHARE", "KINDS")
    sk = z.skin()

    def coat(c: Any) -> dict[str, Any]:
        top = z.fastest(c)
        return {
            "coat": asdict(c),
            "figures": asdict(z.figures(c)),
            "band": None if z.band(c) is None else list(z.band(c)),
            "fastest": None if top is None else list(top),
            "growth": [[q, z.growth(c, q)] for q in ZEBRA_QS],
            "step": z.step_of(c),
        }

    def stepped(c: Any, steps: int) -> dict[str, Any]:
        u, v = z.start(c)
        start = {"u": thin(u), "v": thin(v), "digest": _zebra_digest(u) + _zebra_digest(v)}
        left = steps
        while left > 0:
            u, v = z.advance(c, u, v, min(left, 1000))
            left -= min(left, 1000)
        end = {"u": thin(u), "v": thin(v), "digest": _zebra_digest(u) + _zebra_digest(v)}
        return {"coat": asdict(c), "steps": steps, "start": start, "end": end, "pattern": asdict(z.pattern(c, u))}

    def ring(c: Any) -> dict[str, Any]:
        u, v = z.ring_start(c)
        start = list(u)
        u, v = z.ring_advance(c, u, v, 100)
        after = [list(u), list(v)]
        u, _ = z.ring_run(c, 200.0)
        return {"coat": asdict(c), "start": start, "after": after, "peaks": z.peaks(c, u)}

    level = z.steady(z.ZEBRA_B)[0]
    out["zebra"] = {
        "constants": {name: getattr(z, name) for name in names},
        "coats": [coat(c) for c in ZEBRA_COATS],
        "jacobians": [[b, list(z.steady(b)), list(z.jacobian(b)), z.critical_ratio(b)] for b in ZEBRA_SUPPLIES],
        "waves": [[q, z.wavelength(q)] for q in ZEBRA_WAVES],
        "skin": {
            "count": len(sk.xs),
            "xs": thin(list(sk.xs)),
            "ys": thin(list(sk.ys)),
            "body": thin(list(sk.body)),
            "neighbours": [[k, list(sk.neighbours[k])] for k in ZEBRA_CELLS],
            "columns": [[len(c), c[0]] for c in sk.columns],
        },
        "runs": [stepped(c, 30) for c in ZEBRA_COATS[:5]]
        + [stepped(ZEBRA_COATS[1], 1000), stepped(ZEBRA_COATS[0], 3750)],
        "ruled": [[rule, asdict(z.pattern(z.Coat(), _zebra_ruled(rule, level)))] for rule in ZEBRA_RULES],
        "rings": [ring(c) for c in ZEBRA_COATS[:6]],
    }


def cases() -> dict[str, Any]:
    out: dict[str, Any] = {
        "written_by": "cd backend && uv run python ../scripts/write-experiments-cases.py",
        "constants": {
            "sphere": {
                name: getattr(sphere, name)
                for name in ("G", "SOLID", "HOLLOW", "RESISTANCE_FADE_M_S", "STEP_S", "SAMPLES_PER_S", "MAX_DURATION_S")
            },
            "coil": {
                name: getattr(coil, name)
                for name in (
                    "G",
                    "MU0",
                    "RESISTANCE_FADE_M_S",
                    "STEP_S",
                    "SAMPLES_PER_S",
                    "MAX_DURATION_S",
                    "STEEPEST_RAD",
                    "STANDING_M_S",
                )
            },
        },
        "sphere": [],
        "coil": [],
        "timing": {},
        "platform": [],
        "inertia": [],
        "pit": [],
        "elephant": [],
        "elephant_points": [],
        "smoke": [],
        "cannon": [],
        "jacobi": [],
        "pendulum_angles": [],
        "swing": [],
        "wave": [],
        "harmonograph": [],
        "cone": [],
        "parabola_surfaces": [],
        "parabola_spins": [],
        "coupled": [],
        "peg": [],
        "maxwell": [],
        "chaos": [],
        "waterwheel": [],
        "foucault": [],
        "coriolis": [],
        "cradle": [],
        "well": [],
        "resonance": [],
        "gyroscope": [],
        "arch": [],
        "levitation": [],
        "circuit": [],
        "plates": [],
        "bounce": [],
        "diver": [],
        "rainbow": [],
        "sky": {"tubes": [], "sun": []},
        "slits": [],
    }
    _second_series(out)
    out["inputs"] = _inputs()
    for name, case in HARMONOGRAPH_CASES.items():
        h = case["h"]
        step = case.get("step_s", harmonograph.STEP_S)
        out["harmonograph"].append(
            {
                "name": name,
                "h": asdict(h),
                "duration_s": case["duration_s"],
                "step_s": step,
                "start": [list(harmonograph.start(h.pen)), list(harmonograph.start(h.board))],
                "figures": asdict(harmonograph.figures(h)),
                "run": thin(asdict(harmonograph.draw(h, case["duration_s"], step))),
            }
        )
    out["constants"]["platform"] = {name: getattr(platform, name) for name in ("SAMPLES_PER_S", "MAX_DURATION_S")}
    out["constants"]["elephant"] = {
        name: getattr(elephant, name)
        for name in (
            "G",
            "RHO",
            "NU",
            "DRAG",
            "DECAY",
            "SPREAD",
            "RINGS",
            "SPOKES",
            "STEP_S",
            "SAMPLES_PER_S",
            "MAX_DURATION_S",
            "MAX_TILT_DEG",
        )
    }
    for name, case in ELEPHANT_CASES.items():
        result = elephant.run(case["elephant"], case["moves"], case["duration_s"])
        out["elephant"].append(
            {
                "name": name,
                "elephant": asdict(case["elephant"]),
                "moves": [asdict(m) for m in case["moves"]],
                "duration_s": case["duration_s"],
                "run": thin(asdict(result)),
            }
        )
    out["constants"]["smoke"] = {
        name: getattr(smoke, name)
        for name in (
            "RHO",
            "NU",
            "FORMATION",
            "RING_SHARE",
            "CORE_SHARE",
            "TURBULENT_GROWTH",
            "STEP_S",
            "FLIGHT_STEP_S",
            "SAMPLES_PER_S",
            "MAX_FLIGHT_S",
            "CEILING_M",
        )
    }
    for name, case in SMOKE_PRESSES.items():
        times, depths = smoke.push_samples(case["push"])
        ring = smoke.ring_of(case["exhibit"], times, depths)
        entry: dict[str, Any] = {
            "name": name,
            "exhibit": asdict(case["exhibit"]),
            "times": list(times),
            "depths": list(depths),
            "ring": asdict(ring),
            "flight": None,
        }
        if name in SMOKE_FLIGHTS:
            entry["flight_s"] = SMOKE_FLIGHTS[name]
            entry["flight"] = thin(asdict(smoke.flight(case["exhibit"], ring, SMOKE_FLIGHTS[name])))
        out["smoke"].append(entry)
    hand = smoke.SmokeExhibit()
    out["smoke"].append(
        {
            "name": "a hand, uneven",
            "exhibit": asdict(hand),
            "times": list(SMOKE_HAND[0]),
            "depths": list(SMOKE_HAND[1]),
            "ring": asdict(smoke.ring_of(hand, *SMOKE_HAND)),
            "flight": None,
        }
    )
    out["constants"]["cannon"] = {
        name: getattr(cannon, name)
        for name in (
            "G",
            "RHO",
            "CD",
            "POISSON",
            "STEP_S",
            "SUBSTEPS",
            "CONTACT_STEP_S",
            "SAMPLES_PER_S",
            "MAX_S",
            "MIN_CLOSING_M_S",
            "RESTING_M_S",
            "SETTLING_SHARE",
            "RESTING_SWING",
            "IMPACT_EVERY",
            "IMPACT_WINDOW_S",
            "LAUNCH_WINDOW_S",
            "LAUNCH_WORK",
            "MAX_BALLS",
        )
    }
    for name, case in CANNON_CASES.items():
        stack = case["stack"]
        out["cannon"].append(
            {
                "name": name,
                "stack": asdict(stack),
                "duration_s": case["duration_s"],
                "drop": thin(asdict(cannon.drop(stack, case["duration_s"]))),
                "impact_m_s": cannon.impact_speed(stack),
                "launch": asdict(cannon.launch(stack)),
            }
        )
    for s_m, e_m, tilt in ELEPHANT_POINTS:
        el = elephant.Elephant()
        x_m = s_m * elephant.axes(tilt)[0][0] + e_m * elephant.axes(tilt)[1][0]
        y_m = s_m * elephant.axes(tilt)[0][1] + e_m * elephant.axes(tilt)[1][1]
        state = (x_m, y_m, 0.3, -0.2)
        cover = elephant.cover(el, s_m, e_m)
        out["elephant_points"].append(
            {
                "elephant": asdict(el),
                "s_m": s_m,
                "e_m": e_m,
                "tilt_deg": tilt,
                "state": list(state),
                "cover": asdict(cover),
                "acceleration": list(elephant.acceleration(el, tilt, state)),
                "step": list(elephant.step(el, tilt, state)),
            }
        )
    out["constants"]["pit"] = {
        name: getattr(pit, name)
        for name in (
            "G",
            "STIFFNESS",
            "LINING_RESTITUTION",
            "BALL_RESTITUTION",
            "FRICTION",
            "SLIP_DAMPING",
            "ROLLING",
            "DT",
            "EVERY",
            "STILL_M_S",
            "STILL_FOR_S",
            "LONGEST_AFTER_S",
        )
    }
    for name, spec in PIT_CASES.items():
        answer = race.race(spec)
        entries = race.entries(answer)
        result = pit.run(answer.basin, answer.ball_radius_m, answer.inertia, entries)
        out["pit"].append(
            {
                "name": name,
                "basin": asdict(answer.basin),
                "radius_m": answer.ball_radius_m,
                "inertia": answer.inertia,
                "entries": [asdict(e) for e in entries],
                "run": thin(asdict(result)),
            }
        )
    for name, case in SPHERE_CASES.items():
        start_angle = case.get("start_angle_deg", 0.0)
        start_speed = case.get("start_speed_m_s", 0.0)
        step_s = case.get("step_s", sphere.STEP_S)
        result = sphere.run(case["sphere"], case["drive"], start_angle, start_speed, step_s)
        out["sphere"].append(
            {
                "name": name,
                "sphere": asdict(case["sphere"]),
                "drive": asdict(case["drive"]),
                "start_angle_deg": start_angle,
                "start_speed_m_s": start_speed,
                "step_s": step_s,
                "run": thin(asdict(result)),
            }
        )
    for name, case in COIL_CASES.items():
        exhibit = case.get("exhibit", coil.CoilExhibit())
        start_x = case.get("start_x_m")
        start_speed = case.get("start_speed_m_s", 0.0)
        result = coil.run(exhibit, case["visitor"], case["duration_s"], start_x, start_speed)
        out["coil"].append(
            {
                "name": name,
                "exhibit": asdict(exhibit),
                "visitor": _visitor(case["visitor"]),
                "duration_s": case["duration_s"],
                "start_x_m": start_x,
                "start_speed_m_s": start_speed,
                "run": thin(asdict(result)),
            }
        )
    for name, case in PLATFORM_CASES.items():
        result = platform.run(
            case["body"], case["platform"], case["start"], case["momentum"], case["moves"], case["duration_s"]
        )
        out["platform"].append(
            {
                "name": name,
                "body": asdict(case["body"]),
                "platform": asdict(case["platform"]),
                "start": asdict(case["start"]),
                "momentum": case["momentum"],
                "moves": [asdict(m) for m in case["moves"]],
                "duration_s": case["duration_s"],
                "run": thin(asdict(result)),
            }
        )
    body = platform.Body(shoulder_m=0.22)
    plat = platform.Platform()
    for lean in POSTURES:
        posture = platform.Posture(lean_m=lean)
        out["inertia"].append(
            {
                "body": asdict(body),
                "platform": asdict(plat),
                "posture": asdict(posture),
                "inertia": asdict(platform.inertia(body, plat, posture)),
                "pull_n_at_2pi": platform.pull_n(body, posture, 2 * 3.141592653589793),
            }
        )
    exhibit = coil.CoilExhibit()
    out["timing"] = {
        "exhibit": asdict(exhibit),
        "speed_m_s": TIMING_SPEED_M_S,
        "lates_s": list(TIMING_LATES_S),
        "points": [asdict(p) for p in coil.timing_curve(exhibit, TIMING_SPEED_M_S, TIMING_LATES_S)],
    }
    return out


def serialised() -> str:
    return json.dumps(cases(), indent=1, ensure_ascii=False) + "\n"


#: The shadow of another world: the page's five with each instrument; HD 209458 b in a
#: wider orbit that just crosses and one that just misses, seen edge on, and on Charbonneau's
#: period; an earth beside the middle; the smallest and the largest planet, one larger than
#: its star; an even disc; the shortest and the longest year. Each with its figures and what
#: is seen over the window, before the star and beside it.
TRANSIT_TRIALS = (
    *(exoplanet_transit.world(name) for name in exoplanet_transit.WORLDS),
    *(exoplanet_transit.world("earth", noise) for noise in exoplanet_transit.INSTRUMENTS.values()),
    *(replace(exoplanet_transit.world("osiris"), period_days=days) for days in (3.525, 11.0, 11.2, 0.5, 10_000.0)),
    replace(exoplanet_transit.world("osiris"), tilt_deg=0.0),
    replace(exoplanet_transit.world("osiris"), tilt_deg=90.0),
    replace(exoplanet_transit.world("earth"), tilt_deg=0.2, noise_ppm=1.0),
    replace(exoplanet_transit.world("earth"), radius=0.3, dark_1=0.0, dark_2=0.0, noise_ppm=10_000.0),
    replace(exoplanet_transit.world("trappist"), radius=30.0, tilt_deg=0.0),
    replace(exoplanet_transit.world("trappist"), radius=6.6),
)


def _transit_cases(out: dict[str, Any]) -> None:
    m = exoplanet_transit
    names = ("INSTRUMENTS", "WINDOW", "BINS", "THRESHOLD", "LEAST_SEEN", "LEAST_RADIUS", "MOST_RADIUS")
    names += ("LEAST_PERIOD", "MOST_PERIOD", "LEAST_NOISE", "MOST_NOISE", "MOST_TRANSITS")
    out["transit"] = {
        "constants": {name: getattr(m, name) for name in names},
        "worlds": {name: asdict(m.world(name, 100.0)) for name in m.WORLDS},
        "trials": [
            {
                "trial": asdict(t),
                "transits": k % 5,
                "figures": asdict(m.figures(t, k % 5)),
                "window_h": m.window_h(t),
                "piece_error": m.piece_error(t),
                "ratio": m.ratio(t),
                "seen": [
                    [hours, m.along(t, hours), m.separation(t, hours), m.dimming(t, hours)]
                    for hours in (share * m.window_h(t) for share in (-1.0, -0.45, -0.4, -0.2, 0.0, 0.1, 0.42, 0.7))
                ],
                "behind": m.dimming(t, 12 * t.period_days),
                "speeds": [[share, m.velocity_m_s(t, share)] for share in (-0.5, -0.25, 0.0, 0.1, 0.25)],
            }
            for k, t in enumerate(TRANSIT_TRIALS)
        ],
        "scatters": [[n, list(m.scatter(n))] for n in (1, 2, 16, 100)],
        "discs": [[r, m.brightness(r, *m.SUN_DARKENING)] for r in (0.0, 0.3, 0.9, 1.0)],
    }


#: The scratched sheet: every coat in every water; the narrowest and the widest scratch, one that
#: ends within a cell, one too wide for rain; wet for no time, a week and a year.
RUST_SHEETS = (
    *(corrosion_cell.Sheet(coat, water) for coat in corrosion_cell.COATS for water in corrosion_cell.WATERS),
    corrosion_cell.Sheet("zinc", "rain", 4.0, 7.0),
    corrosion_cell.Sheet("zinc", "rain", 16.0, 365.0),
    corrosion_cell.Sheet("zinc", "tap", 0.5, 30.0),
    corrosion_cell.Sheet("zinc", "sea", 16.0, 7.0),
    corrosion_cell.Sheet("tin", "rain", 3.33, 7.0),
    corrosion_cell.Sheet("tin", "tap", 0.5, 7.0),
    corrosion_cell.Sheet("tin", "sea", 16.0, 365.0),
)


def _rust_cases(out: dict[str, Any]) -> None:
    e = corrosion_cell
    names = ("GAS_J_MOL_K", "FARADAY_C_MOL", "WATER_K", "YEAR_S", "DAY_S", "OXYGEN_M2_S", "OXYGEN_MOL_M3")
    more = ("OXYGEN_ELECTRONS", "ELECTRONS", "DROP_M", "DEPTH_M", "COAT_M", "SHEET_M", "COATS", "OWN_V", "OWN_A_M2")
    rest = ("ALPHA", "MOLAR_G", "DENSITY_KG_M3", "WATERS", "CONDUCTS_S_M", "AIR_ZINC_G_M2", "AIR_STEEL_G_M2")
    ends = ("PROTECTED", "LEAST_SCRATCH_MM", "MOST_SCRATCH_MM", "MOST_DAYS", "CELLS", "NEWTON_MOST", "NEWTON_END_V")
    sheets = []
    for s in RUST_SHEETS:
        potential = e.solve(s.coat, s.water, s.scratch_mm)
        iron, zinc = e.losses(s.coat, s.scratch_mm, potential)
        lines = {"potential": potential[::8], "iron": iron[::8], "zinc": zinc[::8]}
        sheets.append({"sheet": asdict(s), "lines": lines, "figures": asdict(e.figures(s, potential))})
    out["rust"] = {
        "constants": {name: getattr(e, name) for name in (*names, *more, *rest, *ends)},
        "alone": [[metal, e.alone_v(metal)] for metal in e.OWN_V],
        "waters": [[water, e.widest_mm(water)] for water in e.WATERS],
        "air_years": e.air_years(),
        "sheets": sheets,
    }


#: Current from a lemon: the page's start; its diode lit for an hour and a day; the white one
#: just dark and just lit; the bulb on one lemon and on a hundred; the resistor; plates the
#: other way round, two alike, and every other pair; the engine's least and most resistance.
#: Water taken apart: the page's cell; cold and warm; the least and the largest current;
#: just below the least voltage, just above, where the hydrogen holds more than the current
#: brought, and far above. Each run from tubes full of water and on from a charge that has
#: flowed, for a frame, a minute, to the full tube and past the day.
ELECTROLYSIS_CELLS = (
    water_electrolysis.Cell(),
    water_electrolysis.Cell(room_c=0.0),
    water_electrolysis.Cell(current_a=2.0, room_c=40.0),
    water_electrolysis.Cell(current_a=0.001, room_c=50.0),
    water_electrolysis.Cell(current_a=10.0, volts=20.0),
    water_electrolysis.Cell(volts=0.0),
    water_electrolysis.Cell(volts=1.2294),
    water_electrolysis.Cell(volts=1.2295),
    water_electrolysis.Cell(current_a=0.05, volts=1.35),
)
ELECTROLYSIS_RUNS = ((0.0, 0.0), (120.0, 60.0), (90_000.0, 12.0), (60.0, 500.0))


def _electrolysis_cases(out: dict[str, Any]) -> None:
    e = water_electrolysis
    names = ("HYDROGEN_ELECTRONS", "OXYGEN_ELECTRONS", "LEAST_V", "THERMO_V", "TUBE_ML")
    out["electrolysis"] = {
        "constants": {name: getattr(e, name) for name in names},
        "kwh_per_kg": [[u, e.kwh_per_kg(u)] for u in (0.0, 1.23, 1.9, 12.0)],
        "cells": [
            {
                "cell": asdict(c),
                "full_c": e.full_c(c.room_c),
                "figures": [[q, asdict(e.figures(c, q))] for q in (0.0, 73.81, 300.0, 500.0)],
                "runs": [
                    [asdict(e.Run(*r)), s, asdict(e.advance(c, e.Run(*r), s))]
                    for r in ELECTROLYSIS_RUNS
                    for s in (0.0, 1 / 60, 60.0, 1000.0, 100_000.0)
                ],
            }
            for c in ELECTROLYSIS_CELLS
        ],
    }


VOLTAIC_BATTERIES = (
    voltaic_cell.Battery(),
    voltaic_cell.Battery(lemons=2),
    voltaic_cell.Battery(lemons=3, hours=1.0),
    voltaic_cell.Battery(lemons=3, hours=24.0),
    voltaic_cell.Battery(lemons=3, lamp="white", hours=5.0),
    voltaic_cell.Battery(lemons=4, lamp="white", hours=5.0),
    voltaic_cell.Battery(lamp="bulb", hours=2.5),
    voltaic_cell.Battery(lemons=100, lamp="bulb", hours=2.5),
    voltaic_cell.Battery(lamp="resistor", hours=7.0),
    voltaic_cell.Battery(left="copper", right="zinc", lemons=12, hours=24.0),
    voltaic_cell.Battery(left="copper", lemons=12, lamp="resistor", hours=24.0),
    voltaic_cell.Battery(left="nickel", lemons=11, hours=3.0),
    voltaic_cell.Battery(left="iron", lemons=5, resistance_ohm=100.0, hours=3.0),
    voltaic_cell.Battery(left="iron", right="nickel", lemons=5, resistance_ohm=10_000.0, hours=3.0),
    voltaic_cell.Battery(left="nickel", right="zinc", lemons=5, hours=3.0),
    voltaic_cell.Battery(left="iron", right="zinc", lemons=5, hours=3.0),
)


def _voltaic_cases(out: dict[str, Any]) -> None:
    e = voltaic_cell
    names = ("GAS_J_MOL_K", "FARADAY_C_MOL", "ELECTRON_C", "STANDARD_K", "MEASURED_K", "ATMOSPHERE_PA", "METALS")
    names += ("STANDARD_V", "MOLAR_G", "MEASURED_V", "MEASURED_SLOPES_V", "LOAD_OHM", "LEMON_OHM", "LAMPS", "RED_V")
    names += ("WHITE_V", "BULB_V", "BULB_A", "ELECTRONS", "MOST_LEMONS", "LEAST_OHM", "MOST_OHM", "MOST_HOURS")
    out["voltaic"] = {
        "constants": {name: getattr(e, name) for name in names},
        "batteries": [
            {
                "battery": asdict(b),
                "figures": asdict(e.figures(b)),
                "currents": [[n, e.current_a(b, n)] for n in (1, 2, 3, 7, 12)],
            }
            for b in VOLTAIC_BATTERIES
        ],
        "shifts": [[k, e.shift_v(k)] for k in (0.0, 1.0, 2.5, -1.0)],
    }


#: Light gives the element away: the page's look with nothing, the right and a wrong element
#: claimed; the sun with every element, sharp and coarse; every riddle with its own mix and
#: with helium alone, the sharpness where sodium passes for helium; jumps into every series,
#: from the next step and from the highest.
BALMER_LOOKS = (
    *((hydrogen_lines.Look(), claims) for claims in ((), ("hydrogen",), ("hydrogen", "neon"), ("sodium",))),
    *((hydrogen_lines.Look("sun", sharp_nm=s), hydrogen_lines.ELEMENTS) for s in (0.05, 0.1, 0.6, 1.5, 2.0, 3.0)),
    *(
        (hydrogen_lines.Look("riddle", riddle, sharp), claims)
        for riddle, mixed in enumerate(hydrogen_lines.RIDDLES)
        for sharp in (0.1, 0.7, 2.5)
        for claims in (mixed, ("helium",))
    ),
    *(
        (hydrogen_lines.Look(upper=upper, lower=lower), ())
        for lower in range(1, 5)
        for upper in (lower + 1, lower + 2, 7, 20)
    ),
)


def _balmer_cases(out: dict[str, Any]) -> None:
    m = hydrogen_lines
    names = ("R_INFINITY", "ELECTRON_PROTON", "HC_EV_NM", "VIOLET_NM", "RED_NM", "AIR_FROM_NM", "AIR_TO_NM")
    names += ("TOP_STEP", "LOWEST_STEPS", "FINEST_NM", "COARSEST_NM", "ELEMENTS", "LAMPS", "SUN", "RIDDLES", "LIGHTS")
    out["balmer"] = {
        "constants": {name: getattr(m, name) for name in names},
        "steps": [[n, m.level_ev(n)] for n in range(1, m.TOP_STEP + 1)],
        "measured": [[nm, m.photon_ev(nm, in_air=True)] for nm, _ in m.LAMPS["hydrogen"]],
        "relative": {element: m.relative(element) for element in m.ELEMENTS},
        "looks": [
            {"look": asdict(k), "claims": claims, "figures": asdict(m.figures(k, claims)), "lines": m.light_lines(k)}
            for k, claims in BALMER_LOOKS
        ],
    }


#: Light knocks electrons out: the page's red lamp and its ultraviolet one, braked a little
#: and past the stop; every metal at the edge's two sides; the checks' tubes; the bounds.
PHOTOEFFECT_TUBES = (
    (4.3, 650.0, 100.0, 0.0),
    (4.3, 253.7, 0.001, 0.0),
    (4.3, 253.7, 0.001, 0.3),
    (4.3, 253.7, 0.001, 1.0),
    *((work, nm, 1.0, 0.1) for work in photoelectric.METALS.values() for nm in (200.0, 263.0, 289.0, 400.0, 589.0)),
    (4.3, 555.0, 100.0, 0.0),
    (1.8155581, 253.5, 0.001, 2.0),
    (1.0, 100.0, 1e4, 20.0),
    (12.0, 1000.0, 1e-6, 0.0),
)


def _photoeffect_cases(out: dict[str, Any]) -> None:
    e = photoelectric
    names = ("METALS", "RED_NM", "RED_MW", "UV_NM", "UV_MW", "MILLIKAN", "MILLIKAN_EDGE_THZ")
    flights = [(energy, brake) for energy in (0.01, 0.5, 1.0, 3.9) for brake in (0.0, 0.3, 1.0, 5.0)]
    out["photoeffect"] = {
        "constants": {name: getattr(e, name) for name in names},
        "tubes": [
            {"tube": asdict(t), "figures": asdict(e.figures(t)), "stop_v": e.stop_v(t.work_ev, t.wavelength_nm)}
            for t in (e.Tube(*tube) for tube in PHOTOEFFECT_TUBES)
        ],
        "flights": [
            {
                "energy_ev": energy,
                "brake_v": brake,
                "flight": e.flight(energy, brake),
                "places": [[clock, e.place(energy, brake, clock)] for clock in (0.0, 0.2, 0.9, 1.7)],
            }
            for energy, brake in flights
        ],
        "leaves": [[most, u, e.leaves_with_ev(most, u)] for most in (0.587, 4.1) for u in (0.0, 0.1, 0.5, 1.0)],
        "millikan": [[reading, e.millikan_v(reading)] for _, reading in e.MILLIKAN],
    }


#: The shot that came back: the page's shot, straight at the middle and past it on either side,
#: a miss; every metal at both ends of the energy; the ball of one's own over the hill, a
#: hair's breadth from its edge, under it and smaller than the alpha gets; the whole atom, off
#: and on its middle; both ends of the leaf. Each with its figures and its path, thinned.
GOLDFOIL_SHOTS = (
    rutherford_scattering.Shot(),
    *(rutherford_scattering.Shot(aim_fm=aim) for aim in (0.0, 1.5, -12.0, 200.0)),
    *(
        rutherford_scattering.Shot(element=element, energy_mev=energy, aim_fm=8.0)
        for element in ("gold", "silver", "copper")
        for energy in (4.0, 9.0)
    ),
    *(rutherford_scattering.Shot(charge="ball", ball_fm=ball) for ball in (10.0, 30.0, 44.0, 45.0, 60.0, 200.0)),
    *(rutherford_scattering.Shot(charge="ball", ball_fm=ball, aim_fm=0.0) for ball in (44.0, 60.0)),
    *(rutherford_scattering.Shot(charge="atom", aim_fm=aim) for aim in (0.0, -30.0, 200.0)),
    *(rutherford_scattering.Shot(leaf_um=leaf, energy_mev=5.5) for leaf in (0.05, 1.0)),
)


def _goldfoil_cases(out: dict[str, Any]) -> None:
    m = rutherford_scattering
    names = ("COULOMB_MEV_FM", "AVOGADRO", "ALPHA_MEV", "LIGHT_M_S", "NUCLEON_FM", "CHARGES", "MEASURED")
    names += ("LEAST_MEV", "MOST_MEV", "MOST_AIM_FM", "LEAST_BALL_FM", "MOST_BALL_FM", "LEAST_LEAF_UM", "MOST_LEAF_UM")
    names += ("START_FM", "STEP", "MOST_STEPS", "COUNTED_DEG", "BACK_DEG", "MOST_SHOTS", "BURST")
    paths = [(s, m.track(s)) for s in GOLDFOIL_SHOTS]
    out["goldfoil"] = {
        "constants": {name: getattr(m, name) for name in names}
        | {"ELEMENTS": {name: asdict(e) for name, e in m.ELEMENTS.items()}},
        "shots": [
            {
                "shot": asdict(s),
                "figures": asdict(m.figures(s)),
                "steps": len(t.points),
                "points": [list(p) for p in t.points[::100]],
                "nearest_fm": t.nearest_fm,
                "deflection_deg": t.deflection_deg,
            }
            for s, t in paths
        ],
        "bursts": [
            {"shot": asdict(s), "shots": shots, "seed": seed, "turned": list(m.burst(s, shots, seed))}
            for s, shots, seed in (
                (m.Shot(), 20_000, m.EXHIBIT_SEED),
                (m.Shot(), 3000, 2**32 - 1),
                (m.Shot(charge="ball", ball_fm=100.0, energy_mev=4.0, leaf_um=1.0), 3000, 0),
                (m.Shot(charge="atom"), 3000, 1),
            )
        ],
        "hills": [[r, m.potential_mev(r, 79, 44.0)] for r in (0.0, 20.0, 44.0, 100.0)],
        "laws": [[angle, m.law(angle)] for angle in (15.0, 90.0, 180.0)],
        "scales": [m.measured_scale(1), m.measured_scale(2)],
    }


#: Bread from the air: the page's plant and the best, hot, thin and strong ones, the checks',
#: and the bounds; each with its way to equilibrium at these times.
AMMONIA_PLANTS = (
    (350.0, 200.0, 0.2),
    (493.0, 200.0, 0.2),
    (454.0, 200.0, 1.0),
    (600.0, 200.0, 0.2),
    (450.0, 1.0, 5.0),
    (450.0, 1000.0, 0.05),
    (426.85, 1.0, 0.2),
    (475.0, 300.0, 0.36),
    (300.0, 1000.0, 100.0),
    (300.0, 1.0, 0.01),
    (700.0, 1000.0, 0.01),
)
AMMONIA_TIMES = (0.0, 1e-5, 0.003, 0.2, 7.0, 100.0)


def _ammonia_cases(out: dict[str, Any]) -> None:
    e = haber_equilibrium

    def way(plant: Any) -> dict[str, Any]:
        passage = e.passage(plant.celsius, plant.atm)
        turned = [e.conversion_after(passage, t) for t in AMMONIA_TIMES]
        apart = [e.fall_apart(passage, x) for x in turned]
        after = [list(row) for row in zip(AMMONIA_TIMES, turned, apart, strict=True)]
        return {"passage": asdict(passage), "after": after}

    out["ammonia"] = {
        "constants": {name: getattr(e, name) for name in ("WANTED", "LEAST_C", "MOST_C", "LEAST_ATM", "MOST_ATM")},
        "measured": [{"celsius": t, "shares": shares} for t, shares in e.MEASURED.items()],
        "plants": [
            {"plant": asdict(p), "figures": asdict(e.figures(p)), **way(p)}
            for p in (e.Plant(*plant) for plant in AMMONIA_PLANTS)
        ],
    }


#: The bottle: shut from cold to hot, weak and strong and empty of gas; opened with every germ
#: before and after its bubbles stop, too weak to bubble at all; shut again at every fill; the
#: checks', the bounds.
SODA_BOTTLES = (
    *((c, 7.0, 1.0, "scratch", "new", 0.0) for c in (0.0, 5.0, 20.0, 45.0)),
    *((20.0, g, 1.0, "mint", "new", 0.0) for g in (0.0, 3.0, 9.0)),
    (25.0, 6.1956, 1.0, "scratch", "new", 0.0),
    (10.0, 8.851, 1.0, "scratch", "new", 0.0),
    *((20.0, 6.7, 1.0, "scratch", "open", t) for t in (0.0, 60.0, 2100.0, 2200.0, 43200.0)),
    *((20.0, 6.7, 0.5, "mint", "open", t) for t in (0.0, 30.0, 230.0, 240.0, 43200.0)),
    *((5.0, 6.7, 1.0, "still", "open", t) for t in (0.0, 14400.0, 43200.0)),
    (25.0, 6.0, 1.0, "scratch", "open", 0.0),
    (0.0, 4.0, 0.1, "scratch", "open", 700.0),
    (45.0, 9.0, 1.0, "scratch", "open", 1234.5),
    (0.0, 0.0, 1.0, "mint", "open", 10.0),
    *((20.0, 6.7, v, "scratch", "again", 0.0) for v in (0.1, 0.5, 1.0)),
    (35.0, 2.2, 0.75, "still", "again", 0.0),
    (20.0, 0.0, 0.5, "scratch", "again", 0.0),
)


def _soda_cases(out: dict[str, Any]) -> None:
    e = henry_soda
    gas = ("R_BAR", "ZERO_C", "AIR_BAR", "AIR_CO2_BAR", "MOLAR_G", "HENRY", "SKIN_N_M", "TASTE_G_L")
    pace = ("FLUTE_G_L", "FLUTE_S", "FLUTE_C", "MINT_MOST", "MINT_READY", "SURFACE_HALF_S", "SURFACE_PACE")
    names = (*gas, *pace, "FULL_L", "BOTTLE_L", "CELSIUS", "GRAMS_L", "LITRES", "TIME_S", "CAPS")
    out["soda"] = {
        "constants": {name: getattr(e, name) for name in names} | {"GERMS": {k: asdict(g) for k, g in e.GERMS.items()}},
        "bottles": [
            {"bottle": asdict(b), "figures": asdict(e.figures(b)), "turned": asdict(e.turned(b))}
            for b in (e.Bottle(*bottle) for bottle in SODA_BOTTLES)
        ],
    }


#: The egg that grows in water: every cell in water, thin, equal and strong, each solute, the
#: checks', cold and warm, where the red cell just bursts and just does not, the bounds.
OSMOSIS_BATHS = (
    *(("egg", "salt", g, 20.0, t) for g, t in ((0.0, 0.0), (0.0, 43200.0), (0.0, 172800.0), (7.1, 3600.0))),
    ("egg", "salt", 35.0, 20.0, 86400.0),
    ("egg", "sugar", 50.0, 5.0, 100000.0),
    ("egg", "glucose", 120.0, 20.0, 172800.0),
    *(("red", "salt", g, 20.0, 0.7) for g in (0.0, 4.6, 4.7, 9.0, 35.0, 120.0)),
    ("red", "glucose", 54.048, 37.0, 0.0),
    ("red", "sugar", 9.0, 40.0, 0.3),
    ("red", "sugar", 100.0, 20.0, 10.0),
    *(("leaf", "salt", g, 20.0, 33.3) for g in (0.0, 2.0, 5.8, 5.9, 35.0, 120.0)),
    ("leaf", "sugar", 10.0, 15.0, 180.0),
    ("leaf", "glucose", 60.0, 0.0, 12.0),
)


def _osmosis_cases(out: dict[str, Any]) -> None:
    e = osmotic_pressure
    red = ("RED_AREA_UM2", "RED_VOLUME_UM3", "RED_PF_CM_S", "WATER_CM3_MOL")
    egg = ("LEAF_HALF_S", "EGG_FREEZES_C", "KF", "EGG_G", "EGG_DAY_G", "DAY_S")
    names = ("R_BAR", "ZERO_C", "SOLUTES", *red, *egg, "GRAMS_L", "CELSIUS", "TIME_S", "KEPT", "STEPS", "POINTS")
    out["osmosis"] = {
        "constants": {name: getattr(e, name) for name in names} | {"CELLS": {k: asdict(c) for k, c in e.CELLS.items()}},
        "baths": [
            {"bath": asdict(b), "figures": asdict(e.figures(b)), "points": e.run(b)[0][::25]}
            for b in (e.Bath(*bath) for bath in OSMOSIS_BATHS)
        ],
    }


#: The gas in the cellar: the page's, UNSCEAR's house, Finland's, Kazakhstan's, sealed with and
#: without an inflow, wide open, the bounds; from outdoor air and from air of another mixture.
RADON_CELLARS = (
    (46.0, 0.1, 0.0),
    (46.0, 0.1, 0.4),
    (46.0, 0.1, 30.0),
    (46.0, 1.0, 30.0),
    (87.0, 0.5, 30.0),
    (300.0, 0.8, 0.5),
    (0.0, 0.0, 3.8232),
    (0.0, 2.0, 0.1),
    (46.0, 0.0, 0.125),
    (46.0, 0.0, 30.0),
    (300.0, 10.0, 0.05),
    (1000.0, 20.0, 3650.0),
)
RADON_AIR = (437.0, 20.0, 407.0, 3.0)


def _radon_cases(out: dict[str, Any]) -> None:
    e = decay_chain
    names = ("HALF_LIVES_H", "OUTSIDE_BQ_M3", "OPEN_PER_H", "INFLOW", "AIR_PER_H", "DAYS", "FRESH")
    out["radon"] = {
        "constants": {name: getattr(e, name) for name in names},
        "cellars": [
            {
                "cellar": asdict(c),
                "figures": asdict(e.figures(c)),
                "steady": e.steady(c),
                "after": [e.after(c, RADON_AIR, h) for h in (0.0, 0.2, 5.0, 100.0)],
            }
            for c in (e.Cellar(*cellar) for cellar in RADON_CELLARS)
        ],
        "air": RADON_AIR,
    }


#: Two liquids boiled apart: from no boiling to the last, weak and strong, above the azeotrope, on it, both pairs.
STILL_SETTINGS = (
    *(("spirit", 10.0, n) for n in (0, 1, 2, 5, 20)),
    *(("spirit", w, n) for w in (0.1, 10.08, 95.63, 98.07, 99.9) for n in (0, 3)),
    *(("alike", w, n) for w in (0.1, 10.0, 50.0, 99.9) for n in (0, 6, 20)),
)


#: Paper, sheet metal or lead: the page's sheet and its bounds' ends in every material, just
#: before and just after what ends the alphas and the betas in aluminium, and lead of a hand.
SHIELDING_PLATES = (
    radiation_shield.Plate(),
    *(radiation_shield.Plate(m, x) for m in radiation_shield.MATERIALS for x in (0.01, 1.0, 1000.0)),
    *(radiation_shield.Plate("aluminium", x) for x in (0.0243, 0.0244, 0.5, 4.06, 4.07)),
    radiation_shield.Plate("lead", 50.0),
)


def _shielding_cases(out: dict[str, Any]) -> None:
    m = radiation_shield
    names = ("RAYS", "ALPHA_MEV", "BETA_MEV", "GAMMA_MEV", "ALPHA_ROWS_MEV", "GAMMA_ROWS_MEV", "THUMMEL")
    names += ("KATZ_PENFOLD", "LEAST_MM", "MOST_MM", "MOST_SENT")
    out["shielding"] = {
        "constants": {name: getattr(m, name) for name in names}
        | {"MATERIALS": {name: asdict(e) for name, e in m.MATERIALS.items()}},
        "plates": [
            {
                "plate": asdict(p),
                "figures": asdict(m.figures(p)),
                "shares": [m.share(ray, p) for ray in m.RAYS],
                "passed": [m.passed(ray, p, 500, 7) for ray in m.RAYS],
            }
            for p in SHIELDING_PLATES
        ],
        "depths": [
            [m.depth_mm(ray, "lead", seed, k) for ray in m.RAYS] for seed, k in ((0, 0), (1899, 1), (2**32 - 1, 19_999))
        ],
    }


def _still_cases(out: dict[str, Any]) -> None:
    e = distillation
    names = ("LIQUIDS", "PAIRS", "MEASURED", "START_PCT", "MOST_TIMES")
    shares = (0.0, 0.5, 12.0, 60.0, 95.0, 100.0)
    out["still"] = {
        "constants": {name: getattr(e, name) for name in names},
        "settings": [
            {"still": asdict(still), "figures": asdict(e.figures(still))}
            for still in (e.Still(*setting) for setting in STILL_SETTINGS)
        ],
        "curves": [[pair, w, e.ease(pair, w), e.vapour_pct(pair, w)] for pair in e.PAIRS for w in shares],
    }


#: The drop that turns it all: both acids at the leap and off it, every dye, strong and thin,
#: little acid and much, no drop and the last one.
TITRATION_FLASKS = (
    *(("hydrochloric", "phenolphthalein", 0.1, 25.0, n) for n in (0, 498, 499, 500, 501, 502, 1000)),
    *(("acetic", "phenolphthalein", 0.1, 25.0, n) for n in (0, 1, 250, 499, 500, 501, 1000)),
    *((acid, dye, 0.1, 25.0, 497) for acid in ("hydrochloric", "acetic") for dye in ("bromothymol", "methyl_orange")),
    ("hydrochloric", "phenolphthalein", 0.001, 25.0, 543),
    ("acetic", "methyl_orange", 0.001, 10.0, 7),
    ("acetic", "bromothymol", 0.01, 40.0, 799),
    ("hydrochloric", "methyl_orange", 0.2, 5.0, 200),
    ("acetic", "phenolphthalein", 0.2, 50.0, 2000),
)


def _titration_cases(out: dict[str, Any]) -> None:
    e = acid_titration
    names = ("KW", "DROP_ML", "ACIDS", "INDICATORS", "TURNED", "BEGUN", "STRENGTH", "FLASK_ML", "MOST_TIMES")
    flasks = [e.Flask(*flask) for flask in TITRATION_FLASKS]
    out["titration"] = {
        "constants": {name: getattr(e, name) for name in names},
        "flasks": [
            {
                "flask": asdict(flask),
                "most": e.most_drops(flask),
                "figures": asdict(e.figures(flask)),
                "ph": [[n, e.ph_after(flask, n)] for n in (0, 0.5, 60, 499.5, 777)],
            }
            for flask in flasks
        ],
        "shares": [[dye, ph, e.share(dye, ph)] for dye in e.INDICATORS for ph in (0.0, 3.47, 7.0, 8.3, 9.5, 14.0)],
    }


#: Soap: no soap, below the limit, at it and far beyond it, short tails and long, and the bounds.
SOAP_BATHS = (
    *((12, c) for c in (0.0, 0.5, 5.0, 8.0, 8.2, 8.5, 10.0, 50.0, 104.0, 200.0)),
    *((10, c) for c in (30.0, 32.7, 50.0, 110.0)),
    *((14, c) for c in (2.0, 2.1, 5.0, 110.0)),
    *((tail, c) for tail in (8, 9, 11, 13, 15, 16) for c in (0.1, 16.0, 200.0)),
)


#: The chain reaction on a leash: the rods at both ends, even, a little out and in, near and past
#: the point from which the chain no longer waits; then runs from the even chain in every mode,
#: the rods moved once on the way, to both of the model's ends.
REACTOR_NEXT = (980.0, 990.0, 995.0, 999.0, 999.9, 1000.0, 1000.1, 1001.0, 1000 / 0.998, 1005.0, 1006.5, 1006.6, 1010.0)
REACTOR_RUNS = (
    ("late", ((1001.0, 2000), (980.0, 1500), (1004.0, 500))),
    ("late", ((1008.0, 1000),)),
    ("none", ((1001.0, 200), (999.0, 100))),
    ("none", ((990.0, 500),)),
    ("warm", ((1010.0, 1000), (996.0, 2000))),
)


def _reactor_cases(out: dict[str, Any]) -> None:
    e = chain_reaction
    names = ("GROUPS", "BETA", "GENERATION_S", "BRAKE", "WARM_S", "STEP_S", "AWAY", "OUT", "LOWEST", "HIGHEST")
    runs = []
    for mode, legs in REACTOR_RUNS:
        state, seen = e.even(), []
        for next_per_1000, steps in legs:
            chain = e.Chain(next_per_1000, mode)
            state = e.advance(state, chain, steps)
            seen.append({"chain": asdict(chain), "steps": steps, "state": asdict(state), "ended": state.ended})
        runs.append(seen)
    out["reactor"] = {
        "constants": {name: getattr(e, name) for name in names},
        "figures": [
            {"next_per_1000": following, "figures": asdict(e.figures(e.Chain(following)))} for following in REACTOR_NEXT
        ],
        "runs": runs,
    }


def _soap_cases(out: dict[str, Any]) -> None:
    e = soap_micelles
    names = ("MEASURED", "OTHERS", "RULE_A", "RULE_B", "HELD", "WINDOW_NM")
    baths = [e.Bath(*bath) for bath in SOAP_BATHS]
    out["soap"] = {
        "constants": {name: getattr(e, name) for name in names},
        "baths": [{"bath": asdict(bath), "figures": asdict(e.figures(bath))} for bath in baths],
        "limits": [[tail, e.limit_mmol(tail)] for tail in (8, 9.5, 12, 14, 16)],
    }


#: Salt on ice: every stage of the glass, the checks', the bounds, and hardly any salt.
SALTICE_MIXES = (
    (0.0, 0.0, 0.0),
    (-8.0, 0.0, 1.0),
    (0.0, 0.0, 12.5),
    (0.0, 0.0, 45.0),
    (0.0, 1.0, 45.0),
    (0.0, 3.0, 0.0),
    (0.0, 4.4, 0.0),
    (0.0, 5.0, 0.0),
    (0.0, 10.0, 20.0),
    (0.0, 25.0, 45.0),
    (0.0, 30.0, 0.0),
    (0.0, 30.0, 15.0),
    (0.0, 40.0, 45.0),
    (-5.0, 0.5, 7.3),
    (-18.0, 3.0, 0.0),
    (-21.1, 31.0, 45.0),
    (-21.1, 12.0, 0.0),
    (-25.0, 30.0, 0.0),
    (-25.0, 30.0, 3.0),
    (-25.0, 40.0, 45.0),
    (-12.3, 0.001, 30.0),
)


def _saltice_cases(out: dict[str, Any]) -> None:
    e = freezing_point
    names = ("ICE_G", "FREEZING", "SATURATED", "EUTECTIC_PERCENT", "EUTECTIC_C", "ICE_C", "SALT_G")
    chart = ("SERVICE_CHART", "SERVICE_LEAST_F")
    out["saltice"] = {
        "constants": {name: getattr(e, name) for name in (*names, *chart)},
        "mixes": [
            {"mix": asdict(mix), "figures": asdict(e.figures(mix))} for mix in (e.Mix(*m) for m in SALTICE_MIXES)
        ],
        "line": [[p, e.line_c(p)] for p in (0.0, 0.5, 7.7, 20.0, 23.3)],
        "road": [[t, e.ice_per_salt(t)] for t in (-0.1, -1.0, -5.0, -9.7, -15.0, -21.1)],
    }


#: Cold slows the glow: the page's sticks, fridge and room, two alike, the wrong way round,
#: milk, the checks' and the bounds; each at these minutes.
GLOWSTICK_STICKS = (
    (0.0, 60.0, 56.4),
    (4.0, 22.0, 56.4),
    (22.0, 22.0, 56.4),
    (65.0, 35.0, 56.4),
    (4.0, 25.0, 66.7),
    (20.0, 30.0, 50.0),
    (0.0, 70.0, 20.0),
    (0.0, 70.0, 120.0),
)
GLOWSTICK_MINUTES = (0.0, 1.0, 47.0, 720.0, 6000.0)


def _glowstick_cases(out: dict[str, Any]) -> None:
    e = arrhenius_rate
    out["glowstick"] = {
        "constants": {
            name: getattr(e, name)
            for name in ("GLOW_KJ", "MILK_KJ", "ROOM_C", "FAINT", "LEAST_C", "MOST_C", "LEAST_KJ", "MOST_KJ")
        },
        "measured": e.MEASURED,
        "sticks": [
            {"sticks": asdict(s), "figures": [[t, asdict(e.figures(s, t))] for t in GLOWSTICK_MINUTES]}
            for s in (e.Sticks(*sticks) for sticks in GLOWSTICK_STICKS)
        ],
    }


#: Where the wax goes: every wax each way, lit, half way and out; a tealight under a beaker,
#: the ends of the sliders.
CANDLES = (
    *(
        (wax, way, 6.3, 50.0, 3.0, 14.0, t)
        for wax in candle_flame.WAXES
        for way in candle_flame.WAYS
        for t in (0, 30, 9e4)
    ),
    ("paraffin", "open", 6.3, 50.0, 3.0, 14.0, 3600.0),
    ("paraffin", "closed", 2.88, 50.0, 0.4, 14.0, 13.0),
    ("stearin", "closed", 2.0, 10.0, 20.0, 10.0, 1500.0),
    ("beeswax", "closed", 8.0, 100.0, 0.1, 17.0, 0.5),
    ("beeswax", "caught", 7.1, 88.0, 0.7, 12.5, 44000.0),
)


def _candle_cases(out: dict[str, Any]) -> None:
    e = candle_flame
    candles = [e.Candle(*candle) for candle in CANDLES]
    out["candle"] = {
        "constants": {
            name: getattr(e, name) for name in ("WAXES", "WAYS", "AIR_OXYGEN", "RATE", "CANDLE", "GLASS", "LIMIT")
        },
        "candles": [{"candle": asdict(candle), "figures": asdict(e.figures(candle))} for candle in candles],
        "grams": [[wax, asdict(e.per_gram(wax))] for wax in e.WAXES],
    }


#: Two coins that made no agreement: every plan; the pair's best filters, all alike, turned
#: together and past each other, the ends of the dial, noise at both ends and at Delft's.
ENTANGLED_GAMES = (
    *(bell_inequality.Game(plan=plan) for plan in bell_inequality.PLANS),
    *(
        bell_inequality.Game("pair", "HHTT", *angles, purity)
        for angles, purity in (
            ((0.0, 45.0, 22.5, -22.5), 1.0),
            ((0.0, 45.0, 22.5, -22.5), 0.856),
            ((0.0, 45.0, 22.5, 70.0), 1.0),
            ((30.0, 30.0, 30.0, 30.0), 1.0),
            ((-90.0, 90.0, -13.0, 41.0), 0.71),
            ((10.0, 80.0, -30.0, 60.0), 0.0),
        )
    ),
)


def _entangled_cases(out: dict[str, Any]) -> None:
    e = bell_inequality
    names = ("PLANS", "CARDS", "PLAN_WIN", "MOST_DEG", "MOST_ROUNDS", "TELL_ERRORS", "DELFT_ROUNDS", "DELFT_WON")

    def played(game: Any, seed: int, rounds: int) -> dict[str, Any]:
        counted = asdict(e.tally(game, seed, rounds))
        counted["running"] = counted["running"][::97]
        last = asdict(e.round_at(game, seed, rounds - 1))
        return {"game": asdict(game), "seed": seed, "rounds": rounds, "tally": counted, "last": last}

    pair = e.Game("pair")
    out["entangled"] = {
        "constants": {name: getattr(e, name) for name in names} | {"LABS": {k: asdict(v) for k, v in e.LABS.items()}},
        "games": [{"game": asdict(game), "figures": asdict(e.figures(game))} for game in ENTANGLED_GAMES],
        "plan_wins": [[plan, e.plan_wins(plan)] for plan in e.PLANS],
        "same": [[deg, e.same_chance(deg), e.note_same(deg)] for deg in (0.0, 22.5, 41.0, 67.5, 90.0)],
        "labs": [[lab, *e.lab_win(lab)] for lab in e.LABS],
        "luck": [[won, n, e.luck(won, n)] for won, n in ((0, 0), (3, 4), (196, 245), (865, 1000), (7500, 10_000))],
        "played": [
            played(e.Game(), e.EXHIBIT_SEED, 1000),
            played(pair, e.EXHIBIT_SEED, 1000),
            played(e.Game("pair", purity=0.856), 1935, 245),
            played(e.Game("pair", "HHHH", 10.0, 80.0, -30.0, 60.0, 0.4), 2**32 - 1, 10_000),
        ],
    }


#: The colour comes from the size: the slider's ends, the catalogue's vials, the samples and
#: the checks' grains, sizes on both sides of a colour's name, the engine's bounds.
QUANTUMDOT_SIZES = (1.6, 2.0, 2.2, 2.3, 2.5, 2.7, 3.0, 3.25, 3.5, 4.0, 4.15, 4.95, 5.0, 5.3, 6.0, 6.95, 7.0, 7.5, 10.0)


def _quantumdot_cases(out: dict[str, Any]) -> None:
    e = quantum_dots
    out["quantumdot"] = {
        "constants": {name: getattr(e, name) for name in ("GAP_EV", "CATALOGUE", "SAMPLES", "SAMPLE_SPREAD")},
        "grains": [{"grain": asdict(g), "figures": asdict(e.figures(g))} for g in map(e.Grain, QUANTUMDOT_SIZES)],
        "levels": [[size, n, e.level_ev(e.ELECTRON_SHARE, size / 2, n)] for size in (2.2, 5.0, 7.5) for n in (1, 2, 3)],
        "waves": [[part, n, e.wave(part, n)] for part in (-1.0, -0.4, 0.0, 0.25, 0.5, 1.0) for n in (1, 2)],
    }


#: Up or down, never between: the page's one magnet, turned, without a gradient, with twice of
#: it and the hottest oven, the little arrows with and without a gradient; two magnets alike,
#: crossed and upside down; three with every kind of middle one.
SPIN_SETUPS = (
    stern_gerlach.Setup(),
    stern_gerlach.Setup(first_deg=135.0, gradient_t_cm=0.0),
    stern_gerlach.Setup(gradient_t_cm=20.0, oven_c=1300.0),
    *(stern_gerlach.Setup(kind="arrows", gradient_t_cm=gradient) for gradient in (0.0, 10.0)),
    *(stern_gerlach.Setup(magnets=2, second_deg=angle) for angle in (0.0, 60.0, 180.0)),
    *(
        stern_gerlach.Setup(magnets=3, first_deg=30.0, second_deg=angle, third_deg=30.0)
        for angle in (30.0, 75.0, 120.0)
    ),
)


def _spin_cases(out: dict[str, Any]) -> None:
    e = stern_gerlach
    names = ("BOHR_MAGNETON", "BOLTZMANN", "SILVER_KG", "ZERO_C", "GRAVITY", "MAGNET_M", "STRIP_MM", "HALF_LENGTH_MM")
    names += ("GRADIENT_T_CM", "OVEN_C", "MIDDLE_X", "KINDS", "MOST_MAGNETS", "MOST_GRADIENT_T_CM", "LEAST_OVEN_C")
    names += ("MOST_OVEN_C", "MOST_ATOMS")
    out["spin"] = {
        "constants": {name: getattr(e, name) for name in names},
        "setups": [
            {
                "setup": asdict(s),
                "figures": asdict(e.figures(s)),
                "seed": seed,
                "flights": [asdict(f) for f in e.burst(s, 40, seed)],
            }
            for s, seed in zip(SPIN_SETUPS, (e.EXHIBIT_SEED, 0, 1, 2, 2**32 - 1, 5, 6, 7, 8, 9, 10), strict=True)
        ],
        "densities": [
            [kind, place, gradient, e.density(kind, place, gradient, 1000.0)]
            for kind in e.KINDS
            for gradient in (0.0, 10.0)
            for place in (-0.4, -0.05, -0.03, 0.0, 0.01, 0.1)
        ],
        "turns": [[a, b, e.up_share(a, b)] for a, b in ((0.0, 0.0), (0.0, 60.0), (30.0, 120.0), (180.0, 0.0))],
    }


#: Balls that order themselves: how the balls begin, the strength, the seed and the rounds;
#: short, since every ball's place after them is kept.
PACKING_RUNS = (
    ("squares", 2.0, 15, 150),
    ("squares", 0.1, 7, 150),
    ("rows", 4.0, 2**31 - 1, 150),
    ("rows", 0.5, 0, 150),
    ("gap", 0.0, 3, 60),
)
PACKING_SHAKES = ((2.0, 0.0), (2.0, 1.0), (0.3, 7.5))
PACKING_SWEEPS = (0, 2999, 3000, 4500, 5999, 6000, 25_499, 25_500)


def _packing_cases(out: dict[str, Any]) -> None:
    e = sphere_packing
    laid = {"squares": e.in_squares(), "rows": e.in_rows(), "gap": e.without(e.in_rows(), 88)}

    def run(start: str, strength: float, seed: int, sweeps: int) -> dict[str, Any]:
        tray = e.Tray(laid[start], seed)
        for _ in range(sweeps):
            tray.sweep(strength)
        after = tray.places()
        asked = {"start": start, "strength": strength, "seed": seed, "sweeps": sweeps}
        return {**asked, "places": after, "look": asdict(e.look(after))}

    names = (
        *("WIDE", "HIGH", "BALLS", "MOST_OUT", "SWEEPS_PER_S", "HARD_SWEEPS", "REST_SWEEPS"),
        *("LEAST_STRENGTH", "MOST_STRENGTH", "MOST_FADE_S", "ROW"),
    )
    out["packing"] = {
        "constants": {name: getattr(e, name) for name in names},
        "attempts": {str(fade): list(shares) for fade, shares in e.ATTEMPTS.items()},
        "attempts_strength": e.ATTEMPTS_STRENGTH,
        "laid": {start: {"places": places, "look": asdict(e.look(places))} for start, places in laid.items()},
        "runs": [run(*asked) for asked in PACKING_RUNS],
        "shakes": [
            {
                "shake": asdict(shake),
                "plan": e.plan(shake),
                "strengths": [[sweep, e.strength_at(shake, sweep)] for sweep in PACKING_SWEEPS],
            }
            for shake in (e.Shake(strength, fade) for strength, fade in PACKING_SHAKES)
        ],
    }


#: The eavesdropper who gives herself away: the page's set-up, nobody reading, a tenth read, her
#: filter at either end and in between, a line with faults, and both together.
PHOTONKEY_SETUPS = (
    quantum_key.Setup(),
    quantum_key.Setup(read_pct=0.0),
    quantum_key.Setup(read_pct=10.0, compared=72),
    quantum_key.Setup(filter="fixed", filter_deg=0.0),
    quantum_key.Setup(filter="fixed", filter_deg=45.0, compared=5),
    quantum_key.Setup(filter="fixed"),
    quantum_key.Setup(filter="fixed", filter_deg=10.5, compared=80),
    quantum_key.Setup(read_pct=0.0, noise_pct=11.0),
    quantum_key.Setup(read_pct=35.0, noise_pct=15.0),
)


def _photonkey_cases(out: dict[str, Any]) -> None:
    e = quantum_key
    names = ("SLANT_DEG", "ERROR_LIMIT", "MOST_NOISE_PCT", "LEAST_COMPARED", "MOST_COMPARED", "MOST_FLASHES")
    names += ("DRAWS", "FILTERS", "CHOICES")
    seeds = (e.EXHIBIT_SEED, 0, 1, 2**32 - 1, 5, 6, 7, 8, 9)
    setups = []
    for s, seed in zip(PHOTONKEY_SETUPS, seeds, strict=True):
        flashes = [e.flash(s, seed, i, e.CHOICES[i % 4] if i >= 24 else "auto") for i in range(48)]
        setups.append(
            {
                "setup": asdict(s),
                "seed": seed,
                "figures": asdict(e.figures(s)),
                "flashes": [asdict(f) for f in flashes],
                "tally": asdict(e.tally(s, flashes)),
            }
        )
    out["photonkey"] = {
        "constants": {name: getattr(e, name) for name in names},
        "setups": setups,
        "far": asdict(e.flash(e.Setup(), 182, e.MOST_FLASHES - 1)),
        "left": [[error, e.key_left(error)] for error in (0.0, 0.01, 0.05, 0.11, 0.12, 0.25, 0.5)],
        "spoiled": [[angle, *e.spoiled(angle)] for angle in (0.0, 10.0, 22.5, 45.0)],
    }


#: Light that makes light: no pump, the page's weak and strong pump at each of its mirrors, the
#: threshold's two sides, both sliders' and the engine's ends. The box from the page's seed, the
#: pump turned up after a while and the mirror changed: its photons and atoms at some steps.
LASER_SETTINGS = (
    *((pump, mirror) for pump in (0.0, 0.1, 1.0) for mirror in laser_threshold.MIRRORS.values()),
    *((pump, 0.5) for pump in (0.4, 0.41, 1.5)),
    (0.05, 0.9),
    (3.0, 0.01),
    (3.0, 0.95),
)


def _laser_cases(out: dict[str, Any]) -> None:
    e = laser_threshold
    names = (
        *("COLUMNS", "ROWS", "ATOMS", "TRIP_STEPS", "LIFE_STEPS", "SHARE", "MIRRORS", "WEAK", "STRONG"),
        *("USUAL_SHARE", "RED_NM", "LAMP_K"),
    )
    settings = [e.Laser(*setting) for setting in LASER_SETTINGS]
    box, seen = e.dark(e.EXHIBIT_SEED), []
    for k in range(1, 1201):
        laser = e.Laser(3.0, 0.5) if k <= 600 else e.Laser(0.5, 0.9)
        box = e.step(box, laser)
        if k % 200 == 0 or k == 29:
            seen.append({"step": k, "laser": asdict(laser), "box": asdict(box)})
    out["laser"] = {
        "constants": {name: getattr(e, name) for name in names},
        "settings": [{"laser": asdict(laser), "figures": asdict(e.figures(laser))} for laser in settings],
        "over": [[r, b, e.photons_over(r, b)] for r in (0.0, 0.1, 0.999, 1.0, 1.1, 10.0) for b in (0.06, 1e-7)],
        "lamps": [[k, nm, e.lamp_photons(k, nm)] for k in (2800.0, 5772.0) for nm in (632.8, 1064.0)],
        "seed": e.EXHIBIT_SEED,
        "run": seen,
    }


#: The black pen drawn apart: every pen at the start, before the water is at the stroke, on its
#: way and at the end; a hold, a piece and a stroke at both ends; the checks' strips. The
#: molecules of three of them, every tenth, each dye's.
CHROMATOGRAPHY_STRIPS = (
    *((pen, minutes, 1.0, 0.5, 2.0) for pen in paper_chromatography.PENS for minutes in (0.0, 0.3, 7.5, 40.0)),
    ("black", 40.0, 0.1, 0.5, 2.0),
    ("other", 40.0, 10.0, 0.5, 2.0),
    ("green", 25.0, 1.0, 0.2, 0.0),
    ("black", 25.0, 1.0, 2.0, 10.0),
    ("red", 23.476331360946745, 3.0, 0.5, 0.0),
    ("green", 2.7, 1.0, 0.5, 0.8),
    ("black", 0.0, 1.0, 0.5, 0.0),
)


def _chromatography_cases(out: dict[str, Any]) -> None:
    e = paper_chromatography
    names = ("PAPER_MM", "START_MM", "PENS", "TIME", "HOLD", "STEP", "STROKE", "APART")
    strips = [e.Strip(*strip) for strip in CHROMATOGRAPHY_STRIPS]
    lots = [strip for strip in strips if strip.time_min in (0.3, 7.5, 25.0)]
    out["chromatography"] = {
        "constants": {name: getattr(e, name) for name in names},
        "strips": [{"strip": asdict(strip), "figures": asdict(e.figures(strip))} for strip in strips],
        "lots": [
            {"strip": asdict(strip), "lane": lane, "seed": seed, "molecules": e.drawn(strip, lane, seed)[::10]}
            for strip in lots
            for lane in range(len(e.PENS[strip.pen]))
            for seed in (e.EXHIBIT_SEED, 2**32 - 1)
        ],
    }


#: An atom afloat: every ion at the page's trap, still too; softly held, wide of the edge
#: and past it, the slider's ends.
IONTRAP_TRAPS = (
    *((ion, 1600.0, 23.5, field) for ion in paul_trap.IONS for field in paul_trap.FIELDS),
    *(("calcium", volts, 23.5, "flip") for volts in (100.0, 1000.0, 2500.0, 2620.0, 2650.0, 3000.0)),
    *(("magnesium", 3000.0, 12.0, "flip"), ("barium", 100.0, 40.0, "flip"), ("barium", 100.0, 40.0, "still")),
)


def _iontrap_cases(out: dict[str, Any]) -> None:
    e = paul_trap
    names = ("IONS", "ALONG_MHZ", "LEAST_VOLTS", "MOST_VOLTS", "LEAST_MHZ", "MOST_MHZ", "EDGE_Q")
    names += ("START_X", "START_Y", "FLIPS", "STEPS_PER_FLIP")
    settled = []
    for trap in (e.Trap(*setting) for setting in IONTRAP_TRAPS):
        path = e.track(trap)
        thin = {"step": path.step, "points": len(path.x), "x": path.x[::97], "y": path.y[::97], "hit": path.hit}
        settled.append({"trap": asdict(trap), "figures": asdict(e.figures(trap)), "track": thin})
    out["iontrap"] = {
        "constants": {name: getattr(e, name) for name in names},
        "traps": settled,
        "traces": [[q, e.trace(q)] for q in (0.01, 0.3, 0.55, 0.9, 1.5, 6.0)],
    }


#: Why the sun shines: the page's four presets, the sizes round the turning point of halves, those
#: that do not divide evenly, and the ends.
BINDING_NUCLEI = (
    *((4, 4, "join"), (12, 3, "join"), (112, 2, "join"), (236, 2, "split")),
    *((8, 2, "join"), (56, 2, "split"), (62, 2, "split"), (92, 2, "split"), (93, 2, "split")),
    *((235, 4, "split"), (238, 3, "join"), (238, 2, "split"), (5, 2, "join"), (4, 2, "split")),
)


def _binding_cases(out: dict[str, Any]) -> None:
    e = binding_energy
    names = ("U_MEV", "LIGHT_M_S", "NEUTRON_KEV", "MOST", "FEWEST", "MOST_PIECES", "COAL_T_J")
    names += ("VOLUME", "SURFACE", "REPULSION", "UNEQUAL", "PAIRS", "LIGHTEST", "SYMBOLS")
    nuclei = [e.Nuclei(*setting) for setting in BINDING_NUCLEI]
    out["binding"] = {
        "constants": {name: getattr(e, name) for name in names},
        "nuclei": [{"nuclei": asdict(n), "figures": asdict(e.figures(n))} for n in nuclei],
        "bound": [[a, e.protons(a), e.bound_mev(a)] for a in range(1, e.MOST + 1)],
        "drops": [[a, z, asdict(e.drop(a, z))] for a, z in ((1, 0), (2, 1), (4, 2), (56, 26), (91, 40), (238, 94))],
        "parts": [[a, k, e.parts(a, k)] for a, k in ((4, 4), (5, 3), (236, 2), (238, 4))],
    }


#: The thread out of a beaker: from nothing joined to nearly all, even and uneven mixes, two- and
#: three-armed ones on both sides of the net, each bound, and two more draws.
POLYMER_BATCHES = (
    *((p, 1.0, 0.0, 1) for p in (0.0, 0.5, 0.9, 0.988, 0.989, 0.995, 0.999)),
    *((0.999, r, 0.0, 1) for r in (0.99, 0.95, 0.5)),
    *((p, 1.0, 1.0, 1) for p in (0.7, 0.72, 0.8, 0.999)),
    *((p, 1.0, 0.1, 1) for p in (0.95, 0.96)),
    *((0.999, 1 / 1.5, 0.5, 1), (0.999, 0.7, 0.5, 1), (0.999, 0.5, 1.0, 1), (0.6, 0.835, 0.37, 1)),
    *((0.9, 1.0, 0.0, 7), (0.75, 0.98, 1.0, 4294967295)),
)


def _polymer_cases(out: dict[str, Any]) -> None:
    e = chain_growth
    names = ("BLUES", "MOST_PROGRESS", "LEAST_BALANCE", "UNIT_MASS", "THREAD_LENGTH")
    batches = [e.Batch(*setting) for setting in POLYMER_BATCHES]
    lengths = [(n, p, r) for n in (1, 2, 3, 10, 101) for p, r in ((0.0, 1.0), (0.9, 1.0), (0.99, 0.95), (0.6, 0.5))]
    out["polymer"] = {
        "constants": {name: getattr(e, name) for name in names},
        "batches": [{"batch": asdict(b), "figures": asdict(e.figures(b))} for b in batches],
        # The last joins and the molecules' sizes: the browser's draw is the engine's.
        "beakers": [
            {"batch": asdict(b), "joins": beaker.joins[-40:], "sizes": beaker.sizes, "part_of": beaker.part_of[::50]}
            for b, beaker in ((b, e.run(b)) for b in batches[2::5])
        ],
        "chains": [[n, p, r, e.chains(n, p, r)] for n, p, r in lengths],
    }


#: Why water is bent: every set of pairs the page has an example for, at the page's push; one
#: with none; equal pushes, a push of the slider's end and one between, where two valleys lie close.
MOLECULE_SHELLS = (
    *(electron_repulsion.Shell(bonds, lone) for bonds, lone in electron_repulsion.MEASURED),
    electron_repulsion.Shell(3, 3),
    electron_repulsion.Shell(3, 2, 1.0),
    electron_repulsion.Shell(4, 1, 1.05),
    electron_repulsion.Shell(4, 1, 2.0),
    electron_repulsion.Shell(2, 3, 2.5),
    electron_repulsion.Shell(4, 2, 2.5),
)


def _molecules_cases(out: dict[str, Any]) -> None:
    e = electron_repulsion
    names = ("MOST_PAIRS", "LEAST_BONDS", "MOST_LONE", "LEAST_PUSH", "MOST_PUSH")

    def fall(shell: Any, seed: int) -> dict[str, Any]:
        """Thrown anew: the places, forty steps on, and what is seen where it comes to rest."""
        weighed = e.weights(shell)
        start = e.thrown(shell.bonds + shell.lone, seed)
        now, hardest = start, 0.0
        for _ in range(40):
            now, hardest = e.step(now, weighed)
        end, steps = e.settle(start, weighed)
        asked = {"shell": asdict(shell), "seed": seed, "start": start}
        return {
            **asked,
            "after": now,
            "hardest": hardest,
            "end": end,
            "steps": steps,
            "look": asdict(e.look(shell, end)),
        }

    out["molecules"] = {
        "constants": {name: getattr(e, name) for name in names},
        "measured": {f"{b},{n}": [asdict(m) for m in found] for (b, n), found in e.MEASURED.items()},
        "falls": [fall(shell, 3 * k) for k, shell in enumerate(MOLECULE_SHELLS)],
        "deepest": [{"shell": asdict(shell), "places": e.deepest(shell)} for shell in MOLECULE_SHELLS],
    }


#: The thin shield: the page's, no chlorine, 1993's and the slider's end, oxygen alone, the sun at
#: both ends; each grown from nothing for ten steps, and in Chapman's air for ten long ones.
OZONE_SKIES = (
    ("real", 3.24, 60.0),
    ("real", 0.0, 90.0),
    ("real", 3.66, 30.0),
    ("real", 20.0, 10.0),
    ("oxygen", 0.0, 60.0),
    ("oxygen", 20.0, 45.0),
)


def _ozone_cases(out: dict[str, Any]) -> None:
    e = ozone_cycle
    names = ("DOBSON", "LAYERS", "LAYER_CM", "MARK_LAYER", "CHLORINE_2020", "CHLORINE_1993", "RAYS_NM")
    skies = []
    for sky in (e.Sky(*s) for s in OZONE_SKIES):
        days = 0.05 if sky.air == "real" else 3.0
        grown = [0.0] * e.LAYERS
        for _ in range(10):
            grown = e.step(sky, grown, days)
        one = {"sky": asdict(sky), "balance": e.balance(sky), "figures": asdict(e.figures(sky))}
        skies.append({**one, "days": days, "grown": grown, "growing": asdict(e.figures(sky, grown))})
    out["ozone"] = {
        "constants": {name: getattr(e, name) for name in (*names, "CHLORINE_PPB", "SUN_DEG")},
        "skies": skies,
        "passed": [[nm, e.passed(nm, 300.0, 90.0)] for nm in e.RAYS_NM],
    }


#: The finger in the field: the page's start, two fingers, gloves, drops, both ways to read, the wires
#: far apart, thick and thin glass, much noise, and nothing on the glass. No finger midway between two wires:
#: a tie there hangs on the last bit.
TOUCH_ON = ((21.0, 24.0),)
TOUCH_TWO = ((21.0, 24.0), (43.0, 13.0))
TOUCH_PICTURES = (
    (touchscreen.Setup(), TOUCH_ON, None),
    (touchscreen.Setup(), TOUCH_TWO, (41.0, 32.0)),
    (touchscreen.Setup(read="lines"), TOUCH_TWO, None),
    (touchscreen.Setup(read="lines", noise_ff=0.0), TOUCH_ON, (41.0, 32.0)),
    (touchscreen.Setup(glove_mm=1.0), TOUCH_ON, None),
    (touchscreen.Setup(glove_mm=1.0, threshold_pct=25.0, seed=7), TOUCH_TWO, None),
    (touchscreen.Setup(glove_mm=3.0, threshold_pct=10.0, noise_ff=50.0, seed=2**32 - 1), TOUCH_ON, None),
    (touchscreen.Setup(pitch_mm=10.0, cover_mm=3.0), TOUCH_ON, None),
    (touchscreen.Setup(pitch_mm=4.0, cover_mm=0.3, threshold_pct=90.0), ((22.0, 21.0), (27.0, 21.5)), None),
    (touchscreen.Setup(pitch_mm=8.0, read="lines", noise_ff=20.0, seed=3), TOUCH_TWO, (41.0, 32.0)),
    (touchscreen.Setup(noise_ff=20.0, threshold_pct=15.0, seed=5), (), None),
)


def _touch_cases(out: dict[str, Any]) -> None:
    e = touchscreen
    names = ("EPS0_PF_MM", "GLASS_ER", "GLOVE_ER", "FINGER_MM", "DROP_MM", "CROSSING_PF", "BODY_PF", "PHONE_PF")
    more = ("NEXT_MM", "NEXT_SHARE", "SPREAD_MM", "WIDTH_MM", "HEIGHT_MM", "LINE_MS", "CROSSING_MS", "OWN_MM")
    out["touch"] = {
        "constants": {name: getattr(e, name) for name in (*names, *more, "START_FINGERS", "START_DROP")},
        "pictures": [
            {"setup": asdict(at), "fingers": fingers, "drop": drop, "figures": asdict(e.figures(at, fingers, drop))}
            for at, fingers, drop in TOUCH_PICTURES
        ],
        "reaches": [[p, e.reach(p)] for p in (4.0, 5.0, 6.5, 8.0, 10.0)],
        "gloves": [
            [g, read, e.glove_share(1.0, g, 5.0, read)] for g in (0.0, 0.2, 1.0) for read in ("crossings", "lines")
        ],
    }


#: Caesar's last breath: the page's, Jeans', his lungs, the slider's ends, exactly one, a drop and
#: a glass in the lake and the sea; and the averages whose bars are compared.
BREATH_MIXES = (
    ("atmosphere", 0.5, 0.5),
    ("atmosphere", 0.4, 0.4),
    ("atmosphere", 0.4, 2.0),
    ("atmosphere", 0.1, 0.1),
    ("atmosphere", 2.0, 2.0),
    ("atmosphere", 0.41274178, 0.41274178),
    *((into, a, b) for into in ("lake", "sea") for a in (0.00005, 0.2) for b in (0.00005, 0.2)),
)
BREATH_MEANS = (6.2e-5, 0.25, 1.4675, 24.9, 25.0, 25.1, 1000.0)


def _breath_cases(out: dict[str, Any]) -> None:
    e = caesars_breath
    names = ("BREATH_L", "DROP_L", "GLASS_L", "FEW", "STEP", "ARM", "MOST_TAKES")
    out["breath"] = {
        "constants": {name: getattr(e, name) for name in names},
        "mixes": [
            {
                "mix": asdict(m),
                "figures": asdict(e.figures(m)),
                "tallies": [{"seed": s, "takes": n, "tally": asdict(e.tally(m, s, n))} for s, n in ((18, 4), (7, 300))],
            }
            for m in (e.Mix(*mix) for mix in BREATH_MIXES)
        ],
        "bars": [{"mean": mean, "bars": e.bars(mean)} for mean in BREATH_MEANS],
    }


#: Where is the electron?: every state the page offers.
ORBITAL_STATES = [(n, shape, m) for n in range(1, 5) for shape in range(n) for m in range(shape + 1)]


def _orbitals_cases(out: dict[str, Any]) -> None:
    """Every state's figures, the chance of twelve distances and of a few places, and where
    the electron is found in five looks, from the fourth on."""
    h = hydrogen_orbitals
    names = ("BOHR_PM", "RYDBERG_EV", "MOST_N", "CELLS", "HALF_BOHR", "MOST_LOOKS", "EXHIBIT_SEED")
    states = [h.State(*state) for state in ORBITAL_STATES]
    places = [(0.0, 0.0), (0.7, -0.4), (3.1, 0.9), (11.0, 1.0)]
    out["orbitals"] = {
        "constants": {name: getattr(h, name) for name in names},
        "states": [
            {
                "state": asdict(state),
                "figures": asdict(h.figures(state)),
                "bars": h.bars(state, 12),
                "densities": [[r, c, h.density(state, r, c)] for r, c in places],
                "looks": h.look(state, 1926, 3, 5),
            }
            for state in states
        ],
    }


#: Scale in the kettle, stone in the cave: the page's way, bare rock, a cave with more carbon
#: dioxide than the soil, the bounds, and the check cases'.
LIMESCALE_WAYS = (
    (2.0, 10.0, 0.1, 90.0),
    (1.0, 25.0, 0.1, 90.0),
    (0.042, 0.0, 0.042, 25.0),
    (0.042, 25.0, 0.1, 30.0),
    (0.25, 12.5, 1.4, 60.0),
    (3.7, 8.0, 0.9, 80.0),
    (10.0, 0.0, 10.0, 45.0),
    (10.0, 25.0, 0.042, 90.0),
)


def _limescale_cases(out: dict[str, Any]) -> None:
    e = carbonate_water
    law = ("LOG_K", "IONS", "PERMITTIVITY", "MOLAR_G", "ALPHA", "CM_YEAR_PER_FLUX", "LITRES_A_YEAR")
    names = (*law, "OUTSIDE_PERCENT", "MG_L_PER_FH", "CLASS_ENDS_FH", "AIR_PERCENT", "GROUND_C", "KETTLE_C")
    out["limescale"] = {
        "constants": {name: getattr(e, name) for name in names},
        "ways": [{"way": asdict(w), "figures": asdict(e.figures(w))} for w in (e.Way(*way) for way in LIMESCALE_WAYS)],
        "waters": [
            [percent, celsius, asdict(e.saturated(percent, celsius))]
            for percent in (0.042, 0.5, 10.0)
            for celsius in (0.0, 33.0, 90.0)
        ],
    }


#: Oil on water: the page's start, every place at its ends, the tub full and not, a reading short
#: of the edge and past it, no error and the most, and the check cases'.
OILFILM_READINGS = (
    ("dish", 10.0, 0.08, 0.05, 1.0),
    ("dish", 10.0, 0.107, 0.0, 1.0),
    ("dish", 10.0, 0.13, 0.05, 1.0),
    ("dish", 5.0, 0.003, 0.2, 6.0),
    ("dish", 60.0, 0.3, 0.1, 1.6),
    ("tub", 100.0, 0.31, 0.02, 1.2),
    ("tub", 720.0, 0.83, 0.05, 1.0),
    ("tub", 721.0, 0.84, 0.05, 1.0),
    ("tub", 900.0, 0.84, 0.05, 1.0),
    ("tub", 1000.0, 0.5, 0.2, 3.3),
    ("pond", 5e5, 22.0, 0.05, 1.0),
    ("pond", 2e6, 51.0, 0.05, 1.0),
    ("pond", 5e6, 90.0, 0.15, 2.0),
)


def _oilfilm_cases(out: dict[str, Any]) -> None:
    e = oil_monolayer
    names = ("MEASURED", "FIRST_COLOUR_NM")
    readings = [e.Reading(*reading) for reading in OILFILM_READINGS]
    out["oilfilm"] = {
        "constants": {name: getattr(e, name) for name in names},
        "places": {name: asdict(place) for name, place in e.PLACES.items()},
        "readings": [{"reading": asdict(one), "figures": asdict(e.figures(one))} for one in readings],
        "patches": [
            [place, oil, e.patch_m(place, oil)] for place, oil in (("dish", 33.0), ("tub", 950.0), ("pond", 3e6))
        ],
        "heights": [[oil, width, e.height_nm(oil, width)] for _, oil, width in e.MEASURED],
    }


#: First red, then white: the engine's ends, each of the page's bodies, either side of Draper's
#: point and of every change of words, where green leads, the check cases' temperatures; the old
#: account at five. Each with its figures, the three lights, the colour and the light at six waves.
GLOW_TEMPERATURES = (250.0, 797.9, 798.0, 1300.0, 1310.0, 1600.0, 2855.54, 4000.0, 4790.0, 4800.0, 4860.0, 5300.0)
GLOW_TEMPERATURES += (5830.0, 6170.0, 6190.0, 7000.0, 12_000.0, 20_000.0)
GLOW_NM = (100.0, 380.0, 555.0, 750.0, 2000.0, 30_000.0)


def _glow_cases(out: dict[str, Any]) -> None:
    e = blackbody_glow
    names = ("RED_NM", "GREEN_NM", "BLUE_NM", "VISIBLE_FROM_NM", "VISIBLE_TO_NM", "DRAPER_K", "BODIES")
    glows = [e.Glow(t_k) for t_k in (*GLOW_TEMPERATURES, *e.BODIES.values())]
    glows += [e.Glow(t_k, "old") for t_k in (250.0, 300.0, 1100.0, 5772.0, 20_000.0)]
    out["glow"] = {
        "constants": {name: getattr(e, name) for name in names},
        "glows": [
            {
                "glow": asdict(glow),
                "figures": asdict(e.figures(glow)),
                "levels": list(e.levels(glow)),
                "screen": list(e.screen(glow)),
                "light": [[nm, e.radiance(glow, nm)] for nm in GLOW_NM],
            }
            for glow in glows
        ],
    }


#: Sugar turns the light: the page's tube, the other sugars, the mirror molecules, half and half,
#: water, the checks' tubes, one colour at a time and the bounds.
SUGARLIGHT_TUBES = (
    ("cane", 50.0, 0.0, 100.0, 0.0, 90.0, "white"),
    ("grape", 45.0, 100.0, 80.0, 30.0, 10.0, "white"),
    ("fruit", 85.0, 0.0, 100.0, 180.0, 0.0, "white"),
    ("fruit", 40.0, 50.0, 60.0, 45.0, 135.0, "white"),
    ("invert", 27.37, 0.0, 20.0, 12.5, 90.0, "yellow"),
    ("cane", 0.0, 0.0, 10.0, 0.0, 180.0, "white"),
    ("cane", 26.016, 0.0, 20.0, 0.0, 90.0, "green"),
    ("cane", 26.016, 20.0, 20.0, 160.0, 90.0, "red"),
    ("cane", 81.0, 0.0, 100.0, 77.0, 3.0, "blue"),
)


def _sugarlight_cases(out: dict[str, Any]) -> None:
    e = optical_rotation
    names = ("SUGARS", "MOST_G", "LIGHTS", "LEAST_CM", "MOST_CM", "NORMAL_G", "SCALE", "LAB_A", "LAB_NM", "LAB_FROM_TO")
    out["sugarlight"] = {
        "constants": {name: getattr(e, name) for name in names},
        "tubes": [
            {
                "tube": asdict(tube),
                "figures": asdict(e.figures(tube)),
                "end": list(e.end(tube)),
                "side": [
                    [share, height, list(e.side(tube, share * tube.cm, height))]
                    for share in (0.0, 0.21, 0.5, 1.0)
                    for height in (-1.0, -0.6, 0.0, 0.35, 1.0)
                ],
            }
            for tube in (e.Tube(*settings) for settings in SUGARLIGHT_TUBES)
        ],
        "specific": [[s, nm, e.specific(s, nm)] for s in e.SUGARS for nm in (380, 456.9, 589.44, 780)],
    }


def _isomers_cases(out: dict[str, Any]) -> None:
    e = alkane_isomers

    def look(isomer: str) -> dict[str, Any]:
        sheet = e.laid(isomer)
        return {
            "isomer": isomer,
            "laid": asdict(sheet),
            "code": e.code(sheet.skeleton),
            "paths": e.path_number(sheet.skeleton),
            "pairs": e.three_apart(sheet.skeleton),
            "estimate_c": e.estimate_c(sheet.skeleton),
            "boils_c": e.boils_c(isomer),
        }

    names = ("ARMS", "LEAST_CARBONS", "MOST_CARBONS", "MOST_COUNTED")
    out["isomers"] = {
        "constants": {name: getattr(e, name) for name in names},
        "straight_c": {str(n): boils for n, boils in e.STRAIGHT_C.items()},
        "known": e.KNOWN,
        "looks": [look(isomer) for isomer in e.KNOWN],
        "grown": {str(n): e.grown(n) for n in range(1, e.MOST_CARBONS + 1)},
        "counts": [e.count(n) for n in range(1, e.MOST_COUNTED + 1)],
    }


#: Silence from two sounds: the page's start, the check cases, every counter sound, whole and
#: half swings late, too weak, too strong, no delay, no strength and the bounds.
SILENCE_PHONES = (
    *((kind, 100.0, counter, 20.0, 1.0) for kind in ("tone", "knock") for counter in ("off", "same", "inverted")),
    *((kind, 3000.0, "inverted", 20.0, 0.9) for kind in ("tone", "knock")),
    *((kind, 2000.0, "inverted", late, 1.0) for kind in ("tone", "knock") for late in (0.0, 250.0, 500.0, 740.0)),
    ("tone", 300.0, "inverted", 20.0, 1.0),
    ("tone", 800.0, "inverted", 626.8221574344024, 1.0),
    ("tone", 50.0, "inverted", 0.0, 0.9),
    ("tone", 5000.0, "same", 1000.0, 1.5),
    ("knock", 5000.0, "inverted", 1000.0, 0.1),
    ("tone", 440.0, "inverted", 20.0, 0.0),
    ("knock", 20.0, "same", 10_000.0, 2.0),
    ("tone", 20_000.0, "inverted", 33.0, 1.7),
)


def _silence_cases(out: dict[str, Any]) -> None:
    e = noise_cancelling
    names = ("SOUND_M_S", "HEAD_M", "QUIET_DB", "QUIET", "HUSHED", "SPAN", "KINDS", "COUNTERS", "PITCH_HZ")
    out["silence"] = {
        "constants": {name: getattr(e, name) for name in (*names, "MOST_DELAY_US", "MOST_STRENGTH")},
        "settings": [
            {"phones": asdict(phones), "figures": asdict(e.figures(phones))}
            for phones in (e.Phones(*setting) for setting in SILENCE_PHONES)
        ],
        "pressures": [[kind, u, e.pressure(kind, u)] for kind in e.KINDS for u in (-1.3, 0.0, 0.25, 0.4, 2.0)],
        "patches": [[hz, c, e.patch_half_m(hz, c)] for hz in (100.0, 1000.0) for c in (-1.0, -0.4, 0.0, 0.7, 1.0)],
    }


#: The echo out of the water: the page's scan, an early picture, Hahn's quarter turn in the fluid, no
#: second pulse, an even field, every slider at its ends, and one between.
MRI_SCANS = (
    ("grey", 1.0, 50.0, 180.0, 4000.0),
    ("white", 1.0, 8.0, 180.0, 500.0),
    ("fluid", 1.0, 50.0, 90.0, 4000.0),
    ("grey", 1.0, 50.0, 0.0, 4000.0),
    ("white", 0.0, 50.0, 180.0, 4000.0),
    ("fluid", 3.0, 90.0, 180.0, 6000.0),
    ("grey", 0.1, 5.0, 5.0, 200.0),
    ("white", 2.3, 37.5, 125.0, 1230.0),
)


def _mri_cases(out: dict[str, Any]) -> None:
    e = magnetic_resonance
    names = ("GAMMA_MHZ_T", "PLANCK", "BOLTZMANN", "FIELD_T", "BODY_K", "GRADIENT_MT_M", "PULSE_MS", "T1_MS", "T2_MS")
    names += ("TISSUES", "ROW", "SPAN_MM", "SAMPLES", "PLACES", "LEAST_TAU_MS", "MOST_TAU_MS", "LEAST_TR_MS")
    names += ("MOST_TR_MS", "MOST_UNEVEN_PPM", "WINDOW_MS")
    times = (0.0, 3.3, 15.0, 49.9, 50.0, 75.0, 100.0, 180.0, 200.0)
    out["mri"] = {
        "constants": {name: getattr(e, name) for name in names},
        "scans": [
            {
                "scan": asdict(s),
                "figures": asdict(e.figures(s)),
                "signals": [[t, e.signal(s, t)] for t in times],
                "arrows": [[p, t, *e.arrow(s, p, t)] for p in (-1.0, -0.4, 0.0, 0.75, 1.0) for t in times],
                "ahead": [[p, t, e.ahead_turns(s, p, t)] for p in (-1.0, 0.5) for t in times],
                "picture": e.picture(s),
            }
            for s in (e.Scan(*scan) for scan in MRI_SCANS)
        ],
    }


#: A finger lifts a car: the page's press, OpenStax's 2 cm, Pascal's hundredfold, 1000 psi, a little air,
#: air that takes nearly the whole stroke, all of it and more than it, a light car, both ends of the
#: sliders, and pistons of one width.
PRESS_PRESSES = (
    hydraulic_press.Press(),
    hydraulic_press.Press(narrow_m=0.02),
    hydraulic_press.Press(wide_m=0.1),
    hydraulic_press.Press(wide_m=0.05, load_kg=1380.4738914730297),
    hydraulic_press.Press(air_ml=3.0),
    hydraulic_press.Press(air_ml=9.6),
    hydraulic_press.Press(air_ml=10.0),
    hydraulic_press.Press(air_ml=15.0),
    hydraulic_press.Press(load_kg=100.0, air_ml=15.0),
    hydraulic_press.Press(narrow_m=0.04, wide_m=0.05, load_kg=3000.0, air_ml=15.0),
    hydraulic_press.Press(narrow_m=0.005, wide_m=0.3, load_kg=100.0),
    hydraulic_press.Press(narrow_m=0.1, wide_m=0.1, stroke_m=1.0, load_kg=1.0, air_ml=1000.0),
)


def _press_cases(out: dict[str, Any]) -> None:
    h = hydraulic_press
    names = ("G0", "AIR_PA", "KPSI_PA", "GIVE_PER_KPSI", "BULK_PA", "MOST_PA", "TOP_M", "MOST_STROKES")
    downs = (0.0, 0.1, 0.31, 0.5, 0.98, 1.0)
    out["press"] = {
        "constants": {name: getattr(h, name) for name in names},
        "presses": [
            {
                "press": asdict(p),
                "strokes": [[x * p.stroke_m, h.bubble_ml(p, x * p.stroke_m), h.push_n(p, x * p.stroke_m)] for x in downs],
                "figures": [[n, asdict(h.figures(p, n))] for n in (0, 1, 288, 1153)],
            }
            for p in PRESS_PRESSES
        ],
    }


#: Why the table has such gaps: the rows' ends and beginnings, and the check cases' elements.
PERIODIC_ELECTRONS = (1, 2, 3, 10, 11, 18, 19, 26, 28, 36, 37, 54, 55, 60, 61, 71, 86, 87, 95, 108)


def _periodic_cases(out: dict[str, Any]) -> None:
    """The rooms, the rows' ends, every element's place and the charge its outermost electron feels,
    and the figures in all three orders, by NIST's also of the twenty that break the rule."""
    s = shell_filling
    names = ("RYDBERG_EV", "MOST", "MOST_LISTED", "SLATER_N", "SAME", "SAME_FIRST", "NEXT_IN")
    asked = {
        "rule": (*PERIODIC_ELECTRONS, 109, 118),
        "levels": PERIODIC_ELECTRONS,
        "measured": sorted({*PERIODIC_ELECTRONS, *s.exceptions()}),
    }
    out["periodic"] = {
        "constants": {name: getattr(s, name) for name in (*names, "SYMBOLS", "ENERGIES_EV", "BRACKETED")},
        "rooms": {order: s.rooms(order) for order in asked},
        "closings": {order: s.closings(order) for order in asked},
        "places": [s.place(z) for z in range(1, s.MOST + 1)],
        "felt": [s.felt_charge(z) for z in range(1, s.MOST + 1)],
        "states": [
            {"state": {"electrons": z, "order": order}, "figures": asdict(s.figures(s.State(z, order)))}
            for order, electrons in asked.items()
            for z in electrons
        ],
    }


#: Under one yellow lamp: every lamp, and the visitor's own at its ends and between, with the
#: thing followed changing from one to the next.
SODIUM_LOOKS = (
    *(sodium_lamp.Look(lamp=lamp) for lamp in sodium_lamp.LAMPS),
    sodium_lamp.Look("day", thing="white"),
    sodium_lamp.Look("candle", thing="purple"),
    sodium_lamp.Look("own", 450.0, 100.0, "blue"),
    sodium_lamp.Look("own", 520.0, 40.0, "green"),
    sodium_lamp.Look("own", 589.0, 100.0, "orange"),
    sodium_lamp.Look("own", 640.0, 1.0, "yellow"),
)


def _sodium_cases(out: dict[str, Any]) -> None:
    """Every lamp's light, figures and the seven things' colours for both eyes; the things' tables."""
    s = sodium_lamp
    names = (
        *("SODIUM_LINES", "TWIN_GREEN_NM", "TWIN_RED_NM", "CANDLE_K", "CENTRE_FROM_NM", "CENTRE_TO_NM"),
        *("WIDTH_FROM_NM", "WIDTH_TO_NM", "BAND_STEPS", "WHITE", "LAB_DELTA", "DAYLIGHT", "WHITE_LED"),
    )
    out["sodium"] = {
        "constants": {name: getattr(s, name) for name in names},
        "things": {
            thing: [[nm, s.reflectance(thing, nm)] for nm in (380, 550, 589.3, 640, 780)] for thing in s.REFLECTANCE
        },
        "looks": [
            {
                "look": asdict(look),
                "lines": s.lines(look),
                "figures": asdict(s.figures(look)),
                "screen": {
                    eye: {thing: s.screen(s.lines(look), thing, eye) for thing in s.REFLECTANCE}
                    for eye in ("camera", "used")
                },
            }
            for look in SODIUM_LOOKS
        ],
    }


#: The pulley block: the page's tackle, frictionless and weightless, one strand,
#: many strands past the best number, roller bearings, the bronze-bushed ten of the
#: checks, and the engine's ends, whose hand never lifts.
PULLEYS_TACKLES = (
    block_and_tackle.Tackle(),
    block_and_tackle.Tackle(parts=6),
    block_and_tackle.Tackle(parts=6, hand_n=100.0),
    block_and_tackle.Tackle(parts=4, friction=0.0, sheave_kg=0.0),
    block_and_tackle.Tackle(parts=1, friction=0.0),
    block_and_tackle.Tackle(parts=5, friction=0.04),
    block_and_tackle.Tackle(parts=10, friction=0.045, sheave_kg=0.0),
    block_and_tackle.Tackle(parts=60, load_kg=500.0, sheave_kg=5.0),
    block_and_tackle.Tackle(parts=2_000, load_kg=10_000.0, friction=0.001, sheave_kg=0.01, hand_n=0.0),
    block_and_tackle.Tackle(parts=3, load_kg=1.0, friction=0.25, sheave_kg=100.0, hand_n=1e6),
)


def _pulleys_cases(out: dict[str, Any]) -> None:
    """Every tackle's figures, its strands both ways, the pulls on up to twenty strands, and the load a while later."""
    b = block_and_tackle
    out["pulleys"] = {
        "constants": {name: getattr(b, name) for name in ("G0", "MOST_PARTS", "TOP_M", "ROPE_M_S")},
        "tackles": [
            {
                "tackle": asdict(t),
                "figures": asdict(b.figures(t)),
                "lifted": b.strands_n(t, False)[:25],
                "lowered": b.strands_n(t, True)[:25],
                "pulls": b.pulls_n(t)[:20],
                "moves": b.moves(t),
                "heights": [[h, s, b.height_after(t, h, s)] for h, s in ((0.0, 1.0), (0.5, 0.25), (0.9, 60.0))],
            }
            for t in PULLEYS_TACKLES
        ],
    }


#: The blood buffer: no acid, one drop, the neutral points and the end, at every breath, and the sprint.
BUFFER_DROPS = (0, 1, 20, 58, 59, 100, 356, 357, 479, 480, 481, 504, 600)


def _buffer_cases(out: dict[str, Any]) -> None:
    e = blood_buffer
    names = ("PK", "SOLUBILITY", "BICARBONATE", "REST_MMHG", "PKW", "DROP_MMOL_L", "MOST_DROPS", "PCO2_MMHG")
    sprint = ("SPRINT_MMHG", "SPRINT_PH", "SPRINT_LACTATE", "SPRINT_DROPS")
    drips = [e.Drip(n, p) for n in BUFFER_DROPS for p in (20.0, 40.0, 80.0)]
    drips += [e.Drip(e.SPRINT_DROPS, e.SPRINT_MMHG), e.Drip(328, e.SPRINT_MMHG)]
    out["buffer"] = {
        "constants": {name: getattr(e, name) for name in (*names, *sprint)},
        "drips": [{"drip": asdict(drip), "figures": asdict(e.figures(drip))} for drip in drips],
        "capacities": [[v, ph, e.capacity(v, ph)] for v in ("lid", "lungs") for ph in (2.0, 5.5, 6.1, 6.65, 7.4, 7.7)],
    }


#: Three gears in one hub: teeth of sun and planet and how many planets (the page's, the SW hub's,
#: the animation's, both ends, odd counts, planets that touch), and the driver's turns.
PLANETARY_TEETH = (
    (20, 20, 4),
    (20, 20, 3),
    (20, 16, 3),
    (24, 16, 4),
    (12, 30, 3),
    (40, 12, 8),
    (17, 15, 5),
    (20, 20, 6),
)
PLANETARY_TURNS = (0.0, 0.37, 1.0, 12.6)


def _planetary_cases(out: dict[str, Any]) -> None:
    """Every way to hold, drive and take off, with its figures and the wheels' angles."""
    p = planetary_gear
    names = ("PARTS", "SUN_TEETH", "PLANET_TEETH", "MOST_PLANETS", "LEAST_PLANETS", "TIP_MODULES", "GEARS")
    gears = [
        p.Gear(sun, planet, planets, held, driver, output)
        for sun, planet, planets in PLANETARY_TEETH
        for held in p.PARTS
        for driver in p.PARTS
        for output in p.PARTS
        if held not in (driver, output)
    ]
    out["planetary"] = {
        "constants": {name: getattr(p, name) for name in names},
        "gears": [
            {
                "gear": asdict(g),
                "figures": asdict(p.figures(g)),
                "places": p.places(g),
                "angles": [[turns, p.angles(g, turns)] for turns in PLANETARY_TURNS],
            }
            for g in gears
        ],
        "most": [[s, z, p.most_planets(s, z)] for s in (12, 17, 20, 40) for z in (12, 16, 20, 30)],
    }


#: The ball in the tower: ball, ropes, pistons, the tower's own damping, the wind's beat. The page's
#: start, no ball, the best of 660 t and 3300 t, no pistons, stiff ones, the pure absorber, a tower
#: that grows without end, a mistuned ball, the sliders' ends.
DAMPER_SETUPS = (
    (660.0, 11.26, 0.06, 0.01, 1 / 0.15),
    (0.0, 11.26, 0.06, 0.01, 1 / 0.15),
    (0.0, 11.26, 0.06, 0.0, 1 / 0.15),
    (0.0, 11.26, 0.06, 0.0, 8.0),
    (660.0, 11.262146393511236, 0.060933334777679066, 0.01, 6.98),
    (3300.0, 12.2, 0.134, 0.01, 7.3),
    (660.0, 11.262146393511236, 0.0, 0.01, 7.0433),
    (660.0, 11.262146393511236, 0.3, 0.0, 6.475436984867499),
    (660.0, 11.04, 0.0, 0.0, 1 / 0.15),
    (660.0, 20.0, 0.06, 0.01, 6.7),
    (660.0, 6.0, 0.6, 0.03, 4.5),
    (60.0, 20.0, 0.0, 0.0, 10.0),
    (3300.0, 30.0, 0.6, 0.05, 15.0),
)


def _damper_cases(out: dict[str, Any]) -> None:
    """Every setup's figures, its steady swing, and twelve seconds stepped from rest and in pieces."""
    e = tuned_mass_damper
    names = ("HOUSE_HZ", "HOUSE_T", "LEAN_CM", "MOST_BALL_T", "LEAST_ROPE_M", "MOST_ROPE_M", "MOST_DAMPING")
    names += ("MOST_OWN", "LEAST_WIND_S", "MOST_WIND_S", "STEP_S", "SWEEP_FROM", "SWEEP_TO", "SWEEP_POINTS")
    names += ("SLOPE_STEP",)
    rows = []
    for values in DAMPER_SETUPS:
        s = e.Setup(*values)
        swing, stepped = e.steady(s), []
        y = e.REST
        for seconds in (0.004, 0.2, 5.0, 6.796):
            y = e.step(s, y, seconds)
            stepped.append([seconds, list(y)])
        rows.append(
            {
                "setup": asdict(s),
                "figures": asdict(e.figures(s)),
                "steady": None if swing is None else list(swing),
                "stepped": stepped,
                "sways": [[g, e.sway(s, g)] for g in (0.5, 0.96, 1.03, 1.5)],
            }
        )
    out["damper"] = {
        "constants": {name: getattr(e, name) for name in names},
        "rules": [[mu, e.best_tuning(mu), e.best_damping(mu), e.rope_for(e.best_tuning(mu))] for mu in (0.01, 0.05)],
        "points": [[mu, f, list(e.fixed_points(mu, f))] for mu, f in ((0.01, 1 / 1.01), (0.01, 0.9), (0.05, 1.1))],
        "setups": rows,
    }


#: The gears: the page's pair, the check cases', both ends of the sliders, up and down.
GEARS_TEETH = ((18, 36), (18, 37), (21, 42), (17, 51), (17, 17), (17, 60), (60, 17), (60, 60), (36, 18))


def _gears_cases(out: dict[str, Any]) -> None:
    """Both shapes through a tooth, before and after the pegs hand over, and many teeth on; the drawn tooth."""
    g = gear_teeth
    names = ("MODULE_MM", "PRESSURE_DEG", "PRESSURE", "ADDENDUM", "DEDENDUM", "PEG", "FILL", "RPM")
    pairs = [
        g.Pair(a, b, flank, passed)
        for a, b in GEARS_TEETH
        for flank in g.FLANKS
        # Not the pegs' naught: their second wheel then stands at rounding's 6e-15, not at the same bits.
        for passed in (0.0 if flank == "involute" else 0.05, 0.25, 0.4, 0.55, 0.9, 1234.7)
    ]
    out["gears"] = {
        "constants": {name: getattr(g, name) for name in (*names, "FEWEST", "MOST", "MOST_PASSED", "FLANK_POINTS")},
        "pairs": [{"pair": asdict(p), "figures": asdict(g.figures(p))} for p in pairs],
        "leans": [[a, b, g.peg_lean(g.Pair(a, b))] for a, b in GEARS_TEETH],
        "wheels": [[z, g.pitch_mm(z), g.base_mm(z), g.reach_mm(z), g.tooth(z)] for z in (17, 18, 41, 42, 60)],
    }


#: The one that is left: the page's start, the median's check, the sliders' ends, and the engine's.
RESISTANCE_CULTURES = (
    (4.58e-9, 2.4e8, 1943),
    (6.25e-8, 2.4e8, 1943),
    (1e-7, 1e9, 7),
    (1e-10, 1e6, 1),
    (1e-6, 1e5, 0),
    (1e-11, 1e10, 0xFFFFFFFF),
)


def _resistance_cases(out: dict[str, Any]) -> None:
    e = drug_resistance
    names = ("CULTURES", "LD_CELLS", "START_CELLS", "BINS", "LD_BINS", "LD_EMPTY", "DOUBLING_MIN", "MOST_COUNTED")
    names += ("LEAST_RATE", "MOST_RATE", "LEAST_CELLS", "MOST_CELLS", "MOST_MEAN", "MOST_MUTATIONS")
    names += ("EXHIBIT_RATE", "EXHIBIT_SEED")
    sets = []
    for rate, cells, seed in RESISTANCE_CULTURES:
        c = e.Culture(rate, cells)
        tray = e.grow(c, seed)
        grown = [[g, e.present(tray, g)] for g in (0.0, c.doublings / 2, c.doublings - 1)]
        stories = []
        for before in (True, False):
            p, left = e.distribution(c, before), e.survivors(c, tray, before)
            stories.append(
                {
                    "before": before,
                    "left": left,
                    "tally": asdict(e.tally(c, left)),
                    "figures": asdict(e.figures(c, before)),
                    "chances": p[:12],
                    "bins": e.expected_bins(p),
                }
            )
        sets.append({"culture": asdict(c), "seed": seed, "grown": grown, "stories": stories})
    out["resistance"] = {"constants": {name: getattr(e, name) for name in names}, "sets": sets}

#: The washboard: the page's start, the check cases, both sides of the critical speed, both
#: masses' ends and the speeds' ends.
WASHBOARD_BLADES = (
    *((speed, 0.3) for speed in (0.2, 0.6, 0.89, 0.9, 1.1, 1.2, 1.6, 2.0)),
    *((0.7, 0.15), (1.37, 0.9), (0.5, 0.1), (2.0, 0.1), (1.0, 1.0), (2.0, 1.0)),
)


def _washboard_cases(out: dict[str, Any]) -> None:
    """The figures and what a pass makes of ripples of several lengths; roads from the grader; and a
    road driven until the blade takes off, then smoothed by a slow one."""
    e = washboard_road
    names = (
        "FRICTION IMPRINT SPRING_B0 BRAKE_C0 BRAKE_V0 SAND_KG_M2 LAP_M FEWEST MOST ROUGH_M PLACES "
        "LEAST_KG MOST_KG LEAST_MS MOST_MS"
    ).split()
    blades = [e.Blade(*setting) for setting in WASHBOARD_BLADES]
    road, drives = e.graded(e.EXHIBIT_SEED), []
    for speed in (*(1.2,) * 34, *(0.6,) * 6):
        blade = e.Blade(speed)
        after = e.drive(road, blade)
        drives.append({"blade": asdict(blade), "lift": after.lift, "leaves": after.leaves, "look": asdict(e.look(road))})
        road = road if after.leaves else after.road
    out["washboard"] = {
        "constants": {name: getattr(e, name) for name in names},
        "blades": [
            {
                "blade": asdict(b),
                "figures": asdict(e.figures(b)),
                "ripples": [[n, e.growth(b, n), e.creep_m(b, n)] for n in (4, 7.5, 12, 25, 50)],
            }
            for b in blades
        ],
        "graded": [[seed, e.heights(e.graded(seed), 12)] for seed in (0, 1, 7, 4294967295)],
        "drives": drives,
        "end": e.heights(road, 25),
    }


#: The caesium fountain: the page's, its four other corners, a cloud counted one by one and
#: Paris's; each with its seed.
ATOMCLOCK_SETUPS = (
    (atomic_clock.Setup(), atomic_clock.EXHIBIT_SEED),
    (atomic_clock.Setup(flashes=1, offset_hz=5.0), 0),
    (atomic_clock.Setup(height_cm=5.0, atoms=100, offset_hz=-5.0), 1),
    (atomic_clock.Setup(height_cm=100.0, atoms=5_000_000, offset_hz=1.8), 2**32 - 1),
    (atomic_clock.Setup(atoms=1000, offset_hz=0.0), 7),
    (atomic_clock.Setup(atoms=1), 8),
)


def _atomclock_cases(out: dict[str, Any]) -> None:
    e = atomic_clock
    names = ("CAESIUM_HZ", "GRAVITY", "FLASH_S", "CYCLE_S", "BOX_M", "COUNT_M", "DAY_S", "COUNTED", "SETTLING")
    names += ("LEAST_HEIGHT_CM", "MOST_HEIGHT_CM", "MOST_ATOMS", "MOST_OFFSET_HZ", "MOST_PAIRS")
    out["atomclock"] = {
        "constants": {name: getattr(e, name) for name in names},
        "setups": [
            {
                "setup": asdict(s),
                "seed": seed,
                "figures": asdict(e.figures(s)),
                "passes": list(e.passes_s(s.height_cm)),
                "heights": [[t, e.cloud_m(s.height_cm, t)] for t in (0.0, 0.2, 0.5, 1.6)],
                "asked": [[at, e.ask(s, at, seed)] for at in (-3.3, -0.2, 0.0, 0.45, 4.9)],
                "track": list(e.regulate(s, 12, seed)),
            }
            for s, seed in ATOMCLOCK_SETUPS
        ],
    }


#: Half a tennis court in the chest: the page's start; the full tree, smooth and with alveoli; the
#: factor measured, whose tubes no lung holds; narrow tubes the air never leaves; a hard and a faint breath.
LUNG_TREES = (
    branching_lung.Lung(),
    branching_lung.Lung(depth=23),
    branching_lung.Lung(depth=23, alveoli=True),
    branching_lung.Lung(shrink=0.85, depth=23, alveoli=True),
    branching_lung.Lung(shrink=0.65, depth=23),
    branching_lung.Lung(shrink=0.9, depth=1, alveoli=True, flow_ml_s=50.0),
    branching_lung.Lung(shrink=0.75, depth=17, flow_ml_s=5000.0),
)


def _lung_cases(out: dict[str, Any]) -> None:
    e = branching_lung
    names = ("CHEAPEST", "MOST_DEPTH", "SACS_L", "PER_END", "MEASURED_M2", "LUNG_L", "COURT_M", "REST_ML_S", "TABLE_MM")
    out["lung"] = {
        "constants": {name: getattr(e, name) for name in names},
        "trees": [
            {
                "lung": asdict(lung),
                "figures": asdict(e.figures(lung)),
                "tubes": [asdict(e.tube(lung, z)) for z in range(lung.depth + 1)],
                "table": [asdict(e.table_tube(z, lung.flow_ml_s)) for z in range(e.MOST_DEPTH + 1)],
            }
            for lung in LUNG_TREES
        ],
    }



#: The differential: straight on, both ways round, both locks; each side on ice, both, none;
#: slopes under, on and over what each axle climbs; the widest and the narrowest track.
DIFFERENTIAL_STEERS = (-32.0, -7.5, 0.0, 0.5, 20.0, 32.0)
DIFFERENTIAL_SLOPES = (0.0, 0.04, 0.05, 0.1, 0.25, 0.3, 0.45, 0.6)


def _differential_cases(out: dict[str, Any]) -> None:
    c = car_differential
    names = ("G0", "WHEELBASE_M", "TYRE_RADIUS_M", "TYRE_WIDTH_M", "MASS_KG", "DRIVEN_SHARE", "MU_DRY", "SIDE_TEETH")
    names += ("SMALL_TEETH", "PACE_M_S", "MOST_STEER_DEG", "MOST_SLOPE", "AXLES", "ICES")
    bends = [c.Drive(steer_deg=s, track_m=w, axle=a) for s in DIFFERENTIAL_STEERS for w in (1.0, 1.5, 2.0) for a in c.AXLES]
    starts = [c.Drive(axle=a, ice=i, slope=s) for a in c.AXLES for i in c.ICES for s in DIFFERENTIAL_SLOPES]
    starts += [c.Drive(axle=a, mu_ice=mu) for a in c.AXLES for mu in (0.01, 0.35, 0.9)]
    out["differential"] = {
        "constants": {name: getattr(c, name) for name in names},
        "bends": [[asdict(d), asdict(c.bend(d))] for d in bends],
        "starts": [[asdict(d), asdict(c.start(d))] for d in starts],
    }

#: Hot and cold on one plate: the page's oven, the square box of the checks, food low down in an oven
#: with sharp resonances, a big oven, the smallest with much to swallow, both ends of the band.
MICROWAVE_OVENS = (
    microwave_oven.Oven(),
    microwave_oven.Oven(width_cm=25.908, depth_cm=25.908, height_cm=12.954),
    microwave_oven.Oven(food_cm=0.5, quality=200.0),
    microwave_oven.Oven(width_cm=45.0, depth_cm=40.0, height_cm=30.0, food_cm=10.0, quality=60.0),
    microwave_oven.Oven(width_cm=20.0, depth_cm=20.0, height_cm=12.0, food_cm=8.0, ghz=2.4, quality=5.0),
    microwave_oven.Oven(width_cm=33.0, ghz=2.5),
)
MICROWAVE_PLAYS = ((0.0, False), (1.0, False), (2.0, False), (0.1, True), (1.0, True), (1.3777, True))


def _microwave_cases(out: dict[str, Any]) -> None:
    m = microwave_oven
    names = ("LIGHT", "MOUTH_WIDE", "MOUTH_HIGH", "RIM", "MOST", "RINGS", "ANGLES", "STEPS", "MOST_SPOTS", "TURNS")
    ovens = []
    for oven in MICROWAVE_OVENS:
        heat = m.heat_map(oven)
        ovens.append(
            {
                "oven": asdict(oven),
                "mean": heat.mean,
                "rings": [[ring, heat.rings[ring]] for ring in (0, 13, 29)],
                "turned": m.ring_means(heat),
                "outside": [[x, y, m.heat_at(oven, x, y)] for x, y in ((0.0, 0.0), (0.09, -0.04), (-0.1, 0.1))],
                "figures": [
                    [time, turning, asdict(m.figures(oven, time, turning))] for time, turning in MICROWAVE_PLAYS
                ],
            }
        )
    out["microwave"] = {
        "constants": {name: getattr(m, name) for name in (*names, "COLD", "BAND", "DEPTHS_CM")},
        "ovens": ovens,
        "patterns": [
            [low, high, m.patterns_between(MICROWAVE_OVENS[1], low, high)] for low, high in ((2.3, 2.7), (0.5, 1.5))
        ],
        "left": [[food, cm, m.power_left(food, cm)] for food in m.DEPTHS_CM for cm in (0.0, 1.0, 1.4, 5.0)],
    }


#: Five pins and one key: the page's lock with a wrong key, its own, one no maker cuts; with a master
#: key and each of the keys that go with it, one of them against the rule; Blaze's lock A; a pin whose
#: two cuts are the same; a key as far from one cut as from the other. Then locks from the generator.
_LOCK_MASTERED = pin_tumbler.Lock(mastered=True)
LOCK_LOOKS = (
    pin_tumbler.Lock(),
    pin_tumbler.Lock(key=(2, 5, 3, 6, 4)),
    pin_tumbler.Lock(key=(1, 7, 3, 6, 4)),
    replace(_LOCK_MASTERED, key=(2, 5, 3, 6, 4)),
    replace(_LOCK_MASTERED, key=(4, 2, 5, 3, 6)),
    replace(_LOCK_MASTERED, key=(2, 2, 3, 3, 4)),
    replace(_LOCK_MASTERED, key=(3, 4, 4, 5, 5)),
    pin_tumbler.Lock(master=(5, 2, 6, 3, 1), mastered=True, key=(2, 2, 6, 6, 1)),
    pin_tumbler.Lock(master=(2, 3, 3, 4, 6), mastered=True),
    pin_tumbler.Lock(4, 3, (1,) * 5, (4,) * 5, True, (1, 1, 1, 1, 4)),
    pin_tumbler.Lock(10, 7, (1, 8, 10, 3), (3, 10, 9, 9), True, (10, 10, 1, 9)),
)
LOCK_DRAWN = ((5, 7, 4, 1), (5, 7, 4, 2), (4, 4, 2, 0), (7, 10, 2, 7), (7, 10, 9, 2**32 - 1), (6, 5, 3, 12_345))


def _lock_cases(out: dict[str, Any]) -> None:
    e = pin_tumbler
    names = ("LEAST_PINS", "MOST_PINS", "LEAST_DEPTHS", "MOST_DEPTHS", "LEAST_STEP")
    out["lock"] = {
        "constants": {name: getattr(e, name) for name in names},
        "looks": [{"lock": asdict(lock), "figures": asdict(e.figures(lock))} for lock in LOCK_LOOKS],
        "drawn": [{"asked": asked, "lock": asdict(e.drawn(*asked))} for asked in LOCK_DRAWN],
        "by_pins": [
            {"depths": depths, "step": step, "rows": e.by_pins(depths, step)}
            for depths, step in ((7, 4), (10, 9), (4, 2))
        ],
    }


#: Nothing but triangles: every pattern, the shortest and the longest bridge, a flat and a high one,
#: a thin-rodded one that buckles, a load between two joints, on a support and spread; rods taken out
#: that were pulled, pushed and idle; a rod's force along the way of the load.
TRUSS_BRIDGES = (
    truss_forces.Bridge(),
    truss_forces.Bridge(out=9),
    truss_forces.Bridge(at_m=11.5, out=16),
    truss_forces.Bridge(panels=4, height_m=4.330127018922193, load_kn=60.0, at_m=10.0),
    truss_forces.Bridge(kind="pratt", out=12),
    truss_forces.Bridge(kind="pratt", at_m=5.0, out=12),
    truss_forces.Bridge(kind="pratt", load_kn=600.0, spread="all", rod_mm=60.0),
    truss_forces.Bridge(kind="howe", spread="all", out=16),
    truss_forces.Bridge(kind="howe", panels=2, panel_m=3.0, height_m=8.0, at_m=3.0, out=3),
    truss_forces.Bridge(kind="warren", panels=8, panel_m=8.0, height_m=2.0, at_m=64.0),
    truss_forces.Bridge(kind="howe", panels=8, panel_m=8.0, height_m=2.0, at_m=20.0, out=22),
)


def _truss_cases(out: dict[str, Any]) -> None:
    f = truss_forces
    names = ("KINDS", "SPREADS", "STEEL_GPA", "WATER_M", "MOST_PANELS", "STEP_M", "MOST_STEPS", "NAUGHT", "RESTS")

    def folded(b: truss_forces.Bridge) -> dict[str, Any]:
        """Not every shape: how many there are, the middle one and the last."""
        shapes = f.fold(b)
        return {"count": len(shapes), "middle": shapes[len(shapes) // 2], "last": shapes[-1]}

    def along(b: truss_forces.Bridge, k: int) -> list[float]:
        """Rod ``k``'s force with the one load on each deck joint in turn."""
        places = [min(i, b.panels) * b.panel_m for i in range(b.panels + 1)]
        return [f.rod_forces_kn(replace(b, spread="one", at_m=at))[k - 1] for at in places]

    out["truss"] = {
        "constants": {name: getattr(f, name) for name in (*names, "EGLISAU_SPAN_M", "EGLISAU_HEIGHT_M")},
        "bridges": [
            {
                "bridge": asdict(b),
                "joints": f.joints(b),
                "rods": [asdict(r) for r in f.rods(b)],
                "loads": f.joint_loads_kn(b),
                "figures": asdict(f.figures(b)),
                "along": [[k, along(b, k)] for k in (1, f.rod_count(b.kind, b.panels) // 2)],
                "fold": folded(b),
            }
            for b in TRUSS_BRIDGES
        ],
        "ways": [[j, r, f.ways_to_move(j, r)] for j, r in ((3, 3), (4, 4), (4, 5), (13, 22))],
        "buckling": [[m, d, f.buckling_kn(m, d)] for m, d in ((5.0, 100.0), (7.0, 60.0), (2.0, 200.0))],
    }


#: The body with one rest: the page's solid, one with two lows, the ends of its turn and depth, just past the
#: change from two lows to one; the page's slice, a weight on it, the disc with and without one, a rounded triangle.
GOMBOC_SHAPES = (
    gomboc.Shape(),
    gomboc.Shape(turn=0.5),
    gomboc.Shape(turn=0.7, depth=0.5),
    gomboc.Shape(turn=0.96),
    gomboc.Shape(turn=1.5, depth=0.2),
    gomboc.Shape(turn=1.2),
    gomboc.Shape(figure="slice"),
    gomboc.Shape(figure="slice", weight=0.2),
    gomboc.Shape(figure="slice", weight=0.6, oval=0.1, egg=0.04),
    gomboc.Shape(figure="slice", oval=0.0, egg=0.0),
    gomboc.Shape(figure="slice", oval=0.0, egg=0.0, weight=0.3),
    gomboc.Shape(figure="slice", oval=0.0, egg=0.04),
)


def _gomboc_cases(out: dict[str, Any]) -> None:
    """Every shape's figures and rests, its heights at places round it, and a quarter of a second of rolling."""
    g = gomboc
    names = ("RADIUS_MM", "OVAL_MOST", "EGG_MOST", "WEIGHT_MOST", "TURN_LEAST", "TURN_MOST", "DEPTH_LEAST")
    more = ("DEPTH_MOST", "FASTEST", "EASY", "STEP_S", "FLAT", "RIM_PLACES", "LEVELS", "PANELS")

    def told(shape: Any) -> dict[str, Any]:
        off, drop = g.centre_off(shape), g.figures(shape).drop_mm / g.RADIUS_MM
        places = [(a, 0.0 if shape.figure == "slice" else z) for a, z in ((0.1, 0.05), (2.0, 0.9), (4.0, -0.4))]
        rolled = []
        for angle, z in places:
            u = g.place(angle, z)
            row = {"angle": angle, "z": z, "height": g.height_mm(shape, u, off), "far": g.distance_mm(shape, u, off)}
            for _ in range(300):
                u = g.step(shape, u, off, drop)
            rolled.append({**row, "after": list(u)})
        found = [asdict(r) for r in g.rests(shape)]
        return {"shape": asdict(shape), "figures": asdict(g.figures(shape)), "rests": found, "rolled": rolled}

    out["gomboc"] = {
        "constants": {name: getattr(g, name) for name in (*names, *more)},
        "first_push": g.FIRST_PUSH,
        "shapes": [told(shape) for shape in GOMBOC_SHAPES],
    }


#: What carries a wing: the page's, the check cases' plates and tunnel, a wing upside down, one
#: without lift, and the sliders' ends.
WINGS = (
    (6.0, 4.0, 12.0, 30.0),
    (5.0, 0.0, 0.0, 45.0),
    (2.0, 0.0, 0.0, 30.0),
    (10.12, 0.0, 12.0, 30.0),
    (8.0, -4.0, 12.0, 30.0),
    (0.0, 0.0, 12.0, 30.0),
    (18.0, 8.0, 18.0, 100.0),
    (-8.0, -8.0, 0.0, 10.0),
)


def _wing_cases(out: dict[str, Any]) -> None:
    e = thin_wing
    names = ("AIR_KG_M3", "CHORD_M", "ANGLE_DEG", "CAMBER_PCT", "THICKNESS_PCT", "SPEED_M_S", "RELEASE", "NEAR")
    names += ("SAMPLE", "STEP", "MOST_SAMPLES", "SIDES", "STALL_DEG", "MOST_CL", "MEASURED")
    out["wing"] = {
        "constants": {name: getattr(e, name) for name in names},
        "wings": [
            {
                "wing": asdict(w),
                "figures": asdict(e.figures(w)),
                "outline": e.outline(w)[:: e.SIDES // 8],
                "paths": [[off, e.path(w, off, 1.6)[::15]] for off in (-0.3, -0.01, 0.01, 0.3)],
            }
            for w in (e.Wing(*wing) for wing in WINGS)
        ],
    }


#: The heap that gets no steeper: dry at three heights, wet as a wall, just over it, leaning and
#: nearly dry again; the engine's corners. Grids: the page's still filling, full and counted till
#: they are fitted; one cell, two, a wide one from the last seed; Dhar's worked grain.
SANDPILE_HEAPS = (
    sandpile_slope.Heap(),
    sandpile_slope.Heap(height_m=1.0),
    sandpile_slope.Heap(27.0, 10.0),
    sandpile_slope.Heap(34.0, 0.14, 600.0),
    sandpile_slope.Heap(34.0, 0.15, 600.0),
    sandpile_slope.Heap(33.0, 0.5, 600.0),
    sandpile_slope.Heap(34.0, 100.0, 150.0),
    sandpile_slope.Heap(15.0, 0.02, 5000.0),
    sandpile_slope.Heap(45.0, 100.0, 5000.0),
)
SANDPILE_GRIDS = (
    (30, 1987, (1, 100, 2599, 1, 1000, 3000)),
    (1, 0, (5, 20)),
    (2, 7, (12, 200)),
    (60, 2**32 - 1, (11_000,)),
)


def _sandpile_cases(out: dict[str, Any]) -> None:
    s = sandpile_slope
    names = ("G0", "SAND_KG_M3", "SAND_DEG", "WET_PA", "FULL", "FILL", "ENDLESS_LEVEL", "ENDLESS_TAU", "FIT_SLIDES")
    more = ("FIT_SHARE", "MOST_SIDE", "FLATTEST_DEG", "STEEPEST_DEG", "LOWEST_M", "HIGHEST_M", "MOST_PA")

    def told(grid: Any) -> dict[str, Any]:
        counts = ("state", "sand", "grains", "counted", "topplings", "largest", "level_sum", "still")
        return {
            **{name: getattr(grid, name) for name in counts},
            "cells": "".join(map(str, grid.cells)),
            "bins": list(grid.bins),
            "level": grid.level(),
            "fitted": s.fitted(grid.bins, grid.side),
        }

    def poured(side: int, seed: int, pours: tuple[int, ...]) -> dict[str, Any]:
        grid = s.Grid(side, seed)
        steps = [{"grains": n, "slide": asdict(grid.pour(n)), "after": told(grid)} for n in pours]
        return {"side": side, "seed": seed, "mean": s.mean_topplings(side), "steps": steps}

    example = s.Grid(4, 0, s.EXAMPLE)
    slide = example.drop(4 * s.EXAMPLE_AT[0] + s.EXAMPLE_AT[1])
    out["sandpile"] = {
        "constants": {name: getattr(s, name) for name in (*names, *more)},
        "heaps": [{"heap": asdict(heap), "figures": asdict(s.figures(heap))} for heap in SANDPILE_HEAPS],
        "grids": [poured(*grid) for grid in SANDPILE_GRIDS],
        "example": {"cells": list(s.EXAMPLE), "at": list(s.EXAMPLE_AT), "slide": asdict(slide), "after": told(example)},
    }


#: Sharp and blurred: both cameras, the glass in and out, the widest and the smallest hole, a focus
#: beyond the hyperfocal distance, the person behind at the focus itself and before it, a lens
#: maker's table.
CAMERA_SHOTS = (
    depth_of_field.Shot(),
    depth_of_field.Shot(camera="phone"),
    depth_of_field.Shot(focal_mm=85.0, stop=1),
    depth_of_field.Shot(focal_mm=85.0, stop=6, focus_m=10.0, sharp_mm=0.025),
    depth_of_field.Shot(stop=9, back_m=2.0),
    depth_of_field.Shot(stop=16, focus_m=0.7, back_m=30.0),
    depth_of_field.Shot(focal_mm=28.0, stop=8, focus_m=5.0, back_m=3.0),
    depth_of_field.Shot(glass="out"),
    depth_of_field.Shot(glass="out", stop=15, back_m=100.0),
    depth_of_field.Shot(camera="phone", glass="out", stop=11, focal_mm=28.0),
)


def _camera_cases(out: dict[str, Any]) -> None:
    f = depth_of_field
    names = ("WAVE_MM", "AIRY", "SMALLER", "GLASS", "FRONT_M", "FACE_M", "LAMPS_M", "FIRST_S", "STOPS", "FRAME_MM")
    out["camera"] = {
        "constants": {name: getattr(f, name) for name in names},
        "shots": [
            {"shot": asdict(s), "figures": asdict(f.figures(s)), "at_7_m": [f.airy_mm(s), f.blur_mm(s, 7.0)]}
            for s in CAMERA_SHOTS
        ],
    }


#: The eclipses: the page's new moon, the check cases', the saros, the century's ends, the grazing ones, other tilts.
ECLIPSE_SETUPS = ((334, 5.145), (335, 5.145), (341, 5.145), (329, 5.145), (564, 5.145), (359, 5.145))
ECLIPSE_SETUPS += ((13, 5.145), (1249, 5.145), (1033, 5.145), (1222, 5.145), (334, 0.0), (400, 2.0), (700, 6.0))


def _eclipse_cases(out: dict[str, Any]) -> None:
    """The shadow at every ninth new moon, every eclipse of it by kind, and the page's figures."""
    e = eclipse_seasons
    names = ("TILT_DEG", "MOST_TILT_DEG", "FIRST_MOON", "LAST_MOON", "START_MOON", "MOONS_A_CENTURY", "SYNODIC_D")
    names += ("NODE_STEP_DEG", "ANOMALY_STEP_DEG", "EARTH_RADIUS_KM", "PENUMBRA_OVER", "CENTRAL", "TOUCH", "NARROWS")
    names += ("SAROS_MOONS", "MOON_KM", "MOON_NEAR_KM", "MOON_FAR_KM", "AU_KM", "SUN_RADIUS_KM", "MOON_RADIUS_KM")
    names += ("KINDS", "BIN", "SIDE_BINS")
    out["eclipse"] = {
        "constants": {name: getattr(e, name) for name in names},
        "passings": [asdict(e.passing(k)) for k in range(e.FIRST_MOON, e.LAST_MOON + 1, 9)],
        "eclipses": [[p.moon, p.kind] for p in e.century() if p.kind is not None],
        "setups": [{"setup": asdict(s), "figures": asdict(e.figures(s))} for s in (e.Setup(*x) for x in ECLIPSE_SETUPS)],
        "bars": [[tilt, e.bars(tilt)] for tilt in (0.0, 1.0, 5.145, 6.0)],
    }


def only(exhibit: str) -> str:
    """The file as it stands with one exhibit's part worked out anew: seconds
    against the five minutes of the whole, which several builders queued for. The
    exhibit's cases are ``_<exhibit>_cases(out)``; the whole run still decides the
    order, and the test compares the content."""
    part: dict[str, Any] = {"constants": {}}
    globals()[f"_{exhibit}_cases"](part)
    whole = json.loads(TARGET.read_text(encoding="utf-8"))
    whole["constants"].update(part.pop("constants"))
    whole.update(part)
    return json.dumps(whole, indent=1, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(only(sys.argv[2]) if sys.argv[1:2] == ["--only"] else serialised(), encoding="utf-8")
    sys.stdout.write(f"wrote {TARGET}\n")
