"""The heart in a tube, checked: how much the shut-in air gives, against the University of New South Wales' compliance; the skin's own
pitch, against Wikipedia's round membrane; the walls' damping, against Kirchhoff's formula as Rienstra and Hirschberg have it; and
derived, what the bare skin sends through open air, how much louder a quarter wave's tube is at the ear than at the bell, and the
balance of the two springs, skin and air, in a short tube at a low pitch.

Read on 2026-12-25. No case holds the model to a measured stethoscope: the skin's mass, tension and damping are chosen, so an
agreement would say nothing. Nowak and Nowak (2018), who compared bell and disc on a person, stand in the page's text instead.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stethoscope as engine

_COMPLIANCE = Source(
    cite="J. Wolfe, “Acoustic compliance, inertance and impedance”, University of New South Wales, section “Acoustic Compliance”",
    url="https://animations.physics.unsw.edu.au/jw/compliance-inertance-impedance.htm",
    quote="So if we set the acoustic compliance C = V/γP_A … The air in the confined volume acts like a spring. In analogy with "
    "mechanical compliance, a compact enclosed volume is called a compliance",
)
_MEMBRANE = Source(
    cite="Wikipedia, “Vibration of a circular membrane” (the formulas transcribed from the page)",
    url="https://en.wikipedia.org/wiki/Vibration_of_a_circular_membrane",
    quote="the associated angular frequencies ω_mn = λ_mn·c = (α_mn/a)·c = α_mn·c/a … Mode u_01 (1s) with α_01 = 2.40483 … "
    "c = √(N*_rr/(ρh))",
)
_RH = (
    "S. W. Rienstra and A. Hirschberg, “An Introduction to Acoustics”, Eindhoven University of Technology "
    "(the authors' edition of 6 September 2026)"
)
_URL_RH = "https://www.win.tue.nl/~sjoerdr/papers/boek.pdf"
_KIRCHHOFF = Source(
    cite=f"{_RH}, §2.1, pp. 12–13, Eq. (2.13) (the formula transcribed from the page)",
    url=_URL_RH,
    quote="The amplitude of a plane wave travelling along a tube of cross-sectional surface area A and perimeter Lp will decrease "
    "with the distance x along the tube following an exponential factor e^(−αx), where the damping coefficient α is given at "
    "reasonably high frequencies (A/Lp ≫ √(ν/ω) but ω√A/c0 < 1) by [185]: α = (Lp/(2Ac))·√(πfν)·(1 + (γ − 1)/√(ν/a)). (2.13) "
    "… For air γ = CP/CV = 1.4 while ν/a = 0.72.",
)
_AIR = Source(
    cite=f"{_RH}, §2.1, p. 12",
    url=_URL_RH,
    quote="For air ν = 1.5·10⁻⁵ m²/s so that for f = 1kHz we have Re_t = 4·10⁷.",
)
_MONOPOLE = Source(
    cite="F. Soares, V. Debut, “On the radiation from unbaffled pistons and their dipole equivalent”, arXiv:2403.13401, §1.1, eqs. (1) and (3) (the "
    "formulas transcribed from the page)",
    url="https://arxiv.org/abs/2403.13401",
    quote="A monopole source, with harmonically varying source strength q(t) = Re(Qe^(iωt)), generates a pressure field given by [1] "
    "p(r, t) = Q/(4πr)·e^(i(ωt−kr)) … the equivalent monopole strength is given simply by Q = iωρSU … A baffled piston at "
    "low-frequencies, like a monopole source, radiates sound by forcing an unsteady volume outflow from a region that is very "
    "small compared to the wavelength.",
)

#: Air, as in the page's legend: kg/m³ and m/s; the sources' numbers for its heats, viscosity and pressure at sea level.
_RHO, _C = 1.2, 343.2
_GAMMA, _PRANDTL, _NU, _PA = 1.4, 0.72, 1.5e-5, 101_325.0


def _setting(hz: float = 50.0, tension: float = 10.0, length: float = 60.0) -> dict[str, float | str]:
    return {"hz": hz, "tension_n_m": tension, "length_cm": length, "bell_mm": 30.0}


def _page(hz: float = 50.0, tension: float = 10.0, length: float = 60.0) -> engine.StethoscopeFigures:
    return engine.figures(engine.Listening(hz, tension, length))


def _volume(length: float) -> float:
    """The cup, 30 mm wide and 6 mm deep, and the tube of 5 mm, m³."""
    return math.pi * 0.015**2 * 0.006 + math.pi * 0.0025**2 * length


def _gives(tension: float) -> float:
    """What the skin bulges by for one pascal: ``πa⁴/(8T)``, m³/Pa."""
    return math.pi * 0.015**4 / (8 * tension)


def _wall(hz: float, length: float) -> float:
    """``α·L`` with the source's numbers; the perimeter over twice the area is 2 over the bore."""
    alpha = 2 / (0.005 * _C) * math.sqrt(math.pi * hz * _NU) * (1 + (_GAMMA - 1) / math.sqrt(_PRANDTL))
    return alpha * length


