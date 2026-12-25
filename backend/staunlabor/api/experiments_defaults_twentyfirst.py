"""The twenty-first series' entries of ``/experiments/defaults``.

A file of its own, as the twentieth's, because the others are near the size limit of
600 code lines: the same catalogue, one entry per exhibit, built once at import, merged
into ``DEFAULTS`` in ``experiments_defaults``. A new exhibit adds its entry here, not there.
"""

from __future__ import annotations

# The twenty-first series' modules: `from staunlabor.domain.experiments import <module>`, a line each.
from dataclasses import asdict

from staunlabor.domain.experiments import activated_carbon
from staunlabor.domain.experiments import adaptive_optics
from staunlabor.domain.experiments import aeolian_tone
from staunlabor.domain.experiments import aluminium_smelting
from staunlabor.domain.experiments import anamorphic_floor
from staunlabor.domain.experiments import aperture_problem
from staunlabor.domain.experiments import asteroid_spin_limit
from staunlabor.domain.experiments import atmospheric_escape
from staunlabor.domain.experiments import ball_on_finger
from staunlabor.domain.experiments import balloon_in_car
from staunlabor.domain.experiments import banana_dose
from staunlabor.domain.experiments import bicycle_dynamo
from staunlabor.domain.experiments import bird_on_wire
from staunlabor.domain.experiments import bowling_hook
from staunlabor.domain.experiments import bubble_raft
from staunlabor.domain.experiments import cable_echo
from staunlabor.domain.experiments import camera_flash
from staunlabor.domain.experiments import candle_oscillator
from staunlabor.domain.experiments import cavendish_balance
from staunlabor.domain.experiments import chalk_squeak
from staunlabor.domain.experiments import chilli_heat
from staunlabor.domain.experiments import circadian_clock
from staunlabor.domain.experiments import co2_vibration
from staunlabor.domain.experiments import continuity_illusion
from staunlabor.domain.experiments import cochlear_implant
from staunlabor.domain.experiments import colour_constancy
from staunlabor.domain.experiments import contrast_sensitivity
from staunlabor.domain.experiments import cycloidal_pendulum
from staunlabor.domain.experiments import doppler_ultrasound
from staunlabor.domain.experiments import dram_refresh
from staunlabor.domain.experiments import dry_ice
from staunlabor.domain.experiments import earth_bulge
from staunlabor.domain.experiments import einstein_de_haas
from staunlabor.domain.experiments import einstein_hat
from staunlabor.domain.experiments import electric_eel
from staunlabor.domain.experiments import element_origin
from staunlabor.domain.experiments import emulsion
from staunlabor.domain.experiments import ensemble_forecast
from staunlabor.domain.experiments import enso_oscillator
from staunlabor.domain.experiments import equal_loudness
from staunlabor.domain.experiments import fan_and_sail
from staunlabor.domain.experiments import franck_hertz
from staunlabor.domain.experiments import gelatin_gel
from staunlabor.domain.experiments import geomagnetic_storm
from staunlabor.domain.experiments import glass_transition
from staunlabor.domain.experiments import glugging_bottle
from staunlabor.domain.experiments import gong_shimmer
from staunlabor.domain.experiments import guitar_pickup
from staunlabor.domain.experiments import habitable_zone
from staunlabor.domain.experiments import horn_loudspeaker
from staunlabor.domain.experiments import house_of_cards
from staunlabor.domain.experiments import illusory_contours
from staunlabor.domain.experiments import inspection_paradox
from staunlabor.domain.experiments import io_tides
from staunlabor.domain.experiments import ionic_wind
from staunlabor.domain.experiments import kettledrum
from staunlabor.domain.experiments import knuckle_crack
from staunlabor.domain.experiments import lake_seiche
from staunlabor.domain.experiments import leap_year
from staunlabor.domain.experiments import match_ignition
from staunlabor.domain.experiments import maxwell_demon
from staunlabor.domain.experiments import melting_crystal
from staunlabor.domain.experiments import mental_rotation
from staunlabor.domain.experiments import minimax
from staunlabor.domain.experiments import motorbike_wheelie
from staunlabor.domain.experiments import neptune_discovery
from staunlabor.domain.experiments import object_tracking
from staunlabor.domain.experiments import open_fridge
from staunlabor.domain.experiments import orbital_rendezvous
from staunlabor.domain.experiments import parallel_parking
from staunlabor.domain.experiments import phase_dimmer
from staunlabor.domain.experiments import picture_hanging
from staunlabor.domain.experiments import piezo_igniter
from staunlabor.domain.experiments import quantum_teleportation
from staunlabor.domain.experiments import regenerative_braking
from staunlabor.domain.experiments import reverse_osmosis
from staunlabor.domain.experiments import ruler_drop
from staunlabor.domain.experiments import secret_sharing
from staunlabor.domain.experiments import silver_tarnish
from staunlabor.domain.experiments import singers_formant
from staunlabor.domain.experiments import singing_ice
from staunlabor.domain.experiments import size_weight
from staunlabor.domain.experiments import somatogravic_illusion
from staunlabor.domain.experiments import somersault_tuck
from staunlabor.domain.experiments import sound_induced_flash
from staunlabor.domain.experiments import spin_launch
from staunlabor.domain.experiments import star_trails
from staunlabor.domain.experiments import stereo_panning
from staunlabor.domain.experiments import sun_synchronous_orbit
from staunlabor.domain.experiments import survivorship_bias
from staunlabor.domain.experiments import tears_of_wine
from staunlabor.domain.experiments import tesla_coil
from staunlabor.domain.experiments import tether_winding
from staunlabor.domain.experiments import thermocouple
from staunlabor.domain.experiments import touch_tones
from staunlabor.domain.experiments import tumbling_toast
from staunlabor.domain.experiments import uranium_chain
from staunlabor.domain.experiments import visual_search
from staunlabor.domain.experiments import water_hammer
from staunlabor.domain.experiments import yoyo_despin
from staunlabor.domain.schemas.experiments import ActivecarbonIn
from staunlabor.domain.schemas.experiments import AdaptivemirrorIn
from staunlabor.domain.schemas.experiments import AeolianIn
from staunlabor.domain.schemas.experiments import AirlessIn
from staunlabor.domain.schemas.experiments import AluminiumIn
from staunlabor.domain.schemas.experiments import BananaIn
from staunlabor.domain.schemas.experiments import BarberpoleIn
from staunlabor.domain.schemas.experiments import BikedynamoIn
from staunlabor.domain.schemas.experiments import BirdwireIn
from staunlabor.domain.schemas.experiments import BloodflowIn
from staunlabor.domain.schemas.experiments import BowlinghookIn
from staunlabor.domain.schemas.experiments import BubbleraftIn
from staunlabor.domain.schemas.experiments import BuswaitIn
from staunlabor.domain.schemas.experiments import CableechoIn
from staunlabor.domain.schemas.experiments import CandlesyncIn
from staunlabor.domain.schemas.experiments import CarballoonIn
from staunlabor.domain.schemas.experiments import CarbondioxideIn
from staunlabor.domain.schemas.experiments import CardhouseIn
from staunlabor.domain.schemas.experiments import ChalksqueakIn
from staunlabor.domain.schemas.experiments import ChilliIn
from staunlabor.domain.schemas.experiments import ContrastchartIn
from staunlabor.domain.schemas.experiments import CycloidpendulumIn
from staunlabor.domain.schemas.experiments import DecaychainIn
from staunlabor.domain.schemas.experiments import DespinIn
from staunlabor.domain.schemas.experiments import DimmerIn
from staunlabor.domain.schemas.experiments import DockingIn
from staunlabor.domain.schemas.experiments import DramIn
from staunlabor.domain.schemas.experiments import DryiceIn
from staunlabor.domain.schemas.experiments import DtmfIn
from staunlabor.domain.schemas.experiments import EarthbulgeIn
from staunlabor.domain.schemas.experiments import EinsteindehaasIn
from staunlabor.domain.schemas.experiments import ElectriceelIn
from staunlabor.domain.schemas.experiments import ElninoIn
from staunlabor.domain.schemas.experiments import EqualloudIn
from staunlabor.domain.schemas.experiments import FalseclimbIn
from staunlabor.domain.schemas.experiments import FanboatIn
from staunlabor.domain.schemas.experiments import FindredIn
from staunlabor.domain.schemas.experiments import FingerballIn
from staunlabor.domain.schemas.experiments import FlashchargeIn
from staunlabor.domain.schemas.experiments import ForecastIn
from staunlabor.domain.schemas.experiments import FranckhertzIn
from staunlabor.domain.schemas.experiments import FridgeopenIn
from staunlabor.domain.schemas.experiments import GluggingIn
from staunlabor.domain.schemas.experiments import GoldilocksIn
from staunlabor.domain.schemas.experiments import GoldoriginIn
from staunlabor.domain.schemas.experiments import GongIn
from staunlabor.domain.schemas.experiments import GuitarpickupIn
from staunlabor.domain.schemas.experiments import HattileIn
from staunlabor.domain.schemas.experiments import IllusorytriangleIn
from staunlabor.domain.schemas.experiments import ImplantIn
from staunlabor.domain.schemas.experiments import IoIn
from staunlabor.domain.schemas.experiments import IonwindIn
from staunlabor.domain.schemas.experiments import JellyIn
from staunlabor.domain.schemas.experiments import JetlagIn
from staunlabor.domain.schemas.experiments import KnucklecrackIn
from staunlabor.domain.schemas.experiments import LakeiceIn
from staunlabor.domain.schemas.experiments import LeapyearIn
from staunlabor.domain.schemas.experiments import MatchstickIn
from staunlabor.domain.schemas.experiments import MaxwelldemonIn
from staunlabor.domain.schemas.experiments import MayonnaiseIn
from staunlabor.domain.schemas.experiments import MegaphoneIn
from staunlabor.domain.schemas.experiments import MeltingIn
from staunlabor.domain.schemas.experiments import MentalrotationIn
from staunlabor.domain.schemas.experiments import NeptuneIn
from staunlabor.domain.schemas.experiments import ParkingIn
from staunlabor.domain.schemas.experiments import PicturenailsIn
from staunlabor.domain.schemas.experiments import PiezolighterIn
from staunlabor.domain.schemas.experiments import PlaneholesIn
from staunlabor.domain.schemas.experiments import RubblepileIn
from staunlabor.domain.schemas.experiments import RecuperationIn
from staunlabor.domain.schemas.experiments import RulerdropIn
from staunlabor.domain.schemas.experiments import SeawaterIn
from staunlabor.domain.schemas.experiments import SecretshareIn
from staunlabor.domain.schemas.experiments import SeicheIn
from staunlabor.domain.schemas.experiments import SilverIn
from staunlabor.domain.schemas.experiments import SingersformantIn
from staunlabor.domain.schemas.experiments import SizeweightIn
from staunlabor.domain.schemas.experiments import SolarstormIn
from staunlabor.domain.schemas.experiments import SomersaultIn
from staunlabor.domain.schemas.experiments import SoundflashIn
from staunlabor.domain.schemas.experiments import SpinlaunchIn
from staunlabor.domain.schemas.experiments import StartrailsIn
from staunlabor.domain.schemas.experiments import StereoIn
from staunlabor.domain.schemas.experiments import StreetpaintingIn
from staunlabor.domain.schemas.experiments import SunsyncIn
from staunlabor.domain.schemas.experiments import TeleportationIn
from staunlabor.domain.schemas.experiments import TeslacoilIn
from staunlabor.domain.schemas.experiments import TetherballIn
from staunlabor.domain.schemas.experiments import ThedressIn
from staunlabor.domain.schemas.experiments import ThermocoupleIn
from staunlabor.domain.schemas.experiments import TictactoeIn
from staunlabor.domain.schemas.experiments import TimpaniIn
from staunlabor.domain.schemas.experiments import ToastIn
from staunlabor.domain.schemas.experiments import TonethroughnoiseIn
from staunlabor.domain.schemas.experiments import TrackballsIn
from staunlabor.domain.schemas.experiments import WaterhammerIn
from staunlabor.domain.schemas.experiments import WeighearthIn
from staunlabor.domain.schemas.experiments import WheelieIn
from staunlabor.domain.schemas.experiments import WindowglassIn
from staunlabor.domain.schemas.experiments import WineglassIn

