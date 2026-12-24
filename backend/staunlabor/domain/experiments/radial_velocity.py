"""The star that trembles (the page ``wobble``): a planet nobody can see pulls its star
round a small circle of its own, the star's light turns a touch bluer and redder in turn,
and from many nights of its speed follow the planet's year and its least mass.

**Two bodies, one middle** (:func:`figures`). Star and planet go round their common centre
of mass, always opposite one another, their distances from it as ``m : M``, and so their
speeds. The distance follows from Kepler's third law, ``a³ = G(M + m)·P²/4π²``.

**What the light tells** (:func:`shift_nm`). Only the speed towards us or away moves the
star's dark lines, ``Δλ/λ = v/c``. The lines' wavelengths (``LINES_NM``) are Fraunhofer's F,
b₁, D₁ and C (Wikipedia, "Fraunhofer lines").

**The speed** (:func:`velocity`). ``v = K·(cos(ν + ω) + e·cos ω)``, away from us counted
positive, ``ν`` the angle from the nearest point by Kepler's equation, ``ω`` where that point
lies on the star's path; ``K = (2πG/P)^{1/3}·m·sin i/(M + m)^{2/3}/√(1 − e²)`` (T. Trifonov,
"Radial velocity technique", 2024, arXiv:2410.11424, eq. 5–9 and 14). ``i`` is 90° for a path
seen edge on and 0° for one seen from above, which does not move the lines at all. Since ``i``
is not known from the speeds, they give ``m·sin i``, the least mass (:func:`least_mass`).

**The nights** (:func:`readings`). One reading a night, always at the same hour; for a
planet whose year is longer than 20 nights the page spreads them so that about 20 fall on one
year (:func:`gap_nights`). Each carries an error drawn from a bell curve of width ``σ``,
the instrument's (``INSTRUMENTS``): ELODIE's 13 m/s of 1995 (Nobel Committee, 2019), HARPS'
0.97 and the 0.26 that ESPRESSO reached on Proxima (both Wikipedia).

**The year out of the nights** (:func:`fit`, :func:`search`). For one trial year the best
wave ``c + A·cos + B·sin`` through the readings, by least squares; its strength ``z`` is half
of what it takes off ``χ²``. For pure noise ``z`` exceeds ``z₀`` at one trial year with the
chance ``e^{−z₀}`` (J. VanderPlas, 2018, arXiv:1703.09824, eq. 53). Over all years tried the
chance is at most that times their number, whether they are independent or not (derived:
the sum of the chances; A. Cumming, 2004, arXiv:astro-ph/0408470, eq. 6, has ``F ≈ M·Prob``).
The page calls a wave found from one in a thousand on. The search runs over even steps of
``1/P`` from the time the readings last (``SPAN_GAPS`` gaps at most) to two gaps, then in finer ones about the best.

**What it leaves out.** A star's own trembling: its surface boils and pulses and carries spots,
which can hide a planet or feign one, and no finer instrument helps against it (Trifonov §4);
more than one planet; the earth's own way round the sun, which is taken off every reading;
clouds and daylight; the star's steady speed. A wave fits only a circle: for a long drawn path
real searches fit Kepler's curve. Readings evenly spaced cannot tell a year from one shorter
than two gaps (4.23 days from 1.31, one reading a night); the page tries none of those.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.hamming_code import draw
from staunlabor.domain.experiments.kepler_areas import helper_angle

#: The sun's mass times the gravitational constant, m³/s²; light's speed, m/s; the astronomical unit, m.
GM_SUN = 1.32712440018e20
C_M_S = 299_792_458.0
AU_M = 149_597_870_700.0
DAY_S = 86_400.0
#: Jupiter's mass in suns, and in earths.
JUPITER_SUNS = 1 / 1047.348644
JUPITER_EARTHS = 317.83
#: Four dark lines of a star like the sun, nm.
LINES_NM = (486.134, 518.362, 589.592, 656.281)
#: The one the page states the shift for: magnesium's, green.
GREEN = 1

#: One reading's error, m/s.
INSTRUMENTS = {"elodie": 13.0, "harps": 0.97, "espresso": 0.26}

#: The page's bounds: the planet's mass, Jupiters; its year, days; the eccentricity; the error, m/s; the readings.
MASS = (0.001, 20.0)
PERIOD = (3.0, 5000.0)
MOST_E = 0.95
ERROR = (0.05, 100.0)
MOST_NIGHTS = 600
#: So few readings any wave fits.
LEAST_NIGHTS = 5

#: Readings on one year of a planet with a long one.
A_LAP = 20
#: The longest and the shortest year tried, in gaps between two readings.
SPAN_GAPS = 60
SHORTEST_GAPS = 2
#: Steps of the search on one width of a peak, and the finer ones about the best.
FINENESS = 8
CLOSER = 41
#: A wave counts as found once noise alone would bring one with at most this chance.
FALSE_ALARM = 0.001
#: The page's run of chance.
EXHIBIT_SEED = 18


@dataclass(frozen=True)
class Pair:
    """A star and its planet, how they are seen, and how well one measures."""

    #: M: the star's mass, the sun's as one.
    star_mass: float = 1.07
    #: m: the planet's mass, Jupiter's as one.
    mass: float = 0.61
    #: P: the planet's year, days.
    period_days: float = 4.2307966
    #: e, and ω: how long drawn the path is, and where on it the star is nearest, degrees.
    eccentricity: float = 0.0
    omega_deg: float = 0.0
    #: i: 90° for a path seen edge on, 0° for one seen from above.
    incline_deg: float = 49.8
    #: σ: the error of one reading, m/s.
    error_m_s: float = INSTRUMENTS["elodie"]

    def __post_init__(self) -> None:
        def inside(value: float, low: float, high: float) -> bool:
            return math.isfinite(value) and low <= value <= high

        if not inside(self.star_mass, 0.05, 5):
            raise ValueError("a star has 0.05 to 5 times the sun's mass")
        if not inside(self.mass, *MASS):
            raise ValueError(f"a planet has {MASS[0]:g} to {MASS[1]:g} times Jupiter's mass")
        if not inside(self.period_days, *PERIOD):
            raise ValueError(f"a year lasts {PERIOD[0]:g} to {PERIOD[1]:g} days")
        if not inside(self.eccentricity, 0, MOST_E):
            raise ValueError(f"the eccentricity is 0 to {MOST_E:g}")
        if not inside(self.omega_deg, -360, 360):
            raise ValueError("the nearest point lies at −360 to 360°")
        if not inside(self.incline_deg, 0, 90):
            raise ValueError("the path is tilted by 0 to 90°")
        if not inside(self.error_m_s, *ERROR):
            raise ValueError(f"a reading's error is {ERROR[0]:g} to {ERROR[1]:g} m/s")


#: The star's mass, the planet's, its year, eccentricity, ω and i. 51 Pegasi b and HD 80606 b from the
#: NASA Exoplanet Archive (Cont et al. 2026, Pearson et al. 2022); Jupiter's and the earth's year and
#: eccentricity from their articles on Wikipedia, seen by somebody in their plane, their ω left at naught.
WORLDS = {
    "pegasi": (1.07, 0.61, 4.2307966, 0.0, 0.0, 49.8),
    "hd80606": (1.05, 4.1641, 111.436765, 0.93183, -58.887, 89.24),
    "jupiter": (1.0, 1.0, 4332.59, 0.0489, 0.0, 90.0),
    "earth": (1.0, 1 / JUPITER_EARTHS, 365.256, 0.0167, 0.0, 90.0),
}


def world(name: str, error_m_s: float = INSTRUMENTS["elodie"]) -> Pair:
    """One of the page's planets, measured with an error of ``error_m_s``."""
    if name not in WORLDS:
        raise ValueError(f"the planet is one of {', '.join(WORLDS)}")
    return Pair(*WORLDS[name], error_m_s)


