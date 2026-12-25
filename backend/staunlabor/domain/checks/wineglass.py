"""The climbing wine, checked: its surface tension and the alcohol that leaves it against values measured elsewhere, the
film's speed under a lid and, with the pull worked out by hand, in the open (derived) against the film law of Dukler and others, the pull that turns its skin upwards
against Venerus and Nieto Simavilla's estimate, and the tears' spacing against Rayleigh's.

Read on 2026-12-25: Dukler's preprint and Hosoi and Bush's paper as PDF; Venerus and Nieto Simavilla's as Europe PMC's text,
in which the formulas are pictures and so missing; Wikipedia's two articles.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tears_of_wine as engine

_FILM = Source(
    cite="Y. Dukler, H. Ji, C. Falcon, A. L. Bertozzi, “A theory for undercompressive shocks in tears of wine”, "
    "arXiv:1909.09898 (2019), eq. (3), its first two terms",
    url="https://arxiv.org/abs/1909.09898",
    quote="We incorporate the tangential and normal components of gravity and the surface tension to the model above to "
    "obtain v = (h/2μ) ∂γ/∂x − (h²/3)(ρg sin α/μ + …) … where g is gravity, ρ is density, α is the inclination angle of the "
    "surface and σ is the surface tension of the film.",
)
_PULL = Source(
    cite="D. C. Venerus, D. Nieto Simavilla, “Tears of wine: new insights on an old phenomenon”, Sci. Rep. 5, 16162 (2015), "
    "Hydrodynamic Model",
    url="https://doi.org/10.1038/srep16162",
    quote="From eq. (6) we can obtain a rough estimate of the interfacial stress required to overcome gravity: "
    "γ′ > ρg cos βδ/2 ~ 100 mPa.",
)
_TENSION = Source(
    cite="Wikipedia (en), “Surface tension”, data table",
    url="https://en.wikipedia.org/wiki/Surface_tension",
    quote="Ethanol (11.1%) + Water | 25 | 46.03",
)
#: The paper's table 3 has the same rate, 3.5·10⁻⁵ g/(s·cm²), and its note: "Concentration is measured by volume fraction."
_LEAVES = Source(
    cite="A. E. Hosoi, J. W. M. Bush, “Evaporative instabilities in climbing films”, J. Fluid Mech. 442, 217 (2001), fig. 7",
    url="https://thales.mit.edu/bush/wp-content/uploads/2012/04/wine.pdf",
    quote="Ethanol: slope = –0.043 g min–1 … 60% Ethanol: slope = –0.021 g min–1 … The surface area exposed to the "
    "atmosphere is ∼ 10 cm2.",
)
_LAAR = Source(
    cite="Wikipedia (en), “Van Laar equation”, §Recommended values, after Perry's Chemical Engineers' Handbook",
    url="https://en.wikipedia.org/wiki/Van_Laar_equation",
    quote="Selected values are provided in the table below. System A12 A21 … Ethanol(1)-Water(2) 1.6798 0.9227",
)
_SPACING = Source(
    cite="Wikipedia (en), “Plateau–Rayleigh instability”",
    url="https://en.wikipedia.org/wiki/Plateau%E2%80%93Rayleigh_instability",
    quote="the fastest growing disturbance wavelength occurs at: λ_max ≈ 9.02a. … ka ≃ 0.697.",
)

#: Written out again by hand: free fall, the page's film, m, and wall; and the wine of 13 per cent by volume, 10.4565 by
#: weight, between the rows 10 and 15 of the engine's table: its density, kg/m³, and viscosity, Pa·s.
_G = 9.80665
_H = 30e-6
_SIN = math.sqrt(0.5)
_PART = 0.0913
_DENSITY = 981.9 - 6.6 * _PART
_VISCOSITY = (1.50 + 0.32 * _PART) / 1000


def _setting(**values: float | str) -> dict[str, float | str]:
    """The page's glass and what the case changes."""
    out: dict[str, float | str] = {
        "strength_pct": 13.0,
        "slope_deg": 45.0,
        "film_um": 30.0,
        "air_mm": 10.0,
        "covered": "no",
    }
    out.update(values)
    return out


_PAGE = engine.Glass()
_DOWN = _DENSITY * _G * _SIN * _H**2 / (3 * _VISCOSITY)
_SHARE = 0.104565


def _molecules(share: float) -> float:
    return share / 46.069 / (share / 46.069 + (1 - share) / 18.015)


