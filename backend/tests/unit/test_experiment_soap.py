"""The soap's engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: the limits of the
tails from 10 to 14 and the three measured values the rule was not laid through; the
soap single and in balls at the limit, at 50 and at 100 mmol/L; the molecules in a
ball against the 62 usually given; the grease the balls hold, what it takes in soap, and
the four measured mixtures it is an average of; the 56th power; soap proper's limit;
the piece of water's count; the status lines' cases; the refusals; and the checks'
figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import soap_figures, soap_micelles

pytestmark = pytest.mark.unit

#: Mukerjee and Mysels 1971 (NSRDS-NBS 36): sodium dodecanoate, soap proper, 25 °C, mmol/L.
SOAP_PROPER = 24.4
#: The same list's undecyl sulfate by surface tension; SDS's selected values at 25 °C, from and to.
ELEVEN_BY_TENSION = 14.2
SDS_SELECTED = (8.06, 8.4)
#: "usually considered to be about 62" (Wikipedia, "Sodium dodecyl sulfate").
COUNTED = 62
#: Ariyaprakai and Dungan 2007, as arXiv:1710.09503 quotes them: SDS and the hexadecane it takes up, wt%.
DISSOLVED = ((1, 0.007), (2, 0.036), (3, 0.067), (4, 0.109))


def bath(total: float, tail: int = 12) -> soap_micelles.SoapFigures:
    return soap_figures(soap_micelles.Bath(tail, total))


def test_the_limit_halves_with_every_carbon_and_falls_to_a_sixteenth_from_ten_to_fourteen() -> None:
    limits = {tail: soap_micelles.limit_mmol(tail) for tail in range(8, 17)}
    for tail in range(8, 16):
        assert limits[tail] / limits[tail + 1] == pytest.approx(2, rel=0.002)
    assert limits[10] / limits[14] == pytest.approx(16, rel=0.005)
    assert [round(limits[tail], 1) for tail in range(10, 15)] == [32.7, 16.3, 8.2, 4.1, 2.0]


def test_the_formula_s_figures_are_the_rule_s() -> None:
    assert f"{soap_micelles.RULE_A:.3f}" == "4.521"
    assert f"{soap_micelles.RULE_B:.4f}" == "0.3007"
    # As printed they still give the check cases' figures.
    assert round(10 ** (4.521 - 0.3007 * 11), 1) == 16.3
    assert round(10 ** (4.521 - 0.3007 * 12), 2) == 8.18


def test_the_rule_meets_the_three_it_was_laid_through_and_the_three_it_was_not() -> None:
    for tail, limit in soap_micelles.MEASURED:
        assert soap_micelles.limit_mmol(tail) == pytest.approx(limit, rel=0.003)
    assert soap_micelles.OTHERS == ((8, 130.0), (9, 64.58), (11, 16.0))
    for tail, limit in soap_micelles.OTHERS:
        assert soap_micelles.limit_mmol(tail) == pytest.approx(limit, rel=0.03)


def test_past_the_limit_the_single_ones_hardly_grow_and_the_balls_take_the_rest() -> None:
    fifty, hundred = bath(50), bath(100)
    assert (round(fifty.singles_mmol, 1), round(fifty.in_balls_mmol, 1)) == (9.1, 40.9)
    assert (round(hundred.singles_mmol, 1), round(hundred.in_balls_mmol, 1)) == (9.2, 90.8)
    # Six times the limit, a ninth more single.
    assert 50 / fifty.limit_mmol == pytest.approx(6, abs=0.2)
    assert fifty.singles_mmol / fifty.limit_mmol < 1.12


@pytest.mark.parametrize("tail", range(10, 15))
def test_nothing_is_lost_and_the_balls_go_by_the_nth_power(tail: int) -> None:
    for total in (0.5, 5, 20, 110):
        shown = bath(total, tail)
        assert shown.singles_mmol + shown.in_balls_mmol == pytest.approx(total, rel=1e-9)
        assert shown.in_balls_mmol == pytest.approx(shown.ball * shown.balls_mmol, rel=1e-12)
    less, more = bath(20, 10), bath(60, 10)
    power = math.log(more.balls_mmol / less.balls_mmol) / math.log(more.singles_mmol / less.singles_mmol)
    assert power == pytest.approx(less.ball, rel=1e-6)


def test_a_tenth_more_single_ones_make_some_two_hundred_times_the_balls() -> None:
    assert bath(50).ball == 56
    assert round(1.1**56, -1) == 210


@pytest.mark.parametrize("tail", range(10, 15))
def test_the_status_lines_hold_for_every_tail(tail: int) -> None:
    limit = soap_micelles.limit_mmol(tail)
    # "There are balls only from about the limit on": below it a hundredth of the soap at most.
    assert bath(0.9 * limit, tail).share < 0.01
    # "At the limit … only … % of the soap is in balls": the button's bath and the line's two ends.
    for near in (0.97 * limit, round(limit, 1), 1.08 * limit):
        assert 0 < bath(near, tail).share < 0.09
    # "Soon nearly all of it goes into balls": of what is added past one and a half limits, over nine tenths.
    more = bath(1.5 * limit + 1, tail).in_balls_mmol - bath(1.5 * limit, tail).in_balls_mmol
    assert more > 0.9
    # "Forming" gives way to "balls" at a half; from there on more soap is more balls.
    at_half = next(t / 10 for t in range(1, 1101) if bath(t / 10, tail).share >= 0.5)
    assert at_half / limit < 2.4
    assert bath(at_half + 1, tail).in_balls_mmol - bath(at_half, tail).in_balls_mmol > 0.95


def test_a_ball_takes_56_where_about_62_is_the_usual_figure() -> None:
    assert [soap_micelles.ball(tail) for tail in range(10, 15)] == [40, 48, 56, 64, 74]
    assert round(100 * (1 - 56 / COUNTED)) == 10


def test_the_balls_hold_little_grease() -> None:
    fifty = bath(50)
    assert round(fifty.soap_g_l, 1) == 14.4
    assert round(fifty.grease_g_l, 2) == 0.33
    assert round(56 / 2 * soap_micelles.SDS_G_MOL / soap_micelles.GREASE_G_MOL) == 36
    # The slider's hint: 3.5 mmol/L of SDS is about a gram in a litre.
    assert bath(3.5).soap_g_l == pytest.approx(1, abs=0.02)


def test_two_molecules_a_ball_is_a_rough_average_of_the_four_measured_mixtures() -> None:
    each = []
    for soap, oil in DISSOLVED:
        balls = bath(10 * soap / soap_micelles.SDS_G_MOL * 1000).balls_mmol
        each.append(10 * oil / soap_micelles.GREASE_G_MOL * 1000 / balls)
    assert [round(held, 1) for held in each] == [0.7, 1.5, 1.7, 2.1]
    # The case's words: in the thinnest one the page reckons three times what was measured.
    assert soap_micelles.HELD / each[0] == pytest.approx(3, abs=0.2)


def test_soap_proper_has_three_times_the_limit() -> None:
    assert SOAP_PROPER / soap_micelles.limit_mmol(12) == pytest.approx(3, abs=0.05)


def test_the_piece_of_water_counts_true() -> None:
    assert soap_micelles.WINDOW_NM == (40.0, 24.0, 8.0)
    assert round(soap_micelles.SEEN_PER_MMOL, 1) == 4.6
    # What the drawing has room for: eleven balls, and the single ones among them.
    most = [bath(110, tail) for tail in range(10, 15)]
    assert max(round(shown.seen_balls) for shown in most) <= 11
    assert max(round(shown.seen_singles) for shown in most) <= 180


def test_water_alone_has_nothing_in_it() -> None:
    shown = bath(0)
    assert (shown.singles_mmol, shown.in_balls_mmol, shown.share, shown.grease_g_l) == (0, 0, 0, 0)


def test_refuses_other_tails_and_other_amounts() -> None:
    for tail in (7, 17, 12.5):
        with pytest.raises(ValueError, match="8 to 16 carbons"):
            soap_micelles.Bath(tail, 1)  # type: ignore[arg-type]
    for total in (-0.1, 200.1, math.nan):
        with pytest.raises(ValueError, match="0 to 200"):
            soap_micelles.Bath(12, total)


def test_the_checks_hold_to_their_words() -> None:
    by_key = {result.key: result for result in results("soap")}
    assert set(by_key) == {"eleven", "sds", "singles", "ball", "grease", "price"}
    assert all(result.deviation <= result.tolerance for result in by_key.values())
    # "16.0 is 13 % above that": the list's two methods, and the tolerance taken from them.
    assert round(100 * (16.0 / ELEVEN_BY_TENSION - 1)) == 13
    assert by_key["eleven"].tolerance == 0.13
    assert SDS_SELECTED[0] <= by_key["sds"].measured <= SDS_SELECTED[1]
    assert round(by_key["singles"].measured, 1) == 9.1
    assert round(100 * (by_key["grease"].measured / 0.67 - 1)) == 14
    assert round(by_key["price"].measured, 1) == 35.7
