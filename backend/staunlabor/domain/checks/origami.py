"""Folded, and open in one pull, checked: four lengths of a cell folded at a slant, by Wei and others' equations; the angle at the
straight creases when the sheet is half pulled open, by the page's own measure of the pull (derived); and how much smaller than the
sheet the closed packet is (derived).

At a slant of 60 degrees and half the pull the sines come out as roots, so each value can be worked out by hand: the tangent of half
the angle at a straight crease is the root of 2, and ``xi**2`` is a half.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import miura_fold as engine

_WEI = "https://arxiv.org/abs/1211.6396"
_WEI_CITE = "Z. Y. Wei, Z. V. Guo, L. Dudte, H. Y. Liang, L. Mahadevan, “Geometric Mechanics of Periodic Pleated Origami” (2012)"

_CELL = Source(
    cite=f"{_WEI_CITE}, equations 1 and 2",
    url=_WEI,
    quote="The geometry of the unit cell implies that β = 2 sin−1(ζ sin(θ/2)), l = 2l1ζ, w = 2l2ξ and h = l1ζ tan α cos(θ/2), "
    "where the dimensionless width and height are ξ = sin α sin(θ/2) and ζ = cos α(1 − ξ2)−1/2.",
)
_LIMITS = Source(
    cite=f"{_WEI_CITE}, below equation 2",
    url=_WEI,
    quote="We see that β, l, w, and h change monotonically as θ ∈ [0, π], with β ∈ [0, π], l ∈ 2l1[cos α, 1], w ∈ 2l2[0, sin α], "
    "and h ∈ l1[sin α, 0].",
)
_POISSON = Source(
    cite=f"{_WEI_CITE}, equation 3",
    url=_WEI,
    quote="The planar Poisson’s ratio is defined as νwl ≡ −(dw/w)/(dl/l) = 1 − ξ−2.",
)
_MAP = Source(
    cite="I. Bain, “The Miura-Ori map”, New Scientist, 23 October 1980, reproduced by the British Origami Society",
    url="https://www.britishorigami.org/cp-resource/the-miura-ori-map/",
    quote="For this size fold, the parallelogram angle should be about 84 degrees",
)
_PARTS = Source(
    cite="Y. Nishiyama, “Miura Folding: Applying Origami to Space Exploration”, International Journal of Pure and Applied "
    "Mathematics 79 (2012), 269–279, section 2",
    url="https://web.archive.org/web/2016/http://www.ijpam.eu/contents/2012-79-2/8/8.pdf",
    quote="Fold the paper into 5 equal vertical parts, and 7 horizontal parts. If A3 paper is used then the vertical height is "
    "297 mm",
)

#: Half pulled open at 60 degrees: xi = sin 60° · sqrt(2/3).
_XI = math.sqrt(0.5)


def _figures(**values: float) -> engine.OrigamiFigures:
    return engine.figures(engine.Fold(**values))  # type: ignore[arg-type]


def _setting(**values: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {"pull_pct": 50.0, "slant_deg": 60.0, "columns": 7, "strips": 5, "sheet_mm": 0.1}
    return out | values


CASES: tuple[Case, ...] = (
    Case(
        key="angle",
        unit="°",
        # The halves add to 90°, so tan · tan = 1; one is cos 60° = 1/2 of the other: tan(θ/2) = √2, θ = 109.47°.
        expected=lambda: math.degrees(2 * math.atan(math.sqrt(2.0))),
        measured=lambda: _figures(slant_deg=60.0).strip_deg,
        tolerance=1e-9,
        sources=(_CELL,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="length",
        unit="",
        # cos 60° / √(1 − 1/2) = 0.7071.
        expected=lambda: 0.5 / math.sqrt(1.0 - _XI**2),
        measured=lambda: _figures(slant_deg=60.0).length_share,
        tolerance=1e-9,
        sources=(_CELL,),
        setting=_setting(),
    ),
    Case(
        key="height",
        unit="mm",
        # 60 mm · 0.7071 · √3 · √(1/3) = 42.43 mm.
        expected=lambda: 420.0 / 7.0 * _XI * math.sqrt(3.0) * math.sqrt(1.0 / 3.0),
        measured=lambda: _figures(slant_deg=60.0).rise_mm,
        tolerance=1e-9,
        sources=(_CELL,),
        setting=_setting(),
    ),
    Case(
        key="widening",
        unit="",
        # −ν = 1/ξ² − 1 = 1: a per cent longer is a per cent wider.
        expected=lambda: 1.0 / 0.5 - 1.0,
        measured=lambda: _figures(slant_deg=60.0).widening or 0.0,
        tolerance=1e-9,
        sources=(_POISSON,),
        setting=_setting(),
    ),
    Case(
        key="closed",
        unit="",
        expected=lambda: math.cos(math.radians(84.0)),
        measured=lambda: _figures(pull_pct=0.0).length_share,
        tolerance=1e-9,
        sources=(_LIMITS, _MAP),
        setting=_setting(pull_pct=0.0, slant_deg=84.0),
    ),
    Case(
        key="smaller",
        unit="",
        # 420 · 297 mm² over (43.90 + 59.73) mm · 59.67 mm = 20.17.
        expected=lambda: (
            420.0
            * 297.0
            / (420.0 * math.cos(math.radians(84.0)) + 59.4 / math.sin(math.radians(84.0)))
            / (60.0 * math.sin(math.radians(84.0)))
        ),
        measured=lambda: _figures(pull_pct=0.0).smaller,
        tolerance=1e-9,
        sources=(_LIMITS, _PARTS),
        derived=True,
        setting=_setting(pull_pct=0.0, slant_deg=84.0),
    ),
)
