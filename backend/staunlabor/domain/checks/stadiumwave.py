"""The wave in the stadium, checked: its speed and its width against the 14 waves Farkas, Helbing and Vicsek measured
on videos (*Nature* 2002, read as the arXiv version); the speed with even attention against the weights added up by
hand (derived); the second round, a lap after the first, and the wave that dies because the start still rests, both
after Wikipedia's account of a ring; the two waves that put each other out half-way round (derived).

The one-sided attention of 90 percent is the page's choice, made so that the speed comes out as measured; the first
case therefore checks that the run keeps that speed and is no prediction. The width then follows and comes out at the
upper end of the measured 6 to 12 m: its tolerance is that range.

The runs are the engine's own (:func:`engine.advance`), step by step; the page draws the port
(``simulate/stadiumwave.ts``), held to it by ``simulate/cases``.
"""

from __future__ import annotations

import math
from functools import lru_cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import excitable_wave as engine

_CITE_2002 = (
    "I. Farkas, D. Helbing, T. Vicsek, “Mexican waves in an excitable medium”, Nature 419, 131 (2002), arXiv version"
)
_URL_2002 = "https://arxiv.org/abs/cond-mat/0210073"
_CITE_2006 = "I. J. Farkas, T. Vicsek, “Initiating a Mexican wave”, arXiv version (2006)"
_URL_2006 = "https://arxiv.org/abs/physics/0601181"

_MEASURED = Source(
    cite=_CITE_2002,
    url=_URL_2002,
    quote="Using video recordings we have analysed 14 waves in stadiums with above 50.000 people: the wave has a "
    "typical velocity in the range of 12m/s (20 seats/s), a width of about 6-12m (~15 seats) and more frequently "
    "rolls in the clockwise direction.",
)
_RULE = Source(
    cite=f"{_CITE_2006}, §3.1",
    url=_URL_2006,
    quote="In one simulation update (one time step) the ith particle is activated with probability 0 < p < 1, i.e., "
    "moved from state 0 (excitable state) to state 1 (delay state), if (a) it is currently in the excitable state and "
    "(b) the total activation effect, Wi, on this particle exceeds the activation threshold, C.",
)
_VALUES = Source(
    cite=f"{_CITE_2006}, §3.4",
    url=_URL_2006,
    quote="Default parameter values were R = 3, X = 100, C = 0.23, p = 0.9, nd = 1, na = 10, nr = 20. Distances were "
    "measured in seats, time was measured in seconds. To compute the local weights, we applied a cutoff and "
    "restricted the summation to |rij| ≤ 3R.",
)
_TWO = Source(
    cite=f"{_CITE_2006}, §3.3",
    url=_URL_2006,
    quote="Started with a small group of active particles, the above isotropic local version of the model produces – "
    "after a transient circular wave phase – two symmetric waves propagating in opposite directions away from the "
    "triggering center.",
)
_RING = Source(
    cite="Wikipedia, “Excitable medium”, §One-dimensional waves",
    url="https://en.wikipedia.org/wiki/Excitable_medium",
    quote="If, upon a wave's return to the origin, the original spot has gone through its refractory period, then the "
    "wave will propagate along the ring again (and will do so indefinitely). If, however, the origin is still "
    "refractory upon the wave's return, the wave will be stopped.",
)

_PAGE = engine.Setup()


@lru_cache(maxsize=8)
def _run(setup: engine.Setup, seconds: int) -> engine.Run:
    """The engine's crowd ``seconds`` after the group stood up."""
    c = engine.crowd(setup)
    run = engine.begin(c)
    for _ in range(10 * seconds):
        run = engine.advance(c, run)
    return run


def _times(run: engine.Run, seat: int) -> list[float]:
    """When the middle row's ``seat`` stood up, s."""
    return [step / 10 for step, at in run.rises if at == seat]


def _pace(run: engine.Run, first: int, last: int) -> float:
    """Seats a second between two seats of the middle row, on the wave's first pass."""
    return (last - first) / (_times(run, last)[0] - _times(run, first)[0])


