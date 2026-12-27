"""Weight made by turning, checked: the ring of 56 m at 4 turns a minute, against Clément, Bukley and Paloski's 1 G; the
ring that gives the Earth's weight at 2 turns, against the 224 m of a paper by D. W. Jensen; von Braun's wheel of 1952,
against ``ω²r`` worked by hand; ten falls of a ball that hops round a station of 50 m across, against the sixth of a
revolution the maker of a Wikimedia animation gives; a ball thrown against the turning, against the centrifugal and
the Coriolis force stepped in the turning ring (derived); and the lighter head, from the force's growing with the
distance from the axis (derived).

No source read has the formula for the ball let go, ``R·(tan φ − φ)``; the animation's sixth is a number for it. Two of
the sources' own numbers do not fit and are named, not checked against: Clément's Stanford torus has a *radius* of
1.8 km (Wikipedia and the design study: the diameter), and von Braun's wheel gives 0.38 g by its own size and turning,
where both sources round to a third or 0.3.

There is no time loop on the page: the port (``simulate/spinhabitat.ts``) is held to this engine by
``simulate/cases``; what is measured here is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rotating_habitat as engine

_URL_AG = "https://en.wikipedia.org/wiki/Artificial_gravity"
_URL_WHEEL = "https://en.wikipedia.org/wiki/Rotating_wheel_space_station"

_CLEMENT = Source(
    cite="G. R. Clément, A. P. Bukley, W. H. Paloski, “Artificial gravity as a countermeasure for mitigating "
    "physiological deconditioning during long-duration space missions”, Front. Syst. Neurosci. 9, 92 (2015), "
    "doi 10.3389/fnsys.2015.00092",
    url="https://doi.org/10.3389/fnsys.2015.00092",
    quote="The centrifugal force produced by rotation is a function of the square of the angular rate (ω) and the "
    "radius (r) of rotation. For example, a crewmember standing on the rim of a habitat rotating at about 4 rpm about "
    "an axis located at 56 m would experience the sensation of standing upright closely approximating the same "
    "experience as on Earth … In the example of the spacecraft shown in the insert, a 4-rpm rotation rate would "
    "generate 1 G in the crew habitat located at 56 m from the axis of rotation.",
)
_JENSEN = Source(
    cite="D. W. Jensen, “Autonomous Restructuring of Asteroids into Rotating Space Stations”, arXiv 2302.12353, on cylinders",
    url="https://arxiv.org/abs/2302.12353",
    quote="A rotation speed of less than 2 revolutions per minute (rpm) is usually acceptable to avoid motion sickness "
    "and disorientation. A radius of 224 meters revolving at 2 rpm produces 1g at the outer shell.",
)
_FORMULA = Source(
    cite="Wikipedia, “Rotating wheel space station”, §Specifications",
    url=_URL_WHEEL,
    quote="Occupants of the station would experience centrifugal acceleration, according to the following equation: "
    "a = -ω²r where ω is the angular velocity of the station, r is its radius, and a is linear acceleration at any "
    "point along its perimeter.",
)
_BRAUN = Source(
    cite="Wikipedia, “Rotating wheel space station”, §History",
    url=_URL_WHEEL,
    quote="They envisioned a rotating wheel with a diameter of 76 metres (249 ft). The 3-deck wheel would revolve at "
    "3 RPM to provide artificial one-third gravity.",
)
_HOPPING = Source(
    cite="P. Fraundorf, “ArtificialGravity.gif”, Wikimedia Commons (2016), description",
    url="https://commons.wikimedia.org/wiki/File:ArtificialGravity.gif",
    quote='In this real-time animation of a 50-meter diameter rotating space-station, bouncy red "balls" are '
    'released from two different locations: the zero-gee point on the rotation-axis, and from 4.74 meters "above" the '
    'one-gee perimeter. The dashed blue lines support "drop platforms" associated with the pentagonal trajectory of '
    'the dropped ball, which "falls behind" the drop platform itself (in the anti-spinward or clockwise direction) '
    "by about one-sixth of a revolution between (green-circle) drop events.",
)
_CENTRIFUGAL = Source(
    cite="Wikipedia, “Centrifugal force”, introduction",
    url="https://en.wikipedia.org/wiki/Centrifugal_force",
    quote="The magnitude of the centrifugal force F on an object of mass m at the perpendicular distance ρ from the "
    "axis of a rotating frame of reference with angular velocity ω is F = mω²ρ.",
)
_CORIOLIS = Source(
    cite="Wikipedia, “Coriolis force”, §Formulation",
    url="https://en.wikipedia.org/wiki/Coriolis_force",
    quote="Coriolis force, −2m (ω × v′)",
)
_PROPORTIONAL = Source(
    cite="Wikipedia, “Artificial gravity”, §Differences from normal gravity",
    url=_URL_AG,
    quote="Unlike real gravity, the apparent force felt by observers in the habitat pushes radially outward from the "
    "axis, and the centrifugal force is directly proportional to the distance from the axis of the habitat. With a "
    "small radius of rotation, a standing person's head would feel significantly less gravity than their feet.",
)

#: The animation's station and hop: five hops round the pentagon, each up and down again, are ten falls.
_HOP = engine.Setup(radius_m=25.0, rpm=6.0, height_m=4.74)
_FALLS = 10
#: The page's ring, its ball thrown against the turning at 3 m/s.
_BACK = engine.Setup(throw="against", speed_m_s=3.0)
#: A person's height, as the page has it.
_TALL_M = 1.75


def _turns_behind(falls: int) -> float:
    """How far a ball let go is behind the feet after so many falls, in revolutions."""
    landed = engine.figures(_HOP).offset_m
    assert landed is not None
    return -falls * landed / (2 * math.pi * _HOP.radius_m)


def _stepped_offset(radius: float, rpm: float, height: float, along: float) -> float:
    """The ball in the turning ring under the sources' two forces, by Runge–Kutta: from the axis ``x`` along the turning
    and ``y`` up, ``a = Ω²·(x, y) + 2Ω·(v_y, −v_x)``. The last step is cut by halving until the ball is on the floor."""
    w = 2 * math.pi * rpm / 60

    def slope(q: tuple[float, ...]) -> tuple[float, ...]:
        x, y, vx, vy = q
        return vx, vy, w * w * x + 2 * w * vy, w * w * y - 2 * w * vx

    def step(q: tuple[float, ...], dt: float) -> tuple[float, ...]:
        def moved(k: tuple[float, ...], by: float) -> tuple[float, ...]:
            return tuple(a + by * b for a, b in zip(q, k, strict=True))

        k1 = slope(q)
        k2 = slope(moved(k1, dt / 2))
        k3 = slope(moved(k2, dt / 2))
        k4 = slope(moved(k3, dt))
        return tuple(a + dt / 6 * (b + 2 * c + 2 * d + e) for a, b, c, d, e in zip(q, k1, k2, k3, k4, strict=True))

    q: tuple[float, ...] = (0.0, height - radius, along, 0.0)
    dt = 1e-3
    while dt > 1e-13:
        ahead = step(q, dt)
        if math.hypot(ahead[0], ahead[1]) < radius:
            q = ahead
        else:
            dt /= 2
    return radius * math.atan2(q[0], -q[1])


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's ring and ball, and what the case changes."""
    out: dict[str, float | str] = {
        "radius_m": 10.0,
        "rpm": 9.5,
        "height_m": 1.5,
        "throw": "drop",
        "speed_m_s": 3.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="four_turns",
        unit="g",
        # (2π·4/60)² · 56 = 9.826 m/s²: 1.002 of the Earth's weight, the source's "1 G".
        expected=lambda: 1.0,
        measured=lambda: engine.figures(engine.Setup(radius_m=56.0, rpm=4.0)).feet_g,
        # "about 4 rpm" and a whole number of metres.
        tolerance=5e-3,
        sources=(_CLEMENT,),
        setting=_setting(radius_m=56.0, rpm=4.0),
    ),
    Case(
        key="two_turns",
        unit="m",
        # 9.80665/(2π·2/60)² = 223.56 m, the source's 224 m.
        expected=lambda: 224.0,
        measured=lambda: engine.figures(engine.Setup(radius_m=224.0, rpm=2.0)).one_g_radius_m,
        # The source rounds to a whole metre: 0.2 %.
        tolerance=2.5e-3,
        sources=(_JENSEN,),
        setting=_setting(radius_m=224.0, rpm=2.0),
    ),
    Case(
        key="wheel",
        unit="m/s²",
        # (2π·3/60)² · 38 = 3.7504 m/s², 0.38 g: more than the "one-third" both accounts give.
        expected=lambda: (2 * math.pi * 3 / 60) ** 2 * (76 / 2),
        measured=lambda: engine.figures(engine.Setup(radius_m=38.0, rpm=3.0)).feet_ms2,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_FORMULA, _BRAUN),
        setting=_setting(radius_m=38.0, rpm=3.0),
    ),
    Case(
        key="hopping",
        unit="",
        # Ten falls of 0.0154 of a revolution each: 0.154, the source's "about one-sixth", 0.167.
        expected=lambda: 1 / 6,
        measured=lambda: _turns_behind(_FALLS),
        # "about": 0.154 lies between a sixth and a seventh.
        tolerance=0.08,
        sources=(_HOPPING,),
        setting=_setting(radius_m=25.0, rpm=6.0, height_m=4.74),
    ),
    Case(
        key="forces",
        unit="m",
        # The two forces stepped a millisecond at a time: 4.057 m against the turning.
        expected=lambda: _stepped_offset(10.0, 9.5, 1.5, -3.0),
        measured=lambda: engine.figures(_BACK).offset_m or 0.0,
        # Runge–Kutta's error over a second at a millisecond a step.
        tolerance=1e-8,
        sources=(_CENTRIFUGAL, _CORIOLIS),
        derived=True,
        setting=_setting(throw="against"),
    ),
    Case(
        key="head",
        unit="%",
        # The head is 1.75 m nearer to the axis than the feet, 10 m from it: 17.5 % less.
        expected=lambda: 100 * _TALL_M / 10.0,
        measured=lambda: 100 * engine.figures(engine.Setup()).head_less,
        # One less a quotient of two weights against a quotient of two lengths: rounding only.
        tolerance=1e-9,
        sources=(_PROPORTIONAL,),
        derived=True,
        setting=_setting(),
    ),
)
