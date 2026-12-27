"""The bell that switches itself off: every figure the page states, the run against a plain integration of the same
equations, the energy, the refusals."""

from __future__ import annotations

import math
from dataclasses import astuple, replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import doorbell_figures, doorbell_trace
from staunlabor.domain.experiments import electric_bell as e

pytestmark = pytest.mark.unit

PAGE = e.Bell()
NO_LAG = replace(PAGE, inductance_mh=0.0)


def rate(**change: float) -> float:
    return doorbell_figures(replace(PAGE, **change)).strikes_hz


def outcome(**change: float) -> str:
    return doorbell_figures(replace(PAGE, **change)).outcome


def test_the_page_s_bell_rings_21_4_times_a_second():
    f = doorbell_figures(PAGE)
    assert f.outcome == "rings" and f"{f.strikes_hz:.1f} {f.breaks_hz:.1f} {f.own_hz:.1f}" == "21.4 21.4 12.3"
    assert f.reach_mm == pytest.approx(3) and e.CONTACT_MM == 1.0
    assert (f.end_a, f.lag_ms) == pytest.approx((0.75, 5.0))
    # Chosen, and said so on the page.
    assert (e.MASS_KG, e.COIL_OHM, e.PULL_N_A2, e.DAMPING, e.BOUNCE) == (0.01, 8.0, 0.4, 1 / 20, 0.5)
    assert e.RUN_IN_S == 4.0


def test_the_magnet_gives_more_than_it_takes_and_the_spark_gets_far_more():
    f = doorbell_figures(PAGE)
    assert f"{f.given_mj:.2f} {f.taken_mj:.2f} {f.gain_mj:.2f}" == "0.51 -0.21 0.30"
    assert f"{f.gain_mj:.3f} {f.spark_mj:.1f}" == "0.297 11.2"


def test_the_loop_s_area_is_the_work_that_remains():
    loop = doorbell_figures(PAGE).loop
    area = sum((x1 - x0) * (n0 + n1) / 2 for (x0, n0), (x1, n1) in pairwise(loop))
    # The last look before the opening is up to a tenth of a millisecond old.
    assert area == pytest.approx(doorbell_figures(PAGE).gain_mj, rel=0.03)


def test_without_inductance_it_never_strikes_and_stands_within_two_seconds():
    f = doorbell_figures(NO_LAG)
    assert (f.outcome, f.reach_mm, f.loop) == ("stands", pytest.approx(1), [])
    state = e.State()
    while not state.hovers:
        state = e.advance(NO_LAG, state, 0.01)
    assert 1.5 < state.t < 2 and state.strikes == 0
    # Standing there, the pull is the spring's.
    assert e.pull_n(e.advance(NO_LAG, state, 0.01)) == pytest.approx(PAGE.spring_n_m * 1e-3)
    # It lets go when the battery fails, and rings when the coil gets its lag back.
    assert e.advance(replace(NO_LAG, battery_v=1.0), state, 5).x < 2e-4
    assert e.advance(PAGE, state, 1).strikes > 10


def test_it_rings_from_10_mh_on():
    assert outcome(inductance_mh=9.0) == "hums" and outcome(inductance_mh=10.0) == "rings"
    assert all(outcome(inductance_mh=v) == "hums" for v in (1.0, 3.0, 6.0))
    assert all(outcome(inductance_mh=v) == "rings" for v in (15.0, 25.0, 60.0, 100.0))


def test_an_arm_that_already_swings_goes_on_where_one_at_rest_never_opens_the_contact():
    swinging = e.advance(PAGE, e.State(), 4)

    def openings(battery_v: float) -> int:
        """In the second after five more on the weaker battery."""
        weak = replace(PAGE, battery_v=battery_v)
        later = e.advance(weak, swinging, 5)
        return e.advance(weak, later, 1).breaks - later.breaks

    assert [outcome(battery_v=v) for v in (2.0, 2.1, 2.3)] == ["held"] * 3
    assert openings(2.3) > 10 and openings(2.1) > 10 and openings(2.0) == 0


