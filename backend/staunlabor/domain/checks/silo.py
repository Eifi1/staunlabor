"""The silo of wheat, checked: H. A. Janssen's weighings of 1895 (what pressed on the floor of a cell 40 cm square
half-way through his run 4, and of one 60 cm square, reckoned with run 4's constant), his two worked examples (the
floor of a cell 4 m square under 10 m of wheat, the wall of one 3 m square under 12 m), water's pressure under 25 m,
and the steel wall that the hanging wheat just buckles (derived).

Janssen's cells are square, the page's silo is round. Both have a rim of ``4/s`` or ``4/D`` for each square metre of
floor, so pressures and shares are the same for ``D = s``; the tonnes are not, and no case compares them. His ``K`` is
friction times side pressure; the page has the two apart, and a case sets them so that their product is his ``K``.
His constant for run 4 was taken from that run's last weighing, so ``midway`` is a test of the curve's shape and only
``bigger`` one of a silo he had not fitted.

There is no route: the page draws the browser port (``simulate/silo.ts``), held to this engine by ``simulate/cases``;
what is measured here is the engine's :func:`figures`, and for run 4 its :func:`box_floor_kg`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import grain_silo as engine

_URL = "https://arxiv.org/abs/cond-mat/0511618"
_CITE = (
    "H. A. Janssen, “Versuche über Getreidedruck in Silozellen” (1895), translated by M. Sperl, "
    "arXiv:cond-mat/0511618 (2005; Granular Matter 8, 59)"
)
_URL_SHELL = "https://arxiv.org/abs/1207.0861"
_CITE_SHELL = "G. Gutiérrez and others, “Silo collapse under granular discharge”, arXiv:1207.0861 (2014)"

_RUN_4 = Source(
    cite=f"{_CITE}, table 2",
    url=_URL,
    quote="run 4, cell 3, area 40 · 40 cm, content: wheat, spec. weight γ = 0.8; bottom pressure kg / corn content "
    "kg: 30 / 40.0, 35 / 52.5, 40 / 66.0, 45 / 85.0, 50 / 106.8, 55 / 138.2, 58 / 165.0, 60 / 192.0, 63 / 384.0",
)
_RUN_6 = Source(
    cite=f"{_CITE}, table 2",
    url=_URL,
    quote="run 6, cell 4, area 60 · 60 cm, content: wheat, spec. weight γ = 0.8; bottom pressure kg / corn content "
    "kg: 100 / 140, 150 / 290, 170 / 430, 180 / 500, 185 / 540, 190 / 890",
)
_CONSTANT = Source(
    cite=f"{_CITE}, after eq. (3)",
    url=_URL,
    quote="In run 4 the largest total bottom pressure was found at 63 kg or 3.94 kp per 1 qdm. … K = 0.8/3.94 = 0.203.",
)
_FRICTION = Source(
    cite=f"{_CITE}, tables 3 and 4",
    url=_URL,
    quote="The maximum value for f resulted from run 8 and was 0.346, the minimum value from runs 10 and 12 was 0.302.",
)
_LAW = Source(
    cite=f"{_CITE}, eqs. (2) and (2a)",
    url=_URL,
    quote="p = sγ/(4K) · (1 − e^(−4K·x/s)) … For simplification I set K = 0.2; γ = 0.8. Then Eqs. (2) and (3) assume "
    "the following form: p = s(1 − e^(−0.8·x/s))",
)
_TABLE_5 = Source(
    cite=f"{_CITE}, table 5",
    url=_URL,
    quote="Example 1. Calculation of the bottom pressure for a cell of 4 × 4 m base: s = 4. … filling x/m 10, x/s 2.5, "
    "Z 0.86, p 3.44, P 55.0",
)
_SIDEWAYS = Source(
    cite=f"{_CITE}, eq. (4a)",
    url=_URL,
    quote="For the calculation of the wall thickness the ansatz of uniform loading can be made with sufficient accuracy "
    "ps = 0.75p = s · 0.75 (1 − e^(−0.8·x/s)).",
)
_TABLE_6 = Source(
    cite=f"{_CITE}, table 6",
    url=_URL,
    quote="Example 2. Calculation of the side pressure of a silo cell of 3 × 3 m base: s = 3. w after Fig. 14, "
    "ps = sw, filling x[m] 12.0, x/s 4.00, w 0.720, ps [t/m2] 2.16",
)
_WATER = Source(
    cite="Wikipedia, “Pressure”, §Liquid pressure",
    url="https://en.wikipedia.org/wiki/Pressure",
    quote="The pressure in a liquid of uniform density is represented by the following formula: p = ρgh, where: p is "
    "liquid pressure, ρ is density of the liquid, g is the acceleration due to gravity, h is depth within the liquid.",
)
_SHEAR = Source(
    cite=f"{_CITE_SHELL}, eq. (2)",
    url=_URL_SHELL,
    quote="Experiments have shown that the shear stress distribution σrz(z) at the wall of a cylindrical column, is given "
    "by the so-called Janssen's stress profile with a good accuracy either in the static or in the dynamic case: "
    "σrz(z) = Kµw ρg g λ (1 − e^(−z/λ))",
)
_SHELL = Source(
    cite=f"{_CITE_SHELL}, eq. (1)",
    url=_URL_SHELL,
    quote="A perfect elastic thin cylindrical shell of radius R and thickness t buckles under uniform axial compression "
    "when the applied stress exceeds the critical limit: σc = Et/(√(3(1 − ν²))R), where E and ν are the Young modulus "
    "and the Poisson ratio of the cylinder's isotropic elastic material.",
)
_STEEL = Source(
    cite="Wikipedia, “Young's modulus”, §Approximate values",
    url="https://en.wikipedia.org/wiki/Young%27s_modulus",
    quote="Steel, A36: 200 GPa",
)

#: Janssen's friction in run 4 and the side share that makes their product his constant 0.203.
_F, _K = 0.302, 0.203 / 0.302
#: His rounded K = 0.2 as friction times side share, for the floor and, with his 0.75, for the wall.
_K_ROUND = 0.2 / 0.3
_F_ROUND = 0.2 / 0.75


def _share(silo: engine.Silo) -> float:
    return 100 * engine.figures(silo).floor_share


def _t_m2(pressure_pa: float) -> float:
    """Janssen's unit: the weight of so many tonnes on a square metre."""
    return pressure_pa / 9.80665 / 1000


