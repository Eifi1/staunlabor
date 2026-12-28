"""Numbers that nuclei like (the page ``magicnuclei``): how firmly a nucleus holds its last
neutron, measured, and a model's places for neutrons whose gaps say at which numbers it lets go.

**Measured** (:data:`ELEMENTS`, :func:`last_mev`). For five elements the mass excesses of a row of
isotopes from the Atomic Mass Evaluation 2020 (Wang, Huang, Kondev, Audi and Naimi, Chinese Physics
C 45, 030003, 2021), its file ``mass_1.mas20``, read on 2026-12-28; only values the file does not mark
as estimated. What it costs to take a neutron out is the mass that is missing before,
``S = (M(Z, N-1) + m_n - M(Z, N))·c²``. In tin-132 the 82nd costs 7.35 MeV, an 83rd would cost 2.40.

**The drop** (``binding_energy.drop_mev``, Weizsäcker's formula with English Wikipedia's first fit)
says what a nucleus without places should do: the same step as a smooth law with a zigzag for pairs.

**The places** (:func:`levels`). The harmonic oscillator with a spin-orbit term and one that flattens
the well's floor, the spherical case of the Hamiltonian in English Wikipedia's "Nilsson model",
``H = H_osc - c₁ l·s - c₂(l² - <l²>_N)``, ``c₁ = 2κħω``, ``c₂ = μκħω``, ``<l²>_N = N(N + 3)/2``,
``ħω = 42 MeV·A^(-1/3)``. A level holds ``2j + 1`` neutrons. The visitor sets the coupling as a share
of nature's, and the floor round (``c₂ = 0``) or flat.

**The gaps** (:func:`gaps`, :func:`closings`). Where the next level lies :data:`BIG_GAP` or more
higher, a group counts as closed; counted up to the largest magic number known for neutrons, 126.

**Chosen here.** ``κ = 0.06`` is the source's typical value for heavy nuclei; ``μ = 0.4`` is a little
below its 0.5, and the bar of 0.35 ħω for a big gap is this module's own. With these the seven gaps
over the bar are the seven magic numbers; 28 is just over it (0.360) and 40 just under (0.328). With
``μ = 0.5`` the gap at 14 would be a little larger than that at 126. One pair of values serves all
nuclei, where the literature fits it shell by shell.

**What it leaves out.** That neutrons pair, so that every even one costs more than the odd one after
it: the measured step at a magic number has that in it, the model's gap has not. The protons, which
have places and magic numbers of their own. Nuclei that are not round, between the magic numbers. The
order of close-lying levels, which nature has in part otherwise.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

from staunlabor.domain.experiments.binding_energy import drop_mev

#: The magic numbers, as Goeppert Mayer lists them in her Nobel lecture (1963).
MAGIC = (2, 8, 20, 28, 50, 82, 126)
#: A neutron's mass excess, keV (AME2020).
NEUTRON_KEV = 8071.31806
#: The coupling's strength in nuclei and the floor's flattening beside it (dimensionless).
KAPPA = 0.06
MU = 0.4
#: ħω·A^(1/3), MeV.
OSCILLATOR_MEV = 42.0
#: From here on a gap counts as big, in ħω.
BIG_GAP = 0.35
#: The oscillator's groups drawn and filled, N = 0 to 7: 240 places.
GROUPS = 8
#: The strongest coupling the engine takes, in nature's.
STRONGEST = 1.5
WELLS = ("round", "flat")


@dataclass(frozen=True)
class Element:
    #: Z: its protons.
    protons: int
    #: The neutrons of the first mass in the row.
    first: int
    #: The atoms' mass excesses, keV, a neutron more each.
    excess_kev: tuple[float, ...]


# fmt: off
ELEMENTS: dict[str, Element] = {
    "oxygen": Element(
        8,
        4,
        (
            32013.335, 23115.432, 8007.781, 2855.622, -4737.00217, -808.76421, -782.81634, 3332.858, 3796.172,
            8062.034,
        ),
    ),
    "calcium": Element(
        20,
        16,
        (
            -6451.166, -13136.07, -22058.503, -27282.707, -34846.402, -35137.908, -38547.293, -38408.873, -41468.73,
            -40812.23, -43139.61, -42344.665, -44224.868, -41300.003, -39589.23, -36332.31, -34266.272, -29387.707,
            -25160.587, -18650.375, -13510.39,
        ),
    ),
    "zirconium": Element(
        40,
        41,
        (
            -57524.418, -63614.063, -65911.659, -71421.692, -73175.196, -77969.023, -79347.147, -83628.874,
            -84877.974, -88772.547, -87895.592, -88459.024, -87122.028, -87269.332, -85659.94, -85438.86, -82936.693,
            -81281.757, -77616.67, -76372.736, -73160.987, -71581.427, -67808.993, -65717.66,
        ),
    ),
    "tin": Element(
        50,
        54,
        (
            -71627.057, -73338.001, -77353.698, -78512.239, -82069.949, -82630.18, -85841.993, -85938.581, -88655.049,
            -88328.129, -90559.735, -90033.846, -91525.979, -90397.742, -91652.843, -90064.985, -91097.741,
            -89196.626, -89939.953, -87814.683, -88231.475, -85893.657, -86015.135, -83469.578, -83361.43, -80590.597,
            -80132.217, -77264.579, -76546.554, -70873.89, -66433.759, -60632.252,
        ),
    ),
    "lead": Element(
        82,
        96,
        (
            3573.371, 2051.608, -1941.069, -3110.631, -6824.556, -7580.008, -11051.586, -11541.211, -14680.897,
            -14986.955, -17811.024, -17844.019, -20416.607, -20291.243, -22551.846, -22229.255, -24207.866,
            -23738.039, -25348.234, -24745.385, -26067.443, -25231.734, -26250.858, -25271.033, -25940.608,
            -24786.483, -25109.815, -23770.162, -23785.506, -22451.968, -21748.519, -17614.574, -14728.429,
            -10493.012, -7548.929, -3203.598, -183.019, 4342.245,
        ),
    ),
}
# fmt: on


def fewest(element: str) -> int:
    """The fewest neutrons the page sets: one lighter neighbour is needed."""
    return ELEMENTS[element].first + 1


def most(element: str) -> int:
    """The most: one heavier neighbour is needed."""
    row = ELEMENTS[element]
    return row.first + len(row.excess_kev) - 2


@dataclass(frozen=True)
class Setup:
    #: The element, and how many neutrons its nucleus has.
    element: str = "tin"
    neutrons: int = 82
    #: The spin-orbit coupling in the model, as a share of nature's.
    coupling: float = 0.0
    #: The well's floor: the oscillator's round bowl, or flattened as in nuclei.
    well: str = "flat"

    def __post_init__(self) -> None:
        if self.element not in ELEMENTS:
            raise ValueError("no such element here")
        low, high = fewest(self.element), most(self.element)
        whole = isinstance(self.neutrons, int) and not isinstance(self.neutrons, bool)
        if not whole or not low <= self.neutrons <= high:
            raise ValueError(f"{self.element} has {low} to {high} neutrons here")
        if not (math.isfinite(self.coupling) and 0 <= self.coupling <= STRONGEST):
            raise ValueError(f"the coupling is 0 to {STRONGEST} times nature's")
        if self.well not in WELLS:
            raise ValueError("the well is round or flat")


@dataclass(frozen=True)
class Level:
    #: N: the oscillator's group it comes from.
    group: int
    #: l: the orbit's angular momentum, in ħ.
    orbit: int
    #: Whether the spin turns the way of the orbit, j = l + 1/2.
    along: bool
    #: 2j + 1.
    places: int
    #: In ħω.
    energy: float


def levels(coupling: float, well: str) -> list[Level]:
    """Every level up to the last group, the lowest first; of equal ones the smaller orbit first."""
    if not (math.isfinite(coupling) and 0 <= coupling <= STRONGEST):
        raise ValueError(f"the coupling is 0 to {STRONGEST} times nature's")
    if well not in WELLS:
        raise ValueError("the well is round or flat")
    floor = MU * KAPPA if well == "flat" else 0.0
    out = []
    for group in range(GROUPS):
        for orbit in range(group % 2, group + 1, 2):
            middle = group + 1.5 - floor * (orbit * (orbit + 1) - group * (group + 3) / 2)
            out.append(Level(group, orbit, True, 2 * orbit + 2, middle - coupling * KAPPA * orbit))
            if orbit:
                out.append(Level(group, orbit, False, 2 * orbit, middle + coupling * KAPPA * (orbit + 1)))
    return sorted(out, key=lambda level: level.energy)


def gaps(ladder: list[Level]) -> list[tuple[int, float]]:
    """For every level that is full, the neutrons up to it and how much higher the next lies, ħω."""
    out, below = [], 0
    for level, above in itertools.pairwise(ladder):
        below += level.places
        out.append((below, above.energy - level.energy))
    return out


def closings(ladder: list[Level]) -> list[int]:
    """The numbers, up to 126, at which the model has a big gap."""
    return [count for count, gap in gaps(ladder) if gap >= BIG_GAP and count <= MAGIC[-1]]


def _mass_mev(element: str, neutrons: int) -> float:
    row = ELEMENTS[element]
    return row.excess_kev[neutrons - row.first] / 1000


def last_mev(element: str, neutrons: int) -> float:
    """``S(N)``: what it costs to take the last neutron out, measured, MeV."""
    if element not in ELEMENTS:
        raise ValueError("no such element here")
    if not fewest(element) <= neutrons <= most(element) + 1:
        raise ValueError("no mass measured here")
    return _mass_mev(element, neutrons - 1) + NEUTRON_KEV / 1000 - _mass_mev(element, neutrons)


def drop_last_mev(element: str, neutrons: int) -> float:
    """The same by the drop."""
    z = ELEMENTS[element].protons
    a = z + neutrons
    return a * drop_mev(a, z) - (a - 1) * drop_mev(a - 1, z)


@dataclass(frozen=True)
class ShellFigures:
    #: A: protons and neutrons.
    nucleons: int
    #: Measured: what the last neutron costs, and what one more would, MeV.
    last_mev: float
    next_mev: float
    #: The drop's value for one more, MeV.
    drop_next_mev: float
    #: ħω for this nucleus, MeV.
    step_mev: float
    #: The model: how much higher the next place lies than the last one taken, ħω and MeV; naught on the same level.
    gap: float
    gap_mev: float
    #: Whether that is a big gap.
    closed: bool
    #: The magic numbers the model's big gaps hit, and the numbers at which it has one and nature has not.
    hits: tuple[int, ...]
    wrong: tuple[int, ...]


def figures(s: Setup) -> ShellFigures:
    """The page's numbers for ``s``."""
    ladder = levels(s.coupling, s.well)
    a = ELEMENTS[s.element].protons + s.neutrons
    step = OSCILLATOR_MEV * a ** (-1 / 3)
    gap = next((gap for count, gap in gaps(ladder) if count == s.neutrons), 0.0)
    closed = closings(ladder)
    return ShellFigures(
        nucleons=a,
        last_mev=last_mev(s.element, s.neutrons),
        next_mev=last_mev(s.element, s.neutrons + 1),
        drop_next_mev=drop_last_mev(s.element, s.neutrons + 1),
        step_mev=step,
        gap=gap,
        gap_mev=gap * step,
        closed=gap >= BIG_GAP,
        hits=tuple(n for n in closed if n in MAGIC),
        wrong=tuple(n for n in closed if n not in MAGIC),
    )
