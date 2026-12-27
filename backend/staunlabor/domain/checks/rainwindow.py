"""The drop on the pane, checked: the largest drop that stays on Teflon, by Dussan's formula, against the page's; the hold there
against what Li et al. worked back from running drops to speed naught; and four derived ones: a drop's width on glass by the volume of a spherical cap, the
tilt at which one of 30 mg lets go, the speed it settles to, and how wide a running drop has grown at the pane's foot.

The first two compare the model with others' findings and are off by a tenth and by a third; the derived ones are worked out anew
from the sources' formulas. What is measured is the engine's :func:`figures`, which the browser port
(``simulate/rainwindow.ts``) is held to.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import creeping_drop as engine

_KINETIC_CITE = "X. Li et al., “Kinetic drop friction”, Nature Communications 14, 4571 (2023)"
_KINETIC_URL = "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10387105/"

_DUSSAN = Source(
    cite="N. Le Grand, A. Daerr, L. Limat, “Shape and motion of drops sliding down an inclined plane”, J. Fluid Mech. 541 "
    "(2005), §4.2, equation (4.2), after Dussan V. (1985)",
    url="https://labo.msc.u-paris.fr/~daerr/reprints/Le-Grand-et-al_Shape-of-drops_JFM2005.pdf",
    quote="Bo_c = (24/π)^(1/3) (cos θ_s,r − cos θ_s,a)(1 + cos θ_s,a)^(1/2) / ((2 + cos θ_s,a)^(1/3) (1 − cos θ_s,a)^(1/6)) … This "
    "equation for Bo_c is only valid for small values of the hysteresis, 10° being a maximum value",
)
_TABLE = Source(
    cite=f"{_KINETIC_CITE}, table 1 (mass, surface tension, viscosity, advancing and receding angle, β, F₀/w in mN/m, k)",
    url=_KINETIC_URL,
    quote="7 Water-Teflon 30 72 0.92 122 110 63 ± 1 8.0 ± 1 0.59 ± 0.051",
)
_FRICTION = Source(
    cite=f"{_KINETIC_CITE}, abstract",
    url=_KINETIC_URL,
    quote="can empirically be described by F_f(U) = F_0 + βwηU for a velocity range up to 0.7 ms⁻¹.",
)
_FACTOR = Source(
    cite="R. de la Madrid et al., “Comparison of the lateral retention forces on sessile, pendant, and inverted sessile drops”, "
    "arXiv 1902.06721 (2019), §3",
    url="https://arxiv.org/abs/1902.06721",
    quote="f_k = kγw (cos θ_r − cos θ_a) … This is what, for example, Extrand and Gent [23] and ElSherbini and Jacobi [25] did, "
    "who obtained k = 2/π and k = 24/π³, respectively.",
)
_CAP = Source(
    cite="Wikipedia, “Spherical cap”, §Volume and surface area",
    url="https://en.wikipedia.org/wiki/Spherical_cap",
    quote="V = (π/3) r³ (2 + cos θ)(1 − cos θ)²",
)
_GLASS = Source(
    cite="W. Aouad et al., “Particle image velocimetry and modelling of horizontal coherent liquid jets impinging on and draining "
    "down a vertical wall”, arXiv 2407.14555, table 1 (advancing, receding, hysteresis)",
    url="https://arxiv.org/abs/2407.14555",
    quote="Glass 36.1 ± 3.1° 11.6 ± 6.4° ~ 25°",
)
_SWEEP = Source(
    cite="M. Leonard, N. Vandewalle, “Grooves spacing govern water retention during condensation”, arXiv 2509.12736 (2025)",
    url="https://arxiv.org/abs/2509.12736",
    quote="As it descends, the droplet collects smaller droplets in its path [3], rapidly increasing its volume.",
)

_PAGE = engine.Pane()
#: Li et al.'s drop of 30 mg, 3.86 mm across as a ball, on their Teflon at 10°, where theirs ran at a steady speed.
_LI = engine.Pane(surface="teflon", drop_mm=3.86, tilt_deg=10.0, per_cm2=0.0)
_RUN = replace(_PAGE, drop_mm=2.5)


def _rad(degrees: float) -> float:
    return math.radians(degrees)


def _ball_m3(across_m: float) -> float:
    return math.pi * across_m**3 / 6


def _cap_width_m(volume_m3: float, angle_deg: float) -> float:
    """The width ``2·r·sin θ`` of the cap with ``V = (π/3)·r³·(2 + cos θ)·(1 − cos θ)²``."""
    c = math.cos(_rad(angle_deg))
    radius = (3 * volume_m3 / (math.pi * (2 + c) * (1 - c) ** 2)) ** (1 / 3)
    return 2 * radius * math.sin(_rad(angle_deg))


def _dussan_mm() -> float:
    """``Bo_c = V^(2/3)·ϱ·g/γ`` on an upright pane, solved for the ball of the volume ``V``."""
    front, back = math.cos(_rad(122.0)), math.cos(_rad(110.0))
    bond = (24 / math.pi) ** (1 / 3) * (back - front) * (1 + front) ** 0.5
    bond /= (2 + front) ** (1 / 3) * (1 - front) ** (1 / 6)
    volume = (bond * 0.072 / (998.0 * 9.81)) ** 1.5
    return 1000 * (6 * volume / math.pi) ** (1 / 3)


def _li_hold_n_m() -> float:
    return 24 / math.pi**3 * 0.072 * (math.cos(_rad(110.0)) - math.cos(_rad(122.0)))


def _li_weight_n_m() -> float:
    """The drop's whole weight for each metre of its width."""
    volume = _ball_m3(3.86e-3)
    return 998.0 * 9.81 * volume / _cap_width_m(volume, 116.0)


