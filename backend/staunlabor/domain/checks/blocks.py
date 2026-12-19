"""Two blocks count π, checked: the hits with equal blocks against Galperin's
three; with a hundred times the mass against his 31 and MathWorld's
``⌈π/θ⌉ − 1``; with a million times against MathWorld's and Brown's 3141; the
light block's speed after the first hit against Wikipedia's elastic collision;
the moment of the last hit at a hundred times against Galperin's unfolded path
(derived); and the hits with a little loss against Wikipedia's coefficient of
restitution applied hit by hit (derived).

The task's reference was Galperin 2003, read in full from the journal's PDF:
his procedure (two balls, the small one between the wall and the big one, the
big one pushed), his counts 3, 31 and 314, the wedge ``tan α = √(m/M)``, the
count ``[π/α]`` and its exceptions; MathWorld's "Galperin's Billiards" (2026)
states the count as ``⌈π/θ⌉ − 1``, which takes in the equal masses, where
``π/θ`` is whole; Brown's *Playing Pool with |ψ⟩* (*Quantum* 4, 357, 2020)
gives the counts at 100, 10⁶ and 10²⁰ and the turn by ``2θ`` a lap. Aretxabaleta
et al. (*Mathematics* 8, 509, 2020) were read and are not quoted: their
``int[π/β]`` gives 4 for equal masses, where the hits are 3. No source fetched
gives the count with losses: that case is derived.

There is no time loop: the page draws the browser port (``simulate/blocks.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`~staunlabor.domain.experiments.pi_blocks.run`, the hits the page
counts. The expected values are the sources' formulas worked by hand, never the
engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pi_blocks as engine

_URL_GALPERIN = "https://doi.org/10.1070/RD2003v008n04ABEH000252"
_CITE_GALPERIN = "G. Galperin, “Playing pool with π (the number π from a billiard point of view)”, Regular and "
_CITE_GALPERIN += "Chaotic Dynamics 8 (2003) 375–394"
_URL_MATHWORLD = "https://mathworld.wolfram.com/GalperinsBilliards.html"
_URL_BROWN = "https://doi.org/10.22331/q-2020-11-02-357"
_CITE_BROWN = "A. R. Brown, “Playing Pool with |ψ⟩: from Bouncing Billiards to Quantum Search”, Quantum 4, 357 "
_CITE_BROWN += "(2020)"

_EQUAL = Source(
    cite=f"{_CITE_GALPERIN}, §3, p. 377",
    url=_URL_GALPERIN,
    quote="Then the moving ball hits the wall and reflects from it. The ball’s velocity changes to the opposite one "
    "and, after that, it passes through the “transparent” ball and goes to infinity. As you can see, the total number "
    "of hits in the system with M = m is 3: two collisions and one reflection. Thus, Π(0) = 3.",
)
_PROCEDURE = Source(
    cite=f"{_CITE_GALPERIN}, §2, pp. 376–377",
    url=_URL_GALPERIN,
    quote="1. Let N be a fixed positive whole number. Take two billiard balls with the ratio of their masses "
    "M/m = 100^N. 2. Put the small ball, m, between the wall at the origin and the big ball, M. 3. Push the big ball "
    "towards the small ball very fast. 4. Calculate the total number of hits in the system: the number of collisions "
    "between the balls plus the number of reflections of the small ball from the wall.",
)
_DIGITS = Source(
    cite=f"{_CITE_GALPERIN}, §3, p. 377",
    url=_URL_GALPERIN,
    quote="In what follows, the number of hits, Π, is 31 (two first digits of π) and 314 (three digits of π) for, "
    "respectively, M = 100m and M = 100²m, i.e., Π(1) = 31 and Π(2) = 314.",
)
_WEDGE = Source(
    cite=f"{_CITE_GALPERIN}, §6, p. 382, and §7, Lemma 2, p. 385",
    url=_URL_GALPERIN,
    quote="The linear transformation T maps the 45° angle AOB into the angle α = AOB satisfying tan α = X/Y = "
    "√m·x/(√M·y) = √(m/M) … (c) If the initial billiard ray is parallel to one side of the angle α, then the total "
    "number of reflections for this particular trajectory is one fewer than the maximum (i.e., equals π/α − 1 if "
    "π/α ∈ Z and [π/α] if π/α ∉ Z).",
)
_MATHWORLD = Source(
    cite="E. W. Weisstein, “Galperin’s Billiards”, MathWorld (2026)",
    url=_URL_MATHWORLD,
    quote="In the scaled coordinates (√m x, √M y), the wall and mutual collisions correspond to the two boundary "
    "rays of a wedge of angle θ = tan⁻¹(√(m/M)). … It crosses exactly the successive boundary rays at angles kθ < π "
    "for positive integers k. The total collision count is therefore N = ⌈π/θ⌉ − 1, where ⌈x⌉ is the ceiling "
    "function (Galperin 2003). … For example, the count is exactly 3141 when M/m = 10⁶.",
)
_BROWN = Source(
    cite=f"{_CITE_BROWN}, §1, eqs. (1.2)–(1.4)",
    url=_URL_BROWN,
    quote="If the left ball is much heavier than the right, then it is harder to slow down and reverse. The heavier "
    "the left ball, the more collisions are needed, M = 100 → #collisions = 31 (1.2) M = 10⁶ → #collisions = 3141 "
    "(1.3) M = 10²⁰ → #collisions = 31415926535 (1.4)",
)
_ELASTIC = Source(
    cite="Wikipedia, “Elastic collision”, §One-dimensional Newtonian",
    url="https://en.wikipedia.org/wiki/Elastic_collision",
    quote="These equations may be solved directly to find v_A2, v_B2 when v_A1, v_B1 are known: v_A2 = "
    "(m_A − m_B)/(m_A + m_B) v_A1 + 2m_B/(m_A + m_B) v_B1, v_B2 = 2m_A/(m_A + m_B) v_A1 + (m_B − m_A)/(m_A + m_B) v_B1.",
)
_UNFOLDED = Source(
    cite=f"{_CITE_GALPERIN}, §8, p. 386",
    url=_URL_GALPERIN,
    quote="Indeed, the first segment of the billiard trajectory is directed down to the X-axis, hence parallel to the "
    "Y-axis, because the small ball was at rest at the very beginning of the process. Therefore the ray k — the "
    "unfolding of the billiard trajectory γ and hence the extension of the first, vertical, segment of γ — is "
    "parallel to the Y-axis.",
)
_INELASTIC = Source(
    cite="Wikipedia, “Inelastic collision”, §Formula",
    url="https://en.wikipedia.org/wiki/Inelastic_collision",
    quote="In a center of momentum frame the formulas reduce to: v_a = −C_R u_a, v_b = −C_R u_b … C_R is the "
    "coefficient of restitution; if it is 1 we have an elastic collision; if it is 0 we have a perfectly inelastic "
    "collision",
)
_WALL = Source(
    cite="Wikipedia, “Coefficient of restitution”",
    url="https://en.wikipedia.org/wiki/Coefficient_of_restitution",
    quote="For an object bouncing off a stationary target, e is defined as the ratio of the object's rebound speed "
    "after the impact to that prior to impact: e = v/u",
)

#: The page's blocks: the light one 0.5 m from the wall, the heavy one 0.5 m
#: beyond it, coming at 0.5 m/s; written out again by hand.
_LIGHT_AT_M = 0.5
_GAP_M = 0.5
_SPEED_M_S = 0.5


def _setting(ratio: float, restitution: float = 1.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the mass ratio and the loss, the page's push."""
    return {"ratio": ratio, "speed_m_s": _SPEED_M_S, "restitution": restitution}


