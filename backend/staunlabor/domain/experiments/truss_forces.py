"""A truss bridge (the page ``truss``): straight rods pinned together in
triangles, what each of them pulls or pushes under a load, and how the bridge
folds once one rod is taken out.

**The rods** (:func:`joints`, :func:`rods`). A flat truss of ``n`` equal panels
on a pin at the left and a roller at the right, its deck on the lower joints:
Warren's zigzag; Pratt's, uprights with diagonals that "slope down towards the
center"; Howe's, uprights with diagonals that "slope up towards the center"
(Wikipedia, "Truss bridge"). Each has ``b = 2j − 3`` rods for its ``j`` joints.

**The forces** (:func:`rod_forces_kn`). Frictionless pins and loads on the joints
only, so every rod is a two-force member: pulled or pushed along its length and
never bent (Wikipedia, "Truss"; D. W. Baker and W. Haynes, *Engineering
Statics*, §6.3). At each joint the horizontal and the vertical forces add up to
naught: ``2j`` equations for ``b`` rods and three supports, solved at once by
elimination (:func:`cart_pole_matrix.solve`). Positive is a pull. A load between
two joints is shared between them by the lever's rule, as a short deck beam
from joint to joint does it; the deck beam itself is not a rod of the model.

**A rod taken out** (:func:`fold`). One unknown short of the equations, the rest
has exactly one way to move: the velocities that leave every other rod its
length solve the transposed equations. By virtual work the load is lowered along
that way exactly if the missing rod carried a force; where it carried none, the
bridge stands until the load moves on. The way is followed (Runge–Kutta over the
path, not over time) downwards with every load, until the loads find a lowest
place or a joint reaches the water, :data:`WATER_M` under the deck. It is the
shape of the collapse, not its speed.

**Buckling** (:func:`buckling_kn`). A pushed rod, pinned at both ends, bows out at
Euler's load ``π²·E·I/L²``; the rods are solid round steel, ``I = π·d⁴/64``, all
alike.

**What it leaves out.** The bridge's own weight and wind; the stiff, riveted or
welded joints of a real bridge, which do bend their rods a little; the rods'
stretching; the second girder and the bracing between the two; yielding, by which
short thick rods fail before Euler's load; brakes, blows and fatigue; spare rods,
with which a real bridge may outlive the loss of one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.cart_pole_matrix import Matrix, solve, transpose

#: The three patterns.
KINDS = ("warren", "pratt", "howe")
#: One load on one spot, or the same load spread evenly along the deck.
SPREADS = ("one", "all")
#: Steel's modulus of elasticity, as the buckling ruler has it, GPa.
STEEL_GPA = 200.0
#: The deck is this far above the water, m.
WATER_M = 6.0
#: The most panels; they are even in number, so that Pratt's and Howe's have a middle.
MOST_PANELS = 8
#: The step along the fold's path: how far the fastest joint goes, m; the most steps.
STEP_M = 0.2
MOST_STEPS = 400
#: Below this share of the load a rod's force is a rounding, and naught.
NAUGHT = 1e-9
#: The fold has come to rest where the load sinks by less than this of the fastest joint's way.
RESTS = 0.01
#: The railway bridge over the Rhine at Eglisau (Wikipedia (de)): its truss, long and high, m.
EGLISAU_SPAN_M = 90.0
EGLISAU_HEIGHT_M = 9.0

Point = tuple[float, float]


@dataclass(frozen=True)
class Bridge:
    kind: str = "warren"
    #: n: the panels, from deck joint to deck joint.
    panels: int = 6
    #: a: a panel's length.
    panel_m: float = 5.0
    #: h: the height between the chords.
    height_m: float = 5.0
    #: W: the load, all of it, and how it stands.
    load_kn: float = 100.0
    spread: str = "one"
    #: x: where the one load stands, from the left support.
    at_m: float = 15.0
    #: d: every rod's thickness.
    rod_mm: float = 100.0
    #: The rod taken out, counted from 1; 0 for none.
    out: int = 0

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError(f"the bridge is one of {KINDS}")
        if self.spread not in SPREADS:
            raise ValueError(f"the load is one of {SPREADS}")
        if not (isinstance(self.panels, int) and 2 <= self.panels <= MOST_PANELS and self.panels % 2 == 0):
            raise ValueError(f"the bridge has an even number of panels, 2 to {MOST_PANELS}")
        for name, value, least, most in (
            ("a panel's length", self.panel_m, 1.0, 20.0),
            ("the height", self.height_m, 1.0, 20.0),
            ("the load in kN", self.load_kn, 1.0, 10_000.0),
            ("the load's place", self.at_m, 0.0, self.panels * self.panel_m),
            ("a rod's thickness in mm", self.rod_mm, 10.0, 500.0),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is {least:g} to {most:g}")
        if not (isinstance(self.out, int) and 0 <= self.out <= rod_count(self.kind, self.panels)):
            raise ValueError("the rod taken out is one of the bridge's, or 0 for none")


@dataclass(frozen=True)
class Rod:
    #: Its two joints, and which part of the bridge it is.
    a: int
    b: int
    part: str


def rod_count(kind: str, panels: int) -> int:
    """``b``: ``4n − 1`` rods in Warren's bridge, ``4n − 3`` in the two others."""
    return 4 * panels - (1 if kind == "warren" else 3)


