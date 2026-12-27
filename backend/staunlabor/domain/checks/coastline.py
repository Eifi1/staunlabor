"""The dividers' walk, checked: lengths of Britain published for two strides, the dimension of its west coast, Koch's curve
and the hexagon in a circle.

``fifty`` and ``hundred`` hold the page's coast to the figures of another map and another start, ``west`` its law to
Richardson's 1.25 as Mandelbrot reports it; ``koch`` and ``dimension`` are worked by hand on a curve whose length and
dimension are known, ``hexagon`` on a circle: a stride as long as its radius goes round in six.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import coastline_length as engine

_FRACTAL = "https://en.wikipedia.org/wiki/Fractal_dimension"
_KOCH = "https://en.wikipedia.org/wiki/Koch_snowflake"
_MANDELBROT = (
    "B. B. Mandelbrot, “How long is the coast of Britain? Statistical self-similarity and fractional dimension”, Science 156 "
    "(1967), 636–638, the author's reprint, "
)
_MANDELBROT_URL = "https://web.archive.org/web/20170306015516/http://users.math.yale.edu/~bbm3/web_pdfs/howLongIsTheCoastOfBritain.pdf"

_FIFTY = Source(cite="Wikipedia, “Fractal dimension”, figure 1", url=_FRACTAL, quote="70 × 50 km = 3500 km")
_HUNDRED = Source(cite="Wikipedia, “Fractal dimension”, figure 1", url=_FRACTAL, quote="28 × 100 km = 2800 km")
_WEST = Source(
    cite=_MANDELBROT + "sect. 2",
    url=_MANDELBROT_URL,
    quote="At the other extreme, the west coast of Britain was selected because it looks like one of the most irregular in the "
    "world; this case yields D = 1.25.",
)
_WALK = Source(
    cite=_MANDELBROT + "sect. 2",
    url=_MANDELBROT_URL,
    quote="We shall suppose that measurements are made by walking a pair of dividers along a map so as to count the number of "
    "equal sides of length G of an open polygon whose corners lie on the curve.",
)
_PERIMETER = Source(
    cite="Wikipedia, “Koch snowflake”, §Perimeter of the Koch snowflake",
    url=_KOCH,
    quote="The perimeter of the snowflake after n iterations, in terms of the side length s of the original triangle, is "
    "3s · (4/3)^n, which diverges to infinity.",
)
_DIMENSION = Source(
    cite="Wikipedia, “Koch snowflake”, §Other properties",
    url=_KOCH,
    quote="The Hausdorff dimension of the Koch curve is d = ln 4/ln 3 ≈ 1.26186.",
)
_HEXAGON = Source(
    cite="Wikipedia, “Hexagon”, §Regular hexagon",
    url="https://en.wikipedia.org/wiki/Hexagon",
    quote="The common length of the sides equals the radius of the circumscribed circle or circumcircle",
)


def _setting(shape: str, ruler_km: float) -> dict[str, float | str]:
    return {"shape": shape, "ruler_km": ruler_km, "start": 0.0}


def _length(shape: str, ruler_km: float) -> float:
    return engine.figures(engine.Setup(shape, ruler_km)).length_km


CASES: tuple[Case, ...] = (
    Case(
        key="hexagon",
        unit="km",
        expected=lambda: 6 * 250.0,
        measured=lambda: _length("circle", 250.0),
        tolerance=1e-9,
        sources=(_HEXAGON, _WALK),
        setting=_setting("circle", 250.0),
    ),
    Case(
        key="koch",
        unit="km",
        expected=lambda: 3 * 540.0 * (4 / 3) ** 2,
        measured=lambda: _length("snowflake", 60.0),
        tolerance=1e-9,
        sources=(_PERIMETER, _WALK),
        setting=_setting("snowflake", 60.0),
    ),
    Case(
        key="dimension",
        unit="",
        expected=lambda: math.log(4) / math.log(3),
        measured=lambda: engine.figures(engine.Setup("snowflake", 60.0)).dimension,
        # The law is a straight line through eleven strides; between the thirds the dividers skip whole bays.
        tolerance=0.02,
        sources=(_DIMENSION,),
        setting=_setting("snowflake", 60.0),
    ),
    Case(
        key="fifty",
        unit="km",
        expected=lambda: 70 * 50.0,
        measured=lambda: _length("britain", 50.0),
        # Another map and another start.
        tolerance=0.05,
        sources=(_FIFTY,),
        setting=_setting("britain", 50.0),
    ),
    Case(
        key="hundred",
        unit="km",
        expected=lambda: 28 * 100.0,
        measured=lambda: _length("britain", 100.0),
        # From start to start the page's own coast differs by as much: 2750 to 3100 km.
        tolerance=0.13,
        sources=(_HUNDRED,),
        setting=_setting("britain", 100.0),
    ),
    Case(
        key="west",
        unit="",
        expected=lambda: 1.25,
        measured=lambda: engine.figures(engine.Setup("west", 100.0)).dimension,
        # Richardson's map, his strides and the ends of his coast are not told; a single walk scatters.
        tolerance=0.05,
        sources=(_WEST,),
        setting=_setting("west", 100.0),
    ),
)
