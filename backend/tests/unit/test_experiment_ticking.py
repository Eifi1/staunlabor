"""The page "ticking" (``relaxation_ticker``) against the physics its sentences state.

Every figure in the page's catalogue sentences is asserted here: the flasher's 73 flashes a
minute, dark 0.52 s and lit 0.30 s; the two goals, 12 V and 3 V, on either side of 8 and 4 V;
that it stays dark at 8 V and lit from 50 kΩ down, and ticks quickest near 65 kΩ; the store
of twice the size and half the pace; the pulses that lead when quicker and do not when slower;
van der Pol's round and jerky swings, their periods, their size of 2 from any start; the
refusals; and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import relaxation_ticker as ticker

pytestmark = pytest.mark.unit

PAGE = ticker.Setup()


def rate(**change: float) -> float | None:
    return ticker.figures(replace(PAGE, **change)).per_min


def test_the_flasher_goes_73_times_a_minute_dark_for_0_52_s_and_lit_for_0_30():
    f = ticker.figures(PAGE)
    assert (PAGE.supply_v, PAGE.fill_kohm, PAGE.store_uf, PAGE.drain_kohm) == (12, 75, 10, 25)
    assert (PAGE.upper_v, PAGE.lower_v) == (8, 4)
    assert f.mode == "ticks"
    assert f"{f.dark_s:.2f} {f.lit_s:.2f} {f.period_s:.2f} {f.per_min:.0f}" == "0.52 0.30 0.82 73"
    assert f"{100 * f.lit_share:.0f}" == "37"
    # Within what the law asks of an indicator, and within a resting heart's range.
    assert ticker.INDICATOR_PER_MIN == (60, 120) and ticker.HEART_PER_MIN == (60, 100)
    for low, high in (ticker.INDICATOR_PER_MIN, ticker.HEART_PER_MIN):
        assert low <= f.per_min <= high


def test_each_state_heads_for_a_goal_beyond_its_threshold():
    assert ticker.goal_v(PAGE, False) == 12 > PAGE.upper_v
    assert ticker.goal_v(PAGE, True) == 3 < PAGE.lower_v
    assert ticker.tau_s(PAGE, False) == 0.75 and ticker.tau_s(PAGE, True) == 0.1875


def test_one_state_that_can_last_ends_the_ticking():
    dark = ticker.figures(replace(PAGE, supply_v=8.0))
    assert dark.mode == "dark" and dark.per_min is None and dark.dark_s is None and dark.lit_s is not None
    lit = ticker.figures(replace(PAGE, fill_kohm=50.0))
    assert lit.mode == "lit" and lit.per_min is None and lit.lit_s is None and lit.dark_s is not None
    assert ticker.figures(PAGE).least_kohm == 50
    assert rate(supply_v=8.01) is not None and rate(fill_kohm=50.1) is not None
    # Stuck for good: an hour later the lamp is as it was.
    later = ticker.advance(replace(PAGE, supply_v=8.0), ticker.State(), 3600)
    assert later.own == 0 and not later.state.lit and later.state.volts == pytest.approx(8)
    later = ticker.advance(replace(PAGE, fill_kohm=50.0), ticker.State(), 3600)
    assert later.own == 1 and later.state.lit


def test_where_both_can_last_it_stays_as_it_is():
    both = replace(PAGE, supply_v=7.0, lower_v=2.0, fill_kohm=50.0)
    assert ticker.figures(both).mode == "both"
    assert not ticker.advance(both, ticker.State(3.0, False), 100).state.lit
    assert ticker.advance(both, ticker.State(6.0, True), 100).state.lit


def test_filling_quicker_ticks_quicker_only_down_to_65_kohm():
    pace = {ohms: rate(fill_kohm=float(ohms)) or 0 for ohms in range(51, 301)}
    best = max(pace, key=lambda ohms: pace[ohms])
    assert 64 <= best <= 66 and f"{pace[best]:.0f}" == "75"
    assert f"{pace[300]:.0f}" == "26" and f"{pace[52]:.0f}" == "61"
    # The dark time only ever shrinks; it is the lit one that grows.
    assert f"{ticker.figures(replace(PAGE, fill_kohm=52.0)).lit_s:.2f}" == "0.62"


def test_twice_the_store_ticks_half_as_fast():
    assert rate(store_uf=20.0) == pytest.approx(rate() / 2, rel=1e-12)
    assert f"{rate(store_uf=20.0):.1f}" == "36.5"


def test_the_exact_steps_agree_with_small_ones_by_hand():
    """Euler's steps of the circuit's own currents, a hundred thousand a second, against :func:`advance`."""
    volts, lit, flashes, step = 0.0, False, 0, 1e-5
    for _ in range(round(5 / step)):
        amps = (PAGE.supply_v - volts) / (PAGE.fill_kohm * 1e3) - (volts / (PAGE.drain_kohm * 1e3) if lit else 0)
        volts += step * amps / (PAGE.store_uf * 1e-6)
        if (volts >= PAGE.upper_v) if not lit else (volts <= PAGE.lower_v):
            lit = not lit
            flashes += lit
    later = ticker.advance(PAGE, ticker.State(), 5.0)
    assert later.own == flashes == 6 and later.state.lit == lit
    assert later.state.volts == pytest.approx(volts, abs=2e-3)
    # In many small steps or in one, the same.
    state = ticker.State()
    for _ in range(300):
        state = ticker.advance(PAGE, state, 5 / 300).state
    assert state.volts == pytest.approx(later.state.volts, abs=1e-9)


def test_a_threshold_moved_past_the_voltage_tips_at_once():
    later = ticker.advance(PAGE, ticker.State(9.0, False), 0.0)
    assert later.state.lit and later.state.volts == 9.0 and later.own == 1
    later = ticker.advance(PAGE, ticker.State(3.5, True), 0.0)
    assert not later.state.lit and later.state.volts == 3.5


def test_quicker_pulses_lead_slower_ones_do_not():
    for pulses in (74.0, 90.0, 150.0):
        run = ticker.paced(replace(PAGE, pulses_per_min=pulses))
        assert run.led and run.per_min == pytest.approx(pulses)
    for pulses in (30.0, 60.0, 72.0):
        run = ticker.paced(replace(PAGE, pulses_per_min=pulses))
        assert not run.led and run.own_per_min > 0
    # At 60 a minute the lamp goes on 90 times, 60 of them by itself, and 30 pulses are lost.
    run = ticker.paced(replace(PAGE, pulses_per_min=60.0))
    assert (run.per_min, run.own_per_min, run.lost_per_min) == pytest.approx((90, 60, 30))


def test_a_flasher_that_no_longer_ticks_follows_the_pulses():
    still = replace(PAGE, supply_v=7.0, pulses_per_min=70.0)
    assert ticker.figures(still).mode == "dark"
    assert ticker.paced(still).led


def test_a_large_store_misses_pulses_that_come_too_fast():
    run = ticker.paced(replace(PAGE, store_uf=50.0, pulses_per_min=120.0))
    assert run.own_per_min == 0 and run.lost_per_min == pytest.approx(60) and run.per_min == pytest.approx(60)


def test_van_der_pol_swings_end_at_2_from_inside_and_outside():
    for start in (0.1, 4.0):
        run = ticker.swing(1.0, start)
        assert run.arrived and f"{run.last:.2f}" == "2.01"
    assert all(abs(ticker.cycle(mu).amplitude - 2) < 0.03 for mu in (0.1, 0.5, 1.0, 3.0, 10.0, 20.0))
    # Without mu every swing keeps its own size.
    for start in (0.1, 1.0, 4.0):
        run = ticker.swing(0.0, start)
        assert run.last == pytest.approx(start, rel=1e-4) and run.arrived is None
    # With little of it the way is long: not there yet.
    assert ticker.swing(0.1, 0.1).arrived is False
    # The run is a minute of the equation's own time.
    assert ticker.SPAN == 60


def test_round_at_small_mu_jerky_at_large():
    small, large = ticker.cycle(0.1), ticker.cycle(10.0)
    assert f"{small.period:.2f} {2 * math.pi:.2f}" == "6.29 6.28"
    assert f"{large.period:.1f}" == "19.1" and f"{ticker.cycle(1.0).period:.2f}" == "6.66"
    # The way between −1 and 1 takes a third of a round swing and 7 % of a jerky one.
    assert f"{100 * small.between:.0f} {100 * large.between:.0f}" == "33 7"
    # For large mu the period is 1.61·mu and something more; at 10 that something is 2.9.
    assert f"{3 - 2 * math.log(2):.2f}" == "1.61"
    assert f"{large.period - (3 - 2 * math.log(2)) * 10:.1f}" == "2.9"
    assert ticker.cycle(20.0).period / ((3 - 2 * math.log(2)) * 20) < 1.08


@pytest.mark.parametrize(
    ("mu", "period", "amplitude"),
    [(1, 6.66329, 2.00862), (3, 8.85909, 2.02330), (5, 11.61223, 2.02151), (4, 10.20352, 2.02296)],
)
def test_zonneveld_s_table(mu: float, period: float, amplitude: float):
    found = ticker.cycle(float(mu))
    assert found.period == pytest.approx(period, abs=1.5e-5)
    assert found.amplitude == pytest.approx(amplitude, abs=4e-5)


def test_the_engine_refuses_what_makes_no_sense():
    bad = [{"supply_v": 0.5}, {"supply_v": math.nan}, {"fill_kohm": 0.0}, {"store_uf": 1001.0}, {"drain_kohm": 0.5}]
    bad += [{"lower_v": 0.4}, {"upper_v": 4.4}, {"upper_v": 25.0}, {"pulses_per_min": -1.0}, {"pulses_per_min": 201.0}]
    for change in bad:
        with pytest.raises(ValueError, match=r"battery|parts|threshold|pulses"):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="time goes on"):
        ticker.advance(PAGE, ticker.State(), -1.0)
    with pytest.raises(ValueError, match="no pulses"):
        ticker.paced(PAGE)
    for mu in (-0.1, 20.1, math.nan):
        with pytest.raises(ValueError, match="mu is naught"):
            ticker.cycle(mu)
    with pytest.raises(ValueError, match="without mu"):
        ticker.cycle(0.0)
    for start in (0.0, 5.1, math.inf):
        with pytest.raises(ValueError, match="a swing starts"):
            ticker.swing(1.0, start)


def test_the_checks_hold():
    found = {r.key: r for r in results("ticking")}
    assert set(found) == {"dark", "period", "stuck", "led", "jerky", "round"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    # The digits the checks' own sentences name.
    assert f"{found['dark'].expected:.3f} {found['period'].expected:.3f}" == "0.520 0.822"
    assert f"{found['round'].expected:.4f} {found['jerky'].expected:.5f}" == "6.3807 19.07837"
