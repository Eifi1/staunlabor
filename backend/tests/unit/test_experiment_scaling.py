"""Why the elephant has thick legs: the engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: Kleiber's
mouse of 21 g and Benedict's elephant of 3672 kg, 174,857 mice, 55.9 times as
long; built like the mouse 55.9 times the load, the bones breaking past 0.57
kg (0.168 and 1.34 at a safety of 2 and 4); as thick as needed 418 times the
mouse's bone, 7.48 times as thick for its length; the measured bones 80.7
times, 1.44 for their length, the exponents 0.364 and 0.272, 26.8 times the
load, breaking past 1.18 kg; upright 10.9 times the advantage, 1.24 times the
load at 300 kg, 2.45 at the elephant, a safety of 1.22, breaking past 7.69 t
(1.74 t at 2, never up to 10 t at 4); Kleiber's 3.39 W a kilogram, the mouse's
0.187 W against 3.6 kcal measured, the elephant's 1599 W and 33,020 kcal
against Benedict's 49,000 and the surface law's 585 W, a twentieth per kilogram; his fit 0.7559 and 1.827;
the pulse 489, 64 and 23.9 a minute, 1.09 J a kilogram each beat; Haldane's
five thousand mice, 17.1 by the surface, 8.41 by Kleiber; the refusals; and
the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import body_scaling, scaling_figures

pytestmark = pytest.mark.unit

S = body_scaling
ELEPHANT = S.ELEPHANT_KG


def _f(x: float, digits: int) -> str:
    return f"{x:.{digits}f}"


def _at(build: str, mass_kg: float = ELEPHANT, safety: float = S.SAFETY) -> S.ScalingFigures:
    return scaling_figures(S.Animal(mass_kg=mass_kg, build=build, safety=safety))


def test_the_mouse_and_the_elephant_are_kleiber_s_table_s():
    rows = {(name, kg): kcal for name, kg, kcal, _ in S.TABLE}
    assert rows[("mouse", 0.021)] == 3.6 and S.MOUSE_KG == 0.021
    assert rows[("elephant", 3672.0)] == 49_000.0 and S.ELEPHANT_KG == 3672.0
    assert sum(used for *_, used in S.TABLE) == 26
    assert [name for name, *_, used in S.TABLE if not used] == ["elephant"]
    assert S.Animal() == S.Animal(mass_kg=3672.0, build="mouse", safety=3.0)


def test_the_elephant_weighs_174857_mice_and_is_55_9_times_as_long():
    f = _at("mouse")
    assert round(f.ratio) == 174_857
    assert _f(f.length, 1) == "55.9"
    assert f.length**3 == pytest.approx(f.ratio, rel=1e-12)


def test_built_like_the_mouse_its_bones_carry_55_9_times_and_break_past_0_57_kg():
    f = _at("mouse")
    assert f.bone == pytest.approx(f.length, rel=1e-12) and f.slender == pytest.approx(1.0, rel=1e-12)
    assert _f(f.stress, 1) == "55.9" and f.breaks
    assert _f(f.safety, 3) == "0.054"
    assert _f(S.breaking_kg("mouse", 3.0), 3) == "0.567"
    assert _f(S.breaking_kg("mouse", 2.0), 3) == "0.168"
    assert _f(S.breaking_kg("mouse", 4.0), 2) == "1.34"
    # Just under the breaking mass the bone holds, just over it it breaks.
    assert not _at("mouse", 0.566).breaks and _at("mouse", 0.568).breaks


def test_the_square_against_the_cube_the_load_grows_as_the_length():
    for kg in (0.021, 0.1, 21.0, 500.0, 10_000.0):
        f = _at("mouse", kg)
        assert f.stress == pytest.approx(f.length**3 / f.length**2, rel=1e-12)


def test_as_thick_as_needed_418_times_7_48_for_its_length_and_never_breaking():
    f = _at("needed")
    assert _f(f.bone, 0) == "418" and _f(f.slender, 2) == "7.48"
    assert f.stress == 1.0 and f.safety == 3.0 and not f.breaks
    assert S.breaking_kg("needed", 1.0) is None
    assert f.bone**2 == pytest.approx(f.ratio, rel=1e-12)


def test_the_measured_bones_80_7_times_their_exponents_0_364_and_0_272():
    f = _at("bones")
    assert _f(1 / S.BONE_SLOPE, 3) == "0.364" and _f(1 - 2 / S.BONE_SLOPE, 3) == "0.272"
    assert _f(f.bone, 1) == "80.7" and _f(f.slender, 2) == "1.44"
    assert _f(f.stress, 1) == "26.8" and f.breaks
    assert _f(S.breaking_kg("bones", 3.0), 2) == "1.18"
    # Biewener's bone area, W^0.72–0.80: Campione and Evans's lies within it.
    assert 0.72 <= 2 / S.BONE_SLOPE <= 0.80


def test_upright_the_load_is_1_24_at_300_kg_and_2_45_at_the_elephant():
    assert _f(_at("upright", 300.0).stress, 2) == "1.24"
    f = _at("upright")
    assert _f(f.posture, 1) == "10.9" and _f(f.stress, 2) == "2.45"
    assert _f(f.safety, 2) == "1.22" and not f.breaks
    # Past 300 kg the advantage stays and the load grows as the measured bones' does.
    assert _at("upright", 600.0).posture == _at("upright", 300.0).posture
    grown = _at("upright", 600.0).stress / _at("upright", 300.0).stress
    assert grown == pytest.approx(2 ** (1 - 2 / S.BONE_SLOPE), rel=1e-12)
    assert _f(f.needed, 0) == "126"


def test_upright_bones_break_past_7_69_t_1_74_t_at_two_never_at_four():
    assert _f(S.breaking_kg("upright", 3.0) / 1000, 2) == "7.69"
    assert _f(S.breaking_kg("upright", 2.0) / 1000, 2) == "1.74"
    assert S.breaking_kg("upright", 4.0) is None
    # Below the top of Biewener's range: a safety under 1.24 breaks there.
    low = S.breaking_kg("upright", 1.2)
    assert low is not None and low < S.UPRIGHT_KG
    assert _at("upright", low).stress == pytest.approx(1.2, rel=1e-9)
    for safety in (2.0, 3.0):
        kg = S.breaking_kg("upright", safety)
        assert kg is not None and _at("upright", kg, safety).stress == pytest.approx(safety, rel=1e-9)


def test_every_build_breaks_at_the_mouse_itself_with_no_safety_to_spare():
    for build in ("mouse", "bones", "upright"):
        assert S.breaking_kg(build, 1.0) == pytest.approx(S.MOUSE_KG, rel=1e-12)
    assert not _at("mouse", S.MOUSE_KG, 1.0).breaks


def test_kleiber_s_70_kcal_are_3_39_w_a_kilogram():
    assert _f(S.power_w(1.0), 2) == "3.39"
    assert S.food_kcal_day(1.0) == 70.0
    assert S.power_w(5.0) == pytest.approx(S.food_kcal_day(5.0) * 4184 / 86_400, rel=1e-12)


def test_the_mouse_burns_0_187_w_against_3_6_kcal_measured_the_elephant_1599_w():
    assert _f(S.power_w(S.MOUSE_KG), 3) == "0.187" and _f(S.food_kcal_day(S.MOUSE_KG), 2) == "3.86"
    f = _at("mouse")
    assert _f(f.power_w, 0) == "1599" and round(f.food_kcal_day) == 33_020
    assert _f(49_000 / f.food_kcal_day, 2) == "1.48"
    # The surface law carries the mouse's fire to 585 W only, 2.73 times less.
    assert _f(f.surface_w, 0) == "585" and _f(f.power_w / f.surface_w, 2) == "2.73"


def test_per_kilogram_the_elephant_burns_a_twentieth_of_the_mouse():
    f = _at("bones")
    assert _f(_at("bones", S.MOUSE_KG).per_kg_w, 2) == "8.90" and _f(f.per_kg_w, 3) == "0.435"
    assert _f(1 / f.per_kg_share, 1) == "20.4"
    assert f.per_kg_share == pytest.approx(f.ratio**-0.25, rel=1e-12)


def test_kleiber_s_least_squares_through_his_26_groups_0_7559_and_1_827():
    slope, intercept = S.fit()
    assert _f(slope, 4) == "0.7559" and _f(slope, 3) == "0.756"
    assert _f(intercept, 3) == "1.827" and _f(intercept, 2) == "1.83"
    assert _f(10**intercept, 1) == "67.1"


def test_the_surface_line_and_kleiber_s_meet_at_the_mouse():
    assert S.line_w(S.MOUSE_KG, 2 / 3) == pytest.approx(S.power_w(S.MOUSE_KG), rel=1e-12)
    assert S.line_w(ELEPHANT, 0.75) == pytest.approx(S.power_w(ELEPHANT), rel=1e-12)
    assert S.line_w(ELEPHANT, 1.0) == pytest.approx(S.power_w(S.MOUSE_KG) * ELEPHANT / S.MOUSE_KG, rel=1e-12)


def test_haldane_s_five_thousand_mice_17_1_by_the_surface_8_41_by_kleiber():
    man = 70.0
    by_kleiber = 5000 * S.power_w(man / 5000) / S.power_w(man)
    by_surface = 5000 * S.line_w(man / 5000, 2 / 3) / S.line_w(man, 2 / 3)
    assert _f(by_kleiber, 2) == "8.41" and _f(by_surface, 1) == "17.1"


def test_the_pulse_489_64_and_23_9_a_minute_each_beat_1_09_j_a_kilogram():
    assert round(S.pulse_per_min(S.MOUSE_KG)) == 489
    assert round(S.pulse_per_min(70.0)) == 64
    assert _f(S.pulse_per_min(ELEPHANT), 1) == "23.9"
    beats = {_f(_at(build, kg).beat_j_per_kg, 2) for build in S.BUILDS for kg in (S.MOUSE_KG, 1.0, ELEPHANT)}
    assert beats == {"1.09"}
    assert _at("mouse").beat_j_per_kg == pytest.approx(70 * 4184 / (186 * 1440), rel=1e-12)


def test_the_preview_at_four_seconds_weighs_328_kg_and_carries_25_times_the_load():
    mass = S.MOUSE_KG * (ELEPHANT / S.MOUSE_KG) ** 0.8
    assert round(mass) == 328 and _f(_at("mouse", mass).stress, 1) == "25.0" and _at("mouse", mass).breaks


def test_the_cat_a_hundred_mice_burns_31_6_times_as_much():
    assert _f(S.power_w(2.1) / S.power_w(0.021), 1) == "31.6"


def test_the_engine_refuses_what_it_does_not_model():
    with pytest.raises(ValueError, match=r"from the mouse's 0\.021 kg to 10000 kg"):
        S.Animal(mass_kg=0.02)
    with pytest.raises(ValueError, match="from the mouse's"):
        S.Animal(mass_kg=math.inf)
    with pytest.raises(ValueError, match="a build is one of mouse, needed, bones, upright"):
        S.Animal(build="horse")
    with pytest.raises(ValueError, match="safety factor is 1 to 10"):
        S.Animal(safety=0.5)
    with pytest.raises(ValueError, match="safety factor is 1 to 10"):
        S.breaking_kg("mouse", math.nan)
    with pytest.raises(ValueError, match="finite and more than naught"):
        S.power_w(0.0)
    with pytest.raises(ValueError, match="at most 1"):
        S.line_w(1.0, 1.5)
    with pytest.raises(ValueError, match="finite and more than naught"):
        S.pulse_per_min(-1.0)
    with pytest.raises(ValueError, match="a build is one of"):
        S.bone_factor(1.0, "elephant")
    with pytest.raises(ValueError, match="from the mouse's"):
        S.stress_factor(20_000.0, "needed")


def test_the_six_checks_hold_and_their_words_figures():
    found = {r.key: r for r in results("scaling")}
    assert list(found) == ["giant", "galileo", "bones", "cat", "fit", "upright"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert found["giant"].expected == 10.0
    assert _f(found["galileo"].expected, 3) == "5.196" and found["galileo"].derived
    # Galileo's own beam, carrying only itself: the square of the length, nine times.
    assert 3**2 == 9 and _f(math.sqrt(27), 1) == "5.2"
    assert _f(found["bones"].expected, 2) == "80.75"
    assert _f(found["cat"].expected, 1) == "31.6"
    assert _f(found["fit"].measured, 5) == "0.75592" and _f(100 * found["fit"].deviation, 3) == "0.011"
    assert _f(100 * found["fit"].tolerance, 3) == "0.066"
    assert _f(found["upright"].measured, 3) == "1.222" and _f(100 * found["upright"].deviation, 0) == "22"
    assert _f(100 * found["upright"].tolerance, 0) == "31" and _f(1 + found["upright"].tolerance, 2) == "1.31"
    assert [r.key for r in found.values() if r.derived] == ["galileo"]
