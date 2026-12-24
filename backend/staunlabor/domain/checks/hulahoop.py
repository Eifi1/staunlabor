"""The hoop that does not fall, checked: the height at which the page's body
holds the hoop, against the vertical force of Zhu, Pomerenk and Ristroph (PNAS
2025) solved anew; how hard the body then pushes, against their triangle of
forces; how firmly the height is held, against their stability derivative; the
one height at which a cone would carry it (derived from the same force); the
time of a small swing about being in step, against the linearised equation of
Seyranian and Belyakov (derived), in the live run; and how far the hoop trails,
against Zhu's rolling resistance (derived).

Both papers were read whole: Zhu's accepted version at the NSF's public access
repository, open access as the PNAS page is, Seyranian and Belyakov's at arXiv.
In the page's mathematics their ``R_G`` and ``a`` are the swing ``a``, their
``R_B`` and ``r`` the body's radius, their ``R_H`` and ``R`` the hoop's.

What is measured is the engine's, which the page's port (``simulate/hulahoop.ts``)
is held to; what is expected is the papers' formula with the page's numbers
written out by hand, solved by another method.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hula_hoop as engine

_ZHU = "X. Zhu, O. Pomerenk, L. Ristroph, Geometrically modulated contact forces enable hula hoop levitation, "
_ZHU += "PNAS 122 (1), e2411588121 (2025)"
_ZHU_URL = "https://par.nsf.gov/servlets/purl/10651259"

_LIFT = Source(
    cite=f"{_ZHU}, §Model of 3D Equilibria and Stability",
    url=_ZHU_URL,
    quote="These results combine to yield a simple expression for the “lift” or vertical component of the contact "
    "force FV(z) = Mω²[RG − RB(z) + RH cos β(z)] tan β(z) [1] that involves the effective radius for the circular "
    "motion of the hoop center about the gyration center. As for hovering flight, equilibrium is achieved for those "
    "locations z* satisfying FV(z*) = Mg, a condition that involves the body's local radius and slope.",
)
_SHAPE = Source(
    cite=f"{_ZHU}, Materials and Methods, Body Geometries and Formulas",
    url=_ZHU_URL,
    quote="Cylindrical, conical, and hyperboloidal surfaces can all be described by the radius function "
    "RB(z) = √(R0² + (z tan α)²), [25] where R0 can be understood as the minimal or waist radius at z = 0 and α is "
    "the half angle in the limit of z → −∞.",
)
_TRIANGLE = Source(
    cite=f"{_ZHU}, Materials and Methods, Model of Equilibria in 3D",
    url=_ZHU_URL,
    quote="The horizontal and vertical force balances take the form: FH = FN cos β = Mω²R, FV = FN sin β = Mg. [17]",
)
_RETURN = Source(
    cite=f"{_ZHU}, §General Criteria for Levitation and Validation",
    url=_ZHU_URL,
    quote="Stability of a given equilibrium is dictated by dFV/dz = −(Mω²/cos³ β)[− sin² β cos β + (RG − RB + "
    "RH cos³ β)κ], [3] where the supporting calculations leading to this result are given as Materials and Methods. "
    "The formula reveals the importance of the body curvature κ = −(dβ/dz) cos β as measured in a vertical section "
    "with positive values denoting concavity. The stability condition dFV/dz < 0 identifies a critical value of the "
    "curvature that must be exceeded to ensure stability",
)
_CONE = Source(
    cite=f"{_ZHU}, §Model of 3D Equilibria and Stability",
    url=_ZHU_URL,
    quote="Any equilibrium proves to be unstable due to the mechanism illustrated in Fig. 5B. If placed somewhat "
    "above the equilibrium height, then FV > Mg and the hoop rises. If placed below, then FV < Mg and the hoop "
    "drops.",
)
_SWING = Source(
    cite="A. P. Seyranian, A. O. Belyakov, How to twirl a hula-hoop, arXiv:1101.0072 (Am. J. Phys. 79, 712, 2011), §II",
    url="https://arxiv.org/abs/1101.0072",
    quote="For this purpose we take the angle φ in the form φ = τ + ψ + η(τ) where η(τ) is a small quantity, and "
    "substitute it into equation (10). Taking linearization with respect to η and with the use of (12) we obtain a "
    "linear equation η̈ + γη̇ − α sin ψ η = 0 (15)",
)
_SCALED = Source(
    cite="A. P. Seyranian, A. O. Belyakov, How to twirl a hula-hoop, arXiv:1101.0072, §II, eq. 7 and 17",
    url="https://arxiv.org/abs/1101.0072",
    quote="We introduce new time τ = ωt and non-dimensional parameters γ = k/(2mR²ω), α = a/(2(R − r)), "
    "β = b/(2(R − r)) (7) … for vanishing damping γ → +0 the phase tends to −π/2.",
)
_ROLLING = Source(
    cite=f"{_ZHU}, Materials and Methods, Euler–Lagrange Formulation of 2D Twirling",
    url=_ZHU_URL,
    quote="It is typically modeled as a force that resists motion and which is proportional to the normal force: "
    "FRR = −CRR FN v̂BC. [10] Here, CRR is the constant coefficient of rolling resistance that depends on material "
    "parameters, and vBC = ṙBC = ṙC − ṙB = RB φ̇ t̂ is the velocity of the rolling point of contact as seen from a "
    "frame centered on the body.",
)

#: The page's setting, written out again by hand: the beat, 1/s, the swing, the hoop's
#: radius, the waist, m, the hourglass's and the cone's slopes, the resistance.
_G = 9.80665
_BEAT = 2 * math.pi * 2.0
_A = 0.03
_R = 0.4
_WAIST = 0.11
_WIDE = math.tan(math.radians(25))
_STEEP = math.radians(14)
_C = 0.01


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {
        "beat_hz": 2.0,
        "swing_m": _A,
        "hoop_m": 2 * _R,
        "launch": 1.0,
        "body": "hourglass",
    }
    out.update(values)
    return out


def _depth() -> float:
    """``S = 1`` solved for the depth by going round: from the slope the depth, from
    the depth the radius, from both the next slope, until it stands."""
    slope, depth = 0.2, 0.1
    for _ in range(400):
        # r = √(R0² + (z·tan α)²) and tan β = z·tan² α/r turned round for z.
        depth = _WAIST * slope / (_WIDE * math.sqrt(_WIDE**2 - slope**2))
        radius = math.sqrt(_WAIST**2 + (depth * _WIDE) ** 2)
        slope = _G / (_BEAT**2 * (_A - radius + _R * math.cos(math.atan(slope))))
    return depth


def _slope() -> float:
    """``β`` at that depth, rad."""
    depth = _depth()
    return math.atan(depth * _WIDE**2 / math.sqrt(_WAIST**2 + (depth * _WIDE) ** 2))


def _return_per_m() -> float:
    """The source's equation 3 over the weight, for a metre up."""
    beta, depth = _slope(), _depth()
    radius = math.sqrt(_WAIST**2 + (depth * _WIDE) ** 2)
    # κ = cos³ β·d²R_B/dz² (its equation 23) with d²R_B/dz² = R0²·tan² α/R_B³.
    curve = math.cos(beta) ** 3 * (_WAIST * _WIDE) ** 2 / radius**3
    bracket = -(math.sin(beta) ** 2) * math.cos(beta) + (_A - radius + _R * math.cos(beta) ** 3) * curve
    return -(_BEAT**2) / (_G * math.cos(beta) ** 3) * bracket


