"""Loud before it boils, checked: the water at which a kettle is loudest, against a kettle measured in a semi-anechoic
chamber; the first bubble, against McAdams's formula solved step by step; a bubble's life, against the one measured
bubble carried over to ordinary pressure (derived); how much quieter it is at 95 °C, against each bubble's sound summed
from its volume (derived); the bubbles a second, from the heat's balance (derived); and the time to the boil (derived).

The task had the kettle loudest just before the boil. The measured one is loudest at 60 to 70 °C, one to two minutes
before. The model's one free number, the heat through a bubble's skin, is set by the measured bubble, so ``life`` proves
the arithmetic only; ``loudest`` holds the model to what was not put in, and misses by 8 K of the range's middle.

The page draws the browser port (``simulate/kettlesong.ts``), held to this engine by ``simulate/cases``. The expected
values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import simmering_kettle as engine

_KETTLE = Source(
    cite="J. Ondrejčák and E. Lumnitzer, “Sound Analysis on Electric Kettle”, Annals of Faculty Engineering Hunedoara – "
    "International Journal of Engineering, vol. 12, no. 4, 2014, p. 21",
    url="https://annals.fih.upt.ro/pdf-full/2014/ANNALS-2014-4-01.pdf",
    quote="Difference between maximum sound power level, within the temperatures of 60‐70°C and sound power level shortly "
    "before switching‐off the kettle at approx. 95°C is more than 10dB(A)",
)
_PLATE = Source(
    cite="Wikipedia, “Heat transfer coefficient” (McAdams's formula for a hot surface facing up, turbulent flow: "
    "h = 0.14·k·Ra^(1/3)/L)",
    url="https://en.wikipedia.org/wiki/Heat_transfer_coefficient",
    quote="W. H. McAdams suggested the following correlations for horizontal plates.",
)
_ISOLATED = Source(
    cite="Wikipedia, “Nucleate boiling”",
    url="https://en.wikipedia.org/wiki/Nucleate_boiling",
    quote="isolated bubbles form at nucleation sites and separate from the surface.",
)
_BUBBLE = Source(
    cite="N. Samkhaniani and A. Stroh, “Simulation of Single Vapor Bubble Condensation with Sharp Interface Mass Transfer "
    "Model”, Thermo 2022, 2, equation (12), and the measured bubble of figure 5, gone after about 3 ms",
    url="https://publikationen.bibliothek.kit.edu/1000148733/149026145",
    quote="This correlation reveals how bubble lifetime varies with bubble diameter, subcooled temperature, and latent heat.",
)
_SOUND = Source(
    cite="C. E. Brennen, “Cavitation and Bubble Dynamics”, Oxford University Press 1995, section 3.8",
    url="https://authors.library.caltech.edu/25017/1/cavbubdynam.pdf",
    quote="the noise is directly proportional to the second derivative of the volume with respect to time",
)
_STEAM = Source(
    cite="Wikipedia, “Water (data page)” (liquid and steam in balance, the row for 100 °C: kPa, kJ/kg of the liquid, "
    "to evaporate, W of evaporating, kg/m³ of the steam)",
    url="https://en.wikipedia.org/wiki/Water_(data_page)",
    quote="100 … 101.32 … 419.0 … 2256.3 … 169.4 … 0.5974",
)
_HEAT = Source(
    cite="Wikipedia, “Specific heat capacity”",
    url="https://en.wikipedia.org/wiki/Specific_heat_capacity",
    quote="Liquid water has one of the highest specific heat capacities among common substances, about 4184 J⋅kg−1⋅K−1 "
    "at 20 °C",
)

#: The plate of 15 cm, m², and the heat in a cubic metre of steam, J: worked out here, not taken from the engine.
_AREA = math.pi * 0.075**2
_STEAM_J = 0.5974 * 2.2563e6


def _setting(power_w: float, bubble_mm: float, water_c: float) -> dict[str, float | str]:
    return {"power_w": power_w, "bubble_mm": bubble_mm, "water_c": water_c}


def _figures(power_w: float, bubble_mm: float, water_c: float) -> engine.KettleFigures:
    return engine.figures(engine.Setup(power_w, bubble_mm, water_c))


def _convection_w(difference_k: float) -> float:
    """What the plate loses by convection, W, with the length and the Rayleigh number written out (water at 80 °C)."""
    length = _AREA / (math.pi * 0.15)
    viscosity, diffuses = 354.5e-6 * 1.029e-3, 0.670 * 1.029e-3 / 4194
    rayleigh = 9.80665 * 0.640e-3 * difference_k * length**3 / (viscosity * diffuses)
    return 0.14 * rayleigh ** (1 / 3) * 0.670 / length * _AREA * difference_k


def _starts() -> float:
    """The water at which a plate at 107 °C loses 2000 W by convection, °C, by halving."""
    low, high = 0.0, 107.0
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (low, middle) if _convection_w(middle) > 2000 else (middle, high)
    return 107 - low


def _sound(difference_k: float) -> float:
    """What the bubbles of a second give off, in units of its own: the volume's second derivative squared, summed over a
    1 mm bubble's life, times how many the steam makes. The life goes as one over the difference in temperature."""
    steps, life = 400, 1 / difference_k
    dt = life / steps

    def volume(k: int) -> float:
        return (1 - k / steps) ** 3

    bends = ((volume(k + 1) - 2 * volume(k) + volume(k - 1)) / dt**2 for k in range(1, steps))
    steam_w = 2000 - _convection_w(difference_k + 7)
    return steam_w * sum(bend**2 for bend in bends) * dt


