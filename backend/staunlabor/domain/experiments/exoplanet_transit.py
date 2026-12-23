"""The shadow of another world (the page ``transit``): a planet nobody can see passes
in front of its star, the star gets a little dimmer, and from the dip follow the
planet's size, its distance and how its path lies.

**The dip** (:func:`loss`). Star and planet are discs, the planet dark and ``p =
Rp/R*`` of the star's radius, their middles ``z`` star radii apart. "Real stellar disks
are brighter in the middle and fainter at the edge" (J. N. Winn, "Transits and
Occultations", arXiv:1001.2010, §2.5); the quadratic law is ``I(r) = 1 − γ₁(1 − μ) −
γ₂(1 − μ)²``, ``μ = √(1 − r²)`` (K. Mandel and E. Agol, 2002, arXiv:astro-ph/0210099,
§4). Mandel and Agol give its light curve in elliptic integrals; here the covered light
is summed ring by ring: of the ring at ``r`` the planet hides the arc ``2·acos((r² + z²
− p²)/(2rz))``, all of it where the ring lies inside the planet. Derived, and held to
their closed form for an even disc and to their HD 209458 by the tests.

**The way across** (:func:`separation`). A circular orbit of ``a`` star radii, the line
of sight ``j`` degrees out of its plane (``j = 90° − i``): ``z = (a/R*)·√(sin²ωt +
(sin j·cos ωt)²)``, ``t`` from the middle of the transit (Mandel and Agol §6). The planet
passes the star's middle at ``b = (a/R*)·sin j``; it hits the disc if ``b < 1 + p``, and
then for ``T = P/π·asin((R*/a)·√((1 + p)² − b²)/cos j)`` (Winn eq. 14). The distance
is Kepler's third law, ``a³ = GM·P²/4π²``. Of all the directions one could look from, a
share ``(R* + Rp)/a`` sees the planet cross (Winn eq. 9 and 12, the path a circle).

**The noise** (``noise_ppm``). The error of an hour's mean brightness, in millionths, as
if errors were independent from minute to minute; a mean over ``Δt`` hours in ``N``
transits laid on top of one another has ``σ/√(N·Δt)``. The window of two star radii and
a bit to either side is cut into ``BINS`` pieces; each piece's error is really the mean
of ``N`` draws (:func:`scatter`), so more transits smooth the very same points. The
signal is ``S = δ̄·√(N·T)/σ``, ``δ̄`` the mean loss from first to last touch (derived:
the mean over the dip against its own error). Kepler's search took ``S ≥ 7.1`` and at
least three transits (P. Tenenbaum et al., 2012, arXiv:1212.2915). The sum holds for noise
that averages away perfectly: it gives Kepler 4.4 for one transit of an earth, where
Wikipedia ("Kepler space telescope") has "only a 2.7 σ event, instead of the intended 4 σ",
so seven transits instead of three, and "a mission lasting 7 to 8 years".

**The instruments** (``INSTRUMENTS``). The 286 mm camera of 1999, 1.5 thousandths of a
magnitude in five-minute means of two transits together, so ``√2`` more for one (D.
Charbonneau et al., 2000, arXiv:astro-ph/9911436); Kepler, a median of 29 millionths in
6.5 hours for a star of magnitude 12, and CHEOPS, 150 millionths in a minute for
magnitude 9 (both Wikipedia).

**The star's wobble** (:func:`velocity_m_s`). Star and planet turn about their common
centre of mass, so the star runs at ``K = (2πa/P)·cos j·m/(M + m)`` towards us and away
again; right after a transit the planet goes away, the star comes. Planets that never
cross their star show themselves by this, as 51 Pegasi b did in 1995.

**The worlds** (``WORLDS``). HD 209458 b with star and planet as Mandel and Agol fitted
them, its mass as Wikipedia has it; 51 Pegasi b, TRAPPIST-1 e, the earth and Jupiter as
their articles on Wikipedia. The limb darkening is each star's own only for HD 209458;
the others have the sun's at 550 nm, 0.47 and 0.23 (Wikipedia, "Limb darkening").

**What it leaves out.** Orbits that are not circles; the planet's own light and the dip
as it goes behind the star; spots on the star, its flicker and slow drifts of the
instrument, which do not average away as this noise does; the air of the planet; other
stars in the same picture; stars that eclipse one another and look like a planet.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The sun's mass times the gravitational constant, m³/s², and its nominal radius, m.
GM_SUN = 1.32712440018e20
SUN_M = 695_700_000.0
#: The astronomical unit, m; the earth's mean radius, m.
AU_M = 149_597_870_700.0
EARTH_M = 6_371_000.0
#: The sun's mass in earth masses, and the earth's mean density, g/cm³.
SUN_EARTHS = 332_946.0
EARTH_DENSITY = 5.513
#: Jupiter's mean radius and its mass, in the earth's.
JUPITER_RADIUS = 69_911_000.0 / EARTH_M
JUPITER_MASS = 317.83
#: The sun's limb darkening at 550 nm.
SUN_DARKENING = (0.47, 0.23)

#: How many star radii to either side the window reaches, and into how many pieces it is cut.
WINDOW = 2.4
BINS = 48
#: Rings of one covered piece of the disc, and moments of half a transit's mean.
RINGS = 64
MOMENTS = 48
#: From here on a dip counts as found, and this many transits it takes at least.
THRESHOLD = 7.1
LEAST_SEEN = 3

#: The error of an hour's mean brightness, millionths.
INSTRUMENTS = {
    "camera": 1.5e-3 * math.log(10) / 2.5 * 1e6 * math.sqrt(2 * 5 / 60),
    "kepler": 29 * math.sqrt(6.5),
    "cheops": 150 / math.sqrt(60),
}

LEAST_RADIUS = 0.3
MOST_RADIUS = 30.0
LEAST_PERIOD = 0.5
MOST_PERIOD = 10_000.0
LEAST_NOISE = 1.0
MOST_NOISE = 10_000.0
MOST_TRANSITS = 1000
#: The page's run of chance.
EXHIBIT_SEED = 14

_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Trial:
    """A star, its planet, how the path lies, and how well and how often one measures."""

    #: R*, M: the star's radius and mass, the sun's as one.
    star_radius: float
    star_mass: float
    #: γ₁, γ₂: its limb darkening.
    dark_1: float
    dark_2: float
    #: Rp, m: the planet's radius and mass, the earth's as one.
    radius: float
    mass: float
    #: P: its year, days.
    period_days: float
    #: j: the angle between the line of sight and the orbit's plane, degrees.
    tilt_deg: float
    #: σ: the error of an hour's mean brightness, millionths.
    noise_ppm: float = INSTRUMENTS["camera"]

    def __post_init__(self) -> None:
        def inside(value: float, low: float, high: float) -> bool:
            return math.isfinite(value) and low <= value <= high

        if not (inside(self.star_radius, 0.05, 5) and inside(self.star_mass, 0.05, 5)):
            raise ValueError("a star has 0.05 to 5 times the sun's radius and mass")
        if not (inside(self.dark_1, 0, 1) and inside(self.dark_2, 0, 1) and self.dark_1 + self.dark_2 < 1):
            raise ValueError("the limb darkening's two numbers are 0 to 1, together under 1")
        if not inside(self.radius, LEAST_RADIUS, MOST_RADIUS):
            raise ValueError(f"a planet has {LEAST_RADIUS:g} to {MOST_RADIUS:g} earth radii")
        if not inside(self.mass, 0.01, 5000):
            raise ValueError("a planet has 0.01 to 5000 earth masses")
        if not inside(self.period_days, LEAST_PERIOD, MOST_PERIOD):
            raise ValueError(f"a year lasts {LEAST_PERIOD:g} to {MOST_PERIOD:g} days")
        if not inside(self.tilt_deg, 0, 90):
            raise ValueError("the orbit's tilt is 0 to 90°")
        if not inside(self.noise_ppm, LEAST_NOISE, MOST_NOISE):
            raise ValueError(f"the noise is {LEAST_NOISE:g} to {MOST_NOISE:g} millionths")
        if axis_radii(self) <= 1 + ratio(self):
            raise ValueError("so short a year would run inside the star")


#: Star radius and mass, limb darkening, the planet's radius and mass, its year, the tilt.
WORLDS = {
    "osiris": (1.145, 1.1, 0.296, 0.34, 0.1207 * 1.145 * SUN_M / EARTH_M, 0.682 * JUPITER_MASS, 3.5248, 90 - 86.591),
    "pegasi": (1.152, 1.09, *SUN_DARKENING, 1.07 * JUPITER_RADIUS, 0.61 * JUPITER_MASS, 4.2307966, 90 - 49.8),
    "trappist": (0.1191, 0.0898, *SUN_DARKENING, 0.92, 0.692, 6.101013, 90 - 89.793),
    "earth": (1.0, 1.0, *SUN_DARKENING, 1.0, 1.0, 365.256, 0.0),
    "jupiter": (1.0, 1.0, *SUN_DARKENING, JUPITER_RADIUS, JUPITER_MASS, 4332.59, 0.0),
}


def world(name: str, noise_ppm: float = INSTRUMENTS["camera"]) -> Trial:
    """One of the page's planets; the earth and Jupiter as somebody in their plane sees them."""
    if name not in WORLDS:
        raise ValueError(f"the planet is one of {', '.join(WORLDS)}")
    return Trial(*WORLDS[name], noise_ppm)


