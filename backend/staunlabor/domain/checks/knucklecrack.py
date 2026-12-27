"""What cracks in a finger, checked: the pressure at the joint's middle by the published formula, the pressures added up over
the whole surface against the load, the joint's opening and the bubble it makes room for against the MRI study, and how long
the bubble lasts against the published equation, stepped through in time.

Read on 2026-12-25, both papers whole at Europe PMC, the third as arXiv's file.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import knuckle_crack as engine

_SUJA = "V. Chandran Suja, A. I. Barakat, “A Mathematical Model for the Sounds Produced by Knuckle Cracking”, Sci. Rep. 8, 4600"
_SUJA_URL = "https://doi.org/10.1038/s41598-018-22664-4"

_PRESSURE = Source(
    cite=f"{_SUJA} (2018), eqs. (1) to (3)",
    url=_SUJA_URL,
    quote="For an applied load w, the drop in pressure p(θ) at any angular location in a fluid between two spherical surfaces "
    "… can be expressed as: p = w/(2πR_m²A) [1/(1 − ε cos(θ))² − 1/(1 − ε cos(θ₁))²] … ε = e/c where θ₁ is the half angular "
    "sector of the joint and is taken as π/4 for computations.",
)
_JOINT = Source(
    cite=f"{_SUJA} (2018), “2D Approximation of the MCP Joint”",
    url=_SUJA_URL,
    quote="we use an MCP joint geometry having a metacarpal radius (R_m) of 6.44 mm and a proximal phalanx with a base radius "
    "(R_p) of 11.46 mm. This gives the difference between the two radii c as 5.02 mm. Finally, the joint is assumed to be "
    "separated by 1.6 mm at the onset of cracking …, which fixes the initial eccentricity e₀ of the joint at 3.42 mm.",
)
_SHARE = Source(
    cite=f"{_SUJA} (2018), “Sensitivity Analysis”",
    url=_SUJA_URL,
    quote="we found the maximum limiting value to be around 15 N or about 15% of the experimentally measured external load at "
    "which the joint cracks",
)
_MRI = Source(
    cite="G. N. Kawchuk et al., “Real-Time Visualization of Joint Cavitation”, PLoS ONE 10, e0119470 (2015), Results",
    url="https://doi.org/10.1371/journal.pone.0119470",
    quote="a significant difference in joint space in the cine frame prior to (0.93 mm +/- 0.73 mm STD) and after (1.89 mm "
    "+/- 0.59 mm STD) rapid surface separation/cracking (p = 0.001).",
)
_DISSOLVE = Source(
    cite="P. Peñas-López et al., “The history effect in bubble growth and dissolution. Part 1. Theory”, arXiv:1706.00979, eq. (28)",
    url="https://arxiv.org/abs/1706.00979",
    quote="one finally recovers the Epstein-Plesset equation in dimensionless form (Epstein & Plesset, 1950, Equation (34)): "
    "da/dτ = −Λ(p₀ − Υ + σ/a)/(p₀ + 2σ/(3a)) (1/a + 1/√(πτ)).",
)
_DIFFUSION = Source(
    cite="Wikipedia, “Mass diffusivity”, table of diffusion coefficients (10⁻⁹ m²/s)",
    url="https://en.wikipedia.org/wiki/Mass_diffusivity",
    quote="Carbon dioxide (dis) | Water (l) | 25 | 1.92",
)
_SOLUBLE = Source(
    cite="Wikipedia, “Henry's law”, Henry's law constants (gases in water at 298.15 K), c_aq/c_gas",
    url="https://en.wikipedia.org/wiki/Henry%27s_law",
    quote="CO₂ | 29 | 3.4×10⁻² | 1.6×10³ | 8.3×10⁻¹",
)

#: The sources' numbers, written out again by hand.
_HEAD_M = 6.44e-3
_EPS = 3.42 / 5.02
_COS = math.cos(math.pi / 4)


def _centre_kpa() -> float:
    """Equations 1 to 3 at the middle, 1.6 mm apart, for a load of 13 N, taken from the air's pressure."""
    near, far = 1 - _EPS, 1 - _EPS * _COS
    a = (
        1 / (_EPS * near)
        + math.log(near) / _EPS**2
        - _COS / (_EPS * far)
        - math.log(far) / _EPS**2
        - 0.5 / (2 * far**2)
    )
    return 101.325 - 13 / (2 * math.pi * _HEAD_M**2 * a) * (1 / near**2 - 1 / far**2) / 1000


