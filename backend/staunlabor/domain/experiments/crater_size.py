"""A crater far bigger than its stone: how wide a hole a body from space leaves.

The page is ``crater``. The rules are those of the *Earth Impact Effects
Program* (G. S. Collins, H. J. Melosh, R. A. Marcus, *Meteoritics & Planetary
Science* 40 (2005) 817-840; the authors' copy at impact.ese.ic.ac.uk), whose
equation numbers stand below. They are scaling laws: small shots in the
laboratory and nuclear explosions carried on to the size of mountains, for
"no observational or experimental data exist for impact craters larger than a
few tens of meters in diameter".

**The first hole** (:func:`transient_m`, eq. 21): it opens before anything
slides back, ``1.161·(ρ_i/ρ_t)^(1/3)·L^0.78·v^0.44·g^(−0.22)·sin^(1/3)θ``, for solid
rock where gravity stops the growing. The factor 1.161 is "a best estimate
within a range of 0.8 to 1.5", so the page gives that range too
(:data:`FACTOR_RANGE`).

**The crater that stays** (:func:`crater_m`). A small one loses its steep
walls and ends as a bowl a quarter wider (eq. 22). From a first hole of 2.56 km
on it caves in and becomes wide and flat, ``1.17·D^1.13/3.2^0.13`` in km (eq. 27).
At the border the two rules do not meet: 3.2 km below, 2.9 km above.

**Its depth** (:func:`depth_m`), rim to floor. The bowl's follows from eqs. 22 to
26 and 48, all of them in proportion to the width: 0.213 of it
(derived). The wide one's is ``0.4·D^0.3`` in km (eq. 28), taken
by the authors from Venus.

**Energy** (eq. 1) ``π·ρ·L³·v²/12``, and in TNT at their 4.18·10¹⁵ J a megaton.

**How often** (:func:`years_between`): eq. 2 counts the near-earth asteroids larger
than ``L`` km, ``1148·L^(−2.354)``, each of which meets the earth with a chance of
about 1.6·10⁻⁹ a year. The product, turned round, is a mean time; that step is
derived, the program itself goes by the energy (eq. 3).

**What it leaves out.** The way through the air: the speed is the one at the
ground, and most bodies of stone or ice under some 100 m never get there in one
piece (:data:`BREAKS_UNDER_M`; Wikipedia's "Impact event" lists stones up to 85 m that
burst in the air and from 100 m on ones that leave a crater, for 17 km/s and 45°;
that ice does no better is assumed). Water over the ground, layers and cracks in the
rock, the weather that wears a crater down; melt, thrown-out rock, blast and
quake. And any crater that is not round: the rule knows a width only, and a very
shallow hit does leave a long one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The earth's pull at its surface, m/s².
G = 9.81
#: Eq. 21's factor for solid rock, and the range the authors know it in.
FACTOR = 1.161
FACTOR_RANGE = (0.8, 1.5)
#: The first hole over which the crater caves in, and the width where that begins, km (eqs. 22, 27).
CAVES_IN_KM = 2.56
CHANGE_KM = 3.2
#: The bowl's width over the first hole's (eq. 22).
WIDER = 1.25
#: Joules in a kilogram of TNT: the authors' 4.18·10¹⁵ J a megaton.
TNT_J_KG = 4.18e6
#: Asteroids near the earth over 1 km, the power they thin out by, and one's chance a year to hit (eqs. 2, 3).
ASTEROIDS = 1148.0
THINS_BY = 2.354
CHANCE_A_YEAR = 1.6e-9
#: Smaller bodies of stone or ice mostly burst in the air.
BREAKS_UNDER_M = 100.0

#: Densities, kg/m³: iron and stone as the authors' examples have them; ice in the middle of their
#: 500 to 1500 for comets.
STUFFS: dict[str, float] = {"iron": 8000.0, "stone": 2700.0, "ice": 1000.0}
#: The ground's: layers of sediment, or crystalline rock such as granite.
GROUNDS: dict[str, float] = {"sediment": 2500.0, "crystalline": 2750.0}


@dataclass(frozen=True)
class Impact:
    #: What the body is made of: ``iron``, ``stone`` or ``ice``.
    stuff: str = "iron"
    #: L: its diameter as it strikes, m.
    diameter_m: float = 40.0
    #: v: its speed at the ground, km/s.
    speed_km_s: float = 10.0
    #: θ: how steeply it comes in, degrees above the ground.
    angle_deg: float = 45.0
    #: What it strikes: ``sediment`` or ``crystalline`` rock.
    ground: str = "sediment"

    def __post_init__(self) -> None:
        if self.stuff not in STUFFS:
            raise ValueError(f"the body is one of {', '.join(STUFFS)}")
        if self.ground not in GROUNDS:
            raise ValueError(f"the ground is one of {', '.join(GROUNDS)}")
        if not (math.isfinite(self.diameter_m) and 30 <= self.diameter_m <= 20_000):
            raise ValueError("the body is 30 m to 20 km across")
        if not (math.isfinite(self.speed_km_s) and 5 <= self.speed_km_s <= 72):
            raise ValueError("the body strikes at 5 to 72 km/s")
        if not (math.isfinite(self.angle_deg) and 15 <= self.angle_deg <= 90):
            raise ValueError("the path is 15 to 90 degrees steep")


def transient_m(i: Impact, factor: float) -> float:
    """Eq. 21: the first hole's width at the ground's level, before anything slides back."""
    heavier = STUFFS[i.stuff] / GROUNDS[i.ground]
    steep = math.sin(math.radians(i.angle_deg))
    moved = i.diameter_m**0.78 * (i.speed_km_s * 1000) ** 0.44 * G**-0.22
    return factor * math.cbrt(heavier) * moved * math.cbrt(steep)


def caves_in(first_m: float) -> bool:
    """Whether a first hole this wide caves in, so that a wide flat crater stays, not a bowl."""
    return first_m > CAVES_IN_KM * 1000


def crater_m(first_m: float) -> float:
    """The crater that stays, rim to rim: eq. 22 for a bowl, eq. 27 for one that caved in."""
    if not caves_in(first_m):
        return WIDER * first_m
    return 1000 * 1.17 * (first_m / 1000) ** 1.13 / CHANGE_KM**0.13


def hole_m(first_m: float) -> float:
    """Eq. 25: how deep the first hole is, ``D_tc/(2√2)``."""
    return first_m / (2 * math.sqrt(2))


def rim_m(first_m: float) -> float | None:
    """Eq. 48: how high a bowl's rim stands over the ground; the authors give none for a caved-in crater."""
    return None if caves_in(first_m) else 0.07 * first_m**4 / crater_m(first_m) ** 3


