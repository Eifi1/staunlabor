"""Chance with stripes (the page ``badrandom``): numbers that a computer only reckons, three in a row taken as a point in a cube.
RANDU's points, widely used in the 1960s and 1970s, all lie on fifteen planes.

**The recipe** is the linear congruential generator, ``x' = (a·x + c) mod m``: multiply, add, keep the remainder; ``u = x/m`` is
the number from 0 to 1. Three of them (:data:`MACHINES`): RANDU, ``a = 65539``, ``m = 2³¹`` (Wikipedia, "RANDU"; OEIS A096555,
which starts at 1 as this does); the "minimal standard" of Park and Miller, ``a = 16807``, ``m = 2³¹ − 1`` (Wikipedia, "Lehmer
random number generator"); and a tiny one, ``a = 37``, ``m = 128``, which G. L. Steele and S. Vigna draw as an example of few planes
(arXiv:2001.05304, figure 1). Its ``c = 1`` is the page's choice; it shifts the planes and turns nothing.

**The planes.** Whole numbers ``s`` with ``s₁ + a·s₂ + a²·s₃ ≡ 0 (mod m)`` make ``s·(u₀, u₁, u₂)`` a whole number, but for a shift
by ``c``: every point lies on one of a family of parallel planes ``1/|s|`` apart. The widest gap belongs to the shortest ``s``
(the spectral test; Steele and Vigna, section 2). For RANDU ``a² = 6a − 9`` modulo ``2³¹``, so ``s = (9, −6, 1)``. The shortest
``s`` stands in :data:`MACHINES`; the unit test searches it anew. Marsaglia's bound ``(3!·m)^(1/3)`` is the most planes such a
machine can come to in space.

**The look** is a parallel projection from ``yaw`` round the upright axis and ``tilt`` above the level. The planes are seen from
their edge where the line of sight lies in them (:func:`edge_yaw`, :func:`off_deg`).

**What it leaves out**: the remedies and the generators in use today, which work otherwise; the 32-bit arithmetic with which RANDU
took its remainder; the planes in more than three dimensions; every other test of randomness. Marsaglia's paper of 1968 and
Knuth's book were not read, only what the sources above say of them.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass(frozen=True)
class Machine:
    """``x' = (a·x + c) mod m``, how many numbers it gives before it starts over, and ``s``, the planes' normal."""

    a: int
    c: int
    m: int
    period: int
    normal: tuple[int, int, int]


MACHINES = {
    "randu": Machine(65539, 0, 2**31, 2**29, (9, -6, 1)),
    "minstd": Machine(16807, 0, 2**31 - 1, 2**31 - 2, (90, -44, 631)),
    "tiny": Machine(37, 1, 128, 128, (2, 1, 1)),
}
#: How many points; the turn and the tilt of the look, degrees.
POINTS = (200, 4000)
YAW_DEG = (0.0, 360.0)
TILT_DEG = (0.0, 90.0)
#: The largest start. Only odd ones: RANDU runs its longest round only from an odd number.
MOST_SEED = 2**31 - 3
#: The slice through the cloud: points whose middle number is so near a half, out of so many.
SLICE_HALF = 0.01
SLICE_OF = 30_000


@dataclass(frozen=True)
class Setup:
    """The machine (a key of ``MACHINES``), its first number, how many points, and the look, degrees."""

    machine: str = "randu"
    seed: int = 1
    points: int = 2000
    yaw_deg: float = 20.0
    tilt_deg: float = 15.0


@dataclass(frozen=True)
class Figures:
    #: Different points among those drawn: a machine that starts over adds none.
    different: int
    #: Planes of the family that cross the cube, and those with a point on them.
    planes: int
    planes_used: int
    #: Marsaglia's bound on the number of planes.
    most_planes: int
    #: From plane to plane, in edges of the cube.
    gap: float
    #: Numbers until the machine starts over.
    period: int
    #: The share of the numbers that a die would call a six: the last sixth of 0 to 1.
    sixes: float


def _machine(name: str) -> Machine:
    found = MACHINES.get(name)
    if found is None:
        raise ValueError(f"no such machine: {name!r}")
    return found


def numbers(machine: str, seed: int, count: int) -> list[int]:
    """The machine's first ``count`` numbers ``x``, from its start on."""
    k = _machine(machine)
    if isinstance(seed, bool) or int(seed) != seed or not 1 <= seed <= MOST_SEED or seed % 2 == 0:
        raise ValueError(f"a start is an odd number from 1 to {MOST_SEED}")
    x = int(seed) % k.m
    out = []
    for _ in range(count):
        out.append(x)
        x = (k.a * x + k.c) % k.m
    return out


