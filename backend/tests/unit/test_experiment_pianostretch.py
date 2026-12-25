"""The piano whose octaves are too wide: the engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: how far A4's partials lie
above the whole multiples; how often its octave beats by the numbers and as the tuner sets it;
that no width silences every pair; how wide the octaves are at the keyboard's ends and what
they add up to; strings without stiffness; the refusals; and the five checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import stretched_octave as p

pytestmark = pytest.mark.unit


def _sharp_cents(strings: str, key: int, n: int) -> float:
    """How far partial ``n`` lies above ``n`` times the first, cents."""
    return 1200 * math.log2(p.partial_hz(100.0, p.stiffness(strings, key), n) / (n * 100.0))


def _by(rule: str, strings: str = "grand", key: int = 49) -> p.OctaveFigures:
    return p.figures(p.Octave(strings, key, p.stretch(strings, key, rule)))


def test_the_page_starts_at_a4_of_the_grand_by_the_numbers_and_the_octave_beats():
    f = p.figures(p.Octave())
    assert (f.lower_hz, f.upper_hz) == (440, 880)
    assert f.lower_b == pytest.approx(0.00071, abs=1e-6) and f.upper_b == pytest.approx(0.00216, abs=1e-5)
    # The second partial lies at 880.9 Hz, not at 880: 0.9 beats a second. The next pair 3.7, the last 40.
    assert f.pairs[0].lower_hz == pytest.approx(880.94, abs=0.01)
    assert [pair.beats_hz for pair in f.pairs] == pytest.approx([0.94, 3.67, 9.96, 21.5, 39.7], abs=0.05)
    assert f.silent == ()


def test_a4s_partials_lie_above_the_whole_multiples_the_tenth_by_more_than_half_a_semitone():
    assert _sharp_cents("grand", 49, 2) == pytest.approx(1.8, abs=0.05)
    assert _sharp_cents("grand", 49, 10) == pytest.approx(59, abs=0.3)
    assert _sharp_cents("grand", 1, 10) == pytest.approx(10, abs=0.5)
    assert all(_sharp_cents("ideal", 49, n) == pytest.approx(0, abs=1e-9) for n in range(1, 11))


def test_each_pair_asks_for_a_width_of_its_own_so_none_silences_all():
    # A4 to A5: 1.8 cents for 2:1, 3.6 for 4:2, 15 for 10:5.
    widths = [p.needed("grand", 49, pair) for pair in range(1, 6)]
    assert widths == pytest.approx([1.84, 3.59, 6.46, 10.36, 15.2], abs=0.03)
    for strings in ("grand", "upright"):
        for key in range(1, 77):
            widths = [p.needed(strings, key, pair) for pair in range(1, 6)]
            assert widths == sorted(widths) and widths[0] > 0 and widths[4] > 4 * widths[0]


def test_a_silent_pair_is_silent_and_the_others_still_beat():
    first, second = _by("first"), _by("second")
    assert first.silent == (1,) and second.silent == (2,)
    assert first.pairs[0].beats_hz == pytest.approx(0, abs=1e-9) and first.pairs[1].beats_hz == pytest.approx(
        1.8, abs=0.05
    )
    assert second.pairs[0].beats_hz == pytest.approx(0.89, abs=0.01)


def test_the_tuner_takes_a4s_octave_between_the_first_two_pairs():
    f = _by("tuner")
    assert f.rules["first"] < f.rules["tuner"] < f.rules["second"]
    assert f.rules["tuner"] == pytest.approx(2.7, abs=0.05)
    # 2:1 from 0.9 down to 0.4, 4:2 from 3.7 down to 0.9 beats a second.
    assert f.pairs[0].beats_hz == pytest.approx(0.44, abs=0.01) and f.pairs[1].beats_hz == pytest.approx(0.91, abs=0.01)
    assert p.listened("grand", 49) == pytest.approx(1.57, abs=0.01)


def test_the_tuner_listens_to_high_pairs_in_the_bass_and_to_the_first_in_the_treble():
    for strings in ("grand", "upright"):
        heard = [p.listened(strings, key) for key in range(1, 77)]
        assert heard == sorted(heard, reverse=True) and heard[0] > 4.4 and 1 <= heard[-1] < 1.1


def test_what_the_octaves_add_up_to_over_the_keyboard():
    grand, upright = dict(p.tuned("grand", "tuner")), dict(p.tuned("upright", "tuner"))
    assert list(grand) == [1, 13, 25, 37, 49, 61, 73, 85] and grand[49] == 0
    assert grand[1] == pytest.approx(-13, abs=0.05) and grand[85] == pytest.approx(25.3, abs=0.05)
    assert upright[1] == pytest.approx(-31, abs=0.4) and upright[85] == pytest.approx(27.8, abs=0.05)
    # The first pair alone explains the treble, not the bass: 24 cents up, but only 1 or 2 down.
    first = dict(p.tuned("grand", "first"))
    assert first[85] == pytest.approx(24, abs=0.2) and first[1] == pytest.approx(-1.3, abs=0.05)
    assert dict(p.tuned("upright", "first"))[1] == pytest.approx(-2, abs=0.05)
    for curve in (grand, upright, first):
        assert list(curve.values()) == sorted(curve.values())
    assert all(-40 < cents < 50 for s in p.STRINGS for r in p.RULES for _, cents in p.tuned(s, r))


def test_the_grands_curve_meets_the_one_drawn_in_the_thesis():
    # Figure 4.6c, read off: about −8.5 cents at A0 and 31 at A7, with the shift of 6.067 (table 4.1).
    grand = dict(p.tuned("grand", "tuner"))
    assert grand[1] + 6.067 == pytest.approx(-8.5, abs=2) and grand[85] + 6.067 == pytest.approx(31, abs=2)


def test_the_strings_and_the_tuner_are_the_thesis_numbers():
    # §4.3 and tables 4.1 and 4.2, as the page's equations quote them.
    assert p.TREBLE == (0.0926, -13.64)
    assert p.BASS == {"grand": (-0.1239, -6.486), "upright": (-0.0864, -6.336)}
    assert p.TUNER == {"grand": (3.470, 58.03, 15.93), "upright": (3.715, 56.59, 25.15)}
    assert p.stiffness("grand", 45) == pytest.approx(0.00049, abs=1e-6)


def test_the_a4_string_is_near_the_line_from_the_strings_measures():
    # The thesis's second pair of numbers, after Young: 9.44e-2 and −13.68.
    assert p.stiffness("grand", 49) == pytest.approx(math.exp(0.0944 * 69 - 13.68), rel=0.1)
    assert (
        1e-5
        < min(p.stiffness("grand", key) for key in range(1, 89))
        < max(p.stiffness("grand", key) for key in range(1, 89))
        < 3e-2
    )


def test_strings_without_stiffness_are_right_by_the_numbers():
    for key in (1, 49, 76):
        f = p.figures(p.Octave("ideal", key))
        assert set(f.rules.values()) == {0.0}
        assert all(pair.beats_hz == pytest.approx(0, abs=1e-9) for pair in f.pairs if pair.audible)
        assert f.silent == tuple(pair.number for pair in f.pairs if pair.audible)
    assert all(cents == 0 for _, cents in p.tuned("ideal", "tuner"))
    # And only then: 3 cents wide, they beat.
    assert p.figures(p.Octave("ideal", 49, 3.0)).silent == ()


def test_what_lies_above_the_hearing_is_not_counted_as_silent():
    f = p.figures(p.Octave("ideal", 76))
    assert [pair.audible for pair in f.pairs] == [True, True, True, True, False] and f.silent == (1, 2, 3, 4)


def test_every_rule_stays_within_the_sliders_ends():
    for strings in p.STRINGS:
        for key in range(1, 77):
            for rule in p.RULES:
                p.Octave(strings, key, p.stretch(strings, key, rule))


def test_refuses_what_lies_outside_its_bounds():
    for change in (
        {"strings": "gut"},
        {"key": 0},
        {"key": 77},
        {"key": 48.5},
        {"stretch_cents": -10.1},
        {"stretch_cents": 45.1},
        {"stretch_cents": math.nan},
    ):
        with pytest.raises(ValueError):
            replace(p.Octave(), **change)  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        p.stretch("grand", 49, "hand")


def test_every_check_holds():
    found = {r.key: r for r in results("pianostretch")}
    assert set(found) == {"textbook", "fork", "bass", "numbers", "four_two"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert found["textbook"].measured == pytest.approx(1.27, abs=0.005)
    assert found["bass"].measured == pytest.approx(-30.7, abs=0.05)
    assert found["numbers"].expected == pytest.approx(0.94, abs=0.005)
    assert found["four_two"].expected == pytest.approx(3.59, abs=0.005)
