"""Eleven dots, one person, checked: how far the hip is bent as the heel touches and the knee as the leg swings, against the
figures in Wikipedia's "Lower-limb walking pattern"; how far the arm comes forward, against the mean of 36 healthy adults;
which way the ankles go round, against Troje and Chang; and two of the page's own: eleven of the 55 pairs keep their
distance, and upside down the ankles go round the other way (both derived).

The papers the page goes back to, Johansson's of 1973 and Cutting's of 1978, were not open to read; what is said of them is quoted
from papers that were. The angles are read off the drawn dots, not off the constants. There is no time loop: the page
draws the browser port (``simulate/pointwalker.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import biological_motion as engine

_LEGS = "https://en.wikipedia.org/wiki/Lower-limb_walking_pattern"
_HIP = Source(
    cite="Wikipedia, “Lower-limb walking pattern”, on the hip",
    url=_LEGS,
    quote="At heel contact the hip is maximally flexed at approximately 30 degrees.",
)
_KNEE = Source(
    cite="Wikipedia, “Lower-limb walking pattern”, on the knee",
    url=_LEGS,
    quote="The maximum knee flexion that occurs during swing is about 60 degrees.",
)
_ARM = Source(
    cite="M. B. Kahn et al., “The nature and extent of upper limb associated reactions during walking in people with acquired "
    "brain injury”, Journal of NeuroEngineering and Rehabilitation 16 (2019), table 2, healthy controls (n = 36)",
    url="https://doi.org/10.1186/s12984-019-0637-2",
    quote="Shoulder Flexion Peak … 16.7 ± 6.3",
)
_LIFE = "https://doi.org/10.1177/09637214221128252"
_LIFE_CITE = "N. F. Troje, D. H. F. Chang, “Life Detection From Biological Motion”, Current Directions in Psychological Science 32 (2023)"
_WHEEL = Source(
    cite=_LIFE_CITE,
    url=_LIFE,
    quote="If the dots representing the feet moved clockwise along their trajectory, observers reported rightward "
    "locomotion, and if they moved counterclockwise, observers reported leftward motion.",
)
_FLIP = Source(
    cite=_LIFE_CITE,
    url=_LIFE,
    quote="Inversion, that is, turning the display upside down by flipping the intact, nonscrambled point-light display about a "
    "horizontal axis (Fig. 1d), also results in impaired recognition of biological motion (Sumi, 1984).",
)
_ELEVEN = Source(
    cite="J. Lange, M. Lappe, “The role of spatial and temporal information in biological motion perception”, Advances in "
    "Cognitive Psychology 3, 419 (2007)",
    url="https://doi.org/10.2478/v10053-008-0006-3",
    quote="Eleven point-lights were located on the head, both elbows, both wrists, both knees, both ankles and on the midpoint "
    "between the shoulders and the midpoint between the hips.",
)

_PAGE = engine.Show()
_FLIPPED = replace(_PAGE, upside_down=True)


def _setting(show: engine.Show) -> dict[str, float | str]:
    return {
        "dots": show.dots,
        "upside_down": int(show.upside_down),
        "scattered": int(show.scattered),
        "seed": show.seed,
        "cycle_s": show.cycle_s,
    }


def _forward(top: engine.Point, low: engine.Point) -> float:
    """How far the line from ``top`` down to ``low`` points forward, degrees off the plumb line."""
    return math.degrees(math.atan2(low[0] - top[0], top[1] - low[1]))


def _knee(p: float) -> float:
    dots = engine.pose(p)
    return _forward(dots[6], dots[7]) - _forward(dots[7], dots[8])


def _shoulder(p: float) -> float:
    dots = engine.pose(p)
    return _forward(dots[1], dots[2])


def _most(of: Callable[[float], float], steps: int = 400) -> float:
    return max(of(k / steps) for k in range(steps))


CASES: tuple[Case, ...] = (
    Case(
        key="hip",
        unit="°",
        # "approximately 30 degrees"
        expected=lambda: 30.0,
        measured=lambda: _forward(engine.pose(0.0)[6], engine.pose(0.0)[7]),
        tolerance=1e-9,
        sources=(_HIP,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="knee",
        unit="°",
        # "about 60 degrees"
        expected=lambda: 60.0,
        measured=lambda: _most(_knee),
        tolerance=1e-9,
        sources=(_KNEE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="arm",
        unit="°",
        # The healthy adults' 16.7.
        expected=lambda: 16.7,
        measured=lambda: _most(_shoulder),
        tolerance=1e-9,
        sources=(_ARM,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="turn",
        unit="",
        # The walker faces right: clockwise, +1.
        expected=lambda: 1.0,
        measured=lambda: float(engine.figures(_PAGE).turn),
        tolerance=1e-9,
        sources=(_WHEEL,),
        setting=_setting(replace(_PAGE, dots="ankles")),
    ),
    Case(
        key="bones",
        unit="",
        # Two bones to each of four limbs, and the three pairs among head, shoulders and hips.
        expected=lambda: 4 * 2 + math.comb(3, 2),
        measured=lambda: float(engine.figures(_PAGE).after_cycle),
        tolerance=1e-9,
        sources=(_ELEVEN,),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="mirror",
        unit="",
        # A mirror turns every way round about: clockwise, +1, becomes −1.
        expected=lambda: -1.0,
        measured=lambda: float(engine.figures(_FLIPPED).turn),
        tolerance=1e-9,
        sources=(_WHEEL, _FLIP),
        derived=True,
        setting=_setting(_FLIPPED),
    ),
)
