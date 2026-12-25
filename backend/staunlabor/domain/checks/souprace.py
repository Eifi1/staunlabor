"""The race of the rolling bodies, checked: the ball's speed at the foot against
Wikipedia's "Rolling" and its table of moments of inertia; the ring's, the broth
can's and the tomato can's against R. B. Bankhead's "Soup Can Races" (ASEE 2013),
whose can the page rolls; the settled acceleration of a can of honey against
Supekar and Panchagnula's terminal state; and the time a can of a 100 mm²/s
liquid takes, against the Laplace transform of the same paper turned back
numerically (derived: the paper states the transform, not the time).

The paper's formulas for the speeds stand as pictures in its PDF; they are written
out here as the page image shows them, the root over the whole.

There is no time loop: the page draws the browser port (``simulate/souprace.ts``),
held to this engine by ``simulate/cases``; what is measured here is the engine's
:func:`figures`. The expected values are the sources' formulas worked by hand.
"""

from __future__ import annotations

import cmath
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rolling_race as engine

_URL_CANS = "https://peer.asee.org/soup-can-races-teaching-rotational-dynamics-energy-based-solutions.pdf"
_CITE_CANS = "R. B. Bankhead III, “Soup Can Races: Teaching Rotational Dynamics Energy-based Solutions”, ASEE 2013"
_URL_FLUID = "https://arxiv.org/pdf/1408.6654"
_CITE_FLUID = (
    "R. B. Supekar, M. V. Panchagnula, “Dynamics and stability of a fluid filled cylinder rolling on an inclined "
    "plane”, arXiv:1408.6654"
)

_ROLLING = Source(
    cite="Wikipedia, “Rolling”, §Forces and acceleration",
    url="https://en.wikipedia.org/wiki/Rolling",
    quote="The tangential force is opposite in direction to the external force, and therefore partially cancels it. "
    "The resulting net force and acceleration are: F_net = F_external/(1 + I/(mr²)) = F_external/(1 + (r_g/r)²), "
    "a = F_external/(m + I/r²)",
)
_INERTIA = Source(
    cite="Wikipedia, “List of moments of inertia”",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Solid sphere (ball) of radius r and mass m. I = 2/5 m r²",
)
_HOOP = Source(
    cite=f"{_CITE_CANS}, eq. 3 and the text after it",
    url=_URL_CANS,
    quote="v_Shell of Can = √(gh) [3] … The velocity of the Shell of Can is independent of mass and radius. This can be "
    "demonstrated for the students by racing the Shell of Can against a larger and more massive Hoop.",
)
_CAN = Source(
    cite=f"{_CITE_CANS}, Analysis",
    url=_URL_CANS,
    quote="A No.1 Picnic can is approximately 100 mm tall and 65 mm in diameter. Assuming the can has uniform thickness "
    "and is perfectly cylindrical, the mass of the shell can be estimated at 38.5 g and the mass of one end can be "
    "estimated at 6.25 g.",
)
_BROTH = Source(
    cite=f"{_CITE_CANS}, eqs. 13 and 14",
    url=_URL_CANS,
    quote="For Chicken Broth, it will be assumed that the viscosity of the broth is very low and that the bulk of the "
    "liquid does not rotate. … v_Chicken Broth = √((4m_end + 2m_shell + 2m_broth)/(3m_end + 2m_shell + m_broth)·gh) "
    "[13] where the mass of the chicken broth only is equivalent to m_broth = 296 g. v_Chicken Broth = √(1.77 gh) [14]",
)
_TOMATO = Source(
    cite=f"{_CITE_CANS}, eqs. 10 and 11",
    url=_URL_CANS,
    quote="where the condensed tomato soup is analyzed as a solid cylinder that rotates with the shell and can ends. "
    "… v_Tomato Soup = √((4m_end + 2m_shell + 2m_tomato)/(3m_end + 2m_shell + (3/2)m_tomato)·gh) [10] where the mass of "
    "the condensed tomato soup only is equivalent to m_tomato = 303 g. v_Tomato Soup = √(1.29 gh) [11]",
)
_TERMINAL = Source(
    cite=f"{_CITE_FLUID}, eq. 22 (π_m = M/m, eq. 19; ḡ = g sin γ)",
    url=_URL_FLUID,
    quote="we find the terminal angular acceleration of the cylinder by using the Laplace Final Value Theorem. This "
    "leads to α_t = (2 + 2π_m)/(3 + 4π_m) · ḡ/R",
)
_VISCOSITY_DROPS_OUT = Source(
    cite=f"{_CITE_FLUID}, abstract",
    url=_URL_FLUID,
    quote="we show that the terminal state is associated with a constant acceleration. We also show that this state is "
    "independent of the liquid viscosity and only depends on the ratio of the shell mass to the fluid mass.",
)
_TRANSFORM = Source(
    cite=f"{_CITE_FLUID}, eq. 18 (τ_b = R²/ν, eq. 20; λ_n: the zeros of J₁)",
    url=_URL_FLUID,
    quote="W(s) = (1 + π_m)(ḡ/R) / (s² {(1 + 2π_m) + 4 Σ_(n=1)^∞ 1/(λ_n² + s τ_b)})",
)

