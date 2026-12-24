"""The long waves that come first, checked: Wikipedia's swell of 15 s from 10,000 km
off after 10 days, and its 14 s swell 17 hours later; the 13,500 km Walter Munk drew
from waves that fell from 19 to 14 s in 4 days; the speed of a set of waves, half a
crest's, read off the two waves the page lays on top of each other; Wikipedia's set of
11½ waves in time and 5¾ in space; and the day of the storm from two rounded readings
at the beach (derived).

The task's references were written from memory. Munk, Miller, Snodgrass and Barber
(1963) was read in its abstract only (through OpenAlex; the reprint of 2013 stands
behind a bot check at PMC). The numbers from Guadalupe Island are from the slides of a
talk by Munk and Pendarvis at the University of California, San Diego.

The page draws the browser port (``simulate/swell.ts``), held to this engine by
``engine-cases.json``; what is measured here is the engine's :func:`figures`. The
expected values are the sources' numbers or formulas worked by hand, never the
engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import wave_dispersion as engine

_URL_SWELL = "https://en.wikipedia.org/wiki/Swell_(ocean)"
_URL_WAVES = "https://en.wikipedia.org/wiki/Dispersion_(water_waves)"

_TEN_DAYS = Source(
    cite="Wikipedia, “Swell (ocean)”, on swell dispersion",
    url=_URL_SWELL,
    quote="For a storm located 10,000 km away, swells with a period T=15 s will arrive 10 days after the storm, "
    "followed by 14 s swells another 17 hours later, and so forth.",
)
_ISLAND = Source(
    cite="W. Munk with C. Pendarvis, “Where the Swell Begins”, slides, University of California, San Diego",
    url="https://topex.ucsd.edu/ps/munk.pdf",
    quote="Early long waves 19s followed by 4 days of shorter 14s waves. In our case the decrease from 19s waves to 14s "
    "waves in 4 days is consistent with an incredible source distance of 13,500 km. The Pacific Ocean is big, but not "
    "that big!",
)
_ORIGIN = Source(
    cite="W. H. Munk, G. R. Miller, F. E. Snodgrass, N. F. Barber, “Directional recording of swell from distant "
    "storms”, Phil. Trans. R. Soc. Lond. A 255, 505 (1963), abstract",
    url="https://doi.org/10.1098/rsta.1963.0011",
    quote="power spectra of ocean waves and swell off Pendeen and Perranporth in north Cornwall (Barber & Ursell 1948). … "
    "Storms generate a broad spectrum of frequencies; the low frequencies are associated with the largest group "
    "velocity and accordingly are the first to arrive at distant stations. The time rate of increase in the frequency "
    "of peaks determines the distance and time of origin. In this way Barber & Ursell were able to identify the "
    "dispersive arrivals with a low pressure area in the North Atlantic, a tropical storm off Florida, and a storm off "
    "Cape Horn, at distances of 1200, 2800, and 6000 miles, respectively, from the Cornish stations.",
)
_HEARD = Source(
    cite="W. Munk with C. Pendarvis, “Where the Swell Begins”, slides, University of California, San Diego",
    url="https://topex.ucsd.edu/ps/munk.pdf",
    quote="The storm of 8 October 1959 from direction 215° came from a distance of 15,100 km, placing the source at near "
    "Heard Island in the Indian Ocean.",
)
_HALF = Source(
    cite="Wikipedia, “Dispersion (water waves)”, §Group velocity",
    url=_URL_WAVES,
    quote="In deep water, the group velocity is equal to half the phase velocity",
)
_PHASE = Source(
    cite="Wikipedia, “Dispersion (water waves)”, the table, deep water",
    url=_URL_WAVES,
    quote="c_p = λ/T = ω/k … √(g/k) = g/ω = g/(2π) T",
)
_SET = Source(
    cite="Wikipedia, “Dispersion (water waves)”, §Group velocity, the figure of a wave group",
    url=_URL_WAVES,
    quote="For the shown case, a bichromatic group of gravity waves on the surface of deep water, the group velocity is "
    "half the phase velocity. In this example, there are 5 3/4 waves between two wave group nodes in space, while there "
    "are 11 1/2 waves between two wave group nodes in time.",
)

_FAR = engine.Setup(distance_km=10_000.0, days=10.0, longest_s=15.0)
#: When 14 s swell comes over 10,000 and 14,350 km, days: 4π·X/(g·T) worked by hand.
_LATER = engine.Setup(distance_km=10_000.0, days=4 * math.pi * 1e7 / (9.81 * 14) / 86_400, gap_h=17.0)
_GUADALUPE = engine.Setup(distance_km=14_350.0, days=4 * math.pi * 1.435e7 / (9.81 * 14) / 86_400, gap_h=96.0)
_SETS = engine.Setup(period_s=14.0, set_waves=11.5)
_START = engine.Setup()


def _reckoned(s: engine.Setup) -> engine.Reckoned:
    found = engine.figures(s).reckoned
    if found is None:
        raise ValueError("the case needs two readings")
    return found


def _ocean(s: engine.Setup) -> dict[str, float | str]:
    """What "Set it up" sets: the ocean, the storm's distance, the day, the longest swell, the hours between."""
    return {
        "view": "ocean",
        "distance_km": s.distance_km,
        "days": s.days,
        "longest_s": s.longest_s,
        "gap_h": s.gap_h,
    }


