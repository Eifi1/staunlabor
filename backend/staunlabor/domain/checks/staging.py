"""The rocket in stages, checked: English Wikipedia's rocket of three like
stages and its single-stage rocket with the same payload (4.83 and 2.19 times
the exhaust speed); the Saturn V of Apollo 11, whose stages' speeds are added
up, against the budget for an orbit and the way to the Moon; the burn that left
the orbit, against the two speeds NASA tabulates before and after it; the
largest payload two stages bring to an orbit, by hand (derived); and the rule
that like stages should give like speeds, by trying every other split.

The Saturn V comes out 6 % under the budget: the page takes the first stage's
specific impulse at sea level, though the engines do better higher up, and the
budget is for a higher orbit than Apollo's. The burn out of the orbit has no air
and little gravity against it, so it is the better test: 2 %.

The page draws the browser port (``simulate/staging.ts``), held to this engine
by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rocket_stages as engine

_EQUATION = "https://en.wikipedia.org/wiki/Tsiolkovsky_rocket_equation"
_STAGED = "https://en.wikipedia.org/wiki/Multistage_rocket"
_BUDGET = "https://en.wikipedia.org/wiki/Delta-v_budget"
_NASA = "https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/"

_THREE = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”, §Stages",
    url=_EQUATION,
    quote="if 80% of the mass of a rocket is the fuel of the first stage, and 10% is the dry mass of the first stage, "
    "and 10% is the remaining rocket, then Δv = ve ln(100/(100 − 80)) = ve ln 5 = 1.61 ve. With three similar, "
    "subsequently smaller stages with the same ve for each stage, gives: Δv = 3 ve ln 5 = 4.83 ve and the payload is "
    "10% × 10% × 10% = 0.1% of the initial mass.",
)
_SINGLE = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”, §Stages",
    url=_EQUATION,
    quote="A comparable SSTO rocket, also with a 0.1% payload, could have a mass of 11.1% for fuel tanks and engines, "
    "and 88.8% for fuel. This would give Δv = ve ln(100/11.2) = 2.19 ve.",
)
_ORBIT = Source(
    cite="Wikipedia, “Delta-v budget”, §Launch/landing",
    url=_BUDGET,
    quote="To reach the initial low Earth orbit of the International Space Station of 300 km (now 400 km), the delta-v "
    "is over six times higher, about 9.4 km/s.",
)
_MOON = Source(
    cite="Wikipedia, “Delta-v budget”, §Earth–Moon space—high thrust",
    url=_BUDGET,
    quote="Low Earth orbit (LEO), Trans-Lunar Injection (TLI), 3.20",
)
_WEIGHTS = Source(
    cite="R. W. Orloff, “Apollo by the Numbers”, NASA SP-4029, “Ground Ignition Weights”, Apollo 11, in lb",
    url=_NASA + "Apollo_18-19_Ground_Ignition_Weights.htm",
    quote="S-IC stage, total 5,023,648 … S-II stage, total 1,058,140 … S-IVB stage, total 262,613 … Total Vehicle "
    "6,477,875",
)
_BURNT = Source(
    cite="R. W. Orloff, “Apollo by the Numbers”, NASA SP-4029, “Launch Vehicle Propellant Usage”, Apollo 11, in lb",
    url=_NASA + "Apollo_18-23b_Launch_Vehicle_Propellant_Use.htm",
    quote="S-IC … Total, lb 4,660,140; S-II … Total, lb 962,812; S-IVB 1st Burn … Total, lb 69,225; S-IVB 2nd Burn … "
    "Total, lb 156,679",
)
_IN_ORBIT = Source(
    cite="R. W. Orloff, “Apollo by the Numbers”, NASA SP-4029, “Earth Orbit Data”, Earth Orbit Insertion, Apollo 11",
    url=_NASA + "Apollo_18-21_Earth_Orbit_Data.htm",
    quote="Altitude (ft) 626,909 … Space-Fixed Velocity (ft/sec) 25,567.9",
)
_LEFT = Source(
    cite="R. W. Orloff, “Apollo by the Numbers”, NASA SP-4029, “Translunar Injection”, Apollo 11",
    url=_NASA + "Apollo_18-24_Translunar_Injection.htm",
    quote="Altitude (ft) 1,097,229 … Space-Fixed Velocity (ft/sec) 35,545.6",
)
_TSIOLKOVSKY = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”",
    url=_EQUATION,
    quote="Given the effective exhaust velocity determined by the rocket motor's design, the desired delta-v … and a "
    "given dry mass mf, the equation can be solved for the required wet mass m0: m0 = mf e^(Δv/ve).",
)
_ALIKE = Source(
    cite="Wikipedia, “Multistage rocket”, §Optimal staging and restricted staging",
    url=_STAGED,
    quote="Similar stages should provide similar ΔV.",
)

_FOOT = 0.3048
#: The Earth's GM in m³/s² and its radius at the equator in m (WGS 84).
_GM = 3.986004418e14
_RADIUS = 6378137.0


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {
        "rocket": "model",
        "tanks": "drop",
        "stages": 3,
        "structure": 0.1,
        "payload": 0.02,
        "exhaust_km_s": 3.4,
    }
    out.update(values)
    return out


def _at(**values: float | str) -> engine.Rocket:
    return engine.Rocket(**_setting(**values))  # type: ignore[arg-type]


#: Two stages at the page's start: the payload they bring to 9.4 km/s, from m0 = mf e^(Δv/ve) for each.
_HALF = math.exp(-9.4 / 2 / 3.4)
_MOST_TWO = ((_HALF - 0.1) / 0.9) ** 2


def _moon_burn() -> float:
    """The page's third stage from its first cut-off, 69,225 of 225,904 lb burnt, to its second."""
    saturn = _at(rocket="saturn")
    return engine.moment(saturn, 3).speed_km_s - engine.moment(saturn, 2 + 69225 / 225904).speed_km_s