TWENTYFIRST_DEFAULTS: dict[str, object] = {
    # The twenty-first series.
    "carballoon": CarballoonIn.model_validate(asdict(balloon_in_car.Drive())),
    "carbondioxide": CarbondioxideIn.model_validate(asdict(co2_vibration.Light())),
    "mayonnaise": MayonnaiseIn.model_validate(asdict(emulsion.Bowl())),
    "airless": AirlessIn.model_validate(asdict(atmospheric_escape.Gas())),
    "goldilocks": GoldilocksIn.model_validate(asdict(habitable_zone.World())),
    "teslacoil": TeslacoilIn.model_validate(asdict(tesla_coil.Build())),
    "mentalrotation": MentalrotationIn.model_validate(asdict(mental_rotation.Pair())),
    "rubblepile": RubblepileIn.model_validate(asdict(asteroid_spin_limit.Asteroid())),
    "falseclimb": FalseclimbIn.model_validate(asdict(somatogravic_illusion.Flight())),
    "bikedynamo": BikedynamoIn.model_validate(asdict(bicycle_dynamo.Ride())),
    "recuperation": RecuperationIn.model_validate(asdict(regenerative_braking.Pass())),
    "wheelie": WheelieIn.model_validate(
        {**asdict(motorbike_wheelie.Machine()), "push_ms2": motorbike_wheelie.START_MS2}
    ),
    "fingerball": FingerballIn.model_validate(asdict(ball_on_finger.Setup())),
    "bowlinghook": BowlinghookIn.model_validate(asdict(bowling_hook.Throw())),
    "tetherball": TetherballIn.model_validate(asdict(tether_winding.Setup())),
    "cycloidpendulum": CycloidpendulumIn.model_validate(asdict(cycloidal_pendulum.Setup())),
    "soundflash": SoundflashIn.model_validate(asdict(sound_induced_flash.Trial())),
    "despin": DespinIn.model_validate(asdict(yoyo_despin.Setup())),
    "somersault": SomersaultIn.model_validate(asdict(somersault_tuck.Diver())),
    "toast": ToastIn.model_validate(asdict(tumbling_toast.Toast())),
    "earthbulge": EarthbulgeIn.model_validate(asdict(earth_bulge.Ball())),
    "spinlaunch": SpinlaunchIn.model_validate(asdict(spin_launch.Sling())),
    "einsteindehaas": EinsteindehaasIn.model_validate(asdict(einstein_de_haas.Rod())),
    "electriceel": ElectriceelIn.model_validate(asdict(electric_eel.Eel())),
    "sizeweight": SizeweightIn.model_validate(asdict(size_weight.Boxes())),
    "chilli": ChilliIn.model_validate(asdict(chilli_heat.Mouth())),
    "megaphone": MegaphoneIn.model_validate(asdict(horn_loudspeaker.Funnel())),
    "thedress": ThedressIn.model_validate(asdict(colour_constancy.Lamp())),
    "contrastchart": ContrastchartIn.model_validate(asdict(contrast_sensitivity.Setup())),
    "equalloud": EqualloudIn.model_validate(asdict(equal_loudness.Knob())),
    "sunsync": SunsyncIn.model_validate(asdict(sun_synchronous_orbit.Orbit())),
    "findred": FindredIn.model_validate(asdict(visual_search.Search())),
    "barberpole": BarberpoleIn.model_validate(asdict(aperture_problem.Setup())),
    "streetpainting": StreetpaintingIn.model_validate(asdict(anamorphic_floor.Painting())),
    "illusorytriangle": IllusorytriangleIn.model_validate(asdict(illusory_contours.Discs())),
    "trackballs": TrackballsIn.model_validate(asdict(object_tracking.Setup())),
    "birdwire": BirdwireIn.model_validate(asdict(bird_on_wire.Perch())),
    "solarstorm": SolarstormIn.model_validate(asdict(geomagnetic_storm.Storm())),
    "dimmer": DimmerIn.model_validate(asdict(phase_dimmer.Dimmer())),
    "piezolighter": PiezolighterIn.model_validate(asdict(piezo_igniter.Strike())),
    "dram": DramIn.model_validate(asdict(dram_refresh.Memory())),
    "aluminium": AluminiumIn.model_validate(asdict(aluminium_smelting.Cell())),
    "tonethroughnoise": TonethroughnoiseIn.model_validate(asdict(continuity_illusion.Setup())),
    "singersformant": SingersformantIn.model_validate(asdict(singers_formant.Setup())),
    "rulerdrop": RulerdropIn.model_validate(asdict(ruler_drop.Drop())),
    "flashcharge": FlashchargeIn.model_validate(asdict(camera_flash.Flash())),
    "guitarpickup": GuitarpickupIn.model_validate(asdict(guitar_pickup.Setup())),
    "cableecho": CableechoIn.model_validate(asdict(cable_echo.Line())),
    "bloodflow": BloodflowIn.model_validate(asdict(doppler_ultrasound.Setup())),
    "thermocouple": ThermocoupleIn.model_validate(asdict(thermocouple.Couple())),
    "timpani": TimpaniIn.model_validate(asdict(kettledrum.Drum())),
    "gong": GongIn.model_validate(asdict(gong_shimmer.Stroke())),
    "ionwind": IonwindIn.model_validate(asdict(ionic_wind.Blower())),
    "aeolian": AeolianIn.model_validate(asdict(aeolian_tone.Wire())),
    "dtmf": DtmfIn.model_validate(asdict(touch_tones.Press())),
    "lakeice": LakeiceIn.model_validate(asdict(singing_ice.Crack())),
    "implant": ImplantIn.model_validate({"sound": "tune"} | asdict(cochlear_implant.Setup())),
    "docking": DockingIn.model_validate(asdict(orbital_rendezvous.Approach())),
    "stereo": StereoIn.model_validate(asdict(stereo_panning.Stereo())),
    "chalksqueak": ChalksqueakIn.model_validate(asdict(chalk_squeak.Chalk())),
    "startrails": StartrailsIn.model_validate(asdict(star_trails.Watch())),
    "io": IoIn.model_validate(asdict(io_tides.Moon())),
    "goldorigin": GoldoriginIn.model_validate(asdict(element_origin.Shower())),
    "knucklecrack": KnucklecrackIn.model_validate(asdict(knuckle_crack.Joint())),
    "adaptivemirror": AdaptivemirrorIn.model_validate(asdict(adaptive_optics.Setup())),
    "leapyear": LeapyearIn.model_validate(asdict(leap_year.Calendar())),
    "neptune": NeptuneIn.model_validate(asdict(neptune_discovery.Planet())),
    "jetlag": JetlagIn.model_validate(asdict(circadian_clock.Clock())),
    "candlesync": CandlesyncIn.model_validate(asdict(candle_oscillator.Setup())),
    "weighearth": WeighearthIn.model_validate(asdict(cavendish_balance.Balance())),
    "secretshare": SecretshareIn.model_validate(asdict(secret_sharing.Safe())),
    "seiche": SeicheIn.model_validate(asdict(lake_seiche.Lake())),
    "glugging": GluggingIn.model_validate(asdict(glugging_bottle.Bottle())),
    "elnino": ElninoIn.model_validate(asdict(enso_oscillator.Sea())),
    "decaychain": DecaychainIn.model_validate(asdict(uranium_chain.Sample())),
    "teleportation": TeleportationIn.model_validate(asdict(quantum_teleportation.Sending())),
    "franckhertz": FranckhertzIn.model_validate(asdict(franck_hertz.Tube())),
    "windowglass": WindowglassIn.model_validate(asdict(glass_transition.Pane())),
    "melting": MeltingIn.model_validate(asdict(melting_crystal.Setup())),
    "maxwelldemon": MaxwelldemonIn.model_validate(asdict(maxwell_demon.Setup())),
    "bubbleraft": BubbleraftIn.model_validate(asdict(bubble_raft.Raft())),
    "matchstick": MatchstickIn.model_validate(asdict(match_ignition.Stroke())),
    "banana": BananaIn.model_validate(asdict(banana_dose.Meal())),
    "wineglass": WineglassIn.model_validate(asdict(tears_of_wine.Glass())),
    "seawater": SeawaterIn.model_validate(asdict(reverse_osmosis.Push())),
    "dryice": DryiceIn.model_validate(asdict(dry_ice.Setup())),
    "jelly": JellyIn.model_validate(asdict(gelatin_gel.Jelly())),
    "planeholes": PlaneholesIn.model_validate(asdict(survivorship_bias.Fleet())),
    "silver": SilverIn.model_validate(asdict(silver_tarnish.Spoon())),
    "waterhammer": WaterhammerIn.model_validate(asdict(water_hammer.Pipe())),
    "fanboat": FanboatIn.model_validate(asdict(fan_and_sail.Cart())),
    "activecarbon": ActivecarbonIn.model_validate(asdict(activated_carbon.Filter())),
    "forecast": ForecastIn.model_validate(asdict(ensemble_forecast.Outlook())),
    "buswait": BuswaitIn.model_validate(asdict(inspection_paradox.Setup())),
    "parking": ParkingIn.model_validate(asdict(parallel_parking.Parking())),
    "cardhouse": CardhouseIn.model_validate(asdict(house_of_cards.Setup())),
    "fridgeopen": FridgeopenIn.model_validate(asdict(open_fridge.Kitchen())),
    "tictactoe": TictactoeIn.model_validate(asdict(minimax.Start())),
    "picturenails": PicturenailsIn.model_validate(asdict(picture_hanging.Hanging())),
    "hattile": HattileIn.model_validate(asdict(einstein_hat.Floor())),
}
