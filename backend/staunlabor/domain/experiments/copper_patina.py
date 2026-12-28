"""The green copper roof: how thick a brown and a green layer the weather leaves on copper, year by year, when the green covers the
brown, and when the layer stops growing (the page ``patina``).

**What the copper loses** (:func:`loss_um`). D. Stoevska-Gogovska (*International Journal of Formal Sciences: Current and Future Research
Trends* 13 (1), 74, 2022) hung copper plates out at eight places in North Macedonia for up to 13 years, weighed what they had lost and
fitted ``K = a·tⁿ`` to each series, ``K`` in mg/dm², ``t`` in days, ``n`` well below 1: the longer the copper hangs there, the less it
loses in a day. Three of the ten series are the page's places (:data:`PLACES`): Veles (industry, the series of April 1984), Bitola (a
town) and Demir Kapija (the country, its second series). A mg/dm² is 0.1 g/m², divided by copper's density a thickness.

**What the rain takes** (:func:`steady_years`). Naturally patinated copper in Stockholm gave the rain 1.0 to 1.5 g/m² in a year (Karlén and
others, *Environmental Pollution* 120, 691, 2002), whether new or thirty years old. It is taken as the same every year. The copper lost each
year falls until it is only what the rain takes; from then on the model lets the copper lose just that, and the layer stays as it is.
That last step is ours. With 1.3 g/m² a year no series used reaches so far (the
country's stands still at 16.5 years, its last plate hung 3775 days). From 1.6 g/m² on the country's step falls within the measured time, and the
model then loses more than the plates did.

**What stays** (:func:`layers`) is split between cuprite, Cu₂O, brown, at the metal, and brochantite, Cu₄SO₄(OH)₆, green, on top of it, with one
fixed ratio of the two thicknesses, the green over the brown: about 1.1 for copper free of inclusions, 1.1 to 10.6 on eight historic roofs
(Chang and others, *Materials* 10, 298, 2017). A layer takes more room than the metal it came from (:data:`BROWN_SWELL`, :data:`GREEN_SWELL`),
by its formula and its density.

**What is seen.** By Leygraf and others (*Corrosion Science* 157, 337, 2019) the brown-black is complete at 0.8 ± 0.2 µm of cuprite, and the
green has to be 12 ± 2 µm thick to cover it fully (:data:`DARK_UM`, :data:`COVER_UM`).

**What it leaves out.** Other green minerals (atacamite by the sea, carbonates, antlerite) and so the sea air; that the ratio changes with
time; dust and soot; the slope of the roof; that the plates were weighed with both faces, upper and lower; a changing air (there was more
sulfur dioxide in it in the 1980s); everything uneven, as streaks and spots. The fits rest on 6.5 to 10.5 years; every later year is the
formula carried on.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Copper's density, g/cm³ (Wikipedia, "Copper"), and the days of a year.
COPPER_G_CM3 = 8.935
YEAR_DAYS = 365.25
#: ``a`` and ``n`` in ``K = a·tⁿ``, mg/dm² and days, from the series of Veles (19.04.1984), Bitola and Demir Kapija (its second).
PLACES: dict[str, tuple[float, float]] = {"industry": (1.13, 0.76), "town": (2.3, 0.673), "country": (1.4, 0.631)}
#: Grams in a mole of copper, of cuprite per atom of copper, of brochantite per atom of copper; the minerals' densities, g/cm³.
COPPER_G_MOL = 63.546
BROWN_G_MOL = COPPER_G_MOL + 15.999 / 2
GREEN_G_MOL = COPPER_G_MOL + (32.06 + 10 * 15.999 + 6 * 1.008) / 4
BROWN_G_CM3 = 6.14
GREEN_G_CM3 = 3.97
#: How many µm of layer a µm of copper becomes.
BROWN_SWELL = BROWN_G_MOL / BROWN_G_CM3 / (COPPER_G_MOL / COPPER_G_CM3)
GREEN_SWELL = GREEN_G_MOL / GREEN_G_CM3 / (COPPER_G_MOL / COPPER_G_CM3)
#: The brown is as dark as it gets from here on, the green covers it from here on, µm.
DARK_UM = 0.8
COVER_UM = 12.0

#: The page's ends: the roof's age, years, what the rain takes, g/m² a year, and the green layer over the brown.
YEARS = (0.0, 300.0)
RUNOFF = (0.0, 3.0)
RATIO = (1.1, 10.6)


@dataclass(frozen=True)
class Setup:
    #: One of :data:`PLACES`.
    place: str = "town"
    #: How long the roof has been up.
    years: float = 0.0
    #: The copper the rain takes, g/m² a year.
    runoff: float = 1.3
    #: How many times as thick as the brown layer the green one is.
    ratio: float = 1.1

    def __post_init__(self) -> None:
        if self.place not in PLACES:
            raise ValueError(f"the place is one of {', '.join(PLACES)}")
        for name, value, (least, most) in (
            ("the roof's age, years,", self.years, YEARS),
            ("the runoff, g/m² a year,", self.runoff, RUNOFF),
            ("green over brown", self.ratio, RATIO),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is from {least:g} to {most:g}")


def first_year_um(place: str) -> float:
    """``A = 0.1·a·365.25ⁿ/ρ``: the copper lost in the first year."""
    a, n = PLACES[place]
    return 0.1 * a * YEAR_DAYS**n / COPPER_G_CM3


def steady_years(s: Setup) -> float | None:
    """``t* = (n·A/r)^(1/(1−n))``: the age from which the copper loses only what the rain takes; ``None`` where the rain takes nothing."""
    if s.runoff == 0:
        return None
    n = PLACES[s.place][1]
    return (n * first_year_um(s.place) * COPPER_G_CM3 / s.runoff) ** (1 / (1 - n))


def loss_um(s: Setup, years: float) -> float:
    """``C = A·tⁿ`` up to ``t*``, and from there on only the rain's share more each year."""
    if not (math.isfinite(years) and years >= 0):
        raise ValueError("a roof's age is naught or more")
    first, n = first_year_um(s.place), PLACES[s.place][1]
    steady = steady_years(s)
    if steady is None or years <= steady:
        return first * years**n
    return first * steady**n + s.runoff / COPPER_G_CM3 * (years - steady)


