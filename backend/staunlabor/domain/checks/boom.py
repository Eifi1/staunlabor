"""The bang that flies along, checked: the cone's angle against the one Wikipedia's drawing
is reckoned from; the slowest flight whose bang comes down, against Maglieri and
Plotkin's survey at NASA; the carpet's width under Concorde against DLR's ray tracing, and against
NASA's rule of thumb; the delay in evenly warm air and in the standard atmosphere, both
worked by hand (derived).

The rule of thumb names no speed. At 50,000 feet this model has 63 km at Mach 1.5, 81 at
Mach 2 and 92 at Mach 3 against the rule's 80: the case at Mach 2 is one good hit, not
the rule's accuracy, and the page says so.

The expected values are the sources' or the formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mach_cone as engine

_CONE = Source(
    cite="Wikipedia, “Sonic boom”, caption of the drawing of the cone",
    url="https://en.wikipedia.org/wiki/Sonic_boom",
    quote="A sonic boom produced by an aircraft moving at M=2.92, calculated from the cone angle of 20 degrees. "
    "Observers hear nothing until the shock wave, on the edges of the cone, crosses their location.",
)
_ANGLE = Source(
    cite="OpenStax, “University Physics Volume 1”, section 17.8, “Shock Waves”",
    url="https://openstax.org/books/university-physics-volume-1/pages/17-8-shock-waves",
    quote="Note that the Mach number is defined as v_s/v so the sine of the angle equals the inverse of the Mach "
    "number, sin θ = v/v_s = 1/M.",
)
_CUTOFF = Source(
    cite="D. J. Maglieri and K. J. Plotkin, “Sonic Boom”, chapter 10, NASA Technical Reports Server 19920001390",
    url="https://ntrs.nasa.gov/api/citations/19920001390/downloads/19920001390.pdf",
    quote="The highest speed at which the aircraft could operate in a standard atmosphere without producing booms at "
    "the ground is about M = 1.15.",
)
_DLR = Source(
    cite="B. Liebhardt et al. (DLR), “Sonic Boom Carpet Computation as a Basis for Supersonic Flight Routing”, "
    "AIAA 2019-3387",
    url="https://elib.dlr.de/127429/",
    quote="Considering Concorde’s Mach 2 speed and its 18 kilometers end-of-cruise altitude, the carpet width "
    "theoretically amounts to about 88 kilometers (47.5 nautical miles) in a standard atmosphere.",
)
_RULE = Source(
    cite="NASA Dryden Flight Research Center, fact sheet “Sonic Booms”, FS-2003-11-016",
    url="https://www.nasa.gov/centers/dryden/pdf/120274main_FS-016-DFRC.pdf",
    quote="The width of the boom “carpet” beneath the aircraft is about one mile for each 1000 feet of altitude. An "
    "aircraft, for example, flying supersonic at 50,000 feet can produce a sonic boom cone about 50 miles wide.",
)
_SNELL = Source(
    cite="B. Liebhardt et al. (DLR), AIAA 2019-3387, section II",
    url="https://elib.dlr.de/127429/",
    quote="On the way down, the shockwaves are gradually bent upward due to rising air temperatures … This physical "
    "phenomenon of sound-bending is known to be governed by Snell’s law",
)

_FOOT_M = 0.3048
_MILE_KM = 1.609344


def _slowness(kelvin: float) -> float:
    """``√(1/c² − 1/v²)`` at a temperature, for Mach 2 where the air has 216.65 K."""
    square = 1.4 * 287.05287
    return math.sqrt(1 / (square * kelvin) - 1 / (4 * square * 216.65))


def _standard_by_hand() -> float:
    """Mach 2 at 18 km: 7 km of air at 216.65 K, then 11 km that warm to 288.15 K, by
    Simpson's rule with the temperatures at the top, half way and at the ground."""
    cooling = _slowness(216.65) + 4 * _slowness(252.4) + _slowness(288.15)
    return 7000 * _slowness(216.65) + 11_000 / 6 * cooling


def _km(metres: float | None) -> float:
    return math.nan if metres is None else metres / 1000


def _delay(flight: engine.Flight) -> float:
    seconds = engine.figures(flight).delay_s
    return math.nan if seconds is None else seconds


def _angle_deg() -> float:
    degrees = engine.figures(engine.Flight(mach=2.92)).cone_deg
    return math.nan if degrees is None else degrees


def _setting(mach: float, height_m: float, air: str = "standard") -> dict[str, float | str]:
    return {"mach": mach, "height_m": height_m, "air": air}


CASES: tuple[Case, ...] = (
    Case(
        key="angle",
        unit="°",
        # arcsin(1/2.92) = 20.03°.
        expected=lambda: 20.0,
        measured=_angle_deg,
        tolerance=0.005,
        sources=(_CONE, _ANGLE),
        setting=_setting(2.92, 18_000.0),
    ),
    Case(
        key="cutoff",
        unit="",
        # √(288.15/216.65) = 1.1533 from 11 km up.
        expected=lambda: 1.15,
        measured=lambda: engine.cutoff_mach(engine.Flight(height_m=11_000.0)),
        tolerance=0.005,
        sources=(_CUTOFF,),
        setting=_setting(1.15, 11_000.0),
    ),
    Case(
        key="carpet",
        unit="km",
        # DLR reckons on a round Earth, "about 88 kilometers"; this model's flat one has 89.0.
        expected=lambda: 88.0,
        measured=lambda: _km(engine.figures(engine.Flight()).carpet_m),
        tolerance=0.02,
        sources=(_DLR,),
        setting=_setting(2.0, 18_000.0),
    ),
    Case(
        key="rule",
        unit="km",
        # Fifty miles: 80.5 km. The rule names no speed; see the module's head.
        expected=lambda: 50 * _MILE_KM,
        measured=lambda: _km(engine.figures(engine.Flight(height_m=50_000 * _FOOT_M)).carpet_m),
        tolerance=0.25,
        sources=(_RULE,),
        setting=_setting(2.0, 50_000 * _FOOT_M),
    ),
    Case(
        key="even",
        unit="s",
        # 10 000·√3/(2·340.294) = 25.45 s.
        expected=lambda: 10_000 * math.sqrt(3) / (2 * math.sqrt(1.4 * 287.05287 * 288.15)),
        measured=lambda: _delay(engine.Flight(height_m=10_000.0, air="even")),
        tolerance=1e-9,
        sources=(_ANGLE,),
        derived=True,
        setting=_setting(2.0, 10_000.0, "even"),
    ),
    Case(
        key="standard",
        unit="s",
        # 20.55 s through the cold layer and 29.17 s through the one that warms.
        expected=_standard_by_hand,
        measured=lambda: _delay(engine.Flight()),
        tolerance=1e-3,
        sources=(_SNELL,),
        derived=True,
        setting=_setting(2.0, 18_000.0),
    ),
)
