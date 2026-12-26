"""The trap that counts to two (the page ``flytrap``): what the Venus flytrap keeps of a touch, and how its leaf then flips over.

**The counting** is the short-term memory of the model of Burri, Saikia, Läubli and others (PLoS Biology 18, e3000740, 2020). A quick
touch of a hair sets off one electrical signal, which brings the leaf :data:`SIGNAL_UC` of charge; the charge fades,
``Q(t) = Σ Q_s·e^(−(t − tᵢ)/τ)`` with ``τ`` = 39.71 s, and from :data:`THRESHOLD_UC` on the trap shuts. So a second touch is enough for
``τ·ln(Q_s/(Q_th − Q_s))`` = 16.1 s, and touches evenly spaced by more than ``τ·ln(Q_th/(Q_th − Q_s))`` = 36.4 s never are, in this model.
Signals keep :data:`APART_S` apart, as there. Their charges are model quantities, fixed beforehand or fitted, not readings.

**The flip** is the shell of Forterre, Skotheim, Dumais and Mahadevan (Nature 433, 421, 2005): a leaf bent in two directions, whose
shape ``(Kx, Ky)``, in units of its bulge when open, has the least of ``(Kx − Kn)² + (Ky − 1)² + α·(Kx·Ky − 1)²``. The plant turns
the natural bend ``Kn`` from 1 to −2; ``α = L⁴κ²/h²`` says how dear it is to stretch the leaf, and from 0.8 on two shapes hold for one
``Kn``, so the leaf flips. The natural bend's course and the time scale are the paper's fit to one leaf. Its law of motion remembers
the water's flow; here that is taken where the memory has faded (``K' = −∇U·2/A`` in units of ``t_P``), a simplification of ours.

**Assumed**: that every touch is quick and gives one signal; a leaf of 1 cm and 1 mm, the paper's typical one; that the plant turns the
natural bend alike in every leaf. **Left out**: a slow bend of one hair, which can give two signals; warmth, which
changes the counting; the slower memory that lets far-apart touches add up all the same; what softens or swells in the leaf's cells;
the sealing and digesting that go on after further signals.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from itertools import pairwise
from typing import Literal

Way = Literal["smooth", "snap", "stuck"]

#: What one signal brings, what shuts the trap, both µC, and how long the charge takes to fade to 1/e, s (Burri et al., 2020).
SIGNAL_UC = 6.0
THRESHOLD_UC = 10.0
FADES_S = 39.71
#: No new signal within this time after the last, s (their refractory period).
APART_S = 1.03
#: What the sliders reach: the seconds between touches, and the open leaf's bulge, 1/m.
GAP_S = (2.0, 60.0)
BULGE_PER_M = (5.0, 15.0)
#: The leaf: its size and thickness, m (the paper's typical one).
SIZE_M = 0.01
THICK_M = 0.001
#: The natural bend falls by this much, at this rate per ``PORE_S`` (the paper's a and b), and the time scale, s (its t_P).
TURNS = 3.0
TURN_RATE = 0.05
PORE_S = 1 / 94
#: What the flowing water brakes (the paper's A).
BRAKE = 196 / math.pi**4
#: The closing is followed for this long, s, in samples this far apart, each of so many steps.
CLOSING_S = 2.0
SAMPLE_S = 0.002
STEPS = 4
#: The quick part of the way, as the paper parts it: from a fifth to four fifths.
QUICK = (0.2, 0.8)


@dataclass(frozen=True)
class Setup:
    """The seconds between the clock's touches, and how strongly the open leaf bulges, 1/m."""

    gap_s: float = 10.0
    bulge_per_m: float = 10.0

    def __post_init__(self) -> None:
        for name, (low, high) in {"gap_s": GAP_S, "bulge_per_m": BULGE_PER_M}.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Closing:
    #: How dear it is to stretch the leaf, and what the leaf does once the plant turns its natural bend.
    alpha: float
    way: Way
    #: The leaf's mean bend every ``SAMPLE_S`` from the shutting signal on: 1 is the open leaf.
    bends: tuple[float, ...]
    #: Until a fifth of the way is done, s, and how long the next three fifths take, s.
    slow_s: float
    quick_s: float


def signals(touches: Sequence[float]) -> tuple[float, ...]:
    """The touches that set off a signal, s: those too close after the last signal do not."""
    fired: list[float] = []
    for touch in touches:
        if not fired or touch - fired[-1] >= APART_S:
            fired.append(touch)
    return tuple(fired)


def charge(touches: Sequence[float], t_s: float) -> float:
    """The charge the leaf holds at ``t_s``, µC."""
    return sum(SIGNAL_UC * math.exp((at - t_s) / FADES_S) for at in signals(touches) if at <= t_s)


def shuts_s(touches: Sequence[float]) -> float | None:
    """When the trap shuts, s: at the first signal that brings the charge to the threshold."""
    return next((at for at in signals(touches) if charge(touches, at) >= THRESHOLD_UC), None)


