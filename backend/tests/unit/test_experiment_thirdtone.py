"""The third tone's engine against what its page states.

The pure third's 220 Hz and the piano's 229, two thirds of a semitone out; the wave through each line taken apart into its tones by
summing it over whole periods, so that the shares are what the curve really makes; the mean of the added part; the growth by 2 and
3 dB; the levels from which the tones can be heard; every state the page tells apart; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import difference_tone as e
from staunlabor.domain.experiments import thirdtone_figures, thirdtone_moment

pytestmark = pytest.mark.unit

PAGE = e.Setup()
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/thirdtone/de-CH.json"
#: The year Tartini gives in "De' Principj dell'armonia musicale" (1767), as the German Wikipedia quotes him.
HEARD_IN = 1714


def _part(bend: e.Bend, strength: float, order: int, low: int = 4, high: int = 5) -> float:
    """The amplitude at ``order`` of the bent sum of two tones at the whole orders ``low`` and ``high``."""
    steps, total = 720, 0.0
    for i in range(steps):
        turn = 2 * math.pi * i / steps
        x = math.cos(low * turn) + math.cos(high * turn)
        total += (x + strength * e.extra(bend, x)) * math.cos(order * turn)
    return 2 * total / steps


def test_the_page_starts_with_a_pure_third_whose_third_tone_is_the_lower_flute_two_octaves_down():
    f = thirdtone_figures(PAGE)
    assert (PAGE.first_hz, PAGE.second_hz, PAGE.level_db) == (880.0, 1100.0, 80.0)
    assert f.third_hz == 220.0 == PAGE.first_hz / 4 and f.off_cents == pytest.approx(0.0, abs=1e-9)
    assert f.state == "heard" and f.cubic_hz == 660.0
    assert f"{100 * f.share:.1f} {f.third_db:.1f}" == "1.5 43.5"
    # The pure fourth and fifth fit as well.
    for ratio, hz in ((4 / 3, "293.3"), (3 / 2, "440.0")):
        g = thirdtone_figures(replace(PAGE, second_hz=880 * ratio))
        assert f"{g.third_hz:.1f}" == hz and g.off_cents == pytest.approx(0.0, abs=1e-9)


def test_the_piano_s_third_makes_229_hz_two_thirds_of_a_semitone_too_high():
    f = thirdtone_figures(replace(PAGE, second_hz=880 * 2 ** (1 / 3)))
    assert f"{880 * 2 ** (1 / 3):.0f} {f.third_hz:.0f} {f.off_cents:.0f}" == "1109 229 67"
    # Nine hertz are 14 cents up there and 67 down here.
    assert f"{1200 * math.log2(1109 / 1100):.0f}" == "14"


def test_through_a_straight_line_only_the_two_played_tones_come_out():
    for order in (1, 2, 3, 6, 9, 10):
        assert _part("straight", 0.15, order) == pytest.approx(0, abs=1e-12)
    assert _part("straight", 0.15, 4) == pytest.approx(1)
    f = thirdtone_figures(replace(PAGE, bend="straight"))
    assert (f.state, f.third_hz, f.share, f.third_db, f.from_db, f.off_cents) == ("straight", *[None] * 5)
    assert e.third_level_db("straight", 80.0) is None


def test_bent_to_one_side_the_line_adds_the_difference_and_the_sum_as_strong_as_the_bend():
    q = e.share("one_side", 100.0)
    assert q == 0.15
    assert _part("one_side", q, 1) == pytest.approx(q) and _part("one_side", q, 9) == pytest.approx(q)
    assert _part("one_side", q, 8) == pytest.approx(q / 2) and _part("one_side", q, 3) == pytest.approx(0, abs=1e-12)


def test_bent_on_both_sides_alike_it_adds_twice_the_lower_less_the_upper_and_no_difference_tone():
    share = e.share("both_sides", 100.0)
    k = share / 0.75
    assert share == 0.05
    assert abs(_part("both_sides", k, 3)) == pytest.approx(share)
    assert _part("both_sides", k, 1) == pytest.approx(0, abs=1e-12)
    # At the loudest the line still rises everywhere, up to the two tones' common crest, 2; with 1/15 it would not.
    assert 1 - 3 * k * 2**2 > 0 > 1 - 3 * (1 / 15 / 0.75) * 2**2


def test_the_added_square_never_falls_below_naught_and_its_mean_swings_with_the_difference():
    for ms in (0.0, 0.3, 1.1, 2.27, 4.0):
        now = thirdtone_moment(PAGE, ms)
        assert now.added == now.both**2 >= 0
        # The mean over one fast swing, the slow swell held still.
        swell = 2 * math.cos(math.pi * 220 * ms / 1000)
        mean = sum((swell * math.cos(2 * math.pi * i / 100)) ** 2 for i in range(100)) / 100
        assert now.mean == pytest.approx(mean)
    other = thirdtone_moment(replace(PAGE, bend="both_sides"), 0.3)
    assert other.added == pytest.approx(-(other.both**3)) and other.mean == 0
    assert thirdtone_moment(replace(PAGE, bend="straight"), 0.3).added == 0


def test_ten_decibels_more_make_the_third_tone_20_or_30_louder():
    for bend, more in (("one_side", 20), ("both_sides", 30)):
        assert e.third_level_db(bend, 90.0) - e.third_level_db(bend, 80.0) == pytest.approx(more)
    assert f"{e.third_level_db('one_side', 100.0):.1f}" == "83.5"


def test_it_can_be_heard_from_58_db_on_and_the_other_from_75():
    one, both = (thirdtone_figures(replace(PAGE, bend=b)).from_db for b in ("one_side", "both_sides"))
    assert f"{one:.1f} {both:.1f}" == "58.2 75.3"
    for bend, start in (("one_side", one), ("both_sides", both)):
        assert e.third_level_db(bend, start) == pytest.approx(0, abs=1e-9)
        assert thirdtone_figures(replace(PAGE, bend=bend, level_db=start - 0.1)).state == "quiet"
        assert thirdtone_figures(replace(PAGE, bend=bend, level_db=start + 0.1)).state == "heard"


def test_the_measured_share_of_the_other_tone_lies_above_the_curve_at_every_level():
    assert e.MEASURED_SHARE == (0.15, 0.2)
    assert e.share("both_sides", 100.0) < e.MEASURED_SHARE[0]
    assert f"{100 * e.share('both_sides', 80.0):.2f}" == "0.05"


def test_the_two_third_tones_run_against_each_other_and_cross_at_the_fifth():
    near, far = (thirdtone_figures(replace(PAGE, first_hz=1000.0, second_hz=s)) for s in (1200.0, 1400.0))
    assert (near.difference_hz, far.difference_hz) == (200.0, 400.0)
    assert (near.cubic_hz, far.cubic_hz) == (800.0, 600.0)
    fifth = thirdtone_figures(replace(PAGE, first_hz=1000.0, second_hz=1500.0))
    assert fifth.difference_hz == fifth.cubic_hz == 500.0


def test_the_page_tells_unison_beats_the_octave_and_a_tone_too_low_apart():
    def state(second: float, bend: e.Bend) -> str:
        return thirdtone_figures(replace(PAGE, second_hz=second, bend=bend)).state

    assert state(880.0, "one_side") == state(880.0, "both_sides") == "unison"
    assert state(929.0, "one_side") == state(929.0, "both_sides") == "slow"
    assert state(930.0, "one_side") == "heard"
    assert state(1760.0, "both_sides") == "vanishes" and state(1760.0, "one_side") == "heard"
    assert state(1720.0, "both_sides") == "low" and state(1800.0, "both_sides") == "low"
    # Which flute plays the higher tone is all one.
    assert thirdtone_figures(e.Setup(1000.0, 800.0)).third_hz == 200.0


def test_every_tone_lies_within_a_flute_s_range_from_c4_to_c7():
    c4, c7 = 440 * 2 ** (-9 / 12), 440 * 2 ** (27 / 12)
    assert c4 < e.FIRST_HZ[0] and e.SECOND_HZ[1] < c7
    assert e.SECOND_HZ[1] == 2 * e.FIRST_HZ[1]


def test_the_engine_refuses_what_the_page_cannot_ask():
    for change, says in (
        ({"first_hz": 399.0}, "400 to 1040"),
        ({"second_hz": math.nan}, "400 to 2080"),
        ({"level_db": 101.0}, "40 to 100 dB"),
        ({"bend": "round"}, "straight, bent"),
    ):
        with pytest.raises(ValueError, match=says):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="finite"):
        thirdtone_moment(PAGE, math.inf)


def test_the_german_words_carry_the_year_tartini_gives():
    words = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["thirdtone"]["at"]["tartini"]
    assert f"Nach eigener Angabe hörte Tartini ihn schon {HEARD_IN}." in words


def test_the_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("thirdtone")}
    assert list(found) == ["piano_third", "out_of_tune", "cubic", "heard_from", "two_for_one", "squared"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert f"{found['out_of_tune'].measured:.1f}" == "67.4"
    assert f"{1200 * math.log2(229 / 220):.0f}" == "69"
    assert f"{found['out_of_tune'].setting['second_hz']:.2f}" == "1108.73"
    assert f"{found['heard_from'].measured:.1f}" == "58.2" and f"{58.2 - found['heard_from'].expected:.0f}" == "8"
    assert found["squared"].expected == pytest.approx(1.5)