def ratio(t: Trial) -> float:
    """``p``: the planet's radius in star radii."""
    return t.radius * EARTH_M / (t.star_radius * SUN_M)


def axis_radii(t: Trial) -> float:
    """``a/R*``: Kepler's third law, the distance in star radii."""
    gm = GM_SUN * (t.star_mass + t.mass / SUN_EARTHS)
    return (gm * (t.period_days * 86_400 / (2 * math.pi)) ** 2) ** (1 / 3) / (t.star_radius * SUN_M)


def brightness(r: float, dark_1: float, dark_2: float) -> float:
    """``I(r)``: how bright the disc is ``r`` star radii from its middle, the middle as one."""
    away = 1 - math.sqrt(max(0.0, 1 - r * r))
    return 1 - dark_1 * away - dark_2 * away * away


def _inner_light(r: float, dark_1: float, dark_2: float) -> float:
    """The light within ``r``, that of an even disc as bright as the middle as one."""
    mu = math.sqrt(max(0.0, 1 - r * r))
    return (1 - dark_1 - dark_2) * (1 - mu**2) + (dark_1 + 2 * dark_2) * 2 / 3 * (1 - mu**3) - dark_2 / 2 * (1 - mu**4)


def loss(p: float, z: float, dark_1: float, dark_2: float) -> float:
    """The share of the star's light a planet of ``p`` star radii hides, ``z`` from the middle."""
    if z >= 1 + p:
        return 0.0
    hidden = _inner_light(min(1.0, p - z), dark_1, dark_2) if p > z else 0.0
    low, high = abs(z - p), min(1.0, z + p)
    if high > low:
        middle, half = (low + high) / 2, (high - low) / 2
        for k in range(RINGS):
            turn = math.pi * (k + 0.5) / RINGS
            r = middle - half * math.cos(turn)
            arc = math.acos(max(-1.0, min(1.0, (r * r + z * z - p * p) / (2 * r * z))))
            hidden += 2 * arc * r * brightness(r, dark_1, dark_2) * half * math.sin(turn) / RINGS
    return hidden / _inner_light(1.0, dark_1, dark_2)