def _engine_return() -> float:
    """The engine's share of the weight a millimetre above and below its level."""
    s, h = engine.Setup(), 1e-5
    held = engine.level(s) or 0.0
    return (engine.share(s, held + h) - engine.share(s, held - h)) / (2 * h)


def _cone_depth_cm() -> float:
    """Below the waist: ``S = 1`` with ``R_B = R0 + z·tan α`` solved for ``z``, at 1.9 a second."""
    beat = 2 * math.pi * 1.9
    radius = _A + _R * math.cos(_STEEP) - _G / (beat**2 * math.tan(_STEEP))
    return 100 * (radius - _WAIST) / math.tan(_STEEP)


def _swing_s() -> float:
    """The time of one small swing in the live run at the height that holds, over ten."""
    s = engine.Setup()
    start = engine.settled(s)
    middle = start[0]
    y: engine.State = (middle, start[1] * 1.002, *start[2:])
    passes: list[float] = []
    t = 0.0
    while len(passes) < 12:
        after = engine.step(s, y, engine.STEP_S)
        if y[0] < middle <= after[0]:
            passes.append(t + engine.STEP_S * (middle - y[0]) / (after[0] - y[0]))
        y, t = after, t + engine.STEP_S
    return (passes[11] - passes[1]) / 10


def _trail_deg() -> float:
    """``sin δ = −c·r·(a·cos δ + D)/(a·D)`` at the level, by going round."""
    radius = math.sqrt(_WAIST**2 + (_depth() * _WIDE) ** 2)
    reach = _R - radius
    delta = 0.0
    for _ in range(100):
        delta = -math.asin(_C * radius * (_A * math.cos(delta) + reach) / (_A * reach))
    return -math.degrees(delta)


