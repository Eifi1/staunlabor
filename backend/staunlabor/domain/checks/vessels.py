"""The forking vessel, checked: the cost of the page's trunk against the sum Wikipedia's "Murray's law" writes; the
drag at the cheapest width against Alarcón, Byrne and Maini's equation 5; Young's 1.26 between a trunk and two equal
branches; the sixteenfold pressure of a vessel half as wide, from Poiseuille's
fourth power (derived); the cheapest width found by trying widths alone, a third of its cost for pushing (derived);
and what a fork costs whose branches follow the exponent measured in the heart's arteries (derived).

Murray's own papers of 1926 were not readable here (the publisher refused the request, PMC has them as page images);
his law is taken from those who write it out. The price of keeping blood is no source's: it is set so that the
cheapest drag is 1.5 Pa. The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import vessel_branching as engine

_URL_MURRAY = "https://en.wikipedia.org/wiki/Murray%27s_law"
_URL_ALARCON = "https://people.maths.ox.ac.uk/maini/PKM%20publications/187.pdf"
_CITE_ALARCON = (
    "T. Alarcón, H. M. Byrne, P. K. Maini, “A design principle for vascular beds: the effects of complex blood "
    "rheology”, Microvascular Research 69 (2005) 156–172, §Murray's law"
)

_COST = Source(
    cite="Wikipedia, “Murray's law”, §Derivation in laminar, mass-conservative networks with non-negligible upkeep",
    url=_URL_MURRAY,
    quote="Said pipe contains volume πlr². If the maintenance power density is λ, then the total power consumed (from "
    "both flow and upkeep) is ΣP = (8μ/π)(lQ²/r⁴) + πλlr².",
)
_ALARCON = Source(
    cite=_CITE_ALARCON,
    url=_URL_ALARCON,
    quote="Using Eq. (1), we deduce that the total dissipated power W is minimized if Q = (πR³/4)√(a_b/μ0). (2)",
)
_ALARCON_DRAG = Source(
    cite=_CITE_ALARCON,
    url=_URL_ALARCON,
    quote="For Poiseuille flow, the WSS is given by τw = 4μ0Q/(πR³) = √(a_b μ0), (5) using Eq. (2). Thus, we conclude "
    "that the WSS is constant throughout vascular networks constructed according to Murray's principle (Zamir, 1977).",
)
_THEORY = Source(
    cite="R. S. Reneman, A. P. G. Hoeks, “Wall shear stress as measured in vivo: consequences for the design of the "
    "arterial system”, Med. Biol. Eng. Comput. 46 (2008) 499–507, §3.2.1",
    url="https://link.springer.com/article/10.1007/s11517-008-0330-2",
    quote="In the common carotid artery of presumed healthy volunteers, mean WSS was found to vary on the average "
    "between 1.1 and 1.4 Pa in the different study populations [48], values within the limits of the theoretically "
    "predicted value of 1.5 Pa ± 50%.",
)
_VISCOSITY = Source(
    cite="Wikipedia, “Hemorheology”, §Normal level",
    url="https://en.wikipedia.org/wiki/Hemorheology",
    quote="In pascal-seconds (Pa·s), the viscosity μ of blood at 37 °C is normally 3 × 10⁻³ to 4 × 10⁻³, "
    "respectively 3 - 4 centipoise (cP) in the centimetre gram second system of units.",
)
_YOUNG = Source(
    cite="Wikipedia, “Murray's law”, §History",
    url=_URL_MURRAY,
    quote="The first phenomenon now recognized as Murray's law is Young's rule for circulatory systems, which states "
    "that two identical subcapillaries should combine to form a capillary with radius about 1.26≈∛2 times larger, and "
    "dates to the early 19th century.",
)
_FOURTH = Source(
    cite="Wikipedia, “Hagen–Poiseuille equation”, §Electrical circuits analogy",
    url="https://en.wikipedia.org/wiki/Hagen%E2%80%93Poiseuille_equation",
    quote="However, it also follows that the resistance R is inversely proportional to the fourth power of the radius "
    "r, i.e. the resistance R is inversely proportional to the second power of the cross section area S = πr² of the "
    "resistor, which is different from the electrical formula.",
)
_CORONARY = Source(
    cite="D. J. Taylor et al., “Systematic review and meta-analysis of Murray's law in the coronary arterial "
    "circulation”, Am. J. Physiol. Heart Circ. Physiol. 327 (2024) H182–H190, abstract",
    url="https://shura.shu.ac.uk/34534/",
    quote="The pooled flow diameter exponent across both epicardial and transmural arteries was 2.39 (95% confidence "
    "interval: 2.24–2.54; I² = 99%).",
)

#: The page's blood and flow, written out again by hand: 3.5 mPa·s, 1.5 Pa at the cheapest width, 2.5 mL a minute.
_MU = 3.5e-3
_KEEP = 1.5**2 / _MU
_Q = 2.5e-6 / 60


def _cost_uw_cm(flow_m3_s: float, radius_m: float) -> float:
    """The source's sum for a centimetre, in µW."""
    length = 0.01
    push = 8 * _MU / math.pi * length * flow_m3_s**2 / radius_m**4
    return 1e6 * (push + math.pi * _KEEP * length * radius_m**2)


