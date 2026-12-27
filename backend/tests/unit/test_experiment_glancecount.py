"""The engine of "At a glance" against what its page states.

Every figure in the page's sentences is asserted here: 4.2 bits name one, two and three always right, four in 92 %, five in 74 % and
seven in 40 % of the glances; what the numbers cost (0.7, 3.9, 4.7 and 6.3 bits); 40 ms yield 1.9 bits and 87 ms the whole; the
scatter of 10, 18 and 23 %; the measured 93 and 30 % and the model's 4.4 percentage points beside them; 2.8 bits for two, 5.7
for five and nearly six; the paper's equations; the test's cards and counts; the checks' deviations.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import glancecount as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    glancecount_answers,
    glancecount_dots,
    glancecount_figures,
    glancecount_session,
    glancecount_tally,
)
from staunlabor.domain.experiments import subitizing as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
NUMBERS = range(1, 16)


def _pct(share: float) -> str:
    return f"{100 * share:.0f}"


def _shown(shown: int, **change: float) -> engine.Figures:
    return glancecount_figures(replace(PAGE, shown=shown, **change))


def test_the_page_starts_with_seven_dots_a_fifth_of_a_second_and_the_papers_group():
    assert (PAGE.shown, PAGE.time_ms, PAGE.most_bits, engine.RATE) == (7, 200, 4.2, 48.6)
    assert engine.FLASH_MS == 200


def test_three_are_sure_four_nearly_and_seven_an_estimate():
    assert [_pct(_shown(n).exact) for n in (1, 2, 3, 4, 5, 7)] == ["100", "100", "100", "92", "74", "40"]
    assert [_shown(n).exact for n in (1, 2, 3)] == [1, 1, 1]
    assert _shown(7).glance == 4


def test_rarer_numbers_cost_more():
    assert [f"{_shown(n).need:.1f}" for n in (1, 3, 4, 7)] == ["0.7", "3.9", "4.7", "6.3"]
    assert _shown(3).need < 4.2 < _shown(4).need
    # The page's formula, and two bits more for every doubling.
    whole = sum(1 / k**2 for k in range(1, 101))
    assert f"{whole:.3f}" == "1.635"
    for n in NUMBERS:
        assert _shown(n).need == pytest.approx(math.log2(whole) + 2 * math.log2(n))
    assert _shown(8).need - _shown(4).need == pytest.approx(2)


def test_a_short_glance_yields_less_and_a_long_one_no_more():
    short = _shown(1, time_ms=40)
    assert f"{short.bits:.1f}" == "1.9"
    assert short.exact == 1 and _shown(2, time_ms=40).exact < 1
    # The bound is reached between 86 and 87 ms.
    assert 86 < 1000 * 4.2 / 48.6 < 87
    assert _shown(7, time_ms=87) == _shown(7, time_ms=640) == _shown(7)
    assert _shown(7, time_ms=86).bits < 4.2


def test_a_larger_or_smaller_budget_moves_the_limit():
    """The paper's least and greatest: two, and five and nearly six."""
    assert [_shown(n, most_bits=2.8).exact == 1 for n in (1, 2, 3)] == [True, True, False]
    assert [_shown(n, most_bits=5.7).exact == 1 for n in (5, 6)] == [True, False]
    assert _pct(_shown(6, most_bits=5.7).exact) == "98"
    assert _shown(2, most_bits=2.8).glance == 2


def test_the_scatter_grows_a_little_faster_than_the_number():
    assert [_pct(_shown(n).spread) for n in (5, 10, 15)] == ["10", "18", "23"]
    assert all(_shown(n).spread < _shown(n + 1).spread for n in range(3, 15))


def test_the_model_lies_near_the_people_measured():
    model = [_shown(n).exact for n in NUMBERS]
    off = math.sqrt(sum((a - b) ** 2 for a, b in zip(model, engine.PEOPLE, strict=True)) / 15)
    assert f"{100 * off:.1f}" == "4.4"
    # Each number was shown as often, so a mean of the shares is the share of all.
    assert _pct(sum(engine.PEOPLE[:4]) / 4) == "93"
    assert _pct(sum(engine.PEOPLE[4:]) / 11) == "30"


#: Whom the study left out and this page's count did not, verbatim from the paper, p. 1267.
LEFT_OUT = "we removed the 10 participants with the highest mean absolute error, leaving 100 participants per condition"


def test_the_study_left_out_ten_people():
    assert "10 participants" in LEFT_OUT and "leaving 100 participants" in LEFT_OUT