_G = 9.80665
_SIN = math.sin(math.radians(10.0))
_LENGTH = 2.0
#: Bankhead's can, kg: its side and one end.
_SHELL = 0.0385
_END = 0.00625
_BROTH_KG = 0.296
_TOMATO_KG = 0.303
_RADIUS = 0.0325
#: The honey case's can: the whole steel in its side, as the paper's shell.
_BARE_KG = 0.051
_THICK_MM2_S = 100_000.0
_OIL_MM2_S = 100.0


def _over_root_gh(setup: engine.Setup) -> float:
    """The page's speed of the can at the foot over ``√(g·h)``."""
    f = engine.figures(setup)
    speed = next(x.speed_m_s for x in f.finishes if x.who == "can")
    return speed / math.sqrt(_G * f.drop_m)


def _of(who: str) -> engine.Finish:
    return next(x for x in engine.figures(engine.Setup()).finishes if x.who == who)


def _lag(q2: complex) -> complex:
    """``4·Σ 1/(λ_n² + q²)`` over the zeros of J₁ is ``2·I₂(q)/(q·I₁(q))``; the
    quotient by its continued fraction, ``I₂/(q·I₁) = 1/(4 + q²/(6 + q²/(8 + …)))``."""
    tail = 0j
    for n in range(400, 2, -1):
        tail = q2 / (2 * n + tail)
    return 2 / (4 + tail)


def _way(t: float) -> float:
    """The way after ``t``: ``R·W(s)/s`` with the lids' ``m_end`` as discs beside
    the paper's shell, turned back along Talbot's contour (Abate and Valkó's fixed one)."""
    steel = _SHELL + _END  # both ends as discs, half of 2·m_end
    whole = _SHELL + 2 * _END + _BROTH_KG
    spread = _RADIUS**2 / (_OIL_MM2_S * 1e-6)
    points = 28
    r = 2 * points / (5 * t)

    def image(s: complex) -> complex:
        return whole * _G * _SIN / (s**3 * (whole + steel + _BROTH_KG * _lag(s * spread)))

    total = 0.5 * math.exp(r * t) * image(complex(r)).real
    for k in range(1, points):
        theta = k * math.pi / points
        cot = 1 / math.tan(theta)
        s = r * theta * complex(cot, 1)
        sigma = theta + (theta * cot - 1) * cot
        total += (cmath.exp(t * s) * image(s) * complex(1, sigma)).real
    return r / points * total


