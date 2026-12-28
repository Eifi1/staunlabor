"""A sheet of paper carries a book, checked: the zigzag's second moment of area (derived), the sag under the sheet's own
weight and under a load in the middle against Wikipedia's two formulas, the stress at which a wall buckles (derived: the plate formula with a
bent plate's coefficient and paper's two stiffnesses as one), the load at which eighty low walls are crushed (derived), and the number of walls that carries the most, with its load (derived).

What is measured is the engine's :func:`folded_paper.figures`, which the browser port (``simulate/corrugated.ts``) is held to. The cases check
the reckoning, not nature: no measured load of a folded sheet was found that states its paper, its folds and its gap.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import folded_paper as engine

_AREA_URL = "https://en.wikipedia.org/wiki/Second_moment_of_area"
_DEFLECTION_URL = "https://en.wikipedia.org/wiki/Deflection_(engineering)"
_AREA = Source(
    cite="Wikipedia, “Second moment of area”, §Rectangle with centroid at the origin",
    url=_AREA_URL,
    quote="I_x = ∬_R y² dA = … = b h³/12",
)
_DEFINITION = Source(
    cite="Wikipedia, “Second moment of area”, §Definition",
    url=_AREA_URL,
    quote="For example, when the desired reference axis is the x-axis, the second moment of area I_xx (often denoted as I_x) can be "
    "computed in Cartesian coordinates as I_x = ∬_R y² dx dy",
)
_OWN = Source(
    cite="Wikipedia, “Deflection (engineering)”, §Uniformly loaded simple beams",
    url=_DEFLECTION_URL,
    quote="The elastic deflection (at the midpoint C) on a beam supported by two simple supports, under a uniform load (as pictured) is "
    "given by: δ_C = 5 q L⁴/(384 E I)",
)
_CENTRE = Source(
    cite="Wikipedia, “Deflection (engineering)”, §Center-loaded simple beams",
    url=_DEFLECTION_URL,
    quote="The special case of elastic deflection at the midpoint C of a beam, loaded at its center, supported by two simple supports is "
    "then given by: δ_C = F L³/(48 E I)",
)
_PAPER = Source(
    cite="T. Yokoyama, K. Nakai, T. Inagaki, “Orientation Dependence of In-Plane Tensile Properties of Paper: Experiments and Theories”, "
    "Journal of JSEM 9 (2009), tables 1 and 2: copy paper, 765 kg/m³, 6.6 GPa in the machine's direction and 2.6 GPa across it, Poisson's "
    "ratios 0.378 and 0.129",
    url="https://www.jstage.jst.go.jp/article/jjsem/9/Special_Issue/9_Special_Issue_s86/_pdf",
    quote="Type of paper | Basis weight g (g/m²) | Thickness t (µm) | Apparent density ρ (kg/m³) … Copy paper Just | 65 (65) | 85 (87) | 765 (747) … "
    "Young’s modulus E (GPa) | Poisson’s ratio ν_xy … Copy paper MD (0˚) | 6.6±0.5 (10) | 0.378±0.058 (7) … CD (90˚) | 2.6±0.3 (10) | 0.129±0.022 (5)",
)
_PLATE = Source(
    cite="AAE Virtual Lab, The Hong Kong Polytechnic University, “Thin Plates in Compression and Shear”",
    url="https://www.polyu.edu.hk/aae/AAEVirtualLab/modules/panel-buckling/plates.html",
    quote="The plate formula σ cr = k π²E ⁄ [12(1 − ν²)] · (t ⁄ b)². Doubling the thickness quadruples the buckling stress; doubling the "
    "width quarters it.",
)
_BENT = Source(
    cite="K. H. Frank, T. A. Helwig, “Buckling of Webs in Unsymmetric Plate Girders”, Engineering Journal, AISC (1995)",
    url="https://ej.aisc.org/index.php/engj/article/download/643/642",
    quote="The minimum buckling coefficient for a plate with all edges free to rotate, simply supported, subjected to a symmetrical bending "
    "stress is 23.9.",
)
_BOARD = Source(
    cite="T. Garbowski, J. K. Grabski, A. Marek, Materials 14, 2840 (2021), equation 2, with √(E_CD·E_MD) for the stiffness",
    url="https://doi.org/10.3390/ma14112840",
    quote="As in some cases single layer instability may occur before plasticity activation, the critical load should be calculated from the "
    "formula: P_cr = π²/b² · t²/12 · √(E_CD E_MD) · (m b/L + L/(m b))²",
)
_STRESS = Source(
    cite="Wikipedia, “Euler–Bernoulli beam theory”, §Simple or symmetrical bending: σ = M z/I",
    url="https://en.wikipedia.org/wiki/Euler%E2%80%93Bernoulli_beam_theory",
    quote="the tensile stress experienced by the beam may be expressed as: σ = M z/I = −z E d²w/dx². Here, z is the distance from the neutral axis to a point of interest; and M is the bending moment.",
)
_CRUSH = Source(
    cite="P. Pełczyński, W. Szewczyk, M. Bieńkowska, Z. Kołakowski, Materials 16, 4544 (2023), table 1: 21.8, 18.1, 20.4, 16.2 and 22.0 MPa",
    url="https://doi.org/10.3390/ma16134544",
    quote="in destruction mechanics it is assumed that the compressive strength and yield strength are identical.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_G = 9.80665
_B = 0.210
_T = 0.080 / 765
_E = 6.6e9
_FLAT_I = _B * _T**3 / 12
#: The page's fold: 20 walls at 60 degrees; and 80 of them.
_WALL = _B / 20
_SIXTY = math.radians(60)
_PAGE = engine.Setup()
_SHORT = replace(_PAGE, angle_deg=0.0, span_mm=100.0, load_g=0.0)
_FINE = replace(_PAGE, walls=80)


def _tilted(wall: float) -> float:
    """``∬ y² dA`` over one tilted wall, m⁴: two points each way (Gauss), exact for a square."""
    at = 1 / math.sqrt(3)
    heights = [
        wall / 2 * at * a * math.sin(_SIXTY) + _T / 2 * at * b * math.cos(_SIXTY) for a in (-1, 1) for b in (-1, 1)
    ]
    return wall * _T * sum(y * y for y in heights) / 4


def _buckling_mpa(wall: float) -> float:
    """The plate formula, bent, with the two stiffnesses as one."""
    return 23.9 * math.pi**2 * math.sqrt(6600 * 2600) / (12 * (1 - 0.378 * 0.129)) * (_T / wall) ** 2


def _load_g(moment: float) -> float:
    """The load in the middle of 20 cm that makes ``moment`` together with the sheet's own weight, g."""
    own = 0.080 * _B * _G * 0.2**2 / 8
    return 1000 * 4 * (moment - own) / 0.2 / _G


