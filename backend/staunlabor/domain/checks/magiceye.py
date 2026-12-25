"""The picture in the pattern, checked: the background's place and the near plane's, against the geometry of
Thimbleby, Inglis and Witten's paper (1994); the number of planes, against their count; the background seen with
crossed eyes (derived from the same triangles); the figure's height from twice as far (derived); and
the pattern against its own rule, each dot of the figure like the one 64 dots to its left.

Read: the paper's scan, whole (its formula from the page's image and from line 7 of its program); Wikipedia's
"Autostereogram" and "Stereopsis". Wikipedia states no formula for the depth. Tyler's article in Scholarpedia
could not be opened (its certificate had run out), Brewster's of 1844 was not read.

There is no time loop: the page draws the browser port (``simulate/magiceye.ts``), held to this engine by
``simulate/cases``. The expected values are worked from the sources' relations, not from the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import autostereogram as engine

_CITE = (
    "H. W. Thimbleby, S. Inglis, I. H. Witten, “Displaying 3D Images: Algorithms for Single-Image Random-Dot "
    "Stereograms”, Computer 27(10), 1994, 38–48"
)
_URL = "https://www2.cs.sfu.ca/CourseCentral/414/li/material/refs/SIRDS-Computer-94.pdf"
_WIKI = "https://en.wikipedia.org/wiki/Autostereogram"

_HALF = Source(
    cite=f"{_CITE}, p. 40",
    url=_URL,
    quote="Since the background is taken to be the same distance behind the screen as the screen is from the eyes, the "
    "separation for the far plane is half the distance between the eyes.",
)
_PLANES_AT = Source(
    cite=f"{_CITE}, pp. 40 and 42",
    url=_URL,
    quote="The near plane is a distance μD in front of the far plane, and in the program μ is chosen to be 1/3. … Thus, "
    "the point is a distance μzD in front of the far plane, or (1 − μz)D from the image plane. By similar triangles, … "
    "which gives the stereo separation s as a function of z.",
)
_PROGRAM = Source(
    cite=f"{_CITE}, fig. 3, line 7",
    url=_URL,
    quote="#define separation(Z) round((1-mu*Z)*E/(2-mu*Z)) /* Stereo separation corresponding to position Z */",
)
_COUNT = Source(
    cite=f"{_CITE}, p. 45",
    url=_URL,
    quote="The amount of available depth resolution is the same as the distance far − near + 1, in pixels, where far and "
    "near are the stereo separations corresponding to the far and near planes … For the parameters in the program, "
    "far = 90 and near = 72, giving a total of 19 separate depth planes.",
)
_FARTHER = Source(
    cite=f"{_CITE}, p. 40",
    url=_URL,
    quote="The farther your eyes are from the paper, the greater the depth effect.",
)
_CROSSED = Source(
    cite="Wikipedia, “Autostereogram”, §History",
    url=_WIKI,
    quote="He noticed that when he stared at repeated patterns in wallpapers while varying his vergence, he could see "
    "them either behind the wall (with wall-eyed vergence) or in front of the wall (with cross-eyed vergence).",
)
_RULE = Source(
    cite="Wikipedia, “Autostereogram”, §Random-dot, caption",
    url=_WIKI,
    quote="Every pixel in an autostereogram obeys the distance interval specified by the depth map.",
)
_EYES = Source(
    cite="Wikipedia, “Stereopsis”, §Geometrical basis",
    url="https://en.wikipedia.org/wiki/Stereopsis",
    quote="The horizontal distance of approximately 6.5 cm between the two eyes ensures that points in space that are "
    "at different depths relative to the fixation point have a horizontal difference in direction.",
)

#: The page's start, written out by hand: the eyes' distance, the page's, both in mm.
_E = 65.0
_D = 500.0
_MU = 1 / 3


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {
        "shape": "ring",
        "raise_dots": 16.0,
        "repeat_mm": _E / 2,
        "distance_mm": _D,
        "eye_mm": _E,
        "gaze": "behind",
        "mode": "pattern",
    }
    out.update(values)
    return out


def _mm(value: float | None) -> float:
    assert value is not None
    return value


def _crossing_mm(half_repeat: float) -> float:
    """Two straight lines, each from an eye at ``±e/2`` to the dot on the other side of the page's middle: how far
    before the page they cross the middle line, found by halving."""
    low, high = 0.0, _D
    for _ in range(80):
        middle = (low + high) / 2
        # The line's height over the middle line, ``middle`` before the page.
        height = -half_repeat + (_E / 2 + half_repeat) * middle / _D
        low, high = (middle, high) if height < 0 else (low, middle)
    return (low + high) / 2


CASES: tuple[Case, ...] = (
    Case(
        key="background",
        unit="mm",
        # Repeated at half the eyes' distance, the background is as far behind the page as the eyes are before it.
        expected=lambda: _D,
        measured=lambda: _mm(engine.figures(engine.Setup()).back_mm),
        tolerance=1e-9,
        sources=(_HALF, _EYES),
        setting=_setting(),
    ),
    Case(
        key="near_plane",
        unit="mm",
        # z = 1, μ = 1/3: s = (2/3)·65/(5/3) = 26 mm, 64 of 80 dots, seen (1 − 1/3)·500 = 333.3 mm behind the page.
        expected=lambda: (1 - _MU) * _D,
        measured=lambda: _mm(engine.figures(engine.Setup(raise_dots=16)).figure_mm),
        tolerance=1e-9,
        sources=(_PLANES_AT, _PROGRAM),
        setting=_setting(),
    ),
    Case(
        key="planes",
        unit="",
        # far − near + 1 with 80 and 64 dots.
        expected=lambda: 80 - 64 + 1,
        measured=lambda: engine.figures(engine.Setup(raise_dots=16)).planes,
        tolerance=1e-12,
        sources=(_COUNT,),
        setting=_setting(shape="dome"),
    ),
    Case(
        key="crossed",
        unit="mm",
        # The lines cross where s/e = q/(D − q): 500·32.5/97.5 = 166.7 mm before the page.
        expected=lambda: _crossing_mm(_E / 4),
        measured=lambda: _mm(engine.figures(engine.Setup(gaze="crossed")).back_mm),
        # Halved eighty times: rounding only.
        tolerance=1e-9,
        sources=(_CROSSED,),
        derived=True,
        setting=_setting(gaze="crossed"),
    ),
    Case(
        key="farther",
        unit="mm",
        # The near plane lies μD before the far plane: twice as far away, 1000/3 mm.
        expected=lambda: _MU * 1000.0,
        measured=lambda: _mm(engine.figures(engine.Setup(distance_mm=1000.0)).rise_mm),
        tolerance=1e-9,
        sources=(_FARTHER, _PLANES_AT),
        derived=True,
        setting=_setting(distance_mm=1000.0),
    ),
    Case(
        key="copy",
        unit="",
        # Every dot of the ring has its like 64 dots to the left: all of them agree.
        expected=lambda: 1.0,
        measured=lambda: _mm(engine.comparison(engine.Setup(), 64).same),
        tolerance=1e-12,
        sources=(_RULE,),
        setting=_setting(mode="copy", dots=64.0),
    ),
)
