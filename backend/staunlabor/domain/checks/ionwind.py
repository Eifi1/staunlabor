"""The wind without a fan, checked: the current and the wind of the page's blower, against the formulas of the paper the
model is taken from; the push of a metre of wire, against a value measured by Moreau and others and read off that paper's
figure; and, derived, the share of the power that ends in the wind, the push for a kilowatt, and what one ion hands on in air
against what it would arrive with in a vacuum.

The task's references were written from memory. Wikipedia's "Ion wind" has no formula and no speed; "Ion-propelled aircraft"
has the push and the mobility. **Not read:** Xu and others in Nature 2018 (the publisher answered 503), so the aeroplane's
numbers are MIT's own news; Robinson's report of 1960 (dtic.mil: 403); Moreau 2013 and Masuyama and Barrett 2013, which are
quoted as Vaddi and others plot them. The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ionic_wind as engine

_VADDI = (
    "R. S. Vaddi, Y. Guan, A. Mamishev, I. Novosselov, “Analytical Model for Electrohydrodynamic Thrust”, "
    "arXiv:2002.11662v1 (2020)"
)
_URL_VADDI = "https://arxiv.org/abs/2002.11662v1"
_URL_CRAFT = "https://en.wikipedia.org/wiki/Ion-propelled_aircraft"

_CURRENT = Source(
    cite=f"{_VADDI}, eq. 2.16",
    url=_URL_VADDI,
    quote="The ion current flux between the anode and cathode is J = μb ρe E = 9 μb ε (φ − φo)² / (8x³) … has a similar "
    "form to Mott-Gurney law … which describes the space charge saturation limit … In corona discharge, the charged species "
    "are produced only after the onset potential is reached",
)
_ONSET = Source(
    cite=f"{_VADDI}, §3",
    url=_URL_VADDI,
    quote="The emitter is a 100-micron diameter tungsten wire … For each distance (d), the voltage is increased from 7 kV (when the thrust force is measurable) to ~ 29 kV (or "
    "until a sparkover occurs).",
)
_FAST = Source(
    cite=f"{_VADDI}, eq. 2.26",
    url=_URL_VADDI,
    quote="The mean velocity of electric wind can be determined from the eq (2.23) v = √(2Id / (μb ρ A))",
)
_MEASURED = Source(
    cite=f"{_VADDI}, fig. 4 (E. Moreau and others, J. Phys. D 46, 475204, 2013; 57.5 mN/m at 20 kV read off the figure here)",
    url=_URL_VADDI,
    quote="Comparison of the analytical model and existing thrust data from the literature. The model with drag losses "
    "accurately predicts the thrust data for two different cases: 20 mm separation from Masuyama [37] and 30 mm "
    "separation from Moreau [36]",
)
_WIDTH = Source(
    cite=f"{_VADDI}, §4a and §4b",
    url=_URL_VADDI,
    quote="The best fit for the current work is obtained when Lc = 10 + β(d − 10) when β = 1. This relationship is likely "
    "to change for other electrode configurations. … The fitting parameter Lc = 17 mm gives the best fit for all three "
    "studies. For the tested conditions, the model predicts the data within 10% overpredicting the thrust at higher "
    "voltages.",
)
_PUSH = Source(
    cite="Wikipedia, “Ion-propelled aircraft”, §Electrohydrodynamics",
    url=_URL_CRAFT,
    quote="A generalized one-dimensional treatment gives the equation: F = Id/k where F is the resulting force. I is the "
    "electric current. d is the air gap. k is the ion mobility of the working fluid … A typical value for air at surface "
    "pressure and temperature is 1.5×10⁻⁴ m²⋅V⁻¹⋅s⁻¹",
)
_GAP = Source(
    cite="Wikipedia, “Ion-propelled aircraft”, §Air gap",
    url=_URL_CRAFT,
    quote="The width of the air gap is typically 1 mm / kV.",
)
_COLLIDE = Source(
    cite="Wikipedia, “Ion-propelled aircraft”, §Mechanism",
    url=_URL_CRAFT,
    quote="collide frequently with neutral air molecules. It is these collisions that impart momentum to the neutral air "
    "molecules",
)
_NEWS_2013 = Source(
    cite="MIT News, 3 April 2013, on K. Masuyama and S. Barrett's measurements",
    url="https://news.mit.edu/2013/ionic-thrusters-0403",
    quote="In their experiments, they found that ionic wind produces 110 newtons of thrust per kilowatt, compared with a "
    "jet engine’s 2 newtons per kilowatt.",
)
_PLANE = Source(
    cite="MIT News, 21 November 2018, “MIT engineers fly first-ever plane with no moving parts”",
    url="https://news.mit.edu/2018/first-ionic-wind-plane-no-moving-parts-1121",
    quote="The aircraft, which weighs about 5 pounds and has a 5-meter wingspan … the batteries supply electricity at "
    "40,000 volts … The team flew the plane a distance of 60 meters (the maximum distance within the gym) and found the "
    "plane produced enough ionic thrust to sustain flight the entire time.",
)
_DISC = Source(
    cite="Wikipedia, “Momentum theory”",
    url="https://en.wikipedia.org/wiki/Momentum_theory",
    quote="For a stationary open rotor with no outer duct, such as a helicopter in hover, the power required to produce a "
    "given thrust is: P = √(T³/(2ρA))",
)
_PERCENT = Source(
    cite="O. Praud, quoted in Physics World, 21 November 2018",
    url="https://physicsworld.com/a/combustion-free-propeller-free-aeroplane-takes-flight/",
    quote="However its poor electric-to-kinetic energy conversion efficiency (only a few per cent) remained a strong "
    "limitation for practical application.",
)
_AIR = Source(
    cite="Wikipedia, “Density of air”",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="At 20 °C and 101.325 kPa, dry air has a density of 1.2041 kg/m³.",
)
_DRIFT = Source(
    cite="Wikipedia, “Electrical mobility”, §Theory",
    url="https://en.wikipedia.org/wiki/Electrical_mobility",
    quote="When a charged particle in a gas or liquid is acted upon by a uniform electric field, it will be accelerated "
    "until it reaches a constant drift velocity according to the formula v_d = μE",
)

#: The sources' numbers, written out again by hand, in SI units.
_MU = 1.5e-4
_EPS = 8.8541878188e-12
_RHO = 1.204
_E = 1.602176634e-19
_N2 = 28.0134 * 1.66053906892e-27
#: The page's blower: 20 kV over 30 mm, an onset of 7 kV, a face of 100 cm².
_V, _D, _ON, _A = 20e3, 0.03, 7e3, 0.01
#: Moreau's 57.5 mN for a metre of wire at 20 kV over 30 mm, read off the figure.
_MOREAU_MN = 57.5


def _amperes(face_m2: float) -> float:
    """The paper's current flux at the page's voltage and gap, times the face."""
    return 9 * _MU * _EPS * (_V - _ON) ** 2 / (8 * _D**3) * face_m2


def _shown(**values: float) -> engine.WindFigures:
    return engine.figures(engine.Blower(**values))


def _setting(**values: float) -> dict[str, float | str]:
    return {"voltage_kv": 20.0, "gap_mm": 30.0, "onset_kv": 7.0, "area_cm2": 100.0, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="current",
        unit="µA",
        # 9 · 1.5e-4 · 8.854e-12 · 13000² / (8 · 0.03³) = 9.352e-3 A/m², on 0.01 m²: 93.5 µA.
        expected=lambda: _amperes(_A) * 1e6,
        measured=lambda: _shown().current_ua,
        tolerance=1e-9,
        sources=(_CURRENT, _ONSET, _PUSH),
        setting=_setting(),
    ),
    Case(
        key="wind",
        unit="m/s",
        # √(2 · 93.52e-6 · 0.03 / (1.5e-4 · 1.204 · 0.01)) = 1.763 m/s.
        expected=lambda: math.sqrt(2 * _amperes(_A) * _D / (_MU * _RHO * _A)),
        measured=lambda: _shown().wind_m_s,
        tolerance=1e-9,
        sources=(_FAST, _AIR),
        setting=_setting(),
    ),
    Case(
        key="wire",
        unit="mN",
        # A metre of wire and a strip as wide as the gap, 0.03 m²: 56.1 mN here, 57.5 mN measured. The strip is carried over
        # from the authors' own measurements; for Moreau's they fitted 17 mm and counted the drag.
        expected=lambda: _MOREAU_MN,
        measured=lambda: _shown(area_cm2=300.0).force_mn,
        # This page's own choice: one point read off a figure, and a width carried over. Not the paper's 10 %, which it
        # reaches with another width and with drag.
        tolerance=0.1,
        sources=(_MEASURED, _WIDTH),
        setting=_setting(area_cm2=300.0),
    ),
    Case(
        key="share",
        unit="%",
        # √(F³/(2ρA)) over I·V with F = I·d/μ = 18.70 mN: 16.5 mW of 1.870 W, 0.881 %.
        expected=lambda: 100 * math.sqrt((_amperes(_A) * _D / _MU) ** 3 / (2 * _RHO * _A)) / (_amperes(_A) * _V),
        measured=lambda: _shown().wind_pct or 0.0,
        tolerance=1e-9,
        sources=(_DISC, _PERCENT),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="economy",
        unit="N/kW",
        # At 1 mm a kilovolt d/V is 1e-6 m/V: 1e-6/1.5e-4 N/W = 6.67 N/kW.
        expected=lambda: 1e-6 / _MU * 1e3,
        measured=lambda: _shown(gap_mm=20.0).n_per_kw or 0.0,
        tolerance=1e-9,
        sources=(_PUSH, _GAP, _NEWS_2013, _PLANE),
        derived=True,
        setting=_setting(gap_mm=20.0),
    ),
    Case(
        key="ion",
        unit="",
        # (e·d/μ)/√(2·e·m·V) = 3.204e-17/1.727e-20 = 1856.
        expected=lambda: (_E * _D / _MU) / math.sqrt(2 * _E * _N2 * _V),
        measured=lambda: _shown().push_times or 0.0,
        tolerance=1e-9,
        sources=(_DRIFT, _COLLIDE),
        derived=True,
        setting=_setting(),
    ),
)
