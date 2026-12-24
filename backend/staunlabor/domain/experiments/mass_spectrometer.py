"""Scales for atoms (the page ``massspec``): ions of one element pass a voltage and a
slit, a magnet bends them into half circles, and the light ones land nearer than
the heavy ones, so that a plate shows a line for every isotope.

**The way.** An ion of charge ``q = e`` that falls through the voltage ``U`` has the
energy ``q·U = m·v²/2``; in a field ``B`` across its way it runs a circle of
``r = m·v/(q·B) = √(2·m·U/q)/B`` (:func:`radius_m`). After half a turn it lands ``d = 2r``
from the slit, so ``m = q·B²·d²/(8·U)`` (:func:`weigh_u`), which is the "usual formula"
of A. J. Dempster, "A New Method of Positive Ray Analysis", Phys. Rev. 11, 316 (1918),
``m/e = H²r²/(2·PD)``, whose instrument the page's is after: "bent into a semicircle by a
strong magnetic field". The half turn takes ``π·m/(q·B)``, whatever the voltage.

**The slit.** All ions of one mass fly alike, side by side, as wide as the slit: the line
on the plate is the slit's width ``s``. Two lines stand apart once their middles are more
than ``s`` apart; from Dempster's ``Δm/m = 2S/d`` that is ``m/Δm = r/s``
(:func:`resolving`).

**The atoms.** Masses and shares of neon, chlorine, krypton and sodium from NIST's "Atomic
Weights and Isotopic Compositions" (read 2026-12-24); the shares are those of the
gas found on Earth. Their mean (:func:`mean_u`) is the weight the tables print, and no
atom has it. Which atom comes next is not drawn by chance but from an even sequence, the
multiples of the golden ratio (:func:`ion`), so the page's counts are the same each time.

**A second way.** The same ions through a tube without a field take ``t = L·√(m/(2qU))``
(:func:`tube_us`), as Wikipedia's "Time-of-flight mass spectrometry" has it.

**What it leaves out.** The electron an ion lacks (0.00055 u); ions that lack two, which land
where half the mass would (F. W. Aston's neon lines at 10 and 11); the spread of the
energies and directions, which widens a real line; the push of the ions on each
other; the field's edge; relativity (neon flies at 98 km/s here).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: CODATA 2022: the elementary charge, C (exact), and the atomic mass constant, kg.
E_C = 1.602176634e-19
U_KG = 1.66053906892e-27

#: Of each element: every isotope's mass number, mass (u) and share (NIST).
ELEMENTS: dict[str, tuple[tuple[int, float, float], ...]] = {
    "neon": ((20, 19.9924401762, 0.9048), (21, 20.993846685, 0.0027), (22, 21.991385114, 0.0925)),
    "chlorine": ((35, 34.968852682, 0.7576), (37, 36.965902602, 0.2424)),
    "krypton": (
        (78, 77.92036494, 0.00355),
        (80, 79.91637808, 0.02286),
        (82, 81.91348273, 0.11593),
        (83, 82.91412716, 0.11500),
        (84, 83.9114977282, 0.56987),
        (86, 85.9106106269, 0.17279),
    ),
    "sodium": ((23, 22.989769282, 1.0),),
}

#: The page's bounds: the voltage, V; the field, T; the slit, mm.
VOLTS = (500.0, 3000.0)
TESLA = (0.1, 0.6)
SLIT_MM = (0.1, 15.0)
#: The plate's end, m from the slit's middle.
PLATE_M = 0.6
#: The straight tube, m, and the atoms the page weighs in one go.
TUBE_M = 1.5
MOST_IONS = 1000

_GOLDEN = (math.sqrt(5) - 1) / 2
_ROOT = math.sqrt(2) - 1


@dataclass(frozen=True)
class Look:
    """What the page sets: the element, the voltage, the magnet's field and the slit."""

    element: str = "neon"
    volts: float = 1000.0
    tesla: float = 0.2
    slit_mm: float = 1.0

    def __post_init__(self) -> None:
        if self.element not in ELEMENTS:
            raise ValueError(f"the element is one of {', '.join(ELEMENTS)}")
        if not VOLTS[0] <= self.volts <= VOLTS[1]:
            raise ValueError(f"the voltage is {VOLTS[0]:g} to {VOLTS[1]:g} V")
        if not TESLA[0] <= self.tesla <= TESLA[1]:
            raise ValueError(f"the field is {TESLA[0]:g} to {TESLA[1]:g} T")
        if not SLIT_MM[0] <= self.slit_mm <= SLIT_MM[1]:
            raise ValueError(f"the slit is {SLIT_MM[0]:g} to {SLIT_MM[1]:g} mm wide")


def speed_m_s(mass_u: float, volts: float) -> float:
    """``v = √(2qU/m)``: after the voltage."""
    return math.sqrt(2 * E_C * volts / (mass_u * U_KG))


def radius_m(mass_u: float, volts: float, tesla: float, charges: int = 1) -> float:
    """``r = √(2mU/q)/B``: the circle's radius in the field."""
    return math.sqrt(2 * mass_u * U_KG * volts / (charges * E_C)) / tesla


def weigh_u(landing_m: float, volts: float, tesla: float) -> float:
    """``m = q·B²·d²/(8U)``: the mass, u, read off the place on the plate."""
    return E_C * (tesla * landing_m) ** 2 / (8 * volts) / U_KG


