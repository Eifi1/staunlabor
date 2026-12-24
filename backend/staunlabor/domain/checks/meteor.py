"""A shooting star, checked: the crumb's end against the height formula of the
published dimensionless theory; the mass a slowed-down stone keeps against that
theory's mass law; the share left at the greatest light and that light itself
against the unbraked crumb worked by hand (derived); the energy a crumb carries
against as much TNT (derived); and the height of a one-gram crumb's greatest
light against where meteors are seen.

The task's references were written from memory. "Meteoroid" and "Atmospheric
entry" (Wikipedia) state none of the formulas; Campbell-Brown and Koschny (2004)
and Peña-Asensio and Gritsevich (arXiv, 2025) do. What the task called the whole
truth, air pressed together ahead, holds only for big bodies: a millimetre's
crumb is struck by single molecules (Campbell-Brown and Koschny, §2.1).

The expected values are the sources' formulas worked by hand here, never the
engine's integral; what is measured is the engine's :func:`figures`, the
numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import meteor_entry as engine

_URL_PAG = "https://arxiv.org/abs/2504.10715"
_CITE_PAG = "E. Peña-Asensio, M. Gritsevich, “Inferring Fireball Velocity Profiles and Characteristic Parameters of "
_CITE_PAG += "Meteoroids from Incomplete Datasets”, arXiv:2504.10715"
_URL_CBK = "https://doi.org/10.1051/0004-6361:20041001-1"
_CITE_CBK = "M. D. Campbell-Brown, D. Koschny, “Model of the ablation of faint meteors”, A&A 418 (2004) 751"

_END = Source(
    cite=f"{_CITE_PAG}, §3.3, eq. 24",
    url=_URL_PAG,
    quote="By neglecting deceleration, the terminal height can be calculated using Eq. 24, derived as an approximation "
    "to the analytical solution valid for β ≫ 1 … hI = h0 · ln(2αβ)",
)
_MASS = Source(
    cite=f"{_CITE_PAG}, §2.1, eqs. 6 and 11",
    url=_URL_PAG,
    quote="m(β, µ, v) = e^(−β (1−v²)/(1−µ)) … β = ½ σ V²_beg (1 − µ)",
)
_ALPHA = Source(
    cite=f"{_CITE_PAG}, §2.1, eq. 8, and Appendix A",
    url=_URL_PAG,
    quote="α = c_d ρ_sl h0 S_beg / (2 M_beg sin γ) … Scale height of the homogeneous atmosphere (h0 = 7.16 km) … "
    "Atmospheric density at sea level (ρsl = 1.29 kg m−3)",
)
_TYPES = Source(
    cite=f"{_CITE_PAG}, Table 1 (after Ceplecha et al. 1998)",
    url=_URL_PAG,
    quote="Type σ [s2 km−2] ρm [kg m−3] I 0.014 3700 … II 0.042 2000 … IIIA 0.1 750",
)
_LOSS = Source(
    cite=f"{_CITE_CBK}, §2.5, eq. 3",
    url=_URL_CBK,
    quote="Classical meteor ablation theory assumes that the mass loss is proportional to the kinetic energy imparted "
    "to the meteoroid. … dm/dt = −(AΛ/2L)(m/ρm)^(2/3) ρa v³",
)
_LIGHT = Source(
    cite=f"{_CITE_CBK}, abstract and §2.6, eq. 10",
    url=_URL_CBK,
    quote="A model of meteor ablation in the atmosphere has been developed for meteoroids in the mass range 10−12 kg to "
    "4 × 10−5 kg (size range 10 µm to 2 mm). … In this model we use the classical assumption that the luminous intensity is proportional to the kinetic "
    "energy lost by the meteoroid: for small particles this is effectively proportional to the mass loss rate, since "
    "the velocity is nearly constant. … I = τ (dm/dt) v²/2 … We have adopted a constant value of 2 × 10−3 for τ.",
)
_TNT = Source(
    cite="Wikipedia, “TNT equivalent”, introduction",
    url="https://en.wikipedia.org/wiki/TNT_equivalent",
    quote="In other words, for each gram of TNT exploded, 4.184 kilojoules (or 1 kcal) of energy are released.",
)
_PERSEIDS = Source(
    cite="Wikipedia, “Perseids”, the table of the shower's properties",
    url="https://en.wikipedia.org/wiki/Perseids",
    quote="Date of peak August 13 … Velocity 58.8 km/s",
)
_WHERE = Source(
    cite="Wikipedia, “Meteor”, introduction",
    url="https://en.wikipedia.org/wiki/Meteor",
    quote="Meteors typically occur in the mesosphere at altitudes from 76–100 kilometres (47–62 miles).",
)

#: The sources' numbers: the air at the ground and its scale height, the comet's crumb and the stone, τ.
_AIR, _SCALE, _SHARE = 1.29, 7160.0, 2e-3
_COMET, _COMET_LOSS = 750.0, 0.1e-6
_STONE_LOSS = 0.014e-6
_SINE = math.sin(math.radians(45))
#: The page's crumb, 5 mm at 59 km/s; the stone, 1 m at 15 km/s; one gram of comet, 13.66 mm, at 40 km/s.
_CRUMB = engine.Meteoroid()
_STONE = engine.Meteoroid(kind="stone", diameter_mm=1000.0, speed_km_s=15.0)
_GRAM_MM = 13.66
_GRAM = engine.Meteoroid(diameter_mm=_GRAM_MM, speed_km_s=40.0)


def _end_m() -> float:
    """``h0·ln(2αβ)`` for the page's crumb, with ``c_d`` = 2 and ``S/M = 3/(2·ρ_m·d)``."""
    alpha = 2 * _AIR * _SCALE / (2 * _SINE) * 3 / (2 * _COMET * 0.005)
    beta = _COMET_LOSS * 59_000**2 / 6
    return _SCALE * math.log(2 * alpha * beta)


