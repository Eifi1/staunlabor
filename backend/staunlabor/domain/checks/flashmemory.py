"""Trapped electrons, checked: what one electron shifts, by the formula of Spinelli, Compagnoni and Lacaita's review; the steps
between sixteen levels, by Wikipedia; the thousand electrons a patent names for 90 nm; the thinnest wall that keeps a bit for ten
years, against the same review's 3.5 to 4.5 nm; and an electron's wait while writing and at rest, by hand (derived).

The task named Wikipedia's "Flash memory" and "Floating-gate MOSFET". Both were read and neither has a number of electrons or a
formula for the cell; those are from the review, the patent and two works on tunnelling.

The page draws the browser port (``simulate/flashmemory.ts``), held to this engine by ``simulate/cases``. The expected values are
the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flash_memory as engine

_REVIEW_URL = "https://www.mdpi.com/2073-431X/6/2/16"
_SHIFT = Source(
    cite="A. S. Spinelli, C. Monzio Compagnoni, A. L. Lacaita, “Reliability of NAND Flash Memories: Planar Cells and Emerging "
    "Issues in 3D Devices”, Computers 6 (2017) 16, section 2 and eq. (1)",
    url=_REVIEW_URL,
    quote="Whenever a charge Q is stored in the floating gate, simple electrostatics [32] shows that the threshold voltage VT of the "
    "cell becomes VT = VT0 − Q/Cpp, (1) where VT0 is the so-called neutral threshold voltage, corresponding to zero charge on the "
    "floating gate, and Cpp is the interpoly dielectric capacitance.",
)
_THIN = Source(
    cite="A. S. Spinelli, C. Monzio Compagnoni, A. L. Lacaita, “Reliability of NAND Flash Memories: Planar Cells and Emerging "
    "Issues in 3D Devices”, Computers 6 (2017) 16, section 3.3",
    url=_REVIEW_URL,
    quote="it was found that a ten-year retention requirement could be satisfied with a minimum tunnel oxide thickness around "
    "3.5 – 4.5 nm [56,165], much thinner than the 7–8 nm usually adopted",
)
_LEVELS = Source(
    cite="Wikipedia, “Multi-level cell”, section “Quad-level cell”",
    url="https://en.wikipedia.org/wiki/Multi-level_cell",
    quote="NAND memory that stores 4 bits per cell, commonly referred to as quad-level-cell (QLC), using 16 discrete charge "
    "levels (states) in each individual transistor",
)
_PATENT = Source(
    cite="US patent 8 163 626 B2, “Enhancing NAND flash floating gate performance”, description",
    url="https://patents.google.com/patent/US8163626B2/en",
    quote="At each technology node, the number of electrons stored in the FG decreases from, for example, approximately 1,000 "
    "electrons at the 90 nm node to ˜100 electrons at the 30 nm node.",
)
_FOWLER = Source(
    cite="“The charge transport mechanism and electron trap nature in thermal oxide on silicon”, arXiv:1604.03353, eq. (2) and "
    "the text below it",
    url="https://arxiv.org/abs/1604.03353",
    quote="Taking Φ0 = 2.9 eV for simulations of experimental data with Eq. (2), we get the electron effective mass in SiO2 "
    "m∗/me = 0.5 ± 0.02 at both positive and negative biases on the poly-Si electrode.",
)
_WKB = Source(
    cite="A. Gehring, “Simulation of Tunneling in Semiconductor Devices”, dissertation, TU Wien 2003, section 3.7, eqs. (3.119) to "
    "(3.121), and section 3.5.1, eq. (3.55)",
    url="https://www.iue.tuwien.ac.at/phd/gehring/node60.html",
    quote="Schuegraf and Hu derived correction terms for this expression to make it applicable to the regime of direct tunneling",
)

_E = 1.602176634e-19
_H = 6.62607015e-34
_M = 0.5 * 9.1093837e-31
_PHI = 2.9 * _E
_AREA = (30e-9) ** 2
#: The capacity above an island of 30 nm and below it, F.
_TOP = 3.9 * 8.8541878e-12 * _AREA / 5.3e-9
_WALL = 3.9 * 8.8541878e-12 * _AREA / 8e-9


def _by_hand(volt: float) -> float:
    """An electron's wait, s: the wave's decay summed over the wall by Simpson's rule, as far as the barrier stands above it."""
    deep = 8e-9 * min(1.0, _PHI / (volt * _E))
    # Put as x = deep·(1 − u²), so that the root's steep end is smooth.
    n = 2000

    def slope(u: float) -> float:
        above = max(0.0, _PHI - volt * _E * deep * (1 - u * u) / 8e-9)
        return math.sqrt(2 * _M * above) * 2 * u * deep

    each = [slope(k / n) for k in range(n + 1)]
    summed = (each[0] + each[-1] + 4 * sum(each[1:-1:2]) + 2 * sum(each[2:-1:2])) / (3 * n)
    through = math.exp(-2 * summed * 2 * math.pi / _H)
    bent = (1 - math.sqrt(max(0.0, 1 - volt * _E / _PHI))) ** 2
    current = _E**3 / (8 * math.pi * _H * _PHI * bent) * (volt / 8e-9) ** 2 * through
    return _E / (current * _AREA)