def _tension(share: float) -> float:
    """The page's curve of the surface tension, N/m, between water's 72.0 and ethanol's 21.8 mN/m."""
    water = 1 - _molecules(share)
    return 0.0720 - 0.0502 * (1 + 0.925 * water / (1 - 0.956 * water)) * (1 - water)


def _pull_by_hand() -> float:
    """The pull, Pa, at the speed at which it and the film law agree, by halving: the page's assumptions, none of its code."""
    x = _molecules(_SHARE)
    activity = math.exp(1.6798 * (0.9227 * (1 - x) / (1.6798 * x + 0.9227 * (1 - x))) ** 2)
    vapour_pa = x * activity * 10 ** (8.20417 - 1642.89 / (230.3 + 25)) * 101_325 / 760
    # 0.0293 g/(m²·s) through 10 mm of air.
    leaves = 1.1e-5 * vapour_pa * 0.046069 / (8.314 * 298.15) / 0.010
    fall = (_tension(_SHARE - 1e-5) - _tension(_SHARE + 1e-5)) / 2e-5
    heat = 4184 * (1 - _SHARE) + 2440 * _SHARE

    def pull(speed: float) -> float:
        # Per metre of the way: so much alcohol, and so many degrees, lost by what the film carries.
        lost = leaves / (_DENSITY * _H * speed)
        return fall * lost * (1 - _SHARE) + 1e-4 * lost * 918_000 / heat

    slow, fast = 1e-6, 0.1
    for _ in range(80):
        middle = (slow + fast) / 2
        rises = pull(middle) * _H / (2 * _VISCOSITY) - _DOWN > middle
        slow, fast = (middle, fast) if rises else (slow, middle)
    return pull(slow)


CASES: tuple[Case, ...] = (
    Case(
        key="lid",
        unit="mm/s",
        # 981.3·9.80665·0.7071·(30 μm)²/(3·1.529 mPa·s) = 1.335 mm/s, downwards.
        expected=lambda: -1000 * _DOWN,
        measured=lambda: engine.figures(engine.Glass(covered=True)).mean_mm_s,
        # The share by weight is written out here with three digits.
        tolerance=1e-5,
        sources=(_FILM,),
        setting=_setting(covered="yes"),
    ),
    Case(
        key="film",
        unit="mm/s",
        # The pull by hand, 0.2051 Pa, put into the film law: 2.012 up less 1.335 down.
        expected=lambda: 1000 * (_pull_by_hand() * _H / (2 * _VISCOSITY) - _DOWN),
        measured=lambda: engine.figures(_PAGE).mean_mm_s,
        # The share by weight is written out here with six digits.
        tolerance=1e-5,
        sources=(_FILM, _LAAR),
        setting=_setting(),
        derived=True,
    ),
    Case(
        key="skin",
        unit="Pa",
        expected=lambda: 0.1,
        measured=lambda: engine.figures(_PAGE).skin_need_pa,
        # The source says "rough estimate" and "~".
        tolerance=0.05,
        sources=(_PULL,),
        setting=_setting(),
    ),
    Case(
        key="tension",
        unit="mN/m",
        expected=lambda: 46.03,
        # 13.8 per cent by volume are 11.1 by weight.
        measured=lambda: engine.figures(engine.Glass(strength_pct=13.8)).tension_mn_m,
        # The curve keeps within 0.5 mN/m of the table it was fitted to: 1 %.
        tolerance=0.011,
        sources=(_TENSION,),
        setting=_setting(strength_pct=13.8),
    ),
    Case(
        key="evaporation",
        unit="g/(m²·s)",
        # 0.021 g a minute from 10 cm².
        expected=lambda: 0.021 / 60 / 10e-4,
        # 2.2 mm of still air, for which pure ethanol gives the source's 0.043 g; the 60 per cent read as by volume, 52 by weight.
        measured=lambda: engine.figures(engine.Glass(strength_pct=60.0, air_mm=2.2)).evaporation_g_m2_s,
        # The area is "∼ 10 cm2", and the still air stands for whatever the laboratory's was.
        tolerance=0.08,
        sources=(_LEAVES,),
        setting=_setting(strength_pct=60.0, air_mm=2.2),
    ),
    Case(
        key="spacing",
        unit="mm",
        # 2π/0.697 times the ridge's 1.5 mm.
        expected=lambda: 2 * math.pi / 0.697 * 1.5,
        measured=lambda: engine.figures(_PAGE).spacing_mm,
        # The source rounds both of its numbers to three digits.
        tolerance=0.001,
        sources=(_SPACING,),
        setting=_setting(),
    ),
)