def _light_w() -> float:
    """``τ·(dm/dt)·V²/2`` at the greatest light of the unbraked crumb, ``dm/dt = (4/9)·M·V·sin γ/h0``."""
    mass = _COMET * math.pi * 0.005**3 / 6
    return _SHARE * 4 / 9 * mass * 59_000 * _SINE / _SCALE * 59_000**2 / 2


def _setting(kind: str, diameter_mm: float, speed_km_s: float) -> dict[str, float | str]:
    return {"kind": kind, "diameter_mm": diameter_mm, "speed_km_s": speed_km_s, "angle_deg": 45.0}


CASES: tuple[Case, ...] = (
    Case(
        key="end",
        unit="m",
        # 7160 · ln(2 · 5225 · 58.02) → 95.3 km.
        expected=_end_m,
        measured=lambda: engine.figures(_CRUMB).end_m,
        # The page stops at a tenth of the diameter and lets the air brake: 0.7 km higher.
        tolerance=0.01,
        sources=(_END, _ALPHA, _TYPES),
        setting=_setting("comet", 5.0, 59.0),
    ),
    Case(
        key="kept",
        unit="",
        # e^(−0.014 · (15² − 3²)/2) = e^(−1.512) = 0.2205: 427 kg of 1937.
        expected=lambda: math.exp(-_STONE_LOSS * (15_000**2 - 3_000**2) / 2),
        measured=lambda: engine.figures(_STONE).end_mass_left,
        # The same exponential by another hand.
        tolerance=1e-9,
        sources=(_MASS, _TYPES),
        setting=_setting("stone", 1000.0, 15.0),
    ),
    Case(
        key="brightest",
        unit="",
        # Unbraked the diameter shrinks evenly with the air's density; s²·(1 − s) is greatest at s = 2/3.
        expected=lambda: 8 / 27,
        measured=lambda: engine.figures(_CRUMB).peak_mass_left,
        # The braking, from 59 to 57.8 km/s, moves the greatest light up by a little: 1.9 %.
        tolerance=0.03,
        sources=(_LOSS, _LIGHT),
        derived=True,
        setting=_setting("comet", 5.0, 59.0),
    ),
    Case(
        key="light",
        unit="W",
        # 0.002 · (4/9) · 4.909e-5 kg · 59000 · 0.7071/7160 · 59000²/2 = 443 W.
        expected=_light_w,
        measured=lambda: engine.figures(_CRUMB).peak_w,
        # The braking again: 1.5 % less.
        tolerance=0.03,
        sources=(_LOSS, _LIGHT),
        derived=True,
        setting=_setting("comet", 5.0, 59.0),
    ),
    Case(
        key="tnt",
        unit="",
        # 59000²/2 = 1.74e9 J a kilogram, over 4.184e6: 416.
        expected=lambda: 59_000**2 / 2 / 4.184e6,
        measured=lambda: engine.figures(_CRUMB).tnt,
        # The same quotient by another hand.
        tolerance=1e-9,
        sources=(_TNT, _PERSEIDS),
        derived=True,
        setting=_setting("comet", 5.0, 59.0),
    ),
    Case(
        key="height",
        unit="m",
        # The middle of the source's 76 to 100 km.
        expected=lambda: 88_000.0,
        measured=lambda: engine.figures(_GRAM).peak_m,
        # Its half width, 12 km.
        tolerance=12 / 88,
        sources=(_WHERE, _TYPES),
        setting=_setting("comet", _GRAM_MM, 40.0),
    ),
)
