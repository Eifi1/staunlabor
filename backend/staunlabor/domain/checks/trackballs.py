"""How many balls one can follow, checked: how soon another ball may take a target's place with one, two and
three targets, against what Holcombe and Chen measured; eight slow balls, against Alvarez and Franconeri; the
correction for guessing, against its published form; and the model's own looks at a row of balls, sped up until one is
lost, against the limit worked out by hand (derived).

Read on 2026-12-25: both papers' and Pylyshyn and Storm's abstracts at Europe PMC, and the patent that prints
Hulleman's formula. The papers themselves were not read.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import object_tracking as engine

_HZ = Source(
    cite="A. O. Holcombe, W.-Y. Chen, “Splitting attention reduces temporal resolution from 7 Hz for tracking one "
    "object to <3 Hz when tracking three”, Journal of Vision 13(1) (2013) 12, abstract",
    url="https://doi.org/10.1167/13.1.12",
    quote="The temporal frequency limit fell from 7 Hz with one target to 4 Hz with two targets and 2.6 Hz with three "
    "targets.",
)
_SERIAL = Source(
    cite="A. O. Holcombe, W.-Y. Chen, Journal of Vision 13(1) (2013) 12, abstract",
    url="https://doi.org/10.1167/13.1.12",
    quote="These effects are predicted by serial models involving a single tracking focus that must switch among the "
    "targets, sampling the position of only one target at a time.",
)
_EIGHT = Source(
    cite="G. A. Alvarez, S. L. Franconeri, “How many objects can you track? Evidence for a resource-limited attentive "
    "tracking mechanism”, Journal of Vision 7(13) (2007) 14, abstract",
    url="https://doi.org/10.1167/7.13.14",
    quote="At slow speeds it is possible to track up to 8 objects, and yet there are fast speeds at which only a "
    "single object can be tracked.",
)
_GUESS = Source(
    cite="US patent 12593973, “Apparatus to measure fast-paced performance of people”, after J. Hulleman, Vision "
    "Research 45 (2005)",
    url="https://patents.google.com/patent/US12593973B2/en",
    quote="where K=capacity, n=number of total discs, c=number of target correctly identified and t=number of targets "
    "in the trial.",
)

_ONE, _TWO, _THREE = (engine.Setup(targets=n) for n in (1, 2, 3))
_SLOW = engine.Setup(balls=16, targets=8, speed=1.0)
_PAGE = engine.Setup()
#: The row: how far its balls stand apart, diameters.
_ROW_APART = 2.0


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"balls": s.balls, "targets": s.targets, "speed": s.speed, "look_ms": s.look_ms}


def _row_keeps(s: engine.Setup, per_second: float) -> bool:
    """Whether the model keeps its targets in a long row of balls that all go the same way, ``per_second`` of them
    passing any place in a second."""
    step = per_second * _ROW_APART * engine.STEP_MS / 1000
    # The targets first, as the engine has them, then the balls that follow them and those before.
    places = [*range(s.targets), *range(-1, -31, -1), *range(s.targets, s.targets + 5)]
    track = [[(k * _ROW_APART + step * i, 0.0) for k in places] for i in range(engine.MOVING_MS // engine.STEP_MS + 1)]
    return engine.held(s, engine.looks(s, track)) == s.targets


def _row_limit_hz(s: engine.Setup) -> float:
    """The quickest row the model still keeps, by halving."""
    low, high = 0.5, 20.0
    for _ in range(30):
        middle = (low + high) / 2
        low, high = (middle, high) if _row_keeps(s, middle) else (low, middle)
    return low


CASES: tuple[Case, ...] = (
    Case(
        key="one",
        unit="Hz",
        expected=lambda: 7.0,
        measured=lambda: engine.figures(_ONE).limit_hz,
        # A look takes whole hundredths of a second: 70 ms is the nearest to this number.
        tolerance=0.03,
        sources=(_HZ, _SERIAL),
        setting=_setting(_ONE),
    ),
    Case(
        key="two",
        unit="Hz",
        expected=lambda: 4.0,
        measured=lambda: engine.figures(_TWO).limit_hz,
        # A measurement on a few people, against a model with nothing left to fit.
        tolerance=0.15,
        sources=(_HZ, _SERIAL),
        setting=_setting(_TWO),
    ),
    Case(
        key="three",
        unit="Hz",
        expected=lambda: 2.6,
        measured=lambda: engine.figures(_THREE).limit_hz,
        tolerance=0.15,
        sources=(_HZ, _SERIAL),
        setting=_setting(_THREE),
    ),
    Case(
        key="eight",
        unit="",
        expected=lambda: 8.0,
        measured=lambda: engine.means(_SLOW)[_SLOW.targets - 1],
        tolerance=0.01,
        sources=(_EIGHT,),
        setting=_setting(_SLOW),
    ),
    Case(
        key="guess",
        unit="",
        expected=lambda: (10 * 3 - 4**2) / (10 + 3 - 2 * 4),
        measured=lambda: engine.followed(10, 4, 3),
        tolerance=1e-9,
        sources=(_GUESS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="row",
        unit="Hz",
        expected=lambda: 1 / (2 * 4 * 0.07),
        measured=lambda: _row_limit_hz(_PAGE),
        tolerance=1e-6,
        sources=(_SERIAL,),
        setting=_setting(_PAGE),
        derived=True,
    ),
)
