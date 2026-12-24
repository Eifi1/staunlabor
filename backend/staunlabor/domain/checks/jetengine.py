"""What a jet engine pushes against, checked: the fuel for each newton at take-off of two real engines with smaller fans,
which the page's engine was not fitted to; the page's own engine in cruise, where the model asks for a sixth too much; the
propulsive efficiency's formula; the push without a fan (derived); and what stays behind in the air (derived).

Read: L. R. Jenkinson and others, *Civil Jet Aircraft Design*, "Engine Data File" (all its tables); NASA Glenn's Beginners
Guide, "Thrust Equation" and "Turbofan Thrust"; English Wikipedia's "Propulsive efficiency", "Turbofan", "Bypass ratio",
"Jet engine", "Jet engine performance", "Thrust-specific fuel consumption", "Aviation fuel", "Jet fuel" and "Speed of
sound". Not read: EASA's type certificate of the CFM56 and its engine emissions databank, whose site answers a program with
a check for browsers, which was not got round.

The expected values are worked from the sources' numbers by hand, never with the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import jet_reaction as engine

_FILE = "L. R. Jenkinson and others, “Civil Jet Aircraft Design: Engine Data File” (Butterworth-Heinemann, 2001), "
_FILE_URL = "https://booksite.elsevier.com/9780340741528/appendices/data-b/table-3/default.htm"

_PAGE_ENGINE = Source(
    cite=_FILE + "CFMI, CFM 56, model 5A1",
    url=_FILE_URL,
    quote="TO (ISA SLS) … Thrust (lb) 25000 … Bypass ratio 6.00 … Mass flow (lb/s) 852 … SFC (lb/hr/lb) 0.33",
)
_JT8D = Source(
    cite=_FILE + "Pratt & Whitney, model JT8D-219",
    url=_FILE_URL,
    quote="TO (ISA SLS) … Thrust (lb) 21700 … Bypass ratio 1.77 … Mass flow (lb/s) 488 … SFC (lb/hr/lb) 0.519",
)
_TAY = Source(
    cite=_FILE + "Rolls-Royce, TAY, model 651",
    url=_FILE_URL,
    quote="TO (ISA SLS) … Thrust (lb) 15400 … Bypass ratio 3.07 … Mass flow (lb/s) 426 … SFC (lb/hr/lb) 0.450",
)
_CRUISE = Source(
    cite=_FILE + "CFMI, CFM 56, model 5A1",
    url=_FILE_URL,
    quote="CRUISE … Altitude (ft) 35000 … Mach number 0.80 … Sfc lb/hr/lb 0.596",
)
_CORE = Source(
    cite="Wikipedia, “Turbofan”",
    url="https://en.wikipedia.org/wiki/Turbofan",
    quote="Considering a constant core (i.e. fixed pressure ratio and turbine inlet temperature), core and bypass jet "
    "velocities equal and a particular flight condition (i.e. Mach number and altitude) the fuel consumption per lb of thrust "
    "(sfc) decreases with increase in BPR.",
)
_SOUND = Source(
    cite="Wikipedia, “Speed of sound”, §Speed of sound in ideal gases and air",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="For a given ideal gas the molecular composition is fixed, and thus the speed of sound depends only on its "
    "temperature.",
)
_NASA = Source(
    cite="NASA Glenn Research Center, Beginners Guide to Aeronautics, “Thrust Equation”",
    url="https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/thrust-force/",
    quote="The magnitude of the thrust depends on the amount of gas that is accelerated and on the difference in velocity of "
    "the gas through the engine. … F = (ṁv)e − (ṁv)0",
)
_EFFICIENCY = Source(
    cite="Wikipedia, “Propulsive efficiency”, §Jet engines",
    url="https://en.wikipedia.org/wiki/Propulsive_efficiency",
    quote="ηp = 2/(1 + v9/v0) where v9 is the exhaust expulsion velocity and v0 is both the airspeed at the inlet and the "
    "flight velocity.",
)
_WORK = Source(
    cite="Wikipedia, “Propulsive efficiency”, §Propulsive efficiency",
    url="https://en.wikipedia.org/wiki/Propulsive_efficiency",
    quote="The work done by the engine to the flow, on the other hand, is the change in kinetic energy per time. … The losses "
    "modelled by propulsive efficiency are explained by the fact that any mode of aero propulsion leaves behind a jet moving "
    "into the opposite direction of the vehicle.",
)

#: Grams for each kilonewton and second in a pound an hour for each pound-force.
_UNIT = 1e6 / 3600 / 9.80665
#: The page's engine by hand: push, N, and all its air, kg/s.
_THRUST_N = 25_000 * 0.45359237 * 9.80665
_AIR_KG_S = 852 * 0.45359237
#: Mach 0.80 at 35 000 ft: 218.8 K in the standard atmosphere, sound at 296.5 m/s, so 854 km/h.
_CRUISE_KM_H = 854.0


def _out_by_hand(speed_m_s: float) -> float:
    """Standing still the jet leaves with push over air, 287.8 m/s; the same power is added to air that comes in moving."""
    return math.hypot(speed_m_s, _THRUST_N / _AIR_KG_S)


def _wake_by_hand() -> float:
    """The power at take-off, half the push squared over the air, less what the push does on the aircraft in cruise."""
    speed = _CRUISE_KM_H / 3.6
    push = _AIR_KG_S * (_out_by_hand(speed) - speed)
    return _THRUST_N**2 / (2 * _AIR_KG_S) - push * speed


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    start = engine.Setup()
    out: dict[str, float | str] = {
        "bypass": start.bypass,
        "speed_km_h": start.speed_km_h,
        "fuel_kg_s": start.fuel_kg_s,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="small_fan",
        unit="g/(kN·s)",
        # 0.519 lb/(lbf·h): 14.70.
        expected=lambda: 0.519 * _UNIT,
        measured=lambda: engine.figures(engine.Setup(bypass=1.77)).sfc_g_kn_s,
        # Narrower than the model's spread: others in the list are up to 11 % off, as the page says.
        tolerance=0.05,
        sources=(_JT8D, _PAGE_ENGINE, _CORE),
        setting=_setting(bypass=1.77),
    ),
    Case(
        key="middle_fan",
        unit="g/(kN·s)",
        # 0.450 lb/(lbf·h): 12.75.
        expected=lambda: 0.450 * _UNIT,
        measured=lambda: engine.figures(engine.Setup(bypass=3.07)).sfc_g_kn_s,
        tolerance=0.05,
        sources=(_TAY, _PAGE_ENGINE, _CORE),
        setting=_setting(bypass=3.07),
    ),
    Case(
        key="cruise",
        unit="g/(kN·s)",
        # 0.596 lb/(lbf·h): 16.88. The model's 19.82 is 17 % more: it does not know what cold, pressed air gains.
        expected=lambda: 0.596 * _UNIT,
        measured=lambda: engine.figures(engine.Setup(speed_km_h=_CRUISE_KM_H)).sfc_g_kn_s,
        tolerance=0.2,
        sources=(_CRUISE, _PAGE_ENGINE, _SOUND),
        setting=_setting(speed_km_h=_CRUISE_KM_H),
    ),
    Case(
        key="efficiency",
        unit="",
        # v0 = 237.2 m/s, v9 = 372.9 m/s: 0.778.
        expected=lambda: 2 / (1 + _out_by_hand(_CRUISE_KM_H / 3.6) / (_CRUISE_KM_H / 3.6)),
        measured=lambda: engine.figures(engine.Setup(speed_km_h=_CRUISE_KM_H)).share,
        # Push times speed over the power against the source's closed form: rounding only.
        tolerance=1e-9,
        sources=(_EFFICIENCY, _PAGE_ENGINE),
        setting=_setting(speed_km_h=_CRUISE_KM_H),
    ),
    Case(
        key="no_fan",
        unit="N",
        # A seventh of the air, √7 times as fast: 111.2 kN/√7 = 42.0 kN.
        expected=lambda: _THRUST_N / math.sqrt(7),
        measured=lambda: engine.figures(engine.Setup(bypass=0.0)).thrust_n,
        tolerance=1e-9,
        sources=(_NASA, _PAGE_ENGINE, _WORK),
        derived=True,
        setting=_setting(bypass=0.0),
    ),
    Case(
        key="wake",
        unit="W",
        # 16.0 MW less the push, 52.4 kN, times 237.2 m/s: 3.56 MW; the page works it from the air's speed.
        expected=_wake_by_hand,
        measured=lambda: engine.figures(engine.Setup(speed_km_h=_CRUISE_KM_H)).wake_w,
        tolerance=1e-9,
        sources=(_WORK, _PAGE_ENGINE),
        derived=True,
        setting=_setting(speed_km_h=_CRUISE_KM_H),
    ),
)
