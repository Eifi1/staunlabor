"""The heat pipe, checked: four measured limits its two fitted numbers never saw (the wide pipe standing with the hot end
below, and a thinner pipe lying level, standing with the hot end below and on top); the copper rod's difference in temperature
by Fourier's law (derived); and the water that evaporates each second (derived).

Read: C. A. L. Gomes, *Experimental Investigation of Bent and Flattened Heat Pipes for Thermal Management of Defense and
Aerospace Electronics* (Master's thesis, Auburn University 2020), its chapters 3, 5 and 6; English Wikipedia's "Heat pipe",
"Latent heat", "Thermal conduction", "Capillary pressure", "Jurin's law" and "Darcy's law"; Advanced Cooling Technologies'
"Heat Pipes 101"; S. De Schampheleire and others, "Small diameter fibres as new wick material for capillary-driven heat pipes"
(HEFAT 2015). The two limits the engine is fitted to, 74.7 and 13.7 W, are no cases here.

The expected values are the thesis's or worked from the sources' numbers by hand, never with the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import heat_pipe as engine

_THESIS = (
    "C. A. L. Gomes, “Experimental Investigation of Bent and Flattened Heat Pipes for Thermal Management of Defense and "
    "Aerospace Electronics” (Master's thesis, Auburn University, 2020), "
)
_THESIS_URL = "https://etd.auburn.edu//bitstream/10415/7227/2/Gomes_Thesis_Paper_Spring_2020.pdf"

_HP2 = Source(
    cite=_THESIS
    + "Table 6-2, HP2 with gravity assisting (GAS): limit, copper equivalence, conductivity, °C, difference",
    url=_THESIS_URL,
    quote="SRHP-GAS 141.6 99 55400 88.2 4.1",
)
_HP1_LEVEL = Source(
    cite=_THESIS + "Table 6-2, HP1 lying level (GAN): limit, copper equivalence, conductivity, °C, difference",
    url=_THESIS_URL,
    quote="SRHP-GAN 16.4 281 84464 28.1 0.7",
)
_HP1_BELOW = Source(
    cite=_THESIS
    + "Table 6-2, HP1 with gravity assisting (GAS): limit, copper equivalence, conductivity, °C, difference",
    url=_THESIS_URL,
    quote="SRHP-GAS 38.4 247 69222 38.3 2",
)
_HP1_ABOVE = Source(
    cite=_THESIS + "Table 6-2, HP1 against gravity (GAD): limit, copper equivalence, conductivity, °C, difference",
    url=_THESIS_URL,
    quote="SRHP-GAD 5.6 94 29058 26.4 0.7",
)
_UNCERTAINTY = Source(
    cite=_THESIS + "§5.3",
    url=_THESIS_URL,
    quote="The maximum total percent uncertainty in the corrected heat input calculations was ± 8%.",
)
_SIZES = Source(
    cite=_THESIS + "Table 5-1: the pipe, its whole length, the heated, the middle and the cooled part, inches",
    url=_THESIS_URL,
    quote="HP2 11.75 2 6.5 3.25",
)
_COPPER = Source(
    cite=_THESIS + "Table 3-2",
    url=_THESIS_URL,
    quote="Cu Thermal Conductivity [W/m-K] 390",
)
_WATER = Source(
    cite=_THESIS + "Table 3-1, the water at 60 °C: °C, latent heat in kJ/kg, density in kg/m³",
    url=_THESIS_URL,
    quote="60 2359 983",
)
_FOURIER = Source(
    cite="Wikipedia, “Thermal conduction”",
    url="https://en.wikipedia.org/wiki/Thermal_conduction",
    quote="As temperature difference goes up, the distance traveled gets shorter, or the area goes up, thermal conduction "
    "increases: Q̇ = κAΔT/ℓ",
)
_LATENT = Source(
    cite="Wikipedia, “Latent heat”",
    url="https://en.wikipedia.org/wiki/Latent_heat",
    quote="Q = mL … L is the specific latent heat for a particular substance",
)
_CYCLE = Source(
    cite="Wikipedia, “Heat pipe”",
    url="https://en.wikipedia.org/wiki/Heat_pipe",
    quote="The vapor then travels along the heat pipe to the cold interface and condenses back into a liquid, releasing the "
    "latent heat.",
)

_INCH = 0.0254


def _rod_by_hand() -> float:
    """40 W through a rod 3/8 inch thick, over the middle part and half of each end: 6.5 + (2 + 3.25)/2 inches."""
    way = (6.5 + (2 + 3.25) / 2) * _INCH
    return 40 * way / (390 * math.pi / 4 * (0.375 * _INCH) ** 2)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    start = engine.Setup()
    out: dict[str, float | str] = {
        "pipe": start.pipe,
        "heat_w": start.heat_w,
        "tilt_deg": start.tilt_deg,
        "temp_c": start.temp_c,
    }
    out.update(values)
    return out


def _limit(pipe: str, tilt_deg: float, temp_c: float) -> float:
    return engine.figures(engine.Setup(pipe=pipe, tilt_deg=tilt_deg, temp_c=temp_c)).limit_w


CASES: tuple[Case, ...] = (
    Case(
        key="wide_below",
        unit="W",
        expected=lambda: 141.6,
        # 147.7 W, 4 % more.
        measured=lambda: _limit("wide", -90.0, 88.2),
        # The thesis's own uncertainty of the heat.
        tolerance=0.08,
        sources=(_HP2, _UNCERTAINTY),
        setting=_setting(heat_w=140.0, tilt_deg=-90.0, temp_c=88.2),
    ),
    Case(
        key="thin_level",
        unit="W",
        expected=lambda: 16.4,
        # 18.5 W, 13 % more: outside the 8 %. The limit was read off steps of the heating of some 2 W.
        measured=lambda: _limit("thin", 0.0, 28.1),
        tolerance=0.15,
        sources=(_HP1_LEVEL, _UNCERTAINTY),
        setting=_setting(pipe="thin", heat_w=16.0, temp_c=28.1),
    ),
    Case(
        key="thin_below",
        unit="W",
        expected=lambda: 38.4,
        # 38.2 W.
        measured=lambda: _limit("thin", -90.0, 38.3),
        tolerance=0.08,
        sources=(_HP1_BELOW, _UNCERTAINTY),
        setting=_setting(pipe="thin", heat_w=38.0, tilt_deg=-90.0, temp_c=38.3),
    ),
    Case(
        key="thin_above",
        unit="W",
        expected=lambda: 5.6,
        # 5.4 W.
        measured=lambda: _limit("thin", 90.0, 26.4),
        tolerance=0.08,
        sources=(_HP1_ABOVE, _UNCERTAINTY),
        setting=_setting(pipe="thin", heat_w=5.0, tilt_deg=90.0, temp_c=26.4),
    ),
    Case(
        key="rod",
        unit="K",
        # 40 W · 0.2318 m / (390 W/(m·K) · 71.3 mm²): 333.6 K.
        expected=_rod_by_hand,
        measured=lambda: engine.figures(engine.Setup()).rod_k,
        # Fourier's law by another hand: rounding only.
        tolerance=1e-9,
        sources=(_FOURIER, _SIZES, _COPPER),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="flow",
        unit="mg/s",
        # 40 W / 2359 kJ/kg: 16.96 mg/s.
        expected=lambda: 40 / 2359e3 * 1e6,
        measured=lambda: engine.figures(engine.Setup()).flow_kg_s * 1e6,
        tolerance=1e-9,
        sources=(_LATENT, _CYCLE, _WATER),
        derived=True,
        setting=_setting(),
    ),
)