@dataclass(frozen=True)
class Layers:
    #: The copper gone, and of it what the rain has taken, µm of metal.
    loss_um: float
    washed_um: float
    #: The two layers left on the roof, µm.
    brown_um: float
    green_um: float


def layers(s: Setup, years: float) -> Layers:
    """What is on the roof after ``years``: the copper lost and not washed away, ``H = b/Z_b + g/Z_g`` with ``g = q·b``."""
    loss = loss_um(s, years)
    washed = s.runoff / COPPER_G_CM3 * years
    brown = max(0.0, loss - washed) / (1 / BROWN_SWELL + s.ratio / GREEN_SWELL)
    return Layers(loss_um=loss, washed_um=washed, brown_um=brown, green_um=s.ratio * brown)


def green_years(s: Setup) -> float | None:
    """The age at which the green covers the brown, halved in between until it stands still; ``None`` where the layer stops growing before."""
    high = steady_years(s)
    if high is None:
        high = 1.0
        while layers(s, high).green_um < COVER_UM:
            high *= 2
    elif layers(s, high).green_um < COVER_UM:
        return None
    low = 0.0
    for _ in range(100):
        middle = (low + high) / 2
        if layers(s, middle).green_um < COVER_UM:
            low = middle
        else:
            high = middle
    return high


def micrometre_years(place: str, nth: int) -> float:
    """``t(C) = (C/A)^(1/n)``: how long the ``nth`` micrometre of copper lasts, by the power law alone."""
    if isinstance(nth, bool) or not isinstance(nth, int) or not 1 <= nth <= 100:
        raise ValueError("a micrometre is the 1st to the 100th")
    first, n = first_year_um(place), PLACES[place][1]
    return float((nth / first) ** (1 / n) - ((nth - 1) / first) ** (1 / n))


#: Which micrometres of copper the page times.
NTH = (1, 5, 10, 20, 30)


@dataclass(frozen=True)
class PatinaFigures:
    #: What is on the roof now.
    now: Layers
    #: The copper the coming year takes, and the rain's share of it, µm.
    coming_um: float
    washed_year_um: float
    #: The ages at which the green covers the brown and at which the layer stops growing.
    green_years: float | None
    steady_years: float | None
    #: How long each micrometre of :data:`NTH` lasts in this place's air, years.
    nth_years: tuple[float, ...]


def figures(s: Setup) -> PatinaFigures:
    """The page's numbers for ``s``."""
    now = layers(s, s.years)
    return PatinaFigures(
        now=now,
        coming_um=loss_um(s, s.years + 1) - now.loss_um,
        washed_year_um=s.runoff / COPPER_G_CM3,
        green_years=green_years(s),
        steady_years=steady_years(s),
        nth_years=tuple(micrometre_years(s.place, nth) for nth in NTH),
    )
