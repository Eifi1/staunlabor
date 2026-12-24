"""Down to the valley in fog: gradient descent on three landscapes (the page ``descent``).

What is modelled. A walker stands on a surface ``f(x, y)`` and feels only the slope
under the feet. Each step goes against the slope, ``η`` times as long as the slope is
steep; with momentum ``β`` a share of the step before is kept: ``v ← βv + ∇f``,
``p ← p − ηv`` (:func:`walk`). The landscapes:

* ``valley``: ``(x² + k·y²)/2``, ``k`` times as strongly curved across as along, on
  which everything can be reckoned: each step multiplies the distance along an axis
  of curvature ``λ`` by ``1 − ηλ``, so it arrives only for ``ηλ < 2``, with momentum
  for ``ηλ < 2 + 2β``;
* ``hills``: a wide bowl with a deep hollow and a shallow one, where the way leads into
  the one or the other;
* ``line``: half the mean squared error of a straight line through fifteen heights and
  masses, over the line's two numbers: the mass at 1.65 m and the kilograms more for
  every 10 cm. Going down is finding the line, as a machine learns from its errors.

Sources: Wikipedia, "Gradient descent" (with the walk in fog), "Learning rate",
"Backpropagation", "Simple linear regression" (the fifteen women and the line);
G. Goh, "Why Momentum Really Works", Distill 2017 (the limits, the best step);
C. Lemaréchal, "Cauchy and the Gradient Method", Documenta Mathematica 2012, for
Cauchy's paper of 1847, which was not read itself.

What it leaves out: a step whose length is searched for each time, as Cauchy proposed;
the noise of slopes felt on a few examples only; and how a network of many layers
finds its slopes (backpropagation). The valley and the hills are made up, with no unit.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache
from typing import Final, Literal

Land = Literal["valley", "hills", "line"]
State = Literal["arrived", "lost", "restless"]
Point = tuple[float, float]

#: The map of each land: its middle and half its width; half its height is ``FLAT`` of that.
WINDOWS: Final[dict[str, tuple[float, float, float]]] = {
    "valley": (0.0, 0.0, 4.0),
    "hills": (0.0, 0.0, 4.0),
    "line": (48.0, 6.0, 64.0),
}
FLAT: Final = 0.625
STEPS: Final = (0.01, 3.0)
MOMENTA: Final = (0.0, 0.95)
STRETCHES: Final = (1.0, 20.0)
#: Arrived: the slope, and the share of the last step kept, no greater than this.
STILL: Final = 0.001
#: Lost: so many half widths of the map from its middle. Restless: not at rest after so many steps.
FENCE: Final = 100.0
MOST_STEPS: Final = 2000

#: The hills: the wide bowl's curvature, then each hollow's place, depth and width.
BOWL: Final = 0.1
HOLLOWS: Final = ((1.8, -0.6, 2.0, 0.9), (-1.8, 0.5, 0.5, 0.7))

#: Fifteen women of 30 to 39 years: the height in m and the mean mass in kg.
HEIGHTS_M: Final = (1.47, 1.50, 1.52, 1.55, 1.57, 1.60, 1.63, 1.65, 1.68, 1.70, 1.73, 1.75, 1.78, 1.80, 1.83)
MASSES_KG: Final = (
    52.21, 53.12, 54.48, 55.84, 57.20, 58.57, 59.93, 61.29, 63.11, 64.47, 66.28, 68.10, 69.92, 72.19, 74.46,
)  # fmt: skip
#: The height the line's first number belongs to, m, and the unit of its second, m.
MIDDLE_M: Final = 1.65
TENTH_M: Final = 0.1

#: The weights of AlexNet (2012), named in the page's prose beside the line's two.
ALEXNET_WEIGHTS: Final = 60_000_000


def _within(value: float, ends: tuple[float, float], what: str) -> None:
    if not ends[0] <= value <= ends[1]:
        raise ValueError(f"{what} is {ends[0]:g} to {ends[1]:g}")


@dataclass(frozen=True)
class Setup:
    """The land, the step size, the momentum, the valley's stretch, and where the walk begins."""

    land: Land = "valley"
    step: float = 0.05
    momentum: float = 0.0
    stretch: float = 10.0
    x: float = -3.5
    y: float = 2.0

    def __post_init__(self) -> None:
        if self.land not in WINDOWS:
            raise ValueError("the land is valley, hills or line")
        _within(self.step, STEPS, "the step size")
        _within(self.momentum, MOMENTA, "the momentum")
        _within(self.stretch, STRETCHES, "the valley's stretch")
        cx, cy, half = WINDOWS[self.land]
        if not (abs(self.x - cx) <= half and abs(self.y - cy) <= FLAT * half):
            raise ValueError("the walk begins on the map")


@cache
def _sums() -> tuple[float, float, float, float, float]:
    """The means the line's error is made of: of u, u², m, u·m and m², u the height over 1.65 m in 10 cm."""
    us = [(h - MIDDLE_M) / TENTH_M for h in HEIGHTS_M]
    n = len(us)
    pairs = list(zip(us, MASSES_KG, strict=True))
    return (
        sum(us) / n,
        sum(u * u for u in us) / n,
        sum(MASSES_KG) / n,
        sum(u * m for u, m in pairs) / n,
        sum(m * m for m in MASSES_KG) / n,
    )


