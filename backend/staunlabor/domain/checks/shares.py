"""The picture from two patterns, checked: the page's two sheets stacked,
against Naor and Shamir's contrast of a half; the chi-squared test's tail at
the 5 % critical value for five degrees of freedom, against Wikipedia's table;
the mean χ² of a thousand second sheets tested alone, against the distribution's
mean ``k``; the stack shifted by one subpixel, against the six patterns worked
through by hand (derived); a sheet without chance, whose patterns give the
picture away, against the 2 × 2 table's ``|φ| = √(χ²/n)``; and the distance
from which the eye merges the dots, against 6/6 vision's 1.75 mm at 6 m.

The task's references hold: Naor and Shamir's paper (EUROCRYPT '94, LNCS 950,
1–12), read in the authors' longer version on Naor's page, and Wikipedia's
"Visual cryptography". The scheme with two subpixels Wikipedia draws is not the
page's: the paper recommends 2 × 2 subpixels, and the page uses those.

There is no time loop: the page draws the browser port (``simulate/shares.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, :func:`run`, :func:`expected_darkness` and the
functions behind them. The expected values are worked by hand from the
sources, never taken from the engine.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import visual_shares as engine

_URL_NS = "https://www.wisdom.weizmann.ac.il/~naor/PAPERS/vis.pdf"
_CITE_NS = (
    "M. Naor, A. Shamir, “Visual Cryptography” (the authors' longer version of EUROCRYPT '94, LNCS 950, 1–12, "
    "1995, doi:10.1007/BFb0053419)"
)
_URL_CHI = "https://en.wikipedia.org/wiki/Chi-squared_distribution"
_URL_PEARSON = "https://en.wikipedia.org/wiki/Pearson%27s_chi-squared_test"
_URL_ACUITY = "https://en.wikipedia.org/wiki/Visual_acuity"

_MODEL = Source(
    cite=f"{_CITE_NS}, §2 The Model, p. 1",
    url=_URL_NS,
    quote="Each share is a collection of m black and white subpixels, which are printed in close proximity to each "
    "other so that the human visual system averages their individual black/white contributions. … When "
    "transparencies i1, i2, … ir are stacked together in a way which properly aligns the subpixels, we see a "
    "combined share whose black subpixels are represented by the Boolean “or” of rows i1, i2, … ir in S. The grey "
    "level of this combined share is proportional to the Hamming weight H(V) of the “or”ed m-vector V. This grey "
    "level is interpreted by the visual system of the users as black if H(V) ≥ d and as white if H(V) < d − αm for "
    "some fixed threshold 1 ≤ d ≤ m and relative difference α > 0.",
)
_TWO_BY_TWO = Source(
    cite=f"{_CITE_NS}, §3 Efficient solutions for small k and n, p. 3",
    url=_URL_NS,
    quote="It is thus recommended to use 4 subpixels arranged in a 2 × 2 array where each share has one of the "
    "visual forms in Figure 1. A white pixel is shared into two identical arrays from this list, and a black pixel "
    "is shared into two complementary arrays from this list. Any single share is a random choice of two black and "
    "two white subpixels, which looks medium grey. When two shares are stacked together, the result is either "
    "medium grey (which represents white) or completely black (which represents black).",
)
_FIGURE_1 = Source(
    cite=f"{_CITE_NS}, Figure 1, p. 3",
    url=_URL_NS,
    quote="horizontal shares   vertical shares   diagonal shares",
)
_SECURITY = Source(
    cite=f"{_CITE_NS}, §2, Definition 2.1, p. 2",
    url=_URL_NS,
    quote="Condition 3 implies that by inspecting fewer than k shares, even an infinitely powerful cryptanalyst "
    "cannot gain any advantage in deciding whether the shared pixel was white or black.",
)
_TABLE = Source(
    cite="Wikipedia, “Chi-squared distribution”, §Table of χ² values vs p-values",
    url=_URL_CHI,
    quote="The table below gives a number of p-values matching to χ² for the first 10 degrees of freedom. … 5 | "
    "1.14 1.61 2.34 3.00 4.35 6.06 7.29 9.24 11.07 15.09 20.52 … p-value (probability) | 0.95 0.90 0.80 0.70 0.50 "
    "0.30 0.20 0.10 0.05 0.01 0.001",
)
_TAIL = Source(
    cite="Wikipedia, “Chi-squared distribution”, §Table of χ² values vs p-values",
    url=_URL_CHI,
    quote="The p-value is the probability of observing a test statistic at least as extreme in a chi-squared "
    "distribution. Accordingly, since the cumulative distribution function (CDF) for the appropriate degrees of "
    "freedom (df) gives the probability of having obtained a value less extreme than this point, subtracting the "
    "CDF value from 1 gives the p-value.",
)
_MEAN = Source(
    cite="Wikipedia, “Chi-squared distribution”, §Sample mean",
    url=_URL_CHI,
    quote="Note that we would have obtained the same result invoking instead the central limit theorem, noting that "
    "for each chi-squared variable of degree k the expectation is k, and its variance 2k (and hence the variance of "
    "the sample mean X̄ being σ² = 2k/n).",
)
_DEGREES = Source(
    cite="Wikipedia, “Pearson's chi-squared test”, §Testing for statistical independence",
    url=_URL_PEARSON,
    quote="The number of degrees of freedom is equal to the number of cells rc, minus the reduction in degrees of "
    "freedom, p, which reduces to (r − 1)(c − 1).",
)
_PHI = Source(
    cite="Wikipedia, “Phi coefficient”, lead and §Machine learning",
    url="https://en.wikipedia.org/wiki/Phi_coefficient",
    quote="In machine learning and bioinformatics, it is known as the Matthews correlation coefficient (MCC). … "
    "A coefficient of +1 represents a perfect prediction, 0 no better than random prediction and −1 indicates "
    "total disagreement between prediction and observation. … MCC is closely related to the chi-square statistic "
    "for a 2×2 contingency table |MCC| = √(χ²/n)",
)
_ACUITY = Source(
    cite="Wikipedia, “Visual acuity”",
    url=_URL_ACUITY,
    quote="A reference value above which visual acuity is considered normal is called 6/6 vision, the USC "
    "equivalent of which is 20/20 vision: At 6 metres or 20 feet, a human eye with that performance is able to "
    "separate contours that are approximately 1.75 mm apart. … 6/6 or 20/20 vision is defined as the ability to "
    "resolve two points of light separated by a visual angle of one minute of arc",
)
_ANGLE = Source(
    cite="Wikipedia, “Visual angle”, §Measuring and computing",
    url="https://en.wikipedia.org/wiki/Visual_angle",
    quote="Or, it can be calculated (in radians) using the formula, V = 2 arctan(S/2D).",
)

#: The six patterns of Figure 1 written out again by hand, as rows of the 2 × 2
#: array (1 black): two horizontal, two vertical, two diagonal, each pattern's
#: complement beside it.
_HAND = (
    ((1, 1), (0, 0)),
    ((0, 0), (1, 1)),
    ((1, 0), (1, 0)),
    ((0, 1), (0, 1)),
    ((1, 0), (0, 1)),
    ((0, 1), (1, 0)),
)
#: The page's start: the heart, the sheets of seed 1994, a run of a thousand.
_SEED = 1994
_SHEETS = 1000
#: The degrees of freedom of one sheet's 2 × 6 table.
_K = (2 - 1) * (6 - 1)
#: The picture's pixels, twenty by twenty, and a perfect prediction's |φ|.
_PIXELS = 20 * 20
_PERFECT = 1.0


def _complement(pattern: tuple[tuple[int, int], ...]) -> tuple[tuple[int, int], ...]:
    return tuple(tuple(1 - x for x in row) for row in pattern)


def _shifted_by_one() -> float:
    """Sheet 2 one subpixel to the right, by hand: in a pixel's right column
    each subpixel of sheet 1 lies under the left column of the same pixel of
    sheet 2 (the same pattern on a white pixel, its complement on a black one);
    in its left column under another pixel's, each black with one chance in
    two, so black with 3/4. The darkness of a black pixel less a white one's."""
    white, black = 0.0, 0.0
    for p in _HAND:
        q = _complement(p)
        for row in (0, 1):
            white += (p[row][1] | p[row][0]) + 3 / 4
            black += (p[row][1] | q[row][0]) + 3 / 4
    # Six patterns, four subpixels each.
    return (black - white) / (6 * 4)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the heart, the six patterns, the sheets
    of 1994 laid exactly on each other, 2 mm subpixels seen from a metre, and
    what the case changes."""
    out: dict[str, float | str] = {
        "picture": engine.START_PICTURE,
        "scheme": "six",
        "seed": float(_SEED),
        "dx": 0.0,
        "dy": 0.0,
        "subpixel_mm": 2.0,
        "distance_m": 1.0,
    }
    out.update(values)
    return out


def _page(**values: float | str) -> engine.SharesFigures:
    s = _setting(**values)
    return engine.figures(
        str(s["picture"]),
        int(s["seed"]),
        str(s["scheme"]),
        int(s["dx"]),
        int(s["dy"]),
        float(s["subpixel_mm"]),
        float(s["distance_m"]),
    )


def _contrast() -> float:
    shown = _page()
    assert shown.dark is not None and shown.light is not None
    return shown.dark - shown.light


def _shift_contrast() -> float:
    light, dark = engine.expected_darkness(engine.START_PICTURE, "six", 1, 0)
    assert light is not None and dark is not None
    return dark - light


CASES: tuple[Case, ...] = (
    Case(
        key="contrast",
        unit="",
        # Stacked: a white pixel two black subpixels of four, a black one all four;
        # α·m = 4 − 2 with m = 4, so α = 1/2, the paper's 1/2^(k−1) for k = 2.
        expected=lambda: (4 - 2) / 4,
        measured=_contrast,
        # Counts of subpixels: only the last bits may differ.
        tolerance=1e-12,
        sources=(_TWO_BY_TWO, _MODEL, _FIGURE_1),
        setting=_setting(),
    ),
    Case(
        key="critical",
        unit="",
        # The table's 11.07 for five degrees of freedom stands under p = 0.05.
        expected=lambda: 0.05,
        measured=lambda: engine.p_value(11.07, _K),
        # The table rounds to hundredths: ±0.005 moves p by 1.0·10⁻⁴, 0.19 % of it.
        tolerance=2e-3,
        sources=(_TABLE, _TAIL, _DEGREES),
        setting=_setting(),
    ),
    Case(
        key="mean_chi",
        unit="",
        # One sheet's 2 × 6 table has (2 − 1)(6 − 1) = 5 degrees of freedom: its χ² averages 5.
        expected=lambda: float(_K),
        measured=lambda: engine.run(engine.START_PICTURE, _SEED, "six", _SHEETS).mean_second,
        # The mean of 1000 has variance 2k/n: three of its standard errors, 3·√(10/1000)/5 = 6 %.
        tolerance=3 * math.sqrt(2 * _K / _SHEETS) / _K,
        sources=(_MEAN, _DEGREES, _SECURITY),
        setting=_setting(sheets=float(_SHEETS)),
    ),
    Case(
        key="one_subpixel",
        unit="",
        # 17/24 on a black pixel against 19/24 on a white one: −1/12, a faint negative.
        expected=_shifted_by_one,
        measured=_shift_contrast,
        # Fractions of 24ths summed in another order.
        tolerance=1e-12,
        sources=(_FIGURE_1, _TWO_BY_TWO, _MODEL),
        derived=True,
        setting=_setting(dx=1.0),
    ),
    Case(
        key="no_chance",
        unit="",
        # Always the same pattern on sheet 1: sheet 2's pattern tells each pixel's
        # colour, |φ| = 1, so χ² = n, the picture's 400 pixels.
        expected=lambda: _PERFECT**2 * _PIXELS,
        measured=lambda: _page(scheme="one").second.chi,
        # Sums of 400 terms: only the last bits.
        tolerance=1e-12,
        sources=(_PHI, _DEGREES),
        setting=_setting(scheme="one"),
    ),
    Case(
        key="acuity",
        unit="m",
        # The source's 6 m for 1.75 mm.
        expected=lambda: 6.0,
        measured=lambda: _page(subpixel_mm=1.75, distance_m=6.0).merge_m,
        # The source's 1.75 mm is rounded to a hundredth: ±0.005 mm, 0.29 %.
        tolerance=0.005 / 1.75,
        sources=(_ACUITY, _ANGLE),
        setting=_setting(subpixel_mm=1.75, distance_m=6.0),
    ),
)
