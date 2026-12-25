"""Looking keeps it still: a hundred atoms are slowly driven from one state into another, and the
more often one looks at them on the way, the fewer arrive (the quantum Zeno effect).

**The experiment** is W. M. Itano, D. J. Heinzen, J. J. Bollinger and D. J. Wineland, *Quantum Zeno
effect*, Phys. Rev. A 41, 2295 (1990): some 5000 beryllium ions in a trap, a radio field that takes
them from level 1 to level 2 in 256 ms, and 1 to 64 short pulses of light on the way. An ion in
level 1 scatters light, one in level 2 stays dark: a pulse is a look.

**Between two looks** (:func:`chance`). The state is an arrow that turns evenly, from up (level 1) to
down (level 2); at the tilt ``θ`` a look finds the other level with the chance ``sin²(θ/2)`` (their
section II). For a small tilt that grows with the square of the time, and that is the whole trick.

**A look** sets the arrow upright again, up or down as the ion was found, and the turning starts
anew. With looks of no length the share in level 2 after ``n`` of them is ``½·[1 − cosⁿ(θ/n)]``, their
equation 7 for ``θ = π``; here the shares are added up look by look (:func:`after_looks`).

**A look as long as theirs** (``kind = "pulse"``) takes 2.4 ms, in which the field turns nothing; the
first begins 1.3 ms early, the others follow at equal distances, so that there is less time to turn;
and the light takes a few ions back from level 2 to level 1, with a time constant of about 1 s. This
gives their predicted column to 0.009. They also put in the measured strength of the
field, which they give only as less than 3 % off the ideal one: here it is the ideal one.

**The hundred atoms** (:func:`found`) are drawn from a seed (Mulberry32, as the other exhibits), a
stream for each atom.

**What it leaves out.** What a look is beyond this rule: the model says what is found, not why, and no
one needs to read the light. Fields off the ions' own frequency, weak looks that leave part of the
tilt, the other direction (level 2 to 1, measured too), and atoms that decay by themselves, where the
square law holds far too briefly for looks like these.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: How long the field is on, ms.
FIELD_MS = 256.0
#: A pulse's length, how long before its place in the row it begins, and the time constant with
#: which its light takes ions from level 2 back to level 1, ms.
PULSE_MS = 2.4
EARLY_MS = 1.3
PUMP_MS = 1000.0

KINDS = ("instant", "pulse")
LOOKS = (1, 64)
TURN_DEG = (0.0, 360.0)
ATOMS = 100

#: Table I, from level 1 to 2: the number of looks, the paper's own calculation, what was observed.
MEASURED = (
    (1, 0.995, 0.995),
    (2, 0.497, 0.500),
    (4, 0.351, 0.335),
    (8, 0.201, 0.194),
    (16, 0.095, 0.103),
    (32, 0.034, 0.013),
    (64, 0.006, -0.006),
)
#: "The uncertainties of the observed transition probabilities are about 0.02."
UNCERTAINTY = 0.02


@dataclass(frozen=True)
class Setup:
    """How often one looks, how far the field turns an atom nobody looks at, and how long a look takes."""

    looks: int = 4
    turn_deg: float = 180.0
    kind: str = "instant"

    def __post_init__(self) -> None:
        if self.looks != int(self.looks) or not LOOKS[0] <= self.looks <= LOOKS[1]:
            raise ValueError(f"the looks are a whole number from {LOOKS[0]} to {LOOKS[1]}")
        if not (math.isfinite(self.turn_deg) and TURN_DEG[0] <= self.turn_deg <= TURN_DEG[1]):
            raise ValueError(f"the turn is {TURN_DEG[0]:g} to {TURN_DEG[1]:g} degrees")
        if self.kind not in KINDS:
            raise ValueError(f"a look is one of {', '.join(KINDS)}")


@dataclass(frozen=True)
class Figures:
    """What the page says of a setup."""

    #: The share in level 2 at the end, and the share never once found there.
    turned: float
    never: float
    #: From one look to the next: the time to turn, the tilt it gives, the chance to be found changed.
    gap_ms: float
    tilt_deg: float
    chance: float
    #: When the last look is over.
    end_ms: float


@dataclass(frozen=True)
class Moment:
    """Where the run is at a time: looks begun, the tilt since the last one, the share in level 2."""

    looks: int
    tilt_deg: float
    share: float


def _look_ms(setup: Setup) -> tuple[float, float]:
    """How long a look takes, and how long before its place in the row it begins."""
    return (PULSE_MS, EARLY_MS) if setup.kind == "pulse" else (0.0, 0.0)


def _tilt_deg(setup: Setup, ms: float) -> float:
    return setup.turn_deg * ms / FIELD_MS


def chance(tilt_deg: float) -> float:
    """``sin²(θ/2)``: the chance that a look at the tilt ``θ`` finds the other level."""
    return math.sin(math.radians(tilt_deg) / 2) ** 2


def _mixed(share: float, tilt_deg: float) -> float:
    """The share in level 2 once every arrow, ``share`` of them down, has tilted by ``tilt_deg``."""
    p = chance(tilt_deg)
    return share * (1 - p) + (1 - share) * p


def _begins(setup: Setup, look: int) -> float:
    """When look number ``look`` begins, the first being 1, ms."""
    return look * FIELD_MS / setup.looks - _look_ms(setup)[1]


def _gap(setup: Setup, look: int) -> float:
    """The time to turn before look number ``look``, ms."""
    long, _ = _look_ms(setup)
    return _begins(setup, look) - (_begins(setup, look - 1) + long if look > 1 else 0.0)


def after_looks(setup: Setup) -> tuple[float, ...]:
    """The share in level 2 after each look, the start (none) first."""
    kept = math.exp(-_look_ms(setup)[0] / PUMP_MS)
    shares = [0.0]
    for look in range(1, setup.looks + 1):
        shares.append(kept * _mixed(shares[-1], _tilt_deg(setup, _gap(setup, look))))
    return tuple(shares)


def figures(setup: Setup) -> Figures:
    """The run's figures."""
    gap = _gap(setup, setup.looks)
    tilt = _tilt_deg(setup, gap)
    never = math.prod(1 - chance(_tilt_deg(setup, _gap(setup, k))) for k in range(1, setup.looks + 1))
    return Figures(
        turned=after_looks(setup)[-1],
        never=never,
        gap_ms=gap,
        tilt_deg=tilt,
        chance=chance(tilt),
        end_ms=_begins(setup, setup.looks) + _look_ms(setup)[0],
    )


