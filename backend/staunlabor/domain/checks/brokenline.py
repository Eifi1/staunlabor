"""The line behind the bar, checked: the offset in the size of a published experiment against what its people set,
the turn that two experiments' settings come to (both derived), the offset of a steep line by the sine rule and of
a small turn by the slope of the cotangent (both derived), and how many settings it takes to tell the turn from
chance (derived).

The task's list named one Wikipedia article, which gives no figure. Morgan and Dillenburger's paper was read in its
abstract only; Weintraub and Krantz's (1971), behind the publisher's wall, only as Howe, Yang and Purves report it.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import poggendorff as engine
from staunlabor.domain.experiments.size_illusions import summary

_TURN = Source(
    cite="M. J. Morgan, B. Dillenburger, “Geometrical features underlying the perception of collinearity”, "
    "Vision Research (2016), abstract",
    url="https://doi.org/10.1016/j.visres.2016.09.008",
    quote="The magnitude of the Poggendorff bias in perceived collinearity was measured with a 2AFC task and roving "
    "pedestal, and was found to be in the region of 6-8deg, within the range of previous estimates. … (1) The small "
    "(∼1deg) repulsion of the orientation of the pointer from the parallel … (3) A larger "
    "(>1deg) bias in the orientation of virtual lines crossing the gap between two parallels, towards the orientation "
    "of the parallels, or equivalently (4) An orthogonal bias in actively constructing a virtual line across the gap.",
)
_BRICKS = Source(
    cite="U. Talasli, A. B. Inan, “Applying Emmert’s Law to the Poggendorff illusion”, Frontiers in Human "
    "Neuroscience 9 (2015) 531, Experiment 2",
    url="https://doi.org/10.3389/fnhum.2015.00531",
    quote="(a) for the vertical entities the height was 110 mm and the width was 70 mm; … (e) the angle between the "
    "transversals and the verticals were 45-degrees; … The mean value for the magnitude of misalignment for the "
    "large-brick wall (M = 22.7 mm, SD = 6.1) was significantly greater than the mean value for the magnitude of "
    "misalignment for the small-brick wall (M = 16.6 mm, SD = 7.3)",
)
_POINTER = Source(
    cite="D. R. Melmoth, M. S. Tibber, S. Grant, M. J. Morgan, “The Poggendorff illusion affects manual pointing as "
    "well as perceptual judgements”, Neuropsychologia 47 (2009) 3217, §2.2, §2.3 and §3.3",
    url="https://doi.org/10.1016/j.neuropsychologia.2009.07.024",
    quote="Inducing and landing lines … with a 7.3 cm separation … approximately 28.5°, 0.08° and 8.4°, respectively. "
    "The oblique pointer was 5.9° in length and angled at −45° or +45° … Subjects’ responses … were converted to "
    "angular errors, which were defined relative to the true trajectory from start position to extrapolated "
    "intersection … the angular bias to the inverted configuration was added to that for the upright configuration as "
    "the “net inversion effect”. … perceptual (+7.1 ± 0.9°) responses",
)
_GROWS = Source(
    cite="C. Q. Howe, Z. Yang, D. Purves, “The Poggendorff illusion explained by natural scene geometry”, PNAS 102 "
    "(2005) 7707, caption of Fig. 1",
    url="https://doi.org/10.1073/pnas.0502893102",
    quote="(D) The magnitude of the effect increases as the interrupted line is made more vertical. (E) The magnitude "
    "also increases as the width of the interruption increases.",
)
_SCATTER = Source(
    cite="B. Dillenburger, M. Morgan, “Saccades to Explicit and Virtual Features in the Poggendorff Figure Show "
    "Perceptual Biases”, i-Perception 8 (2017)",
    url="https://doi.org/10.1177/2041669517699221",
    quote="the psychophysically measured values of the dispersion (s) of the psychometric function, which has a value "
    "in the region of 3°. (e.g., a mean value over nine observers of 2.7° in the control condition for aligning two "
    "pointers with a gap between)",
)
_TABLE = Source(
    cite="Wikipedia, “Student's t-distribution”, §Table of selected values",
    url="https://en.wikipedia.org/wiki/Student%27s_t-distribution",
    quote="Two-sided … 95% … 2 … 4.303",
)

#: The brick walls: width, then the misalignment set with small and with large bricks, millimetres.
WALL_MM, SMALL_MM, LARGE_MM = 70.0, 16.6, 22.7
#: The pointer's length and the gap, degrees as seen; the mean turn seen from the pointer's far end, of the two
#: orientations whose sum was 7.1.
POINTER, GAP, FROM_START = 5.9, 8.4, 7.1 / 2
#: The scatter of aligning two lines across a gap, degrees.
SCATTER = 2.7


def _landed() -> float:
    """How far above the near crossing the marker was set, in the pointer's units: the ray from the pointer's far
    end, turned by 3.55 degrees, less the pointer's own climb."""
    leg = POINTER * math.sqrt(0.5)
    return (leg + GAP) / math.tan(math.radians(45 + FROM_START)) - leg