def _standing(run: engine.Run) -> int:
    """How many of the middle row's seats are up: the decision, one step of delay, then ten steps up."""
    row = run.state[engine.MIDDLE * engine.SEATS : (engine.MIDDLE + 1) * engine.SEATS]
    return sum(1 for own in row if 2 <= own <= 11)


def _columns_by_hand(threshold: float) -> int:
    """How many columns ahead of a straight front feel more than ``threshold`` of all weights ``e^(−r/3)``, the seats
    within 9 seats, nobody favoured."""
    ahead = [0.0] * 11
    total = 0.0
    for across in range(-9, 10):
        for up in range(-9, 10):
            r = math.sqrt(across * across + up * up)
            if 0 < r <= 9:
                total += math.exp(-r / 3)
                for k in range(1, across + 1):
                    ahead[k] += math.exp(-r / 3)
    return sum(1 for k in range(1, 10) if ahead[k] / total > threshold)


def _setting(**values: float) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start and what the case changes; ``time_s`` is the moment shown."""
    out: dict[str, float | str] = {
        "group": float(_PAGE.group),
        "threshold_pct": _PAGE.threshold_pct,
        "side_pct": _PAGE.side_pct,
        "reaction_s": _PAGE.reaction_s,
        "rest_s": _PAGE.rest_s,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="pace",
        unit="1/s",
        # The videos' 20 seats a second.
        expected=lambda: 20.0,
        # From seat 220 to seat 380, a good third of the ring.
        measured=lambda: _pace(_run(_PAGE, 10), 220, 380),
        # Four seats a reaction of 0.2 s, exactly: only rounding differs.
        tolerance=1e-9,
        sources=(_MEASURED,),
        setting=_setting(time_s=10.0),
    ),
    Case(
        key="width",
        unit="",
        # The videos' "about 6-12m (~15 seats)".
        expected=lambda: 15.0,
        measured=lambda: float(_standing(_run(_PAGE, 10))),
        # 12 m are 20 seats, a third more than 15.
        tolerance=0.34,
        sources=(_MEASURED,),
        setting=_setting(time_s=10.0),
    ),
    Case(
        key="even",
        unit="1/s",
        # 44.6, 33.1 and 23.7 % of the weights lie 1, 2 and 3 columns on, 16.2 % four: three seats every 0.2 s.
        expected=lambda: _columns_by_hand(0.23) / 0.2,
        measured=lambda: _pace(_run(engine.Setup(side_pct=0), 10), 230, 320),
        tolerance=1e-9,
        sources=(_RULE, _VALUES),
        derived=True,
        setting=_setting(side_pct=0.0, time_s=8.0),
    ),
    Case(
        key="again",
        unit="s",
        # 400 seats at 20 seats a second.
        expected=lambda: 400 / 20.0,
        measured=lambda: _times(_run(_PAGE, 25), 240)[1] - _times(_run(_PAGE, 25), 240)[0],
        tolerance=1e-9,
        sources=(_RING, _MEASURED),
        derived=True,
        setting=_setting(time_s=25.0),
    ),
    Case(
        key="stopped",
        unit="",
        # A rest of 30 s outlasts the lap of 20 s: nobody stands any more.
        expected=lambda: 0.0,
        measured=lambda: float(_run(engine.Setup(rest_s=30), 25).up),
        tolerance=0,
        sources=(_RING,),
        setting=_setting(rest_s=30.0, time_s=25.0),
    ),
    Case(
        key="meeting",
        unit="",
        # Both waves reach the far side, each finds the other's people resting: that seat stands up once and never again.
        expected=lambda: 1.0,
        measured=lambda: float(len(_times(_run(engine.Setup(side_pct=0), 25), 0))),
        tolerance=0,
        sources=(_TWO, _RING),
        derived=True,
        setting=_setting(side_pct=0.0, time_s=13.0),
    ),
)