def _counted(ratio: float, restitution: float = 1.0) -> float:
    """The hits the page counts for these blocks, stepped by the engine."""
    course = engine.run(engine.Blocks(ratio=ratio, speed_m_s=_SPEED_M_S, restitution=restitution))
    return float(len(course.times_s))


def _ceiling_count(ratio: float) -> float:
    """MathWorld's ``⌈π/θ⌉ − 1``, ``θ = tan⁻¹ √(m/M)``, for a ratio whose ``π/θ`` is not whole."""
    return float(math.ceil(math.pi / math.atan(math.sqrt(1 / ratio))) - 1)


def _last_hit_s(ratio: float) -> float:
    """Galperin's unfolded path: scaled by ``√m`` and ``√M`` the two places
    move on one straight line, ``X = √m·a``, at the speed ``√M·V₀``; the k-th hit
    is where it crosses the k-th of the unfolded wedges' rays, at the angle
    ``k·θ`` from the Y axis, ``Y = √m·a·cot(k·θ)``; the last is the largest
    ``k`` with ``k·θ < π``."""
    theta = math.atan(math.sqrt(1 / ratio))
    k = math.ceil(math.pi / theta) - 1
    start_y = math.sqrt(ratio) * (_LIGHT_AT_M + _GAP_M)
    crossing_y = _LIGHT_AT_M / math.tan(k * theta)
    return (start_y - crossing_y) / (math.sqrt(ratio) * _SPEED_M_S)


