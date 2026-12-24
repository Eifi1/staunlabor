"""The chain falling on a scale: a chain hung with its lower end just touching
a scale's pan is let go, piles up on the pan, and the scale reads three times
the weight of what already lies there, until the last link lands and the
reading drops to the chain's weight.

**The ideal chain** (:func:`reading_n` with ``γ = 1``). Hamm and Géminard ("The
weight of a falling chain, revisited", *Am. J. Phys.* 78, 828, 2010; read from
arXiv:1005.2887): an inextensible, perfectly flexible chain of ``μ`` kg a metre
whose top has fallen ``x`` moves at ``v`` all along its hanging part; in a time
``Δt`` a length ``v·Δt`` hits the pan and stops, so the pan takes the momentum
``μ·v·Δt·v`` and pushes with ``f = μ·v²`` besides carrying the pile's weight:
``W = μ·g·x + μ·v²`` (their eq. 1). In free fall ``v² = 2·g·x``, so ``W =
3·μ·g·x``, "three times the weight of the deposited part" (eq. 2); the last link
lands after ``T = √(2L/g)`` with the reading at ``3·M·g``, and it drops to
``M·g``.

**A real chain** (:func:`speed_sq`, :func:`time_at`). Hamm and Géminard
measured a ball chain falling *faster* than a steel ball let go with it, its
top landing 38 ms early, and a peak "about 5.5 times the weight of the chain":
a real chain cannot bend more sharply than its links allow, it curls at the
pan, and the curl pulls the hanging part down with a tension ``Γ = (1 −
γ)·μ·ẏ²`` (eq. 11), the pan pushing only ``γ·μ·ẏ²`` (eq. 6), so ``ÿ = −g + (γ −
1)·ẏ²/y`` (eq. 5) and ``W = μ·(L − y)·g + γ·μ·ẏ²`` (eq. 7), ``y`` the hanging
part. ``γ = 1`` is the ideal chain; ``γ < 1`` since a chain cannot push; ``γ ≥
½`` since the fall cannot gain energy (their eq. 13), ``½`` the energy kept, the
fall then taking ``0.847·T``. Their ball chain: ``γ ≈ 0.83``, links of 4.46 mm,
1.898 m and 29.6 g. Corbin et al. (*New J. Phys.* 20, 053031, 2018) found ``γ =
0.88 ± 0.01`` for another ball chain, counted from a delay; Pantaleone (*Proc.
R. Soc. A* 475, 2019; arXiv:1910.02523) wrote the same law as ``α = 1 − γ``
and gave the fall time in closed form (his eq. 9).

**The last link** (derived). Eq. 5 makes the top's speed grow without bound as
``y`` goes to naught. Pantaleone (2019) notes that the tension "must vanish as y
goes to 0", as there is nothing left above to pull on, once "the mass of the
chain above the pivot point is comparable to the mass of a single sphere"; his
rod chain's tension (*Am. J. Phys.* 89, 267, 2021, eq. 11) has the form ``F =
α·λ·V²/(1 + γ'·m/M)``, ``m/M = s/z``. The engine takes that form with one link
``ℓ``: ``Γ = (1 − γ)·μ·ẏ²·y/(y + ℓ)``, so ``ÿ = −g − (1 − γ)·ẏ²/(y + ℓ)``. Still
linear in ``ẏ²`` as a function of ``y``, it integrates to ``ẏ² = 2g/(a + 1)·((L
+ ℓ)^(a+1)/(y + ℓ)^a − (y + ℓ))``, ``a = 2·(1 − γ)``: a chain ``ℓ`` longer under
Hamm and Géminard's law, stopped when its top is ``ℓ`` above the pan. At the
pan the tension is naught and the pan stops the last link alone, ``W = M·g +
μ·v²``. With ``ℓ`` a link the fall time moves by a few tenths of a millisecond
against eq. 5's; the reading in the last centimetres is the model's, measured
by nobody (Hamm and Géminard's sensor resolves 2 ms).

**The time** (:func:`time_at`): ``t(y) = ∫ dy/|ẏ|`` from ``L`` down to ``y``, in
``w = (y + ℓ)/(L + ℓ)``: from the top with ``w = 1 − s²``, which takes away the
start's ``1/√`` (the chain at rest), below ``w = ½`` with ``w = u^(2/(a+2))``,
which takes away the ``w^(a/2)`` at the foot; Simpson's rule on each piece. The
height at a moment by halving that time. The ideal chain in closed form.

**The page's chain** (:class:`Chain`): an ideal one of 1 m and 100 g, which lands
after 0.452 s with the scale at 300 g. Its other choice is Hamm and Géminard's
ball chain (``γ`` 0.83, links of 4.46 mm). The bound ``γ = ½`` is not offered:
with the energy kept, the last link would land at some 47 m/s.

**What it leaves out.** The links one by one (the pan sees a rain of blows;
Hamm and Géminard damped them with cotton wool); the pile's shape and height;
the curl's own momentum; the scale's spring and inertia (a kitchen scale
shows a smoothed reading); the air; the chain's stretch before it is let go;
Corbin et al.'s delay before the curl pulls; a chain dropped from a height.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: Hamm and Géminard's ball chain: a link's length, its fitted ``γ``, its length and mass.
BALL_LINK_M = 4.46e-3
BALL_GAMMA = 0.83
HG_LENGTH_M = 1.898
HG_MASS_KG = 29.6e-3
#: The bound where the fall keeps its energy.
BOUND_GAMMA = 0.5
#: The page's chains: ``γ`` and the link over which the curl's pull fades.
CHAINS: dict[str, tuple[float, float]] = {
    "ideal": (1.0, 0.0),
    "ball": (BALL_GAMMA, BALL_LINK_M),
}
#: The page's start: the ideal chain (:class:`Chain`'s defaults).
START_CHAIN = "ideal"

#: The engine's bounds: the chain's length and mass, its links.
LEAST_LENGTH_M = 0.1
MOST_LENGTH_M = 5.0
LEAST_MASS_KG = 1e-3
MOST_MASS_KG = 10.0
MOST_LINK_M = 0.05

#: Simpson's panels on each piece of the time integral (even), and the halvings
#: that find the height at a moment.
SIMPSON_N = 128
HALVINGS = 60
#: Where the time integral's two pieces meet, as a share of ``L + ℓ``.
W_MID = 0.5
#: The chart's samples: on ``y = L·(1 − s²)``, then a tail down to the pan.
SAMPLES = 120
TAIL = 24


@dataclass(frozen=True)
class Chain:
    #: L: the chain's length, hung with its foot on the pan.
    length_m: float = 1.0
    #: M: its mass.
    mass_kg: float = 0.1
    #: γ: the share of the stopping push the pan gives (1 an ideal chain).
    gamma: float = 1.0
    #: ℓ: the link over which the curl's pull fades as the last links land.
    link_m: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.length_m) and LEAST_LENGTH_M <= self.length_m <= MOST_LENGTH_M):
            raise ValueError(f"a chain is {LEAST_LENGTH_M:g} to {MOST_LENGTH_M:g} m long")
        if not (math.isfinite(self.mass_kg) and LEAST_MASS_KG <= self.mass_kg <= MOST_MASS_KG):
            raise ValueError(f"a chain weighs {LEAST_MASS_KG * 1000:g} g to {MOST_MASS_KG:g} kg")
        if not (math.isfinite(self.gamma) and BOUND_GAMMA <= self.gamma <= 1):
            raise ValueError("γ lies between ½ (the energy kept) and 1 (the ideal chain)")
        if not (math.isfinite(self.link_m) and 0 <= self.link_m <= MOST_LINK_M):
            raise ValueError(f"a link is naught to {MOST_LINK_M * 100:g} cm long")
        if self.gamma < 1 and self.link_m <= 0:
            raise ValueError("a chain whose curl pulls needs links: its pull fades over the last one")


def chain_of(kind: str, length_m: float = 1.0, mass_kg: float = 0.1) -> Chain:
    """One of the page's chains: ``ideal`` or ``ball`` (Hamm and Géminard's)."""
    if kind not in CHAINS:
        raise ValueError(f"no chain {kind!r}: ideal or ball")
    gamma, link = CHAINS[kind]
    return Chain(length_m=length_m, mass_kg=mass_kg, gamma=gamma, link_m=link)


def _height(c: Chain, y: float) -> None:
    if not (math.isfinite(y) and 0 <= y <= c.length_m):
        raise ValueError("the hanging part is naught to the whole chain")


def mu(c: Chain) -> float:
    """``μ = M/L``: kg a metre."""
    return c.mass_kg / c.length_m


def weight_n(c: Chain) -> float:
    """``M·g``: what the scale reads once the chain lies still."""
    return c.mass_kg * G


def free_s(c: Chain) -> float:
    """``T = √(2L/g)``: the fall of a body let go with the chain's top."""
    return math.sqrt(2 * c.length_m / G)


