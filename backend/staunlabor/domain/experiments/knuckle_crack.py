"""What cracks in a finger (the page ``knucklecrack``): a pull opens the joint at the finger's root, the pressure in its
fluid falls until the fluid tears, and the gas that comes out blocks a second crack until it has dissolved again.

**Sources**, read on 2026-12-25. V. Chandran Suja and A. I. Barakat, "A Mathematical Model for the Sounds Produced by Knuckle
Cracking", *Sci. Rep.* 8, 4600 (2018): the joint as two spherical surfaces, and the pressure between them under a load
(their eqs. 1 to 3, after Unsworth, Dowson and Wright 1971, whose paper itself was **not read**). G. N. Kawchuk et al.,
"Real-Time Visualization of Joint Cavitation", *PLoS ONE* 10, e0119470 (2015): the space before and after the crack, on MRI.
D. W. Evans, *Chiropr. Man. Therap.* 30, 51 (2022): the pull of about 80 N at which Roston and Wheeler Haines's joint cracked
in 1947 (their paper was not read either). P. Peñas-López et al., arXiv:1706.00979: the Epstein-Plesset equation.
Evans also has the films: X-rays at 120 pictures a second, ultrasound at 232 (2016) and at 15,000 (2014, no time given).

**The pressure** (:func:`drop_pa`). A ball of radius ``R_m`` in a cup of radius ``R_p``, a gap ``h`` at the middle, so
``ε = 1 − h/(R_p − R_m)``. A load ``w`` on the fluid lowers its pressure at the angle ``θ`` by
``w/(2πR_m²A)·[1/(1 − ε cos θ)² − 1/(1 − ε cos θ₁)²]``; ``A`` makes the whole add up to ``w``. Of the pull on the finger the
fluid bears :data:`SHARE`, the paper's ballpark of about 15 %.

**The crack** (:func:`needed_n`). The fluid tears when the pressure at the middle has fallen to :data:`TEAR_PA`. That number
is **set here**, so that the page's joint cracks at about 80 N; nobody has measured it. The joint then opens by
:data:`JUMP_MM`, the difference of the MRI study's two means.

**The wait** (:func:`life_min`, :func:`left_mm`). The gas, taken as a ball of carbon dioxide at rest in endless water, dissolves
by ``dR/dt = −ΛD(1/R + 1/√(πDt))``, the Epstein-Plesset equation without surface tension; ``Λ`` is the gas's solubility times
the share of it the fluid does not yet hold. With ``p = Λ/√π`` and ``q = √(2Λ − p²)`` it is gone after
``R₀²/(2ΛD)·exp(−2(p/q)·arctan(q/p))``. The start's radius is that of a ball as large as the space that opened. While gas is
left, the joint opens without a crack, in a straight line up to the same width (the line is drawn, not derived). That the gas stays in the gap when the pull ends is assumed: in the MRI
film the cavity then mostly left the picture, and nobody saw whether it dissolved or moved to the edge.

**Left out**: the sound. Whether it comes from the gas's birth or from its part collapse is open. Chandran Suja and Barakat's
simulation of the collapse is not redone here: with the numbers they print, their eq. 1 puts the fluid at −388 kPa under their
load of 13 N, their eq. 6 then gives a negative gas pressure, and the bubble here falls in altogether. Also left out: the
ligaments, the fluid's stickiness and how fast one pulls, the gas's flat shape and the little fluid round it, its other gases.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The air's pressure, Pa.
AIR_PA = 101_325.0
#: The two surfaces' radii, mm, and half the angle they face each other over (Chandran Suja and Barakat).
HEAD_MM = 6.44
CUP_MM = 11.46
EDGE_RAD = math.pi / 4
#: The part of the pull the fluid bears (theirs, a ballpark).
SHARE = 0.15
#: The pressure at which the fluid tears, Pa: set here, for a crack at about 80 N.
TEAR_PA = -460_000.0
#: By how much the joint opens, mm: 1.89 − 0.93 (Kawchuk et al.).
JUMP_MM = 0.96
#: Carbon dioxide in water at 25 °C: its diffusion, mm²/s, and its solubility, volume by volume (Wikipedia's tables).
DIFFUSION_MM2_S = 1.92e-3
SOLUBILITY = 0.83
#: Halvings for the radius left.
HALVINGS = 80

#: What the page's settings may be.
PULL_N = (0.0, 120.0)
GAP_MM = (0.3, 2.0)
BUBBLE_MM = (0.5, 3.0)
DISSOLVED = (0.0, 0.6)
MINUTES = (0.0, 60.0)


@dataclass(frozen=True)
class Joint:
    """The finger's joint: the pull, N, the gap at rest, mm, the gas of the last crack as a ball's radius, mm, the share of
    gas the fluid already holds, and the minutes since that crack."""

    pull_n: float = 0.0
    gap_mm: float = 0.93
    bubble_mm: float = 2.5
    dissolved: float = 0.0
    minutes: float = 60.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.pull_n, PULL_N, "the pull is 0 to 120 N"),
            (self.gap_mm, GAP_MM, "the gap at rest is 0.3 to 2 mm"),
            (self.bubble_mm, BUBBLE_MM, "the bubble's radius is 0.5 to 3 mm"),
            (self.dissolved, DISSOLVED, "the fluid already holds 0 to 60 % of the gas"),
            (self.minutes, MINUTES, "the last crack was 0 to 60 minutes ago"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class KnuckleFigures:
    """What the page shows. ``state``: ``rest`` (no pull, no gas), ``sticks`` (pulled, the pressure above naught), ``tension``
    (below naught), ``cracks``, ``gas`` (no pull, gas left) or ``opens`` (pulled, gas left)."""

    state: str
    #: The pressure at the middle, Pa; None as soon as there is gas.
    centre_pa: float | None
    #: The pull at which the fluid tears, and the one at which its pressure is naught, N.
    needed_n: float
    tension_n: float
    #: How long the bubble lasts, minutes, and what gas there is now, mm.
    life_min: float
    gas_mm: float
    #: The gap at the middle now, mm.
    gap_mm: float


def drop_pa(pull_n: float, gap_mm: float, theta: float) -> float:
    """By how much the pressure at the angle ``theta`` lies below the air's, Pa, while the fluid holds."""
    ecc = 1 - gap_mm / (CUP_MM - HEAD_MM)
    edge = math.cos(EDGE_RAD)
    near, far = 1 - ecc, 1 - ecc * edge
    whole = (
        1 / (ecc * near)
        + math.log(near) / ecc**2
        - edge / (ecc * far)
        - math.log(far) / ecc**2
        - math.sin(EDGE_RAD) ** 2 / (2 * far**2)
    )
    head_m2 = 2 * math.pi * (HEAD_MM / 1000) ** 2
    return SHARE * pull_n / (head_m2 * whole) * (1 / (1 - ecc * math.cos(theta)) ** 2 - 1 / far**2)


