"""The ball that turns late, checked: how fast the ball slips as it is let go, how
long it slides, where a lane all oil takes it, how far it turns in all, the
equations of motion stepped for the page's throw, and how far another's
simulation of a real ball slides.

The slide's laws stand in A. P. Ivanov and N. N. Erdakova, "On a mechanical lens"
(arXiv:1509.01413), and in S. Ji et al. (arXiv:2210.06753), who also give a competitive
bowler's throw and the lane's friction; both read as PDFs on 2026-12-25. The whole
turn is derived from them: no source read states it.

The last case holds this uniform ball to the simulation of real-world-physics-
problems.com, a ball with a weight block and its centre of mass 1 mm beside the
middle. It slides as far, 15 m; it hooks more there (3.3° against 2.1° here), which
the page says and the unit test asserts.

The page draws the browser port (``simulate/bowlinghook.ts``), held to this engine;
what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bowling_hook as engine

_LENS = "A. P. Ivanov, N. N. Erdakova, “On a mechanical lens”, arXiv:1509.01413 (2015)"
_LENS_URL = "https://arxiv.org/abs/1509.01413"
_JI = (
    "S. Ji, S. Yang, W. Dominguez, C. Bester, “Using Physics Simulations to Find Targeting Strategies in Competitive "
    "Bowling”, arXiv:2210.06753 (2022)"
)
_JI_URL = "https://arxiv.org/abs/2210.06753"

_TIME = Source(
    cite=f"{_LENS}, §2",
    url=_LENS_URL,
    quote="Assuming u = 0 in (3), it not difficult to define the time of sliding of the ball on the surface with the "
    "coefficient of friction µ t = 2u0/(7µg)",
)
_PARABOLA = Source(
    cite=f"{_LENS}, §2, eq. (2)",
    url=_LENS_URL,
    quote="the direction of sliding does not change; […] the center of the ball moves in a parabola (until the ball "
    "stops sliding) r = r0 + v0 t + ½ f t² e, f = µg",
)
_LANE = Source(
    cite=f"{_LENS}, §1",
    url=_LENS_URL,
    quote="sliding of the ball on a fairly smooth oiled surface with coefficient of friction about ∼ 0.04. The second "
    "one is the passage of the ball to a dry surface (the coefficient of friction is ∼ 0.2)",
)
_SLIP = Source(
    cite=f"{_JI}, eq. (3)",
    url=_JI_URL,
    quote="The surface speed at the ball’s point of contact with the lane can therefore be calculated using the "
    "formula v^b = […] √((vx − rωy)² + (vy + rωx)²)",
)
_BOWLER = Source(
    cite=f"{_JI}, §3",
    url=_JI_URL,
    quote="ωx,0 =-30rad/s, ωy,0 =-30rad/s, […] v0 =8m/s. These values are typical for a competitive bowler.",
)
_MOTION = Source(
    cite=f"{_JI}, eqs. (10) and (11)",
    url=_JI_URL,
    quote="v̇x = −µg (vx − rωy)/√((vx − rωy)² + (vy + rωx)²) […] v̇y = −µg (vy + rωx)/√((vx − rωy)² + (vy + rωx)²)",
)
_REAL = Source(
    cite="“The Physics Of Bowling”, real-world-physics-problems.com, Friction Case 3",
    url="https://www.real-world-physics-problems.com/physics-of-bowling.html",
    quote="The coefficient of kinetic friction is equal to 0.04 for the first 12 m of the lane, and is equal to 0.2 for "
    "the remainder of the lane […] The bowling ball slides 15 m before pure rolling begins.",
)

#: The sources' numbers by hand, not the engine's: the ball's radius, the lane, standard gravity.
_R, _LANE_M, _OIL, _DRY, _G = 0.1085, 60 * 0.3048, 0.04, 0.2, 9.80665
#: 30 rad/s, and two such at right angles, in turns a minute.
_RPM_30 = 30 * 60 / (2 * math.pi)
_RPM_BOWLER = math.sqrt(2) * _RPM_30


def _rim(rpm: float) -> float:
    return _R * rpm * 2 * math.pi / 60


def _slip(speed: float, along: float, across: float) -> float:
    """The slip of a ball at ``speed`` whose rim goes ``along`` the ball's way and ``across`` it."""
    return math.hypot(speed - along, across)


