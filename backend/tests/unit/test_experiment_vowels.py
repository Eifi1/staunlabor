"""The talking tubes' engine against the physics its page states.

Every figure in the page's sentences is asserted here: the speed of sound,
343.2 m/s at 20 °C and 353.0 at 37 °C, 2.9 % apart; the straight tube's 490,
1471, 2452 Hz, 504, 1513, 2522 Hz in warm air, and with its 6.1 mm end
correction 474, 1422, 2370 Hz; Arai's five tubes' F1 and F2 at 20 °C and
Hillenbrand's men's means; Story's tract at 37 °C against his calculation
(i 265 against 325, u 248 against 314, and the two cases); the narrowing's
557, 845, 272, 1666 and 231 Hz; Klatt's source falling 12 dB an octave, his
widths and the 41 harmonics at 120 Hz; the chain against a two-tube tube's
closed condition and a straight tube's quarter waves; the refusals; and the
six checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import vowel_tubes as v
from staunlabor.domain.experiments import vowels_figures, vowels_harmonics, vowels_nomogram

pytestmark = pytest.mark.unit

ROOM = v.speed_of_sound_m_s(20.0)
BODY = v.speed_of_sound_m_s(37.0)


def _hz(values: tuple[float, ...], count: int = 3) -> list[str]:
    return [f"{f:.0f}" for f in values[:count]]


def test_sound_runs_at_343_2_m_s_at_20_degrees_and_353_0_at_37_2_9_percent_faster():
    assert f"{ROOM:.1f}" == "343.2" and f"{BODY:.1f}" == "353.0"
    assert f"{100 * (BODY / ROOM - 1):.1f}" == "2.9"
    assert v.speed_of_sound_m_s(0.0) == v.SOUND_0C_M_S
    assert (v.TEMPERATURE_C, v.PITCH_HZ, v.START_KIND, v.START_VOWEL) == (20.0, 120.0, "plates", "a")


def test_the_straight_tube_gives_490_1471_2452_hz_and_in_warm_air_504_1513_2522():
    straight = v.preset("straight", "a")
    assert (straight.length_m, len(straight.areas_cm2)) == (0.175, 16)
    assert _hz(v.formants_hz(straight, ROOM, False)) == ["490", "1471", "2452"]
    assert _hz(v.formants_hz(straight, BODY, False)) == ["504", "1513", "2522"]
    # Odd multiples of the quarter wave, to the bisection's last bits.
    for n, f in enumerate(v.formants_hz(straight, ROOM, False), start=1):
        assert f == pytest.approx(v.quarter_wave_hz(0.175, ROOM, n), rel=1e-12)
        assert f == pytest.approx((2 * n - 1) * ROOM / (4 * 0.175), rel=1e-12)
    assert len(v.formants_hz(straight, ROOM, False)) == 5


def test_its_open_end_corrected_6_1_mm_lowers_them_to_474_1422_2370_hz():
    straight = v.preset("straight", "a")
    assert f"{v.end_correction_m(straight) * 1000:.1f}" == "6.1"
    assert v.end_correction_m(straight) == pytest.approx(0.6133 * 0.01, rel=1e-12)
    assert _hz(v.formants_hz(straight, ROOM, True)) == ["474", "1422", "2370"]
    # The plug's cot(kL) = k·δ against a tube longer by δ: 3·10⁻⁵ apart at k·δ = 0.053.
    f1 = v.formants_hz(straight, ROOM, True)[0]
    k_delta = 2 * math.pi * f1 / ROOM * v.end_correction_m(straight)
    assert f"{k_delta:.3f}" == "0.053"
    longer = ROOM / (4 * (0.175 + v.end_correction_m(straight)))
    assert f"{abs(f1 / longer - 1):.0e}" == "3e-05"


def test_arai_s_tubes_give_the_page_s_formants_at_20_degrees():
    expected = {
        "a": ["671", "1235"],
        "e": ["436", "1888"],
        "i": ["279", "2293"],
        "o": ["477", "1101"],
        "u": ["406", "1392"],
    }
    for vowel, hz in expected.items():
        tube = v.preset("plates", vowel)
        assert (tube.length_m, len(tube.areas_cm2)) == (0.16, 16)
        assert _hz(v.formants_hz(tube, ROOM, True), 2) == hz, vowel
    # Numbered from the lips in the source, from the reed here.
    assert v.preset("plates", "i").areas_cm2[-1] == pytest.approx(math.pi * 1.2**2, rel=1e-12)
    assert v.preset("plates", "i").areas_cm2[0] == pytest.approx(math.pi * 0.6**2, rel=1e-12)


def test_hillenbrand_s_men_women_and_children_and_the_men_s_means():
    men = {v_: v.CHART[v_]["men"] for v_ in v.VOWELS}
    assert {k: (f"{m[0]:.0f}", f"{m[2]:.0f}") for k, m in men.items()} == {
        "a": ("756", "1309"),
        "e": ("476", "2090"),
        "i": ("343", "2323"),
        "o": ("498", "910"),
        "u": ("380", "992"),
    }
    # 45 men, 48 women, 46 children: the counts the data file gives with the means.
    assert set(v.GROUPS) == {"men", "women", "children"}
    for vowel in v.VOWELS:
        f1m, _, f2m, _ = v.CHART[vowel]["men"]
        f1c, _, f2c, _ = v.CHART[vowel]["children"]
        assert f1c > f1m and f2c > f2m, "children's shorter tracts: higher formants"


def test_story_s_tract_at_body_temperature_against_his_calculation():
    lengths = {k: round(v.preset("mri", k).length_m * 100, 2) for k in v.VOWELS}
    assert lengths == {"a": 17.09, "e": 16.98, "i": 16.9, "o": 18.33, "u": 19.59}
    assert all(len(v.preset("mri", k).areas_cm2) == 44 for k in v.VOWELS)
    i = v.formants_hz(v.preset("mri", "i"), BODY, True)
    u = v.formants_hz(v.preset("mri", "u"), BODY, True)
    a = v.formants_hz(v.preset("mri", "a"), BODY, True)
    assert _hz(i) == ["265", "2160", "3028"] and _hz(u, 1) == ["248"] and _hz(a, 1) == ["677"]
    # 20 instead of 37 °C moves the i's F2 by 2.8 %.
    cold = v.formants_hz(v.preset("mri", "i"), ROOM, True)[1]
    assert f"{100 * (1 - cold / i[1]):.1f}" == "2.8"


def test_the_narrowing_moves_f1_and_f2_as_the_trick_says():
    rows = {centre: (f1, f2, f3) for centre, f1, f2, f3 in vowels_nomogram()}
    assert len(rows) == 30 and min(rows) == 1.5 and max(rows) == 16.0
    assert f"{rows[1.5][0]:.0f}" == "557" and max(r[0] for r in rows.values()) == rows[1.5][0]
    assert f"{rows[4.0][1]:.0f}" == "845" and min(r[1] for r in rows.values()) == rows[4.0][1]
    assert (f"{rows[11.5][0]:.0f}", f"{rows[11.5][1]:.0f}") == ("272", "1666")
    assert max(r[1] for r in rows.values()) == rows[11.5][1]
    assert f"{rows[16.0][0]:.0f}" == "231" and min(r[0] for r in rows.values()) == rows[16.0][0]
    # The narrowed tube: 3 cm of 17.5 at 0.3 cm², the rest 2 cm across.
    for centre in v.NARROW_CENTRES_CM:
        tube = v.narrowed(centre)
        assert tube.areas_cm2.count(0.3) == 6 and len(tube.areas_cm2) == 35 and tube.length_m == 0.175


def test_the_chain_meets_the_two_tube_condition_and_is_reciprocal():
    """Two tubes, the reed's of area ``A₁`` and ``L₁``, the open end's ``A₂``
    and ``L₂``, its end ideal, resonate where ``tan(kL₁)·tan(kL₂) = A₂/A₁``."""
    for back, front in ((1.0, 7.0), (8.0, 1.0)):
        n_back = 8 if back == 1.0 else 9
        tube = v.Tube((back,) * n_back + (front,) * (16 - n_back), 0.17)
        l1, l2 = 0.17 * n_back / 16, 0.17 * (16 - n_back) / 16
        for f in v.formants_hz(tube, ROOM, False):
            k = 2 * math.pi * f / ROOM
            assert math.tan(k * l1) * math.tan(k * l2) == pytest.approx(front / back, rel=1e-6)
    # One section or sixteen of the same area: the same tube.
    one = v.Tube((3.0,), 0.175)
    many = v.Tube((3.0,) * 16, 0.175)
    for f in (100.0, 777.7, 4321.0):
        assert v.denominator(one, f, ROOM, True) == pytest.approx(v.denominator(many, f, ROOM, True), abs=1e-12)
    assert v.denominator(v.preset("mri", "o"), 0.0, ROOM, True) == 1.0


def test_klatt_s_source_falls_12_db_an_octave_and_the_resonances_peak_at_the_formants():
    drop = 20 * math.log10(v.source_level(2000.0) / v.source_level(1000.0))
    assert f"{drop:.0f}" == "-12"
    assert v.BANDWIDTHS_HZ == (50.0, 70.0, 110.0, 250.0, 200.0, 1000.0)
    assert v.bandwidth_hz(9) == 1000.0 and v.SOURCE_WIDTH_HZ == 100.0
    formants = v.formants_hz(v.preset("plates", "a"), ROOM, True)
    assert v.transfer(0.0, formants) == pytest.approx(1.0, rel=1e-15)
    for f in formants[:3]:
        assert v.transfer(f, formants) > v.transfer(f * 0.9, formants)
        assert v.transfer(f, formants) > v.transfer(f * 1.1, formants)
    assert v.level(0.0, formants) == 0.0


def test_the_buzz_at_120_hz_has_41_harmonics_up_to_5_khz():
    formants = v.formants_hz(v.preset("plates", "a"), ROOM, True)
    played = vowels_harmonics(120.0, formants)
    assert len(played) == 41 and max(played) == 1.0
    assert v.TOP_HZ == 5000.0 and v.SCAN_HZ == 5.0
    # The reed alone, no tube: its harmonics only fall, the loudest the first.
    bare = vowels_harmonics(120.0, ())
    assert bare[0] == 1.0 and all(a > b for a, b in itertools.pairwise(bare))
    # The pitch moves the harmonics, not the formants.
    assert vowels_figures(v.preset("plates", "a"), 20.0, True).formants_hz == formants


def test_the_page_s_figures_for_a_tube():
    shown = vowels_figures(v.preset("straight", "a"), 20.0, True)
    assert shown.speed_m_s == ROOM and shown.length_m == 0.175
    assert shown.end_m == v.end_correction_m(v.preset("straight", "a"))
    assert shown.quarter_hz == pytest.approx(ROOM / 0.7, rel=1e-15)
    assert vowels_figures(v.preset("straight", "a"), 20.0, False).end_m == 0.0


def test_the_engine_refuses_what_no_tube_can_be():
    with pytest.raises(ValueError, match="1 to 64 sections"):
        v.Tube((), 0.1)
    with pytest.raises(ValueError, match=r"0\.05 to 20 cm²"):
        v.Tube((0.01,), 0.1)
    with pytest.raises(ValueError, match="5 to 30 cm"):
        v.Tube((3.0,), 0.4)
    with pytest.raises(ValueError, match="straight, plates or mri"):
        v.preset("bent", "a")
    with pytest.raises(ValueError, match="a, e, i, o or u"):
        v.preset("plates", "y")
    with pytest.raises(ValueError, match="−30 to 60 °C"):
        v.speed_of_sound_m_s(70.0)
    straight = v.preset("straight", "a")
    with pytest.raises(ValueError, match="100 to 1000 m/s"):
        v.denominator(straight, 100.0, 50.0, True)
    with pytest.raises(ValueError, match="naught or more"):
        v.denominator(straight, -1.0, ROOM, True)
    with pytest.raises(ValueError, match="counted from 1"):
        v.quarter_wave_hz(0.175, ROOM, 0)
    with pytest.raises(ValueError, match="0 to 10000 Hz"):
        v.source_level(20_000.0)
    with pytest.raises(ValueError, match="counted from 1"):
        v.bandwidth_hz(True)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="above naught"):
        v.transfer(100.0, (-5.0,))
    with pytest.raises(ValueError, match="50 to 500 Hz"):
        v.harmonics(20.0, (500.0,))
    with pytest.raises(ValueError, match="within the tube"):
        v.narrowed(1.0)


def test_the_six_checks_hold():
    found = results("vowels")
    assert [r.key for r in found] == ["quarter", "end", "mri_i", "mri_a", "vowel_i", "vowel_a"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, True, False, False, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("vowels")}
    quarter, end = found["quarter"], found["end"]
    assert (f"{quarter.expected:.1f}", f"{quarter.expected:.2f}") == ("490.3", "490.34")
    assert f"{331.32 * math.sqrt(1 + 20 / 273.15):.2f}" == "343.24"
    assert f"{quarter.deviation:.0e}" == "6e-05"
    assert (f"{end.expected:.1f}", f"{end.expected:.2f}") == ("473.7", "473.73")
    mri_i, mri_a = found["mri_i"], found["mri_a"]
    assert (mri_i.expected, f"{mri_i.measured:.0f}", f"{100 * mri_i.deviation:.1f}") == (2139.0, "2160", "1.0")
    assert (mri_a.expected, f"{mri_a.measured:.0f}", f"{100 * mri_a.deviation:.1f}") == (694.0, "677", "2.4")
    assert mri_i.tolerance == mri_a.tolerance == 0.05
    vowel_i, vowel_a = found["vowel_i"], found["vowel_a"]
    assert (vowel_i.expected, f"{vowel_i.measured:.0f}", f"{100 * vowel_i.deviation:.1f}") == (2322.778, "2293", "1.3")
    assert f"{100 * vowel_i.tolerance:.1f}" == "11.7"
    assert (vowel_a.expected, f"{vowel_a.measured:.0f}", f"{100 * vowel_a.deviation:.1f}") == (756.489, "671", "11.3")
    assert f"{100 * vowel_a.tolerance:.1f}" == "16.5"
    assert quarter.setting == {"kind": "straight", "vowel": "a", "temperature_c": 20.0, "end": "ideal"}
    assert end.setting["end"] == "corrected" and mri_i.setting["temperature_c"] == 37.0
    assert (vowel_a.setting["kind"], vowel_a.setting["vowel"]) == ("plates", "a")
