"""Pencil or diamond: the same atoms of carbon, once in sheets and once in a net, and what holds them where one pulls.

The exhibit (the page ``diamond``) is a small piece of a crystal, built atom by atom from measured lengths, cut in two along a
plane and drawn apart. Graphite can be cut between its sheets, where no bond crosses, or right through them; diamond along an
octahedron's face, where the fewest bonds cross, or along a cube's face.

**The crystals.** Graphite: flat sheets of hexagons, a bond of 142 pm, the sheets 335 pm apart and every second one shifted
by a bond (English Wikipedia, "Graphite": "a bond length of 0.142 nm, and the distance between planes is 0.335 nm"; stacking
"ABA"). Diamond: four neighbours each, a cube of 3.56683 Å with eight atoms (Wikipedia, "Material properties of diamond",
"Diamond cubic"), so that a bond is √3/4 of the cube's edge, 154 pm. The density is the mass of an atom over its share of
the space.

**The bonds across a plane** (:func:`_crossing`), a square nanometre: diamond's octahedron face ``4/(√3·a²)``, its cube face
``4/a²``; through graphite's sheets, across the bonds that lie along the pull, ``1/(√3·b·h)``; between the sheets none.

**What a bond is worth.** Taking carbon apart into single atoms costs 716.68 kJ/mol from graphite (CODATA, at NIST) and 1.9 less
from diamond (Wikipedia, "Standard enthalpy of formation"). Shared out evenly over the bonds, two an atom in diamond and one and a
half in graphite, a bond is worth 357 and 474 kJ/mol. The hold between the sheets is not from bonds and is measured: 0.39 J/m² for
the ideal stacking (Wang et al., Nature Communications 6, 7853, 2015: 0.37 measured, the rest calculated).

**Cutting** then takes the bonds' number times a bond's energy, as Harkins counted in 1942. It is an estimate: the atoms of a fresh
face move closer together again, a crack loses more, and a bond one atom deep in the crystal is not worth quite the same as one at
its face.

**The sheets pressed together** are geometry only: the reader sets their distance and sees the density. For any other distance than the
measured one the model knows no energy, and says none.

Left out: hardness itself, which is no such energy but how a tip dents or scratches; how sheets slide (that takes air or water between
them, "Allotropes of carbon"); the clay in a pencil's lead; the electrons that carry current along the sheets.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: An atom of carbon: its weight in u, u in 10⁻²⁴ g, atoms a mole in 10²³.
WEIGHT_U = 12.011
U_YG = 1.66053907
MOLE_E23 = 6.02214076
#: Graphite's bond and the distance of its sheets, diamond's cube, pm.
SHEET_BOND_PM = 142.0
SHEETS_PM = 335.0
CUBE_PM = 356.683
#: Graphite into single atoms, and how much less diamond takes, kJ/mol.
APART_KJ = 716.68
DIAMOND_LESS_KJ = 1.9
#: The hold between the sheets, J/m².
HOLD_J_M2 = 0.39

CUTS = ("between", "through", "face", "cube")
#: The sheets' distances the reader may set, pm.
SHEETS = (200.0, 400.0)
#: How far the drawn piece reaches to each side, pm.
HALF_WIDTH = 560.0
HALF_DEPTH = 290.0


@dataclass(frozen=True)
class Piece:
    """What the reader sets: where the piece is cut, which says of which form it is, and the sheets' distance, pm."""

    cut: str = "between"
    sheets_pm: float = SHEETS_PM

    def __post_init__(self) -> None:
        if self.cut not in CUTS:
            raise ValueError(f"the cut is one of {', '.join(CUTS)}")
        if not SHEETS[0] <= self.sheets_pm <= SHEETS[1]:
            raise ValueError(f"the sheets are {SHEETS[0]:.0f} to {SHEETS[1]:.0f} pm apart")


@dataclass(frozen=True)
class CarbonFigures:
    """One piece: the crystal's figures, the cut's, and the atoms to draw."""

    #: Neighbours an atom is bonded to, and the bond's length, pm.
    neighbours: int
    bond_pm: float
    density: float
    #: What a bond is worth, kJ/mol.
    bond_kj: float
    #: Bonds across the cut, a square nanometre.
    crossing: float
    #: To part the piece there, J/m²; and how many times what it takes between graphite's sheets. None where nothing is known.
    energy: float | None
    times: float | None
    #: The sheets' distance at which graphite would be as dense as diamond, pm.
    level_pm: float
    #: The drawn atoms, pm: across, into the depth, along the pull; the cut lies at a height of 0.
    atoms: tuple[tuple[float, float, float], ...]
    #: Pairs of atoms with a bond, and pairs right above one another in neighbouring sheets.
    bonds: tuple[tuple[int, int], ...]
    holds: tuple[tuple[int, int], ...]


def _sheet_area_nm2() -> float:
    """A sheet's area an atom has: half a hexagon."""
    return 0.75 * math.sqrt(3.0) * (SHEET_BOND_PM / 1000.0) ** 2


def _density(volume_nm3: float) -> float:
    """g/cm³, from the space an atom has."""
    return WEIGHT_U * U_YG / volume_nm3 / 1000.0


def _bond_kj(diamond: bool) -> float:
    if diamond:
        return (APART_KJ - DIAMOND_LESS_KJ) / 2.0
    # J/m² times nm² are 10⁻¹⁸ J; times 10²³ atoms a mole, 10⁵ J.
    held = HOLD_J_M2 * _sheet_area_nm2() * MOLE_E23 * 100.0
    return (APART_KJ - held) / 1.5


