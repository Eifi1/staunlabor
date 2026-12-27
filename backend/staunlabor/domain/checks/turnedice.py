"""Which way up a block floats, checked: the width an iceberg needs to stand, the arm that turns a tilted one, the energy it sets free,
a square beam's limit, a plastic block that leans, and a square one that floats with a corner up.

Burton's εc ≈ 0.66 for their plastic in fresh water is **not** a case: their own densities (920 and 997 kg/m³) and their own formula
give 0.654. The page says "about two thirds".
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import floating_block as engine

_WAGNER_CITE = (
    "T. J. W. Wagner, A. A. Stern, R. W. Dell, I. Eisenman, “On the representation of capsizing in iceberg models”, Ocean Modelling 117, "
    "88 (2017), arXiv:1702.06870"
)
_BURTON_CITE = (
    "J. C. Burton and others, “Laboratory investigations of iceberg capsize dynamics, energy dissipation and tsunamigenesis”, "
    "J. Geophys. Res. 117, F01007 (2012), doi:10.1029/2011JF002055"
)
_BURTON_URL = "https://website.whoi.edu/gfd/wp-content/uploads/sites/14/2018/10/Burton2012_146467.pdf"

_RATIO = Source(
    cite=f"{_WAGNER_CITE}, §2",
    url="https://arxiv.org/abs/1702.06870",
    quote="In the following, we take ρi = 850 kg/m3 (Silva et al., 2006) and ρw = 1025 kg/m3, such that α = 0.83 (Martin and Adcroft, "
    "2010; Stern et al., 2016), which gives ϵc ≃ 0.92.",
)
_ARM = Source(
    cite=f"{_WAGNER_CITE}, eq. (1)",
    url="https://arxiv.org/abs/1702.06870",
    quote="for a given clockwise rotation, θ, the center of buoyancy of the submerged part of the iceberg will shift horizontally by a "
    "distance Δx relative to the center of gravity (Fig. 1). It can be shown trigonometrically that this is "
    "Δx = H/(24α) {[12α(α−1) + ϵ²] sinθ + ϵ² secθ tanθ}",
)
_ENERGY = Source(
    cite=f"{_BURTON_CITE}, eq. (4)",
    url=_BURTON_URL,
    quote="For the idealized iceberg geometries considered here, Ecap is given by Ecap = ½ ρi g L H³ ε(1 − ε)(1 − ρi/ρw)",
)
_LEANS = Source(
    cite=f"{_BURTON_CITE}, §4.1",
    url=_BURTON_URL,
    quote="Icebergs having aspect ratios close to ɛc have peculiar potential energy curves with shallow minima at θ ≤ 15°; these icebergs "
    "are unstable at θ = 0 but are able to rest at some other finite angle",
)
_BEAM = Source(
    cite="J. D. Fenton, “Hydraulics”, Solution Sheet 4, 2 (a square wooden beam)",
    url="https://www.johndfenton.com/Lectures/Hydraulics/A04.pdf",
    quote="For what range of relative densities would the beam float without rotating to a new equilibrium position? "
    "(Ans.: 0 ≤ σ ≤ 0.211, 0.789 ≤ σ ≤ 1)",
)
_CORNER = Source(
    cite="D. M. Anderson and others, “Mathematics of Floating 3D Printed Objects”, arXiv:2204.08991, §6.1",
    url="https://arxiv.org/abs/2204.08991",
    quote="with R=0.4856 which corresponds to a region in parameter space where four stable orientations exist. These orientations "
    "correspond to the object floating with the corner straight up.",
)


def _setting(width: float, under: float, tilt: float) -> dict[str, float | str]:
    return {"width_m": width, "under": under, "tilt_deg": tilt}


def _wagner_arm_mm(ratio: float, under: float, tilt: float) -> float:
    sin, cos = math.sin(tilt), math.cos(tilt)
    return 100 / (24 * under) * ((12 * under * (under - 1) + ratio**2) * sin + ratio**2 * sin / cos**2)


CASES: tuple[Case, ...] = (
    Case(
        key="critical",
        unit="",
        expected=lambda: 0.92,
        measured=lambda: engine.figures(engine.Block(0.09, 0.83)).critical_ratio,
        # The source gives two digits.
        tolerance=0.005,
        sources=(_RATIO,),
        setting=_setting(0.09, 0.83, 0),
    ),
    Case(
        key="arm",
        unit="mm",
        expected=lambda: _wagner_arm_mm(0.4, 0.83, math.radians(10)),
        measured=lambda: 1000 * engine.arm_m(engine.Block(0.04, 0.83), math.radians(10)),
        tolerance=1e-9,
        sources=(_ARM,),
        setting=_setting(0.04, 0.83, 10),
    ),
    Case(
        key="beam",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(engine.Block(0.10, 0.211)).critical_ratio,
        # The limit is given to three digits: 0.2113 would be exact.
        tolerance=0.001,
        sources=(_BEAM,),
        setting=_setting(0.10, 0.211, 0),
    ),
    Case(
        key="corner",
        unit="°",
        expected=lambda: 45.0,
        measured=lambda: engine.figures(engine.Block(0.10, 0.4856)).rest_deg,
        tolerance=1e-9,
        sources=(_CORNER,),
        setting=_setting(0.10, 0.4856, 45),
    ),
    Case(
        key="fall",
        unit="mm",
        # The formula over the block's weight, ρi·g·L·ε·H².
        expected=lambda: 0.5 * 100 * (1 - 0.5) * (1 - 0.917),
        measured=lambda: (lambda f: 1000 * (f.upright_m - f.rest_m))(engine.figures(engine.Block(0.05, 0.917))),
        tolerance=1e-9,
        sources=(_ENERGY,),
        derived=True,
        setting=_setting(0.05, 0.917, 90),
    ),
    Case(
        key="leans",
        unit="°",
        # The source's arm set to zero away from the upright: 1/cos²θ = 12α(1 − α)/ε² − 1.
        expected=lambda: math.degrees(math.atan(math.sqrt(12 * 0.923 * 0.077 / 0.65**2 - 2))),
        measured=lambda: engine.figures(engine.Block(0.065, 0.923)).rest_deg,
        tolerance=1e-9,
        sources=(_ARM, _LEANS),
        derived=True,
        setting=_setting(0.065, 0.923, 8.6),
    ),
)
