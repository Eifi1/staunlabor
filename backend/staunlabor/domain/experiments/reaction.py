"""The pulsing reaction: the Belousov–Zhabotinsky reaction as the Oregonator.

The exhibit is a dish of a clear solution that turns from red to blue and back
by itself, again and again; in a thin layer, blue rings and spirals spread out.
Bromate oxidises malonic acid, and a metal catalyst (ferroin: red when reduced,
blue when oxidised) switches back and forth on the way.

**The model** is the Oregonator of Field and Noyes (1974), five steps of the
Field–Kőrös–Noyes mechanism, in the scaled form Field writes it (Scholarpedia
2(5):1386, Eqs. (4)–(6)) and with Tyson and Fife's reduction (Eqs. (7)–(9)):
bromide ``y`` follows its steady value ``f·z/(q + x)``, which leaves

    ε·dx/dτ = x·(1 − x) − f·z·(x − q)/(x + q),    dz/dτ = x − z,

``x`` the autocatalytic HBrO₂, ``z`` the oxidised catalyst (the colour), ``f``
the stoichiometric factor of the organic step, the one knob. ``ε``, ``q`` and
the time ``τ = k_c·B·t`` follow from Field's rate constants and concentrations
(Scholarpedia, Fig. 2: bromate 0.06 M, malonic acid 0.02 M, 0.8 M acid,
``k_c`` = 1/(M·s)): ``ε`` = 9.92·10⁻³ (Field rounds it to 9.90·10⁻³),
``q`` = 7.62·10⁻⁵, and one ``τ`` is 50 s.

**The eigenvalues decide.** The mix has one resting state, ``z = x`` with
``x`` from a quadratic (:func:`steady_x`). Where the Jacobian there has a
positive trace (its determinant is positive throughout) a deviation grows and
the mix cannot rest: it oscillates, between two Hopf points in ``f``
(:func:`onset`), 0.505 and 2.397 at Field's numbers; outside it rests, oxidised
(blue) below and reduced (red) above.

**The numerics.** The equations are stiff: on the low branch ``x`` settles up
to 180 000 times faster than ``z`` changes (``|∂ẋ/∂x|`` per τ, ``z``'s own rate
being 1), and classical Runge–Kutta, stable only while ``h·|λ| < 2.79``, would
need steps under 1.5·10⁻⁵ ``τ`` there. The engine steps by implicit Euler, stable
at any step: each step solves ``ε(x₁ − x₀) = h·R(x₁, z₁)``, ``z₁`` linear in
``x₁``, which times ``x₁ + q`` is a cubic, convex on ``x ≥ 0`` and negative at
0 while ``h < ε``: one positive root, which Newton's method reaches from above
without overshooting (:func:`implicit_step`). Implicit Euler is first order:
at the page's step, 2.5·10⁻⁴ ``τ``, its period runs 1.2·10⁻⁴ short.

**The thin layer** (:class:`Layer`) is the same two equations on a grid of
cells with diffusion between them, each cell's reaction stepped as the beaker
is and the diffusion explicitly between (one split step). Its ε and q are not
Field's but 0.05 and 0.002, and it is set past the upper Hopf point (f = 2.5),
so it rests until a spot is oxidised: a front's width against the wave's
length goes about as ε, and at Field's ε a grid a phone can step sixty times a
second would show neither.

**What it leaves out.** Bromide's own pace (``y`` in Eq. (5)): at Field's
numbers its relaxation, ``(q + x)/ε'``, is not much faster than ``z`` on the low
branch, and the full three equations swing 4 % slower (7.74 against 7.45 τ);
the catalyst's total (``z`` is not bounded by it, Field's Eqs. (10)–(12)); the
reagents used up over the hours; in the layer, the dish's depth, the air above
it, and gas bubbles. The colour is a picture of ``z``: blue in proportion to
``4·f·z``, the share of ``z`` at the top of a swing (``1/(4f)``, where ``x``
falls back), and red for the rest.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

# ── Field's numbers (Scholarpedia, "Oscillation", Fig. 2) ────────────────────

#: The rate constants of steps (a)–(d) at [H⁺] = 0.8 M, in 1/(M·s).
K1 = 1.28
K2 = 2.4e6
K3 = 33.6
K4 = 2400.0
#: Bromate (A) and malonic acid (B), mol per litre.
BROMATE_M = 0.06
MALONIC_M = 0.02

#: ``q = 2·k₁·k₄/(k₂·k₃)``: the bromide step's weight against the
#: autocatalysis, the same at any acidity and ``k_c``.
Q = 2 * K1 * K4 / (K2 * K3)

#: The step of the beaker's time loop, in τ: a fortieth of ε at Field's numbers.
STEP_TAU = 2.5e-4
#: How often a run is sampled, in τ.
SAMPLE_TAU = 0.01
#: The start: the resting state, ``x`` raised by this share (Field's Fig. 1
#: "originates at the unstable steady state").
NUDGE = 1e-3
#: ``x`` rising through this is a flash: the jump to the oxidising branch.
FLASH_X = 0.1
#: The longest run the engine takes, in τ.
MAX_TAU = 100.0

#: The stoichiometric factors the engine takes, and those the onset is
#: looked for in.
F_LEAST = 0.1
F_MOST = 4.0
#: The scan for the onset: the factor's grid before the bisection.
_SCAN_STEP = 0.01


@dataclass(frozen=True)
class Reaction:
    """The stirred beaker: Field's recipe, the stoichiometric factor ``f`` and
    the organic step's rate constant ``k_c``."""

    #: The stoichiometric factor of step (e): bromide made per oxidised
    #: catalyst reduced, the knob that switches the oscillation.
    f: float = 1.0
    #: ``k_c`` in 1/(M·s): the organic step's rate, which sets ``ε`` and the
    #: time scale.
    kc: float = 1.0

    def __post_init__(self) -> None:
        if not F_LEAST <= self.f <= F_MOST:
            raise ValueError(f"f lies between {F_LEAST:g} and {F_MOST:g}")
        if not 1e-6 <= self.kc <= 10:
            raise ValueError("k_c lies between 10⁻⁶ and 10 per molar second")