CASES: tuple[Case, ...] = (
    Case(
        key="level",
        unit="cm",
        # 11.75 cm below the waist: r = 12.29 cm, β = 11.74°, 157.9·0.2987·0.2079/9.80665 = 1.
        expected=lambda: 100 * _depth(),
        measured=lambda: -100 * (engine.level(engine.Setup()) or 0.0),
        # The same equation solved two ways.
        tolerance=1e-9,
        sources=(_LIFT, _SHAPE),
        setting=_setting(),
    ),
    Case(
        key="push",
        unit="",
        # 1/sin 11.74° = 4.913 of the hoop's weights.
        expected=lambda: 1 / math.sin(_slope()),
        measured=lambda: engine.figures(engine.Setup()).push or 0.0,
        tolerance=1e-9,
        sources=(_TRIANGLE, _LIFT),
        setting=_setting(),
    ),
    Case(
        key="returns",
        unit="1/m",
        # S falls by 5.8 per cent of the weight for every centimetre up.
        expected=_return_per_m,
        measured=_engine_return,
        # A difference over 0.02 mm against the derivative.
        tolerance=1e-6,
        sources=(_RETURN,),
        setting=_setting(),
    ),
    Case(
        key="cone",
        unit="cm",
        # r = 0.03 + 0.4·cos 14° − 9.80665/(11.94²·tan 14°) = 14.21 cm: 12.89 cm below the waist.
        expected=_cone_depth_cm,
        measured=lambda: -100 * (engine.tipping(engine.Setup(beat_hz=1.9, body="cone")) or 0.0),
        tolerance=1e-9,
        sources=(_LIFT, _CONE),
        derived=True,
        setting=_setting(beat_hz=1.9, body="cone"),
    ),
    Case(
        key="swing",
        unit="s",
        # 0.5 s·√(2·(0.4 − 0.1229)/0.03) = 2.149 s.
        expected=lambda: 0.5 * math.sqrt(2 * (_R - math.sqrt(_WAIST**2 + (_depth() * _WIDE) ** 2)) / _A),
        measured=_swing_s,
        # The source's equation without damping; the live run has some, and the height gives a little.
        tolerance=5e-3,
        sources=(_SWING, _SCALED),
        derived=True,
        setting=_setting(launch=0.8),
    ),
    Case(
        key="trails",
        unit="°",
        # sin δ = −0.01·0.1229·(0.03 + 0.2771)/(0.03·0.2771): 2.60° behind.
        expected=_trail_deg,
        measured=lambda: -engine.figures(engine.Setup()).lag_deg,
        tolerance=1e-9,
        sources=(_ROLLING, _SWING),
        derived=True,
        setting=_setting(),
    ),
)
