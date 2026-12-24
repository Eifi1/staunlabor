"""Against the wind in a zigzag, checked: the felt wind of a craft that crosses 10 knots at 10 knots,
against English Wikipedia's example; the course theorem, the felt wind's angle against the sail's and
the hull's angles of drag (derived: from the engine's own forces, so it tests the search for the speed); the keelboat to windward and across a wind of 10 knots, against the speeds the
Offshore Racing Congress computed for a J/24; the ice yacht down the wind, against Dill's track of a DN race;
and its best course, against ``45° + β/2`` (derived).

The task's references were written from memory; the articles hold. The J/24's certificate on the ORC's own
site stands behind a check for humans and was not opened: its numbers are taken from the open copy of the
ORC's data that J. P. Waagmeester keeps on GitHub. They are a computation too, by a far fuller model, and so the two
cases that lean on them allow 12 and 20 per cent. Of the ice yacht one number is set by Dill's track, the wind
on its hull, so that it goes three times as fast as the wind to windward; the case is the way down, which is not set.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import upwind_sailing as engine

_URL_HIGH = "https://en.wikipedia.org/wiki/High-performance_sailing"
_FOURTEEN = Source(
    cite="Wikipedia, “High-performance sailing”, §Apparent wind",
    url=_URL_HIGH,
    quote="If a craft proceeds at 90° to a true wind of VT = 10 knots, itself traveling at a speed inducing VB = 10 "
    "knots, then the apparent wind angle would be 45° off the bow and the apparent wind speed would be about 14 knots, "
    "calculated as: square root [(VB )2 + (VT )2] = square root [102 + 102] = 14.14.",
)
_BETA = Source(
    cite="Wikipedia, “High-performance sailing”, §Beta theorem (after R. Garrett, The Symmetry of Sailing)",
    url=_URL_HIGH,
    quote="The sum of those two drag angles are equal to β, the angle between the apparent wind and the course sailed "
    "(β = λ + αm). This theorem applies for every point of sail.",
)
_J24 = Source(
    cite="Offshore Racing Congress, speed prediction for the J/24 GRE/GBR4199, in J. P. Waagmeester's open copy of the ORC's data",
    url="https://raw.githubusercontent.com/jieter/orc-data/master/site/data/GRE/GBR4199.json",
    quote='"speeds": [4, 6, 8, 10, 12, 14, 16, 20, 24] … "90": [3.68, 4.87, 5.65, 6.12, 6.43, 6.61, 6.85, 7.24, 7.47] '
    '… "beat_angle": [43.4, 43.4, 41.5, 40, 38.6, 38.3, 38.4, 39.7, 42.9], "beat_vmg": [2.21, 3.01, 3.62, 4.03, 4.29, '
    "4.38, 4.4, 4.34, 4.13]",
)
_VMG = Source(
    cite="Wikipedia, “Velocity made good”, §Concept",
    url="https://en.wikipedia.org/wiki/Velocity_made_good",
    quote="The northward component of the boat's velocity vector is found by multiplying the boat speed (VB) by the "
    "cosine of the angle between the true wind direction (north) and the sailboat's heading.",
)
_ORC = Source(
    cite="Offshore Racing Congress, ORC VPP Documentation 2023, §5.2.1, table 5.1 “Mainsail force coefficients”",
    url="https://orc2.orc.org/rules/ORC%20VPP%20Documentation%202023.pdf",
    quote="cdnc-CDlow 0.04310 0.02586 0.02328 0.02328 0.03259 0.11302 0.38250 0.96888 1.31578 1.34483; clnc-CLlow "
    "0.00000 0.86207 1.05172 1.16379 1.34698 1.35345 1.26724 0.93103 0.38793 -0.11207",
)
_DILL = Source(
    cite="B. Dill, “Sailing Yacht Design for Maximum Speed”, 16th Chesapeake Sailing Yacht Symposium (2003), fig. 2",
    url="https://www.sailingscuttlebutt.com/newsletter-archive/news/08/tt/bobdill.pdf",
    quote="GPS Track of a two lap DN race … Downwind Speed: 40 mph … True Wind Speed: 10 mph … Upwind speed: 30 mph",
)

#: The knot and the mile an hour, m/s.
_KNOT = 1852 / 3600
_MPH = 0.44704
_TEN_KNOTS = 10 * _KNOT
_TEN_MPH = 10 * _MPH


def _boat(craft: engine.Craft, wind: float, course: float, boom: float) -> engine.SailFigures:
    return engine.figures(engine.Boat(craft, wind, course, boom))


def _setting(craft: str, wind: float, course: float, boom: float) -> dict[str, float | str]:
    return {"craft": craft, "wind_m_s": wind, "course_deg": course, "boom_deg": boom}


def _two_angles() -> float:
    """The page's start, its forces read off: drag over lift, and push ahead over push to the side turned
    back by the felt wind's angle must leave the same angle."""
    f = _boat("keelboat", 5.0, 60.0, 25.0)
    # At a steady speed the water pushes back as hard as the sail pushes ahead.
    return math.degrees(math.atan(f.drag_n / f.lift_n) + math.atan(f.drive_n / f.side_n))