def _set(s: engine.Setup) -> dict[str, float | str]:
    """What "Set it up" sets: the set close up, its period and its waves."""
    return {"view": "set", "period_s": s.period_s, "set_waves": s.set_waves}


CASES: tuple[Case, ...] = (
    Case(
        key="tendays",
        unit="d",
        # The source's 10 days.
        expected=lambda: 10.0,
        measured=lambda: engine.figures(_FAR).first_d,
        # The source rounds to whole days; its own formula gives 9.88.
        tolerance=0.015,
        sources=(_TEN_DAYS,),
        setting=_ocean(_FAR),
    ),
    Case(
        key="later",
        unit="s",
        # The source's 15 s, 17 hours before the 14 s swell.
        expected=lambda: 15.0,
        measured=lambda: _reckoned(_LATER).early_s,
        # Read to a tenth of a second, as the page shows it.
        tolerance=0.005,
        sources=(_TEN_DAYS,),
        setting=_ocean(_LATER),
    ),
    Case(
        key="guadalupe",
        unit="km",
        # The source's 13,500 km.
        expected=lambda: 13_500.0,
        measured=lambda: _reckoned(_GUADALUPE).km or 0.0,
        # The source's figures are probably rounded (it does not say): 3 days and 18 hours would give its distance.
        tolerance=0.07,
        sources=(_ISLAND, _HEARD),
        setting=_ocean(_GUADALUPE),
    ),
    Case(
        key="half",
        unit="m/s",
        # Half of g·T/(2π), the sources' two sentences.
        expected=lambda: 9.81 / (2 * math.pi) * 14 / 2,
        measured=lambda: engine.figures(_SETS).set_ms,
        # Exact for two waves on ω² = g·k.
        tolerance=1e-9,
        sources=(_HALF, _PHASE),
        setting=_set(_SETS),
    ),
    Case(
        key="waves",
        unit="",
        # The source's 5¾.
        expected=lambda: 5.75,
        measured=lambda: engine.figures(_SETS).waves_seen,
        # The source halves 11½; the two waves themselves give 5.761.
        tolerance=0.003,
        sources=(_SET,),
        setting=_set(_SETS),
    ),
    Case(
        key="origin",
        unit="d",
        # The storm was 6 days ago: the page's own setting, which the readings must find again.
        expected=lambda: 6.0,
        measured=lambda: _reckoned(_START).days or 0.0,
        # The two periods are read to a tenth of a second: 14.8 and 12.4 instead of 14.83 and 12.36.
        tolerance=0.03,
        sources=(_ORIGIN,),
        setting=_ocean(_START),
        derived=True,
    ),
)
