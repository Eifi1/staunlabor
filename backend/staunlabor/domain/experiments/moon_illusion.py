"""The big moon on the horizon (the page ``moonillusion``): the moon looks bigger low down, and a ruler finds it slightly smaller.

Two halves. In the first the visitor sets a second moon in a picture until both look equally big, with a landscape under the
lower one and without; :func:`mean_pct` is all that is worked out there, and nothing predicts what he will see. In the second
the real moon is measured:

* **Its distance** (:func:`range_km`). The moon keeps its distance ``d`` from the earth's centre during a night, nearly, but
  the visitor stands one earth's radius ``R`` out from that centre. At the true altitude ``h`` the way to the moon is
  ``D = √(d² − R²·cos² h) − R·sin h``: overhead shorter by the whole radius than from the centre.
* **Its width** (:attr:`MoonFigures.width_arcmin`): the angle ``2·arcsin(r/D)`` of a ball of radius ``r`` (Wikipedia,
  "Angular diameter").
* **Its height**. Air bends light, most at the horizon, so everything there is seen lifted, the lower edge more than the upper
  one. Bennett's formula (Wikipedia, "Atmospheric refraction") gives the lift ``R(a) = cot(a + 7.31/(a + 4.4))`` in minutes of
  arc for the altitude ``a`` at which a thing is *seen*; where an edge is seen follows from where it is by halving
  (:func:`_seen_deg`).
* **What covers it** (:attr:`MoonFigures.cover_mm`): a small disc at arm's length, 64 cm, Wikipedia's figure for its pebble, for an
  eye like a point. To hide the moon from a whole pupil the disc must be wider by the pupil's width.

**Why it looks bigger is not modelled, since it is not settled.** The page tells the explanations and what speaks against each.
:data:`SEEN_RATIO` is the usual size of the illusion after Ross and Plug, and people's answers on the distance are
Wikipedia's summary of four papers.

**What it leaves out**, and the page says: the moon's own way during the night, which changes its distance a little; the
lift's tiny pull on the width; the weather, which changes the bending near the horizon much; the earth's flattening; the pupil's width; how high
the moon gets where the visitor lives (straight overhead only in and near the tropics).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The volumetric mean radii of moon and earth, km (NASA's Moon Fact Sheet).
MOON_KM = 1737.4
EARTH_KM = 6371.0
#: An outstretched arm, cm (Wikipedia, "Moon illusion", with its pebble).
ARM_CM = 64.0
#: The altitude at which the disc's middle is seen, degrees: at the least the disc stands just on the horizon.
ALTITUDE_DEG = (0.25, 90.0)
#: The moon's distance from the earth's centre, km, at its nearest and farthest (Wikipedia, "Orbit of the Moon").
DISTANCE_KM = (356_400.0, 406_700.0)
#: How much wider the low moon usually looks: "about 50 percent" (Ross and Plug 2002, after Wikipedia).
SEEN_RATIO = 1.5
#: What people say of the low moon: larger and closer, larger and farther, per cent (Wikipedia: "perhaps").
SAY_CLOSER_PCT = 90
SAY_FARTHER_PCT = 5
#: As many settings as the page keeps of one picture, and the rounds: the lower moon's width and where the upper one starts,
#: in the drawing's units; too big and too small in turn, since a setting leans towards its start.
ROUNDS = ((44, 62), (48, 34), (40, 56), (46, 32), (42, 60), (50, 36), (41, 58), (47, 33))
#: Halvings of the degree in which an edge is seen: past a float's last digit.
HALVINGS = 60


@dataclass(frozen=True)
class Moon:
    #: a: how high the middle of the disc is seen, degrees.
    altitude_deg: float = 0.25
    #: d: from the earth's centre to the moon's, km; the mean is 384 400.
    distance_km: float = 384_400.0

    def __post_init__(self) -> None:
        if not ALTITUDE_DEG[0] <= self.altitude_deg <= ALTITUDE_DEG[1]:
            raise ValueError("the moon stands 0.25 to 90 degrees high")
        if not DISTANCE_KM[0] <= self.distance_km <= DISTANCE_KM[1]:
            raise ValueError("the moon is 356400 to 406700 km away")


def lift_arcmin(seen_deg: float) -> float:
    """Bennett: by how much the air lifts what is seen at this altitude, minutes of arc (10 °C, 1010 hPa)."""
    return 1 / math.tan(math.radians(seen_deg + 7.31 / (seen_deg + 4.4)))


def range_km(distance_km: float, true_deg: float) -> float:
    """``D``: from the visitor to the moon's centre at the altitude where the moon really is."""
    h = math.radians(true_deg)
    return math.sqrt(distance_km**2 - (EARTH_KM * math.cos(h)) ** 2) - EARTH_KM * math.sin(h)


def _seen_deg(true_deg: float) -> float:
    """Where a point is seen that really stands at ``true_deg``: the altitude that, less its lift, gives it."""
    low, high = true_deg - 0.01, true_deg + 1
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if middle - lift_arcmin(middle) / 60 < true_deg:
            low = middle
        else:
            high = middle
    return (low + high) / 2


@dataclass(frozen=True)
class MoonFigures:
    #: From the visitor to the moon, km, and how much farther that is than with the moon overhead, per cent.
    range_km: float
    farther_pct: float
    #: The disc's width, minutes of arc, and by how much it is less than overhead, per cent.
    width_arcmin: float
    narrower_pct: float
    #: The disc's height, and by how much it is less than the width, per cent.
    height_arcmin: float
    flatter_pct: float
    #: Where the lower edge is seen, degrees above the horizon.
    foot_deg: float
    #: How much the air lifts the disc's middle, minutes of arc.
    lift_arcmin: float
    #: The width of a disc that just covers the moon at arm's length, mm.
    cover_mm: float


def figures(moon: Moon) -> MoonFigures:
    """The page's numbers for one place of the moon."""
    lift = lift_arcmin(moon.altitude_deg)
    true_deg = moon.altitude_deg - lift / 60
    away = range_km(moon.distance_km, true_deg)
    overhead = moon.distance_km - EARTH_KM
    half = math.asin(MOON_KM / away)
    width = 2 * math.degrees(half) * 60
    foot = _seen_deg(true_deg - math.degrees(half))
    height = (_seen_deg(true_deg + math.degrees(half)) - foot) * 60
    return MoonFigures(
        range_km=away,
        farther_pct=100 * (away / overhead - 1),
        width_arcmin=width,
        narrower_pct=100 * (1 - half / math.asin(MOON_KM / overhead)),
        height_arcmin=height,
        flatter_pct=100 * (1 - height / width),
        foot_deg=foot,
        lift_arcmin=lift,
        cover_mm=2 * 10 * ARM_CM * math.tan(half),
    )


def mean_pct(ratios: tuple[float, ...]) -> float:
    """What the visitor's settings of one picture come to: how much wider the upper moon was set, on average, per cent."""
    if not 1 <= len(ratios) <= len(ROUNDS):
        raise ValueError("one to eight settings are averaged")
    if not all(math.isfinite(ratio) and ratio > 0 for ratio in ratios):
        raise ValueError("a setting is a ratio above naught")
    return 100 * (sum(ratios) / len(ratios) - 1)