def _arrival() -> float:
    low, high = 1.0, 3.0
    for _ in range(60):
        mid = (low + high) / 2
        low, high = (mid, high) if _way(mid) < _LENGTH else (low, mid)
    return low


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's race and what the case changes."""
    out: dict[str, float | str] = {
        "angle_deg": 10.0,
        "length_m": _LENGTH,
        "size_m": _RADIUS,
        "can_radius_m": _RADIUS,
        "side_kg": _SHELL,
        "lids_kg": 2 * _END,
        "soup_kg": _BROTH_KG,
        "contents": "liquid",
        "viscosity_mm2_s": 1.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="ball",
        unit="m/s",
        # a = 9.80665·sin 10°/(1 + 2/5) = 1.2164 m/s², v = √(2·a·2 m) = 2.206 m/s.
        expected=lambda: math.sqrt(2 * _LENGTH * _G * _SIN / (1 + 2 / 5)),
        measured=lambda: _of("ball").speed_m_s,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_ROLLING, _INERTIA),
        setting=_setting(),
    ),
    Case(
        key="ring",
        unit="m/s",
        # √(9.80665 · 2 · sin 10°) = 1.845 m/s, whatever the ring weighs.
        expected=lambda: math.sqrt(_G * _LENGTH * _SIN),
        measured=lambda: _of("ring").speed_m_s,
        tolerance=1e-9,
        sources=(_HOOP,),
        setting=_setting(),
    ),
    Case(
        key="broth",
        unit="",
        # (4·6.25 + 2·38.5 + 2·296)/(3·6.25 + 2·38.5 + 296) = 1.7715, its root 1.331.
        expected=lambda: math.sqrt((4 * _END + 2 * _SHELL + 2 * _BROTH_KG) / (3 * _END + 2 * _SHELL + _BROTH_KG)),
        measured=lambda: _over_root_gh(engine.Setup(contents="free")),
        tolerance=1e-9,
        sources=(_BROTH, _CAN),
        setting=_setting(contents="free"),
    ),
    Case(
        key="tomato",
        unit="",
        # (25 + 77 + 606)/(18.75 + 77 + 454.5) = 1.2867, its root 1.134.
        expected=lambda: math.sqrt(
            (4 * _END + 2 * _SHELL + 2 * _TOMATO_KG) / (3 * _END + 2 * _SHELL + 1.5 * _TOMATO_KG)
        ),
        measured=lambda: _over_root_gh(engine.Setup(contents="solid", soup_kg=_TOMATO_KG)),
        tolerance=1e-9,
        sources=(_TOMATO, _CAN),
        setting=_setting(contents="solid", soup_kg=_TOMATO_KG),
    ),
    Case(
        key="settled",
        unit="",
        # π_m = 51/296: (2 + 0.34459)/(3 + 0.68919) = 0.6355 of g·sin γ.
        expected=lambda: (2 + 2 * _BARE_KG / _BROTH_KG) / (3 + 4 * _BARE_KG / _BROTH_KG),
        measured=lambda: (
            engine.figures(engine.Setup(side_kg=_BARE_KG, lids_kg=0.0, viscosity_mm2_s=_THICK_MM2_S)).can_foot
        ),
        # What has not settled yet decays with 1500/s and more: nothing is left of it at the foot.
        tolerance=1e-9,
        sources=(_TERMINAL, _VISCOSITY_DROPS_OUT),
        setting=_setting(side_kg=_BARE_KG, lids_kg=0.0, viscosity_mm2_s=_THICK_MM2_S),
    ),
    Case(
        key="oil",
        unit="s",
        # The transform turned back numerically, the time halved until the way is 2 m: 1.827 s.
        expected=_arrival,
        measured=lambda: engine.finish_s(engine.Setup(viscosity_mm2_s=_OIL_MM2_S), "can"),
        # The contour with 28 points is good to about 1e-9, the poles' sum to better.
        tolerance=1e-7,
        sources=(_TRANSFORM, _CAN),
        derived=True,
        setting=_setting(viscosity_mm2_s=_OIL_MM2_S),
    ),
)
