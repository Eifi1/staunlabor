"""Why the table has such gaps: electrons put in one by one, and where the seats run out.

An atom's electrons sit in **rooms**, each named by two whole numbers: the level ``n`` (1, 2, 3 …)
and the shape ``l`` (0 to ``n − 1``; the letters s, p, d, f, g). The page counts seats and says in
which order the rooms fill; the table of the elements is then a list of who sits where, and the
gaps in its first rows are rooms these rows do not have.

**The seats** (:func:`seats`). ``l`` allows ``2l + 1`` turnings, and Pauli's
principle lets two electrons, of opposite spin, share one: ``2(2l + 1)`` seats a room, 2, 6, 10, 14,
and ``2n²`` a level, 2, 8, 18, 32 (English Wikipedia, "Aufbau principle").

**The order** (:func:`rooms`). Three to compare. ``"rule"``: the room with the smaller ``n + l`` first, of
two alike the one with the smaller ``n`` (Madelung's rule): 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d
6p 7s 5f 6d 7p. ``"levels"``: one level full before the next begins, as hydrogen's energies would
suggest and as no table of the neutral elements is. ``"measured"``: the ground states in NIST's table,
hydrogen to hassium.

**The rows** (:func:`closings`). A row begins when an electron opens a new level. By the rule that is
after 2, 10, 18, 36, 54, 86 and 118 electrons, so the rows have 2, 8, 8, 18, 18, 32 and 32 seats; one
level after another it would be after 2, 10, 28, 60 and 110. NIST's ground states open their levels where
the rule does, although twenty of the 108 seat an electron or two elsewhere (:func:`exceptions`).

**What it costs to take an electron away** (:data:`ENERGIES_EV`). The first ionisation energies of NIST's
Atomic Spectra Database, as they stood on 2026-12-23; ten of the 108 are bracketed there, calculated or estimated and not
measured (:data:`BRACKETED`). They are data, not a result of this model.

**How much of the nucleus the outermost electron feels** (:func:`felt_charge`). J. C. Slater, "Atomic
Shielding Constants", Phys. Rev. 36 (1930), p. 57: of the ``Z`` charges take off 0.35 for every other
electron of its own group (0.30 in 1s), 0.85 for each one level further in and 1 for each deeper
still; if the electron is a d or an f, 1 for every one inside. His energy of a whole atom is ``−Σ
((Z − s)/n*)²`` rydbergs, with ``n*`` = 1, 2, 3, 3.7, 4.0, 4.2 (:func:`total_ry`); the difference between
atom and ion estimates the ionisation energy (:func:`estimate_ev`). For the first ten elements it is a tenth
off on average, for sodium 42 % and for gallium three times too much: the charge says why sodium lets
go, the energies are read from NIST.

**What it leaves out.** Why ``n + l`` decides: the rule is a summary of what was found, not derived here. How
electrons push one another, which decides the twenty exceptions. Molecules, crystals and ions: an atom
alone in a vacuum. How strongly an element reacts depends on more than the energy of its first
electron. Elements 109 to 118, whose ground states NIST does not list, are seated by the rule alone.
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass
from typing import Literal, get_args

Order = Literal["rule", "levels", "measured"]
#: A room: its level n and its shape l. And how many sit in it.
Room = tuple[int, int]
Shells = dict[Room, int]

#: The rydberg in electronvolts, CODATA 2022.
RYDBERG_EV = 13.605693122990
#: The last element of the table, and the last one in NIST's.
MOST = 118
MOST_LISTED = 108
#: The page's start: neon.
START = 10

#: Slater's effective quantum numbers for n = 1 to 6; he gives none for the seventh level.
SLATER_N = (1.0, 2.0, 3.0, 3.7, 4.0, 4.2)
#: His shares: an electron of the same group, of the same group in 1s, and one level further in.
SAME, SAME_FIRST, NEXT_IN = 0.35, 0.30, 0.85

_LETTERS = "spdfg"

#: NIST, "Atomic Spectra Database", Ground States and Ionization Energies, spectra H-Hs I, read on
#: 2026-12-23: symbol, ground shells, ionisation energy in eV, as printed there.
_NIST = (
    "H 1s 13.598434599702; He 1s2 24.587389011; Li 1s2.2s 5.391714996; Be 1s2.2s2 9.322699; B 1s2.2s2.2p 8.298019; "
    "C 1s2.2s2.2p2 11.2602880; N 1s2.2s2.2p3 14.53413; O 1s2.2s2.2p4 13.618055; F 1s2.2s2.2p5 17.42282; "
    "Ne 1s2.2s2.2p6 21.564541; Na [Ne].3s 5.13907696; Mg [Ne].3s2 7.646236; Al [Ne].3s2.3p 5.985769; "
    "Si [Ne].3s2.3p2 8.15168; P [Ne].3s2.3p3 10.486686; S [Ne].3s2.3p4 10.3600167; Cl [Ne].3s2.3p5 12.967633; "
    "Ar [Ne].3s2.3p6 15.7596119; K [Ar].4s 4.34066373; Ca [Ar].4s2 6.1131549210; Sc [Ar].3d.4s2 6.56149; "
    "Ti [Ar].3d2.4s2 6.828120; V [Ar].3d3.4s2 6.746187; Cr [Ar].3d5.4s 6.76651; Mn [Ar].3d5.4s2 7.4340380; "
    "Fe [Ar].3d6.4s2 7.9024681; Co [Ar].3d7.4s2 7.88101; Ni [Ar].3d8.4s2 7.639878; Cu [Ar].3d10.4s 7.726380; "
    "Zn [Ar].3d10.4s2 9.394197; Ga [Ar].3d10.4s2.4p 5.9993020; Ge [Ar].3d10.4s2.4p2 7.899435; "
    "As [Ar].3d10.4s2.4p3 9.78855; Se [Ar].3d10.4s2.4p4 9.752368; Br [Ar].3d10.4s2.4p5 11.81381; "
    "Kr [Ar].3d10.4s2.4p6 13.9996055; Rb [Kr].5s 4.1771281; Sr [Kr].5s2 5.69486745; Y [Kr].4d.5s2 6.21726; "
    "Zr [Kr].4d2.5s2 6.634126; Nb [Kr].4d4.5s 6.75885; Mo [Kr].4d5.5s 7.09243; Tc [Kr].4d5.5s2 7.11938; "
    "Ru [Kr].4d7.5s 7.36050; Rh [Kr].4d8.5s 7.45890; Pd [Kr].4d10 8.336839; Ag [Kr].4d10.5s 7.576234; "
    "Cd [Kr].4d10.5s2 8.993820; In [Cd].5p 5.7863558; Sn [Cd].5p2 7.343918; Sb [Cd].5p3 8.608389; "
    "Te [Cd].5p4 9.009808; I [Cd].5p5 10.451236; Xe [Cd].5p6 12.1298437; Cs [Xe].6s 3.89390572743; "
    "Ba [Xe].6s2 5.2116646; La [Xe].5d.6s2 5.5769; Ce [Xe].4f.5d.6s2 5.5386; Pr [Xe].4f3.6s2 5.4702; "
    "Nd [Xe].4f4.6s2 5.52475; Pm [Xe].4f5.6s2 5.58187; Sm [Xe].4f6.6s2 5.643722; Eu [Xe].4f7.6s2 5.670385; "
    "Gd [Xe].4f7.5d.6s2 6.14980; Tb [Xe].4f9.6s2 5.8638; Dy [Xe].4f10.6s2 5.939061; Ho [Xe].4f11.6s2 6.0215; "
    "Er [Xe].4f12.6s2 6.1077; Tm [Xe].4f13.6s2 6.184402; Yb [Xe].4f14.6s2 6.254160; Lu [Xe].4f14.5d.6s2 5.425871; "
    "Hf [Xe].4f14.5d2.6s2 6.825070; Ta [Xe].4f14.5d3.6s2 7.549571; W [Xe].4f14.5d4.6s2 7.86403; "
    "Re [Xe].4f14.5d5.6s2 7.83352; Os [Xe].4f14.5d6.6s2 8.43823; Ir [Xe].4f14.5d7.6s2 8.96702; "
    "Pt [Xe].4f14.5d9.6s 8.95883; Au [Xe].4f14.5d10.6s 9.225554; Hg [Xe].4f14.5d10.6s2 10.437504; "
    "Tl [Hg].6p 6.1082873; Pb [Hg].6p2 7.4166799; Bi [Hg].6p3 7.285516; Po [Hg].6p4 8.418070; At [Hg].6p5 9.31751; "
    "Rn [Hg].6p6 10.74850; Fr [Rn].7s 4.0727411; Ra [Rn].7s2 5.2784239; Ac [Rn].6d.7s2 5.380235; "
    "Th [Rn].6d2.7s2 6.30670; Pa [Rn].5f2.6d.7s2 5.89; U [Rn].5f3.6d.7s2 6.19405; Np [Rn].5f4.6d.7s2 6.265608; "
    "Pu [Rn].5f6.7s2 6.02576; Am [Rn].5f7.7s2 5.97381; Cm [Rn].5f7.6d.7s2 5.992241; Bk [Rn].5f9.7s2 6.19785; "
    "Cf [Rn].5f10.7s2 6.281878; Es [Rn].5f11.7s2 6.36840; Fm [Rn].5f12.7s2 6.50; Md [Rn].5f13.7s2 6.58; "
    "No [Rn].5f14.7s2 6.62621; Lr [Rn].5f14.7s2.7p 4.96; Rf [Rn].5f14.6d2.7s2 6.02; Db [Rn].5f14.6d3.7s2 6.8; "
    "Sg [Rn].5f14.6d4.7s2 7.8; Bh [Rn].5f14.6d5.7s2 7.7; Hs [Rn].5f14.6d6.7s2 7.6; "
)
#: What NIST's brackets stand for.
_CORES = {
    "Ne": "1s2.2s2.2p6",
    "Ar": "[Ne].3s2.3p6",
    "Kr": "[Ar].3d10.4s2.4p6",
    "Cd": "[Kr].4d10.5s2",
    "Xe": "[Cd].5p6",
    "Hg": "[Xe].4f14.5d10.6s2",
    "Rn": "[Hg].6p6",
}
#: The elements NIST has no name for yet in this table: seated by the rule alone.
_UNLISTED = "Mt Ds Rg Cn Nh Fl Mc Lv Ts Og"


def _shells(text: str) -> Shells:
    """NIST's ``[Ne].3s2.3p`` as rooms and how many sit in them."""
    out: Shells = {}
    for part in text.split("."):
        if part.startswith("["):
            out.update(_shells(_CORES[part[1:-1]]))
            continue
        found = re.fullmatch(r"(\d)([spdf])(\d*)", part)
        assert found is not None, part
        out[int(found[1]), _LETTERS.index(found[2])] = int(found[3] or 1)
    return out