def _a(c: Chain) -> float:
    return 2 * (1 - c.gamma)


def speed_sq(c: Chain, y: float) -> float:
    """``ẏ²`` when ``y`` of the chain still hangs: ``2g/(a + 1)·((L + ℓ)^(a+1)/(y +
    ℓ)^a − (y + ℓ))``, for the ideal chain ``2g·(L − y)``."""
    _height(c, y)
    if c.gamma == 1:
        return 2 * G * (c.length_m - y)
    a, top, z = _a(c), c.length_m + c.link_m, y + c.link_m
    # Written as (L + ℓ)·((L + ℓ)/z)^a − z, which is naught at the top to the last bit.
    return max(0.0, 2 * G / (a + 1) * (top * (top / z) ** a - z))


def tension_n(c: Chain, y: float) -> float:
    """``Γ = (1 − γ)·μ·ẏ²·y/(y + ℓ)``: the curl's pull on the hanging part."""
    if c.gamma == 1:
        _height(c, y)
        return 0.0
    return (1 - c.gamma) * mu(c) * speed_sq(c, y) * y / (y + c.link_m)


def push_n(c: Chain, y: float) -> float:
    """What the pan pushes to stop the arriving links: ``μ·ẏ² − Γ``, ``γ·μ·ẏ²``
    while the curl pulls fully."""
    return mu(c) * speed_sq(c, y) - tension_n(c, y)


