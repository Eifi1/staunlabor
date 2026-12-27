"""The discus against the wind (`discus_flight.py`): every figure the page and `docs/experiments.md` state is asserted here, and
the model's own checks: no air is the parabola, the coefficients repeat, the search finds what a full search finds."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.discusthrow import CASES
from staunlabor.domain.experiments import discus_flight as e
from staunlabor.domain.experiments.discus_flight import Throw

#: C. Frohlich's abstract (Am. J. Phys. 49, 1125): "8.2 m farther against a 10-m/sec wind than with such a wind".
FROHLICH_M = 8.2
#: F. Hildebrand et al. (2009): the best and the worst wind of 5 m/s, men's discus.
HILDEBRAND_M = (74.60, 65.30)


def _best(wind: float, speed: float = 25.0) -> e.Best:
    return e.best_throw(speed, wind)


def _flown(throw: Throw) -> float:
    return round(e.figures(throw).range_m, 1)


def test_the_pages_throw_goes_farther_against_the_wind_than_without_and_least_far_with_it() -> None:
    f = e.figures(Throw())
    assert (round(f.range_m, 1), round(f.still_m, 1), round(f.turned_m, 1)) == (70.7, 66.5, 63.3)
    assert round(f.gain_m, 1) == 4.2
    assert round(f.still_m - f.turned_m, 1) == 3.2
    assert round(f.vacuum_m, 1) == 62.1
    assert round(f.time_s, 1) == 4.0
    assert round(f.top_m, 1) == 13.2


def test_a_wind_of_5_m_s_from_ahead_makes_the_stream_a_third_stronger() -> None:
    f = e.figures(Throw())
    assert round(f.airspeed_m_s, 1) == 29.2
    assert round((f.airspeed_m_s / 25) ** 2, 2) == 1.37
    assert round(f.airspeed_m_s * 3.6) == 105
    assert round(e.figures(Throw(-5)).airspeed_m_s, 1) == 21.1


def test_the_disc_meets_the_air_from_above_at_first_and_ever_steeper_from_below() -> None:
    moments = e.flight(Throw()).moments
    assert round(moments[0].attack_deg) == -4
    assert moments[0].lift < 0
    attacks = [m.attack_deg for m in moments]
    assert attacks == sorted(attacks)
    assert round(attacks[-1]) == 59
    assert round(e.figures(Throw()).most_lift, 2) == 0.50


def test_lift_is_almost_four_times_the_drag_at_10_degrees_and_breaks_off_past_25() -> None:
    lift, drag = e.coefficients(10)
    assert round(lift / drag, 1) == 3.9
    ratios = {deg: e.coefficients(deg)[0] / e.coefficients(deg)[1] for deg in range(1, 90)}
    assert max(ratios, key=lambda deg: ratios[deg]) == 10
    assert max(range(91), key=lambda deg: e.coefficients(deg)[0]) == 25
    assert e.coefficients(25) == pytest.approx((0.79, 0.35))
    assert e.coefficients(30) == pytest.approx((0.65, 0.45))


def test_the_coefficients_are_alike_above_and_below_and_repeat_after_half_a_turn() -> None:
    for deg in (0.0, 3.0, 17.5, 44.0, 89.0):
        lift, drag = e.coefficients(deg)
        assert e.coefficients(-deg) == pytest.approx((-lift, drag))
        assert e.coefficients(deg + 180) == pytest.approx((lift, drag))
        assert e.coefficients(deg - 360) == pytest.approx((lift, drag))
    assert e.coefficients(90) == pytest.approx((0, 0.92))


def test_the_best_throw_gets_flatter_against_the_wind_and_steeper_with_it() -> None:
    found = {wind: _best(wind) for wind in (-10, -5, 0, 5, 10)}
    assert {w: (b.release_deg, b.tilt_deg, round(b.range_m, 1)) for w, b in found.items()} == {
        -10: (45, 45, 65.0),
        -5: (42, 33, 65.0),
        0: (38, 26, 66.9),
        5: (34, 22, 70.9),
        10: (29, 20, 78.4),
    }


def test_the_best_still_air_throw_gains_6_m_in_10_m_s_and_the_right_one_11() -> None:
    still = _best(0)
    unchanged = _flown(Throw(10, 25, still.release_deg, still.tilt_deg))
    assert unchanged == 72.9
    assert round(unchanged - still.range_m) == 6
    assert round(_best(10).range_m - still.range_m, 1) == 11.5


def test_hubbard_and_chengs_still_air_throw_goes_2_5_m_farther() -> None:
    still = next(case for case in CASES if case.key == "still")
    assert round(still.expected() - _best(0).range_m, 1) == 2.5


def test_the_stream_and_the_parabola_step_by_step() -> None:
    first = e.flight(Throw()).moments[0]
    assert (round(first.vx_m_s, 2), round(first.vy_m_s, 2)) == (20.48, 14.34)
    f = e.figures(Throw())
    assert (round(f.airspeed_m_s, 2), round(f.vacuum_m, 2)) == (29.24, 62.07)
    assert round(f.vacuum_m / first.vx_m_s, 2) == 3.03


def test_the_worst_tail_wind_is_7_to_8_m_s_and_more_of_it_carries_a_little_again() -> None:
    ranges = dict(zip(e.winds(), (b.range_m for b in e.best_by_wind(25)), strict=True))
    assert sorted(ranges, key=lambda w: ranges[w])[:2] == [-7, -8]
    assert abs(ranges[-7] - ranges[-8]) < 0.001
    assert ranges[-10] > ranges[-8]


def test_a_steep_throw_loses_to_the_head_wind() -> None:
    assert (_flown(Throw(10, 25, 60, 60)), _flown(Throw(0, 25, 60, 60))) == (22.0, 46.9)
    assert (_flown(Throw(10, 25, 45, 30)), _flown(Throw(0, 25, 45, 30))) == (64.9, 65.5)


def test_the_gain_lies_above_frohlichs_and_below_hildebrands() -> None:
    assert round(_best(10).range_m - _best(-10).range_m, 1) == 13.4 > FROHLICH_M
    best, worst = HILDEBRAND_M
    assert round(best - worst, 1) == 9.3
    assert round(_best(5).range_m - _best(-5).range_m, 1) == 5.9


@pytest.mark.parametrize(("speed", "wind"), [(18, -10), (25, -7), (25, 0), (25, 10), (28, 10)])
def test_the_search_finds_what_trying_every_pair_near_it_finds(speed: float, wind: float) -> None:
    best = _best(wind, speed)
    near = [
        e.flight(Throw(wind, speed, release, tilt)).range_m
        for release in range(max(15, int(best.release_deg) - 12), min(60, int(best.release_deg) + 12) + 1, 3)
        for tilt in range(max(0, int(best.tilt_deg) - 12), min(60, int(best.tilt_deg) + 12) + 1, 3)
    ]
    assert best.range_m >= max(near)


def test_without_air_the_steps_give_the_parabola(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(e, "AIR_KG_M3", 0.0)
    for throw in (Throw(), Throw(-10, 18, 60, 0), Throw(10, 28, 15, 60)):
        assert e.flight(throw).range_m == pytest.approx(e.vacuum_range(throw), rel=1e-4)


def test_a_finer_step_lands_in_the_same_place(monkeypatch: pytest.MonkeyPatch) -> None:
    coarse = e.flight(Throw(10)).range_m
    monkeypatch.setattr(e, "STEP_S", 0.002)
    assert e.flight(Throw(10)).range_m == pytest.approx(coarse, abs=0.01)


def test_the_readers_throw_in_every_wind_meets_its_own_range() -> None:
    ranges = {wind: e.flight(Throw(wind)).range_m for wind in e.winds()}
    assert len(ranges) == 21
    f = e.figures(Throw())
    assert (ranges[5], ranges[0], ranges[-5]) == (f.range_m, f.still_m, f.turned_m)


@pytest.mark.parametrize(
    "change",
    [{"wind_m_s": 10.5}, {"speed_m_s": 17}, {"release_deg": 61}, {"tilt_deg": -1}, {"wind_m_s": math.nan}],
)
def test_it_refuses_what_lies_outside_the_sliders(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="to"):
        e.flight(replace(Throw(), **change))
    with pytest.raises(ValueError, match="to"):
        e.vacuum_range(replace(Throw(), **change))


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_each_check_holds_within_its_tolerance(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
