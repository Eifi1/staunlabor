"""The siphon, checked: the frictionless speed against Wikipedia's ``√(2·g·h_C)``;
the flow through Hughes and Gurung's 12 mm hose against what their meter read;
the highest crest at 99.8 kPa against Boatwright, Hughes and Barry's 9.94 m; the
two borders of Hughes and Gurung's hose in the hypobaric chamber, the height at
which the water starts to boil at its crest and the one at which its column
parts; and the smooth flow in a high, slow siphon against Poiseuille's law
(derived from the friction factor 64/Re).

The task's Boatwright et al. 2015 holds and is open. Hughes and Gurung 2014 was
added: theirs is the experiment this page's altitude slider repeats. They do not
give the hose's length, so the model reckons it from the heights; that is an
assumption behind the flow and the first border, and the flow is allowed 10 %.
What the page's model does not meet is their flow with the waterfall in the
hose, 4.11 l/min at 40 000 ft against 3.32 here; the docs and the page say so.

The borders are found by bisection on the engine's own regimes, not from its formula.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import siphon_flow as engine

_WIKI = "https://en.wikipedia.org/wiki/Siphon"
_CHAMBER_CITE = (
    "S. Hughes, S. Gurung, “Exploring the boundary between a siphon and barometer in a hypobaric chamber”, "
    "Scientific Reports 4, 4741 (2014)"
)
_CHAMBER_URL = "https://doi.org/10.1038/srep04741"

_SPEED = Source(
    cite="Wikipedia, “Siphon”, §Velocity",
    url=_WIKI,
    quote="The velocity of the siphon is thus driven solely by the height difference between the surface of the upper "
    "reservoir and the drain point. The height of the intermediate high point, hB, does not affect the velocity of "
    "the siphon.",
)
_SETUP = Source(
    cite=f"{_CHAMBER_CITE}, Methods",
    url=_CHAMBER_URL,
    quote="Prior to closing the chamber, the siphon height, the vertical distance between the water level in the upper "
    "reservoir and top of the siphon, was measured as 152 ± 1 cm. The vertical height between the upper and lower "
    "reservoirs was 40 cm ± 1 cm.",
)
_BORE = Source(
    cite=f"{_CHAMBER_CITE}, Methods",
    url=_CHAMBER_URL,
    quote="The siphon was constructed from 12 mm internal diameter (ID) PVC tubing obtained from an irrigation company.",
)
_FLOW = Source(
    cite=f"{_CHAMBER_CITE}, Results",
    url=_CHAMBER_URL,
    quote="The flow at the beginning of the main experimental ‘flight' at sea level was 5.6 ± 0.05 l min−1",
)
_FALLS = Source(
    cite=f"{_CHAMBER_CITE}, Results",
    url=_CHAMBER_URL,
    quote="a waterfall appeared just beyond the apex, as seen in one of the supplementary video clips. The effect was "
    "just noticeable at 39 000 feet and was at a maximum at 40 000 feet.",
)
_SPLIT = Source(
    cite=f"{_CHAMBER_CITE}, Results",
    url=_CHAMBER_URL,
    quote="Between 40 000 and 41 000 feet (17.87 kPa, 0.17 atm) the waterfall stopped and the siphon split into two "
    "columns",
)
_HEIGHT = Source(
    cite="A. Boatwright, S. Hughes, J. Barry, “The height limit of a siphon”, Scientific Reports 5, 16790 (2015)",
    url="https://doi.org/10.1038/srep16790",
    quote="The siphon in the experiment described in this paper was clearly operating above the barometric limit, "
    "which, at the given barometric pressure was 10.18 ± 0.01 m for the atmospheric model and 9.94 ± 0.01 m for the "
    "cohesion model (ignoring the negligible velocity term).",
)
_PRESSURE = Source(
    cite="A. Boatwright, S. Hughes, J. Barry, “The height limit of a siphon”, Scientific Reports 5, 16790 (2015)",
    url="https://doi.org/10.1038/srep16790",
    quote="The barometric pressure during the experiment was 99.8 ± 0.1 kPa.",
)
_SMOOTH = Source(
    cite="Wikipedia, “Darcy–Weisbach equation”, §Pressure-loss equation",
    url="https://en.wikipedia.org/wiki/Darcy%E2%80%93Weisbach_equation",
    quote="Note that this laminar form of Darcy–Weisbach is equivalent to the Hagen–Poiseuille equation, which is "
    "analytically derived from the Navier–Stokes equations.",
)

_FOOT = 0.3048
_G = 9.80665
#: Hughes and Gurung's crest and difference in height.
_CREST = 1.52
_FALL = 0.40


def _first(low: float, high: float, wanted: Callable[[float], bool]) -> float:
    """The least value from which ``wanted`` holds, by bisection."""
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (low, middle) if wanted(middle) else (middle, high)
    return high


def _altitude_of(regimes: tuple[str, ...]) -> float:
    """How high the paper's hose must go before the engine puts it in one of ``regimes``."""
    return _first(0.0, 12_500.0, lambda up: engine.figures(engine.Hose(_CREST, _FALL, up), 0.0).regime in regimes)


