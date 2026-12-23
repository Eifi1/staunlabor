"""Same formula, another shape, checked: the eighteen octanes, built one by one, and the
number for thirty carbon atoms, counted without building, against the tables; isobutane's
path number against Wikipedia's worked example and the pairs three bonds apart against
Wiener's own; and his formula for the boiling point of two branched molecules against
NIST's mean of the measurements.

The task's figures were written from memory. All its counts hold, and so do the pentanes'
boiling points. Wiener's formula is no confirmation of itself: its two numbers were fitted
to 37 molecules, and the two checked here are among them. NIST's values were read apart
from his table.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import alkane_isomers as engine

_ALKANE = "https://en.wikipedia.org/wiki/Alkane"
_NIST = "https://webbook.nist.gov/cgi/cbook.cgi?ID={}&Units=SI&Mask=4"
#: Zero degrees Celsius, in kelvin.
_ZERO_C = 273.15

_OCTANES = Source(
    cite="Wikipedia, “Alkane”, §Isomerism",
    url=_ALKANE,
    quote="C8: 18 isomers: octane, 2-methylheptane, 3-methylheptane, 4-methylheptane, 2,2-dimethylhexane, "
    "2,3-dimethylhexane, 2,4-dimethylhexane, 2,5-dimethylhexane, 3,3-dimethylhexane, 3,4-dimethylhexane, "
    "3-ethylhexane, 2,2,3-trimethylpentane, 2,2,4-trimethylpentane, 2,3,3-trimethylpentane, "
    "2,3,4-trimethylpentane, 3-ethyl-2-methylpentane, 3-ethyl-3-methylpentane, 2,2,3,3-tetramethylbutane",
)
_BY_HAND = Source(
    cite="Henry R. Henze and Charles M. Blair, “The number of isomeric hydrocarbons of the methane series”, "
    "J. Am. Chem. Soc. 53 (1931) 3077, Summary and Table II",
    url="https://oeis.org/A000601/a000601_1.pdf",
    quote="The totals obtained by use of these mathematical formulas agree exactly through the tetradecanes with "
    "the numbers required by theory as tested by actually writing all the possible structural formulas. … "
    "8: 18 … 30: 4,111,846,763",
)
_SEQUENCE = Source(
    cite="The On-Line Encyclopedia of Integer Sequences, A000602, with its table of n, a(n)",
    url="https://oeis.org/A000602",
    quote="Number of n-node unrooted quartic trees; number of n-carbon alkanes C(n)H(2n+2) ignoring stereoisomers. "
    "… 30 4111846763",
)
_BUTANE = Source(
    cite="Wikipedia, “Wiener index”, §Example",
    url="https://en.wikipedia.org/wiki/Wiener_index",
    quote="The isobutane molecule has three pairs of vertices at distances one from each other (the three "
    "leaf-center pairs), and three pairs at distance two (the leaf-leaf pairs). Therefore, its Wiener index is "
    "3 × 1 + 3 × 2 = 9.",
)
_WIENER = Source(
    cite="Harry Wiener, “Structural Determination of Paraffin Boiling Points”, J. Am. Chem. Soc. 69 (1947) 17, "
    "p. 17 and equation (4)",
    url="https://doi.org/10.1021/ja01193a005",
    quote="The polarity number p is defined as the number of pairs of carbon atoms which are separated by three "
    "carbon-carbon bonds. E.g., for 2,3-dimethylpentane … = 6 … The resulting equation is Δt = 98/n² Δw + 5.5 Δp",
)
_NEOPENTANE = Source(
    cite="NIST Chemistry WebBook, Neopentane, Phase change data",
    url=_NIST.format("C463821"),
    quote="T boil 282.6 ± 0.5 K AVG N/A Average of 17 values",
)
_DIMETHYLBUTANE = Source(
    cite="NIST Chemistry WebBook, Butane, 2,3-dimethyl-, Phase change data",
    url=_NIST.format("C79298"),
    quote="T boil 331.2 ± 0.2 K AVG N/A Average of 65 out of 73 values",
)


def _estimate(isomer: str) -> float:
    boils = engine.estimate_c(engine.laid(isomer).skeleton)
    assert boils is not None
    return boils


CASES: tuple[Case, ...] = (
    Case(
        key="octanes",
        unit="",
        expected=lambda: 18,
        measured=lambda: len(engine.grown(8)),
        # A count is right or wrong.
        tolerance=1e-12,
        sources=(_OCTANES, _BY_HAND),
        setting={"carbons": 8, "isomer": "n7"},
    ),
    Case(
        key="thirty",
        unit="",
        expected=lambda: 4_111_846_763,
        measured=lambda: engine.count(30),
        tolerance=1e-12,
        sources=(_BY_HAND, _SEQUENCE),
        # As far as one can build; thirty stand in the trick's chart alone.
        setting={"carbons": 8, "isomer": "n8"},
    ),
    Case(
        key="isobutane",
        unit="",
        # Three pairs one bond apart, three pairs two bonds apart.
        expected=lambda: 3 * 1 + 3 * 2,
        measured=lambda: engine.path_number(engine.laid("2m3").skeleton),
        tolerance=1e-12,
        sources=(_BUTANE,),
        setting={"carbons": 4, "isomer": "2m3"},
    ),
    Case(
        key="pairs",
        unit="",
        expected=lambda: 6,
        measured=lambda: engine.three_apart(engine.laid("23m5").skeleton),
        tolerance=1e-12,
        sources=(_WIENER,),
        setting={"carbons": 7, "isomer": "23m5"},
    ),
    Case(
        key="neopentane",
        unit="°C",
        expected=lambda: 282.6 - _ZERO_C,
        measured=lambda: _estimate("22m3"),
        # NIST gives half a degree either way, 5 % of so small a number.
        tolerance=0.05,
        sources=(_WIENER, _NEOPENTANE),
        setting={"carbons": 5, "isomer": "22m3"},
    ),
    Case(
        key="dimethylbutane",
        unit="°C",
        expected=lambda: 331.2 - _ZERO_C,
        measured=lambda: _estimate("23m4"),
        # Wiener's formula misses his 37 molecules by half a degree on average, 1 % here.
        tolerance=0.01,
        sources=(_WIENER, _DIMETHYLBUTANE),
        setting={"carbons": 6, "isomer": "23m4"},
    ),
)