def pile_n(c: Chain, y: float) -> float:
    """``μ·g·(L − y)``: the weight of what lies on the pan."""
    _height(c, y)
    return mu(c) * G * (c.length_m - y)


def reading_n(c: Chain, y: float) -> float:
    """``W = μ·g·(L − y) + μ·ẏ² − Γ``: the scale while ``y`` still hangs."""
    return pile_n(c, y) + push_n(c, y)


def _simpson(f: Callable[[float], float], lo: float, hi: float) -> float:
    h = (hi - lo) / SIMPSON_N
    total = f(lo) + f(hi)
    for i in range(1, SIMPSON_N):
        total += (4 if i % 2 else 2) * f(lo + i * h)
    return total * h / 3


def _top(a: float) -> Callable[[float], float]:
    """The integrand from the top, ``w = 1 − s²``: ``2s·w^(a/2)/√(1 − w^(a+1))``,
    ``2/√(a + 1)`` at the start."""

    def f(s: float) -> float:
        if s == 0:
            return 2 / math.sqrt(a + 1)
        # 1 − (1 − s²)^(a+1) without the cancellation near the top.
        gone = -math.expm1((a + 1) * math.log1p(-s * s))
        return 2 * s * (1 - s * s) ** (a / 2) / math.sqrt(gone)

    return f


def _foot(a: float) -> Callable[[float], float]:
    """The integrand towards the pan, ``w = u^k``, ``k = 2/(a + 2)``: ``k/√(1 − u^(k(a+1)))``."""
    k = 2 / (a + 2)
    return lambda u: k / math.sqrt(1 - u ** (k * (a + 1)))


def time_at(c: Chain, y: float) -> float:
    """The time from the release until only ``y`` of the chain hangs."""
    _height(c, y)
    if c.gamma == 1:
        return math.sqrt(2 * (c.length_m - y) / G)
    a, top = _a(c), c.length_m + c.link_m
    w = (y + c.link_m) / top
    scale = math.sqrt(top * (a + 1) / (2 * G))
    if w >= W_MID:
        return scale * _simpson(_top(a), 0.0, math.sqrt((c.length_m - y) / top))
    k = 2 / (a + 2)
    upper = _simpson(_top(a), 0.0, math.sqrt(1 - W_MID))
    return scale * (upper + _simpson(_foot(a), w ** (1 / k), W_MID ** (1 / k)))