def _thinnest_nm() -> float:
    """The thinnest wall at which a cell with one bit is still read rightly after ten years, by halving."""
    low, high = 3.0, 8.0
    for _ in range(40):
        middle = (low + high) / 2
        if engine.figures(engine.Cell(wall_nm=middle, bits=1)).misread_s < 10 * engine.YEAR_S:
            low = middle
        else:
            high = middle
    return high


def _setting(**part: float) -> dict[str, float | str]:
    return {"wall_nm": 8.0, "size_nm": 30.0, "volts": 16.0, "bits": 2, **part}


CASES: tuple[Case, ...] = (
    Case(
        key="shift",
        unit="mV",
        expected=lambda: 1000 * _E / _TOP,
        measured=lambda: engine.figures(engine.Cell()).shift_mv,
        tolerance=1e-9,
        sources=(_SHIFT,),
        setting=_setting(),
    ),
    Case(
        key="levels",
        unit="",
        # Sixteen levels have fifteen steps between them; the full island by hand, to whole electrons.
        expected=lambda: round(3 * _TOP / _E) / 15,
        measured=lambda: engine.figures(engine.Cell(bits=4)).step_electrons,
        tolerance=1e-9,
        sources=(_LEVELS,),
        setting=_setting(bits=4),
    ),
    Case(
        key="patent",
        unit="",
        expected=lambda: 1000.0,
        measured=lambda: float(engine.figures(engine.Cell(size_nm=90.0)).electrons),
        # The patent says "approximately".
        tolerance=0.1,
        sources=(_PATENT,),
        setting=_setting(size_nm=90.0),
    ),
    Case(
        key="thinnest",
        unit="nm",
        # The middle of 3.5 to 4.5 nm; the range alone is an eighth either way.
        expected=lambda: 4.0,
        measured=_thinnest_nm,
        tolerance=0.15,
        sources=(_THIN,),
        setting=_setting(wall_nm=4.5, bits=1),
    ),
    Case(
        key="into",
        unit="ns",
        expected=lambda: 1e9 * _by_hand(16 * _TOP / (_TOP + _WALL)),
        measured=lambda: 1e9 * engine.figures(engine.Cell()).in_s,
        tolerance=1e-6,
        sources=(_FOWLER, _WKB),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="out",
        unit="s",
        expected=lambda: _by_hand(110 * _E / (_TOP + _WALL)),
        measured=lambda: engine.figures(engine.Cell()).out_s,
        tolerance=1e-6,
        sources=(_WKB, _FOWLER),
        derived=True,
        setting=_setting(),
    ),
)