def height(land: Land, stretch: float, x: float, y: float) -> float:
    """How high the land is at ``(x, y)``; on ``line`` half the mean squared error, in kg²."""
    if land == "valley":
        return (x * x + stretch * y * y) / 2
    if land == "line":
        u, uu, m, um, mm = _sums()
        return (x * x + 2 * x * y * u + y * y * uu - 2 * x * m - 2 * y * um + mm) / 2
    down = 0.0
    for hx, hy, deep, wide in HOLLOWS:
        down += deep * math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (2 * wide * wide))
    return BOWL * (x * x + y * y) / 2 - down


def slope(land: Land, stretch: float, x: float, y: float) -> Point:
    """The gradient, which points straight uphill."""
    if land == "valley":
        return x, stretch * y
    if land == "line":
        u, uu, m, um, _ = _sums()
        return x + y * u - m, x * u + y * uu - um
    gx, gy = BOWL * x, BOWL * y
    for hx, hy, deep, wide in HOLLOWS:
        dx, dy = x - hx, y - hy
        pull = deep * math.exp(-(dx * dx + dy * dy) / (2 * wide * wide)) / (wide * wide)
        gx += pull * dx
        gy += pull * dy
    return gx, gy


def curvatures(land: Land, stretch: float, x: float, y: float) -> tuple[float, float]:
    """The land's weakest and strongest curvature at ``(x, y)``: the eigenvalues of its second derivatives."""
    if land == "valley":
        return min(1.0, stretch), max(1.0, stretch)
    if land == "line":
        u, uu, _, _, _ = _sums()
        a, b, c = 1.0, u, uu
    else:
        a, b, c = BOWL, 0.0, BOWL
        for hx, hy, deep, wide in HOLLOWS:
            dx, dy, ww = x - hx, y - hy, wide * wide
            pull = deep * math.exp(-(dx * dx + dy * dy) / (2 * ww)) / ww
            a += pull * (1 - dx * dx / ww)
            b -= pull * dx * dy / ww
            c += pull * (1 - dy * dy / ww)
    mean, apart = (a + c) / 2, math.hypot((a - c) / 2, b)
    return mean - apart, mean + apart


@cache
def bottoms(land: Land) -> tuple[Point, ...]:
    """The lowest places, the deepest first: in the hills both hollows', found by small steps from their middles."""
    if land == "valley":
        return ((0.0, 0.0),)
    if land == "line":
        u, uu, m, um, _ = _sums()
        tilt = (um - u * m) / (uu - u * u)
        return ((m - tilt * u, tilt),)
    found = []
    for hx, hy, _, _ in HOLLOWS:
        x, y = hx, hy
        for _ in range(200):
            gx, gy = slope(land, 1.0, x, y)
            x, y = x - 0.3 * gx, y - 0.3 * gy
        found.append((x, y))
    return tuple(found)


def along(start: float, step: float, curvature: float, steps: int) -> float:
    """Where a walk without momentum stands on a parabola after so many steps, from its foot."""
    return start * (1 - step * curvature) ** steps


@dataclass(frozen=True)
class Walk:
    """Every place stood on, the start first, and how it ended."""

    path: tuple[Point, ...]
    state: State


def walk(s: Setup) -> Walk:
    """Step by step against the slope until it is level, the walker is lost, or 2000 steps are gone."""
    cx, cy, half = WINDOWS[s.land]
    x, y, vx, vy = s.x, s.y, 0.0, 0.0
    path = [(x, y)]
    while True:
        gx, gy = slope(s.land, s.stretch, x, y)
        if math.hypot(gx, gy) <= STILL and s.momentum * math.hypot(vx, vy) <= STILL:
            return Walk(tuple(path), "arrived")
        if math.hypot(x - cx, y - cy) > FENCE * half:
            return Walk(tuple(path), "lost")
        if len(path) > MOST_STEPS:
            return Walk(tuple(path), "restless")
        vx, vy = s.momentum * vx + gx, s.momentum * vy + gy
        x, y = x - s.step * vx, y - s.step * vy
        path.append((x, y))


@dataclass(frozen=True)
class Figures:
    state: State
    steps: int
    end_x: float
    end_y: float
    #: Which of :func:`bottoms` it ended in; none if it ended elsewhere.
    bottom: int | None
    start_height: float
    end_height: float
    #: The deepest place's height, its weakest and strongest curvature.
    lowest: float
    weakest: float
    strongest: float
    #: The step size from which on that place cannot be reached, and the best one without momentum.
    limit: float
    best: float


def figures(s: Setup) -> Figures:
    """What the page shows of a whole walk."""
    done = walk(s)
    x, y = done.path[-1]
    places = bottoms(s.land)
    near = [k for k, (bx, by) in enumerate(places) if math.hypot(x - bx, y - by) < WINDOWS[s.land][2] / 40]
    weakest, strongest = curvatures(s.land, s.stretch, *places[0])
    return Figures(
        state=done.state,
        steps=len(done.path) - 1,
        end_x=x,
        end_y=y,
        bottom=near[0] if done.state == "arrived" and near else None,
        start_height=height(s.land, s.stretch, s.x, s.y),
        end_height=height(s.land, s.stretch, x, y),
        lowest=height(s.land, s.stretch, *places[0]),
        weakest=weakest,
        strongest=strongest,
        limit=(2 + 2 * s.momentum) / strongest,
        best=2 / (weakest + strongest),
    )
