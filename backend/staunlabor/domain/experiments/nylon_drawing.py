"""The thread from two liquids (the page ``nylonrope``): how much nylon two liquids give where they touch, how many
metres of thread that is, and what drawing the finished thread does to its strength.

A solution of an acid chloride floats on a solution of a diamine in water. Where they touch, nylon forms at once as a
thin skin; the skin keeps the liquids apart, and the reaction all but stops until it is pulled away (E. E. Magat and
D. R. Strachan, US 2,708,617, 1955; the "nylon rope trick" of P. W. Morgan and S. L. Kwolek, 1959, as the Royal Society
of Chemistry describes it for schools).

**From grams to metres** (:func:`figures`). A link of the chain takes one molecule of each kind and sets two molecules
of hydrogen chloride free. If nothing else takes these up, the diamine does, and a link costs a second molecule of it
(RSC: "The diamine is present in excess to react with the hydrogen chloride that is eliminated"); with washing soda in
the water it does not. Whichever kind runs out first ends the thread. Its mass over its mass per metre is its length.

**Drawing it** (:func:`strength_mpa`). M. Nagano and M. Uosumi spun nylon 6,10 from this very skin and measured
threads drawn to up to four times their length (Sen-i Gakkaishi 25, 1969, 297, table 1). Their means lie on a straight
line, which is fitted here. The stretched thread keeps its volume, so its section shrinks as it grows longer; strength
times section is what it carries.

**How the chains turn** (:func:`_tilt`, ``aligned``). Short straight pieces, at first in every direction, "simply rotate
in proportion to the macroscopic deformation": along the thread times λ, across it by 1/√λ. Integrated over the sphere
(derived): ``⟨cos²θ⟩ = λ³/(λ³ − 1)·(1 − arctan(√(λ³ − 1))/√(λ³ − 1))``.

**Left out:** how fast the skin grows and so how the pulling speed changes the thread's thickness (the reader sets the
thickness), that the liquids grow thinner in the end, acid chloride lost to the water, liquid caught in the thread, how
long the chains are (``chain_growth``), bubbles, crystals and heat.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The two kinds: the acid chloride's molar mass and that of a link of the chain, g/mol; the solid's density, kg/m³.
KINDS = {"six_ten": (239.136, 282.428, 1080.0), "six_six": (183.028, 226.320, 1140.0)}
AMINE_G = 116.208
HCL_G = 36.458
#: What takes the acid up, and how many diamine molecules a link then costs.
TAKERS = {"amine": 2, "soda": 1}

#: The sliders' ends: acid chloride and diamine, g; the thread, mg a metre; the pull, m/s; its length over the first.
ACID = (0.05, 1.5)
AMINE = (0.05, 2.5)
FINENESS = (0.2, 50.0)
SPEED = (0.1, 1.0)
STRETCH = (1.0, 4.0)

#: Nagano and Uosumi, table 1, standard state: times its length, and the strengths measured, kg/mm².
MEASURED = (
    (1.0, (2.8,)),
    (1.5, (5.2, 4.5, 5.4, 4.9, 4.5)),
    (2.0, (7.9, 7.4, 6.7, 6.4, 7.2)),
    (2.5, (11.3, 10.5, 9.6, 7.8, 7.8)),
    (3.0, (12.5, 11.5, 9.1, 10.1)),
    (3.5, (13.8, 13.0, 13.0)),
    (4.0, (14.9, 14.9)),
)
#: 1 kg/mm² in MPa; standard gravity, m/s².
KG_MM2 = 9.80665
#: The pieces of chain drawn, and the least that counts as left over, g.
PIECES = 24
LEAST_LEFT_G = 0.005


@dataclass(frozen=True)
class Setup:
    kind: str = "six_ten"
    acid_g: float = 0.15
    amine_g: float = 0.22
    taker: str = "amine"
    fineness_mg_m: float = 10.0
    speed_m_s: float = 0.5
    stretch: float = 1.0

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError(f"the kind is one of {', '.join(KINDS)}")
        if self.taker not in TAKERS:
            raise ValueError(f"the acid is taken up by one of {', '.join(TAKERS)}")
        for name, value, (low, high) in (
            ("the acid chloride, g,", self.acid_g, ACID),
            ("the diamine, g,", self.amine_g, AMINE),
            ("the thread, mg/m,", self.fineness_mg_m, FINENESS),
            ("the speed, m/s,", self.speed_m_s, SPEED),
            ("the drawing", self.stretch, STRETCH),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class RopeFigures:
    #: What runs out first: "acid", "amine", or "both" within 5 mg; and what is then left of the other, g.
    ends: str
    left_g: float
    #: The whole thread: its mass, g, its length as pulled, m, and how long the pulling takes, s.
    thread_g: float
    length_m: float
    time_s: float
    #: The hydrogen chloride set free, mg.
    hcl_mg: float
    #: So far: metres pulled, and the molecules still in the two liquids, mmol.
    pulled_m: float
    acid_mmol: float
    amine_mmol: float
    #: The thread after drawing: length, m, section, mm², and thickness if it were solid and round, mm.
    drawn_m: float
    section_mm2: float
    thickness_mm: float
    #: At what stress it tears, MPa, and what mass it carries, g; None for nylon 6,6, which was not measured so.
    strength_mpa: float | None
    load_g: float | None
    #: 0 for chains in every direction, 1 for all along the thread; and drawn pieces' angles to the thread, degrees.
    aligned: float
    tilts_deg: list[float]


def _line() -> tuple[float, float]:
    """The straight line of least squares through the measured means: strength undrawn and gain per length, MPa."""
    points = [(stretch - 1, KG_MM2 * sum(values) / len(values)) for stretch, values in MEASURED]
    x0 = sum(x for x, _ in points) / len(points)
    y0 = sum(y for _, y in points) / len(points)
    slope = sum((x - x0) * (y - y0) for x, y in points) / sum((x - x0) ** 2 for x, _ in points)
    return y0 - slope * x0, slope


def strength_mpa(stretch: float) -> float:
    """At what stress a thread of nylon 6,10 tears that was drawn to so many times its length, MPa."""
    undrawn, gain = _line()
    return undrawn + gain * (stretch - 1)


def _aligned(stretch: float) -> float:
    """How far the pieces lie along the thread: (3⟨cos²θ⟩ − 1)/2."""
    k = stretch**3 - 1
    if k < 1e-6:
        return 0.4 * k / 2
    return (3 * (k + 1) / k * (1 - math.atan(math.sqrt(k)) / math.sqrt(k)) - 1) / 2


def _tilt(piece: int, stretch: float) -> float:
    """A piece's angle to the thread, degrees; undrawn, the pieces stand for equal shares of all directions."""
    along = (piece + 0.5) / PIECES
    return math.degrees(math.atan2(math.sqrt(1 - along**2), along * stretch**1.5))


