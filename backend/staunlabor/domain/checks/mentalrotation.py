"""Turning in the head, checked: the model's half turn against the quickest and the slowest of Shepard and Metzler's
people; the page's least-squares line through Ganis and Kievit's table against the line they print; and, worked out by
hand (derived), the time of a mirrored pair and how many of its cubes can fit.

Read on 2026-12-25: Shepard and Metzler 1971 (a scanned copy of a University of Michigan course), Ganis and Kievit 2015
(open access).
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mental_rotation as engine

_SHEPARD = "R. N. Shepard, J. Metzler, “Mental Rotation of Three-Dimensional Objects”, Science 171 (1971) 701–703"
_SHEPARD_URL = "https://doi.org/10.1126/science.171.3972.701"
_TIMES = Source(
    cite=f"{_SHEPARD}, p. 703",
    url=_SHEPARD_URL,
    quote="The mean reaction times for individual subjects increased from a value of about 1 second at 0° of rotation "
    "for all subjects to values ranging from 4 to 6 seconds at 180° of rotation, depending upon the particular "
    "individual.",
)
_RATE = Source(
    cite=f"{_SHEPARD}, p. 703",
    url=_SHEPARD_URL,
    quote="the average rate at which these particular objects can be thus “rotated” is roughly 60° per second",
)
_LONGER = Source(
    cite=f"{_SHEPARD}, p. 703",
    url=_SHEPARD_URL,
    quote="The overall mean reaction time for these pairs was found, however, to be 3.8 seconds—nearly a second longer "
    "than the corresponding overall means for the “same” pairs.",
)
_ENDS = Source(
    cite=f"{_SHEPARD}, p. 703",
    url=_SHEPARD_URL,
    quote="they discovered that the two objects were different when, after this “rotation,” the two free ends still "
    "remained noncongruent",
)
_LINE = Source(
    cite="G. Ganis, R. Kievit, “A New Set of Three-Dimensional Shapes for Investigating Mental Rotation Processes”, "
    "Journal of Open Psychology Data 3 (2015) e3",
    url="https://doi.org/10.5334/jopd.ai",
    quote="The equation of the best-fit regression line for RTs as a function of angle of rotation was y=9.56x + "
    "1891.3, meaning that RTs increased approximately by 10 ms per degree of rotation between object (a mental "
    "rotation speed of about 100 degrees per second).",
)

_HALF_TURN = engine.Pair(angle_deg=180.0)
_SLOW = engine.Pair(angle_deg=180.0, rate_deg_s=36.0)
#: The page set to the line of 2015.
_LATER = engine.Pair(angle_deg=150.0, rate_deg_s=104.6, start_s=1.89)
_MIRRORED = engine.Pair(mirrored=True, angle_deg=90.0)


def _setting(p: engine.Pair) -> dict[str, float | str]:
    return {
        "shape": p.shape,
        "mirrored": int(p.mirrored),
        "angle_deg": p.angle_deg,
        "rate_deg_s": p.rate_deg_s,
        "start_s": p.start_s,
    }


def _line() -> engine.Line:
    return engine.line(tuple(zip(engine.ANGLES_2015, engine.TIMES_2015_S, strict=True)))


CASES: tuple[Case, ...] = (
    Case(
        key="quickest",
        unit="s",
        expected=lambda: 4.0,
        measured=lambda: engine.figures(_HALF_TURN).answer_s,
        tolerance=1e-9,
        sources=(_TIMES, _RATE),
        setting=_setting(_HALF_TURN),
    ),
    Case(
        key="slope",
        unit="ms/°",
        expected=lambda: 9.56,
        measured=lambda: _line().ms_a_degree,
        # The source gives three digits.
        tolerance=6e-4,
        sources=(_LINE,),
        setting=_setting(_LATER),
    ),
    Case(
        key="start",
        unit="s",
        expected=lambda: 1.8913,
        measured=lambda: _line().start_s,
        # The table's means are rounded to a millisecond, its line was drawn through the unrounded ones.
        tolerance=5e-4,
        sources=(_LINE,),
        setting=_setting(_LATER),
    ),
    Case(
        key="slowest",
        unit="s",
        expected=lambda: 1 + 180 / 36,
        measured=lambda: engine.figures(_SLOW).answer_s,
        tolerance=1e-9,
        sources=(_TIMES,),
        setting=_setting(_SLOW),
        derived=True,
    ),
    Case(
        key="mirrored",
        unit="s",
        expected=lambda: 1 + 90 / 60 + 1,
        measured=lambda: engine.figures(_MIRRORED).answer_s,
        tolerance=1e-9,
        sources=(_RATE, _LONGER),
        setting=_setting(_MIRRORED),
        derived=True,
    ),
    Case(
        key="fits",
        unit="",
        expected=lambda: float(1 + 2 + 2 + 3),
        measured=lambda: float(engine.figures(_MIRRORED).fitting),
        tolerance=1e-9,
        sources=(_ENDS,),
        setting=_setting(_MIRRORED),
        derived=True,
    ),
)
