"""The growing dominoes' checks: van Leeuwen's speed of equal stones, a measured one, the two
demonstrations (Whitehead's energies, Toronto's thirteen sizes), and the two bounds on the factor.

Whitehead's paper itself stands behind a paywall; its figures are Futility Closet's account of it.
The largest factor is held to a figure read off van Leeuwen's drawing, which takes more fuel than the
page's model does (the engine's docstring says why): hence its tolerance.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import domino_growth as engine

_EFFECT = Source(
    cite="J. M. J. van Leeuwen, “The Domino Effect”, arXiv:physics/0401018 (2004), §10 and Table 1",
    url="https://arxiv.org/abs/physics/0401018",
    quote="s/h … frictionless … 0.5 … 1.67865 … Table 1: The asymptotic soliton speed (d/h = 0.179) for the collision "
    "law of Shaw and for various degrees of friction with the collision law (34).",
)
_LARHAM = Source(
    cite="R. Larham, “DEMONic Dominoes”, arXiv:1302.3311 (2013), §5",
    url="https://arxiv.org/abs/1302.3311",
    quote="The experiments were all conducted with dominoes of dimensions ≈ 0.0516 × 0.0255 × 0.0079 meters. … This "
    "give the result that for d/H = 0.62 we have a mean non-dimensional wave speed V/√gH of 1.37 with standard "
    "deviation estimated from the sample of ∼ 0.07.",
)
_CLOSET = Source(
    cite="Futility Closet, “The Bigger They Are” (2 March 2022), on L. A. Whitehead, “Domino ‘Chain Reaction’”, "
    "Am. J. Phys. 51:2 (1983)",
    url="https://www.futilitycloset.com/2022/03/02/the-bigger-they-are/",
    quote="Whitehead’s first domino was less than 10 mm high; he nudged it with a piece of cotton. The resulting chain "
    "reaction brought down a 13th domino that was 64 times as tall; an investment of 0.024 microjoules at one end had "
    "released 51 joules of energy at the other, an amplification factor of about 2 billion.",
)
_TORONTO = Source(
    cite="University of Toronto, Department of Physics, Lecture Demonstrations, “Domino Chain Reaction”",
    url="https://ugdemos.physics.utoronto.ca/db/demos/domino-chain-reaction",
    quote="Each domino is 1.5 times wider, higher and thicker than its predecessor. The largest domino is "
    '4.5""x21""x 42"" and the smallest domino is 0.04""x0.16""x0.32"".',
)
_REACH = Source(
    cite="J. M. J. van Leeuwen, “Domino Magnification”, arXiv:1301.0615 (2013), §3",
    url="https://arxiv.org/abs/1301.0615",
    quote="The curve consists of a rising part for s < 0.5 an a drop-off as r = 1/s for higher values. The latter part "
    "of the curve reflects the condition the foremost domino must be hit by the previous in order to be toppled.",
)
_FIGURE = Source(
    cite="J. M. J. van Leeuwen, “Domino Magnification”, arXiv:1301.0615 (2013), §3 and Figure 3",
    url="https://arxiv.org/abs/1301.0615",
    quote="The result of the calculation is shown in Fig. 3 for hollow and massive dominoes. … Figure 3: Magnification "
    "factor as function of the separation.",
)

#: The sources' numbers. The top of the curve for massive stones was read off Figure 3, at s = 0.535.
_TABLE_SPEED = 1.67865
_MEASURED_SPEED = 1.37
_GAIN = 51 / 0.024e-6
_INCH_M = 0.0254
_FIGURE_TOP = 1.85
_FIGURE_GAP = 0.535
_FIGURE_THICKNESS = 0.14583

_SPEED_ROW = engine.Row(factor=1.0, gap=0.5, thickness=0.179, stones=25)
_LARHAM_ROW = engine.Row(factor=1.0, gap=0.62, thickness=0.0079 / 0.0516, first_m=0.05, stones=25)
#: Thirteen stones, the last 64 times as tall as the first: a twelfth root from stone to stone.
_WHITEHEAD_ROW = engine.Row(factor=64 ** (1 / 12), knock=1.0)
_TORONTO_ROW = engine.Row(first_m=0.32 * _INCH_M)


def _setting(row: engine.Row) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "factor": row.factor,
        "gap": row.gap,
        "thickness": row.thickness,
        "first_m": row.first_m,
        "stones": float(row.stones),
        "knock": row.knock,
    }


def _speed(row: engine.Row) -> float:
    share = engine.figures(row).speed_share
    assert share is not None
    return share


CASES: tuple[Case, ...] = (
    Case(
        key="equal",
        unit="",
        expected=lambda: _TABLE_SPEED,
        measured=lambda: _speed(_SPEED_ROW),
        # The table's row is endless, the page's has 25 stones; both integrate numerically.
        tolerance=1e-3,
        sources=(_EFFECT,),
        setting=_setting(_SPEED_ROW),
    ),
    Case(
        key="measured",
        unit="",
        expected=lambda: _MEASURED_SPEED,
        measured=lambda: _speed(_LARHAM_ROW),
        # A measurement with friction against a model without: the model is a fifth too fast.
        tolerance=0.25,
        sources=(_LARHAM,),
        setting=_setting(_LARHAM_ROW),
    ),
    Case(
        key="whitehead",
        unit="",
        # 51 J / 0.024 µJ = 2.1·10⁹; by the page 64⁴ · (1 − d)/(√(1 + d²) − 1) = 1.9·10⁹.
        expected=lambda: _GAIN,
        measured=lambda: engine.figures(_WHITEHEAD_ROW).gain,
        # The account does not give the stones' thickness; the page's eighth is assumed.
        tolerance=0.25,
        sources=(_CLOSET,),
        setting=_setting(_WHITEHEAD_ROW),
    ),
    Case(
        key="toronto",
        unit="m",
        # 42 in = 1.0668 m; by the page 0.32 in · 1.5¹² = 1.0546 m.
        expected=lambda: 42 * _INCH_M,
        measured=lambda: engine.figures(_TORONTO_ROW).last_m,
        # The page of the demonstration rounds its inches.
        tolerance=0.02,
        sources=(_TORONTO,),
        setting=_setting(_TORONTO_ROW),
    ),
    Case(
        key="reach",
        unit="",
        # 1/0.7 = 1.42857.
        expected=lambda: 1 / 0.7,
        measured=lambda: engine.most_factor(0.7, 0.125),
        # The search halves its interval thirty times.
        tolerance=1e-6,
        sources=(_REACH,),
        setting=_setting(engine.Row(factor=1.4, gap=0.7)),
    ),
    Case(
        key="best",
        unit="",
        expected=lambda: _FIGURE_TOP,
        measured=lambda: engine.most_factor(_FIGURE_GAP, _FIGURE_THICKNESS),
        # Read off a drawing, and drawn with more fuel than the page counts.
        tolerance=0.05,
        sources=(_FIGURE,),
        setting=_setting(engine.Row(factor=1.8, gap=_FIGURE_GAP, thickness=_FIGURE_THICKNESS)),
    ),
)
