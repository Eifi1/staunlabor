"""The can on its edge, checked: how far apart its two feet are, the least and the most water it stands with, against
Shakerin's note in The Physics Teacher; its tilt and the empty can's centre of mass, worked out from the corners in a can
maker's patent; and what the can holds, against a can seller's sheet.

Read as a journal's abstract on the author's university's server: Shakerin's note, whose figures say "about". He does not
name his cans' maker; the model's bottom is that of one patent. Near both ends of the range the centre of mass is only just
above the edge and a touch topples the can; that, or another bottom of his can, may be why his range is the narrower one,
no source says. The tolerances of those three cases say how far off "about" may be. Atwood and Liang's model of the same can (UMAP Journal 37.1, 2016) was not
read beyond its abstract, which gives no figures.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import can_on_edge as engine

_SHAKERIN = Source(
    cite="S. Shakerin, “Physics Trick – Balanced can”, The Physics Teacher 51 (9), 566 (2013), abstract",
    url="https://scholarlycommons.pacific.edu/soecs-facarticles/87",
    quote="When this kind of can is tilted, as shown in Fig. 1, the outside corners of the step touch the surface beneath, "
    "providing an effective contact about 1 cm wide. Because the contact is relatively wide and the geometry is symmetrical, "
    "it is easy to balance an empty can by simply adding an appropriate amount of water so that the overall center of mass is "
    "located directly above the contact. In fact, any amount of water between about 40 and 210 mL will work.",
)
_PATENT = Source(
    cite="US patent 7,472,800 B2 (Rexam), “Bottom profile for drawn and ironed can body”, Table 1",
    url="https://patents.google.com/patent/US7472800B2/en",
    quote="Preferred ranges and a presently preferred value for a specific 12 oz. beverage can embodiment with the can bottom "
    "profile of FIGS. 4 and 5 are set forth in Table 1. … A punch diameter … 2.600 … R3o outer nose … radius … 0.050 … "
    "Ds stand diameter … 1.864 … Y profile height … 0.378 … R5 punch radius … 0.200",
)
_CROWN = Source(
    cite="Crown, “11.3oz./ 330ml Standard”",
    url="https://www.crowncork.com/beverage-packaging/products/beverage-cans/113oz-330ml-standard",
    quote="Metric Volume 330ml … Metric Diameter 66mm … Metric Height 115.2mm",
)
_SHEET = Source(
    cite="American Canning, “Product specifications: 211 Body-Diameter Cans (Standard)”",
    url="https://cdn.shopify.com/s/files/1/2284/5853/files/12oz_Standard_211_Body-Diameter_Cans.pdf",
    quote="12oz/355ml … Finished Can Height 4.812” +/- 0.010” … Neck Plunge Diameter 2.063” +/- 0.004” … Neck Height 0.720” "
    "REF … Head Space 0.460” REF",
)

#: The patent's corners, written out again by hand, mm: the nose's middle and radius, the shoulder's.
_NOSE = (1.864 / 2 * 25.4, 0.050 * 25.4, 0.050 * 25.4)
_SHOULDER = ((2.600 / 2 - 0.200) * 25.4, 0.378 * 25.4, 0.200 * 25.4)


def _lowest(corner: tuple[float, float, float], tilt: float) -> float:
    """How high a round corner's lowest point is over the middle of the foot of a can tilted by ``tilt``, mm."""
    out, up, radius = corner
    return up * math.cos(tilt) - out * math.sin(tilt) - radius


def _tilt() -> float:
    """The tilt at which the shoulder has come down as low as the nose, by halving."""
    low, high = 0.0, math.pi / 2
    for _ in range(60):
        middle = (low + high) / 2
        if _lowest(_SHOULDER, middle) > _lowest(_NOSE, middle):
            low = middle
        else:
            high = middle
    return low


def _empty_mm() -> float:
    """The empty 330 ml can's centre, half-way up its axis, along the table from the point below the nose's middle."""
    tilt = _tilt()
    return 115.2 / 2 * math.sin(tilt) - (_NOSE[0] * math.cos(tilt) + _NOSE[1] * math.sin(tilt))


def _brim_ml() -> float:
    """355 ml and the empty space over it: a cone's stump 0.460 in high in a neck that widens evenly downwards."""
    mouth, side, neck, space = 2.063 / 2 * 25.4, 2.600 / 2 * 25.4, 0.720 * 25.4, 0.460 * 25.4
    below = mouth + (side - mouth) * space / neck
    return 355 + math.pi / 3 * space * (mouth**2 + mouth * below + below**2) / 1000


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {"can": "355", "water_ml": 150.0, "shell_g": 14.0}
    out.update(values)
    return out


def _of(can: str = "355", water_ml: float = 150.0) -> engine.EdgeFigures:
    return engine.figures(engine.Setup(can, water_ml))


CASES: tuple[Case, ...] = (
    Case(
        key="contact",
        unit="mm",
        # "About 1 cm wide"; the patent's corners give 8.55 mm.
        expected=lambda: 10.0,
        measured=lambda: _of().contact_mm,
        tolerance=0.2,
        sources=(_SHAKERIN,),
        setting=_setting(),
    ),
    Case(
        key="lowest",
        unit="ml",
        # "About 40 mL"; the model already stands with 30.8, the centre then a hair inside the edge.
        expected=lambda: 40.0,
        measured=lambda: _of().lowest_ml or 0.0,
        tolerance=0.3,
        sources=(_SHAKERIN,),
        setting=_setting(water_ml=40.0),
    ),
    Case(
        key="highest",
        unit="ml",
        # "About 210 mL"; the model gives 217.5.
        expected=lambda: 210.0,
        measured=lambda: _of().highest_ml or 0.0,
        tolerance=0.05,
        sources=(_SHAKERIN,),
        setting=_setting(water_ml=210.0),
    ),
    Case(
        key="tilt",
        unit="°",
        # 38.86°: found by halving, against the engine's closed formula.
        expected=lambda: math.degrees(_tilt()),
        measured=lambda: _of().lean_deg,
        tolerance=1e-9,
        sources=(_PATENT,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="empty",
        unit="mm",
        # 57.6·sin β − (23.67·cos β + 1.27·sin β) = 16.91 mm, 8.4 mm beyond the outer foot.
        expected=_empty_mm,
        measured=lambda: _of("330", 0.0).centre_mm,
        tolerance=1e-9,
        sources=(_PATENT, _CROWN),
        derived=True,
        setting=_setting(can="330", water_ml=0.0),
    ),
    Case(
        key="brim",
        unit="ml",
        # 355 + 29.6 = 384.6 ml against 386.7: the sheet's sizes are rounded, and the neck is really curved, not a cone.
        expected=_brim_ml,
        measured=lambda: _of().brim_ml,
        tolerance=0.02,
        sources=(_SHEET, _PATENT),
        derived=True,
        setting=_setting(),
    ),
)
