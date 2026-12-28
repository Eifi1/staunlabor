"""The twenty-fourth series' first hundred's entries of ``/experiments/defaults``.

A file of its own, as the ones before, because the others are near the size limit of
600 code lines: the same catalogue, one entry per exhibit, built once at import, merged
into ``DEFAULTS`` in ``experiments_defaults``. A new exhibit adds its entry here, not there.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.experiments import abbe_limit
from staunlabor.domain.experiments import backspin_hoop
from staunlabor.domain.experiments import a4_ratio
from staunlabor.domain.experiments import basketball_arc
from staunlabor.domain.experiments import battery_internal_resistance
from staunlabor.domain.experiments import bubble_colours
from staunlabor.domain.experiments import cam_writer
from staunlabor.domain.experiments import car_parking_problem
from staunlabor.domain.experiments import casimir_force
from staunlabor.domain.experiments import catching_fly_ball
from staunlabor.domain.experiments import circumlunar_flight
from staunlabor.domain.experiments import clapping_rhythm
from staunlabor.domain.experiments import clothes_drying
from staunlabor.domain.experiments import collision_energy
from staunlabor.domain.experiments import contrail_formation
from staunlabor.domain.experiments import control_moment_gyros
from staunlabor.domain.experiments import cooling_fins
from staunlabor.domain.experiments import copper_patina
from staunlabor.domain.experiments import crowd_flow
from staunlabor.domain.experiments import derangement
from staunlabor.domain.experiments import diabolo_spin
from staunlabor.domain.experiments import didgeridoo_tube
from staunlabor.domain.experiments import disc_coupling
from staunlabor.domain.experiments import drafting
from staunlabor.domain.experiments import earth_free_oscillations
from staunlabor.domain.experiments import elementary_automaton
from staunlabor.domain.experiments import ember_contact
from staunlabor.domain.experiments import escape_velocity
from staunlabor.domain.experiments import ev_winter_range
from staunlabor.domain.experiments import falling_target
from staunlabor.domain.experiments import faraday_wave
from staunlabor.domain.experiments import fermi_sea
from staunlabor.domain.experiments import flat_loop_lasso
from staunlabor.domain.experiments import flying_buttress
from staunlabor.domain.experiments import galilean_cannon
from staunlabor.domain.experiments import glass_network
from staunlabor.domain.experiments import graphene_sheet
from staunlabor.domain.experiments import gravitational_redshift
from staunlabor.domain.experiments import gravity_battery
from staunlabor.domain.experiments import happy_sad_ball
from staunlabor.domain.experiments import high_bar_giant
from staunlabor.domain.experiments import ice_friction
from staunlabor.domain.experiments import input_shaping
from staunlabor.domain.experiments import interval_sense
from staunlabor.domain.experiments import jump_on_roundabout
from staunlabor.domain.experiments import lava_lamp
from staunlabor.domain.experiments import looping_pendulum
from staunlabor.domain.experiments import magnet_pendulum
from staunlabor.domain.experiments import molecule_interference
from staunlabor.domain.experiments import motor_back_emf
from staunlabor.domain.experiments import naive_bayes
from staunlabor.domain.experiments import neutron_moderation
from staunlabor.domain.experiments import nuclear_shells
from staunlabor.domain.experiments import nylon_drawing
from staunlabor.domain.experiments import ocean_salt
from staunlabor.domain.experiments import orb_web
from staunlabor.domain.experiments import pair_production
from staunlabor.domain.experiments import phonon_gap
from staunlabor.domain.experiments import plate_spinning
from staunlabor.domain.experiments import poisson_process
from staunlabor.domain.experiments import pole_vault
from staunlabor.domain.experiments import postglacial_rebound
from staunlabor.domain.experiments import prince_rupert
from staunlabor.domain.experiments import propeller_disc
from staunlabor.domain.experiments import quark_masses
from staunlabor.domain.experiments import radioisotope_battery
from staunlabor.domain.experiments import railway_shunting
from staunlabor.domain.experiments import resistor_ladder
from staunlabor.domain.experiments import rolling_disc_turn
from staunlabor.domain.experiments import rolling_resistance
from staunlabor.domain.experiments import rowing_surge
from staunlabor.domain.experiments import rydberg_giant
from staunlabor.domain.experiments import sauna_air
from staunlabor.domain.experiments import safety_brake
from staunlabor.domain.experiments import series_parallel
from staunlabor.domain.experiments import simultaneous_colour
from staunlabor.domain.experiments import skateboard_ollie
from staunlabor.domain.experiments import ski_jump_landing
from staunlabor.domain.experiments import skin_effect
from staunlabor.domain.experiments import standby
from staunlabor.domain.experiments import steiner_tree
from staunlabor.domain.experiments import stovetop_efficiency
from staunlabor.domain.experiments import superheavy_elements
from staunlabor.domain.experiments import swim_bladder
from staunlabor.domain.experiments import swing_ride
from staunlabor.domain.experiments import swinging_atwood
from staunlabor.domain.experiments import tank_sloshing
from staunlabor.domain.experiments import throttle_in_air
from staunlabor.domain.experiments import thrown_baton
from staunlabor.domain.experiments import tidal_locking
from staunlabor.domain.experiments import time_of_flight
from staunlabor.domain.experiments import unrolling_carpet
from staunlabor.domain.experiments import vacancy_diffusion
from staunlabor.domain.experiments import van_de_graaff
from staunlabor.domain.experiments import vibratory_feeder
from staunlabor.domain.experiments import wedge_split
from staunlabor.domain.experiments import wheelbarrow_lever
from staunlabor.domain.experiments import woodpecker_head
from staunlabor.domain.experiments import worthington_jet
from staunlabor.domain.experiments import xray_contrast
from staunlabor.domain.schemas.experiments import ApplauseIn
from staunlabor.domain.schemas.experiments import AtomhopIn
from staunlabor.domain.schemas.experiments import BackspinhoopIn
from staunlabor.domain.schemas.experiments import BatonIn
from staunlabor.domain.schemas.experiments import BlocktowerIn
from staunlabor.domain.schemas.experiments import BubblecoloursIn
from staunlabor.domain.schemas.experiments import BuckywaveIn
from staunlabor.domain.schemas.experiments import ButtressIn
from staunlabor.domain.schemas.experiments import CarpetIn
from staunlabor.domain.schemas.experiments import ChairoplaneIn
from staunlabor.domain.schemas.experiments import ColliderIn
from staunlabor.domain.schemas.experiments import ContrailIn
from staunlabor.domain.schemas.experiments import CoolingfinsIn
from staunlabor.domain.schemas.experiments import CraneloadIn
from staunlabor.domain.schemas.experiments import DeadballIn
from staunlabor.domain.schemas.experiments import DiaboloIn
from staunlabor.domain.schemas.experiments import DidgeridooIn
from staunlabor.domain.schemas.experiments import DropjetIn
from staunlabor.domain.schemas.experiments import EightrulesIn
from staunlabor.domain.schemas.experiments import EmptyforceIn
from staunlabor.domain.schemas.experiments import ExitcrowdIn
from staunlabor.domain.schemas.experiments import FallingappleIn
from staunlabor.domain.schemas.experiments import FallinglightIn
from staunlabor.domain.schemas.experiments import FaradaywavesIn
from staunlabor.domain.schemas.experiments import FermiseaIn
from staunlabor.domain.schemas.experiments import FirewalkIn
from staunlabor.domain.schemas.experiments import FishbladderIn
from staunlabor.domain.schemas.experiments import FreereturnIn
from staunlabor.domain.schemas.experiments import FreethrowIn
from staunlabor.domain.schemas.experiments import GiantatomIn
from staunlabor.domain.schemas.experiments import GiantswingIn
from staunlabor.domain.schemas.experiments import GlassmakingIn
from staunlabor.domain.schemas.experiments import GlasstearIn
from staunlabor.domain.schemas.experiments import GrapheneIn
from staunlabor.domain.schemas.experiments import GreystripIn
from staunlabor.domain.schemas.experiments import HairraiserIn
from staunlabor.domain.schemas.experiments import HollowwireIn
from staunlabor.domain.schemas.experiments import JumpoffIn
from staunlabor.domain.schemas.experiments import LavalampIn
from staunlabor.domain.schemas.experiments import LeaningcoinIn
from staunlabor.domain.schemas.experiments import LidarIn
from staunlabor.domain.schemas.experiments import LiftsafetyIn
from staunlabor.domain.schemas.experiments import LightstringIn
from staunlabor.domain.schemas.experiments import LoopingpendulumIn
from staunlabor.domain.schemas.experiments import MagicnucleiIn
from staunlabor.domain.schemas.experiments import MagnetpendulumIn
from staunlabor.domain.schemas.experiments import MicroscopelimitIn
from staunlabor.domain.schemas.experiments import MoonfaceIn
from staunlabor.domain.schemas.experiments import MotojumpIn
from staunlabor.domain.schemas.experiments import NeutronbrakeIn
from staunlabor.domain.schemas.experiments import NumbersoundIn
from staunlabor.domain.schemas.experiments import NylonropeIn
from staunlabor.domain.schemas.experiments import OllieIn
from staunlabor.domain.schemas.experiments import NuclearbatteryIn
from staunlabor.domain.schemas.experiments import OneminuteIn
from staunlabor.domain.schemas.experiments import OutfielderIn
from staunlabor.domain.schemas.experiments import PairmakingIn
from staunlabor.domain.schemas.experiments import PapersizeIn
from staunlabor.domain.schemas.experiments import PatinaIn
from staunlabor.domain.schemas.experiments import PoissonrainIn
from staunlabor.domain.schemas.experiments import PolevaultIn
from staunlabor.domain.schemas.experiments import PotlidIn
from staunlabor.domain.schemas.experiments import PropellerIn
from staunlabor.domain.schemas.experiments import ProtonmassIn
from staunlabor.domain.schemas.experiments import RandomparkingIn
from staunlabor.domain.schemas.experiments import RingingearthIn
from staunlabor.domain.schemas.experiments import RisinglandIn
from staunlabor.domain.schemas.experiments import RollingtyreIn
from staunlabor.domain.schemas.experiments import RoundaboutIn
from staunlabor.domain.schemas.experiments import RowingboatIn
from staunlabor.domain.schemas.experiments import SaunaIn
from staunlabor.domain.schemas.experiments import SeasaltIn
from staunlabor.domain.schemas.experiments import ShakerfeedIn
from staunlabor.domain.schemas.experiments import ShortestnetIn
from staunlabor.domain.schemas.experiments import ShuntingIn
from staunlabor.domain.schemas.experiments import SilentchainIn
from staunlabor.domain.schemas.experiments import SkijumpIn
from staunlabor.domain.schemas.experiments import SlipperyiceIn
from staunlabor.domain.schemas.experiments import SlipstreamIn
from staunlabor.domain.schemas.experiments import SpacegyrosIn
from staunlabor.domain.schemas.experiments import SpamfilterIn
from staunlabor.domain.schemas.experiments import SpidersilkIn
from staunlabor.domain.schemas.experiments import SpinningplateIn
from staunlabor.domain.schemas.experiments import SpinupIn
from staunlabor.domain.schemas.experiments import StackedballsIn
from staunlabor.domain.schemas.experiments import StallcurrentIn
from staunlabor.domain.schemas.experiments import StandbypowerIn
from staunlabor.domain.schemas.experiments import SuperheavyIn
from staunlabor.domain.schemas.experiments import SwingingmassesIn
from staunlabor.domain.schemas.experiments import TankerIn
from staunlabor.domain.schemas.experiments import TiredbatteryIn
from staunlabor.domain.schemas.experiments import TrickropingIn
from staunlabor.domain.schemas.experiments import TumbledryerIn
from staunlabor.domain.schemas.experiments import WedgeIn
from staunlabor.domain.schemas.experiments import WheelbarrowIn
from staunlabor.domain.schemas.experiments import WinterrangeIn
from staunlabor.domain.schemas.experiments import WoodpeckerIn
from staunlabor.domain.schemas.experiments import WritingdollIn
from staunlabor.domain.schemas.experiments import WrongpresentIn
from staunlabor.domain.schemas.experiments import XrayvisionIn

TWENTYFOURTH_A_DEFAULTS: dict[str, object] = {
    "writingdoll": WritingdollIn.model_validate(asdict(cam_writer.Setup())),
    # One line per exhibit, the last one last.
    "baton": BatonIn.model_validate(asdict(thrown_baton.Throw())),
    "patina": PatinaIn.model_validate(asdict(copper_patina.Setup())),
    "sauna": SaunaIn.model_validate(asdict(sauna_air.Setup())),
    "risingland": RisinglandIn.model_validate(asdict(postglacial_rebound.Setup())),
    "ringingearth": RingingearthIn.model_validate(asdict(earth_free_oscillations.Listener())),
    "poissonrain": PoissonrainIn.model_validate(asdict(poisson_process.Setup())),
    "standbypower": StandbypowerIn.model_validate(asdict(standby.Setup())),
    "spinup": SpinupIn.model_validate(asdict(disc_coupling.Discs())),
    "fermisea": FermiseaIn.model_validate(asdict(fermi_sea.Setup())),
    "roundabout": RoundaboutIn.model_validate(asdict(jump_on_roundabout.Ride())),
    "moonface": MoonfaceIn.model_validate(asdict(tidal_locking.Setup())),
    "jumpoff": JumpoffIn.model_validate(asdict(escape_velocity.Leap())),
    "exitcrowd": ExitcrowdIn.model_validate(asdict(crowd_flow.Setup())),
    "giantswing": GiantswingIn.model_validate(asdict(high_bar_giant.Giant())),
    "motojump": MotojumpIn.model_validate(asdict(throttle_in_air.Jump())),
    "leaningcoin": LeaningcoinIn.model_validate(asdict(rolling_disc_turn.Setup())),
    "spamfilter": SpamfilterIn.model_validate(asdict(naive_bayes.Setup())),
    "trickroping": TrickropingIn.model_validate(asdict(flat_loop_lasso.Lasso())),
    "wheelbarrow": WheelbarrowIn.model_validate(asdict(wheelbarrow_lever.Barrow())),
    "ollie": OllieIn.model_validate(asdict(skateboard_ollie.Ollie())),
    "loopingpendulum": LoopingpendulumIn.model_validate(asdict(looping_pendulum.Setup())),
    "spinningplate": SpinningplateIn.model_validate(asdict(plate_spinning.Plate())),
    "diabolo": DiaboloIn.model_validate(asdict(diabolo_spin.Play())),
    "spacegyros": SpacegyrosIn.model_validate(asdict(control_moment_gyros.Turn())),
    "shortestnet": ShortestnetIn.model_validate(asdict(steiner_tree.Setup())),
    "xrayvision": XrayvisionIn.model_validate(asdict(xray_contrast.Setup())),
    "lightstring": LightstringIn.model_validate(asdict(series_parallel.Setup())),
    "liftsafety": LiftsafetyIn.model_validate(asdict(safety_brake.Setup())),
    "spidersilk": SpidersilkIn.model_validate(asdict(orb_web.Setup())),
    "rowingboat": RowingboatIn.model_validate(asdict(rowing_surge.Setup())),
    "carpet": CarpetIn.model_validate(asdict(unrolling_carpet.Setup())),
    "applause": ApplauseIn.model_validate({**asdict(clapping_rhythm.Hall()), "seed": clapping_rhythm.EXHIBIT_SEED}),
    "oneminute": OneminuteIn.model_validate(asdict(interval_sense.Setup())),
    "fishbladder": FishbladderIn.model_validate(asdict(swim_bladder.Fish())),
    "neutronbrake": NeutronbrakeIn.model_validate(asdict(neutron_moderation.Setup())),
    "graphene": GrapheneIn.model_validate(asdict(graphene_sheet.Setup())),
    "emptyforce": EmptyforceIn.model_validate(asdict(casimir_force.Setup())),
    "atomhop": AtomhopIn.model_validate(asdict(vacancy_diffusion.Setup())),
    "magicnuclei": MagicnucleiIn.model_validate(asdict(nuclear_shells.Setup())),
    "buckywave": BuckywaveIn.model_validate(asdict(molecule_interference.Setup())),
    "bubblecolours": BubblecoloursIn.model_validate(asdict(bubble_colours.Bubble())),
    "glasstear": GlasstearIn.model_validate(asdict(prince_rupert.Setup())),
    "craneload": CraneloadIn.model_validate(asdict(input_shaping.Setup())),
    "pairmaking": PairmakingIn.model_validate(asdict(pair_production.Setup())),
    "fallinglight": FallinglightIn.model_validate(asdict(gravitational_redshift.Setup())),
    "fallingapple": FallingappleIn.model_validate(asdict(falling_target.Throw())),
    "rollingtyre": RollingtyreIn.model_validate(asdict(rolling_resistance.Setup())),
    "wrongpresent": WrongpresentIn.model_validate(asdict(derangement.Setup())),
    "nuclearbattery": NuclearbatteryIn.model_validate(asdict(radioisotope_battery.Setup())),
    "collider": ColliderIn.model_validate(asdict(collision_energy.Setup())),
    "superheavy": SuperheavyIn.model_validate(asdict(superheavy_elements.Setup())),
    "giantatom": GiantatomIn.model_validate(asdict(rydberg_giant.Setup())),
    "propeller": PropellerIn.model_validate(asdict(propeller_disc.Propeller())),
    "skijump": SkijumpIn.model_validate(asdict(ski_jump_landing.Jump())),
    "freereturn": FreereturnIn.model_validate(asdict(circumlunar_flight.Setup())),
    "stackedballs": StackedballsIn.model_validate(asdict(galilean_cannon.Setup())),
    "wedge": WedgeIn.model_validate(asdict(wedge_split.Setup())),
    "outfielder": OutfielderIn.model_validate(asdict(catching_fly_ball.Throw())),
    "seasalt": SeasaltIn.model_validate(asdict(ocean_salt.Setup())),
    "shunting": ShuntingIn.model_validate(asdict(railway_shunting.Setup())),
    "numbersound": NumbersoundIn.model_validate(asdict(resistor_ladder.Setup())),
    "woodpecker": WoodpeckerIn.model_validate(asdict(woodpecker_head.Peck())),
    "backspinhoop": BackspinhoopIn.model_validate(asdict(backspin_hoop.Throw())),
    "papersize": PapersizeIn.model_validate(asdict(a4_ratio.Setup())),
    "glassmaking": GlassmakingIn.model_validate(asdict(glass_network.Setup())),
    "deadball": DeadballIn.model_validate(asdict(happy_sad_ball.Setup())),
    "freethrow": FreethrowIn.model_validate(
        {**asdict(basketball_arc.Place()), **asdict(basketball_arc.Aim()), **asdict(basketball_arc.Hand())}
    ),
    "dropjet": DropjetIn.model_validate(asdict(worthington_jet.Setup())),
    "silentchain": SilentchainIn.model_validate(asdict(phonon_gap.Setup())),
    "swingingmasses": SwingingmassesIn.model_validate(asdict(swinging_atwood.Setup())),
    "magnetpendulum": MagnetpendulumIn.model_validate(asdict(magnet_pendulum.Setup())),
    "didgeridoo": DidgeridooIn.model_validate(asdict(didgeridoo_tube.Player())),
    "lidar": LidarIn.model_validate(asdict(time_of_flight.Setup())),
    "greystrip": GreystripIn.model_validate(asdict(simultaneous_colour.Setup())),
    "potlid": PotlidIn.model_validate(asdict(stovetop_efficiency.Setup())),
    "polevault": PolevaultIn.model_validate(asdict(pole_vault.Vault())),
    "shakerfeed": ShakerfeedIn.model_validate(asdict(vibratory_feeder.Setup())),
    "buttress": ButtressIn.model_validate(asdict(flying_buttress.Setup())),
    "protonmass": ProtonmassIn.model_validate(asdict(quark_masses.Setup())),
    "tanker": TankerIn.model_validate(asdict(tank_sloshing.Setup())),
    "slipperyice": SlipperyiceIn.model_validate(asdict(ice_friction.Setup())),
    "microscopelimit": MicroscopelimitIn.model_validate(asdict(abbe_limit.Setup())),
    "tumbledryer": TumbledryerIn.model_validate(asdict(clothes_drying.Wash())),
    "winterrange": WinterrangeIn.model_validate(asdict(ev_winter_range.Drive())),
    "randomparking": RandomparkingIn.model_validate(asdict(car_parking_problem.Setup())),
    "firewalk": FirewalkIn.model_validate(asdict(ember_contact.Setup())),
    "blocktower": BlocktowerIn.model_validate(asdict(gravity_battery.Setup())),
    "faradaywaves": FaradaywavesIn.model_validate(asdict(faraday_wave.Setup())),
    "eightrules": EightrulesIn.model_validate(asdict(elementary_automaton.Setup())),
    "tiredbattery": TiredbatteryIn.model_validate(asdict(battery_internal_resistance.Setup())),
    "lavalamp": LavalampIn.model_validate(asdict(lava_lamp.Setup())),
    "slipstream": SlipstreamIn.model_validate(asdict(drafting.Setup())),
    "coolingfins": CoolingfinsIn.model_validate(asdict(cooling_fins.Setup())),
    "stallcurrent": StallcurrentIn.model_validate(asdict(motor_back_emf.Setup())),
    "chairoplane": ChairoplaneIn.model_validate(asdict(swing_ride.Setup())),
    "contrail": ContrailIn.model_validate(asdict(contrail_formation.Setup())),
    "hollowwire": HollowwireIn.model_validate(asdict(skin_effect.Setup())),
    "nylonrope": NylonropeIn.model_validate(asdict(nylon_drawing.Setup())),
    "hairraiser": HairraiserIn.model_validate(asdict(van_de_graaff.Machine())),
}