def epsilon(r: Reaction) -> float:
    """``ε = k_c·B/(k₃·A)``: how much slower the catalyst is than HBrO₂."""
    return r.kc * MALONIC_M / (K3 * BROMATE_M)


def tau_s(r: Reaction) -> float:
    """One ``τ`` in seconds: ``1/(k_c·B)``."""
    return 1 / (r.kc * MALONIC_M)


def rates(f: float, eps: float, q: float, x: float, z: float) -> tuple[float, float]:
    """``(dx/dτ, dz/dτ)``, Eqs. (8)–(9)."""
    return (x * (1 - x) - f * z * (x - q) / (x + q)) / eps, x - z


def steady_x(f: float, q: float) -> float:
    """The resting state's ``x`` (and ``z``): the positive root of
    ``x² + (f + q − 1)·x − q·(1 + f) = 0``, written so that no digits cancel
    where ``f > 1`` makes it small."""
    b = 1 - f - q
    c = 4 * q * (1 + f)
    s = math.sqrt(b * b + c)
    return (b + s) / 2 if b >= 0 else c / (2 * (s - b))


def jacobian(f: float, eps: float, q: float) -> tuple[float, float, float, float]:
    """The Jacobian at the resting state, ``(∂ẋ/∂x, ∂ẋ/∂z, ∂ż/∂x, ∂ż/∂z)``."""
    x = steady_x(f, q)
    return (
        (1 - 2 * x - 2 * q * f * x / ((x + q) * (x + q))) / eps,
        -f * (x - q) / ((x + q) * eps),
        1.0,
        -1.0,
    )


