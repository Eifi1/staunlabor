"""The smog that needs the Sun (the page ``smog``): ozone, nitrogen dioxide and nitric oxide in a park and at a busy street, over a day.

**The cycle.** Sunlight splits nitrogen dioxide, and the oxygen atom makes an ozone molecule; nitric oxide, fresh from the exhaust,
turns the ozone back into oxygen and is nitrogen dioxide again. The two reactions settle within minutes, where
``j·[NO2] = k·[NO]·[O3]`` (the Leighton relationship). Neither changes the sum of ozone and nitrogen dioxide, the *oxidant*, nor
that of the two nitrogen oxides, NOx. With both sums given, the ozone is the root of a quadratic (:func:`_air`): no time loop.

**The numbers.** L. J. Clapp and M. E. Jenkin (*Atmospheric Environment* 35, 6391, 2001) measured both sums at six sites in and
around London: the oxidant is what the region's air brings along plus about a tenth of the NOx. ``k`` is the IUPAC subcommittee's
preferred value (R. Atkinson and others, *Atmos. Chem. Phys.* 4, 1461, 2004); ``j`` follows from the sunshine on level ground as I. Trebs and
others fitted it (*Atmos. Meas. Tech.* 2, 725, 2009); the sunshine under a clear sky is Haurwitz's formula of 1945 as pvlib has it.
Assumed: 21 June at 47° north, 25 °C and sea level's pressure all day, 5 ppb of NOx in the park, and the same exhaust at every hour.

**What it leaves out**: how sunlight, hydrocarbons and nitrogen oxides make new oxidant within hours and days, which is what a smog
is, so the region's oxidant is the reader's to set; the ground and the leaves, which take ozone out of the air, above all at night;
the wind and the mixing with the air above, for which measured ozone peaks in the afternoon; that at night, with little of both left,
nitric oxide and ozone need hours to find each other, so that the balance is only where they are heading.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: ``k`` of NO + O3, cm³ per molecule and second: ``1.4e-12·exp(−1310/T)`` (IUPAC, 195–308 K).
RATE_CM3_S = 1.4e-12
RATE_K = 1310.0
#: The day's air: 25 °C, and the pressure at sea level, Pa.
AIR_K = 298.15
AIR_PA = 101_325.0
BOLTZMANN_J_K = 1.380649e-23
#: ``j`` out of the sunshine ``G`` in W/m²: ``B1·G + B2·G²``, 1/s (Trebs and others 2009).
SPLIT_B1 = 1.47e-5
SPLIT_B2 = -4.84e-9
#: The sunshine on level ground under a clear sky, W/m²: ``1098·s·exp(−0.059/s)`` with the sine ``s`` of the Sun's height (Haurwitz).
CLEAR_W_M2 = 1098.0
CLEAR_HAZE = 0.059
#: 21 June, 47° north.
LATITUDE_DEG = 47.0
DECLINATION_DEG = 23.44
#: The oxidant that comes with the exhaust, as a share of its NOx (Clapp and Jenkin 2001: "about 10%").
LOCAL_SHARE = 0.1
#: The NOx in the park, ppb.
PARK_NOX_PPB = 5.0
#: What the engine takes: the solar time, h; the street's NOx and the oxidant the region's air brings, ppb; the share of the sunshine.
HOUR = (0.0, 24.0)
NOX_PPB = (0.0, 1000.0)
OX_PPB = (1.0, 300.0)
SUN = (0.0, 1.0)

#: ``k`` per ppb and second: the molecules of a cm³ of air, a billionth of them.
RATE_PPB_S = RATE_CM3_S * math.exp(-RATE_K / AIR_K) * AIR_PA / (BOLTZMANN_J_K * AIR_K) * 1e-6 * 1e-9


@dataclass(frozen=True)
class Smog:
    """The setting: the solar time, h; the NOx at the street and the oxidant that comes with the region's air, ppb; and the share of
    a clear sky's sunshine that gets through."""

    hour: float = 12.0
    nox_ppb: float = 80.0
    ox_ppb: float = 60.0
    sun: float = 1.0

    def __post_init__(self) -> None:
        for name, (least, most) in (("hour", HOUR), ("nox_ppb", NOX_PPB), ("ox_ppb", OX_PPB), ("sun", SUN)):
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class Air:
    """What is in the air of a place, ppb: ozone, nitrogen dioxide, nitric oxide, and the first two together."""

    ozone: float
    no2: float
    no: float
    oxidant: float


@dataclass(frozen=True)
class SmogFigures:
    """What the page shows: the Sun's height, degrees; how many times an hour the light would split a nitrogen dioxide molecule;
    and the air in the park and at the street."""

    height_deg: float
    splits_per_h: float
    park: Air
    street: Air


def _height_sine(hour: float) -> float:
    """The sine of the Sun's height at that solar time."""
    latitude, declination = math.radians(LATITUDE_DEG), math.radians(DECLINATION_DEG)
    turned = math.radians(15 * (hour - 12))
    across = math.cos(latitude) * math.cos(declination) * math.cos(turned)
    return math.sin(latitude) * math.sin(declination) + across


def _splitting(sine: float, sun: float) -> float:
    """The share of the nitrogen dioxide that the light splits in a second."""
    if sine <= 0:
        return 0.0
    sunshine = sun * CLEAR_W_M2 * sine * math.exp(-CLEAR_HAZE / sine)
    return SPLIT_B1 * sunshine + SPLIT_B2 * sunshine**2


def _air(nox: float, region: float, split: float) -> Air:
    """The balance: ``x² + (NOx − OX + a)·x − a·OX = 0`` for the ozone ``x``, with ``a = j/k``."""
    oxidant = region + LOCAL_SHARE * nox
    a = split / RATE_PPB_S
    b = nox - oxidant + a
    root = math.sqrt(b * b + 4 * a * oxidant)
    # The other way to write the root, where the first would take two nearly equal numbers from each other.
    ozone = 2 * a * oxidant / (b + root) if b > 0 else (root - b) / 2
    no2 = oxidant - ozone
    # Without light one of the two is naught, and rounding must not leave it below.
    return Air(ozone=ozone, no2=no2, no=max(0.0, nox - no2), oxidant=oxidant)


def figures(smog: Smog) -> SmogFigures:
    """The two places at that hour, in closed form."""
    sine = _height_sine(smog.hour)
    split = _splitting(sine, smog.sun)
    return SmogFigures(
        height_deg=math.degrees(math.asin(sine)),
        splits_per_h=3600 * split,
        park=_air(PARK_NOX_PPB, smog.ox_ppb, split),
        street=_air(smog.nox_ppb, smog.ox_ppb, split),
    )
