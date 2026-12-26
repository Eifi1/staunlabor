"""The shadow with a halo, checked: the first two red rings of the glory and the first of the corona for droplets of 10 micrometres, by the
rules P. Laven and Wikipedia give; a glory photographed from an aeroplane; how few rings are left once the droplets are of unequal size,
as L. Cowley has it; and one derived: how long the aeroplane's shadow looks.

The derived one takes the angle between two arrows, to the shadow's nose and to its tail, where the engine adds two angles from the
upright. What is measured is the engine's :func:`figures`, which the browser port (``simulate/glory.ts``) is held to.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import glory_brocken as engine

_LAVEN = "https://www.philiplaven.com/p2c1.html"
_RULE = Source(
    cite="P. Laven, “Understanding glories: Mie theory”",
    url=_LAVEN,
    quote="the 4 inner red rings appear at radii of approximately 24/ r , 37/ r , 56/ r and 76/ r (where r is measured in µm)",
)
_TEN = Source(
    cite="P. Laven, “Understanding glories: Mie theory”",
    url=_LAVEN,
    quote="for r = 10 µm, the innermost red ring appears at a radius of about 2.4° from the anti-solar point",
)
_CORONA = Source(
    cite="Wikipedia, “Corona (optical phenomenon)”, §Mechanism, after P. Laven, “Re-visiting the atmospheric corona”, Appl. Opt. 54, "
    "B46 (2015); the formula there, set in words here",
    url="https://en.wikipedia.org/wiki/Corona_(optical_phenomenon)",
    quote="In visible light, the first three red-colored rings have radii approximately:",
)
_PHOTO = Source(
    cite="L. Cowley, Atmospheric Optics, “Glory from the air”, on a photograph by P. Laven, November 2000",
    url="https://www.atoptics.org.uk/droplets/glorair.htm",
    quote="Its three rings had (red) diameters of 8.2, 14.6 and 20°. The Mie theory simulation using IRIS shows that the cloud droplets "
    "in the foreground cloud were almost monosized with diameters of 9.6 micron (0.0096 mm).",
)
_UNEQUAL = Source(
    cite="L. Cowley, Atmospheric Optics, “Glory - Effects of droplet sizes”",
    url="https://www.atoptics.org.uk/droplets/glodrps.htm",
    quote="A variation of 10%* reduces their contrast and all but the innermost ring is washed out when the variation is 20%.",
)
_LENGTH = Source(
    cite="Wikipedia, “Airbus A320 family”, §Specifications, the length of the A320",
    url="https://en.wikipedia.org/wiki/Airbus_A320_family",
    quote="37.57 m",
)

_EQUAL = replace(engine.Setup(), spread_pct=0.0)
_FROM_THE_PLANE = replace(_EQUAL, radius_um=4.8)
_ROUND_THE_SUN = replace(_EQUAL, side="corona")
_WASHED = replace(engine.Setup(), spread_pct=20.0)
_SHADOW = replace(engine.Setup(), cloud_m=1000.0, seat_pct=25.0)


def _shadow_deg() -> float:
    """From a quarter of the way along, 1000 m up: between the arrow to the shadow's nose and the one to its tail."""
    ahead, behind, down = 37.57 / 4, 37.57 * 3 / 4, 1000.0
    dot = down * down - ahead * behind
    return math.degrees(math.acos(dot / math.hypot(ahead, down) / math.hypot(behind, down)))


def _shadow_measured() -> float:
    f = engine.figures(_SHADOW)
    return (f.nose_deg or math.nan) + (f.tail_deg or math.nan)


CASES: tuple[Case, ...] = (
    Case(
        key="first",
        unit="°",
        expected=lambda: 2.4,
        measured=lambda: engine.figures(_EQUAL).rings_deg[0],
        # Where in a coloured ring one puts the finger is a matter of choice, and in the innermost, the broadest, it counts most.
        tolerance=0.1,
        sources=(_TEN,),
        setting=asdict(_EQUAL),
    ),
    Case(
        key="second",
        unit="°",
        expected=lambda: 37 / 10,
        measured=lambda: engine.figures(_EQUAL).rings_deg[1],
        tolerance=0.02,
        sources=(_RULE,),
        setting=asdict(_EQUAL),
    ),
    Case(
        key="photo",
        unit="°",
        # The second ring, 14.6° across.
        expected=lambda: 14.6 / 2,
        measured=lambda: engine.figures(_FROM_THE_PLANE).rings_deg[1],
        tolerance=0.05,
        sources=(_PHOTO,),
        setting=asdict(_FROM_THE_PLANE),
    ),
    Case(
        key="corona",
        unit="°",
        # 16/r for the first, r in micrometres.
        expected=lambda: 16 / 10,
        measured=lambda: engine.figures(_ROUND_THE_SUN).rings_deg[0],
        tolerance=0.03,
        sources=(_CORONA,),
        setting=asdict(_ROUND_THE_SUN),
    ),
    Case(
        key="washed",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: float(engine.figures(_WASHED).count),
        tolerance=1e-9,
        sources=(_UNEQUAL,),
        setting=asdict(_WASHED),
    ),
    Case(
        key="shadow",
        unit="°",
        expected=_shadow_deg,
        measured=_shadow_measured,
        tolerance=1e-9,
        sources=(_LENGTH,),
        derived=True,
        setting=asdict(_SHADOW),
    ),
)
