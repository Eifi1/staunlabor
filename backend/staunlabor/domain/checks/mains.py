"""Fifty times a second, checked: how fast the frequency falls at first, against
the swing equation as ENTSO-E writes it and the UCTE handbook's design case; the
power a lasting hertz calls up, against the handbook's table; the deviation that
stays, against its 180 mHz; the lowest point, against the same balance worked by
hand (derived); a reserve that is used up (derived); and the clocks of early 2018,
against ENTSO-E's mean frequency and its six minutes.

The task's numbers were written from memory. The handbook's Policy 1 (2009) and its
Appendix 1 (2004) hold the 3000 MW, the 200 and 180 mHz, the 800 mHz and the 1 %/Hz;
the 800 mHz include a margin of 200 mHz, so the handbook's own simulation went less
deep than this page's plain ramp. Both documents have since been replaced; ENTSO-E's
policy in force still has 3000 MW of reserve. The scenarios of ENTSO-E's report on
inertia have loads the report does not print, so their gradients are not used here.

The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import grid_frequency as engine

_URL_APPENDIX = (
    "https://eepublicdownloads.entsoe.eu/clean-documents/pre2015/publications/entsoe/Operation_Handbook/"
    "Policy_1_Appendix%20_final.pdf"
)
_URL_POLICY = (
    "https://www.entsoe.eu/fileadmin/user_upload/_library/publications/entsoe/Operation_Handbook/Policy_1_final.pdf"
)
_CITE_APPENDIX = "UCTE Operation Handbook, Appendix 1: Load-Frequency Control and Performance (2004)"
_CITE_POLICY = "UCTE Operation Handbook, Policy 1: Load-Frequency Control and Performance (2009)"

_SWING = Source(
    cite="ENTSO-E, Inertia and Rate of Change of Frequency (RoCoF), version 17 (2020), §3.1, Eqs. 3.9 and 3.10",
    url="https://eepublicdownloads.entsoe.eu/clean-documents/SOC%20documents/Inertia%20and%20RoCoF_v17_clean.pdf",
    quote="or, introducing a new constant T, expressed in seconds and named “starting time”, we can rewrite (3.8) as "
    "p_m(t) − p_e(t) = T·dω/dt (3.9) Finally, we have to consider the relationship between starting time and inertia "
    "T = 2·H (3.10)",
)
_DESIGN = Source(
    cite=f"{_CITE_APPENDIX}, A.7, marginal conditions",
    url=_URL_APPENDIX,
    quote="Design basis / reference incident: Sudden deviation of 3000 MW in the balance of production and "
    "consumption; system off-peak load about 150 GW and peak load about 300 GW • System start time constant: 10 to "
    "12 seconds • Self-regulating effect of load: 1 %/Hz • Maximum permissible FREQUENCY DEVIATION quasi-steady-state: "
    "±180 mHz and dynamic: ±800 mHz",
)
_TABLE = Source(
    cite=f"{_CITE_APPENDIX}, A.7, table of the network power frequency characteristic",
    url=_URL_APPENDIX,
    quote="Self-regulating effect … Network power … Network power frequency characteristic … 1 %/Hz 150 GW 16500 MW/Hz",
)
_STAYS = Source(
    cite=f"{_CITE_APPENDIX}, A.7",
    url=_URL_APPENDIX,
    quote="In addition, where the self-regulating effect of the system load is assumed according to be 1 %/Hz, the "
    "absolute FREQUENCY DEVIATION must not exceed 180 mHz.",
)
_FULL = Source(
    cite=f"{_CITE_POLICY}, A-D2.5",
    url=_URL_POLICY,
    quote="In case of a quasi-steady-state deviation of the SYSTEM FREQUENCY of 200 mHz from the NOMINAL FREQUENCY, "
    "all available primary control reserves are expected to be fully activated.",
)
_SELF = Source(
    cite=f"{_CITE_POLICY}, A-D4.1",
    url=_URL_POLICY,
    quote="The self-regulation of the load in the UCTE SYNCHRONOUS AREA is assumed to be 1 %/Hz, that means a load "
    "decrease of 1 % occurs in case of a frequency drop of 1 Hz.",
)
_RAMP = Source(
    cite=f"{_CITE_POLICY}, A-S2.3",
    url=_URL_POLICY,
    quote="The time for starting the action of PRIMARY CONTROL is a few seconds after the incident, the deployment "
    "time for 50 % or less of the total PRIMARY CONTROL RESERVE is at most 15 seconds and from 50 % to 100 % the maximum "
    "deployment time rises linearly to 30 seconds.",
)
_MEAN = Source(
    cite="ENTSO-E, press release of 6 March 2018, frequently asked questions",
    url="https://www.entsoe.eu/news/2018/03/06/press-release-continuing-frequency-deviation-in-the-continental-"
    "european-power-system-originating-in-serbia-kosovo-political-solution-urgently-needed-in-addition-to-technical/",
    quote="The average frequency of the period since mid-January 2018 until today was around 49.996 Hz. … These types "
    "of electric clocks show now a delay around six minutes.",
)

#: The handbook's design case: 3 GW lost, 150 GW of load, a starting time of 10 s, 3 GW of
#: reserve in 30 s, 1 % less load a hertz; and the 200 mHz that call up the whole reserve.
_LOST_GW = 3.0
_LOAD_GW = 150.0
_START_S = 10.0
_RESERVE_GW = 3.0
_RAMP_S = 30.0
_SELF_GW_HZ = 0.01 * _LOAD_GW
_FULL_HZ = 0.2
#: From mid-January, taken as the 15th, to 6 March 2018.
_DAYS = 50
_OFF_PEAK = engine.Setup(load_gw=_LOAD_GW, secondary=False)


def _lowest_by_hand() -> float:
    """The depth of the lowest point while the reserve still climbs evenly,
    ``M·x' = −ΔP + (R/T)·t − D·x``: with ``a = D/M`` the solution from ``x = 0`` is
    ``x = b·t − c·(1 − e^(−a·t))``, ``b = R/(T·D)``, ``c = ΔP/D + b/a``; it turns where
    ``e^(−a·t) = b/(a·c)``."""
    m = _START_S * _LOAD_GW / 50.0
    a = _SELF_GW_HZ / m
    b = _RESERVE_GW / _RAMP_S / _SELF_GW_HZ
    c = _LOST_GW / _SELF_GW_HZ + b / a
    t = math.log(a * c / b) / a
    return -(b * t - c * (1 - math.exp(-a * t)))


def _settled(s: engine.Setup) -> float:
    """How far under 50 Hz the page's run stands after its quarter of an hour, Hz."""
    return -engine.run(s, engine.QUARTER_S, 1)[-1].deviation_hz


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the handbook's off-peak design case without the
    secondary control, and what the case changes."""
    out: dict[str, float | str] = {
        "missing_gw": _LOST_GW,
        "load_gw": _LOAD_GW,
        "start_s": _START_S,
        "reserve_gw": _RESERVE_GW,
        "ramp_s": _RAMP_S,
        "secondary": "off",
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="falls",
        unit="Hz/s",
        # 50 Hz · 3 GW/(10 s · 150 GW) = 0.1 Hz/s.
        expected=lambda: 50.0 * _LOST_GW / (_START_S * _LOAD_GW),
        measured=lambda: -engine.figures(_OFF_PEAK).rate_hz_s,
        tolerance=1e-9,
        sources=(_SWING, _DESIGN),
        setting=_setting(),
    ),
    Case(
        key="table",
        unit="GW/Hz",
        # The handbook's table: 16,500 MW/Hz at 150 GW.
        expected=lambda: 16.5,
        measured=lambda: engine.figures(_OFF_PEAK).characteristic,
        tolerance=1e-9,
        sources=(_TABLE,),
        setting=_setting(),
    ),
    Case(
        key="stays",
        unit="Hz",
        # The handbook's 180 mHz; 3 GW over 16.5 GW/Hz is 181.8 mHz, which it rounds.
        expected=lambda: 0.18,
        measured=lambda: _settled(_OFF_PEAK),
        tolerance=0.02,
        sources=(_STAYS, _FULL, _SELF),
        setting=_setting(),
    ),
    Case(
        key="lowest",
        unit="Hz",
        # 0.7777 Hz after 18.3 s. The page's reserve trails by a second and starts a hair later: 0.2 % deeper.
        expected=_lowest_by_hand,
        measured=lambda: 50.0 - engine.figures(_OFF_PEAK).lowest_hz,
        tolerance=0.005,
        sources=(_RAMP, _DESIGN),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="used_up",
        unit="Hz",
        # 4 GW lost at 300 GW: the reserve's 3 GW are out at 200 mHz, the loads make up for the last
        # one: 1 GW/(3 GW/Hz) = 0.333 Hz.
        expected=lambda: (4.0 - _RESERVE_GW) / (0.01 * 300.0),
        measured=lambda: _settled(engine.Setup(missing_gw=4.0, load_gw=300.0, secondary=False)),
        # The run after a quarter of an hour: settled to the last digits.
        tolerance=1e-6,
        sources=(_FULL, _SELF),
        derived=True,
        setting=_setting(missing_gw=4.0, load_gw=300.0),
    ),
    Case(
        key="clocks",
        unit="s",
        # Six minutes, "close to" and "around"; 0.004/50 of 50 days are 345.6 s.
        expected=lambda: 360.0,
        measured=lambda: engine.clock_lag_s(49.996, _DAYS),
        # The mean is given to a thousandth of a hertz: an eighth either way.
        tolerance=0.125,
        sources=(_MEAN,),
        setting=_setting(load_gw=300.0),
    ),
)
