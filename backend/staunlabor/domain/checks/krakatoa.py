"""The bang that came by seven times, checked: Krakatoa to Kew on the great circle and the wave's first passage over Mauritius,
against Strachey's tables in the Royal Society's report of 1888; how long a round took the outward wave and how long the
returning one, against his means over the European stations; the second way of 2022, round the back of the earth to
Hohenpeissenberg, against the German weather service's; and the ring's length a twelfth of the way round (derived), against
the 60th parallel's.

The report was read from the scan at the Internet Archive, its tables from the pictures of the pages, since the scan's text has
errors in them (it gives Kew's seventh passage as 124 h 15, the page has 124 h 10). The task's "about 310 m/s" stands in
Matoza and others (Science 2022) as the mean speed of sound of the lower atmosphere; Wikipedia's 1,086 km/h (302 m/s) for
1883 is slower than every mean Strachey gives (10.23, 9.89, 10.47, 10.35 degrees an hour) and is not used.

There is no time loop: the page draws the browser port (``simulate/krakatoa.ts``), held to this engine by
``simulate/cases``. What is measured here is the engine's :func:`figures` and :func:`ring_km`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import atmospheric_pulse as engine

_REPORT = "R. Strachey, “On the air waves and sounds caused by the eruption of Krakatoa in August, 1883”, in G. J. Symons (ed.), "
_REPORT += "The Eruption of Krakatoa, and Subsequent Phenomena (London 1888), "
_SCAN = "https://archive.org/details/eruptionofkrakat00roya/page/"

_TABLE_II = Source(
    cite=_REPORT + "p. 62, Table II",
    url=_SCAN + "62/mode/1up",
    quote="Distance in Degrees of a Great Circle from Krakatoa. Direct. … Mauritius 48 29 … Kew 104 32",
)
_SPEED = Source(
    cite=_REPORT + "p. 68 (V is the wave's velocity, d and t the stations' distances and times)",
    url=_SCAN + "68/mode/1up",
    quote="V = … = 10·31 degrees, or 713 English miles per hour.",
)
_FIRST = Source(
    cite=_REPORT + "p. 68, Table V: distance in degrees, time of passage, observed and reckoned interval, h",
    url=_SCAN + "68/mode/1up",
    quote="Mauritius 48·48 8·28 4·74 4·70",
)
_OUT = Source(
    cite=_REPORT + "p. 73",
    url=_SCAN + "73/mode/1up",
    quote="The average velocity in the same direction between the first and third passages, over twenty-seven of the same "
    "stations, during which the wave completed the circuit of the earth, was reduced to 9°·89 per hour; the mean time "
    "occupied in the passage being 36 hrs. 24 mins.",
)
_BACK = Source(
    cite=_REPORT + "p. 73",
    url=_SCAN + "73/mode/1up",
    quote="for twenty-four stations the mean velocity between the second and fourth passages, during which also the circuit of "
    "the earth was completed, is 10°·35 per hour, the mean time occupied being 34 hrs. 46 mins.",
)
_DWD = Source(
    cite="Deutscher Wetterdienst, “Vulkan Hunga Tonga: Messgeräte des Deutschen Wetterdienstes erfassen Druckwelle”, "
    "Thema des Tages, 22.01.2022 (wetterdienst.de)",
    url="https://www.wetterdienst.de/Deutschlandwetter/Thema_des_Tages/4824/"
    "vulkan-hunga-tonga-messgeraete-des-deutschen-wetterdienstes-erfassen-druckwelle",
    quote="Nimmt man den Erdumfang von 40.000 Kilometern, erhält man die Entfernungen vom Vulkan zum Hohen Peißenberg mit "
    "etwa 23.100 km",
)
_PARALLEL = Source(
    cite="Wikipedia, “Circle of latitude”",
    url="https://en.wikipedia.org/wiki/Circle_of_latitude",
    quote="Their length can be calculated by a common sine or cosine function. For example, the 60th parallel north or south is "
    "half as long as the Equator (disregarding Earth's minor flattening by 0.335%), stemming from cos(60°)=0.5.",
)
_RADIUS = Source(
    cite="Wikipedia, “Earth radius”",
    url="https://en.wikipedia.org/wiki/Earth_radius",
    quote="The globally averaged value is 6371 kilometres (3959 mi) with a 0.3% variability (±10 km)",
)

#: The earth's round, from the source's radius, km; a degree of it an hour is so many m/s.
_ROUND_KM = 2 * math.pi * 6371
_M_S_PER_DEG_H = _ROUND_KM / 360 / 3.6
#: Strachey's mean speeds round the earth: 9.89 degrees an hour outward, 10.35 returning, to a tenth of a metre per second.
_OUT_M_S = 9.89 * _M_S_PER_DEG_H
_BACK_M_S = 10.35 * _M_S_PER_DEG_H
_C = round((_OUT_M_S + _BACK_M_S) / 2, 1)
_W = round((_OUT_M_S - _BACK_M_S) / 2, 1)
#: The way after which the ring lies where the 60th parallel lies round a pole, 30 degrees, km.
_WAY_KM = _ROUND_KM / 12

_EUROPE = engine.Setup(speed_m_s=_C, wind_m_s=_W)
_MAURITIUS = engine.Setup(station="mauritius", speed_m_s=318.0)
_TONGA = engine.Setup(volcano="hunga", station="hohenpeissenberg")


def _setting(setup: engine.Setup, hours: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the setup and the clock."""
    return {
        "volcano": setup.volcano,
        "station": setup.station,
        "speed_m_s": setup.speed_m_s,
        "wind_m_s": setup.wind_m_s,
        "hours": hours,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="distance",
        unit="°",
        # 104° 32′ in the table.
        expected=lambda: 104 + 32 / 60,
        measured=lambda: engine.figures(engine.Setup()).away_deg,
        # The table is in whole minutes of arc and gives 1′ less than its own positions do.
        tolerance=3e-4,
        sources=(_TABLE_II,),
        setting=_setting(engine.Setup()),
    ),
    Case(
        key="first",
        unit="h",
        # 48.48° at 10.31° an hour: 4.70 h; the barometer showed 4.74 h.
        expected=lambda: 48.48 / 10.31,
        measured=lambda: engine.figures(_MAURITIUS).passages_h[0],
        # The page's speed in whole m/s, and 4′ between the table's distance and the ball's.
        tolerance=3e-3,
        sources=(_SPEED, _FIRST),
        setting=_setting(_MAURITIUS, 4.7),
    ),
    Case(
        key="round",
        unit="h",
        # 36 h 24 min.
        expected=lambda: 36 + 24 / 60,
        measured=lambda: engine.figures(_EUROPE).round_out_h,
        # The source's speed has three figures, its time is a mean in whole minutes.
        tolerance=1e-3,
        sources=(_OUT, _RADIUS),
        setting=_setting(_EUROPE, 36.4),
    ),
    Case(
        key="back",
        unit="h",
        # 34 h 46 min.
        expected=lambda: 34 + 46 / 60,
        measured=lambda: engine.figures(_EUROPE).round_back_h,
        # As above.
        tolerance=1e-3,
        sources=(_BACK, _RADIUS),
        setting=_setting(_EUROPE, 34.8),
    ),
    Case(
        key="second_way",
        unit="km",
        expected=lambda: 23_100.0,
        measured=lambda: engine.figures(_TONGA).back_km,
        # The source rounds to 100 km: at most 50 of 23 100.
        tolerance=2.2e-3,
        sources=(_DWD,),
        setting=_setting(_TONGA, 20.5),
    ),
    Case(
        key="ring",
        unit="km",
        # Half of 2π · 6371 km: 20 015 km.
        expected=lambda: _ROUND_KM / 2,
        measured=lambda: engine.ring_km(_WAY_KM),
        # sin 30° against a half: rounding only.
        tolerance=1e-9,
        sources=(_PARALLEL, _RADIUS),
        derived=True,
        setting=_setting(engine.Setup(), _WAY_KM / (3.6 * 313.0)),
    ),
)
