"""The sheet that keeps its shape, checked: A4's and A5's measures as the standard's table has them, A4's sixteenth of a square metre, the American
sheets' other ratio, the copier's 71 %, and the paper two Letter pages leave empty on one.

Read on 2026-12-28: M. Kuhn, "International standard paper sizes" (cl.cam.ac.uk), Wikipedia, "ISO 216". No source gives the empty share as a
number: that case is derived from Kuhn's ratio. The expected values are worked by hand, never by the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import a4_ratio as engine

_KUHN_CITE = "M. Kuhn, “International standard paper sizes”, University of Cambridge"
_KUHN_URL = "https://www.cl.cam.ac.uk/~mgk25/iso-paper.html"
_ISO_URL = "https://en.wikipedia.org/wiki/ISO_216"
_A4 = Source(
    cite="Wikipedia, “ISO 216”, A series",
    url=_ISO_URL,
    quote="The most used of this series is the A4 paper size, which is 210 mm by 297 mm",
)
_A5 = Source(
    cite="Wikipedia, “ISO 216”, A series",
    url=_ISO_URL,
    quote="Then, the size of A5 paper is half of A4, i.e. 148 mm × 210 mm.",
)
_FLOOR = Source(
    cite=f"{_KUHN_CITE}, Calculating the dimensions",
    url=_KUHN_URL,
    quote="and then progressively dividing these values by two to obtain the smaller sizes, each time rounding the result to the next lower "
    "integer number of millimeters",
)
_AREA = Source(
    cite=f"{_KUHN_CITE}, Application examples",
    url=_KUHN_URL,
    quote="Therefore, the A4 format has an area of 1/16 m² and weighs with the common paper quality 5 g per page.",
)
_US = Source(
    cite=f"{_KUHN_CITE}, North American paper users",
    url=_KUHN_URL,
    quote="While all ISO paper formats have consistently the same aspect ratio of sqrt(2) = 1.414, the U.S. format series has two different "
    "alternating aspect ratios 17/11 = 1.545 and 22/17 = 1.294. Therefore, you cannot reduce or magnify from one U.S. format to the next higher "
    "or lower without leaving an empty margin",
)
_COPIER = Source(
    cite=f"{_KUHN_CITE}, Application examples",
    url=_KUHN_URL,
    quote="By setting the magnification factor on the copying machine to 71% (that is sqrt(0.5)), or by pressing the A3→A4 button that is "
    "available on most copying machines, both A4 pages of the journal article together will fill exactly the A4 page",
)

_FOUR = engine.Setup("a", cuts=4)
_FIVE = engine.Setup("a", cuts=5)
_TABLOID = engine.Setup("letter", cuts=3)
_LETTER = engine.Setup("letter", cuts=4)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"sheet": s.sheet, "cuts": s.cuts}


CASES: tuple[Case, ...] = (
    Case(
        key="a4",
        unit="mm",
        expected=lambda: 297.0,
        measured=lambda: float(engine.figures(_FOUR).long_mm),
        tolerance=1e-12,
        sources=(_A4,),
        setting=_setting(_FOUR),
    ),
    Case(
        key="a5",
        unit="mm",
        expected=lambda: 148.0,
        measured=lambda: float(engine.figures(_FIVE).short_mm),
        tolerance=1e-12,
        sources=(_A5, _FLOOR),
        setting=_setting(_FIVE),
    ),
    Case(
        key="area",
        unit="cm²",
        expected=lambda: 10_000 / 16,
        measured=lambda: engine.figures(_FOUR).area_cm2,
        tolerance=1e-9,
        sources=(_AREA,),
        setting=_setting(_FOUR),
    ),
    Case(
        key="tabloid",
        unit="",
        expected=lambda: 17 / 11,
        measured=lambda: engine.figures(_TABLOID).ratio,
        tolerance=1e-9,
        sources=(_US,),
        setting=_setting(_TABLOID),
    ),
    Case(
        key="copier",
        unit="%",
        expected=lambda: 100 * math.sqrt(0.5),
        measured=lambda: 100 * engine.figures(_FOUR).factor,
        tolerance=1e-9,
        sources=(_COPIER,),
        setting=_setting(_FOUR),
    ),
    Case(
        key="blank",
        unit="%",
        # Two Letter pages side by side are 17 by 11 inches; on 11 by 8.5 the width decides, 11/17.
        expected=lambda: 100 * (1 - 2 * (11 / 17) ** 2),
        measured=lambda: 100 * engine.figures(_LETTER).blank,
        tolerance=1e-9,
        sources=(_US,),
        setting=_setting(_LETTER),
        derived=True,
    ),
)
