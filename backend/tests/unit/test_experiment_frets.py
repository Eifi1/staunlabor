"""The frets that move closer (``frets``): the places by three rules, the miss of every note, the saddle that cures it.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import frets as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import frets_figures, frets_misses, frets_places_mm
from staunlabor.domain.experiments import guitar_frets as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
FRETS = range(1, 21)
#: Mottola's calculator for its steel-strung guitar: the height over the twelfth fret and the saddle's shift, inches.
CALCULATOR = ((0.094, 0.0843), (0.1, 0.1616), (0.106, 0.0929), (0.113, 0.1328), (0.119, 0.1641), (0.125, 0.2225))


def _at(**change: float | str) -> engine.Figures:
    return frets_figures(replace(PAGE, **change))


def test_the_page_starts_with_the_low_string_over_the_twelfth_fret():
    assert (PAGE.rule, PAGE.string, PAGE.setback_mm, PAGE.fret) == ("root", 6, 0, 12)
    assert f"{PAGE.action_mm:.1f}" == f"{0.125 * 25.4:.1f}" == "3.2"
    # 25½ inches, rounded.
    assert round(25.5 * 25.4) == PAGE.scale_mm


def test_the_gaps_shrink_from_36_to_19_to_12_millimetres():
    assert [f"{_at(fret=n).gap_mm:.1f}" for n in (1, 12, 13, 20)] == ["36.4", "19.3", "18.2", "12.1"]
    # The octave halves the string and the gaps with it.
    assert _at().place_mm == pytest.approx(324)
    assert _at(fret=13).gap_mm == pytest.approx(_at(fret=1).gap_mm / 2)


def test_every_fret_takes_the_same_part_of_what_is_left():
    for n in FRETS:
        assert f"{_at(fret=n).part:.3f}" == "17.817"
        assert _at(fret=n, rule="eighteen").part == pytest.approx(18)
    assert _at().part == pytest.approx(1 / (1 - 2 ** (-1 / 12)))
    assert f"{100 / _at().part:.1f}" == "5.6"


def test_every_note_is_the_twelfth_root_of_two_higher():
    assert f"{2 ** (1 / 12):.4f}" == "1.0595"
    assert _at(fret=8).wanted_hz / _at(fret=7).wanted_hz == pytest.approx(2 ** (1 / 12))
    assert _at().wanted_hz == pytest.approx(2 * 82.407)


def test_the_neck_from_any_fret_is_the_whole_neck_made_smaller():
    places = frets_places_mm("root", 648)
    for start in (5, 12):
        left = 648 - places[start]
        for n in range(21 - start):
            assert (places[start + n] - places[start]) / left == pytest.approx(places[n] / 648)
    assert [f"{648 / (648 - places[n]):.2f}" for n in (5, 12)] == ["1.33", "2.00"]


def test_equal_steps_miss_by_a_semitone_and_far_more():
    bare = [frets_misses(replace(PAGE, rule="even", action_mm=0, string=string)) for string in (1, 6)]
    lengths = [_at(rule="even", action_mm=0, fret=n).by_length for n in FRETS]
    assert f"{_at(rule='even').gap_mm:.0f}" == "27"
    assert (f"{lengths[0]:.0f}", f"{lengths[5]:.0f}", f"{lengths[11]:.0f}") == ("-26", "-102", "0")
    assert f"{lengths[19]:.0f}" == "1102"
    assert all(run[5] < -95 and run[19] > 1100 for run in bare)


def test_the_pressed_low_string_is_15_cents_sharp_at_the_octave():
    f = _at()
    assert [f"{v:.1f}" for v in (f.by_stretch, f.by_stiffness, f.miss)] == ["10.6", "4.6", "14.9"]
    assert f.miss == pytest.approx(f.by_length + f.by_stretch + f.by_stiffness)
    run = frets_misses(PAGE)
    assert run == sorted(run)
    assert (f"{run[0]:.1f}", f"{run[19]:.0f}") == ("0.9", "32")
    assert f"{frets_misses(replace(PAGE, string=1, action_mm=2.4))[11]:.1f}" == "5.6"


def test_one_shift_of_the_saddle_cures_every_fret():
    assert f"{_at().needed_mm:.1f}" == "5.4"
    cured = frets_misses(replace(PAGE, setback_mm=5.4))
    assert max(map(abs, cured)) < 0.5
    # The page's rule of thumb: b + EA·H²/(T·L).
    hz, grams, thick = engine.STRINGS[5]
    tension = grams / 1000 * (2 * 0.648 * hz) ** 2
    pull = 200e9 * math.pi / 4 * (thick / 1000) ** 2
    dead = thick / 4 * math.sqrt(pull / tension)
    assert f"{tension:.0f}" == "116" and f"{dead:.1f}" == "1.7"
    thumb = dead + pull / tension * 3.2**2 / 648
    assert f"{thumb:.1f}" == "5.7" and thumb == pytest.approx(_at().needed_mm, rel=0.06)


def test_the_needed_shift_puts_the_octave_right_and_lies_on_the_slider():
    low, high = engine.SETBACK_MM
    for rule in engine.RULES:
        for scale in engine.SCALE_MM:
            for string in range(1, 7):
                for action in engine.ACTION_MM:
                    setup = engine.Setup(rule, scale, string, action)
                    needed = frets_figures(setup).needed_mm
                    assert low < needed < high
                    assert abs(frets_misses(replace(setup, setback_mm=needed))[11]) < 1e-9


def test_the_old_rule_forgives_the_finger():
    """The rule of 18 lies flat, the pressed string sharp: on the low string the two nearly cancel, on the high one not."""
    assert f"{324 - _at(rule='eighteen').place_mm:.1f}" == "2.4"
    assert f"{100 - 1200 * math.log2(18 / 17):.2f}" == "1.05"
    low = frets_misses(replace(PAGE, rule="eighteen"))
    assert max(map(abs, low[:12])) == low[11] and f"{low[11]:.1f}" == "2.2"
    assert f"{low[19]:.0f}" == "11"
    high = frets_misses(replace(PAGE, rule="eighteen", string=1, action_mm=2.4))
    assert f"{high[11]:.0f}" == "-7"


def test_all_six_strings_agree_with_another_calculator():
    for string, (action, shift) in enumerate(CALCULATOR, start=1):
        mine = frets_figures(engine.Setup("root", 25.5 * 25.4, string, action * 25.4)).needed_mm
        assert mine == pytest.approx(shift * 25.4, rel=0.052)


def test_the_stretch_is_the_tension_the_longer_string_has():
    """By hand: the low string pressed at the twelfth fret, straight along the frets and up to the saddle."""
    hz, grams, thick = engine.STRINGS[5]
    pull = 200e9 * math.pi / 4 * (thick / 1000) ** 2
    tension = grams / 1000 * (2 * 0.648 * hz) ** 2
    whole, pressed = math.hypot(648, 6.4), 324 + math.hypot(324, 6.4)
    assert _at().by_stretch == pytest.approx(600 * math.log2(1 + pull / tension * (pressed - whole) / whole))


def test_what_the_engine_refuses():
    for change, words in (
        ({"rule": "golden"}, "root"),
        ({"scale_mm": 549}, "550 to 700"),
        ({"action_mm": math.nan}, "0 to 5"),
        ({"setback_mm": 18.1}, "-6 to 18"),
        ({"string": 0}, "1 to 6"),
        ({"fret": 21}, "1 to 20"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("frets")}
    assert list(checked) == ["part", "eighteen", "third", "thin", "thick", "flat"]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert f"{checked['third'].measured:.1f}" == "216.2"
    assert (f"{checked['thin'].measured:.2f}", f"{checked['thin'].expected:.2f}") == ("2.06", "2.14")
    assert (f"{checked['thick'].measured:.2f}", f"{checked['thick'].expected:.2f}") == ("5.36", "5.65")
    assert f"{checked['flat'].expected:.2f}" == "-12.54"


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "17.817" in said["part"] and "280.446MM" in said["eighteen"] and "17/18" in said["flat"]
