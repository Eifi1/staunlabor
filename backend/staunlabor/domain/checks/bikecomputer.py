"""The bicycle's speedometer, checked: a maker of Bluetooth chips' formula for the speed from two clicks' time stamps; two
printed tables that give one tyre two circumferences; Sheldon Brown and John Allen's correction against a measured course; the
lowest speed CatEye gives its Velo 9, as the time between two clicks (derived); the counting's step of one whole click (derived);
and how long the display lags behind a bicycle that stands (derived).

The task's references, Wikipedia's "Cyclocomputer" and "Reed switch", hold and are quoted. Neither gives an error, a slowest speed
or a way to treat the silence between two clicks: those come from the tables, CatEye's page and Wikipedia's "Frequency". The
Bluetooth specification itself stood behind a challenge and was not read; Texas Instruments' guide gives its formula.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bicycle_computer as engine

_RULE = Source(
    cite="Wikipedia, “Cyclocomputer”, §Speed sensor",
    url="https://en.wikipedia.org/wiki/Cyclocomputer",
    quote="The sensor detects when the magnet passes once per rotation of the wheel and time stamps or time codes the revolution "
    "count. … Distance is determined by counting the number of rotations, which translates into the number of wheel "
    "circumferences passed. Speed is calculated from distance against elapsed time period using the circumference of the wheel "
    "and the time it took to make one rotation.",
)
_REED = Source(
    cite="Wikipedia, “Reed switch”, §Magnetic sensors",
    url="https://en.wikipedia.org/wiki/Reed_switch",
    quote="Speed sensors on bicycle wheels frequently use a reed switch to actuate briefly each time a magnet on the wheel "
    "passes the sensor.",
)
_TI = Source(
    cite="Texas Instruments, User guide SWRU580 (April 2021), §21.2 (CSCP demo application)",
    url="https://ti.com/document-viewer/lit/html/SWRU580/GUID-C1FFEC23-4A62-401F-A4A6-5E9D880A6BC5",
    quote="Speed[cm/(s/1024)] = (Difference in two successive Cumulative Wheel Revolution values * Wheel Circumference) / "
    "(Difference in two successive Last Wheel Event Time values) In order to receive Speed[km/h] we need to multiple the result "
    "with (3.6*1024/100)",
)
_CATEYE_TABLE = Source(
    cite="CatEye, FAQ, “Tire size is not listed in the chart”, table ETRTO, tire size, L (mm)",
    url="https://cateye.com/intl/support/qa_search/001772.html",
    quote="25-622 700x25C 2105 … 28-622 700x28C 2136",
)
_CATEYE_32 = Source(
    cite="CatEye, FAQ, “Tire size is not listed in the chart”, table ETRTO, tire size, L (mm)",
    url="https://cateye.com/intl/support/qa_search/001772.html",
    quote="32-622 700x32C 2155",
)
_WIKI_TABLE = Source(
    cite="Wikipedia (de), “Fahrradcomputer”, §Abrollumfang, Tabelle",
    url="https://de.wikipedia.org/wiki/Fahrradcomputer",
    quote="Folgende Werte können dabei als Orientierung gelten: … 25-622 | 700*25C | 2146",
)
_BROWN_CHART = Source(
    cite="S. Brown, J. Allen, “Cyclecomputer/GPS Calibration”, §Roll-out test for high accuracy",
    url="https://www.sheldonbrown.com/cyclecomputer-calibration.html",
    quote="Values read from a chart or derived from ISO/ETRTO numbers will generally be accurate to within one or two percent, "
    "which is good enough for most cyclists",
)
_BROWN_COURSE = Source(
    cite="S. Brown, J. Allen, “Cyclecomputer/GPS Calibration”, §Using a measured course to fine-tune your setting",
    url="https://www.sheldonbrown.com/cyclecomputer-calibration.html",
    quote="Divide the DPS or road distance by the cyclometer's mileage reading, then multiply your calibration number by the "
    "result to get a corrected calibration number.",
)
_VELO9 = Source(
    cite="CatEye, Velo 9 (CC-VL820), Tech Specs",
    url="https://cateye.com/intl/products/computers/CC-VL820/",
    quote="Current speed： 0.0 (4.0) ～199.9 km/h [0.0 (3.0) ～124.9 mph]",
)
_GATING = Source(
    cite="Wikipedia, “Frequency”, §Counting",
    url="https://en.wikipedia.org/wiki/Frequency",
    quote="If the number of counts is not very large, it is more accurate to measure the time interval for a predetermined number "
    "of occurrences, rather than the number of occurrences within a specified time. The latter method introduces a random error "
    "into the count of between zero and one count, so on average half a count. This is called gating error",
)

#: The speed at which a 2105 mm wheel takes 388 of the sensor's ticks, each a 1024th of a second, for a turn: 20.0 km/h.
_TICKS = 388
_TICK_KMH = 2.105 / (_TICKS / 1024) * 3.6


def _setting(**changed: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    start: dict[str, float | str] = {
        "speed_kmh": 20.0,
        "wheel_mm": 2105.0,
        "set_mm": 2105.0,
        "method": "time",
        "gate_s": 1.0,
    }
    return start | changed


def _corrected_mm() -> float:
    """The new calibration number after a measured 100 km on a 2136 mm wheel that the computer took for 2105 mm."""
    return 100 / engine.figures(engine.Setup(wheel_mm=2136.0)).per_100_km * 2105


def _lag_by_hand() -> float:
    """The start's stop reckoned backwards from the standstill. The way braked and cruised, in turns of 2.105 m counted from half
    a turn before the start, leaves a rest ``x`` after the last click; from rest backwards that took ``sqrt(2·x/a)``."""
    v = 20 / 3.6
    way = 4 * v + v * v / (2 * 2)
    rest = (way + 2.105 / 2) % 2.105
    return 2.105 / (4 / 3.6) - math.sqrt(2 * rest / 2)


def _lag() -> float:
    f = engine.figures(engine.Setup())
    return f.zero_s - f.stop_s


CASES: tuple[Case, ...] = (
    Case(
        key="ticks",
        unit="km/h",
        # One turn of 210.5 cm in 388 ticks: 210.5/388 · 3.6 · 1024/100 = 20.0 km/h.
        expected=lambda: 1 * 210.5 / _TICKS * (3.6 * 1024 / 100),
        measured=lambda: engine.moment(engine.Setup(speed_kmh=_TICK_KMH), 2.0).shown_kmh,
        # The same quotient from the engine's own clicks: rounding only.
        tolerance=1e-9,
        sources=(_TI, _RULE, _REED),
        setting=_setting(speed_kmh=_TICK_KMH),
    ),
    Case(
        key="tables",
        unit="%",
        # 2146 for 2105 mm: 1.95 % too much, within the "one or two percent".
        expected=lambda: 100 * (2146 - 2105) / 2105,
        measured=lambda: engine.figures(engine.Setup(set_mm=2146.0)).error_pct,
        # The same share by another hand.
        tolerance=1e-9,
        sources=(_CATEYE_TABLE, _WIKI_TABLE, _BROWN_CHART),
        setting=_setting(set_mm=2146.0),
    ),
    Case(
        key="course",
        unit="mm",
        expected=lambda: 2136.0,
        measured=_corrected_mm,
        # The correction gives the wheel's own circumference back: rounding only.
        tolerance=1e-9,
        sources=(_BROWN_COURSE, _CATEYE_TABLE),
        setting=_setting(wheel_mm=2136.0),
    ),
    Case(
        key="slowest",
        unit="s",
        # 2.155 m at 4.0 km/h: 1.94 s.
        expected=lambda: 2.155 * 3600 / 4000,
        measured=lambda: engine.figures(engine.Setup(speed_kmh=4.0, wheel_mm=2155.0, set_mm=2155.0)).patience_s,
        # The same quotient by another hand.
        tolerance=1e-9,
        sources=(_VELO9, _CATEYE_32, _RULE),
        derived=True,
        setting=_setting(speed_kmh=4.0, wheel_mm=2155.0, set_mm=2155.0),
    ),
    Case(
        key="whole",
        unit="km/h",
        # One click more in a second is 2.105 m more in a second: 7.578 km/h.
        expected=lambda: 2.105 * 3600 / 1000,
        measured=lambda: engine.figures(engine.Setup(method="count")).step_kmh,
        tolerance=1e-9,
        sources=(_GATING, _RULE),
        derived=True,
        setting=_setting(method="count"),
    ),
    Case(
        key="standstill",
        unit="s",
        # The last click 1.23 s before the standstill, the wait 1.89 s: naught 0.66 s after it.
        expected=_lag_by_hand,
        measured=_lag,
        # From the standstill backwards against the ride forwards: rounding only.
        tolerance=1e-9,
        sources=(_VELO9, _RULE),
        derived=True,
        setting=_setting(),
    ),
)
