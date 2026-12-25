"""Hearing the sea floor (``sea_sounding.py``): every figure the page ``echosounder`` states, the model's limits
against simpler reckonings, and what it refuses."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks.echosounder import CASES
from staunlabor.domain.experiments.sea_sounding import (
    CALLS,
    SIDE_ANGLES,
    STRIPS,
    Sounding,
    SoundingFigures,
    across,
    figures,
    ground_at,
    nearest,
    sound_ms,
)


def found(**setting: object) -> SoundingFigures:
    s = Sounding(**setting)  # type: ignore[arg-type]
    return figures(s, across(s))


def test_the_call_comes_back_from_3700_m_after_almost_five_seconds():
    f = found()
    assert round(f.now.time_s, 2) == 4.95
    assert round(f.now.echo_m) == round(f.now.under_m) == 3700
    # The rule of thumb: 10 m too much.
    assert round(f.round_m) == 3710


def test_the_page_sea_carries_sound_at_1507_m_s_on_top_and_1496_on_average():
    f = found()
    assert (round(f.top_ms), round(f.mean_ms)) == (1507, 1496)


def test_warmth_and_salt_shift_what_the_rule_of_thumb_reads():
    assert round(found(surface_c=2.0, salt=25.0).round_m) == 3762
    assert round(found(surface_c=30.0, salt=40.0).round_m) == 3677


def test_the_mean_speed_is_the_way_over_the_time_however_finely_it_is_summed():
    s = Sounding()
    pieces = 200_000
    step = 3700 / pieces
    time = sum(step / sound_ms(s, (k + 0.5) * step) for k in range(pieces))
    assert found().mean_ms == pytest.approx(3700 / time, rel=1e-6)


def test_the_salt_adds_mackenzies_two_terms_to_the_whales_equation():
    more = sound_ms(Sounding(surface_c=10.0, salt=36.0), 0.0) - sound_ms(Sounding(surface_c=10.0), 0.0)
    assert more == pytest.approx(1.340 - 1.025e-2 * 10)


def test_the_spot_grows_with_the_beam():
    assert round(found().spot_m) == 1983
    assert round(found(beam_deg=2.0).spot_m) == 129


def test_a_slope_of_20_degrees_sounds_shallower_and_gentler():
    f = found(ground="slope", place=0.0, beam_deg=40.0)
    assert round(f.now.under_m) == 3700
    assert round(f.now.echo_m) == 3477
    assert round(f.steepest_echo_deg, 1) == 18.9
    assert round(f.steepest_deg, 6) == 20.0
    # At the cone the page opens with.
    assert Sounding().beam_deg == 30.0
    assert round(found(ground="slope", place=0.0).now.echo_m) == 3490
    # A narrower cone errs less, and one of twice the slope errs as much as any wider one.
    narrow = found(ground="slope", place=0.0, beam_deg=10.0).now.echo_m
    assert f.now.echo_m < narrow < 3700
    assert found(ground="slope", place=0.0, beam_deg=60.0).now.echo_m == pytest.approx(f.now.echo_m)


def test_over_the_middle_of_the_trough_the_walls_answer_first():
    f = found(place=0.0)
    assert round(f.now.under_m) == 4810
    assert 4810 - 3700 == 1110
    assert round(f.now.echo_m) == round(f.deepest_echo_m) == 4027
    assert round(f.now.echo_m) - 3700 == 327
    assert f.now.aside_m < 0
    assert round(found(place=0.0, beam_deg=10.0).now.echo_m) == 4575
    assert round(found(place=0.0, beam_deg=2.0).now.echo_m) == 4798


def test_from_about_37_degrees_on_a_wider_cone_hears_the_trough_no_shallower():
    reach, angle = nearest(Sounding(), 0.0, 60.0)
    assert round(2 * abs(math.degrees(angle))) == 37
    assert nearest(Sounding(), 0.0, 38.0)[0] == pytest.approx(reach)
    assert nearest(Sounding(), 0.0, 36.0)[0] > reach + 1e-5


def test_the_nearest_ground_is_met_at_a_right_angle_inside_the_cone():
    for ground, place in (("trough", 0.0), ("mount", -0.4), ("slope", 0.3)):
        s = Sounding(ground=ground, place=place, beam_deg=60.0)  # type: ignore[arg-type]
        reach, angle = nearest(s, place, 60.0)
        fall = ground_at(s, place + reach * math.sin(angle))[1]
        assert math.sin(angle) + fall * math.cos(angle) == pytest.approx(0.0, abs=1e-9)


def test_no_echo_is_ever_deeper_than_the_ground_under_the_ship():
    for ground in ("trough", "mount", "slope"):
        for beam in (2.0, 30.0, 60.0):
            for echo in across(Sounding(ground=ground, beam_deg=beam)):  # type: ignore[arg-type]
                assert echo.echo_m <= echo.under_m + 1e-6


def test_the_mountains_summit_is_heard_right_and_its_foot_too_shallow():
    f = found(ground="mount", place=0.0)
    assert f.now.echo_m == pytest.approx(f.now.under_m)
    assert f.deepest_echo_m < f.deepest_m


def test_the_deepest_ground_stays_within_the_8000_m_mackenzies_equation_is_good_for():
    deepest = [found(ground="slope", depth_m=5000.0, tilt_deg=25.0).deepest_m, found(depth_m=5000.0).deepest_m]
    assert max(deepest) < 8000


def test_the_page_says_how_it_searches():
    assert (CALLS, 2 * SIDE_ANGLES + 1, STRIPS) == (41, 61, 100)


def test_the_checks_hold_with_the_values_their_texts_give():
    values = {case.key: (case.expected(), case.measured(), case.tolerance) for case in CASES}
    for expected, measured, tolerance in values.values():
        assert measured == pytest.approx(expected, rel=tolerance)
    assert [round(v, 2) for v in values["time"][:2]] == [4.91, 4.92]
    assert round(values["top"][1], 1) == 1537.5
    assert round(values["spot"][1]) == 175
    assert round(values["slope"][1]) == 3353
    assert round(values["shown"][1], 1) == 22.9
    assert round(values["wall"][1]) == 4027
    # The second way's places on the floor lie 9 mm apart: half a depth of the plain in 200,000 steps.
    assert round(3700 / 2 / 200_000 * 1000) == 9


@pytest.mark.parametrize(
    ("setting", "message"),
    [
        ({"ground": "cave"}, "a trough, a mountain or a slope"),
        ({"depth_m": 99.0}, "100 to 5000 m"),
        ({"beam_deg": 61.0}, "2 to 60 degrees"),
        ({"surface_c": math.nan}, "2 to 30 °C"),
        ({"salt": 41.0}, "25 to 40 parts"),
        ({"place": 1.1}, "-1 to 1 depths"),
        ({"tilt_deg": 26.0}, "0 to 25 degrees"),
    ],
)
def test_it_refuses_what_the_sliders_do_not_reach(setting: dict[str, object], message: str):
    with pytest.raises(ValueError, match=message):
        Sounding(**setting)  # type: ignore[arg-type]
