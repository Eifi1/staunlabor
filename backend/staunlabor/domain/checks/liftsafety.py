"""The wedge that holds the lift, checked: the free fall to the governor's tripping speed, the steepest wedge that binds, and the longest and
shortest way to a stop in California's Elevator Safety Orders (sourced); how hard a wedge too steep still presses, and the whole
way down from the energy (derived).

The orders print their table in whole inches, so the two ways are held to it within the rounding, 2 %. The laws are the sources', the
numbers put into them the page's: no source reckons just this lift.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import safety_brake as engine

_FALL = Source(
    cite="OpenStax, University Physics Volume 1, section 3.5, equation 3.17",
    url="https://openstax.org/books/university-physics-volume-1/pages/3-5-free-fall",
    quote="v² = v₀² − 2g(y − y₀)",
)
_TRIP = Source(
    cite="California Code of Regulations, Title 8, section 3036, (b)(1) and table 3036 B",
    url="https://www.dir.ca.gov/Title8/3036.html",
    quote="Governors for car safeties shall be set to trip at overspeeds as follows: (A) At not less than 115 percent of rated speed. "
    "(B) At not more than the tripping speed listed opposite the applicable rated speed in Table No. 3036 B. … 200 … 280",
)
_BIND = Source(
    cite="Wikipedia, “Wedge”, Mechanical advantage",
    url="https://en.wikipedia.org/wiki/Wedge",
    quote="A wedge will bind when the wedge included angle is less than the arctangent of the coefficient of friction between the wedge "
    "and the material.",
)
_LOCK = Source(
    cite="US patent 10,407,278 B2, “Safety device for elevators”, background",
    url="https://patents.google.com/patent/US10407278B2/en",
    quote="The frictional force further pulls the wedge to move upward; therefore, the frictional force is increased rapidly, the wedge "
    "clamps the guide rail in a self-locking manner, and an elevator car stops moving",
)
_WAY = Source(
    cite="California Code of Regulations, Title 8, section 3106, (a)(1)",
    url="https://www.dir.ca.gov/Title8/3106.html",
    quote="S = (V)²/81,144 + 0.84, S' = (V)²/231,840. Where: S = Maximum stopping distance in feet. S' = Minimum stopping distance in "
    "feet. V = Governor tripping speed in feet per minute.",
)
_TABLE = Source(
    cite="California Code of Regulations, Title 8, section 3035, table 3035 C",
    url="https://www.dir.ca.gov/Title8/3035.html",
    quote="Maximum and Minimum Stopping Distances Type B Car Safeties With Rated Load … 200 … 280 … 0-4 … 1-10 … 500 … 625 … 1-8 … 5-8",
)
_EVEN = Source(
    cite="California Code of Regulations, Title 8, section 3035, (e)(2)",
    url="https://www.dir.ca.gov/Title8/3035.html",
    quote="Retarding forces are reasonably uniform after the safety is fully applied.",
)

_START = engine.Setup()
_STEEP = engine.Setup(angle_deg=15.0)
#: The orders' lift of 500 feet a minute, whose governor trips at 625 at the latest.
_FAST = engine.Setup(trip_m_s=3.175)
_G = 9.80665


def _way_by_energy() -> float:
    """``m·g·H`` is what the brake rubs away: half its force while the wedge goes in, the whole after that."""
    weight, brake = 1800 * _G, 4 * 0.2 * 35_000
    slope = math.tan(math.radians(7))
    touch, going_in = 1.42**2 / (2 * _G) + 0.003 / slope, 0.002 / slope
    return touch + going_in + (weight * (touch + going_in) - brake * going_in / 2) / (brake - weight)


CASES: tuple[Case, ...] = (
    Case(
        key="drop",
        unit="m",
        expected=lambda: 1.42**2 / (2 * _G),
        measured=lambda: engine.figures(_START).drop_m,
        tolerance=1e-9,
        sources=(_FALL, _TRIP),
        setting=dict(asdict(_START)),
    ),
    Case(
        key="bind",
        unit="°",
        expected=lambda: math.degrees(math.atan(0.2)),
        measured=lambda: engine.figures(_START).grip_deg,
        tolerance=1e-9,
        sources=(_BIND, _LOCK),
        setting=dict(asdict(_START)),
    ),
    Case(
        key="steep",
        unit="kN",
        expected=lambda: 0.25 / (math.tan(math.radians(15)) - 0.2),
        measured=lambda: engine.figures(_STEEP).press_kn,
        tolerance=1e-9,
        sources=(_BIND,),
        setting=dict(asdict(_STEEP)),
        derived=True,
    ),
    Case(
        key="longest",
        unit="m",
        # 5 feet 8 inches.
        expected=lambda: 68 * 0.0254,
        measured=lambda: engine.figures(_FAST).most_m,
        tolerance=0.02,
        sources=(_TABLE, _WAY),
        setting=dict(asdict(_FAST)),
    ),
    Case(
        key="shortest",
        unit="m",
        # 1 foot 8 inches.
        expected=lambda: 20 * 0.0254,
        measured=lambda: engine.figures(_FAST).least_m,
        tolerance=0.02,
        sources=(_TABLE, _WAY),
        setting=dict(asdict(_FAST)),
    ),
    Case(
        key="energy",
        unit="m",
        expected=_way_by_energy,
        measured=lambda: engine.figures(_START).total_m,
        tolerance=1e-9,
        sources=(_EVEN, _FALL),
        setting=dict(asdict(_START)),
        derived=True,
    ),
)