def moment(setup: Setup, ms: float) -> Moment:
    """The run ``ms`` after the field came on; after the end, its end."""
    if not ms >= 0:
        raise ValueError("the time is naught or more")
    long, _ = _look_ms(setup)
    looks = sum(1 for k in range(1, setup.looks + 1) if _begins(setup, k) <= ms)
    before = after_looks(setup)
    if looks == 0:
        tilt = _tilt_deg(setup, ms)
        return Moment(0, tilt, chance(tilt))
    since = ms - _begins(setup, looks)
    if since < long:
        found = _mixed(before[looks - 1], _tilt_deg(setup, _gap(setup, looks)))
        return Moment(looks, 0.0, found * math.exp(-since / PUMP_MS))
    tilt = 0.0 if looks == setup.looks else _tilt_deg(setup, since - long)
    return Moment(looks, tilt, _mixed(before[looks], tilt))


def _uniforms(state: int) -> Iterator[float]:
    """Mulberry32 from ``state``: draws in [0, 1), as the browser makes them."""
    while True:
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        yield (t ^ (t >> 14)) / 4294967296


def found(setup: Setup, seed: int) -> tuple[tuple[bool, ...], ...]:
    """For each of the hundred atoms whether it is in level 2 after each look, the start (none) first."""
    if seed < 0:
        raise ValueError("the seed is naught or more")
    kept = math.exp(-_look_ms(setup)[0] / PUMP_MS)
    chances = [chance(_tilt_deg(setup, _gap(setup, k))) for k in range(1, setup.looks + 1)]
    atoms = []
    for atom in range(ATOMS):
        draws = _uniforms((seed * ATOMS + atom) & 0xFFFFFFFF)
        states = [False]
        for p in chances:
            other = next(draws) < p
            # The second number is drawn for every look, so that an atom's draws keep their places.
            stays = next(draws) < kept
            states.append(states[-1] != other and stays)
        atoms.append(tuple(states))
    return tuple(atoms)
