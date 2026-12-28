"""Steering eight minutes late, checked against two published distances of Mars at its nearest and the Moon's light time. How far a rover
drives blind, how slowly it would have to creep and what stopping and looking costs are derived: no source works them out for a rover.

The expected values are the sources', or their numbers worked by hand, never the engine's. Read: the parts quoted; of A. Rankin's paper the
speeds and the way the drives are planned, of J. H. Black's thesis the abstract and the passage on Ferrell. The task's Wikipedia article
"Mars rover" says nothing of the delay; "Speed of light" gives it as between 4 and 24 minutes, "Teleoperation" tells of move and wait.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import signal_delay as engine

_ALPO = Source(
    cite="J. D. Beish, “The 2026–2027 Aphelic Apparition of Mars”, Association of Lunar and Planetary Observers",
    url="https://alpo-astronomy.org/jbeish/2027_MARS.htm",
    quote="on February 20 (65.5° Ls) with an apparent planetary disk diameter of 13.8’’ at a distance of 0.6779190 astronomical units (AU) or "
    "63,016,511 miles (101,415,244 km).",
)
_TABLE = Source(
    cite="C. Seligman, “Oppositions of Mars, 1995 – 2037”, Online Astronomy eText",
    url="https://cseligman.com/text/planets/marsoppositions.htm",
    quote="Date of Closest Encounter … Sep 11 2035 … Closest Distance (AUs / Millions of Miles) … 0.38041 / 35.4",
)
_MOON = Source(
    cite="Wikipedia, “Moon”",
    url="https://en.wikipedia.org/wiki/Moon",
    quote="Semi-major axis 384399 km (1.28 ls; 1/389 AU; 1 LD)",
)
_LIGHT = Source(
    cite="Wikipedia, “Speed of light”",
    url="https://en.wikipedia.org/wiki/Speed_of_light",
    quote="It would then take a further 4–24 minutes for commands to travel from Earth to Mars.",
)
_SPEED = Source(
    cite="A. Rankin et al., “Perseverance Rapid Traverse Campaign”, IEEE Aerospace Conference (2023)",
    url="https://www-robotics.jpl.nasa.gov/media/documents/2023-rapid-traverse.pdf",
    quote="the maximum drive speed of 4.2 cm/s on Perseverance is the result of fixed gear ratios chosen to maximize climbing capability rather "
    "than speed",
)
_WAIT = Source(
    cite="J. H. Black, “Factorial Study of Remote Manipulation with Transmission Time Delay”, thesis, MIT (1970), NASA",
    url="https://ntrs.nasa.gov/citations/19710009659",
    quote="Ferrell's conclusion that completion time with delay was linearly proportional to the number of waits for feedback was confirmed",
)
#: Light's time for the two published distances, s.
_LATE_2027 = 101_415_244 / 299_792.458
_LATE_2035 = 0.38041 * 149_597_870.7 / 299_792.458
#: 20 February 2027 and 11 September 2035, in days from noon of 1 January 2000.
_FEB_2027 = 9912
_SEP_2035 = 13037


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    return {"place": "mars", "day": 9856, "speed_cm_s": 4.2, "sight_m": 15.0, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="near2027",
        unit="10⁶ km",
        expected=lambda: 101.415244,
        measured=lambda: engine.figures(engine.Setup(day=_FEB_2027)).distance_mkm,
        # JPL's elements are approximate, and the page counts in whole days.
        tolerance=2e-4,
        sources=(_ALPO,),
        setting=_setting(day=_FEB_2027),
    ),
    Case(
        key="near2035",
        unit="au",
        expected=lambda: 0.38041,
        measured=lambda: engine.figures(engine.Setup(day=_SEP_2035)).distance_mkm / 149.5978707,
        # As above.
        tolerance=2e-4,
        sources=(_TABLE,),
        setting=_setting(day=_SEP_2035),
    ),
    Case(
        key="moon",
        unit="s",
        expected=lambda: 1.28,
        measured=lambda: engine.figures(engine.Setup(place="moon")).one_way_s,
        # Three digits.
        tolerance=0.004,
        sources=(_MOON,),
        setting=_setting(place="moon"),
    ),
    Case(
        key="blind",
        unit="m",
        expected=lambda: 0.042 * 2 * _LATE_2027,
        measured=lambda: engine.figures(engine.Setup(day=_FEB_2027)).blind_m,
        # The distance's.
        tolerance=2e-4,
        sources=(_SPEED, _LIGHT, _ALPO),
        derived=True,
        setting=_setting(day=_FEB_2027),
    ),
    Case(
        key="limit",
        unit="cm/s",
        expected=lambda: 100 * 15 / (2 * _LATE_2035),
        measured=lambda: engine.figures(engine.Setup(day=_SEP_2035)).limit_cm_s,
        # The distance's.
        tolerance=2e-4,
        sources=(_TABLE, _LIGHT),
        derived=True,
        setting=_setting(day=_SEP_2035),
    ),
    Case(
        key="stopgo",
        unit="m/h",
        # Four legs of 15 m, four waits.
        expected=lambda: 3600 * 60 / (60 / 0.042 + 4 * 2 * _LATE_2027),
        measured=lambda: engine.figures(engine.Setup(day=_FEB_2027)).ways.stopgo_m_h,
        # The distance's.
        tolerance=2e-4,
        sources=(_WAIT, _SPEED, _ALPO),
        derived=True,
        setting=_setting(day=_FEB_2027),
    ),
)