def along(t: Trial, hours: float) -> float:
    """How far the planet has run across the sight, star radii, ``hours`` after the middle."""
    return axis_radii(t) * math.sin(2 * math.pi * hours / (24 * t.period_days))


def separation(t: Trial, hours: float) -> float:
    """``z``: the planet's distance from the star's middle as it is seen, star radii."""
    below = axis_radii(t) * math.sin(math.radians(t.tilt_deg)) * math.cos(2 * math.pi * hours / (24 * t.period_days))
    return math.hypot(along(t, hours), below)


def dimming(t: Trial, hours: float) -> float:
    """The share of the light missing ``hours`` after the middle; none with the planet behind."""
    if math.cos(2 * math.pi * hours / (24 * t.period_days)) <= 0:
        return 0.0
    return loss(ratio(t), separation(t, hours), t.dark_1, t.dark_2)


def window_h(t: Trial) -> float:
    """How long before and after the middle the planet is ``WINDOW`` star radii to the side, hours."""
    return 24 * t.period_days / (2 * math.pi) * math.asin(min(1.0, WINDOW / axis_radii(t)))


def _crossing_h(t: Trial, reach: float) -> float:
    """How long the middles stay nearer than ``reach`` star radii, hours."""
    far, tilt = axis_radii(t), math.radians(t.tilt_deg)
    miss = far * math.sin(tilt)
    if miss >= reach:
        return 0.0
    return 24 * t.period_days / math.pi * math.asin(min(1.0, math.sqrt(reach**2 - miss**2) / (far * math.cos(tilt))))


