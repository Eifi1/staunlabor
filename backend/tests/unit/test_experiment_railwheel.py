"""The wheel that steers itself (``railway_wheelset.py``): every figure the page's prose states, the path against its
equation integrated by another method, the flange's rule, cylinders and reversed cones, and the refusals.

What the sources measured or reckoned (the usual play, the 2 to 3 % Klingel's formula is off) stands here as they print
it; the model does not produce it.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import railwheel as checks
from staunlabor.domain.experiments import railway_wheelset as engine
from staunlabor.domain.experiments import railwheel_figures
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
STRAIGHT = replace(PAGE, track="straight", start_m=0.005)


def said(*path: str) -> str:
    """The page's English words at ``path``, its hard spaces read as plain ones."""
    node = words_of("en")["experiments"]
    for key in path if path[0] == "checks" else ("railwheel", *path):
        node = node[key]
    return node.replace("\u00a0", " ")


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_page_starts_with_a_taper_of_1_in_20_and_wheels_of_46_cm() -> None:
    assert (PAGE.taper, PAGE.radius_m, PAGE.play_m) == (1 / 20, 0.46, 0.008)
    assert (PAGE.track, PAGE.bend_m, PAGE.start_m, engine.START_KMH) == ("bend", 2000.0, 0.0, 100.0)
    assert pytest.approx(engine.RUN_M, rel=1e-12) == engine.STEPS * engine.STEP_M
    assert pytest.approx(engine.ENTRY_M, rel=1e-12) == engine.ENTRY_STEPS * engine.STEP_M
    assert "after 20 m of straight" in said("play", "bend_hint")
    assert "1.5 m" in said("symbols", "s") and engine.SPACING_M == 1.5
    assert "0.1 m" in said("symbols", "h") and engine.STEP_M == 0.1


def test_the_play_and_klingel_s_error_are_the_sources() -> None:
    assert "7 to 10 mm" in said("play", "play_hint")
    antali = next(s for case in checks.CASES for s in case.sources if "Antali" in s.cite)
    assert "underestimates" in antali.quote and "2-3% in practice" in antali.quote
    assert "2 to 3 % more often" in said("model", "wave_numbers")


def test_one_swing_takes_16_5_m_at_1_in_20_and_23_3_at_1_in_40() -> None:
    wave = railwheel_figures(PAGE, 100.0).wave_m
    flat = railwheel_figures(replace(PAGE, taper=0.025), 100.0).wave_m
    assert wave is not None and flat is not None
    assert (f"{wave:.1f}", f"{flat:.1f}") == ("16.5", "23.3")
    words = said("model", "wave_numbers")
    assert "16.5 m" in words and "23.3 m" in words
    # The rolled path crosses the middle every half of it, whatever the swing's size.
    for start in (0.001, 0.005, 0.008):
        y = engine.run(replace(STRAIGHT, start_m=start)).offsets
        crossings = [(i + y[i] / (y[i] - y[i + 1])) * engine.STEP_M for i in range(engine.STEPS) if y[i] * y[i + 1] < 0]
        assert len(crossings) == 18
        assert 2 * (crossings[-1] - crossings[0]) / 17 == pytest.approx(wave, rel=1e-6)


def test_the_speed_changes_how_often_it_swings_and_how_hard_it_shakes_not_the_path() -> None:
    slow, fast = (railwheel_figures(PAGE, speed) for speed in (100.0, 200.0))
    assert slow.frequency_hz is not None and slow.shake_ms2 is not None and fast.shake_ms2 is not None
    assert (f"{slow.frequency_hz:.2f}", f"{slow.shake_ms2:.2f}", f"{fast.shake_ms2:.2f}") == ("1.68", "0.56", "2.24")
    assert fast.shake_ms2 == pytest.approx(4 * slow.shake_ms2, rel=1e-12)
    assert fast.wave_m == slow.wave_m and fast.contact_m == slow.contact_m and fast.largest_m == slow.largest_m
    words = said("model", "speed_numbers")
    assert all(figure in words for figure in ("100 km/h", "1.68 times", "5 mm", "0.56 m/s²", "2.24 m/s²"))
    assert engine.SWING_M == 0.005