def _planet_suns(p: Pair) -> float:
    return p.mass * JUPITER_SUNS


def axis_m(p: Pair) -> float:
    """``a``: half the long axis of the planet's path about the star, m."""
    gm = GM_SUN * (p.star_mass + _planet_suns(p))
    return (gm * (p.period_days * DAY_S / math.tau) ** 2) ** (1 / 3)


def semi_amplitude(p: Pair) -> float:
    """``K``: half the way from the star's fastest coming to its fastest going, m/s."""
    whole = p.star_mass + _planet_suns(p)
    turning = (math.tau * GM_SUN / (p.period_days * DAY_S)) ** (1 / 3)
    seen = _planet_suns(p) * math.sin(math.radians(p.incline_deg))
    return turning * seen / whole ** (2 / 3) / math.sqrt(1 - p.eccentricity**2)


def least_mass(star_mass: float, speed_m_s: float, period_days: float) -> float:
    """``m·sin i`` of a planet on a circle whose star goes at ``speed_m_s``, in Jupiters, the
    planet's own part of the whole mass left out."""
    turning = (math.tau * GM_SUN / (period_days * DAY_S)) ** (1 / 3)
    return speed_m_s / turning * star_mass ** (2 / 3) / JUPITER_SUNS


def _angle(p: Pair, days: float) -> float:
    """``ν``: how far round from the nearest point, ``days`` after it."""
    half = helper_angle(p.eccentricity, (days / p.period_days) % 1) / 2
    e = p.eccentricity
    return 2 * math.atan2(math.sqrt(1 + e) * math.sin(half), math.sqrt(1 - e) * math.cos(half))


