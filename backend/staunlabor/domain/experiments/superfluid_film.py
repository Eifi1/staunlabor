"""The cup that empties itself (the page ``helium``): liquid helium colder than
2.1768 K creeps up the wall of its cup as a film, over the rim and away, because
a part of it flows without friction.

**The part without friction** (:func:`superfluid_share`). Below the lambda point
liquid helium behaves as a mixture of a normal fluid and a superfluid without
viscosity (the two-fluid model). The superfluid's share is Donnelly and Barenghi's
recommended table (*J. Phys. Chem. Ref. Data* 27, 1217, 1998, table 2.4), read
straight between its rows; at 2.1768 K and above it is naught.

**The film** is ``d = k/h'^(1/3)`` thick, ``k = 3.0·10⁻⁶ cm^(4/3)`` on clean glass
(Ham and Jackson, after C. J. Duthler's thesis, Michigan State University, 1970,
eq. 58), and is thinnest at the rim. Only the superfluid in it moves, and only up to
a critical speed. How much crosses each centimetre of rim in a second Duthler
measured on glass beakers at 1.28 and 1.65 K and put into one law (his eq. 62),
``σ = 10·(ρs/ρ)·h'^(−1/4)·10⁻⁵ cm³/(s·cm)``, ``h' = h + 1.5 cm``, ``h`` the rim's
height over the liquid the film comes from. The speed follows from
``σ = (ρs/ρ)·v·d`` (his eq. 4).

**The cup** (:func:`figures`, :func:`level_after`). All goes over the inner edge,
the smallest circumference on the way, so in a round cup ``D`` across the level
falls by ``4σ/D`` a second. The way over the rim grows with it, and
``dh'/dt = K·h'^(−1/4)`` has the closed form ``h'^(5/4) = h₀'^(5/4) + (5/4)·K·t``.

**With friction** the same film would be an ordinary thin film, driven at most by
its own weight, ``ρ·g·d³/(3η)`` a second and centimetre (the thin-film equation),
with helium's density and viscosity at 2.2 K, just above the lambda point (the
same tables). Since ``d³ = k³/h'`` it too has a closed form. A lower bound for the
time, which is all the page says of it. Derived.

**What it leaves out.** Evaporation. That the flow is a little faster while the levels
stand far apart (Duthler's law is for the smallest difference; he measured beakers
that fill, and the page takes the same law for one that empties, ``h`` from the inner
level, as Atkins proposed). Dirty or rough glass, on which up to twenty times more was
seen to flow. The law was measured at two temperatures; elsewhere the superfluid's
share carries it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: Where helium under its own vapour turns superfluid (Donnelly and Barenghi, 1998).
LAMBDA_K = 2.1768
#: Their table 2.4: the temperature, K, and the superfluid's share of the density. It has no row at
#: 1.4 K; that one is from their densities there (table 2.3, 0.13457 of 0.14514 g/cm³).
SHARES = (
    (1.0, 0.993),
    (1.05, 0.990),
    (1.1, 0.986),
    (1.15, 0.981),
    (1.2, 0.974),
    (1.25, 0.966),
    (1.3, 0.955),
    (1.35, 0.942),
    (1.4, 0.927),
    (1.45, 0.909),
    (1.5, 0.889),
    (1.55, 0.865),
    (1.6, 0.838),
    (1.65, 0.807),
    (1.7, 0.771),
    (1.75, 0.732),
    (1.8, 0.687),
    (1.85, 0.636),
    (1.9, 0.580),
    (1.95, 0.518),
    (2.0, 0.447),
    (2.05, 0.362),
    (2.1, 0.259),
    (2.11, 0.236),
    (2.12, 0.212),
    (2.13, 0.186),
    (2.14, 0.158),
    (2.15, 0.128),
    (2.16, 0.093),
    (2.17, 0.050),
    (2.171, 0.045),
    (2.172, 0.039),
    (2.173, 0.033),
    (2.174, 0.027),
    (2.175, 0.021),
    (2.176, 0.012),
    (LAMBDA_K, 0.0),
)
#: Helium just above the lambda point, at 2.2 K: its viscosity (table 12.3, Pa·s) and density (kg/m³).
ORDINARY_PA_S = 2.635e-6
ORDINARY_KG_M3 = 146.10
G_M_S2 = 9.80665

#: The film's thickness on glass 1 cm over the liquid, cm (its unit is cm^(4/3)).
FILM_CM = 3.0e-6
#: What crosses a centimetre of rim in a second were all of it superfluid and h' 1 cm, cm³/(s·cm).
FLOW_CM2_S = 1.0e-4
#: What Duthler adds to the rim's height, cm.
RIM_CM = 1.5

#: What the page offers: the temperature, the cup's inside across and its depth, mm.
TEMPS_K = (1.0, 2.5)
INSIDES_MM = (2.0, 30.0)
DEPTHS_MM = (20.0, 100.0)
#: A full cup's level stands this far under the rim, mm.
FULL_UNDER_MM = 5.0
HOUR_S = 3600.0


@dataclass(frozen=True)
class Cup:
    #: The helium's temperature.
    temp_k: float = 1.6
    #: D: the cup's inside, across.
    inside_mm: float = 10.0
    #: From the cup's bottom to its rim.
    depth_mm: float = 50.0
    #: How high the helium stands in it.
    level_mm: float = 45.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.temp_k) and TEMPS_K[0] <= self.temp_k <= TEMPS_K[1]):
            raise ValueError("the helium has 1 to 2.5 K")
        if not (math.isfinite(self.inside_mm) and INSIDES_MM[0] <= self.inside_mm <= INSIDES_MM[1]):
            raise ValueError("the cup is 2 to 30 mm across inside")
        if not (math.isfinite(self.depth_mm) and DEPTHS_MM[0] <= self.depth_mm <= DEPTHS_MM[1]):
            raise ValueError("the cup is 20 to 100 mm deep")
        if not (math.isfinite(self.level_mm) and 0 <= self.level_mm <= self.depth_mm - FULL_UNDER_MM):
            raise ValueError("the helium stands between the bottom and 5 mm under the rim")


@dataclass(frozen=True)
class HeliumFigures:
    #: The share of the helium that flows without friction.
    share: float
    #: The film at the rim, nm.
    film_nm: float
    #: How fast the superfluid in it runs, cm/s; naught where there is none.
    speed_cm_s: float
    #: What crosses each centimetre of rim in an hour, cm³.
    rate_cm2_h: float
    #: How far the level sinks within the next hour, mm.
    sinks_mm: float
    #: Until the cup is empty, h, and from full to empty; None where nothing flows without friction.
    left_h: float | None
    whole_h: float | None
    #: From full to empty with friction, h: at least so long.
    sticky_h: float


def superfluid_share(temp_k: float) -> float:
    """``ρs/ρ``: the table, straight between its rows; naught from the lambda point up."""
    if not (math.isfinite(temp_k) and temp_k >= SHARES[0][0]):
        raise ValueError("the table is used from 1 K up")
    for (cold, more), (warm, less) in pairwise(SHARES):
        if temp_k <= warm:
            return more + (less - more) * (temp_k - cold) / (warm - cold)
    return 0.0


def _over_cm(cup: Cup, level_mm: float) -> float:
    """``h'``: the rim's height over the level, with Duthler's 1.5 cm, in cm."""
    return (cup.depth_mm - level_mm) / 10 + RIM_CM