def _height_at(pressure_pa: float) -> float:
    """Where the page's air has this pressure."""
    return _first(0.0, 11_000.0, lambda up: engine.air_pa(up) <= pressure_pa)


def _setting(crest_m: float, fall_m: float, altitude_m: float = 0.0) -> dict[str, float | str]:
    return {"crest_m": crest_m, "fall_m": fall_m, "altitude_m": altitude_m}


CASES: tuple[Case, ...] = (
    Case(
        key="free",
        unit="m/s",
        # √(2 · 9.80665 · 0.4) = 2.801 m/s
        expected=lambda: math.sqrt(2 * _G * _FALL),
        measured=lambda: engine.figures(engine.Hose(0.5, _FALL), 0.0).ideal_m_s,
        tolerance=1e-9,
        sources=(_SPEED,),
        setting=_setting(0.5, _FALL),
    ),
    Case(
        key="metered",
        unit="l/min",
        expected=lambda: 5.6,
        measured=lambda: engine.figures(engine.Hose(_CREST, _FALL), 0.0).flow_l_min,
        # The hose's length is reckoned from the heights, its taps and the flow meter are left out: 6 % more.
        tolerance=0.1,
        sources=(_FLOW, _SETUP, _BORE),
        setting=_setting(_CREST, _FALL),
    ),
    Case(
        key="highest",
        unit="m",
        expected=lambda: 9.94,
        measured=lambda: engine.limit_m(_height_at(99_800.0)),
        # The page's water is at 25 °C; their two figures differ by the vapour's pressure at 20 °C: 0.6 % lower.
        tolerance=0.02,
        sources=(_HEIGHT, _PRESSURE),
        setting=_setting(9.8, _FALL, _height_at(99_800.0)),
    ),
    Case(
        key="waterfall",
        unit="m",
        # 39 000 ft · 0.3048 = 11 887 m
        expected=lambda: 39_000 * _FOOT,
        measured=lambda: _altitude_of((engine.BOILS, engine.PARTS)),
        # The paper went up in steps of 1000 feet, 2.6 %.
        tolerance=0.026,
        sources=(_FALLS, _SETUP),
        setting=_setting(_CREST, _FALL, 39_000 * _FOOT),
    ),
    Case(
        key="parts",
        unit="m",
        # The middle of 40 000 and 41 000 ft: 40 500 ft · 0.3048 = 12 344 m
        expected=lambda: 40_500 * _FOOT,
        measured=lambda: _altitude_of((engine.PARTS,)),
        # Half the paper's step to either side: 500 of 40 500 ft.
        tolerance=0.0124,
        sources=(_SPLIT, _SETUP),
        setting=_setting(_CREST, _FALL, 41_000 * _FOOT),
    ),
    Case(
        key="smooth",
        unit="m/s",
        # ρ·g·h·D²/(32·η·L) = 997.05 · 9.80665 · 0.03 · 0.012² / (32 · 0.0008937 · 18.23) = 0.0810 m/s
        expected=lambda: 997.0479 * _G * 0.03 * 0.012**2 / (32 * 0.8937e-3 * (9.0 + 0.2 + 9.0 + 0.03)),
        measured=lambda: engine.figures(engine.Hose(9.0, 0.03), 0.0).speed_m_s,
        # Poiseuille's law leaves out what sets the water moving, v²/2g: 1.1 % of the head here.
        tolerance=0.02,
        sources=(_SMOOTH,),
        derived=True,
        setting=_setting(9.0, 0.03),
    ),
)
