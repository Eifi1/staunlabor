"""Red cabbage, blue cabbage, checked: the step from purple to blue by Henderson and Hasselbalch; how much more
cabbage juice swallows at 612 nm in pH 8 than in pH 5, against a measurement; how far the most swallowed light moves
from pH 1 to 8, against another; the light a glass lets through, by Beer and Lambert (derived); and the pH of the
two sodas from carbonic acid's constants (both derived).

The task named three articles of Wikipedia, which have the colours but no constants. The constants come from
papers on cabbage's own dyes and, for the last step and two heights, on a close relative. Two sources were not
read: the archive HAL, where the work on cabbage's spectra stands, asks for a browser check, which was not got round,
and of Ahmadiani 2016 and Chigurupati 2002 only the abstracts are free, which have the figures used here.

There is no time loop: the page draws the browser port (``simulate/cabbage.ts``), held to this engine by
``engine-cases.json``. The widths of the four bells are the page's own, so the two measurements check them.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import natural_indicator as engine

_OS = "https://openstax.org/books/chemistry-2e/pages/14-5-polyprotic-acids"

_RATIO = Source(
    cite="Wikipedia, “pH indicator”, §Theory",
    url="https://en.wikipedia.org/wiki/PH_indicator",
    quote="pH = pKa + log10 [Ind−]/[HInd]",
)
_STEPS = Source(
    cite="J.-A. Fenger et al., Int. J. Mol. Sci. 22 (2021) 4551, §2.1",
    url="https://doi.org/10.3390/ijms22094551",
    quote="Anthocyanins under their flavylium form (AH+) are typically diacids undergoing a first proton loss from C7-OH "
    "(pKa1 ≈ 4), followed by a second one from C4′-OH around neutrality. Thus, at pH 7, cyanidin glycosides from RC or "
    "PSP are a mixture of neutral (A7) and anionic (A4′7) bases (pKa2 = 7.0–7.3)",
)
_JUICE = Source(
    cite="N. Chigurupati, L. Saiki, C. Gayser, A. K. Dash, International Journal of Pharmaceutics (2002), abstract",
    url="https://doi.org/10.1016/s0378-5173(02)00246-6",
    quote="The absorbencies of red cabbage solution (0.12% w/v) at different pH values ranging from 5.0 to 8.0 (with "
    "increments of 0.2), was measured at the AW of 612 nm. The resulted absorbencies ranged from 0.31 to 1.91 and were "
    "used to determine its pK(a). The pK(a) determined by this method was within a range of 6.8-7.2.",
)
_SHIFT = Source(
    cite="N. Ahmadiani, R. J. Robbins, T. M. Collins, M. M. Giusti, Food Chemistry (2016), abstract",
    url="https://doi.org/10.1016/j.foodchem.2015.11.032",
    quote="The ε in acidified MeOH and buffer pH 1 ranged between ~16,000-30,000 and ~13,000-26,000 L/mol cm, "
    "respectively. … There were bathochromic shifts (81-105 nm) from pH 1 to 8",
)
_BLUE = Source(
    cite="P. R. Denish et al., Science Advances 7 (2021) eabe7871, Fig. 1",
    url="https://doi.org/10.1126/sciadv.abe7871",
    quote="λmax for FD&C Blue No. 1 is 630 nm, spirulina is 617 nm, RCAs at pH 8 are 608 nm",
)
_RED = Source(
    cite="Y. Chen et al., Molecules 23 (2018) 991, §2",
    url="https://doi.org/10.3390/molecules23050991",
    quote="With our HPLC conditions, the maximum absorption wavelengths of most anthocyanin peaks were approximately "
    "520 nm",
)
_CARBONIC = Source(
    cite="P. Flowers et al., Chemistry 2e (OpenStax 2019), §14.5 Polyprotic Acids",
    url=_OS,
    quote="Ka1=4.3×10−7 … Ka2=4.7×10−11",
)
_BASE = Source(
    cite="P. Flowers et al., Chemistry 2e (OpenStax 2019), §14.7, Example 14.22 (b)",
    url="https://openstax.org/books/chemistry-2e/pages/14-7-acid-base-titrations",
    quote="Kb = Kw/Ka … the pH may be calculated via the usual ICE approach: Kb = x²/0.0500 M",
)

#: The sources' numbers, written out again by hand.
_K1, _K2, _KW = 4.3e-7, 4.7e-11, 1e-14


def _setting(ph: float) -> dict[str, float | str]:
    return {"ph": ph, "strength_umol_l": 20.0}


def _at_612(ph: float) -> float:
    return engine.absorbance(engine.shares(ph), 20.0, 612.0)


def _step() -> float:
    _, purple, blue, _ = engine.figures(engine.Setup(8.15)).shares
    return blue / purple


def _washing() -> float:
    """``x²/(c − x) = Kw/K₂`` with 10 g of 105.99 g/mol in a litre: x = 4.4·10⁻³ mol/L of hydroxide."""
    kb, c = _KW / _K2, 10 / 105.99
    return 14 + math.log10((-kb + math.sqrt(kb**2 + 4 * kb * c)) / 2)


CASES: tuple[Case, ...] = (
    Case(
        key="step",
        unit="",
        # One unit above the pKa of 7.15, the middle of 7.0 to 7.3.
        expected=lambda: 10.0,
        measured=_step,
        tolerance=1e-9,
        sources=(_RATIO, _STEPS),
        setting=_setting(8.15),
    ),
    Case(
        key="juice",
        unit="",
        expected=lambda: 1.91 / 0.31,
        measured=lambda: _at_612(8.0) / _at_612(5.0),
        # A whole juice against one dye with widths of the page's own: 13 % too much. The pKa's own span of
        # 7.0 to 7.3 alone moves it by some 4 %.
        tolerance=0.2,
        sources=(_JUICE,),
        setting=_setting(8.0),
    ),
    Case(
        key="shift",
        unit="nm",
        # The middle of 81 to 105 nm; its ends lie 13 % away.
        expected=lambda: (81 + 105) / 2,
        measured=lambda: float(engine.figures(engine.Setup(8.0)).most_nm - engine.figures(engine.Setup(1.0)).most_nm),
        tolerance=12 / 93,
        sources=(_SHIFT, _RED, _BLUE),
        setting=_setting(1.0),
    ),
    Case(
        key="glass",
        unit="",
        # 20 000 L/(mol·cm) · 20·10⁻⁶ mol/L · 5 cm = 2 powers of ten.
        expected=lambda: 10**-2.0,
        measured=lambda: 10 ** -engine.absorbance(engine.shares(0.0), 20.0, 520.0),
        # One in ten thousand is already purple at pH 0.
        tolerance=5e-4,
        sources=(_SHIFT, _RED),
        derived=True,
        setting=_setting(0.0),
    ),
    Case(
        key="baking",
        unit="",
        expected=lambda: (-math.log10(_K1) - math.log10(_K2)) / 2,
        measured=lambda: engine.LIQUIDS["baking"],
        tolerance=1e-9,
        sources=(_CARBONIC,),
        derived=True,
        setting=_setting(engine.LIQUIDS["baking"]),
    ),
    Case(
        key="washing",
        unit="",
        expected=_washing,
        measured=lambda: engine.LIQUIDS["washing"],
        tolerance=1e-9,
        sources=(_CARBONIC, _BASE),
        derived=True,
        setting=_setting(engine.LIQUIDS["washing"]),
    ),
)
