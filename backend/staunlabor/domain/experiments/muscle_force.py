"""Heavy goes slowly: how fast a muscle shortens under a weight, at which weight
it does the most in a second, and the gear that brings any weight to it.

The exhibit (the page ``muscle``) is one muscle that lifts a weight, over a wheel
with two rims. A light weight flies up, a heavy one creeps, and one the muscle can
only just hold does not move. The power is naught at both ends, so somewhere between
lies a best weight.

**The law** (:func:`speed_cm_s`). A. V. Hill, "The heat of shortening and the dynamic
constants of muscle", *Proc. R. Soc. Lond. B* 126, 136-195 (1938),
doi:10.1098/rspb.1938.0050: ``(F + a)(v + b) = (F0 + a)·b``, a hyperbola between the
pull ``F`` on the muscle and the speed ``v`` it shortens with; ``F0`` is the most it
holds, ``a`` a force and ``b`` a speed.

**The muscle** (:data:`HOLD_G`, :data:`RATIO`, :data:`FASTEST_CM_S`). The one of his
figure 12, the sartorius of a frog, 38 mm long and 165 mg, in salt solution at 0 °C,
shortening by 5.6 mm: ``(P + 14.35)(v + 1.03) = 87.6``, in grams weight and cm/s. The
equation gives ``F0`` = 70.7 g and so ``a/F0`` = 0.203, where the figure's legend prints
0.22; the paper does not say why, and the equation is taken. :data:`READINGS` are the
figure's seven circles, read off the scan. At the heaviest, 66 g, the muscle almost stood
still, where the curve still has 0.06 cm/s: ``F0`` is the curve's end, not a measured pull.

**The power** (:func:`power_mw`) is ``F·v``. Its top (:func:`best_g`) is Hill's own
result, ``F*/a = √(1 + F0/a) − 1``, and the power there is ``b·(√(F0 + a) − √a)²``
(derived). As ``a/F0`` grows, the hyperbola straightens, and the best pull goes to half
of ``F0``, which is what is measured on bicycles, where the force falls in a straight
line (Douglas, Ross and Martin, *Sports Medicine - Open* 7:48, 2021).

**The gear** (:func:`figures`) is the ratio ``i`` of the weight's way to the muscle's.
A weight ``W`` pulls on the muscle with ``i·W`` and rises with ``i·v``; the wheel has no
friction, so the power into the weight is the muscle's.

**What it leaves out.** The weight's inertia: it moves with its steady speed at once.
That a muscle is weaker when it is much shorter or longer than at rest; the tendon's
stretch; tiring; and all that happens beyond ``F0``, where a real muscle is stretched and
then pulls harder than ``F0``. At less than 5 % and more than 80 % of ``F0`` careful
measurements leave the hyperbola (Seow, *J. Gen. Physiol.* 142, 561, 2013).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Hill's equation for the muscle of his figure 12: ``a`` in grams weight, ``b`` in cm/s,
#: the product in grams weight times cm/s.
HILL_A_G = 14.35
HILL_B_CM_S = 1.03
HILL_PRODUCT = 87.6
#: ``F0``, the most this muscle holds, g; ``a/F0``; and its speed without a weight, cm/s.
HOLD_G = HILL_PRODUCT / HILL_B_CM_S - HILL_A_G
RATIO = HILL_A_G / HOLD_G
FASTEST_CM_S = HILL_B_CM_S * HOLD_G / HILL_A_G
#: The muscle's length and how far it shortens in a lift, cm.
LENGTH_CM = 3.8
SHORTENS_CM = 0.56
#: The circles of figure 12, read off the scan: the weight, g, and the speed, cm/s.
READINGS = ((2.4, 4.05), (8.0, 2.94), (16.1, 1.82), (27.1, 1.14), (40.6, 0.58), (51.7, 0.28), (66.0, 0.01))
#: A gram's weight moved at 1 cm/s, mW: 10⁻³ kg · 9.80665 m/s² · 10⁻² m/s.
MW_PER_G_CM_S = 0.0980665
#: The gears of the chart in the trick: each half of the one before.
GEARS = (2.0, 1.0, 0.5, 0.25, 0.125)
#: The share of the greatest power that the page's chart shades as good.
GOOD_SHARE = 0.9


@dataclass(frozen=True)
class Setup:
    #: ``W``: the weight, g.
    weight_g: float = 50.0
    #: ``i``: the weight's way over the muscle's.
    gear: float = 1.0
    #: ``a/F0``: how curved the hyperbola is; the smaller, the more.
    ratio: float = RATIO

    def __post_init__(self) -> None:
        if not (math.isfinite(self.weight_g) and 0.5 <= self.weight_g <= 1000):
            raise ValueError("the weight is 0.5 to 1000 grams")
        if not (math.isfinite(self.gear) and 0.05 <= self.gear <= 5):
            raise ValueError("the gear is 0.05 to 5")
        _ratio(self.ratio)


def _ratio(ratio: float) -> None:
    if not (math.isfinite(ratio) and 0.05 <= ratio <= 100):
        raise ValueError("a/F0 is 0.05 to 100")


def speed_cm_s(pull_g: float, ratio: float = RATIO) -> float:
    """``v = b·(F0 − F)/(F + a)``: how fast the muscle shortens under ``pull_g``; naught
    from ``F0`` on. ``F0`` and the speed without a weight stay the same for every ``ratio``."""
    _ratio(ratio)
    if not (math.isfinite(pull_g) and pull_g >= 0):
        raise ValueError("a pull is naught or more")
    if pull_g >= HOLD_G:
        return 0.0
    return ratio * FASTEST_CM_S * (HOLD_G - pull_g) / (pull_g + ratio * HOLD_G)


def power_mw(pull_g: float, ratio: float = RATIO) -> float:
    """``P = F·v``: what the muscle does in a second, mW."""
    return pull_g * speed_cm_s(pull_g, ratio) * MW_PER_G_CM_S


def best_g(ratio: float = RATIO) -> float:
    """``F* = a·(√(1 + F0/a) − 1)``: the pull at which the power is greatest."""
    _ratio(ratio)
    return ratio * HOLD_G * (math.sqrt(1 + 1 / ratio) - 1)


def span_g(share: float, ratio: float = RATIO) -> tuple[float, float]:
    """The two pulls between which the power is at least ``share`` of the greatest: the
    roots of ``F² − (F0 − p/b)·F + p·a/b = 0`` with ``p = share·F*·v*``."""
    if not (math.isfinite(share) and 0 < share <= 1):
        raise ValueError("a share is above naught and at most one")
    best = best_g(ratio)
    p_over_b = share * best * speed_cm_s(best, ratio) / (ratio * FASTEST_CM_S)
    half = (HOLD_G - p_over_b) / 2
    root = math.sqrt(max(0.0, half * half - p_over_b * ratio * HOLD_G))
    return half - root, half + root


@dataclass(frozen=True)
class MuscleFigures:
    #: ``F = i·W``: the pull on the muscle, g, and its share of the most it holds.
    pull_g: float
    pull_share: float
    #: Whether the weight moves at all.
    moves: bool
    #: ``v``, the muscle's speed, and ``i·v``, the weight's, cm/s.
    speed_cm_s: float
    rises_cm_s: float
    #: How far the weight rises in a lift, cm, how long that takes, s (naught where it does
    #: not move), and the work done, mJ.
    rise_cm: float
    lift_s: float
    work_mj: float
    #: The power, mW, the greatest this muscle has, and the one over the other.
    power_mw: float
    top_mw: float
    share: float
    #: ``F*``, the weight that is best in this gear and the gear that is best for this weight.
    best_pull_g: float
    best_weight_g: float
    best_gear: float
    #: The pulls between which the power is at least :data:`GOOD_SHARE` of the greatest, g.
    good_from_g: float
    good_to_g: float


def figures(s: Setup) -> MuscleFigures:
    """The page's numbers for ``s``."""
    pull = s.gear * s.weight_g
    v = speed_cm_s(pull, s.ratio)
    moves = v > 0
    best = best_g(s.ratio)
    power, top = power_mw(pull, s.ratio), power_mw(best, s.ratio)
    good_from, good_to = span_g(GOOD_SHARE, s.ratio)
    return MuscleFigures(
        pull_g=pull,
        pull_share=pull / HOLD_G,
        moves=moves,
        speed_cm_s=v,
        rises_cm_s=s.gear * v,
        rise_cm=s.gear * SHORTENS_CM if moves else 0.0,
        lift_s=SHORTENS_CM / v if moves else 0.0,
        work_mj=pull * SHORTENS_CM * MW_PER_G_CM_S if moves else 0.0,
        power_mw=power,
        top_mw=top,
        share=power / top,
        best_pull_g=best,
        best_weight_g=best / s.gear,
        best_gear=best / s.weight_g,
        good_from_g=good_from,
        good_to_g=good_to,
    )
