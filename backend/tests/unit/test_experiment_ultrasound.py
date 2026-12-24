"""The picture made of echoes: every figure the page's prose states, the picture's own behaviour, the
refusals and the check cases."""

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ultrasound_figures, ultrasound_greys
from staunlabor.domain.experiments import ultrasound_image as e

#: The highest tone people hear, about.
HEARD_UP_TO_HZ = 20_000


def shown(mhz: float = 5.0, contact: str = "gel") -> e.UltrasoundFigures:
    return ultrasound_figures(e.Setup(mhz, contact))


def share(z1: float, z2: float) -> float:
    return ((z2 - z1) / (z2 + z1)) ** 2


def strength(line: int, depth: float, mhz: float = 5.0) -> float:
    return max(db for z, db in e.echoes(e.Setup(mhz, "gel", line)) if z == pytest.approx(depth))


def mean_grey(line: int, top: float, mhz: float = 5.0) -> float:
    greys = ultrasound_greys(e.Setup(mhz, "gel", line), top, 0.05, 200)
    return sum(greys) / len(greys)


def test_the_click_is_shorter_than_a_millionth_of_a_second_and_separates_0_31_mm():
    assert shown().pulse_us == pytest.approx(0.4)
    assert shown().detail_mm == pytest.approx(0.308)


def test_no_human_hears_the_click_at_any_pitch_of_the_slider():
    assert e.MHZ[0] * 1e6 > HEARD_UP_TO_HZ


def test_an_echo_from_10_cm_takes_130_microseconds_and_one_from_the_foot_97():
    assert pytest.approx(130, abs=0.2) == 2 * 0.10 / e.SOUND_M_S * 1e6
    assert round(shown().echo_us) == 97
    assert round(shown().pictures_s) == 86


def test_a_click_drawn_for_four_seconds_is_some_40000_times_slower():
    assert 4 / (shown().echo_us * 1e-6) == pytest.approx(40_000, rel=0.03)


def test_the_shares_thrown_back_are_those_the_page_names():
    z = {name: values[0] for name, values in e.MATERIALS.items()}
    assert shown().step_share == pytest.approx(share(z["fat"], z["tissue"]))
    assert round(100 * shown().step_share, 1) == 1.4
    assert round(100 * share(z["tissue"], z["blood"]), 3) == 0.014
    assert round(100 * share(z["tissue"], z["bone"])) == 41
    assert round(100 * shown().air_share, 1) == 99.9


def test_a_gap_of_air_costs_117_db_and_silences_the_block_while_gel_costs_next_to_nothing():
    assert round(shown(contact="air").skin_db) == 117
    assert shown().skin_db < 0.03
    for line in (28, 54, 94):
        greys = ultrasound_greys(e.Setup(5.0, "air", line), 1.0, 0.25, 296)
        assert max(greys) == 0
        # The sound is thrown back at the skin itself.
        assert ultrasound_greys(e.Setup(5.0, "air", line), 0.0, 0.25, 1) == [1.0]
    assert not shown(contact="air").deep_heard
    # Even at the lowest pitch, and for the bone.
    assert max(ultrasound_greys(e.Setup(1.0, "air", 94), 2.0, 0.25, 292)) == 0


def test_from_5_cm_25_db_are_missing_at_5_mhz_and_50_at_10():
    assert 2 * e.SOFT_DB * 5 * 5 == 25
    assert 2 * e.SOFT_DB * 10 * 5 == 50
    assert pytest.approx(1 / 100_000) == 10 ** (-50 / 10)


@pytest.mark.parametrize(("mhz", "reach", "detail"), [(2.5, 240, 0.62), (5, 120, 0.31), (10, 60, 0.15), (15, 40, 0.10)])
def test_the_charts_four_pitches_reach_and_separate_as_it_says(mhz, reach, detail):
    assert shown(mhz).reach_mm == pytest.approx(reach)
    assert round(shown(mhz).detail_mm, 2) == detail


@pytest.mark.parametrize("mhz", [1.0, 5.0, 18.0])
def test_the_reach_is_always_some_390_times_the_finest_gap(mhz):
    assert shown(mhz).reach_mm / shown(mhz).detail_mm == pytest.approx(390, abs=1)