CASES: tuple[Case, ...] = (
    Case(
        key="loudest",
        unit="°C",
        # The middle of 60 to 70 °C, whatever the measured kettle's power was.
        expected=lambda: 65.0,
        measured=lambda: _figures(2000.0, 1.0, 57.0).loudest_c,
        # The range itself is 8 % each way; the model has uniform water, no dissolved air and no kettle that rings.
        tolerance=0.15,
        sources=(_KETTLE,),
        setting=_setting(2000.0, 1.0, 57.0),
    ),
    Case(
        key="starts",
        unit="°C",
        expected=_starts,
        measured=lambda: _figures(2000.0, 1.0, 43.0).starts_c,
        tolerance=1e-6,
        sources=(_PLATE, _ISOLATED),
        derived=True,
        setting=_setting(2000.0, 1.0, 43.0),
    ),
    Case(
        key="life",
        unit="ms",
        # The measured 3 ms, less for the lighter steam at ordinary pressure and for 1 instead of 1.008 mm.
        expected=lambda: 3.0 / 1.008 * _STEAM_J / (0.754 * 2.237e6),
        measured=lambda: _figures(2000.0, 1.0, 75.0).life_ms or 0.0,
        tolerance=1e-6,
        sources=(_BUBBLE, _STEAM),
        derived=True,
        setting=_setting(2000.0, 1.0, 75.0),
    ),
    Case(
        key="quieter",
        unit="dB",
        expected=lambda: 10 * math.log10(_sound(40.0) / _sound(5.0)),
        measured=lambda: (_figures(2000.0, 1.0, 60.0).level_db or 0.0) - (_figures(2000.0, 1.0, 95.0).level_db or 0.0),
        tolerance=1e-6,
        sources=(_SOUND, _KETTLE),
        derived=True,
        setting=_setting(2000.0, 1.0, 95.0),
    ),
    Case(
        key="crowd",
        unit="1/s",
        expected=lambda: (2000 - _convection_w(27.0)) / (_STEAM_J * math.pi * 0.002**3 / 6),
        measured=lambda: _figures(2000.0, 2.0, 80.0).bubbles_s,
        tolerance=1e-6,
        sources=(_PLATE, _STEAM),
        derived=True,
        setting=_setting(2000.0, 2.0, 80.0),
    ),
    Case(
        key="boil",
        unit="s",
        expected=lambda: 1.0 * 4184 * 80 / 1000,
        measured=lambda: _figures(1000.0, 1.0, 76.0).boil_s,
        tolerance=1e-6,
        sources=(_HEAT,),
        derived=True,
        setting=_setting(1000.0, 1.0, 76.0),
    ),
)