def needed_n(gap_mm: float, pressure_pa: float) -> float:
    """The pull that brings the fluid's middle to a pressure, N."""
    return (AIR_PA - pressure_pa) / drop_pa(1.0, gap_mm, 0.0)


def _law(dissolved: float) -> tuple[float, float, float]:
    """``Λ``, ``p`` and ``q``."""
    strength = SOLUBILITY * (1 - dissolved)
    p = strength / math.sqrt(math.pi)
    return strength, p, math.sqrt(2 * strength - p * p)


def life_min(bubble_mm: float, dissolved: float) -> float:
    """How long the ball of gas takes to dissolve, minutes."""
    strength, p, q = _law(dissolved)
    share = math.exp(-2 * p / q * math.atan(q / p)) / (2 * strength)
    return bubble_mm**2 * share / DIFFUSION_MM2_S / 60


def left_mm(bubble_mm: float, dissolved: float, minutes: float) -> float:
    """The ball's radius after some minutes, mm: with ``s = √(Dt)/R₀`` and ``v = R/(R₀s)`` the equation separates, and
    ``s(v)`` is known; ``v`` is found by halving."""
    if minutes <= 0:
        return bubble_mm
    if minutes >= life_min(bubble_mm, dissolved):
        return 0.0
    strength, p, q = _law(dissolved)
    s = math.sqrt(DIFFUSION_MM2_S * minutes * 60) / bubble_mm

    def when(v: float) -> float:
        return math.exp(p / q * (math.atan((v + p) / q) - math.pi / 2)) / math.sqrt(v * v + 2 * p * v + 2 * strength)

    low, high = 0.0, 1 / s
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if when(middle) > s:
            low = middle
        else:
            high = middle
    return bubble_mm * s * high


def figures(j: Joint) -> KnuckleFigures:
    """Everything the page shows of one joint."""
    needed = needed_n(j.gap_mm, TEAR_PA)
    gas = left_mm(j.bubble_mm, j.dissolved, j.minutes)
    gap = j.gap_mm
    centre: float | None = None
    if gas > 0:
        state = "opens" if j.pull_n > 0 else "gas"
        gap += JUMP_MM * min(1.0, j.pull_n / needed)
    elif j.pull_n >= needed:
        state = "cracks"
        gap += JUMP_MM
        gas = j.bubble_mm
    else:
        centre = AIR_PA - drop_pa(j.pull_n, j.gap_mm, 0.0)
        state = "rest" if j.pull_n == 0 else "sticks" if centre >= 0 else "tension"
    return KnuckleFigures(
        state=state,
        centre_pa=centre,
        needed_n=needed,
        tension_n=needed_n(j.gap_mm, 0.0),
        life_min=life_min(j.bubble_mm, j.dissolved),
        gas_mm=gas,
        gap_mm=gap,
    )