def tube_us(mass_u: float, volts: float, length_m: float = TUBE_M) -> float:
    """``t = L/v``: the time through a straight tube without a field, µs."""
    return length_m / speed_m_s(mass_u, volts) * 1e6


def mean_u(element: str) -> float:
    """The mean of the atoms' masses, each by its share: the weight in the tables."""
    return sum(mass * share for _, mass, share in ELEMENTS[element])


def landings_mm(look: Look) -> tuple[float, ...]:
    """``d = 2r`` of every isotope, mm from the slit, the lightest first."""
    return tuple(2000 * radius_m(mass, look.volts, look.tesla) for _, mass, _ in ELEMENTS[look.element])


def resolving(look: Look) -> float:
    """``m/Δm = r/s`` at the most frequent isotope: how close two masses may be."""
    return landings_mm(look)[strongest(look.element)] / (2 * look.slit_mm)


def strongest(element: str) -> int:
    """The place of the most frequent isotope in its element's list."""
    shares = [share for _, _, share in ELEMENTS[element]]
    return shares.index(max(shares))


def on_plate(look: Look) -> int:
    """How many isotopes, from the lightest on, land on the plate with their whole line."""
    return sum(1 for d in landings_mm(look) if d + look.slit_mm / 2 <= 1000 * PLATE_M)


def lines(look: Look) -> int:
    """The separate lines on the plate: neighbours no more than the slit apart run into one band.
    (Neon's rare 21 so bridges its 20 and 22, though the band still has a step there.)"""
    places = landings_mm(look)[: on_plate(look)]
    if not places:
        return 0
    return 1 + sum(1 for a, b in pairwise(places) if b - a > look.slit_mm)


def ion(element: str, number: int) -> tuple[int, float]:
    """Atom ``number`` (from 0): its isotope's place in the list, and where in the slit it
    flies, −½ to ½ of the width; an even sequence, not chance."""
    pick = (number + 0.5) * _GOLDEN % 1
    isotopes = ELEMENTS[element]
    total, which = 0.0, len(isotopes) - 1
    for k, (_, _, share) in enumerate(isotopes):
        total += share
        if pick < total:
            which = k
            break
    return which, (number + 0.5) * _ROOT % 1 - 0.5


def counts(element: str, ions: int) -> tuple[int, ...]:
    """How many of the first ``ions`` atoms are of each isotope."""
    if not 0 <= ions <= MOST_IONS:
        raise ValueError(f"the page weighs naught to {MOST_IONS} atoms")
    found = [0] * len(ELEMENTS[element])
    for number in range(ions):
        found[ion(element, number)[0]] += 1
    return tuple(found)


def profile(look: Look, found: tuple[int, ...]) -> tuple[tuple[float, float, int], ...]:
    """What the plate shows when ``found`` atoms of each isotope have landed: steps from, to
    (mm) and how many atoms' lines lie over one another there, bare stretches left out."""
    half = look.slit_mm / 2
    boxes = [(d - half, d + half, n) for d, n in zip(landings_mm(look), found, strict=True)][: on_plate(look)]
    edges = sorted({edge for low, high, _ in boxes for edge in (low, high)})
    steps = []
    for low, high in pairwise(edges):
        middle = (low + high) / 2
        there = [n for a, b, n in boxes if a < middle < b]
        if there:
            steps.append((low, high, sum(there)))
    return tuple(steps)


@dataclass(frozen=True)
class Figures:
    """The page's numbers; the figures of one atom are the most frequent isotope's."""

    #: "beyond" (an isotope misses the plate), "one" (only one isotope), "merged" (every
    #: line runs into its neighbour), "partly" (some do) or "apart".
    state: str
    lines: int
    isotopes: int
    #: The mass read off the place where the atoms land, u.
    weighed_u: float
    mean_u: float
    speed_km_s: float
    landing_cm: float
    half_turn_us: float
    #: Between the two most frequent isotopes, mm; none for one isotope.
    gap_mm: float | None
    resolving: float
    tube_us: float


def _state(look: Look) -> str:
    isotopes, seen = len(ELEMENTS[look.element]), lines(look)
    if on_plate(look) < isotopes:
        return "beyond"
    if isotopes == 1:
        return "one"
    if seen == 1:
        return "merged"
    return "apart" if seen == isotopes else "partly"


def _gap_mm(look: Look) -> float | None:
    isotopes = ELEMENTS[look.element]
    if len(isotopes) == 1:
        return None
    places = landings_mm(look)
    first, second = sorted(range(len(isotopes)), key=lambda k: -isotopes[k][2])[:2]
    return abs(places[second] - places[first])


def figures(look: Look) -> Figures:
    """The page's numbers at ``look``."""
    at = strongest(look.element)
    mass = ELEMENTS[look.element][at][1]
    landing = landings_mm(look)[at]
    return Figures(
        state=_state(look),
        lines=lines(look),
        isotopes=len(ELEMENTS[look.element]),
        weighed_u=weigh_u(landing / 1000, look.volts, look.tesla),
        mean_u=mean_u(look.element),
        speed_km_s=speed_m_s(mass, look.volts) / 1000,
        landing_cm=landing / 10,
        half_turn_us=math.pi * mass * U_KG / (E_C * look.tesla) * 1e6,
        gap_mm=_gap_mm(look),
        resolving=resolving(look),
        tube_us=tube_us(mass, look.volts),
    )
