"""How soap carries grease into water (the page ``soap``): single molecules up to
a certain amount, and from there on balls with their tails inside, where grease
has room.

**The soap** is sodium alkyl sulfate, the washing agent of shampoo and toothpaste,
since it is the one measured best: an ion for a head, which water holds, and a
chain of carbon for a tail, which water drives out. With twelve carbons it is
sodium dodecyl sulfate, SDS. Soap proper has another head on the same tail; with
twelve carbons in all its limit is 24.4 mmol/L (Mukerjee and Mysels 1971,
compound 273) against 8.2.

**The limit** (:func:`limit_mmol`), the critical micelle concentration. P.
Mukerjee and K. J. Mysels, *Critical Micelle Concentrations of Aqueous Surfactant
Systems*, NSRDS-NBS 36 (1971), list Flockhart's three at 25 °C, by one method:
32.7, 8.16 and 2.05 mmol/L for 10, 12 and 14 carbons. They lie on a straight line
of ``log10`` over the number of carbons (:data:`RULE_A`, :data:`RULE_B`): each
carbon more divides the limit by 1.999, two within the measurement. The line is
fitted to those three alone; it meets the same list's 64.58 (nine carbons) and
16.0 (eleven), both at 21 °C, and its 130 (eight, at 30 °C) within 3 per cent.

**The balls** (:func:`singles_mmol`). The law of mass action, ``n S ⇌ M``:
``[M] = K·[S]ⁿ`` and ``S_tot = [S] + n·K·[S]ⁿ``; ``K`` from the limit by Phillips's
definition, the bend of the curve, as English Wikipedia's "Thermodynamics of
micellization" gives it after Olesen 2015: ``K = (n − 2)/(n²(2n − 1)) · (CMC ·
(2n² − n)/(2n² − 2))^(1 − n)``. Solved by halving, in logarithms.

**The ball's size** (:func:`ball`): as many tails as fill a ball whose middle a
stretched tail just reaches, ``4π·l³/(3v)`` (R. Nagarajan, *Langmuir* 18 (2002) 31,
Table 1), with ``v/l`` = 21 Å² for one tail (the same) and Tanford's length, 0.280
nm for the last group and 0.1265 nm for each other (Danov et al.,
arXiv:1905.01940, eq. 5.1). 56 for SDS, where about 62 is the usual figure (Wikipedia,
"Sodium dodecyl sulfate").

**The grease** is hexadecane, the oil this was measured with: about two molecules
a ball (:data:`HELD`), Ariyaprakai and Dungan's estimate as Urbina-Villalba's group
quotes it with the measured solubilities (arXiv:1710.09503): 0.007, 0.036, 0.067
and 0.109 per cent by weight in 1, 2, 3 and 4 per cent of SDS.

**What it leaves out.** The heads' charge and the sodium, so that salt, which
lowers the limit, changes nothing here and the single molecules rise a little
above it. Balls of many sizes, and the rods longer tails can form. Other
temperatures than 25 °C; in the cold long tails do not dissolve at all. That a
ball with oil in it swells. The way there: how fast oil gets into the balls (700
hours in the measurement), and the drops which in washing carry off most of the
grease, coated with soap but far larger than any ball.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Limits measured at 25 °C, mmol/L, by the carbons of the tail: what the rule is laid through.
MEASURED: tuple[tuple[int, float], ...] = ((10, 32.7), (12, 8.16), (14, 2.05))
#: Limits of the same list the rule was not laid through: 9 and 11 carbons at 21 °C, 8 at 30 °C.
OTHERS: tuple[tuple[int, float], ...] = ((8, 130.0), (9, 64.58), (11, 16.0))

#: ``log10(limit) = A − B·N``, the straight line through the three: their mean, and half the way
#: from the first to the last, which is what least squares makes of three equal steps.
RULE_B = (math.log10(MEASURED[0][1]) - math.log10(MEASURED[2][1])) / 4
RULE_A = sum(math.log10(limit) for _, limit in MEASURED) / 3 + 12 * RULE_B

#: Tanford's stretched tail, nm: the last group and each other one.
END_NM = 0.280
LINK_NM = 0.1265
#: ``v/l`` of one tail, nm²: Nagarajan's 21 Å².
SECTION_NM2 = 0.21

#: SDS, g/mol, one CH₂ more or less, and hexadecane, C₁₆H₃₄.
SDS_G_MOL = 288.38
LINK_G_MOL = 14.027
GREASE_G_MOL = 226.448
#: Molecules of hexadecane in a ball, about.
HELD = 2.0

#: The piece of water the page draws, nm: width, height and depth; and how many molecules of
#: one mmol/L are in it (Avogadro's number, 10⁻²⁴ L to the nm³).
WINDOW_NM = (40.0, 24.0, 8.0)
SEEN_PER_MMOL = WINDOW_NM[0] * WINDOW_NM[1] * WINDOW_NM[2] * 6.02214076e-4

#: The engine's bounds: the carbons of the tail, the soap in the water, mmol/L.
TAIL = (8, 16)
TOTAL = (0.0, 200.0)

#: 200 mmol/L halved 60 times are far below the last bit.
_HALVINGS = 60


@dataclass(frozen=True)
class Bath:
    """Water with soap in it: the carbons of the soap's tail and how much there is, mmol/L."""

    tail: int = 12
    total_mmol: float = 0.0

    def __post_init__(self) -> None:
        if self.tail != int(self.tail) or not TAIL[0] <= self.tail <= TAIL[1]:
            raise ValueError("the tail has 8 to 16 carbons")
        if not (math.isfinite(self.total_mmol) and TOTAL[0] <= self.total_mmol <= TOTAL[1]):
            raise ValueError("the soap is 0 to 200 mmol/L")


