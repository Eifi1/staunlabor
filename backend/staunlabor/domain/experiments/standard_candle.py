"""The star that tells how far it is (the page ``cepheid``): a star that swells and
shrinks, the time from crest to crest of its light, and the distance that follows.

**Leavitt's law** (:func:`absolute_mag`). Of 25 such stars in the Small Magellanic
Cloud "a straight line can readily be drawn among each of the two series of points
corresponding to maxima and minima" over the logarithm of the period; "since the
variables are probably at nearly the same distance from the Earth, their periods are
apparently associated with their actual emission of light" (H. S. Leavitt and E. C.
Pickering, Harvard College Observatory Circular 173, 1912). Her table is kept here
(``LEAVITT``) and her lines are fitted again by least squares (:func:`leavitt_line`).
How bright the stars really are takes one whose distance is known otherwise: Benedict
and others (*Astronomical Journal* 133, 1810, 2007) measured the parallaxes of ten
(``CALIBRATORS``) with the Hubble telescope and found ``M = −2.43·(lg P − 1) − 4.05`` in
visible light, the period ``P`` in days.

**The distance** (:func:`distance_pc`). Light thins with the square of the distance, and
a magnitude is a step of ``100^(1/5)`` in light, so ``m − M = 5·lg d − 5``, ``d`` in parsecs
and ``M`` the magnitude the star would have at 10 parsecs (Wikipedia, "Distance
modulus"). Dust on the way dims the star by ``A`` more and would be taken for distance:
``d = 10^((m − A − M)/5 + 1)``.

**Two kinds** (``KINDS``). Old, light stars pulsate too, and are "less than classical
Cepheids by about 1.5 magnitudes" (Wikipedia, "Cepheid variable"). One taken for the
other puts the distance wrong by ``10^(1.5/5)``, twice (derived): what Walter Baade found.

**The error** (:func:`scatter_mag`). The ten stars lie 0.10 magnitudes from the line on
average (root mean square), their parallaxes' own errors in it: 4.5 % in distance. Of
the dust and of the kind it says nothing.

**The stars** (``STARS``): δ Cephei and ℓ Carinae with Benedict's period, mean magnitude
and dust; the first one Hubble found in the Andromeda galaxy, M31-V1, with his period of
31.39 days (*Astrophysical Journal* 69, 103, 1929) and Templeton's "around V ≃ 19.4"
(arXiv 1111.0262), its dust unknown and taken as naught. How far they are by other means:
the two parallaxes, which are among the ten the law was made from, and for the galaxy a
pair of eclipsing stars.

**What is only drawn** (:func:`brightness`, :func:`size`). The curve's form: a fall over
seven tenths of the period and a faster rise, half cosines both; a real one has humps.
Its range is measured, for M31-V1 on Hubble's blue plates. The size swings by a tenth in
all ("of the order of 10%", Wikipedia, "Period–luminosity relation") and grows fastest
when the star is brightest (R. Szabó and others, arXiv astro-ph/0703568).

**What it leaves out.** What the star is made of moves the line a little; the colour, from
which astronomers work out the dust, and infrared light, which passes it better; stars
beside it that blend with it; that some pulsate in an overtone.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: A parsec in light-years: 648 000/π astronomical units.
PC_LY = 648_000 / math.pi * 149_597_870_700 / 9_460_730_472_580_800

#: The law in visible light: magnitudes for a tenfold period, and the magnitude at ten days.
SLOPE = -2.43
AT_TEN_DAYS = -4.05
#: The kinds, and how much fainter each is than the law's, magnitudes.
KINDS = {"first": 0.0, "second": 1.5}
#: The sun's absolute magnitude in visible light.
SUN_MAG = 4.83
#: The Milky Way's width, light-years.
MILKY_WAY_LY = 87_400.0

#: The ten stars the law was made from: period, days, and absolute magnitude.
CALIBRATORS = (
    (35.551341, -5.35),
    (10.15073, -4.03),
    (9.842425, -4.05),
    (7.594904, -3.97),
    (7.012877, -3.68),
    (5.77338, -3.42),
    (5.36627, -3.47),
    (4.470916, -3.05),
    (4.435462, -3.24),
    (3.72819, -2.90),
)

#: Leavitt's table: the period, days, and the magnitudes at brightest and at faintest.
LEAVITT = (
    (1.25336, 14.8, 16.1),
    (1.6637, 14.8, 16.4),
    (1.7620, 14.8, 16.4),
    (1.87502, 15.1, 16.3),
    (2.17352, 14.7, 15.6),
    (2.913, 14.4, 15.7),
    (3.501, 14.7, 15.9),
    (4.2897, 14.6, 16.1),
    (4.547, 14.3, 15.3),
    (4.9866, 14.3, 15.5),
    (5.311, 14.4, 15.4),
    (5.323, 14.3, 15.2),
    (6.2926, 13.8, 14.8),
    (6.650, 14.1, 14.8),
    (7.483, 14.0, 14.8),
    (8.397, 13.9, 15.2),
    (10.336, 13.6, 14.7),
    (11.645, 13.4, 14.6),
    (12.417, 13.8, 14.8),
    (13.08, 13.4, 14.4),
    (13.47, 13.4, 14.3),
    (16.75, 13.0, 14.6),
    (31.94, 12.2, 14.1),
    (65.8, 11.4, 12.8),
    (127.0, 11.2, 12.1),
)

#: The page's stars: period, days; mean magnitude as seen; the dust's share of it; and
#: from brightest to faintest.
STARS = {
    "delta": (5.36627, 3.960, 0.23, 0.89),
    "carinae": (35.551341, 3.732, 0.52, 0.71),
    "andromeda": (31.39, 19.4, 0.0, 1.2),
}
#: How far they are by other means, light-years, and the error of that: a parallax of
#: 3.66 ± 0.15 and of 2.01 ± 0.20 milliarcseconds; a pair of eclipsing stars.
OTHERWISE_LY = {
    "delta": (1000 / 3.66 * PC_LY, 0.15 / 3.66 * 1000 / 3.66 * PC_LY),
    "carinae": (1000 / 2.01 * PC_LY, 0.20 / 2.01 * 1000 / 2.01 * PC_LY),
    "andromeda": (2.52e6, 0.14e6),
}

LEAST_PERIOD_D = 1.0
MOST_PERIOD_D = 130.0
MOST_SEEN_MAG = 30.0
MOST_RANGE_MAG = 2.0
MOST_DUST_MAG = 3.0
MOST_DAY = 1000.0

#: The drawn curve: when the first crest comes and how long the light falls, as shares of
#: the period; how far the size swings to either side.
CREST = 0.25
FALL = 0.7
SWING = 0.05
#: A span this near to one or two periods is called right.
NEAR = 0.02


@dataclass(frozen=True)
class Setup:
    """A star, and what the reader reads off it."""

    #: P: from crest to crest, and as the reader has it, days.
    period_d: float = STARS["andromeda"][0]
    read_d: float = 20.0
    #: m: how bright it is seen on average, how far that swings, and the dust's part, magnitudes.
    seen_mag: float = STARS["andromeda"][1]
    range_mag: float = STARS["andromeda"][3]
    dust_mag: float = STARS["andromeda"][2]
    #: Which kind of star it is taken for.
    kind: str = "first"
    #: The day of the drawing.
    day: float = 0.0

    def __post_init__(self) -> None:
        for period in (self.period_d, self.read_d):
            if not (math.isfinite(period) and LEAST_PERIOD_D <= period <= MOST_PERIOD_D):
                raise ValueError(f"a period is {LEAST_PERIOD_D:g} to {MOST_PERIOD_D:g} days")
        if not (math.isfinite(self.seen_mag) and 0 <= self.seen_mag <= MOST_SEEN_MAG):
            raise ValueError(f"a star is seen at magnitude 0 to {MOST_SEEN_MAG:g}")
        if not (math.isfinite(self.range_mag) and 0 <= self.range_mag <= MOST_RANGE_MAG):
            raise ValueError(f"the light swings by 0 to {MOST_RANGE_MAG:g} magnitudes")
        if not (math.isfinite(self.dust_mag) and 0 <= self.dust_mag <= MOST_DUST_MAG):
            raise ValueError(f"the dust takes 0 to {MOST_DUST_MAG:g} magnitudes")
        if self.kind not in KINDS:
            raise ValueError(f"the kind is one of {', '.join(KINDS)}")
        if not (math.isfinite(self.day) and 0 <= self.day <= MOST_DAY):
            raise ValueError(f"the day is 0 to {MOST_DAY:g}")


def absolute_mag(period_d: float, kind: str = "first") -> float:
    """``M = −2.43·(lg P − 1) − 4.05``, the second kind 1.5 magnitudes fainter."""
    return SLOPE * (math.log10(period_d) - 1) + AT_TEN_DAYS + KINDS[kind]


def distance_pc(modulus: float) -> float:
    """``d = 10^(μ/5 + 1)`` parsecs for ``μ = m − A − M``."""
    return 10 ** (modulus / 5 + 1)


def scatter_mag() -> float:
    """How far the ten stars lie from the line, the root of the mean square."""
    squares = [(mag - absolute_mag(period)) ** 2 for period, mag in CALIBRATORS]
    return math.sqrt(sum(squares) / len(squares))


def leavitt_line(column: int) -> tuple[float, float]:
    """The straight line by least squares through Leavitt's stars at their brightest
    (column 1) or faintest (2): the magnitude at a period of one day, and its change for
    a tenfold period."""
    xs = [math.log10(row[0]) for row in LEAVITT]
    ys = [row[column] for row in LEAVITT]
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    slope = sum((x - mx) * (y - my) for x, y in zip(xs, ys, strict=True)) / sum((x - mx) ** 2 for x in xs)
    return my - slope * mx, slope


def phase(setup: Setup, day: float) -> float:
    """How far round the star is on a day, 0 to 1, from its brightest."""
    return (day / setup.period_d - CREST) % 1


def brightness(setup: Setup, day: float) -> float:
    """The magnitude seen on a day; the form is drawn, not measured."""
    at = phase(setup, day)
    swing = -math.cos(math.pi * at / FALL) if at < FALL else math.cos(math.pi * (at - FALL) / (1 - FALL))
    return setup.seen_mag + setup.range_mag * swing / 2


def size(setup: Setup, day: float) -> float:
    """The star's radius against its mean one: it grows fastest at its brightest."""
    return 1 + SWING * math.sin(2 * math.pi * phase(setup, day))


