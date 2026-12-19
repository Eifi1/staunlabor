"""The chain fountain: a bead chain that pulls itself out of a beaker standing
``h₁`` above the floor and, on its way down, rises ``h₂`` above the beaker.

Steve Mould filmed it in 2013 ("self-siphoning beads"). Biggins and Warner
explained it (*Understanding the chain fountain*, Proc. R. Soc. A 470,
20130689, 2014; read from arXiv:1310.4056v2): the chain flows from the beaker
to the floor like a siphon, driven by the weight of the falling leg, and it
only rises above the beaker if the pile in the beaker pushes the links it sets
moving upwards. Biggins then wrote down how a fountain from a level beaker
grows (*Growth and shape of a chain fountain*, EPL 106, 44001, 2014; read from
arXiv:1401.5810v2).

**The steady fountain** (:func:`speed_m_s`, :func:`height_m`). The chain moves
at ``v`` along itself. Where it turns at the top, its tension alone bends it,
``T_C = λv²`` whatever the radius (BW eq. 0.1). The rising leg's tension grows
by its weight to the top, ``T_C = T_T + λgh₂`` (0.2), and so does the falling
leg's, ``T_C = T_F + λ(h₁ + h₂)g`` (0.3). Each instant ``λv·dt`` of chain is set
moving at ``v``: the tension above the pile and a push ``R`` from the pile give
it its momentum, ``T_T + R = λv²`` (0.4); at the floor a pull ``T_F`` slows the
chain on top of what the floor does. Both are ``λv²`` times a number of the
chain's, ``R = αλv²``, ``T_F = βλv²`` (0.5), and so ``h₂/h₁ = α/(1 − α − β)``,
``v² = h₁g/(1 − α − β)`` (0.6): without the push, ``α = 0``, there is no
fountain. Of the potential energy ``λgh₁`` a length of chain gives up, it keeps
``1/(2(1 − α − β))`` as kinetic energy (0.7); the classical pick-up, ``α = β =
0``, loses half. Energy caps ``α + β`` at ½.

**Where the push comes from** (:func:`link_alpha`). A link lying flat on the
pile and pulled up at one end rises and turns at once; its other end would go
down into the pile, which pushes back. For a rigid link of mass ``m``, length
``b`` and moment of inertia ``I`` about its middle, at the first moment of the
pick-up (BW eqs. 0.8–0.10), ``α = ½·(1 − I/(¼mb²))``. Biggins and Warner's
chain bends only over six beads, so a rigid link is three beads, ``I = mb²/6``,
``α = 1/6``, and with ``β`` small ``h₂ = h₁/5``. Fitted to the shapes and the
growth of fountains of their brass ball chain, Biggins (2014) found ``α =
0.12``, ``β = 0.11``: the page's chain.

**The start** (:func:`step`, :func:`run`). From a level beaker the fountain is
vertical; its rising leg moves at ``v₁``, its falling leg at ``v₂``, and while
it grows the two differ (Biggins 2014, eqs. 10–12): ``ḣ₂ = ½(v₁ − v₂)``,
``h₂v̇₁ = −gh₂ + ¼(v₁ + v₂)² − (1 − α)v₁²``, ``(h₁ + h₂)v̇₂ = −g(h₁ + h₂) +
¼(v₁ + v₂)² − βv₂²`` written with ``v̇₂`` downwards. They start from rest with
the chain's end on the floor, ``h₂ = v₁ = v₂ = 0``, where the rising leg's
equation is singular; the first step is its leading order, ``v₂ = gt``, ``v₁ =
Kgt``, ``h₂ = ¼(K − 1)gt²`` with ``2(1 − α)K² = K + 1`` (derived: the terms of
order ``t²`` of eq. 11), and the rest is classical Runge–Kutta every
millisecond, each step cut into as many equal ones as the rising leg's
stiffness asks (its rate ``|½(v₁ + v₂) − 2(1 − α)v₁|/h₂``, which grows as
``1/t`` at the start). The chain laid on the floor, ``∫v₂ dt``, and with it the
chain picked up, that plus ``2h₂`` (inextensible), tell when the beaker is
empty. Without a push the rising leg never forms and the chain slides over the
rim, ``h₁v̇ = gh₁ − (1 − β)v²``.

**The chain** (:class:`Fountain`). The page's: 1 m drop, α = 0.12, β = 0.11
(Biggins), 50 m long (Biggins and Warner's ball chain), 34 g a metre (assumed:
Pantaleone's ball chain of 4.4 mm beads, *Am. J. Phys.* 85, 414, 2017, Table
1, a size like Biggins and Warner's 4.5 mm), which sets only the forces. The
fountain rises 15.6 cm and the chain runs at 3.57 m/s.

**What it leaves out.** The beaker's tilt and width: a tilted beaker gives a
lower, wider arch, an inverted catenary (Biggins 2014), and the legs are
drawn apart, the model's are one vertical line. The pile sinking as the beaker
empties; the waves and tangles that make a real fountain flutter; the air's
drag, which Pantaleone suspects in chains slower than the model; how α and β
follow from a chain's links beyond the first moment of a pick-up. ``α`` above
naught but under a hundredth is refused: it raises less than 1 % of the drop
and would take the loop's smallest steps for nothing.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: The loop's step, its samples a second, and the longest run it takes.
STEP_S = 1e-3
SAMPLES_PER_S = 50
MOST_S = 300.0
#: A step is cut until the rising leg's rate times a cut is at most this.
CUT = 0.5
#: The mass of a metre of the page's ball chain (assumed: Pantaleone's 34.0 g/m).
LAMBDA_KG_M = 0.034
#: Biggins' fit for his brass ball chain, and the page's chain.
FIT_ALPHA = 0.12
FIT_BETA = 0.11
#: The smallest push above naught the loop takes.
LEAST_ALPHA = 0.01
#: I/(m·b²) of a rigid link of three equal beads, the middle one at its centre.
THREE_BEADS = 2 * (1 / 3) * 0.5**2


@dataclass(frozen=True)
class Fountain:
    #: h₁: from the top of the pile in the beaker to the floor.
    drop_m: float = 1.0
    #: α: the pile's push on the link set moving, over λv².
    alpha: float = FIT_ALPHA
    #: β: the floor's pull on the chain laid down, over λv².
    beta: float = FIT_BETA
    #: The chain's whole length; its end starts on the floor.
    chain_m: float = 50.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.drop_m) and 0.25 <= self.drop_m <= 10):
            raise ValueError("the beaker stands 0.25 to 10 m above the floor")
        if not (math.isfinite(self.alpha) and (self.alpha == 0 or LEAST_ALPHA <= self.alpha <= 0.5)):
            raise ValueError("the push α is naught or 0.01 to 0.5")
        if not (math.isfinite(self.beta) and 0 <= self.beta <= 0.5):
            raise ValueError("the floor's pull β is naught to 0.5")
        if self.alpha + self.beta > 0.5:
            raise ValueError("α + β is at most ½: the chain cannot gain more energy than it loses")
        if not (math.isfinite(self.chain_m) and 10 <= self.chain_m <= 200 and self.chain_m >= self.drop_m + 1):
            raise ValueError("the chain is 10 to 200 m long, a metre more than the drop at least")


@dataclass(frozen=True)
class Moment:
    """The fountain at ``t_s``: its height over the beaker, the rising and the
    falling leg's speeds, and the chain laid on the floor since the start."""

    t_s: float
    height_m: float
    rise_m_s: float
    fall_m_s: float
    fallen_m: float


