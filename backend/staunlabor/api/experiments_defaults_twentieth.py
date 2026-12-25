"""The twentieth series' entries of ``/experiments/defaults``.

A file of its own, as the nineteenth's, because the others are near the size limit of
600 code lines: the same catalogue, one entry per exhibit, built once at import, merged
into ``DEFAULTS`` in ``experiments_defaults``. A new exhibit adds its entry here, not there.
"""

from __future__ import annotations

# The twentieth series' modules: `from staunlabor.domain.experiments import <module>`, a line each.

from dataclasses import asdict

from staunlabor.domain.experiments import aperture_synthesis
from staunlabor.domain.experiments import beta_spectrum
from staunlabor.domain.experiments import cavitation_shrimp
from staunlabor.domain.experiments import chimney_draught
from staunlabor.domain.experiments import chocolate_crystals
from staunlabor.domain.experiments import climbing_fall
from staunlabor.domain.experiments import cochlea_map
from staunlabor.domain.experiments import colour_vision_types
from staunlabor.domain.experiments import compton_scattering
from staunlabor.domain.experiments import counter_current
from staunlabor.domain.experiments import aurora_colours
from staunlabor.domain.experiments import autostereogram
from staunlabor.domain.experiments import bistable_cube
from staunlabor.domain.experiments import crown_density
from staunlabor.domain.experiments import booming_dune
from staunlabor.domain.experiments import bose_einstein_gas
from staunlabor.domain.experiments import bridge_flutter
from staunlabor.domain.experiments import car_suspension
from staunlabor.domain.experiments import boat_lift
from staunlabor.domain.experiments import cue_ball
from staunlabor.domain.experiments import curling_stone
from staunlabor.domain.experiments import curved_kick
from staunlabor.domain.experiments import dark_adaptation
from staunlabor.domain.experiments import debris_cascade
from staunlabor.domain.experiments import defibrillator
from staunlabor.domain.experiments import dew_point
from staunlabor.domain.experiments import edit_distance
from staunlabor.domain.experiments import eutectic_alloy
from staunlabor.domain.experiments import evaporative_cooler
from staunlabor.domain.experiments import falling_chimney
from staunlabor.domain.experiments import flash_lag
from staunlabor.domain.experiments import flicker_fusion
from staunlabor.domain.experiments import flying_disc
from staunlabor.domain.experiments import foehn_wind
from staunlabor.domain.experiments import formation_flight
from staunlabor.domain.experiments import freezing_lake
from staunlabor.domain.experiments import frequency_modulation
from staunlabor.domain.experiments import gamblers_ruin
from staunlabor.domain.experiments import geostationary_orbit
from staunlabor.domain.experiments import glue_contact
from staunlabor.domain.experiments import grain_silo
from staunlabor.domain.experiments import gravity_pendulum
from staunlabor.domain.experiments import hair_bonds
from staunlabor.domain.experiments import hose_recoil
from staunlabor.domain.experiments import hot_air_balloon
from staunlabor.domain.experiments import ion_exchange
from staunlabor.domain.experiments import ion_thruster
from staunlabor.domain.experiments import jump_force
from staunlabor.domain.experiments import knot_friction
from staunlabor.domain.experiments import leaning_ladder
from staunlabor.domain.experiments import leaning_tower
from staunlabor.domain.experiments import lunar_eclipse_colour
from staunlabor.domain.experiments import mach_bands
from staunlabor.domain.experiments import magnetic_domains
from staunlabor.domain.experiments import maple_seed
from staunlabor.domain.experiments import masonry_dome
from staunlabor.domain.experiments import memory_span
from staunlabor.domain.experiments import missing_fundamental
from staunlabor.domain.experiments import natural_reactor
from staunlabor.domain.experiments import oblique_collision
from staunlabor.domain.experiments import ocean_acidity
from staunlabor.domain.experiments import pelton_wheel
from staunlabor.domain.experiments import penguin_huddle
from staunlabor.domain.experiments import popping_corn
from staunlabor.domain.experiments import positive_test
from staunlabor.domain.experiments import powered_descent
from staunlabor.domain.experiments import pressure_cooking
from staunlabor.domain.experiments import quantum_random
from staunlabor.domain.experiments import reaction_wheel
from staunlabor.domain.experiments import record_groove
from staunlabor.domain.experiments import reentry_heating
from staunlabor.domain.experiments import rising_from_chair
from staunlabor.domain.experiments import rolling_race
from staunlabor.domain.experiments import residual_current
from staunlabor.domain.experiments import rubber_crosslinks
from staunlabor.domain.experiments import sand_dunes
from staunlabor.domain.experiments import seismograph
from staunlabor.domain.experiments import ship_gyro
from staunlabor.domain.experiments import silver_photography
from staunlabor.domain.experiments import sloshing_cup
from staunlabor.domain.experiments import smoke_detector
from staunlabor.domain.experiments import sound_refraction
from staunlabor.domain.experiments import space_elevator
from staunlabor.domain.experiments import speaker_array
from staunlabor.domain.experiments import steel_hardening
from staunlabor.domain.experiments import stone_skipping
from staunlabor.domain.experiments import stretched_octave
from staunlabor.domain.experiments import sun_analemma
from staunlabor.domain.experiments import swelling_gel
from staunlabor.domain.experiments import tone_holes
from staunlabor.domain.experiments import tower_crane
from staunlabor.domain.experiments import tree_in_wind
from staunlabor.domain.experiments import trusted_start
from staunlabor.domain.experiments import two_ear_unmasking
from staunlabor.domain.experiments import walk_in_boat
from staunlabor.domain.experiments import wall_insulation
from staunlabor.domain.experiments import whip_crack
from staunlabor.domain.experiments import white_dwarf
from staunlabor.domain.experiments import xray_tube
from staunlabor.domain.experiments import yield_stress
from staunlabor.domain.schemas.experiments import AnalemmaIn
from staunlabor.domain.schemas.experiments import AuroraIn
from staunlabor.domain.schemas.experiments import BalloonIn
from staunlabor.domain.schemas.experiments import BayestestIn
from staunlabor.domain.schemas.experiments import BetadecayIn
from staunlabor.domain.schemas.experiments import BoatliftIn
from staunlabor.domain.schemas.experiments import BoatwalkIn
from staunlabor.domain.schemas.experiments import ChimneydraftIn
from staunlabor.domain.schemas.experiments import ChimneyfallIn
from staunlabor.domain.schemas.experiments import ChocolateIn
from staunlabor.domain.schemas.experiments import ClaycoolerIn
from staunlabor.domain.schemas.experiments import ClimbingropeIn
from staunlabor.domain.schemas.experiments import CochleaIn
from staunlabor.domain.schemas.experiments import CoffeespillIn
from staunlabor.domain.schemas.experiments import CocktailIn
from staunlabor.domain.schemas.experiments import ColourblindIn
from staunlabor.domain.schemas.experiments import ComptonIn
from staunlabor.domain.schemas.experiments import CondensateIn
from staunlabor.domain.schemas.experiments import CountercurrentIn
from staunlabor.domain.schemas.experiments import CraneIn
from staunlabor.domain.schemas.experiments import CrownIn
from staunlabor.domain.schemas.experiments import CueballIn
from staunlabor.domain.schemas.experiments import DarkadaptIn
from staunlabor.domain.schemas.experiments import DarkroomIn
from staunlabor.domain.schemas.experiments import DefibIn
from staunlabor.domain.schemas.experiments import DiaperIn
from staunlabor.domain.schemas.experiments import DomainsIn
from staunlabor.domain.schemas.experiments import DomeIn
from staunlabor.domain.schemas.experiments import DunesIn
from staunlabor.domain.schemas.experiments import EditdistanceIn
from staunlabor.domain.schemas.experiments import FirehoseIn
from staunlabor.domain.schemas.experiments import FlickerIn
from staunlabor.domain.schemas.experiments import FluteholesIn
from staunlabor.domain.schemas.experiments import FlutterIn
from staunlabor.domain.schemas.experiments import FreekickIn
from staunlabor.domain.schemas.experiments import CurlingIn
from staunlabor.domain.schemas.experiments import ForceplateIn
from staunlabor.domain.schemas.experiments import FlashlagIn
from staunlabor.domain.schemas.experiments import FmradioIn
from staunlabor.domain.schemas.experiments import FoehnIn
from staunlabor.domain.schemas.experiments import FogmirrorIn
from staunlabor.domain.schemas.experiments import FrisbeeIn
from staunlabor.domain.schemas.experiments import GeostationIn
from staunlabor.domain.schemas.experiments import GravitypendulumIn
from staunlabor.domain.schemas.experiments import HaircurlIn
from staunlabor.domain.schemas.experiments import HeatshieldIn
from staunlabor.domain.schemas.experiments import IondriveIn
from staunlabor.domain.schemas.experiments import KetchupIn
from staunlabor.domain.schemas.experiments import KnotsIn
from staunlabor.domain.schemas.experiments import LadderIn
from staunlabor.domain.schemas.experiments import LakefreezeIn
from staunlabor.domain.schemas.experiments import MachbandsIn
from staunlabor.domain.schemas.experiments import MagiceyeIn
from staunlabor.domain.schemas.experiments import MapleseedIn
from staunlabor.domain.schemas.experiments import MissingtoneIn
from staunlabor.domain.schemas.experiments import MoonlandingIn
from staunlabor.domain.schemas.experiments import NeckercubeIn
from staunlabor.domain.schemas.experiments import NightsoundIn
from staunlabor.domain.schemas.experiments import OceanacidIn
from staunlabor.domain.schemas.experiments import OkloIn
from staunlabor.domain.schemas.experiments import PagerankIn
from staunlabor.domain.schemas.experiments import PeltonIn
from staunlabor.domain.schemas.experiments import PenguinsIn
from staunlabor.domain.schemas.experiments import PianostretchIn
from staunlabor.domain.schemas.experiments import PisaIn
from staunlabor.domain.schemas.experiments import PistolshrimpIn
from staunlabor.domain.schemas.experiments import PopcornIn
from staunlabor.domain.schemas.experiments import PressurecookerIn
from staunlabor.domain.schemas.experiments import QuantumdiceIn
from staunlabor.domain.schemas.experiments import RadiodishIn
from staunlabor.domain.schemas.experiments import RcdIn
from staunlabor.domain.schemas.experiments import ReactionwheelIn
from staunlabor.domain.schemas.experiments import RedmoonIn
from staunlabor.domain.schemas.experiments import RightangleIn
from staunlabor.domain.schemas.experiments import RuinIn
from staunlabor.domain.schemas.experiments import SeismometerIn
from staunlabor.domain.schemas.experiments import SevendigitsIn
from staunlabor.domain.schemas.experiments import ShipgyroIn
from staunlabor.domain.schemas.experiments import ShockabsorberIn
from staunlabor.domain.schemas.experiments import SiloIn
from staunlabor.domain.schemas.experiments import SingingsandIn
from staunlabor.domain.schemas.experiments import SmokealarmIn
from staunlabor.domain.schemas.experiments import SolderIn
from staunlabor.domain.schemas.experiments import SoftenerIn
from staunlabor.domain.schemas.experiments import SoundbeamIn
from staunlabor.domain.schemas.experiments import SoupraceIn
from staunlabor.domain.schemas.experiments import SpaceelevatorIn
from staunlabor.domain.schemas.experiments import SpacejunkIn
from staunlabor.domain.schemas.experiments import StandupIn
from staunlabor.domain.schemas.experiments import SteelIn
from staunlabor.domain.schemas.experiments import StoneskipIn
from staunlabor.domain.schemas.experiments import SuperglueIn
from staunlabor.domain.schemas.experiments import ThermalbridgeIn
from staunlabor.domain.schemas.experiments import TreewindIn
from staunlabor.domain.schemas.experiments import VformationIn
from staunlabor.domain.schemas.experiments import VinylIn
from staunlabor.domain.schemas.experiments import VulcaniseIn
from staunlabor.domain.schemas.experiments import WhipcrackIn
from staunlabor.domain.schemas.experiments import WhitedwarfIn
from staunlabor.domain.schemas.experiments import XraytubeIn

