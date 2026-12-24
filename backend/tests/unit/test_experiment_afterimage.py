"""The afterimage's engine against what its page states.

Every figure of the page's sentences is asserted here: the green cross that
leaves the blue cones 27 % more eager and stands pink on the grey; the orange
one's blue, 12 degrees off the opposite; the 24 measured hues, which the model
meets within 3.9 degrees and the opposite colour within 6.8; 96 % after twenty
seconds, half gone after 4.2; four times as wide on a wall two metres off; the
refusals.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import colour
from staunlabor.domain.experiments import colour_afterimage as e

pytestmark = pytest.mark.unit

PAGE = e.Stare()
EVERY = [e.figures(e.Stare(hue_deg=float(h))) for h in range(0, 360, 5)]


def test_the_page_starts_with_a_green_cross_and_twenty_seconds():
    assert (PAGE.hue_deg, PAGE.stare_s, PAGE.wall_m) == (135.0, 20.0, 2.0)
    assert e.name_of(PAGE.hue_deg) == "green"
    assert (e.LIGHTNESS, e.CHROMA, e.MATCHED_CHROMA, e.TAU_S, e.READING_M) == (70, 71, 30, 6, 0.5)


def test_green_starves_the_blue_cones_which_then_answer_most_and_pink_stands_there():
    f = e.figures(PAGE)
    assert [f"{100 * i:.0f}" for i in f.excited] == ["91", "105", "48"]
    assert [f"{100 * a:.0f}" for a in f.answers] == ["104", "98", "127"]
    assert f.after_name == "pink" and f"{f.after_deg:.0f}" == "310" and f"{f.opposite_deg:.0f}" == "315"
    assert f"{f.off_deg:.0f}" == "-5" and f"{f.after_chroma:.0f}" == "28" and f.chroma == 71


def test_orange_leaves_a_blue_a_dozen_degrees_off_the_opposite():
    f = e.figures(e.Stare(hue_deg=45.0))
    assert f.after_name == "blue" and f"{f.after_deg:.0f}" == "237" and f"{f.off_deg:.0f}" == "12"
    assert f"{e.off_opposite(45, e.MEASURED_DEG[3]):.0f}" == "15"
    blue = e.figures(e.Stare(hue_deg=240.0))
    assert blue.after_name == "orange" and f"{blue.off_deg:.0f}" == "-13"
    assert e.figures(e.Stare(hue_deg=85.0)).after_name == "violet"


def test_the_names_of_the_page_s_buttons():
    presets = {0: "pink", 45: "orange", 85: "yellow", 135: "green", 180: "turquoise", 240: "blue", 275: "violet"}
    assert {h: e.name_of(h) for h in presets} == presets
    assert e.name_of(359.9) == "pink"


def test_the_cone_that_got_least_always_answers_most():
    for f in EVERY:
        assert f.excited.index(min(f.excited)) == f.answers.index(max(f.answers))


def test_the_model_meets_the_measured_hues_better_than_the_opposite_colour():
    a = e.agreement()
    assert len(e.MEASURED_DEG) == 24
    assert f"{a.correlation:.2f}" == "0.84"
    assert f"{a.model_miss_deg:.1f}" == "3.9" and f"{a.opposite_miss_deg:.1f}" == "6.8"
    shifts = [e.off_opposite(h, e.modelled_deg(h)) for h in range(360)]
    assert f"{max(shifts):.0f}" == "12" and f"{min(shifts):.0f}" == "-13"


def test_the_measured_table_is_the_source_s_own_deviations():
    # Supplementary Table S2, column "M", experiment 1b: the same shifts, rounded to a tenth.
    own = (-1.0, 6.4, 12.4, 15.3, 7.6, 8.4, 3.8, -1.0, -3.8, 0.6, 0.2, 4.5)
    own += (3.5, 2.5, -4.1, -10.2, -11.4, -8.0, -5.7, 2.5, 3.3, -2.2, -3.7, -9.4)
    for k, (measured, shift) in enumerate(zip(e.MEASURED_DEG, own, strict=True)):
        assert e.off_opposite(15.0 * k, measured) == pytest.approx(shift, abs=0.11)


def test_the_source_s_four_examples_come_out_within_three_degrees_if_the_drift_goes_half_way():
    # Supplementary Table S1: inducers of chroma 80; the drift is not stated there, half the way fits all four.
    for hue, after in ((60, 256.26), (240, 45.915), (340, 161.33), (100, 279.34)):
        excited = e.cones(e.colour_xyz(hue, 80.0))
        halfway = [1 / (1 + 0.5 * (i - 1)) for i in excited]
        assert e.hue_chroma(e.from_cones(halfway))[0] == pytest.approx(after, abs=3)


def test_twenty_seconds_build_nearly_all_of_it_and_half_is_gone_after_four():
    f = e.figures(PAGE)
    assert f"{100 * f.built:.0f}" == "96" and f"{f.half_s:.1f}" == "4.2"
    assert f"{100 * e.strength(5):.0f}" == "57" and f"{100 * e.strength(60):.0f}" == "100"
    assert f"{100 * e.strength(20, 20):.0f}" == "3"
    assert e.strength(20, f.half_s) == pytest.approx(f.built / 2)
    # The measured range of the time constant, 4 to 8 s.
    assert [f"{100 * (1 - math.exp(-20 / tau)):.0f}" for tau in (4, 8)] == ["99", "92"]


def test_a_short_stare_leaves_the_opposite_and_a_long_one_moves_off_it():
    short, long = (e.figures(e.Stare(hue_deg=45.0, stare_s=s)) for s in (1.0, 60.0))
    assert abs(short.off_deg) < 3 < 10 < long.off_deg
    assert short.after_chroma < 6


def test_the_afterimage_is_paler_than_the_cross_and_as_bright_as_the_field():
    for f in EVERY:
        assert f.after_chroma < 0.55 * f.chroma
    for h in range(0, 360, 5):
        y = e.afterimage(h, e.chroma_of(h), 1.0)[1]
        assert y == pytest.approx(e.colour_xyz(0, 0)[1], rel=0.01)


def test_every_cross_and_every_afterimage_fits_on_the_screen():
    assert f"{min(f.chroma for f in EVERY):.0f}" == "55"
    for h in range(0, 360, 5):
        for share in (0.2, 1.0):
            assert all(0 <= c <= 1 for c in colour.linear_rgb(e.afterimage(h, e.chroma_of(h), share)))


def test_a_colour_and_its_cones_turn_back_into_each_other():
    for h in range(0, 360, 30):
        xyz = e.colour_xyz(h, 50.0)
        assert e.hue_chroma(xyz) == pytest.approx((h, 50.0), abs=1e-6)
        assert e.from_cones(e.cones(xyz)) == pytest.approx(xyz)
    assert e.cones(e.colour_xyz(0, 0)) == pytest.approx((1, 1, 1))


def test_on_a_wall_two_metres_off_it_covers_four_crosses():
    assert e.figures(PAGE).wall_scale == 4
    assert e.wall_scale(0.5) == 1


def test_it_refuses_what_is_no_stare():
    for hue in (-1, 360, math.nan):
        with pytest.raises(ValueError, match="a hue is"):
            e.Stare(hue_deg=hue)
    for stare in (0.5, 61, math.nan):
        with pytest.raises(ValueError, match="a stare lasts"):
            e.Stare(stare_s=stare)
    for wall in (0.4, 11, math.nan):
        with pytest.raises(ValueError, match="the wall is"):
            e.Stare(wall_m=wall)
    with pytest.raises(ValueError, match="times are"):
        e.strength(-1)
    with pytest.raises(ValueError, match="a share is"):
        e.answers((1, 1, 1), 1.1)
    with pytest.raises(ValueError, match="a wall is"):
        e.wall_scale(0)


def test_its_checks_hold():
    for r in results("afterimage"):
        assert r.deviation <= r.tolerance, f"{r.key}: {r.measured} against {r.expected}"