def eigenvalues(f: float, eps: float, q: float) -> tuple[tuple[float, float], tuple[float, float]]:
    """The Jacobian's two eigenvalues as ``(re, im)``, the larger real part
    first: ``(T ± √(T² − 4D))/2`` from its trace ``T`` and determinant ``D``."""
    a, b, c, d = jacobian(f, eps, q)
    tr = a + d
    det = a * d - b * c
    disc = tr * tr - 4 * det
    if disc >= 0:
        s = math.sqrt(disc)
        return ((tr + s) / 2, 0.0), ((tr - s) / 2, 0.0)
    w = math.sqrt(-disc) / 2
    return (tr / 2, w), (tr / 2, -w)


def growth(r: Reaction) -> float:
    """The larger real part, per τ: positive where the beaker cannot rest."""
    return eigenvalues(r.f, epsilon(r), Q)[0][0]


def _trace(f: float, eps: float) -> float:
    a, _, _, d = jacobian(f, eps, Q)
    return a + d


def onset(r: Reaction) -> tuple[float, float] | None:
    """The two Hopf points at ``r``'s ``k_c``: the factors between which the
    trace at the resting state is positive, found on a grid and bisected to the
    last digit; ``None`` where it is negative throughout."""
    eps = epsilon(r)
    n = round((F_MOST - F_LEAST) / _SCAN_STEP)
    grid = [F_LEAST + i * _SCAN_STEP for i in range(n + 1)]
    signs = [_trace(f, eps) > 0 for f in grid]
    if not any(signs):
        return None
    first = signs.index(True)
    last = len(signs) - 1 - signs[::-1].index(True)
    if first == 0 or last == len(grid) - 1:
        raise ValueError("the beaker oscillates at the edge of the factors looked at")

    def bisect(lo: float, hi: float) -> float:
        # ``lo`` on the trace's negative side, ``hi`` on its positive one.
        up = _trace(hi, eps) > 0
        while True:
            mid = (lo + hi) / 2
            if mid in (lo, hi):
                return mid
            if (_trace(mid, eps) > 0) == up:
                hi = mid
            else:
                lo = mid

    return bisect(grid[first - 1], grid[first]), bisect(grid[last + 1], grid[last])


def implicit_step(f: float, eps: float, q: float, x0: float, z0: float, h: float) -> tuple[float, float]:
    """One implicit Euler step of Eqs. (8)–(9): ``x₁``, ``z₁`` with
    ``ε(x₁ − x₀) = h·R(x₁, z₁)`` and ``z₁ = (z₀ + h·x₁)/(1 + h)``.

    Times ``x₁ + q`` the first is the cubic ``c₃x³ + c₂x² + c₁x + c₀``, ``c₃ =
    h``; with ``h < ε`` it is convex on ``x ≥ 0`` and ``c₀ < 0``, so it has one
    positive root. Newton's method from any point above it comes down to it
    without overshooting, and stops where a step no longer lowers ``x``; from
    ``x₀`` below it, one Newton step lands above (the tangent lies under a
    convex curve), and where the slope at ``x₀`` is not yet positive the
    search starts at ``max(1, x₀)``, above the root for any ``x₀``.
    """
    a = z0 / (1 + h)
    b = h / (1 + h)
    c3 = h
    c2 = eps - h + h * q + h * f * b
    c1 = -eps * x0 + q * eps - q * h + h * f * (a - b * q)
    c0 = -(eps * x0 * q + h * f * a * q)
    x = x0
    p = ((c3 * x + c2) * x + c1) * x + c0
    if p < 0:
        d = (3 * c3 * x + 2 * c2) * x + c1
        x = x - p / d if d > 0 else max(1.0, x0)
    for _ in range(100):
        p = ((c3 * x + c2) * x + c1) * x + c0
        d = (3 * c3 * x + 2 * c2) * x + c1
        nxt = x - p / d
        if not nxt < x:
            break
        x = nxt
    return x, a + b * x


