"""The lasso chain: a loop of chain running round a wheel keeps whatever shape it has, and a kink in it stands still.

The exhibit is a loop of chain hanging from a wheel that a motor turns fast.
The chain runs round over the wheel and down through the loop at the rim's
speed, and the loop hangs as if it were still. A stroke with a stick makes a
kink in it; the kink stays where it was struck while the chain streams
through it. Lifted off the wheel and thrown, the loop flies with its shape.

**Why.** A piece of chain running along itself at ``v`` round a curve of
radius ``r`` needs the force ``λv²/r`` a metre towards the curve's centre;
a pull ``T`` along a chain bent to ``r`` gives ``T/r``. With ``T = λv²`` the
two match whatever ``r`` is: every shape is a solution, the shape stands and
the chain flows through it (J. S. Biggins, M. Warner, *Proc. R. Soc. A* 470
(2014) 20130689, their Eq. 0.1, after Routh 1860). A wave runs along a chain
at ``√(T/λ)`` against it, ``v`` here: the wave that runs against the chain's
run stands still in the room. Hanging, the weight below a point adds the
pull ``T′`` a still chain hung the same way would have, the shape is the
still chain's (a catenary), and a kink there runs at ``√(v² + T′/λ) − v``
against the chain. Thrown, the loop falls as a whole: in the falling frame
there is no gravity, so the shape stays again, and its centre of mass flies
as one body would, the pulls of the links cancelling in pairs.

**The model here.** :data:`BEADS` beads of equal mass on a closed loop of
:data:`LENGTH_M`, in the plane of the wheel, joined by springs that pull when
stretched and never push (a chain does not), so stiff that they stretch by
:data:`STRETCH` at the slider's top speed, with a damper along each link.
The wheel's rim pushes beads out that come inside it; on its upper half the
sprocket's teeth hold the chain to the rim both ways and take it along at the
rim's speed, fading in over :data:`TEETH_M` so that no force jumps. Gravity
and a linear air drag act on every bead. Stepped by Runge–Kutta at
:data:`STEP_S`, a fifth of a link's quickest swing; the page runs the same
chain, ported line for line (``simulate/lasso.ts``). The loop starts hanging
as the still chain would, the free part a catenary whose ends leave the rim
along it, every bead running at the rim's speed.

**What it leaves out.** The links' own stiffness and their play: a bead chain
of springs bends freely, and its kinks are as sharp as three centimetres
allow. Real air drag, which grows with the square of the speed; here it is
linear, a stand-in that slows everything at one rate. The chain's motion out
of the wheel's plane. The floor: a thrown loop's flight ends where it reaches
the floor, and the model stops there.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4_second_order

#: The chain: 2.4 m in 80 beads, 3 cm apart at rest.
BEADS = 80
LENGTH_M = 2.4
#: The wheel's radius, and how high its axle stands above the floor.
WHEEL_M = 0.3
AXLE_M = 1.5
#: The fastest the page's slider turns the wheel, m/s at the rim. The links
#: are made so stiff that they stretch by :data:`STRETCH` at that speed: four
#: per cent, so a step can stay as long as a few hundred microseconds.
MAX_SPEED_M_S = 10.0
STRETCH = 0.04
#: Each link's damper, as a share of the critical one for its two beads: it
#: calms the chain's ringing along itself, which the springs bring and a real
#: chain does not have, and hardly touches its swings across.
LINK_DAMPING = 0.3
#: The rim: as stiff as a link, damped critically for one bead.
RIM_DAMPING = 1.0
#: The sprocket's teeth: they hold the chain to the upper half of the rim both
#: ways and take it along at the rim's speed, at this rate a second, fading in
#: over this height above the axle and this distance beyond the rim, so no
#: force jumps as a bead comes on or goes off.
TEETH_M = 0.03
GRIP_PER_S = 200.0
#: The step: a link's quickest swing, ``2·√(k/m)`` = 10·v_max/a, is 3333
#: rad/s, so ``h·ω`` = 1.67, inside Runge–Kutta's 2.8.
STEP_S = 5e-4
#: A run keeps a sample every this many steps (10 ms).
SAMPLE_STEPS = 20
#: The longest run, s.
MAX_RUN_S = 60.0
#: A tap: a stick knocks the chain across, 4 m/s at the bead it hits, fading
#: over four beads either side; it must land within 15 cm of the chain.
TAP_M_S = 4.0
TAP_REACH = 4
TAP_NEAR_M = 0.15
#: Where the page's button taps: beside the strand that runs down, a third of
#: the way to the bottom.
TAP_X_M = 0.36
TAP_Y_M = -0.2
#: The throw: the hand lifts the loop off the wheel and throws it forward and
#: up, m/s.
THROW_X_M_S = 2.0
THROW_Y_M_S = 2.0
#: Steps of the search for the hanging shape: each halves the bracket.
_SEARCH_STEPS = 200


@dataclass(frozen=True)
class Lasso:
    #: v: the rim's speed, the chain's speed along itself.
    speed_m_s: float = 6.0
    #: λ: the chain's mass per metre, a light chain.
    density_kg_m: float = 0.1
    #: g: Earth's, or none (as in a falling lift).
    gravity_m_s2: float = G
    #: γ: the air's drag, per second of speed: a slow, linear stand-in.
    drag_per_s: float = 0.1

    def __post_init__(self) -> None:
        if not 0 <= self.speed_m_s <= MAX_SPEED_M_S:
            raise ValueError(f"the wheel runs at 0 to {MAX_SPEED_M_S:g} m/s")
        if not 0.02 <= self.density_kg_m <= 1.0:
            raise ValueError("the chain weighs 20 g to 1 kg a metre")
        if not 0 <= self.gravity_m_s2 <= 20:
            raise ValueError("gravity lies between nought and 20 m/s²")
        if not 0 <= self.drag_per_s <= 1:
            raise ValueError("the drag lies between nought and one per second")


# ── the closed forms ─────────────────────────────────────────────────────────


def pull_n(lasso: Lasso) -> float:
    """``T = λv²``: the pull that bends the running chain round any curve
    (Biggins and Warner's Eq. 0.1)."""
    return lasso.density_kg_m * lasso.speed_m_s * lasso.speed_m_s


def wave_speed_m_s(tension_n: float, density_kg_m: float) -> float:
    """``√(T/λ)``: how fast a wave runs along a chain pulled with ``T``,
    against the chain itself."""
    return math.sqrt(tension_n / density_kg_m)


@dataclass(frozen=True)
class Hanging:
    #: φ: the strands leave the rim this far below the axle's level, rad.
    leave_rad: float
    #: c: the catenary's parameter, the radius of its bottom turn; the still
    #: chain's pull there is ``λgc``.
    catenary_m: float
    #: The loop's bottom, m above the axle (below it: negative).
    bottom_m: float
    #: From the bottom up to where the strands leave the rim, m.
    depth_m: float


def hanging(total_m: float) -> Hanging:
    """The loop of ``total_m`` hung over the wheel as a still chain hangs: over
    the rim's upper part from where it leaves on one side to the other, and
    between those two points a catenary ``y = y₀ + c·cosh(x/c)`` that leaves
    the rim along it. The two conditions, its slope equal to the rim's at the
    point ``(R cos φ, −R sin φ)`` and its length the rest of the chain's, are
    met by halving the bracket of ``φ``."""
    if not math.pi * WHEEL_M < total_m <= 10 * LENGTH_M:
        raise ValueError("the loop is longer than half the rim and at most 24 m")

    def catenary(phi: float) -> float:
        # sinh(x/c) = cot φ, the rim's slope where the strand leaves it.
        return WHEEL_M * math.cos(phi) / math.asinh(math.cos(phi) / math.sin(phi))

    def surplus(phi: float) -> float:
        c = catenary(phi)
        return 2 * c * math.sinh(WHEEL_M * math.cos(phi) / c) - (total_m - WHEEL_M * (math.pi + 2 * phi))

    lo, hi = 1e-9, math.pi / 2 - 1e-9
    for _ in range(_SEARCH_STEPS):
        mid = (lo + hi) / 2
        if surplus(mid) > 0:
            lo = mid
        else:
            hi = mid
    phi = (lo + hi) / 2
    c = catenary(phi)
    leave_y = -WHEEL_M * math.sin(phi)
    bottom = leave_y - c * math.cosh(WHEEL_M * math.cos(phi) / c) + c
    return Hanging(leave_rad=phi, catenary_m=c, bottom_m=bottom, depth_m=leave_y - bottom)


def drift_m_s(lasso: Lasso, height_m: float) -> float:
    """How fast a kink ``height_m`` above the hanging loop's bottom runs
    against the chain, in the room: ``√(v² + T′/λ) − v`` with the still
    chain's pull ``T′ = λg·(c + height)``. Nought without gravity."""
    shape = hanging(spacing_m(lasso) * BEADS)
    extra = lasso.gravity_m_s2 * (shape.catenary_m + height_m)
    return math.sqrt(lasso.speed_m_s * lasso.speed_m_s + extra) - lasso.speed_m_s


# ── the chain ────────────────────────────────────────────────────────────────


def bead_kg(lasso: Lasso) -> float:
    return lasso.density_kg_m * LENGTH_M / BEADS


def rest_m() -> float:
    """A link's length at rest."""
    return LENGTH_M / BEADS


def link_n_m(lasso: Lasso) -> float:
    """A link's stiffness: stretched by :data:`STRETCH` under the pull at the
    top speed, ``λ·v_max²``."""
    return lasso.density_kg_m * MAX_SPEED_M_S * MAX_SPEED_M_S / (STRETCH * rest_m())


def spacing_m(lasso: Lasso) -> float:
    """A link's length in the running chain without gravity: its pull
    ``k(ℓ − a)`` bends a bead round at ``v``, ``k(ℓ − a)·ℓ = m·v²``."""
    a = rest_m()
    k = link_n_m(lasso)
    m = bead_kg(lasso)
    v = lasso.speed_m_s
    return (a + math.sqrt(a * a + 4 * m * v * v / k)) / 2


def start(lasso: Lasso) -> tuple[list[float], list[float]]:
    """The loop hanging and running: positions and velocities, ``[x₀, y₀, x₁,
    y₁, …]``, the axle at the origin, ``y`` up. Bead 0 sits where the rising
    strand comes onto the rim; the chain runs clockwise, over the top to the
    right and down."""
    gap = spacing_m(lasso)
    shape = hanging(gap * BEADS)
    phi, c = shape.leave_rad, shape.catenary_m
    leave_x = WHEEL_M * math.cos(phi)
    base = shape.bottom_m - c
    arc = WHEEL_M * (math.pi + 2 * phi)
    half = c * math.sinh(leave_x / c)
    v = lasso.speed_m_s
    x: list[float] = []
    u: list[float] = []
    for i in range(BEADS):
        along = i * gap
        if along < arc:
            angle = math.pi + phi - along / WHEEL_M
            x += [WHEEL_M * math.cos(angle), WHEEL_M * math.sin(angle)]
            u += [v * math.sin(angle), -v * math.cos(angle)]
        else:
            # Down the catenary from the right, ``s`` its length from the bottom.
            s = half - (along - arc)
            root = math.sqrt(c * c + s * s)
            x += [c * math.asinh(s / c), base + root]
            u += [-v * c / root, -v * s / root]
    return x, u


def accelerations(lasso: Lasso, on_wheel: bool):
    """``a(x, u)`` of every bead: gravity and drag, the links' pulls, and on
    the wheel its rim and its teeth."""
    n = BEADS
    m = bead_kg(lasso)
    inverse = 1 / m
    rest = rest_m()
    stiff = link_n_m(lasso)
    damper = LINK_DAMPING * 2 * math.sqrt(stiff * m / 2)
    rim_damper = RIM_DAMPING * 2 * math.sqrt(stiff * m)
    g = lasso.gravity_m_s2
    drag = lasso.drag_per_s
    speed = lasso.speed_m_s
    reach = WHEEL_M + TEETH_M

    def a(x: list[float], u: list[float]) -> list[float]:
        out = [0.0] * (2 * n)
        for i in range(n):
            out[2 * i] = -drag * u[2 * i]
            out[2 * i + 1] = -drag * u[2 * i + 1] - g
        for i in range(n):
            j = i + 1 if i + 1 < n else 0
            dx = x[2 * j] - x[2 * i]
            dy = x[2 * j + 1] - x[2 * i + 1]
            length = math.sqrt(dx * dx + dy * dy)
            if length > rest:
                ex = dx / length
                ey = dy / length
                pull = stiff * (length - rest) + damper * (
                    (u[2 * j] - u[2 * i]) * ex + (u[2 * j + 1] - u[2 * i + 1]) * ey
                )
                if pull > 0:
                    fx = pull * ex * inverse
                    fy = pull * ey * inverse
                    out[2 * i] += fx
                    out[2 * i + 1] += fy
                    out[2 * j] -= fx
                    out[2 * j + 1] -= fy
        if on_wheel:
            for i in range(n):
                px = x[2 * i]
                py = x[2 * i + 1]
                r = math.sqrt(px * px + py * py)
                if r >= reach or r == 0:
                    continue
                teeth = 0.0
                if py > 0:
                    teeth = min(1.0, py / TEETH_M) * min(1.0, 2 * (reach - r) / TEETH_M)
                if teeth == 0 and r >= WHEEL_M:
                    continue
                nx = px / r
                ny = py / r
                radial = stiff * (WHEEL_M - r) - rim_damper * (u[2 * i] * nx + u[2 * i + 1] * ny)
                # Inside the rim it pushes, never pulls; the teeth hold both ways.
                push = (1 - teeth) * max(radial, 0.0) + teeth * radial if r < WHEEL_M else teeth * radial
                # Along the rim, clockwise: (ny, −nx).
                grip = -teeth * GRIP_PER_S * (u[2 * i] * ny - u[2 * i + 1] * nx - speed)
                out[2 * i] += push * nx * inverse + grip * ny
                out[2 * i + 1] += push * ny * inverse - grip * nx
        return out

    return a


def link_n(lasso: Lasso, x: list[float], i: int) -> float:
    """The pull in the link from bead ``i`` to the next, N: its spring's."""
    j = i + 1 if i + 1 < BEADS else 0
    dx = x[2 * j] - x[2 * i]
    dy = x[2 * j + 1] - x[2 * i + 1]
    return max(0.0, link_n_m(lasso) * (math.sqrt(dx * dx + dy * dy) - rest_m()))


def lowest(x: list[float]) -> int:
    """The bead lowest down, the first of them if two are level."""
    best = 0
    for i in range(1, BEADS):
        if x[2 * i + 1] < x[2 * best + 1]:
            best = i
    return best


def bottom_n(lasso: Lasso, x: list[float]) -> float:
    """The pull at the loop's bottom: the link from the lowest bead on."""
    return link_n(lasso, x, lowest(x))


def nearest(x: list[float], px: float, py: float) -> tuple[int, float]:
    """The bead nearest the point, and how far it is, m."""
    best, far = 0, math.inf
    for i in range(BEADS):
        d = math.sqrt((x[2 * i] - px) * (x[2 * i] - px) + (x[2 * i + 1] - py) * (x[2 * i + 1] - py))
        if d < far:
            best, far = i, d
    return best, far


def tap(x: list[float], u: list[float], px: float, py: float) -> list[float]:
    """The velocities after a stick knocks the chain at the point: across the
    chain at the nearest bead, away from the point, :data:`TAP_M_S` there and
    fading as a raised cosine over :data:`TAP_REACH` beads either side."""
    hit, far = nearest(x, px, py)
    if far > TAP_NEAR_M:
        raise ValueError(f"a tap lands within {TAP_NEAR_M * 100:g} cm of the chain")
    before = hit - 1 if hit > 0 else BEADS - 1
    after = hit + 1 if hit + 1 < BEADS else 0
    tx = x[2 * after] - x[2 * before]
    ty = x[2 * after + 1] - x[2 * before + 1]
    across = math.sqrt(tx * tx + ty * ty)
    nx = ty / across
    ny = -tx / across
    if (x[2 * hit] - px) * nx + (x[2 * hit + 1] - py) * ny < 0:
        nx, ny = -nx, -ny
    out = list(u)
    for d in range(-TAP_REACH, TAP_REACH + 1):
        i = (hit + d) % BEADS
        knock = TAP_M_S * (0.5 + 0.5 * math.cos(math.pi * d / (TAP_REACH + 1)))
        out[2 * i] += knock * nx
        out[2 * i + 1] += knock * ny
    return out


def throw(u: list[float]) -> list[float]:
    """The velocities after the hand throws the loop off the wheel: every
    bead's, plus the throw's."""
    out = list(u)
    for i in range(BEADS):
        out[2 * i] += THROW_X_M_S
        out[2 * i + 1] += THROW_Y_M_S
    return out


def centre_m(x: list[float]) -> tuple[float, float]:
    """The centre of mass, every bead weighing the same."""
    sx = 0.0
    sy = 0.0
    for i in range(BEADS):
        sx += x[2 * i]
        sy += x[2 * i + 1]
    return sx / BEADS, sy / BEADS


def landed(x: list[float]) -> bool:
    """Whether a bead has reached the floor, :data:`AXLE_M` below the axle."""
    return any(x[2 * i + 1] <= -AXLE_M for i in range(BEADS))


def step_at(time_s: float | None) -> int | None:
    """The step before which an event at ``time_s`` happens."""
    return None if time_s is None else round(time_s / STEP_S)


@dataclass(frozen=True)
class LassoRun:
    t: tuple[float, ...]
    #: The centre of mass across, m.
    centre_x_m: tuple[float, ...]
    #: The pull at the loop's bottom, N.
    bottom_n: tuple[float, ...]
    #: When the thrown loop reached the floor, s; ``None`` if it did not.
    landed_s: float | None
    #: The chain at the end.
    x: tuple[float, ...]
    u: tuple[float, ...]


def run(
    lasso: Lasso,
    duration_s: float,
    tap_s: float | None = None,
    throw_s: float | None = None,
    tap_x_m: float = TAP_X_M,
    tap_y_m: float = TAP_Y_M,
) -> LassoRun:
    """The loop from :func:`start`, stepped for ``duration_s``: tapped at
    ``tap_s`` at the point, thrown at ``throw_s``, stopped where it lands. A
    sample every :data:`SAMPLE_STEPS` steps."""
    if not 0 < duration_s <= MAX_RUN_S:
        raise ValueError(f"a run lasts more than nothing and at most {MAX_RUN_S:g} s")
    hanging_a = accelerations(lasso, True)
    flying_a = accelerations(lasso, False)
    x, u = start(lasso)
    tap_step, throw_step = step_at(tap_s), step_at(throw_s)
    steps = round(duration_s / STEP_S)
    flying = False
    landed_s: float | None = None
    out: dict[str, list[float]] = {k: [] for k in ("t", "cx", "bottom")}
    for i in range(steps + 1):
        if i % SAMPLE_STEPS == 0:
            out["t"].append(i * STEP_S)
            out["cx"].append(centre_m(x)[0])
            out["bottom"].append(bottom_n(lasso, x))
        if i == steps:
            break
        if i == tap_step:
            u = tap(x, u, tap_x_m, tap_y_m)
        if i == throw_step:
            u = throw(u)
            flying = True
        x, u = rk4_second_order(flying_a if flying else hanging_a, x, u, STEP_S)
        if flying and landed(x):
            landed_s = (i + 1) * STEP_S
            break
    return LassoRun(
        t=tuple(out["t"]),
        centre_x_m=tuple(out["cx"]),
        bottom_n=tuple(out["bottom"]),
        landed_s=landed_s,
        x=tuple(x),
        u=tuple(u),
    )
