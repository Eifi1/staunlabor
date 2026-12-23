"""Growth that levels off (the page ``yeast``): yeast in a flask doubles, ever
more slowly, until the amount stays level; and what a steady harvest does to it.

T. Carlson weighed out yeast growing in wort every hour for eighteen hours
(*Biochem. Z.* 57, 313, 1913): from 9.6 to 661.8. His paper was not read; the
nineteen amounts (:data:`CARLSON`) are Raymond Pearl's reprint of them (*The
Biology of Population Growth*, 1925, Appendix, Table 4), the same as Lomen and
Lovelock's data file (University of Arizona). They were measured "by a method of
centrifugation and subsequent determination of volume and mass", so they are no
counts of cells but "directly and with a high degree of accuracy proportional"
to them (Pearl, p. 10). Pearl names no unit, and neither does this module: an
amount is in Carlson's units.

**The law** (:func:`growth`). ``dN/dt = r·N·(1 − N/K)``: the logistic equation
(Verhulst 1838; Pearl and Reed 1920). While there is little yeast it grows as
its amount, ``r·N``, and doubles every ``ln 2/r``; of that growth only the share
of "still vacant places" ``(K − N)/K`` comes about (Gause, *The Struggle for
Existence*, 1934, ch. III). It is fastest half full, ``r·K/4`` at ``K/2``, and
naught at ``K``. Solved exactly, ``N(t) = K/(1 + (K/N₀ − 1)·e^(−r·t))``.

**Its numbers** (:class:`Flask`) are Pearl's fit to Carlson's yeast, ``y =
665/(1 + e^(4.1896 − 0.5355·x))``: ``K`` 665, ``r`` 0.5355 an hour, ``N₀``
``665/(1 + e^4.1896)`` = 9.93. Two slips of his book are put right here: its
equation prints 66.5, but its Table 4 is computed with 665; and it calls ``x``
days, where Carlson's yeast was measured every hour (Lomen and Lovelock, and
Mahaffy at San Diego State University).

**The harvest** (:func:`amount`, :func:`ends`). From an hour on, a steady ``H``
an hour is taken out, ``dN/dt = r·N·(1 − N/K) − H``. About the half, ``u = N −
K/2``, this is ``du/dt = −(r/K)·(u² − w²)`` with ``w² = K²/4 − H·K/r``, and solved
exactly too, ``u(s) = (u₀ + w²·τ)/(1 + u₀·τ)``, where ``τ`` is ``tanh(r·w·s/K)/w``
for ``w² > 0``, ``r·s/K`` for ``w² = 0`` and ``tan(r·v·s/K)/v``, ``v² = −w²``, for
``w² < 0`` (derived). Up to ``r·K/4`` two amounts stand level, ``K/2 ± w``: the
upper draws the stock to it, below the lower it runs out; above ``r·K/4`` it
always does. :func:`empty_after` is when.

**What it leaves out.** Why the growth stops: Richards (1928) and Gause put it down
to the yeast's own alcohol, which kills the young buds while there is still sugar
left, and Klem (1933), as Gause reports, saw no effect of so little alcohol;
here that is only the number ``K``, fixed for good. So the model lets a harvested
flask grow back at once, where a real one keeps its alcohol: the harvest is the
model of a fish stock or a forest, for which it is used, not of a brewer's
flask. The first hours in which freshly sown yeast hardly grows, the days after,
when the cells die, single cells and chance.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

#: Carlson's yeast, hour 0 to 18 (Pearl 1925, Appendix, Table 4, "Observed").
CARLSON = (
    9.6,
    18.3,
    29.0,
    47.2,
    71.1,
    119.1,
    174.6,
    257.3,
    350.7,
    441.0,
    513.3,
    559.7,
    594.8,
    629.4,
    640.8,
    651.1,
    655.9,
    659.6,
    661.8,
)
#: Pearl's fit to it, ``665/(1 + e^(4.1896 − 0.5355·t))``.
PEARL_K = 665.0
PEARL_R = 0.5355
PEARL_A = 4.1896
PEARL_START = PEARL_K / (1 + math.exp(PEARL_A))
#: The hour the page's harvest begins: the last Carlson measured, the flask full.
HARVEST_FROM_H = 18.0
#: The last hour the engine answers for.
MOST_H = 1_000.0


@dataclass(frozen=True)
class Flask:
    #: r: how fast a little yeast grows, a share of itself an hour.
    r_per_h: float = PEARL_R
    #: K: the most the flask can hold, in Carlson's units.
    capacity: float = PEARL_K
    #: N₀: the yeast sown at hour 0.
    start: float = PEARL_START
    #: H: what is taken out an hour, from ``harvest_from_h`` on.
    harvest_per_h: float = 0.0
    harvest_from_h: float = HARVEST_FROM_H

    def __post_init__(self) -> None:
        if not (math.isfinite(self.r_per_h) and 0.01 <= self.r_per_h <= 3):
            raise ValueError("yeast grows by 0.01 to 3 of itself an hour")
        if not (math.isfinite(self.capacity) and 10 <= self.capacity <= 10_000):
            raise ValueError("a flask holds 10 to 10000 units")
        if not (math.isfinite(self.start) and 0.01 <= self.start <= 10_000):
            raise ValueError("0.01 to 10000 units are sown")
        if not (math.isfinite(self.harvest_per_h) and 0 <= self.harvest_per_h <= 10_000):
            raise ValueError("a harvest takes naught to 10000 units an hour")
        if not (math.isfinite(self.harvest_from_h) and 0 <= self.harvest_from_h <= MOST_H):
            raise ValueError(f"the harvest begins at hour 0 to {MOST_H:g}")


def _hour(hour: float) -> None:
    if not (math.isfinite(hour) and 0 <= hour <= MOST_H):
        raise ValueError(f"the flask is followed from hour 0 to {MOST_H:g}")


def growth(f: Flask, n: float) -> float:
    """``r·N·(1 − N/K)``: what ``n`` units grow in an hour at this pace, less
    than naught where they are more than the flask holds."""
    return f.r_per_h * n * (1 - n / f.capacity)


def free(f: Flask, hour: float) -> float:
    """``N₀·e^(r·t)``: the same yeast without a limit."""
    _hour(hour)
    return f.start * math.exp(f.r_per_h * hour)


def _logistic(f: Flask, hour: float) -> float:
    return f.capacity / (1 + (f.capacity / f.start - 1) * math.exp(-f.r_per_h * hour))


def most_growth(f: Flask) -> float:
    """``r·K/4``: the fastest growth, at ``K/2``, and so the largest harvest that lasts."""
    return f.r_per_h * f.capacity / 4


def _w2(f: Flask) -> float:
    """``w² = K²/4 − H·K/r``; naught exactly where the harvest is ``r·K/4``."""
    return f.capacity * f.capacity / 4 * (1 - f.harvest_per_h / most_growth(f))


def ends(f: Flask) -> tuple[float, float] | None:
    """``K/2 ∓ w``: the two amounts that stand level under the harvest, the
    watershed below which the stock runs out and the one it settles at; without
    a harvest 0 and ``K``. ``None`` where the harvest is more than ``r·K/4``."""
    w2 = _w2(f)
    if w2 < 0:
        return None
    w = math.sqrt(w2)
    return (f.capacity / 2 - w, f.capacity / 2 + w)


def empty_after(f: Flask, begun: float) -> float | None:
    """How many hours the harvest takes to empty a flask that held ``begun``
    when it began; ``None`` where it never does. Where ``u(s) = −K/2``."""
    w2 = _w2(f)
    half = f.capacity / 2
    u0 = begun - half
    pace = f.r_per_h / f.capacity
    if w2 < 0:
        v = math.sqrt(-w2)
        # The angle r·v·s/K, between naught and π.
        return math.atan2(v * begun, -w2 - u0 * half) / (pace * v)
    w = math.sqrt(w2)
    if u0 >= -w:
        return None
    tau = -begun / (w2 + u0 * half)
    return tau / pace if w == 0 else math.atanh(w * tau) / (pace * w)


def _harvested(f: Flask, begun: float, s: float) -> float:
    """The amount ``s`` hours after the harvest began at ``begun``; naught once empty."""
    out = empty_after(f, begun)
    if out is not None and s >= out:
        return 0.0
    w2 = _w2(f)
    half = f.capacity / 2
    u0 = begun - half
    pace = f.r_per_h / f.capacity
    if w2 < 0:
        # Sine and cosine rather than the tangent, which has a pole on the way.
        v = math.sqrt(-w2)
        c, d = math.cos(pace * v * s), math.sin(pace * v * s)
        u = (u0 * c - v * d) / (c + u0 * d / v)
    else:
        w = math.sqrt(w2)
        tau = pace * s if w == 0 else math.tanh(pace * w * s) / w
        u = (u0 + w2 * tau) / (1 + u0 * tau)
    return max(0.0, half + u)


def amount(f: Flask, hour: float) -> float:
    """``N(t)``: the yeast in the flask, in Carlson's units."""
    _hour(hour)
    if f.harvest_per_h == 0 or hour <= f.harvest_from_h:
        return _logistic(f, hour)
    return _harvested(f, _logistic(f, f.harvest_from_h), hour - f.harvest_from_h)