def place(p: Pair, days: float) -> tuple[float, float]:
    """Where the star stands from the common centre as seen from above its path, ``days`` after the
    nearest point: across the line of sight and away from us, in half long axes of its own path. The
    planet stands opposite."""
    angle, e = _angle(p, days), p.eccentricity
    r = (1 - e * e) / (1 + e * math.cos(angle))
    turned = angle + math.radians(p.omega_deg)
    return r * math.cos(turned), r * math.sin(turned)


def velocity(p: Pair, days: float) -> float:
    """``v``: how fast the star goes away from us, ``days`` after the nearest point, m/s;
    ``cos(ν + ω)`` is its place across over its distance."""
    across, away = place(p, days)
    lean = p.eccentricity * math.cos(math.radians(p.omega_deg))
    return semi_amplitude(p) * (across / math.hypot(across, away) + lean)


def shift_nm(nm: float, speed_m_s: float) -> float:
    """How far a line at ``nm`` moves to the red for a star going away at ``speed_m_s``."""
    return nm * speed_m_s / C_M_S


def gap_nights(p: Pair) -> int:
    """The nights from one reading to the next."""
    return max(1, math.floor(p.period_days / A_LAP + 0.5))


def readings(p: Pair, nights: int, seed: int = EXHIBIT_SEED) -> tuple[tuple[float, float], ...]:
    """Each reading's day and the speed read, its error included, m/s."""
    if not 0 <= nights <= MOST_NIGHTS:
        raise ValueError(f"0 to {MOST_NIGHTS} nights are measured")
    gap = gap_nights(p)
    out = []
    for k in range(nights):
        bell = math.sqrt(-2 * math.log(1 - draw(seed, 2 * k))) * math.cos(math.tau * draw(seed, 2 * k + 1))
        out.append((float(k * gap), velocity(p, k * gap) + p.error_m_s * bell))
    return tuple(out)


@dataclass(frozen=True)
class Wave:
    """The best wave of one trial year through the readings: ``c + A·cos(2πt/P) + B·sin(2πt/P)``."""

    period_days: float
    middle: float
    cosine: float
    sine: float
    #: Half its height from top to bottom, m/s.
    height: float
    #: z: half of what it takes off χ².
    strength: float
    #: How far the readings lie from it on average, in their own errors.
    spread: float


@dataclass
class _Sums:
    """The sums a wave's least squares needs, about the readings' means, one reading at a time."""

    n: int = 0
    c: float = 0.0
    s: float = 0.0
    v: float = 0.0
    cc: float = 0.0
    ss: float = 0.0
    cs: float = 0.0
    cv: float = 0.0
    sv: float = 0.0
    vv: float = 0.0

    def add(self, turn: float, v: float) -> None:
        c, s = math.cos(turn), math.sin(turn)
        self.n += 1
        dc, ds, dv = c - self.c, s - self.s, v - self.v
        self.c += dc / self.n
        self.s += ds / self.n
        self.v += dv / self.n
        self.cc += dc * (c - self.c)
        self.ss += ds * (s - self.s)
        self.cs += dc * (s - self.s)
        self.cv += dc * (v - self.v)
        self.sv += ds * (v - self.v)
        self.vv += dv * (v - self.v)

    def solved(self) -> tuple[float, float, float]:
        """``A``, ``B`` and what they take off the sum of squares; nothing where the
        readings all fall on one moment of the trial year or on two."""
        det = self.cc * self.ss - self.cs * self.cs
        if det <= 1e-9 * self.n * self.n:
            return 0.0, 0.0, 0.0
        a = (self.cv * self.ss - self.sv * self.cs) / det
        b = (self.sv * self.cc - self.cv * self.cs) / det
        return a, b, max(0.0, a * self.cv + b * self.sv)