def _check_step(f: float, eps: float, h: float) -> None:
    # The cubic's convexity, and so its one root: c₂ > 0 needs h below ε by
    # the margin the factor's term takes.
    if not 0 < h * (1 + f * h / (1 + h)) < eps:
        raise ValueError("implicit Euler's step must stay below ε")


@dataclass(frozen=True)
class Beaker:
    """A run of the stirred beaker, sampled every :data:`SAMPLE_TAU`."""

    #: In τ.
    t_tau: tuple[float, ...]
    x: tuple[float, ...]
    z: tuple[float, ...]
    #: When ``x`` rose through :data:`FLASH_X`, in τ.
    flashes_tau: tuple[float, ...]


def start(r: Reaction) -> tuple[float, float]:
    """The resting state, ``x`` raised by :data:`NUDGE`."""
    xs = steady_x(r.f, Q)
    return xs * (1 + NUDGE), xs


def run(r: Reaction, duration_tau: float, step_tau: float = STEP_TAU) -> Beaker:
    """The beaker from :func:`start`, stepped by :func:`implicit_step`."""
    if not 0 < duration_tau <= MAX_TAU:
        raise ValueError(f"a run lasts more than nothing and at most {MAX_TAU:g} τ")
    eps = epsilon(r)
    _check_step(r.f, eps, step_tau)
    x, z = start(r)
    steps = round(duration_tau / step_tau)
    every = max(1, round(SAMPLE_TAU / step_tau))
    out_t: list[float] = []
    out_x: list[float] = []
    out_z: list[float] = []
    flashes: list[float] = []
    for i in range(steps + 1):
        if i % every == 0:
            out_t.append(i * step_tau)
            out_x.append(x)
            out_z.append(z)
        if i < steps:
            nx, nz = implicit_step(r.f, eps, Q, x, z, step_tau)
            if x < FLASH_X <= nx:
                flashes.append((i + (FLASH_X - x) / (nx - x)) * step_tau)
            x, z = nx, nz
    return Beaker(t_tau=tuple(out_t), x=tuple(out_x), z=tuple(out_z), flashes_tau=tuple(flashes))


def period_tau(beaker: Beaker) -> float | None:
    """The last gap between two flashes, in τ; ``None`` before the second."""
    f = beaker.flashes_tau
    return f[-1] - f[-2] if len(f) >= 2 else None


def behaviour(r: Reaction, beaker: Beaker) -> str:
    """What the beaker does in ``beaker``, a run from :func:`start`:
    ``"flashing"`` where it flashed at least twice, ``"resting"`` where it did
    not and the resting state is stable, ``"starting"`` where the resting
    state is unstable but the run ends before its second flash."""
    if len(beaker.flashes_tau) >= 2:
        return "flashing"
    return "resting" if growth(r) <= 0 else "starting"


def blue_share(f: float, z: float) -> float:
    """How blue the mix looks, 0 (red) to 1: ``4·f·z``, the share of the
    oxidised catalyst at the top of a swing, ``1/(4f)``."""
    return min(1.0, max(0.0, 4 * f * z))


# ── the thin layer ───────────────────────────────────────────────────────────

#: The layer's own ε, q and factor: rests until a spot is oxidised.
LAYER_EPSILON = 0.05
LAYER_Q = 0.002
LAYER_F = 2.5
#: Cells across the dish, and a cell's width in the model's unit of length
#: (diffusion constant 1).
LAYER_CELLS = 100
LAYER_CELL = 0.4
#: The layer's step, in its τ: under a quarter of a cell's width squared,
#: where the explicit diffusion between cells stays stable.
LAYER_STEP = 0.03
#: A tap oxidises the cells within this many cells' widths of it: ``x`` set to
#: :data:`POKE_X`.
POKE_RADIUS = 3.0
POKE_X = 0.8
#: A wipe sets the cells within this radius back to the resting state: a
#: drag sweeps a band 16 cells wide. A band of 8 heals (the fronts on either
#: side meet across it again), one of 16 cut through a ring that has spread
#: to 2.5 τ leaves ends that curl up and keep turning.
WIPE_RADIUS = 8.0