def per_unit() -> tuple[tuple[float, float], ...]:
    """Carlson's yeast hour by hour: the mean of the amounts at its two ends and
    ``ln(N₂/N₁)``, how fast a unit of yeast grew. By the law that is ``r·(1 −
    N̄/K)``, a straight line falling from ``r`` to naught at ``K``."""
    return tuple(((a + b) / 2, math.log(b / a)) for a, b in itertools.pairwise(CARLSON))


def misses(f: Flask) -> float:
    """The root mean square of what the curve misses Carlson's nineteen amounts by."""
    return math.sqrt(sum((amount(f, float(h)) - seen) ** 2 for h, seen in enumerate(CARLSON)) / len(CARLSON))


@dataclass(frozen=True)
class YeastFigures:
    #: How long the yeast sown takes to double, a little over ln 2/r; None
    #: where at least half was sown. Without a harvest, as ``turn_h``.
    doubled_h: float | None
    #: When the flask is half full and grows fastest; None as above.
    turn_h: float | None
    #: r·K/4: the fastest growth, the largest harvest that lasts.
    most_growth: float
    #: What the yeast would be 18 hours on without a limit.
    free_18h: float
    #: The root mean square distance from Carlson's amounts.
    misses: float
    #: The amount when the harvest begins.
    begun: float
    #: The two amounts level under the harvest; None where it is too large.
    watershed: float | None
    settles: float | None
    #: The hour the flask is empty; None where the harvest lasts.
    empty_h: float | None


def figures(f: Flask) -> YeastFigures:
    """The page's numbers for ``f``."""
    begun = _logistic(f, f.harvest_from_h)
    level = ends(f)
    out = None if f.harvest_per_h == 0 else empty_after(f, begun)
    # K/N − 1 falls as e^(−r·t).
    room = f.capacity / f.start - 1
    half_sown = f.start >= f.capacity / 2
    return YeastFigures(
        doubled_h=None if half_sown else math.log(room / (f.capacity / (2 * f.start) - 1)) / f.r_per_h,
        turn_h=None if half_sown else math.log(room) / f.r_per_h,
        most_growth=most_growth(f),
        free_18h=free(f, 18.0),
        misses=misses(f),
        begun=begun,
        watershed=level[0] if level else None,
        settles=level[1] if level else None,
        empty_h=None if out is None else f.harvest_from_h + out,
    )