def test_a_bend_of_2000_m_needs_3_45_mm_and_the_pair_swings_out_to_twice_that() -> None:
    f = railwheel_figures(PAGE, 100.0)
    assert f.balance_m == pytest.approx(3.45e-3, rel=1e-12)
    assert f.difference_m == pytest.approx(0.345e-3, rel=1e-12)
    # At the balance the outer wheel's radius is larger by just the difference the bend asks for.
    assert 2 * PAGE.taper * 3.45e-3 == pytest.approx(f.difference_m, rel=1e-12)
    # Both wheels then roll along arcs as the rails' lengths ask: R + s/2 to R − s/2.
    outer, inner = PAGE.radius_m + PAGE.taper * 3.45e-3, PAGE.radius_m - PAGE.taper * 3.45e-3
    assert outer / inner == pytest.approx((2000 + 0.75) / (2000 - 0.75), rel=1e-12)
    assert f"{1000 * f.largest_m:.1f}" == "6.9"
    assert f.contact_m is None and not f.held
    assert "3.45 mm" in said("sweet", "numbers") and "0.345 mm" in said("sweet", "numbers")
    assert "6.9 mm" in said("model", "bend_numbers")


def test_in_balance_down_to_863_m_and_without_a_touch_from_1725_m_up() -> None:
    tightest = railwheel_figures(PAGE, 100.0).tightest_m
    assert tightest is not None and f"{tightest:.1f}" == "862.5"
    # From 862.5 m; the page rounds up.
    assert math.ceil(tightest) == 863
    assert engine.run(replace(PAGE, bend_m=2 * tightest + 1)).contact_m is None
    assert engine.run(replace(PAGE, bend_m=2 * tightest - 1)).contact_m is not None
    assert 2 * tightest == 1725
    words = said("model", "bend_numbers")
    assert all(figure in words for figure in ("8 mm", "863 m", "1725 m", "300 m", "23 mm"))
    assert railwheel_figures(replace(PAGE, bend_m=300.0), 100.0).balance_m == pytest.approx(0.023, rel=1e-12)


def test_the_flange_leads_only_in_bends_tighter_than_the_tightest_in_balance() -> None:
    at = {bend: railwheel_figures(replace(PAGE, bend_m=bend), 100.0) for bend in (500.0, 862.5, 870.0, 1200.0)}
    assert [f.held for f in at.values()] == [True, False, False, False]
    assert all(f.contact_m is not None and f.largest_m == PAGE.play_m for f in at.values())
    led = engine.run(replace(PAGE, bend_m=500.0)).offsets
    first = led.index(PAGE.play_m)
    assert set(led[first:]) == {PAGE.play_m}
    # In a wider bend the wheels leave the flange again.
    assert min(engine.run(replace(PAGE, bend_m=1200.0)).offsets[300:]) < 0.004


def test_a_quarter_circle_s_outer_rail_is_2_36_m_longer_however_wide_the_bend() -> None:
    for bend in (100.0, 2000.0):
        longer = math.pi / 2 * ((bend + engine.SPACING_M / 2) - (bend - engine.SPACING_M / 2))
        assert f"{longer:.2f}" == "2.36"
    assert "2.36 m in a quarter circle" in said("model", "bend_intro")


def test_reversed_cones_run_from_3_mm_to_the_flange_in_4_3_m_and_cylinders_stay() -> None:
    off = replace(STRAIGHT, start_m=0.003)
    cone, cylinder, reverse = (engine.run(replace(off, taper=taper)) for taper in (0.05, 0.0, -0.05))
    assert cone.contact_m is None and min(cone.offsets) == pytest.approx(-0.003, rel=1e-3)
    assert set(cylinder.offsets) == {0.003} and cylinder.contact_m is None
    assert reverse.contact_m is not None and f"{reverse.contact_m:.1f}" == "4.3"
    # By hand: 3 mm · cosh(kx) = 8 mm.
    k = math.sqrt(2 * 0.05 / (1.5 * 0.46))
    assert reverse.contact_m - engine.STEP_M < math.acosh(8 / 3) / k < reverse.contact_m
    assert "3 mm" in said("sweet", "numbers") and "4.3 m" in said("sweet", "numbers")
    # Poised in the middle it stays there: nothing in the model pushes it off.
    assert set(engine.run(replace(off, taper=-0.05, start_m=0.0)).offsets) == {0.0}


def test_cylinders_and_reversed_cones_have_no_swing_and_no_balance() -> None:
    for taper in (0.0, -0.05):
        f = railwheel_figures(replace(PAGE, taper=taper), 100.0)
        assert (f.wave_m, f.frequency_hz, f.shake_ms2, f.balance_m, f.tightest_m) == (None,) * 5
        assert f.held and f.contact_m is not None
    # A cylinder runs straight on: the bend leaves it by x²/(2R).
    f = railwheel_figures(replace(PAGE, taper=0.0), 100.0)
    assert f.contact_m is not None
    assert f.contact_m == pytest.approx(engine.ENTRY_M + math.sqrt(2 * 2000 * 0.008), abs=engine.STEP_M)


