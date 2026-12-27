"""The club that takes the swing, checked: the published downswing of Chen, Inoue and Shibara (2007), whose table of masses and
lengths the page takes over, against the speed of the club head, the arms' energy left and the shoulders' work it prints, and
against its gain by a late push of the wrists; Rod White's (2006) club head that leaves the arms standing still; and a club
that never bends from the arms, worked out from the work done on it (derived).

Both papers were read in copies on the pages of a course at St. Francis Xavier University. The task's
row had Wikipedia's "Golf swing" and "Double pendulum": the first says no more than that a swing follows the model, and
"too early a release loses speed" is not what White found of a club let go: see ``docs/experiments.md``.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import golf_swing as engine

_CHEN_CITE = (
    "C. C. Chen, Y. Inoue, K. Shibara, “Numerical study on the wrist action during the golf downswing”, "
    "Sports Engineering 10 (2007) 23–31"
)
_CHEN_URL = (
    "https://people.stfx.ca/smackenz/Courses/DirectedStudy/Articles/"
    "Chen%202007%20Numerical%20study%20on%20the%20wrist%20action%20during%20the%20golf%20downswing.pdf"
)
_WHITE_URL = "https://doi.org/10.1119/1.2346688"
_SPEED = Source(
    cite=f"{_CHEN_CITE}, p. 26",
    url=_CHEN_URL,
    quote="The value of G1 was chosen as 110 N m which makes the swing similar to that of a professional golfer (the "
    "horizontal club head speed at impact can reach 47.0741 m s–1 using NW).",
)
_ARM = Source(
    cite=f"{_CHEN_CITE}, table 2 (joules, natural release)",
    url=_CHEN_URL,
    quote="Kinetic energy of arm 142.7",
)
_SHOULDER = Source(
    cite=f"{_CHEN_CITE}, table 2 (joules, natural release)",
    url=_CHEN_URL,
    quote="Work by shoulder joint 386.0",
)
_LATE = Source(
    cite=f"{_CHEN_CITE}, p. 27",
    url=_CHEN_URL,
    quote="For example, when the wrist torque is 15 N m, PAW gives the highest horizontal club head speed at impact, "
    "50.3 m s–1, which is 6.9% greater than that of NW; while PW and AW result in increases of 1.4% and 5.6%, "
    "respectively.",
)
_WHEN = Source(
    cite=f"{_CHEN_CITE}, p. 28",
    url=_CHEN_URL,
    quote="As we can see, the optimum timing for the activation occurs when the arm link approximately reaches the angle of "
    "210°.",
)
_VALUES = Source(
    cite=f"{_CHEN_CITE}, table 1",
    url=_CHEN_URL,
    quote="m1 7.312 kg, a1 0.615 m, l1 0.326 m, I 1.150 kg m2, m2 0.394 kg, a2 1.105 m, l2 0.753 m, J 0.077 kg m2, φ 60°",
)
_STANDING = Source(
    cite="R. White, “On the efficiency of the golf swing”, American Journal of Physics 74 (2006) 1088–1094, p. 1089",
    url=_WHITE_URL,
    quote="For an arm length of 0.67 m, shaft length of 1.0 m, wrist-cock angle of 90°, and an arm mass of 3 kg, the "
    "required club-head mass is about 1.005 kg.",
)

_PAGE = engine.Swing()
_PUSHED = engine.Swing(push_nm=15.0, push_from_deg=120.0)


def _stiff() -> float:
    """Half a turn of arms and club in one line: the shoulders' work and the weight's fall, by hand from the table."""
    pull = 9.80665 * math.sin(math.radians(60))
    work = 110 * math.pi + 2 * pull * (7.312 * 0.326 + 0.394 * (0.615 + 0.753))
    return (0.615 + 1.105) * math.sqrt(2 * work / (1.150 + 0.077 + 0.394 * (0.615 + 0.753) ** 2))


CASES: tuple[Case, ...] = (
    Case(
        key="speed",
        unit="m/s",
        expected=lambda: 47.0741,
        measured=lambda: engine.figures(_PAGE).speed_ms,
        # The paper reads its speed where it is largest and does not print its value of g.
        tolerance=5e-4,
        sources=(_SPEED, _VALUES),
        setting=asdict(_PAGE),
    ),
    Case(
        key="arms",
        unit="J",
        expected=lambda: 142.7,
        measured=lambda: engine.figures(_PAGE).arm_j,
        # Printed to a tenth of a joule.
        tolerance=5e-4,
        sources=(_ARM,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="shoulders",
        unit="J",
        expected=lambda: 386.0,
        measured=lambda: engine.figures(_PAGE).shoulder_j,
        tolerance=5e-4,
        sources=(_SHOULDER,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="late",
        unit="m/s",
        expected=lambda: 47.0741 * 1.056,
        measured=lambda: engine.figures(_PUSHED).speed_ms,
        # The gain is printed to a tenth of a per cent, the angle as "approximately", and it is that of the greatest speed,
        # up to 0.0797 m/s above the one with the shaft vertical (p. 28), which the page has.
        tolerance=2e-3,
        sources=(_LATE, _WHEN, _SPEED),
        setting=asdict(_PUSHED),
    ),
    Case(
        key="standing",
        unit="kg",
        expected=lambda: 1.005,
        measured=lambda: engine.figures(_PAGE).stop_kg,
        tolerance=1e-9,
        sources=(_STANDING,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="stiff",
        unit="m/s",
        expected=_stiff,
        measured=lambda: engine.figures(_PAGE).stiff_ms,
        tolerance=1e-9,
        sources=(_VALUES,),
        setting=asdict(_PAGE),
        derived=True,
    ),
)
