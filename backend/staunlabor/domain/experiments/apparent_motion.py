"""Two lights, one movement (the page ``phi``): two spots light up one after the other,
and between a delay too short and one too long a single light seems to jump across.

Max Wertheimer measured it in 1912 with a tachistoscope and told three stages apart.
The numbers used here are those the University of Würzburg's archive gives for him
("Max Wertheimer Tachistoscope", :data:`WERTHEIMER_MS`): an interval of about 56 ms for
the movement, both lights at once at 30 ms, no movement any more at 180 ms. Whether that
interval runs from start to start or is the dark pause between the lights the archive
does not say; here it is read as from start to start, the ``delay``.

**The cell** (:func:`signal_ms`). A motion detector after Hassenstein and Reichardt, as
Wikipedia tells it ("Motion perception"): two neighbouring places; what one place has
seen is delayed and multiplied with what the other sees now; the mirror image does the
same the other way round, and "the multiplied values from the two subunits are then
subtracted". Here each place answers its light with a first-order lag ``τ``,
``τ·y' = x − y``, and the delay is a second lag of the same ``τ``, ``τ·z' = y − z``. The
output ``z₁·y₂ − z₂·y₁``, summed over one pass, is the signal.

For two short flashes it is ``s·e^(−s/τ)`` times a constant, ``s`` the delay: naught for
two lights at once, since both halves then answer alike; most at ``s = τ``; fading as the
first light is forgotten. For flashes ``d`` long it is
``½·[G(s + d) − 2·G(s) + G(s − d)]`` with ``G(x) = ±((|x| + 2τ)·e^(−|x|/τ) − 2τ)``, the sign
that of ``x``: this module's own derivation, held to the two lags stepped in time by the
tests.

**What is seen** (:func:`limits_ms`): movement where the signal is at least two thirds
(:data:`SEEN`) of the most that flashes of this length can give. Below the shorter limit
the lights seem to come at once, beyond the longer one after the other. ``τ = 80 ms`` and
the two thirds are chosen, not measured: with flashes of 40 ms the limits come out at 31
and 178 ms, beside Wertheimer's 30 and 180. The best delay is then 83 ms, not his 56: the
model misses that one by half.

**The passes** (:func:`lit`). Left then right, a dark second (:data:`REST_MS`), right then
left, a dark second: no second holds more than two flashes, and both are small spots
(W3C's WCAG 2.1, criterion 2.3.1, allows three).

**What it leaves out.** The distance between the lights, which the eye does not ignore:
Korte (1915) found that a longer way needs a longer time, Burt and Sperling (1981) the
opposite, Gepshtein and Kubovy (2007) both, by the speed. The lights' brightness, size and
shape. The objectless "pure phi" at quick alternation. Whether a light seen across a gap
is one such cell's work at all: over long ways higher stages of seeing are thought to
take part. A film's small steps, which the eye takes as it takes real motion.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The bounds of the three times, ms.
DELAY_MS = (0.0, 2000.0)
FLASH_MS = (5.0, 1000.0)
CELL_MS = (5.0, 500.0)
#: The share of the strongest signal from which on movement is seen.
SEEN = 2 / 3
#: The dark after each pass, ms.
REST_MS = 1000.0
#: Wertheimer's intervals as the Würzburg archive gives them, ms: both at once, movement, no movement.
WERTHEIMER_MS = (30.0, 56.0, 180.0)
#: Halvings in the search for the best delay and the limits.
HALVINGS = 60


@dataclass(frozen=True)
class Flashes:
    #: s: from the first light's start to the second's.
    delay_ms: float = 80.0
    #: d: how long each light shines.
    flash_ms: float = 40.0
    #: τ: how long the cell smears and remembers.
    cell_ms: float = 80.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the second light comes", self.delay_ms, DELAY_MS),
            ("a light shines", self.flash_ms, FLASH_MS),
            ("the cell remembers", self.cell_ms, CELL_MS),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} {low:g} to {high:g} ms")


def _g(x: float, tau: float) -> float:
    """``G(x)``: odd, with ``G'' = x·e^(−|x|/τ)/τ²``."""
    a = abs(x)
    value = (a + 2 * tau) * math.exp(-a / tau) - 2 * tau
    return value if x >= 0 else -value


def _slope(x: float, tau: float) -> float:
    """``G'(x) = −(1 + |x|/τ)·e^(−|x|/τ)``."""
    a = abs(x) / tau
    return -(1 + a) * math.exp(-a)


