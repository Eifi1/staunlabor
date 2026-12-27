"""Half full is not half as bright (the page ``halfmoon``): the moon's light over the days before and after full moon, beside what is
lit of its disc and beside a smooth ball of chalk, and a heap of grains that shows where the light goes.

**The moon** (:func:`dimming_mag`). The measured phase curve, as Wikipedia's "Absolute magnitude" gives it after Cox, *Allen's
Astrophysical Quantities* (2000): the magnitudes the moon loses against full moon, a polynomial in the phase angle ``α`` (the angle at the
moon between the sun and the earth, 0° at full moon), one before and one after full moon, up to 150°. A share of the light is
``10^(−0.4·Δm)`` ("Apparent magnitude"). At half moon 2.71 magnitudes are lost: 8.2 % of the light is left.

**The surge** (:func:`surge`). Within 7° of full moon the moon is brighter than such a curve, at full moon by about 35 % (Krisciunas and
Schaefer 1991, who give a factor "in between 1.00 and 1.35"). The straight line between the two is assumed here. It is shown apart: every
share of the page is counted against the full moon without it.

**The ball of chalk** (:func:`chalk_share`): a sphere that scatters evenly in every direction (Lambert), ``(sin α + (π − α)·cos α)/π``; at
half phase ``1/π`` of the full ball's light ("Absolute magnitude").

**The grains** (:func:`seen`). An invented heap of round grains, flat as a drawing, repeated without end. Sun and earth stand each half
the phase angle from the vertical, as they do over the middle of the lit part along the moon's equator. Rays from the earth find what is
seen; from there a ray to the sun finds out whether another grain, or the grain itself, stands in the light. The share in the shade is the
heap's own: **no measured surface**, and the moon's light is not worked out from it.

**The light on the ground**: ``10^(−0.4·(m + 16.57))`` foot-candles for a moon of magnitude ``m``, −12.73 at full moon (Krisciunas and
Schaefer, eqs. 8 and 9), above the air and square to the light.

**The days**: the phase angle grows evenly, 360° in a synodic month (:mod:`moon_phases`).

**What it leaves out.** The moon's changing distance (up to ±0.12 magnitudes, Krisciunas and Schaefer), the earth's air, the eclipse that
a phase angle of nearly naught would bring, light thrown from grain to grain and the waves' own share in the surge (coherent
backscatter), the light the earth sends to the moon.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.moon_phases import synodic_month_d

#: The magnitudes lost by phase angle, coefficients of α, α² … α⁵ (α in degrees), before and after full moon, and how far they hold.
WAXING = (2.9994e-2, -1.6057e-4, 3.1543e-6, -2.0667e-8, 6.2553e-11)
WANING = (3.3234e-2, -3.0725e-4, 6.1575e-6, -4.7723e-8, 1.4681e-10)
MOST_DEG = 150.0
#: The surge: how much brighter the exactly full moon is, and within how many degrees.
SURGE = 0.35
SURGE_DEG = 7.0
#: The full moon's magnitude without the surge, the constant of the illuminance in foot-candles, and a foot-candle in lux.
FULL_MAG = -12.73
CANDLE_MAG = 16.57
FOOT_CANDLE_LX = 1 / 0.3048**2
#: The page's days, before (−) and after full moon.
MOST_DAY = 12.0
#: The invented heap: grains (x, height, radius), repeated every PERIOD; TOP is above them all; RAYS looks per heap.
PERIOD = 12.0
GRAINS = (
    (0.9, 0.9, 0.9),
    (2.3, 0.5, 0.5),
    (3.7, 1.0, 1.0),
    (2.5, 1.75, 0.6),
    (5.4, 0.7, 0.7),
    (6.9, 0.85, 0.85),
    (6.1, 1.95, 0.55),
    (8.5, 0.6, 0.6),
    (10.2, 1.05, 1.05),
    (11.5, 0.4, 0.4),
    (9.0, 1.65, 0.5),
)
TOP = 3.0
RAYS = 240
#: A ray to the sun starts this far from the grain it leaves, and the halvings that find the day of half the light.
CLEAR = 1e-6
HALVINGS = 60


@dataclass(frozen=True)
class Night:
    #: Days from full moon, before it negative; the page starts at the waxing half moon.
    day: float = -synodic_month_d() / 4

    def __post_init__(self) -> None:
        if not (math.isfinite(self.day) and abs(self.day) <= MOST_DAY):
            raise ValueError(f"the night is at most {MOST_DAY:g} days before or after full moon")


def dimming_mag(phase_deg: float) -> float:
    """``Δm(α)``: the magnitudes lost against full moon; ``phase_deg`` is negative before it."""
    a = abs(phase_deg)
    if not a <= MOST_DEG:
        raise ValueError(f"the phase curve holds up to {MOST_DEG:g} degrees")
    return sum(c * a ** (k + 1) for k, c in enumerate(WAXING if phase_deg <= 0 else WANING))


def moon_share(phase_deg: float) -> float:
    """``10^(−0.4·Δm)``: the moon's light against the full moon's, the surge left out."""
    return 10 ** (-0.4 * dimming_mag(phase_deg))


def surge(phase_deg: float) -> float:
    """How many times brighter the moon is near full moon than its curve: 1 from 7° on, 1.35 at 0°, a straight line between."""
    return 1 + SURGE * max(0.0, 1 - abs(phase_deg) / SURGE_DEG)


def lit_share(phase_deg: float) -> float:
    """``(1 + cos α)/2``: how much of the disc is lit."""
    return (1 + math.cos(math.radians(phase_deg))) / 2


def chalk_share(phase_deg: float) -> float:
    """``(sin α + (π − α)·cos α)/π``: a smooth, evenly scattering ball's light against its full phase."""
    a = math.radians(abs(phase_deg))
    return (math.sin(a) + (math.pi - a) * math.cos(a)) / math.pi


