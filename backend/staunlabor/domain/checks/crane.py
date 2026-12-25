"""The tower crane, checked: two loads of the maker's table against the one moment the engine makes the whole curve of;
the load that leaves the tower no moment, against German Wikipedia's half-load rule; and, derived from the moments about
the base's two edges, the full crane's moment, the load that tips it forwards and the counterweight that tips it
backwards.

The row named Wikipedia's "Tower crane" (now a part of "Crane (machine)"), "Counterweight" and "Moment (physics)". None
gives a crane's numbers; those are a data sheet's (Liebherr, 85 EC-B 5 FR.tronic). The sheet leaves out the counterweight's
arm and the crane's whole weight, so the three derived cases rest on the engine's assumed 11 m and 29 t, and say so.

The expected values are worked out here from the sheet's own numbers, by moments about an edge, never by the engine's
moment about the axis.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tower_crane as engine

_URL_SHEET = "https://assets-cdn.liebherr.com/assets/api/36d77e04-2415-4846-8f68-f38630312ebe/Original"
_SHEET = "Liebherr, 85 EC-B 5 FR.tronic, Technical Data (120 P – 6061, 2022-10)"

_TABLE = Source(
    cite=f"{_SHEET}, p. 5, “Ausladung und Tragfähigkeit • Radius and capacity”",
    url=_URL_SHEET,
    quote="50,0 (r = 51,5) | 2,4 – 15,8 | 5 | [17,5:] 4,46 [20,0:] 3,85 [22,5:] 3,38 [25,0:] 3,00 [27,5:] 2,69 "
    "[30,0:] 2,43 [32,5:] 2,21 [35,0:] 2,03 [37,5:] 1,87 [40,0:] 1,72 [42,5:] 1,60 [45,0:] 1,49 [47,5:] 1,39 "
    "[50,0:] 1,30",
)
_BALLAST = Source(
    cite=f"{_SHEET}, p. 9, “Ballast • Counterweight”",
    url=_URL_SHEET,
    quote="[A:] 1,45 t [B:] 1,00 t [C:] 0,50 t … 50,0 | 1 [C] + 2 [B] + 6 [A] | 11,20 [t]",
)
_HALF = Source(
    cite="Wikipedia (de), “Turmdrehkran”, §Obendrehender Turmkran",
    url="https://de.wikipedia.org/wiki/Turmdrehkran",
    quote="Der Gegenausleger wird mit Ballast beschwert, so dass bei halber Belastung des Auslegers im Drehwerk kein "
    "Kippmoment auftritt.",
)
_EDGE = Source(
    cite="Wikipedia, “Crane (machine)”, §Stability",
    url="https://en.wikipedia.org/wiki/Crane_(machine)",
    quote='In practice, the magnitude of load that is permitted to be lifted (called the "rated load" in the United '
    "States) is some value less than the load that will cause the crane to tip, thus providing a safety margin.",
)
_MOMENT = Source(
    cite="Wikipedia, “Counterweight”",
    url="https://en.wikipedia.org/wiki/Counterweight",
    quote="In these applications, the expected load multiplied by the distance that load will be spaced from the central "
    'support (called the "tipping point") must be equal to the counterweight\'s mass times its distance from the tipping '
    "point in order to prevent over-balancing either side. This distance times mass is called the load moment.",
)

#: The sheet's numbers, written out again: the curve's two ends, the counterweight, half the base.
_NEAR_T, _NEAR_M = 5.0, 15.8
_END_T, _END_M = 1.3, 50.0
_COUNTER_T = 11.2
_HALF_M = 3.8 / 2
#: The engine's two assumptions: the counterweight's arm and the crane's own weight.
_ARM_M = 11.0
_CRANE_T = 29.0
#: Trolley and hook: 5 t at 15.8 m and 1.3 t at 50 m pull alike with them.
_HOOK_T = (_NEAR_T * _NEAR_M - _END_T * _END_M) / (_END_M - _NEAR_M)
_FULL_TM = (_END_T + _HOOK_T) * _END_M


def _jib_tm() -> float:
    """What the crane pulls forward of itself: half the load moment and it are held by the counterweight."""
    return _COUNTER_T * _ARM_M - _FULL_TM / 2


def _tipping_load() -> float:
    """About the front edge, 1.9 m before the axis: the jib and the load, 48.1 m beyond it, against the crane's weight
    1.9 m and the counterweight 12.9 m behind it; the hook hangs with the load."""
    holds = _CRANE_T * _HALF_M + _COUNTER_T * (_ARM_M + _HALF_M)
    return (holds - _jib_tm()) / (_END_M - _HALF_M) - _HOOK_T


def _tipping_counterweight() -> float:
    """About the rear edge, 1.9 m behind the axis: the counterweight, 9.1 m beyond it, against the crane's weight, the
    jib and the empty hook, drawn in to 2.4 m."""
    holds = _CRANE_T * _HALF_M + _jib_tm() + _HOOK_T * (2.4 + _HALF_M)
    return holds / (_ARM_M - _HALF_M)


def _setting(**changes: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "load_t": 0.0,
        "reach_m": 30.0,
        "counter_t": _COUNTER_T,
        "ballast_t": 0.0,
        "base_m": 3.8,
    }
    return out | changes


CASES: tuple[Case, ...] = (
    Case(
        key="thirty",
        unit="t",
        expected=lambda: 2.43,
        measured=lambda: engine.figures(engine.Crane(load_t=2.43)).allowed_t,
        # One moment for the whole curve: 10 kg over the sheet's load here.
        tolerance=0.005,
        sources=(_TABLE,),
        setting=_setting(load_t=2.43),
    ),
    Case(
        key="twenty",
        unit="t",
        expected=lambda: 3.85,
        measured=lambda: engine.figures(engine.Crane(load_t=3.85, reach_m=20.0)).allowed_t,
        # 14 kg over the sheet's.
        tolerance=0.005,
        sources=(_TABLE,),
        setting=_setting(load_t=3.85, reach_m=20.0),
    ),
    Case(
        key="half",
        unit="t",
        # Half of what hangs on the jib at 50 m, trolley and hook included, less these.
        expected=lambda: (_END_T + _HOOK_T) / 2 - _HOOK_T,
        measured=lambda: engine.figures(engine.Crane(reach_m=_END_M)).even_t or 0.0,
        tolerance=1e-9,
        sources=(_HALF, _TABLE),
        setting=_setting(load_t=(_END_T + _HOOK_T) / 2 - _HOOK_T, reach_m=_END_M),
    ),
    Case(
        key="full",
        unit="t·m",
        expected=lambda: _jib_tm() + _FULL_TM - _COUNTER_T * _ARM_M,
        measured=lambda: engine.figures(engine.Crane(load_t=_END_T, reach_m=_END_M)).moment_tm,
        tolerance=1e-9,
        sources=(_HALF, _BALLAST, _MOMENT),
        setting=_setting(load_t=_END_T, reach_m=_END_M),
        derived=True,
    ),
    Case(
        key="forwards",
        unit="t",
        expected=_tipping_load,
        measured=lambda: engine.figures(engine.Crane(load_t=_END_T, reach_m=_END_M)).tips_t or 0.0,
        tolerance=1e-9,
        sources=(_EDGE, _BALLAST, _HALF),
        setting=_setting(load_t=_tipping_load(), reach_m=_END_M),
        derived=True,
    ),
    Case(
        key="backwards",
        unit="t",
        expected=_tipping_counterweight,
        measured=lambda: engine.figures(engine.Crane(reach_m=2.4)).most_t,
        tolerance=1e-9,
        sources=(_MOMENT, _BALLAST, _HALF),
        setting=_setting(reach_m=2.4, counter_t=_tipping_counterweight()),
        derived=True,
    ),
)