def _crushed_g(walls: int) -> float:
    """The load that brings the top edge to the mean of the five papers' strengths."""
    strength = (21.8 + 18.1 + 20.4 + 16.2 + 22.0) / 5 * 1e6
    wall = _B / walls
    top = (wall * math.sin(_SIXTY) + _T * math.cos(_SIXTY)) / 2
    return _load_g(strength * walls * _tilted(wall) / top)


def _buckled_g(walls: int) -> float:
    """The load that brings the walls' upper edges to the buckling stress."""
    wall = _B / walls
    return _load_g(_buckling_mpa(wall) * 1e6 * walls * _tilted(wall) / (wall * math.sin(_SIXTY) / 2))


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return dict(asdict(setup))


CASES: tuple[Case, ...] = (
    Case(
        key="zigzag",
        unit="mm⁴",
        # Twenty tilted walls of 10.5 mm: 151.3 mm⁴.
        expected=lambda: 1e12 * 20 * _tilted(_WALL),
        measured=lambda: engine.figures(_PAGE).inertia_mm4,
        tolerance=1e-9,
        sources=(_DEFINITION, _AREA),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="own_weight",
        unit="mm",
        # 5 · 0.1648 N/m · (0.1 m)⁴ / (384 · 6.6 GPa · 0.0200 mm⁴) = 1.62 mm.
        expected=lambda: 1000 * 5 * 0.080 * _B * _G * 0.1**4 / (384 * _E * _FLAT_I),
        measured=lambda: engine.figures(_SHORT).own_sag_mm,
        tolerance=1e-9,
        sources=(_OWN, _AREA, _PAPER),
        setting=_setting(_SHORT),
    ),
    Case(
        key="load",
        unit="mm",
        # 4.903 N · (0.2 m)³ / (48 · 6.6 GPa · 151.3 mm⁴) = 0.818 mm.
        expected=lambda: 1000 * 0.5 * _G * 0.2**3 / (48 * _E * 20 * _tilted(_WALL)),
        measured=lambda: engine.figures(_PAGE).load_sag_mm,
        tolerance=1e-9,
        sources=(_CENTRE, _PAPER),
        setting=_setting(_PAGE),
    ),
    Case(
        key="buckling",
        unit="MPa",
        # 23.9 · π² · 4.142 GPa / (12 · 0.9512) · (0.10458/10.5)² = 8.49 MPa.
        expected=lambda: _buckling_mpa(_WALL),
        measured=lambda: engine.figures(_PAGE).buckle_mpa,
        tolerance=1e-9,
        sources=(_PLATE, _BENT, _BOARD, _PAPER),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="crushing",
        unit="g",
        # 19.7 MPa at the top edge of eighty walls 2.27 mm high: 325 g.
        expected=lambda: _crushed_g(80),
        measured=lambda: engine.figures(_FINE).carries_g,
        tolerance=1e-9,
        sources=(_STRESS, _CRUSH),
        derived=True,
        setting=_setting(_FINE),
    ),
    Case(
        key="best",
        unit="g",
        # The two limits against each other for every number of walls: at 30 they buckle under 863 g and would be crushed under 882.
        expected=lambda: max(min(_crushed_g(walls), _buckled_g(walls)) for walls in range(6, 81)),
        measured=lambda: engine.figures(replace(_PAGE, walls=engine.best_walls(_PAGE))).carries_g,
        tolerance=1e-9,
        sources=(_BENT, _CRUSH, _STRESS),
        derived=True,
        setting=_setting(replace(_PAGE, walls=30)),
    ),
)
