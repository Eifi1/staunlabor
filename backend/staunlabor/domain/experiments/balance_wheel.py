"""The balance wheel of a mechanical watch: a wheel and a hair-thin spiral spring that swing to and fro, what a heavy spot on
the wheel's rim does to the rate, and what warmth does to the spring.

**The swing** (:func:`figures`). A balance of moment of inertia ``I`` on a spring of stiffness ``κ`` swings with
``T = 2π·√(I/κ)`` (Wikipedia, "Balance wheel"), whichever way the watch lies and however far the wheel swings. The wheel is a
Rolex 3135's, 15 mg·cm² at 4 Hz (SJX Watches, "Quantifying Performance and Trade-Offs in Movement Design", 2020). For another
beat the wheel stays and the spring is another: ``κ = I·(2πf)²``.

**The heavy spot**. A wheel out of balance by ``b``, mass times distance from the axis, feels its weight as soon as the axis
no longer stands upright. For a swing ``θ = A·sin ωt`` the part of ``b·g·sin(θ − turn)`` that swings along with the spring's
torque is ``2·J₁(A)·cos(turn)``, so the rate changes by ``b·g·cos(turn)/(I·ω²)·J₁(A)/A``, 86 400 s of it a day. That is the
formula of a Rolex patent (US 10 120 341 B2, 2018), which gives ``b`` from measured rates, solved for the rate. ``J₁`` is
naught at 219.5°: there the heavy spot does nothing; above it the sign is the other one. The patent's example is out of
balance by 5.4 µg·cm, the page's start.

**The warmth**. ``ΔT/T = ½·(ΔI/I + ΔL/L − ΔE/E − ΔS/S)`` (patent US 7 682 068 B2): the wheel's inertia grows with twice its
expansion, the spring's length with once, its cross section's second moment with four times. For the old pair of a steel spring
and a brass wheel the steel's elasticity falls by 200 millionths a degree (patent US 3 041 163), brass expands by 17 (US 7 682 068), carbon steel by
10.8 (Wikipedia, "Thermal expansion"). Berthoud measured a third more in 1773. The alloy is no formula but a parabola through the three
rates of a clock with a compensated spring in US 3 041 163, at 4, 20 and 36 °C. Both are set right at 20 °C.

**What it leaves out**: the escapement, which pushes the wheel at every beat; the spring's own centre of gravity and its two
fastenings, which make a real spring's beat depend a little on the swing; friction, which makes the swing smaller in upright
positions; the wrist's jerks. The first-order formula is within a hundredth of the full motion's rate at the page's start
(``tests/unit/test_experiment_watchbalance.py`` integrates it).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The wheel's moment of inertia, kg·m²: 15 mg·cm².
INERTIA = 1.5e-9
G = 9.80665
DAY_S = 86_400.0
MONTH_DAYS = 30
#: The swing at which a heavy spot does nothing, °: J₁'s first zero, 3.8317 rad.
STILL_DEG = math.degrees(3.8317059702075125)

#: The steel spring's elasticity and expansion and the brass wheel's expansion, for each °C.
STEEL_ELASTIC = -200e-6
STEEL_EXPANSION = 10.8e-6
BRASS_EXPANSION = 17e-6
#: The temperature both pairs are set right at, and the alloy's parabola, s a day for each °C and for its square: 11 s less at
#: 4 °C and 7 s less at 36 °C than at 20 °C.
RIGHT_C = 20.0
ALLOY_LINE = 4 / 32
ALLOY_BEND = -9 / 256

BEATS = (18_000, 21_600, 28_800, 36_000)
AMPLITUDE_DEG = (100.0, 340.0)
IMBALANCE_UG_CM = (0.0, 20.0)
TURN_DEG = (0.0, 360.0)
TEMPERATURE_C = (4.0, 36.0)
SPRINGS = ("alloy", "steel")
POSTURES = ("upright", "flat")
#: The points of J₁'s integral.
POINTS = 48


@dataclass(frozen=True)
class Watch:
    #: How far the wheel swings to each side, °.
    amplitude_deg: float = 270.0
    #: The heavy spot on the rim: its mass times its distance from the axis.
    imbalance_ug_cm: float = 5.4
    #: How far the watch is turned: at 0 the heavy spot of the resting wheel is at the bottom.
    turn_deg: float = 0.0
    #: The wheel's axis level (``upright``) or pointing to the sky (``flat``).
    posture: str = "upright"
    #: Beats an hour, two for each swing to and fro.
    beats_h: int = 28_800
    temperature_c: float = 20.0
    spring: str = "alloy"

    def __post_init__(self) -> None:
        bounds = (
            (self.amplitude_deg, AMPLITUDE_DEG, "the wheel swings 100 to 340 degrees to each side"),
            (self.imbalance_ug_cm, IMBALANCE_UG_CM, "the wheel is out of balance by 0 to 20 µg·cm"),
            (self.turn_deg, TURN_DEG, "the watch is turned by 0 to 360 degrees"),
            (self.temperature_c, TEMPERATURE_C, "the watch is 4 to 36 °C warm"),
        )
        for value, (low, high), says in bounds:
            if not low <= value <= high:
                raise ValueError(says)
        if self.posture not in POSTURES:
            raise ValueError("the watch is upright or flat")
        if self.beats_h not in BEATS:
            raise ValueError("the watch beats 18 000, 21 600, 28 800 or 36 000 times an hour")
        if self.spring not in SPRINGS:
            raise ValueError("the spring is of alloy or of steel")


@dataclass(frozen=True)
class BalanceFigures:
    #: Swings to and fro a second.
    hz: float
    #: The spring's stiffness, nN·m for each radian.
    stiffness_nnm: float
    #: The heavy spot's greatest torque over the spring's for one radian.
    share: float
    #: The swing at which a heavy spot does nothing, °.
    still_deg: float
    #: What the heavy spot makes of the rate, s a day, more is fast; and with the watch turned upside down.
    spot_s: float
    over_s: float
    #: What the temperature makes of it.
    warmth_s: float
    #: Both together, for a day and for 30 days.
    rate_s: float
    month_s: float


def _bessel_j1(x: float) -> float:
    """``J₁(x) = (1/π)·∫₀^π cos(τ − x·sin τ) dτ``, the midpoint rule."""
    total = 0.0
    for j in range(POINTS):
        tau = math.pi * (j + 0.5) / POINTS
        total += math.cos(tau - x * math.sin(tau))
    return total / POINTS


def _warmth_s(spring: str, warmer: float) -> float:
    if spring == "alloy":
        return ALLOY_LINE * warmer + ALLOY_BEND * warmer**2
    # Longer by ΔT/T is slow: ½·(2·brass + steel − elasticity − 4·steel) of a day.
    longer = (2 * BRASS_EXPANSION - 3 * STEEL_EXPANSION - STEEL_ELASTIC) / 2
    return -DAY_S * longer * warmer


def figures(watch: Watch) -> BalanceFigures:
    """The page's numbers."""
    hz = watch.beats_h / 7200
    stiffness = INERTIA * (2 * math.pi * hz) ** 2
    # 1 µg·cm is 10⁻¹¹ kg·m.
    share = watch.imbalance_ug_cm * 1e-11 * G / stiffness
    swing = math.radians(watch.amplitude_deg)
    lean = math.cos(math.radians(watch.turn_deg)) if watch.posture == "upright" else 0.0
    spot_s = DAY_S * share * lean * _bessel_j1(swing) / swing
    warmth_s = _warmth_s(watch.spring, watch.temperature_c - RIGHT_C)
    rate_s = spot_s + warmth_s
    return BalanceFigures(
        hz=hz,
        stiffness_nnm=stiffness * 1e9,
        share=share,
        still_deg=STILL_DEG,
        spot_s=spot_s,
        over_s=0 - spot_s,
        warmth_s=warmth_s,
        rate_s=rate_s,
        month_s=MONTH_DAYS * rate_s,
    )


def wheel_deg(watch: Watch, t: float) -> float:
    """Where the wheel is ``t`` seconds after it passed the middle: ``A·sin(2πft)``."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("time is counted from the middle of a swing")
    return watch.amplitude_deg * math.sin(2 * math.pi * watch.beats_h / 7200 * t)