def _open() -> float:
    """``ρ·f·U/r`` with ``U = 2πf·C_s`` over the damped spring's ``√((1 − x²)² + x²)``, ``x = f/f₀``."""
    x = 50 / (2.40483 / (2 * math.pi * 0.015) * math.sqrt(10 / 2))
    flow = 2 * math.pi * 50 * _gives(10) / math.hypot(1 - x * x, x)
    return 20 * math.log10(_RHO * 50 * flow / 0.6)


def _along() -> float:
    loss = _wall(143, 0.6)
    turn = 2 * math.pi * 143 * 0.6 / _C + loss
    return -10 * math.log10(math.sinh(loss) ** 2 + math.cos(turn) ** 2)


CASES: tuple[Case, ...] = (
    Case(
        key="spring",
        unit="ml/kPa",
        # 16.02 ml / (1.4 · 101.325 kPa) = 0.1129 ml/kPa; the page's ρc² is 0.4 % under γ·P_A at sea level.
        expected=lambda: _volume(0.6) * 1e6 / (_GAMMA * _PA / 1000),
        measured=lambda: _page().air_ml / (engine.AIR_KG_M3 * engine.SOUND_M_S**2 / 1000),
        tolerance=0.005,
        sources=(_COMPLIANCE,),
        setting=_setting(),
    ),
    Case(
        key="skin",
        unit="Hz",
        # 2.40483/(2π·0.015)·√(10/2) = 25.52 · 2.236 = 57.06.
        expected=lambda: 2.40483 / (2 * math.pi * 0.015) * math.sqrt(10 / 2),
        measured=lambda: _page().skin_hz,
        tolerance=1e-5,
        sources=(_MEMBRANE,),
        setting=_setting(),
    ),
    Case(
        key="wall",
        unit="dB",
        # α·L = 0.0833 a metre · 0.6 m · 8.686 = 0.43.
        expected=lambda: 20 / math.log(10) * _wall(50, 0.6),
        measured=lambda: _page().wall_db,
        tolerance=1e-9,
        sources=(_KIRCHHOFF, _AIR),
        setting=_setting(),
    ),
    Case(
        key="open",
        unit="dB",
        expected=_open,
        measured=lambda: _page().open_db,
        tolerance=1e-6,
        sources=(_MONOPOLE, _MEMBRANE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="quarter",
        unit="dB",
        expected=_along,
        measured=lambda: _page(hz=143.0).along_db,
        tolerance=1e-9,
        sources=(_KIRCHHOFF, _AIR),
        derived=True,
        setting=_setting(hz=143.0),
    ),
    Case(
        key="springs",
        unit="dB",
        # Two springs alone, without mass or damping: at 20 Hz in 10 cm of tube the rest, mostly the narrow wall that
        # swaps heat with the air and so softens it, is worth 3 %.
        expected=lambda: -20 * math.log10(1 + _volume(0.1) / (_RHO * _C**2) / _gives(500)),
        measured=lambda: _page(20.0, 500.0, 10.0).ear_db,
        tolerance=0.04,
        sources=(_COMPLIANCE,),
        derived=True,
        setting=_setting(20.0, 500.0, 10.0),
    ),
)