def test_the_finest_pair_apart_and_the_deep_wires_never_come_together():
    assert shown(1.0).finest_mm is None
    assert [shown(f).finest_mm for f in (2.0, 5.0, 8.0, 10.5)] == [1.0, 0.5, 0.25, 0.15]
    assert shown(9.0).deep_heard
    assert not shown(9.5).deep_heard
    halves = [f / 2 for f in range(2, 37)]
    assert not any(shown(f).finest_mm == 0.15 and shown(f).deep_heard for f in halves)


def test_a_pair_is_dark_between_its_wires_exactly_when_they_are_told_apart():
    line = round(33 / e.LINE_MM)
    wires, between = 20.0, 20.125

    def of(mhz: float, z: float) -> float:
        echo = [db for db in e.echoes(e.Setup(mhz, "gel", line)) if abs(db[0] - z) < e._detail_mm(mhz) / 2]
        return sum(10 ** (db / 10) * math.cos(math.pi * abs(at - z) / e._detail_mm(mhz)) ** 2 for at, db in echo)

    assert of(6.5, between) == 0
    assert of(6.5, wires) > 0
    assert of(5.0, between) > 0


def test_the_deep_wires_are_heard_to_the_picture_as_the_status_says():
    line = round(27 / e.LINE_MM)
    # At 9.5 MHz the lens on the deep wires is black.
    assert max(ultrasound_greys(e.Setup(9.5, "gel", line), 64.7, 0.025, 120)) == 0
    assert max(ultrasound_greys(e.Setup(9.0, "gel", line), 64.7, 0.025, 120)) > 0.4


def test_behind_the_bone_it_is_black_and_behind_the_blood_brighter():
    beside, blood, bone = 80, 28, 94
    assert mean_grey(bone, 40) == 0
    assert mean_grey(blood, 44) > mean_grey(beside, 44) + 0.05
    # Blood itself has no grain.
    assert mean_grey(blood, 26) == 0
    # The bone's upper face is the strongest echo; its lower face has lost 69 dB more on the way through.
    assert strength(bone, 25.0) - strength(bone, 35.0) > 69
    assert strength(bone, 25.0) > strength(bone, 12.0) > strength(blood, 24.0)


@pytest.mark.parametrize("mhz", [1.0, 2.0, 5.0, 18.0])
def test_the_shadow_is_dark_at_every_pitch(mhz):
    assert mean_grey(94, 45, mhz) < 0.03


def test_the_grain_is_as_bright_near_as_deep_and_its_mean_is_as_set():
    near = sum(mean_grey(line, 1.5, 2.0) for line in range(46, 83))
    deep = sum(mean_grey(line, 45, 2.0) for line in range(46, 83))
    assert deep == pytest.approx(near, rel=0.15)
    lots = [10 ** (e._grain_db(e.Setup(18.0, "gel", line), 0.09 * k) / 10) for line in range(100) for k in range(100)]
    assert 10 * math.log10(sum(lots) / len(lots)) == pytest.approx(e.GRAIN_DB, abs=0.1)


def test_the_picture_blurs_sideways_with_depth():
    aside = round(27 / e.LINE_MM) - 2
    near = [db for z, db in e.echoes(e.Setup(5.0, "gel", aside)) if z == 20.0]
    deep = [db for z, db in e.echoes(e.Setup(5.0, "gel", aside)) if z == 66.0]
    assert near == []
    assert deep


def test_sources_beside_each_other_click_0_05_microseconds_apart_to_swing_the_beam_by_30_degrees():
    assert round(0.15e-3 * math.sin(math.radians(30)) / e.SOUND_M_S * 1e6, 2) == 0.05


def test_12_mm_of_fat_would_look_like_12_7():
    assert round(e.FAT_MM * e.SOUND_M_S / 1450, 1) == 12.7


def test_it_refuses_what_it_cannot_reckon():
    for mhz in (0.9, 18.1, math.nan):
        with pytest.raises(ValueError, match="1 to 18 MHz"):
            e.Setup(mhz)
    with pytest.raises(ValueError, match="gel or air"):
        e.Setup(contact="water")
    for line in (-1, 120, True, 0.5):
        with pytest.raises(ValueError, match="0 to 119"):
            e.Setup(line=line)


def test_the_checks_hold_and_only_the_gap_is_derived():
    found = {r.key: r for r in results("ultrasound")}
    assert list(found) == ["step", "air", "clock", "detail", "reach", "gap"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["gap"]
    assert found["gap"].expected == pytest.approx(116.69, abs=0.01)
