"""The ring round the Sun, checked: the ring's radius for ice of index 1.31, for red light, and how far its light reaches; the mock suns
at a Sun 40 degrees high and the height from which on there are none, as the Arbeitskreis Meteore has them; and one derived: a ray taken
through a flat crystal in space.

The derived one does not use Bravais' index, by which the engine folds the slanting ray into the crystal's cross-section: Snell's law is
applied to arrows in three dimensions at both faces. What is measured is the engine's :func:`figures`, which the browser port
(``simulate/halo.ts``) is held to.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ice_halo as engine

_RING = Source(
    cite="Wikipedia, “22° halo”, §Formation",
    url="https://en.wikipedia.org/wiki/22%C2%B0_halo",
    quote="the angle of minimum deviation is 21.84° on average (n = 1.31)",
)
_LEAST = Source(
    cite="Wikipedia, “Minimum deviation”, §Formula",
    url="https://en.wikipedia.org/wiki/Minimum_deviation",
    quote="In minimum deviation, the refracted ray in the prism is parallel to its base.",
)
_FORMATION = "https://www.atoptics.org.uk/halo/circ1.htm"
_RED = Source(
    cite="L. Cowley, Atmospheric Optics, “22° Halo Formation”, whose diagram is computed for 650 nm (red)",
    url=_FORMATION,
    quote="Find the minimum deflection of 21.7º for red light.",
)
_REACH = Source(
    cite="L. Cowley, Atmospheric Optics, “22° Halo Formation”",
    url=_FORMATION,
    quote="Rays passing through two prism side faces inclined 60° to each other are deflected through angles from 22° up to 50°.",
)
_INDEX = Source(
    cite="S. G. Warren and R. E. Brandt, “Optical constants of ice from the ultraviolet to the microwave: A revised compilation”, "
    "J. Geophys. Res. 113, D14220 (2008), the table at refractiveindex.info",
    url="https://refractiveindex.info/database/data/main/H2O/nk/Warren-2008.yml",
    quote="5.800E-001 1.3100 4.159E-009",
)
_AKM = "https://www.meteoros.de/arten/ee02e.htm"
_DOGS = Source(
    cite="Arbeitskreis Meteore e. V., “Nebensonnen (EE02/03)”",
    url=_AKM,
    quote="Wenn die Sonne 40° über dem Horizont steht, haben die Nebensonnen etwa eine Entfernung von 27,6°.",
)
_NONE = Source(
    cite="Arbeitskreis Meteore e. V., “Nebensonnen (EE02/03)”",
    url=_AKM,
    quote="Ab einer Sonnenhöhe von etwa 61° können keine Nebensonnen mehr entstehen.",
)

_LEAST_TURNED = replace(engine.Setup(), incidence_deg=41.0)
_RED_LIGHT = replace(_LEAST_TURNED, nm=650.0)
_GRAZING = replace(engine.Setup(), incidence_deg=89.0)
_FORTY = replace(engine.Setup(), kind="flat", sun_deg=40.0, incidence_deg=48.0)
_SIXTY = replace(engine.Setup(), kind="flat", sun_deg=60.0, incidence_deg=79.0)
_THROUGH = replace(engine.Setup(), kind="flat", sun_deg=30.0, incidence_deg=55.0)

_Arrow = tuple[float, float, float]


def _dot(a: _Arrow, b: _Arrow) -> float:
    return sum(x * y for x, y in zip(a, b, strict=True))


def _refracted(way: _Arrow, upright: _Arrow, ratio: float) -> _Arrow:
    """Snell's law for arrows: across a face whose ``upright`` points the way the light goes, ``ratio`` the index before over behind."""
    ahead = _dot(way, upright)
    behind = math.sqrt(1 - ratio**2 * (1 - ahead**2))
    x, y, z = (ratio * w + (behind - ratio * ahead) * u for w, u in zip(way, upright, strict=True))
    return x, y, z


def _through_deg() -> float:
    """Sunlight 30° down on a flat crystal, 55° from the first face's upright seen from above; the second face 60° further round."""
    height, turn = math.radians(30.0), math.radians(55.0)
    way = (math.cos(height) * math.cos(turn), math.cos(height) * math.sin(turn), -math.sin(height))
    # The light is turned to the side away from the edge the two faces would meet in.
    inside = _refracted(way, (1.0, 0.0, 0.0), 1 / 1.31)
    out = _refracted(inside, (math.cos(math.radians(60.0)), math.sin(math.radians(60.0)), 0.0), 1.31)
    return math.degrees(math.acos(_dot(way, out)))


CASES: tuple[Case, ...] = (
    Case(
        key="ring",
        unit="°",
        # 2·asin(1.31·sin 30°) - 60° = 21.84°.
        expected=lambda: 21.84,
        measured=lambda: engine.figures(_LEAST_TURNED).nearest_deg or math.nan,
        tolerance=3e-4,
        sources=(_RING, _LEAST, _INDEX),
        setting=asdict(_LEAST_TURNED),
    ),
    Case(
        key="red",
        unit="°",
        expected=lambda: 21.7,
        measured=lambda: engine.figures(_RED_LIGHT).nearest_deg or math.nan,
        tolerance=3e-3,
        sources=(_RED,),
        setting=asdict(_RED_LIGHT),
    ),
    Case(
        key="reach",
        unit="°",
        expected=lambda: 50.0,
        measured=lambda: engine.figures(_GRAZING).farthest_deg or math.nan,
        tolerance=0.01,
        sources=(_REACH,),
        setting=asdict(_GRAZING),
    ),
    Case(
        key="dogs",
        unit="°",
        expected=lambda: 27.6,
        measured=lambda: engine.figures(_FORTY).nearest_deg or math.nan,
        tolerance=2e-3,
        sources=(_DOGS,),
        setting=asdict(_FORTY),
    ),
    Case(
        key="none",
        unit="°",
        expected=lambda: 61.0,
        measured=lambda: engine.figures(_SIXTY).highest_deg,
        tolerance=0.01,
        sources=(_NONE,),
        setting=asdict(_SIXTY),
    ),
    Case(
        key="through",
        unit="°",
        expected=_through_deg,
        measured=lambda: engine.figures(_THROUGH).away_deg or math.nan,
        tolerance=1e-9,
        sources=(_REACH, _INDEX),
        derived=True,
        setting=asdict(_THROUGH),
    ),
)
