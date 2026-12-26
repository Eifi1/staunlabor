"""The twenty-third series' second hundred's entries of ``/experiments/defaults``.

A file of its own, as the ones before, because the others are near the size limit of
600 code lines: the same catalogue, one entry per exhibit, built once at import, merged
into ``DEFAULTS`` in ``experiments_defaults``. A new exhibit adds its entry here, not there.
"""

from __future__ import annotations

from dataclasses import asdict

# The twenty-third series' second hundred's modules: `from staunlabor.domain.experiments import <module>`, a line each.
from staunlabor.domain.experiments import adiabatic_pump
from staunlabor.domain.experiments import anchoring
from staunlabor.domain.experiments import angle_trisection
from staunlabor.domain.experiments import antireflection
from staunlabor.domain.experiments import ball_bearing
from staunlabor.domain.experiments import ball_cone_cylinder
from staunlabor.domain.experiments import band_gap
from staunlabor.domain.experiments import banked_curve
from staunlabor.domain.experiments import binary_magic
from staunlabor.domain.experiments import bolt_preload
from staunlabor.domain.experiments import bread_crust
from staunlabor.domain.experiments import cable_reel
from staunlabor.domain.experiments import capillary_rise
from staunlabor.domain.experiments import chest_tipping
from staunlabor.domain.experiments import convolution_filter
from staunlabor.domain.experiments import diode_bridge
from staunlabor.domain.experiments import critical_damping
from staunlabor.domain.experiments import direct_imaging
from staunlabor.domain.experiments import discus_flight
from staunlabor.domain.experiments import dust_cyclone
from staunlabor.domain.experiments import energy_density
from staunlabor.domain.experiments import eruption_column
from staunlabor.domain.experiments import eardrum_pressure
from staunlabor.domain.experiments import door_viewer
from staunlabor.domain.experiments import egg_foam
from staunlabor.domain.experiments import escalator_flow
from staunlabor.domain.experiments import euler_polyhedron
from staunlabor.domain.experiments import firework_shell
from staunlabor.domain.experiments import flettner_rotor
from staunlabor.domain.experiments import floating_block
from staunlabor.domain.experiments import flytrap_count
from staunlabor.domain.experiments import friendship_paradox
from staunlabor.domain.experiments import gamma_spectrum
from staunlabor.domain.experiments import gauss_rifle
from staunlabor.domain.experiments import geothermal_gradient
from staunlabor.domain.experiments import glory_brocken
from staunlabor.domain.experiments import gluten_dough
from staunlabor.domain.experiments import gravitropism
from staunlabor.domain.experiments import group_velocity
from staunlabor.domain.experiments import hammer_nail
from staunlabor.domain.experiments import hash_chain
from staunlabor.domain.experiments import head_on_crash
from staunlabor.domain.experiments import herd_immunity
from staunlabor.domain.experiments import hibernation
from staunlabor.domain.experiments import hitch_friction
from staunlabor.domain.experiments import horse_and_cart
from staunlabor.domain.experiments import hyperfine_21cm
from staunlabor.domain.experiments import ice_halo
from staunlabor.domain.experiments import inertial_scale
from staunlabor.domain.experiments import insulin_loop
from staunlabor.domain.experiments import interleaved_books
from staunlabor.domain.experiments import interleaved_songs
from staunlabor.domain.experiments import isotope_generator
from staunlabor.domain.experiments import kidney_filter
from staunlabor.domain.experiments import kite_equilibrium
from staunlabor.domain.experiments import koch_snowflake
from staunlabor.domain.experiments import lactic_ferment
from staunlabor.domain.experiments import long_jump_angle
from staunlabor.domain.experiments import lookback_time
from staunlabor.domain.experiments import lorenz_attractor
from staunlabor.domain.experiments import lotus_leaf
from staunlabor.domain.experiments import luminous_efficacy
from staunlabor.domain.experiments import mandelbrot_set
from staunlabor.domain.experiments import mass_law
from staunlabor.domain.experiments import metal_detector
from staunlabor.domain.experiments import middle_ear
from staunlabor.domain.experiments import moon_brightness
from staunlabor.domain.experiments import pair_spin
from staunlabor.domain.experiments import penney_game
from staunlabor.domain.experiments import picket_echo
from staunlabor.domain.experiments import pid_control
from staunlabor.domain.experiments import pinhole_camera
from staunlabor.domain.experiments import pitch_time
from staunlabor.domain.experiments import plateau_rayleigh
from staunlabor.domain.experiments import plumb_line_mountain
from staunlabor.domain.experiments import poll_margin
from staunlabor.domain.experiments import resonant_coupling
from staunlabor.domain.experiments import return_period
from staunlabor.domain.experiments import river_sorting
from staunlabor.domain.experiments import robot_kinematics
from staunlabor.domain.experiments import saturn_rings
from staunlabor.domain.experiments import screw_thread
from staunlabor.domain.experiments import serial_position
from staunlabor.domain.experiments import small_samples
from staunlabor.domain.experiments import sound_absorption_air
from staunlabor.domain.experiments import spray_cooling
from staunlabor.domain.experiments import stair_climb
from staunlabor.domain.experiments import star_colour
from staunlabor.domain.experiments import static_cling
from staunlabor.domain.experiments import static_shock
from staunlabor.domain.experiments import steam_heat
from staunlabor.domain.experiments import stick_slip
from staunlabor.domain.experiments import stove_radiation
from staunlabor.domain.experiments import task_switching
from staunlabor.domain.experiments import terminal_fall
from staunlabor.domain.experiments import thaw_depth
from staunlabor.domain.experiments import thermochromic
from staunlabor.domain.experiments import uranium_pellet
from staunlabor.domain.experiments import urban_heat
from staunlabor.domain.experiments import word_vectors
from staunlabor.domain.schemas.experiments import ArchimedesIn
from staunlabor.domain.schemas.experiments import AshcloudIn
from staunlabor.domain.schemas.experiments import AtommilkIn
from staunlabor.domain.schemas.experiments import AutopilotIn
from staunlabor.domain.schemas.experiments import BallbearingIn
from staunlabor.domain.schemas.experiments import BandgapIn
from staunlabor.domain.schemas.experiments import BankedcurveIn
from staunlabor.domain.schemas.experiments import BatterycarIn
from staunlabor.domain.schemas.experiments import BicyclepumpIn
from staunlabor.domain.schemas.experiments import BinarycardsIn
from staunlabor.domain.schemas.experiments import BlockchainIn
from staunlabor.domain.schemas.experiments import BoltstretchIn
from staunlabor.domain.schemas.experiments import BonfireIn
from staunlabor.domain.schemas.experiments import ButterflyeffectIn
from staunlabor.domain.schemas.experiments import CablereelIn
from staunlabor.domain.schemas.experiments import ClingballoonIn
from staunlabor.domain.schemas.experiments import CreakingdoorIn
from staunlabor.domain.schemas.experiments import CrustIn
from staunlabor.domain.schemas.experiments import DeathspiralIn
from staunlabor.domain.schemas.experiments import DiscusthrowIn
from staunlabor.domain.schemas.experiments import DistantthunderIn
from staunlabor.domain.schemas.experiments import DoorhandleIn
from staunlabor.domain.schemas.experiments import DoughIn
from staunlabor.domain.schemas.experiments import DrawersIn
from staunlabor.domain.schemas.experiments import DoorcloserIn
from staunlabor.domain.schemas.experiments import DoorviewerIn
from staunlabor.domain.schemas.experiments import DustcycloneIn
from staunlabor.domain.schemas.experiments import EarbonesIn
from staunlabor.domain.schemas.experiments import EarpopIn
from staunlabor.domain.schemas.experiments import EdgedetectIn
from staunlabor.domain.schemas.experiments import EggwhiteIn
from staunlabor.domain.schemas.experiments import EscalatorIn
from staunlabor.domain.schemas.experiments import EulersolidIn
from staunlabor.domain.schemas.experiments import FireworksIn
from staunlabor.domain.schemas.experiments import FirstnumberIn
from staunlabor.domain.schemas.experiments import FlettnerIn
from staunlabor.domain.schemas.experiments import FlytrapIn
from staunlabor.domain.schemas.experiments import FriendsfriendsIn
from staunlabor.domain.schemas.experiments import GammaspecIn
from staunlabor.domain.schemas.experiments import GaussgunIn
from staunlabor.domain.schemas.experiments import GloryIn
from staunlabor.domain.schemas.experiments import GroupwaveIn
from staunlabor.domain.schemas.experiments import HalfmoonIn
from staunlabor.domain.schemas.experiments import HaloIn
from staunlabor.domain.schemas.experiments import HammernailIn
from staunlabor.domain.schemas.experiments import HeadonIn
from staunlabor.domain.schemas.experiments import HeavywallIn
from staunlabor.domain.schemas.experiments import HerdimmunityIn
from staunlabor.domain.schemas.experiments import HibernateIn
from staunlabor.domain.schemas.experiments import HiddenplanetIn
from staunlabor.domain.schemas.experiments import HorsecartIn
from staunlabor.domain.schemas.experiments import HundredfloodIn
from staunlabor.domain.schemas.experiments import HydrogenlineIn
from staunlabor.domain.schemas.experiments import KidneyIn
from staunlabor.domain.schemas.experiments import KiteflyIn
from staunlabor.domain.schemas.experiments import KnotholdIn
from staunlabor.domain.schemas.experiments import KochislandIn
from staunlabor.domain.schemas.experiments import LongjumpIn
from staunlabor.domain.schemas.experiments import LookbackIn
from staunlabor.domain.schemas.experiments import LotusIn
from staunlabor.domain.schemas.experiments import LumensIn
from staunlabor.domain.schemas.experiments import MagicmugIn
from staunlabor.domain.schemas.experiments import MandelbrotIn
from staunlabor.domain.schemas.experiments import MetaldetectorIn
from staunlabor.domain.schemas.experiments import MousefallIn
from staunlabor.domain.schemas.experiments import NoglareIn
from staunlabor.domain.schemas.experiments import PapertowelIn
from staunlabor.domain.schemas.experiments import PermafrostIn
from staunlabor.domain.schemas.experiments import PinholeIn
from staunlabor.domain.schemas.experiments import RectifierIn
from staunlabor.domain.schemas.experiments import PhonebooksIn
from staunlabor.domain.schemas.experiments import PicketfenceIn
from staunlabor.domain.schemas.experiments import PlumblineIn
from staunlabor.domain.schemas.experiments import PollingIn
from staunlabor.domain.schemas.experiments import RiverstonesIn
from staunlabor.domain.schemas.experiments import RobotarmIn
from staunlabor.domain.schemas.experiments import RulercompassIn
from staunlabor.domain.schemas.experiments import SaturnringsIn
from staunlabor.domain.schemas.experiments import SauerkrautIn
from staunlabor.domain.schemas.experiments import ScrewthreadIn
from staunlabor.domain.schemas.experiments import SmallvillagesIn
from staunlabor.domain.schemas.experiments import SpeedyvoiceIn
from staunlabor.domain.schemas.experiments import SplittuneIn
from staunlabor.domain.schemas.experiments import SpraycanIn
from staunlabor.domain.schemas.experiments import StairclimbIn
from staunlabor.domain.schemas.experiments import StarcolourIn
from staunlabor.domain.schemas.experiments import SteamburnIn
from staunlabor.domain.schemas.experiments import SugarcurveIn
from staunlabor.domain.schemas.experiments import TapbeadsIn
from staunlabor.domain.schemas.experiments import ThreeflipsIn
from staunlabor.domain.schemas.experiments import TurnediceIn
from staunlabor.domain.schemas.experiments import TwotasksIn
from staunlabor.domain.schemas.experiments import UpwardstemIn
from staunlabor.domain.schemas.experiments import UraniumpelletIn
from staunlabor.domain.schemas.experiments import WarmrockIn
from staunlabor.domain.schemas.experiments import WarmcityIn
from staunlabor.domain.schemas.experiments import WeighinorbitIn
from staunlabor.domain.schemas.experiments import WirelesschargeIn
from staunlabor.domain.schemas.experiments import WordlistIn
from staunlabor.domain.schemas.experiments import WordvectorsIn

