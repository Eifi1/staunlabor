"""Four clocks in the sky, checked: what a nanosecond is worth, how high the satellites fly and how
fast their clocks run, a phone's wrong clock found by hand, and how much worse the place is than the
readings, in the plane drawn and in space.

The expected values are the sources' own numbers, or worked by hand from their formulas, never
taken from the engine.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import satellite_position as engine

_ASHBY = "N. Ashby, “Relativity in the Global Positioning System”, Living Reviews in Relativity 6 (2003), 1"
_ASHBY_URL = "https://link.springer.com/article/10.12942/lrr-2003-1"

_NANOSECOND = Source(
    cite=f"{_ASHBY}, §1",
    url=_ASHBY_URL,
    quote="Timing errors of one ns will lead to positioning errors of the order of 30 cm.",
)
_EQUATIONS = Source(
    cite=f"{_ASHBY}, §1, eq. (1)",
    url=_ASHBY_URL,
    quote="c²(t − t_j)² = |r − r_j|², j = 1, 2, 3, 4. … These four equations can be solved for the unknown space-time "
    "coordinates {r, t} of the reception event.",
)
_RATE = Source(
    cite=f"{_ASHBY}, §5, eq. (35)",
    url=_ASHBY_URL,
    quote="3GM_E/(2ac²) + Φ₀/c² = +2.5046 × 10⁻¹⁰ − 6.9693 × 10⁻¹⁰ = −4.4647 × 10⁻¹⁰. The negative sign in this result "
    "means that the standard clock in orbit is beating too fast, primarily because its frequency is gravitationally "
    "blueshifted.",
)
_ORBIT = Source(
    cite="GPS.gov, “Space Segment”",
    url="https://www.gps.gov/space-segment",
    quote="GPS satellites fly in medium Earth orbit (MEO) at an altitude of approximately 20,200 km (12,550 miles). "
    "Each satellite circles the Earth twice a day.",
)
_DILUTION = Source(
    cite="Wikipedia, “Dilution of precision (navigation)”, §Computation",
    url="https://en.wikipedia.org/wiki/Dilution_of_precision_(navigation)",
    quote="The first three elements of each row of A are the components of a unit vector from the receiver to the "
    "indicated satellite. … Formulate the matrix, Q, as the covariance matrix resulting from the least-squares "
    "normal matrix.",
)

#: Where a satellite 30° above the horizon stands at the Earth's middle: 90 − 30 − asin(6371/26 562 · cos 30°).
_SIDE_30 = 48.01


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {
        "left_deg": -40.0,
        "right_deg": 45.0,
        "third_deg": 5.0,
        "fast_ms": 3.0,
        "taken_ms": 0.0,
        "jitter_ns": 10.0,
    }
    out.update(values)
    return out


#: Satellites 40° to either side and one overhead; the distances as a phone reckons them whose clock
#: is 3 ms fast: 22 064.9 and 20 191.0 km, each and 899.4 km.
_SIDE_KM = 22_964.27
_OVERHEAD_KM = 21_090.38


def _clock_by_hand() -> float:
    """Seen from the Earth's middle the phone stands at height ``y`` below the satellite overhead,
    so ``c·b = p₃ − a + y``; put into the side satellites' equation, ``y²`` falls out."""
    a = 26_562.0
    k = _SIDE_KM - _OVERHEAD_KM + a
    y = (k * k - a * a) / (2 * (k - a * math.cos(math.radians(40))))
    return (_OVERHEAD_KM - a + y) / 299.792458


def _clock_by_the_page() -> float:
    a = math.radians(40)
    side = (engine.ORBIT_KM * math.sin(a), engine.ORBIT_KM * math.cos(a))
    satellites = ((-side[0], side[1]), side, (0.0, engine.ORBIT_KM))
    return engine.solved(satellites, (_SIDE_KM, _SIDE_KM, _OVERHEAD_KM))[-1][2]


CASES: tuple[Case, ...] = (
    Case(
        key="nanosecond",
        unit="m",
        expected=lambda: 0.30,
        measured=lambda: engine.reading_m(1.0),
        # 0.2998 m; the source rounds.
        tolerance=0.01,
        sources=(_NANOSECOND,),
        setting=_setting(jitter_ns=1.0),
    ),
    Case(
        key="orbit",
        unit="km",
        expected=lambda: 20_200.0,
        measured=engine.height_km,
        tolerance=0.001,
        sources=(_ORBIT,),
        setting=_setting(),
    ),
    Case(
        key="rate",
        unit="",
        expected=lambda: 4.4647e-10,
        measured=engine.clock_gain,
        tolerance=0.0001,
        sources=(_RATE,),
        setting=_setting(),
    ),
    Case(
        key="clock",
        unit="ms",
        expected=_clock_by_hand,
        measured=_clock_by_the_page,
        tolerance=1e-6,
        sources=(_EQUATIONS,),
        setting=_setting(left_deg=-40.0, right_deg=40.0, third_deg=0.0),
        derived=True,
    ),
    Case(
        key="plane",
        unit="",
        # Across 1/(√2·cos 30°), upwards √(3/2)/(1 − sin 30°): √(2/3 + 6) = 2.582.
        expected=lambda: math.sqrt(2 / 3 + 6),
        measured=lambda: math.hypot(
            *engine.dilution(engine.Sky(left_deg=-_SIDE_30, right_deg=_SIDE_30, third_deg=0.0))
        ),
        tolerance=0.001,
        sources=(_DILUTION,),
        setting=_setting(left_deg=-_SIDE_30, right_deg=_SIDE_30, third_deg=0.0),
        derived=True,
    ),
    Case(
        key="space",
        unit="",
        # Across √(4/3)/cos 30°, upwards √(4/3)/(1 − sin 30°): √(16/9 + 16/3) = 8/3.
        expected=lambda: 8 / 3,
        measured=lambda: math.hypot(*engine.spread(((90, 0), (30, 0), (30, 120), (30, 240)))),
        tolerance=1e-9,
        sources=(_DILUTION,),
        setting=_setting(left_deg=-_SIDE_30, right_deg=_SIDE_30, third_deg=0.0),
        derived=True,
    ),
)
