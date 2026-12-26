"""The screw as a ramp, checked: the slope of an M8 thread, the screw without friction, the usual rule from torque to clamping force and the
tenth of the work that is left by published sources; the friction three threads need and the torque that loosens a screw derived.

Read on 2026-12-26: W. Eccles, *Tribological Aspects of the Self-Loosening of Threaded Fasteners* (thesis, 2010); R. T. Barrett, *Fastener Design
Manual* (NASA RP-1228, 1990); English Wikipedia's "Screw mechanism", "Leadscrew", "Bolted joint" and "ISO metric screw thread".

The expected values are the sources' numbers and formulas worked by hand, never the engine's code; the thread's sizes are written out again.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import screw_thread as engine

_THESIS = "https://clok.uclan.ac.uk/6649/2/Eccles%20William%20Final%20e-Thesis%20%28Master%20Copy%29.pdf"
_ECCLES = "W. Eccles, “Tribological Aspects of the Self-Loosening of Threaded Fasteners”, thesis, University of Central Lancashire (2010)"
_JOINT = "https://en.wikipedia.org/wiki/Bolted_joint"
_NASA = "https://ntrs.nasa.gov/citations/19900009424"
_ANGLE = Source(
    cite=f"{_ECCLES}, section 6.4, before equation 6.5; the angle itself is equation 6.8",
    url=_THESIS,
    quote="is small (3 degrees for the M8 threads used in this study)",
)
_IDEAL = Source(
    cite="Wikipedia, “Screw mechanism”, section “Torque form”: F_out / T_in = 2π / l",
    url="https://en.wikipedia.org/wiki/Screw_mechanism",
    quote="The mechanical advantage in this case can be calculated by using the length of the lever arm for r in the above equation. This "
    "extraneous factor r can be removed from the above equation by writing it in terms of torque",
)
_RULE = Source(
    cite="Wikipedia, “Bolted joint”, section “Calculating the torque”: T = 0.20 · P_pre · d",
    url=_JOINT,
    quote="the dimensions used correspond to any size coarse or fine bolt, and the nut factor is K ≈ 0.20",
)
_MANUAL = Source(
    cite="R. T. Barrett, “Fastener Design Manual”, NASA Reference Publication 1228 (1990), section “Alternative Torque Formula”",
    url=_NASA,
    quote="The commonly assumed value for K is 0.2, but this value should not be used blindly.",
)
_TENTH = Source(
    cite="Wikipedia, “Bolted joint”, section “Calculating the torque”",
    url=_JOINT,
    quote="The remaining 10% of the applied torque does useful work in stretching the bolt and providing the preload.",
)
_LOCKING = Source(
    cite="Wikipedia, “Leadscrew”, section “Mechanics”",
    url="https://en.wikipedia.org/wiki/Leadscrew",
    quote="the screw is self-locking when the coefficient of friction is greater than the tangent of the lead angle. An equivalent comparison "
    "is when the friction angle is greater than the lead angle",
)
_METRIC = Source(
    cite="Wikipedia, “ISO metric screw thread”, section “Basic profile”: D_p ≈ D_maj − 0.649519 · P",
    url="https://en.wikipedia.org/wiki/ISO_metric_screw_thread",
    quote="The minor diameter Dmin and effective pitch diameter Dp are derived from the major diameter and pitch as",
)
_LOOSENING = Source(
    cite=f"{_ECCLES}, section 6.4, on equation 6.11",
    url=_THESIS,
    quote="Friction resists nut rotation in both the loosening and tightening directions.",
)

#: Written out again: an M6 thread's middle diameter, mm, and the lean of its flanks.
_MIDDLE, _FLANK = 6 - 0.649519052838329, math.sqrt(3) / 2


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "size": setup.size,
        "starts": setup.starts,
        "friction": setup.friction,
        "torque_nm": setup.torque_nm,
        "head": setup.head,
        "joint": setup.joint,
    }


def _loosening() -> float:
    """What it takes to loosen the page's M6, N·m, by the manual's fractions, the slope's sign turned round for the way back."""
    slope, rough = 1 / (math.pi * _MIDDLE), 0.15 / _FLANK
    head = 0.625 * 0.15 * 6
    force = 0.35 / (_MIDDLE / 2 * (slope + rough) / (1 - slope * rough) + head)
    return force * (_MIDDLE / 2 * (rough - slope) / (1 + slope * rough) + head)


_PAGE = engine.Setup()
_M8 = engine.Setup(size=8)
_SMOOTH = engine.Setup(friction=0.0)
_NEWTON_METRE = engine.Setup(size=8, torque_nm=1.0)
_ROUGHER = engine.Setup(size=8, friction=0.2)
_THREE = engine.Setup(starts=3, head="rolls")


CASES: tuple[Case, ...] = (
    Case(
        key="slope",
        unit="°",
        expected=lambda: 3.0,
        measured=lambda: engine.figures(_M8).ramp_deg,
        # The source gives whole degrees; the thread has 3.17.
        tolerance=0.06,
        sources=(_ANGLE,),
        setting=_setting(_M8),
    ),
    Case(
        key="smooth",
        unit="N",
        # One millimetre a turn.
        expected=lambda: 2 * math.pi * 0.35 / 0.001,
        measured=lambda: engine.figures(_SMOOTH).clamp_n,
        tolerance=1e-9,
        sources=(_IDEAL,),
        setting=_setting(_SMOOTH),
    ),
    Case(
        key="rule",
        unit="N",
        expected=lambda: 1.0 / (0.20 * 0.008),
        measured=lambda: engine.figures(_NEWTON_METRE).clamp_n,
        # The rule rounds the factor to 0.20 for every size; an M8 has 0.197.
        tolerance=0.02,
        sources=(_RULE, _MANUAL),
        setting=_setting(_NEWTON_METRE),
    ),
    Case(
        key="tenth",
        unit="",
        expected=lambda: 0.10,
        measured=lambda: engine.figures(_ROUGHER).share,
        # A round share for screws at large; an M8 with friction 0.20 has 0.097.
        tolerance=0.03,
        sources=(_TENTH,),
        setting=_setting(_ROUGHER),
    ),
    Case(
        key="three",
        unit="",
        # The slope of three threads of a millimetre each, and the flanks' lean.
        expected=lambda: _FLANK * 3 / (math.pi * _MIDDLE),
        measured=lambda: engine.figures(_THREE).least_friction,
        tolerance=1e-9,
        sources=(_LOCKING, _METRIC),
        derived=True,
        setting=_setting(_THREE),
    ),
    Case(
        key="loosen",
        unit="N·m",
        expected=_loosening,
        measured=lambda: engine.figures(_PAGE).loosen_nm,
        tolerance=1e-9,
        sources=(_MANUAL, _LOOSENING),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