def _hit(x: float, y: float, dx: float, dy: float) -> float:
    """How far along the ray from ``(x, y)`` the first grain is met; infinity if none."""
    first = math.inf
    for gx, gy, r in GRAINS:
        # Where the ray passes the grain's height, and the heap's copies round it that it can meet there.
        reach = r / abs(dy)
        over = x + (gy - y) * dx / dy - gx
        for k in range(math.ceil((over - reach) / PERIOD), math.floor((over + reach) / PERIOD) + 1):
            px, py = x - gx - k * PERIOD, y - gy
            b = px * dx + py * dy
            root = b * b - (px * px + py * py - r * r)
            if root < 0:
                continue
            t = -b - math.sqrt(root)
            if t < CLEAR:
                t = -b + math.sqrt(root)
            if CLEAR < t < first:
                first = t
    return first


@dataclass(frozen=True)
class Spot:
    #: A place the earth sees on the heap or on the floor under it, and whether the sun reaches it.
    x: float
    y: float
    lit: bool


def seen(phase_deg: float) -> list[Spot]:
    """What the earth sees of the heap, on evenly spaced rays: sun and earth each ``α/2`` from the vertical, the sun on the right
    before full moon."""
    half = math.radians(phase_deg / 2)
    ex, up = math.sin(half), math.cos(half)
    spots = []
    for k in range(RAYS):
        x0 = (k + 0.5) * PERIOD / RAYS
        way = min(_hit(x0, TOP, -ex, -up), TOP / up)
        x, y = x0 - way * ex, TOP - way * up
        spots.append(Spot(x=x, y=y, lit=_hit(x, y, -ex, up) == math.inf))
    return spots


def shade_share(phase_deg: float) -> float:
    """The share of what the earth sees of the heap that lies in the shade."""
    return sum(not spot.lit for spot in seen(phase_deg)) / RAYS


def half_light_day() -> float:
    """How many days before full moon the moon gives half its light, the surge left out."""
    near, far = 0.0, synodic_month_d() / 4
    for _ in range(HALVINGS):
        middle = (near + far) / 2
        if moon_share(-360 * middle / synodic_month_d()) > 0.5:
            near = middle
        else:
            far = middle
    return near


@dataclass(frozen=True)
class HalfmoonFigures:
    #: The phase angle, degrees, negative before full moon.
    phase_deg: float
    #: How much of the disc is lit; the chalk ball's light and the moon's, each against its full phase.
    lit: float
    chalk: float
    moon: float
    #: How bright a piece of the lit part is against the same piece of the full moon.
    patch: float
    #: How many such moons give a full moon's light.
    moons: float
    #: How many times brighter than its curve the moon is, this near full moon.
    surge: float
    #: The share in the shade of what the earth sees of the invented heap.
    shade: float
    #: The light above the air, square to the moon, lux.
    lux: float
    #: Days before full moon at which half the light is reached.
    half_day: float


def figures(night: Night) -> HalfmoonFigures:
    """The page's numbers for one night."""
    phase = 360 * night.day / synodic_month_d()
    lit, moon = lit_share(phase), moon_share(phase)
    return HalfmoonFigures(
        phase_deg=phase,
        lit=lit,
        chalk=chalk_share(phase),
        moon=moon,
        patch=moon / lit,
        moons=1 / moon,
        surge=surge(phase),
        shade=shade_share(phase),
        lux=10 ** (-0.4 * (FULL_MAG + CANDLE_MAG)) * FOOT_CANDLE_LX * moon,
        half_day=half_light_day(),
    )
