"""The leaning coin that rolls, checked: the slowest speed at which it rolls on upright, the swing of its lean in the time loop, the
steady circle and how far one may lean before some circles no longer hold, and the fall of a coin that cannot turn.

The equations are McDonald and McDonald's (arXiv physics/0008227); their α is the angle to the table, the page's lean is 90° − α. Milan
Batista's note on their paper gives the limiting angle; its text has the two values of k the wrong way round (k = 1/4 is the disc, as
the note itself says a few lines earlier), its formula and its 71.4° for the disc fit k = 1/4. What is measured is the engine's
:func:`roll` and :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rolling_disc_turn as engine

_CITE = "A. J. McDonald and K. T. McDonald, The Rolling Motion of a Disk on a Horizontal Plane (2000)"
_URL = "https://arxiv.org/abs/physics/0008227"

_DISC = Source(
    cite=f"{_CITE}, equation (18)",
    url=_URL,
    quote="k = 1/2 for a disk with mass m concentrated at the rim, k = 1/4 for a uniform disk, etc.",
)
_UPRIGHT = Source(
    cite=f"{_CITE}, equations (51) and (52)",
    url=_URL,
    quote="For the special case of a wheel rolling in a straight line, α0 = π/2, Ω0 = 0, and ϖ²(k + 1) = 2(2k + 1)ω10² − g/a. "
    "The rolling is stable only if ω10² > g/(2(2k + 1)a).",
)
_STEADY = Source(
    cite=f"{_CITE}, equations (28) and (29)",
    url=_URL,
    quote="We can then replace ω10 by the radius b of the horizontal circular motion of the center of mass using eqs. (16)-(17): "
    "ω10 = (b/a)Ω0 = Ω0(r/a − cos α0). Inserting this in (27), we find Ω0² = g cot α0/(ka cos α0 + (2k + 1)b)",
)
_TILT = Source(
    cite=f"{_CITE}, equation (24)",
    url=_URL,
    quote="kΩ² sin α cos α + (2k + 1)ω1Ω sin α − (k + 1)α̈ = (g/a) cos α",
)
_ANGLE = Source(
    cite="M. Batista, A Note On Stability of Steady Motion of a Rolling Disk (2005), equation (5)",
    url="https://arxiv.org/abs/physics/0507124",
    quote="Namely, the rolling will be stable, if λ² > 0. For fixed α0 this means that (2) must have no real zeros which imply that its "
    "discriminant of (2) must satisfy the condition B² − 4AC < 0. The limit is at … which has the value α0(c) = arctan(√(39+18√5)/3) ≃ "
    "1.24 (≃71.4°) for a disk (k = 1/2) and α0(c) ≃ 70.8° for a hoop (k = 1/4).",
)

_COIN = engine.Setup()
#: The five-franc coin's radius, m.
_A = 0.031450 / 2
_SWING = engine.Setup(lean_deg=0.5, slowing_1_s=0.0)
_FALL = engine.Setup(lean_deg=5.0)
#: The circle: 20 cm for the coin's middle, leaning 10°; the speed that goes with it, from (29).
_B = 0.20
_LEAN = math.radians(10)
_SPEED = _B * math.sqrt(9.81 * math.tan(_LEAN) / (0.25 * _A * math.sin(_LEAN) + 1.5 * _B))
_CIRCLE = engine.Setup(speed_m_s=_SPEED, lean_deg=10.0, slowing_1_s=0.0)
_LIMIT = engine.Setup(speed_m_s=0.13, lean_deg=18.6, slowing_1_s=0.0)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    """What "Set it up" sets: the coin and how it is let go."""
    return {
        "diameter_mm": setup.diameter_mm,
        "speed_m_s": setup.speed_m_s,
        "lean_deg": setup.lean_deg,
        "slowing_1_s": setup.slowing_1_s,
    }


def _swing_s() -> float:
    """One swing of the lean in the time loop: twice the time to its first turning point, a parabola through the three samples there."""
    lean = [moment.lean_deg for moment in engine.roll(_SWING)]
    k = next(k for k in range(1, len(lean) - 1) if lean[k + 1] < lean[k])
    before, top, after = lean[k - 1 : k + 2]
    return 2 * engine.STEP_S * engine.SAMPLE_STEPS * (k + (before - after) / (2 * (before - 2 * top + after)))


def _fall_s() -> float:
    """From 5° to 80° without turning: 5/4·θ̈ = (g/a)·sin θ, once integrated by its energy, then over the angle with θ = 5° + w²."""
    start, end = math.radians(5), math.radians(80)
    n = 2000
    width = math.sqrt(end - start) / n

    def slowness(w: float) -> float:
        lean = start + w * w
        return 2 * w / math.sqrt(2 * 9.81 / (_A * 1.25) * (math.cos(start) - math.cos(lean)))

    return width * sum(slowness((i + 0.5) * width) for i in range(n))


def _steepest_deg() -> float:
    """The angle to the table up to which the engine's circles hold at every speed, found by halving."""
    low, high = 1.0, 45.0
    while high - low > 1e-4:
        lean = (low + high) / 2
        every = all(engine.circle(engine.Setup(speed_m_s=v / 1000, lean_deg=lean)).holds for v in range(50, 1001))
        low, high = (low, lean) if every else (lean, high)
    return 90 - high


CASES: tuple[Case, ...] = (
    Case(
        key="upright",
        unit="m/s",
        # With k = 1/4: v² = g·a/3 = 9.81 · 0.015725 / 3.
        expected=lambda: math.sqrt(9.81 * _A / 3),
        measured=lambda: engine.figures(_COIN).upright_m_s,
        tolerance=1e-9,
        sources=(_UPRIGHT, _DISC),
        setting=_setting(_COIN),
    ),
    Case(
        key="swing",
        unit="s",
        # (51) with k = 1/4: 2π·√(1.25 / (3·(0.5/a)² − g/a)) = 0.143 s.
        expected=lambda: 2 * math.pi * math.sqrt(1.25 / (3 * (0.5 / _A) ** 2 - 9.81 / _A)),
        measured=_swing_s,
        # (51) holds for a vanishing lean; at half a degree, and with samples every 5 ms, the loop is within a thousandth.
        tolerance=1e-3,
        sources=(_UPRIGHT, _DISC),
        setting=_setting(_SWING),
    ),
    Case(
        key="circle",
        unit="m",
        expected=lambda: _B,
        # The engine gives the trace's circle; the middle's is a·sin θ smaller.
        measured=lambda: engine.figures(_CIRCLE).circle.radius_m - _A * math.sin(_LEAN),
        tolerance=1e-9,
        sources=(_STEADY, _DISC),
        derived=True,
        setting=_setting(_CIRCLE),
    ),
    Case(
        key="limit",
        unit="°",
        expected=lambda: 71.4,
        measured=_steepest_deg,
        # One decimal printed: half of it is 7·10⁻⁴.
        tolerance=7e-4,
        sources=(_ANGLE, _DISC),
        setting=_setting(_LIMIT),
    ),
    Case(
        key="rail",
        unit="s",
        expected=_fall_s,
        measured=lambda: engine.figures(_FALL).rail_s,
        # The end lies within one step of the loop, in proportion; that and the sum over 2000 pieces are good to two millionths.
        tolerance=2e-6,
        sources=(_TILT, _DISC),
        derived=True,
        setting=_setting(_FALL),
    ),
)