def ways_to_move(joint_count: int, rods_in: int) -> int:
    """``2j − 3 − b``: how many rods are missing at least, or in how many ways the frame can
    change its shape; naught for a triangle, one for a square."""
    return 2 * joint_count - 3 - rods_in


def joints(b: Bridge) -> list[Point]:
    """The deck's joints from left to right, ``(0, 0)`` the left support, then the upper ones."""
    n, a, h = b.panels, b.panel_m, b.height_m
    deck = [(i * a, 0.0) for i in range(n + 1)]
    if b.kind == "warren":
        return deck + [((i + 0.5) * a, h) for i in range(n)]
    return deck + [(i * a, h) for i in range(1, n)]


def rods(b: Bridge) -> list[Rod]:
    """The lower chord, the upper chord, then the rods between them from left to right."""
    n = b.panels
    lower = [Rod(i, i + 1, "lower") for i in range(n)]
    top = n + 1
    if b.kind == "warren":
        upper = [Rod(top + i, top + i + 1, "upper") for i in range(n - 1)]
        web = [r for i in range(n) for r in (Rod(i, top + i, "diagonal"), Rod(top + i, i + 1, "diagonal"))]
        web[0], web[-1] = replace(web[0], part="end"), replace(web[-1], part="end")
        return lower + upper + web
    # The upper joint over the deck's joint i is n + i.
    upper = [Rod(n + i, n + i + 1, "upper") for i in range(1, n - 1)]
    web = [Rod(0, n + 1, "end")]
    for i in range(1, n):
        web.append(Rod(i, n + i, "upright"))
        if i < n - 1:
            falls = (i < n // 2) == (b.kind == "pratt")
            web.append(Rod(n + i, i + 1, "diagonal") if falls else Rod(i, n + i + 1, "diagonal"))
    return [*lower, *upper, *web, Rod(n + n - 1, n, "end")]


def joint_loads_kn(b: Bridge) -> list[float]:
    """The weight on each joint, downwards: the one load shared between its two deck joints by the
    lever's rule, or the spread load, a whole share to each inner joint and half to the ends."""
    n = b.panels
    loads = [0.0] * len(joints(b))
    if b.spread == "all":
        for i in range(n + 1):
            loads[i] = b.load_kn / n / (1 if 0 < i < n else 2)
        return loads
    i = min(n - 1, math.floor(b.at_m / b.panel_m))
    part = b.at_m / b.panel_m - i
    loads[i] = b.load_kn * (1 - part)
    loads[i + 1] = b.load_kn * part
    return loads


def _balance(at: list[Point], frame: list[Rod], right: int) -> Matrix:
    """The joints' equations: a row for each joint's horizontal and vertical forces, a column for
    each rod's pull, the pin's two pushes and the roller's one."""
    a = [[0.0] * (len(frame) + 3) for _ in range(2 * len(at))]
    for k, r in enumerate(frame):
        dx, dy = at[r.b][0] - at[r.a][0], at[r.b][1] - at[r.a][1]
        length = math.sqrt(dx * dx + dy * dy)
        a[2 * r.a][k], a[2 * r.a + 1][k] = dx / length, dy / length
        a[2 * r.b][k], a[2 * r.b + 1][k] = -dx / length, -dy / length
    k = len(frame)
    a[0][k] = a[1][k + 1] = a[2 * right + 1][k + 2] = 1.0
    return a


def _solved(b: Bridge, loads: list[float]) -> list[float]:
    """Every rod's pull and the three supports' pushes under ``loads``, the whole bridge standing."""
    down = [value for w in loads for value in (0.0, w)]
    found = solve(_balance(joints(b), rods(b), b.panels), down)
    return [0.0 if abs(x) <= NAUGHT * b.load_kn else x for x in found]


def rod_forces_kn(b: Bridge) -> list[float]:
    """Each rod's force while the bridge is whole: a pull positive, a push negative."""
    return _solved(b, joint_loads_kn(b))[: rod_count(b.kind, b.panels)]


def buckling_kn(length_m: float, rod_mm: float) -> float:
    """Euler's load of a solid round steel rod pinned at both ends: ``π²·E·I/L²``, ``I = π·d⁴/64``."""
    if not (length_m > 0 and rod_mm > 0):
        raise ValueError("a rod has a length and a thickness")
    second_moment = math.pi * (rod_mm / 1000) ** 4 / 64
    return math.pi**2 * STEEL_GPA * 1e6 * second_moment / length_m**2


def _velocity(at: list[Point], b: Bridge, loads: list[float], along: list[float] | None) -> tuple[list[float], float]:
    """The one motion left without the rod ``out``: every joint's velocity, the fastest at 1, and how
    fast the loads sink in the mean. Turned the way of ``along``, or at the start the way they sink."""
    wanted = [1.0 if i == b.out - 1 else 0.0 for i in range(2 * len(at))]
    v = solve(transpose(_balance(at, rods(b), b.panels)), wanted)
    fastest = max(math.sqrt(v[2 * i] ** 2 + v[2 * i + 1] ** 2) for i in range(len(at)))
    sinks = -sum(w * v[2 * i + 1] for i, w in enumerate(loads)) / sum(loads) / fastest
    ahead = sum(p * q for p, q in zip(v, along, strict=True)) if along else sinks
    sign = 1.0 if ahead >= 0 else -1.0
    return [sign * x / fastest for x in v], sign * sinks


def _moved(at: list[Point], v: list[float], s: float) -> list[Point]:
    return [(x + s * v[2 * i], y + s * v[2 * i + 1]) for i, (x, y) in enumerate(at)]


def fold(b: Bridge) -> list[list[Point]]:
    """The bridge's shapes as it folds without rod ``out``, from the straight one on: one shape alone
    where no rod is missing or the missing one carried nothing."""
    at = joints(b)
    shapes = [at]
    left = rod_count(b.kind, b.panels) - (1 if b.out else 0)
    if ways_to_move(len(at), left) == 0 or rod_forces_kn(b)[b.out - 1] == 0:
        return shapes
    loads = joint_loads_kn(b)
    way: list[float] | None = None
    for _ in range(MOST_STEPS):
        try:
            v1, sinks = _velocity(at, b, loads, way)
            # Past the lowest place the loads would have to rise again.
            if way and sinks < RESTS:
                break
            v2, _ = _velocity(_moved(at, v1, STEP_M / 2), b, loads, v1)
            v3, _ = _velocity(_moved(at, v2, STEP_M / 2), b, loads, v1)
            v4, _ = _velocity(_moved(at, v3, STEP_M), b, loads, v1)
        except ValueError:
            # The rods have come into one line: the frame could go on in more than one way.
            break
        way = [(p + 2 * q + 2 * r + s) / 6 for p, q, r, s in zip(v1, v2, v3, v4, strict=True)]
        at = _moved(at, way, STEP_M)
        shapes.append(at)
        if min(y for _, y in at) <= -WATER_M:
            break
    return shapes


@dataclass(frozen=True)
class TrussFigures:
    joints: int
    rods: int
    span_m: float
    #: Each rod's force while the bridge is whole, a pull positive, and its length.
    forces_kn: list[float]
    lengths_m: list[float]
    #: The two supports' pushes upwards.
    left_kn: float
    right_kn: float
    #: The hardest pull and push, and the rods that bear them (from 1), 0 where there is none.
    pull_kn: float
    pull_rod: int
    push_kn: float
    push_rod: int
    #: The rod that buckles first, and the load W at which it does; none where no rod is pushed.
    weakest_rod: int
    breaks_kn: float | None
    #: stands, buckles (an idle rod may be out), folds (a rod is out and missed) or loose (out, not
    #: missed just now, and the load borne).
    state: str


def _hardest(values: list[float]) -> tuple[float, int]:
    most = max(values)
    # The first of equals: symmetric rods differ by a rounding only.
    return (most, next(i for i, x in enumerate(values) if x >= most * (1 - 1e-9)) + 1) if most > 0 else (0.0, 0)


def figures(b: Bridge) -> TrussFigures:
    """The page's numbers for one bridge and one load."""
    at, frame = joints(b), rods(b)
    found = _solved(b, joint_loads_kn(b))
    forces = found[: len(frame)]
    lengths = [math.sqrt((at[r.b][0] - at[r.a][0]) ** 2 + (at[r.b][1] - at[r.a][1]) ** 2) for r in frame]
    pull, pull_rod = _hardest(forces)
    push, push_rod = _hardest([-x for x in forces])
    used, weakest = _hardest([-x / buckling_kn(m, b.rod_mm) for x, m in zip(forces, lengths, strict=True)])
    if b.out and forces[b.out - 1] != 0:
        state = "folds"
    elif used >= 1:
        # Also without an idle rod: the others carry what they carried with it.
        state = "buckles"
    else:
        state = "loose" if b.out else "stands"
    return TrussFigures(
        joints=len(at),
        rods=len(frame),
        span_m=b.panels * b.panel_m,
        forces_kn=forces,
        lengths_m=lengths,
        left_kn=found[len(frame) + 1],
        right_kn=found[len(frame) + 2],
        pull_kn=pull,
        pull_rod=pull_rod,
        push_kn=push,
        push_rod=push_rod,
        weakest_rod=weakest,
        breaks_kn=b.load_kn / used if weakest else None,
        state=state,
    )
