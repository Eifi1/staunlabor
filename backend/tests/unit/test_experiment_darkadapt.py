"""Half an hour in the dark (``dark_adaptation.py``): the law it is built on, every figure the page states, and what the
engine refuses."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import dark_adaptation as e

DARK = e.Night(lamp="none")
WHITE = e.Night()
RED = e.Night(lamp="red")

#: HyperPhysics' "Luminous Efficacy Tables": nm, V(λ), V'(λ), every 10 nm.
CURVES = """
380 .000039 .000589 390 .00012 .002209 400 .000396 .00929 410 .00121 .03484 420 .004 .0966 430 .0116 .1998
440 .023 .3281 450 .038 .455 460 .06 .567 470 .09098 .676 480 .13902 .793 490 .20802 .904 500 .323 .982 510 .503 .997
520 .71 .935 530 .862 .811 540 .954 .655 550 .99495 .481 560 .995 .3288 570 .952 .2076 580 .87 .1212 590 .757 .0655
600 .631 .03315 610 .503 .01593 620 .381 .00737 630 .265 .003335 640 .175 .001497 650 .107 .000677 660 .061 .000313
670 .032 .000148 680 .017 .000072 690 .00821 .000035 700 .004102 .000018 710 .002091 .000009 720 .001047 .000005
730 .00052 .000003 740 .000249 .000001 750 .00012 .000001 760 .00006 0 770 .00003 0
"""


def test_every_check_case_holds() -> None:
    for result in results("darkadapt"):
        assert result.deviation <= result.tolerance, result.key


def test_opsin_solves_the_rate_limited_law() -> None:
    for start, rate, half in ((0.98, e.ROD_RATE, e.ROD_HALF), (0.02, e.ROD_RATE, e.ROD_HALF), (1.0, 0.5, 0.2)):
        for t in (0.0, 0.3, 4.0, 11.0, 30.0):
            left = e.opsin_after(start, rate, half, t)
            # Integrated: O + K·ln O falls by (1 + K)·v·t.
            fallen = start - left + half * math.log(start / left)
            assert fallen == pytest.approx((1 + half) * rate * t, abs=1e-9)
            assert e.fall_min(start, left, rate, half) == pytest.approx(t, abs=1e-9)
    assert e.opsin_after(0.0, 0.1, 0.2, 5.0) == 0.0


def test_a_lamp_that_does_not_shine_leaves_the_law_of_the_dark() -> None:
    stepped = e.lit(0.6, e.ROD_RATE, e.ROD_HALF, 0.0, 300.0)
    assert stepped == pytest.approx(e.opsin_after(0.6, e.ROD_RATE, e.ROD_HALF, 5.0), rel=1e-9)


def test_rushton_and_henrys_light_keeps_half_the_cone_pigment_bleached() -> None:
    assert round(e.CONE_LIGHT) == 1_400_000
    assert e.lit(0.5, e.CONE_RATE, e.CONE_HALF, e.CONE_HALF_TD / e.CONE_LIGHT, 300.0) == pytest.approx(0.5)


def test_the_rods_light_is_the_one_of_figure_6() -> None:
    for exposure, bleached in ((4.7, 0.005), (7.6, 0.98)):
        assert 1 - math.exp(-(10**exposure) / e.ROD_LIGHT) == pytest.approx(bleached, rel=0.01)


def test_the_lamps_weigh_for_the_rods_what_the_cies_curves_give() -> None:
    flat = [float(word) for word in CURVES.split()]
    rows = list(zip(flat[::3], flat[1::3], flat[2::3], strict=True))
    assert len(rows) == 40

    def glow(nm: float) -> float:
        return nm**-5 / (math.exp(1.4388e7 / (nm * 2856)) - 1)

    ratio = 1700 / 683 * sum(glow(nm) * s for nm, _, s in rows) / sum(glow(nm) * v for nm, v, _ in rows)
    assert round(ratio, 2) == e.LAMPS["white"] == 1.41
    assert round(e.LAMPS["red"], 4) == 0.0157
    assert round(e.LAMPS["white"] / e.LAMPS["red"]) == 90


def test_the_thresholds_are_the_sources() -> None:
    assert e.rod_log(0.2) == pytest.approx(3.5)
    assert e.rod_log(0.0) == 0.0
    assert (e.cone_log(0.0), e.cone_log(1.0)) == (pytest.approx(3.7), pytest.approx(5.0))
    assert round(10**e.CONE_FLOOR, -3) == 5000
    # The cones' floor, 0.05 cd/m², lies where English Wikipedia has the cones begin, "about 0.03 cd/m2".
    assert round(e.BEST_CD_M2 * 10**e.CONE_FLOOR, 2) == 0.05
    assert round(e.ROD_WEIGHT, -2) == 38_700
    assert round(e.CONE_WEIGHT) == 19


def test_a_hundredth_of_the_opsin_still_makes_the_eye_two_hundred_times_less_sensitive() -> None:
    assert round(10 ** e.rod_log(0.01)) == 214
    assert round(10 ** e.rod_log(0.001)) == 27
    assert round(e.fall_min(0.98, 0.01, e.ROD_RATE, e.ROD_HALF), 1) == 15.9
    assert round(e.fall_min(0.98, 0.001, e.ROD_RATE, e.ROD_HALF), 1) == 19.5


def test_the_undisturbed_night() -> None:
    f = e.figures(DARK)
    assert round(f.takeover_min, 1) == 7.5
    assert [round(m, 1) for m in f.cats_min] == [0.0, 1.6, 9.7, 15.3, 19.4, 23.9]
    assert [e.moment(DARK, m).seen for m in (0, 5, 12, 17, 22, 25)] == [1, 2, 3, 4, 5, 6]
    assert e.moment(DARK, 25).coloured == 2
    assert not e.moment(DARK, 7.5).by_rods
    assert e.moment(DARK, 7.6).by_rods
    # After forty minutes the eye is at its best: 10⁻⁵ cd/m², as Webvision has it.
    assert e.moment(DARK, 40).level < 1e-4
    assert round(e.moment(DARK, 0).level, 1) == 5.0


def test_each_cat_appears_at_its_minute() -> None:
    for i, minute in enumerate(e.figures(DARK).cats_min[1:], start=1):
        assert e.moment(DARK, minute - 0.01).seen == i
        assert e.moment(DARK, minute + 0.01).seen == i + 1


def test_a_white_lamp_costs_minutes_and_an_equally_bright_red_one_nothing() -> None:
    white, red = e.figures(WHITE), e.figures(RED)
    assert e.moment(WHITE, 29.9).seen == 6
    assert (e.moment(WHITE, 31).seen, e.moment(RED, 31).seen) == (4, 6)
    assert round(white.back_min, 1) == 6.6
    assert red.back_min == 0.0
    assert round(100 * white.bleached_after, 2) == 0.44
    assert round(10 ** e.moment(WHITE, 31).level, -1) == 100
    assert (white.white_back_min, white.red_back_min) == (white.back_min, red.back_min)
    assert (round(white.rod_td), round(red.rod_td, 1)) == (997, 11.1)


def test_a_dazzling_lamp_sends_the_eye_back_to_its_cones_and_red_is_no_longer_free() -> None:
    white = replace(WHITE, lamp_cd_m2=10_000.0)
    assert (e.moment(white, 31).seen, e.moment(white, 31).by_rods) == (1, False)
    assert round(e.figures(white).back_min, 1) == 17.3
    assert round(e.figures(white).red_back_min, 1) == 6.8


def test_the_check_cases_words_have_the_engines_numbers() -> None:
    by = {result.key: result for result in results("darkadapt")}
    assert round(by["slope"].measured, 4) == 0.2393
    assert round(by["slope"].deviation, 3) == 0.003
    assert round(by["takeover"].measured, 1) == 7.5
    assert round(by["all_six"].measured, 1) == 23.9
    assert round(100 * by["flash"].measured, 3) == 0.487
    assert round(by["red_lamp"].measured, 2) == 11.13
    assert round(e.fall_min(1.0, 0.2, e.ROD_RATE, e.ROD_HALF), 2) == 9.76
    assert round(100 * math.pi * e.PUPIL_MM**2 / 4) == 707
    assert 5 < e.CONE_RATE / e.ROD_RATE < 5.5


def test_after_little_light_the_rods_see_from_the_start() -> None:
    gentle = e.Night(bleached=0.2, lamp="none")
    assert e.figures(gentle).takeover_min == 0.0
    assert e.moment(gentle, 0).by_rods


def test_the_lamp_is_on_from_its_minute_until_it_goes_out() -> None:
    assert [e.moment(WHITE, m).lit for m in (29.99, 30.0, 30.5, 31.0)] == [False, True, True, False]
    assert not e.moment(DARK, 30.5).lit
    assert e.figures(DARK).rod_td == 0.0
    # Without a lamp the minute counts as dark.
    assert e.lamplight(e.Opsin(0.5, 0.5), DARK, 60.0) == e.dark(e.Opsin(0.5, 0.5), 1.0)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"lamp": "green"}, "white, red or none"),
        ({"bleached": 0.0}, "the bleached share is 0.01 to 1"),
        ({"lamp_cd_m2": 20_000.0}, "luminance"),
        ({"lamp_s": 0.0}, "seconds of lamplight"),
        ({"lamp_min": math.nan}, "the lamp's minute is 0 to 45"),
    ],
)
def test_it_refuses_what_the_page_does_not_offer(change: dict[str, object], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        e.Night(**change)  # type: ignore[arg-type]


def test_a_night_lasts_an_hour() -> None:
    for minute in (-1.0, 61.0, math.nan):
        with pytest.raises(ValueError, match="the night's minute is 0 to 60"):
            e.moment(DARK, minute)
