"""One drawer too many, checked: the climbing child, the clothes that fill a drawer, the chest's centre of mass and the "half" of its drawers
by the US Consumer Product Safety Commission's texts on chests of drawers; the child that tips the page's chest and the strap that holds it derived.

Read on 2026-12-26: *Safety Standard for Clothing Storage Units*, the proposed rule (87 FR 6246, 3 February 2022) and the final one (87 FR 72598,
25 November 2022), which a standard of ASTM replaced before it came into force (88 FR 28403, 4 May 2023).

The expected values are the source's numbers and formulas worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import chest_tipping as engine

_PROPOSED = "https://www.federalregister.gov/documents/full_text/text/2022/02/03/2022-01689.txt"
_FINAL = "https://www.federalregister.gov/documents/full_text/text/2022/11/25/2022-24587.txt"
_CPSC = "US Consumer Product Safety Commission, “Safety Standard for Clothing Storage Units”"
_CLIMBING = Source(
    cite=f"{_CPSC}, proposed rule, 87 FR 6246 (2022), equation 2: M = (1.08 × X + 0.52 ft) × weight, and its example, 80 lb-ft",
    url=_PROPOSED,
    quote="For a 50-pound child ascending the CSU with a 1-foot drawer extension, the moment at the fulcrum is",
)
_CLOTHES = Source(
    cite=f"{_CPSC}, final rule, 87 FR 72598 (2022), section VII.A.1; the largest of three drawers held 2.39 cubic feet",
    url=_FINAL,
    quote="staff concluded that 8.5 pounds per cubic foot of functional drawer volume is a reasonable approximation of the weight of "
    "clothing in a fully filled drawer.",
)
_CENTRE = Source(
    cite=f"{_CPSC}, final rule, 87 FR 72598 (2022), section VI.A",
    url=_FINAL,
    quote="A CSU's CG is equal to the sum of the products of the CG position and the weight of each component, divided by the total weight.",
)
_HALF = Source(
    cite=f"{_CPSC}, final rule, 87 FR 72598 (2022), section VII.A",
    url=_FINAL,
    quote="filled extendable elements further decrease stability when more than half of the extendable elements by volume are open, but "
    "increase stability when more than half of the extendable elements by volume are closed.",
)
_BALANCE = Source(
    cite=f"{_CPSC}, final rule, 87 FR 72598 (2022), section VI.B",
    url=_FINAL,
    quote="The CSU becomes unbalanced and tips over when the moments applied at the front of the CSU exceed the CSU's stability moment.",
)

#: Written out again: a pound in kg, a foot in m and in litres to the third; the page's cabinet and a full drawer, kg.
_POUND, _FOOT, _CUBIC_FOOT = 0.45359237, 0.3048, 28.316846592
_BODY, _FULL = 20.0, 3.0 + 6.0
#: What 16 kg climbing a drawer 0.3 m out pull with, kg·m.
_CHILD = 16 * (1.08 * 0.3 + 0.52 * _FOOT)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "open": setup.open,
        "reach_m": setup.reach_m,
        "clothes_kg": setup.clothes_kg,
        "depth_m": setup.depth_m,
        "body_kg": setup.body_kg,
        "child_kg": setup.child_kg,
        "child": setup.child,
    }


_PAGE = engine.Setup()
_FIFTY_POUNDS = engine.Setup(open=1, reach_m=0.3048, child_kg=22.68, child="climbs")
_LARGE = engine.Setup(clothes_kg=9.215)
_ALL_THE_WAY = engine.Setup(reach_m=0.35, depth_m=0.35)
_CLIMBED = engine.Setup(child_kg=15.0, child="climbs")
_ALL_OPEN = engine.Setup(open=5, child_kg=16.0, child="climbs")


CASES: tuple[Case, ...] = (
    Case(
        key="climbs",
        unit="N·m",
        # 80 foot-pounds, a pound's weight taken with the standard 9.80665 m/s².
        expected=lambda: 80 * _POUND * 9.80665 * _FOOT,
        measured=lambda: engine.figures(_FIFTY_POUNDS).child_nm,
        # 9.81 for 9.80665; 22.68 kg for fifty pounds.
        tolerance=0.001,
        sources=(_CLIMBING,),
        setting=_setting(_FIFTY_POUNDS),
    ),
    Case(
        key="fills",
        unit="L",
        expected=lambda: 2.39 * _CUBIC_FOOT,
        measured=lambda: engine.figures(_LARGE).clothes_l,
        # 2.39 cubic feet at 8.5 pounds each are 9.2147 kg, set as 9.215.
        tolerance=0.001,
        sources=(_CLOTHES,),
        setting=_setting(_LARGE),
    ),
    Case(
        key="centre",
        unit="m",
        # The cabinet and three drawers 0.2 m behind the edge, two drawers 0.1 m before it.
        expected=lambda: (_BODY * 0.2 + 3 * _FULL * 0.2 - 2 * _FULL * 0.1) / (_BODY + 5 * _FULL),
        measured=lambda: engine.figures(_PAGE).centre_m,
        tolerance=1e-9,
        sources=(_CENTRE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="half",
        unit="",
        # Half of five drawers.
        expected=lambda: 5 / 2,
        measured=lambda: engine.figures(_ALL_THE_WAY).even,
        tolerance=1e-9,
        sources=(_HALF,),
        setting=_setting(_ALL_THE_WAY),
    ),
    Case(
        key="child",
        unit="kg",
        expected=lambda: (_BODY * 0.2 + 3 * _FULL * 0.2 - 2 * _FULL * 0.1) / (1.08 * 0.3 + 0.52 * _FOOT),
        measured=lambda: engine.figures(_CLIMBED).climbing_kg or 0.0,
        tolerance=1e-9,
        sources=(_BALANCE, _CLIMBING),
        derived=True,
        setting=_setting(_CLIMBED),
    ),
    Case(
        key="strap",
        unit="N",
        # Five drawers and the child in front of the edge, the cabinet behind it; the strap a metre above the floor.
        expected=lambda: 9.81 * (5 * _FULL * 0.1 + _CHILD - _BODY * 0.2) / 1.0,
        measured=lambda: engine.figures(_ALL_OPEN).strap_n,
        tolerance=1e-9,
        sources=(_BALANCE, _CLIMBING),
        derived=True,
        setting=_setting(_ALL_OPEN),
    ),
)