@dataclass(frozen=True)
class FountainRun:
    """A run from the start, sampled ``SAMPLES_PER_S`` times a second, its last
    moment, and when the beaker was empty (``None`` if it was not)."""

    t_s: list[float]
    height_m: list[float]
    rise_m_s: list[float]
    fall_m_s: list[float]
    fallen_m: list[float]
    end: Moment
    empty_s: float | None


START = Moment(t_s=0.0, height_m=0.0, rise_m_s=0.0, fall_m_s=0.0, fallen_m=0.0)


def speed_m_s(f: Fountain) -> float:
    """``v = √(h₁g/(1 − α − β))``: the steady speed (BW eq. 0.6)."""
    return math.sqrt(f.drop_m * G / (1 - f.alpha - f.beta))


def height_m(f: Fountain) -> float:
    """``h₂ = h₁·α/(1 − α − β)``: the steady height over the beaker (BW eq. 0.6)."""
    return f.drop_m * f.alpha / (1 - f.alpha - f.beta)


def energy_share(f: Fountain) -> float:
    """``½v²/(gh₁) = 1/(2(1 − α − β))``: the share of the fall's energy kept (BW eq. 0.7)."""
    return 0.5 * speed_m_s(f) ** 2 / (G * f.drop_m)


def free_fall_m_s(f: Fountain) -> float:
    """``√(2gh₁)``: the speed a chain keeping all its energy would have."""
    return math.sqrt(2 * G * f.drop_m)


