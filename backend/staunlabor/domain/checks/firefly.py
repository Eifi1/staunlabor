"""The fireflies that agree, checked against Mirollo and Strogatz's paper of 1990, read in full on 2026-12-24 in a copy
at the Istituto di Analisi dei Sistemi ed Informatica: a hundred fireflies' way to one flash beside their simulation;
for two fireflies the clock that neither catches up from, the growth of the distance from it, that only push times
bend counts, that a straight rise changes nothing, and (derived) the flash at which the two meet.

All but the closed forms on the "expected" side come from the engine's own runs, flash by flash.

The simulation's agreement is not the model's accuracy. Its rise is Peskin's, whose slope falls by half over a round;
the bend set here, 0.7, halves it too. It lets whoever is lifted to the flash wait a round before she pushes, the page
lets her flash at once. Its "e = 0.3" is read as the push of all together: a push of 0.3 from each single one would
have a hundred flashing as one within a round, not after nine. And it is one draw.
"""

from __future__ import annotations

import math
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import firefly_sync as engine

_PAPER = (
    "R. E. Mirollo, S. H. Strogatz, “Synchronization of pulse-coupled biological oscillators”, SIAM J. Appl. Math. 50, "
    "1645–1662 (1990)"
)
_URL = "https://www.iasi.cnr.it/~vbonifaci/semcn/Mirollo1990.pdf"

_CROWD = Source(
    cite=f"{_PAPER}, §3.4 and Fig. 5",
    url=_URL,
    quote="we now present the results of a computer simulation of N = 100 oscillators. … The subsequent evolution of the "
    "xi was governed by (1.1) and (1.2), with S0 = 2, γ = 1, and ε = 0.3. … Then synchrony builds up in an accelerating "
    "fashion … By t = 9T the system is perfectly synchronized.",
)
_STANDOFF = Source(
    cite=f"{_PAPER}, eq. (2.17)",
    url=_URL,
    quote="we can find the repelling fixed point φ* explicitly … φ* = (e^(b(1+ε)) − 1) / ((e^b − 1)(e^(bε) + 1))",
)
_GROWTH = Source(
    cite=f"{_PAPER}, §2.5",
    url=_URL,
    quote="let Δk = |φk − φ*| denote the distance from the repelling fixed point φ*. From (2.10) we see that Δk grows "
    "exponentially fast in k: Δk = Δ0 λ^(2k) = Δ0 e^(2εbk).",
)
_PRODUCT = Source(
    cite=f"{_PAPER}, §2.5",
    url=_URL,
    quote="Thus the time taken to synchronize is inversely proportional to the product εb. … Our result shows that this "
    "product dependence holds even if ε and b are not small.",
)
_STRAIGHT = Source(
    cite=f"{_PAPER}, §4",
    url=_URL,
    quote="Perpetual disorganization would actually occur if the oscillators were to follow a linear time-course, rather "
    "than one which is concave down—then the return map would be the identity and the system would never synchronize.",
)

#: Draws of the start the crowd's mean goes over.
_DRAWS = 40
#: The draw whose two fireflies start close to the standoff, so that they take a while.
_SLOW = 4


def _setting(count: int, push: float, bend: float, seed: int) -> dict[str, float | str]:
    """What the page's "Set it up" sets: these fireflies from this draw's start, everyone seeing everyone."""
    return {"count": count, "push": push, "bend": bend, "reach_pct": 100.0, "seed": seed}


def _until_one(swarm: engine.Swarm, seed: int) -> engine.Run:
    """The run to the round in which all flash as one."""
    run = engine.begin(swarm, seed)
    while run.together_at is None:
        run = engine.advance(run, swarm, None, 1.0)
    return run


@cache
def _crowd_mean() -> float:
    """The rounds a hundred need, the mean of forty draws."""
    swarm = engine.Swarm(100, 0.3, 0.7)
    return sum(_until_one(swarm, seed).together_at or 0.0 for seed in range(1, _DRAWS + 1)) / _DRAWS


def _start(push: float, bend: float) -> tuple[engine.Swarm, float]:
    """Two fireflies and the second's clock right after the first's first flash, from the engine's run."""
    swarm = engine.Swarm(2, push, bend)
    return swarm, engine.advance(engine.begin(swarm, _SLOW), swarm, None, 0.1).second or 0.0


def _grown(push: float, bend: float) -> float:
    """By how much the distance from the standoff grows in a round, from flash to flash."""
    still = engine.standoff(push, bend)
    swarm, second = _start(push, bend)
    before, after = engine.duel(second, swarm, 1)
    return (after - still) / (before - still)


def _straight(rounds: float) -> float:
    swarm = engine.Swarm(2, 0.1, 0.0)
    return engine.advance(engine.begin(swarm, _SLOW), swarm, None, rounds).second or 0.0


def _meeting() -> float:
    """The flashes from the first one's first to the joint one, by the paper's closed form."""
    push, bend = 0.1, 3.0
    still = engine.standoff(push, bend)
    distance = still - _start(push, bend)[1]
    # The distance grows by e^(push·bend) a flash and changes side: the two meet at 1, on the far side, an odd flash.
    needed = math.ceil(math.log((1 - still) / distance) / (push * bend))
    return float(needed + (needed % 2 == 0))


def _flashes_to_one() -> float:
    run = _until_one(engine.Swarm(2, 0.1, 3.0), _SLOW)
    # The draw's first firefly is ahead, so the run's first flash is hers.
    return float(sum(1 for time, _ in run.flashes if time <= (run.together_at or 0.0)) - 1)


CASES: tuple[Case, ...] = (
    Case(
        key="crowd",
        unit="",
        expected=lambda: 9.0,
        measured=_crowd_mean,
        # One draw of the paper's against a mean here: single draws take 5 to 27 rounds.
        tolerance=0.1,
        sources=(_CROWD,),
        setting=_setting(100, 0.3, 0.7, 8),
    ),
    Case(
        key="standoff",
        unit="",
        expected=lambda: math.expm1(3 * 1.1) / (math.expm1(3) * (math.exp(0.3) + 1)),
        measured=lambda: engine.standoff(0.1, 3.0),
        tolerance=1e-9,
        sources=(_STANDOFF,),
        setting=_setting(2, 0.1, 3.0, _SLOW),
    ),
    Case(
        key="growth",
        unit="",
        expected=lambda: math.exp(2 * 0.1 * 3),
        measured=lambda: _grown(0.1, 3.0),
        tolerance=1e-9,
        sources=(_GROWTH,),
        setting=_setting(2, 0.1, 3.0, _SLOW),
    ),
    Case(
        key="product",
        unit="",
        expected=lambda: _grown(0.1, 4.0),
        measured=lambda: _grown(0.2, 2.0),
        tolerance=1e-9,
        sources=(_PRODUCT,),
        setting=_setting(2, 0.2, 2.0, _SLOW),
    ),
    Case(
        key="straight",
        unit="",
        expected=lambda: _straight(1.0),
        measured=lambda: _straight(50.0),
        tolerance=1e-9,
        sources=(_STRAIGHT,),
        setting=_setting(2, 0.1, 0.0, _SLOW),
    ),
    Case(
        key="meeting",
        unit="",
        expected=_meeting,
        measured=_flashes_to_one,
        tolerance=1e-9,
        sources=(_GROWTH, _STANDOFF),
        derived=True,
        setting=_setting(2, 0.1, 3.0, _SLOW),
    ),
)