@pytest.mark.parametrize("shown, bits", [*itertools.product((1, 4, 9, 15), (0.3, 2.0, 4.2, 6.0))])
def test_the_answers_solve_the_papers_equations(shown, bits):
    said = glancecount_answers(shown, bits)
    whole = sum(1 / k**2 for k in range(1, 101))
    prior = [1 / (whole * k * k) for k in range(1, 101)]
    assert sum(said) == pytest.approx(1)
    spent = sum(q * math.log2(q / p) for q, p in zip(said, prior, strict=True) if q > 0)
    assert spent == pytest.approx(min(bits, -math.log2(prior[shown - 1])), abs=1e-9)
    if spent < bits - 1e-9:
        assert said[shown - 1] == 1
        return
    # ln(Q/P) falls with the square of the distance: the same beta from every answer near by.
    top = math.log(said[shown - 1] / prior[shown - 1])
    near = [k for k in range(max(1, shown - 3), shown + 4) if k != shown and said[k - 1] > 1e-200]
    betas = [(top - math.log(said[k - 1] / prior[k - 1])) / (k - shown) ** 2 for k in near]
    assert betas == pytest.approx([betas[0]] * len(betas))


def test_no_other_answers_within_the_bits_err_less():
    """Answers spread by the same rule but round a neighbour, or mixed with the prior's, cost as much and err more."""
    said = glancecount_answers(7, 4.2)
    error = sum(q * (k - 7) ** 2 for k, q in enumerate(said, 1))
    for other in (6, 8):
        beside = glancecount_answers(other, 4.2)
        assert sum(q * (k - 7) ** 2 for k, q in enumerate(beside, 1)) > error


def test_the_cards_dots_do_not_touch_and_stay_in_the_disc():
    for seed in range(1, 150):
        placed = glancecount_dots(seed, 15)
        assert len(placed) == 15
        assert all(math.hypot(d.x, d.y) <= engine.DISC and 5 <= d.r <= 7.5 for d in placed)
        assert all(math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r + 5 for a, b in itertools.combinations(placed, 2))
        assert glancecount_dots(seed, 4) == placed[:4]


def test_a_run_has_every_number_as_often():
    for count in engine.COUNTS:
        numbers = glancecount_session(7, count)
        assert sorted(numbers) == sorted([*NUMBERS] * (count // 15))
        assert numbers != glancecount_session(8, count)


def test_few_and_many_are_counted_apart():
    given = [engine.Answer(4, 4), engine.Answer(2, 3), engine.Answer(5, 5), engine.Answer(10, 7)]
    few, many = glancecount_tally(given)
    assert (few.flashes, few.right, few.off) == (2, 1, pytest.approx(0.25))
    assert (many.flashes, many.right, many.off) == (2, 1, pytest.approx(0.15))
    assert glancecount_tally([]) == (engine.Tally(0, 0, 0.0), engine.Tally(0, 0, 0.0))


@pytest.mark.parametrize(
    "change, says",
    [
        ({"shown": 16}, "1 to 15 dots"),
        ({"shown": True}, "1 to 15 dots"),
        ({"time_ms": 19.0}, "20 to 640 ms"),
        ({"time_ms": math.nan}, "20 to 640 ms"),
        ({"most_bits": 6.1}, "2 to 6 bits"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        glancecount_figures(replace(PAGE, **change))


def test_what_the_test_does_not_have_is_refused():
    with pytest.raises(ValueError, match="naught bits"):
        glancecount_answers(3, -0.1)
    with pytest.raises(ValueError, match="1 to 15 dots"):
        glancecount_dots(1, 0)
    with pytest.raises(ValueError, match="15 or 30"):
        glancecount_session(1, 20)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("glancecount")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert (checked["group"].measured, checked["least"].measured) == (4, 2)
    assert (_pct(checked["four"].measured), _pct(checked["four"].deviation)) == ("92", "8")
    assert checked["seven"].expected == 49
    assert f"{checked['spread'].measured:.3f}" == "0.175"
    assert (_pct(checked["spread"].deviation), _pct(checked["spread"].tolerance)) == ("3", "5")
    assert f"{checked['by_hand'].expected:.3f}" == "0.737"


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "48.6 bits per second" in said["group"] and "4.2 bits" in said["group"]
    assert "2.8 bits" in said["least"] and "0.17" in said["spread"]
    assert "essentially zero for numerosities 1 through 4" in said["four"]
    assert "1/49th" in said["seven"]