def _look(yaw_deg: float, tilt_deg: float) -> None:
    if not YAW_DEG[0] <= yaw_deg <= YAW_DEG[1]:
        raise ValueError("the turn is 0 to 360 degrees")
    if not TILT_DEG[0] <= tilt_deg <= TILT_DEG[1]:
        raise ValueError("the tilt is 0 to 90 degrees")


def figures(s: Setup) -> Figures:
    """What the page says of the points drawn and of the machine behind them."""
    if int(s.points) != s.points or not POINTS[0] <= s.points <= POINTS[1]:
        raise ValueError(f"the points are a whole number from {POINTS[0]} to {POINTS[1]}")
    _look(s.yaw_deg, s.tilt_deg)
    x = numbers(s.machine, s.seed, s.points + 2)
    k = _machine(s.machine)
    p, q, r = k.normal
    # In whole numbers: on a plane, p·x₀ + q·x₁ + r·x₂ is a multiple of m past the shift.
    shift = (q * k.c + r * (k.a * k.c + k.c)) % k.m
    used = {(p * x[i] + q * x[i + 1] + r * x[i + 2] - shift) // k.m for i in range(s.points)}
    low, high = sum(min(n, 0) for n in k.normal), sum(max(n, 0) for n in k.normal)
    # The planes strictly inside: low < n + shift/m < high.
    planes = high - low - (0 if shift else 1)
    return Figures(
        different=len(set(x[: s.points])),
        planes=planes,
        planes_used=len(used),
        most_planes=math.floor((6 * k.m) ** (1 / 3)),
        gap=1 / math.sqrt(p * p + q * q + r * r),
        period=k.period,
        sixes=sum(1 for n in x[: s.points] if 6 * n >= 5 * k.m) / s.points,
    )


def off_deg(machine: str, yaw_deg: float, tilt_deg: float) -> float:
    """The angle between the line of sight and the machine's planes: naught where they are seen from their edge."""
    _look(yaw_deg, tilt_deg)
    p, q, r = _machine(machine).normal
    yaw, tilt = math.radians(yaw_deg), math.radians(tilt_deg)
    along = (p * math.cos(yaw) + q * math.sin(yaw)) * math.cos(tilt) + r * math.sin(tilt)
    return math.degrees(math.asin(min(1.0, abs(along) / math.sqrt(p * p + q * q + r * r))))


def edge_yaw(machine: str, yaw_deg: float, tilt_deg: float) -> float:
    """The turn nearest to ``yaw_deg`` that shows the planes from their edge, or comes closest where the look is too steep for it."""
    _look(yaw_deg, tilt_deg)
    p, q, r = _machine(machine).normal
    # At 90 degrees the tangent is large, not endless; the turn is then free, and the clamp holds either way.
    ratio = max(-1.0, min(1.0, -r * math.tan(math.radians(tilt_deg)) / math.hypot(p, q)))
    middle, side = math.degrees(math.atan2(q, p)), math.degrees(math.acos(ratio))
    both = [(middle + side) % 360, (middle - side) % 360]
    return min(both, key=lambda at: abs((at - yaw_deg + 180) % 360 - 180))


def slice_through(machine: str, seed: int) -> list[tuple[float, float]]:
    """First and third number of every point whose middle number is almost a half."""
    x = numbers(machine, seed, SLICE_OF + 2)
    m = _machine(machine).m
    return [(x[i] / m, x[i + 2] / m) for i in range(SLICE_OF) if abs(x[i + 1] / m - 0.5) <= SLICE_HALF]