def depth_m(first_m: float) -> float:
    """From the rim down to the floor. A bowl's: the hole and the rim less the rubble at the bottom
    (eqs. 23, 24, 26); a caved-in crater's by eq. 28."""
    wide, rim = crater_m(first_m), rim_m(first_m)
    if rim is None:
        return 1000 * 0.4 * (wide / 1000) ** 0.3
    hole = hole_m(first_m)
    rubble = 2.8 * 0.032 * wide * (hole + rim) / hole
    return hole + rim - rubble


def tnt_times(speed_km_s: float) -> float:
    """``v²/2`` over TNT's energy: how many times its own mass in TNT a body carries."""
    return (speed_km_s * 1000) ** 2 / 2 / TNT_J_KG


def years_between(diameter_m: float) -> float:
    """The mean time between two asteroids at least this big, anywhere on the earth."""
    return (diameter_m / 1000) ** THINS_BY / (ASTEROIDS * CHANCE_A_YEAR)


@dataclass(frozen=True)
class CraterFigures:
    #: The body's mass and its energy of motion.
    mass_kg: float
    energy_j: float
    #: The energy in megatons of TNT, and how many times the body's own mass in TNT that is.
    megatons: float
    tnt_times: float
    #: The first hole's width and depth.
    first_m: float
    hole_m: float
    #: The crater that stays, and that with the factor's two ends.
    crater_m: float
    least_m: float
    most_m: float
    #: The crater over the body.
    times: float
    #: Rim to floor, and the rim over the ground (none given for a caved-in crater).
    depth_m: float
    rim_m: float | None
    #: Whether it caved in, a wide flat crater and no bowl.
    caved_in: bool
    #: The mean time between two asteroids at least this big, years.
    years: float
    #: Whether such a body mostly bursts in the air before it gets here.
    breaks: bool


def figures(i: Impact) -> CraterFigures:
    """The page's numbers for ``i``."""
    mass = STUFFS[i.stuff] * math.pi * i.diameter_m**3 / 6
    times = tnt_times(i.speed_km_s)
    first = transient_m(i, FACTOR)
    wide = crater_m(first)
    least, most = (crater_m(transient_m(i, factor)) for factor in FACTOR_RANGE)
    return CraterFigures(
        mass_kg=mass,
        energy_j=mass * times * TNT_J_KG,
        megatons=mass * times / 1e9,
        tnt_times=times,
        first_m=first,
        hole_m=hole_m(first),
        crater_m=wide,
        least_m=least,
        most_m=most,
        times=wide / i.diameter_m,
        depth_m=depth_m(first),
        rim_m=rim_m(first),
        caved_in=caves_in(first),
        years=years_between(i.diameter_m),
        breaks=i.stuff != "iron" and i.diameter_m < BREAKS_UNDER_M,
    )
