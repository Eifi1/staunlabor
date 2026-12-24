"""Two tones whose partials grate or meet: the engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: pure tones roughest
2.8, 1.4 and one semitone apart, without a dip; the six dips of tones with whole-number
partials and how rough they are; the stretched tone's 1284 cents and the bar's 1165,
with the plain octave rough for both; the partials that meet; what the listeners
preferred; the refusals; and the five checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.consonance import CASES
from staunlabor.domain.experiments import consonance_beats as e

pytestmark = pytest.mark.unit

START = e.Setup()


def _percent(tone: str, cents: float, lower_hz: float = 262.0) -> float:
    """The roughness the page shows, in per cent of the curve's roughest place."""
    setup = e.Setup(tone, cents, lower_hz)
    return 100 * e.figures(setup, e.curve(tone, lower_hz)).share


def _met(tone: str, lower_hz: float = 262.0) -> list[e.Dip]:
    return [d for d in e.curve(tone, lower_hz).dips if d.lower]


def test_the_page_starts_a_semitone_apart_nearly_at_the_roughest_place():
    f = e.figures(START, e.curve("harmonic", 262.0))
    assert e.Setup("harmonic", 100.0, 262.0) == START
    assert round(f.upper_hz) == 278 and f.ratio == pytest.approx(2 ** (1 / 12))
    assert round(100 * f.share) == 96
    assert (f.pair_lower, f.pair_upper) == (1, 1) and round(f.pair_hz) == 16


def test_two_pure_tones_are_smooth_at_the_unison_soon_roughest_then_smoother_without_a_dip():
    for lower_hz, cents in ((110.0, 283), (262.0, 142), (440.0, 99)):
        c = e.curve("pure", lower_hz)
        assert round(c.worst_cents) == cents
        assert c.dips == [] and c.values[0] == 0
        top = c.values.index(max(c.values))
        assert c.values[: top + 1] == sorted(c.values[: top + 1])
        assert c.values[top:] == sorted(c.values[top:], reverse=True)
    assert round(e.curve("pure", 262.0).worst_hz) == 22
    assert _percent("pure", 1200) < 0.1


def test_the_roughness_of_a_pair_does_not_ask_which_is_the_lower():
    assert e.grating(262, 280) == e.grating(280, 262) > 0
    assert e.grating(262, 262) == 0


def test_whole_number_partials_are_calm_at_the_simple_ratios():
    dips = _met("harmonic")
    assert [(d.lower, d.upper) for d in dips] == [(6, 5), (5, 4), (4, 3), (3, 2), (5, 3), (2, 1)]
    for d in dips:
        assert d.cents == pytest.approx(1200 * math.log2(d.lower / d.upper), abs=1e-6)
    assert [round(d.cents) for d in dips] == [316, 386, 498, 702, 884, 1200]
    assert [round(100 * d.share, 1) for d in dips] == [46.2, 42.9, 32.3, 14.9, 22.6, 2.5]
    # Higher and lower down the ratios stay, only the depths change.
    for lower_hz in (110.0, 440.0):
        assert [round(d.cents) for d in _met("harmonic", lower_hz)] == [316, 386, 498, 702, 884, 1200]


def test_a_semitone_below_the_octave_it_is_rough_and_the_octave_is_calmer_than_the_unison():
    assert round(_percent("harmonic", 1100)) == 47
    assert round(_percent("harmonic", 1200), 1) == 2.5
    assert round(_percent("harmonic", 0), 1) == 4.3
    assert round(e.curve("harmonic", 262.0).worst_cents) == 75
    # So it is at every lower note, and the lower both notes lie, the more roughness the octave keeps.
    octaves = [_percent("harmonic", 1200, hz) for hz in (110.0, 200.0, 262.0, 440.0)]
    unisons = [_percent("harmonic", 0, hz) for hz in (110.0, 200.0, 262.0, 440.0)]
    assert octaves == sorted(octaves, reverse=True)
    assert all(octave < unison for octave, unison in zip(octaves, unisons, strict=True))