_ROWS = [entry.split() for entry in _NIST.strip("; ").split("; ")]
#: The 118 symbols, and NIST's 108 ground states and first ionisation energies, eV.
SYMBOLS: tuple[str, ...] = (*(row[0] for row in _ROWS), *_UNLISTED.split())
GROUND: tuple[Shells, ...] = tuple(_shells(row[1]) for row in _ROWS)
ENERGIES_EV: tuple[float, ...] = tuple(float(row[2]) for row in _ROWS)
#: The elements whose energy stands in brackets at NIST: worked out (round ones) or estimated from
#: neighbours (square ones), not measured.
BRACKETED = (1, 59, 91, 100, 101, 104, 105, 106, 107, 108)


@dataclass(frozen=True)
class State:
    #: Z: so many electrons, and as many charges in the nucleus.
    electrons: int = START
    #: In which order the rooms fill.
    order: Order = "rule"

    def __post_init__(self) -> None:
        if self.order not in get_args(Order):
            raise ValueError("the order is the rule, the levels or the measured one")
        most = MOST if self.order == "rule" else MOST_LISTED
        if isinstance(self.electrons, bool) or not isinstance(self.electrons, int) or not 1 <= self.electrons <= most:
            raise ValueError(f"1 to {most} whole electrons")


def seats(shape: int) -> int:
    """``2(2l + 1)``: the seats of a room."""
    return 2 * (2 * shape + 1)


