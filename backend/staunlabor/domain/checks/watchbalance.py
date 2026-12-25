"""The balance wheel of a watch, checked: the spring for 15 mg·cm² at 4 Hz against Wikipedia's period, the heavy spot against
the formula of a Rolex patent and against the 220° the same patent names, a steel spring with a brass wheel against the
formula of another patent and against what Berthoud measured, and the alloy against the clock of a third.

The page draws the browser port (``simulate/watchbalance.ts``), held to this engine by ``simulate/cases``. The expected values
are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import balance_wheel as engine

_BALANCE = "https://en.wikipedia.org/wiki/Balance_wheel"
_ROLEX = "https://patents.google.com/patent/US10120341B2/en"

_PERIOD = Source(
    cite="Wikipedia, “Balance wheel”, §Period of oscillation (the formula written out)",
    url=_BALANCE,
    quote="A balance wheel's period of oscillation T in seconds, the time required for one complete cycle (two beats), is "
    "determined by the wheel's moment of inertia I in kilogram-meter² and the stiffness (spring constant) of its balance "
    "spring κ in newton-meters per radian: T = 2π·√(I/κ)",
)
_WHEEL = Source(
    cite="SJX Watches, “In-Depth: Quantifying Performance and Trade-Offs in Movement Design” (2020)",
    url="https://watchesbysjx.com/2020/01/quantifying-performance-movement-design.html",
    quote="Another example, the workhorse Rolex 3135: with a 15mg.cm2 balance, 320 deg amplitude, 4 Hz frequency and Q "
    "estimate of 300",
)
_IMBALANCE = Source(
    cite="Patent US 10,120,341 B2, “Method for determining an imbalance characteristic of an oscillator”, Rolex SA (2018), "
    "claim 9 (the formula written out)",
    url=_ROLEX,
    quote="bx = I·(2πf)²/(2·86400·g) · Σ_θ J₁(θ)/θ·(3H(θ) − 9H(θ)) / Σ_θ (J₁(θ)/θ)² … I: the inertia of the balance; J1: "
    "the Bessel function of the order 1; θ: the amplitude of the oscillation motion in [rad]",
)
_SPOT = Source(
    cite="Patent US 10,120,341 B2, description of figures 2 and 3",
    url=_ROLEX,
    quote="the method for determining the imbalance provides an imbalance with a value of b=5.4 μg·cm",
)
_CANCELLED = Source(
    cite="Patent US 10,120,341 B2, description",
    url=_ROLEX,
    quote="The effect of the imbalance is highly dependent on the amplitude of oscillation of the balance. It is even "
    "cancelled out completely for an amplitude close to 220°.",
)
_DRIFT = Source(
    cite="Patent US 7,682,068 B2, “Temperature-compensated balance wheel/hairspring oscillator”, CSEM (the formula written out)",
    url="https://patents.google.com/patent/US7682068B2/en",
    quote="ΔT/T = ½·{ΔJ_b/J_b + ΔL_s/L_s − ΔE_s/E_s − ΔI_s/I_s} … for brass the value of this coefficient is 17 ppm/° C.",
)
_CLOCK = "Patent US 3,041,163, “Temperature-compensated springs”, description of figure 1"
_CLOCK_URL = "https://patents.google.com/patent/US3041163A/en"
_STEEL = Source(
    cite=_CLOCK,
    url=_CLOCK_URL,
    quote="the thermoelastic coefficient of steel is about 200×10⁻⁶ per degree centigrade",
)
_CARBON = Source(
    cite="Wikipedia, “Thermal expansion”, table of coefficients (α in 10⁻⁶ K⁻¹)",
    url="https://en.wikipedia.org/wiki/Thermal_expansion",
    quote="Carbon steel | Metal alloy | 10.8",
)
_BERTHOUD = Source(
    cite="Wikipedia, “Balance wheel”, §Temperature error",
    url=_BALANCE,
    quote="Ferdinand Berthoud found in 1773 that an ordinary brass balance and steel hairspring, subjected to a 60 °F (33 °C) "
    "temperature increase, loses 393 seconds (6½ minutes) per day, of which 312 seconds is due to spring elasticity decrease.",
)
_RATES = Source(
    cite=_CLOCK,
    url=_CLOCK_URL,
    quote="At +4° C. this clock runs 7 seconds per day slow; at 20° C. it runs 4 seconds per day fast; and at 36° C. it runs "
    "3 seconds per day slow.",
)


def _figures(**change: float | str) -> engine.BalanceFigures:
    return engine.figures(engine.Watch(**change))  # type: ignore[arg-type]


def _still_deg() -> float:
    """Where the heavy spot's effect changes its sign, on the page's own figures."""
    low, high = 180.0, 270.0
    for _ in range(60):
        middle = (low + high) / 2
        if _figures(amplitude_deg=middle).spot_s > 0:
            low = middle
        else:
            high = middle
    return low


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's watch, and what the case changes."""
    page: dict[str, float | str] = {
        "amplitude_deg": 270.0,
        "imbalance_ug_cm": 5.4,
        "turn_deg": 0.0,
        "posture": "upright",
    }
    return {**page, "beats_h": 28_800, "temperature_c": 20.0, "spring": "alloy", **values}