def _lossy_hits(ratio: float, e: float) -> float:
    """The hits with a loss, hit by hit: between the blocks, in their centre of
    momentum, each speed turned round times ``e`` (Wikipedia's ``v_a = −C_R·u_a``);
    at the wall, the light block's speed back times ``e``; until the light
    block leaves the wall no faster than the heavy one."""
    light, heavy, hits = 0.0, -_SPEED_M_S, 0
    while True:
        centre = (light + ratio * heavy) / (1 + ratio)
        light, heavy = centre - e * (light - centre), centre - e * (heavy - centre)
        hits += 1
        if light >= 0:
            return float(hits)
        light = -e * light
        hits += 1
        if light <= heavy:
            return float(hits)


CASES: tuple[Case, ...] = (
    Case(
        key="equal",
        unit="",
        # Two exchanges and one bounce: the source's Π(0) = 3, where π/θ = 4 is whole.
        expected=lambda: 3.0,
        measured=lambda: _counted(1.0),
        # A count: nothing to round.
        tolerance=0.0,
        sources=(_EQUAL, _PROCEDURE, _WEDGE),
        setting=_setting(1.0),
    ),
    Case(
        key="hundred",
        unit="",
        # θ = arctan(1/10) = 0.09967; π/θ = 31.52; ⌈31.52⌉ − 1 = 31, the source's Π(1).
        expected=lambda: _ceiling_count(100.0),
        measured=lambda: _counted(100.0),
        tolerance=0.0,
        sources=(_DIGITS, _MATHWORLD, _WEDGE),
        setting=_setting(100.0),
    ),
    Case(
        key="million",
        unit="",
        # θ = arctan(1/1000); π/θ = 3141.59; 3141 hits, MathWorld's and Brown's.
        expected=lambda: _ceiling_count(1e6),
        measured=lambda: _counted(1e6),
        tolerance=0.0,
        sources=(_MATHWORLD, _BROWN),
        setting=_setting(1e6),
    ),
    Case(
        key="first_push",
        unit="m/s",
        # The heavy block, 100 times the mass at 0.5 m/s, on the light one at rest:
        # 2·100/101 · 0.5 = 0.990 m/s towards the wall.
        expected=lambda: 2 * 100.0 / (100.0 + 1.0) * _SPEED_M_S,
        measured=lambda: -engine.run(engine.Blocks(ratio=100.0, speed_m_s=_SPEED_M_S)).light_m_s[0],
        # The same quotient by another hand: only the last bits may differ.
        tolerance=1e-12,
        sources=(_ELASTIC,),
        setting=_setting(100.0),
    ),
    Case(
        key="last_hit",
        unit="s",
        # The 31st hit, where the line crosses the ray at 31θ: 3.926 s after the push.
        expected=lambda: _last_hit_s(100.0),
        measured=lambda: engine.run(engine.Blocks(ratio=100.0, speed_m_s=_SPEED_M_S)).times_s[-1],
        # 31 steps of the page's clock against one quotient: rounding only.
        tolerance=1e-9,
        sources=(_UNFOLDED, _WEDGE),
        derived=True,
        setting=_setting(100.0),
    ),
    Case(
        key="lossy",
        unit="",
        # With e = 0.9 at a hundred times the mass: 37 hits, six more than without loss.
        expected=lambda: _lossy_hits(100.0, 0.9),
        measured=lambda: _counted(100.0, 0.9),
        tolerance=0.0,
        sources=(_INELASTIC, _WALL),
        derived=True,
        setting=_setting(100.0, 0.9),
    ),
)
