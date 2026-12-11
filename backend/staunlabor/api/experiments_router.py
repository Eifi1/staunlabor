"""The exhibits' figures and curves, one route each.

Unauthenticated, as the whole site is: it holds no data, reads nothing and
writes nothing, and an exhibit is something anybody should be able to open.

What is **not** here is any exhibit's time simulation: those answer a hand
sixty times a second, which no round trip can, so the pages run them in the
browser (``frontend/src/features/experiments/simulate/``), the engine's steps
ported and held to it by ``tests/unit/test_experiments_browser.py``. What the
server answers is what a slider changes, for the exhibits whose figures are
worth a round trip; most exhibits have no route, and their pages compute in the
browser from ``/defaults`` alone. Each route costs a millisecond to a couple of hundred, the
Chladni plate's driven modes (the same for every plate) two seconds once a
process and nothing after.

The handlers are ``def``: pure Python with nothing to await would stall the
event loop as ``async``. All but ``defaults``, which builds a few models. Every
route but ``defaults`` spends :data:`~staunlabor.security.EXPERIMENT_RUNS` per
address; a 429 says the seconds in its body.
"""

from __future__ import annotations

from dataclasses import asdict

from fastapi import APIRouter, Depends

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
    cannon_figures,
    chair_analysis,
    chladni_driven_modes,
    coil_analysis,
    elephant_figures,
    platform_figures,
    race_valley,
    run_race,
    smoke_figures,
    sphere_figures,
    wave_figures,
)
from staunlabor.domain.experiments.ames_room import ADULT as ROOM_ADULT
from staunlabor.domain.experiments.ames_room import CHILD as ROOM_CHILD
from staunlabor.domain.experiments.ames_room import AmesRoom
from staunlabor.domain.experiments.ames_window import Trapezoid
from staunlabor.domain.experiments.balance_forks import ForkBalance
from staunlabor.domain.experiments.beam import Magnet as BeamMagnet
from staunlabor.domain.experiments.beam import Tube as BeamTube
from staunlabor.domain.experiments.bell import Bell as WaterBell
from staunlabor.domain.experiments.brownian import EXHIBIT_CELSIUS as BROWNIAN_CELSIUS
from staunlabor.domain.experiments.brownian import EXHIBIT_RADIUS_UM as BROWNIAN_RADIUS_UM
from staunlabor.domain.experiments.brownian import EXHIBIT_SEED as BROWNIAN_SEED
from staunlabor.domain.experiments.buckling import Ruler as BucklingRuler
from staunlabor.domain.experiments.cage import Cage
from staunlabor.domain.experiments.caustic import Caustic
from staunlabor.domain.experiments.chladni import DEGREE as CHLADNI_DEGREE
from staunlabor.domain.experiments.coffee import Cups as CoffeeCups
from staunlabor.domain.experiments.contact import MATERIALS as CONTACT_MATERIALS
from staunlabor.domain.experiments.contact import Table as ContactTable
from staunlabor.domain.experiments.convection import Layer as ConvectionLayer
from staunlabor.domain.experiments.decay import EXHIBIT_DICE as DECAY_DICE
from staunlabor.domain.experiments.decay import EXHIBIT_MARKED as DECAY_MARKED
from staunlabor.domain.experiments.decay import EXHIBIT_SEED as DECAY_SEED
from staunlabor.domain.experiments.decay import EXHIBIT_SIDES as DECAY_SIDES
from staunlabor.domain.experiments.dice import EXHIBIT_DIE as DICE_DIE
from staunlabor.domain.experiments.dice import EXHIBIT_SEED as DICE_SEED
from staunlabor.domain.experiments.doppler import Pass as DopplerPass
from staunlabor.domain.experiments.edge_mill import Mill as EdgeMill
from staunlabor.domain.experiments.electrostatic_dance import Box as DanceBox
from staunlabor.domain.experiments.euler_disk import Disc as EulerDisc
from staunlabor.domain.experiments.glass import Glass as SingingGlass
from staunlabor.domain.experiments.inductor import START_TURNS_PER_S as INDUCTOR_START_TURNS_PER_S
from staunlabor.domain.experiments.inductor import Axle as InductorAxle
from staunlabor.domain.experiments.inductor import Coil as InductorCoil
from staunlabor.domain.experiments.inductor import Meter as InductorMeter
from staunlabor.domain.experiments.jet import Jet as WaterJet
from staunlabor.domain.experiments.kaleidoscope import Hinge as KaleidoscopeHinge
from staunlabor.domain.experiments.kapitza import KapitzaPendulum
from staunlabor.domain.experiments.kelvin import Dropper as KelvinDropper
from staunlabor.domain.experiments.lasso import Lasso
from staunlabor.domain.experiments.leidenfrost import PLATE_C as LEIDENFROST_PLATE_C
from staunlabor.domain.experiments.leidenfrost import Hotplate as LeidenfrostHotplate
from staunlabor.domain.experiments.leonardo_bridge import Bridge as LeonardoBridge
from staunlabor.domain.experiments.mirage import Coin as MirageCoin
from staunlabor.domain.experiments.mirage import Mirage
from staunlabor.domain.experiments.moire import Moire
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
from staunlabor.domain.experiments.pi_digits import date_search as pi_date_search
from staunlabor.domain.experiments.plucked_string import Pluck as FirstPluck
from staunlabor.domain.experiments.plucked_string import PluckedString
from staunlabor.domain.experiments.polarizer import POLAROID
from staunlabor.domain.experiments.pulfrich import Pulfrich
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
from staunlabor.domain.experiments.stirling import StirlingEngine
from staunlabor.domain.experiments.strobe import Strobe
from staunlabor.domain.experiments.swivel import Chair as SwivelChair
from staunlabor.domain.experiments.swivel import Wheel as SwivelWheel
from staunlabor.domain.experiments.thermal_image import CUPS as THERMAL_CUPS
from staunlabor.domain.experiments.thermal_image import Scene as ThermalScene
from staunlabor.domain.experiments.unstir import Couette
from staunlabor.domain.experiments.wheels import Wheel as SquareWheel
from staunlabor.domain.experiments.whisper import Dishes as WhisperDishes
from staunlabor.domain.experiments.window import Pool as SkyWindowPool
from staunlabor.domain.schemas.experiments import (
    AmesRoomIn,
    BallStackIn,
    BeamIn,
    BeatsIn,
    BodyIn,
    BounceIn,
    BrownianIn,
    BucklingRulerIn,
    BuffonNeedleIn,
    CageIn,
    CannonFiguresOut,
    CarouselIn,
    CausticIn,
    ChairAnalysisOut,
    ChladniModeOut,
    ChladniModesOut,
    ChladniPlateIn,
    CircuitIn,
    CoffeeIn,
    CoilAnalysisOut,
    CoilExhibitIn,
    ConeExhibitIn,
    ContactTableIn,
    ConvectionIn,
    CouetteIn,
    CoupledPendulumsIn,
    CradleIn,
    DiceDecayIn,
    DiceSnakeIn,
    DiverExhibitIn,
    DopplerPassIn,
    DoublePendulumIn,
    DrainingVesselIn,
    EdgeMillIn,
    EfronDiceIn,
    ElectrostaticDanceIn,
    ElephantFiguresOut,
    ElephantIn,
    EulerDiskIn,
    ExperimentsDefaultsOut,
    FilmIn,
    ForkBalanceIn,
    FoucaultPendulumIn,
    FunnelIn,
    GaltonIn,
    GyroWheelIn,
    HarmonographIn,
    InductorIn,
    JumpingRingExhibitIn,
    KaleidoscopeIn,
    KapitzaPendulumIn,
    KelvinDropperIn,
    LassoIn,
    LeidenfrostIn,
    LeonardoBridgeIn,
    LevitationIn,
    MaxwellWheelIn,
    MetronomesIn,
    MirageIn,
    MoireIn,
    MoonWalkerIn,
    MozartDiceIn,
    OloidIn,
    OrbitCannonIn,
    OrganPipesIn,
    OverhangIn,
    PegPendulumIn,
    PiDateIn,
    PiDateOut,
    PlatesIn,
    PlatformExhibitIn,
    PlatformFiguresOut,
    PlatformIn,
    PluckedStringIn,
    PolarizerSheetIn,
    PulfrichIn,
    RaceAnalysisOut,
    RaceIn,
    RainbowIn,
    ReactionIn,
    ResonanceRackIn,
    RijkeTubeIn,
    RollerIn,
    RubensTubeIn,
    ShepardEnvelopeIn,
    ShipIn,
    SingingGlassIn,
    SirenDiscIn,
    SkyTubeIn,
    SkyWindowIn,
    SlinkyIn,
    SlitsIn,
    SlotRodIn,
    SmokeExhibitIn,
    SmokeFiguresOut,
    SphereFiguresOut,
    SphereIn,
    SquareWheelIn,
    StirlingEngineIn,
    StoneArchIn,
    StringCordIn,
    StrobeIn,
    SwivelIn,
    ThermalSceneIn,
    TrapezoidIn,
    VesselIn,
    WaterBellIn,
    WaterJetIn,
    WaterRocketIn,
    WaterWheelIn,
    WaveFiguresOut,
    WaveIn,
    WhisperDishesIn,
    WilberforceSpringIn,
)
from staunlabor.security import PAGE_SETTLE_S, limit_run

