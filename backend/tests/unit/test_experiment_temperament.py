"""Twelve fifths that do not meet: the engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: 129.746 against
128, the 23.46 cents left over and the 21.51 of the pure third; why no number of
fifths fits, and the 5, 12, 41 and 53 that come nearer than all before; each
tuning's fifths and thirds in all twelve keys, against the published notes of
Werckmeister's; the errors that always add up to the comma; the beats on middle
C; the partials played; the refusals; and the six checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import musical_tuning as m

pytestmark = pytest.mark.unit

PYTHAGOREAN = m.Tuning()
MEANTONE = m.Tuning(narrowed_ct=m.MEANTONE_CT)
WERCKMEISTER = m.Tuning(kind="werckmeister")
EQUAL = m.Tuning(narrowed_ct=m.EQUAL_CT)
ALL = (PYTHAGOREAN, MEANTONE, WERCKMEISTER, EQUAL, m.Tuning(narrowed_ct=7.0))


def _told(values: list[float], digits: int = 1) -> list[str]:
    return [f"{round(v, digits) + 0.0:.{digits}f}" for v in values]


def test_twelve_pure_fifths_overshoot_seven_octaves_by_23_46_cents():
    assert f"{1.5**12:.3f} {2**7}" == "129.746 128"
    assert f"{1.5**12 / 2**7:.4f}" == "1.0136"
    f = m.figures(PYTHAGOREAN)
    assert f"{f.miss_ct:.2f} {f.miss_ct:.1f}" == "23.46 23.5"
    assert f.climbed_ct == pytest.approx(12 * m.FIFTH_CT) and f"{f.climbed_ct / 1200:.2f}" == "7.02"
    assert f"{m.FIFTH_CT:.2f} {m.THIRD_CT:.2f}" == "701.96 386.31"
    # Nearly a quarter of a semitone.
    assert 0.23 < f.miss_ct / 100 < 0.25


def test_no_number_of_fifths_fits_and_5_12_41_and_53_come_nearer_than_all_before():
    assert all(3**n % 2 == 1 for n in range(1, 200)), "a power of three is odd, one of two even"
    nearest, records = math.inf, {}
    for n in range(1, 100):
        miss = n * m.FIFTH_CT - 1200 * round(n * m.FIFTH_CT / 1200)
        if abs(miss) < nearest:
            nearest, records[n] = abs(miss), round(abs(miss), 1)
    assert records == {1: 498.0, 2: 203.9, 5: 90.2, 12: 23.5, 41: 19.8, 53: 3.6}


def test_four_pure_fifths_make_a_third_21_5_cents_too_wide():
    assert pytest.approx(1200 * math.log2(81 / 80)) == m.SYNTONIC_CT
    assert f"{m.SYNTONIC_CT:.2f} {m.SYNTONIC_CT:.1f}" == "21.51 21.5"


def test_pythagorean_has_eleven_pure_fifths_and_one_23_5_cents_too_narrow():
    f = m.figures(PYTHAGOREAN)
    assert _told(f.fifths_ct) == ["0.0"] * 11 + ["-23.5"]
    # Eight thirds too wide; on B, F♯, C♯ and G♯ nearly pure by accident.
    assert _told(f.thirds_ct) == ["21.5"] * 8 + ["-2.0"] * 4


def test_meantone_has_eight_pure_thirds_and_a_wolf():
    f = m.figures(MEANTONE)
    assert f"{m.MEANTONE_CT:.1f}" == "5.4"
    assert _told(f.fifths_ct) == ["-5.4"] * 11 + ["35.7"]
    assert _told(f.thirds_ct) == ["0.0"] * 8 + ["41.1"] * 4
    assert f"{f.miss_ct:.1f}" == "-41.1"
    assert pytest.approx(1200 * math.log2(1.5 / 5**0.25)) == m.MEANTONE_CT, "four such fifths are five to one"


def test_werckmeister_closes_and_its_keys_do_not_all_sound_alike():
    f = m.figures(WERCKMEISTER)
    assert f.miss_ct == pytest.approx(0, abs=1e-9)
    assert f"{m.COMMA_CT / 4:.1f}" == "5.9"
    assert _told(f.fifths_ct) == ["0.0"] * 3 + ["-5.9"] * 3 + ["0.0"] * 2 + ["-5.9"] + ["0.0"] * 3
    thirds = "15.6 9.8 3.9 3.9 9.8 9.8 15.6 15.6 15.6 21.5 21.5 21.5"
    assert _told(f.thirds_ct) == thirds.split()
    # Alike by third and fifth: E♭, A and E; G and D; F♯, C♯ and G♯. Seven kinds of triad, not twelve.
    assert len(set(zip(_told(f.thirds_ct), _told(f.fifths_ct), strict=True))) == 7
    # The notes above C as Wikipedia's "Werckmeister temperament" lists them, sorted.
    published = [0, 90.225, 192.180, 294.135, 390.225, 498.045, 588.270, 696.090, 792.180, 888.270, 996.090, 1092.180]
    assert sorted(f.places_ct) == pytest.approx(published, abs=6e-4)


def test_equal_temperament_closes_with_every_fifth_2_cents_narrow_and_every_third_13_7_wide():
    f = m.figures(EQUAL)
    assert f.miss_ct == pytest.approx(0, abs=1e-9)
    assert _told(f.fifths_ct, 2) == ["-1.96"] * 12 and _told(f.fifths_ct) == ["-2.0"] * 12
    assert _told(f.thirds_ct) == ["13.7"] * 12
    assert sorted(f.places_ct) == pytest.approx([100 * i for i in range(12)], abs=1e-9)


def test_the_errors_of_the_twelve_fifths_always_add_up_to_the_comma():
    for t in (*ALL, *(m.Tuning(narrowed_ct=0.35 * k) for k in range(21))):
        f = m.figures(t)
        assert sum(f.fifths_ct) == pytest.approx(-m.COMMA_CT)
        # And three thirds on each other are an octave: their errors add up to 41.1 cents.
        for i in range(4):
            assert f"{sum(f.thirds_ct[i::4]):.1f}" == "41.1"


def test_a_fifth_narrowed_by_one_cent_narrows_the_third_by_four_and_widens_the_last_by_eleven():
    before, after = m.figures(m.Tuning(narrowed_ct=2.0)), m.figures(m.Tuning(narrowed_ct=3.0))
    assert after.fifths_ct[0] - before.fifths_ct[0] == pytest.approx(-1)
    assert after.thirds_ct[3] - before.thirds_ct[3] == pytest.approx(-4)
    assert after.fifths_ct[11] - before.fifths_ct[11] == pytest.approx(11)


def test_on_middle_c_the_equal_fifth_beats_0_9_times_a_second_and_the_third_10_4():
    f = m.figures(EQUAL)
    assert _told([f.root_hz, f.third_hz, f.fifth_hz], 2) == ["261.63", "329.63", "392.00"]
    assert f"{f.fifth_beats:.1f} {f.third_beats:.1f}" == "0.9 10.4"
    # In the octave from middle C the fifths beat 0.9 (on C) to 1.7 times a second (on B), slow enough to count.
    rates = [m.figures(m.Tuning(narrowed_ct=m.EQUAL_CT, key=k)).fifth_beats for k in range(12)]
    assert f"{min(rates):.1f} {max(rates):.1f}" == "0.9 1.7"
    assert (rates.index(min(rates)), rates.index(max(rates))) == (3, 8), "C and B in the order of the fifths from E♭"
    # Two sums of the partials that meet, over a second: their loudness rises and falls as often as told.
    t = [k / 2000 for k in range(20_000)]
    loud = [abs(math.cos(math.pi * (4 * f.third_hz - 5 * f.root_hz) * s)) for s in t]
    dips = sum(1 for a, b, c in zip(loud, loud[1:], loud[2:], strict=False) if a > b <= c)
    assert dips / 10 == pytest.approx(f.third_beats, abs=0.1)


def test_every_root_stands_in_the_octave_from_middle_c_and_a_is_440():
    for t in ALL:
        for key in range(12):
            f = m.figures(m.Tuning(kind=t.kind, narrowed_ct=t.narrowed_ct, key=key))
            assert 260 < f.root_hz < 500
            assert f.fifth_hz / f.root_hz == pytest.approx(1.5 * 2 ** (f.fifths_ct[key] / 1200))
            assert f.third_hz / f.root_hz == pytest.approx(1.25 * 2 ** (f.thirds_ct[key] / 1200))
        assert m.figures(m.Tuning(t.kind, t.narrowed_ct, m.A_AT)).root_hz == 440


def test_the_partials_played_are_five_four_and_three_and_meet_in_a_pure_triad():
    voices = m.voices_hz(400.0, 500.0, 600.0)
    assert voices == [400, 800, 1200, 1600, 2000, 500, 1000, 1500, 2000, 600, 1200, 1800]


def test_the_fifths_are_laid_one_by_one():
    climbed = [m.figures(m.Tuning(laid=n)).climbed_ct for n in range(13)]
    assert climbed[0] == 0 and climbed[2] == pytest.approx(2 * m.FIFTH_CT)
    assert m.figures(m.Tuning(kind="werckmeister", laid=4)).climbed_ct == pytest.approx(4 * m.FIFTH_CT - m.COMMA_CT / 4)


def test_the_engine_refuses_what_is_no_tuning():
    with pytest.raises(ValueError, match="chain of equal fifths"):
        m.Tuning(kind="just")
    for narrowed in (-0.1, 7.1, math.nan):
        with pytest.raises(ValueError, match="narrowed by 0 to 7 cents"):
            m.Tuning(narrowed_ct=narrowed)
    for key in (-1, 12):
        with pytest.raises(ValueError, match="the key is a whole number"):
            m.Tuning(key=key)
    for laid in (-1, 13):
        with pytest.raises(ValueError, match="the fifths laid"):
            m.Tuning(laid=laid)


def test_the_six_checks_hold_and_state_their_words_figures():
    found = {r.key: r for r in results("temperament")}
    assert list(found) == ["comma", "wolf", "sharp_third", "werckmeister", "fifth_beats", "third_beats"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False] * 4 + [True] * 2
    told = ["23.46", "35.68", "41.06", "3.91", "0.89", "10.38"]
    assert [f"{r.expected:.2f}" for r in found.values()] == told
