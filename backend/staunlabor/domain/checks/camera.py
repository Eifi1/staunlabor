"""Sharp and blurred, checked: the far end of what counts as sharp and the depth of
field close by, against two of a lens maker's tables; the hyperfocal distance and the disc of
something endlessly far, against Wikipedia's formulas; the best pinhole, against its account of
Young's; and the telephone's f-number for a large camera's depth, against the lens maker's
comparison of formats, whose entries are rounded to half stops.

There is no time loop here: the page draws the browser port (``simulate/camera.ts``), held to
this engine by ``engine-cases.json``. The expected values are the sources' own or their
formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import depth_of_field as engine

_URL_NASSE = "https://lenspire.zeiss.com/photo/app/uploads/2018/04/Article-Bokeh-2010-EN.pdf"
_URL_TABLES = (
    "https://www.zeiss.com/content/dam/pno/downloads/cine-lenses/manuals/depth-of-field-tables/"
    "manual-depth-of-field-tables-zeiss-aatma-lenses-meter.pdf"
)
_URL_CONFUSION = "https://en.wikipedia.org/wiki/Circle_of_confusion"
_URL_HYPERFOCAL = "https://en.wikipedia.org/wiki/Hyperfocal_distance"
_URL_PINHOLE = "https://en.wikipedia.org/wiki/Pinhole_camera"

_TABLE = Source(
    cite="Zeiss, Depth of Field Tables in Meter for ZEISS Aatma Lenses, Aatma 85 mm/T1.5",
    url=_URL_TABLES,
    quote="Zerstreuungskreisdurchmesser / circle of confusion: 0,025 mm … T-Blende / T-Stop 8 … Gravur / Engraving 10 m: "
    "von / from 7.846, bis / to 13.783",
)
_MACRO = Source(
    cite="H. H. Nasse, Depth of Field and Bokeh, Carl Zeiss, March 2010, p. 18, Makro-Planar 2/50",
    url=_URL_NASSE,
    quote="Total Depth-of-Field [cm] … 1: 50 … k=2: 29.5",
)
_MACRO_SPOT = Source(
    cite="H. H. Nasse, Depth of Field and Bokeh, Carl Zeiss, March 2010, p. 16",
    url=_URL_NASSE,
    quote="calculated for 35 mm format and circle of confusion diameter diagonal/1500.",
)
_HYPERFOCAL = Source(
    cite="Wikipedia, “Hyperfocal distance”, §Formula",
    url=_URL_HYPERFOCAL,
    quote="For the first definition, H = f²/(Nc) + f where H is the hyperfocal distance; f is the focal length of the "
    "lens; N is f-number (f/D for aperture diameter D); and c is the circle of confusion limit.",
)
_ENDLESS = Source(
    cite="Wikipedia, “Circle of confusion”, §Determining a circle of confusion diameter from the object field",
    url=_URL_CONFUSION,
    quote="And for the blur circle of an object at infinity when the focus distance is finite: "
    "c = fA/(S₁ − f) = f²/(N(S₁ − f)).",
)
_BETWEEN = Source(
    cite="Wikipedia, “Circle of confusion”, §Determining a circle of confusion diameter from the object field",
    url=_URL_CONFUSION,
    quote="c = |S₂ − S₁|/S₂ · f²/(N(S₁ − f)). This formula is exact for a simple paraxial thin lens",
)
_YOUNG = Source(
    cite="Wikipedia, “Pinhole camera”, §Selection of pinhole size",
    url=_URL_PINHOLE,
    quote="Another optimum pinhole size, proposed by Young (1971), uses the Fraunhofer approximation of the diffraction "
    "pattern behind a circular aperture, resulting in: d = √2.44 √(fλ) = 1.562 √(fλ) … For f = 50 mm the optimal "
    "diameter is 0.259 mm.",
)
_FORMATS = Source(
    cite="H. H. Nasse, Depth of Field and Bokeh, Carl Zeiss, March 2010, p. 10",
    url=_URL_NASSE,
    quote="Each line of this table contains the equivalent f-numbers that have the same depth of filed figures with the "
    'same angular fields. … aperture values are rounded to half-stops … 1/2.5": 1.4 … 35mm: 8',
)

#: The diagonal of 36 × 24 mm over 1500, Nasse's sharp spot.
_SPOT_MM = math.hypot(36, 24) / 1500
_FAR = engine.Shot(focal_mm=85.0, stop=6, focus_m=10.0, sharp_mm=0.025)
_NEAR = engine.Shot(focal_mm=50.0, focus_m=2.55, sharp_mm=_SPOT_MM)
_START: dict[str, float | str] = {
    "camera": "large",
    "glass": "in",
    "focal_mm": 85.0,
    "stop": 2.0,
    "focus_m": 2.0,
    "back_m": 5.0,
    "sharp_mm": 0.03,
}


def _setting(**values: float | str) -> dict[str, float | str]:
    return {**_START, **values}


def _depth_cm(shot: engine.Shot) -> float:
    f = engine.figures(shot)
    return 100 * ((f.far_m or math.inf) - (f.near_m or 0.0))


CASES: tuple[Case, ...] = (
    Case(
        key="table",
        unit="m",
        # The table's own entry, to a millimetre.
        expected=lambda: 13.783,
        measured=lambda: engine.figures(_FAR).far_m or 0.0,
        tolerance=1e-3,
        sources=(_TABLE,),
        setting=_setting(stop=6.0, focus_m=10.0, sharp_mm=0.025),
    ),
    Case(
        key="macro",
        unit="cm",
        # The table's own entry; 1:50 is 51 focal lengths away: 51 · 50 mm = 2.55 m.
        expected=lambda: 29.5,
        measured=lambda: _depth_cm(_NEAR),
        tolerance=5e-3,
        sources=(_MACRO, _MACRO_SPOT),
        setting=_setting(focal_mm=50.0, focus_m=2.55, sharp_mm=_SPOT_MM),
    ),
    Case(
        key="hyperfocal",
        unit="m",
        # 50²/(8 · 0.03) + 50 = 10 467 mm.
        expected=lambda: (50**2 / (8 * 0.03) + 50) / 1000,
        measured=lambda: engine.figures(engine.Shot(focal_mm=50.0, stop=6)).hyperfocal_m or 0.0,
        tolerance=1e-9,
        sources=(_HYPERFOCAL,),
        setting=_setting(focal_mm=50.0, stop=6.0),
    ),
    Case(
        key="lamps",
        unit="mm",
        # 85²/(2 · (2000 − 85)) = 1.886 mm for the endlessly far, times 28/30 for 30 m: 1.761 mm.
        expected=lambda: 85**2 / (2 * (2000 - 85)) * (30_000 - 2000) / 30_000,
        measured=lambda: engine.figures(engine.Shot()).spots[3].ray_mm,
        tolerance=1e-9,
        sources=(_ENDLESS, _BETWEEN),
        setting=_setting(),
    ),
    Case(
        key="pinhole",
        unit="mm",
        # √(2.44 · 50 mm · 550 nm) = 0.259 mm, for something endlessly far; the page's person at 100 m.
        expected=lambda: math.sqrt(2.44 * 50 * 550e-6),
        measured=lambda: (
            50
            / (engine.figures(engine.Shot(glass="out", focal_mm=50.0, stop=15, back_m=100.0)).best_number or math.inf)
        ),
        tolerance=1e-3,
        sources=(_YOUNG,),
        setting=_setting(glass="out", focal_mm=50.0, stop=15.0, back_m=100.0),
    ),
    Case(
        key="phone",
        unit="",
        # The table's 8, a half-stop's rounding: 1.4 · 40/6.6 = 8.5.
        expected=lambda: 8.0,
        measured=lambda: engine.figures(engine.Shot(camera="phone", stop=1)).equal_number,
        tolerance=0.1,
        sources=(_FORMATS,),
        setting=_setting(camera="phone", stop=1.0),
    ),
)