def fall_s(c: Chain) -> float:
    """When the last link lands."""
    return time_at(c, 0.0)


def height_at(c: Chain, t: float) -> float:
    """How much of the chain still hangs ``t`` after the release: the ideal
    chain's ``L − g·t²/2``, a real one's by halving :func:`time_at`."""
    if not math.isfinite(t):
        raise ValueError("a moment is a finite time")
    if t <= 0:
        return c.length_m
    if c.gamma == 1:
        return max(0.0, c.length_m - G * t * t / 2)
    if t >= fall_s(c):
        return 0.0
    lo, hi = 0.0, c.length_m
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if time_at(c, mid) > t:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


@dataclass(frozen=True)
class Moment:
    #: y: what still hangs; the top's speed downwards; whether the last link has landed.
    hanging_m: float
    speed_m_s: float
    landed: bool
    #: The scale's reading, the pile's weight and the pan's push, N.
    reading_n: float
    pile_n: float
    push_n: float
    #: A ball let go with the chain's top: its height over the pan.
    ball_m: float


def moment(c: Chain, t: float) -> Moment:
    """The chain ``t`` after the release; at rest before, on the pan after."""
    ball = max(0.0, c.length_m - G * max(t, 0.0) ** 2 / 2) if math.isfinite(t) else 0.0
    y = height_at(c, t)
    if t > 0 and (y <= 0 or t >= fall_s(c)):
        rest = weight_n(c)
        return Moment(0.0, 0.0, True, rest, rest, 0.0, ball)
    return Moment(y, math.sqrt(speed_sq(c, y)), False, reading_n(c, y), pile_n(c, y), push_n(c, y), ball)


@dataclass(frozen=True)
class Samples:
    #: Along the fall to the last link: the time, the reading, the pile's weight
    #: and the pan's push, each in the chain's weights.
    t_s: list[float]
    reading: list[float]
    pile: list[float]
    push: list[float]


def samples(c: Chain) -> Samples:
    """The fall, sampled at ``y = L·(1 − s²)`` and then in a tail to the pan."""
    n, length = SAMPLES, c.length_m
    heights = [length * (1 - (i / n) ** 2) for i in range(n)]
    last = heights[-1]
    heights += [last * (1 - j / TAIL) ** 2 for j in range(1, TAIL + 1)]
    weight = weight_n(c)
    return Samples(
        t_s=[time_at(c, y) for y in heights],
        reading=[reading_n(c, y) / weight for y in heights],
        pile=[pile_n(c, y) / weight for y in heights],
        push=[push_n(c, y) / weight for y in heights],
    )


@dataclass(frozen=True)
class ChainScaleFigures:
    #: μ, kg/m; M·g, N; what the scale shows at rest, g.
    mu_kg_m: float
    weight_n: float
    rest_g: float
    #: The free fall's time, the last link's, how much earlier, and their ratio.
    free_s: float
    fall_s: float
    early_s: float
    share: float
    #: The last link's speed, and a body's in free fall from the top.
    end_speed_m_s: float
    free_speed_m_s: float
    #: The reading as the last link lands: N, in the chain's weights, in grams.
    end_n: float
    end_weights: float
    end_g: float
    #: The reading over the pile's weight when half the chain lies on the pan.
    half_ratio: float
    #: A ball let go with the top: how high over the pan as the last link lands.
    ball_gap_m: float


def figures(c: Chain) -> ChainScaleFigures:
    """The page's numbers for ``c``."""
    weight, fall, free = weight_n(c), fall_s(c), free_s(c)
    end = reading_n(c, 0.0)
    half = c.length_m / 2
    return ChainScaleFigures(
        mu_kg_m=mu(c),
        weight_n=weight,
        rest_g=c.mass_kg * 1000,
        free_s=free,
        fall_s=fall,
        early_s=free - fall,
        share=fall / free,
        end_speed_m_s=math.sqrt(speed_sq(c, 0.0)),
        free_speed_m_s=math.sqrt(2 * G * c.length_m),
        end_n=end,
        end_weights=end / weight,
        end_g=end / G * 1000,
        half_ratio=reading_n(c, half) / pile_n(c, half),
        ball_gap_m=max(0.0, c.length_m - G * fall * fall / 2),
    )
