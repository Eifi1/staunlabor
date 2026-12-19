"""The jump in the sink, checked: the jet thinned by its fall against Bush and
Aristoff's eq. (3.1); where the boundary layer reaches the film's surface
against Watson's ``r₀`` as De Cock et al. restate it; the ring's radius against
Bush and Aristoff's eq. (2.11), with a wall round the sink and without surface
tension (Watson's), and at an open edge with their curvature force; Bélanger's
step at the ring (derived: the film's mean speed taken as his upstream speed);
and the radius at an open edge against Bhagat, Wilson and Linden's formula, the
other side of the dispute.

The task's references were written from memory. Watson's paper (*J. Fluid
Mech.* 20, 481, 1964) could not be read beyond its abstract; his film and his
jump relations are taken from two restatements that agree: De Cock et al.'s
preprint (the film, eqs. 8–20) and Bush and Aristoff (2003, read from the
author's copy: the jump, eqs. 2.10 and 2.11, which reduce to Watson's without
surface tension). Bush and Aristoff print the jet's Reynolds number as
"Re = Qa/ν"; it is ``Q/(aν)``, the only one that makes ``0.315aRe^(1/3)``
a length and De Cock's ``0.3155·(QR²/ν)^(1/3)`` the same. Bohr, Dimon and
Putkaradze (1993) were read in their abstract only; Bhagat et al. 2018 from
arXiv:1712.04255; Bhagat, Wilson and Linden 2020, Duchesne, Andersen and Bohr
2019 and Duchesne and Limat 2022 from arXiv in full.

There is no time loop: the page draws the browser port (``simulate/jump.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, bisect
from staunlabor.domain.experiments import hydraulic_jump as engine

_URL_BUSH = "https://thales.mit.edu/bush/wp-content/uploads/2012/04/jump_paper_1.pdf"
_CITE_BUSH = (
    "J. W. M. Bush, J. M. Aristoff, “The influence of surface tension on the circular hydraulic jump”, "
    "J. Fluid Mech. 489, 229–238 (2003)"
)
_URL_COCK = "https://orbi.uliege.be/bitstream/2268/200526/1/Preprint.pdf"
_CITE_COCK = (
    "N. De Cock, M. Massinon, S. Ouled Taleb Salah, B. Mercatoris, M. R. Vetrano, F. Lebeau, "
    "“Dynamics of a thin radial liquid flow”, preprint (ORBi, Université de Liège)"
)
_URL_BHAGAT = "https://arxiv.org/abs/2010.04107"
_CITE_BHAGAT = (
    "R. K. Bhagat, D. I. Wilson, P. F. Linden, “Experimental evidence for surface tension origin of the "
    "circular hydraulic jump”, arXiv:2010.04107 (2020)"
)

_JET = Source(
    cite=f"{_CITE_BUSH}, §3, eq. (3.1)",
    url=_URL_BUSH,
    quote="The jet speed U and radius a at the point of impact, z = 0, may be related to those at the source "
    "(z = Z), U0 and RN (see figure 3). Application of Bernoulli’s equation and continuity, Q = πRN²U0 = πa²U, "
    "yields U/U0 = [1 + 2gZ/U0² + 2σ/(ρU0²) (1/RN − 1/a)]^(1/2), a/RN = [1 + 2gZ/U0² + 2σ/(ρU0²) (1/RN − 1/a)]^(−1/4). "
    "(3.1) The jet radii near the point of impact were measured with calipers, and found to agree with (3.1) to "
    "within measurement error.",
)
_WATER = Source(
    cite=f"{_CITE_BHAGAT}, Table 1",
    url=_URL_BHAGAT,
    quote="Label Liquid Reference ρ (kg m−3) Q∗c (cm3 s−1) γ ×10−3 (kg s−2) ν ×10−6 … M1 Water Mohajer & Li (2015) "
    "1000 3058 72 1.002",
)
_REGION = Source(
    cite=f"{_CITE_BUSH}, §2 and figure 4",
    url=_URL_BUSH,
    quote="Watson employed the Kármán–Polhausen integral method and matched the near-source Blasius sublayer onto a "
    "far-field similarity solution in order to obtain the appropriate coefficient, rv = 0.315aRe^1/3 … The viscous "
    "boundary layer grows until reaching the surface at a radial distance rv = 0.315aRe^1/3 from the point of impact.",
)
_BOUNDARY = Source(
    cite=f"{_CITE_COCK}, §2.1.2, eqs. (18) and (19)",
    url=_URL_COCK,
    quote="The r0 value is determined by founding the location where the boundary layer volume flux is equal to the "
    "inlet volume flux: r0 U0 δ(r0) = 3√3c²Q/(4π²) (18) Using equation 15, r0 is equal to: r0 = 0.3155 ∛(QR²/ν) (19)",
)
_FILM = Source(
    cite=f"{_CITE_COCK}, §2.1.1, eqs. (8), (10), (11) and (20)",
    url=_URL_COCK,
    quote="Watson used the integral method to retrieve the integral of the velocity profile over the liquid layer "
    "thickness equal to: ∫0^1 f(η) dη = 2π/(3√3c²) (8) with c is a constant of integration equal to 1.402. … "
    "U(r) = 27c²Q²/(8π⁴ν(r³ + l³)) (10) h(r) = 2π²ν(r³ + l³)/(3√3Qr) (11) … l = 0.5673 ∛(QR²/ν) (20)",
)
_WATSON = Source(
    cite=f"{_CITE_BUSH}, §2, eq. (2.11)",
    url=_URL_BUSH,
    quote="For r > rv, the surface speed is diminished relative to the incoming jet speed, and the jump radius is "
    "given by (Rj g H² a²/Q²)(1 + 2/Bo) + a²/(2π² Rj H) = 0.01676 [(Rj/a)³ Re⁻¹ + 0.1826]⁻¹. (2.11) … Equations "
    "(2.10) and (2.11) differ from those of Watson (1964) only through inclusion of the O(Bo⁻¹) surface tension "
    "correction on the left-hand side. They rest on the same assumptions concerning the flow profiles, specifically "
    "that H/h ≫ 1, the radial flow speed is constant beyond the jump",
)
_WALL = Source(
    cite=f"{_CITE_BUSH}, §3",
    url=_URL_BUSH,
    quote="The nozzle height was variable, and the reservoir depth controlled by the outer wall, which was threaded "
    "so that its vertical position could be adjusted by a twisting motion.",
)
_CURVATURE = Source(
    cite=f"{_CITE_BUSH}, §2, eqs. (2.8) and (2.10)",
    url=_URL_BUSH,
    quote="In the limit of an abrupt jump, ΔR → 0, the arclength s approaches the jump height H, so that one obtains "
    "the curvature force on a cylindrical section of radius Rj and height H: Fc = −2πσH. (2.8) … where Bo = ρgRjH/σ "
    "is the jump Bond number.",
)
_PUDDLE = Source(
    cite=f"{_CITE_BHAGAT}, abstract, eq. (3.11) and Table 2",
    url=_URL_BHAGAT,
    quote="A theoretical analysis shows that for surface tension dominated jumps, the jump height is given by "
    "√(2γ/ρg), in good agreement with experimental data. … H ≈ √(2γ/gρ) = √2 lc (3.11) … Water Mohajer & Li (2015) "
    "2.5-8.33 3058 3.83 3.92",
)
_BELANGER = Source(
    cite="Wikipedia, “Hydraulic jump”, §The Bélanger equation and the Froude number",
    url="https://en.wikipedia.org/wiki/Hydraulic_jump",
    quote="The ratio v1/√(gh1) that appears in the Bélanger equation is called the Froude number of the upstream "
    "flow: Fr1 = v1/√(gh1) The Froude number is dimensionless. In terms of the Froude number, the Bélanger equation "
    "is: h2/h1 = (√(1 + 8Fr1²) − 1)/2",
)
_BHAGAT = Source(
    cite=f"{_CITE_BHAGAT}, §3.1, eqs. (3.1) and (3.6)",
    url=_URL_BHAGAT,
    quote="RST ≡ Q^3/4 ρ^1/4/(ν^1/4 γ^1/4), (3.1) … Comparison of (2.1) and (3.1) implies that there is a critical "
    "flowrate Qc ≡ γ²/νρ²g above which gravity is important. … We have used the profile values from Watson’s "
    "similarity theory C1 = 0.6137, C2 = 0.4755 and f′(0) = 1.402, which gives Q∗c = 5.78QC and R∗ = R/(0.2705RST). "
    "Solving (3.5) gives the predicted radius of the jump incorporating the effects of both surface tension and "
    "gravity as R = 0.2705RST (√(Q∗⁻² + 2Q∗⁻¹) − Q∗⁻¹)^1/4 ≡ RST ζ. (3.6)",
)
_ORIGIN = Source(
    cite="R. K. Bhagat, N. K. Jha, P. F. Linden, D. I. Wilson, “On the origin of the circular hydraulic jump in a "
    "thin liquid film”, J. Fluid Mech. 851, R5 (2018), arXiv:1712.04255, abstract and §2",
    url="https://arxiv.org/abs/1712.04255",
    quote="For circular jumps produced by the normal impingement of a jet onto a solid surface, we found that the "
    "jump is formed when surface tension and viscous forces balance the momentum in the film and gravity plays no "
    "significant role. … all collapse onto the line R/R0 ≈ 0.289±0.015.",
)
_RECONCILED = Source(
    cite="A. Duchesne, L. Limat, “Circular hydraulic jumps: where does surface tension matter?”, J. Fluid Mech. 937, "
    "R2 (2022), arXiv:2112.09538, §§1 and 5",
    url="https://arxiv.org/abs/2112.09538",
    quote="The two most well known approaches are the one from Watson and Bush [Watson (1964); Bush & Aristoff "
    "(2003)], in which the height of the outer film remains a control parameter, and the one from Bohr et al. (1993) "
    "… Therefore the (simplified) shock condition (4.4) previously obtained leads to: … Surprisingly, this argument "
    'leads again exactly to the "surface tension dominated" scaling',
)

#: The sources' numbers, written out again by hand, not taken from the engine:
#: water as Bhagat et al.'s Table 1 has it; the page's tap, 3 L/min from a bore
#: of 4 mm radius 20 cm above the bottom; the wall's 6 mm.
_RHO = 1000.0
_NU = 1.002e-6
_SIGMA = 0.072
_Q = 3.0 / 60_000
_NOZZLE = 0.004
_FALL = 0.2
_WALL_DEPTH = 0.006


def _jet_radius() -> float:
    """Bush and Aristoff's eq. (3.1): ``a`` on both sides, iterated from the
    bore's radius until it stands still."""
    u0 = _Q / (math.pi * _NOZZLE**2)
    a = _NOZZLE
    for _ in range(100):
        a = _NOZZLE * (1 + 2 * G * _FALL / u0**2 + 2 * _SIGMA / (_RHO * u0**2) * (1 / _NOZZLE - 1 / a)) ** -0.25
    return a