def _oiled() -> float:
    """The page's throw on a lane all oil: ``v·t + ½·f·t²·e`` once it is 60 ft down, to the left."""
    aim, axis, f = math.radians(2.75), math.radians(45 - 2.75), _OIL * _G
    ahead, aside = 8 * math.cos(aim), -8 * math.sin(aim)
    slip_ahead, slip_aside = ahead - _rim(350) * math.cos(axis), aside - _rim(350) * math.sin(axis)
    slip = math.hypot(slip_ahead, slip_aside)
    slows, pushes = f * slip_ahead / slip, -f * slip_aside / slip
    t = (ahead - math.sqrt(ahead**2 - 2 * slows * _LANE_M)) / slows
    return aside * t + pushes * t * t / 2


def _turn() -> float:
    part = _rim(350) * math.sqrt(0.5)
    return math.degrees(math.atan(2 * part / (5 * 8 + 2 * part)))


def _stepped() -> float:
    """The page's throw by the paper's equations, a ten-thousandth of a second at a time, for a uniform ball:
    its spin changes at 5/(2r) times its velocity's rate. ``y`` along the lane, ``x`` to the right."""
    aim, axis = math.radians(2.75), math.radians(45 - 2.75)
    vx, vy = 8 * math.sin(aim), 8 * math.cos(aim)
    rim_x, rim_y = -_rim(350) * math.sin(axis), _rim(350) * math.cos(axis)
    y, dt = 0.0, 1e-4
    while y < _LANE_M:
        sx, sy = vx - rim_x, vy - rim_y
        slip = math.hypot(sx, sy)
        if slip > 7 / 2 * _DRY * _G * dt:
            push = (_OIL if y < 12.2 else _DRY) * _G * dt / slip
            vx, vy = vx - push * sx, vy - push * sy
            rim_x, rim_y = rim_x + 5 / 2 * push * sx, rim_y + 5 / 2 * push * sy
        y += vy * dt
    return -math.degrees(math.atan2(vx, vy))


def _setting(**changes: float) -> dict[str, float | str]:
    return {**asdict(engine.Throw()), **changes}


_BOWLER_SET = _setting(revs_rpm=_RPM_BOWLER)
_DRY_SET = _setting(oil_m=0.0)
_OILED_SET = _setting(oil_m=_LANE_M)
_REAL_SET = _setting(revs_rpm=_RPM_30, rotation_deg=15.0, oil_m=12.0, aim_deg=0.0)

CASES: tuple[Case, ...] = (
    Case(
        key="slip",
        unit="m/s",
        expected=lambda: _slip(8.0, _R * 30, _R * 30),
        measured=lambda: engine.figures(engine.Throw(revs_rpm=_RPM_BOWLER)).slip_m_s,
        tolerance=1e-9,
        sources=(_SLIP, _BOWLER),
        setting=_BOWLER_SET,
    ),
    Case(
        key="slides",
        unit="s",
        expected=lambda: 2 * _slip(8, _rim(350) * math.sqrt(0.5), _rim(350) * math.sqrt(0.5)) / (7 * _DRY * _G),
        measured=lambda: engine.figures(engine.Throw(oil_m=0.0)).roll_s or 0.0,
        tolerance=1e-9,
        sources=(_TIME, _LANE),
        setting=_DRY_SET,
    ),
    Case(
        key="oiled",
        unit="m",
        expected=_oiled,
        measured=lambda: engine.figures(engine.Throw(oil_m=_LANE_M)).side_m,
        tolerance=1e-9,
        sources=(_PARABOLA, _LANE),
        setting=_OILED_SET,
    ),
    Case(
        key="turn",
        unit="°",
        expected=_turn,
        measured=lambda: engine.figures(engine.Throw()).turned_deg,
        tolerance=1e-9,
        sources=(_PARABOLA, _TIME),
        setting=_setting(),
        derived=True,
    ),
    Case(
        key="stepped",
        unit="°",
        expected=_stepped,
        measured=lambda: engine.figures(engine.Throw()).entry_deg,
        # The steps' own error: a ten-thousandth of a second at a time.
        tolerance=1e-3,
        sources=(_MOTION, _LANE),
        setting=_setting(),
    ),
    Case(
        key="real",
        unit="m",
        expected=lambda: 15.0,
        measured=lambda: engine.figures(engine.Throw(8.0, _RPM_30, 15.0, 12.0, 0.0)).roll_m or 0.0,
        # The source gives two digits, and its ball has a weight block.
        tolerance=0.02,
        sources=(_REAL,),
        setting=_REAL_SET,
    ),
)