router = APIRouter(prefix="/experiments", tags=["experiments"])


@router.get("/defaults", response_model=ExperimentsDefaultsOut)
async def defaults() -> ExperimentsDefaultsOut:
    return ExperimentsDefaultsOut(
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
        room=AmesRoomIn.model_validate(
            {**asdict(AmesRoom()), "adult": asdict(ROOM_ADULT), "child": asdict(ROOM_CHILD)}
        ),
        pipes=OrganPipesIn.model_validate(
            {"pipe": asdict(OrganPipe()), "tin": [asdict(p) for p in PIPES_TIN], "pressure_pa": PIPES_START_PA}
        ),
        forks=ForkBalanceIn.model_validate(asdict(ForkBalance())),
        moon=MoonWalkerIn.model_validate(MoonWalker()),
        thermal=ThermalSceneIn.model_validate(
            {**asdict(ThermalScene()), "cups": {name: asdict(cup) for name, cup in THERMAL_CUPS}}
        ),
        meter_range_a=METER_RANGE_A,
        settle_s=PAGE_SETTLE_S,
    )


@router.post("/sphere", response_model=SphereFiguresOut, dependencies=[Depends(limit_run)])
def sphere(payload: SphereIn) -> SphereFiguresOut:
    return SphereFiguresOut.model_validate(sphere_figures(Sphere(**payload.model_dump())))