def _rule() -> float:
    """45° and half the angle the ice yacht feels the wind at on its best course."""
    return 45 + _boat("iceboat", _TEN_MPH, 52.0, 0.0).apparent_deg / 2


CASES: tuple[Case, ...] = (
    Case(
        key="fourteen",
        unit="kn",
        # √(10² + 10²) = 14.142.
        expected=lambda: math.sqrt(200),
        measured=lambda: engine.apparent(10.0, 90.0, 10.0)[0],
        # The same triangle by another hand.
        tolerance=1e-12,
        sources=(_FOURTEEN,),
        setting=_setting("iceboat", _TEN_KNOTS, 90.0, 0.0),
    ),
    Case(
        key="theorem",
        unit="°",
        # arctan(214.6/1223.8) + arctan(557.6/1110.3) = 9.95° + 26.67° = 36.61°.
        expected=_two_angles,
        measured=lambda: _boat("keelboat", 5.0, 60.0, 25.0).apparent_deg,
        # The angle of the wind triangle against two angles of the engine's own forces: they agree only at the
        # speed at which the forces balance, so the case tests the search for it, to rounding.
        tolerance=1e-9,
        sources=(_BETA,),
        derived=True,
        setting=_setting("keelboat", 5.0, 60.0, 25.0),
    ),
    Case(
        key="windward",
        unit="kn",
        # The J/24's best way to windward in 10 knots; the page's keelboat 4.28.
        expected=lambda: 4.03,
        measured=lambda: _boat("keelboat", _TEN_KNOTS, 42.0, 0.0).windward_m_s / _KNOT,
        # A model of a few lines against the ORC's; it comes out 6 % too fast.
        tolerance=0.12,
        sources=(_J24, _VMG, _ORC),
        setting=_setting("keelboat", _TEN_KNOTS, 42.0, 0.0),
    ),
    Case(
        key="across",
        unit="kn",
        # The same boat straight across the wind; the page's 7.06.
        expected=lambda: 6.12,
        measured=lambda: _boat("keelboat", _TEN_KNOTS, 90.0, 27.0).speed_m_s / _KNOT,
        # 15 % too fast: the page's boat does not heel, its sail does not twist, its waves are a power law.
        tolerance=0.2,
        sources=(_J24, _ORC),
        setting=_setting("keelboat", _TEN_KNOTS, 90.0, 27.0),
    ),
    Case(
        key="ice",
        unit="",
        # 40 mph in a wind of 10; the page's ice yacht 3.78.
        expected=lambda: 40 / 10,
        measured=lambda: _boat("iceboat", _TEN_MPH, 140.0, 0.0).ratio,
        # Read off a figure in whole tens of miles an hour.
        tolerance=0.15,
        sources=(_DILL,),
        setting=_setting("iceboat", _TEN_MPH, 140.0, 0.0),
    ),
    Case(
        key="rule",
        unit="°",
        # 45° + 11.75°/2 = 50.9°; the page's search over whole degrees finds 52°.
        expected=_rule,
        measured=lambda: engine.courses("iceboat", _TEN_MPH).best.course_deg,
        # β is not quite the same on every course: the runners' friction weighs more close to the wind.
        tolerance=0.05,
        sources=(_BETA, _VMG),
        derived=True,
        setting=_setting("iceboat", _TEN_MPH, 52.0, 0.0),
    ),
)
