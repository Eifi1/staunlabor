"""The Moon brakes the day (the page ``moonbrake``): the tide rubs, the earth
turns more slowly, and the Moon moves away.

The earth turns faster than the Moon goes round it, so friction carries the
tide's two bulges ahead of the Moon. The nearer bulge pulls the Moon forward,
which lifts it to a wider path; the Moon pulls the bulge back, which brakes the
earth (English Wikipedia, "Tidal acceleration": "This torque boosts the Moon in
its orbit and slows the rotation of Earth").

**One store of angular momentum** (:func:`earth_rate`). What the earth loses the
Moon's path gains: ``C·ω + μ·√(G(M + m)·a) = L``, the reduced model of M. Farhat
et al. (A&A 665, L1, 2022, appendix A), "ignoring the Earth's obliquity, lunar
eccentricity, and lunar inclination"; here without the sun's own tide and with
the earth's shape held. ``C = 0.3307·M·R²`` (J. G. Williams 1994, in Wikipedia's
"Moment of inertia factor"). With Kepler's third law for the Moon's rate the two
rates are equal at two distances (:func:`meetings`): 14 600 km, where both take
4.9 hours, and 554 000 km, where both take 47.2 of today's days (Wikipedia, "Lunar
distance": "estimated to be 47 Earth days").

**How fast** (:func:`distance_m`). The tide's height falls as ``1/a³`` and so
does its pull back on the Moon: the torque as ``1/a⁶``, and with ``L ∝ √a``
``da/dt ∝ a^(−11/2)``. Started at the 38.30 mm a year that laser ranging finds
(J. G. Williams and D. H. Boggs 2016) this integrates to ``a = a₀·(1 +
(13/2)·k·ȧ₀·t/a₀)^(2/13)``, G. E. Williams's equation (7) (Reviews of Geophysics
38, 2000) after Walker and Zahnle. ``k`` is the friction, averaged over the time
gone, as a share of today's: today's kept for good, the Moon would have been at
the earth 1.54 billion years ago, though it is 4.425 ± 0.025 billion years old.

**What it leaves out.** The sun's tide, which brakes the earth too: the tidal
lengthening is 2.3 ± 0.1 ms a century with it (Stephenson, Morrison and Hohenkerk
2016), 2.1 here; what makes the measured 1.78 smaller still (the land rising
after the ice age, the core). The path's ellipse and tilt. The oceans' basins,
whose changing resonance is why ``k`` changed; the earth's flattening, larger when
it turned faster. That the Moon would break up near the earth: the inner meeting
is only where the reckoning stops. Constant ``k`` up to the outer meeting: other
models need 50 billion years for it, not 15.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: ``GM`` of the earth and the Moon, m³/s² (Wikipedia, "Standard gravitational
#: parameter"), and ``G`` (CODATA), which only the torque and the heat need.
GM_EARTH = 3.986004418e14
GM_MOON = 4.902800118e12
G = 6.6743e-11
#: The earth's radius at the equator, m, its mean one and the Moon's, km; ``C/(M·R²)``.
EQUATOR_M = 6_378_137.0
EARTH_KM = 6371.0
MOON_KM = 1737.15
INERTIA_FACTOR = 0.3307
#: One turn of the earth against the stars today, s; the Moon's mean distance
#: today, m; how much it grows, m a year (laser ranging, 1970 to 2015).
TURN_S = 86164.0905
DISTANCE_M = 384_399_000.0
RATE_M_A = 0.0383
#: A Julian year, s; the year against the stars, days.
YEAR_S = 365.25 * 86400
YEAR_D = 365.256363
#: The rocks of 620 million years ago (G. E. Williams 2000): when, the Moon's
#: distance as a share of today's from the months in a year, and the friction,
#: as a share of today's, that brings it there.
ROCKS_GA = 0.62
ROCKS_SHARE = 0.965
ROCKS_FRICTION = 0.515
#: The Moon's age (Maurice et al. 2020, in Farhat et al.) and when the sun is
#: likely a red giant (Wikipedia, "Tidal acceleration"), billions of years.
MOON_AGE_GA = 4.425
SUN_GA = 4.5
#: The page's times, billions of years from now, and frictions, shares of today's.
FIRST_GA = -4.42
LAST_GA = 16.0
FRICTION = (0.2, 1.5)
#: The power of ``1 + (13/2)·k·ȧ₀·t/a₀`` the distance follows.
POWER = 2 / 13


@dataclass(frozen=True)
class Setup:
    #: Billions of years from now, negative in the past.
    at_ga: float = 0.0
    #: The tide's friction between now and then, on average, as a share of today's.
    friction: float = 1.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.at_ga) and FIRST_GA <= self.at_ga <= LAST_GA):
            raise ValueError(f"the time runs from {FIRST_GA:g} to {LAST_GA:g} billion years from now")
        if not (math.isfinite(self.friction) and FRICTION[0] <= self.friction <= FRICTION[1]):
            raise ValueError(f"the friction is {FRICTION[0]:g} to {FRICTION[1]:g} times today's")


def inertia() -> float:
    """``C = 0.3307·M·R²``, kg·m²: the earth's moment of inertia about its axis."""
    return INERTIA_FACTOR * GM_EARTH / G * EQUATOR_M**2


