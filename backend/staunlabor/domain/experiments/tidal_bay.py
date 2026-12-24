"""The bay that swings with the tide: a long channel, open to the sea at one end,
in which the tide outside sets the water sloshing.

**The exhibit.** At the head of the Bay of Fundy the water rises and falls by
some 13 m, at spring tide by some 16 (German Wikipedia, "Bay of Fundy"); the
average range worldwide is 1 m (English Wikipedia, "Bay of Fundy"). The moon
does not pull harder there. The bay and the Gulf of Maine before it, out to the
edge of the shelf, are a basin whose own slosh takes nearly as long as the tide.

**The waves** (:func:`speed_ms`). A tide is so long that even the ocean is
shallow to it: it runs with ``c = √(g·h)`` (Wikipedia, "Tidal resonance"), 31 m/s
in 100 m of water.

**The bay's own period** (:func:`own_h`). Open at one end, the longest standing
wave has its node at the mouth and its belly at the head, a quarter of a wave:
``T₀ = 4L/c``, "the simple Merian formula for a bay" (Rao, International
Hydrographic Review 1969). Shut at both ends it is a lake and half a wave fits:
``2L/c`` (:func:`lake_h`; Merian 1828, Wikipedia, "Seiche").

**The forced tide** (:func:`profile`). The linear equations of long waves in a
channel of one depth and one width, with a friction that grows with the current:
``∂u/∂t = −g·∂η/∂x − λu``, ``∂η/∂t = −h·∂u/∂x``. The sea sets the level at the
mouth, no water passes the head. For a tide ``e^{iωt}`` that gives
``η(x) = η₀·cos κ(L − x)/cos κL`` with ``κ = (ω/c)·√(1 − iλ/ω)``; solved here,
no source read writes it out. The size of ``1/cos κL`` is how many times farther
the water goes up and down at the head than at the mouth.

**The friction** is given as the time in which the bay, left alone, would slosh
down to 1/e: ``τ = 2/λ``. The quality factor is ``Q = ω₀/λ = πτ/T₀``.

**The page's bay** (:class:`Setup`). Garrett reads from the tides of the Bay of
Fundy and the Gulf of Maine "a resonant period of about 13.3 hours and a Q, for
M2, of about 5" (WHOI GFD lecture 4, 2004). An even channel is chosen that has
both: 100 m deep (assumed), hence 375 km long, 21 h to slosh down. The length and
the depth are therefore a stand-in, not a survey.

**What it leaves out.** The funnel and the shoaling towards the head, which raise
the tide further, so the model's 5 m stay far under the 13 m measured; the two
arms at the head; the earth's turning, which tilts the tide across the gulf; the
friction's growth with the square of the current; the moon's pull on the bay's
own water; the bay's effect back on the tide at its mouth.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G = 9.80665
#: The tides that knock at the mouth, their periods in hours ("Theory of tides"):
#: the moon's, twice a day (M2), and the one that comes once a day (K1), the moon's and the sun's together.
TIDES_H = {"twice": 12.4206012, "once": 23.93447213}
#: The range of the tide at the mouth, m: the average worldwide.
OUTSIDE_M = 1.0
#: The sliders' ends, which are the engine's.
SHORTEST_KM = 50.0
LONGEST_KM = 800.0
SHALLOWEST_M = 20.0
DEEPEST_M = 300.0
SOONEST_H = 5.0
LATEST_H = 60.0


@dataclass(frozen=True)
class Setup:
    #: L: from the mouth to the head.
    length_km: float = 375.0
    #: h: the water's depth, the same everywhere.
    depth_m: float = 100.0
    #: τ: how long the bay, left alone, takes to slosh down to 1/e.
    fade_h: float = 21.0
    #: Which tide comes in: twice a day or once a day.
    tide: str = "twice"

    def __post_init__(self) -> None:
        if not SHORTEST_KM <= self.length_km <= LONGEST_KM:
            raise ValueError("the bay is 50 to 800 km long")
        if not SHALLOWEST_M <= self.depth_m <= DEEPEST_M:
            raise ValueError("the water is 20 to 300 m deep")
        if not SOONEST_H <= self.fade_h <= LATEST_H:
            raise ValueError("the bay sloshes down in 5 to 60 h")
        if self.tide not in TIDES_H:
            raise ValueError("the tide comes twice or once a day")


@dataclass(frozen=True)
class Place:
    #: How many times farther the water goes up and down here than at the mouth.
    times: float
    #: How much later than at the mouth high water comes, as an angle from 0 to 2π.
    lag: float


def speed_ms(depth_m: float) -> float:
    """``c = √(g·h)``: how fast a wave far longer than the water is deep runs."""
    return math.sqrt(G * depth_m)


def own_h(setup: Setup) -> float:
    """``T₀ = 4L/c``: the bay's own slosh, open at the mouth, hours."""
    return 4 * setup.length_km * 1000 / speed_ms(setup.depth_m) / 3600