def _puddle() -> float:
    """Bhagat et al.'s ``H ≈ √(2γ/(gρ))`` for water."""
    return math.sqrt(2 * _SIGMA / (G * _RHO))


def _ring(depth: float, tension: bool) -> float:
    """Bush and Aristoff's eq. (2.11) solved for ``Rj`` by halving, between
    ``rv = 0.315aRe^(1/3)`` (the film beyond it, as their equation takes it)
    and the sink's 15 cm; without ``tension`` it is Watson's."""
    a = _jet_radius()
    re = _Q / (a * _NU)

    def below(r: float) -> bool:
        bond = _RHO * G * r * depth / _SIGMA
        lhs = r * G * depth**2 * a**2 / _Q**2 * (1 + (2 / bond if tension else 0)) + a**2 / (2 * math.pi**2 * r * depth)
        return lhs < 0.01676 / ((r / a) ** 3 / re + 0.1826)

    return bisect(below, 0.315 * a * re ** (1 / 3), 0.15, 200)


def _belanger() -> float:
    """At the ring with the curvature force: the film's thickness from De
    Cock's eqs. (11) and (20), its mean speed ``Q/(2πRh)``, Froude's number,
    and Bélanger's ratio."""
    a, r = _jet_radius(), _ring(_puddle(), True)
    l3 = 0.5673**3 * _Q * a**2 / _NU
    h = 2 * math.pi**2 * _NU * (r**3 + l3) / (3 * math.sqrt(3) * _Q * r)
    froude = _Q / (2 * math.pi * r * h) / math.sqrt(G * h)
    return (math.sqrt(1 + 8 * froude**2) - 1) / 2