def orbit_l(a: float) -> float:
    """``μ·√(G(M + m)·a)``, kg·m²/s: the angular momentum of the Moon's path."""
    both = GM_EARTH + GM_MOON
    return GM_EARTH * GM_MOON / (both * G) * math.sqrt(both * a)


def total_l() -> float:
    """``L``: the earth's turning and the Moon's path together, today and always."""
    return inertia() * 2 * math.pi / TURN_S + orbit_l(DISTANCE_M)


def earth_rate(a: float) -> float:
    """``ω = (L − L_M)/C``, rad/s: how fast the earth turns with the Moon at ``a``."""
    return (total_l() - orbit_l(a)) / inertia()


def moon_rate(a: float) -> float:
    """``n = √(G(M + m)/a³)``, rad/s: how fast the Moon goes round at ``a``."""
    return math.sqrt((GM_EARTH + GM_MOON) / a**3)


def _meeting(low: float, high: float) -> float:
    """Where ``ω − n`` changes its sign between ``low`` and ``high``, bisected."""
    ahead = earth_rate(low) > moon_rate(low)
    for _ in range(100):
        middle = (low + high) / 2
        if (earth_rate(middle) > moon_rate(middle)) == ahead:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def meetings() -> tuple[float, float]:
    """The two distances, m, at which one turn takes as long as one month."""
    return _meeting(1e7, 5e7), _meeting(DISTANCE_M, 6e8)


def span_ga() -> float:
    """``(2/13)·a₀/ȧ₀``: how long ago, in billions of years, the Moon would have
    been at the earth, had the friction always been today's."""
    return POWER * DISTANCE_M / RATE_M_A / 1e9


def when_ga(a: float, friction: float) -> float:
    """When the Moon is at ``a``, billions of years from now."""
    return span_ga() * ((a / DISTANCE_M) ** (1 / POWER) - 1) / friction


def distance_m(s: Setup) -> float:
    """``a = a₀·(1 + (13/2)·k·ȧ₀·t/a₀)^(2/13)``, kept between the two meetings."""
    near, far = meetings()
    grown = 1 + s.friction * s.at_ga / span_ga()
    return near if grown <= 0 else min(far, max(near, DISTANCE_M * grown**POWER))


@dataclass(frozen=True)
class Figures:
    #: ``contact``: at or before the inner meeting; ``past``, ``today``, ``future``;
    #: ``locked``: from the outer meeting on.
    state: str
    #: a, and it as a share of today's; from surface to surface.
    distance_km: float
    share: float
    gap_km: float
    #: One turn of the earth against the stars, hours; one round of the Moon, days
    #: of today; the days from noon to noon in a year.
    turn_h: float
    month_d: float
    days_a_year: float
    #: The earth's share of the angular momentum.
    earth_share: float
    #: How fast the Moon recedes, cm a year; how much a turn grows, ms a century;
    #: the heat of the friction and what the Moon gets, TW. None at the inner meeting.
    recession_cm_a: float | None
    longer_ms_cy: float | None
    heat_tw: float | None
    to_moon_tw: float | None
    #: When, at this friction, the Moon was at the inner and will be at the outer meeting.
    contact_ga: float
    lock_ga: float


def _state(s: Setup, a: float) -> str:
    near, far = meetings()
    if a <= near:
        return "contact"
    if a >= far:
        return "locked"
    return "today" if s.at_ga == 0 else ("past" if s.at_ga < 0 else "future")


def figures(s: Setup) -> Figures:
    """The page's numbers at ``s``."""
    near, far = meetings()
    a = distance_m(s)
    state = _state(s, a)
    spin, round_ = earth_rate(a), moon_rate(a)
    recession = longer = heat = to_moon = None
    if state == "locked":
        recession = longer = heat = to_moon = 0.0
    elif state != "contact":
        speed = s.friction * RATE_M_A * (DISTANCE_M / a) ** 5.5
        torque = orbit_l(a) / 2 * speed / a / YEAR_S
        recession = 100 * speed
        longer = 2 * math.pi / spin * torque / (inertia() * spin) * 100 * YEAR_S * 1000
        heat = torque * (spin - round_) / 1e12
        to_moon = torque * round_ / 1e12
    return Figures(
        state=state,
        distance_km=a / 1000,
        share=a / DISTANCE_M,
        gap_km=a / 1000 - EARTH_KM - MOON_KM,
        turn_h=2 * math.pi / spin / 3600,
        month_d=2 * math.pi / round_ / 86400,
        days_a_year=YEAR_D * 86400 * spin / (2 * math.pi) - 1,
        earth_share=inertia() * spin / total_l(),
        recession_cm_a=recession,
        longer_ms_cy=longer,
        heat_tw=heat,
        to_moon_tw=to_moon,
        contact_ga=when_ga(near, s.friction),
        lock_ga=when_ga(far, s.friction),
    )