def _setting(silo: engine.Silo) -> dict[str, float | str]:
    return {
        "diameter_m": silo.diameter_m,
        "height_m": silo.height_m,
        "friction": silo.friction,
        "side": silo.side,
    }


#: 106.8 kg in a cell 0.4 m square, 890 kg in one 0.6 m square, at 800 kg/m³.
_MIDWAY = engine.Silo(0.4, 106.8 / (800 * 0.4**2), _F, _K)
_BIGGER = engine.Silo(0.6, 890 / (800 * 0.6**2), _F, _K)
_FOUR = engine.Silo(4.0, 10.0, 0.3, _K_ROUND)
_THREE = engine.Silo(3.0, 12.0, _F_ROUND, 0.75)
_PAGE = engine.Silo()


def _hanging_n_m() -> float:
    """The wall's shear added up over 20,000 thin rings of the page's silo, newtons on a metre of rim."""
    reach = 4.0 / (4 * 0.3 * 0.67)
    rings = 20_000
    step = 25.0 / rings
    most = 0.67 * 0.3 * 800 * 9.80665 * reach
    return sum(most * (1 - math.exp(-(k + 0.5) * step / reach)) * step for k in range(rings))


def _buckled_mm() -> float:
    """The thickness at which that load, over the wall's section, is the shell's critical stress."""
    return 1000 * math.sqrt(_hanging_n_m() * math.sqrt(3 * (1 - 0.3**2)) * 2.0 / 200e9)


CASES: tuple[Case, ...] = (
    Case(
        key="midway",
        unit="%",
        # 50 of 106.8 kg on the floor, 46.8 %; the model has 48.2 %.
        expected=lambda: 100 * 50 / 106.8,
        # His formula in his own words, by the corn poured in: the page draws it through all of run 4's weighings. The round
        # silo that "Set it up" builds has the same share on its floor.
        measured=lambda: 100 * engine.box_floor_kg(106.8) / 106.8,
        # Janssen's balance, his screws and one constant for the whole run.
        tolerance=0.05,
        sources=(_RUN_4, _CONSTANT, _FRICTION),
        setting=_setting(_MIDWAY),
    ),
    Case(
        key="bigger",
        unit="%",
        # 190 of 890 kg, 21.3 %; the model has 23.5 % with the smaller cell's constant.
        expected=lambda: 100 * 190 / 890,
        measured=lambda: _share(_BIGGER),
        # Janssen's own constants for his runs lie between 0.203 and 0.235.
        tolerance=0.12,
        sources=(_RUN_6, _CONSTANT),
        setting=_setting(_BIGGER),
    ),
    Case(
        key="four",
        unit="t/m²",
        # Read off his curve: 3.44; the formula has 4·(1 − e^−2) = 3.459.
        expected=lambda: 3.44,
        measured=lambda: _t_m2(engine.figures(_FOUR).floor_pa),
        # He read Z off a drawn curve, to two places.
        tolerance=0.01,
        sources=(_TABLE_5, _LAW),
        setting=_setting(_FOUR),
    ),
    Case(
        key="three",
        unit="t/m²",
        expected=lambda: 2.16,
        measured=lambda: _t_m2(engine.figures(_THREE).side_pa),
        # Read off a drawn curve too; the formula has 2.158.
        tolerance=0.01,
        sources=(_TABLE_6, _SIDEWAYS),
        setting=_setting(_THREE),
    ),
    Case(
        key="water",
        unit="kPa",
        # 1000 · 9.80665 · 25 Pa = 245.2 kPa.
        expected=lambda: 1000 * 9.80665 * 25 / 1000,
        measured=lambda: engine.figures(_PAGE).water_pa / 1000,
        tolerance=1e-9,
        sources=(_WATER,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="buckles",
        unit="mm",
        # 157 kN on a metre of rim: 1.61 mm.
        expected=_buckled_mm,
        measured=lambda: engine.figures(_PAGE).buckle_mm,
        # 20,000 rings against the closed form.
        tolerance=1e-6,
        sources=(_SHELL, _SHEAR, _STEEL),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
