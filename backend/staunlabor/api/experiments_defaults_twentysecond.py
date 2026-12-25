"""The twenty-second series' entries of ``/experiments/defaults``.

A file of its own, as the ones before, because the others are near the size limit of
600 code lines: the same catalogue, one entry per exhibit, built once at import, merged
into ``DEFAULTS`` in ``experiments_defaults``. A new exhibit adds its entry here, not there.
"""

from __future__ import annotations

# The twenty-second series' modules: `from staunlabor.domain.experiments import <module>`, a line each.
from dataclasses import asdict

from staunlabor.domain.experiments import arc_welding
from staunlabor.domain.experiments import atmospheric_pulse
from staunlabor.domain.experiments import attentional_blink
from staunlabor.domain.experiments import auditory_streaming
from staunlabor.domain.experiments import baking_powder
from staunlabor.domain.experiments import balance_wheel
from staunlabor.domain.experiments import beer_foam
from staunlabor.domain.experiments import blowing_fuse
from staunlabor.domain.experiments import canal_soliton
from staunlabor.domain.experiments import carbon_forms
from staunlabor.domain.experiments import coastline_length
from staunlabor.domain.experiments import coffee_ring
from staunlabor.domain.experiments import computus
from staunlabor.domain.experiments import condenser_microphone
from staunlabor.domain.experiments import cosmic_background
from staunlabor.domain.experiments import cue_combination
from staunlabor.domain.experiments import biological_motion
from staunlabor.domain.experiments import cyclotron
from staunlabor.domain.experiments import drake_equation
from staunlabor.domain.experiments import egg_spin
from staunlabor.domain.experiments import electric_bell
from staunlabor.domain.experiments import electrocardiogram
from staunlabor.domain.experiments import electroplating
from staunlabor.domain.experiments import flapping_flag
from staunlabor.domain.experiments import fosbury_flop
from staunlabor.domain.experiments import fermi_pasta_ulam
from staunlabor.domain.experiments import flash_memory
from staunlabor.domain.experiments import fluorescent_tube
from staunlabor.domain.experiments import forgetting_curve
from staunlabor.domain.experiments import gas_condensation
from staunlabor.domain.experiments import gas_thermometer
from staunlabor.domain.experiments import golf_swing
from staunlabor.domain.experiments import gravity_tunnel
from staunlabor.domain.experiments import guitar_frets
from staunlabor.domain.experiments import gyro_car
from staunlabor.domain.experiments import hammer_throw
from staunlabor.domain.experiments import hard_disk
from staunlabor.domain.experiments import hearing_range
from staunlabor.domain.experiments import heavy_water
from staunlabor.domain.experiments import hundred_drawers
from staunlabor.domain.experiments import hurricane_eye
from staunlabor.domain.experiments import indigo_vat
from staunlabor.domain.experiments import iodine_clock
from staunlabor.domain.experiments import iron_handwarmer
from staunlabor.domain.experiments import juggling_theorem
from staunlabor.domain.experiments import kelvin_wake
from staunlabor.domain.experiments import laplace_resonance
from staunlabor.domain.experiments import lottery_odds
from staunlabor.domain.experiments import lunar_laser_ranging
from staunlabor.domain.experiments import mercury_perihelion
from staunlabor.domain.experiments import mirror_reversal
from staunlabor.domain.experiments import molecular_speeds
from staunlabor.domain.experiments import moon_illusion
from staunlabor.domain.experiments import moseley_law
from staunlabor.domain.experiments import motion_silencing
from staunlabor.domain.experiments import moving_sofa
from staunlabor.domain.experiments import natural_trumpet
from staunlabor.domain.experiments import neutron_star_matter
from staunlabor.domain.experiments import oberth_effect
from staunlabor.domain.experiments import overtone_singing
from staunlabor.domain.experiments import peltier_cooler
from staunlabor.domain.experiments import periodical_cicadas
from staunlabor.domain.experiments import peripheral_drift
from staunlabor.domain.experiments import picture_gaze
from staunlabor.domain.experiments import pitch_detection
from staunlabor.domain.experiments import precedence_effect
from staunlabor.domain.experiments import quantum_zeno
from staunlabor.domain.experiments import railway_wheelset
from staunlabor.domain.experiments import reverse_sprinkler
from staunlabor.domain.experiments import rotating_habitat
from staunlabor.domain.experiments import ruler_buzz
from staunlabor.domain.experiments import sea_sounding
from staunlabor.domain.experiments import semicircular_canals
from staunlabor.domain.experiments import shattering_glass
from staunlabor.domain.experiments import shortest_path
from staunlabor.domain.experiments import simmering_kettle
from staunlabor.domain.experiments import simpson_paradox
from staunlabor.domain.experiments import stellar_occultation
from staunlabor.domain.experiments import step_voltage
from staunlabor.domain.experiments import stepper_motor
from staunlabor.domain.experiments import stethoscope
from staunlabor.domain.experiments import string_telephone
from staunlabor.domain.experiments import subitizing
from staunlabor.domain.experiments import superball_bounce
from staunlabor.domain.experiments import supercapacitor
from staunlabor.domain.experiments import supercooled_water
from staunlabor.domain.experiments import supercritical_decaf
from staunlabor.domain.experiments import taut_line
from staunlabor.domain.experiments import three_phase
from staunlabor.domain.experiments import trampoline
from staunlabor.domain.experiments import troxler_fading
from staunlabor.domain.experiments import twelve_coins
from staunlabor.domain.experiments import two_threads
from staunlabor.domain.experiments import two_way_switching
from staunlabor.domain.experiments import visual_crowding
from staunlabor.domain.experiments import wave_power_buoy
from staunlabor.domain.experiments import wifi_dead_spot
from staunlabor.domain.experiments import whistling_kettle
from staunlabor.domain.experiments import zeeman_splitting
from staunlabor.domain.experiments import zero_knowledge
from staunlabor.domain.schemas.experiments import AttentionblinkIn
from staunlabor.domain.schemas.experiments import BakingpowderIn
from staunlabor.domain.schemas.experiments import BeerfoamIn
from staunlabor.domain.schemas.experiments import CicadasIn
from staunlabor.domain.schemas.experiments import ClotheslineIn
from staunlabor.domain.schemas.experiments import CoastlineIn
from staunlabor.domain.schemas.experiments import CoffeeringIn
from staunlabor.domain.schemas.experiments import CondensingIn
from staunlabor.domain.schemas.experiments import CosmicglowIn
from staunlabor.domain.schemas.experiments import CrowdingIn
from staunlabor.domain.schemas.experiments import CupphoneIn
from staunlabor.domain.schemas.experiments import CyclotronIn
from staunlabor.domain.schemas.experiments import DecafIn
from staunlabor.domain.schemas.experiments import DiamondIn
from staunlabor.domain.schemas.experiments import DizzyIn
from staunlabor.domain.schemas.experiments import DoorbellIn
from staunlabor.domain.schemas.experiments import DrakeIn
from staunlabor.domain.schemas.experiments import DriftillusionIn
from staunlabor.domain.schemas.experiments import EasterIn
from staunlabor.domain.schemas.experiments import EcgIn
from staunlabor.domain.schemas.experiments import EchosounderIn
from staunlabor.domain.schemas.experiments import EggspinIn
from staunlabor.domain.schemas.experiments import ElectroplatingIn
from staunlabor.domain.schemas.experiments import FlagIn
from staunlabor.domain.schemas.experiments import FlashmemoryIn
from staunlabor.domain.schemas.experiments import ForgettingIn
from staunlabor.domain.schemas.experiments import FollowinggazeIn
from staunlabor.domain.schemas.experiments import FpuIn
from staunlabor.domain.schemas.experiments import FretsIn
from staunlabor.domain.schemas.experiments import FuseIn
from staunlabor.domain.schemas.experiments import GasspeedsIn
from staunlabor.domain.schemas.experiments import GasthermometerIn
from staunlabor.domain.schemas.experiments import GlancecountIn
from staunlabor.domain.schemas.experiments import GlassbreakIn
from staunlabor.domain.schemas.experiments import GolfswingIn
from staunlabor.domain.schemas.experiments import GravitytunnelIn
from staunlabor.domain.schemas.experiments import GyrocarIn
from staunlabor.domain.schemas.experiments import HammerthrowIn
from staunlabor.domain.schemas.experiments import HandwarmerIn
from staunlabor.domain.schemas.experiments import HarddiskIn
from staunlabor.domain.schemas.experiments import HearingageIn
from staunlabor.domain.schemas.experiments import HeavywaterIn
from staunlabor.domain.schemas.experiments import HighjumpIn
from staunlabor.domain.schemas.experiments import HundredprisonersIn
from staunlabor.domain.schemas.experiments import HurricaneIn
from staunlabor.domain.schemas.experiments import IndigoIn
from staunlabor.domain.schemas.experiments import IodineclockIn
from staunlabor.domain.schemas.experiments import JugglingIn
from staunlabor.domain.schemas.experiments import KettlesongIn
from staunlabor.domain.schemas.experiments import KettlewhistleIn
from staunlabor.domain.schemas.experiments import KrakatoaIn
from staunlabor.domain.schemas.experiments import LotteryIn
from staunlabor.domain.schemas.experiments import MicrophoneIn
from staunlabor.domain.schemas.experiments import MirrorswapIn
from staunlabor.domain.schemas.experiments import MoonillusionIn
from staunlabor.domain.schemas.experiments import MoonmirrorIn
from staunlabor.domain.schemas.experiments import MoonresonanceIn
from staunlabor.domain.schemas.experiments import MoseleyIn
from staunlabor.domain.schemas.experiments import MotionsilenceIn
from staunlabor.domain.schemas.experiments import NeutronstarIn
from staunlabor.domain.schemas.experiments import OberthIn
from staunlabor.domain.schemas.experiments import OvertonesingIn
from staunlabor.domain.schemas.experiments import PeltierIn
from staunlabor.domain.schemas.experiments import PerihelionIn
from staunlabor.domain.schemas.experiments import PitchfinderIn
from staunlabor.domain.schemas.experiments import PointwalkerIn
from staunlabor.domain.schemas.experiments import PrecedenceIn
from staunlabor.domain.schemas.experiments import QuantumzenoIn
from staunlabor.domain.schemas.experiments import RailwheelIn
from staunlabor.domain.schemas.experiments import RoutefinderIn
from staunlabor.domain.schemas.experiments import RulerbuzzIn
from staunlabor.domain.schemas.experiments import ShipwakeIn
from staunlabor.domain.schemas.experiments import SimpsonIn
from staunlabor.domain.schemas.experiments import SofaIn
from staunlabor.domain.schemas.experiments import SolitonIn
from staunlabor.domain.schemas.experiments import SpinhabitatIn
from staunlabor.domain.schemas.experiments import SprinklerIn
from staunlabor.domain.schemas.experiments import StaircaseswitchIn
from staunlabor.domain.schemas.experiments import StarcoverIn
from staunlabor.domain.schemas.experiments import SteppermotorIn
from staunlabor.domain.schemas.experiments import StepvoltageIn
from staunlabor.domain.schemas.experiments import StethoscopeIn
from staunlabor.domain.schemas.experiments import SuperballIn
from staunlabor.domain.schemas.experiments import SupercapacitorIn
from staunlabor.domain.schemas.experiments import SupercoolingIn
from staunlabor.domain.schemas.experiments import ThreephaseIn
from staunlabor.domain.schemas.experiments import TrampolineIn
from staunlabor.domain.schemas.experiments import TroxlerIn
from staunlabor.domain.schemas.experiments import TrumpetIn
from staunlabor.domain.schemas.experiments import TubelightIn
from staunlabor.domain.schemas.experiments import TwelvecoinsIn
from staunlabor.domain.schemas.experiments import TwostreamsIn
from staunlabor.domain.schemas.experiments import VentriloquistIn
from staunlabor.domain.schemas.experiments import WatchbalanceIn
from staunlabor.domain.schemas.experiments import WavepowerIn
from staunlabor.domain.schemas.experiments import WeldingIn
from staunlabor.domain.schemas.experiments import WhichthreadIn
from staunlabor.domain.schemas.experiments import WifiholeIn
from staunlabor.domain.schemas.experiments import ZeemanIn
from staunlabor.domain.schemas.experiments import ZeroknowledgeIn