TWENTIETH_DEFAULTS: dict[str, object] = {
    # The twentieth series.
    "spacejunk": SpacejunkIn.model_validate(asdict(debris_cascade.Shell())),
    "reactionwheel": ReactionwheelIn.model_validate(asdict(reaction_wheel.Setup())),
    "cueball": CueballIn.model_validate(asdict(cue_ball.Shot())),
    "stoneskip": StoneskipIn.model_validate(asdict(stone_skipping.Throw())),
    "freekick": FreekickIn.model_validate(asdict(curved_kick.Kick())),
    "curling": CurlingIn.model_validate(asdict(curling_stone.Setup())),
    "chimneyfall": ChimneyfallIn.model_validate(asdict(falling_chimney.Chimney())),
    "shipgyro": ShipgyroIn.model_validate(asdict(ship_gyro.Sea())),
    "souprace": SoupraceIn.model_validate(asdict(rolling_race.Setup())),
    "mapleseed": MapleseedIn.model_validate(asdict(maple_seed.Seed())),
    "frisbee": FrisbeeIn.model_validate(asdict(flying_disc.Throw())),
    "flashlag": FlashlagIn.model_validate(asdict(flash_lag.Pass())),
    "magiceye": MagiceyeIn.model_validate(asdict(autostereogram.Setup())),
    "missingtone": MissingtoneIn.model_validate(asdict(missing_fundamental.Tone())),
    "soundbeam": SoundbeamIn.model_validate(asdict(speaker_array.Setup())),
    "sevendigits": SevendigitsIn.model_validate(asdict(memory_span.Setup())),
    "darkadapt": DarkadaptIn.model_validate(asdict(dark_adaptation.Night())),
    "darkroom": DarkroomIn.model_validate(asdict(silver_photography.Film())),
    "colourblind": ColourblindIn.model_validate(asdict(colour_vision_types.Setup())),
    "neckercube": NeckercubeIn.model_validate(asdict(bistable_cube.Rivalry())),
    "cocktail": CocktailIn.model_validate(asdict(two_ear_unmasking.Party())),
    "flicker": FlickerIn.model_validate(asdict(flicker_fusion.Lamp())),
    "boatlift": BoatliftIn.model_validate(asdict(boat_lift.Lift())),
    "boatwalk": BoatwalkIn.model_validate(asdict(walk_in_boat.Setup())),
    "geostation": GeostationIn.model_validate(asdict(geostationary_orbit.Setup())),
    "crane": CraneIn.model_validate(asdict(tower_crane.Crane())),
    "treewind": TreewindIn.model_validate(asdict(tree_in_wind.Tree())),
    "singingsand": SingingsandIn.model_validate(asdict(booming_dune.Dune())),
    "dunes": DunesIn.model_validate(asdict(sand_dunes.Chase())),
    "ladder": LadderIn.model_validate(asdict(leaning_ladder.Setup())),
    "standup": StandupIn.model_validate(asdict(rising_from_chair.Setup())),
    "machbands": MachbandsIn.model_validate(asdict(mach_bands.Picture())),
    "balloon": BalloonIn.model_validate(asdict(hot_air_balloon.Balloon())),
    "crown": CrownIn.model_validate(asdict(crown_density.Crown())),
    "dome": DomeIn.model_validate(asdict(masonry_dome.Dome())),
    "fluteholes": FluteholesIn.model_validate(asdict(tone_holes.Flute())),
    "pistolshrimp": PistolshrimpIn.model_validate(asdict(cavitation_shrimp.Snap())),
    "silo": SiloIn.model_validate(asdict(grain_silo.Silo())),
    "nightsound": NightsoundIn.model_validate(asdict(sound_refraction.Setup())),
    "cochlea": CochleaIn.model_validate(asdict(cochlea_map.Setting())),
    "vinyl": VinylIn.model_validate(asdict(record_groove.Tone())),
    "analemma": AnalemmaIn.model_validate(asdict(sun_analemma.Setup())),
    "pisa": PisaIn.model_validate(asdict(leaning_tower.Tower())),
    "moonlanding": MoonlandingIn.model_validate(
        {**asdict(powered_descent.Lander()), "ignition_m": powered_descent.START_IGNITION_M}
    ),
    "whipcrack": WhipcrackIn.model_validate(asdict(whip_crack.Whip())),
    "whitedwarf": WhitedwarfIn.model_validate(asdict(white_dwarf.Dwarf())),
    "heatshield": HeatshieldIn.model_validate(asdict(reentry_heating.Body())),
    "pianostretch": PianostretchIn.model_validate(asdict(stretched_octave.Octave())),
    "spaceelevator": SpaceelevatorIn.model_validate(asdict(space_elevator.Rope())),
    "redmoon": RedmoonIn.model_validate(asdict(lunar_eclipse_colour.Eclipse())),
    "superglue": SuperglueIn.model_validate(asdict(glue_contact.Joint())),
    "smokealarm": SmokealarmIn.model_validate(asdict(smoke_detector.Smoke())),
    "haircurl": HaircurlIn.model_validate(asdict(hair_bonds.Curl())),
    "iondrive": IondriveIn.model_validate(asdict(ion_thruster.Craft())),
    "softener": SoftenerIn.model_validate(asdict(ion_exchange.Softener())),
    "radiodish": RadiodishIn.model_validate(asdict(aperture_synthesis.Watch())),
    "solder": SolderIn.model_validate(asdict(eutectic_alloy.Alloy())),
    "aurora": AuroraIn.model_validate(asdict(aurora_colours.Sky())),
    "diaper": DiaperIn.model_validate(asdict(swelling_gel.Glass())),
    "oceanacid": OceanacidIn.model_validate(asdict(ocean_acidity.Sea())),
    "firehose": FirehoseIn.model_validate(asdict(hose_recoil.Nozzle())),
    "ketchup": KetchupIn.model_validate(asdict(yield_stress.Tube())),
    "steel": SteelIn.model_validate(asdict(steel_hardening.Blade())),
    "vulcanise": VulcaniseIn.model_validate(asdict(rubber_crosslinks.Rubber())),
    "forceplate": ForceplateIn.model_validate(asdict(jump_force.Setup())),
    "chocolate": ChocolateIn.model_validate(asdict(chocolate_crystals.Recipe())),
    "rightangle": RightangleIn.model_validate(asdict(oblique_collision.Hit())),
    "compton": ComptonIn.model_validate(asdict(compton_scattering.Bounce())),
    "popcorn": PopcornIn.model_validate(asdict(popping_corn.Kernel())),
    "pelton": PeltonIn.model_validate(asdict(pelton_wheel.Wheel())),
    "thermalbridge": ThermalbridgeIn.model_validate(asdict(wall_insulation.Wall())),
    "climbingrope": ClimbingropeIn.model_validate(asdict(climbing_fall.Setup())),
    "claycooler": ClaycoolerIn.model_validate(asdict(evaporative_cooler.Setup())),
    "pressurecooker": PressurecookerIn.model_validate(asdict(pressure_cooking.Cooker())),
    "penguins": PenguinsIn.model_validate(asdict(penguin_huddle.Setup())),
    "lakefreeze": LakefreezeIn.model_validate(asdict(freezing_lake.Lake())),
    "chimneydraft": ChimneydraftIn.model_validate(asdict(chimney_draught.Chimney())),
    "condensate": CondensateIn.model_validate(asdict(bose_einstein_gas.Gas())),
    "fogmirror": FogmirrorIn.model_validate(asdict(dew_point.Setup())),
    "xraytube": XraytubeIn.model_validate(asdict(xray_tube.Setup())),
    "flutter": FlutterIn.model_validate(asdict(bridge_flutter.Deck())),
    "oklo": OkloIn.model_validate(asdict(natural_reactor.Seam())),
    "betadecay": BetadecayIn.model_validate(asdict(beta_spectrum.Decay())),
    "quantumdice": QuantumdiceIn.model_validate(asdict(quantum_random.Setup())),
    "domains": DomainsIn.model_validate(asdict(magnetic_domains.Nail())),
    "gravitypendulum": GravitypendulumIn.model_validate(asdict(gravity_pendulum.Trip())),
    "seismometer": SeismometerIn.model_validate(asdict(seismograph.Setup())),
    "coffeespill": CoffeespillIn.model_validate(asdict(sloshing_cup.Walk())),
    "fmradio": FmradioIn.model_validate(asdict(frequency_modulation.Broadcast())),
    "shockabsorber": ShockabsorberIn.model_validate(asdict(car_suspension.Ride())),
    "pagerank": PagerankIn.model_validate(asdict(trusted_start.Web())),
    "rcd": RcdIn.model_validate(asdict(residual_current.Circuit())),
    "defib": DefibIn.model_validate(asdict(defibrillator.Jolt())),
    "vformation": VformationIn.model_validate(asdict(formation_flight.Flock())),
    "editdistance": EditdistanceIn.model_validate(asdict(edit_distance.Setup())),
    "bayestest": BayestestIn.model_validate(asdict(positive_test.Setup())),
    "countercurrent": CountercurrentIn.model_validate(asdict(counter_current.Leg())),
    "foehn": FoehnIn.model_validate(asdict(foehn_wind.Crossing())),
    "ruin": RuinIn.model_validate(asdict(gamblers_ruin.Table())),
    "knots": KnotsIn.model_validate(asdict(knot_friction.Setup())),
}