def rooms(order: Order) -> list[Room]:
    """The rooms in the order they fill: by the rule as far as element 118, by levels as far as the
    sixth. The measured atoms have the rule's rooms, not always its order."""
    if order == "levels":
        return [(n, l) for n in range(1, 7) for l in range(n)]  # noqa: E741 - the sources' letter
    named = [(n, l) for n in range(1, 8) for l in range(n) if n + l <= 8]  # noqa: E741
    return sorted(named, key=lambda room: (room[0] + room[1], room[0]))


def shells(state: State) -> Shells:
    """Who sits where: the rooms with somebody in them, in the order they fill."""
    if state.order == "measured":
        found = GROUND[state.electrons - 1]
        return {room: found[room] for room in rooms("rule") if room in found}
    out: Shells = {}
    left = state.electrons
    for room in rooms(state.order):
        if left == 0:
            break
        out[room] = min(left, seats(room[1]))
        left -= out[room]
    return out


def closings(order: Order) -> list[int]:
    """How many electrons fill the first row, the first two, and so on: a row ends where the next
    electron opens a new level."""
    out: list[int] = []
    taken = 0
    for _, shape in rooms(order):
        if shape == 0 and taken:
            out.append(taken)
        taken += seats(shape)
    return [*out, taken]


def exceptions() -> list[int]:
    """The elements NIST's table seats otherwise than the rule."""
    return [z for z in range(1, MOST_LISTED + 1) if figures(State(z)).agrees is False]