TWENTYSECOND_DEFAULTS: dict[str, object] = {
    # The twenty-second series.
    "railwheel": RailwheelIn.model_validate(
        {**asdict(railway_wheelset.Setup()), "speed_kmh": railway_wheelset.START_KMH}
    ),
    "followinggaze": FollowinggazeIn.model_validate(asdict(picture_gaze.Visit())),
    "sprinkler": SprinklerIn.model_validate(asdict(reverse_sprinkler.Run())),
    "steppermotor": SteppermotorIn.model_validate(asdict(stepper_motor.Setup())),
    "hurricane": HurricaneIn.model_validate(asdict(hurricane_eye.Storm())),
    "golfswing": GolfswingIn.model_validate(asdict(golf_swing.Swing())),
    "gyrocar": GyrocarIn.model_validate(asdict(gyro_car.Drive())),
    "hammerthrow": HammerthrowIn.model_validate(asdict(hammer_throw.Throw())),
    "spinhabitat": SpinhabitatIn.model_validate(asdict(rotating_habitat.Setup())),
    "gravitytunnel": GravitytunnelIn.model_validate(asdict(gravity_tunnel.Setup())),
    "dizzy": DizzyIn.model_validate(asdict(semicircular_canals.Spin())),
    "superball": SuperballIn.model_validate(asdict(superball_bounce.Throw())),
    "wifihole": WifiholeIn.model_validate(asdict(wifi_dead_spot.Setup())),
    "troxler": TroxlerIn.model_validate(asdict(troxler_fading.Ring())),
    "driftillusion": DriftillusionIn.model_validate(
        {**asdict(peripheral_drift.Pattern()), "turn_deg_s": peripheral_drift.MEASURED_DEG_S}
    ),
    "eggspin": EggspinIn.model_validate(asdict(egg_spin.Egg())),
    "electroplating": ElectroplatingIn.model_validate(asdict(electroplating.Bath())),
    "moonillusion": MoonillusionIn.model_validate(asdict(moon_illusion.Moon())),
    "perihelion": PerihelionIn.model_validate(asdict(mercury_perihelion.Causes())),
    "attentionblink": AttentionblinkIn.model_validate(asdict(attentional_blink.Setup())),
    "ventriloquist": VentriloquistIn.model_validate(asdict(cue_combination.Stage())),
    "twostreams": TwostreamsIn.model_validate(asdict(auditory_streaming.Tune())),
    "pointwalker": PointwalkerIn.model_validate(asdict(biological_motion.Show())),
    "crowding": CrowdingIn.model_validate(asdict(visual_crowding.Setup())),
    "cyclotron": CyclotronIn.model_validate(asdict(cyclotron.Machine())),
    "motionsilence": MotionsilenceIn.model_validate(asdict(motion_silencing.Ring())),
    "forgetting": ForgettingIn.model_validate(asdict(forgetting_curve.Plan())),
    "fuse": FuseIn.model_validate(asdict(blowing_fuse.Setup())),
    "peltier": PeltierIn.model_validate(asdict(peltier_cooler.Setup())),
    "kettlesong": KettlesongIn.model_validate(asdict(simmering_kettle.Setup())),
    "hearingage": HearingageIn.model_validate(asdict(hearing_range.Tone())),
    "harddisk": HarddiskIn.model_validate(asdict(hard_disk.Setup())),
    "glancecount": GlancecountIn.model_validate(asdict(subitizing.Setup())),
    "precedence": PrecedenceIn.model_validate(asdict(precedence_effect.Echo())),
    "staircaseswitch": StaircaseswitchIn.model_validate(asdict(two_way_switching.Setup())),
    "threephase": ThreephaseIn.model_validate(asdict(three_phase.Setup())),
    "tubelight": TubelightIn.model_validate(asdict(fluorescent_tube.Tube())),
    "stepvoltage": StepvoltageIn.model_validate(asdict(step_voltage.Stance())),
    "supercapacitor": SupercapacitorIn.model_validate(asdict(supercapacitor.Setup())),
    "microphone": MicrophoneIn.model_validate(asdict(condenser_microphone.Setup())),
    "flashmemory": FlashmemoryIn.model_validate(asdict(flash_memory.Cell())),
    "ecg": EcgIn.model_validate(asdict(electrocardiogram.Setup())),
    "doorbell": DoorbellIn.model_validate(asdict(electric_bell.Bell())),
    "kettlewhistle": KettlewhistleIn.model_validate(asdict(whistling_kettle.Whistle())),
    "welding": WeldingIn.model_validate(asdict(arc_welding.Setup())),
    "frets": FretsIn.model_validate(asdict(guitar_frets.Setup())),
    "echosounder": EchosounderIn.model_validate(asdict(sea_sounding.Sounding())),
    "stethoscope": StethoscopeIn.model_validate(asdict(stethoscope.Listening())),
    "overtonesing": OvertonesingIn.model_validate(asdict(overtone_singing.Song())),
    "trumpet": TrumpetIn.model_validate(asdict(natural_trumpet.Horn())),
    "pitchfinder": PitchfinderIn.model_validate(asdict(pitch_detection.Setup())),
    "cupphone": CupphoneIn.model_validate(asdict(string_telephone.Phone())),
    "gasspeeds": GasspeedsIn.model_validate(asdict(molecular_speeds.Setup())),
    "gasthermometer": GasthermometerIn.model_validate(asdict(gas_thermometer.Setup())),
    "glassbreak": GlassbreakIn.model_validate(asdict(shattering_glass.Song())),
    "drake": DrakeIn.model_validate({**asdict(drake_equation.Guess()), "spread": drake_equation.SPREAD}),
    "rulerbuzz": RulerbuzzIn.model_validate(asdict(ruler_buzz.Ruler())),
    "wavepower": WavepowerIn.model_validate(asdict(wave_power_buoy.Buoy())),
    "starcover": StarcoverIn.model_validate(asdict(stellar_occultation.Setup())),
    "oberth": OberthIn.model_validate(asdict(oberth_effect.Setup())),
    "cosmicglow": CosmicglowIn.model_validate(asdict(cosmic_background.Look())),
    "krakatoa": KrakatoaIn.model_validate(asdict(atmospheric_pulse.Setup())),
    "moonresonance": MoonresonanceIn.model_validate(asdict(laplace_resonance.Setup())),
    "moonmirror": MoonmirrorIn.model_validate(asdict(lunar_laser_ranging.Link())),
    "easter": EasterIn.model_validate(asdict(computus.Easter())),
    "flag": FlagIn.model_validate(asdict(flapping_flag.Flag())),
    "watchbalance": WatchbalanceIn.model_validate(asdict(balance_wheel.Watch())),
    "neutronstar": NeutronstarIn.model_validate(asdict(neutron_star_matter.Star())),
    "moseley": MoseleyIn.model_validate(asdict(moseley_law.Ladder())),
    "fpu": FpuIn.model_validate(asdict(fermi_pasta_ulam.Chain())),
    "trampoline": TrampolineIn.model_validate(asdict(trampoline.Jumper())),
    "soliton": SolitonIn.model_validate(asdict(canal_soliton.Setup())),
    "zeeman": ZeemanIn.model_validate(asdict(zeeman_splitting.Spot())),
    "cicadas": CicadasIn.model_validate(asdict(periodical_cicadas.Cicadas())),
    "hundredprisoners": HundredprisonersIn.model_validate(asdict(hundred_drawers.Setup())),
    "diamond": DiamondIn.model_validate(asdict(carbon_forms.Piece())),
    "quantumzeno": QuantumzenoIn.model_validate(asdict(quantum_zeno.Setup())),
    "routefinder": RoutefinderIn.model_validate({**asdict(shortest_path.Setup()), "closed": []}),
    "bakingpowder": BakingpowderIn.model_validate(asdict(baking_powder.Cake())),
    "iodineclock": IodineclockIn.model_validate(asdict(iodine_clock.Setup())),
    "coastline": CoastlineIn.model_validate(asdict(coastline_length.Setup())),
    "coffeering": CoffeeringIn.model_validate(asdict(coffee_ring.Drop())),
    "heavywater": HeavywaterIn.model_validate(asdict(heavy_water.Glass())),
    "indigo": IndigoIn.model_validate(asdict(indigo_vat.Vat())),
    "beerfoam": BeerfoamIn.model_validate(asdict(beer_foam.Setup())),
    "handwarmer": HandwarmerIn.model_validate(asdict(iron_handwarmer.Bag())),
    "condensing": CondensingIn.model_validate(asdict(gas_condensation.Setup())),
    "juggling": JugglingIn.model_validate(asdict(juggling_theorem.Setup())),
    "supercooling": SupercoolingIn.model_validate(asdict(supercooled_water.Setup())),
    "whichthread": WhichthreadIn.model_validate(asdict(two_threads.Pull())),
    "highjump": HighjumpIn.model_validate(asdict(fosbury_flop.Jump())),
    "decaf": DecafIn.model_validate(asdict(supercritical_decaf.Tank())),
    "clothesline": ClotheslineIn.model_validate(asdict(taut_line.Line())),
    "lottery": LotteryIn.model_validate(asdict(lottery_odds.Tip())),
    "simpson": SimpsonIn.model_validate(asdict(simpson_paradox.Mix())),
    "zeroknowledge": ZeroknowledgeIn.model_validate(asdict(zero_knowledge.Setup())),
    "twelvecoins": TwelvecoinsIn.model_validate(asdict(twelve_coins.Setup())),
    "sofa": SofaIn.model_validate(asdict(moving_sofa.Setup())),
    "mirrorswap": MirrorswapIn.model_validate(asdict(mirror_reversal.Pose())),
    "shipwake": ShipwakeIn.model_validate(asdict(kelvin_wake.Setup())),
}