def figures(setup: Setup, share: float = 1.0) -> RopeFigures:
    """Everything the page shows, ``share`` of the thread pulled."""
    if not 0 <= share <= 1:
        raise ValueError("the share of the thread is 0 to 1")
    acid_g_mol, link_g_mol, density = KINDS[setup.kind]
    cost = TAKERS[setup.taker]
    acid, amine = 1000 * setup.acid_g / acid_g_mol, 1000 * setup.amine_g / AMINE_G
    links = min(acid, amine / cost)
    acid_left, amine_left = (acid - links) * acid_g_mol / 1000, (amine - cost * links) * AMINE_G / 1000
    left = max(acid_left, amine_left)
    ends = "both" if left < LEAST_LEFT_G else "acid" if amine_left > acid_left else "amine"
    thread_g = links * link_g_mol / 1000
    length = 1000 * thread_g / setup.fineness_mg_m
    section = setup.fineness_mg_m / density / setup.stretch
    strength = strength_mpa(setup.stretch) if setup.kind == "six_ten" else None
    return RopeFigures(
        ends=ends,
        left_g=left,
        thread_g=thread_g,
        length_m=length,
        time_s=length / setup.speed_m_s,
        hcl_mg=2 * links * HCL_G,
        pulled_m=length * share,
        acid_mmol=acid - links * share,
        amine_mmol=amine - cost * links * share,
        drawn_m=length * setup.stretch,
        section_mm2=section,
        thickness_mm=2 * math.sqrt(section / math.pi),
        strength_mpa=strength,
        load_g=None if strength is None else 1000 * strength * section / KG_MM2,
        aligned=_aligned(setup.stretch),
        tilts_deg=[_tilt(i, setup.stretch) for i in range(PIECES)],
    )
