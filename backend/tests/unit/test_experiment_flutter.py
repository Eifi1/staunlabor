"""The bridge that twisted, every figure its page states: the critical wind of the old deck and of a stiffer or a better
damped one, how fast the twist grows in the wind of 7 November 1940, the vortices that keep another time, and the sources'
numbers the prose repeats.
"""

from __future__ import annotations

import math
from dataclasses import replace
from datetime import date

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bridge_flutter as engine

START = engine.Deck()
MPH = 0.44704
FT = 0.3048


def _kmh(m_s: float) -> str:
    return f"{m_s * 3.6:.0f}"


def _critical(**change: float) -> str:
    return _kmh(engine.figures(replace(START, **change)).critical_m_s)


def test_the_page_starts_with_the_old_bridge_in_the_wind_of_that_morning():
    assert START.wind_m_s == pytest.approx(42 * MPH, rel=1e-12) and _kmh(START.wind_m_s) == "68"
    assert (START.damping, START.stiffness) == (0.005, 1.0)
    f = engine.figures(START)
    assert f.beat_hz == 0.2 and 1 / f.beat_hz == 5
    assert f"{engine.WIDTH_M:.1f}" == "11.9" and f"{8 * FT:.4f}" == str(engine.DEPTH_M)
    assert f"{engine.DEPTH_M:.1f}" == "2.4"


def test_above_30_km_h_the_air_feeds_in_more_than_the_deck_takes_out():
    f = engine.figures(START)
    assert _kmh(f.critical_m_s) == "30"
    just_under = engine.figures(replace(START, wind_m_s=f.critical_m_s - 0.1))
    just_over = engine.figures(replace(START, wind_m_s=f.critical_m_s + 0.1))
    assert just_under.net > 0 > just_over.net
    assert just_under.reach_s is None and just_over.reach_s > 0
    at = engine.figures(replace(START, wind_m_s=f.critical_m_s))
    assert at.net == pytest.approx(0, abs=1e-12) and at.double_s is None and at.reach_s is None


def test_in_that_wind_the_twist_doubles_in_37_seconds_and_reaches_40_degrees_in_under_three_minutes():
    f = engine.figures(START)
    assert f"{100 * f.fed:.1f}" == "2.0" and f"{100 * f.net:.1f}" == "-1.5"
    assert f"{f.fed / START.damping:.0f}" == "4"
    assert f"{f.double_s:.0f}" == "37" and f"{f.reach_s / 60:.1f}" == "2.6"
    # A swing is a tenth larger than the last.
    twist = engine.advance(START, engine.Twist(engine.START_RAD, 0.0), 5.0)
    assert f"{100 * (twist.size / engine.START_RAD - 1):.0f}" == "10"
    assert f"{math.degrees(engine.START_RAD):.0f}" == "2" and f"{math.degrees(engine.MOST_RAD):.0f}" == "40"
    full = engine.advance(START, engine.Twist(engine.START_RAD, 0.0), f.reach_s)
    assert full.size == pytest.approx(engine.MOST_RAD)
    assert engine.advance(START, full, 60.0).size == engine.MOST_RAD
    # The edges then rise and sink by almost four metres.
    assert f"{engine.WIDTH_M / 2 * math.sin(engine.MOST_RAD):.1f}" == "3.8"


def test_in_a_light_wind_the_twist_dies_away_and_keeps_half_a_degree():
    calm = replace(START, wind_m_s=20 / 3.6)
    f = engine.figures(calm)
    assert f.net > 0 and f.reach_s is None
    twist = engine.advance(calm, engine.Twist(engine.START_RAD, 0.0), f.double_s)
    assert twist.size == pytest.approx(engine.START_RAD / 2)
    assert engine.advance(calm, twist, 10_000).size == engine.LEAST_RAD
    assert f"{math.degrees(engine.LEAST_RAD):.1f}" == "0.5"


def test_the_curve_was_measured_to_49_km_h_and_its_last_value_is_kept_beyond():
    end = engine.CURVE[-1][0] * engine.TWIST_HZ * engine.WIDTH_M
    assert _kmh(end) == "49"
    assert not engine.figures(replace(START, wind_m_s=end - 0.01)).beyond
    past = engine.figures(replace(START, wind_m_s=end + 0.01))
    assert past.beyond and past.fed == engine.figures(START).fed and engine.figures(START).beyond


def test_the_air_at_first_brakes_the_twist_also_where_the_vortices_would_keep_its_time():
    f = engine.figures(START)
    assert _kmh(f.in_time_m_s) == "16"
    there = engine.figures(replace(START, wind_m_s=f.in_time_m_s))
    assert there.shed_hz == pytest.approx(there.beat_hz) and there.fed < 0
    # At any stiffness: the reduced wind there is the depth over the width and the Strouhal number.
    for stiffness in (0.5, 4.0, 10.0):
        deck = replace(START, stiffness=stiffness)
        meets = engine.figures(replace(deck, wind_m_s=engine.figures(deck).in_time_m_s))
        assert f"{meets.reduced:.2f}" == "1.86" and meets.fed < 0


def test_that_morning_the_vortices_came_four_times_as_often_as_the_twist():
    f = engine.figures(START)
    assert f"{f.shed_hz:.2f}" == "0.85" and f"{f.shed_hz / f.beat_hz:.0f}" == "4"
    assert engine.STROUHAL == 0.11


