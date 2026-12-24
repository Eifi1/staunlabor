"""The star that becomes a top (the page ``pulsar``): the core of a massive
star, 1350 km in radius, falls in to 12 km and keeps its angular momentum, so
it ends up turning many times a second.

**The spin** (:func:`period_s`). The core's angular momentum ``L = I·ω`` stays
("The neutron star retains most of its angular momentum", Wikipedia, "Pulsar"),
its moment of inertia is ``I = ⅖·M·R²`` as for a ball that is equally dense all
through, before and after, and its mass stays 1.4 suns. So ``ω ∝ 1/R²`` and
``P = P₀·(R/R₀)²``. The core's radius before its fall is that of the 11-sun
model of Ott, Burrows, Thompson, Livne and Walder (ApJS 164, 130, 2006,
arXiv astro-ph/0508462, Table 1: ``R_Fe`` = 1.35·10⁸ cm, 1.32 suns); the
neutron star's 12 km and 1.4 suns are what they, and those they quote, take
for a cold one.

**The limit** (:func:`hang_km`). At the equator the turning may ask for no more
than gravity gives, ``ω²·R ≤ G·M/R²``, the Keplerian rate of a rigid ball
(Lattimer and Prakash, Science 304, 536, 2004, arXiv astro-ph/0405262, eq. 3).
As the core shrinks, what the turning asks grows as ``1/R³`` and gravity only as
``1/R²``: their ratio is ``R_h/R`` with ``R_h = 4π²·R₀⁴/(G·M·P₀²)``. A core too
fast stops at ``R_h`` and never becomes a neutron star; Ott et al. say of such a
star that it will "remain centrifugally hung-up".

**The brake** (:func:`period_s` again, with an age). The star radiates and slows
down. The model takes the brake of a turning magnet, ``Ṗ = K/P``, with the
Crab pulsar's ``K = P·Ṗ`` from Lyne et al. (MNRAS 446, 857, 2015, arXiv
1410.0886, Table 2), so ``P² = P_b² + 2·K·t``. From it follows the age one
reads off a pulsar, ``P/(2·Ṗ)``, which is too great by the time the star would
have needed to slow down to the period it was born with.

**What it leaves out.** Everything of the star but its core: the envelope is
thrown out. That the core is denser inside than a ball equally dense all
through, that its layers turn at different rates, that part of its mass and of
its angular momentum is lost: from their simulation of a core of 10.47 s turning
as one Ott et al. reckon 1.30 ms at 12 km, this model has 0.83 ms. That a fast star
bulges, and relativity: with both, Lattimer and Prakash put the limit at 1045
instead of 1833 turns a second for one sun and 10 km. That the Crab's measured
brake is weaker than a magnet's at high spin (its index is about 2.5 between glitches, 2.342 over all, not 3).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The sun's gravitational parameter, m³/s², and the mass of core and star, suns.
GM_SUN = 1.32712440018e20
MASS_SUNS = 1.4
#: The radii of the core before its fall and of the neutron star, km.
CORE_KM = 1350.0
STAR_KM = 12.0
#: The core's turn before the fall, s: the slider's ends.
CORE_S = (1.0, 1000.0)
#: The longest age the page brakes for, years.
MOST_AGE_A = 5000.0
YEAR_S = 365.25 * 86400

#: The Crab pulsar on 5 July 1991 (Lyne et al. 2015, Table 2, MJD 48442.5): turns a second and
#: how many fewer each second; its age then, since July 1054.
CRAB_PER_S = 29.946923
CRAB_SLOWER = 3.77535e-10
CRAB_AGE_A = 937.0
#: The Crab's braking index between its glitches (the same paper).
CRAB_INDEX = 2.5
#: ``K = P·Ṗ``, s: the page's brake.
BRAKE_S = CRAB_SLOWER / CRAB_PER_S**3
#: The core that gives today's Crab pulsar in this model: once in 213.2 s.
CRAB_CORE_S = 213.2


@dataclass(frozen=True)
class Setup:
    #: P₀: how long one turn of the core takes before the fall, s.
    core_s: float = 100.0
    #: R: how far it has shrunk, km.
    radius_km: float = CORE_KM
    #: Years since the neutron star formed.
    age_a: float = 0.0

    def __post_init__(self) -> None:
        if not CORE_S[0] <= self.core_s <= CORE_S[1]:
            raise ValueError(f"the core turns once in {CORE_S[0]:g} to {CORE_S[1]:g} s")
        if not STAR_KM <= self.radius_km <= CORE_KM:
            raise ValueError(f"the core shrinks from {CORE_KM:g} to {STAR_KM:g} km")
        if not 0 <= self.age_a <= MOST_AGE_A:
            raise ValueError(f"the star is naught to {MOST_AGE_A:g} years old")
        if self.age_a > 0 and self.radius_km > STAR_KM:
            raise ValueError("the star ages once it has formed")


def _gm() -> float:
    """``G·M`` of the core, m³/s²."""
    return GM_SUN * MASS_SUNS


def breakup_per_s(radius_km: float) -> float:
    """``√(G·M/R³)/2π``: the turns a second at which nothing holds the equator any more."""
    return math.sqrt(_gm() / (radius_km * 1000) ** 3) / (2 * math.pi)


def hang_km(core_s: float) -> float:
    """``R_h = 4π²·R₀⁴/(G·M·P₀²)``: the radius at which the turning carries the equator."""
    return 4 * math.pi**2 * (CORE_KM * 1000) ** 4 / (_gm() * core_s**2) / 1000


def period_s(s: Setup) -> float:
    """``P₀·(R/R₀)²``, no smaller than the turning lets the core get; then ``√(P_b² + 2·K·t)``."""
    hung = hang_km(s.core_s)
    born = s.core_s * (max(s.radius_km, hung) / CORE_KM) ** 2
    if hung >= STAR_KM or s.age_a == 0:
        return born
    return math.sqrt(born**2 + 2 * BRAKE_S * s.age_a * YEAR_S)


def birth_period_s(index: float) -> float:
    """The period the Crab pulsar was born with, if its brake went by ``ν̇ ∝ −ν^index`` ever since:
    ``P·(1 − (index − 1)·(Ṗ/P)·t)^(1/(index − 1))``."""
    if not 1 < index <= 3:
        raise ValueError("a braking index over 1, up to 3")
    gone = (index - 1) * CRAB_SLOWER / CRAB_PER_S * CRAB_AGE_A * YEAR_S
    return (1 - gone) ** (1 / (index - 1)) / CRAB_PER_S


def _state(s: Setup) -> str:
    if s.radius_km <= hang_km(s.core_s):
        return "hung"
    if s.radius_km > STAR_KM:
        return "core" if s.radius_km == CORE_KM else "shrinking"
    return "star" if s.age_a == 0 else "braked"


@dataclass(frozen=True)
class Figures:
    #: core, shrinking, hung, star or braked.
    state: str
    #: The radius it has: no smaller than ``hang_km``.
    radius_km: float
    #: One turn, the turns a second, and how many times as fast as the core.
    period_s: float
    per_s: float
    times: float
    #: How fast the equator runs, km/s, and what its turning asks as a share of gravity.
    edge_km_s: float
    pull_share: float
    #: The turns a second at which the equator would lift off, at this radius.
    breakup_per_s: float
    #: Where this core would hang.
    hang_km: float
    #: Once a neutron star: how much longer a turn gets in a day, ns, and the age ``P/(2·Ṗ)``, years.
    longer_ns_d: float | None
    brake_age_a: float | None


def figures(s: Setup) -> Figures:
    """The page's numbers at ``s``."""
    state = _state(s)
    hung = hang_km(s.core_s)
    radius = max(s.radius_km, hung)
    period = period_s(s)
    limit = breakup_per_s(radius)
    formed = state in ("star", "braked")
    return Figures(
        state=state,
        radius_km=radius,
        period_s=period,
        per_s=1 / period,
        times=s.core_s / period,
        edge_km_s=2 * math.pi * radius / period,
        pull_share=(1 / period / limit) ** 2,
        breakup_per_s=limit,
        hang_km=hung,
        longer_ns_d=BRAKE_S / period * 86400 * 1e9 if formed else None,
        brake_age_a=period**2 / (2 * BRAKE_S) / YEAR_S if formed else None,
    )