def lake_h(setup: Setup) -> float:
    """``2L/c``: the same basin with its mouth shut, a lake, hours."""
    return 2 * setup.length_km * 1000 / speed_ms(setup.depth_m) / 3600


def quarter_km(setup: Setup) -> float:
    """``c·T/4``: a quarter of the tide's wavelength in water this deep."""
    return speed_ms(setup.depth_m) * TIDES_H[setup.tide] * 3600 / 4 / 1000


def _wave_angle(setup: Setup, km: float) -> tuple[float, float]:
    """``κ·x`` as ``a − ib``: how far a wave turns over ``km``, and how much it fades."""
    turn = math.pi / 2 * km / quarter_km(setup)
    # λ/ω with λ = 2/τ and ω = 2π/T.
    friction = TIDES_H[setup.tide] / (math.pi * setup.fade_h)
    root = math.hypot(1.0, friction)
    return turn * math.sqrt((root + 1) / 2), turn * math.sqrt((root - 1) / 2)


def _cosine(a: float, b: float) -> tuple[float, float]:
    """``cos(a − ib)``, its real and its imaginary part."""
    return math.cos(a) * math.cosh(b), math.sin(a) * math.sinh(b)


def profile(setup: Setup, share: float) -> Place:
    """The tide at ``share`` of the way from the mouth (0) to the head (1):
    ``cos κ(L − x)/cos κL``, its size and how far it lags."""
    if not 0 <= share <= 1:
        raise ValueError("a place lies between the mouth and the head")
    top_re, top_im = _cosine(*_wave_angle(setup, setup.length_km * (1 - share)))
    low_re, low_im = _cosine(*_wave_angle(setup, setup.length_km))
    size = low_re * low_re + low_im * low_im
    re = (top_re * low_re + top_im * low_im) / size
    im = (top_im * low_re - top_re * low_im) / size
    # Taken from naught, or the mouth itself would lag by a negative zero.
    lag = 0.0 - math.atan2(im, re)
    return Place(times=math.hypot(re, im), lag=lag if lag >= 0 else lag + 2 * math.pi)


def level_m(setup: Setup, place: Place, hours: float) -> float:
    """The water over its mean level ``hours`` after high water at the mouth."""
    return OUTSIDE_M / 2 * place.times * math.cos(2 * math.pi * hours / TIDES_H[setup.tide] - place.lag)


@dataclass(frozen=True)
class TideFigures:
    speed_ms: float
    #: The tide's quarter wavelength in this water, km, and how many of them the bay is long.
    quarter_km: float
    quarters: float
    #: T₀: the bay's own slosh; the same basin shut at the mouth; the tide's period; hours.
    own_h: float
    lake_h: float
    tide_h: float
    #: Q: how sharply the bay is tuned.
    quality: float
    #: The head's range, m, and how many hours after the mouth its high water comes.
    head_m: float
    lag_h: float


def figures(setup: Setup) -> TideFigures:
    """The page's numbers."""
    head = profile(setup, 1.0)
    quarter, own, tide = quarter_km(setup), own_h(setup), TIDES_H[setup.tide]
    return TideFigures(
        speed_ms=speed_ms(setup.depth_m),
        quarter_km=quarter,
        quarters=setup.length_km / quarter,
        own_h=own,
        lake_h=lake_h(setup),
        tide_h=tide,
        quality=math.pi * setup.fade_h / own,
        head_m=OUTSIDE_M * head.times,
        lag_h=head.lag / (2 * math.pi) * tide,
    )