def _turn_at_45(offset: float, width: float) -> float:
    """At 45 degrees ``tan δ = E/(2w − E)``."""
    return math.degrees(math.atan(offset / (2 * width - offset)))


def _setting(**values: float) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    out: dict[str, float | str] = {"angle_deg": 45.0, "width": 60.0, "turn_deg": 7.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="bricks",
        unit="mm",
        expected=lambda: SMALL_MM,
        measured=lambda: engine.figures(engine.Setup(width=WALL_MM)).offset,
        # 40 people in two groups that scatter by 7.3 mm: the mean is known to about 1.6 mm, a tenth of it.
        tolerance=0.1,
        sources=(_BRICKS, _TURN),
        setting=_setting(width=WALL_MM),
    ),
    Case(
        key="large",
        unit="°",
        expected=lambda: _turn_at_45(LARGE_MM, WALL_MM),
        measured=lambda: engine.reading(45, WALL_MM, WALL_MM - LARGE_MM).turn_deg,
        # The tangent's sum rule against the arc tangent of the setting: rounding only.
        tolerance=1e-9,
        sources=(_BRICKS,),
        derived=True,
        setting=_setting(width=WALL_MM, turn_deg=11.0),
    ),
    Case(
        key="pointer",
        unit="°",
        expected=lambda: _turn_at_45(GAP - _landed(), GAP),
        measured=lambda: engine.reading(45, GAP, _landed()).turn_deg,
        tolerance=1e-9,
        sources=(_POINTER,),
        derived=True,
        setting=_setting(width=84.0, turn_deg=5.5),
    ),
    Case(
        key="steep",
        unit="%",
        # sin 7°/(sin 30°·sin 37°).
        expected=lambda: 100 * math.sin(math.radians(7)) / (math.sin(math.radians(30)) * math.sin(math.radians(37))),
        # The first point of the page's chart.
        measured=lambda: 100 * engine.by_angle(7.0)[0][1],
        tolerance=1e-9,
        sources=(_TURN, _GROWS),
        derived=True,
        setting=_setting(angle_deg=30.0),
    ),
    Case(
        key="small",
        unit="%",
        # The cotangent's slope, 1/sin² 45° = 2, times half a degree in radians.
        expected=lambda: 100 * 2 * math.pi / 360,
        measured=lambda: 100 * engine.figures(engine.Setup(turn_deg=0.5)).share,
        # What is left out goes as the turn itself, 0.9 % here.
        tolerance=1e-2,
        sources=(_GROWS,),
        derived=True,
        setting=_setting(turn_deg=0.5),
    ),
    Case(
        key="tries",
        unit="°",
        # 4.303 · 2.7/√3.
        expected=lambda: 4.303 * SCATTER / math.sqrt(3),
        # Three settings round 7 degrees that scatter by exactly 2.7.
        measured=lambda: summary((7 - SCATTER, 7.0, 7 + SCATTER)).band or 0.0,
        tolerance=1e-9,
        sources=(_SCATTER, _TABLE),
        derived=True,
        setting=_setting(),
    ),
)
