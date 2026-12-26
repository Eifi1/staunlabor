"""Blue stars are the hot ones: a star's colour is a thermometer, and its size and temperature together make its light.

The exhibit is a star whose surface the visitor heats or cools and which he makes large or small. Its colour goes from orange-red over
white to bluish, the other way round than on a water tap, and it finds its place among ten real stars on the astronomers' map, light
over temperature.

**The colour** (:func:`screen`). The star is taken as a black body: Planck's law (:func:`thermal_image.spectral_radiance`), weighted by
the CIE's standard observer and shown against the screen's white, as on the page ``glow``. The words for it (:data:`WORD_FROM_K`) are
those of Wikipedia's "Stellar classification", its column for a daylight white, with the temperatures at which its classes begin; the
bluest, for stars from 33 000 K on, lies beyond the slider.

**The colour index** (:func:`index`, :func:`thermometer_k`). Astronomers photograph a star through a blue filter (B, about 442 nm) and a
green-yellow one (V, about 540 nm) and subtract the magnitudes: ``B − V``. A smaller number means more blue. F. J. Ballesteros (EPL 97,
34008, 2012) made of black bodies the thermometer ``T = 4600·(1/(0.92·c + 1.7) + 1/(0.92·c + 0.62))``; the page solves it for ``c``, a
quadratic equation with one root in the range. The scale is set so that Vega has about naught.

**The light** (:attr:`StarFigures.luminosity_sun`). Stefan and Boltzmann, in the Sun's units: ``L = R²·(T/5772 K)⁴``. A cool star sends little
from each square metre, so a red one that is bright has to be large.

**The real stars** (:data:`REAL`): temperature, radius, light and measured ``B − V`` from the boxes of the English Wikipedia's articles,
read on 2026-12-26. For Betelgeuse, which varies, the box gives ranges, and the lower ends stand here.

**What it leaves out.** Real stars are no black bodies: dark lines and, in the coolest, whole bands take light away; dust on the way
reddens. By its measured index the formula makes Betelgeuse 12 % too cool, the Sun right within 0.3 %, and Bellatrix 37 % too cool, for in
the hottest stars the index hardly changes any more. A star has no single temperature either, and its rim is darker than its middle. How
bright a star looks from here also needs its distance, which the page does not have.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments import colour
from staunlabor.domain.experiments.thermal_image import peak_m, spectral_radiance

#: The Sun's surface temperature, K.
SUN_K = 5772.0

#: The sliders' ends: the surface temperature, K, and the radius in the Sun's.
TEMPERATURE_K = (2500.0, 30000.0)
RADIUS_SUN = (0.005, 1000.0)

#: Ballesteros' formula: the factor, K, the slope and the two feet.
SCALE_K = 4600.0
SLOPE = 0.92
FEET = (1.7, 0.62)

#: The words for a star's colour, and the temperature each begins at, K.
WORD_FROM_K: tuple[tuple[str, float], ...] = (
    ("deep", 10000.0),
    ("bluish", 7300.0),
    ("white", 6000.0),
    ("yellowish", 5300.0),
    ("orange", 3900.0),
    ("red", 2300.0),
)


@dataclass(frozen=True)
class Real:
    """A real star: its surface temperature, K, its radius and its light in the Sun's, and its measured colour index."""

    temperature_k: float
    radius_sun: float
    luminosity_sun: float
    index: float


REAL: dict[str, Real] = {
    "bellatrix": Real(22017.0, 6.2, 7410.0, -0.21),
    "sirius_b": Real(25369.0, 0.008098, 0.02448, -0.03),
    "rigel": Real(12100.0, 74.1, 120000.0, -0.03),
    "sirius": Real(9845.0, 1.7144, 24.74, 0.0),
    "procyon": Real(6582.0, 2.043, 7.049, 0.42),
    "sun": Real(SUN_K, 1.0, 1.0, 0.656),
    "arcturus": Real(4286.0, 25.4, 170.0, 1.23),
    "aldebaran": Real(3900.0, 45.1, 439.0, 1.44),
    "betelgeuse": Real(3779.0, 640.0, 65000.0, 1.85),
    "proxima": Real(2833.0, 0.162, 0.001567, 1.82),
}


@dataclass(frozen=True)
class Star:
    """What is looked at: the star's surface temperature, K, and its radius in the Sun's."""

    temperature_k: float = 3779.0
    radius_sun: float = 640.0

    def __post_init__(self) -> None:
        for value, (lowest, highest), what in (
            (self.temperature_k, TEMPERATURE_K, "temperature is from 2500 to 30000 K"),
            (self.radius_sun, RADIUS_SUN, "radius is from 0.005 to 1000 suns"),
        ):
            if not (math.isfinite(value) and lowest <= value <= highest):
                raise ValueError(f"the {what}")


@dataclass(frozen=True)
class StarFigures:
    """The page's numbers for a star."""

    #: The word for its colour, and the colour on the screen, 0 to 1 and encoded.
    word: str
    screen: tuple[float, float, float]
    #: The colour index by the formula, and the blue light for each green-yellow, the Sun's taken as 1.
    index: float
    blue_sun: float
    #: Where its light is strongest, nm.
    peak_nm: float
    #: The light of a square metre, and of the whole star, the Sun's taken as 1.
    surface_sun: float
    luminosity_sun: float


def thermometer_k(index: float) -> float:
    """Ballesteros: the temperature a black body of this colour index has, K."""
    return SCALE_K * sum(1 / (SLOPE * index + foot) for foot in FEET)


def index_of(temperature_k: float) -> float:
    """The same formula solved for the index: with ``x = 0.92·c`` and ``u = T/4600 K``, ``u·(x + a)(x + b) = 2x + a + b``."""
    u, (a, b) = temperature_k / SCALE_K, FEET
    half = (a + b) / 2 - 1 / u
    return (-half + math.sqrt(half**2 - a * b + (a + b) / u)) / SLOPE


def screen(temperature_k: float) -> tuple[float, float, float]:
    """The black body's colour on the screen, its strongest channel full."""
    light = [spectral_radiance(nm * 1e-9, temperature_k) for nm in colour.WAVELENGTHS_NM]
    rgb = colour.linear_rgb(colour.tristimulus(light))
    top = max(rgb)
    return colour.on_screen([c / top for c in rgb])


def figures(star: Star) -> StarFigures:
    """The page's figures for a star."""
    index = index_of(star.temperature_k)
    surface = (star.temperature_k / SUN_K) ** 4
    return StarFigures(
        word=next(word for word, from_k in WORD_FROM_K if star.temperature_k >= from_k),
        screen=screen(star.temperature_k),
        index=index,
        blue_sun=10 ** (0.4 * (index_of(SUN_K) - index)),
        peak_nm=peak_m(star.temperature_k) * 1e9,
        surface_sun=surface,
        luminosity_sun=star.radius_sun**2 * surface,
    )