def ground(electrons: int) -> Shells:
    """The ground state: NIST's, or the rule's where NIST lists none."""
    return shells(State(electrons, "measured" if electrons <= MOST_LISTED else "rule"))


def _groups(held: Shells) -> dict[Room, int]:
    """Slater's groups: s and p of a level together (as shape 1), d and f each its own."""
    out: dict[Room, int] = {}
    for (n, l), count in held.items():  # noqa: E741 - the sources' letter
        group = (n, max(l, 1))
        out[group] = out.get(group, 0) + count
    return out


def _felt(charge: int, groups: dict[Room, int], of: Room) -> float:
    """``Z − s`` for an electron of the group ``of``."""
    shield = (groups[of] - 1) * (SAME_FIRST if of == (1, 1) else SAME)
    for group, count in groups.items():
        if group < of:
            shield += count * (NEXT_IN if of[1] == 1 and group[0] == of[0] - 1 else 1.0)
    return charge - shield


def felt_charge(electrons: int) -> float:
    """How many of the nucleus's charges the outermost electron feels, by Slater's rules."""
    groups = _groups(ground(electrons))
    return _felt(electrons, groups, max(groups))


def total_ry(charge: int, held: Shells) -> float:
    """``Σ ((Z − s)/n*)²``: Slater's energy of an atom or ion, rydbergs, to take it all apart."""
    groups = _groups(held)
    if any(n > len(SLATER_N) for n, _ in groups):
        raise ValueError("Slater's rules go to the sixth level")
    return math.fsum(
        count * (_felt(charge, groups, group) / SLATER_N[group[0] - 1]) ** 2 for group, count in groups.items()
    )


def estimate_ev(electrons: int) -> float | None:
    """What it costs to take the outermost electron away, by Slater's rules: the atom's energy less the
    ion's. None from francium on, for which he gives no ``n*``."""
    held = ground(electrons)
    outermost = max(held)
    if outermost[0] > len(SLATER_N):
        return None
    ion = {**held, outermost: held[outermost] - 1}
    left = {room: count for room, count in ion.items() if count}
    return RYDBERG_EV * (total_ry(electrons, held) - total_ry(electrons, left))


def place(electrons: int) -> tuple[int, int]:
    """The element's row and column in the long table of 32 columns, by the rule's rooms: s in columns 1
    and 2, f in 3 to 16, d in 17 to 26, p in 27 to 32; helium at the end, over neon."""
    ends = closings("rule")
    row = next(i for i, end in enumerate(ends) if electrons <= end) + 1
    room, count = list(shells(State(electrons)).items())[-1]
    first = {0: 0, 3: 2, 2: 16, 1: 26}[room[1]]
    return row, 32 if electrons == 2 else first + count


@dataclass(frozen=True)
class ShellFigures:
    symbol: str
    #: (n, l, how many) for every room with somebody in it.
    shells: list[tuple[int, int, int]]
    #: The row the page counts in (a level, in the order by levels), its seats and those still free.
    row: int
    row_seats: int
    free: int
    #: The first ionisation energy, eV (:data:`BRACKETED` says which are not measured), and Slater's estimate.
    energy_ev: float | None
    estimate_ev: float | None
    #: The charge the outermost electron of the ground state feels, by Slater's rules.
    felt: float
    #: Whether NIST's ground state is the rule's; None where NIST lists none.
    agrees: bool | None


def figures(state: State) -> ShellFigures:
    """The page's numbers for ``state``."""
    z = state.electrons
    ends = closings(state.order)
    row = next(i for i, end in enumerate(ends) if z <= end)
    listed = z <= MOST_LISTED
    return ShellFigures(
        symbol=SYMBOLS[z - 1],
        shells=[(*room, count) for room, count in shells(state).items()],
        row=row + 1,
        row_seats=ends[row] - (ends[row - 1] if row else 0),
        free=ends[row] - z,
        energy_ev=ENERGIES_EV[z - 1] if listed else None,
        estimate_ev=estimate_ev(z),
        felt=felt_charge(z),
        agrees=GROUND[z - 1] == shells(State(z)) if listed else None,
    )
