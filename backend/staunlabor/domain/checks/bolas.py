"""The bola round a post, checked: the speed left across the cord, against the perpendicular component in Wikipedia's
"Angular momentum"; the half of the flight's energy the cords leave, from what a textbook says of a string that goes taut
(derived); how long a slack cord stays slack, from the straight way across the circle (derived); the speed kept while the
cord winds up, against K. Zhou's solution of Kleppner and Kolenkow's problem 6.13; the turns, against the arc a string
winds up in Wikipedia's "Involute"; and the time that takes, from the involute's length (derived).

Nothing published was found that measured a bola's flight or its winding: these cases check the model's steps.

There is no time loop: the page draws the browser port (``simulate/bolas.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bolas_wrap as engine

_PERPENDICULAR = Source(
    cite="Wikipedia, “Angular momentum”, caption of the first figure in two dimensions",
    url="https://en.wikipedia.org/wiki/Angular_momentum",
    quote="The angular momentum of m is proportional to the perpendicular component v⊥ of the velocity, or equivalently, "
    "to the perpendicular distance r⊥ from the origin.",
)
_CENTRAL = Source(
    cite="Wikipedia, “Angular momentum”",
    url="https://en.wikipedia.org/wiki/Angular_momentum",
    quote="If the net force on some body is directed always toward some point, the center, then there is no torque on the "
    "body with respect to the center",
)
_TAUT = Source(
    cite="Physics Forums, “Collisions, Impulses and Impulsive Tension”, on L. Bostock and S. Chandler, Applied Mathematics 1",
    url="https://www.physicsforums.com/threads/collisions-impulses-and-impulsive-tension.995719/",
    quote="So it says in this book (Applied Mathematics 1 by L. Bostock and S. Chandler) that when the string goes taut, "
    "the component of the velocity of the particle becomes zero in the direction along the string.",
)
_ZHOU = Source(
    cite="K. Zhou, Physics Olympiad Handouts, M5, example 3 (Kleppner and Kolenkow 6.13)",
    url="https://knzhou.github.io/handouts/M5.pdf",
    quote="However, the mass’s energy is conserved. A simple physical way to see this is to note that the massless string "
    "can’t store any energy, and the post doesn’t do work on the string, which means the string can’t do any work on the "
    "mass. Thus, the final speed is just v = v0.",
)
_WOUND = Source(
    cite="Wikipedia, “Involute”",
    url="https://en.wikipedia.org/wiki/Involute",
    quote="Its length is changed by an amount equal to the arc length traversed as it winds or unwinds.",
)
_LENGTH = Source(
    cite="Wikipedia, “Involute”, §Involutes of a circle",
    url="https://en.wikipedia.org/wiki/Involute",
    quote="The arc length for a = 0 and 0 ≤ t ≤ t₂ of the involute is L = (r/2) t₂².",
)

_PAGE = engine.Setup()
#: The page's bola thrown without a spin.
_FLAT = engine.Setup(spin_s=0.0)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "speed_m_s": setup.speed_m_s,
        "spin_s": setup.spin_s,
        "cord_m": setup.cord_m,
        "post_m": setup.post_m,
        "angle_deg": setup.angle_deg,
    }


def _last_speed() -> float:
    """The third ball's speed, read off its way over the two microseconds before the last thousandth of a second."""
    end = engine.ball(_PAGE, 2).wound_s or 0.0
    a, b = (engine.place(_PAGE, 2, end - 1e-3 + dt) for dt in (-1e-6, 1e-6))
    return math.hypot(b.x - a.x, b.y - a.y) / 2e-6


def _slack() -> float:
    """The second ball starts at ``p`` with ``u``; ``|p + u·t| = |p|`` again at ``t = −2·p·u/u²``."""
    angle, round_ = math.radians(195), 2 * math.pi * 1.2
    px, py = 1.2 * math.cos(angle), 1.2 * math.sin(angle)
    ux, uy = 15 - round_ * math.sin(angle), round_ * math.cos(angle)
    return -2 * (px * ux + py * uy) / (ux * ux + uy * uy)


def _winding() -> float:
    ball = engine.ball(_PAGE, 2)
    return (ball.wound_s or 0.0) - ball.taut_s


CASES: tuple[Case, ...] = (
    Case(
        key="across",
        unit="m/s",
        # v⊥ = v·sin θ: 15 m/s · sin 75°.
        expected=lambda: 15 * math.sin(math.radians(75)),
        measured=lambda: abs(engine.ball(_FLAT, 0).across_m_s),
        tolerance=1e-9,
        sources=(_PERPENDICULAR, _TAUT),
        setting=_setting(_FLAT),
    ),
    Case(
        key="half",
        unit="",
        # The mean of sin² over 75°, 195° and 315°: (0.9330 + 0.0670 + 0.5)/3.
        expected=lambda: sum(math.sin(math.radians(deg)) ** 2 for deg in (75, 195, 315)) / 3,
        measured=lambda: engine.figures(_FLAT).kept,
        tolerance=1e-9,
        sources=(_TAUT,),
        derived=True,
        setting=_setting(_FLAT),
    ),
    Case(
        key="slack",
        unit="s",
        expected=_slack,
        measured=lambda: engine.ball(_PAGE, 1).taut_s,
        tolerance=1e-9,
        sources=(_CENTRAL, _TAUT),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="kept_speed",
        unit="m/s",
        # What is left of the third ball's speed as its cord pulls taut: 2π·1.2 + 15·sin 45°.
        expected=lambda: 2 * math.pi * 1.2 + 15 * math.sin(math.radians(45)),
        measured=_last_speed,
        # The speed is read off two places 2 µs apart on a way that bends.
        tolerance=1e-6,
        sources=(_ZHOU,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="turns",
        unit="",
        # The ball touches at 0.085 m from the middle, with √(0.085² − 0.05²) of cord left; the rest lies round 2π·0.05 m.
        expected=lambda: (1.2 - math.sqrt(0.085**2 - 0.05**2)) / (2 * math.pi * 0.05),
        measured=lambda: engine.figures(_PAGE).turns,
        tolerance=1e-9,
        sources=(_WOUND,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="winding_time",
        unit="s",
        # The involute from t = 24 down to t = √(0.085² − 0.05²)/0.05 = 1.375, at 18.146 m/s.
        expected=lambda: (
            0.05 / 2 * (24**2 - (0.085**2 - 0.05**2) / 0.05**2) / (2 * math.pi * 1.2 + 15 * math.sin(math.radians(45)))
        ),
        measured=_winding,
        tolerance=1e-9,
        sources=(_LENGTH, _ZHOU),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