@dataclass(frozen=True)
class Layer:
    """The thin layer: a round dish of ``cells × cells`` cells."""

    cells: int = LAYER_CELLS
    f: float = LAYER_F
    epsilon: float = LAYER_EPSILON
    q: float = LAYER_Q
    cell: float = LAYER_CELL
    step: float = LAYER_STEP

    def __post_init__(self) -> None:
        if not 4 <= self.cells <= 400:
            raise ValueError("the dish is 4 to 400 cells across")
        if not self.step / (self.cell * self.cell) <= 0.25:
            raise ValueError("the explicit diffusion needs a step under a quarter of a cell squared")
        _check_step(self.f, self.epsilon, self.step)


@dataclass
class LayerState:
    """The layer's ``x`` and ``z``, row by row; ``inside`` marks the dish."""

    x: list[float]
    z: list[float]
    inside: list[bool] = field(repr=False)
    #: In the layer's τ.
    t: float = 0.0


def layer_start(layer: Layer) -> LayerState:
    """Every cell of the dish at rest; the cells outside it at 0, never stepped."""
    n = layer.cells
    rest = steady_x(layer.f, layer.q)
    half = n / 2
    inside = [
        (i + 0.5 - half) * (i + 0.5 - half) + (j + 0.5 - half) * (j + 0.5 - half) <= half * half
        for i in range(n)
        for j in range(n)
    ]
    return LayerState(x=[rest if c else 0.0 for c in inside], z=[rest if c else 0.0 for c in inside], inside=inside)


def layer_step(layer: Layer, state: LayerState) -> None:
    """One step, in place: diffusion between neighbouring cells of the dish
    (none across its rim), explicit; then each cell's reaction, implicit."""
    n = layer.cells
    x, z, inside = state.x, state.z, state.inside
    k = layer.step / (layer.cell * layer.cell)
    dx = [0.0] * (n * n)
    dz = [0.0] * (n * n)
    for i in range(n):
        for j in range(n):
            c = i * n + j
            if not inside[c]:
                continue
            sx = 0.0
            sz = 0.0
            for m in (
                c - n if i > 0 else -1,
                c + n if i < n - 1 else -1,
                c - 1 if j > 0 else -1,
                c + 1 if j < n - 1 else -1,
            ):
                if m >= 0 and inside[m]:
                    sx += x[m] - x[c]
                    sz += z[m] - z[c]
            dx[c] = sx
            dz[c] = sz
    for c in range(n * n):
        if inside[c]:
            x[c], z[c] = implicit_step(layer.f, layer.epsilon, layer.q, x[c] + k * dx[c], z[c] + k * dz[c], layer.step)
    state.t += layer.step


def _disc(layer: Layer, state: LayerState, row: float, col: float, radius: float) -> list[int]:
    n = layer.cells
    return [
        i * n + j
        for i in range(n)
        for j in range(n)
        if state.inside[i * n + j]
        and (i + 0.5 - row) * (i + 0.5 - row) + (j + 0.5 - col) * (j + 0.5 - col) <= radius * radius
    ]


def layer_poke(layer: Layer, state: LayerState, row: float, col: float) -> None:
    """A tap at ``(row, col)``, in cells from the corner: the spot oxidised."""
    for c in _disc(layer, state, row, col, POKE_RADIUS):
        state.x[c] = POKE_X


def layer_wipe(layer: Layer, state: LayerState, row: float, col: float) -> None:
    """A wipe at ``(row, col)``: the spot back at rest, ready to be excited."""
    rest = steady_x(layer.f, layer.q)
    for c in _disc(layer, state, row, col, WIPE_RADIUS):
        state.x[c] = rest
        state.z[c] = rest
