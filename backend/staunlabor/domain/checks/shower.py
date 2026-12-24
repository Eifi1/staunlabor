"""The shower, checked: how long the water is under way in ten metres of copper
pipe; the two limits of ``k·τ``, 1/e and π/2, both found by letting the tap run;
the four delays of a swing at the second; the half as far beyond at ``k·τ = 1``;
and the hand that remembers, whose water is the undelayed one's, a delay later.

The limits are searched for in the engine's own time loop, not in the formula the
page's figures use. The one for creeping reads a little high, because just above
1/e the first swing is smaller than a computer's rounding. The expected values are
the sources' numbers or their formulas worked by hand.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import asdict
from itertools import pairwise

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import delayed_control as engine

_PEET_URL = "https://arxiv.org/abs/math/0607144"
_PLUS_URL = "https://plus.maths.org/shower-equation"
_OHIRA_URL = "https://arxiv.org/abs/2201.12058"

_PIPE = Source(
    cite="M. M. Peet, “Stability and Control of Functional Differential Equations”, dissertation, Stanford, §2.1",
    url=_PEET_URL,
    quote="We assume that the delay, τ, is constant and can be calculated as τ = L/v; where L is the linear distance "
    "from the tap to the head and v is the rate of the water flowing in the pipe.",
)
_COPPER = Source(
    cite="Sikla, “Rohre (Abmessungen und Gewichte)”, Kupferrohr DIN EN 1057",
    url="https://www.sikla.de/fast/600/17%20Rohre%20(Abmessungen%20und%20Gewichte).pdf",
    quote="Außen-Ø [mm] 15,0 – Wanddicke e [mm] 1,0 – Rohrgewicht [kg/m] 0,39 – Wasserinhalt [l/m] 0,13",
)
_SMOOTH = Source(
    cite="C. Budd, “The shower equation: Dealing with delay”, Plus Magazine, 27 May 2021",
    url=_PLUS_URL,
    quote="In fact, it turns out that it has solutions only if kd < 1/e ≈ 0.3679..., where e is the base of the "
    "natural logarithm. … When kd < 1/e this happens without any oscillation",
)
_LIMIT = Source(
    cite="C. Budd, “The shower equation: Dealing with delay”, Plus Magazine, 27 May 2021",
    url=_PLUS_URL,
    quote="In terms of our delay parameter d and our proportionality constant k, the transition between these two "
    "situations happens when the product kd is equal to π/2.",
)
_PERIOD = Source(
    cite="K. Ohira and T. Ohira, “Delayed Dynamics with Transient Resonating Oscillations” (2023), eq. (9)",
    url=_OHIRA_URL,
    quote="At this point, X(t) has a stationary sinusoidal solution with constant amplitude with the angular "
    "frequency ωc = |b|. Equivalently, the critical period of the oscillation is Tc = 2π/ωc = 4τc.",
)
_STEPS = Source(
    cite="Wikipedia, “Delay differential equation”, §Example (method of steps)",
    url="https://en.wikipedia.org/wiki/Delay_differential_equation",
    quote="i.e., x(t) = (aτ + 1) + a(t − τ)(½a(t − τ) + 1).",
)
_SMITH = Source(
    cite="Wikipedia, “Smith predictor”",
    url="https://en.wikipedia.org/wiki/Smith_predictor",
    quote="Next, our objective is to design a controller C̄(z) for the plant G(z)z⁻ᵏ so that the closed loop transfer "
    "function H̄(z) equals H(z)z⁻ᵏ.",
)

_TAU = engine.delay_s(engine.Shower())
#: 28 °C are missing at the start.
_MISSING = engine.WANTED_C - engine.COLD_C


def _hand(product: float, hand: str = "reacts") -> engine.Shower:
    """The page's pipe, and a hand as eager as ``k·τ`` says."""
    return engine.Shower(hand=hand, eager=product / _TAU)


