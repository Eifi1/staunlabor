"""The ball that does not tumble, checked: Price's "long bomb" without air against the range he prints; the slow
circling of the nose and how far to the side its middle stands against Dzielski and Blackburn's solution; the
least spin from their condition for a steady flight; the drag broadside, worked out from the coefficient Alam's wind
tunnel gave (no source states the force); and, without air, a nose that keeps the direction it was thrown in (derived
from Price's words).

Dzielski and Blackburn also print 131 turns a minute as a rugby ball's least spin. Their own condition with their own
numbers gives 186, the printed one times √2, so that figure is not used. Rae and Streit's paper itself was not read:
the torque's coefficient is quoted through Dzielski and Blackburn.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import spinning_football as engine

_PRICE_CITE = (
    "R. H. Price, W. C. Moss, T. J. Gay, “The paradox of the tight spiral pass in American football: A simple "
    "resolution”, Am. J. Phys. 88, 704 (2020)"
)
_PRICE_URL = "https://par.nsf.gov/servlets/purl/10185146"
_DB_CITE = (
    "J. Dzielski, M. Blackburn, “Aerodynamic-Torque Induced Motions of a Spinning Football and Why the Ball's "
    "Longitudinal Axis Rotates with the Linear Velocity Vector”, Dynamics 2, 27 (2022)"
)
_DB_URL = "https://doi.org/10.3390/dynamics2010002"

_BOMB = Source(
    cite=f"{_PRICE_CITE}, §III",
    url=_PRICE_URL,
    quote="a launch angle θ above the horizontal of 30° (the initial direction of v) and a launch speed v0 of "
    "27.4 ms−1 (61 mph). Because of our neglect of air drag on the ball's CM motion, the ball's flight is parabolic "
    "with a duration T of 2.80 s and a range R down field of 66.4 m (72.7 yards).",
)
_FIXED = Source(
    cite=f"{_PRICE_CITE}, §I",
    url=_PRICE_URL,
    quote="If the ball were thrown with the same initial conditions in the absence of air, its long axis would be "
    "fixed in space due to the conservation of angular momentum.",
)
_VALUES = Source(
    cite=f"{_DB_CITE}, §3",
    url=_DB_URL,
    quote="Rae and Streit [12] suggests using CM = 0.165 sin(2δ) for angles up to 50 deg. The inertia properties of "
    "the football [6] are It = 0.00321 kg m2 and Is = 0.00194 kg m2. … The nominal release velocity considered is "
    "27.4 mps which is slightly over 60 mph, an angle of 30 deg above the horizontal, and a spin rate of 600 rpm. "
    "Using this information yields Mα = 191 and h1 = 38",
)
_SOLUTION = Source(
    cite=f"{_DB_CITE}, eq. (15)",
    url=_DB_URL,
    quote="x(t) = C1 e^(32.01 i t) + C2 e^(5.958 i t) + 0.0617 i",
)
_SIDE = Source(
    cite=f"{_DB_CITE}, §2",
    url=_DB_URL,
    quote="For small angles, s3p is the angle between the vertical plane of the trajectory and the axis of the ball",
)
_CONDITION = Source(
    cite=f"{_DB_CITE}, §2",
    url=_DB_URL,
    quote="The roots will be purely complex if h1² > 4Mα, and any solution of these differential equations will have "
    "finite values; otherwise, one pair of roots will have a positive real part and the solution will be unstable.",
)
_DRAG = Source(
    cite="F. Alam and others, “A study of aerodynamic drag of American footballs”, ICME2011, FL-035, §3",
    url="https://me.buet.ac.bd/public/old/icme/icme2011/Proceedings/PDF/ICME%2011-FL-035.pdf",
    quote="The CD values for the NFL and NCAA balls at zero yaw angles are 0.19 and 0.20 respectively. … However, "
    "slight asymmetry in CD values was noted for the NFL ball (0.78 & 0.77).",
)
_WIDTH = Source(
    cite="C. Horn, H. Fearn, “On the Flight of the American Football”, arXiv:0706.0366, §I",
    url="https://arxiv.org/abs/0706.0366",
    quote="We will take the smallest length of an official size football, 11 inches and largest width of 6.8 inches",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_SPEED = 27.4
_WIDTH_M = 6.8 * 0.0254


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "speed_m_s": _SPEED,
        "launch_deg": 30.0,
        "spin_rpm": 600.0,
        "tilt_deg": 0.0,
        "air": "air",
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="airless",
        unit="m",
        expected=lambda: 66.4,
        measured=lambda: engine.figures(engine.Throw(air=False)).range_m,
        # 27.4² · sin 60° / 9.81 is 66.28 m; the source multiplies its rounded 2.80 s.
        tolerance=3e-3,
        sources=(_BOMB,),
        setting=_setting(air="none"),
    ),
    Case(
        key="slow",
        unit="1/s",
        # 5.958 rad/s, in turns a second: 0.948.
        expected=lambda: 5.958 / (2 * math.pi),
        measured=lambda: engine.figures(engine.Throw()).slow_hz or 0.0,
        # The source reckons on with its rounded 38.
        tolerance=5e-3,
        sources=(_SOLUTION, _VALUES),
        setting=_setting(),
    ),
    Case(
        key="lean",
        unit="°",
        # 0.0617 rad: 3.54°.
        expected=lambda: math.degrees(0.0617),
        measured=lambda: engine.figures(engine.Throw()).lean_deg or 0.0,
        tolerance=5e-3,
        sources=(_SOLUTION, _SIDE),
        setting=_setting(),
    ),
    Case(
        key="least",
        unit="1/min",
        # h = 2√191 = 27.64 1/s, times I_t/I_s = 1.6546: 45.7 rad/s, 437 turns a minute.
        expected=lambda: 2 * math.sqrt(191) * 0.00321 / 0.00194 * 30 / math.pi,
        measured=lambda: engine.figures(engine.Throw()).needed_rpm or 0.0,
        # The source's 191 is rounded: half a unit of it is an eighth of a percent of the spin.
        tolerance=2e-3,
        sources=(_CONDITION, _VALUES),
        derived=True,
        setting=_setting(spin_rpm=440.0),
    ),
    Case(
        key="broadside",
        unit="N",
        # 0.775 · ½ · 1.225 · 27.4² · π · 0.1727²/4: 8.35 N.
        expected=lambda: (0.78 + 0.77) / 2 * 0.5 * 1.225 * _SPEED**2 * math.pi * _WIDTH_M**2 / 4,
        measured=lambda: engine.figures(engine.Throw(spin_rpm=0.0)).side_drag_n,
        # The same product by another hand; the air's density is this site's choice.
        tolerance=1e-9,
        sources=(_DRAG, _WIDTH),
        derived=True,
        setting=_setting(spin_rpm=0.0),
    ),
    Case(
        key="kept",
        unit="°",
        # Up at 30°, down at 30°, the nose still at 30° up: 60° between nose and path.
        expected=lambda: 60.0,
        measured=lambda: engine.figures(engine.Throw(air=False)).landing_deg,
        # The landing lies on a straight line within the last step of 2 ms.
        tolerance=1e-6,
        sources=(_FIXED, _BOMB),
        derived=True,
        setting=_setting(air="none"),
    ),
)
