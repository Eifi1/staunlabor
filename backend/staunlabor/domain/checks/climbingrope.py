"""Two falls into a climbing rope, checked: the stretch of MIT's run-of-the-mill fall, two falls of one factor and ten
times the depth, the fall of naught metres that pulls with twice the weight, the pull at a quarter of the fall factor,
the static rope in the standard's drop (derived) and four times the rope's braking time (derived).

No measurement of two falls of one factor and unlike depths was found: ``same`` holds the page to what is said of
climbing ropes, not to a drop test. ``quarter`` is a rule that leaves the weight out, so it holds only roughly.

There is no route: the page draws the browser port (``simulate/climbingrope.ts``), held to this engine by
``simulate/cases``; what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import climbing_fall as engine

_MIT = Source(
    cite="D. Custer, “Rope Behavior”, MIT OpenCourseWare ES.255 (2006), slides 11 and 12",
    url="https://ocw.mit.edu/courses/es-255-physics-of-rock-climbing-spring-2006/"
    "2ef66d72577e07d03a50a0a7865fab6d_MITES_255S06_rope_behav.pdf",
    quote="Mass of climber 80 Kg … Rope modulus M 24000 N; Rope length L 30 M; Free fall height H 2 M … "
    "Approximate GROMF results based on modeling the rope as a simple spring … Rope stretch ymax 3.2 m",
)
_SAME = Source(
    cite="J. M. Beverly and S. W. Attaway, “Hang ‘Em High: How Far Can You Trust Your Belay Device?”, p. 3",
    url="https://mra.org/wp-content/uploads/2016/05/Hang_Em_High_Final.pdf",
    quote="For a dynamic climbing rope, the peak force during a fall is a function of the ratio of length of rope in "
    "service to the height of the fall. Thus, a fall of 2 feet on 4 feet of rope has the same fall factor as a fall of "
    "20 feet on 40 feet of rope.",
)
_FACTOR = "https://en.wikipedia.org/wiki/Fall_factor"
_ZERO = Source(
    cite="Wikipedia, “Fall factor”, §Equation for the impact force and its interpretation",
    url=_FACTOR,
    quote="even when h=0, we have Fmax=2mg … This is because a factor-zero fall is the sudden weighting of a slack rope "
    "with weight mg.",
)
_ENERGY = Source(
    cite="Wikipedia, “Fall factor”, §Derivation of the equation",
    url=_FACTOR,
    quote="Conservation of energy at rope's maximum elongation xmax gives mgh = ½kxmax² − mgxmax; Fmax = kxmax.",
)
_TEST = Source(
    cite="Wikipedia, “Fall factor”, §Derivation of the equation",
    url=_FACTOR,
    quote="A fall height h0 of 2 × 2.3 m with an available rope length L0 = 2.6m leads to a fall factor f0 = h0/L0 = 1.77 "
    "and a fall velocity v0 = (2gh0)^(1/2) = 9.5 m/s at the end of falling the distance h0. The mass m0 used in the fall "
    "is 80 kg.",
)
_QUARTER = Source(
    cite="D. Coley and A. Kirkpatrick, multipitchclimbing.com, chapter 3, §10, "
    "“A simple mathematical model of a climbing rope”",
    url="https://people.bath.ac.uk/dac33/high/3physics.pdf",
    quote="the FF would need to be reduced by a factor of four in order to halve the force. This comes directly from the "
    "basic physics: the energy stored in a spring (which is what the rope is) is proportional to the square of the force.",
)
_STATIC = Source(
    cite="UIAA 110, “Static Ropes”, version 2.1 (2026), 5.3 and 6.6",
    url="https://www.theuiaa.org/documents/safety-standards/UIAA_110_StaticRopes_v2.pdf",
    quote="the maximum elongation shall not exceed 2,5 % at a load of 150 kg. … Elongation is measured with a 50 kg "
    "preload. … Increase the load to 150 kg, wait a minimum of 2 min. Then measure length.",
)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "left_rope_m": setup.left_rope_m,
        "left_fall_m": setup.left_fall_m,
        "right_rope_m": setup.right_rope_m,
        "right_fall_m": setup.right_fall_m,
        "mass_kg": setup.mass_kg,
        "stiffness_kn": setup.stiffness_kn,
    }


_FOOT = 0.3048
_GENERIC = engine.Setup(30.0, 2.0, 30.0, 2.0)
_FEET = engine.Setup(4 * _FOOT, 2 * _FOOT, 40 * _FOOT, 20 * _FOOT)
_NAUGHT = engine.Setup(5.0, 0.0, 20.0, 0.0)
_FOURTH = engine.Setup(5.0, 10.0, 20.0, 10.0)
_STATIC_TEST = engine.Setup(2.6, 4.6, 26.0, 46.0, 80.0, engine.STATIC_KN)
_PAGE = engine.Setup()


def _ratio(setup: engine.Setup) -> float:
    shown = engine.figures(setup)
    return shown.right.peak_kn / shown.left.peak_kn


def _static_kn() -> float:
    """The lowest point found by halving from the energy alone, the rope's stiffness from the standard's 2.5 % for the load
    beyond the preload."""
    weight = 80 * 9.80665
    spring = (150 - 50) * 9.80665 / 0.025 / 2.6
    low, high = 0.0, 2.6
    for _ in range(60):
        middle = (low + high) / 2
        if weight * (4.6 + middle) > spring * middle**2 / 2:
            low = middle
        else:
            high = middle
    return spring * low / 1000


def _braking(rope_m: float, fall_m: float) -> float:
    """The time from the straight rope to the lowest point, stepped through ``m·a = m·g − k·x`` (midpoint rule)."""
    pull, x, v, t, step = 24_000 / rope_m / 80, 0.0, math.sqrt(2 * 9.80665 * fall_m), 0.0, 1e-5
    while True:
        a = 9.80665 - pull * x
        half_x, half_v = x + v * step / 2, v + a * step / 2
        slower = v + (9.80665 - pull * half_x) * step
        if slower <= 0:
            return t + step * v / (v - slower)
        x, v, t = x + half_v * step, slower, t + step


CASES: tuple[Case, ...] = (
    Case(
        key="generic",
        unit="m",
        expected=lambda: 3.2,
        measured=lambda: engine.figures(_GENERIC).left.stretch_m,
        # MIT reckons with g = 10 m/s² and prints two places; the page has 3.19 m.
        tolerance=0.02,
        sources=(_MIT,),
        setting=_setting(_GENERIC),
    ),
    Case(
        key="same",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _ratio(_FEET),
        tolerance=1e-9,
        sources=(_SAME,),
        setting=_setting(_FEET),
    ),
    Case(
        key="zero",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: engine.figures(_NAUGHT).left.peak_kn * 1000 / (80 * 9.80665),
        tolerance=1e-9,
        sources=(_ZERO,),
        setting=_setting(_NAUGHT),
    ),
    Case(
        key="quarter",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: _ratio(_FOURTH),
        # The rule leaves out the weight, which the rope has to carry in both falls; the page has 0.55.
        tolerance=0.1,
        sources=(_QUARTER,),
        setting=_setting(_FOURTH),
    ),
    Case(
        key="static",
        unit="kN",
        # 11.2 kN.
        expected=_static_kn,
        measured=lambda: engine.figures(_STATIC_TEST).left.peak_kn,
        tolerance=1e-6,
        sources=(_STATIC, _TEST, _ENERGY),
        derived=True,
        setting=_setting(_STATIC_TEST),
    ),
    Case(
        key="braking",
        unit="s",
        # 0.442 s against 0.221 s on the left.
        expected=lambda: _braking(20.0, 16.0),
        measured=lambda: engine.figures(_PAGE).right.brake_s,
        # Stepped every hundredth of a millisecond.
        tolerance=1e-6,
        sources=(_MIT, _ENERGY),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
