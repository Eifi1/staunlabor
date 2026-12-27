"""The picture that keeps looking, checked: the picture's squeeze at 60° against the projected area's cosine; its gaze from
45° aside against the experiment in which portraits still looked at people there; Mona Lisa's gaze against the angle that
follows from the two rulers; the solid head at 40° against the turning head on film; and how far to the side a gaze still
meets one, from the cone of 5° (derived).

Where people stop feeling looked at is not checked: the model has no such end, and the page says so.

There is no time loop: the page draws the browser port (``simulate/followinggaze.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' numbers, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import picture_gaze as engine

_AREA = Source(
    cite="Wikipedia, “Projected area”",
    url="https://en.wikipedia.org/wiki/Projected_area",
    quote="where A is the original area, and β is the angle between the normal to the local plane and the line of sight to "
    "the surface A.",
)
_LIMITS = Source(
    cite="H. Hecht, E. Boyarskaya & A. Kitaoka, “The Mona Lisa effect: Testing the limits of perceptual robustness vis-à-vis "
    "slanted images”, Psihologija 47 (2014), 287–301, on Rogers, Lunsford, Strother & Kubovy 2003",
    url="https://doi.org/10.2298/PSI1403287H",
    quote="If the photographed model was looking straight ahead toward the station point of the camera, the portrait appeared "
    "to be looking at the observer when the picture was slanted. Thus, the Mona Lisa effect proved stable for slants of up "
    "to 45º in the horizontal plane.",
)
_LISA_URL = "https://doi.org/10.1177/2041669518821702"
_LISA_CITE = (
    "G. Horstmann & S. Loth, “The Mona Lisa Illusion—Scientists See Her Looking at Them Though She Isn’t”, "
    "i-Perception 10(1), 2019"
)
_LISA = Source(
    cite=_LISA_CITE,
    url=_LISA_URL,
    quote="we switched the distance between ruler and screen from 15.5 cm to 35.5 cm … The significant increase in the "
    "judgements from 14.0 cm to 19.5 cm defines a line of gaze that is not directed at the viewer. These measures and the "
    "geometry in Figure 1 indicate that observers perceived a line of gaze with an angle of 15.4° to their right-hand side.",
)
_CONE = Source(
    cite=f"{_LISA_CITE}, on Gamer & Hecht 2007",
    url=_LISA_URL,
    quote="Viewers can feel gazed at if their faces are inside this distribution that may cover up to 10° of visual angle in "
    "total or 5° to either side (Gamer & Hecht, 2007).",
)
_SOLID = Source(
    cite="J. Koenderink, A. van Doorn, B. Pinna & R. Pepperell, “Facing the Spectator”, i-Perception 7(6), 2016",
    url="https://doi.org/10.1177/2041669516675181",
    quote="The clips show continuously varying views of the portrait, the visual direction varying uniformly between 40∘ away "
    "from frontal (0∘) to either side of frontal … For Group A and for the 3D, rotating Athenian warrior, the face rotates "
    "with the frame.",
)

_ASIDE = engine.Visit(angle_deg=60.0)
_SLANTED = engine.Visit(angle_deg=45.0)
_LISA_FRONT = engine.Visit(angle_deg=0.0, gaze_deg=engine.LISA_DEG, distance_m=0.66)
_HEAD = engine.Visit(angle_deg=40.0, distance_m=5.0)
_FRONT = engine.Visit(angle_deg=0.0)


def _setting(visit: engine.Visit) -> dict[str, float | str]:
    return {"angle_deg": visit.angle_deg, "gaze_deg": visit.gaze_deg, "distance_m": visit.distance_m}


CASES: tuple[Case, ...] = (
    Case(
        key="squeeze",
        unit="%",
        # The cosine of 60° is a half, exactly.
        expected=lambda: 50.0,
        measured=lambda: engine.figures(_ASIDE).width_pct,
        tolerance=1e-6,
        sources=(_AREA,),
        derived=True,
        setting=_setting(_ASIDE),
    ),
    Case(
        key="follows",
        unit="°",
        # "looking at the observer": naught, within the 5° that still count as being looked at.
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_SLANTED).picture_deg,
        tolerance=5.0,
        sources=(_LIMITS, _CONE),
        setting=_setting(_SLANTED),
    ),
    Case(
        key="lisa",
        unit="°",
        # The gaze's line crosses the two rulers, 20 cm apart, 14.0 and 19.5 cm aside.
        expected=lambda: math.degrees(math.atan2(19.5 - 14.0, 35.5 - 15.5)),
        measured=lambda: engine.figures(_LISA_FRONT).picture_deg,
        tolerance=0.005,
        sources=(_LISA,),
        setting=_setting(_LISA_FRONT),
    ),
    Case(
        key="head",
        unit="°",
        # Turned by 40° with the frame, so its gaze goes 40° past; the reading takes the head as far away, hence 0.3°.
        expected=lambda: -40.0,
        measured=lambda: engine.figures(_HEAD).head_deg,
        tolerance=0.01,
        sources=(_SOLID,),
        setting=_setting(_HEAD),
    ),
    Case(
        key="reach",
        unit="cm",
        # A right triangle: 200 cm to the face, 5° at it.
        expected=lambda: 200 * math.sin(math.radians(5)),
        measured=lambda: engine.figures(_FRONT).reach_cm,
        tolerance=1e-6,
        sources=(_CONE,),
        derived=True,
        setting=_setting(_FRONT),
    ),
)