def _load_n(pull_n: float) -> float:
    """The engine's pressure drop over the ball's surface, its part along the finger, added up (Simpson's rule)."""
    n = 400
    step = math.pi / 4 / n
    total = 0.0
    for i in range(n + 1):
        theta = i * step
        weight = 1 if i in (0, n) else 4 if i % 2 else 2
        ring = 2 * math.pi * _HEAD_M**2 * math.sin(theta) * math.cos(theta)
        total += weight * engine.drop_pa(pull_n, 0.93, theta) * ring
    return total * step / 3


def _stepped_min(bubble_mm: float) -> float:
    """The equation in steps, without surface tension: for ``b = a²`` over ``s = √τ`` it is ``db/ds = −4Λ(s + √(b/π))``."""
    b, s, h = 1.0, 0.0, 1e-4

    def rate(at: float, now: float) -> float:
        return -4 * 0.83 * (at + math.sqrt(max(now, 0.0) / math.pi))

    while True:
        k1 = rate(s, b)
        k2 = rate(s + h / 2, b + h / 2 * k1)
        k3 = rate(s + h / 2, b + h / 2 * k2)
        k4 = rate(s + h, b + h * k3)
        after = b + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        if after <= 0:
            s += h * b / (b - after)
            return s * s * bubble_mm**2 / 1.92e-3 / 60
        b, s = after, s + h


def _room_mm() -> float:
    """The radius of the ball as large as the space that opened: the facing surface across, times 1.89 − 0.93 mm."""
    volume = math.pi * (6.44 * math.sin(math.pi / 4)) ** 2 * (1.89 - 0.93)
    return math.cbrt(3 * volume / (4 * math.pi))


def _setting(**values: float) -> dict[str, float | str]:
    """The page's joint, an hour after the last crack, and what the case changes."""
    out: dict[str, float | str] = {"pull_n": 0.0, "gap_mm": 0.93, "bubble_mm": 2.5, "dissolved": 0.0, "minutes": 60.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="centre",
        unit="kPa",
        # 101.325 − 13 N times 37.6 kPa a newton: far below naught.
        expected=_centre_kpa,
        measured=lambda: (engine.figures(engine.Joint(pull_n=13 / 0.15, gap_mm=1.6)).centre_pa or 0.0) / 1000,
        tolerance=1e-6,
        sources=(_PRESSURE, _JOINT, _SHARE),
        setting=_setting(pull_n=13 / 0.15, gap_mm=1.6),
    ),
    Case(
        key="load",
        unit="N",
        # 15 % of 80 N.
        expected=lambda: 0.15 * 80,
        measured=lambda: _load_n(80.0),
        tolerance=1e-6,
        sources=(_PRESSURE, _SHARE),
        setting=_setting(pull_n=80.0),
        derived=True,
    ),
    Case(
        key="jump",
        unit="mm",
        expected=lambda: 1.89,
        measured=lambda: engine.figures(engine.Joint(pull_n=100.0)).gap_mm,
        tolerance=1e-9,
        sources=(_MRI,),
        setting=_setting(pull_n=100.0),
    ),
    Case(
        key="room",
        unit="mm",
        # ∛(3·62.5/(4π)) = 2.46 mm.
        expected=_room_mm,
        measured=lambda: engine.Joint().bubble_mm,
        # The page's start rounds it to 2.5 mm.
        tolerance=0.02,
        sources=(_MRI, _JOINT),
        setting=_setting(),
        derived=True,
    ),
    Case(
        key="wait",
        unit="min",
        # 12.8 minutes; the engine has a closed form, this goes through it in time.
        expected=lambda: _stepped_min(2.5),
        measured=lambda: engine.life_min(2.5, 0.0),
        tolerance=1e-6,
        sources=(_DISSOLVE, _DIFFUSION, _SOLUBLE),
        setting=_setting(minutes=5.0),
        derived=True,
    ),
    Case(
        key="half",
        unit="min",
        # Half the radius, a quarter of the time: 3.2 minutes.
        expected=lambda: _stepped_min(2.5) / 4,
        measured=lambda: engine.life_min(1.25, 0.0),
        tolerance=1e-6,
        sources=(_DISSOLVE, _DIFFUSION, _SOLUBLE),
        setting=_setting(bubble_mm=1.25, minutes=2.0),
        derived=True,
    ),
)