def fit(read: tuple[tuple[float, float], ...], period_days: float, error_m_s: float) -> Wave:
    """The best wave of ``period_days`` through the readings; flat with fewer than ``LEAST_NIGHTS``."""
    if not (math.isfinite(period_days) and period_days > 0):
        raise ValueError("a trial year is longer than naught")
    sums = _Sums()
    for day, v in read:
        sums.add(math.tau * day / period_days, v)
    if sums.n < LEAST_NIGHTS:
        return Wave(period_days, sums.v, 0.0, 0.0, 0.0, 0.0, 0.0)
    a, b, less = sums.solved()
    return Wave(
        period_days=period_days,
        middle=sums.v - a * sums.c - b * sums.s,
        cosine=a,
        sine=b,
        height=math.hypot(a, b),
        strength=less / (2 * error_m_s**2),
        spread=math.sqrt(max(0.0, sums.vv - less) / (sums.n - 3)) / error_m_s,
    )


def _longest(nights: int) -> int:
    """The longest year tried, in gaps: no longer than the readings last, nor than ``SPAN_GAPS``."""
    return max(LEAST_NIGHTS - 1, min(SPAN_GAPS, nights - 1))


def _steps(nights: int) -> int:
    """How many years the search's first round tries: ``FINENESS`` to a peak's width."""
    return math.ceil(FINENESS * max(nights, LEAST_NIGHTS) * (1 / SHORTEST_GAPS - 1 / _longest(nights)))


def chance(strength: float, nights: int) -> float:
    """At most this often noise alone brings so strong a wave somewhere among the years tried."""
    return min(1.0, (_steps(nights) + CLOSER) * math.exp(-strength))


def search(read: tuple[tuple[float, float], ...], gap: int, error_m_s: float) -> Wave:
    """The strongest wave among all the years tried."""
    slowest, fastest = 1 / (_longest(len(read)) * gap), 1 / (SHORTEST_GAPS * gap)
    count = _steps(len(read))
    step = (fastest - slowest) / (count - 1)

    def strongest(rates: list[float]) -> float:
        best, top = rates[0], -1.0
        for rate in rates:
            strength = fit(read, 1 / rate, error_m_s).strength
            if strength > top:
                best, top = rate, strength
        return best

    near = strongest([slowest + step * k for k in range(count)])
    half = (CLOSER - 1) / 2
    closer = [min(fastest, max(slowest, near + step * (k - half) / half)) for k in range(CLOSER)]
    return fit(read, 1 / strongest(closer), error_m_s)


def needed_nights(p: Pair) -> int | None:
    """The fewest readings over one year of the planet at least whose wave would be found if their errors
    happened to be naught; none up to ``MOST_NIGHTS``."""
    gap, sums = gap_nights(p), _Sums()
    for k in range(MOST_NIGHTS):
        sums.add(math.tau * k * gap / p.period_days, velocity(p, k * gap))
        if sums.n < LEAST_NIGHTS or k * gap < p.period_days:
            continue
        if chance(sums.solved()[2] / (2 * p.error_m_s**2), sums.n) <= FALSE_ALARM:
            return sums.n
    return None


@dataclass(frozen=True)
class WobbleFigures:
    #: K, m/s, and how far it shifts the green line, thousandths of a nanometre.
    speed_m_s: float
    shift_pm: float
    #: m·sin i, Jupiters: the least mass the speeds give.
    least_mass: float
    #: a: the planet's distance from its star, au; half the long axis of the star's own path, km.
    distance_au: float
    star_path_km: float
    #: The planet's mean speed along its path as if it were a circle, km/s.
    planet_km_s: float
    #: Nights from reading to reading; the readings it takes, and the years they last.
    gap: int
    needed: int | None
    wait_years: float | None


def figures(p: Pair) -> WobbleFigures:
    """The page's numbers for one star and its planet."""
    axis, share = axis_m(p), _planet_suns(p) / (p.star_mass + _planet_suns(p))
    speed, gap, needed = semi_amplitude(p), gap_nights(p), needed_nights(p)
    return WobbleFigures(
        speed_m_s=speed,
        shift_pm=1000 * shift_nm(LINES_NM[GREEN], speed),
        least_mass=p.mass * math.sin(math.radians(p.incline_deg)),
        distance_au=axis / AU_M,
        star_path_km=axis * share / 1000,
        planet_km_s=math.tau * axis * (1 - share) / (p.period_days * DAY_S) / 1000,
        gap=gap,
        needed=needed,
        wait_years=None if needed is None else (needed - 1) * gap / 365.25,
    )
