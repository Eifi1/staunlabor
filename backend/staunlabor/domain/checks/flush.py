"""The flush, checked: the valve a maker's patent takes for its tank and tube against the narrowest one that starts the model's
siphon; the patent's rule for the water a tube asks for; what seven toilets were measured to discharge at most against the
model's full tube; the spill over the edge against the weir's formula, worked back from the flow; and the tap's last stretch, on
which the float closes it, against the logarithm (both derived).

The task's three Wikipedia articles hold but give no figure to check but the 4 to 7 s a flush takes, which the model does not meet
(2.7 s; the page says so). The figures come from two makers' patents. The seven toilets are not an independent check: the
tube's loss was chosen to lie amid them. That the valve comes out within the patent's range is partly luck, as the bowl's shape is
this model's own.
"""

from __future__ import annotations

import math
from statistics import mean

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flush_toilet as engine

_MAKER_CITE = "US patent 5,918,325, “Flush toilet bowl” (1999)"
_MAKER_URL = "https://patents.google.com/patent/US5918325A/en"
_TABLE_URL = "https://patents.google.com/patent/US8316475B2/en"

_VALVE = Source(
    cite=f"{_MAKER_CITE}, on figures 13 and 14",
    url=_MAKER_URL,
    quote="100 to 120 mm is taken as a value of the water level of the inner tank b2 when filled with water and 70 to 75 mm is "
    "taken as a value of the diameter of the discharge port",
)
_RATE = Source(
    cite=f"{_MAKER_CITE}, on figure 14",
    url=_MAKER_URL,
    quote="Hereupon, it is empirically confirmed that the initial flow rate of 350 liters/min. and more and the time of supply of "
    "0.7 seconds and more are necessary for production of the syphoning action in the case of the diameter φ55 mm of the "
    "discharge trap",
)
_RULE = Source(
    cite=f"{_MAKER_CITE}, on figure 14",
    url=_MAKER_URL,
    quote="Thus, offering the water of supply of 181 liters/min. and more, for example, in the case of the trap having the "
    "diameter φ40 mm, causes the syphoning action to be surely produced.",
)
_PEAK = Source(
    cite="US patent 8,316,475, “High performance toilet capable of operation at reduced flush volumes” (2012), table 2, examples 1 to 7",
    url=_TABLE_URL,
    quote="The peak flow rate is determined as the maximum of the derivative of mass with respect to time (dm/dt).",
)
_WEIR = Source(
    cite="V. M. Ponce, San Diego State University, “Discharge over a broad-crested weir”, formulas",
    url="https://ponce.sdsu.edu/onlinechannel14.php",
    quote="C = (2/3)^(3/2) (g)^(1/2); Q = CLH^(3/2)",
)
_FLOAT = Source(
    cite="Wikipedia, “Ballcock”",
    url="https://en.wikipedia.org/wiki/Ballcock",
    quote="When the water level rises, the float rises with it; once it rises to a pre-set level, the lever mechanism forces the "
    "valve closed and shuts off the water flow.  This is an example of negative feedback and of proportional control.",
)

#: The seven measured toilets: the largest ball through the tube, inches, and the most discharged, ml/s.
_BALL_IN = (2.06, 2.25, 1.94, 2.00, 2.06, 2.00, 1.94)
_MOST_ML_S = (3248.0, 3984.0, 3416.0, 3710.0, 3660.0, 3664.0, 3120.0)

_G = 9.80665
#: A stream as slow as this, l/s, runs over the edge of the page's tube.
_SLOW = 0.4


def _model_peak() -> float:
    """The model's most, l/s, averaged over the seven tubes, each with the tank full."""
    tubes = (engine.figures(engine.Flush(80.0, 25.4 * ball, 150.0)) for ball in _BALL_IN)
    return mean(tube.peak_l_s for tube in tubes)


def _standing_mm() -> float:
    """The level over the edge at which the model spills the slow stream, by halving."""
    low, high = 0.0, 0.05
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if 1000 * engine.spilled_m3_s(50.0, middle) < _SLOW else (low, middle)
    return 1000 * high


def _closing_s() -> float:
    """The run's time from the float's reaching its last way to the tap's shutting."""
    flush = engine.Flush()
    now = engine.begin(flush)
    reached = 0.0
    while not engine.is_over(now):
        now = engine.advance(flush, now, 1)
        if now.valve_open or flush.level_mm / 1000 - now.tank_m > engine.BAND_M:
            reached = now.seconds
    return now.seconds - reached


def _setting(valve_mm: float, bore_mm: float, level_mm: float) -> dict[str, float | str]:
    return {"valve_mm": valve_mm, "bore_mm": bore_mm, "level_mm": level_mm}


CASES: tuple[Case, ...] = (
    Case(
        key="valve",
        unit="mm",
        # The middle of 70 and 75 mm; the tank at the middle of 100 and 120 mm.
        expected=lambda: (70 + 75) / 2,
        measured=lambda: engine.figures(engine.Flush(75.0, 55.0, 110.0)).narrowest_mm or 0.0,
        # Half the patent's range to either side, 2.5 of 72.5 mm.
        tolerance=0.035,
        sources=(_VALVE, _RATE),
        setting=_setting(75.0, 55.0, 110.0),
    ),
    Case(
        key="rule",
        unit="l/min",
        expected=lambda: 181.0,
        measured=lambda: 60 * engine.figures(engine.Flush(75.0, 40.0, 105.0)).rule_l_s,
        # The patent rounds to the whole litre.
        tolerance=0.003,
        sources=(_RULE,),
        setting=_setting(75.0, 40.0, 105.0),
    ),
    Case(
        key="peak",
        unit="l/s",
        # (3248 + 3984 + 3416 + 3710 + 3660 + 3664 + 3120) / 7 = 3543 ml/s
        expected=lambda: mean(_MOST_ML_S) / 1000,
        measured=_model_peak,
        # The seven lie up to 13 % off what the bore alone gives.
        tolerance=0.1,
        sources=(_PEAK,),
        setting=_setting(80.0, 25.4 * 2.0, 150.0),
    ),
    Case(
        key="spill",
        unit="mm",
        # (0.4e-3 / (1.7048 · 0.05))^(2/3) = 0.0280 m
        expected=lambda: 1000 * (_SLOW / 1000 / ((2 / 3) ** 1.5 * math.sqrt(_G) * 0.05)) ** (2 / 3),
        measured=_standing_mm,
        tolerance=1e-6,
        sources=(_WEIR,),
        derived=True,
        setting=_setting(20.0, 50.0, 105.0),
    ),
    Case(
        key="closing",
        unit="s",
        # 0.02 · 0.04 / (0.65 · 0.12e-3) · ln(20/0.5) = 10.26 · 3.689 = 37.8 s
        expected=lambda: 0.02 * 0.04 / (0.65 * 0.12e-3) * math.log(20 / 0.5),
        measured=_closing_s,
        # The run goes in steps of 0.005 s and begins and ends on one.
        tolerance=5e-4,
        sources=(_FLOAT,),
        derived=True,
        setting=_setting(75.0, 50.0, 105.0),
    ),
)
