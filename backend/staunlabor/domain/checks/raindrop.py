"""How fast rain falls, checked: a cloud droplet's end speed against Stokes's
law; drops of 0.5, 2 and 5.8 mm against the speeds Gunn and Kinzer measured in
1949; the way a 2 mm drop needs to 95 % of its end speed against van Boxel's own
run of the model; and the speed from two kilometres up without any air.

The task's references were written from memory. Gunn and Kinzer's paper and
Marshall and Palmer's, both at the American Meteorological Society's journals,
answered 403 and were not got round: the measured table is read from A. N.
Dingle's report of 1970, which prints it number by number (tables 7a and 7b).
The model is van Boxel's, read from the Internet Archive's copy of his
paper. His last correction is fitted to the same measurements, so the cases at
2 and 5.8 mm show how well the fit holds, not that the model foretells them;
he says himself that near 2 mm it lies about 4 % too high, and that is the
tolerance here. Marshall and Palmer's sizes in a shower are not on the page.

The page draws the browser port (``simulate/raindrop.ts``), held to this
engine by ``engine-cases.json``. The expected values are the sources' formulas
worked by hand, or their printed numbers, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import raindrop_fall as engine

_URL_BOXEL = (
    "https://web.archive.org/web/20130731002444/http://staff.science.uva.nl/~jboxel/Publications/PDFs/Gent_98.pdf"
)
_BOXEL = (
    "J. H. van Boxel, “Numerical model for the fall speed of raindrops in a rainfall simulator”, Workshop on Wind "
    "and Water Erosion, Ghent 1997, pp. 77–85"
)
_URL_DINGLE = "https://digital.library.unt.edu/ark:/67531/metadc866998/"
_DINGLE = "A. N. Dingle, Rain Scavenging Studies, Progress Report No. 7, COO-1407-38 (University of Michigan, 1970)"

_STOKES = Source(
    cite=f"{_BOXEL}, §2, eq. (1)",
    url=_URL_BOXEL,
    quote="Small cloud droplets (< 0.05 mm) are spherical and the flow around the drops can be considered to be "
    "laminar. For these droplets the terminal velocity of fall can be found by equating the force of gravity "
    "(Fg = g ρw π d³/6) to friction (Fd = 3 π d μ V) yielding Stokes law: Vt = ρw g d² / (18 μ) … μ the dynamic "
    "viscosity of air (μ = 18·10⁻⁶ Pa s at 20 °C).",
)
_FOUR_PERCENT = Source(
    cite=f"{_BOXEL}, §4",
    url=_URL_BOXEL,
    quote="The model fits the measured terminal velocities over a wide range of diameters. For drops smaller than "
    "1 mm the fit is very good. The largest discrepancies between the model and the measurements are found near "
    "diameters of 2 mm, where the model overestimates the measured terminal velocity by about 4%. For larger "
    "diameters the error becomes less.",
)
_FIT = Source(
    cite=f"{_BOXEL}, §2, eq. (3)",
    url=_URL_BOXEL,
    quote="In order to incorporate the effect of deformation on the friction a second correction factor was introduced "
    "which is a function of the Weber number: Cd = 1 + a (We + b)^c − a b^c with We = ρa V² d / σ … Fitting the model "
    "results to the fall velocities measured by Gunn & Kinzer (1949) yielded a=0.013, b=2.28 and c=2.12.",
)
_RUN_UP = Source(
    cite=f"{_BOXEL}, §4",
    url=_URL_BOXEL,
    quote="A 1.0 mm drop needs about 2.2 m in order to accelerate to 95% of its terminal velocity. … A 2.0 mm drop will "
    "attain 95% of its terminal velocity after falling about 5.6 m.",
)
_TABLE_A = Source(
    cite=f"{_DINGLE}, table 7a, p. 58",
    url=_URL_DINGLE,
    quote="Comparison of terminal velocity data computed from third degree regression formulae … against the data of "
    "Gunn and Kinzer (1949). [Drop dia. (mm), (Gunn-Kinzer) Terminal velocity (cm sec⁻¹):] 0.5, 206",
)
_TABLE_B = Source(
    cite=f"{_DINGLE}, table 7b, p. 59",
    url=_URL_DINGLE,
    quote="Comparison of terminal velocity data computed from third degree regression formulae … against the data of "
    "Gunn and Kinzer (1949). [Drop Dia. (mm), (Gunn-Kinzer) Terminal Velocity (cm sec⁻¹):] 2.0, 649 … 5.8, 917",
)
_ROOM = Source(
    cite=f"{_DINGLE}, §B.1, p. 48",
    url=_URL_DINGLE,
    quote="However, Gunn and Kinzer's data so far have [been] regarded as the most complete and are used almost "
    "universally by meteorologists today.",
)
_BARE = Source(
    cite="Wikipedia, “Equations for a falling body”, §Overview and §Equations",
    url="https://en.wikipedia.org/wiki/Equations_for_a_falling_body",
    quote="In all cases, the body is assumed to start from rest, and air resistance is neglected. … Instantaneous "
    "velocity v_i of a falling object that has travelled distance d: v_i = √(2gd)",
)


def _end_cm_s(d_mm: float) -> float:
    return 100 * engine.end_ms(d_mm / 1000)


def _setting(diameter_mm: float, height_m: float = 2000.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the drop, and how high it starts."""
    return {"diameter_m": diameter_mm / 1000, "height_m": height_m}