def _border(holds: Callable[[float], bool], low: float, high: float) -> float:
    """The largest ``k·τ`` between two for which something holds."""
    for _ in range(18):
        mid = (low + high) / 2
        low, high = (mid, high) if holds(mid) else (low, mid)
    return low


def _never_passes(product: float) -> bool:
    return max(engine.felt_c(_hand(product), 60 * _TAU)) <= engine.WANTED_C


def _near(product: float) -> list[float]:
    """The last three minutes of five, from water one degree too cold: the tap stays off its stops."""
    return engine.later(_hand(product), [engine.WANTED_C - 1], 6000)


def _calms_down(product: float) -> bool:
    off = [abs(c - engine.WANTED_C) for c in _near(product)]
    half = len(off) // 2
    return max(off[half:]) < max(off[:half])


def _period() -> float:
    """Between the first and the last time the tap passes the wish on its way up, at ``k·τ = π/2``, in delays."""
    off = [c - engine.WANTED_C for c in _near(math.pi / 2)]
    ups = [n - a / (b - a) for n, (a, b) in enumerate(pairwise(off)) if a < 0 <= b]
    return (ups[-1] - ups[0]) / (len(ups) - 1) * engine.STEP_S / _TAU


def _remembering() -> float:
    """The water at the head a delay and ``1/k`` after the start."""
    s = engine.Shower(hand="remembers")
    felt = engine.felt_c(s, 30.0)
    at = (_TAU + 1 / s.eager) / engine.STEP_S
    low = int(at)
    return felt[low] + (at - low) * (felt[low + 1] - felt[low])


def _setting(s: engine.Shower) -> dict[str, float | str]:
    return dict(asdict(s))


CASES: tuple[Case, ...] = (
    Case(
        key="under_way",
        unit="s",
        # 0.13 l/m · 10 m = 1.3 l; at 10 l a minute 1.3 l take 7.8 s.
        expected=lambda: 0.13 * 10 / (10 / 60),
        measured=lambda: engine.delay_s(engine.Shower()),
        # The table has two figures; 13 mm across are 0.1327 l/m, 2.1 % more.
        tolerance=0.03,
        sources=(_PIPE, _COPPER),
        setting=_setting(engine.Shower()),
    ),
    Case(
        key="creeps",
        unit="",
        expected=lambda: 1 / math.e,
        measured=lambda: _border(_never_passes, 0.1, 1.0),
        # Just above 1/e the first swing is below a computer's rounding: found 0.4 % high.
        tolerance=0.01,
        sources=(_SMOOTH,),
        setting=_setting(engine.Shower(eager=0.046)),
    ),
    Case(
        key="grows",
        unit="",
        expected=lambda: math.pi / 2,
        measured=lambda: _border(_calms_down, 1.0, 2.0),
        # The time loop's steps of 0.05 s.
        tolerance=1e-3,
        sources=(_LIMIT,),
        setting=_setting(engine.Shower(eager=0.197)),
    ),
    Case(
        key="period",
        unit="",
        expected=lambda: 4.0,
        measured=_period,
        tolerance=1e-3,
        sources=(_PERIOD,),
        setting=_setting(engine.Shower(eager=0.197)),
    ),
    Case(
        key="half",
        unit="°C",
        # a·τ = −1 and t = 2τ: 0 − (−½ + 1) = −½ of the 28 °C missing, on the other side: 38 + 14 = 52 °C.
        expected=lambda: engine.WANTED_C + _MISSING / 2,
        measured=lambda: engine.figures(_hand(1.0)).hottest_c or 0.0,
        tolerance=1e-4,
        sources=(_STEPS,),
        setting=_setting(_hand(1.0)),
    ),
    Case(
        key="remembers",
        unit="°C",
        # Without a delay 28 °C · e⁻¹ are missing after 1/k = 8.3 s; with it as many, 8.0 s later: 27.70 °C.
        expected=lambda: engine.WANTED_C - _MISSING / math.e,
        measured=_remembering,
        tolerance=1e-4,
        sources=(_SMITH,),
        setting=_setting(engine.Shower(hand="remembers")),
    ),
)