def test_a_stiffer_deck_moves_the_critical_wind_up_with_its_beat():
    assert _critical(stiffness=4.0) == "60"
    assert engine.figures(replace(START, stiffness=4.0)).beat_hz == pytest.approx(0.4)
    # Four times as stiff does not stand that morning's wind; six times as stiff does; the edge is just over five.
    assert engine.figures(replace(START, stiffness=4.0)).net < 0 < engine.figures(replace(START, stiffness=6.0)).net
    needed = (START.wind_m_s / engine.figures(START).critical_m_s) ** 2
    assert f"{needed:.1f}" == "5.1"
    assert engine.figures(replace(START, stiffness=needed)).net == pytest.approx(0, abs=1e-12)


def test_more_damping_helps_less():
    assert _critical(damping=0.02) == "49" and _critical(damping=0.01) == "37"
    # Four times the damping still loses in that morning's wind, if only just, by the kept value.
    assert -1e-4 < engine.figures(replace(START, damping=0.02)).net < 0


def test_the_wind_tunnel_and_larsens_picture_give_about_the_same_wind():
    assert _kmh(15.91 * MPH) == "26" and _kmh(35 * MPH) == "56"
    width_a_second = engine.TWIST_HZ * engine.WIDTH_M
    assert [_kmh(reduced * width_a_second) for reduced in (3.6, 4.0)] == ["31", "34"]
    # A swirl that drifts at a quarter of the wind crosses in one swing at a reduced wind of 4.
    assert engine.DRIFT * 4 == 1
    assert [_kmh(mph * MPH) for mph in (18, 27)] == ["29", "43"]


def test_the_bridge_stood_four_months():
    # Opened on 1 July 1940, down on 7 November (Wikipedia, "Tacoma Narrows Bridge (1940)").
    assert (date(1940, 11, 7) - date(1940, 7, 1)).days // 30 == 4


def test_the_new_bridges_truss_is_ten_metres_deep():
    assert f"{33 * FT:.0f}" == "10"


def test_a_swirl_forms_above_as_the_windward_edge_rises_through_the_level():
    just_risen = engine.swirls(START, engine.Twist(0.3, 1.5 * math.pi + 1e-6))
    young = [s for s in just_risen if s.along < 1e-3]
    assert [s.above for s in young] == [True]
    # Half a swing later the one below forms, and the upper one has gone as far as the wind took it.
    later = engine.swirls(START, engine.Twist(0.3, 0.5 * math.pi + 1e-6))
    assert [s.above for s in later if s.along < 1e-3] == [False]
    upper = [s.along for s in later if s.above]
    reduced = engine.figures(START).reduced
    assert upper == ([pytest.approx(reduced / 8, rel=1e-5)] if reduced / 8 <= 1 else [])
    assert engine.swirls(replace(START, wind_m_s=0.0), engine.Twist(0.3, 1.0)) == ()
    slow = engine.swirls(replace(START, wind_m_s=2.0), engine.Twist(0.3, 1.0))
    assert len(slow) == 2 * engine.SWIRLS and all(0 <= s.along <= 1 for s in slow)


def test_time_passed_in_pieces_is_the_same_time():
    whole = engine.advance(START, engine.Twist(engine.START_RAD, 0.3), 60.0)
    pieces = engine.Twist(engine.START_RAD, 0.3)
    for _ in range(600):
        pieces = engine.advance(START, pieces, 0.1)
    assert pieces.size == pytest.approx(whole.size, rel=1e-9)
    assert math.cos(pieces.phase) == pytest.approx(math.cos(whole.phase), abs=1e-9)


def test_what_the_page_cannot_set_is_refused():
    for change, words in (
        ({"wind_m_s": 28.1}, "0 to 28"),
        ({"wind_m_s": math.nan}, "0 to 28"),
        ({"damping": 0.001}, "0.002 to 0.02"),
        ({"stiffness": 11.0}, "0.5 to 10"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(START, **change)
    with pytest.raises(ValueError, match="forwards"):
        engine.advance(START, engine.Twist(0.1, 0.0), -1.0)


def test_the_critical_wind_exists_at_every_damping_and_stiffness_the_page_sets():
    for damping in engine.DAMPINGS:
        for stiffness in engine.STIFFNESSES:
            f = engine.figures(engine.Deck(0.0, damping, stiffness))
            assert f.critical_m_s > 0 and f.fed == 0
            assert engine.figures(engine.Deck(28.0, damping, stiffness)).net == pytest.approx(
                damping - engine.figures(engine.Deck(28.0, damping, stiffness)).fed
            )


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("flutter")}
    assert list(found) == ["critical", "damped", "tunnel", "vortices", "grown", "stiffer"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert f"{found['critical'].expected:.1f}" == "29.9"
    assert f"{found['damped'].expected:.1f}" == "49.2"
    assert f"{found['tunnel'].expected:.1f}" == "25.6"
    assert f"{100 * found['tunnel'].deviation:.0f}" == "17"
    assert f"{found['grown'].expected:.2f}" == "13.26"
    assert f"{math.exp(-2 * math.pi * 0.2 * 100 * engine.figures(START).net):.1f}" == "6.6"
    assert f"{found['stiffer'].expected:.1f}" == "60.0"