def link_alpha(share: float) -> float:
    """``α = ½·(1 − I/(¼mb²))`` for a rigid link with ``I = share·m·b²`` (BW eq. 0.10)."""
    if not (math.isfinite(share) and 0 <= share <= 0.25):
        raise ValueError("a link's I/(m·b²) is naught to ¼")
    return 0.5 * (1 - 4 * share)


def lead(alpha: float) -> float:
    """``K``, ``2(1 − α)K² = K + 1``: how much faster the rising leg starts than
    the falling one (derived from Biggins' eq. 11 at the start)."""
    return (1 + math.sqrt(1 + 8 * (1 - alpha))) / (4 * (1 - alpha))


def _rates(f: Fountain, y: tuple[float, float, float, float]) -> tuple[float, float, float, float]:
    """Biggins' eqs. 10–12, and the chain laid down: ``(ḣ₂, v̇₁, v̇₂, v₂)``."""
    h2, v1, v2, _ = y
    turn = 0.25 * (v1 + v2) ** 2
    fall = (G * (f.drop_m + h2) - turn + f.beta * v2 * v2) / (f.drop_m + h2)
    if f.alpha == 0:
        # No push: no rising leg, one speed.
        return (0.0, fall, fall, v2)
    rise = (-G * h2 + turn - (1 - f.alpha) * v1 * v1) / h2
    return (0.5 * (v1 - v2), rise, fall, v2)


def _rk4(f: Fountain, y: tuple[float, float, float, float], h: float) -> tuple[float, float, float, float]:
    k1 = _rates(f, y)
    k2 = _rates(f, (y[0] + h / 2 * k1[0], y[1] + h / 2 * k1[1], y[2] + h / 2 * k1[2], y[3] + h / 2 * k1[3]))
    k3 = _rates(f, (y[0] + h / 2 * k2[0], y[1] + h / 2 * k2[1], y[2] + h / 2 * k2[2], y[3] + h / 2 * k2[3]))
    k4 = _rates(f, (y[0] + h * k3[0], y[1] + h * k3[1], y[2] + h * k3[2], y[3] + h * k3[3]))
    return (
        y[0] + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
        y[1] + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
        y[2] + h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
        y[3] + h / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]),
    )


def cuts(f: Fountain, m: Moment) -> int:
    """Into how many equal parts the step from ``m`` is cut: one, or as many as
    the rising leg's stiffness asks."""
    if f.alpha == 0 or m.height_m == 0:
        return 1
    rate = abs(0.5 * (m.rise_m_s + m.fall_m_s) - 2 * (1 - f.alpha) * m.rise_m_s) / m.height_m
    return max(1, math.ceil(STEP_S * rate / CUT))


