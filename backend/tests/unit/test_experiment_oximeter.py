"""The clip on the finger (``pulse_oximetry.py``, the page ``oximeter``): what cancels and what does
not, the law and the calibration against each other, every figure the page's words state, and what
the engine refuses."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.checks.oximeter import CASES
from staunlabor.domain.experiments import pulse_oximetry as e

START = e.Finger()
SETTINGS = [
    e.Finger(s, d, t, v) for s in (0.7, 0.85, 1.0) for d in (0.02, 0.3) for t in (0.0001, 0.1) for v in (0, 0.5)
]

# ── what cancels ────────────────────────────────────────────────────────────


@pytest.mark.parametrize("finger", SETTINGS)
def test_the_ratio_knows_only_the_colour_of_the_blood_that_beats(finger):
    blood = e.beating(finger)
    hand = e.extinction(e.RED_NM, blood) / (e.PATHS * e.extinction(e.INFRARED_NM, blood))
    assert e.ratio(finger) == pytest.approx(hand, rel=1e-9)


def test_less_red_light_or_a_weaker_beat_leave_the_reading_as_it_is():
    here = e.figures(START).calibrated
    assert e.figures(e.Finger(red_through=0.0001)).calibrated == pytest.approx(here, abs=1e-9)
    assert e.figures(e.Finger(layer_mm=0.02)).calibrated == pytest.approx(here, abs=1e-9)
    # A two-hundredth of the start's red light.
    assert pytest.approx(200) == START.red_through / 0.0001


@pytest.mark.parametrize("finger", SETTINGS)
def test_the_law_with_the_true_detour_gives_the_beating_blood_back(finger):
    assert e.by_law(e.ratio(finger), e.PATHS) == pytest.approx(e.beating(finger), abs=1e-9)


def test_the_beat_starts_and_ends_at_naught_and_is_full_a_fifth_of_the_way():
    assert e.beat(0) == pytest.approx(0)
    assert e.beat(e.RISE) == pytest.approx(1)
    assert e.beat(1 - 1e-9) == pytest.approx(0, abs=1e-9)
    assert all(0 <= e.beat(i / 100) <= 1 for i in range(300))
    assert pytest.approx(0.2) == e.RISE


# ── the page's figures ──────────────────────────────────────────────────────


def test_haemoglobin_without_oxygen_swallows_ten_times_as_much_red_and_little_over_half_the_infrared():
    red = e.extinction(e.RED_NM, 0.0) / e.extinction(e.RED_NM, 1.0)
    infrared = e.extinction(e.INFRARED_NM, 0.0) / e.extinction(e.INFRARED_NM, 1.0)
    assert red == pytest.approx(10.1, abs=0.05)
    assert infrared == pytest.approx(0.57, abs=0.005)
    # At 800 nm the two are nearly alike, and there the lines cross.
    assert e.extinction(780, 0.0) > e.extinction(780, 1.0)
    assert e.extinction(800, 0.0) < e.extinction(800, 1.0)


def test_the_starts_finger():
    shown = e.figures(START)
    assert 100 * shown.red_swing == pytest.approx(2.0, abs=0.05)
    assert 100 * shown.infrared_swing == pytest.approx(4.2, abs=0.05)
    assert shown.ratio == pytest.approx(0.48, abs=0.005)
    assert 100 * shown.calibrated == pytest.approx(97.9, abs=0.05)
    assert 100 * shown.law == pytest.approx(91.6, abs=0.05)
    assert e.CALIBRATION == (1.10, 0.25)
    assert e.PATHS == 0.65


def test_the_calibrated_reading_is_within_a_point_down_to_84_per_cent_and_three_off_at_70():
    for s in range(84, 101):
        assert abs(100 * e.figures(e.Finger(saturation=s / 100)).calibrated - s) < 1
    assert 100 * e.figures(e.Finger(saturation=0.8)).calibrated == pytest.approx(78.8, abs=0.05)
    assert 100 * e.figures(e.Finger(saturation=0.7)).calibrated == pytest.approx(66.7, abs=0.05)


def test_the_bare_law_reads_5_5_too_little_at_full_blood_and_more_and_more_below():
    off = [s - 100 * e.figures(e.Finger(saturation=s / 100)).law for s in range(70, 101)]
    assert off == sorted(off, reverse=True)
    assert off[-1] == pytest.approx(5.5, abs=0.05)
    assert off[-3] == pytest.approx(6.4, abs=0.05)
    assert off[0] == pytest.approx(16.8, abs=0.06)


def test_when_the_veins_have_two_fifths_of_the_beat_the_clip_reads_ten_points_less():
    moved = e.figures(e.Finger(veins=0.4))
    assert moved.beating == pytest.approx(0.88)
    assert 100 * moved.calibrated == pytest.approx(87.7, abs=0.05)
    assert pytest.approx(0.25) == e.VEINS_LESS


def test_the_ratio_at_full_blood_at_85_5_and_at_70_per_cent():
    assert e.figures(e.Finger(saturation=1.0)).ratio == pytest.approx(0.405, abs=0.0005)
    assert e.figures(e.Finger(saturation=0.855)).ratio == pytest.approx(1.0, abs=0.002)
    assert e.figures(e.Finger(saturation=0.7)).ratio == pytest.approx(1.73, abs=0.005)
    # The paper's detour for blood that empty, about 0.70, would make a part of the difference.
    assert e.figures(e.Finger(saturation=0.7)).ratio * e.PATHS / 0.70 == pytest.approx(1.61, abs=0.005)
    # The page says what the source has at 70 %: about 1.4.
    full = next(case for case in CASES if case.key == "full")
    assert "R may vary between ∼0.4 and 1.4" in full.sources[0].quote and "1.0 to 0.7 for SaO2" in full.sources[0].quote


# ── the bounds, the checks ──────────────────────────────────────────────────


def test_it_refuses_what_is_out_of_bounds():
    with pytest.raises(ValueError, match="70 to 100 %"):
        e.Finger(saturation=0.69)
    with pytest.raises(ValueError, match=r"0.02 to 0.3 mm"):
        e.Finger(layer_mm=0.4)
    with pytest.raises(ValueError, match=r"0.01 to 10 %"):
        e.Finger(red_through=0)
    with pytest.raises(ValueError, match="at most half"):
        e.Finger(veins=math.nan)
    with pytest.raises(ValueError, match="every 20 nm"):
        e.extinction(665, 1.0)
    with pytest.raises(ValueError, match="660 and 940"):
        e.light(START, 700, 0.0)
    with pytest.raises(ValueError, match="none to all"):
        e.light(START, 660, 1.5)


def test_the_checks_hold():
    results = {r.key: r for r in checks.results("oximeter")}
    assert list(results) == ["swing", "full", "even", "dark", "law", "veins"]
    for result in results.values():
        assert result.deviation <= result.tolerance, result.key
