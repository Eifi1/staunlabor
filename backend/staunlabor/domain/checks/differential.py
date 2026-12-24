"""The differential, checked: the wheel on ice turning twice as fast as the
cage while the other stands, against the encyclopaedia's average and its words
for that very case; the inner front wheel's angle on a bend of 5 m, against
Ackermann's right triangles; the circle at full lock, against the turning
radius' formula; the outer wheel's extra way in a full circle, against two
circles' lengths (derived); the encyclopaedia's 70 N·m on an icy wheel, no more
of which reach the good one; and the steepest slope with the axle locked,
against the balance of forces worked by hand (derived).

There is no time loop: the page draws the browser port
(``simulate/differential.ts``), held to this engine by ``engine-cases.json``.
The expected values are the sources' formulas worked by hand, never the
engine's own functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import car_differential as engine

_URL_DIFF = "https://en.wikipedia.org/wiki/Differential_(mechanical_device)"
_AVERAGE = Source(
    cite="Wikipedia, “Differential (mechanical device)”",
    url=_URL_DIFF,
    quote="A differential is a gear train with three drive shafts that has the property that the rotational speed of "
    "one shaft is the average of the speeds of the others.",
)
_TWICE = Source(
    cite="Wikipedia (de), “Differentialgetriebe”",
    url="https://de.wikipedia.org/wiki/Differentialgetriebe",
    quote="Den Extremfall, dass ein Rad stehen bleibt während das andere doppelt so schnell dreht, gilt es meist zu "
    "vermeiden. Dieser tritt bei vielen PKW mit offenem Differential auf, wenn ein Rad auf Eis oder Schlamm am "
    "Straßenrand weniger Haftung hat und hilflos durchdreht",
)
_ACKERMANN = Source(
    cite="R. Eisele, “Introduction to Ackermann Steering” (raw.org, 2017)",
    url="https://raw.org/book/kinematics/ackerman-steering/",
    quote="The Ackermann steering equations follow directly from the three right triangles formed by the wheel base l "
    "and the distance from the ICC to each axle line, r, r−w/2 and r+w/2: tan ϕ = l/r, tan ϕi = l/(r−w/2), "
    "tan ϕo = l/(r+w/2)",
)
_TURNING = Source(
    cite="Wikipedia, “Turning radius”, §Definition",
    url="https://en.wikipedia.org/wiki/Turning_radius",
    quote="The curb-to-curb turning radius, which considers the chassis and wheels only without body protrusions, can "
    "be expressed as a simplified function of the wheelbase, tire width, and steering angle: turning radius = "
    "wheelbase/sin(steering angle) + tire width/2",
)
_FARTHER = Source(
    cite="Wikipedia, “Differential (mechanical device)”, §Purpose",
    url=_URL_DIFF,
    quote="During cornering, the outer wheels of a vehicle must travel farther than the inner wheels (since they are "
    "on a larger radius).",
)
_SEVENTY = Source(
    cite="Wikipedia, “Limited-slip differential”, §Characteristics",
    url="https://en.wikipedia.org/wiki/Limited-slip_differential",
    quote="For example, the right tire might begin to spin as soon as 70 N⋅m (50 lb⋅ft) of torque is placed on it, "
    "since it is on an icy surface. Since the same amount of torque is always felt at both wheels, regardless of the "
    "speed at which they are turning, this means that the wheel with traction cannot receive more than 70 N⋅m "
    "(50 lb⋅ft) of torque either, which is far less than is required to move the vehicle.",
)
_LOCKED = Source(
    cite="Wikipedia, “Locking differential”",
    url="https://en.wikipedia.org/wiki/Locking_differential",
    quote="In contrast, a locked differential forces both wheels on a given axle to rotate at the same speed, "
    "regardless of the tractional conditions under either wheel. As such, each wheel can apply as much rotational "
    "force as the traction under it will allow, and the torques on each side-shaft will be unequal.",
)
_DRY = Source(
    cite="The Engineering ToolBox, “Tractive Effort”, Traction Coefficients for normal Car Tires",
    url="https://www.engineeringtoolbox.com/tractive-effort-d_1783.html",
    quote="Wet Ice 0.1 … Dry Asphalt 0.9",
)
_ICE = Source(
    cite="M. Macnabb, R. Baerg, S. Sanderson, B. Chafe, F. Navin, “Tire/Ice Friction Values”, SAE Technical Paper "
    "960959 (1996), abstract",
    url="https://doi.org/10.4271/960959",
    quote="Braking deceleration values in units of gravity on ice surfaces have typically applied to the locked and "
    "sliding wheel with a representative friction coefficient of 0.10 ascribed. Three years of testing winter roads "
    "for traction and braking capacities and controlled tests on an ice arena show that large percentage variations "
    "exist in friction values.",
)

#: The page's car, written out again by hand, not taken from the engine.
_L = 2.7
_W = 1.5
_TYRE_R = 0.3
_TYRE_W = 0.2
_WEIGHT_N = 1400 * 9.80665
_SLOPE = 0.1
#: The rear wheel's load on the 10 per cent slope: a quarter of the weight, square to the road.
_LOAD_N = _WEIGHT_N / 4 / math.sqrt(1 + _SLOPE**2)
#: The middle angle that puts the rear axle on a circle of 5 m.
_FIVE_DEG = math.degrees(math.atan(_L / 5))
#: The grip at which that wheel spins at 70 N·m.
_MU_SEVENTY = 70 / (_LOAD_N * _TYRE_R)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the scene, the page's car and what the case changes."""
    out: dict[str, float | str] = {
        "scene": "bend",
        "steer_deg": 20.0,
        "track_m": _W,
        "axle": "open",
        "ice": "left",
        "mu_ice": 0.1,
        "slope": _SLOPE,
    }
    out.update(values)
    return out


