"""Equally loud is not equally strong: the standard's contours forwards and backwards, the
A-weighting, two tones turned down together, and every figure the page says."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import equalloud as checks
from staunlabor.domain.experiments import equal_loudness as e
from staunlabor.domain.experiments import equalloud_contour, equalloud_figures

PAGE = e.Knob()

#: What only the page's text names. Suzuki, Takeshima and Kurakata 2024: "typically have a standard deviation of about 5–6
#: dB"; "The differences from the 2003 edition are only 0.6 dB at most". The project's report of 2003 (IS-01): "nearly as
#: high as 15 dB"; "the data of 12 studies".
SCATTER_DB, EDITIONS_DB, OLD_LINES_DB, STUDIES = (5, 6), 0.6, 15, 12


def at(hz: float, loud: float, down: float = 0.0) -> e.EqualloudFigures:
    return equalloud_figures(e.Knob(hz, loud, down))


def test_the_table_has_a_row_for_every_third_of_an_octave():
    assert len(e.HZ) == len(e.ALPHA) == len(e.TRANSFER_DB) == len(e.THRESHOLD_DB) == 29
    for low, high in pairwise(e.HZ):
        assert math.log2(high / low) == pytest.approx(1 / 3, abs=0.04)
    i = e.HZ.index(50.0)
    assert (e.ALPHA[i], e.TRANSFER_DB[i], e.THRESHOLD_DB[i]) == (0.432, -15.9, 44.0)
    assert (e.ALPHA[0], e.TRANSFER_DB[0], e.THRESHOLD_DB[0]) == (0.532, -31.6, 78.5)


def test_the_equation_gives_the_phon_back_at_1000_hz():
    # The page takes the definition there; the equation itself agrees to 0.02 dB.
    i = e.HZ.index(1000.0)
    for phon in (20, 40, 60, 80):
        a = 4.47e-3 * (10 ** (0.025 * phon) - 1.15) + (0.4 * 10 ** (e.THRESHOLD_DB[i] / 10 - 9)) ** e.ALPHA[i]
        assert 10 / e.ALPHA[i] * math.log10(a) + 94 == pytest.approx(phon, abs=0.02)
        assert e.level_db(1000.0, phon) == phon == e.phon_of(1000.0, phon)


def test_backwards_is_forwards_undone():
    for hz in e.HZ:
        for phon in (20.0, 37.0, 80.0):
            assert e.phon_of(hz, e.level_db(hz, phon)) == pytest.approx(phon)


def test_every_line_lies_over_the_one_below_and_over_the_threshold():
    lines = [equalloud_contour(phon) for phon in (20, 40, 60, 80)]
    for i, hz in enumerate(e.HZ):
        levels = [e.THRESHOLD_DB[i], *(line[i][1] for line in lines)]
        assert all(line[i][0] == hz for line in lines)
        assert all(a < b for a, b in pairwise(levels))
    # The chart runs from -10 to 120 dB.
    assert min(e.THRESHOLD_DB) > -10
    assert max(level for _, level in lines[-1]) < 120


def test_the_page_says_what_forty_phon_take():
    assert at(50, 40).needed_db == pytest.approx(77.8, abs=0.05)
    assert at(20, 40).needed_db == pytest.approx(99.9, abs=0.05)
    assert at(3150, 40).needed_db == pytest.approx(35.6, abs=0.05)
    line = equalloud_contour(40)
    assert min(line, key=lambda point: point[1])[0] == 3150
    assert at(50, 40).power == pytest.approx(6000, rel=0.01)
    assert 0.9e6 < at(20, 40).power < 1e6
    # "Rund 150-mal" at the start, both at 80 phon.
    assert at(50, 80).power == pytest.approx(150, rel=0.02)


def test_in_the_bass_quiet_and_loud_lie_closer_together():
    assert 80 - e.THRESHOLD_DB[e.HZ.index(1000.0)] == pytest.approx(78, abs=0.5)
    assert at(50, 80).mixed_db - e.THRESHOLD_DB[e.HZ.index(50.0)] == pytest.approx(58, abs=0.5)


def test_turned_down_alike_the_bass_falls_behind():
    now = at(50, 80, 30)
    assert now == equalloud_figures(PAGE)
    assert (now.quiet_phon, now.heard) == (50, "heard")
    assert now.phon == pytest.approx(30.7, abs=0.05)
    assert now.missing_db == pytest.approx(12.2, abs=0.05)
    assert now.now_db == pytest.approx(now.mixed_db - 30)
    hundred = at(100, 80, 30)
    assert hundred.phon == pytest.approx(37.5, abs=0.05)
    assert hundred.missing_db == pytest.approx(9.1, abs=0.05)
    # Every bass tone, wherever it starts, and the more the further the knob is turned.
    for hz in e.HZ[:11]:
        for loud in (40, 60, 80):
            missing = [at(hz, loud, down).missing_db for down in range(loud - 19)]
            assert missing[0] == 0
            assert all(a < b for a, b in pairwise(missing))


def test_the_bass_is_gone_while_the_other_is_still_there():
    assert at(50, 80, 57).heard == "faint"
    gone = at(50, 80, 58)
    assert (gone.heard, gone.quiet_phon, gone.phon) == ("silent", 22, 0)
    assert at(50, 80, 36).heard == "heard"
    assert at(50, 80, 40).heard == "faint"
    # The trick's names stand beside their lines at 30 phon.
    assert at(50, 80, 30.5).phon == pytest.approx(30, abs=0.5)
    assert at(100, 80, 35.7).phon == pytest.approx(30, abs=0.5)


def test_some_high_tones_come_out_louder():
    now = at(3150, 80, 60)
    assert now.missing_db < -0.5
    assert now.phon > now.quiet_phon


def test_at_the_knob_s_end_some_tones_fall_just_under_20_phon_and_still_sound_alike():
    # The page calls less than 0.5 dB "almost equally loud", there too.
    for hz, loud in ((800, 40), (630, 40), (500, 40), (8000, 80), (800, 80)):
        now = at(hz, loud, loud - 20)
        assert now.heard == "faint" and 0 < now.missing_db < 0.5
        assert 19.5 < now.phon < 20
    # The page's bass tone is well below by then.
    assert at(50, 40, 20).heard == "faint" and at(50, 40, 20).missing_db > 0.5


def test_the_tone_it_is_compared_with_never_lacks_anything():
    for down in (0, 13, 60):
        now = at(1000, 80, down)
        assert (now.missing_db, now.extra_db, now.power, now.heard) == (0, 0, 1, "heard")
        assert now.phon == now.needed_db == 80 - down


def test_the_a_weighting_fits_one_loudness_only():
    weight = at(50, 60).weight_db
    assert weight == pytest.approx(-30.3, abs=0.05)
    assert e.a_weight_db(1000.0) == 0
    assert at(50, 60).extra_db == pytest.approx(30.0, abs=0.05)
    assert at(50, 40).extra_db == pytest.approx(37.8, abs=0.05)
    assert at(50, 80).extra_db == pytest.approx(21.7, abs=0.05)
    # Over the bass, too, 60 phon are nearer than 40 or 80.
    off = {phon: max(abs(at(hz, phon).extra_db + e.a_weight_db(hz)) for hz in e.HZ[:11]) for phon in (40, 60, 80)}
    assert off[60] < min(off[40], off[80])


def test_the_texts_sources():
    assert (SCATTER_DB, EDITIONS_DB, OLD_LINES_DB, STUDIES) == ((5, 6), 0.6, 15, 12)


def test_what_does_not_exist_is_refused():
    changes = [{"hz": 55.0}, {"hz": 16.0}, {"loud_phon": 39.0}, {"loud_phon": 81.0}, {"loud_phon": math.nan}]
    changes += [{"down_db": -1.0}, {"down_db": 61.0}, {"loud_phon": 40.0}, {"down_db": math.nan}]
    for change in changes:
        with pytest.raises(ValueError):
            replace(PAGE, **change)
    for phon in (19.0, 81.0):
        with pytest.raises(ValueError):
            e.contour(phon)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_checks_say_what_the_page_says():
    by_key = {case.key: case for case in checks.CASES}
    assert by_key["million"].measured() == pytest.approx(967_000, abs=500)
    assert at(20, 40).extra_db == pytest.approx(59.85, abs=0.005)
    assert at(20, 60, 31).now_db == pytest.approx(78.5, abs=0.05)
    assert at(20, 60, 31).heard == "faint"
    assert by_key["turned"].expected() == pytest.approx(30.7, abs=0.05)
    assert at(50, 80).mixed_db == pytest.approx(101.7, abs=0.05)
    assert at(50, 80, 30).now_db == pytest.approx(71.7, abs=0.05)