def signal_ms(f: Flashes, delay_ms: float) -> float:
    """``S = ½·[G(s + d) − 2·G(s) + G(s − d)]``: the cell's output summed over one pass
    whose second light comes ``delay_ms`` after the first; below naught the other way."""
    if not (math.isfinite(delay_ms) and abs(delay_ms) <= DELAY_MS[1]):
        raise ValueError(f"the second light comes at most {DELAY_MS[1]:g} ms before or after")
    d, tau = f.flash_ms, f.cell_ms
    return (_g(delay_ms + d, tau) - 2 * _g(delay_ms, tau) + _g(delay_ms - d, tau)) / 2


def best_ms(f: Flashes) -> float:
    """The delay with the strongest signal: where the slope of ``S`` is naught. From
    ``d + τ`` on ``S`` only falls, so the search is between naught and there."""
    d, tau = f.flash_ms, f.cell_ms
    low, high = 0.0, d + tau
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        rises = _slope(middle + d, tau) - 2 * _slope(middle, tau) + _slope(middle - d, tau) > 0
        low, high = (middle, high) if rises else (low, middle)
    return (low + high) / 2


def _crossing(f: Flashes, wanted: float, below: float, above: float) -> float:
    """Between ``below``, where the signal is under ``wanted``, and ``above``, where it is over."""
    d, tau = f.flash_ms, f.cell_ms
    for _ in range(HALVINGS):
        middle = (below + above) / 2
        s = (_g(middle + d, tau) - 2 * _g(middle, tau) + _g(middle - d, tau)) / 2
        below, above = (middle, above) if s < wanted else (below, middle)
    return (below + above) / 2


def limits_ms(f: Flashes) -> tuple[float, float]:
    """The shortest and the longest delay at which movement is seen."""
    best = best_ms(f)
    d, tau = f.flash_ms, f.cell_ms
    most = (_g(best + d, tau) - 2 * _g(best, tau) + _g(best - d, tau)) / 2
    # Ten τ past the best the signal is far under two thirds.
    return _crossing(f, SEEN * most, 0.0, best), _crossing(f, SEEN * most, best + 10 * tau, best)


def _eye(f: Flashes, since_ms: float) -> tuple[float, float]:
    """``(y, z)``: a place's answer and its delayed copy ``since_ms`` after its light went on."""

    def step(t: float) -> tuple[float, float]:
        x = max(0.0, t) / f.cell_ms
        return -math.expm1(-x), 1 - (1 + x) * math.exp(-x)

    on, off = step(since_ms), step(since_ms - f.flash_ms)
    return on[0] - off[0], on[1] - off[1]


def halves(f: Flashes, at_ms: float) -> tuple[float, float]:
    """``(z₁·y₂, z₂·y₁)`` ``at_ms`` after the first light: the half that answers "first
    light, then second", and the one that answers the reverse."""
    if not math.isfinite(at_ms):
        raise ValueError("the time is a number")
    y1, z1 = _eye(f, at_ms)
    y2, z2 = _eye(f, at_ms - f.delay_ms)
    return z1 * y2, z2 * y1


def lit(f: Flashes, into_ms: float) -> tuple[bool, bool]:
    """Whether the first and the second light shine ``into_ms`` into a pass."""
    if not (math.isfinite(into_ms) and into_ms >= 0):
        raise ValueError("the time runs from the pass's start")
    return into_ms < f.flash_ms, f.delay_ms <= into_ms < f.delay_ms + f.flash_ms


@dataclass(frozen=True)
class FlashFigures:
    #: The dark between the lights; below naught they overlap.
    pause_ms: float
    #: The signal as a share of the strongest.
    strength: float
    #: "together", "moves" or "after".
    seen: str
    #: The limits of movement and the best delay.
    from_ms: float
    until_ms: float
    best_ms: float
    #: Pictures a second, were each shown for one delay; None for two lights at once.
    per_second: float | None
    #: From one pass's start to the next's: ``s + d`` and the dark second.
    pass_ms: float


def figures(f: Flashes) -> FlashFigures:
    """The page's numbers for one pair of lights."""
    best = best_ms(f)
    shortest, longest = limits_ms(f)
    most = signal_ms(f, best)
    return FlashFigures(
        pause_ms=f.delay_ms - f.flash_ms,
        strength=signal_ms(f, f.delay_ms) / most,
        seen="together" if f.delay_ms < shortest else "moves" if f.delay_ms <= longest else "after",
        from_ms=shortest,
        until_ms=longest,
        best_ms=best,
        per_second=1000 / f.delay_ms if f.delay_ms > 0 else None,
        pass_ms=f.delay_ms + f.flash_ms + REST_MS,
    )
