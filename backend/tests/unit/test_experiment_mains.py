"""Fifty times a second (``grid_frequency.py``): every figure its page states, the run
against an independent integration and against the balance worked by hand, who makes up
for the missing power at every moment, the sliders' ends, the refusals and the checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import mains as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import grid_frequency as grid
from staunlabor.domain.experiments.grid_frequency import Setup, run
from staunlabor.domain.experiments.grid_frequency import figures as mains_figures

pytestmark = pytest.mark.unit

PAGE = Setup()
NO_SECOND = Setup(secondary=False)
#: ENTSO-E, "Inertia and Rate of Change of Frequency (RoCoF)", 16 December 2020, §6.1.3: where its own
#: model settles some 30 s after a loss of 3 GW in its high-load scenario, without a second reserve.
ENTSOE_HIGH_LOAD_HZ = 49.92
#: The same section, low load: there it cuts off 1.5 GW of interruptible loads at 49.82 Hz.
INTERRUPTIBLE_HZ, INTERRUPTIBLE_GW = 49.82, 1.5
#: The countries of the synchronous area (ENTSO-E, press release of 6 March 2018).
COUNTRIES = 25
#: UCTE handbook: the starting time (Appendix 1, A.7), the secondary controller's usual time constant and
#: what primary controllers may pass over (Policy 1, A-S2.2).
START_TIMES_S = (10.0, 12.0)
SECONDARY_TIMES_S = (50.0, 200.0)
INSENSITIVITY_HZ = 0.01


def at(moments: tuple[grid.Moment, ...], seconds: float) -> grid.Moment:
    return min(moments, key=lambda m: abs(m.t - seconds))


def test_the_page_s_grid_loses_3_of_300_gw_and_falls_by_a_twentieth_of_a_hertz_a_second():
    assert (PAGE.missing_gw, PAGE.load_gw, PAGE.start_s) == (3.0, 300.0, 10.0)
    assert (PAGE.reserve_gw, PAGE.ramp_s, PAGE.secondary) == (3.0, 30.0, True)
    # A hundredth of the load; one and a half million kettles of 2 kW.
    assert PAGE.missing_gw / PAGE.load_gw == 0.01
    assert PAGE.missing_gw * 1e9 / 2000 == 1.5e6
    f = mains_figures(PAGE)
    assert f"{f.rate_hz_s:.3f}" == "-0.050"
    assert f"{f.lowest_hz:.2f}" == "49.61" and f"{f.lowest_s:.0f}" == "18"
    assert f.steady_hz is not None and f"{f.steady_hz:.3f}" == "49.833"
    assert f.shed_s is None
    assert f"{f.characteristic:.1f}" == "18.0"
    # Back at 50 Hz within the quarter hour, the clocks half a second behind for good.
    assert f"{f.end_hz:.3f}" == "50.000" and f"{f.clock_s:.1f}" == "0.5"


def test_what_the_page_chose_lies_within_what_the_handbook_names():
    assert START_TIMES_S == (10, 12) and START_TIMES_S[0] <= PAGE.start_s <= START_TIMES_S[1]
    assert SECONDARY_TIMES_S == (50, 200) and SECONDARY_TIMES_S[0] <= grid.SECONDARY_S <= SECONDARY_TIMES_S[1]
    # Left out, and small against what reserve and consumers leave.
    assert INSENSITIVITY_HZ == 0.01 and -grid.steady_hz(PAGE) / INSENSITIVITY_HZ > 10
    assert COUNTRIES > 20


def test_the_page_s_run_passes_the_frequency_at_which_interruptible_loads_may_go():
    assert (INTERRUPTIBLE_HZ, INTERRUPTIBLE_GW) == (49.82, 1.5)
    assert grid.F0 + grid.SHED_HZ < mains_figures(PAGE).lowest_hz < INTERRUPTIBLE_HZ


def test_a_used_up_reserve_leaves_the_last_gigawatt_to_the_consumers():
    end = run(Setup(missing_gw=4.0, secondary=False), 900, 1)[-1]
    assert end.primary_gw == pytest.approx(3.0) and end.loads_gw == pytest.approx(1.0)


def test_the_wheels_hold_five_seconds_of_the_load():
    assert grid.stored_gws(PAGE) == 1500.0
    assert grid.stored_gws(PAGE) / PAGE.load_gw == 5.0 == PAGE.start_s / 2
    # A rotor with one pair of poles turns 3000 times a minute, once a cycle.
    assert 60 * grid.F0 == 3000.0
    assert f"{60 * mains_figures(PAGE).lowest_hz:.0f}" == "2977"


def test_in_the_first_moment_the_wheels_make_up_for_all_of_it():
    first, *_ = run(PAGE, 60, 1)
    assert first.wheels_gw == 3.0
    assert first.loads_gw == first.primary_gw == first.secondary_gw == 0.0
    for m in run(PAGE, 900, 20):
        assert m.wheels_gw + m.loads_gw + m.primary_gw + m.secondary_gw == pytest.approx(3.0, abs=1e-12)
    # At the lowest point the wheels give nothing any more, afterwards they take back.
    m = at(run(PAGE, 60, 1), mains_figures(PAGE).lowest_s)
    assert abs(m.wheels_gw) < 0.01
    assert at(run(PAGE, 60, 1), 25).wheels_gw < -0.5


def test_one_lamp_moves_the_frequency_by_less_than_a_billionth_of_a_hertz():
    f = mains_figures(PAGE)
    assert f"{-f.lamp_hz * 1e9:.2f}" == "0.56"
    assert 0.5 < -f.lamp_hz * 1e9 < 0.6
    # 18 million lamps of 10 W at once, 180 MW, for a lasting hundredth of a hertz.
    lamps = 0.01 / -f.lamp_hz
    assert lamps == pytest.approx(18e6, rel=1e-12)
    assert lamps * grid.LAMP_W / 1e6 == pytest.approx(180.0, rel=1e-12)


def test_without_the_second_reserve_it_stays_a_sixth_of_a_hertz_low():
    f = mains_figures(NO_SECOND)
    assert f"{50 - f.end_hz:.3f}" == "0.167"
    assert f.end_hz == pytest.approx(f.steady_hz, abs=1e-9)
    # The association's finer model, with loads that help more, loses about half of that.
    assert f"{f.end_hz:.2f}" == "49.83" and f.end_hz < ENTSOE_HIGH_LOAD_HZ
    # A clock on the mains falls 12 s behind in an hour of it.
    assert (50 - f.end_hz) / 50 * 3600 == pytest.approx(12.0, rel=1e-6)
    end = run(NO_SECOND, 900, 1)[-1]
    # The reserve carries 2.5 GW, the loads take half a gigawatt less.
    assert f"{end.primary_gw:.2f}" == "2.50" and f"{end.loads_gw:.2f}" == "0.50"
    assert abs(end.wheels_gw) < 1e-9


def test_half_the_turning_mass_falls_twice_as_fast_and_deeper():
    half = Setup(start_s=5.0)
    f, g = mains_figures(PAGE), mains_figures(half)
    assert g.rate_hz_s == 2 * f.rate_hz_s
    assert f"{g.lowest_hz:.2f}" == "49.46" and f"{g.lowest_s:.0f}" == "14"
    # Where it stays has nothing to do with the mass.
    assert g.steady_hz == f.steady_hz
    # Off peak (150 GW) it is too much for a reserve that takes half a minute, not for one that takes five seconds.
    slow = Setup(load_gw=150.0, start_s=5.0)
    assert mains_figures(slow).shed_s is not None and f"{mains_figures(slow).shed_s:.0f}" == "9"
    quick = mains_figures(Setup(load_gw=150.0, start_s=5.0, ramp_s=5.0))
    assert quick.shed_s is None and f"{quick.lowest_hz:.2f}" == "49.61"


def test_the_handbook_s_design_case_stays_within_800_millihertz():
    f = mains_figures(Setup(load_gw=150.0))
    assert f"{1000 * (50 - f.lowest_hz):.0f}" == "780"
    assert 50 - f.lowest_hz < 0.8


def test_twice_the_reference_incident_with_the_same_reserve_cuts_consumers_off():
    f = mains_figures(Setup(missing_gw=6.0))
    assert f.shed_s is not None and f"{f.shed_s:.0f}" == "19"
    assert f.steady_hz is None and f.end_hz <= 49.0
    moments = run(Setup(missing_gw=6.0), 900, 20)
    assert moments[-1].t == f.shed_s and moments[-2].deviation_hz > grid.SHED_HZ


def test_the_clocks_of_2018_were_345_6_seconds_late_and_take_three_weeks_to_catch_up():
    assert grid.clock_lag_s(49.996, 50) == pytest.approx(345.6, rel=1e-9)
    assert f"{grid.clock_lag_s(49.996, 50) / 60:.1f}" == "5.8"
    # At 50.01 Hz (the handbook's correction, Policy 1, D-S4) a clock gains 17.28 s a day.
    gain = -grid.clock_lag_s(50.01, 1)
    assert gain == pytest.approx(17.28, rel=1e-9)
    assert f"{360 / gain:.0f}" == "21"
    # The run's own count is the same rule: its mean over its length.
    moments = run(NO_SECOND, 900, 1)
    mean = 50 + sum((a.deviation_hz + b.deviation_hz) / 2 * (b.t - a.t) for a, b in itertools.pairwise(moments)) / 900
    assert grid.clock_lag_s(mean, 900 / 86400) == pytest.approx(moments[-1].cycles / 50, rel=1e-5)


def test_the_run_is_the_same_as_small_euler_steps_of_the_same_balance():
    """Written out again: 1 ms steps, the ramp and the droop by hand."""
    for s in (PAGE, Setup(load_gw=150.0, start_s=5.0, ramp_s=5.0), Setup(4.0, 200.0, 12.0, 2.0, 10.0, True)):
        x = first = second = 0.0
        h, m = 1e-3, s.start_s * s.load_gw / 50
        want = {round(p.t, 3): p for p in run(s, 60, 200)}
        for i in range(1, 60_001):
            wish = max(-s.reserve_gw, min(s.reserve_gw, -5 * s.reserve_gw * x))
            speed = max(-s.reserve_gw / s.ramp_s, min(s.reserve_gw / s.ramp_s, wish - first))
            more = -(5 * s.reserve_gw + s.load_gw / 100) * x / 100 if i > 30_000 else 0.0
            x, first, second = (
                x + h * (first + second - s.load_gw / 100 * x - s.missing_gw) / m,
                first + h * speed,
                second + h * more,
            )
            if i % 10_000 == 0 and i / 1000 in want:
                assert want[i / 1000].deviation_hz == pytest.approx(x, abs=5e-4), (s, i)
                assert want[i / 1000].primary_gw == pytest.approx(first, abs=5e-3), (s, i)


def test_the_step_is_fine_enough(monkeypatch: pytest.MonkeyPatch):
    worst = Setup(1.0, 100.0, 3.0, 6.0, 2.0, True)
    coarse = [mains_figures(s).lowest_hz for s in (PAGE, worst)]
    monkeypatch.setattr(grid, "STEP_S", 0.0125)
    for a, s in zip(coarse, (PAGE, worst), strict=True):
        assert mains_figures(s).lowest_hz == pytest.approx(a, abs=1e-4)


def test_at_every_setting_the_run_ends_at_49_hz_or_comes_back():
    for missing, load, start, reserve, ramp in itertools.product(
        (1.0, 5.0), (150.0, 400.0), (4.0, 14.0), (0.0, 1.0, 5.0), (2.0, 30.0)
    ):
        s = Setup(missing, load, start, reserve, ramp)
        f = mains_figures(s)
        if f.shed_s is None:
            assert abs(f.end_hz - 50) < 0.002, s
            assert f.lowest_hz > 49
        else:
            assert f.end_hz <= 49 + 1e-8 and f.steady_hz is None, s
        assert f.lowest_hz <= 50 and math.isfinite(f.clock_s)


def test_the_loads_alone_come_to_rest_at_49_hz_when_a_hundredth_of_them_is_missing():
    f = mains_figures(Setup(reserve_gw=0.0, secondary=False))
    assert f.shed_s is not None and f.steady_hz is None and f.end_hz == pytest.approx(49.0, abs=1e-8)
    # With 2 GW missing they hold it at 49.33 Hz; with the second reserve it never gets that low.
    g = mains_figures(Setup(missing_gw=2.0, reserve_gw=0.0, secondary=False))
    assert g.steady_hz is not None and f"{g.steady_hz:.2f}" == "49.33"
    late = mains_figures(Setup(reserve_gw=0.0))
    assert late.shed_s is None and late.steady_hz is None and f"{late.lowest_hz:.2f}" == "49.14"
    assert late.lowest_s > grid.SECONDARY_FROM_S


def test_nothing_missing_changes_nothing():
    f = mains_figures(Setup(missing_gw=0.0))
    assert f.lowest_hz == f.end_hz == f.steady_hz == 50.0
    assert f.rate_hz_s == 0 and f.clock_s == 0 and f.shed_s is None


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"missing_gw": -1.0}, "drop out"),
        ({"missing_gw": 6.1}, "drop out"),
        ({"load_gw": 99.0}, "the load is"),
        ({"load_gw": math.nan}, "the load is"),
        ({"start_s": 2.0}, "the starting time is"),
        ({"reserve_gw": 7.0}, "the reserve is"),
        ({"ramp_s": 1.0}, "the reserve arrives"),
    ],
)
def test_the_engine_refuses_what_no_grid_here_can_be(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)  # type: ignore[arg-type]


def test_the_engine_refuses_runs_and_clocks_it_cannot_reckon():
    for seconds in (0.0, 3601.0, math.nan):
        with pytest.raises(ValueError, match="a run is"):
            run(PAGE, seconds, 1)
    for every in (0, 1.5, True):
        with pytest.raises(ValueError, match="a moment is kept"):
            run(PAGE, 60, every)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="mean frequency"):
        grid.clock_lag_s(60.0, 1)
    with pytest.raises(ValueError, match="clocks are watched"):
        grid.clock_lag_s(50.0, -1)


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("mains")}
    assert list(found) == ["falls", "table", "stays", "lowest", "used_up", "clocks"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, True, True, False]
    assert f"{found['falls'].expected:.2f}" == "0.10"
    assert found["table"].expected == 16.5
    assert f"{1000 * found['stays'].measured:.1f}" == "181.8"
    assert f"{1000 * found['lowest'].expected:.0f}" == "778" and f"{1000 * found['lowest'].measured:.0f}" == "780"
    assert f"{found['used_up'].expected:.3f}" == "0.333"
    assert f"{found['clocks'].measured:.0f}" == "346" and f"{100 * found['clocks'].deviation:.0f}" == "4"
    assert len(checks.CASES) == 6
