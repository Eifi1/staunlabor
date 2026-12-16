"""What ``/experiments/defaults`` answers: every exhibit's build, as the engine sets it.

One entry per exhibit, built once when the module is imported: the engine's
dataclasses and constants are fixed, so every answer is the same. A catalogue,
not logic. It left ``experiments_router.defaults`` when the size check came in
(Marcel, 2026-12-11; ``scripts/check-code-size.py``), where it was a function
of 127 lines that every new exhibit made longer; here a new exhibit adds its
line to a list, and the route stays one line.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.experiments import (
    BLOCK_HEIGHT_M,
    BLOCK_LENGTH_M,
    EXHIBIT_BLOCKS,
    EXHIBIT_HEIGHT_M,
    EXHIBIT_PLATES,
    GALTON_BALLS,
    GALTON_LEVEL,
    GALTON_ROWS,
    GALTON_SEED,
    GLASS_BEAD,
    METER_RANGE_A,
    STEEL,
    TABLE_TENNIS,
    WATER_DROP,
    BallStack,
    Body,
    Bottle,
    Carousel,
    ChladniPlate,
    Circuit,
    CoilExhibit,
    ConeExhibit,
    CoupledPendulums,
    Cradle,
    Diver,
    DoublePendulum,
    DrainingVessel,
    Elephant,
    FilmRings,
    Fork,
    FoucaultPendulum,
    Funnel,
    GyroWheel,
    Harmonograph,
    LevitationBase,
    LevitationTop,
    MagnetColumn,
    MaxwellWheel,
    Metronomes,
    PegPendulum,
    PendulumWave,
    Plate,
    Platform,
    Race,
    ResonanceRack,
    Rider,
    SkyTube,
    Slits,
    SmokeExhibit,
    Sphere,
    StoneArch,
    StringCord,
    Vessel,
    WaterWheel,
)
from staunlabor.domain.experiments.ames_room import ADULT as ROOM_ADULT
from staunlabor.domain.experiments.ames_room import CHILD as ROOM_CHILD
from staunlabor.domain.experiments.ames_room import AmesRoom
from staunlabor.domain.experiments.ames_window import Trapezoid
from staunlabor.domain.experiments.analemmatic_sundial import Dial as SundialDial
from staunlabor.domain.experiments.analemmatic_sundial import Moment as SundialMoment
from staunlabor.domain.experiments.balance_forks import ForkBalance
from staunlabor.domain.experiments.ball_launcher import Launcher as BallLauncher
from staunlabor.domain.experiments.beam import Magnet as BeamMagnet
from staunlabor.domain.experiments.beam import Tube as BeamTube
from staunlabor.domain.experiments.bell import Bell as WaterBell
from staunlabor.domain.experiments.bicycle import BENCHMARK as BICYCLE_BENCHMARK
from staunlabor.domain.experiments.bicycle import PUSH_RAD_S as BICYCLE_PUSH_RAD_S
from staunlabor.domain.experiments.bicycle import SKATE as BICYCLE_SKATE
from staunlabor.domain.experiments.bicycle import START_SPEED_M_S as BICYCLE_SPEED_M_S
from staunlabor.domain.experiments.billiards import Shot as BilliardsShot
from staunlabor.domain.experiments.blind_spot import BlindSpot
from staunlabor.domain.experiments.boiled_egg import Egg as BoiledEgg
from staunlabor.domain.experiments.brownian import EXHIBIT_CELSIUS as BROWNIAN_CELSIUS
from staunlabor.domain.experiments.brownian import EXHIBIT_RADIUS_UM as BROWNIAN_RADIUS_UM
from staunlabor.domain.experiments.brownian import EXHIBIT_SEED as BROWNIAN_SEED
from staunlabor.domain.experiments.buckling import Ruler as BucklingRuler
from staunlabor.domain.experiments.cafe_wall import Wall as CafeWall
from staunlabor.domain.experiments.cage import Cage
from staunlabor.domain.experiments.cart_pole import Chain as CartPoleChain
from staunlabor.domain.experiments.cart_pole_control import Controller as CartPoleController
from staunlabor.domain.experiments.cart_pole_paths import LIMITS as CARTPOLE_LIMITS
from staunlabor.domain.experiments.cart_pole_paths import PATHS as CARTPOLE_PATHS
from staunlabor.domain.experiments.cart_pole_run import NUDGE_N_S as CARTPOLE_NUDGE_N_S
from staunlabor.domain.experiments.caustic import Caustic
from staunlabor.domain.experiments.coffee import Cups as CoffeeCups
from staunlabor.domain.experiments.coloured_shadows import Scene as ShadowsScene
from staunlabor.domain.experiments.compass_needles import Disc as CompassDisc
from staunlabor.domain.experiments.contact import MATERIALS as CONTACT_MATERIALS
from staunlabor.domain.experiments.contact import Table as ContactTable
from staunlabor.domain.experiments.convection import Layer as ConvectionLayer
from staunlabor.domain.experiments.crowd_guess import EXHIBIT_JAR as GUESS_JAR
from staunlabor.domain.experiments.crowd_guess import EXHIBIT_SEED as GUESS_SEED
from staunlabor.domain.experiments.decay import EXHIBIT_DICE as DECAY_DICE
from staunlabor.domain.experiments.decay import EXHIBIT_MARKED as DECAY_MARKED
from staunlabor.domain.experiments.decay import EXHIBIT_SEED as DECAY_SEED
from staunlabor.domain.experiments.decay import EXHIBIT_SIDES as DECAY_SIDES
from staunlabor.domain.experiments.depth_amplifier import SCENE as DEPTH_SCENE
from staunlabor.domain.experiments.depth_amplifier import START_KIND as DEPTH_START_KIND
from staunlabor.domain.experiments.depth_amplifier import Device as DepthDevice
from staunlabor.domain.experiments.dice import EXHIBIT_DIE as DICE_DIE
from staunlabor.domain.experiments.dice import EXHIBIT_SEED as DICE_SEED
from staunlabor.domain.experiments.doppler import Pass as DopplerPass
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
from staunlabor.domain.experiments.edge_mill import Mill as EdgeMill
from staunlabor.domain.experiments.electrostatic_dance import Box as DanceBox
from staunlabor.domain.experiments.euler_disk import Disc as EulerDisc
from staunlabor.domain.experiments.ferrofluid import Dish as FerrofluidDish
from staunlabor.domain.experiments.fire_whirl import Whirl as FireWhirl
from staunlabor.domain.experiments.forest_fire import EXHIBIT_DENSITY as FOREST_DENSITY
from staunlabor.domain.experiments.forest_fire import EXHIBIT_LATTICE as FOREST_LATTICE
from staunlabor.domain.experiments.forest_fire import EXHIBIT_SEED as FOREST_SEED
from staunlabor.domain.experiments.forest_fire import EXHIBIT_SIZE as FOREST_SIZE
from staunlabor.domain.experiments.galileo_ramp import BELLS as RAMP_BELLS
from staunlabor.domain.experiments.galileo_ramp import Ramp
from staunlabor.domain.experiments.glass import Glass as SingingGlass
from staunlabor.domain.experiments.hermann_grid import Grid as HermannGrid
from staunlabor.domain.experiments.hollow_face import Mask as HollowMask
from staunlabor.domain.experiments.inductor import START_TURNS_PER_S as INDUCTOR_START_TURNS_PER_S
from staunlabor.domain.experiments.inductor import Axle as InductorAxle
from staunlabor.domain.experiments.inductor import Coil as InductorCoil
from staunlabor.domain.experiments.inductor import Meter as InductorMeter
from staunlabor.domain.experiments.ink_fractal import CELL_GAP_M as INK_GAP_M
from staunlabor.domain.experiments.ink_fractal import CELL_SPEED_M_S as INK_SPEED_M_S
from staunlabor.domain.experiments.ink_fractal import EXHIBIT_PARTICLES as INK_PARTICLES
from staunlabor.domain.experiments.ink_fractal import EXHIBIT_SEED as INK_SEED
from staunlabor.domain.experiments.ink_fractal import EXHIBIT_STICKING as INK_STICKING
from staunlabor.domain.experiments.jet import Jet as WaterJet
from staunlabor.domain.experiments.kaleidoscope import Hinge as KaleidoscopeHinge
from staunlabor.domain.experiments.kapitza import KapitzaPendulum
from staunlabor.domain.experiments.kelvin import Dropper as KelvinDropper
from staunlabor.domain.experiments.lake_ice import Lake as IceLake
from staunlabor.domain.experiments.lasso import Lasso
from staunlabor.domain.experiments.leidenfrost import PLATE_C as LEIDENFROST_PLATE_C
from staunlabor.domain.experiments.leidenfrost import Hotplate as LeidenfrostHotplate
from staunlabor.domain.experiments.leonardo_bridge import Bridge as LeonardoBridge
from staunlabor.domain.experiments.mirage import Coin as MirageCoin
from staunlabor.domain.experiments.mirage import Mirage
from staunlabor.domain.experiments.moire import Moire
from staunlabor.domain.experiments.monty_hall import EXHIBIT_DOORS as DOORS_DOORS
from staunlabor.domain.experiments.monty_hall import EXHIBIT_HOST as DOORS_HOST
from staunlabor.domain.experiments.monty_hall import EXHIBIT_OPENED as DOORS_OPENED
from staunlabor.domain.experiments.monty_hall import EXHIBIT_SEED as DOORS_SEED
from staunlabor.domain.experiments.moon_walk import Walker as MoonWalker
from staunlabor.domain.experiments.mozart_dice import BAR_S as MOZART_BAR_S
from staunlabor.domain.experiments.mozart_dice import EXHIBIT_SEED as MOZART_SEED
from staunlabor.domain.experiments.needle import EXHIBIT_RATIO as NEEDLE_RATIO
from staunlabor.domain.experiments.needle import EXHIBIT_SEED as NEEDLE_SEED
from staunlabor.domain.experiments.newton_cannon import Cannon as OrbitCannon
from staunlabor.domain.experiments.oloid import Body as OloidBody
from staunlabor.domain.experiments.organ_pipes import START_PA as PIPES_START_PA
from staunlabor.domain.experiments.organ_pipes import TIN as PIPES_TIN
from staunlabor.domain.experiments.organ_pipes import Pipe as OrganPipe
from staunlabor.domain.experiments.pi_digits import EXHIBIT_DAY as PI_DAY
from staunlabor.domain.experiments.pi_digits import EXHIBIT_MONTH as PI_MONTH
from staunlabor.domain.experiments.pi_digits import EXHIBIT_YEAR as PI_YEAR
from staunlabor.domain.experiments.plucked_string import Pluck as FirstPluck
from staunlabor.domain.experiments.plucked_string import PluckedString
from staunlabor.domain.experiments.polarizer import POLAROID
from staunlabor.domain.experiments.pulfrich import Pulfrich
from staunlabor.domain.experiments.random_walk import EXHIBIT_SEED as WANDER_SEED
from staunlabor.domain.experiments.random_walk import EXHIBIT_STEPS as WANDER_STEPS
from staunlabor.domain.experiments.random_walk import EXHIBIT_WALKERS as WANDER_WALKERS
from staunlabor.domain.experiments.reaction import Reaction
from staunlabor.domain.experiments.rijke import START_GRID_M as RIJKE_START_GRID_M
from staunlabor.domain.experiments.rijke import START_K as RIJKE_START_K
from staunlabor.domain.experiments.rijke import Tube as RijkeTube
from staunlabor.domain.experiments.ring import EXHIBIT_RINGS as JUMPING_RINGS
from staunlabor.domain.experiments.ring import Coil as JumpingRingCoil
from staunlabor.domain.experiments.rocket import Rocket as WaterRocket
from staunlabor.domain.experiments.rollers import Roller
from staunlabor.domain.experiments.rubens import Tube as RubensTube
from staunlabor.domain.experiments.shepard import Envelope as ShepardEnvelope
from staunlabor.domain.experiments.ship import DAMPING_PER_S as SHIP_DAMPING
from staunlabor.domain.experiments.ship import Hull as ShipHull
from staunlabor.domain.experiments.ship import Weight as ShipWeight
from staunlabor.domain.experiments.siren import TURNS_PER_S as SIREN_TURNS_PER_S
from staunlabor.domain.experiments.siren import Disc as SirenDisc
from staunlabor.domain.experiments.slinky import Slinky
from staunlabor.domain.experiments.slot import Rod as SlotRod
from staunlabor.domain.experiments.snake import EXHIBIT_DICE as SNAKE_DICE
from staunlabor.domain.experiments.snake import EXHIBIT_SEED as SNAKE_SEED
from staunlabor.domain.experiments.snake import EXHIBIT_SIDES as SNAKE_SIDES
from staunlabor.domain.experiments.snake import EXHIBIT_STARTS as SNAKE_STARTS
from staunlabor.domain.experiments.spring import WilberforceSpring
from staunlabor.domain.experiments.sticker_album import EXHIBIT_COLLECTORS as ALBUM_COLLECTORS
from staunlabor.domain.experiments.sticker_album import EXHIBIT_PACKET as ALBUM_PACKET
from staunlabor.domain.experiments.sticker_album import EXHIBIT_PRICE_CHF as ALBUM_PRICE_CHF
from staunlabor.domain.experiments.sticker_album import EXHIBIT_SEED as ALBUM_SEED
from staunlabor.domain.experiments.sticker_album import EXHIBIT_STICKERS as ALBUM_STICKERS
from staunlabor.domain.experiments.stirling import StirlingEngine
from staunlabor.domain.experiments.strobe import Strobe
from staunlabor.domain.experiments.superconductor import Setup as SuperconductorSetup
from staunlabor.domain.experiments.swivel import Chair as SwivelChair
from staunlabor.domain.experiments.swivel import Wheel as SwivelWheel
from staunlabor.domain.experiments.tea_leaves import Cup as TeaCup
from staunlabor.domain.experiments.terrella import Terrella
from staunlabor.domain.experiments.theremin import START_GAP_M as THEREMIN_START_GAP_M
from staunlabor.domain.experiments.theremin import Theremin
from staunlabor.domain.experiments.thermal_image import CUPS as THERMAL_CUPS
from staunlabor.domain.experiments.thermal_image import Scene as ThermalScene
from staunlabor.domain.experiments.unstir import Couette
from staunlabor.domain.experiments.vestibular import Platform as SinkingPlatform
from staunlabor.domain.experiments.warm_front import Front as WarmFront
from staunlabor.domain.experiments.water_hose import START_FLOW_L_MIN as HOSE_START_FLOW_L_MIN
from staunlabor.domain.experiments.water_hose import Hose as HangingHose
from staunlabor.domain.experiments.wheels import Wheel as SquareWheel
from staunlabor.domain.experiments.whisper import Dishes as WhisperDishes
from staunlabor.domain.experiments.wind_chill import Chill as WindChill
from staunlabor.domain.experiments.window import Pool as SkyWindowPool
from staunlabor.domain.schemas.experiments import (
    AmesRoomIn,
    BallStackIn,
    BeamIn,
    BeatsIn,
    BicycleExhibitIn,
    BilliardsShotIn,
    BirdIn,
    BlindSpotIn,
    BodyIn,
    BoiledEggIn,
    BounceIn,
    BrownianIn,
    BucklingRulerIn,
    BuffonNeedleIn,
    CafeWallIn,
    CageIn,
    CarouselIn,
    CartPoleExhibitIn,
    CausticIn,
    ChladniPlateIn,
    CircuitIn,
    CoffeeIn,
    CoilExhibitIn,
    CoinSorterIn,
    CompassDiscIn,
    ConeExhibitIn,
    ContactTableIn,
    ConvectionIn,
    CouetteIn,
    CoupledPendulumsIn,
    CradleIn,
    CrowdGuessIn,
    DepthIn,
    DiceDecayIn,
    DiceSnakeIn,
    DiverExhibitIn,
    DopplerPassIn,
    DoublePendulumIn,
    DrainingVesselIn,
    DrumMembraneIn,
    EchoTubeIn,
    EdgeMillIn,
    EfronDiceIn,
    ElectrostaticDanceIn,
    ElephantIn,
    EulerDiskIn,
    ExperimentsDefaultsOut,
    FerrofluidDishIn,
    FilmIn,
    FireWhirlIn,
    ForestFireIn,
    ForkBalanceIn,
    FoucaultPendulumIn,
    FunnelIn,
    GaltonIn,
    GyroWheelIn,
    HarmonographIn,
    HermannGridIn,
    HoseExhibitIn,
    InductorIn,
    InkFractalIn,
    JumpingRingExhibitIn,
    KaleidoscopeIn,
    KapitzaPendulumIn,
    KelvinDropperIn,
    LakeIceIn,
    LassoIn,
    LauncherIn,
    LeidenfrostIn,
    LeonardoBridgeIn,
    LevitationIn,
    MaskIn,
    MaxwellWheelIn,
    MetronomesIn,
    MirageIn,
    MoireIn,
    MontyHallIn,
    MoonWalkerIn,
    MozartDiceIn,
    OloidIn,
    OrbitCannonIn,
    OrganPipesIn,
    OverhangIn,
    PegPendulumIn,
    PiDateIn,
    PlatesIn,
    PlatformExhibitIn,
    PlatformIn,
    PluckedStringIn,
    PolarizerSheetIn,
    PulfrichIn,
    RaceIn,
    RainbowIn,
    RampIn,
    RandomWalkIn,
    ReactionIn,
    ResonanceRackIn,
    RijkeTubeIn,
    RollerIn,
    RubensTubeIn,
    ShadowsSceneIn,
    ShepardEnvelopeIn,
    ShipIn,
    SingingGlassIn,
    SinkingPlatformIn,
    SirenDiscIn,
    SkyTubeIn,
    SkyWindowIn,
    SlinkyIn,
    SlitsIn,
    SlotRodIn,
    SmokeExhibitIn,
    SphereIn,
    SquareWheelIn,
    StickerAlbumIn,
    StirlingEngineIn,
    StoneArchIn,
    StringCordIn,
    StrobeIn,
    SundialIn,
    SuperconductorIn,
    SwivelIn,
    TeacupIn,
    TerrellaIn,
    ThereminIn,
    ThermalSceneIn,
    TrapezoidIn,
    VesselIn,
    WarmFrontIn,
    WaterBellIn,
    WaterJetIn,
    WaterRocketIn,
    WaterWheelIn,
    WaveIn,
    WhisperDishesIn,
    WilberforceSpringIn,
    WindChillIn,
)
from staunlabor.security import PAGE_SETTLE_S

DEFAULTS = ExperimentsDefaultsOut(
    sphere=SphereIn.model_validate(Sphere()),
    coil=CoilExhibitIn.model_validate(CoilExhibit()),
    platform=PlatformExhibitIn(body=BodyIn.model_validate(Body()), platform=PlatformIn.model_validate(Platform())),
    race=RaceIn.model_validate(Race()),
    elephant=ElephantIn.model_validate(Elephant()),
    smoke=SmokeExhibitIn.model_validate(SmokeExhibit()),
    cannon=BallStackIn.model_validate(BallStack()),
    wave=WaveIn.model_validate(PendulumWave()),
    harmonograph=HarmonographIn.model_validate(Harmonograph()),
    cone=ConeExhibitIn.model_validate(ConeExhibit()),
    parabola=VesselIn.model_validate(Vessel()),
    coupled=CoupledPendulumsIn.model_validate(CoupledPendulums()),
    peg=PegPendulumIn.model_validate(PegPendulum()),
    maxwell=MaxwellWheelIn.model_validate(MaxwellWheel()),
    chaos=DoublePendulumIn.model_validate(DoublePendulum()),
    kapitza=KapitzaPendulumIn.model_validate(KapitzaPendulum()),
    waterwheel=WaterWheelIn.model_validate(WaterWheel()),
    foucault=FoucaultPendulumIn.model_validate(FoucaultPendulum()),
    coriolis=CarouselIn.model_validate(Carousel()),
    cradle=CradleIn.model_validate(Cradle()),
    well=FunnelIn.model_validate(Funnel()),
    resonance=ResonanceRackIn.model_validate(ResonanceRack()),
    gyroscope=GyroWheelIn.model_validate(GyroWheel()),
    arch=StoneArchIn.model_validate(StoneArch()),
    levitation=LevitationIn.model_validate({"base": asdict(LevitationBase()), "top": asdict(LevitationTop())}),
    circuit=CircuitIn.model_validate(Circuit()),
    plates=PlatesIn.model_validate(
        {"column": asdict(MagnetColumn()), "exhibit": [asdict(p) for p in EXHIBIT_PLATES], "plate": asdict(Plate())}
    ),
    vessel=DrainingVesselIn.model_validate(DrainingVessel()),
    leidenfrost=LeidenfrostIn(**asdict(LeidenfrostHotplate()), plate_c=LEIDENFROST_PLATE_C),
    bounce=BounceIn.model_validate({"balls": [asdict(STEEL), asdict(TABLE_TENNIS)], "height_m": EXHIBIT_HEIGHT_M}),
    overhang=OverhangIn(blocks=EXHIBIT_BLOCKS, length_m=BLOCK_LENGTH_M, height_m=BLOCK_HEIGHT_M),
    galton=GaltonIn(rows=GALTON_ROWS, p=GALTON_LEVEL, balls=GALTON_BALLS, seed=GALTON_SEED),
    film=FilmIn.model_validate(FilmRings()),
    diver=DiverExhibitIn.model_validate({"diver": asdict(Diver()), "depth_m": Bottle().depth_m}),
    ship=ShipIn.model_validate(
        {"hull": asdict(ShipHull()), "weight": asdict(ShipWeight()), "damping_per_s": SHIP_DAMPING}
    ),
    rainbow=RainbowIn.model_validate({"glass": asdict(GLASS_BEAD), "water": asdict(WATER_DROP)}),
    sky=SkyTubeIn.model_validate(SkyTube()),
    slits=SlitsIn.model_validate(Slits()),
    polarizer=PolarizerSheetIn.model_validate(POLAROID),
    jet=WaterJetIn.model_validate(WaterJet()),
    beats=BeatsIn.model_validate({"fork": asdict(Fork()), "rider": asdict(Rider())}),
    spring=WilberforceSpringIn.model_validate(WilberforceSpring()),
    metronomes=MetronomesIn.model_validate(Metronomes()),
    string=StringCordIn.model_validate(StringCord()),
    chladni=ChladniPlateIn.model_validate(ChladniPlate()),
    contact=ContactTableIn.model_validate(
        {**asdict(ContactTable()), "materials": {name: asdict(m) for name, m in CONTACT_MATERIALS}}
    ),
    coffee=CoffeeIn.model_validate(CoffeeCups()),
    doppler=DopplerPassIn.model_validate(DopplerPass()),
    buckling=BucklingRulerIn.model_validate(BucklingRuler()),
    cage=CageIn.model_validate(Cage()),
    strobe=StrobeIn.model_validate(Strobe()),
    pulfrich=PulfrichIn.model_validate(Pulfrich()),
    moire=MoireIn.model_validate(Moire()),
    needle=BuffonNeedleIn(ratio=NEEDLE_RATIO, seed=NEEDLE_SEED),
    stirling=StirlingEngineIn.model_validate(StirlingEngine()),
    unstir=CouetteIn.model_validate(Couette()),
    convection=ConvectionIn.model_validate(ConvectionLayer()),
    wheels=SquareWheelIn.model_validate(SquareWheel()),
    rollers=RollerIn.model_validate(Roller()),
    slot=SlotRodIn.model_validate(SlotRod()),
    mirage=MirageIn.model_validate({**asdict(Mirage()), "coin": asdict(MirageCoin())}),
    brownian=BrownianIn(radius_um=BROWNIAN_RADIUS_UM, celsius=BROWNIAN_CELSIUS, seed=BROWNIAN_SEED),
    kelvin=KelvinDropperIn.model_validate(KelvinDropper()),
    rubens=RubensTubeIn.model_validate(RubensTube()),
    glass=SingingGlassIn.model_validate(SingingGlass()),
    whisper=WhisperDishesIn.model_validate(WhisperDishes()),
    shepard=ShepardEnvelopeIn.model_validate(ShepardEnvelope()),
    rijke=RijkeTubeIn(**asdict(RijkeTube()), grid_m=RIJKE_START_GRID_M, warming_k=RIJKE_START_K),
    slinky=SlinkyIn.model_validate(Slinky()),
    decay=DiceDecayIn(dice=DECAY_DICE, sides=DECAY_SIDES, marked=DECAY_MARKED, seed=DECAY_SEED),
    dice=EfronDiceIn(die=DICE_DIE, seed=DICE_SEED),
    snake=DiceSnakeIn(dice=SNAKE_DICE, sides=SNAKE_SIDES, starts=list(SNAKE_STARTS), seed=SNAKE_SEED),
    caustic=CausticIn.model_validate(Caustic()),
    kaleidoscope=KaleidoscopeIn.model_validate(KaleidoscopeHinge()),
    orbit=OrbitCannonIn.model_validate(OrbitCannon()),
    reaction=ReactionIn.model_validate(Reaction()),
    ring=JumpingRingExhibitIn.model_validate(
        {"coil": asdict(JumpingRingCoil()), "rings": [asdict(r) for r in JUMPING_RINGS]}
    ),
    beam=BeamIn.model_validate({"tube": asdict(BeamTube()), "magnet": asdict(BeamMagnet())}),
    inductor=InductorIn.model_validate(
        {
            "coil": asdict(InductorCoil()),
            "meter": asdict(InductorMeter()),
            "axle": asdict(InductorAxle()),
            "turns_per_s": INDUCTOR_START_TURNS_PER_S,
        }
    ),
    lasso=LassoIn.model_validate(Lasso()),
    rocket=WaterRocketIn.model_validate(WaterRocket()),
    oloid=OloidIn.model_validate(OloidBody()),
    bell=WaterBellIn.model_validate(WaterBell()),
    window=SkyWindowIn.model_validate(SkyWindowPool()),
    siren=SirenDiscIn.model_validate({**asdict(SirenDisc()), "turns_per_s": SIREN_TURNS_PER_S}),
    theremin=ThereminIn.model_validate({**asdict(Theremin()), "gap_m": THEREMIN_START_GAP_M}),
    mozart=MozartDiceIn(seed=MOZART_SEED, bar_s=MOZART_BAR_S),
    disk=EulerDiskIn.model_validate(EulerDisc()),
    swivel=SwivelIn.model_validate({"wheel": asdict(SwivelWheel()), "chair": asdict(SwivelChair())}),
    pi=PiDateIn(day=PI_DAY, month=PI_MONTH, year=PI_YEAR),
    dance=ElectrostaticDanceIn.model_validate(DanceBox()),
    mill=EdgeMillIn.model_validate(EdgeMill()),
    leonardo=LeonardoBridgeIn.model_validate(LeonardoBridge()),
    pluck=PluckedStringIn.model_validate(
        {**asdict(PluckedString()), "at": FirstPluck().at, "height_m": FirstPluck().height_m}
    ),
    trapezoid=TrapezoidIn.model_validate(Trapezoid()),
    room=AmesRoomIn.model_validate({**asdict(AmesRoom()), "adult": asdict(ROOM_ADULT), "child": asdict(ROOM_CHILD)}),
    pipes=OrganPipesIn.model_validate(
        {"pipe": asdict(OrganPipe()), "tin": [asdict(p) for p in PIPES_TIN], "pressure_pa": PIPES_START_PA}
    ),
    forks=ForkBalanceIn.model_validate(asdict(ForkBalance())),
    moon=MoonWalkerIn.model_validate(MoonWalker()),
    thermal=ThermalSceneIn.model_validate(
        {**asdict(ThermalScene()), "cups": {name: asdict(cup) for name, cup in THERMAL_CUPS}}
    ),
    bicycle=BicycleExhibitIn.model_validate(
        {
            "benchmark": asdict(BICYCLE_BENCHMARK),
            "skate": asdict(BICYCLE_SKATE),
            "speed_m_s": BICYCLE_SPEED_M_S,
            "push_rad_s": BICYCLE_PUSH_RAD_S,
        }
    ),
    doors=MontyHallIn(doors=DOORS_DOORS, opened=DOORS_OPENED, host=DOORS_HOST, seed=DOORS_SEED),
    album=StickerAlbumIn(
        stickers=ALBUM_STICKERS,
        packet=ALBUM_PACKET,
        collectors=ALBUM_COLLECTORS,
        price_chf=ALBUM_PRICE_CHF,
        seed=ALBUM_SEED,
    ),
    egg=BoiledEggIn.model_validate(BoiledEgg()),
    forest=ForestFireIn(lattice=FOREST_LATTICE, size=FOREST_SIZE, density=FOREST_DENSITY, seed=FOREST_SEED),
    wander=RandomWalkIn(steps=WANDER_STEPS, seed=WANDER_SEED, walkers=WANDER_WALKERS),
    blindspot=BlindSpotIn.model_validate(asdict(BlindSpot())),
    guess=CrowdGuessIn(jar=GUESS_JAR, seed=GUESS_SEED),
    ice=LakeIceIn.model_validate(IceLake()),
    hose=HoseExhibitIn.model_validate({"hose": asdict(HangingHose()), "flow_l_min": HOSE_START_FLOW_L_MIN}),
    ferrofluid=FerrofluidDishIn.model_validate(asdict(FerrofluidDish())),
    mask=MaskIn.model_validate(asdict(HollowMask())),
    billiards=BilliardsShotIn.model_validate(asdict(BilliardsShot())),
    front=WarmFrontIn.model_validate(asdict(WarmFront())),
    chill=WindChillIn.model_validate(asdict(WindChill())),
    ramp=RampIn.model_validate({**asdict(Ramp()), "count": RAMP_BELLS}),
    tiles=CafeWallIn.model_validate(asdict(CafeWall())),
    launcher=LauncherIn.model_validate(asdict(BallLauncher())),
    compass=CompassDiscIn.model_validate(asdict(CompassDisc())),
    shadows=ShadowsSceneIn.model_validate(asdict(ShadowsScene())),
    drum=DrumMembraneIn.model_validate(
        {**asdict(DrumMembrane()), "m": DRUM_START_M, "n": DRUM_START_N, "lamp_hz": DRUM_LAMP_HZ}
    ),
    cartpole=CartPoleExhibitIn.model_validate(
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
    teacup=TeacupIn.model_validate(asdict(TeaCup())),
    terrella=TerrellaIn.model_validate(asdict(Terrella())),
    sundial=SundialIn.model_validate({**asdict(SundialDial()), **asdict(SundialMoment())}),
    hermann=HermannGridIn.model_validate(asdict(HermannGrid())),
    depth=DepthIn.model_validate(
        {**asdict(DepthDevice()), "scene": [asdict(t) for t in DEPTH_SCENE], "chosen": DEPTH_START_KIND}
    ),
    echo=EchoTubeIn.model_validate(
        {**asdict(EchoTube()), "hz": ECHO_CHOSEN_HZ, "call": ECHO_START_CALL, "place": ECHO_START_PLACE}
    ),
    ink=InkFractalIn(
        particles=INK_PARTICLES,
        sticking=INK_STICKING,
        seed=INK_SEED,
        gap_mm=INK_GAP_M * 1000,
        speed_mm_s=INK_SPEED_M_S * 1000,
    ),
    superconductor=SuperconductorIn.model_validate(asdict(SuperconductorSetup())),
    bird=BirdIn.model_validate(asdict(BirdAir())),
    coins=CoinSorterIn.model_validate(asdict(CoinSorter())),
    sinking=SinkingPlatformIn.model_validate(asdict(SinkingPlatform())),
    tornado=FireWhirlIn.model_validate(asdict(FireWhirl())),
    meter_range_a=METER_RANGE_A,
    settle_s=PAGE_SETTLE_S,
)
