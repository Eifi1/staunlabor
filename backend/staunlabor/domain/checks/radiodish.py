"""A telescope as large as the earth, checked: the finest wave and the longest distance of the five places that watched M87
in April 2017, against what the Event Horizon Telescope printed; ten pairs from five dishes; the South Pole that never
sees M87; and, derived, how far apart Chile and Spain stand as M87 sees them, and how often both see it at once.

The row named three articles of Wikipedia. The numbers come from closer by: the collaboration's papers I, II and IV of
2019, which print the places, the longest distance and the resolution. The array here watches down to 10° above the
horizon, the real one stopped a little sooner, so its longest distance is a little shorter.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import aperture_synthesis as engine

_SERIES = "First M87 Event Horizon Telescope Results"

_FINEST = Source(
    cite=f"Event Horizon Telescope Collaboration, “{_SERIES}. IV”, ApJL 875 (2019) L4, Table 1",
    url="https://arxiv.org/abs/1906.11241",
    quote="Minimum Fringe Spacing 1/|u|max (All Baselines) … April 5–11 … 24.8",
)
_LONGEST = Source(
    cite=f"Event Horizon Telescope Collaboration, “{_SERIES}. I”, ApJL 875 (2019) L1, §3",
    url="https://arxiv.org/abs/1906.11238",
    quote="Baseline lengths ranged from 160 m to 10,700 km toward M87*, resulting in an array with a theoretical "
    "diffraction-limit resolution of ∼25 μas",
)
_PAIRS = Source(
    cite="Wikipedia, “Aperture synthesis”, §Technical issues",
    url="https://en.wikipedia.org/wiki/Aperture_synthesis",
    quote="The number of baselines (nb) for an array of n telescopes is given by nb=(n2 − n)/2.",
)
_POLE = Source(
    cite="A. Eichhorn, R. Gold, A. Held, “Horizonless spacetimes as seen by present and next-generation Event Horizon "
    "Telescope arrays”, arXiv:2205.14883, appendix A",
    url="https://arxiv.org/abs/2205.14883",
    quote="note that the location of the South Pole Telescope (SP) prohibits any contributing baseline to an M87∗ "
    "observation",
)
_PLACES = Source(
    cite=f"Event Horizon Telescope Collaboration, “{_SERIES}. II”, ApJL 875 (2019) L2, Table 2",
    url="https://arxiv.org/abs/1906.11239",
    quote="Geocentric coordinates with X pointing to the Greenwich meridian, Y pointing 90° away in the equatorial plane "
    "(eastern longitudes have positive Y), and positive Z",
)
_PROJECTED = Source(
    cite=f"Event Horizon Telescope Collaboration, “{_SERIES}. IV”, ApJL 875 (2019) L4, §2.1",
    url="https://arxiv.org/abs/1906.11241",
    quote="The interferometer samples a spatial frequency of the image given by the vector baseline bij joining the "
    "sites, projected orthogonal to the line of sight and measured in wavelengths",
)
_M87 = Source(
    cite="Wikipedia, “Messier 87”",
    url="https://en.wikipedia.org/wiki/Messier_87",
    quote="Declination +12° 23′ 28.0439″",
)

_FIVE = "chile hawaii mexico arizona spain"
#: By hand: M87's declination, the Greenwich hour angle at the start, −0.3 h, and the earth's turn, deg an hour.
_DEC = math.radians(12.39)
_START = math.radians(-4.5)
_TURN = 360 / 23.9345
_CHILE = (2225.0613, -5440.0617, -2481.6812)
_SPAIN = (5088.9678, -301.6812, 3825.0122)


def _measured(places: str, hours: float) -> engine.Figures:
    watch = engine.Watch(tuple(places.split()), hours)
    return engine.figures(watch, engine.picture(watch))


def _apart() -> float:
    """What is left of the straight line between two places once its share along the line of sight is taken off."""
    sight = (math.cos(_DEC) * math.cos(_START), -math.cos(_DEC) * math.sin(_START), math.sin(_DEC))
    line = [b - a for a, b in zip(_CHILE, _SPAIN, strict=True)]
    along = sum(a * b for a, b in zip(line, sight, strict=True))
    return math.sqrt(sum(a * a for a in line) - along * along)


def _shared() -> float:
    """Chile has M87 10° up from the start; Spain keeps it there for the hour angle cos t = (sin 10° − sin φ·sin δ)/
    (cos φ·cos δ) past its own south. One measurement at the start and one every quarter of an hour."""
    x, y, z = _SPAIN
    latitude, longitude = math.atan2(z, math.hypot(x, y)), math.atan2(y, x)
    least = math.sin(math.radians(10)) - math.sin(latitude) * math.sin(_DEC)
    past = math.acos(least / (math.cos(latitude) * math.cos(_DEC)))
    return math.floor(math.degrees(past - longitude - _START) / _TURN / 0.25) + 1


def _setting(places: str, hours: float) -> dict[str, float | str]:
    return {"places": places, "hours": hours, "wave_mm": 1.3, "scene": "ring"}


CASES: tuple[Case, ...] = (
    Case(
        key="finest",
        unit="µas",
        expected=lambda: 24.8,
        measured=lambda: _measured(_FIVE, 12.0).finest_uas or 0.0,
        tolerance=0.02,
        sources=(_FINEST, _PLACES),
        setting=_setting(_FIVE, 12.0),
    ),
    Case(
        key="longest",
        unit="km",
        expected=lambda: 10700.0,
        measured=lambda: _measured(_FIVE, 12.0).longest_km,
        tolerance=0.03,
        sources=(_LONGEST, _PLACES),
        setting=_setting(_FIVE, 12.0),
    ),
    Case(
        key="pairs",
        unit="",
        expected=lambda: (5**2 - 5) / 2,
        measured=lambda: float(_measured(_FIVE, 5.5).pairs),
        tolerance=1e-9,
        sources=(_PAIRS,),
        setting=_setting(_FIVE, 5.5),
    ),
    Case(
        key="pole",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: float(_measured("chile pole", 3.0).measured),
        tolerance=1e-9,
        sources=(_POLE,),
        setting=_setting("chile pole", 3.0),
    ),
    Case(
        key="apart",
        unit="km",
        expected=_apart,
        measured=lambda: _measured("chile spain", 0.0).longest_km,
        tolerance=1e-6,
        sources=(_PROJECTED, _PLACES, _M87),
        setting=_setting("chile spain", 0.0),
        derived=True,
    ),
    Case(
        key="shared",
        unit="",
        expected=_shared,
        measured=lambda: float(_measured("chile spain", 12.0).measured),
        tolerance=1e-9,
        sources=(_PLACES, _M87),
        setting=_setting("chile spain", 12.0),
        derived=True,
    ),
)