@router.post("/coil", response_model=CoilAnalysisOut, dependencies=[Depends(limit_run)])
def coil(payload: CoilExhibitIn) -> CoilAnalysisOut:
    return CoilAnalysisOut.model_validate(coil_analysis(payload.to_domain()))


@router.get("/chair", response_model=ChairAnalysisOut, dependencies=[Depends(limit_run)])
def chair() -> ChairAnalysisOut:
    return ChairAnalysisOut.model_validate(chair_analysis())


@router.get("/chladni", response_model=ChladniModesOut, dependencies=[Depends(limit_run)])
def chladni() -> ChladniModesOut:
    """The plate's driven modes: the same for every plate (its size and steel
    only scale the tones), computed once a process — two seconds the first
    time, nothing after."""
    driven = chladni_driven_modes()
    return ChladniModesOut(
        degree=CHLADNI_DEGREE,
        modes=[
            ChladniModeOut(
                lam=mode.lam,
                m=[m for m, _, _ in mode.terms],
                n=[n for _, n, _ in mode.terms],
                c=[c for _, _, c in mode.terms],
            )
            for mode in driven
        ],
    )


@router.post("/platform", response_model=PlatformFiguresOut, dependencies=[Depends(limit_run)])
def platform(payload: PlatformExhibitIn) -> PlatformFiguresOut:
    return PlatformFiguresOut.model_validate(platform_figures(*payload.to_domain()))


@router.post("/race", response_model=RaceAnalysisOut, dependencies=[Depends(limit_run)])
def race(payload: RaceIn) -> RaceAnalysisOut:
    spec = Race(**payload.model_dump())
    return RaceAnalysisOut.model_validate(
        {"race": run_race(spec), "valley": race_valley(spec.ball)}, from_attributes=True
    )


@router.post("/elephant", response_model=ElephantFiguresOut, dependencies=[Depends(limit_run)])
def elephant(payload: ElephantIn) -> ElephantFiguresOut:
    return ElephantFiguresOut.model_validate(elephant_figures(payload.to_domain()))


@router.post("/smoke", response_model=SmokeFiguresOut, dependencies=[Depends(limit_run)])
def smoke(payload: SmokeExhibitIn) -> SmokeFiguresOut:
    return SmokeFiguresOut.model_validate(smoke_figures(payload.to_domain()))


@router.post("/cannon", response_model=CannonFiguresOut, dependencies=[Depends(limit_run)])
def cannon(payload: BallStackIn) -> CannonFiguresOut:
    return CannonFiguresOut.model_validate(cannon_figures(payload.to_domain()))


@router.post("/wave", response_model=WaveFiguresOut, dependencies=[Depends(limit_run)])
def wave(payload: WaveIn) -> WaveFiguresOut:
    return WaveFiguresOut.model_validate(wave_figures(PendulumWave(**payload.model_dump())))


@router.post("/pi", response_model=PiDateOut, dependencies=[Depends(limit_run)])
def pi(payload: PiDateIn) -> PiDateOut:
    """A date among the first million decimals of π, and the page's table
    beside it. The decimals are computed by the process's first question
    (some five seconds), once: a question meanwhile waits for them
    (``pi_digits.million``), and an answer asked before is kept by the answer
    cache. After that a search is a millisecond."""
    return PiDateOut.model_validate(pi_date_search(payload.day, payload.month, payload.year))