def _fall(cup: Cup) -> float:
    """``K = 4·σ₁/D``: how fast the level would fall at ``h'`` = 1 cm, cm/s."""
    return 4 * FLOW_CM2_S * superfluid_share(cup.temp_k) / (cup.inside_mm / 10)


def level_after(cup: Cup, seconds: float) -> float:
    """The level ``seconds`` on, mm: ``h'^(5/4) = h₀'^(5/4) + (5/4)·K·t``, naught once empty."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("time goes on by naught or more seconds")
    fall = _fall(cup)
    if fall == 0:
        return cup.level_mm
    over = (_over_cm(cup, cup.level_mm) ** 1.25 + 1.25 * fall * seconds) ** 0.8
    return min(cup.level_mm, max(0.0, cup.depth_mm - 10 * (over - RIM_CM)))


def _hours_from(cup: Cup, level_mm: float) -> float | None:
    """From ``level_mm`` to empty, hours; None where nothing flows without friction."""
    fall = _fall(cup)
    if fall == 0:
        return None
    way = _over_cm(cup, 0.0) ** 1.25 - _over_cm(cup, level_mm) ** 1.25
    return way / (1.25 * fall) / HOUR_S


def _sticky_hours(cup: Cup) -> float:
    """From full to empty with friction, hours: ``dh'/dt = (4/D)·ρg·k³/(3η·h')``."""
    # k³ in m⁴ over 3η/(ρg) in m·s, for h' in m: m²/s, a flow over each metre of rim times h'.
    flow = ORDINARY_KG_M3 * G_M_S2 * (FILM_CM**3 * 1e-8) / (3 * ORDINARY_PA_S)
    top = _over_cm(cup, cup.depth_mm - FULL_UNDER_MM) / 100
    foot = _over_cm(cup, 0.0) / 100
    return (foot**2 - top**2) / 2 / (4 * flow / (cup.inside_mm / 1000)) / HOUR_S


def figures(cup: Cup) -> HeliumFigures:
    """The page's numbers for ``cup`` as it stands."""
    share = superfluid_share(cup.temp_k)
    over = _over_cm(cup, cup.level_mm)
    film = FILM_CM / over ** (1 / 3)
    rate = FLOW_CM2_S * share / over**0.25
    return HeliumFigures(
        share=share,
        film_nm=film * 1e7,
        speed_cm_s=rate / (share * film) if share > 0 else 0.0,
        rate_cm2_h=rate * HOUR_S,
        sinks_mm=cup.level_mm - level_after(cup, HOUR_S),
        left_h=_hours_from(cup, cup.level_mm),
        whole_h=_hours_from(cup, cup.depth_mm - FULL_UNDER_MM),
        sticky_h=_sticky_hours(cup),
    )