def _mean_loss(t: Trial, duration: float) -> float:
    """``δ̄``: the mean loss from the first touch to the last, one half being the other's mirror."""
    return sum(dimming(t, duration / 2 * (k + 0.5) / MOMENTS) for k in range(MOMENTS)) / MOMENTS


def velocity_m_s(t: Trial, share: float) -> float:
    """How fast the star goes away from us, ``share`` of a year after the transit's middle, m/s."""
    return -star_speed_m_s(t) * math.sin(2 * math.pi * share)


def star_speed_m_s(t: Trial) -> float:
    """``K``: the star's greatest speed towards us and away."""
    planet = 2 * math.pi * axis_radii(t) * t.star_radius * SUN_M / (t.period_days * 86_400)
    part = t.mass / SUN_EARTHS / (t.star_mass + t.mass / SUN_EARTHS)
    return planet * math.cos(math.radians(t.tilt_deg)) * part


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = (t ^ (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK))) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4_294_967_296


def scatter(transits: int, seed: int = EXHIBIT_SEED) -> tuple[float, ...]:
    """Each piece's mean error after so many transits, one transit's error as one."""
    if not 1 <= transits <= MOST_TRANSITS:
        raise ValueError(f"1 to {MOST_TRANSITS} transits are laid on top of one another")
    sums = [0.0] * BINS
    for n in range(transits):
        for k in range(BINS):
            at = 2 * (n * BINS + k)
            sums[k] += math.sqrt(-2 * math.log(1 - _draw(seed, at))) * math.cos(2 * math.pi * _draw(seed, at + 1))
    return tuple(total / transits for total in sums)


def piece_error(t: Trial) -> float:
    """The error of one piece of the window in one transit, as a share of the light."""
    return t.noise_ppm * 1e-6 / math.sqrt(2 * window_h(t) / BINS)


@dataclass(frozen=True)
class TransitFigures:
    #: a: the planet's distance from its star, au and star radii.
    distance_au: float
    axis_radii: float
    #: p: the planet's radius in star radii, and b: how far beside the star's middle it passes.
    ratio: float
    miss: float
    #: The greatest and the mean loss of light, shares; the time from first touch to last, hours.
    depth: float
    mean_depth: float
    duration_h: float
    #: The share of all directions from which one sees it cross.
    chance: float
    #: The greatest tilt that still brings it before the star, degrees.
    most_tilt_deg: float
    #: The signal of the transits taken together, and how many it takes to be sure; none without a dip.
    signal: float
    needed: int | None
    #: The years those take, waited out.
    wait_years: float | None
    #: K, m/s, and the planet's mean density, g/cm³.
    star_speed_m_s: float
    density: float


def figures(t: Trial, transits: int) -> TransitFigures:
    """The page's numbers for one planet and so many transits laid on top of one another."""
    if not 0 <= transits <= MOST_TRANSITS:
        raise ValueError(f"0 to {MOST_TRANSITS} transits are laid on top of one another")
    p, far = ratio(t), axis_radii(t)
    duration = _crossing_h(t, 1 + p)
    mean = _mean_loss(t, duration) if duration > 0 else 0.0
    once = mean * 1e6 * math.sqrt(duration) / t.noise_ppm
    needed = max(LEAST_SEEN, math.ceil((THRESHOLD / once) ** 2)) if once > 0 else None
    return TransitFigures(
        distance_au=far * t.star_radius * SUN_M / AU_M,
        axis_radii=far,
        ratio=p,
        miss=separation(t, 0.0),
        depth=dimming(t, 0.0),
        mean_depth=mean,
        duration_h=duration,
        chance=min(1.0, (1 + p) / far),
        most_tilt_deg=math.degrees(math.asin(min(1.0, (1 + p) / far))),
        signal=once * math.sqrt(transits),
        needed=needed,
        wait_years=None if needed is None else needed * t.period_days / 365.25,
        star_speed_m_s=star_speed_m_s(t),
        density=EARTH_DENSITY * t.mass / t.radius**3,
    )