def left_s(charge_uc: float) -> float:
    """For how long one more touch is still enough, s, with this charge in the leaf."""
    alone = THRESHOLD_UC - SIGNAL_UC
    return FADES_S * math.log(charge_uc / alone) if charge_uc > alone else 0.0


def hopeless_gap_s() -> float:
    """From this spacing on touches never add up to the threshold, s."""
    return FADES_S * math.log(THRESHOLD_UC / (THRESHOLD_UC - SIGNAL_UC))


def longest_gap_s(touches: int) -> float:
    """How far apart so many evenly spaced touches may lie to shut the trap, s."""
    if touches < 2:
        raise ValueError("one touch has no spacing")
    low, high = 0.0, hopeless_gap_s()
    for _ in range(80):
        middle = (low + high) / 2
        held = SIGNAL_UC * sum(math.exp(-k * middle / FADES_S) for k in range(touches))
        low, high = (middle, high) if held >= THRESHOLD_UC else (low, middle)
    return low


def touches_needed(gap_s: float) -> int | None:
    """How many touches so far apart shut the trap; none do from ``hopeless_gap_s`` on."""
    if gap_s >= hopeless_gap_s():
        return None
    count = 2
    while longest_gap_s(count) < gap_s:
        count += 1
    return count


def cross_bend(bend: float, alpha: float) -> float:
    """The other bend, ``Ky``, that costs least with ``Kx = bend``."""
    return (1 + alpha * bend) / (1 + alpha * bend**2)


def natural_bend(bend: float, alpha: float) -> float:
    """The natural bend ``Kn`` at which the leaf rests with ``Kx = bend``: both slopes of the energy are naught."""
    return bend + alpha * (1 + alpha * bend) * (bend - 1) / (1 + alpha * bend**2) ** 2


def _flips(alpha: float) -> bool:
    """Whether the natural bend runs back somewhere, so that several shapes hold for one of its values."""
    bends = [k / 200 for k in range(-300, 101)]
    naturals = [natural_bend(bend, alpha) for bend in bends]
    return any(after < before for before, after in pairwise(naturals))


def critical_alpha() -> float:
    """From this ``α`` on the leaf has two shapes for one natural bend."""
    low, high = 0.5, 1.2
    for _ in range(40):
        middle = (low + high) / 2
        low, high = (low, middle) if _flips(middle) else (middle, high)
    return high


def stretch(bulge_per_m: float) -> float:
    """``α = L⁴κ²/h²`` of a leaf with this bulge, 1/m."""
    return SIZE_M**4 * bulge_per_m**2 / THICK_M**2


def _pull(time: float, x: float, y: float, alpha: float) -> tuple[float, float]:
    """How fast both bends change, per ``PORE_S``: down the energy's slope, against the brake."""
    natural = 1 - TURNS * (1 - math.exp(-TURN_RATE * time))
    strain = alpha * (x * y - 1)
    return -4 / BRAKE * (x - natural + strain * y), -4 / BRAKE * (y - 1 + strain * x)


def _bends(alpha: float) -> tuple[float, ...]:
    """The mean bend while the leaf closes, by Runge and Kutta."""
    step = SAMPLE_S / PORE_S / STEPS
    x = y = 1.0
    bends = [1.0]
    for k in range(round(CLOSING_S / SAMPLE_S) * STEPS):
        time = k * step
        ax, ay = _pull(time, x, y, alpha)
        bx, by = _pull(time + step / 2, x + step / 2 * ax, y + step / 2 * ay, alpha)
        cx, cy = _pull(time + step / 2, x + step / 2 * bx, y + step / 2 * by, alpha)
        dx, dy = _pull(time + step, x + step * cx, y + step * cy, alpha)
        x += step / 6 * (ax + 2 * bx + 2 * cx + dx)
        y += step / 6 * (ay + 2 * by + 2 * cy + dy)
        if (k + 1) % STEPS == 0:
            bends.append((x + y) / 2)
    return tuple(bends)


def _reached(bends: Sequence[float], share: float) -> float:
    """When the leaf has done this share of its whole way, s."""
    goal = 1 - share * (1 - bends[-1])
    after = next(k for k, bend in enumerate(bends) if bend <= goal)
    return SAMPLE_S * (after - (goal - bends[after]) / (bends[after - 1] - bends[after]))


def closing(setup: Setup) -> Closing:
    """How the leaf closes once the plant sets it off."""
    alpha = stretch(setup.bulge_per_m)
    bends = _bends(alpha)
    way: Way = "stuck" if bends[-1] > 0 else "snap" if alpha > critical_alpha() else "smooth"
    slow, quick = (_reached(bends, share) for share in QUICK)
    return Closing(alpha=alpha, way=way, bends=bends, slow_s=slow, quick_s=quick - slow)
