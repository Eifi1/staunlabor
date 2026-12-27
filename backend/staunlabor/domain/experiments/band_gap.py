"""Why copper conducts and glass does not (the page ``bandgap``): a row of atoms whose levels spread to bands as they come together, and
what warmth and light can do about the gap that is left.

**The row** (:func:`chain_ev`, :func:`figures`). Every atom of a made-up kind has two levels, :data:`APART_EV` apart. Between neighbours an electron can
pass over, with the coupling ``β``; a level of ``N`` atoms in a row then becomes ``N`` levels ``2β·cos(kπ/(N + 1))`` about the old one (Hückel's linear
system, Wikipedia "Hückel method"), and an endless row a band ``4β`` wide (``E₀ − 2Δ·cos(ka)``, Wikipedia "Tight binding"). How ``β`` grows as the
atoms come closer is this page's own choice: by the factor e for every :data:`FADE_NM`, both levels alike, so that the bands meet at :data:`MEET_NM`.
Two electrons go on a level, from the lowest up. With one electron an atom half the lower band stays free; with two it is full, and the next
free place lies across the gap, unless the bands overlap.

**The gap** (:func:`figures`). In a pure solid the electrons that warmth lifts across the gap ``E`` number ``2·(2πmkT/h²)^(3/2)·e^(−E/2kT)`` in a volume
(Wikipedia "Charge carrier density", there with an effective mass of the material; here with the free electron's for all of them). Light
of the wavelength ``λ`` brings ``hc/λ`` a quantum, and only one that brings the gap's energy is taken up.

**What it leaves out.** Three dimensions, more levels, their mixing (which opens a gap of its own where bands would cross), and the push of
the electrons on each other: far apart, or in some oxides, it holds them fast although the band is half full (Mott insulators, Wikipedia). The effective mass, the gap's own change with
temperature, impurities, which decide in real semiconductors, and ions that wander in warm glass; and how well light is taken up just above the gap.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The made-up atom's two levels lie so far apart, eV.
APART_EV = 6.0
#: The spacing at which the two bands meet, and how much closer makes the coupling e times as strong, nm (chosen).
MEET_NM = 0.25
FADE_NM = 0.1
#: A band narrower than this counts as still the single atoms' level, eV (chosen).
LOOSE_EV = 0.1

#: Boltzmann's constant, eV/K, and h·c, eV·nm (from the SI's exact constants).
K_EV = 8.617333262e-5
HC_EV_NM = 1239.841984
#: 2·(2πmkT/h²)^(3/2) at 300 K for the free electron, per cm³.
PLACES_CM3 = 2.5094e19
ZERO_C = 273.15
#: What "a little warmer" is, K.
WARMER_K = 10.0

ATOMS = (1, 24)
SPACING_NM = (0.2, 0.8)
GAP_EV = (0.5, 10.0)
WARMTH_C = (-50.0, 400.0)
LIGHT_NM = (120.0, 2000.0)


@dataclass(frozen=True)
class Setup:
    atoms: int = 8
    spacing_nm: float = 0.3
    #: Outer electrons each atom brings along.
    electrons: int = 1
    #: The gap of a real solid, eV, its temperature, °C, and the light that falls on it, nm.
    gap_ev: float = 9.0
    warmth_c: float = 27.0
    light_nm: float = 550.0

    def __post_init__(self) -> None:
        if self.electrons not in (1, 2):
            raise ValueError("each atom brings one electron or two")
        if self.atoms != int(self.atoms):
            raise ValueError("a row has whole atoms")
        for value, (low, high), message in (
            (self.atoms, ATOMS, "the row has 1 to 24 atoms"),
            (self.spacing_nm, SPACING_NM, "the atoms are 0.2 to 0.8 nm apart"),
            (self.gap_ev, GAP_EV, "the gap is 0.5 to 10 eV"),
            (self.warmth_c, WARMTH_C, "it is -50 to 400 °C warm"),
            (self.light_nm, LIGHT_NM, "the light has 120 to 2000 nm"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


def coupling_ev(spacing_nm: float) -> float:
    """How strongly two neighbours are coupled, eV: at MEET_NM each band reaches half way to the other."""
    return APART_EV / 4 * math.exp((MEET_NM - spacing_nm) / FADE_NM)


def chain_ev(atoms: int, spacing_nm: float) -> list[float]:
    """The levels one level of the atom becomes in the row, about the old one, from the lowest up, eV."""
    reach = 2 * coupling_ev(spacing_nm)
    return [-reach * math.cos(k * math.pi / (atoms + 1)) for k in range(1, atoms + 1)]


@dataclass(frozen=True)
class Level:
    ev: float
    electrons: int


def ladder(setup: Setup) -> list[Level]:
    """All levels of the row from the lowest up, with the electrons on them; the atom's lower level is 0 eV."""
    row = chain_ev(setup.atoms, setup.spacing_nm)
    steps = sorted(row + [APART_EV + ev for ev in row])
    left = setup.atoms * setup.electrons
    levels = []
    for ev in steps:
        here = min(2, left)
        left -= here
        levels.append(Level(ev, here))
    return levels


def carriers_lg(gap_ev: float, warmth_c: float) -> float:
    """The power of ten of the electrons that warmth holds above the gap, per cm³."""
    kelvin = warmth_c + ZERO_C
    return math.log10(PLACES_CM3) + 1.5 * math.log10(kelvin / 300) - gap_ev / (2 * K_EV * kelvin * math.log(10))


@dataclass(frozen=True)
class BandgapFigures:
    #: From the lowest to the highest level that this row's lower level has become, eV.
    spread_ev: float
    #: From the highest level with an electron on it to the next one up, eV.
    step_ev: float
    #: What is left between the bands of an endless row, eV; under 0 they overlap.
    left_ev: float
    #: What an endless row does: "loose" (hardly coupled), "half" (a band half full), "overlap" or "full" (a gap above a full band).
    state: str
    #: The power of ten of the electrons above the real solid's gap, per cm³, and how many times as many 10 K more make.
    carriers_lg: float
    warmer: float
    #: How much more gap leaves a tenth of the electrons, eV.
    tenth_ev: float
    #: What a quantum of the light brings, eV, the longest wavelength the solid takes up, nm, and whether it takes this one up.
    quantum_ev: float
    edge_nm: float
    taken: bool


def figures(setup: Setup) -> BandgapFigures:
    """The page's numbers."""
    row, levels = chain_ev(setup.atoms, setup.spacing_nm), ladder(setup)
    top = max(i for i, level in enumerate(levels) if level.electrons)
    width = 4 * coupling_ev(setup.spacing_nm)
    left = APART_EV - width
    if width < LOOSE_EV:
        state = "loose"
    elif setup.electrons == 1:
        state = "half"
    else:
        state = "full" if left > 0 else "overlap"
    now = carriers_lg(setup.gap_ev, setup.warmth_c)
    quantum = HC_EV_NM / setup.light_nm
    return BandgapFigures(
        spread_ev=row[-1] - row[0],
        step_ev=levels[top + 1].ev - levels[top].ev,
        left_ev=left,
        state=state,
        carriers_lg=now,
        warmer=10 ** (carriers_lg(setup.gap_ev, setup.warmth_c + WARMER_K) - now),
        tenth_ev=2 * K_EV * (setup.warmth_c + ZERO_C) * math.log(10),
        quantum_ev=quantum,
        edge_nm=HC_EV_NM / setup.gap_ev,
        taken=quantum >= setup.gap_ev,
    )
