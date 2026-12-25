"""The ball on a fingertip: spun fast it stays up there, slow it leans over and slips off (the page ``fingerball``).

**The model.** A ball of radius ``r`` rolls without sliding on the round tip, radius ``b``, of a finger held still.
``n`` points from the tip's middle to the ball's, ``ω`` is the ball's angular velocity, ``I = k·m·r²`` its moment of
inertia (``k = 2/3`` a thin shell, ``2/5`` a solid ball). Rolling: ``(r + b)·ṅ = r·ω × n``. Newton for the ball's
middle and Euler about it, with the tip's push taken out, leave

    ω̇ = [σ·ṅ + (g/r)·(ẑ × n)]/(1 + k) − α·n,   σ = ω·n,

six smooth equations with no angle that fails upright; ``σ``, the spin about the line from tip to ball, is changed by
friction only. The mass drops out. Stepped by Runge–Kutta, 2 ms at a time.

**The least spin** (:func:`least_hz`). For a small lean the equations are ``z̈ = i·β·σ·k/(1+k)·ż + β·(g/r)/(1+k)·z``,
``β = r/(r + b)``, ``z = n_x + i·n_y``: a lean stays small if ``σ² > 4·(1 + k)/k²·g·(r + b)/r²``. For the solid ball
this is Routh's ``n² > 35·g·(a + b)/a²`` (*Advanced Rigid Dynamics*, 5th ed. 1892, art. 233), for a shell 35 becomes
15, and on a pointed finger (``b = 0``) it is the upright top's ``Ω₃² > 4·I₁′·M·g·l/I₃²`` (Fowler's notes after Landau).

**The spin lost** (:func:`loss_hz_s`). The ball rubs on a round patch of radius ``a`` under even pressure:
``M = (2/3)·μ·N·a`` (Penn State's Mechanics Map), ``N`` the ball's weight, so ``α = (2/3)·μ·g·a/(k·r²)``, the same at
every speed; below 0.5 rad/s it fades in linearly, or a still ball would chatter. ``μ`` = 0.9 is Seo and Armstrong's
mean for fingertips on rubber hoses (2009), as is their assumed fingertip radius of 8 mm. The page's patch radius,
3 mm, is **assumed**: a finger pad pressed flat on acrylic glass with 1.7 N touched 133 mm² (D'Angelo et al. 2015),
a radius of 6.5 mm, and nobody was found who measured the very tip under a ball. How long the ball stays hangs on it.

**The end.** The ball slips off once the sideways push it needs from the tip is more than ``μ`` times the push along
``n``; a run ends there, or after a minute.

**What it leaves out.** The hand: a player steers the finger under the ball and strikes the ball on, and here the
finger is still. Air. The patch's give, and that a patch already rubbing round holds less against sliding sideways.
A real ball's wall has a thickness and a valve; its ``k`` lies a little under a thin shell's.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import HOLLOW_BALL_INERTIA, SOLID_BALL_INERTIA, G

#: What the ball is: its moment of inertia as a share of m·r².
BUILDS = {"shell": HOLLOW_BALL_INERTIA, "solid": SOLID_BALL_INERTIA}
#: Finger on rubber, the mean of Seo and Armstrong's four hoses.
FRICTION = 0.9
#: The step, and the time between the samples a run returns.
STEP_S = 0.002
SAMPLE_S = 0.01
#: The longest run.
MOST_S = 60.0
#: Below this spin, rad/s, the rubbing fades in.
SOFT_RAD_S = 0.5

Vector = tuple[float, float, float]
#: n and ω.
State = tuple[float, float, float, float, float, float]


@dataclass(frozen=True)
class Setup:
    #: Turns a second at the start, about the line from the fingertip to the ball's middle.
    spin_hz: float = 8.0
    diameter_m: float = 0.24
    build: str = "shell"
    #: b: the fingertip's radius of curvature; naught is a point.
    tip_m: float = 0.008
    #: a: the radius of the patch the ball rubs on; naught rubs not at all.
    patch_m: float = 0.003
    #: How far the ball leans when it is let go.
    lean_deg: float = 2.0

    def __post_init__(self) -> None:
        if not 0 <= self.spin_hz <= 30:
            raise ValueError("the ball starts with naught to 30 turns a second")
        if not 0.05 <= self.diameter_m <= 1:
            raise ValueError("the ball is 5 cm to 1 m across")
        if self.build not in BUILDS:
            raise ValueError(f"the ball is one of {', '.join(BUILDS)}")
        if not 0 <= self.tip_m <= 0.5:
            raise ValueError("the tip's radius is naught to 50 cm")
        if not 0 <= self.patch_m <= 0.02:
            raise ValueError("the patch's radius is naught to 2 cm")
        if not 0.01 <= self.lean_deg <= 20:
            raise ValueError("the ball leans 0.01 to 20 degrees at the start")


def least_hz(diameter_m: float, build: str, tip_m: float) -> float:
    """``√(4·(1 + k)/k²·g·(r + b))/r``, in turns a second: below it a small lean grows."""
    r, k = diameter_m / 2, BUILDS[build]
    return math.sqrt(4 * (1 + k) / (k * k) * G * (r + tip_m)) / r / (2 * math.pi)


def loss_hz_s(s: Setup) -> float:
    """``α = (2/3)·μ·g·a/(k·r²)``, in turns a second lost each second."""
    return 2 / 3 * FRICTION * G * s.patch_m / (BUILDS[s.build] * (s.diameter_m / 2) ** 2) / (2 * math.pi)


@dataclass(frozen=True)
class FingerballFigures:
    least_hz: float
    #: What a ball of the other build needs, the same size on the same finger.
    other_hz: float
    loss_hz_s: float
    #: Until the spin is down to the least; naught if it starts under it, None if nothing rubs.
    above_s: float | None


def figures(s: Setup) -> FingerballFigures:
    least, loss = least_hz(s.diameter_m, s.build, s.tip_m), loss_hz_s(s)
    spare = max(0.0, s.spin_hz - least)
    return FingerballFigures(
        least_hz=least,
        other_hz=least_hz(s.diameter_m, "solid" if s.build == "shell" else "shell", s.tip_m),
        loss_hz_s=loss,
        above_s=0.0 if spare == 0 else None if loss == 0 else spare / loss,
    )


def _cross(a: Vector, b: Vector) -> Vector:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _dot(a: Vector, b: Vector) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


@dataclass(frozen=True)
class _Terms:
    """What a run keeps: r, k, β = r/(r + b), and α in rad/s²."""

    r: float
    k: float
    beta: float
    alpha: float


def _rates(t: _Terms, y: State) -> State:
    n, w = (y[0], y[1], y[2]), (y[3], y[4], y[5])
    spin = _dot(w, n)
    turn = _cross(w, n)
    nd = (t.beta * turn[0], t.beta * turn[1], t.beta * turn[2])
    pull, inert = G / t.r, 1 + t.k
    rub = t.alpha * max(-1.0, min(1.0, spin / SOFT_RAD_S))
    return (
        *nd,
        (spin * nd[0] - pull * n[1]) / inert - rub * n[0],
        (spin * nd[1] + pull * n[0]) / inert - rub * n[1],
        spin * nd[2] / inert - rub * n[2],
    )


def _slips(t: _Terms, y: State, d: State) -> bool:
    """Whether the tip must push sideways more than μ times what it pushes along n: the middle's acceleration
    ``r·(ω̇ × n + ω × ṅ)`` with ``g·ẑ``, split along n and across it."""
    n = (y[0], y[1], y[2])
    a, b = _cross((d[3], d[4], d[5]), n), _cross((y[3], y[4], y[5]), (d[0], d[1], d[2]))
    push = (t.r * (a[0] + b[0]), t.r * (a[1] + b[1]), t.r * (a[2] + b[2]) + G)
    along = _dot(push, n)
    across = math.sqrt(max(0.0, _dot(push, push) - along * along))
    return along <= 0 or across > FRICTION * along


def _ahead(y: State, d: State, h: float) -> State:
    return (
        y[0] + h * d[0],
        y[1] + h * d[1],
        y[2] + h * d[2],
        y[3] + h * d[3],
        y[4] + h * d[4],
        y[5] + h * d[5],
    )


def _step(t: _Terms, y: State, k1: State) -> State:
    h = STEP_S
    k2 = _rates(t, _ahead(y, k1, h / 2))
    k3 = _rates(t, _ahead(y, k2, h / 2))
    k4 = _rates(t, _ahead(y, k3, h))
    return _ahead(y, _ahead(_ahead(_ahead(k1, k2, 2), k3, 2), k4, 1), h / 6)


@dataclass(frozen=True)
class FingerballRun:
    times_s: tuple[float, ...]
    #: n's level parts: where the ball's middle stands over the tip, seen from above.
    x: tuple[float, ...]
    y: tuple[float, ...]
    leans_deg: tuple[float, ...]
    spins_hz: tuple[float, ...]
    #: Turns made about n since the start, for the drawing.
    turns: tuple[float, ...]
    #: When the ball slipped off; None if it was still there at the end.
    fell_s: float | None


def run(s: Setup) -> FingerballRun:
    r, k = s.diameter_m / 2, BUILDS[s.build]
    t = _Terms(r=r, k=k, beta=r / (r + s.tip_m), alpha=2 * math.pi * loss_hz_s(s))
    lean, spin = math.radians(s.lean_deg), 2 * math.pi * s.spin_hz
    y: State = (math.sin(lean), 0.0, math.cos(lean), spin * math.sin(lean), 0.0, spin * math.cos(lean))
    every, last = round(SAMPLE_S / STEP_S), round(MOST_S / STEP_S)
    rows: list[tuple[float, ...]] = []
    turns, fell = 0.0, None
    for i in range(last + 1):
        now = _dot((y[3], y[4], y[5]), (y[0], y[1], y[2])) / (2 * math.pi)
        d = _rates(t, y)
        slips = _slips(t, y, d)
        if i % every == 0 or slips:
            level = math.sqrt(y[0] * y[0] + y[1] * y[1])
            rows.append((i * STEP_S, y[0], y[1], math.degrees(math.atan2(level, y[2])), now, turns))
        if slips:
            fell = i * STEP_S
            break
        y = _step(t, y, d)
        turns += now * STEP_S
    times, xs, ys, leans, spins, made = zip(*rows, strict=True)
    return FingerballRun(times, xs, ys, leans, spins, made, fell)
