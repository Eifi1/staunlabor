"""The propeller as a disc, checked: the least power at rest, under way and for two sizes against the worked examples of Leishman's textbook,
the useful share in water against the formula of MIT's lecture notes, and four times the disc for half the power, derived.

What is measured is the engine's :func:`figures`, the numbers the page shows; the page's exhibit says how much more a real propeller needs.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import propeller_disc as engine

_BOOK = "J. G. Leishman, Introduction to Aerospace Flight Vehicles, Worked Examples: Performance of Propulsion Systems"
_BOOK_URL = "https://eaglepubs.erau.edu/introductiontoaerospaceflightvehicles/chapter/worked-examples-performance-of-propulsion-systems/"
_MIT = "MIT, Thermodynamics and Propulsion (16.Unified), 11.7.3 Actuator Disk Theory"
_MIT_URL = "https://web.mit.edu/16.unified/www/FALL/thermodynamics/notes/node86.html"

_STATIC = Source(
    cite=f"{_BOOK}, example 15",
    url=_BOOK_URL,
    quote="A propeller with diameter 0.60 m produces 80 N of static thrust in standard sea-level air. … The ideal induced power is "
    "P_i = T v_i = 859.7 W.",
)
_FLIGHT = Source(
    cite=f"{_BOOK}, example 14",
    url=_BOOK_URL,
    quote="A 2.0 m diameter propeller produces 1,800 N at an airspeed of 55 m/s in air of density 1.18 kg/m³. Assume ideal "
    "one-dimensional momentum theory. … The ideal shaft power is P = T(V∞ + v) = 106.39 kW, comprising useful power T V∞ = 99.0 kW and "
    "induced power loss T v = 7.39 kW.",
)
_TWO = Source(
    cite=f"{_BOOK}, example 17",
    url=_BOOK_URL,
    quote="Two propellers with diameters of 1.5 m and 2.2 m each produce 2,000 N at 45 m/s in air of density 1.10 kg/m³. Compare disk "
    "loading, induced velocity, ideal power, and ideal efficiency.",
)
_LIMITS = Source(
    cite=f"{_BOOK}, example 17, the solution",
    url=_BOOK_URL,
    quote="A larger diameter reduces induced losses, but blade drag, tip speed, structural weight, and ground clearance constrain the "
    "optimum.",
)
_DISC = Source(
    cite=_MIT,
    url=_MIT_URL,
    quote="Smear out the moving blades so they are one thin steady disk that has approximately the same effect on the flow as the moving "
    "blades (the ``actuator disk'').",
)
_LEAST = Source(
    cite=_MIT,
    url=_MIT_URL,
    quote="This is the ideal (minimum) power required to drive the propeller. In general, the actual power required would be about 15% "
    "greater than this.",
)
_SHARE = Source(
    cite=_MIT,
    url=_MIT_URL,
    quote="Lastly, the propulsive efficiency is η_propulsive = 2/(1 + (T/(A_disk u₀² ρ/2) + 1)^(1/2)).",
)
_TWICE = Source(
    cite="Wikipedia, 'Disk loading'",
    url="https://en.wikipedia.org/wiki/Disk_loading",
    quote="So the velocity of the slipstream far downstream of the disk is twice the velocity at the disk",
)

_AT_REST = engine.Propeller(0.6, 80.0)
_FLYING = engine.Propeller(2.0, 1800.0, 55.0, 1.18)
_SMALL = engine.Propeller(1.5, 2000.0, 45.0, 1.10)
_LARGE = engine.Propeller(2.2, 2000.0, 45.0, 1.10)
_BOAT = engine.Propeller(0.3, 1000.0, 4.0, 1025.0)
_FOURFOLD = engine.Propeller(4.0, 1000.0)


def _setting(propeller: engine.Propeller) -> dict[str, float | str]:
    """What "Set it up" sets: the whole propeller."""
    return {
        "diameter_m": propeller.diameter_m,
        "thrust_n": propeller.thrust_n,
        "speed_m_s": propeller.speed_m_s,
        "density": propeller.density,
    }


def _share_by_formula() -> float:
    """MIT's ``η = 2/(1 + √(T/(A·u₀²·ρ/2) + 1))`` for the boat's propeller, in per cent."""
    area = math.pi * 0.3**2 / 4
    return 100 * 2 / (1 + math.sqrt(1000.0 / (area * 4.0**2 * 1025.0 / 2) + 1))


CASES: tuple[Case, ...] = (
    Case(
        key="static",
        unit="W",
        # The printed answer.
        expected=lambda: 859.7,
        measured=lambda: engine.figures(_AT_REST).power_w,
        # Half of the last digit.
        tolerance=6e-5,
        sources=(_STATIC, _DISC),
        setting=_setting(_AT_REST),
    ),
    Case(
        key="flight",
        unit="kW",
        expected=lambda: 106.39,
        measured=lambda: engine.figures(_FLYING).power_w / 1000,
        tolerance=5e-5,
        sources=(_FLIGHT, _LEAST),
        setting=_setting(_FLYING),
    ),
    Case(
        key="small",
        unit="kW",
        expected=lambda: 108.896,
        measured=lambda: engine.figures(_SMALL).power_w / 1000,
        tolerance=5e-6,
        sources=(_TWO,),
        setting=_setting(_SMALL),
    ),
    Case(
        key="large",
        unit="kW",
        expected=lambda: 99.604,
        measured=lambda: engine.figures(_LARGE).power_w / 1000,
        tolerance=5e-6,
        sources=(_TWO, _LIMITS),
        setting=_setting(_LARGE),
    ),
    Case(
        key="boat",
        unit="%",
        expected=_share_by_formula,
        measured=lambda: engine.figures(_BOAT).useful_pct,
        tolerance=1e-9,
        sources=(_SHARE, _DISC),
        setting=_setting(_BOAT),
    ),
    Case(
        key="fourfold",
        unit="kW",
        # Half of what the page's 2 m cost: √(T³/(2ρA)) with A = π m².
        expected=lambda: math.sqrt(1000.0**3 / (2 * 1.225 * math.pi)) / 2 / 1000,
        measured=lambda: engine.figures(_FOURFOLD).power_w / 1000,
        tolerance=1e-9,
        sources=(_TWICE, _DISC),
        derived=True,
        setting=_setting(_FOURFOLD),
    ),
)