def _grown_mm() -> float:
    """``V = f·w³`` and ``dV = s·w·dy``: ``w² = w₀² + 2·s·y/(3·f)``, after 15 cm among four drops of 1 mm on each cm²."""
    start = _cap_width_m(_ball_m3(2.5e-3), 23.85)
    fill = _ball_m3(2.5e-3) / start**3
    water = 4e4 * _ball_m3(1e-3)
    return 1000 * math.sqrt(start**2 + 2 * water * 0.15 / (3 * fill))


CASES: tuple[Case, ...] = (
    Case(
        key="dussan",
        unit="mm",
        # Bo_c = 0.208: a ball of 1.53 mm; the page's 1.40 mm.
        expected=_dussan_mm,
        measured=lambda: engine.figures(replace(_PAGE, surface="teflon")).critical_mm,
        tolerance=0.12,
        sources=(_DUSSAN, _TABLE),
        setting=asdict(replace(_PAGE, surface="teflon")),
    ),
    Case(
        key="friction",
        unit="mN/m",
        # 8.0 ± 1, the friction of running drops extrapolated to U = 0 (not a drop at rest); the page, with k = 24/π³ instead of the 0.59 found there, 10.5.
        expected=lambda: 8.0,
        measured=lambda: engine.figures(_LI).hold_un / engine.figures(_LI).width_mm,
        tolerance=0.35,
        sources=(_TABLE, _FACTOR),
        setting=asdict(_LI),
    ),
    Case(
        key="width",
        unit="mm",
        # The cap of a ball of 2 mm at the mean of 36.1° and 11.6°: 4.63 mm.
        expected=lambda: 1000 * _cap_width_m(_ball_m3(2e-3), 23.85),
        measured=lambda: engine.figures(_PAGE).width_mm,
        tolerance=1e-9,
        sources=(_CAP, _GLASS),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="tilt",
        unit="°",
        # sin α = 10.5/79.1: 7.6°.
        expected=lambda: math.degrees(math.asin(_li_hold_n_m() / _li_weight_n_m())),
        measured=lambda: engine.figures(_LI).least_tilt_deg or math.nan,
        tolerance=1e-9,
        sources=(_FACTOR, _TABLE),
        derived=True,
        setting=asdict(_LI),
    ),
    Case(
        key="steady",
        unit="m/s",
        # (13.7 − 10.5) mN/m / (63 · 0.92 mPa·s) = 0.056 m/s.
        expected=lambda: (_li_weight_n_m() * math.sin(_rad(10.0)) - _li_hold_n_m()) / (63 * 0.92e-3),
        measured=lambda: engine.figures(_LI).steady_m_s,
        tolerance=1e-9,
        sources=(_FRICTION, _FACTOR),
        derived=True,
        setting=asdict(_LI),
    ),
    Case(
        key="sweep",
        unit="mm",
        # √(5.79² + 49.8) mm = 9.13 mm.
        expected=_grown_mm,
        measured=lambda: engine.figures(_RUN).end_width_mm,
        tolerance=1e-9,
        sources=(_SWEEP, _CAP),
        derived=True,
        setting=asdict(_RUN),
    ),
)