CASES: tuple[Case, ...] = (
    Case(
        key="spring",
        unit="nN·m",
        # κ = 4π²·I·f²: 1.5e-9 kg·m² at 4 Hz.
        expected=lambda: 4 * math.pi**2 * 1.5e-9 * 4**2 * 1e9,
        measured=lambda: _figures().stiffness_nnm,
        tolerance=1e-9,
        sources=(_PERIOD, _WHEEL),
        setting=_setting(),
    ),
    Case(
        key="spot",
        unit="s",
        # One swing, two opposite positions: 86 400 · g · b/(I·(2πf)²) · J₁(π)/π, J₁(π) = 0.28461534.
        expected=lambda: 86_400 * 9.80665 * 5.4e-11 / (1.5e-9 * (8 * math.pi) ** 2) * 0.28461534 / math.pi,
        measured=lambda: _figures(amplitude_deg=180.0).spot_s,
        # J₁(π) is written with eight digits.
        tolerance=1e-7,
        sources=(_IMBALANCE, _SPOT, _WHEEL),
        setting=_setting(amplitude_deg=180.0),
    ),
    Case(
        key="still",
        unit="°",
        expected=lambda: 220.0,
        measured=_still_deg,
        # "close to 220°": J₁'s zero is at 219.54°.
        tolerance=0.005,
        sources=(_CANCELLED,),
        setting=_setting(amplitude_deg=220.0),
    ),
    Case(
        key="steel",
        unit="s",
        # ½·(2·17 + 10.8 + 200 − 4·10.8) = 100.8 millionths of a day.
        expected=lambda: -86_400 * (2 * 17 + 10.8 + 200 - 4 * 10.8) / 2 * 1e-6,
        measured=lambda: _figures(spring="steel", temperature_c=21.0).warmth_s,
        tolerance=1e-9,
        sources=(_DRIFT, _STEEL, _CARBON),
        derived=True,
        setting=_setting(spring="steel", temperature_c=21.0, imbalance_ug_cm=0.0),
    ),
    Case(
        key="berthoud",
        unit="s",
        # 393 s over 60 °F, 33.3 °C.
        expected=lambda: -393 / (60 / 1.8),
        measured=lambda: _figures(spring="steel", temperature_c=21.0).warmth_s,
        # A measurement of 1773 on a watch whose steel and brass nobody knows.
        tolerance=0.3,
        sources=(_BERTHOUD,),
        setting=_setting(spring="steel", temperature_c=21.0, imbalance_ug_cm=0.0),
    ),
    Case(
        key="alloy",
        unit="s",
        # 3 s slow at 36 °C, 4 s fast at 20 °C.
        expected=lambda: -3.0 - 4.0,
        measured=lambda: _figures(temperature_c=36.0).warmth_s,
        tolerance=1e-9,
        sources=(_RATES,),
        setting=_setting(temperature_c=36.0, imbalance_ug_cm=0.0),
    ),
)