def test_the_rate_goes_by_the_battery_and_the_gong_more_than_by_the_spring():
    assert outcome(battery_v=2.3) == "held" and outcome(battery_v=2.4) == "hums"
    assert [f"{rate(battery_v=v):.0f}" for v in (4.0, 6.0, 12.0)] == ["16", "21", "37"]
    assert [f"{rate(spring_n_m=k):.0f}" for k in (30.0, 180.0)] == ["20", "25"]
    assert rate(gong_mm=1.5) > 30 and rate(gong_mm=5.0) < 18
    assert f"{doorbell_figures(PAGE).own_hz:.0f}" == "12"


def plain(bell: e.Bell, seconds: float, dt: float) -> tuple[int, float]:
    """The same equations stepped plainly (midpoint rule): openings and place after ``seconds``."""
    k, m, b = bell.spring_n_m, 0.01, 2 * 0.05 * math.sqrt(bell.spring_n_m * 0.01)
    x = v = i = 0.0
    closed, opened = True, 0
    for _ in range(round(seconds / dt)):
        rise = (bell.battery_v - 8 * i) / (bell.inductance_mh / 1000) if closed else 0.0
        middle = i + rise * dt / 2
        a0 = (0.4 * i * i - k * x - b * v) / m
        xm, vm = x + v * dt / 2, v + a0 * dt / 2
        a1 = (0.4 * middle * middle - k * xm - b * vm) / m
        x, v, i = x + vm * dt, v + a1 * dt, i + (bell.battery_v - 8 * middle) / (bell.inductance_mh / 1000) * dt
        if closed and x > 1e-3:
            closed, opened = False, opened + 1
        elif not closed and x < 1e-3:
            closed = True
        if not closed:
            i = 0.0
        if x > bell.gong_mm / 1000 and v > 0:
            v = -v / 2
    return opened, x


def test_the_exact_pieces_agree_with_a_plain_integration():
    opened, x = plain(PAGE, 0.25, 4e-6)
    state = e.advance(PAGE, e.State(), 0.25)
    assert (state.breaks, state.x) == (opened, pytest.approx(x, abs=3e-5))


def test_the_steps_do_not_matter():
    whole = e.advance(PAGE, e.State(), 0.1)
    state = e.State()
    for _ in range(1000):
        state = e.advance(PAGE, state, 1e-4)
    assert astuple(state) == pytest.approx(astuple(whole), abs=1e-9)


def test_the_trace_starts_at_rest_and_counts_the_time():
    trace = doorbell_trace(PAGE, 0.5, 5)
    assert trace[0] == (0.0, 0.0, 0.0) and [t for t, _, _ in trace] == pytest.approx([0, 0.1, 0.2, 0.3, 0.4, 0.5])
    # The trick's bell without inductance does not reach the gong once.
    assert max(x for _, x, _ in doorbell_trace(NO_LAG, 0.5, 500)) < 2.6


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"battery_v": 0.9}, "1 to 12 V"),
        ({"spring_n_m": 201.0}, "30 to 200 N/m"),
        ({"inductance_mh": math.nan}, "0 to 100 mH"),
        ({"inductance_mh": 0.5}, "at least 1 mH"),
        ({"gong_mm": 1.0}, r"1\.5 to 8 mm"),
    ],
)
def test_it_refuses_what_is_no_bell(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_a_run_or_a_trace_without_bounds():
    for seconds in (-1.0, 21.0, math.nan):
        with pytest.raises(ValueError, match="naught to 20 s"):
            e.advance(PAGE, e.State(), seconds)
    for seconds, points in ((0.0, 10), (1.0, 0), (1.0, 2001)):
        with pytest.raises(ValueError, match="1 to 2000 points"):
            doorbell_trace(PAGE, seconds, points)


def test_its_checks_hold():
    checked = {r.key: r for r in results("doorbell")}
    assert list(checked) == ["undone", "stands", "lag", "fourfold", "spark", "balance"]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert f"{checked['spark'].measured:.1f} {checked['balance'].measured:.3f}" == "10.3 0.297"
    first = e.advance(PAGE, e.State(), 0.02)
    assert first.breaks == 1 and f"{1000 * first.broke_t:.0f}" == "16"
