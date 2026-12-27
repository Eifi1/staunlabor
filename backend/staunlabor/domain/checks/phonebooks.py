"""Two books that will not part, checked: the amplification number, the whole pull and the pull summed sheet by sheet by the letter of Alarcón
and others (2016), whose formulas are worked by hand here; the books with every other sheet out by the same letter and the group's Quick Study;
the middle sheet's pull and the number of sheets at which paper tears derived.

Read on 2026-12-26: arXiv:1508.03290v2 (Phys. Rev. Lett. 116, 015502), arXiv:2004.01520v1 (Eur. Phys. J. E 44, 2021), Physics Today 69 (6), 74
(2016), and the US Government Publishing Office's *Government Paper Specification Standards* No. 13 (September 2019).

The expected values are the sources' formulas worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import interleaved_books as engine

_ALARCON = "H. Alarcón, T. Salez, C. Poulard and others, “Self-amplification of solid friction in interleaved assemblies”, Phys. Rev. Lett. 116, 015502 (2016)"
_LETTER = "https://arxiv.org/abs/1508.03290"
_NUMBER = Source(
    cite="R. Taub, T. Salez, H. Alarcón and others, “Nonlinear amplification of adhesion forces in interleaved books” (2020), below equation 1",
    url="https://arxiv.org/abs/2004.01520",
    quote="where α is the Hercules number defined as α = 2µεM²/d, µ is the friction coefficient and ε is the thickness of one sheet.",
)
_WHOLE = Source(
    cite=f"{_ALARCON}, below equation 2; the whole pull is 2M times the mean of T(z)",
    url=_LETTER,
    quote="we get by integration the local traction force T(z) = T* exp[α(1 − z²)].",
)
_SHEETS = Source(
    cite=f"{_ALARCON}, equation 1: T_n − T_{{n+1}} = 4µH_nT_n with H_n = nε/d, and T_M = T*",
    url=_LETTER,
    quote="the total traction force is defined by T = 2 Σ T_k.",
)
_FLAT = Source(
    cite="K. Dalnoki-Veress, T. Salez and F. Restagno, “Why can’t you separate interleaved books?”, Physics Today 69 (6), 74 (2016)",
    url="https://aip.brightspotcdn.com/PTO.v69.i6.74_1.online.pdf",
    quote="As the angles tend to zero, the friction force is due to all the independent sheets, each experiencing local friction T*.",
)
_PAPER = Source(
    cite="US Government Publishing Office, Government Paper Specification Standards No. 13 (2019), runability requirements: 9.0 for 50 pounds",
    url="https://www.gpo.gov/docs/default-source/forms-and-standards-files-for-vendors/vol_13.pdf",
    quote="Tensile strength: Average not less than (kg/in) for the machine direction (MD) and cross direction (CD)-",
)

#: Written out again: half the page's sheets, their thickness, the gap, m, the friction, the outermost sheet's pull, N.
_M, _E, _D, _MU, _OUTER = 50, 0.0001, 0.05, 0.73, 0.01
_ALPHA = 2 * _MU * _E * _M**2 / _D


def _mean() -> float:
    """The mean of exp(α(1 − z²)) over the sheets, in twenty thousand strips."""
    strips = 20_000
    return sum(math.exp(_ALPHA * (1 - ((k + 0.5) / strips) ** 2)) for k in range(strips)) / strips


def _summed(gap_m: float) -> float:
    """Equation 1 from the outermost sheet inwards, one by one, both halves of the book."""
    pull = total = _OUTER
    for n in range(_M - 1, 0, -1):
        pull /= 1 - 4 * _MU * n * _E / gap_m
        total += pull
    return 2 * total


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "sheets": setup.sheets,
        "gap_mm": setup.gap_mm,
        "thickness_mm": setup.thickness_mm,
        "friction": setup.friction,
        "books": setup.books,
    }


_PAGE = engine.Setup()
_THINNED = engine.Setup(books="thinned")
_FAR = engine.Setup(gap_mm=200.0)


CASES: tuple[Case, ...] = (
    Case(
        key="number",
        unit="",
        expected=lambda: _ALPHA,
        measured=lambda: engine.figures(_PAGE).alpha,
        tolerance=1e-9,
        sources=(_NUMBER,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="whole",
        unit="N",
        expected=lambda: 2 * _M * _OUTER * _mean(),
        measured=lambda: engine.figures(_PAGE).slide_n or 0.0,
        tolerance=1e-6,
        sources=(_WHOLE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="summed",
        unit="N",
        expected=lambda: _summed(0.2),
        measured=lambda: engine.figures(_FAR).slide_n or 0.0,
        # The engine smooths over the sheets, the sum does not.
        tolerance=0.005,
        sources=(_SHEETS,),
        setting=_setting(_FAR),
    ),
    Case(
        key="thinned",
        unit="N",
        # Fifty of the hundred sheets are left, each held by 0.01 N.
        expected=lambda: 50 * _OUTER,
        measured=lambda: engine.figures(_THINNED).slide_n or 0.0,
        tolerance=1e-9,
        sources=(_FLAT,),
        setting=_setting(_THINNED),
    ),
    Case(
        key="middle",
        unit="N",
        expected=lambda: _OUTER * math.exp(_ALPHA),
        measured=lambda: engine.figures(_PAGE).inner_n,
        tolerance=1e-9,
        sources=(_WHOLE, _NUMBER),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="tears",
        unit="",
        # Where a middle sheet's pull is 9.0 kg an inch over 12 cm.
        expected=lambda: 2 * math.sqrt(math.log(9.0 * 9.80665 / 0.0254 * 0.12 / _OUTER) * _D / (2 * _MU * _E)),
        measured=lambda: engine.figures(_PAGE).tear_sheets or 0.0,
        tolerance=1e-9,
        sources=(_WHOLE, _PAPER),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
