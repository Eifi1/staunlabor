"""The first sound wins (the page ``precedence``): two loudspeakers say the same, the second a little later, and for a while
one hears the first alone.

**The measurements** are Helmut Haas's ("The influence of a single echo on the audibility of speech", *Journal of the Audio
Engineering Society* 20, 146, 1972, the English translation of his dissertation of 1949). The page takes from them:

* **what is heard** (:func:`_kind`): from 1 to 30 ms only the first loudspeaker, louder and fuller than alone; around 40 ms the
  second is noticed as a further source; later the echo is heard for itself and begins to disturb;
* **how much louder the second must be** (:data:`EQUAL_DB`) for both to sound equally loud: 10 dB from 5 to 30 ms, less
  before and after (the mean curve of his figure 7, read off to one decibel);
* **the critical delay**, from which on half the listeners feel disturbed: 68 ms at 5.3 syllables a second and equal loudness, and
  his values for other levels (:data:`CRITICAL_DB`) and speeds (:data:`CRITICAL_SPEED`).

**The page's own steps.** He found the second loudspeaker inaudible at equal level, and as loud as the first at +10 dB; from when on
it is noticed in between he did not state (up to 10 dB more he held possible for hearers whom something else distracts). Up to 30 ms the
model lets the first alone be heard until both are equally loud, a sharp edge. His curve of equal loudness ends at 50 ms with
6 dB; for longer delays the model keeps those 6 dB to tell when both are heard. Between his levels one over the critical delay is drawn as a straight line, from naught at −10 dB, where he
found almost no disturbance at all; above +10 dB it stays as there. Between his speeds the critical delay itself is. He
never changed both at once; the page multiplies the two::

    t_k = t_k(level) · t_k(speed) / 68 ms

The share of listeners disturbed rises over the delay as a bell curve's sum, half at ``t_k``, with the width ``0.3·t_k``, which was
fitted by eye to his figures 11 and 12::

    p = Φ((t/t_k − 1)/0.3)

**Two sums**: the second sound's detour ``s = c·t``, and how much louder both are together, ``10·lg(1 + 10^(L/10))``: the energies add,
as he found it for equal loudness.

**Left out**: delays under 1 ms, where the sound stands between the two loudspeakers (the page ``stereo``); the room's own reverberation,
which moves the critical delay (44 ms on his roof, 68 ms in his lecture room, 78 ms when that was empty); the echo's direction and timbre;
sounds other than speech; more than one echo; the differences between people beyond the share.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise
from typing import Literal

Kind = Literal["one", "both", "edge", "echo"]

#: The speed of sound at 20 °C, as the page ``locate`` takes it.
SOUND_M_S = 343.0
#: The page's ends: the second sound's delay, its level against the first, and the speed of the speech in syllables a second.
DELAY_MS = (1.0, 200.0)
LEVEL_DB = (-10.0, 15.0)
SPEED = (3.5, 7.4)
#: Up to here the first loudspeaker alone is heard.
ONE_MS = 30.0
#: Delay, ms, and the level, dB, at which the second loudspeaker sounds as loud as the first (Haas, figure 7).
EQUAL_DB = ((1.0, 4.0), (2.5, 8.0), (5.0, 10.0), (30.0, 10.0), (40.0, 8.0), (50.0, 6.0))
#: Level, dB, and critical delay, ms (Haas, figure 12); at ``SILENT_DB`` there is none.
CRITICAL_DB = ((-6.0, 175.0), (-3.0, 108.0), (0.0, 68.0), (10.0, 60.0))
SILENT_DB = -10.0
#: Syllables a second and critical delay, ms (Haas, figure 11).
CRITICAL_SPEED = ((3.5, 92.0), (5.3, 68.0), (7.4, 40.0))
#: The critical delay at equal loudness and ordinary speed.
CRITICAL_MS = 68.0
#: The width of the rise from nobody to everybody, as a share of the critical delay.
WIDTH = 0.3


@dataclass(frozen=True)
class Echo:
    """The second loudspeaker's delay and its level against the first, and how fast the speech is."""

    delay_ms: float = 10.0
    level_db: float = 0.0
    speed: float = 5.3

    def __post_init__(self) -> None:
        for name, (low, high) in {"delay_ms": DELAY_MS, "level_db": LEVEL_DB, "speed": SPEED}.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Figures:
    """What is heard (``kind``), the detour that makes this delay, how much louder both are than the first alone, the share of
    a syllable the second lags, the share of listeners disturbed, the critical delay (``None`` beyond the page's longest),
    and the level at which both sound equally loud (``None`` where it was not measured)."""

    kind: Kind
    detour_m: float
    louder_db: float
    lag: float
    disturbed: float
    critical_ms: float | None
    equal_db: float | None


def _between(points: tuple[tuple[float, float], ...], x: float) -> float:
    """The straight lines through ``points``, level beyond their ends."""
    if x <= points[0][0]:
        return points[0][1]
    for (x0, y0), (x1, y1) in pairwise(points):
        if x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return points[-1][1]


def _hurry(echo: Echo) -> float:
    """One over the critical delay, 1/ms; naught where no echo disturbs."""
    by_level = _between(((SILENT_DB, 0.0), *((level, 1 / ms) for level, ms in CRITICAL_DB)), echo.level_db)
    return by_level * CRITICAL_MS / _between(CRITICAL_SPEED, echo.speed)


def _kind(echo: Echo, ratio: float, equal: float) -> Kind:
    # A whisker of room: 68 times one over 68 may fall a rounding short of one.
    if ratio >= 1 - 1e-9:
        return "echo"
    if echo.level_db >= equal:
        return "both"
    return "one" if echo.delay_ms <= ONE_MS else "edge"


def figures(echo: Echo) -> Figures:
    """What two loudspeakers saying the same are heard as."""
    hurry = _hurry(echo)
    ratio = echo.delay_ms * hurry
    # Beyond Haas's last delay this stays at his last level: that chooses the kind, but is not given as measured.
    equal = _between(EQUAL_DB, echo.delay_ms)
    return Figures(
        kind=_kind(echo, ratio, equal),
        detour_m=SOUND_M_S * echo.delay_ms / 1000,
        louder_db=10 * math.log10(1 + 10 ** (echo.level_db / 10)),
        lag=echo.delay_ms * echo.speed / 1000,
        disturbed=(1 + math.erf((ratio - 1) / (WIDTH * math.sqrt(2)))) / 2,
        critical_ms=1 / hurry if hurry * DELAY_MS[1] >= 1 else None,
        equal_db=equal if echo.delay_ms <= EQUAL_DB[-1][0] else None,
    )