def _bhagat() -> float:
    """Bhagat et al.'s eq. (3.6) for the page's water and flow."""
    scale = _Q**0.75 * _RHO**0.25 / (_NU**0.25 * _SIGMA**0.25)
    inverse = 5.78 * _SIGMA**2 / (_NU * _RHO**2 * G) / _Q
    return 0.2705 * scale * (math.sqrt(inverse**2 + 2 * inverse) - inverse) ** 0.25


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: water from the page's tap onto a
    bottom with an open edge, and what the case changes."""
    out: dict[str, float | str] = {
        "flow_l_min": 3.0,
        "nozzle_m": _NOZZLE,
        "fall_m": _FALL,
        "liquid": "water",
        "edge": "open",
        "depth_m": _WALL_DEPTH,
    }
    out.update(values)
    return out


_PAGE = engine.Sink()
_WALLED = engine.Sink(edge="wall", depth_m=_WALL_DEPTH)

CASES: tuple[Case, ...] = (
    Case(
        key="jet",
        unit="m",
        # 0.995 m/s from the bore, 2.21 m/s at the bottom: the jet's radius from 4.0 to 2.68 mm.
        expected=_jet_radius,
        measured=lambda: engine.figures(_PAGE).jet_m,
        # The same iteration by another hand: only the last bits may differ.
        tolerance=1e-9,
        sources=(_JET, _WATER),
        setting=_setting(),
    ),
    Case(
        key="boundary",
        unit="m",
        # 0.3155·(5·10⁻⁵ · (2.68 mm)² / 1.002·10⁻⁶)^(1/3) = 22.42 mm; Re = 18,604.
        expected=lambda: 0.3155 * (_Q * _jet_radius() ** 2 / _NU) ** (1 / 3),
        measured=lambda: engine.figures(_PAGE).boundary_m,
        # The page works the coefficient out from c = 1.402, 0.31556; the source prints four digits.
        tolerance=5e-4,
        sources=(_BOUNDARY, _REGION, _WATER),
        setting=_setting(),
    ),
    Case(
        key="watson",
        unit="m",
        # A wall 6 mm high, no surface tension: Watson's ring at 4.20 cm.
        expected=lambda: _ring(_WALL_DEPTH, False),
        measured=lambda: engine.figures(_WALLED).watson_m or 0.0,
        # The source prints its constants to four digits; the page works them out from c = 1.402.
        tolerance=1e-3,
        sources=(_WATSON, _FILM, _WALL, _JET, _WATER),
        setting=_setting(edge="wall"),
    ),
    Case(
        key="curvature",
        unit="m",
        # An open edge, 3.83 mm deep: the step's pull, 2/Bo = 7 %, draws the ring in from 5.60 to 5.49 cm.
        expected=lambda: _ring(_puddle(), True),
        measured=lambda: engine.figures(_PAGE).radius_m or 0.0,
        tolerance=1e-3,
        sources=(_CURVATURE, _WATSON, _PUDDLE, _JET, _WATER),
        setting=_setting(),
    ),
    Case(
        key="belanger",
        unit="",
        # At 5.49 cm the film is 0.320 mm thick at 45.3 cm/s, Fr = 8.08: Bélanger's step 10.9 times, the page's 12.0.
        expected=_belanger,
        measured=lambda: engine.figures(_PAGE).belanger or 0.0,
        tolerance=1e-3,
        sources=(_BELANGER, _FILM, _WATSON, _PUDDLE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="puddle",
        unit="m",
        # Bhagat et al.'s 5.51 cm against the page's 5.49 cm at the open edge's depth.
        expected=_bhagat,
        measured=lambda: engine.figures(_PAGE).radius_m or 0.0,
        # Two theories, not one formula twice: Bhagat et al. 2018's data scatter ±0.015 about their 0.289, 5 %.
        tolerance=0.05,
        sources=(_BHAGAT, _ORIGIN, _RECONCILED, _PUDDLE, _WATER),
        setting=_setting(),
    ),
)
