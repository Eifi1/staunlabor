"""The ball that drops into the court, checked: where a ball hit level lands, how many degrees lie between the net and the
baseline with topspin and without, the Magnus force's coefficient and the drag, all against the numbers R. Cross prints in
"Ball Trajectories"; and the speed after the bounce, by angular momentum (derived).

Cross reckoned with the same formulas, so these cases test the reckoning, not nature. His chapter was read as the author's PDF in
the Internet Archive's copy, because his own server did not answer on 2026-12-26. His printed drag fit gives 12.43 m where he
prints 12.46 for the ball without spin, and up to 0.3 degrees more for the steepest shot: what he reckoned with is not quite what
he printed, so the angles are held to 5 %.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import topspin_drop as engine

_CITE = "R. Cross, “Ball Trajectories”, chapter 42 (author’s PDF, University of Sydney)"
_URL = "https://www.physics.usyd.edu.au/~cross/TRAJECTORIES/42.%20Ball%20Trajectories.pdf"

_LEVEL = Source(
    cite=f"{_CITE}, (b) Horizontal hit with free fall",
    url=_URL,
    quote="Now suppose that the ball is hit at 30 m/s (67 mph) from a height of 1.0 m so that it starts moving in a horizontal "
    "direction … if the ball is spinning at 20 revolutions/sec, the ball will hit the court after 0.410 s after traveling a "
    "horizontal distance of 10.85 m.",
)
_ANGLES = Source(
    cite=f"{_CITE}, (c) Hitting at Various Launch Angles",
    url=_URL,
    quote="In order to just clear the net, a ball hit without spin must be hit upwards at 4.0° to the horizontal. If the ball has "
    "topspin at 20 revolutions/sec, it must be hit upwards at 5.5° to the horizontal. If a ball is hit without spin at 8.1° to "
    "the horizontal, it lands on the far baseline. If the ball has topspin at 20 revolutions/sec, it must be hit upwards at 11.9° "
    "to land on the baseline. The range of available angles is 4.1° without spin or 6.4° with topspin.",
)
_LIFT = Source(
    cite=f"{_CITE}, (b) Formula for the Magnus force",
    url=_URL,
    quote="CL = 1/[2 + (v/vspin)] … Suppose that v = 30 m/s, ω = 300 rad/s and R = 0.033 m. Then vspin = 9.9 m/s, v/vspin = 3.03 "
    "and CL = 0.20.",
)
_DRAG = Source(
    cite=f"{_CITE}, (b) Formula for drag force",
    url=_URL,
    quote="For a relatively new tennis ball, Cd is about 0.55. … A standard new ball of radius 3.3 cm therefore experiences a "
    "backwards force F = 0.55 x 0.00342 x 1.21 x v²/2 = 0.00114 x v² Newton (N). … If v = 30 m/s then F = 1.026 N.",
)
_BOUNCE = Source(
    cite="R. Cross, “Tennis physics, anyone?”, Physics Today, September 2008, pp. 84–85",
    url="https://aip.brightspotcdn.com/PTO.v61.i9.84_1.online.pdf",
    quote="One takes ex to be the negative ratio of Vx after the bounce to that before the bounce. For most balls that grip, ex "
    "ranges from +0.1 to +0.3. … Clay courts, made from crushed brick or tile, are unusual in that a ball digs a hole in the "
    "surface. As a result, the ball gets deflected upward, ey is about 0.85",
)
_HOLLOW = Source(
    cite="Wikipedia, “List of moments of inertia”",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Hollow sphere of radius r and mass m. I = 2/3 m r²",
)

_START = engine.Stroke()
_LEVEL_HIT = engine.Stroke(spin_rev_s=20.0, angle_deg=0.0)
_SPUN = engine.Stroke(spin_rev_s=20.0, angle_deg=9.0)
_PLAIN = engine.Stroke(spin_rev_s=0.0, angle_deg=6.0)
#: 300 rad/s, as turns a second.
_LIFTED = engine.Stroke(spin_rev_s=300 / (2 * math.pi))


def _width(stroke: engine.Stroke) -> float:
    found = engine.window(stroke.speed_m_s, stroke.spin_rev_s, stroke.height_m)
    return found[1] - found[0] if found else 0.0


def _after_grip() -> float:
    """The speed after the start's bounce: ``v′ − u′ = −0.2·(v − u)`` and ``v′ + (2/3)·u′ = v + (2/3)·u``, solved for ``v′``."""
    v, u = engine.figures(_START).before_m_s, 2 * math.pi * 40 * 0.033
    slip, kept = -0.2 * (v - u), v + 2 * u / 3
    return (kept + 2 * slip / 3) / (1 + 2 / 3)


CASES: tuple[Case, ...] = (
    Case(
        key="level",
        unit="m",
        expected=lambda: 10.85,
        measured=lambda: engine.figures(_LEVEL_HIT).lands_m,
        tolerance=0.01,
        sources=(_LEVEL,),
        setting=dict(asdict(_LEVEL_HIT)),
    ),
    Case(
        key="spun",
        unit="°",
        # A difference of two angles given to a tenth; see above for the rest.
        expected=lambda: 6.4,
        measured=lambda: _width(_SPUN),
        tolerance=0.05,
        sources=(_ANGLES,),
        setting=dict(asdict(_SPUN)),
    ),
    Case(
        key="plain",
        unit="°",
        expected=lambda: 4.1,
        measured=lambda: _width(_PLAIN),
        tolerance=0.05,
        sources=(_ANGLES,),
        setting=dict(asdict(_PLAIN)),
    ),
    Case(
        key="lift",
        unit="",
        # Two digits are given.
        expected=lambda: 0.20,
        measured=lambda: engine.figures(_LIFTED).lift_coefficient,
        tolerance=0.02,
        sources=(_LIFT,),
        setting=dict(asdict(_LIFTED)),
    ),
    Case(
        key="drag",
        unit="N",
        # He multiplies a rounded 0.00114 by 900.
        expected=lambda: 1.026,
        measured=lambda: engine.push_n(_PLAIN.speed_m_s) * engine.figures(_PLAIN).drag_coefficient,
        tolerance=0.003,
        sources=(_DRAG,),
        setting=dict(asdict(_PLAIN)),
    ),
    Case(
        key="bounce",
        unit="m/s",
        expected=_after_grip,
        measured=lambda: engine.figures(_START).after_m_s,
        tolerance=1e-6,
        sources=(_BOUNCE, _HOLLOW),
        setting=dict(asdict(_START)),
        derived=True,
    ),
)
