"""The flame behind the net: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: the limits of 5 and 15 %;
12 to 37 cm/s, 1.3 km/h at the most; the exact mixture of 9.5 %; the 3.2 mm that stop
the flame there and the 3.6 mm that were measured; Davy's gauze of 0.65 mm, five times
narrower, and his seventh of an inch; the 12 and 24 % by which the model misses; the
draught of about 2 m/s; the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import fireflame_figures
from staunlabor.domain.experiments import flame_speed as engine

pytestmark = pytest.mark.unit

START = engine.Setup()
#: Gutkowski and Parra-Santos' number for propane in round ducts: from 0.55 to 1.2 times the exact mixture, and richer.
PECLET_LEAN_TO_RICH, PECLET_RICHER = (51, 54), (33, 60)


def test_the_page_starts_with_davy_s_gauze_in_the_exact_mixture_and_it_holds():
    f = fireflame_figures(START)
    assert f"{f.ratio:.2f}" == "1.00" and f"{f.speed_cm_s:.0f}" == "36"
    assert f"{f.quench_mm:.1f}" == "3.2" and not f.passes
    assert f"{f.quench_mm / START.hole_mm:.0f}" == "5"
    opening = engine.gauze_opening_mm(engine.DAVY_PER_INCH, engine.DAVY_WIRE_INCH)
    assert f"{opening:.2f}" == f"{START.hole_mm:.2f}" == "0.65"
    assert engine.DAVY_PER_INCH**2 == 625 and engine.DAVY_WIRE_INCH == 1 / 70


def test_the_exact_mixture_holds_nine_and_a_half_percent_of_methane():
    assert engine.equivalence(9.48) == pytest.approx(1, abs=1e-3)
    assert engine.equivalence(0) == 0


def test_the_measured_flames_run_at_12_to_37_cm_a_second():
    speeds = [speed for _, speed in engine.SPEEDS]
    assert f"{min(speeds):.0f}" == "12" and f"{max(speeds):.0f}" == "37"
    assert f"{max(speeds) * 0.036:.1f}" == "1.3"
    for ratio, speed in engine.SPEEDS:
        oxygen = engine.AIR_OXYGEN * ratio / engine.OXYGEN_PER_METHANE
        assert engine.burning_cm_s(100 * oxygen / (1 + oxygen)) == pytest.approx(speed, rel=1e-9)


def test_the_measurements_reach_from_6_4_to_13_6_percent():
    shares = [100 * r * 0.10473 / (1 + r * 0.10473) for r in (engine.SPEEDS[0][0], engine.SPEEDS[-1][0])]
    assert [f"{share:.1f}" for share in shares] == ["6.4", "13.6"]


def test_the_fastest_mixture_is_a_little_richer_than_the_exact_one():
    fastest = max(range(500, 1501), key=lambda k: engine.burning_cm_s(k / 100))
    assert fastest == 991


@pytest.mark.parametrize("pct", [3.0, 4.99, 15.01, 17.0])
def test_outside_5_to_15_percent_nothing_burns(pct):
    f = fireflame_figures(engine.Setup(pct, 8.0, 2.0))
    assert (f.speed_cm_s, f.quench_mm, f.passes, f.front_mm, f.end_s) == (None, None, False, 0.0, 0.0)


@pytest.mark.parametrize("pct", engine.LIMITS_PCT)
def test_at_the_limits_it_burns_at_the_assumed_5_cm_a_second(pct):
    f = fireflame_figures(engine.Setup(pct, 8.0))
    assert f.speed_cm_s == pytest.approx(engine.LIMIT_CM_S) == 5
    assert not f.passes


def test_the_faster_the_flame_the_narrower_the_hole_it_gets_through():
    assert engine.quench_mm(20) == pytest.approx(2 * engine.quench_mm(40))
    widths = {pct: fireflame_figures(engine.Setup(pct)).quench_mm for pct in (7.0, 8.0, 9.9, 12.0, 13.0)}
    assert min(widths, key=widths.get) == 9.9
    assert f"{widths[9.9]:.1f}" == "3.2"


def test_measured_holes_lie_within_a_quarter_of_the_model_s():
    off = {pct: engine.quench_mm(engine.burning_cm_s(pct)) / mm - 1 for pct, mm in engine.MEASURED}
    assert min(mm for _, mm in engine.MEASURED) == 3.6
    assert f"{100 * min(off.values()):.0f}" == "-12" and min(off, key=off.get) == 9.8
    assert f"{100 * max(off.values()):.0f}" == "24" and max(off, key=off.get) == 7.2


def test_the_flame_stops_at_a_narrow_net_and_crosses_a_wide_one():
    narrow = fireflame_figures(engine.Setup(9.5, 3.2, 2.0))
    wide = fireflame_figures(engine.Setup(9.5, 3.3, 2.0))
    assert not narrow.passes and narrow.front_mm == engine.ROOM_MM
    assert wide.passes and wide.front_mm == 2 * engine.ROOM_MM
    assert f"{narrow.end_s:.2f}" == "0.11" and wide.end_s == 2 * narrow.end_s


def test_on_its_way_the_flame_has_come_speed_times_time():
    f = fireflame_figures(engine.Setup(9.5, 0.65, 0.05))
    assert f.front_mm == pytest.approx(10 * f.speed_cm_s * 0.05)
    slowest = fireflame_figures(engine.Setup(5.0, 8.0, 2.0))
    assert slowest.end_s < engine.LONGEST_S and slowest.front_mm == engine.ROOM_MM


def test_the_figures_of_davy_s_story_are_what_they_say():
    assert f"{25.4 / 7:.1f}" == "3.6"
    # Six to seven feet a second.
    assert f"{6 * 0.3048:.1f}" == "1.8" and f"{7 * 0.3048:.1f}" == "2.1"
    assert engine.PECLET == sum(PECLET_LEAN_TO_RICH) / 2 == 52.5
    # Where the source's number leaves that range, the page's lies between its ends.
    assert PECLET_RICHER[0] < engine.PECLET < PECLET_RICHER[1]


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"methane_pct": 2.9}, "3 to 17 percent"),
        ({"methane_pct": 17.1}, "3 to 17 percent"),
        ({"methane_pct": math.nan}, "3 to 17 percent"),
        ({"hole_mm": 0.2}, "0.3 to 8 mm"),
        ({"hole_mm": 8.1}, "0.3 to 8 mm"),
        ({"passed_s": -0.1}, "0 to 2 s"),
        ({"passed_s": 2.1}, "0 to 2 s"),
    ],
)
def test_a_setup_outside_the_page_s_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Setup(**change)


def test_impossible_mixtures_speeds_and_nets_are_refused():
    for pct in (-1.0, 100.0, math.nan):
        with pytest.raises(ValueError, match="below 100"):
            engine.equivalence(pct)
    for speed in (0.0, -1.0, math.nan):
        with pytest.raises(ValueError, match="above zero"):
            engine.quench_mm(speed)
    for net in ((25, 0.04), (0, 0.01), (25, 0.0)):
        with pytest.raises(ValueError, match="leave holes"):
            engine.gauze_opening_mm(*net)


def test_the_checks_hold_and_say_what_they_say():
    by_key = {r.key: r for r in results("fireflame")}
    assert list(by_key) == ["exact", "fastest", "narrowest", "lean", "davy", "gauze"]
    for r in by_key.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{by_key['fastest'].measured:.1f}" == "37.2"
    assert f"{by_key['narrowest'].measured:.2f}" == "3.16"
    assert f"{by_key['lean'].measured:.1f}" == "5.7"
    assert f"{by_key['davy'].expected:.2f}" == "3.63"
    assert f"{by_key['gauze'].measured:.3f}" == "0.653"