TWENTYTHIRD_B_DEFAULTS: dict[str, object] = {
    # The twenty-third series.
    "bandgap": BandgapIn.model_validate(asdict(band_gap.Setup())),
    "drawers": DrawersIn.model_validate(asdict(chest_tipping.Setup())),
    "screwthread": ScrewthreadIn.model_validate(asdict(screw_thread.Setup())),
    "boltstretch": BoltstretchIn.model_validate(asdict(bolt_preload.Setup())),
    "stairclimb": StairclimbIn.model_validate(asdict(stair_climb.Setup())),
    "steamburn": SteamburnIn.model_validate(asdict(steam_heat.Setup())),
    "halo": HaloIn.model_validate(asdict(ice_halo.Setup())),
    "glory": GloryIn.model_validate(asdict(glory_brocken.Setup())),
    "heavywall": HeavywallIn.model_validate(asdict(mass_law.Setup())),
    "warmrock": WarmrockIn.model_validate(asdict(geothermal_gradient.Setup())),
    "hibernate": HibernateIn.model_validate(asdict(hibernation.Den())),
    "rectifier": RectifierIn.model_validate(asdict(diode_bridge.Supply())),
    "permafrost": PermafrostIn.model_validate(asdict(thaw_depth.Setup())),
    "knothold": KnotholdIn.model_validate(asdict(hitch_friction.Setup())),
    "clingballoon": ClingballoonIn.model_validate(asdict(static_cling.Balloon())),
    "weighinorbit": WeighinorbitIn.model_validate(asdict(inertial_scale.Setup())),
    "gaussgun": GaussgunIn.model_validate(asdict(gauss_rifle.Setup())),
    "headon": HeadonIn.model_validate(asdict(head_on_crash.Setup())),
    "flettner": FlettnerIn.model_validate(asdict(flettner_rotor.Trip())),
    "smallvillages": SmallvillagesIn.model_validate(asdict(small_samples.Setup())),
    "friendsfriends": FriendsfriendsIn.model_validate(asdict(friendship_paradox.Setup())),
    "spraycan": SpraycanIn.model_validate(asdict(spray_cooling.Can())),
    "magicmug": MagicmugIn.model_validate(asdict(thermochromic.Mug())),
    "earpop": EarpopIn.model_validate(asdict(eardrum_pressure.Ride())),
    "splittune": SplittuneIn.model_validate(asdict(interleaved_songs.Setup())),
    "metaldetector": MetaldetectorIn.model_validate(asdict(metal_detector.Setup())),
    "doorcloser": DoorcloserIn.model_validate(asdict(critical_damping.Door())),
    "dough": DoughIn.model_validate(asdict(gluten_dough.Dough())),
    "sauerkraut": SauerkrautIn.model_validate(asdict(lactic_ferment.Crock())),
    "kochisland": KochislandIn.model_validate(asdict(koch_snowflake.Setup())),
    "eulersolid": EulersolidIn.model_validate(asdict(euler_polyhedron.Setup())),
    "ballbearing": BallbearingIn.model_validate(asdict(ball_bearing.Bearing())),
    "papertowel": PapertowelIn.model_validate(asdict(capillary_rise.Race())),
    "picketfence": PicketfenceIn.model_validate(asdict(picket_echo.Fence())),
    "hiddenplanet": HiddenplanetIn.model_validate(asdict(direct_imaging.Setup())),
    "uraniumpellet": UraniumpelletIn.model_validate(asdict(uranium_pellet.Setup())),
    "blockchain": BlockchainIn.model_validate(asdict(hash_chain.Setup())),
    "wordlist": WordlistIn.model_validate(asdict(serial_position.Setup())),
    "wordvectors": WordvectorsIn.model_validate(asdict(word_vectors.Setup())),
    "herdimmunity": HerdimmunityIn.model_validate(asdict(herd_immunity.Setup())),
    "warmcity": WarmcityIn.model_validate(asdict(urban_heat.Setup())),
    "saturnrings": SaturnringsIn.model_validate(asdict(saturn_rings.Setup())),
    "discusthrow": DiscusthrowIn.model_validate(asdict(discus_flight.Throw())),
    "distantthunder": DistantthunderIn.model_validate(asdict(sound_absorption_air.Way())),
    "halfmoon": HalfmoonIn.model_validate(asdict(moon_brightness.Night())),
    "longjump": LongjumpIn.model_validate(asdict(long_jump_angle.Jump())),
    "hydrogenline": HydrogenlineIn.model_validate(asdict(hyperfine_21cm.Setup())),
    "kitefly": KiteflyIn.model_validate(asdict(kite_equilibrium.Setup())),
    "doorviewer": DoorviewerIn.model_validate(asdict(door_viewer.Look())),
    "escalator": EscalatorIn.model_validate(asdict(escalator_flow.Setup())),
    "bankedcurve": BankedcurveIn.model_validate(asdict(banked_curve.Setup())),
    "edgedetect": EdgedetectIn.model_validate(asdict(convolution_filter.Setup())),
    "phonebooks": PhonebooksIn.model_validate(asdict(interleaved_books.Setup())),
    "flytrap": FlytrapIn.model_validate(asdict(flytrap_count.Setup())),
    "ashcloud": AshcloudIn.model_validate(asdict(eruption_column.Vent())),
    "lookback": LookbackIn.model_validate(asdict(lookback_time.Look())),
    "wirelesscharge": WirelesschargeIn.model_validate(asdict(resonant_coupling.Setup())),
    "archimedes": ArchimedesIn.model_validate(asdict(ball_cone_cylinder.Setup())),
    "fireworks": FireworksIn.model_validate(asdict(firework_shell.Burst())),
    "groupwave": GroupwaveIn.model_validate(asdict(group_velocity.Setup())),
    "mousefall": MousefallIn.model_validate(asdict(terminal_fall.Drop())),
    "hammernail": HammernailIn.model_validate(asdict(hammer_nail.Swing())),
    "autopilot": AutopilotIn.model_validate(asdict(pid_control.Cruise())),
    "sugarcurve": SugarcurveIn.model_validate(asdict(insulin_loop.Setup())),
    "eggwhite": EggwhiteIn.model_validate(asdict(egg_foam.Bowl())),
    "robotarm": RobotarmIn.model_validate(asdict(robot_kinematics.Setup())),
    "gammaspec": GammaspecIn.model_validate(asdict(gamma_spectrum.Look())),
    "polling": PollingIn.model_validate(asdict(poll_margin.Setup())),
    "hundredflood": HundredfloodIn.model_validate(asdict(return_period.Setup())),
    "binarycards": BinarycardsIn.model_validate(asdict(binary_magic.Setup())),
    "batterycar": BatterycarIn.model_validate(asdict(energy_density.Setup())),
    "deathspiral": DeathspiralIn.model_validate(asdict(pair_spin.Setup())),
    "firstnumber": FirstnumberIn.model_validate(asdict(anchoring.Setup())),
    "lotus": LotusIn.model_validate(asdict(lotus_leaf.Setup())),
    "butterflyeffect": ButterflyeffectIn.model_validate(asdict(lorenz_attractor.Setup())),
    "bicyclepump": BicyclepumpIn.model_validate(asdict(adiabatic_pump.Rig())),
    "mandelbrot": MandelbrotIn.model_validate(asdict(mandelbrot_set.Setup())),
    "cablereel": CablereelIn.model_validate(asdict(cable_reel.Setup())),
    "upwardstem": UpwardstemIn.model_validate(asdict(gravitropism.Setup())),
    "atommilk": AtommilkIn.model_validate(asdict(isotope_generator.Cow())),
    "pinhole": PinholeIn.model_validate(asdict(pinhole_camera.Setup())),
    "earbones": EarbonesIn.model_validate(asdict(middle_ear.Ear())),
    "lumens": LumensIn.model_validate(asdict(luminous_efficacy.Lamp())),
    "dustcyclone": DustcycloneIn.model_validate(asdict(dust_cyclone.Setup())),
    "plumbline": PlumblineIn.model_validate(asdict(plumb_line_mountain.Setup())),
    "tapbeads": TapbeadsIn.model_validate(asdict(plateau_rayleigh.Stream())),
    "threeflips": ThreeflipsIn.model_validate(asdict(penney_game.Setup())),
    "turnedice": TurnediceIn.model_validate(asdict(floating_block.Block())),
    "twotasks": TwotasksIn.model_validate(asdict(task_switching.Pair())),
    "starcolour": StarcolourIn.model_validate(asdict(star_colour.Star())),
    "rulercompass": RulercompassIn.model_validate(asdict(angle_trisection.Setup())),
    "riverstones": RiverstonesIn.model_validate(asdict(river_sorting.Setup())),
    "noglare": NoglareIn.model_validate(asdict(antireflection.Setup())),
    "doorhandle": DoorhandleIn.model_validate(asdict(static_shock.Walk())),
    "horsecart": HorsecartIn.model_validate(asdict(horse_and_cart.Setup())),
    "creakingdoor": CreakingdoorIn.model_validate(asdict(stick_slip.Box())),
    "kidney": KidneyIn.model_validate(asdict(kidney_filter.Setup())),
    "bonfire": BonfireIn.model_validate(asdict(stove_radiation.Setup())),
    "speedyvoice": SpeedyvoiceIn.model_validate(asdict(pitch_time.Setup())),
    "crust": CrustIn.model_validate(asdict(bread_crust.Setup())),
}
