"""Three knobs hold the speed, checked against the car of Åström and Murray's "Feedback Systems": the throttle on the level, what full
throttle gives, the throttle on a hill by its balance of forces, and the moment at which, on the steep hill, the lost speed is made
good, read there from a figure. Derived: what a controller without the integral part leaves over, by that balance taken at the lower
speed, and the integral gain at which the speed begins to swing, by the condition of Routh and Hurwitz.

Read on 2026-12-26: "Feedback Systems", 2nd edition, electronic edition v3.1.5; the English Wikipedia's "Routh–Hurwitz stability
criterion" and "PID controller".
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pid_control as engine

_BOOK = "K. J. Åström and R. M. Murray, 'Feedback Systems', 2nd edition (v3.1.5, 2020)"
_BOOK_URL = "https://www.cds.caltech.edu/~murray/books/AM08/pdf/fbs-public_24Jul2020.pdf"

_LINEAR = Source(
    cite=f"{_BOOK}, Example 6.11",
    url=_BOOK_URL,
    quote="For a car in fourth gear with v_e = 20 m/s, θ_e = 0, and the numerical values for the car from Section 4.1, the equilibrium "
    "value for the throttle is u_e = 0.1687 and the parameters are a = 0.01, b = 1.32, and b_g = 9.8.",
)
_FORCES = Source(
    cite=f"{_BOOK}, §4.1, equation (4.3)",
    url=_BOOK_URL,
    quote="Summarizing, we find that the car’s speed can be modeled by m dv/dt = α_n u T(α_n v) − mgC_r sgn(v) − ½ρC_d A|v|v − mg sin θ",
)
_WINDUP = Source(
    cite=f"{_BOOK}, Example 11.5",
    url=_BOOK_URL,
    quote="When encountering the slope at time t = 5, the velocity decreases and the throttle increases to generate more torque. … The "
    "error is large and the integral continues to build up until the error reaches zero at time 25, but the controller output is still "
    "larger than the saturation limit and the actuator remains saturated.",
)
_STEADY = Source(
    cite="Wikipedia, 'PID controller', section 'Steady-state error'",
    url="https://en.wikipedia.org/wiki/PID_controller",
    quote="Because a non-zero error is required to drive it, a proportional controller generally operates with a steady-state error.",
)
_ROUTH = Source(
    cite="Wikipedia, 'Routh–Hurwitz stability criterion', section 'Cubic case'",
    url="https://en.wikipedia.org/wiki/Routh%E2%80%93Hurwitz_stability_criterion",
    quote="the necessary and sufficient condition for all roots to have negative real part is that all coefficients must have the same "
    "sign, and in addition, a₂a₁ − a₃a₀ > 0.",
)

#: The book's gains for its hill, k_p = 0.5 and k_i = 0.1.
_K_P, _K_I = 0.5, 0.1


def _run(p: float, i: float, slope_deg: float, lag_s: float = 1.0) -> engine.Figures:
    return engine.drive(engine.Cruise(p, i, 0.0, slope_deg, lag_s)).figures


def _setting(p: float, i: float, slope_deg: float, lag_s: float = 1.0) -> dict[str, float | str]:
    return {"p": p, "i": i, "d": 0.0, "slope_deg": slope_deg, "lag_s": lag_s, "capped": 0}


def _pull(speed: float) -> float:
    """Full throttle's pull in fourth gear, N: 12·190·(1 − 0.4·(12v/420 − 1)²)."""
    return 12 * 190 * (1 - 0.4 * (12 * speed / 420 - 1) ** 2)


def _throttle(speed: float, slope_deg: float) -> float:
    weight = 1600 * 9.8
    against = weight * 0.01 + 0.5 * 1.3 * 0.32 * 2.4 * speed**2 + weight * math.sin(math.radians(slope_deg))
    return against / _pull(speed)


def _leftover() -> float:
    """k_p·e has to make good the throttle that the level's lacks: tried out from e = 0 until nothing changes."""
    short = 0.0
    for _ in range(200):
        short = (_throttle(20 - short, 4) - _throttle(20, 0)) / 0.2
    return 3.6 * short


def _edge() -> float:
    """From τλ³ + (1 + aτ)λ² + (a + b·k_p)λ + b·k_i with τ = 1 s, a from the slope of the forces at 20 m/s."""
    h = 1e-3
    held = _throttle(20, 4)
    drag = 0.5 * 1.3 * 0.32 * 2.4

    def spare(speed: float) -> float:
        return (held * _pull(speed) - drag * speed**2) / 1600

    a = -(spare(20 + h) - spare(20 - h)) / (2 * h)
    b = _pull(20) / 1600
    return (1 + a) * (a + b * _K_P) / b


CASES: tuple[Case, ...] = (
    Case(
        key="level",
        unit="%",
        expected=lambda: 16.87,
        measured=lambda: 100 * _run(0.2, 0.0, 4.0).level,
        # The book gives four places.
        tolerance=5e-4,
        sources=(_LINEAR,),
        setting=_setting(0.2, 0.0, 4.0),
    ),
    Case(
        key="gain",
        unit="m/s²",
        expected=lambda: 1.32,
        measured=lambda: _run(0.2, 0.0, 4.0).gain,
        # The book gives two places.
        tolerance=4e-3,
        sources=(_LINEAR,),
        setting=_setting(0.2, 0.0, 4.0),
    ),
    Case(
        key="hill",
        unit="%",
        # (156.8 + 199.7 + 1093.8)/2112.5 = 0.6865.
        expected=lambda: 100 * _throttle(20, 4),
        measured=lambda: 100 * _run(_K_P, _K_I, 4.0).need,
        tolerance=1e-9,
        sources=(_FORCES,),
        setting=_setting(_K_P, _K_I, 4.0),
    ),
    Case(
        key="windup",
        unit="s",
        # From t = 5 to 25 in the book, whose engine has no lag; here the shortest, 0.1 s.
        expected=lambda: 20.0,
        measured=lambda: _run(_K_P, _K_I, 6.0, 0.1).regain_s or math.nan,
        # The book's time is a round one, read from its figure.
        tolerance=0.06,
        sources=(_WINDUP,),
        setting=_setting(_K_P, _K_I, 6.0, 0.1),
    ),
    Case(
        key="leftover",
        unit="km/h",
        expected=_leftover,
        measured=lambda: -_run(0.2, 0.0, 4.0).end_kmh,
        tolerance=1e-6,
        sources=(_FORCES, _STEADY),
        derived=True,
        setting=_setting(0.2, 0.0, 4.0),
    ),
    Case(
        key="edge",
        unit="%/m",
        expected=lambda: 100 * _edge(),
        measured=lambda: 100 * _run(_K_P, 0.5, 4.0).edge_i,
        tolerance=1e-6,
        sources=(_ROUTH,),
        derived=True,
        setting=_setting(_K_P, 0.5, 4.0),
    ),
)