def _best_radius(flow_m3_s: float) -> float:
    """Alarcón's equation 2 solved for the radius."""
    return (4 * flow_m3_s / math.pi / math.sqrt(_KEEP / _MU)) ** (1 / 3)


def _least_by_trying() -> float:
    """The least cost of the page's trunk among ever closer widths, with no formula for where it lies."""
    low, high = 1e-4, 1.25e-3
    for _ in range(100):
        third = (high - low) / 3
        if _cost_uw_cm(_Q, low + third) < _cost_uw_cm(_Q, high - third):
            high -= third
        else:
            low += third
    return _cost_uw_cm(_Q, (low + high) / 2)


def _extra_at(x: float) -> float:
    """What the fork costs beyond its least, per cent, its two equal branches ``2^(−1/x)`` as wide as the trunk."""
    trunk = _best_radius(_Q)
    least = _cost_uw_cm(_Q, trunk) + 2 * _cost_uw_cm(_Q / 2, _best_radius(_Q / 2))
    cost = _cost_uw_cm(_Q, trunk) + 2 * _cost_uw_cm(_Q / 2, trunk * 0.5 ** (1 / x))
    return 100 * (cost / least - 1)


_MM = 2000
_TRUNK = _MM * _best_radius(_Q)
_BRANCH = _MM * _best_radius(_Q / 2)
_MEASURED = _TRUNK * 0.5 ** (1 / 2.39)


def _setting(trunk_mm: float, branch_mm: float) -> dict[str, float | str]:
    return {
        "flow_ml_min": 2.5,
        "share": 0.5,
        "trunk_mm": trunk_mm,
        "upper_mm": branch_mm,
        "lower_mm": branch_mm,
    }


def _figures(trunk_mm: float, branch_mm: float) -> engine.VesselsFigures:
    return engine.figures(engine.Setup(2.5, 0.5, trunk_mm, branch_mm, branch_mm))


CASES: tuple[Case, ...] = (
    Case(
        key="cost",
        unit="µW/cm",
        # A trunk of 1.4 mm: 0.644 for pushing and 9.896 for keeping, 10.54 µW a centimetre.
        expected=lambda: _cost_uw_cm(_Q, 0.7e-3),
        measured=lambda: _figures(1.4, _BRANCH).trunk.cost_uw,
        tolerance=1e-9,
        sources=(_COST, _VISCOSITY),
        setting=_setting(1.4, _BRANCH),
    ),
    Case(
        key="drag",
        unit="Pa",
        # √(643 W/m³ · 0.0035 Pa·s) = 1.5 Pa in a branch, as in the trunk.
        expected=lambda: math.sqrt(_KEEP * _MU),
        measured=lambda: _figures(_TRUNK, _BRANCH).upper.drag_pa,
        tolerance=1e-9,
        sources=(_ALARCON_DRAG, _THEORY),
        setting=_setting(_TRUNK, _BRANCH),
    ),
    Case(
        key="young",
        unit="",
        # The cube root of two: 1.2599.
        expected=lambda: 2 ** (1 / 3),
        measured=lambda: _figures(_TRUNK, _BRANCH).trunk.best_mm / _figures(_TRUNK, _BRANCH).upper.best_mm,
        tolerance=1e-9,
        sources=(_YOUNG,),
        setting=_setting(_TRUNK, _BRANCH),
    ),
    Case(
        key="half",
        unit="",
        # 1/(1/2)⁴ = 16.
        expected=lambda: 1 / 0.5**4,
        measured=lambda: _figures(_TRUNK / 2, _BRANCH).trunk.drop_times,
        tolerance=1e-9,
        sources=(_FOURTH,),
        derived=True,
        setting=_setting(_TRUNK / 2, _BRANCH),
    ),
    Case(
        key="least",
        unit="µW/cm",
        # The least of the sum: 7.524 µW a centimetre, 2.508 of them for pushing.
        expected=_least_by_trying,
        measured=lambda: 3 * _figures(_TRUNK, _BRANCH).trunk.push_uw,
        tolerance=1e-9,
        sources=(_COST, _ALARCON),
        derived=True,
        setting=_setting(_TRUNK, _BRANCH),
    ),
    Case(
        key="coronary",
        unit="%",
        # Branches 0.748 as wide as the trunk instead of 0.794: 0.81 % more.
        expected=lambda: _extra_at(2.39),
        measured=lambda: 100 * engine.figures(engine.by_rule(engine.Setup(), 2.39)).extra,
        # A difference of two nearly equal costs.
        tolerance=1e-9,
        sources=(_CORONARY, _COST),
        derived=True,
        setting=_setting(_TRUNK, _MEASURED),
    ),
)
