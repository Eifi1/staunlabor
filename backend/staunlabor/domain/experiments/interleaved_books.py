"""Two books that will not part (the page ``phonebooks``): why friction between leafed-together pages grows with the pull.

Two books are laid into each other sheet by sheet and pulled at their spines. They hold far more than the friction of so many loose sheets.

**The mechanism** (Alarcón and others, *Self-amplification of solid friction in interleaved assemblies*, Phys. Rev. Lett. 116, 015502, 2016,
arXiv:1508.03290). At the spine the sheets of a book lie close; where the other book's sheets lie between them they need twice the room. So the
``n``-th sheet from the middle runs at a slant, shifted by ``n·ε`` over the free length ``d``. Pulled along the slant, it presses on the sheets
under it with ``T_n·n·ε/d``, and that pressure gives friction, which lets the operator pull harder. From sheet to sheet their equation (1) reads
``T_n − T_{n+1} = 4·μ·(n·ε/d)·T_n``; smoothed over many sheets it gives ``T(z) = T*·exp(α(1 − z²))`` with ``z = n/M`` (:func:`sheet_n`), the
amplification number ``α = 2·μ·ε·M²/d`` and the whole pull ``2M·T*·√(π/4α)·e^α·erf(√α)``, their equation (3) (:func:`figures`).

**The numbers.** ``2M`` sheets a book, 0.10 mm thick and 12 cm wide, the outermost sheet's 0.01 N and the friction 0.73 they fitted for
``M = 50`` are theirs. (The same group's Quick Study in *Physics Today* 69 (6), 74, 2016, prints 0.01 mm: a slip.) Their curves run to ``α`` just below 9.

**Every other sheet out.** Then nothing has to make room, no sheet runs at a slant, and each holds only the outermost one's 0.01 N.

**The paper's end** (derived). The middle sheets carry most. Once ``T*·e^α`` reaches what a sheet can bear, the paper tears before the books
slide, and no sliding force is given. A sheet's strength is the least the US Government Publishing Office asks of 50-pound (74 g/m²) web-press paper
along the grain, 9.0 kg an inch (*Government Paper Specification Standards* No. 13, 2019), taken for 0.10 mm and in proportion for other sheets.

**What it leaves out.** Friction of paper is higher under a small load, so 0.73 is a mean; sticking and slipping; that the outer sheets of thick books
overlap less than the inner ones; how the load spreads before anything slides, and what happens once a sheet has torn. The model
takes the outermost sheet's 0.01 N as given: the letter puts it down to the paper's stiffness; Taub and others, of the same group
(arXiv:2004.01520), reject that and suggest that the two outer sheets cling to each other. Smoothing over the sheets matters where they are
steep: summed one by one, equation (1) gives nearly twice the pull for the page's books.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Literal

GRAVITY = 9.81
#: The pull on the outermost sheet, N.
OUTER_N = 0.01
#: A sheet's width, m, and what paper of :data:`STRONG_MM` bears along the grain, N a metre of width: 9.0 kg an inch.
WIDTH_M = 0.12
STRENGTH_N_M = 9.0 * 9.80665 / 0.0254
STRONG_MM = 0.1
#: The experiments' curves run up to so large an amplification number.
MEASURED_ALPHA = 9.0
#: For the scale: a person, a small car, kg, and what two armoured vehicles needed for two phone books in 2008, N (8000 pounds).
PERSON_KG = 75.0
CAR_KG = 1000.0
TANKS_N = 8000 * 4.4482216

SHEETS = (10, 400)
GAP_MM = (10.0, 200.0)
THICKNESS_MM = (0.04, 0.15)
FRICTION = (0.2, 1.5)
#: The chart's books: up to so many sheets, this many more each time.
CHART_SHEETS = 200
CHART_STEP = 2

Books = Literal["whole", "thinned"]


@dataclass(frozen=True)
class Setup:
    #: Sheets in each book, an even number.
    sheets: int = 100
    #: From a spine to where the books overlap, mm.
    gap_mm: float = 50.0
    thickness_mm: float = 0.1
    friction: float = 0.73
    #: Every sheet left in, or every other one taken out of both books.
    books: Books = "whole"

    def __post_init__(self) -> None:
        if self.sheets not in range(SHEETS[0], SHEETS[1] + 1, 2):
            raise ValueError("a book has 10 to 400 sheets, an even number")
        if self.books not in ("whole", "thinned"):
            raise ValueError("the books are whole or thinned")
        for value, (low, high), message in (
            (self.gap_mm, GAP_MM, "the gap is 10 to 200 mm"),
            (self.thickness_mm, THICKNESS_MM, "a sheet is 0.04 to 0.15 mm thick"),
            (self.friction, FRICTION, "the friction is 0.2 to 1.5"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


@dataclass(frozen=True)
class BookFigures:
    #: The amplification number; naught with every other sheet out.
    alpha: float
    #: Whether the experiments went so far.
    measured: bool
    #: The pull at which the books slide apart, N, and the mass that hangs as heavily, kg; none if the paper tears first.
    slide_n: float | None
    weight_kg: float | None
    #: The pull on a middle sheet, N, at most what it bears; and what it bears.
    inner_n: float
    strength_n: float
    tears: bool
    #: How many times the pull that books with every other sheet out need; none if the paper tears first.
    harder: float | None
    #: How steeply the outermost sheet runs, degrees.
    tilt_deg: float
    #: From so many sheets a book the paper tears first; none with every other sheet out.
    tear_sheets: float | None
    #: For the scale, N: what hangs as a person, as a small car, and what two armoured vehicles pulled two phone books apart with.
    marks_n: tuple[float, float, float]


def _alpha(setup: Setup) -> float:
    if setup.books == "thinned":
        return 0.0
    return 2 * setup.friction * setup.thickness_mm * (setup.sheets / 2) ** 2 / setup.gap_mm


def _strength_n(setup: Setup) -> float:
    return STRENGTH_N_M * WIDTH_M * setup.thickness_mm / STRONG_MM


def _slide_n(setup: Setup) -> float | None:
    """The pull at which the books slide, N; none if the middle sheets would tear before."""
    alpha = _alpha(setup)
    if alpha == 0:
        return setup.sheets / 2 * OUTER_N
    if alpha >= math.log(_strength_n(setup) / OUTER_N):
        return None
    gain = math.sqrt(math.pi / (4 * alpha)) * math.exp(alpha) * math.erf(math.sqrt(alpha))
    return setup.sheets * OUTER_N * gain


def sheet_n(setup: Setup, place: float) -> float:
    """The pull on the sheet at ``place``, 0 in the middle of the book to 1 outside, as the books start to slide, N; at most what it bears."""
    if not 0 <= place <= 1:
        raise ValueError("a sheet's place is 0 to 1")
    strength = _strength_n(setup)
    return min(strength, OUTER_N * math.exp(min(math.log(strength / OUTER_N) + 1, _alpha(setup) * (1 - place * place))))


def figures(setup: Setup) -> BookFigures:
    """The page's numbers for two equal books."""
    slide = _slide_n(setup)
    strength = _strength_n(setup)
    whole = setup.books == "whole"
    slant = setup.sheets / 2 * setup.thickness_mm / setup.gap_mm if whole else 0.0
    bears = math.log(strength / OUTER_N)
    return BookFigures(
        alpha=_alpha(setup),
        measured=_alpha(setup) <= MEASURED_ALPHA,
        slide_n=slide,
        weight_kg=None if slide is None else slide / GRAVITY,
        inner_n=sheet_n(setup, 0.0),
        strength_n=strength,
        tears=slide is None,
        harder=None if slide is None else slide / (setup.sheets / 2 * OUTER_N),
        tilt_deg=math.degrees(math.atan(slant)),
        tear_sheets=2 * math.sqrt(bears * setup.gap_mm / (2 * setup.friction * setup.thickness_mm)) if whole else None,
        marks_n=(PERSON_KG * GRAVITY, CAR_KG * GRAVITY, TANKS_N),
    )


def ladder(setup: Setup) -> list[tuple[int, float | None, float]]:
    """For books of ever more sheets, all else as set: the sheets, the pull that slides them apart, N, none where the paper tears first, and
    the pull with every other sheet out."""
    rows = []
    for sheets in range(SHEETS[0], CHART_SHEETS + 1, CHART_STEP):
        whole = replace(setup, sheets=sheets, books="whole")
        rows.append((sheets, _slide_n(whole), sheets / 2 * OUTER_N))
    return rows
