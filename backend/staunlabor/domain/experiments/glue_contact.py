"""Glue needs closeness (the page ``superglue``): a cube of glass, 1 cm on edge, hangs with a load from a block of glass,
a gap ``D`` between the two faces. What holds it when the gap is empty, full of water, or full of hardened superglue?

**Empty** (:func:`pull_pa`). Atoms attract each other whatever they are made of. Between two flat faces that makes
``A/(6πD³)`` a square metre (Hough and White's definition of ``A``, as arXiv:2010.03436, equation 8, has it), with 6.6e-20 J
for fused silica in vacuum (Clarkson University's table). Light needs time to cross the gap, so beyond some tens of nanometres
the pull falls faster, as ``B/D⁴``; Rouweler and Overbeek measured ``B`` between a lens and a plate of fused silica
(Transactions of the Faraday Society 67, 2117, 1971). One curve that runs into both is taken here, ``A/(6πD³·(1 + D/D₀))``
with ``D₀ = 6πB/A``, 30 nm. That bridge is this module's own; they found the change from one law to the other below 50 nm.

**Water.** It wets clean glass, so its edge is hollow and the pressure in it is lower than outside by ``2γ/D``. No more than
the air's own pressure is credited to it: beyond that the film itself is under tension, and a bubble may tear it. A film can
hold more: well-wrung gauge blocks stand a pull of 300 N (Wikipedia, "Gauge block").

**Superglue** fills the gap like water and then turns solid. From there on ``D`` is not in the sum: it holds 12 N/mm², the
lower end of what the maker of Loctite 401 states in tension on grit-blasted steel. The gap ends at 0.2 mm, the most the same
maker gives as typical for glues that harden by moisture from the surfaces.

**What it leaves out.** Real faces are hills and valleys: ``D`` stands for one even gap that they leave. Where hills touch they
do attract, but they are pressed flat and spring back, which mostly undoes it (Persson et al., arXiv:cond-mat/0502419).
Also peeling and levering, which part a joint edge first at far less force; pulling along the face; how long the glue takes;
gaps below 0.025 mm, for which the maker does not vouch; and that glass may break before the glue.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
#: A: the Hamaker constant of fused silica across vacuum, J.
HAMAKER_J = 6.6e-20
#: B: the retarded constant measured between fused silica, 1.05e-19 erg cm, in J m.
RETARDED_J_M = 1.05e-28
#: γ: water at 20 °C, N/m.
WATER_N_M = 0.0728
#: The most credited to a film of water: the air's pressure, Pa.
AIR_PA = 101_325.0
#: What hardened superglue holds, Pa.
GLUE_PA = 12.0e6
#: The faces, m², and the mass of the cube of flat glass, 2.53 g/cm³.
FACE_M2 = 1.0e-4
CUBE_KG = 0.00253
FILLERS = ("none", "water", "glue")
GAP_NM = (1.0, 200_000.0)
LOAD_KG = (0.001, 200.0)
#: How often the search for the widest gap halves the slider's track.
HALVINGS = 60


@dataclass(frozen=True)
class Joint:
    #: What is in the gap: nothing, water or hardened superglue.
    filler: str = "none"
    #: D: how far apart the faces are.
    gap_nm: float = 1000.0
    #: What hangs from the cube.
    load_kg: float = 0.1

    def __post_init__(self) -> None:
        if self.filler not in FILLERS:
            raise ValueError("in the gap is nothing, water or glue")
        if not GAP_NM[0] <= self.gap_nm <= GAP_NM[1]:
            raise ValueError("the gap is 1 to 200 000 nm")
        if not LOAD_KG[0] <= self.load_kg <= LOAD_KG[1]:
            raise ValueError("the load is 0.001 to 200 kg")


def pull_pa(filler: str, gap_nm: float) -> float:
    """What a square metre of the joint holds, Pa."""
    gap = gap_nm * 1e-9
    if filler == "glue":
        return GLUE_PA
    if filler == "water":
        return min(2 * WATER_N_M / gap, AIR_PA)
    bend = 6 * math.pi * RETARDED_J_M / HAMAKER_J
    return HAMAKER_J / (6 * math.pi * gap**3 * (1 + gap / bend))


def widest_nm(filler: str, force_n: float) -> float | None:
    """The widest gap at which ``filler`` still holds ``force_n``; None if it does not even at the narrowest."""
    low, high = GAP_NM
    if pull_pa(filler, low) * FACE_M2 < force_n:
        return None
    if pull_pa(filler, high) * FACE_M2 >= force_n:
        return high
    for _ in range(HALVINGS):
        middle = math.sqrt(low * high)
        low, high = (middle, high) if pull_pa(filler, middle) * FACE_M2 >= force_n else (low, middle)
    return low


@dataclass(frozen=True)
class JointFigures:
    #: What the joint holds, and what pulls at it: the cube and its load.
    held_n: float
    weight_n: float
    holds: bool
    #: The whole mass the joint holds, the cube's own included.
    carries_kg: float
    #: The widest gap at which this load would hang from this joint; and from bare glass.
    widest_nm: float | None
    bare_nm: float | None


def figures(joint: Joint) -> JointFigures:
    """The page's numbers for ``joint``."""
    held = pull_pa(joint.filler, joint.gap_nm) * FACE_M2
    weight = (CUBE_KG + joint.load_kg) * G0
    return JointFigures(
        held_n=held,
        weight_n=weight,
        holds=held >= weight,
        carries_kg=held / G0,
        widest_nm=widest_nm(joint.filler, weight),
        bare_nm=widest_nm("none", weight),
    )
