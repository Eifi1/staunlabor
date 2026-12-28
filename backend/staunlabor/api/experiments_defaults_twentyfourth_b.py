"""The twenty-fourth series' second hundred's entries of ``/experiments/defaults``.

A file of its own, as the ones before, because the others are near the size limit of
600 code lines: the same catalogue, one entry per exhibit, built once at import, merged
into ``DEFAULTS`` in ``experiments_defaults``. A new exhibit adds its entry here, not there.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.experiments import abo_groups
from staunlabor.domain.experiments import annihilation_energy
from staunlabor.domain.experiments import audio_feedback
from staunlabor.domain.experiments import bad_random
from staunlabor.domain.experiments import balanced_ternary
from staunlabor.domain.experiments import bird_syrinx
from staunlabor.domain.experiments import bouba_kiki
from staunlabor.domain.experiments import brilliant_cut
from staunlabor.domain.experiments import barycentre
from staunlabor.domain.experiments import bull_roarer
from staunlabor.domain.experiments import bullet_crack
from staunlabor.domain.experiments import capture_recapture
from staunlabor.domain.experiments import causal_launch
from staunlabor.domain.experiments import chemical_garden
from staunlabor.domain.experiments import chronostasis
from staunlabor.domain.experiments import cloud_base
from staunlabor.domain.experiments import columnar_jointing
from staunlabor.domain.experiments import cork_pop
from staunlabor.domain.experiments import crookes_radiometer
from staunlabor.domain.experiments import crystal_colour
from staunlabor.domain.experiments import curry_triangle
from staunlabor.domain.experiments import cuttlefish_skin
from staunlabor.domain.experiments import dam_break
from staunlabor.domain.experiments import earthquake_magnitude
from staunlabor.domain.experiments import eggshell_acid
from staunlabor.domain.experiments import enigma_machine
from staunlabor.domain.experiments import fibre_loss
from staunlabor.domain.experiments import fisher_sex_ratio
from staunlabor.domain.experiments import fizeau_wheel
from staunlabor.domain.experiments import floating_granite_ball
from staunlabor.domain.experiments import egg_shell_load
from staunlabor.domain.experiments import folded_paper
from staunlabor.domain.experiments import fresnel_lens
from staunlabor.domain.experiments import galilean_relativity
from staunlabor.domain.experiments import great_circle
from staunlabor.domain.experiments import grid_cascade
from staunlabor.domain.experiments import human_power
from staunlabor.domain.experiments import hash_avalanche
from staunlabor.domain.experiments import hydrometer
from staunlabor.domain.experiments import ice_cream
from staunlabor.domain.experiments import impact_rate
from staunlabor.domain.experiments import kelly_criterion
from staunlabor.domain.experiments import leaf_colour
from staunlabor.domain.experiments import lever_classes
from staunlabor.domain.experiments import lifetime_heartbeats
from staunlabor.domain.experiments import lifting_magnet
from staunlabor.domain.experiments import liquid_nitrogen
from staunlabor.domain.experiments import logistic_map
from staunlabor.domain.experiments import metal_fatigue
from staunlabor.domain.experiments import meteor_radiant
from staunlabor.domain.experiments import morpho_blue
from staunlabor.domain.experiments import mountain_height_limit
from staunlabor.domain.experiments import multiple_testing
from staunlabor.domain.experiments import music_box
from staunlabor.domain.experiments import offcentre_hit
from staunlabor.domain.experiments import paper_plane
from staunlabor.domain.experiments import password_entropy
from staunlabor.domain.experiments import percolation
from staunlabor.domain.experiments import pick_theorem
from staunlabor.domain.experiments import pipe_transition
from staunlabor.domain.experiments import poggendorff
from staunlabor.domain.experiments import ponzo_corridor
from staunlabor.domain.experiments import prism_dispersion
from staunlabor.domain.experiments import quorum_sensing
from staunlabor.domain.experiments import revolving_door
from staunlabor.domain.experiments import quadcopter
from staunlabor.domain.experiments import rikitake_dynamo
from staunlabor.domain.experiments import river_wave
from staunlabor.domain.experiments import roast_core
from staunlabor.domain.experiments import rock_paper_scissors
from staunlabor.domain.experiments import rocket_equation
from staunlabor.domain.experiments import rocket_wheel
from staunlabor.domain.experiments import rope_around_earth
from staunlabor.domain.experiments import shaken_nuts
from staunlabor.domain.experiments import shape_memory
from staunlabor.domain.experiments import shell_resonance
from staunlabor.domain.experiments import shot_put_angle
from staunlabor.domain.experiments import signal_delay
from staunlabor.domain.experiments import sinking_bubbles
from staunlabor.domain.experiments import snowshoe_pressure
from staunlabor.domain.experiments import soil_liquefaction
from staunlabor.domain.experiments import spiral_density_wave
from staunlabor.domain.experiments import spirograph
from staunlabor.domain.experiments import steam_engine_cutoff
from staunlabor.domain.experiments import sudoku_search
from staunlabor.domain.experiments import switchable_magnet
from staunlabor.domain.experiments import sympathetic_string
from staunlabor.domain.experiments import temperature_inversion
from staunlabor.domain.experiments import thatcher_effect
from staunlabor.domain.experiments import thermal_shock
from staunlabor.domain.experiments import thundercloud_charging
from staunlabor.domain.experiments import tree_rings
from staunlabor.domain.experiments import triple_point
from staunlabor.domain.experiments import squid_jet
from staunlabor.domain.experiments import universal_joint
from staunlabor.domain.experiments import venus_phases
from staunlabor.domain.experiments import voronoi_cells
from staunlabor.domain.experiments import water_pythagoras
from staunlabor.domain.experiments import word_superiority
from staunlabor.domain.experiments import zip_fastener
from staunlabor.domain.schemas.experiments import BasaltcolumnsIn
from staunlabor.domain.schemas.experiments import BirdduetIn
from staunlabor.domain.schemas.experiments import BlackoutIn
from staunlabor.domain.schemas.experiments import BoubakikiIn
from staunlabor.domain.schemas.experiments import AirhockeyspinIn
from staunlabor.domain.schemas.experiments import AntimatterIn
from staunlabor.domain.schemas.experiments import BadrandomIn
from staunlabor.domain.schemas.experiments import BillionbeatsIn
from staunlabor.domain.schemas.experiments import BloodtypeIn
from staunlabor.domain.schemas.experiments import BrazilnutIn
from staunlabor.domain.schemas.experiments import BrokenlineIn
from staunlabor.domain.schemas.experiments import BullroarerIn
from staunlabor.domain.schemas.experiments import CamouflageIn
from staunlabor.domain.schemas.experiments import CandlepowerIn
from staunlabor.domain.schemas.experiments import CapturefishIn
from staunlabor.domain.schemas.experiments import CardanjointIn
from staunlabor.domain.schemas.experiments import CausalityIn
from staunlabor.domain.schemas.experiments import ChemgardenIn
from staunlabor.domain.schemas.experiments import CloudchargeIn
from staunlabor.domain.schemas.experiments import CloudformIn
from staunlabor.domain.schemas.experiments import CorkpopIn
from staunlabor.domain.schemas.experiments import CorridorIn
from staunlabor.domain.schemas.experiments import CorrugatedIn
from staunlabor.domain.schemas.experiments import CrackedglassIn
from staunlabor.domain.schemas.experiments import EggstrengthIn
from staunlabor.domain.schemas.experiments import CutdiamondIn
from staunlabor.domain.schemas.experiments import DambreakIn
from staunlabor.domain.schemas.experiments import DancingpairIn
from staunlabor.domain.schemas.experiments import DelayedroverIn
from staunlabor.domain.schemas.experiments import DroneIn
from staunlabor.domain.schemas.experiments import ElectromagnetIn
from staunlabor.domain.schemas.experiments import EnigmaIn
from staunlabor.domain.schemas.experiments import EvensexesIn
from staunlabor.domain.schemas.experiments import EyejumpIn
from staunlabor.domain.schemas.experiments import FeedbackhowlIn
from staunlabor.domain.schemas.experiments import FirewheelIn
from staunlabor.domain.schemas.experiments import FourweightsIn
from staunlabor.domain.schemas.experiments import GalaxyspiralIn
from staunlabor.domain.schemas.experiments import GlassfibreIn
from staunlabor.domain.schemas.experiments import GranitefountainIn
from staunlabor.domain.schemas.experiments import GreenleafIn
from staunlabor.domain.schemas.experiments import GunshotIn
from staunlabor.domain.schemas.experiments import HighestmountainIn
from staunlabor.domain.schemas.experiments import HowmuchbetIn
from staunlabor.domain.schemas.experiments import HydrometerIn
from staunlabor.domain.schemas.experiments import IcecreamIn
from staunlabor.domain.schemas.experiments import ImpactoddsIn
from staunlabor.domain.schemas.experiments import InkthreadIn
from staunlabor.domain.schemas.experiments import LeversIn
from staunlabor.domain.schemas.experiments import LightcogwheelIn
from staunlabor.domain.schemas.experiments import LighthouseIn
from staunlabor.domain.schemas.experiments import LightmillIn
from staunlabor.domain.schemas.experiments import HashingIn
from staunlabor.domain.schemas.experiments import LiquefactionIn
from staunlabor.domain.schemas.experiments import LiquidnitrogenIn
from staunlabor.domain.schemas.experiments import MagnitudeIn
from staunlabor.domain.schemas.experiments import MagnetswitchIn
from staunlabor.domain.schemas.experiments import MemorywireIn
from staunlabor.domain.schemas.experiments import MeteorradiantIn
from staunlabor.domain.schemas.experiments import MissingsquareIn
from staunlabor.domain.schemas.experiments import MorphoIn
from staunlabor.domain.schemas.experiments import MovingtrainIn
from staunlabor.domain.schemas.experiments import MusicboxIn
from staunlabor.domain.schemas.experiments import NewtonprismIn
from staunlabor.domain.schemas.experiments import PaperclipIn
from staunlabor.domain.schemas.experiments import PaperplaneIn
from staunlabor.domain.schemas.experiments import PasswordIn
from staunlabor.domain.schemas.experiments import PegboardIn
from staunlabor.domain.schemas.experiments import PercolateIn
from staunlabor.domain.schemas.experiments import PerioddoublingIn
from staunlabor.domain.schemas.experiments import PianoanswersIn
from staunlabor.domain.schemas.experiments import PolereversalIn
from staunlabor.domain.schemas.experiments import PythagorasIn
from staunlabor.domain.schemas.experiments import QuorumIn
from staunlabor.domain.schemas.experiments import RevolvingdoorIn
from staunlabor.domain.schemas.experiments import RiverwaveIn
from staunlabor.domain.schemas.experiments import RoastIn
from staunlabor.domain.schemas.experiments import RocketequationIn
from staunlabor.domain.schemas.experiments import RockpaperIn
from staunlabor.domain.schemas.experiments import RopeearthIn
from staunlabor.domain.schemas.experiments import RubyIn
from staunlabor.domain.schemas.experiments import SeashellIn
from staunlabor.domain.schemas.experiments import ShortestflightIn
from staunlabor.domain.schemas.experiments import ShotputIn
from staunlabor.domain.schemas.experiments import SnowshoeIn
from staunlabor.domain.schemas.experiments import SpirographIn
from staunlabor.domain.schemas.experiments import SteamlocomotiveIn
from staunlabor.domain.schemas.experiments import StoutbubblesIn
from staunlabor.domain.schemas.experiments import SudokuIn
from staunlabor.domain.schemas.experiments import TreeringsIn
from staunlabor.domain.schemas.experiments import TriplepointIn
from staunlabor.domain.schemas.experiments import SquidjetIn
from staunlabor.domain.schemas.experiments import TwentytestsIn
from staunlabor.domain.schemas.experiments import UpsidedownfaceIn
from staunlabor.domain.schemas.experiments import ValleyfogIn
from staunlabor.domain.schemas.experiments import VenusphasesIn
from staunlabor.domain.schemas.experiments import VinegareggIn
from staunlabor.domain.schemas.experiments import VoronoiIn
from staunlabor.domain.schemas.experiments import WholewordsIn
from staunlabor.domain.schemas.experiments import ZipperIn

TWENTYFOURTH_B_DEFAULTS: dict[str, object] = {
    # One line per exhibit, the last one last.
    "rocketequation": RocketequationIn.model_validate(asdict(rocket_equation.Setup())),
    "antimatter": AntimatterIn.model_validate(asdict(annihilation_energy.Setup())),
    "voronoi": VoronoiIn.model_validate(asdict(voronoi_cells.Setup())),
    "squidjet": SquidjetIn.model_validate(asdict(squid_jet.Swim())),
    "magnetswitch": MagnetswitchIn.model_validate(asdict(switchable_magnet.Setup())),
    "bullroarer": BullroarerIn.model_validate(asdict(bull_roarer.Roarer())),
    "feedbackhowl": FeedbackhowlIn.model_validate(asdict(audio_feedback.Setup())),
    "treerings": TreeringsIn.model_validate(asdict(tree_rings.Setup())),
    "cloudcharge": CloudchargeIn.model_validate(asdict(thundercloud_charging.Setup())),
    "corkpop": CorkpopIn.model_validate(asdict(cork_pop.Setup())),
    "stoutbubbles": StoutbubblesIn.model_validate(asdict(sinking_bubbles.Setup())),
    "seashell": SeashellIn.model_validate(asdict(shell_resonance.Held())),
    "pianoanswers": PianoanswersIn.model_validate(asdict(sympathetic_string.Song())),
    "cardanjoint": CardanjointIn.model_validate(asdict(universal_joint.Setup())),
    "eyejump": EyejumpIn.model_validate(asdict(chronostasis.Look())),
    "granitefountain": GranitefountainIn.model_validate(asdict(floating_granite_ball.Fountain())),
    "roast": RoastIn.model_validate(asdict(roast_core.Roast())),
    "glassfibre": GlassfibreIn.model_validate(asdict(fibre_loss.Setup())),
    "wholewords": WholewordsIn.model_validate(asdict(word_superiority.Setup())),
    "brokenline": BrokenlineIn.model_validate(asdict(poggendorff.Setup())),
    "upsidedownface": UpsidedownfaceIn.model_validate(asdict(thatcher_effect.Turning())),
    "causality": CausalityIn.model_validate(asdict(causal_launch.Setup())),
    "boubakiki": BoubakikiIn.model_validate({**asdict(bouba_kiki.Setup()), "seed": bouba_kiki.EXHIBIT_SEED}),
    "perioddoubling": PerioddoublingIn.model_validate(asdict(logistic_map.Setup())),
    "newtonprism": NewtonprismIn.model_validate(asdict(prism_dispersion.Setup())),
    "hashing": HashingIn.model_validate(asdict(hash_avalanche.Setup())),
    "cutdiamond": CutdiamondIn.model_validate(asdict(brilliant_cut.Setup())),
    "lightmill": LightmillIn.model_validate(asdict(crookes_radiometer.Setup())),
    "riverwave": RiverwaveIn.model_validate(asdict(river_wave.Setup())),
    "rockpaper": RockpaperIn.model_validate(asdict(rock_paper_scissors.Setup())),
    "candlepower": CandlepowerIn.model_validate(asdict(human_power.Setup())),
    "lightcogwheel": LightcogwheelIn.model_validate(asdict(fizeau_wheel.Setup())),
    "lighthouse": LighthouseIn.model_validate(asdict(fresnel_lens.Look())),
    "pythagoras": PythagorasIn.model_validate(asdict(water_pythagoras.Setup())),
    "cloudform": CloudformIn.model_validate(asdict(cloud_base.Setup())),
    "airhockeyspin": AirhockeyspinIn.model_validate(asdict(offcentre_hit.Setup())),
    "percolate": PercolateIn.model_validate(asdict(percolation.Setup())),
    "badrandom": BadrandomIn.model_validate(asdict(bad_random.Setup())),
    "howmuchbet": HowmuchbetIn.model_validate(asdict(kelly_criterion.Setup())),
    "pegboard": PegboardIn.model_validate(asdict(pick_theorem.Setup())),
    "twentytests": TwentytestsIn.model_validate(asdict(multiple_testing.Setup())),
    "electromagnet": ElectromagnetIn.model_validate(asdict(lifting_magnet.Setup())),
    "galaxyspiral": GalaxyspiralIn.model_validate(asdict(spiral_density_wave.Disc())),
    "shotput": ShotputIn.model_validate(asdict(shot_put_angle.Put())),
    "spirograph": SpirographIn.model_validate(asdict(spirograph.Setup())),
    "missingsquare": MissingsquareIn.model_validate(asdict(curry_triangle.Setup())),
    "gunshot": GunshotIn.model_validate(asdict(bullet_crack.Setup())),
    "bloodtype": BloodtypeIn.model_validate(asdict(abo_groups.Setup())),
    "ropeearth": RopeearthIn.model_validate(asdict(rope_around_earth.Setup())),
    "shortestflight": ShortestflightIn.model_validate(asdict(great_circle.Flight())),
    "vinegaregg": VinegareggIn.model_validate(asdict(eggshell_acid.Setup())),
    "ruby": RubyIn.model_validate(asdict(crystal_colour.Stone())),
    "liquefaction": LiquefactionIn.model_validate(asdict(soil_liquefaction.Setup())),
    "snowshoe": SnowshoeIn.model_validate(asdict(snowshoe_pressure.Walk())),
    "zipper": ZipperIn.model_validate(asdict(zip_fastener.Setup())),
    "magnitude": MagnitudeIn.model_validate(asdict(earthquake_magnitude.Setup())),
    "valleyfog": ValleyfogIn.model_validate(asdict(temperature_inversion.Setup())),
    "morpho": MorphoIn.model_validate(asdict(morpho_blue.Wing())),
    "corridor": CorridorIn.model_validate(asdict(ponzo_corridor.Setup())),
    "crackedglass": CrackedglassIn.model_validate(asdict(thermal_shock.Setup())),
    "basaltcolumns": BasaltcolumnsIn.model_validate(asdict(columnar_jointing.Setup())),
    "brazilnut": BrazilnutIn.model_validate(asdict(shaken_nuts.Setup())),
    "quorum": QuorumIn.model_validate(asdict(quorum_sensing.Setup())),
    "capturefish": CapturefishIn.model_validate(asdict(capture_recapture.Setup())),
    "greenleaf": GreenleafIn.model_validate(asdict(leaf_colour.Setup())),
    "revolvingdoor": RevolvingdoorIn.model_validate(asdict(revolving_door.Setup())),
    "billionbeats": BillionbeatsIn.model_validate(asdict(lifetime_heartbeats.Race())),
    "evensexes": EvensexesIn.model_validate(asdict(fisher_sex_ratio.Setup())),
    "delayedrover": DelayedroverIn.model_validate(asdict(signal_delay.Setup())),
    "password": PasswordIn.model_validate(asdict(password_entropy.Setup())),
    "dancingpair": DancingpairIn.model_validate(asdict(barycentre.Setup())),
    "meteorradiant": MeteorradiantIn.model_validate(asdict(meteor_radiant.Setup())),
    "highestmountain": HighestmountainIn.model_validate(asdict(mountain_height_limit.Setup())),
    "inkthread": InkthreadIn.model_validate(asdict(pipe_transition.Flow())),
    "dambreak": DambreakIn.model_validate(asdict(dam_break.Setup())),
    "firewheel": FirewheelIn.model_validate(asdict(rocket_wheel.Setup())),
    "venusphases": VenusphasesIn.model_validate(asdict(venus_phases.Setup())),
    "paperplane": PaperplaneIn.model_validate(asdict(paper_plane.Throw())),
    "paperclip": PaperclipIn.model_validate(asdict(metal_fatigue.Setup())),
    "impactodds": ImpactoddsIn.model_validate(asdict(impact_rate.Watch())),
    "polereversal": PolereversalIn.model_validate(asdict(rikitake_dynamo.Setup())),
    "triplepoint": TriplepointIn.model_validate(asdict(triple_point.Setup())),
    "icecream": IcecreamIn.model_validate(asdict(ice_cream.Setup())),
    "memorywire": MemorywireIn.model_validate(asdict(shape_memory.Setup())),
    "blackout": BlackoutIn.model_validate(asdict(grid_cascade.Setup())),
    "chemgarden": ChemgardenIn.model_validate(asdict(chemical_garden.Setup())),
    "birdduet": BirdduetIn.model_validate(asdict(bird_syrinx.Setup())),
    "movingtrain": MovingtrainIn.model_validate(asdict(galilean_relativity.Setup())),
    "camouflage": CamouflageIn.model_validate(asdict(cuttlefish_skin.Setup())),
    "musicbox": MusicboxIn.model_validate(asdict(music_box.Box())),
    "levers": LeversIn.model_validate(asdict(lever_classes.Lever())),
    "hydrometer": HydrometerIn.model_validate(asdict(hydrometer.Dip())),
    "liquidnitrogen": LiquidnitrogenIn.model_validate(asdict(liquid_nitrogen.Setup())),
    "corrugated": CorrugatedIn.model_validate(asdict(folded_paper.Setup())),
    "steamlocomotive": SteamlocomotiveIn.model_validate(asdict(steam_engine_cutoff.Setup())),
    "eggstrength": EggstrengthIn.model_validate(asdict(egg_shell_load.Egg())),
    "fourweights": FourweightsIn.model_validate(asdict(balanced_ternary.Weighing())),
    "drone": DroneIn.model_validate(asdict(quadcopter.Setup())),
    "sudoku": SudokuIn.model_validate(asdict(sudoku_search.Setup())),
    "enigma": EnigmaIn.model_validate(asdict(enigma_machine.Setup())),
}
