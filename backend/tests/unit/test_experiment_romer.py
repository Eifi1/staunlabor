"""The late moon's engine against the physics its page states.

Every figure in the page's sentences is asserted here: Io's 42 h 27.5 min and the 42 h 28.6 min
between two eclipses; at most 14 s more from one eclipse to the next, 0.2 s after the first,
24 s after ten, 3.2 min after thirty, 11.4 min after 67 and 11.6 min after four months; 16.6 min
at the far side; the 299 million km and the speeds that 16.6, 22 and other minutes give; how far
off a timetable with none or with 22 minutes is; the times of 1672 and 1676; Huygens's toises;
the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import roemer_figures
from staunlabor.domain.experiments import roemer_light as engine

pytestmark = pytest.mark.unit

#: How late the eclipse of 9 November 1676 was seen in Paris, minutes (Bobis and Lequeux 2008, p. 100).
SEEN_LATE_MIN = 10


def _at(day: float, minutes: float = 0.0) -> engine.RoemerFigures:
    return roemer_figures(engine.Setup(day, minutes))


def _late_after(eclipses: int) -> float:
    return _at(eclipses * engine.interval_days()).late_s


def test_io_goes_round_in_42_h_27_5_min_and_meets_the_shadow_a_minute_later():
    assert f"{60 * (engine.IO_H - 42):.1f}" == "27.5"
    interval = _at(0).interval_h
    assert f"{60 * (interval - 42):.1f}" == "28.6" and f"{interval:.2f}" == "42.48"
    assert 60 < 3600 * (interval - engine.IO_H) < 65


def test_the_way_is_the_law_of_cosines():
    r, a = engine.AU_M, engine.JUPITER_M
    for day in (3.0, 87.0, 131.0, 250.0, 390.0):
        phi = 2 * math.pi * day / engine.SYNODIC_DAYS
        distance = math.sqrt(r * r + a * a - 2 * r * a * math.cos(phi))
        assert _at(day).extra_way_m == pytest.approx(distance - (a - r), rel=1e-9)
    assert _at(0).extra_way_m == 0.0 and _at(0).late_s == 0.0
    assert f"{a / r:.1f}" == "5.2"
    # As the legends have them, in their symbols' units.
    assert f"{r / 1e9:.1f}" == "149.6" and f"{a / 1e9:.1f}" == "778.5" and f"{24 * engine.JUPITER_DAYS:.0f}" == "103982"


def test_each_eclipse_adds_14_s_at_most_and_the_sum_is_minutes():
    days = [k / 4 for k in range(4 * 398)]
    gains = [_at(d).gain_s for d in days]
    assert f"{max(gains):.0f}" == "14" and f"{min(gains):.0f}" == "-14"
    # The most is added about where Jupiter stands at a right angle to the sun, 87 days on.
    assert abs(days[gains.index(max(gains))] - 87.4) < 1.5
    assert f"{_late_after(1):.1f}" == "0.2" and f"{_late_after(10):.0f}" == "24"
    assert f"{_late_after(30) / 60:.1f}" == "3.2" and f"{_late_after(67) / 60:.1f}" == "11.4"


def test_after_four_months_11_6_min_and_at_the_far_side_16_6():
    assert engine.VISIBLE_DAYS == 120
    f = _at(120)
    assert f.eclipses == 67 and f"{f.late_s / 60:.1f}" == "11.6" and f"{f.extra_way_m / 1e9:.0f}" == "209"
    far = _at(engine.SYNODIC_DAYS / 2)
    assert f"{far.late_s / 60:.1f}" == "16.6" and f"{far.extra_way_m / 1e9:.0f}" == "299"
    assert far.late_s == pytest.approx(far.crossing_s, rel=1e-12)
    assert f"{_at(87.444).late_s / 60:.1f}" == "7.5"


def test_the_eclipses_are_seen_four_months_before_and_after_an_opposition_only():
    assert [_at(d).visible for d in (0, 120, 121, 199, 278, 279, 398.88)] == [
        True,
        True,
        False,
        False,
        False,
        True,
        True,
    ]
    # The gap, 159 days, is Wikipedia's "about five or six months".
    assert 5 < (engine.SYNODIC_DAYS - 240) / 30.4 < 6


def test_the_reader_s_minutes_give_the_speed_and_only_the_right_ones_fit():
    none, right, roemer = _at(120), _at(120, 998.0095676723129 / 60), _at(120, engine.ROEMER_MINUTES)
    assert none.speed_m_s is None and none.miss_s == none.late_s == none.worst_s
    assert right.speed_m_s == pytest.approx(engine.LIGHT_M_S, rel=1e-12) and abs(right.worst_s) < 1e-9
    assert f"{roemer.speed_m_s / 1e3:.0f}" == "226663" and f"{roemer.worst_s / 60:.1f}" == "-3.7"
    assert f"{1 - roemer.speed_m_s / engine.LIGHT_M_S:.2f}" == "0.24"
    # On the slider's tenths, 16.6 and 16.7 are within the page's three seconds, their neighbours are not.
    fits = [m / 10 for m in range(1, 301) if abs(_at(0, m / 10).worst_s) < 3]
    assert fits == [16.6, 16.7]


def test_the_ten_minutes_of_november_1676_are_today_s_light_not_roemer_s_22_minutes():
    more = _at(131).late_s - _at(37).late_s
    assert f"{more / 60:.1f}" == "11.2"
    his = _at(131, 22).allowed_s - _at(37, 22).allowed_s
    assert f"{his / 60:.1f}" == "14.8"
    # The eclipse of 9 November, a week before, was seen 10 min late: the model has the same.
    assert f"{(_at(124).late_s - _at(37).late_s) / 60:.0f}" == f"{SEEN_LATE_MIN}"


def test_of_the_16_minutes_of_spring_1672_the_light_makes_under_three():
    day = 86_400
    first = 7 * day + (9 * 3600 + 52 * 60 + 30) - (7 * 3600 + 58 * 60 + 25)
    whole = 53 * day + (10 * 3600 + 30 * 60 + 6) - (7 * 3600 + 58 * 60 + 25)
    assert first / 4 == 42 * 3600 + 28 * 60 + 31.25
    late = whole - 30 * first / 4
    assert f"{late / 60:.0f}" == "16"
    model = (_at(58).late_s - _at(5).late_s) - 30 * (_at(12).late_s - _at(5).late_s) / 4
    assert f"{model / 60:.1f}" == "2.6"
    # Two minutes' error in the first week, over four rounds, grows to a quarter of an hour over thirty.
    assert 30 * 2 / 4 == 15


def test_huygens_s_110_million_toises_a_second_are_214_000_km():
    toise_m = 54_000 / 27_706
    assert f"{toise_m:.3f}" == "1.949"
    assert f"{110e6 * toise_m / 1e6:.0f}" == "214"


@pytest.mark.parametrize("day", [-1, 399, math.nan])
def test_a_day_outside_the_two_oppositions_is_refused(day):
    with pytest.raises(ValueError, match="from one opposition to the next"):
        engine.Setup(day=day)


@pytest.mark.parametrize("minutes", [-0.1, 30.1, math.inf])
def test_more_minutes_than_the_timetable_has_are_refused(minutes):
    with pytest.raises(ValueError, match="0 to 30 minutes"):
        engine.Setup(minutes=minutes)


def test_the_six_checks_hold_and_their_words_state_their_figures():
    found = {r.key: r for r in results("romer")}
    assert list(found) == ["crossing", "roemer", "march", "november", "shadow", "quadrature"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["shadow", "quadrature"]
    assert found["crossing"].expected == 998
    # The page's 42 h 28 min 37 s against the 31 s of 1672.
    assert f"{3600 * found['march'].measured - 42 * 3600 - 28 * 60:.0f}" == "37"
    assert f"{found['quadrature'].expected:.0f}" == "451"
