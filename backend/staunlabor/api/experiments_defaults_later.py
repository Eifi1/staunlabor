"""The later series' entries of ``/experiments/defaults``: the eighth's, the ninth's.

Split from ``experiments_defaults`` on 2026-12-17, when the ninth series took it
past the size limit of 600 code lines: the same catalogue, one entry per exhibit,
built once at import, merged into ``DEFAULTS`` there. A new exhibit adds its
entry here, not there.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.experiments import ballistic
from staunlabor.domain.experiments.acoustic_levitation import Levitator as AcousticLevitator
from staunlabor.domain.experiments.air_cushion import START_PUSH_M_S as HOVER_PUSH_M_S
from staunlabor.domain.experiments.air_cushion import START_SUPPLY_PA as HOVER_SUPPLY_PA
from staunlabor.domain.experiments.air_cushion import Disc as HoverDisc
from staunlabor.domain.experiments.analemmatic_sundial import Dial as SundialDial
from staunlabor.domain.experiments.analemmatic_sundial import Moment as SundialMoment
from staunlabor.domain.experiments.bathtub import Drain as BathtubDrain
from staunlabor.domain.experiments.beam_bridge import Plank as GirderPlank
from staunlabor.domain.experiments.bell_vacuum import BellJar as VacuumJar
from staunlabor.domain.experiments.bimetal import Strip as BimetalStrip
from staunlabor.domain.experiments.birthday import EXHIBIT_BIRTHS as BIRTHDAY_BIRTHS
from staunlabor.domain.experiments.birthday import EXHIBIT_SEED as BIRTHDAY_SEED
from staunlabor.domain.experiments.birthday import EXHIBIT_VARIANT as BIRTHDAY_VARIANT
from staunlabor.domain.experiments.bucket_radio import START_HZ as BUCKET_HZ
from staunlabor.domain.experiments.bucket_radio import START_ON as BUCKET_ON
from staunlabor.domain.experiments.bucket_radio import START_VESSEL as BUCKET_VESSEL
from staunlabor.domain.experiments.bucket_radio import Radio as BucketRadio
from staunlabor.domain.experiments.caesar_cipher import EXHIBIT_LANGUAGE as CAESAR_LANGUAGE
from staunlabor.domain.experiments.caesar_cipher import EXHIBIT_SEED as CAESAR_SEED
from staunlabor.domain.experiments.caesar_cipher import EXHIBIT_SHIFT as CAESAR_SHIFT
from staunlabor.domain.experiments.capstan import START_PAIR as CAPSTAN_PAIR
from staunlabor.domain.experiments.capstan import Bollard as CapstanBollard
from staunlabor.domain.experiments.cart_pole import Chain as CartPoleChain
from staunlabor.domain.experiments.cart_pole_control import Controller as CartPoleController
from staunlabor.domain.experiments.cart_pole_paths import LIMITS as CARTPOLE_LIMITS
from staunlabor.domain.experiments.cart_pole_paths import PATHS as CARTPOLE_PATHS
from staunlabor.domain.experiments.cart_pole_run import NUDGE_N_S as CARTPOLE_NUDGE_N_S
from staunlabor.domain.experiments.central_projection import Setup as TrianglesSetup
from staunlabor.domain.experiments.chain_fountain import Fountain as ChainFountain
from staunlabor.domain.experiments.cloud_chamber import SEED as CLOUD_SEED
from staunlabor.domain.experiments.cloud_chamber import Chamber as CloudChamber
from staunlabor.domain.experiments.cloud_chamber import Descent as CloudDescent
from staunlabor.domain.experiments.coin_runs import EXHIBIT_SEED as RUNS_SEED
from staunlabor.domain.experiments.coin_runs import EXHIBIT_TOSSES as RUNS_TOSSES
from staunlabor.domain.experiments.concave_heat import START_HAND_M as HOTSPOT_HAND_M
from staunlabor.domain.experiments.concave_heat import START_SOURCE as HOTSPOT_SOURCE
from staunlabor.domain.experiments.concave_heat import Lamp as HotspotLamp
from staunlabor.domain.experiments.concave_heat import Mirror as HotspotMirror
from staunlabor.domain.experiments.corner_reflector import Corner as CatseyeCorner
from staunlabor.domain.experiments.depth_amplifier import SCENE as DEPTH_SCENE
from staunlabor.domain.experiments.depth_amplifier import START_KIND as DEPTH_START_KIND
from staunlabor.domain.experiments.depth_amplifier import Device as DepthDevice
from staunlabor.domain.experiments.diamagnetic_levitation import START_RING_M as GRAPHITE_RING_M
from staunlabor.domain.experiments.diamagnetic_levitation import Levitator as GraphiteLevitator
from staunlabor.domain.experiments.dilemma import EXHIBIT_SEED as DILEMMA_SEED
from staunlabor.domain.experiments.dilemma import START_GENERATIONS as DILEMMA_GENERATIONS
from staunlabor.domain.experiments.dilemma import START_MISTAKE as DILEMMA_MISTAKE
from staunlabor.domain.experiments.dilemma import START_OPPONENT as DILEMMA_OPPONENT
from staunlabor.domain.experiments.dilemma import START_W as DILEMMA_W
from staunlabor.domain.experiments.dilemma import Payoffs as DilemmaPayoffs
from staunlabor.domain.experiments.drinking_bird import Air as BirdAir
from staunlabor.domain.experiments.drum_membrane import LAMP_HZ as DRUM_LAMP_HZ
from staunlabor.domain.experiments.drum_membrane import START_M as DRUM_START_M
from staunlabor.domain.experiments.drum_membrane import START_N as DRUM_START_N
from staunlabor.domain.experiments.drum_membrane import Membrane as DrumMembrane
from staunlabor.domain.experiments.echo_tube import CHOSEN_HZ as ECHO_CHOSEN_HZ
from staunlabor.domain.experiments.echo_tube import START_CALL as ECHO_START_CALL
from staunlabor.domain.experiments.echo_tube import START_PLACE as ECHO_START_PLACE
from staunlabor.domain.experiments.echo_tube import Tube as EchoTube
from staunlabor.domain.experiments.eddy_sorter import Sorter as CoinSorter
from staunlabor.domain.experiments.faraday_rotation import START_CURRENT_A as FARADAY_CURRENT_A
from staunlabor.domain.experiments.faraday_rotation import START_ON as FARADAY_ON
from staunlabor.domain.experiments.faraday_rotation import Setup as FaradaySetup
from staunlabor.domain.experiments.feel_current import Touch as FeelTouch
from staunlabor.domain.experiments.fire_piston import START_TINDER as PISTON_TINDER
from staunlabor.domain.experiments.fire_piston import Piston as FirePiston
from staunlabor.domain.experiments.fire_whirl import Whirl as FireWhirl
from staunlabor.domain.experiments.heat_pack import Pad as HeatPad
from staunlabor.domain.experiments.helmholtz import START_AIR_C as BOTTLES_AIR_C
from staunlabor.domain.experiments.helmholtz import START_BOTTLE as BOTTLES_BOTTLE
from staunlabor.domain.experiments.helmholtz import START_MELODY as BOTTLES_MELODY
from staunlabor.domain.experiments.helmholtz import bottle as bottles_bottle
from staunlabor.domain.experiments.hermann_grid import Grid as HermannGrid
from staunlabor.domain.experiments.hydraulic_jump import Sink as JumpSink
from staunlabor.domain.experiments.ink_fractal import CELL_GAP_M as INK_GAP_M
from staunlabor.domain.experiments.ink_fractal import CELL_SPEED_M_S as INK_SPEED_M_S
from staunlabor.domain.experiments.ink_fractal import EXHIBIT_PARTICLES as INK_PARTICLES
from staunlabor.domain.experiments.ink_fractal import EXHIBIT_SEED as INK_SEED
from staunlabor.domain.experiments.ink_fractal import EXHIBIT_STICKING as INK_STICKING
from staunlabor.domain.experiments.laser_conics import Setup as ConicsSetup
from staunlabor.domain.experiments.loop_the_loop import Loop as LoopTrack
from staunlabor.domain.experiments.magdeburg import START_HORSES as MAGDEBURG_HORSES
from staunlabor.domain.experiments.magdeburg import START_TEAMS as MAGDEBURG_TEAMS
from staunlabor.domain.experiments.magdeburg import Hemispheres as MagdeburgHemispheres
from staunlabor.domain.experiments.newton_rings import Rings as NewtonRings
from staunlabor.domain.experiments.parrondo import START_PLAYERS as PARRONDO_PLAYERS
from staunlabor.domain.experiments.parrondo import START_ROUNDS as PARRONDO_ROUNDS
from staunlabor.domain.experiments.parrondo import START_SEED as PARRONDO_SEED
from staunlabor.domain.experiments.parrondo import Games as ParrondoGames
from staunlabor.domain.experiments.paschen import Tube as PaschenTube
from staunlabor.domain.experiments.pedal_generator import START_RIDER as PEDAL_RIDER
from staunlabor.domain.experiments.pedal_generator import Cup as PedalCup
from staunlabor.domain.experiments.pedal_generator import Loads as PedalLoads
from staunlabor.domain.experiments.penrose import START as PENROSE_START
from staunlabor.domain.experiments.penrose import START_STEPS as PENROSE_STEPS
from staunlabor.domain.experiments.pi_blocks import Blocks as PiBlocks
from staunlabor.domain.experiments.prism_goggles import START_SEED as GOGGLES_SEED
from staunlabor.domain.experiments.prism_goggles import START_WORN as GOGGLES_WORN
from staunlabor.domain.experiments.prism_goggles import Goggles as PrismGoggles
from staunlabor.domain.experiments.pumped_pendulum import START_HAND as PUMPING_HAND
from staunlabor.domain.experiments.pumped_pendulum import Rope as PumpingRope
from staunlabor.domain.experiments.pupil import START_CD_M2 as PUPIL_CD_M2
from staunlabor.domain.experiments.pupil import Observer as PupilObserver
from staunlabor.domain.experiments.racket_flip import Throw as RacketThrow
from staunlabor.domain.experiments.random_walk import EXHIBIT_SEED as WANDER_SEED
from staunlabor.domain.experiments.random_walk import EXHIBIT_STEPS as WANDER_STEPS
from staunlabor.domain.experiments.random_walk import EXHIBIT_WALKERS as WANDER_WALKERS
from staunlabor.domain.experiments.rattleback import Stone as RattlebackStone
from staunlabor.domain.experiments.regelation import START_LEFT as WIRE_LEFT
from staunlabor.domain.experiments.regelation import START_RIGHT as WIRE_RIGHT
from staunlabor.domain.experiments.regelation import Wire as RegelationWire
from staunlabor.domain.experiments.ring_magnets import Ring as StackRing
from staunlabor.domain.experiments.ring_magnets import Stack as RingStack
from staunlabor.domain.experiments.rupert import Passage as RupertPassage
from staunlabor.domain.experiments.slow_bubbles import Bubbles as SlowBubbles
from staunlabor.domain.experiments.solar_cell import CELLS as SOLAR_CELLS
from staunlabor.domain.experiments.solar_cell import START_DISTANCE_M as SOLAR_DISTANCE_M
from staunlabor.domain.experiments.solar_cell import START_SOURCE as SOLAR_SOURCE
from staunlabor.domain.experiments.superconductor import Setup as SuperconductorSetup
from staunlabor.domain.experiments.tablecloth import Tablecloth
from staunlabor.domain.experiments.taylor_couette import START_INNER_RPM as COUETTE_INNER_RPM
from staunlabor.domain.experiments.taylor_couette import START_OUTER_RPM as COUETTE_OUTER_RPM
from staunlabor.domain.experiments.taylor_couette import Cylinders as CouetteCylinders
from staunlabor.domain.experiments.tea_leaves import Cup as TeaCup
from staunlabor.domain.experiments.terrella import Terrella
from staunlabor.domain.experiments.tippe_top import Top as TippeTop
from staunlabor.domain.experiments.tuning_fork import START_AT as TUNINGFORK_START_AT
from staunlabor.domain.experiments.tuning_fork import START_DISTANCE_M as TUNINGFORK_START_DISTANCE_M
from staunlabor.domain.experiments.tuning_fork import START_TURN_DEG as TUNINGFORK_START_TURN_DEG
from staunlabor.domain.experiments.tuning_fork import Fork as TuningFork
from staunlabor.domain.experiments.two_views import START_AROUND_DEG as CYLINDER_AROUND_DEG
from staunlabor.domain.experiments.two_views import START_UP_DEG as CYLINDER_UP_DEG
from staunlabor.domain.experiments.two_views import Wire as CylinderWire
from staunlabor.domain.experiments.vestibular import Platform as SinkingPlatform
from staunlabor.domain.experiments.visual_shares import START_DISTANCE_M as SHARES_DISTANCE_M
from staunlabor.domain.experiments.visual_shares import START_DX as SHARES_DX
from staunlabor.domain.experiments.visual_shares import START_DY as SHARES_DY
from staunlabor.domain.experiments.visual_shares import START_PICTURE as SHARES_PICTURE
from staunlabor.domain.experiments.visual_shares import START_SCHEME as SHARES_SCHEME
from staunlabor.domain.experiments.visual_shares import START_SEED as SHARES_SEED
from staunlabor.domain.experiments.visual_shares import START_SUBPIXEL_MM as SHARES_SUBPIXEL_MM
from staunlabor.domain.experiments.vortex_street import Rod as VortexRod
from staunlabor.domain.experiments.vowel_tubes import PITCH_HZ as VOWELS_PITCH_HZ
from staunlabor.domain.experiments.vowel_tubes import START_KIND as VOWELS_START_KIND
from staunlabor.domain.experiments.vowel_tubes import START_VOWEL as VOWELS_START_VOWEL
from staunlabor.domain.experiments.vowel_tubes import TEMPERATURE_C as VOWELS_TEMPERATURE_C
from staunlabor.domain.experiments.water_arcs import START_VALVE as ARCS_VALVE
from staunlabor.domain.experiments.water_arcs import Jet as ArcsJet
from staunlabor.domain.experiments.whirl import COUNT as WHIRL_COUNT
from staunlabor.domain.experiments.whirl import LINK_M as WHIRL_LINK_M
from staunlabor.domain.experiments.xylophone import ANGLE_DEG as XYLOPHONE_ANGLE_DEG
from staunlabor.domain.experiments.xylophone import START_AT as XYLOPHONE_START_AT
from staunlabor.domain.experiments.xylophone import START_MELODY as XYLOPHONE_START_MELODY
from staunlabor.domain.experiments.xylophone import Bar as XylophoneBar
from staunlabor.domain.schemas.experiments import (
    AcousticIn,
    AirCushionIn,
    ArcsIn,
    BallisticIn,
    BimetalIn,
    BirdIn,
    BirthdayIn,
    BlocksIn,
    BottlesIn,
    BubblesIn,
    BucketIn,
    CaesarIn,
    CapstanIn,
    CartPoleExhibitIn,
    CatseyeIn,
    ChainFountainIn,
    CloudChamberIn,
    CoinSorterIn,
    ConicsIn,
    CylinderIn,
    DepthIn,
    DilemmaIn,
    DrainIn,
    DrumMembraneIn,
    EchoTubeIn,
    FaradayIn,
    FeelIn,
    FireWhirlIn,
    GirderIn,
    GogglesIn,
    GraphiteIn,
    HeatpackIn,
    HermannGridIn,
    HotspotIn,
    InkFractalIn,
    JumpIn,
    LoopIn,
    MagdeburgIn,
    ParrondoIn,
    PedalIn,
    PenroseIn,
    PistonIn,
    PumpingIn,
    PupilIn,
    RacketIn,
    RandomWalkIn,
    RattlebackIn,
    RingsIn,
    RunsIn,
    RupertIn,
    SharesIn,
    SinkingPlatformIn,
    SolarIn,
    SparkIn,
    StackIn,
    SundialIn,
    SuperconductorIn,
    TableclothIn,
    TaylorCouetteIn,
    TeacupIn,
    TerrellaIn,
    TippeIn,
    TrianglesIn,
    TuningForkIn,
    VacuumIn,
    VortexStreetIn,
    VowelsIn,
    WhirlIn,
    WireIn,
    XylophoneIn,
)

LATER_DEFAULTS: dict[str, object] = {
    "wander": RandomWalkIn(steps=WANDER_STEPS, seed=WANDER_SEED, walkers=WANDER_WALKERS),
    "drum": DrumMembraneIn.model_validate(
        {**asdict(DrumMembrane()), "m": DRUM_START_M, "n": DRUM_START_N, "lamp_hz": DRUM_LAMP_HZ}
    ),
    "cartpole": CartPoleExhibitIn.model_validate(
        {
            "chain": {"length_m": CartPoleChain().length_m, "weight_kg": CartPoleChain().weight_kg},
            **asdict(CartPoleController()),
            "nudge_n_s": CARTPOLE_NUDGE_N_S,
            "paths": [{"links": links, **asdict(path)} for links, path in CARTPOLE_PATHS.items()],
            "limits": [
                {"links": links, "rate_hz": rate, "latency_s": latency}
                for links, row in CARTPOLE_LIMITS.items()
                for rate, latency in row
            ],
        }
    ),
    "teacup": TeacupIn.model_validate(asdict(TeaCup())),
    "birthday": BirthdayIn(variant=BIRTHDAY_VARIANT, births=BIRTHDAY_BIRTHS, seed=BIRTHDAY_SEED, people=0),
    "rattleback": RattlebackIn.model_validate(asdict(RattlebackStone())),
    "cloud": CloudChamberIn.model_validate(
        {"chamber": asdict(CloudChamber()), "descent": asdict(CloudDescent()), "seed": CLOUD_SEED}
    ),
    "couette": TaylorCouetteIn.model_validate(
        {**asdict(CouetteCylinders()), "inner_rpm": COUETTE_INNER_RPM, "outer_rpm": COUETTE_OUTER_RPM}
    ),
    "vowels": VowelsIn(
        kind=VOWELS_START_KIND,
        vowel=VOWELS_START_VOWEL,
        temperature_c=VOWELS_TEMPERATURE_C,
        pitch_hz=VOWELS_PITCH_HZ,
        end="corrected",
    ),
    "penrose": PenroseIn(start=PENROSE_START, steps=PENROSE_STEPS),
    "conics": ConicsIn.model_validate(asdict(ConicsSetup())),
    "triangles": TrianglesIn.model_validate(asdict(TrianglesSetup())),
    "tuningfork": TuningForkIn.model_validate(
        {
            **asdict(TuningFork()),
            "at": TUNINGFORK_START_AT,
            "mallet": "hard",
            "distance_m": TUNINGFORK_START_DISTANCE_M,
            "turn_deg": TUNINGFORK_START_TURN_DEG,
        }
    ),
    "xylophone": XylophoneIn.model_validate(
        {
            **asdict(XylophoneBar()),
            "at": XYLOPHONE_START_AT,
            "angle_deg": XYLOPHONE_ANGLE_DEG,
            "melody": XYLOPHONE_START_MELODY,
        }
    ),
    "graphite": GraphiteIn.model_validate({**asdict(GraphiteLevitator()), "ring_m": GRAPHITE_RING_M}),
    "caesar": CaesarIn(language=CAESAR_LANGUAGE, shift=CAESAR_SHIFT, seed=CAESAR_SEED),
    "terrella": TerrellaIn.model_validate(asdict(Terrella())),
    "sundial": SundialIn.model_validate({**asdict(SundialDial()), **asdict(SundialMoment())}),
    "hermann": HermannGridIn.model_validate(asdict(HermannGrid())),
    "depth": DepthIn.model_validate(
        {**asdict(DepthDevice()), "scene": [asdict(t) for t in DEPTH_SCENE], "chosen": DEPTH_START_KIND}
    ),
    "echo": EchoTubeIn.model_validate(
        {**asdict(EchoTube()), "hz": ECHO_CHOSEN_HZ, "call": ECHO_START_CALL, "place": ECHO_START_PLACE}
    ),
    "ink": InkFractalIn(
        particles=INK_PARTICLES,
        sticking=INK_STICKING,
        seed=INK_SEED,
        gap_mm=INK_GAP_M * 1000,
        speed_mm_s=INK_SPEED_M_S * 1000,
    ),
    "superconductor": SuperconductorIn.model_validate(asdict(SuperconductorSetup())),
    "bird": BirdIn.model_validate(asdict(BirdAir())),
    "coins": CoinSorterIn.model_validate(asdict(CoinSorter())),
    "sinking": SinkingPlatformIn.model_validate(asdict(SinkingPlatform())),
    "tornado": FireWhirlIn.model_validate(asdict(FireWhirl())),
    "feel": FeelIn.model_validate(asdict(FeelTouch())),
    "stack": StackIn.model_validate({**asdict(StackRing()), **asdict(RingStack())}),
    "pupil": PupilIn.model_validate({**asdict(PupilObserver()), "luminance_cd_m2": PUPIL_CD_M2}),
    "hotspot": HotspotIn.model_validate(
        {**asdict(HotspotMirror()), **asdict(HotspotLamp()), "source": HOTSPOT_SOURCE, "hand_m": HOTSPOT_HAND_M}
    ),
    "solar": SolarIn(source=SOLAR_SOURCE, distance_m=SOLAR_DISTANCE_M, covers=[0.0] * SOLAR_CELLS, bypass=False),
    "vortex": VortexStreetIn.model_validate(asdict(VortexRod())),
    "magdeburg": MagdeburgIn.model_validate(
        {**asdict(MagdeburgHemispheres()), "strokes": 0, "horses": MAGDEBURG_HORSES, "teams": MAGDEBURG_TEAMS}
    ),
    "hover": AirCushionIn.model_validate(
        {**asdict(HoverDisc()), "supply_pa": HOVER_SUPPLY_PA, "push_m_s": HOVER_PUSH_M_S}
    ),
    "pedal": PedalIn.model_validate({**asdict(PedalCup()), **asdict(PedalLoads()), "rider": PEDAL_RIDER}),
    "tablecloth": TableclothIn.model_validate(asdict(Tablecloth())),
    "wire": WireIn(
        left=WIRE_LEFT,
        right=WIRE_RIGHT,
        diameter_m=RegelationWire().diameter_m,
        load_kg=RegelationWire().load_kg,
        width_m=RegelationWire().width_m,
    ),
    "whirl": WhirlIn(count=WHIRL_COUNT, link_m=WHIRL_LINK_M, rpm=0.0),
    "chain": ChainFountainIn.model_validate(asdict(ChainFountain())),
    "drain": DrainIn.model_validate(asdict(BathtubDrain())),
    "shares": SharesIn(
        picture=SHARES_PICTURE,
        scheme=SHARES_SCHEME,
        seed=SHARES_SEED,
        dx=SHARES_DX,
        dy=SHARES_DY,
        subpixel_mm=SHARES_SUBPIXEL_MM,
        distance_m=SHARES_DISTANCE_M,
    ),
    "arcs": ArcsIn.model_validate({**asdict(ArcsJet()), "valve": ARCS_VALVE}),
    "piston": PistonIn.model_validate({**asdict(FirePiston()), "tinder": PISTON_TINDER}),
    "bucket": BucketIn.model_validate(
        {**asdict(BucketRadio()), "hz": BUCKET_HZ, "on": BUCKET_ON, "vessel": BUCKET_VESSEL}
    ),
    "bottles": BottlesIn.model_validate(
        {**asdict(bottles_bottle(BOTTLES_BOTTLE, BOTTLES_AIR_C)), "bottle": BOTTLES_BOTTLE, "melody": BOTTLES_MELODY}
    ),
    "ballistic": BallisticIn.model_validate(
        {
            "pendulum": ballistic.START_PENDULUM,
            "mass_kg": ballistic.START_MASS_KG,
            "length_m": ballistic.START_LENGTH_M,
            "ball_kg": ballistic.START_BALL_KG,
            "speed_m_s": ballistic.START_SPEED_M_S,
            "face": ballistic.START_FACE,
            "restitution": ballistic.HARD_RESTITUTION,
        }
    ),
    "dilemma": DilemmaIn(
        opponent=DILEMMA_OPPONENT,
        mistake=DILEMMA_MISTAKE,
        w=DILEMMA_W,
        temptation=DilemmaPayoffs().temptation,
        generations=DILEMMA_GENERATIONS,
        seed=DILEMMA_SEED,
    ),
    "rupert": RupertIn.model_validate(asdict(RupertPassage())),
    "bubbles": BubblesIn.model_validate(asdict(SlowBubbles())),
    "jump": JumpIn.model_validate(asdict(JumpSink())),
    "faraday": FaradayIn.model_validate({**asdict(FaradaySetup(current_a=FARADAY_CURRENT_A)), "on": FARADAY_ON}),
    "rings": RingsIn.model_validate(asdict(NewtonRings())),
    "cylinder": CylinderIn.model_validate(
        {**asdict(CylinderWire()), "around_deg": CYLINDER_AROUND_DEG, "up_deg": CYLINDER_UP_DEG}
    ),
    "goggles": GogglesIn.model_validate({**asdict(PrismGoggles()), "worn": GOGGLES_WORN, "seed": GOGGLES_SEED}),
    "spark": SparkIn.model_validate(asdict(PaschenTube())),
    "pumping": PumpingIn.model_validate({**asdict(PumpingRope()), "hand": PUMPING_HAND}),
    "loop": LoopIn.model_validate(asdict(LoopTrack())),
    "racket": RacketIn.model_validate(asdict(RacketThrow())),
    "tippe": TippeIn.model_validate(asdict(TippeTop())),
    "blocks": BlocksIn.model_validate(asdict(PiBlocks())),
    "capstan": CapstanIn.model_validate({**asdict(CapstanBollard()), "pair": CAPSTAN_PAIR}),
    "girder": GirderIn.model_validate(asdict(GirderPlank())),
    "parrondo": ParrondoIn.model_validate(
        {**asdict(ParrondoGames()), "rounds": PARRONDO_ROUNDS, "players": PARRONDO_PLAYERS, "seed": PARRONDO_SEED}
    ),
    "runs": RunsIn(tosses=RUNS_TOSSES, seed=RUNS_SEED),
    "bimetal": BimetalIn.model_validate(asdict(BimetalStrip())),
    "heatpack": HeatpackIn.model_validate(asdict(HeatPad())),
    "vacuum": VacuumIn.model_validate(asdict(VacuumJar())),
    "acoustic": AcousticIn.model_validate(asdict(AcousticLevitator())),
    "catseye": CatseyeIn.model_validate(asdict(CatseyeCorner())),
}
