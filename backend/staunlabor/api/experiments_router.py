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
event loop as ``async``. All but ``defaults``, which hands over the models
``experiments_defaults`` built once. Every
route but ``defaults`` spends :data:`~staunlabor.security.EXPERIMENT_RUNS` per
address; a 429 says the seconds in its body.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends

from staunlabor.api.experiments_defaults import DEFAULTS
from staunlabor.domain.experiments import (
    PendulumWave,
    Race,
    Sphere,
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
from staunlabor.domain.experiments.chladni import DEGREE as CHLADNI_DEGREE
from staunlabor.domain.experiments.pi_digits import date_search as pi_date_search
from staunlabor.domain.schemas.experiments import (
    BallStackIn,
    CannonFiguresOut,
    ChairAnalysisOut,
    ChladniModeOut,
    ChladniModesOut,
    CoilAnalysisOut,
    CoilExhibitIn,
    ElephantFiguresOut,
    ElephantIn,
    ExperimentsDefaultsOut,
    PiDateIn,
    PiDateOut,
    PlatformExhibitIn,
    PlatformFiguresOut,
    RaceAnalysisOut,
    RaceIn,
    SmokeExhibitIn,
    SmokeFiguresOut,
    SphereFiguresOut,
    SphereIn,
    WaveFiguresOut,
    WaveIn,
)
from staunlabor.security import limit_run

router = APIRouter(prefix="/experiments", tags=["experiments"])


@router.get("/defaults", response_model=ExperimentsDefaultsOut)
async def defaults() -> ExperimentsDefaultsOut:
    return DEFAULTS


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
