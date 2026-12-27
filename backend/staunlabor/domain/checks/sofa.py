"""The sofa round the corner, checked: the areas the sources give for the half disc, Hammersley's handsets and Gerver's sofa
against the area inside the outline the page draws; how deep the corner cuts into a sofa with too small a hole, worked out from
the walls at half the turn; and the square law for a narrower corridor.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import moving_sofa as engine

_ROMIK = "D. Romik, “Differential equations and exact solutions in the moving sofa problem”, arXiv:1606.08111, "
_ROMIK_URL = "https://arxiv.org/abs/1606.08111"
_WIKIPEDIA = Source(
    cite="Wikipedia, “Moving sofa problem”, Lower",
    url="https://en.wikipedia.org/wiki/Moving_sofa_problem",
    quote="This comes from a sofa that is a half-disk of unit radius, which can slide up one passage into the corner, rotate "
    "within the corner around the center of the disk, and then slide out the other passage.",
)
_FAMILY = Source(
    cite=_ROMIK + "sect. 2, example",
    url=_ROMIK_URL,
    quote="This family of shapes was considered by Hammersley, who noticed that the area f(r) = π/2 + r(2 − (π/2)r) of the shape "
    "takes its maximum value at r∗ = 2/π, this maximum being equal to f(r∗) = π/2 + 2/π ≈ 2.2074.",
)
_PATH = Source(
    cite=_ROMIK + "sect. 2, example",
    url=_ROMIK_URL,
    quote="the contact paths and B and D are fixed at the corners of the semicircular hole traced out by the rotation path, and "
    "the contact paths A and C trace out two quarter-circles of unit radius.",
)
_GERVER = Source(
    cite=_ROMIK + "sect. 1.1",
    url=_ROMIK_URL,
    quote="Gerver conjectured that his proposed shape, derived from considerations of local optimality and having area "
    "2.21953166 . . ., has maximal area",
)
_SIMILAR = Source(
    cite="Wikipedia, “Similarity (geometry)”",
    url="https://en.wikipedia.org/wiki/Similarity_(geometry)",
    quote="The ratio between the areas of similar figures is equal to the square of the ratio of corresponding lengths of those "
    "figures",
)
_GERVER_SQUARES = 2.21953166


def _setting(shape: str, width: float = 1.0, middle: float = 0.0, hole: float = 0.0) -> dict[str, float | str]:
    return {"shape": shape, "width_m": width, "middle": middle, "hole": hole}


def _figures(shape: str, width: float = 1.0, middle: float = 0.0, hole: float = 0.0) -> engine.Figures:
    return engine.figures(engine.Setup(shape, width, middle, hole))


def _cut_at_half_turn() -> float:
    """Middle piece 1, hole 0.3, turned by 45°: each outer wall lies 1 from the centre of its round end. The two walls meet
    ½ + √2 above the middle of the front, the inner corner is √2 below that, and the hole gives way by 0.3."""
    outer = 1.0 / 2 + math.sqrt(2)
    return outer - math.sqrt(2) - 0.3


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="m²",
        expected=lambda: math.pi / 2,
        measured=lambda: _figures("halfdisc").area_m2,
        tolerance=1e-6,
        sources=(_WIKIPEDIA,),
        setting=_setting("halfdisc"),
    ),
    Case(
        key="family",
        unit="m²",
        expected=lambda: math.pi / 2 + 0.5 * (2 - math.pi * 0.5 / 2),
        measured=lambda: _figures("handset", 1.0, 1.0, 0.5).area_m2,
        tolerance=1e-6,
        sources=(_FAMILY,),
        setting=_setting("handset", 1.0, 1.0, 0.5),
    ),
    Case(
        key="largest",
        unit="m²",
        expected=lambda: math.pi / 2 + 2 / math.pi,
        measured=lambda: _figures("handset", 1.0, 4 / math.pi, 2 / math.pi).area_m2,
        tolerance=1e-6,
        sources=(_FAMILY,),
        setting=_setting("handset", 1.0, 4 / math.pi, 2 / math.pi),
    ),
    Case(
        key="gerver",
        unit="m²",
        expected=lambda: _GERVER_SQUARES,
        measured=lambda: _figures("gerver").area_m2,
        tolerance=1e-6,
        sources=(_GERVER,),
        setting=_setting("gerver"),
    ),
    Case(
        key="stuck",
        unit="m",
        expected=_cut_at_half_turn,
        measured=lambda: _figures("handset", 1.0, 1.0, 0.3).cut_m,
        tolerance=1e-6,
        sources=(_PATH,),
        derived=True,
        setting=_setting("handset", 1.0, 1.0, 0.3),
    ),
    Case(
        key="narrow",
        unit="m²",
        expected=lambda: _GERVER_SQUARES * 0.8**2,
        measured=lambda: _figures("gerver", 0.8).area_m2,
        tolerance=1e-6,
        sources=(_GERVER, _SIMILAR),
        derived=True,
        setting=_setting("gerver", 0.8),
    ),
)