def test_at_the_octave_every_partial_of_the_higher_note_falls_on_one_of_the_lower_or_far_from_it():
    f = e.figures(e.Setup("harmonic", 1200.0, 262.0), e.curve("harmonic", 262.0))
    assert [f.across[2 * m - 1][m - 1] for m in (1, 2, 3)] == [0, 0, 0]
    # The rest keep at least the lower note's own distance.
    assert f.pair_hz == pytest.approx(262)


def test_two_beating_partials_are_as_far_apart_as_the_page_says():
    f = e.figures(e.Setup("harmonic", 1100.0, 262.0), e.curve("harmonic", 262.0))
    assert (f.pair_lower, f.pair_upper) == (2, 1)
    assert f.pair_hz == pytest.approx(2 * 262 - 262 * 2 ** (1100 / 1200))


def test_stretched_partials_take_the_calm_place_with_them():
    assert e.TONES["stretched"][1] == pytest.approx(2.1)
    dips = _met("stretched")
    assert [round(d.cents) for d in dips] == [338, 414, 533, 751, 947, 1284]
    assert [(d.lower, d.upper) for d in dips] == [(d.lower, d.upper) for d in _met("harmonic")]
    assert round(100 * dips[-1].share, 1) == 1.3
    assert round(_percent("stretched", 1200)) == 48


def test_the_bar_has_its_calm_places_elsewhere():
    dips = _met("bar")
    assert [(round(d.cents), d.lower, d.upper) for d in dips] == [(870, 4, 3), (1165, 3, 2)]
    assert round(100 * dips[-1].share) == 1
    assert round(_percent("bar", 1200)) == 24


def test_a_hollow_between_two_humps_is_told_from_a_meeting():
    hollows = [d for d in e.curve("bar", 262.0).dips if not d.lower]
    assert [round(d.cents) for d in hollows] == [618, 1008]
    assert all(d.upper == 0 for d in hollows)


def test_the_dips_do_not_hang_on_how_two_strengths_are_put_together():
    # The paper of 1993 multiplies the amplitudes, the program and the page take the weaker one.
    parts = e.TONES["harmonic"]

    def product(cents: float) -> float:
        notes = [(p * 262 * up, e.WEAKER**i) for up in (1, 2 ** (cents / 1200)) for i, p in enumerate(parts)]
        return sum(a * b * e.grating(f, g) for i, (f, a) in enumerate(notes) for g, b in notes[:i])

    for cents in (316, 386, 498, 702, 884, 1200):
        assert product(cents) < min(product(cents - 8), product(cents + 8))


def test_the_listeners_preferences_the_page_quotes_are_the_checks():
    expected = {case.key: case.expected() for case in CASES}
    assert expected["octave"] == 1204 and expected["stretched"] == 1278
    # Both of the page's places lie within the listeners' 95 % intervals.
    assert 1197 < _met("harmonic")[-1].cents < 1211
    assert 1268 < _met("stretched")[-1].cents < 1288


def test_what_the_page_cannot_set_is_refused():
    with pytest.raises(ValueError, match="one of pure, harmonic"):
        e.Setup(tone="bell")
    for cents in (-1.0, 1351.0, math.nan):
        with pytest.raises(ValueError, match="0 to 1350 cents"):
            e.Setup(cents=cents)
    for hz in (109.0, 441.0, math.nan):
        with pytest.raises(ValueError, match="110 to 440 Hz"):
            e.curve("harmonic", hz)


def test_the_five_checks_hold_and_state_their_words_figures():
    found = {r.key: r for r in results("consonance")}
    assert list(found) == ["fifth", "octave", "stretched", "bar", "pure"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False] * 3 + [True] * 2
    assert [f"{r.expected:.1f}" for r in found.values()] == ["702.0", "1204.0", "1278.0", "1165.1", "25.8"]
    assert [f"{r.measured:.1f}" for r in found.values()] == ["702.0", "1200.0", "1284.5", "1165.1", "25.8"]


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_every_case_sets_the_page_to_something_it_can_show(case):
    e.Setup(**case.setting)
