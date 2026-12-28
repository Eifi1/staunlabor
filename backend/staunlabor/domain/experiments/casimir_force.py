"""Two uncharged mirrors that attract each other in empty space, the Casimir effect: the page ``emptyforce``.

Two flat mirrors face each other in a vacuum, as they would without any charge on them. Closer than about a thousandth of a millimetre
they press together noticeably, and ever harder the closer they are. The page brings them together, lets the lower one hang below the
upper by this force alone, and says at which gap it holds.

**Perfect mirrors** (:func:`perfect_pa`). Hendrik Casimir's result of 1948, as Wikipedia's "Casimir effect" and Bressi and others
(Phys. Rev. Lett. 88, 041804, 2002, arXiv quant-ph/0203002) give it: ``P = π²ħc/(240 d⁴) = πhc/(480 d⁴)``. Nothing of the mirrors is in
it but the gap ``d``.

**Metal mirrors** (:func:`kept`). A real metal is transparent to light of very high frequency, so close mirrors press less. The share
that is left, ``η``, is Lambrecht and Reynaud's integral (Eur. Phys. J. D 8, 309, 2000, arXiv quant-ph/9907105, equations 9, 11 and 13)
over the waves' reflection from a thick mirror, with the plasma model ``ε(iω) = 1 + ω_P²/ω²``: one number for each metal, its plasma
wavelength, 107 nm for aluminium and 136 nm for gold. The integral is taken by Gauss and Legendre's rule, 24 nodes by 12; from 10 nm on
twice as many nodes change it by less than a millionth of itself. The same paper works ``η`` out from measured optical data too
(:data:`OPTICAL`): at 100 nm these give 0.48 for gold where the plasma model gives 0.45. Below 100 nm the paper has no such values, and
the page says that its metals are the model's there.

**The hanging mirror** (:func:`figures`). A slab of silicon, ``ρ·g·t`` heavy on each square metre; its thin metal coat is not counted.
Weight and force both grow with the area, so the gap at which they are equal does not depend on it. That balance does not hold by
itself: a little closer the mirror is drawn in, a little farther it falls. The page holds the gap; nothing moves in the engine.

**What it leaves out.** Warmth (after the same paper negligible below 1 µm, dominant above 5 µm; the page ends at 3 µm), roughness,
which matters most at the closest gaps, the edges, a tilt, stray charges, which real experiments fight with, and that a slab a
micrometre thin bends.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache

PLANCK_J_S = 6.62607015e-34
LIGHT_M_S = 299_792_458.0
#: The standard atmosphere, Pa, and standard gravity, m/s².
AIR_PA = 101_325.0
G0 = 9.80665
#: Silicon at 20 °C, kg/m³ (Wikipedia, "Silicon").
SILICON_KG_M3 = 2329.085
#: The area the force is given for, m²: a square centimetre.
AREA_M2 = 1e-4

#: The metals' plasma wavelengths, nm (Lambrecht and Reynaud).
PLASMA_NM = {"aluminium": 107.0, "gold": 136.0}
MIRRORS = ("perfect", *PLASMA_NM)
#: The share left of the perfect mirrors' force from measured optical data, at the gap in nm: the paper's table (20).
OPTICAL = {
    "aluminium": ((100.0, 0.55), (500.0, 0.85), (3000.0, 0.96)),
    "gold": ((100.0, 0.48), (500.0, 0.81), (3000.0, 0.96)),
}

#: The page's bounds: the gap, nm, and the hanging mirror's thickness, µm.
GAP_NM = (10.0, 3000.0)
THICK_UM = (1.0, 10_000.0)

#: The integral's nodes along and across, and where it ends: beyond, e^(−2K) leaves nothing.
NODES_K = 24
NODES_U = 12
MOST_K = 30.0
#: How often the bracket round the holding gap is halved.
HALVINGS = 45


@dataclass(frozen=True)
class Setup:
    #: What the mirrors are made of.
    mirror: str = "perfect"
    #: d: the gap, nm.
    gap_nm: float = 1000.0
    #: t: the hanging mirror's thickness, µm.
    thick_um: float = 100.0

    def __post_init__(self) -> None:
        if self.mirror not in MIRRORS:
            raise ValueError(f"no such mirror: {self.mirror}")
        for name, (low, high) in (("gap_nm", GAP_NM), ("thick_um", THICK_UM)):
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@cache
def _nodes(n: int) -> tuple[tuple[float, float], ...]:
    """Gauss and Legendre's nodes and weights on 0 to 1, the nodes by Newton's iteration on the Legendre polynomial."""
    out = []
    for i in range(1, n + 1):
        x, slope = math.cos(math.pi * (i - 0.25) / (n + 0.5)), 1.0
        for _ in range(8):
            before, now = 1.0, x
            for k in range(2, n + 1):
                before, now = now, ((2 * k - 1) * x * now - (k - 1) * before) / k
            slope = n * (x * now - before) / (x * x - 1)
            x -= now / slope
        out.append(((1 + x) / 2, 1 / ((1 - x * x) * slope * slope)))
    return tuple(out)


def perfect_pa(gap_nm: float) -> float:
    """``P = πhc/(480 d⁴)``: how hard two perfect mirrors press together."""
    return math.pi * PLANCK_J_S * LIGHT_M_S / (480 * (gap_nm * 1e-9) ** 4)


def kept(mirror: str, gap_nm: float) -> float:
    """``η``: the share of the perfect mirrors' force these have at this gap. ``K`` is the wave's number across the gap and ``Ω = K·u`` its
    frequency, both in units of the gap; ``K = 30 s²`` and ``u = v²`` put the nodes where the integrand changes."""
    if mirror == "perfect":
        return 1.0
    plasma = 2 * math.pi * gap_nm / PLASMA_NM[mirror]
    total = 0.0
    for s, along in _nodes(NODES_K):
        k = MOST_K * s * s
        root = math.sqrt(plasma * plasma + k * k)
        grown = math.exp(2 * k)
        across = ((root - k) / (root + k)) ** 2
        inner = across / (grown - across)
        for v, weight in _nodes(NODES_U):
            square = (k * v * v) ** 2
            metal = k * (square + plasma * plasma)
            upright = ((root * square - metal) / (root * square + metal)) ** 2
            inner += upright / (grown - upright) * 2 * v * weight
        total += k**3 * inner * 2 * MOST_K * s * along
    return 120 / math.pi**4 * total


@dataclass(frozen=True)
class Figures:
    #: P: how hard these mirrors press together, Pa, and its share of the air's pressure.
    pressure_pa: float
    air_share: float
    #: η: its share of the perfect mirrors' force.
    kept: float
    #: The force on a square centimetre, N.
    force_n: float
    #: The hanging mirror's weight on each square metre, Pa, and how many times the force carries it.
    weight_pa: float
    times: float
    holds: bool
    #: The widest gap at which it still holds, nm.
    hold_nm: float
    #: The longest half wave that fits is as long as the gap: the longest wave, nm.
    longest_nm: float


def _hold_nm(mirror: str, weight_pa: float) -> float:
    """The widest gap at which the force is at least the weight: a bracket halved on the logarithm. Within the page's bounds every
    mirror holds at the closest gap and falls at the widest."""
    low, high = (math.log(end) for end in GAP_NM)
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        gap = math.exp(middle)
        if perfect_pa(gap) * kept(mirror, gap) >= weight_pa:
            low = middle
        else:
            high = middle
    return math.exp(low)


def figures(setup: Setup) -> Figures:
    """The page's numbers for these mirrors at this gap."""
    share = kept(setup.mirror, setup.gap_nm)
    pressure = perfect_pa(setup.gap_nm) * share
    weight = SILICON_KG_M3 * G0 * setup.thick_um * 1e-6
    return Figures(
        pressure_pa=pressure,
        air_share=pressure / AIR_PA,
        kept=share,
        force_n=pressure * AREA_M2,
        weight_pa=weight,
        times=pressure / weight,
        holds=pressure >= weight,
        hold_nm=_hold_nm(setup.mirror, weight),
        longest_nm=2 * setup.gap_nm,
    )
