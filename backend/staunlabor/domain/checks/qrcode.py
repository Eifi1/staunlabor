"""The code with a hole in it, checked: the four wrong bytes of a 2-L symbol against the standard's own worked
example; level Q's quarter against Denso Wave's; the modules left for the message against the standard's Table 1; the
page's code with fourteen bytes spoilt, still read, against "approx." 30 % of level H; and, derived, the 25 lost
bytes of the same code once their places are known, and the two numbers of the line from two of its points.

Read on 2026-12-24: ISO/IEC 18004:2006 in Public.Resource.Org's copy (Tables 1 and 9 from the page's picture, the
rest from its text), Denso Wave's page on error correction, English Wikipedia's "QR code" and "Reed-Solomon error
correction". The edition is the one of 2006; those of 2015 and 2024 are sold and were not read.

There is no time loop: the page draws the browser port (``simulate/qrcode.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers worked by hand.
"""

from __future__ import annotations

from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import error_correcting_qr as engine

_URL_ISO = "https://law.resource.org/pub/us/cfr/ibr/inc/iec/iec.18004.2006.pdf"
_CITE_ISO = "ISO/IEC 18004:2006, “QR Code 2005 bar code symbology specification”"

_LOW = Source(
    cite=f"{_CITE_ISO}, 6.5.1",
    url=_URL_ISO,
    quote="In a Version 2-L symbol, for example, the total number of codewords is 44; of these, 34 are data codewords "
    "and 10 error correction codewords. From Table 9 it can be seen that the error correction capacity is 4 errors "
    "(where e = 0). Substituting in the formula above, 0 + (2 × 4) = 10 - 2",
)
_RULE = Source(
    cite=f"{_CITE_ISO}, 6.5.1",
    url=_URL_ISO,
    quote="The number of erasures and errors correctable is given by the following formula: e + 2t ≤ d - p … e = "
    "number of erasures, t = number of errors, d = number of error correction codewords, p = number of misdecode "
    "protection codewords. … Whenever the number of erasures is more than half the number of error correction "
    "codewords, p = 3.",
)
_TABLE_1 = Source(
    cite=f"{_CITE_ISO}, Table 1, version 2",
    url=_URL_ISO,
    quote="Version 2: No. of Modules/side (A) 25; Function pattern modules (B) 235; Format and version information "
    "modules (C) 31; Data modules except (C) (D=A²-B-C) 359; Data capacity [codewords] (E) 44; Remainder Bits 7",
)
_TABLE_9 = Source(
    cite=f"{_CITE_ISO}, Table 9, version 2",
    url=_URL_ISO,
    quote="2, 44: L 10, M 16, Q 22, H 28 error correction codewords; (44,34,4), (44,28,8), (44,22,11), (44,16,14)",
)
_QUARTER = Source(
    cite="Denso Wave, “Error correction feature”, QRcode.com",
    url="https://www.qrcode.com/en/about/error_correction.html",
    quote="In this case, the total codewords are 200, 50 of which can be corrected. Thus, the error correction rate "
    "for the total codewords is 25%. This corresponds to QR Code error correction Level Q.",
)
_LEVELS = Source(
    cite=f"{_CITE_ISO}, Table 8",
    url=_URL_ISO,
    quote="Error Correction Level, Recovery Capacity % (approx.): L 7, M 15, Q 25, H 30",
)
_SUBSETS = Source(
    cite="Wikipedia, “Reed–Solomon error correction”, §History",
    url="https://en.wikipedia.org/wiki/Reed%E2%80%93Solomon_error_correction",
    quote="The original theoretical decoder generated potential polynomials based on subsets of k (unencoded message "
    "length) out of n (encoded message length) values of a received message",
)

_PAGE = engine.Setup()
#: The largest blots the page's code survives at its place, the reader not told and told where it lies: what "Set it
#: up" sets, held to the engine's own search by the unit test.
_UNTOLD, _TOLD = 5.7, 7.9
#: The line of the last case: its points at 2 and 5 are left.
_LEFT = ("gone", "right", "gone", "gone", "right", "gone")


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {
        "text": _PAGE.text,
        "level": _PAGE.level,
        "x": _PAGE.x,
        "y": _PAGE.y,
        "radius": _PAGE.radius,
        "known": 0.0,
    }
    out.update(values)
    return out


def _lost_share(known: bool) -> float:
    """Of the page's 44 bytes, per cent that count against the limit under the largest blot the code survives."""
    page = replace(_PAGE, known=known)
    return 100 * engine.figures(replace(page, radius=engine.largest_radius(page))).against / engine.CODEWORDS


def _from_two_points() -> float:
    """The line's rise from its values 12 at x = 2 and 24 at x = 5, as the case sets it."""
    return (24 - 12) / (5 - 2)


CASES: tuple[Case, ...] = (
    Case(
        key="low",
        unit="",
        # (10 - 2)/2 = 4 wrong bytes.
        expected=lambda: (10 - 2) / 2,
        measured=lambda: engine.figures(engine.Setup(level="L", radius=2.5)).limit,
        # A count.
        tolerance=1e-12,
        sources=(_LOW, _RULE),
        setting=_setting(level="L", radius=2.5),
    ),
    Case(
        key="quarter",
        unit="%",
        expected=lambda: 100 * 50 / 200,
        measured=lambda: 100 * engine.figures(engine.Setup(level="Q")).limit / engine.CODEWORDS,
        # 11 of 44 is a quarter to the last bit.
        tolerance=1e-12,
        sources=(_QUARTER, _TABLE_9),
        setting=_setting(level="Q"),
    ),
    Case(
        key="modules",
        unit="",
        # 25² - 235 - 31 = 359, which are 44 bytes and 7 bits.
        expected=lambda: 25**2 - 235 - 31,
        measured=lambda: engine.DATA_MODULES,
        # A count.
        tolerance=1e-12,
        sources=(_TABLE_1,),
        setting=_setting(radius=0.0),
    ),
    Case(
        key="thirty",
        unit="%",
        expected=lambda: 30.0,
        measured=lambda: _lost_share(known=False),
        # The standard says "approx."; 14 of this size's 44 bytes are 31.8 %.
        tolerance=0.07,
        sources=(_LEVELS, _TABLE_9),
        setting=_setting(radius=_UNTOLD),
    ),
    Case(
        key="told",
        unit="%",
        # e <= 28 - 3 = 25 of 44: 56.8 %.
        expected=lambda: 100 * (28 - 3) / 44,
        measured=lambda: _lost_share(known=True),
        # The same quotient by another hand.
        tolerance=1e-12,
        sources=(_RULE, _TABLE_9),
        derived=True,
        setting=_setting(radius=_TOLD, known=1.0),
    ),
    Case(
        key="two_points",
        unit="",
        expected=_from_two_points,
        measured=lambda: (engine.line_figures(4, 4, _LEFT).found or (0, 0))[1],
        # Whole numbers.
        tolerance=1e-12,
        sources=(_SUBSETS,),
        derived=True,
        setting=_setting(a=4.0, b=4.0, marks=",".join(_LEFT)),
    ),
)