def fits(setup: Setup) -> str:
    """Whether the reader's span reaches from a crest to the ``next``, to the one after
    that (``two``), or to none (``off``)."""
    rounds = setup.read_d / setup.period_d
    if abs(rounds - 1) <= NEAR:
        return "next"
    return "two" if abs(rounds / 2 - 1) <= NEAR else "off"


@dataclass(frozen=True)
class CandleFigures:
    fits: str
    #: M, and the same as so many suns.
    absolute_mag: float
    suns: float
    #: m − A − M, and d in parsecs and light-years.
    modulus: float
    distance_pc: float
    distance_ly: float
    #: What the scatter of the law makes of it, light-years to the far side.
    spread_ly: float
    #: How many times the Milky Way's width that is.
    milky_ways: float
    #: On the drawing's day: the magnitude and the radius against its mean.
    now_mag: float
    size: float


def figures(setup: Setup) -> CandleFigures:
    """The page's numbers, all from the period the reader has."""
    absolute = absolute_mag(setup.read_d, setup.kind)
    modulus = setup.seen_mag - setup.dust_mag - absolute
    pc = distance_pc(modulus)
    ly = pc * PC_LY
    return CandleFigures(
        fits=fits(setup),
        absolute_mag=absolute,
        suns=10 ** ((SUN_MAG - absolute) / 2.5),
        modulus=modulus,
        distance_pc=pc,
        distance_ly=ly,
        spread_ly=ly * (10 ** (scatter_mag() / 5) - 1),
        milky_ways=ly / MILKY_WAY_LY,
        now_mag=brightness(setup, setup.day),
        size=size(setup, setup.day),
    )