def _speed_gained() -> float:
    """NASA's two speeds, the second brought down to the first one's height by the energy it cost to climb."""
    before, after = 25567.9 * _FOOT, 35545.6 * _FOOT
    low, high = _RADIUS + 626909 * _FOOT, _RADIUS + 1097229 * _FOOT
    return (math.sqrt(after**2 + 2 * _GM * (1 / low - 1 / high)) - before) / 1000


def _best_split() -> float:
    """The first of two like stages' share of the speed that carries most to 9.4 km/s, tried in thousandths."""

    def carried(share: float) -> float:
        parts = [(math.exp(-9.4 * s / 3.4) - 0.1) / 0.9 for s in (share, 1 - share)]
        return parts[0] * parts[1] if min(parts) > 0 else 0.0

    return max((k / 1000 for k in range(1, 1000)), key=carried)


def _first_share() -> float:
    shown = engine.figures(_at(stages=2))
    return shown.speeds_km_s[0] / shown.total_km_s


CASES: tuple[Case, ...] = (
    Case(
        key="three",
        unit="km/s",
        # 3 · 3.4 · ln 5.
        expected=lambda: 3 * 3.4 * math.log(5),
        measured=lambda: engine.figures(_at(structure=1 / 9, payload=0.001)).total_km_s,
        tolerance=1e-9,
        sources=(_THREE,),
        setting=_setting(structure=1 / 9, payload=0.001),
    ),
    Case(
        key="single",
        unit="km/s",
        # 2.19 · 3.4, the source's rounded factor.
        expected=lambda: 2.19 * 3.4,
        measured=lambda: engine.figures(_at(stages=1, structure=1 / 9, payload=0.001)).total_km_s,
        # The source rounds to two decimals: half a hundredth in 2.19.
        tolerance=3e-3,
        sources=(_SINGLE,),
        setting=_setting(stages=1, structure=1 / 9, payload=0.001),
    ),
    Case(
        key="saturn",
        unit="km/s",
        # The orbit's 9.4 and the Moon's 3.2.
        expected=lambda: 9.4 + 3.2,
        measured=lambda: engine.figures(_at(rocket="saturn")).total_km_s,
        # The first stage's impulse is the one at sea level, and the budget's orbit is higher.
        tolerance=0.1,
        sources=(_ORBIT, _MOON, _WEIGHTS, _BURNT),
        setting=_setting(rocket="saturn"),
    ),
    Case(
        key="moon_burn",
        unit="km/s",
        expected=_speed_gained,
        measured=_moon_burn,
        # The impulse is the engine's rated one, not the flight's.
        tolerance=0.03,
        sources=(_IN_ORBIT, _LEFT, _BURNT),
        setting=_setting(rocket="saturn"),
        derived=True,
    ),
    Case(
        key="most",
        unit="km/s",
        expected=lambda: 9.4,
        measured=lambda: engine.figures(_at(stages=2, payload=_MOST_TWO)).total_km_s,
        tolerance=1e-9,
        sources=(_TSIOLKOVSKY,),
        setting=_setting(stages=2, payload=_MOST_TWO),
        derived=True,
    ),
    Case(
        key="split",
        unit="",
        expected=_best_split,
        measured=_first_share,
        tolerance=2e-3,
        sources=(_ALIKE,),
        setting=_setting(stages=2),
    ),
)