CASES: tuple[Case, ...] = (
    Case(
        key="droplet",
        unit="cm/s",
        # 1000 · 9.81 · (20·10⁻⁶)² / (18 · 18·10⁻⁶) = 0.01211 m/s.
        expected=lambda: 100 * 1000 * 9.81 * 20e-6**2 / (18 * 18e-6),
        measured=lambda: _end_cm_s(0.02),
        # The page's drag is Stokes's times 1 + 0.16·Re^(2/3), 1 % more at Re = 0.016.
        tolerance=0.02,
        sources=(_STOKES,),
        setting=_setting(0.02),
    ),
    Case(
        key="drizzle",
        unit="cm/s",
        expected=lambda: 206.0,
        measured=lambda: _end_cm_s(0.5),
        # A measurement printed to a whole cm/s, half a per cent; the source calls the fit under 1 mm very good.
        tolerance=0.02,
        sources=(_TABLE_A, _ROOM, _FOUR_PERCENT),
        setting=_setting(0.5),
    ),
    Case(
        key="two_mm",
        unit="cm/s",
        expected=lambda: 649.0,
        measured=lambda: _end_cm_s(2.0),
        # The model's largest miss above half a millimetre, "about 4%" as its author says.
        tolerance=0.04,
        sources=(_TABLE_B, _FOUR_PERCENT, _FIT),
        setting=_setting(2.0),
    ),
    Case(
        key="largest",
        unit="cm/s",
        expected=lambda: 917.0,
        measured=lambda: _end_cm_s(5.8),
        # Less than near 2 mm, says the source.
        tolerance=0.02,
        sources=(_TABLE_B, _FIT),
        setting=_setting(5.8),
    ),
    Case(
        key="run_up",
        unit="m",
        expected=lambda: 5.6,
        measured=lambda: engine.figures(engine.Drop(diameter_m=0.002, height_m=10.0)).nearly_m,
        # "About 5.6 m", read off a run whose air density is not stated: the last digit is 1 %.
        tolerance=0.02,
        sources=(_RUN_UP,),
        setting=_setting(2.0, 10.0),
    ),
    Case(
        key="no_air",
        unit="m/s",
        # √(2 · 9.81 · 2000) = 198.1 m/s, 713 km/h.
        expected=lambda: math.sqrt(2 * 9.81 * 2000),
        measured=lambda: engine.figures(engine.Drop()).bare_ms,
        # The same root by another hand.
        tolerance=1e-12,
        sources=(_BARE,),
        setting=_setting(2.0),
    ),
)