@pytest.mark.parametrize("taper", [0.3, 0.05, 0.005])
@pytest.mark.parametrize("track", ["bend", "straight"])
def test_the_path_is_the_equation_s_integrated_by_another_method(taper: float, track: engine.Track) -> None:
    """``y″ = 1/R − 2γy/(s·r)`` by a leapfrog in steps of 1 mm, the first 30 m of it, before any flange."""
    s = replace(PAGE, taper=taper, track=track, start_m=0.002, bend_m=100_000.0)
    rolled = engine.run(s)
    y, slope, h = s.start_m, 0.0, 0.001
    for i in range(30_000):
        bend = 1 / s.bend_m if track == "bend" and i >= 20_000 else 0.0
        slope += h / 2 * (bend - 2 * taper * y / (1.5 * s.radius_m))
        y += h * slope
        slope += h / 2 * (bend - 2 * taper * y / (1.5 * s.radius_m))
        if (i + 1) % 1000 == 0:
            assert y == pytest.approx(rolled.offsets[(i + 1) // 100], abs=1e-8)


@pytest.mark.parametrize("bend", [100.0, 860.0, 1500.0, 6000.0])
@pytest.mark.parametrize("taper", [-0.3, 0.0, 0.005, 0.05, 0.3])
@pytest.mark.parametrize("start", [-0.008, 0.0, 0.0035, 0.008])
def test_the_pair_never_leaves_the_flanges_play_and_a_leading_flange_is_touched(bend, taper, start) -> None:
    s = replace(PAGE, bend_m=bend, taper=taper, start_m=start)
    f, offsets = railwheel_figures(s, 100.0), engine.run(s).offsets
    assert max(abs(y) for y in offsets) <= s.play_m + 1e-12
    if taper <= 0 or (f.balance_m is not None and f.balance_m > s.play_m):
        # A flange touches and then leads: the outer one, but for reversed cones that ran to the inner one first.
        assert f.held and abs(offsets[-1]) == s.play_m
        assert offsets[-1] > 0 or (taper < 0 and start < 0)
    else:
        assert not f.held


def test_the_page_s_outer_flange_is_the_first_to_touch_wherever_the_status_names_it() -> None:
    for start in (-0.008, 0.0, 0.008):
        for taper, bend in ((0.0, 2000.0), (0.0, 100.0), (0.05, 500.0), (0.005, 6000.0)):
            offsets = engine.run(replace(PAGE, taper=taper, bend_m=bend, start_m=start)).offsets[
                engine.ENTRY_STEPS + 1 :
            ]
            assert max(offsets) == pytest.approx(PAGE.play_m, abs=1e-12) and min(offsets) > -PAGE.play_m - 1e-15
            assert offsets[-1] == PAGE.play_m


def test_a_start_at_the_flange_does_not_count_as_a_touch_on_a_straight_track() -> None:
    f = railwheel_figures(replace(STRAIGHT, start_m=0.008), 100.0)
    assert f.contact_m is None and not f.held and f.balance_m == 0.0 and f.difference_m == 0.0


def test_what_the_engine_refuses() -> None:
    for change, words in (
        ({"taper": 0.51}, "at most a half"),
        ({"taper": math.nan}, "at most a half"),
        ({"radius_m": 0.05}, "0.1 to 1 m"),
        ({"play_m": 0.0}, "1 to 20 mm"),
        ({"track": "loop"}, "a bend or straight"),
        ({"bend_m": 49.0}, "50 m to 100 km"),
        ({"start_m": 0.0081}, "within the flanges' play"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    for speed in (0.0, 601.0, math.inf):
        with pytest.raises(ValueError, match="1 to 600 km/h"):
            engine.figures(PAGE, speed)


def test_the_check_cases_words_name_their_figures() -> None:
    expected = {
        "difference": "2.3 mm",
        "forty": "24 m",
        "frequency": "4.76",
        "mirrored": "3 mm",
        "balance": "3.45 mm",
        "tightest": "862.5 m",
    }
    values = {case.key: case.expected() for case in checks.CASES}
    assert f"{1000 * values['difference']:.1f} mm" == "2.3 mm" and f"{values['frequency']:.2f}" == "4.76"
    assert f"{1000 * values['balance']:.2f}" == "3.45" and f"{values['tightest']:.1f}" == "862.5"
    assert set(values) == set(expected)
    for key, figure in expected.items():
        title = said("checks", "cases", "railwheel", key, "title")
        assert figure in title, key