@dataclass(frozen=True)
class SoapFigures:
    """What the page shows: the limit, the molecules in a full ball, the soap single
    and in balls, the balls, both as counted in the piece of water drawn, and the soap
    and the grease its balls hold, in grams a litre."""

    limit_mmol: float
    ball: int
    singles_mmol: float
    in_balls_mmol: float
    share: float
    balls_mmol: float
    seen_singles: float
    seen_balls: float
    soap_g_l: float
    grease_g_l: float


def limit_mmol(tail: float) -> float:
    """The limit from which balls form, mmol/L: ``10^(A − B·N)``."""
    return 10 ** (RULE_A - RULE_B * tail)


def ball(tail: int) -> int:
    """The molecules in a ball: ``4π·l³/(3v)`` with ``v = 0.21 nm²·l``, to the nearest whole one."""
    length = END_NM + (tail - 1) * LINK_NM
    return math.floor(4 * math.pi * length * length / (3 * SECTION_NM2) + 0.5)


def _log_k(tail: int) -> float:
    """``ln K`` of ``n S ⇌ M``, concentrations in mmol/L, from the limit."""
    n = ball(tail)
    bend = limit_mmol(tail) * (2 * n * n - n) / (2 * n * n - 2)
    return math.log((n - 2) / (n * n * (2 * n - 1))) + (1 - n) * math.log(bend)


def singles_mmol(bath: Bath) -> float:
    """``[S]``, the soap that swims alone: the root of ``[S] + n·K·[S]ⁿ = S_tot``, by halving."""
    total = bath.total_mmol
    if total == 0:
        return 0.0
    n = ball(bath.tail)
    log_nk = math.log(n) + _log_k(bath.tail)
    low, high = 0.0, total
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        # In logarithms: a power of 74 leaves the range of the numbers.
        if middle >= total or log_nk + n * math.log(middle) > math.log(total - middle):
            high = middle
        else:
            low = middle
    return (low + high) / 2


def figures(bath: Bath) -> SoapFigures:
    """Everything the page shows of a bath."""
    n = ball(bath.tail)
    singles = singles_mmol(bath)
    # From the law, not as what is left of the total: below the limit that difference is all rounding.
    in_balls = math.exp(math.log(n) + _log_k(bath.tail) + n * math.log(singles)) if singles > 0 else 0.0
    balls = in_balls / n
    return SoapFigures(
        limit_mmol=limit_mmol(bath.tail),
        ball=n,
        singles_mmol=singles,
        in_balls_mmol=in_balls,
        share=in_balls / bath.total_mmol if bath.total_mmol > 0 else 0.0,
        balls_mmol=balls,
        seen_singles=singles * SEEN_PER_MMOL,
        seen_balls=balls * SEEN_PER_MMOL,
        soap_g_l=bath.total_mmol * (SDS_G_MOL + LINK_G_MOL * (bath.tail - 12)) / 1000,
        grease_g_l=balls * HELD * GREASE_G_MOL / 1000,
    )
