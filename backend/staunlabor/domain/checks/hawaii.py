"""The island drifts away, checked: the speed a line through the islands' ages gives,
for the Hawaiian chain, for all of it and for the Emperor chain alone, against the
authors' own regressions of the same table; the line held to pass through Kilauea; the
satellites' speed of Mauna Kea; and how far Midway lies from Kilauea on the map.

The table and the regressions were read in the U.S. Geological Survey's scan of Clague and
Dalrymple's paper (1987), which has no text layer: the quotes are typed from the pictures
of pp. 5, 16 and 18, and that the regressions come out again checks the typing. Their
weighted fit ("York 2", 9.2 and 8.6 cm a year) is not computed here. The Nevada Geodetic
Laboratory renews its file every week; the line quoted is that of 2026-12-23. Parsons and
Sclater's depth of the sea floor was dropped: the paper itself says that the islands sink
faster than that.

The page draws the browser port (``simulate/hawaii.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hotspot_track as engine

_PAPER = (
    "D. A. Clague & G. B. Dalrymple, “The Hawaiian-Emperor Volcanic Chain, Part I: Geologic Evolution”, "
    "U.S. Geological Survey Professional Paper 1350, 1987"
)
_URL_PAPER = "https://pubs.usgs.gov/pp/1987/1350/pdf/pp1350_vol1.pdf"

_METHOD = Source(
    cite=f"{_PAPER}, Table 1.5, p. 18",
    url=_URL_PAPER,
    quote="Rates are in centimeters per year. Intercept, in kilometers, and correlation coefficient, r, given in "
    "parentheses where relevant. Simple regression is of age on distance, unweighted data",
)


def _rate(row: str) -> Source:
    return Source(cite=f"{_PAPER}, Table 1.5, p. 18", url=_URL_PAPER, quote=row)


_AGES = Source(
    cite=f"{_PAPER}, Table 1.4, p. 16",
    url=_URL_PAPER,
    quote="Distance from Kilauea along trend of chain (km) … Best K-Ar age (Ma) … Kauai 519 5.1±0.20 … "
    "Midway 2,432 27.7±0.6",
)
_MKEA = Source(
    cite="Nevada Geodetic Laboratory, MIDAS velocities in the frame IGS14, read on 2026-12-23",
    url="https://geodesy.unr.edu/velocities/midas.IGS14.txt",
    quote="MKEA MIDAS5 1996.7693 2024.7091 27.9398  9796  8523  12987  -0.062696   0.035177  -0.001647  "
    "0.000170 0.000146 0.000440",
)
_COLUMNS = Source(
    cite="Nevada Geodetic Laboratory, README on MIDAS Velocity fields",
    url="https://geodesy.unr.edu/velocities/midas.readme.txt",
    quote="column 9-11 - east, north, up mode velocities (m/yr)",
)
_MIDWAY = Source(
    cite="Wikipedia, “List of volcanoes in the Hawaiian–Emperor seamount chain”",
    url="https://en.wikipedia.org/wiki/List_of_volcanoes_in_the_Hawaiian%E2%80%93Emperor_seamount_chain",
    quote="Kīlauea … 19°25′N 155°17′W … Midway Atoll … 28°12′N 177°21′W",
)


def _setting(reach: str, speed: float, azimuth: float, turn: float = 0.0) -> dict[str, float | str]:
    return {"reach": reach, "speed_mm_yr": speed, "azimuth_deg": azimuth, "turn_deg": turn}


def _midway_km() -> float:
    """From Kilauea to Midway on the map, km."""
    place = next(v for v in engine.VOLCANOES if v.name == "Midway")
    if place.lat is None or place.lon is None:
        raise ValueError("Midway has a place on the map")
    return math.hypot(*engine.on_map(place.lat, place.lon))


CASES: tuple[Case, ...] = (
    Case(
        key="chain",
        unit="mm/a",
        expected=lambda: 86.0,
        measured=lambda: engine.line("hawaiian").speed_mm_yr,
        # 8.6 cm a year: rounded to the millimetre.
        tolerance=0.006,
        sources=(_rate("Hawaiian … table 1.4 (maximum ages) … 8.6±0.3 (102, 0.985)"), _METHOD, _AGES),
        setting=_setting("hawaiian", 86.0, 299.0),
    ),
    Case(
        key="through",
        unit="mm/a",
        expected=lambda: 91.0,
        measured=lambda: engine.line("hawaiian").through_mm_yr,
        tolerance=0.006,
        sources=(_rate("Hawaiian … table 1.4 (maximum ages) … Forced through origin … 9.1±0.2"), _METHOD, _AGES),
        setting=_setting("hawaiian", 91.0, 299.0),
    ),
    Case(
        key="whole",
        unit="mm/a",
        expected=lambda: 78.0,
        measured=lambda: engine.line("whole").speed_mm_yr,
        # Their own error, ±0.2 in 7.8: which age they gave Kilauea is not said.
        tolerance=0.026,
        sources=(_rate("Hawaiian-Emperor … table 1.4 … 7.8±0.2 (175, 0.992)"), _METHOD, _AGES),
        setting=_setting("whole", 78.0, 298.0, 78.0),
    ),
    Case(
        key="emperor",
        unit="mm/a",
        expected=lambda: 65.0,
        measured=lambda: engine.line("emperor").speed_mm_yr,
        tolerance=0.008,
        sources=(_rate("Emperor … table 1.4 … 6.5±0.8"), _METHOD, _AGES),
        setting=_setting("whole", 65.0, 298.0, 78.0),
    ),
    Case(
        key="satellite",
        unit="mm/a",
        # √(62.696² + 35.177²) = √5168.2, by hand.
        expected=lambda: 71.89,
        measured=lambda: engine.satellite("MKEA")[0],
        tolerance=0.0001,
        sources=(_MKEA, _COLUMNS),
        setting=_setting("hawaiian", 72.0, 299.0),
        derived=True,
    ),
    Case(
        key="midway",
        unit="km",
        expected=lambda: 2432.0,
        measured=_midway_km,
        # The table measures along the row, the map straight across.
        tolerance=0.01,
        sources=(_AGES, _MIDWAY),
        setting=_setting("hawaiian", 88.0, 299.0),
    ),
)