def step(f: Fountain, m: Moment) -> Moment:
    """One step of ``STEP_S``: the first by the leading order from rest, the
    rest by classical Runge–Kutta in :func:`cuts` parts."""
    n = round(m.t_s / STEP_S) + 1
    if n == 1:
        t, k = STEP_S, lead(f.alpha)
        return Moment(t, 0.25 * (k - 1) * G * t * t, k * G * t, G * t, 0.5 * G * t * t)
    parts = cuts(f, m)
    y = (m.height_m, m.rise_m_s, m.fall_m_s, m.fallen_m)
    for _ in range(parts):
        y = _rk4(f, y, STEP_S / parts)
    return Moment(n * STEP_S, y[0], y[1], y[2], y[3])


def picked_m(m: Moment) -> float:
    """The chain picked up from the beaker: what lies on the floor plus both legs' growth."""
    return m.fallen_m + 2 * m.height_m


def run(f: Fountain, duration_s: float = MOST_S) -> FountainRun:
    """The fountain from the start for ``duration_s``, or until the beaker is
    empty; when it is, the moment the chain picked up reached its length, by
    linear interpolation within the step."""
    if not (math.isfinite(duration_s) and 0 < duration_s <= MOST_S):
        raise ValueError(f"a run lasts more than naught and at most {MOST_S:g} s")
    every = round(1 / (SAMPLES_PER_S * STEP_S))
    last = round(duration_s / STEP_S)
    need = f.chain_m - f.drop_m
    m, empty = START, None
    samples: list[Moment] = [m]
    for n in range(1, last + 1):
        before = m
        m = step(f, m)
        if n % every == 0:
            samples.append(m)
        if picked_m(m) >= need:
            share = (need - picked_m(before)) / (picked_m(m) - picked_m(before))
            empty = before.t_s + share * STEP_S
            if n % every:
                samples.append(m)
            break
    return FountainRun(
        t_s=[s.t_s for s in samples],
        height_m=[s.height_m for s in samples],
        rise_m_s=[s.rise_m_s for s in samples],
        fall_m_s=[s.fall_m_s for s in samples],
        fallen_m=[s.fallen_m for s in samples],
        end=m,
        empty_s=empty,
    )


@dataclass(frozen=True)
class ChainFigures:
    #: v and h₂ once steady; the free fall's √(2gh₁) and v's share of it.
    speed_m_s: float
    height_m: float
    free_fall_m_s: float
    speed_share: float
    #: The share of the fall's energy the chain keeps, and loses.
    energy_share: float
    lost_share: float
    #: R = αλv², the pile's push; T_C = λv², the tension at the top; T_T = (1 − α)λv²,
    #: the tension over the pile; T_F = βλv², the floor's pull; λgh₂, the rising leg's weight.
    push_n: float
    top_n: float
    pot_n: float
    floor_n: float
    rising_weight_n: float
    #: √(h₁/g): the time the start takes, in its order.
    time_scale_s: float
    #: K: how much faster the rising leg starts than the falling one.
    lead: float


def figures(f: Fountain) -> ChainFigures:
    """The steady fountain's numbers, the page's chain at ``LAMBDA_KG_M``."""
    v, h2 = speed_m_s(f), height_m(f)
    flux = LAMBDA_KG_M * v * v
    share = energy_share(f)
    return ChainFigures(
        speed_m_s=v,
        height_m=h2,
        free_fall_m_s=free_fall_m_s(f),
        speed_share=v / free_fall_m_s(f),
        energy_share=share,
        lost_share=1 - share,
        push_n=f.alpha * flux,
        top_n=flux,
        pot_n=(1 - f.alpha) * flux,
        floor_n=f.beta * flux,
        rising_weight_n=LAMBDA_KG_M * G * h2,
        time_scale_s=math.sqrt(f.drop_m / G),
        lead=lead(f.alpha),
    )