def _crossing(piece: Piece) -> float:
    cube = CUBE_PM / 1000.0
    return {
        "between": 0.0,
        "through": 1e6 / (math.sqrt(3.0) * SHEET_BOND_PM * piece.sheets_pm),
        "face": 4.0 / (math.sqrt(3.0) * cube**2),
        "cube": 4.0 / cube**2,
    }[piece.cut]


def _grid(step_x: float, step_y: float, x0: float, y0: float, z: float) -> list[tuple[float, float, float]]:
    """A centred rectangular grid, one point at (x0, y0) and one in the middle of each cell, inside the drawn piece."""
    found = []
    for i in range(-8, 9):
        for j in range(-8, 9):
            for half in (0.0, 0.5):
                x, y = x0 + (i + half) * step_x, y0 + (j + half) * step_y
                if abs(x) <= HALF_WIDTH and abs(y) <= HALF_DEPTH:
                    found.append((x, y, z))
    return found


def _face_atoms() -> list[tuple[float, float, float]]:
    """Diamond with an octahedron's face lying: double layers, each a third of a bond thick, a bond between them."""
    bond = CUBE_PM * math.sqrt(3.0) / 4.0
    step = CUBE_PM / math.sqrt(2.0)
    found = []
    # The height in sixths of a bond and the shift in thirds: two double layers on either side of the cut.
    for height, shift in ((-13, 1), (-11, 2), (-5, 2), (-3, 0), (3, 0), (5, 1), (11, 1), (13, 2)):
        found += _grid(step, step * math.sqrt(3.0), 0.0, (shift - 1) * step / math.sqrt(3.0), height / 6.0 * bond)
    return found


def _cube_atoms() -> list[tuple[float, float, float]]:
    """Diamond with a cube's face lying: layers a quarter of the cube apart, each a square grid turned by 45°."""
    found = []
    for layer in range(-3, 3):
        x0, y0 = ((0.0, 0.0), (0.25, 0.25), (0.0, 0.5), (0.25, 0.75))[layer % 4]
        found += _grid(CUBE_PM, CUBE_PM, x0 * CUBE_PM, y0 * CUBE_PM, (layer + 0.5) * CUBE_PM / 4.0)
    return found


def _sheet_atoms(piece: Piece) -> list[tuple[float, float, float]]:
    """Graphite: the sheets lying, two on either side of the cut, or standing, three behind one another."""
    b = SHEET_BOND_PM
    step = math.sqrt(3.0) * b
    found = []
    if piece.cut == "between":
        for sheet in range(4):
            z = (sheet - 1.5) * piece.sheets_pm
            shift = sheet % 2
            found += [p for k in (0, 1) for p in _grid(step, 3.0 * b, 0.0, (shift + k - 1.0) * b, z)]
        return found
    for sheet in (-1, 0, 1):
        # A quarter of a bond off the middle, the cut crosses the standing bonds of either kind of sheet.
        for x, z, _ in (p for k in (-0.5, 0.5) for p in _grid(step, 3.0 * b, 0.0, (k + 0.25 + sheet % 2) * b, 0.0)):
            found.append((x, sheet * piece.sheets_pm, z))
    return found


def _pairs(atoms: list[tuple[float, float, float]], length: float) -> list[tuple[int, int]]:
    """Every two atoms this far apart, to a pm."""
    return [
        (i, j)
        for i in range(len(atoms))
        for j in range(i + 1, len(atoms))
        if abs(math.dist(atoms[i], atoms[j]) - length) < 1.0
    ]


def _trimmed(atoms: list[tuple[float, float, float]], bond: float) -> list[tuple[float, float, float]]:
    """Without the atoms at the piece's rim that hang on one bond or none."""
    held = [0] * len(atoms)
    for i, j in _pairs(atoms, bond):
        held[i] += 1
        held[j] += 1
    return [atom for atom, count in zip(atoms, held, strict=True) if count > 1]


def _holds(piece: Piece, atoms: list[tuple[float, float, float]]) -> list[tuple[int, int]]:
    """In graphite the atoms right above one another in neighbouring sheets."""
    if piece.cut not in ("between", "through"):
        return []
    axis = 2 if piece.cut == "between" else 1
    return [
        (i, j)
        for i, j in _pairs(atoms, piece.sheets_pm)
        if abs(abs(atoms[i][axis] - atoms[j][axis]) - piece.sheets_pm) < 1e-6
    ]


def figures(piece: Piece) -> CarbonFigures:
    diamond = piece.cut in ("face", "cube")
    bond = CUBE_PM * math.sqrt(3.0) / 4.0 if diamond else SHEET_BOND_PM
    cube_nm3 = (CUBE_PM / 1000.0) ** 3
    atom_nm3 = cube_nm3 / 8.0 if diamond else _sheet_area_nm2() * piece.sheets_pm / 1000.0
    crossing = _crossing(piece)
    bond_kj = _bond_kj(diamond)
    known = diamond or piece.sheets_pm == SHEETS_PM
    # Bonds a nm² times kJ/mol over 10²³ a mole: 10⁻² J/m².
    energy = HOLD_J_M2 if piece.cut == "between" else crossing * bond_kj / MOLE_E23 / 100.0
    drawn = {"face": _face_atoms, "cube": _cube_atoms}.get(piece.cut, lambda: _sheet_atoms(piece))()
    atoms = _trimmed(drawn, bond)
    return CarbonFigures(
        neighbours=4 if diamond else 3,
        bond_pm=bond,
        density=_density(atom_nm3),
        bond_kj=bond_kj,
        crossing=crossing,
        energy=energy if known else None,
        times=energy / HOLD_J_M2 if known else None,
        level_pm=cube_nm3 / 8.0 / _sheet_area_nm2() * 1000.0,
        atoms=tuple(atoms),
        bonds=tuple(_pairs(atoms, bond)),
        holds=tuple(_holds(piece, atoms)),
    )