def _outer_angle() -> float:
    """The outer front wheel's angle at 32 degrees, by the source's triangles."""
    r = _L / math.tan(math.radians(32))
    return math.atan(_L / (r + _W / 2))


def _extra_in_a_circle() -> float:
    """The engine's two ways for a metre of the axle, over one full circle of the page's bend."""
    b = engine.bend(engine.Drive())
    assert b.radius_m is not None
    return (b.left_way - b.right_way) * 2 * math.pi * b.radius_m


CASES: tuple[Case, ...] = (
    Case(
        key="twice",
        unit="rad/s",
        # The cage turns at 1 m/s over 0.3 m; it is the average of naught and twice itself.
        expected=lambda: 2 * (1 / _TYRE_R) - 0,
        measured=lambda: engine.start(engine.Drive()).left_rad_s,
        tolerance=1e-12,
        sources=(_AVERAGE, _TWICE),
        setting=_setting(scene="ice"),
    ),
    Case(
        key="inner",
        unit="°",
        # atan(2.7/(5 − 0.75)) = 32.43°.
        expected=lambda: math.degrees(math.atan(_L / (5 - _W / 2))),
        measured=lambda: engine.bend(engine.Drive(steer_deg=_FIVE_DEG)).front_right_deg,
        tolerance=1e-12,
        sources=(_ACKERMANN,),
        setting=_setting(steer_deg=_FIVE_DEG),
    ),
    Case(
        key="circle",
        unit="m",
        # 2 · (2.7/sin 28.03° + 0.1) = 11.69 m.
        expected=lambda: 2 * (_L / math.sin(_outer_angle()) + _TYRE_W / 2),
        measured=lambda: engine.bend(engine.Drive(steer_deg=32.0)).circle_m or 0.0,
        tolerance=1e-12,
        sources=(_TURNING, _ACKERMANN),
        setting=_setting(steer_deg=32.0),
    ),
    Case(
        key="extra",
        unit="m",
        # 2π · 8.168 − 2π · 6.668 = 9.42 m, whatever the radius.
        expected=lambda: (
            2 * math.pi * (_L / math.tan(math.radians(20)) + _W / 2)
            - 2 * math.pi * (_L / math.tan(math.radians(20)) - _W / 2)
        ),
        measured=_extra_in_a_circle,
        # A difference of two lengths of some 50 m: rounding only.
        tolerance=1e-12,
        sources=(_FARTHER,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="seventy",
        unit="N·m",
        # The wheel on ice spins at 70 N·m, and the good one gets no more.
        expected=lambda: 70.0,
        measured=lambda: engine.start(engine.Drive(mu_ice=_MU_SEVENTY)).right_nm,
        tolerance=1e-12,
        sources=(_SEVENTY,),
        setting=_setting(scene="ice", mu_ice=_MU_SEVENTY),
    ),
    Case(
        key="locked",
        unit="%",
        # (0.1 + 0.9)·N = m·g·sin θ with N = m·g·cos θ/4: tan θ = 1/4.
        expected=lambda: 100 * (0.1 + 0.9) / 4,
        measured=lambda: 100 * engine.start(engine.Drive(axle="locked")).steepest_locked,
        tolerance=1e-12,
        sources=(_LOCKED, _DRY, _ICE),
        derived=True,
        setting=_setting(scene="ice", axle="locked", slope=0.25),
    ),
)
